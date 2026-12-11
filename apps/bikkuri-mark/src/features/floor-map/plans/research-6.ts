import { rect, type FloorDrawing } from '../plan-shapes'

// 研究棟 6 階。まだ図面を起こしていないので、建物の外形だけを四角で描く。位置は仮
export function researchFloor6(): FloorDrawing {
  return { areas: [rect('6', 'room', '', 150, 0, 60, 40)], doors: [] }
}
