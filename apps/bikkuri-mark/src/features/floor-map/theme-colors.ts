// 地図のレイヤーの色は CSS ではなくスタイルの値なので、theme.css の変数を読んで渡す
export function themeColors() {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string) => style.getPropertyValue(name).trim()
  return {
    // 地図は白地に、通路をクリーム色で塗る（Figma の図面）
    background: read('--surface'),
    foreground: read('--foreground'),
    line: read('--line'),
    muted: read('--muted-foreground'),
    primary: read('--primary'),
    elevator: read('--map-elevator'),
    surface: read('--cream-50'),
  }
}
