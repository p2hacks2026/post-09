import type { Mark } from '@shared/entity/mark/mark'
import { floorBounds, type FloorId } from '@app/features/floor-map/floors'
import { clearJustRegistered, markJustRegistered } from '@app/features/viewing/just-registered'

/** 階の範囲の中の位置。x と y は、範囲の左下を 0、右上を 1 とした割合 */
export function at(floor: FloorId, x: number, y: number): [number, number] {
  const [west, south, east, north] = floorBounds(floor)
  return [west + (east - west) * x, south + (north - south) * y]
}

/** 登録の流れで登録するシールの ID */
export const NEW_MARK_ID = 'k7m2x9qa4hzp'
export const NEW_MARK_POSITION = at('1', 0.45, 0.5)
export const NEW_MARK_COMMENT = 'ホワイトボードペンがカスカスで、ほとんど書けない'

const sampleMarks: Mark[] = [
  { id: 'pen', floor: '1', position: at('1', 0.25, 0.35), kind: 'abunai', comment: '油性ペンが置きっぱなしで、キャップが外れている' },
  { id: 'printer', floor: '1', position: at('1', 0.62, 0.42), kind: 'tsukaenai', comment: 'プリンターの紙がいつも切れている' },
  { id: 'door', floor: '1', position: at('1', 0.75, 0.2), kind: 'magirawashii', comment: '押すドアなのに、引く形の取っ手が付いている' },
  { id: 'stairs', floor: '2', position: at('2', 0.5, 0.5), kind: 'abunai', comment: '照明が暗くて、夜は足元がほとんど見えない' },
]

const newMark: Mark = { id: NEW_MARK_ID, floor: '1', position: NEW_MARK_POSITION, kind: 'tsukaenai', comment: NEW_MARK_COMMENT }

type MockOptions = {
  /** 登録する API の応答。'offline' は応答がないことを表す */
  post?: 'ok' | 'offline' | 'error'
  /** true にすると、登録した直後として始める */
  justRegistered?: boolean
}

/**
 * シールの API を、Storybook の中だけで動く見本に置き換える。story を見るたびに D1 に登録しないようにするため。
 * story の `beforeEach` に渡す。返す関数で元に戻す
 */
export function mockMarksApi({ post = 'ok', justRegistered = false }: MockOptions = {}) {
  return () => {
    const marks = justRegistered ? [...sampleMarks, newMark] : [...sampleMarks]
    const original = window.fetch
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)
      if (!url.includes('/api/v1/marks')) return original(input, init)
      if (init?.method !== 'POST') return Response.json({ marks })
      if (post === 'offline') throw new TypeError('Failed to fetch')
      if (post === 'error') return Response.json({}, { status: 500 })
      const mark = JSON.parse(String(init.body)) as Mark
      marks.push(mark)
      return Response.json(mark, { status: 201 })
    }
    if (justRegistered) markJustRegistered(NEW_MARK_ID)
    else clearJustRegistered()
    return () => {
      window.fetch = original
      clearJustRegistered()
    }
  }
}
