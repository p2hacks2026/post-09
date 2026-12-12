import { cn } from './utils'

/** 見せるか隠すかを、フェードで切り替えるクラス。隠すときは visibility も変え、フェードが終わってから読み上げとフォーカスから外す */
export function fade(visible: boolean) {
  return cn(
    'transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
    visible ? 'visible opacity-100' : 'invisible opacity-0',
  )
}

/** 橙の面と、その上に立つ「！」を、少し上げてから下げるときの時間と緩急。「！」が面に立ったまま動くよう、両方に付ける */
export const SURFACE_DROP = 'duration-(--duration-move) ease-(--ease-anticipate)'
/** 面が下がる動きを見せるため、「！」を消すのと、次の画面の地図を出すのを、動きの後半まで遅らせる */
export const SURFACE_DROP_DELAY = 'delay-(--duration-fade)'
