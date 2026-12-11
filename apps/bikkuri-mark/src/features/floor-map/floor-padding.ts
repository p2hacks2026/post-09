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
