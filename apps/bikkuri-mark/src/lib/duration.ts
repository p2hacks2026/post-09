/**
 * theme.css の `--duration-*` を、ミリ秒の数値で返す。タイマーや地図の動きなど、CSS の外で時間を使うときに読む。
 * CSS の読み込みより先に呼ぶと変数が空で読めず、NaN になる。setTimeout に NaN を渡すと 0 になるので、描画の中で読んで固定せず、
 * 使う直前に読む。CSS の transition には、数値にせず `var(--duration-fade)` をそのまま渡す。
 * 本番ビルドの CSS は minify で 400ms を .4s のように秒に書き換えるので、単位を見て換算する
 */
export function durationMs(name: 'interaction' | 'fade' | 'expand' | 'move'): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--duration-${name}`).trim()
  const n = Number.parseFloat(value)
  return value.endsWith('ms') ? n : n * 1000
}
