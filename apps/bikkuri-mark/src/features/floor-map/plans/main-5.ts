import { box, type FloorDrawing } from '../plan-shapes'

// 本部棟 5 階。まだ図面を起こしていないので、建物の外形だけを四角で描く。
// 外形は 3 階と同じにし、棟の範囲（buildingBounds）を 3 階に合わせる
export function mainFloor5(): FloorDrawing {
  return { areas: [box('5', 'room', '', '', [0, 0, 8, 10])], doors: [] }
}
