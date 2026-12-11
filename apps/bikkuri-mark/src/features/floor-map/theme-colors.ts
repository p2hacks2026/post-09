// 地図のレイヤーの色は CSS ではなくスタイルの値なので、theme.css の変数を読んで渡す
export function themeColors() {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string) => style.getPropertyValue(name).trim()
  return {
    background: read('--background'),
    foreground: read('--foreground'),
    muted: read('--muted-foreground'),
    mapFloor: read('--map-floor'),
    mapRoom: read('--map-room'),
    mapLine: read('--map-line'),
    mapLabel: read('--map-label'),
    mapElevator: read('--map-elevator'),
    mapWall: read('--map-wall'),
  }
}
