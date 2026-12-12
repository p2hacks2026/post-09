// 地図のレイヤーの色は CSS ではなくスタイルの値なので、theme.css の変数を読んで渡す
export function themeColors() {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string) => style.getPropertyValue(name).trim()
  return {
    foreground: read('--foreground'),
    muted: read('--muted-foreground'),
    primary: read('--primary'),
    mapOutside: read('--map-outside'),
    mapFloor: read('--map-floor'),
    mapRoom: read('--map-room'),
    mapLine: read('--map-line'),
    mapLineWidth: Number(read('--map-line-width')),
    mapOutlineWidth: Number(read('--map-outline-width')),
    mapLabel: read('--map-label'),
    mapElevator: read('--map-elevator'),
  }
}
