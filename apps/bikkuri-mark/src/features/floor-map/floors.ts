import type { FeatureCollection, LineString, Point, Polygon } from 'geojson'
import { floorIds, type FloorId } from '@shared/entity/mark/mark'
import { SPAN, toDegrees, toLngLat, toMeters, type AreaFeature, type AreaKind, type AreaProperties, type FloorDrawing, type Flight } from './plan-shapes'
import { mainFloor1 } from './plans/main-1'
import { mainFloor2 } from './plans/main-2'
import { mainFloor3 } from './plans/main-3'
import { mainFloor4 } from './plans/main-4'
import { mainFloor5 } from './plans/main-5'
import { researchFloor6 } from './plans/research-6'
import { researchFloor7 } from './plans/research-7'
import { researchFloorR } from './plans/research-r'

// 階の値は API と同じものを使う（docs/spec/データ/シール.md）
export { floorIds, type FloorId }
export { toLngLat, toMeters } from './plan-shapes'

// 研究棟の階は、1 階が R6、2 階が R7、3 階が RF と表示する。R6 と R7 は研究棟の部屋番号に、RF はエレベーターの案内に合わせた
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


// 階ごとの図面は plans/ に 1 階 1 ファイルで書く。先に並べた場所ほど下に描く
const drawings: FloorDrawing[] = [
  mainFloor3(),
  mainFloor1(),
  mainFloor2(),
  mainFloor4(),
  mainFloor5(),
  researchFloor6(),
  researchFloor7(),
  researchFloorR(),
]

export const floorPlan: FeatureCollection<Polygon, AreaProperties> = {
  type: 'FeatureCollection',
  features: drawings.flatMap((drawing) => drawing.areas),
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

function boxOf(f: AreaFeature): [number, number, number, number] {
  const ring = f.geometry.coordinates[0] ?? []
  const lngs = ring.map(([lng = 0]) => lng)
  const lats = ring.map(([, lat = 0]) => lat)
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)]
}

/** 文字の高さ（メートル）の上限。部屋に収まらないときは、収まるまで小さくする */
const maxLabelSize: Record<AreaKind, number> = { structure: 1, corridor: 2.5, room: 1, wc: 1, elevator: 0.8, stairs: 1, terrace: 1 }

// 文字の幅を、文字の高さを 1 とした値で見積もる。英数字と記号は全角の文字より細い
function textWidth(line: string): number {
  return [...line].reduce((n, c) => n + (/[\x20-\x7e]/.test(c) ? 0.6 : 1), 0)
}

const isKatakana = (c: string) => /[゠-ヿ]/.test(c)

/**
 * 名前を 2 行に折る位置。カタカナと漢字の境目（コンピュータ／教室）か、漢字だけなら真ん中（研究／実験室）。
 * カタカナだけの名前は、語の切れ目が分からないので折らない
 */
function breakName(name: string): string[] | undefined {
  const chars = [...name]
  if (chars.length < 4) return undefined
  const at = chars.findIndex((c, i) => i > 0 && isKatakana(c) !== isKatakana(chars[i - 1] ?? ''))
  if (at < 0 && chars.every(isKatakana)) return undefined
  const split = at > 0 ? at : Math.floor(chars.length / 2)
  return [chars.slice(0, split).join(''), chars.slice(split).join('')]
}

/**
 * 名前の行の組み方と文字の高さ（メートル）を決める。1 行と 2 行のうち、文字を大きく書ける方を選ぶ
 * @param width 場所の幅（メートル）
 * @param height 場所の高さ（メートル）
 */
function layoutLabel(kind: AreaKind, name: string, number: string | undefined, width: number, height: number) {
  const candidates = [[name], breakName(name)].filter((lines) => lines !== undefined)
  const fitted = candidates.map((nameLines) => {
    const lines = number ? [...nameLines, number] : nameLines
    const widest = Math.max(...lines.map(textWidth))
    // 四角の線に文字が触れないよう、幅と高さの 8 割に収める
    const size = Math.min(maxLabelSize[kind], (width * 0.8) / widest, (height * 0.8) / (lines.length * LABEL_LINE_HEIGHT))
    return { text: lines.join('\n'), size }
  })
  return fitted.reduce((best, c) => (c.size > best.size ? c : best))
}

/** 名前の行の高さ（文字の高さに対する比）。地図の text-line-height にも同じ値を渡す */
export const LABEL_LINE_HEIGHT = 1.25

type LabelProperties = { level: FloorId; kind: AreaKind; text: string; size: number }

function labelPoints(): FeatureCollection<Point, LabelProperties> {
  const features = floorPlan.features
    .filter((f) => f.properties.name !== '')
    .map((f) => {
      const [west, south, east, north] = f.properties.labelBox ?? boxOf(f)
      const [x0, y0] = toMeters(west, south)
      const [x1, y1] = toMeters(east, north)
      const { level, kind, name, number } = f.properties
      return {
        type: 'Feature' as const,
        properties: { level, kind, ...layoutLabel(kind, name, number, x1 - x0, y1 - y0) },
        geometry: { type: 'Point' as const, coordinates: [(west + east) / 2, (south + north) / 2] },
        group: `${level}/${kind}/${name}`,
      }
    })
  // 同じ階の同じ名前の場所（教員室どうしなど）は、部屋の幅が少し違っても文字の大きさをそろえる
  const smallest = new Map<string, number>()
  for (const f of features) smallest.set(f.group, Math.min(smallest.get(f.group) ?? Infinity, f.properties.size))
  return {
    type: 'FeatureCollection',
    features: features.map(({ group, ...f }) => ({ ...f, properties: { ...f.properties, size: smallest.get(group) ?? f.properties.size } })),
  }
}

/**
 * 場所の名前を描く位置。名前のある場所ごとに、labelBox か外接する四角形の中心に置く。
 * text は名前（長い名前は 2 行に折る）と、その下の行に部屋番号。size は文字の高さ（メートル）
 */
export const roomLabelPoints = labelPoints()

/** 段の線の間隔（メートル）。どの階段も同じ間隔で引き、段の幅をそろえる */
const TREAD_DEPTH = 0.3

/**
 * ドア。壁の線の上に床の色の線を重ねて、壁が開いているように見せる。
 * 部屋の入り口は描かず、入り口が読み取れないと通れる道が分からない場所にだけ置く。
 * outside は建物の外につながる辺で、背景の色の線を重ねて壁の線を消す
 */
export const doors: FeatureCollection<LineString, { level: FloorId; outside: boolean }> = {
  type: 'FeatureCollection',
  features: drawings.flatMap((drawing) => {
    const level = drawing.areas[0]?.properties.level
    if (!level) return []
    const opened = [...drawing.doors.map((ends) => ({ ends, outside: false })), ...(drawing.openEdges ?? []).map((ends) => ({ ends, outside: true }))]
    return opened.map(({ ends, outside }) => ({
      type: 'Feature' as const,
      properties: { level, outside },
      geometry: { type: 'LineString' as const, coordinates: ends.map(([east, north]) => toLngLat(east * SPAN, north * SPAN)) },
    }))
  }),
}

/** 階段の段を表す線。上り下りする向きに直交する線を、TREAD_DEPTH おきに引く */
export const stairTreads: FeatureCollection<LineString, { level: FloorId }> = {
  type: 'FeatureCollection',
  features: floorPlan.features
    .filter((f) => f.properties.kind === 'stairs')
    .flatMap((f) => {
      const [west, south, east, north] = boxOf(f)
      const alongEast = f.properties.climb === 'east'
      const step = toDegrees(TREAD_DEPTH)
      const flights: Flight[] = f.properties.flights ?? [alongEast ? [west, east] : [south, north]]
      return flights.flatMap(([from, to, crossFrom = alongEast ? south : west, crossTo = alongEast ? north : east]) => {
        const count = Math.floor((to - from) / step)
        // 余りを両端に分け、線が段のある部分の中央に寄るようにする
        const start = from + (to - from - count * step) / 2
        return Array.from({ length: count + 1 }, (_, i) => {
          const at = start + i * step
          const coordinates = alongEast ? [[at, crossFrom], [at, crossTo]] : [[crossFrom, at], [crossTo, at]]
          return { type: 'Feature' as const, properties: { level: f.properties.level }, geometry: { type: 'LineString' as const, coordinates } }
        })
      })
    }),
}
