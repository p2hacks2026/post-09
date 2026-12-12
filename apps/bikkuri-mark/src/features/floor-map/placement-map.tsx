import { Layer, Marker, Source, type MapRef } from '@vis.gl/react-maplibre'
import type { Feature, FeatureCollection, Polygon } from 'geojson'
import type { MapLayerMouseEvent } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { durationMs } from '@app/lib/duration'
import { FloorMap } from './floor-map'
import { takeMapSnapshot, type MapSnapshotData } from './take-map-snapshot'
import { floorPadding, viewingPadding } from './floor-padding'
import { DOT_CENTER, MapBikkuri } from './map-bikkuri'
import { themeColors } from './theme-colors'
import { useFloorTransition } from './use-floor-transition'
import { buildingBounds, buildingOf, floorBounds, toLngLat, toMeters, type FloorId } from './floors'

/** 1 回目のタップで示す範囲の半径（m）。この丸が収まるまで拡大する */
const AREA_RADIUS = 10
const AREA_OPACITY = 0.35

const emptyArea: FeatureCollection = { type: 'FeatureCollection', features: [] }

function circle(center: [number, number], radius: number): Feature<Polygon> {
  const [cx, cy] = toMeters(...center)
  const ring = Array.from({ length: 49 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2
    return toLngLat(cx + radius * Math.cos(t), cy + radius * Math.sin(t))
  })
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

function areaBounds(center: [number, number]): [number, number, number, number] {
  const [cx, cy] = toMeters(...center)
  return [...toLngLat(cx - AREA_RADIUS, cy - AREA_RADIUS), ...toLngLat(cx + AREA_RADIUS, cy + AREA_RADIUS)]
}

type PlacementMapProps = {
  /** 選んでいる階。地図は、エレベーターの動きに合わせてこの階に切り替わる */
  floor: FloorId
  /** 拡大した範囲の中心 [経度, 緯度]。null なら階の全体を表示する */
  area: [number, number] | null
  /** 置いた「！」の位置 [経度, 緯度] */
  placed: [number, number] | null
  /** 登録が済んだびっくりの種類。渡すと、「！」をその種類のマーカーに変え、閲覧用の地図と同じ構図まで引く */
  registeredKind?: MarkKind | null
  /** 閲覧用の地図と同じ構図まで引き終えたときに、そのときの地図の絵を渡す */
  onOverview?: (snapshot: MapSnapshotData) => void
  /** スライダーで階を選んだときに呼ぶ */
  onFloorChange: (floor: FloorId) => void
  /** 1 回目のタップで、拡大する範囲の中心を渡す */
  onAreaChange: (area: [number, number]) => void
  /** 拡大したあとのタップで、「！」を置く位置を渡す */
  onPlace: (position: [number, number]) => void
  /** false にすると階のスライダーを出さない。既定は true */
  showFloorSlider?: boolean
  className?: string
}

/**
 * シールを貼った位置に「！」を置く地図（#6）。
 * 1 回目のタップで、拡大する範囲を拡大の動きの間だけ丸で示してそこへ拡大し、そのあとのタップで「！」を置く。
 * 状態は使う側が持つ。area を null に戻すと、階の全体の表示に戻る。拡大する前は、地図の大きさが変わっても階の範囲がすべて見える
 */
export function PlacementMap({ floor, area, placed, registeredKind = null, onOverview, onFloorChange, onAreaChange, onPlace, showFloorSlider = true, className }: PlacementMapProps) {
  const mapRef = useRef<MapRef>(null)
  const moving = useRef(false)
  const transition = useFloorTransition(floor)
  const { shownFloor, phase } = transition
  const fittedFloor = useRef(shownFloor)
  const [showArea, setShowArea] = useState(false)
  const colors = useMemo(() => themeColors(), [])

  const registered = registeredKind !== null
  const overviewEnd = useRef(0)
  /** 閲覧用の地図と同じ構図まで引く。引いている間に地図の大きさが変わるので、変わるたびに、残りの時間で収め直す */
  const fitOverview = () => {
    mapRef.current?.fitBounds(buildingBounds(buildingOf(shownFloor)), {
      padding: viewingPadding,
      duration: Math.max(0, overviewEnd.current - performance.now()),
      easing: (t) => t * (2 - t),
    })
  }

  // 状態を外で持つので、階と拡大の範囲が変わったら、地図をそれに合わせて動かす
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    moving.current = true
    // 階は図面が消えている間に切り替わるので、動かさずに収め直す
    const floorChanged = fittedFloor.current !== shownFloor
    fittedFloor.current = shownFloor
    if (registered) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const duration = reduceMotion ? 0 : durationMs('move')
      overviewEnd.current = performance.now() + duration
      fitOverview()
      const timer = setTimeout(() => {
        if (placed) onOverview?.(takeMapSnapshot(map, registeredKind, placed))
      }, duration)
      return () => clearTimeout(timer)
    }
    if (area) map.fitBounds(areaBounds(area), { padding: 48, duration: durationMs('move') })
    else map.fitBounds(floorBounds(shownFloor), { padding: floorPadding(showFloorSlider), duration: floorChanged ? 0 : durationMs('expand') })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 登録が済んだあとは placed も種類も変わらない
  }, [shownFloor, area, showFloorSlider, registered])

  const tap = (e: MapLayerMouseEvent) => {
    // ダブルタップでは click が 2 回起きる。拡大の途中のタップで「！」を置かないよう、受け付けない
    if (moving.current) return
    // 切り替わる前の図面を見てタップした位置を、選んだ階の位置として扱わない
    if (phase !== 'idle' || shownFloor !== floor) return
    const point: [number, number] = [e.lngLat.lng, e.lngLat.lat]
    if (!area) {
      setShowArea(true)
      onAreaChange(point)
      return
    }
    onPlace(point)
  }

  return (
    <FloorMap
      floor={floor}
      transition={transition}
      onFloorChange={onFloorChange}
      onTap={tap}
      onMoveEnd={() => {
        moving.current = false
        setShowArea(false)
      }}
      // 拡大する前は、画面の幅が変わっても階の範囲がすべて見えるよう、収め直す
      onResize={() => {
        if (registered) fitOverview()
        else if (!area) mapRef.current?.fitBounds(floorBounds(shownFloor), { padding: floorPadding(showFloorSlider), duration: 0 })
      }}
      mapRef={mapRef}
      // 初めから area があるときは、拡大した表示から始める。縦に低い地図でも同じくらいの縮尺になるよう、上下は余白を空けない
      {...(area && { bounds: areaBounds(area), padding: { top: 0, bottom: 0, left: 48, right: 48 } })}
      showFloorSlider={showFloorSlider}
      className={className}
    >
      {/* レイヤーを足した瞬間には transition が効かないので、レイヤーは置いたままにし、不透明度を変えてフェードさせる */}
      <Source id="placement-area" type="geojson" data={area ? circle(area, AREA_RADIUS) : emptyArea}>
        <Layer
          id="placement-area-fill"
          type="fill"
          paint={{
            'fill-color': colors.primary,
            'fill-opacity': showArea ? AREA_OPACITY : 0,
            'fill-opacity-transition': { duration: durationMs('fade'), delay: 0 },
          }}
        />
      </Source>
      {placed && registered && (
        <Marker key="registered" longitude={placed[0]} latitude={placed[1]} anchor="bottom" offset={[0, DOT_CENTER]}>
          <span className="block origin-bottom transition-[scale,opacity] duration-(--duration-expand) ease-out motion-reduce:transition-none starting:scale-50 starting:opacity-0">
            <MapBikkuri kind={registeredKind} />
          </span>
        </Marker>
      )}
      {placed && !registered && (
        <Marker
          key="placed"
          longitude={placed[0]}
          latitude={placed[1]}
          anchor="bottom"
          // 下の丸の中心を座標に合わせる
          offset={[0, DOT_CENTER]}
        >
          <span role="img" aria-label="置いたびっくり" className="block">
            <MapBikkuri kind={null} />
          </span>
        </Marker>
      )}
    </FloorMap>
  )
}
