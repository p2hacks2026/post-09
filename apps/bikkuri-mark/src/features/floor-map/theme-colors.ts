// 地図のレイヤーの色は CSS ではなくスタイルの値なので、theme.css の変数を読んで渡す
export function themeColors() {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string) => style.getPropertyValue(name).trim()
  return {
    background: read('--background'),
    foreground: read('--foreground'),
    line: read('--line'),
    muted: read('--muted-foreground'),
    surface: read('--surface-hover'),
  }
}
