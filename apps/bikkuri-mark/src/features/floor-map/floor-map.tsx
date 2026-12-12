import 'maplibre-gl/dist/maplibre-gl.css'
import { Layer, Map, Source, type MapRef } from '@vis.gl/react-maplibre'
import type { MapLayerMouseEvent, PaddingOptions, StyleSpecification } from 'maplibre-gl'
// Vite では maplibre-gl がワーカーのファイルを見つけられないので、URL を渡す（docs/notes/floor-map/maplibre-findings.md の 2）
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Fragment, useEffect, useMemo, useState, type ReactNode, type Ref } from 'react'
import { cn } from '@app/lib/utils'
import { floorPadding } from './floor-padding'
import { ElevatorSlider } from './elevator-slider'
import { themeColors } from './theme-colors'
import type { FloorTransition } from './use-floor-transition'
import { buildings, doors, floorBounds, floorIds, floorLabels, floorPlan, LABEL_LINE_HEIGHT, roomLabelPoints, stairTreads, type FloorId } from './floors'

// ズーム 0 で 1 m が何ピクセルになるか。MapLibre はズーム 0 で地球の赤道の一周を 512 ピクセルに描く
const PIXELS_PER_METER_AT_ZOOM_0 = 512 / (2 * Math.PI * 6378137)

// maplibre-gl は式の型を書き出していないので、スタイルの型から取り出す
type Expression = Extract<NonNullable<Extract<StyleSpecification['layers'][number], { type: 'symbol' }>['paint']>['text-opacity'], unknown[]>

// 地図を縮小して、画面の上の文字の高さがこれより小さくなった名前は読めないので隠す（px）
const MIN_LABEL_PIXELS = 10

// 名前を隠すかを、ズーム 0.25 ごとに文字の高さから決める。ズームは interpolate の入力にしか書けないので、
// 文字の高さとの比較をズームごとに展開する。あいだのズームでは不透明度が補間され、文字がフェードする
const labelOpacity: Expression = [
  'interpolate',
  ['linear'],
  ['zoom'],
  ...Array.from({ length: 12 * 4 + 1 }, (_, i) => 12 + i / 4).flatMap<number | Expression>((zoom) => [
    zoom,
    ['case', ['>=', ['*', ['get', 'size'], PIXELS_PER_METER_AT_ZOOM_0 * 2 ** zoom], MIN_LABEL_PIXELS], 1, 0],
  ]),
]

const LABEL_FONT = 'Zen Maru Gothic'
/** 地図を出さずにフォントを待つ時間の上限（ms）。過ぎたら端末のフォントで出す */
const LABEL_FONT_TIMEOUT = 3000
// 読み込んだあとに開く地図は、待たずに出す
let labelFontReady = false

// MapLibre は一度描いた文字を使い回すので、フォントが届く前に描くと、端末のフォントのまま残る。
// Google Fonts は文字の範囲ごとにファイルを分けているので、使う文字を渡してすべて読み込む
const loadLabelFont = () =>
  Promise.race([
    document.fonts.load(`24px "${LABEL_FONT}"`, roomLabelPoints.features.map((f) => f.properties.text).join('')),
    new Promise((resolve) => setTimeout(resolve, LABEL_FONT_TIMEOUT)),
  ])

type FloorMapProps = {
  /** スライダーで選んでいる階 */
  floor: FloorId
  /** 選んでいる階への、地図の切り替えの進み具合（useFloorTransition） */
  transition: FloorTransition
  /** スライダーで階を選んだときに呼ぶ */
  onFloorChange: (floor: FloorId) => void
  /** 地図をタップしたときに呼ぶ */
  onTap?: ((e: MapLayerMouseEvent) => void) | undefined
  /** 地図の初期化が終わり、初期表示の位置に収まったときに呼ぶ */
  onLoad?: (() => void) | undefined
  /** 拡大や移動が終わったときに呼ぶ */
  onMoveEnd?: (() => void) | undefined
  /** 地図の大きさが変わったとき（画面の幅が変わったときなど）に呼ぶ */
  onResize?: (() => void) | undefined
  /** 地図を外から動かすときに使う */
  mapRef?: Ref<MapRef> | undefined
  /** 地図の上に重ねるもの（ピン、レイヤーなど） */
  children?: ReactNode
  /** 初期表示で地図に収める範囲 [西, 南, 東, 北]。既定は表示している階の範囲 */
  bounds?: [number, number, number, number] | undefined
  /** 階の全体を収めるときの余白。既定は floorPadding(showFloorSlider) */
  padding?: PaddingOptions | undefined
  /** false にすると階のスライダーを出さず、地図だけを表示する。既定は true */
  showFloorSlider?: boolean | undefined
  /** true にすると、ピンチやホイールでの拡大と縮小、ドラッグでの移動を使える。既定は false */
  zoomable?: boolean | undefined
  /** 縮小できる下限のズーム */
  minZoom?: number | undefined
  /** 地図を描き終えるまで、地図の代わりに見せるもの（MapSnapshot） */
  placeholder?: ReactNode
  className?: string | undefined
}

/**
 * 8 つの階の図面を表示し、エレベーターのスライダーで階を切り替える地図。
 * 登録用マップ（#6）と閲覧用マップ（#10）が共通で使い、タップしたときの動きは使う側が決める
 */
export function FloorMap({ floor, transition: { shownFloor, phase }, onFloorChange, onTap, onLoad, onMoveEnd, onResize, mapRef, children, bounds, padding, showFloorSlider = true, zoomable = false, minZoom, placeholder, className }: FloorMapProps) {
  const [drawn, setDrawn] = useState(false)
  const showPlaceholder = Boolean(placeholder) && !drawn
  const colors = useMemo(() => themeColors(), [])
  // 名前だけをあとから足すと、地図の描き直しが操作と重なって動きが遅れるので、地図ごと待つ
  const [ready, setReady] = useState(labelFontReady)
  useEffect(() => {
    if (ready) return
    let ignore = false
    const finish = () => {
      labelFontReady = true
      if (!ignore) setReady(true)
    }
    loadLabelFont().then(finish, finish)
    return () => {
      ignore = true
    }
  }, [ready])

  const mapStyle = useMemo<StyleSpecification>(
    () => ({
      version: 8,
      // 階は canvas ごとフェードさせる。レイヤーの不透明度の変化（既定で 300ms）が重ならないようにする
      transition: { duration: 0, delay: 0 },
      sources: {},
      layers: [{ id: 'background', type: 'background', paint: { 'background-color': colors.mapOutside } }],
    }),
    [colors],
  )

  return (
    // 高さは使う側が className で変えられる。画面に収めるときは flex-1 などで残りの高さに合わせる
    // 地図の大きさが変わると、描き直すまで地が透けて見えるので、地を地図の外側と同じ色にする
    <div className={cn('flex h-[60vh] min-h-80 bg-(--map-outside)', className)}>
      {/* マーカーは早く出るので、図面を描くキャンバスだけを、描き終えるまで隠す */}
      <div
        data-floor-phase={phase}
        data-shown-floor={shownFloor}
        className={cn(
          'relative flex-1',
          // transition は階を切り替える間だけ付ける。placeholder を外すときは、地図をすぐ見せる
          phase !== 'idle' && '[&_.maplibregl-canvas]:transition-opacity [&_.maplibregl-canvas]:duration-(--duration-fade)',
          (showPlaceholder || phase === 'out') && '[&_.maplibregl-canvas]:opacity-0',
        )}
      >
        {showPlaceholder && placeholder}
        {ready && <Map
          ref={mapRef}
          // マーカーの z-index を地図の中だけで効かせ、地図に重ねたスライダーより前に出さない
          style={{ isolation: 'isolate' }}
          workerUrl={workerUrl}
          mapStyle={mapStyle}
          initialViewState={{ bounds: bounds ?? floorBounds(shownFloor), fitBoundsOptions: { padding: padding ?? floorPadding(showFloorSlider) } }}
          maxZoom={22}
          {...(minZoom !== undefined && { minZoom })}
          dragRotate={false}
          pitchWithRotate={false}
          touchPitch={false}
          // 既定では、ピンチでの拡大と縮小は使わない。トラックパッドのピンチはホイールのイベントとして届くので、scrollZoom も止める
          touchZoomRotate={zoomable}
          scrollZoom={zoomable}
          // 既定では、ドラッグでの移動と、Shift を押しながらのドラッグで囲んだ範囲への拡大も使わない
          dragPan={zoomable}
          boxZoom={false}
          // タップは使う側の操作に使うので、ダブルタップでの拡大は止める
          doubleClickZoom={false}
          attributionControl={false}
          // 拡大と縮小を使えるようにしたときも、ピンチで地図が回らないようにする。回転は props では止められない
          onLoad={(e) => {
            e.target.touchZoomRotate.disableRotation()
            onLoad?.()
          }}
          // idle は、図面のレイヤーを足す前の、地の色だけの地図でも起きる。図面が描かれたことまで確かめる
          onIdle={({ target }) => {
            if (showPlaceholder && target.getLayer(`area-fill-${shownFloor}`) && target.queryRenderedFeatures({ layers: [`area-fill-${shownFloor}`] }).length > 0) setDrawn(true)
          }}
          // exactOptionalPropertyTypes のため、渡されていない関数は props に入れない
          {...(onMoveEnd && { onMoveEnd })}
          {...(onResize && { onResize })}
          {...(onTap && { onClick: onTap })}
        >
          <Source id="floor-plan" type="geojson" data={floorPlan} />
          <Source id="stair-treads" type="geojson" data={stairTreads} />
          <Source id="doors" type="geojson" data={doors} />
          <Source id="room-labels" type="geojson" data={roomLabelPoints} />
          {/*
            階ごとにレイヤーを持ち、不透明度だけで切り替える。1 組のレイヤーの filter を替えると、
            図面を作り直すまで前の階が残り、フェードで現れる途中で次の階に入れ替わって見える
          */}
          {floorIds.map((level) => {
            const opacity = level === shownFloor ? 1 : 0
            return (
              <Fragment key={level}>
                <Layer
                  id={`area-fill-${level}`}
                  source="floor-plan"
                  type="fill"
                  filter={['==', ['get', 'level'], level]}
                  paint={{
                    'fill-opacity': opacity,
                    'fill-color': ['match', ['get', 'kind'], 'corridor', colors.mapFloor, 'elevator', colors.mapElevator, 'terrace', colors.mapOutside, colors.mapRoom],
                  }}
                />
                <Layer
                  id={`area-line-${level}`}
                  source="floor-plan"
                  type="line"
                  // 歩いて通れる場所どうしの境目は線で区切らず、ひと続きの床に見せる
                  filter={['all', ['==', ['get', 'level'], level], ['!=', ['get', 'kind'], 'corridor']]}
                  paint={{ 'line-opacity': opacity, 'line-color': colors.mapLine, 'line-width': ['case', ['==', ['get', 'kind'], 'structure'], colors.mapOutlineWidth, colors.mapLineWidth] }}
                />
                <Layer id={`stair-tread-${level}`} source="stair-treads" type="line" filter={['==', ['get', 'level'], level]} paint={{ 'line-opacity': opacity, 'line-color': colors.mapLine, 'line-width': colors.mapLineWidth }} />
                {/* 壁の線を、なめらかにした縁まで覆うように太くする。建物の外に面するドアは外形の線を覆う */}
                <Layer id={`door-${level}`} source="doors" type="line" filter={['==', ['get', 'level'], level]} paint={{ 'line-opacity': opacity, 'line-color': ['case', ['get', 'outside'], colors.mapOutside, colors.mapRoom], 'line-width': ['case', ['get', 'outside'], colors.mapOutlineWidth + 1.5, colors.mapLineWidth + 0.4] }} />
                <Layer
                  id={`room-label-${level}`}
                  source="room-labels"
                  type="symbol"
                  filter={['==', ['get', 'level'], level]}
                  // スタイルに glyphs を書かないので、text-font は CSS のフォント名として読まれ、ページに読み込んだフォントで描ける（maplibre-gl の src/render/glyph_manager.ts）
                  layout={{
                    'text-field': ['get', 'text'],
                    'text-font': [LABEL_FONT],
                    // 文字の高さはメートルで決めてあるので、図面に書いた文字のように地図の縮尺に合わせて大きさを変える。
                    // 1 m のピクセル数は、ズームが 1 上がるごとに 2 倍になる
                    'text-size': [
                      'interpolate',
                      ['exponential', 2],
                      ['zoom'],
                      0,
                      ['*', ['get', 'size'], PIXELS_PER_METER_AT_ZOOM_0],
                      24,
                      ['*', ['get', 'size'], PIXELS_PER_METER_AT_ZOOM_0 * 2 ** 24],
                    ],
                    'text-line-height': LABEL_LINE_HEIGHT,
                    'text-max-width': 100,
                    // 文字の大きさを場所に収まるように決めてあるので、重なりで名前を間引かない
                    'text-allow-overlap': true,
                    'text-ignore-placement': true,
                  }}
                  // text-opacity は地物ごとの式なので、替えると図面を作り直す。階の切り替えは、文字の色の透明度で行う
                  paint={{ 'text-color': opacity ? colors.mapLabel : 'rgba(0, 0, 0, 0)', 'text-opacity': labelOpacity }}
                />
              </Fragment>
            )
          })}
          {children}
        </Map>}
        {/* 地図の右端に重ねる。図面がスライダーの下に入らないよう、階の全体を収めるときは右に余白を空ける（floorPadding） */}
        <div
          inert={!showFloorSlider}
          className={cn(
            'absolute inset-y-0 right-0 flex items-center pr-2',
            'transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
            showFloorSlider ? 'visible opacity-100' : 'invisible opacity-0',
          )}
        >
          <ElevatorSlider groups={buildings} labels={floorLabels} value={floor} onChange={onFloorChange} />
        </div>
      </div>
    </div>
  )
}
