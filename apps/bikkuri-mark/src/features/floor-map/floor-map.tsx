import 'maplibre-gl/dist/maplibre-gl.css'
import { Layer, Map, Source, type MapRef } from '@vis.gl/react-maplibre'
import type { MapLayerMouseEvent, StyleSpecification } from 'maplibre-gl'
// Vite では maplibre-gl がワーカーのファイルを見つけられないので、URL を渡す（docs/notes/floor-map/maplibre-findings.md の 2）
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useMemo, type ReactNode, type Ref } from 'react'
import { cn } from '@app/lib/utils'
import { ElevatorSlider } from './elevator-slider'
import { themeColors } from './theme-colors'
import { buildings, floorBounds, floorIds, floorLabels, floorPlan, roomLabelPoints, toLngLat, type FloorId } from './floors'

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
  /** 表示する階 */
  floor: FloorId
  /** スライダーで階を選んだときに呼ぶ */
  onFloorChange: (floor: FloorId) => void
  /** 地図をタップしたときに呼ぶ */
  onTap?: ((e: MapLayerMouseEvent) => void) | undefined
  /** 拡大や移動が終わったときに呼ぶ */
  onMoveEnd?: (() => void) | undefined
  /** 地図の大きさが変わったとき（画面の幅が変わったときなど）に呼ぶ */
  onResize?: (() => void) | undefined
  /** 地図を外から動かすときに使う */
  mapRef?: Ref<MapRef> | undefined
  /** 地図の上に重ねるもの（ピン、レイヤーなど） */
  children?: ReactNode
  /** false にすると階のスライダーを出さず、地図だけを表示する。既定は true */
  showFloorSlider?: boolean | undefined
  className?: string | undefined
}

/**
 * 8 つの階の図面を表示し、エレベーターのスライダーで階を切り替える地図。
 * 登録用マップ（#6）と閲覧用マップ（#10）が共通で使い、タップしたときの動きは使う側が決める
 */
export function FloorMap({ floor, onFloorChange, onTap, onMoveEnd, onResize, mapRef, children, showFloorSlider = true, className }: FloorMapProps) {
  const colors = useMemo(() => themeColors(), [])

  const mapStyle = useMemo<StyleSpecification>(
    () => ({
      version: 8,
      sources: {},
      layers: [{ id: 'background', type: 'background', paint: { 'background-color': colors.background } }],
    }),
    [colors],
  )

  return (
    // 高さは使う側が className で変えられる。画面に収めるときは flex-1 などで残りの高さに合わせる
    <div className={cn('flex h-[60vh] min-h-80', className)}>
      <div className="relative flex-1 border-2 border-line">
        <Map
          ref={mapRef}
          workerUrl={workerUrl}
          mapStyle={mapStyle}
          initialViewState={{ bounds: floorBounds(floor), fitBoundsOptions: { padding: 24 } }}
          maxBounds={allBounds}
          maxZoom={22}
          dragRotate={false}
          pitchWithRotate={false}
          touchPitch={false}
          // ピンチでの拡大と縮小は使わない。トラックパッドのピンチはホイールのイベントとして届くので、scrollZoom も止める
          touchZoomRotate={false}
          scrollZoom={false}
          // ドラッグでの移動と、Shift を押しながらのドラッグで囲んだ範囲への拡大も使わない
          dragPan={false}
          boxZoom={false}
          // タップは使う側の操作に使うので、ダブルタップでの拡大は止める
          doubleClickZoom={false}
          attributionControl={false}
          // exactOptionalPropertyTypes のため、渡されていない関数は props に入れない
          {...(onMoveEnd && { onMoveEnd })}
          {...(onResize && { onResize })}
          {...(onTap && { onClick: onTap })}
        >
          <Source id="floor-plan" type="geojson" data={floorPlan}>
            <Layer
              id="area-fill"
              type="fill"
              filter={['==', ['get', 'level'], floor]}
              paint={{
                'fill-color': ['match', ['get', 'kind'], 'corridor', colors.surface, 'elevator', colors.muted, colors.background],
              }}
            />
            <Layer
              id="area-line"
              type="line"
              filter={['==', ['get', 'level'], floor]}
              paint={{ 'line-color': colors.line, 'line-width': 1.5 }}
            />
          </Source>
          <Source id="room-labels" type="geojson" data={roomLabelPoints}>
            <Layer
              id="room-label"
              type="symbol"
              filter={['==', ['get', 'level'], floor]}
              // スタイルに glyphs を書かないので、text-font は端末のフォント名として読まれる。部屋番号は数字と R だけ
              layout={{ 'text-field': ['get', 'name'], 'text-font': ['sans-serif'], 'text-size': 12 }}
              paint={{ 'text-color': colors.muted }}
            />
          </Source>
          {children}
        </Map>
      </div>
      {/* 出し入れするときは幅を補間し、地図の幅が滑らかに変わるようにする */}
      <div
        inert={!showFloorSlider}
        className={cn(
          'grid transition-[grid-template-columns,opacity,visibility] duration-300 ease-out motion-reduce:transition-none',
          showFloorSlider ? 'visible grid-cols-[1fr] opacity-100' : 'invisible grid-cols-[0fr] opacity-0',
        )}
      >
        {/* 余白は縮める枠ではなく中に置く。枠に置くと、幅を 0 にしても余白の分が残る */}
        <div className="flex min-w-0 items-center overflow-hidden">
          <ElevatorSlider groups={buildings} labels={floorLabels} value={floor} onChange={onFloorChange} className="pr-1 pl-3" />
        </div>
      </div>
    </div>
  )
}
