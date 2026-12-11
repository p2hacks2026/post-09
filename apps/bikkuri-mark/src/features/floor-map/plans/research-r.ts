import { area, box, stairs, type AreaKind, type FloorDrawing } from '@app/features/floor-map/plan-shapes'

// 研究棟 R 階。平面図がないので、現地の形状と 2 階の平面図から描いた。
// 昇降機 2 から東へ、EV と同じ幅の渡り廊下が、本部棟の体育館の南のモールの西の端まで延びる。
// 長さは、2 階の平面図に写っている本部棟の西の端までの距離
export function researchFloorR(): FloorDrawing {
  const b = (kind: AreaKind, name: string, number: string, edges: [number, number, number, number]) => box('R', kind, name, number, edges)
  const areas = [
    area('R', 'structure', '', '', [[19.07, 6.37], [21.5, 6.37], [21.5, 6.64], [19.07, 6.64]]),
    b('corridor', '渡り廊下', '', [19.31, 6.37, 21.5, 6.64]),
    // R7 から上がる階段 11。位置は R7 の図面と同じ
    stairs('R', [19.556, 6.37, 19.687, 6.49], 'east'),
    b('elevator', 'EV', '', [19.07, 6.37, 19.31, 6.64]),
  ]
  return { areas, doors: [] }
}
