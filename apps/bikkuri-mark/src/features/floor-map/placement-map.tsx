import { Layer, Marker, Source, type MapRef } from '@vis.gl/react-maplibre'
import type { Feature, FeatureCollection, Polygon } from 'geojson'
import type { MapLayerMouseEvent } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BIKKURI_DOT_FROM_BOTTOM } from '@app/components/bikkuri-shape'
import { durationMs } from '@app/lib/duration'
import { FloorMap } from './floor-map'
import { floorPadding } from './floor-padding'
import { FloorPin } from './floor-pin'
import { themeColors } from './theme-colors'
import { floorBounds, toLngLat, toMeters, type FloorId } from './floors'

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
  /** 表示する階 */
  floor: FloorId
  /** 拡大した範囲の中心 [経度, 緯度]。null なら階の全体を表示する */
  area: [number, number] | null
  /** 置いた「！」の位置 [経度, 緯度] */
  placed: [number, number] | null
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
export function PlacementMap({ floor, area, placed, onFloorChange, onAreaChange, onPlace, showFloorSlider = true, className }: PlacementMapProps) {
  const mapRef = useRef<MapRef>(null)
  const moving = useRef(false)
  const [showArea, setShowArea] = useState(false)
  const colors = useMemo(() => themeColors(), [])
  const fadeMs = useMemo(() => durationMs('fade'), [])

  // 状態を外で持つので、階と拡大の範囲が変わったら、地図をそれに合わせて動かす
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    moving.current = true
    if (area) map.fitBounds(areaBounds(area), { padding: 48, duration: durationMs('move') })
    else map.fitBounds(floorBounds(floor), { padding: floorPadding(showFloorSlider), duration: durationMs('expand') })
  }, [floor, area, showFloorSlider])

  const tap = (e: MapLayerMouseEvent) => {
    // ダブルタップでは click が 2 回起きる。拡大の途中のタップで「！」を置かないよう、受け付けない
    if (moving.current) return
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
      onFloorChange={onFloorChange}
      onTap={tap}
      onMoveEnd={() => {
        moving.current = false
        setShowArea(false)
      }}
      // 拡大する前は、画面の幅が変わっても階の範囲がすべて見えるよう、収め直す
      onResize={() => {
        if (!area) mapRef.current?.fitBounds(floorBounds(floor), { padding: floorPadding(showFloorSlider), duration: 0 })
      }}
      mapRef={mapRef}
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
            'fill-opacity-transition': { duration: fadeMs, delay: 0 },
          }}
        />
      </Source>
      {placed && (
        <Marker
          longitude={placed[0]}
          latitude={placed[1]}
          anchor="bottom"
          // 下の丸の中心を座標に合わせる
          offset={[0, BIKKURI_DOT_FROM_BOTTOM]}
        >
          <FloorPin label="置いたびっくり" />
        </Marker>
      )}
    </FloorMap>
  )
}
