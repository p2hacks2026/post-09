import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson'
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

/**
 * room は部屋、corridor はモールや廊下、スタジオなど歩いて通れる場所。
 * structure は階の建物の外形で、ほかの場所の下に敷き、外周の線を引く。隣り合う場所は壁の中心の線を共有させ、外形の中に隙間を残さない
 */
type AreaKind = 'structure' | 'room' | 'corridor' | 'wc' | 'stairs' | 'elevator'

/**
 * name は地図に描く名前。名前を描かない場所は空にする。number は部屋番号で、名前の下に描く。
 * labelBox は名前を置く範囲 [西, 南, 東, 北]（経度、緯度）。L 字の部屋で、外接する四角形の中心が部屋の端に寄るときに書く
 */
type AreaProperties = {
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

type Flight = [from: number, to: number] | [from: number, to: number, crossFrom: number, crossTo: number]

/** east は東西に、north は南北に上り下りする */
type Climb = 'east' | 'north'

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

// 本部棟は柱が格子状に並んでいて、壁や部屋の境目も柱の線に乗っていることが多い。
// そのため本部棟の図面は、柱の間隔（1 スパン）を単位にして、南西の角の柱からの位置で書く。
// 1 スパンの長さは、柱（0.95 m 角）と、柱の間の窓ガラス 8 枚（両端が 1.0 m、ほかが 1.2 m）を足したもの。
// 図面の柱の四角や体育館のコートから測ると 11〜12.5 m になるが、描き方の誤差が大きいので使わない
const SPAN = 10.15

type Spans = [east: number, north: number]

function area(level: FloorId, kind: AreaKind, name: string, number: string, corners: Spans[], labelBox?: [number, number, number, number]): AreaFeature {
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
function stairs(level: FloorId, edges: [number, number, number, number] | Spans[], climb: Climb, flights?: Flight[]): AreaFeature {
  const f = typeof edges[0] === 'number' ? box(level, 'stairs', '', '', edges as [number, number, number, number]) : area(level, 'stairs', '', '', edges as Spans[])
  const toAxis = (v: number) => toDegrees(v * SPAN)
  return { ...f, properties: { ...f.properties, climb, ...(flights && { flights: flights.map((flight) => flight.map(toAxis) as Flight) }) } }
}

/** 西、南、東、北の端（スパン）で四角形を作る */
function box(level: FloorId, kind: AreaKind, name: string, number: string, [west, south, east, north]: [number, number, number, number]) {
  return area(level, kind, name, number, [[west, south], [east, south], [east, north], [west, north]])
}

// 本部棟 3 階。紙の平面図（右が北）を、北が上になるように読み替えた。
// 西側の吹き抜けと、建物の外の階段は描かない
function mainFloor3(): AreaFeature[] {
  const b = (kind: AreaKind, name: string, number: string, edges: [number, number, number, number]) => box('3', kind, name, number, edges)
  return [
    // 建物の外形。西側の吹き抜けと、その北の閲覧室の西は含めない。最初に置き、ほかの場所の下に描く
    area('3', 'structure', '', '', [[0, 2.9], [0, 10], [3, 10], [3, 9.1], [8, 9.1], [8, 0], [7, 0], [7, 2.9]]),
    b('corridor', 'モール', '', [0, 6, 7, 7]),
    b('corridor', 'エントランスホール', '', [7, 6, 8, 7]),
    b('corridor', 'スタジオ5', '', [0, 2.9, 2.1, 4]),
    b('corridor', 'ラウンジ4', '', [2.1, 2.9, 2.7, 4]),
    b('corridor', '', '', [2.7, 3.1, 3, 6]),
    b('corridor', 'スタジオ6', '', [3, 2.9, 6, 4]),
    b('corridor', 'ラウンジ5', '', [6, 2.9, 6.7, 4]),
    b('corridor', '', '', [6.7, 3.1, 7, 6]),
    b('corridor', '', '', [0, 4.85, 6.7, 5]),
    b('corridor', 'ブリッジ2', '', [6, 1, 6.15, 2.9]),
    b('corridor', '', '', [2.75, 7, 3, 10]),
    // 廊下 8。東の端は風除室 1 で外に出る
    b('corridor', '', '', [6, 7, 6.25, 9.1]),
    // 警備員室の南を通り、廊下 8 から車庫の手前まで続く廊下
    b('corridor', '', '', [6.25, 8.55, 7.5, 8.65]),
    // 廊下 9（映像音響スタジオの東）
    b('corridor', '', '', [5.55, 8, 6, 8.15]),
    // 階段 11 の階段室の入り口
    b('corridor', '', '', [6.7, 7, 7, 7.25]),

    b('corridor', '', '', [0, 4, 0.15, 4.85]),
    b('room', '', '', [0.15, 4, 0.3, 4.4]),
    b('room', '教員室', '335', [0.3, 4, 0.65, 4.4]),
    b('room', '教員室', '334', [0.65, 4, 1, 4.5]),
    b('room', '教員室', '333', [1, 4, 1.3, 4.5]),
    b('room', '教員室', '332', [1.3, 4, 1.65, 4.5]),
    b('room', '教員室', '331', [1.65, 4, 2, 4.5]),
    area('3', 'room', '研究実験室', '354・355', [[0.15, 4.4], [0.15, 4.85], [1, 4.85], [1, 4.5], [0.65, 4.5], [0.65, 4.4]], [0.15, 4.4, 1, 4.85]),
    b('room', '研究実験室', '351〜353', [1, 4.5, 2, 4.85]),
    b('room', '', '', [2, 4, 2.7, 4.25]),
    b('wc', 'WC', '', [2, 4.25, 2.25, 4.85]),
    b('wc', 'WC', '', [2.25, 4.25, 2.7, 4.85]),
    b('room', '後期院生室', '330', [3, 4, 3.3, 4.5]),
    b('room', '教員室', '329', [3.3, 4, 3.65, 4.5]),
    b('room', '教員室', '328', [3.65, 4, 4, 4.5]),
    b('room', '教員室', '327', [4, 4, 4.3, 4.5]),
    b('room', '教員室', '326', [4.3, 4, 4.65, 4.5]),
    b('room', '教員室', '325', [4.65, 4, 5, 4.5]),
    b('room', '教員室', '324', [5, 4, 5.3, 4.5]),
    b('room', '教員室', '323', [5.3, 4, 5.65, 4.5]),
    b('room', '前期院生室', '322', [5.65, 4, 6, 4.5]),
    b('room', '学科室', '321', [6, 4, 6.3, 4.5]),
    b('room', '', '', [6.3, 4, 6.7, 4.5]),
    b('room', '研究実験室', '348〜350', [3, 4.5, 4, 4.85]),
    b('room', '研究実験室', '345〜347', [4, 4.5, 5, 4.85]),
    b('room', '研究実験室', '343・344', [5, 4.5, 5.65, 4.85]),
    b('room', '印刷室', '', [5.65, 4.5, 6, 4.85]),
    b('wc', 'WC', '', [6, 4.5, 6.25, 4.85]),
    b('wc', 'WC', '', [6.25, 4.5, 6.7, 4.85]),

    b('room', '大講義室', '', [0, 5, 2, 6]),
    b('room', 'リア調整室', '', [2, 5, 2.3, 6]),
    b('room', '心理学実験室', '', [2.3, 5, 2.7, 6]),
    b('room', 'コンピュータ教室', '365', [3, 5, 4, 6]),
    b('room', 'コンピュータ教室', '364', [4, 5, 5, 6]),
    b('room', 'コンピュータ教室', '363', [5, 5, 6, 6]),
    b('wc', 'WC', '', [6, 5, 6.35, 6]),
    b('room', 'ATM', '', [6.35, 5, 6.7, 6]),

    b('room', '閲覧室', '', [7, 0, 8, 3]),
    area('3', 'room', '開架書庫', '', [[7, 3], [7, 5], [7.4, 5], [7.4, 4], [8, 4], [8, 3]], [7, 3, 8, 4]),
    b('room', '閉架書庫', '', [7.4, 4, 8, 5]),
    b('room', '図書館事務室', '', [7, 5, 8, 6]),

    b('room', '体育館', '', [0, 7, 2, 10]),
    // 体育館の東の並び。北へ順に、器具庫のブロック、西と廊下 7 をつなぐ通路、放送室と階段 14、WC 16〜18。
    // WC 18 と WC 17 の間が、廊下 7 から WC 16〜18 に入る前室。北のトレーニング室との間は厚い壁
    b('room', '器具庫', '', [2, 7, 2.5, 7.35]),
    b('room', '', '', [2.5, 7, 2.75, 7.35]),
    b('room', '', '', [2, 7.35, 2.75, 7.85]),
    b('corridor', '', '', [2, 7.85, 2.75, 7.95]),
    b('room', '放送室', '', [2, 7.95, 2.25, 8.25]),
    b('room', '', '', [2, 8.25, 2.2, 8.6]),
    b('wc', 'WC', '', [2.2, 8.25, 2.5, 8.6]),
    b('wc', 'WC', '', [2.5, 8.25, 2.75, 8.5]),
    b('corridor', '', '', [2.5, 8.5, 2.75, 8.7]),
    b('room', '', '', [2, 8.6, 2.2, 9]),
    area('3', 'wc', 'WC', '', [[2.2, 8.6], [2.5, 8.6], [2.5, 8.7], [2.75, 8.7], [2.75, 9], [2.2, 9]], [2.2, 8.7, 2.75, 9]),
    b('room', 'トレーニング室', '', [2, 9, 2.75, 10]),
    b('room', '工房前室', '', [3, 7, 3.8, 7.6]),
    area('3', 'room', '工房', '', [[3, 7.6], [3, 8.3], [3.35, 8.3], [3.35, 9.1], [4, 9.1], [4, 7], [3.8, 7], [3.8, 7.6]], [3.35, 7.6, 4, 9.1]),
    b('room', '溶接室', '', [3, 8.3, 3.35, 8.65]),
    b('room', '木工室', '', [3, 8.65, 3.35, 9.1]),
    // 工房の南の壁沿いの小部屋
    b('room', '', '', [3.8, 7.15, 4, 7.75]),
    b('room', '技官室', '', [3.8, 7.75, 4, 8]),
    b('room', '', '', [3.8, 8, 4, 8.3]),
    b('room', '', '', [3.8, 8.3, 4, 8.8]),
    b('room', 'エレクトロニクス工房', '', [4, 7, 5, 9.1]),
    // エレクトロニクス工房の北の壁沿いの小部屋
    b('room', '', '', [4.8, 7.15, 5, 7.75]),
    b('room', '', '', [4.8, 7.75, 5, 8.3]),
    b('room', '', '', [4.8, 8.3, 5, 8.9]),
    b('room', '社会連携センター', '', [5, 7, 6, 8]),
    b('room', '', '', [5.8, 7.15, 6, 7.75]),
    b('room', '映像音響スタジオ', '', [5, 8, 5.55, 8.7]),
    b('room', '調整室', '', [5.55, 8.15, 5.8, 8.7]),
    b('room', '', '', [5.8, 8.15, 6, 8.7]),
    b('room', '医務室', '', [5, 8.7, 6, 9.1]),

    // WC 19・20 の並び。西から、小部屋、WC 19、WC 20、倉庫 2 つ
    b('room', '', '', [6.25, 7, 6.7, 7.2]),
    b('wc', 'WC', '', [6.25, 7.2, 6.7, 7.55]),
    b('wc', 'WC', '', [6.25, 7.55, 6.7, 7.8]),
    b('room', '', '', [6.25, 7.8, 6.5, 8]),
    b('room', '', '', [6.5, 7.8, 6.7, 8]),
    b('room', '暗室', '', [6.25, 8, 6.45, 8.3]),
    b('room', '女子更衣室', '', [6.25, 8.3, 6.45, 8.55]),
    b('room', '男子更衣室', '', [6.45, 8, 6.7, 8.55]),
    b('room', '', '', [6.7, 8, 7, 8.55]),
    b('room', '', '', [6.7, 7.6, 7, 8]),
    b('room', '警備員室', '', [6.25, 8.65, 7, 9.1]),
    b('room', 'メンテナンス控室', '', [7, 8.65, 7.5, 9.1]),
    b('room', '', '', [7, 8.35, 7.5, 8.55]),
    b('room', '', '', [7.5, 8.35, 8, 8.5]),
    b('room', '車庫', '', [7.5, 8.5, 8, 9.1]),
    b('elevator', '', '', [7.85, 8.5, 7.95, 8.6]),
    b('room', 'ミュージアム', '', [7, 7, 8, 8.35]),

    // 階段 7 と 8 は、段の途中に踊り場がある。段の南の端より先（2.9〜3.1）は別の階なので、段の線を引かない
    stairs('3', [2.7, 2.9, 3, 3.8], 'north', [[3.1, 3.4], [3.5, 3.8]]),
    stairs('3', [6.7, 2.9, 7, 3.8], 'north', [[3.1, 3.4], [3.5, 3.8]]),
    stairs('3', [2.35, 6.4, 2.55, 6.5], 'east'),
    stairs('3', [6.35, 6.4, 6.55, 6.5], 'east'),
    stairs('3', [2.3, 3, 2.5, 3.15], 'east'),
    stairs('3', [6.3, 3, 6.5, 3.15], 'east'),
    // 階段 11 は、段の先の破断線より北（7.45〜7.6）が別の階なので、段の線を引かない
    stairs('3', [6.7, 7.25, 7, 7.6], 'north', [[7.25, 7.45]]),
    // 廊下 9 の途中の小さな階段
    stairs('3', [5.6, 8, 5.7, 8.15], 'east'),
    // 階段 14 は、南の壁のドア（doors）から下の階側の踊り場に入り、中央の壁で南北に分かれた 2 列を、東の端の踊り場で折り返す。
    // 下の階側の踊り場は、南の列の段より西。南の帯は厚い壁で、ドアはこれを抜けて踊り場に入る。
    // 壁はドアの両側で、線で囲んだ壁の塊にする
    stairs('3', [2.25, 8.05, 2.75, 8.25], 'east', [[2.4, 2.62, 8.05, 8.14], [2.4, 2.62, 8.15, 8.25]]),
    b('structure', '', '', [2.25, 8.14, 2.62, 8.15]),
    b('structure', '', '', [2.25, 7.95, 2.3, 8.05]),
    b('structure', '', '', [2.38, 7.95, 2.75, 8.05]),
    b('corridor', '', '', [2.3, 7.95, 2.38, 8.05]),
    b('elevator', 'EV', '', [5.8, 6.35, 6, 6.6]),
    b('elevator', 'EV', '', [6.15, 1.5, 6.35, 1.7]),
  ]
}

export const floorPlan: FeatureCollection<Polygon, AreaProperties> = {
  type: 'FeatureCollection',
  features: [
    ...mainFloor3(),
    // まだ図面を起こしていない階は、建物の外形だけを四角で描く。
    // 本部棟は 3 階と同じ外形にし、棟の範囲（buildingBounds）を 3 階に合わせる。研究棟の位置は仮
    ...(['1', '2', '4', '5'] as const).map((level) => box(level, 'room', '', '', [0, 0, 8, 10])),
    ...(['6', '7', 'R'] as const).map((level) => rect(level, 'room', '', 150, 0, 60, 40)),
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

function boxOf(f: AreaFeature): [number, number, number, number] {
  const ring = f.geometry.coordinates[0] ?? []
  const lngs = ring.map(([lng = 0]) => lng)
  const lats = ring.map(([, lat = 0]) => lat)
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)]
}

/** 文字の高さ（メートル）の上限。部屋に収まらないときは、収まるまで小さくする */
const maxLabelSize: Record<AreaKind, number> = { structure: 1, corridor: 2.5, room: 1, wc: 1, elevator: 0.8, stairs: 1 }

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

/** 階段の段を表す線。上り下りする向きに直交する線を、TREAD_DEPTH おきに引く */
/**
 * ドア。壁の線の上に床の色の線を重ねて、壁が開いているように見せる。
 * 部屋の入り口は描かず、入り口が読み取れないと通れる道が分からない場所にだけ置く
 */
const doorEdges: [level: FloorId, from: Spans, to: Spans][] = [
  // 南の通路から、厚い壁を抜けて階段 14 に入るドア
  ['3', [2.3, 8.05], [2.38, 8.05]],
]

export const doors: FeatureCollection<LineString, { level: FloorId }> = {
  type: 'FeatureCollection',
  features: doorEdges.map(([level, ...ends]) => ({
    type: 'Feature',
    properties: { level },
    geometry: { type: 'LineString', coordinates: ends.map(([east, north]) => toLngLat(east * SPAN, north * SPAN)) },
  })),
}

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
