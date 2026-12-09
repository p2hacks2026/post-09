import { Layer, Marker, Source, type MapRef } from '@vis.gl/react-maplibre'
import type { Feature, FeatureCollection, Polygon } from 'geojson'
import type { MapLayerMouseEvent } from 'maplibre-gl'
import { useMemo, useRef, useState } from 'react'
import { FloorMap } from './floor-map'
import { FloorPin, PIN_DOT_SIZE } from './floor-pin'
import { themeColors } from './theme-colors'
import { floorBounds, toLngLat, toMeters, type FloorId } from './floors'

/** 1 回目のタップで示す範囲の半径（m）。この丸が収まるまで拡大する */
const AREA_RADIUS = 10
const AREA_OPACITY = 0.35
const FADE_MS = 200

const emptyArea: FeatureCollection = { type: 'FeatureCollection', features: [] }

export type Placement = { floor: FloorId; position: [number, number] }

function circle(center: [number, number], radius: number): Feature<Polygon> {
  const [cx, cy] = toMeters(...center)
  const ring = Array.from({ length: 49 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2
    return toLngLat(cx + radius * Math.cos(t), cy + radius * Math.sin(t))
  })
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

type PlacementMapProps = {
  /** 最初に表示する階 */
  initialFloor?: FloorId
  /** 「！」を置いたとき、動かしたとき、階を変えて消えたときに呼ぶ */
  onChange?: (placement: Placement | null) => void
  className?: string
}

/**
 * シールを貼った位置に「！」を置く地図（#6）。
 * 1 回目のタップで、拡大する範囲を拡大の動きの間だけ丸で示してそこへ拡大し、そのあとのタップで「！」を置く。置いたあとにタップすると「！」が移る
 */
export function PlacementMap({ initialFloor = '1', onChange, className }: PlacementMapProps) {
  const mapRef = useRef<MapRef>(null)
  const moving = useRef(false)
  const [floor, setFloor] = useState<FloorId>(initialFloor)
  // 1 回目のタップで拡大したか。丸は拡大の動きの間だけ出すので、丸の表示とは別に持つ
  const [zoomed, setZoomed] = useState(false)
  const [area, setArea] = useState<[number, number] | null>(null)
  const [showArea, setShowArea] = useState(false)
  const [placed, setPlaced] = useState<[number, number] | null>(null)
  const colors = useMemo(() => themeColors(), [])

  const changeFloor = (next: FloorId) => {
    setFloor(next)
    setZoomed(false)
    setShowArea(false)
    setPlaced(null)
    onChange?.(null)
    mapRef.current?.fitBounds(floorBounds(next), { padding: 24, duration: 300 })
  }

  const tap = (e: MapLayerMouseEvent) => {
    // ダブルタップでは click が 2 回起きる。拡大の途中のタップで「！」を置かないよう、受け付けない
    if (moving.current) return
    const point: [number, number] = [e.lngLat.lng, e.lngLat.lat]
    if (!zoomed) {
      const [cx, cy] = toMeters(...point)
      const [west, south] = toLngLat(cx - AREA_RADIUS, cy - AREA_RADIUS)
      const [east, north] = toLngLat(cx + AREA_RADIUS, cy + AREA_RADIUS)
      setZoomed(true)
      setArea(point)
      setShowArea(true)
      moving.current = true
      mapRef.current?.fitBounds([west, south, east, north], { padding: 48, duration: 400 })
      return
    }
    setPlaced(point)
    onChange?.({ floor, position: point })
  }

  return (
    <FloorMap
      floor={floor}
      onFloorChange={changeFloor}
      onTap={tap}
      onMoveEnd={() => {
        moving.current = false
        setShowArea(false)
      }}
      mapRef={mapRef}
      className={className}
    >
      {/* レイヤーを足した瞬間には transition が効かないので、レイヤーは置いたままにし、不透明度を変えてフェードさせる */}
      <Source id="placement-area" type="geojson" data={area ? circle(area, AREA_RADIUS) : emptyArea}>
        <Layer
          id="placement-area-fill"
          type="fill"
          paint={{
            'fill-color': colors.muted,
            'fill-opacity': showArea ? AREA_OPACITY : 0,
            'fill-opacity-transition': { duration: FADE_MS, delay: 0 },
          }}
        />
      </Source>
      {placed && (
        <Marker
          longitude={placed[0]}
          latitude={placed[1]}
          anchor="bottom"
          // 点の半径だけ下げ、点の中心を座標に合わせる
          offset={[0, PIN_DOT_SIZE / 2]}
        >
          <FloorPin label="置いたびっくり" />
        </Marker>
      )}
    </FloorMap>
  )
}
