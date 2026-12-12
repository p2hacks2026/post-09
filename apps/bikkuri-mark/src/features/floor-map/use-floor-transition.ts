import { useEffect, useState } from 'react'
import { durationMs } from '@app/lib/duration'
import type { FloorId } from './floors'

/** 階の切り替えの進み具合 */
export type FloorTransition = {
  /** いま地図に表示している階。選んだ階に切り替わるまでは、元の階のまま */
  shownFloor: FloorId
  /** idle は切り替えていない間、out は元の階を消している間、in は切り替えた階を出している間 */
  phase: 'idle' | 'out' | 'in'
}

/**
 * 選んだ階への切り替えを、エレベーターの動きに合わせて進める。
 * かごの扉が閉まるのを待ち、かごが動く時間の前半で元の階を消し、後半で行き先の階を出す。
 * 途中で選び直したときは、消えかけの表示のまま、新しい行き先への切り替えをやり直す
 * @param floor 選んだ階
 * @returns 表示している階と段階
 */
export function useFloorTransition(floor: FloorId): FloorTransition {
  const [transition, setTransition] = useState<FloorTransition>({ shownFloor: floor, phase: 'idle' })
  const settled = transition.shownFloor === floor && transition.phase === 'idle'
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion && !settled) setTransition({ shownFloor: floor, phase: 'idle' })

  useEffect(() => {
    if (reduceMotion || settled) return
    let timer: ReturnType<typeof setTimeout>
    // 次のタイマーは、前のタイマーが動いてから作る。まとめて作ると、遅い環境で続けて動き、途中の段階が画面に出ない
    const wait = (ms: number, next: () => void) => {
      timer = setTimeout(next, ms)
    }
    const fadeMs = durationMs('fade')
    wait(durationMs('interaction'), () => {
      setTransition((now) => ({ ...now, phase: 'out' }))
      wait(fadeMs, () => {
        setTransition({ shownFloor: floor, phase: 'in' })
        wait(fadeMs, () => setTransition({ shownFloor: floor, phase: 'idle' }))
      })
    })
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 階を選び直したときだけやり直す。settled を入れると、途中でタイマーが止まる
  }, [floor, reduceMotion])

  return transition
}
