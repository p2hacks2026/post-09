import type { Feature, Polygon } from 'geojson'
import type { FloorId } from '@shared/entity/mark/mark'

/**
 * room は部屋、corridor はモールや廊下、スタジオなど歩いて通れる場所。
 * terrace は屋外のテラス。部屋と同じように線で囲み、塗りは建物の外と同じ背景の色にする。
 * structure は階の建物の外形で、ほかの場所の下に敷き、外周の線を引く。隣り合う場所は壁の中心の線を共有させ、外形の中に隙間を残さない
 */
export type AreaKind = 'structure' | 'room' | 'corridor' | 'wc' | 'stairs' | 'elevator' | 'terrace'

/**
 * name は地図に描く名前。名前を描かない場所は空にする。number は部屋番号で、名前の下に描く。
 * labelBox は名前を置く範囲 [西, 南, 東, 北]（経度、緯度）。L 字の部屋で、外接する四角形の中心が部屋の端に寄るときに書く
 */
export type AreaProperties = {
  level: FloorId
  kind: AreaKind
  name: string
  number?: string
  labelBox?: [number, number, number, number]
  /** 階段を上り下りする向き。段の線はこの向きに直交させて引く */
  climb?: Climb
  /**
   * 段のある部分。上り下りする向きの範囲（経度か緯度）で、ないところは踊り場。書かなければ階段の全体に段がある。
   * 3 つめと 4 つめは段の線を引く横幅の範囲で、折り返し階段のように列が並ぶときに書く。書かなければ階段の幅の全体に引く
   */
  flights?: Flight[]
}

export type Flight = [from: number, to: number] | [from: number, to: number, crossFrom: number, crossTo: number]

/** east は東西に、north は南北に上り下りする */
export type Climb = 'east' | 'north'

export type AreaFeature = Feature<Polygon, AreaProperties>

// 正確な緯度・経度は要らないので、図面をメートルで書き、緯度・経度 0 度の近くに置く。
// 建物の大きさでは Web Mercator の歪みは見た目に出ない（docs/notes/floor-map/maplibre-findings.md の 4）
const EARTH_RADIUS = 6378137
export const toDegrees = (meters: number) => (meters / EARTH_RADIUS) * (180 / Math.PI)

/**
 * 図面の座標（メートル。x は東、y は北）を [経度, 緯度] にする。
 * 登録したシールの位置はこの値のまま保存しているので、式を変えると保存済みの位置がずれる
 */
export function toLngLat(x: number, y: number): [number, number] {
  return [toDegrees(x), toDegrees(y)]
}

/** [経度, 緯度] を図面の座標（メートル）にする */
export function toMeters(lng: number, lat: number): [number, number] {
  const k = (EARTH_RADIUS * Math.PI) / 180
  return [lng * k, lat * k]
}

export function rect(level: FloorId, kind: AreaKind, name: string, x: number, y: number, w: number, h: number): AreaFeature {
  return {
    type: 'Feature',
    properties: { level, kind, name },
    geometry: {
      type: 'Polygon',
      coordinates: [[toLngLat(x, y), toLngLat(x + w, y), toLngLat(x + w, y + h), toLngLat(x, y + h), toLngLat(x, y)]],
    },
  }
}

// 本部棟は柱が格子状に並んでいて、壁や部屋の境目も柱の線に乗っていることが多い。
// そのため本部棟の図面は、柱の間隔（1 スパン）を単位にして、南西の角の柱からの位置で書く。
// 1 スパンの長さは、柱（0.95 m 角）と、柱の間の窓ガラス 8 枚（両端が 1.0 m、ほかが 1.2 m）を足したもの。
// 図面の柱の四角や体育館のコートから測ると 11〜12.5 m になるが、描き方の誤差が大きいので使わない
export const SPAN = 10.15

export type Spans = [east: number, north: number]

export function area(level: FloorId, kind: AreaKind, name: string, number: string, corners: Spans[], labelBox?: [number, number, number, number]): AreaFeature {
  const ring = [...corners, corners[0] ?? [0, 0]].map(([east, north]) => toLngLat(east * SPAN, north * SPAN))
  const box = labelBox && ([...toLngLat(labelBox[0] * SPAN, labelBox[1] * SPAN), ...toLngLat(labelBox[2] * SPAN, labelBox[3] * SPAN)] as [number, number, number, number])
  return {
    type: 'Feature',
    properties: { level, kind, name, ...(number && { number }), ...(box && { labelBox: box }) },
    geometry: { type: 'Polygon', coordinates: [ring] },
  }
}

/**
 * 階段。範囲は踊り場を含めた階段の全体にし、四角でなければ角の並びで書く
 * @param flights 段のある部分（スパン）。書き方は AreaProperties の flights と同じ
 */
export function stairs(level: FloorId, edges: [number, number, number, number] | Spans[], climb: Climb, flights?: Flight[]): AreaFeature {
  const f = typeof edges[0] === 'number' ? box(level, 'stairs', '', '', edges as [number, number, number, number]) : area(level, 'stairs', '', '', edges as Spans[])
  const toAxis = (v: number) => toDegrees(v * SPAN)
  return { ...f, properties: { ...f.properties, climb, ...(flights && { flights: flights.map((flight) => flight.map(toAxis) as Flight) }) } }
}

/** 西、南、東、北の端（スパン）で四角形を作る */
export function box(level: FloorId, kind: AreaKind, name: string, number: string, [west, south, east, north]: [number, number, number, number]) {
  return area(level, kind, name, number, [[west, south], [east, south], [east, north], [west, north]])
}

/**
 * 1 つの階の図面。doors は、ドアを開ける壁の線の上の 2 点（スパン）。
 * openEdges は、テラスが建物の外につながっていて壁がない辺の 2 点で、そこの外周の線を消す
 */
export type FloorDrawing = { areas: AreaFeature[]; doors: [from: Spans, to: Spans][]; openEdges?: [from: Spans, to: Spans][] }
