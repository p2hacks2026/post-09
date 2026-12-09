import 'maplibre-gl/dist/maplibre-gl.css'
import { Layer, Map, Marker, Source, type MapRef } from '@vis.gl/react-maplibre'
import type { Feature, Polygon } from 'geojson'
import type { MapLayerMouseEvent, StyleSpecification } from 'maplibre-gl'
// Vite では maplibre-gl がワーカーのファイルを見つけられないので、URL を渡す（docs/notes/floor-map/maplibre-findings.md の 2）
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useMemo, useRef, useState } from 'react'
import { cn } from '@app/lib/utils'
import { ElevatorSlider } from './elevator-slider'
import { FloorPin, PIN_DOT_SIZE } from './floor-pin'
import { floorBounds, floorIds, floorLabels, floorPlan, toLngLat, toMeters, type FloorId } from './floors'
import type { FloorPinData } from './pins'

/** タップしたときに出す丸の半径（m）。丸が収まるまで拡大する */
const TAP_RADIUS = 10

// 地図のレイヤーの色は CSS ではなくスタイルの値なので、theme.css の変数を読んで渡す
function themeColors() {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string) => style.getPropertyValue(name).trim()
  return {
    background: read('--background'),
    foreground: read('--foreground'),
    line: read('--line'),
    muted: read('--muted-foreground'),
    surface: read('--surface-hover'),
  }
}

function circle(center: [number, number], radius: number): Feature<Polygon> {
  const [cx, cy] = toMeters(...center)
  const ring = Array.from({ length: 49 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2
    return toLngLat(cx + radius * Math.cos(t), cy + radius * Math.sin(t))
  })
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

const allBounds = (() => {
  const each = floorIds.map(floorBounds)
  const margin = toLngLat(40, 40)
  return [
    Math.min(...each.map((b) => b[0])) - margin[0],
    Math.min(...each.map((b) => b[1])) - margin[1],
    Math.max(...each.map((b) => b[2])) + margin[0],
    Math.max(...each.map((b) => b[3])) + margin[1],
  ] as [number, number, number, number]
})()

type FloorMapProps = {
  /** 地図に置くピン */
  pins: FloorPinData[]
  /** 最初に表示する階 */
  initialFloor?: FloorId
  className?: string
}

/** 8 つの階を切り替えて表示するフロアマップ。タップした場所を拡大し、ピンを押すと詳細を出す */
export function FloorMap({ pins, initialFloor = '1', className }: FloorMapProps) {
  const mapRef = useRef<MapRef>(null)
  const zooming = useRef(false)
  const [floor, setFloor] = useState<FloorId>(initialFloor)
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null)
  const [tapCenter, setTapCenter] = useState<[number, number] | null>(null)
  const colors = useMemo(() => themeColors(), [])

  const mapStyle = useMemo<StyleSpecification>(
    () => ({
      version: 8,
      sources: {},
      layers: [{ id: 'background', type: 'background', paint: { 'background-color': colors.background } }],
    }),
    [colors],
  )

  const floorPins = pins.filter((pin) => pin.level === floor)
  const selectedPin = floorPins.find((pin) => pin.id === selectedPinId) ?? null

  const fitFloor = (next: FloorId) => {
    mapRef.current?.fitBounds(floorBounds(next), { padding: 24, duration: 300 })
  }

  const changeFloor = (next: FloorId) => {
    setFloor(next)
    setSelectedPinId(null)
    setTapCenter(null)
    fitFloor(next)
  }

  const zoomToTap = (e: MapLayerMouseEvent) => {
    // ダブルタップでは click が 2 回起きるので、拡大の途中のタップは受け付けない
    if (zooming.current) return
    const center: [number, number] = [e.lngLat.lng, e.lngLat.lat]
    const [cx, cy] = toMeters(...center)
    const [west, south] = toLngLat(cx - TAP_RADIUS, cy - TAP_RADIUS)
    const [east, north] = toLngLat(cx + TAP_RADIUS, cy + TAP_RADIUS)
    setTapCenter(center)
    setSelectedPinId(null)
    zooming.current = true
    mapRef.current?.fitBounds([west, south, east, north], { padding: 48, duration: 400 })
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex gap-3">
        <div className="relative h-[60vh] min-h-80 flex-1 border-2 border-line">
          <Map
            ref={mapRef}
            workerUrl={workerUrl}
            mapStyle={mapStyle}
            initialViewState={{ bounds: floorBounds(initialFloor), fitBoundsOptions: { padding: 24 } }}
            maxBounds={allBounds}
            maxZoom={22}
            dragRotate={false}
            pitchWithRotate={false}
            touchPitch={false}
            doubleClickZoom={false}
            attributionControl={false}
            onLoad={(e) => e.target.touchZoomRotate.disableRotation()}
            onMoveEnd={() => {
              zooming.current = false
            }}
            onClick={zoomToTap}
          >
            <Source id="floor-plan" type="geojson" data={floorPlan}>
              <Layer
                id="area-fill"
                type="fill"
                filter={['==', ['get', 'level'], floor]}
                paint={{
                  'fill-color': [
                    'match',
                    ['get', 'kind'],
                    'corridor',
                    colors.surface,
                    'elevator',
                    colors.muted,
                    colors.background,
                  ],
                }}
              />
              <Layer
                id="area-line"
                type="line"
                filter={['==', ['get', 'level'], floor]}
                paint={{ 'line-color': colors.line, 'line-width': 1.5 }}
              />
            </Source>
            {tapCenter && (
              <Source id="tap-area" type="geojson" data={circle(tapCenter, TAP_RADIUS)}>
                <Layer
                  id="tap-area-line"
                  type="line"
                  paint={{ 'line-color': colors.foreground, 'line-width': 2, 'line-dasharray': [2, 2] }}
                />
              </Source>
            )}
            {floorPins.map((pin) => (
              <Marker
                key={pin.id}
                longitude={pin.position[0]}
                latitude={pin.position[1]}
                anchor="bottom"
                // ボタンの下の余白（4px）と点の半径だけ下げ、点の中心を座標に合わせる
                offset={[0, 4 + PIN_DOT_SIZE / 2]}
                onClick={(e) => {
                  // ピンの要素は地図の要素の中にあり、止めないと地図の click も起きて拡大してしまう。
                  // React の onClick では止まらない（docs/notes/floor-map/maplibre-findings.md の 6）
                  e.originalEvent.stopPropagation()
                  setSelectedPinId((current) => (current === pin.id ? null : pin.id))
                }}
              >
                <FloorPin label={pin.title} selected={pin.id === selectedPinId} />
              </Marker>
            ))}
          </Map>
          <button
            type="button"
            onClick={() => {
              setTapCenter(null)
              fitFloor(floor)
            }}
            className={cn(
              'absolute right-2 bottom-2 border-2 border-line bg-background px-3 py-1 text-sm text-foreground',
              'hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            )}
          >
            全体を表示
          </button>
        </div>
        <ElevatorSlider floors={floorIds} labels={floorLabels} value={floor} onChange={changeFloor} className="self-center" />
      </div>
      <section aria-live="polite" className="min-h-24 border-2 border-line p-3 text-foreground">
        {selectedPin ? (
          <>
            <h2 className="font-bold">{selectedPin.title}</h2>
            <p className="mt-1 text-sm">{selectedPin.detail}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {floorLabels[floor]}を表示しています。ピンを押すと詳細が出ます。
          </p>
        )}
      </section>
    </div>
  )
}
