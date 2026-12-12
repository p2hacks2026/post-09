import type { ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { Bikkuri, DOT_CENTER_RATIO, EDGE } from '@app/components/bikkuri'

/** 地図に置く「！」の高さ（px、縁を含まない） */
const SIZE = 70
/** 下端から丸の中心までの高さ（px）。地図に置くときにこの分だけ下にずらし、丸の中心で位置を指す */
export const DOT_CENTER = SIZE * DOT_CENTER_RATIO
/** 閉じた形が、丸の中心から上に伸びる高さ（px） */
export const CLOSED_PIN_HEIGHT = SIZE + EDGE - DOT_CENTER

type MapBikkuriProps = {
  /** びっくりの種類。種類を選ぶ前は null */
  kind: MarkKind | null
  /** true にすると、棒を吹き出しに広げて children を表示する */
  open?: boolean
  /** 開いたときに吹き出しの中に表示するもの */
  children?: ReactNode
}

/** 地図に置く「！」。登録画面と閲覧画面で同じ大きさにする */
export function MapBikkuri(props: MapBikkuriProps) {
  return <Bikkuri size={`${SIZE}px`} outlined {...props} />
}
