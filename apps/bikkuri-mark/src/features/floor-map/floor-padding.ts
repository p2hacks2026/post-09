import { CLOSED_PIN_HEIGHT } from './map-bikkuri'

const FLOOR_MARGIN = 24
/** 地図の右端に重ねたスライダーが占める幅（px）。スライダーの幅 56px（昇降路 48px とパネルの余白）と、右の余白 8px */
export const SLIDER_SPACE = 56 + 8

/**
 * 階の全体を地図に収めるときの余白。スライダーを出しているときは、図面がその下に入らないよう右を広げる。
 * @param showFloorSlider 階のスライダーを出しているか
 * @returns fitBounds の padding
 */
export function floorPadding(showFloorSlider: boolean) {
  return { top: FLOOR_MARGIN, bottom: FLOOR_MARGIN, left: FLOOR_MARGIN, right: FLOOR_MARGIN + (showFloorSlider ? SLIDER_SPACE : 0) }
}

/**
 * 閲覧用の地図に棟の全体を収めるときの余白。マーカーは座標から上に伸びるので、図面の上端のマーカーが閉じたまま地図の上にはみ出さないよう、
 * 上の余白を閉じた形の高さの分だけ広げる。登録画面の地図も、登録が済むとこの構図まで引いて、閲覧画面につなぐ
 */
export const viewingPadding = { ...floorPadding(true), top: FLOOR_MARGIN + CLOSED_PIN_HEIGHT }
