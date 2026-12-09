import { toLngLat, type FloorId } from './floors'

export type FloorPinData = {
  id: string
  level: FloorId
  /** [経度, 緯度] */
  position: [number, number]
  title: string
  detail: string
}

// 仮のピン。シールの登録（#11）ができるまでの間に合わせ
export const samplePins: FloorPinData[] = [
  { id: 'p1', level: '1', position: toLngLat(10, 20), title: '廊下の段差', detail: '入口の近くに段差があって、つまずきやすい' },
  { id: 'p2', level: '1', position: toLngLat(60, 33), title: '103 室の扉', detail: '扉が重くて開けにくい' },
  { id: 'p3', level: '2', position: toLngLat(40, 20), title: 'ホワイトボード', detail: 'ホワイトボードの横に油性ペンが置いてある' },
  { id: 'p4', level: '3', position: toLngLat(100, 7), title: '308 室の照明', detail: '照明が 1 つ切れている' },
  { id: 'p5', level: '6', position: toLngLat(165, 20), title: '研究棟の廊下', detail: '床が滑りやすい' },
  { id: 'p6', level: 'R', position: toLngLat(135, 20), title: '連絡通路', detail: '雨の日に水たまりができる' },
]
