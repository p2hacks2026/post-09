/** theme.css の `--duration-*` を、ミリ秒の数値で返す。タイマーや地図の動きなど、CSS の外で時間を使うときに読む */
export function durationMs(name: 'interaction' | 'fade' | 'expand' | 'move'): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--duration-${name}`))
}
