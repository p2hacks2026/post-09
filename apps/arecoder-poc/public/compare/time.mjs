export function formatTime(seconds) {
  return `+${seconds.toFixed(3)}`;
}

// 終了は null の他に undefined も来るため、厳密比較にしない。
export function formatChunkTime([start, end]) {
  if (end == null) {
    return formatTime(start);
  }
  return `${formatTime(start)}〜${formatTime(end)}`;
}
