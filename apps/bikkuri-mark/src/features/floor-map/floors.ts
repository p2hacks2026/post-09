import type { Feature, FeatureCollection, Point, Polygon } from 'geojson'
import { floorIds, type FloorId } from '@shared/entity/mark/mark'

// 階の値は API と同じものを使う（docs/spec/データ/シール.md）
export { floorIds, type FloorId }

// 研究棟を 6 階・7 階と呼ぶ人は少ないので、表示では研究棟に R を付ける
export const floorLabels: Record<FloorId, string> = {
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': 'R6',
  '7': 'R7',
  R: 'RF',
}

/** 棟ごとの階。下の階から順に並べる。エレベーターは棟ごとに分かれている */
export const buildings = [
  ['1', '2', '3', '4', '5'],
  ['6', '7', 'R'],
] as const satisfies readonly (readonly FloorId[])[]

type AreaKind = 'room' | 'corridor' | 'elevator'

type AreaProperties = { level: FloorId; kind: AreaKind; name: string }

type AreaFeature = Feature<Polygon, AreaProperties>

// 正確な緯度・経度は要らないので、図面をメートルで書き、緯度・経度 0 度の近くに置く。
// 建物の大きさでは Web Mercator の歪みは見た目に出ない（docs/notes/floor-map/maplibre-findings.md の 4）
const EARTH_RADIUS = 6378137
const toDegrees = (meters: number) => (meters / EARTH_RADIUS) * (180 / Math.PI)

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

function rect(level: FloorId, kind: AreaKind, name: string, x: number, y: number, w: number, h: number): AreaFeature {
  return {
    type: 'Feature',
    properties: { level, kind, name },
    geometry: {
      type: 'Polygon',
      coordinates: [[toLngLat(x, y), toLngLat(x + w, y), toLngLat(x + w, y + h), toLngLat(x, y + h), toLngLat(x, y)]],
    },
  }
}

// 仮の図面。本部棟は x 0〜120 m、研究棟は x 150〜210 m に置く。写真から図面を作るまでの間に合わせ
function mainFloor(level: FloorId): AreaFeature[] {
  const rooms = [0, 1, 2, 3, 4].flatMap((i) => [
    rect(level, 'room', `${level}${String(i * 2 + 1).padStart(2, '0')}`, i * 24, 26, 22, 14),
    rect(level, 'room', `${level}${String(i * 2 + 2).padStart(2, '0')}`, i * 24, 0, 22, 14),
  ])
  return [rect(level, 'corridor', '廊下', 0, 16, 118, 8), ...rooms, rect(level, 'elevator', 'エレベーター', 112, 26, 6, 6)]
}

function researchFloor(level: FloorId): AreaFeature[] {
  const rooms = [0, 1, 2].flatMap((i) => [
    rect(level, 'room', `R${level}${String(i * 2 + 1).padStart(2, '0')}`, 150 + i * 20, 26, 18, 14),
    rect(level, 'room', `R${level}${String(i * 2 + 2).padStart(2, '0')}`, 150 + i * 20, 0, 18, 14),
  ])
  return [rect(level, 'corridor', '廊下', 150, 16, 60, 8), ...rooms, rect(level, 'elevator', 'エレベーター', 150, 26, 6, 6)]
}

// R 階（研究棟の 3 階）は廊下とエレベーターだけで、本部棟の 3 階とつながっている
function roofFloor(): AreaFeature[] {
  return [
    rect('R', 'corridor', '連絡通路', 120, 16, 30, 8),
    rect('R', 'corridor', '廊下', 150, 16, 60, 8),
    rect('R', 'elevator', 'エレベーター', 150, 26, 6, 6),
  ]
}

export const floorPlan: FeatureCollection<Polygon, AreaProperties> = {
  type: 'FeatureCollection',
  features: [
    ...(['1', '2', '3', '4', '5'] as const).flatMap(mainFloor),
    ...(['6', '7'] as const).flatMap(researchFloor),
    ...roofFloor(),
  ],
}

/** 階の全体を囲む範囲 [西, 南, 東, 北] */
export function floorBounds(level: FloorId): [number, number, number, number] {
  const points = floorPlan.features.filter((f) => f.properties.level === level).flatMap((f) => f.geometry.coordinates[0] ?? [])
  const lngs = points.map(([lng = 0]) => lng)
  const lats = points.map(([, lat = 0]) => lat)
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)]
}

/**
 * 階が属する棟の番号（buildings の添字）
 * @param level 階
 * @returns 棟の番号
 */
export function buildingOf(level: FloorId): number {
  return buildings.findIndex((floors) => (floors as readonly FloorId[]).includes(level))
}

/**
 * 棟のすべての階を合わせて囲む範囲 [西, 南, 東, 北]
 * @param building 棟の番号（buildings の添字）
 * @returns 範囲
 */
export function buildingBounds(building: number): [number, number, number, number] {
  const all = (buildings[building] ?? []).map(floorBounds)
  return [
    Math.min(...all.map((b) => b[0])),
    Math.min(...all.map((b) => b[1])),
    Math.max(...all.map((b) => b[2])),
    Math.max(...all.map((b) => b[3])),
  ]
}

/** 部屋番号を描く位置。部屋ごとに、名前と階を持つ点を中心に置く */
export const roomLabelPoints: FeatureCollection<Point, { level: FloorId; name: string }> = {
  type: 'FeatureCollection',
  features: floorPlan.features
    .filter((f) => f.properties.kind === 'room')
    .map((f) => {
      // 四角形の部屋だけなので、頂点の平均を中心にする。閉じるための最後の頂点は数えない
      const corners = (f.geometry.coordinates[0] ?? []).slice(0, -1)
      const lng = corners.reduce((n, [x = 0]) => n + x, 0) / corners.length
      const lat = corners.reduce((n, [, y = 0]) => n + y, 0) / corners.length
      return {
        type: 'Feature',
        properties: { level: f.properties.level, name: f.properties.name },
        geometry: { type: 'Point', coordinates: [lng, lat] },
      }
    }),
}
