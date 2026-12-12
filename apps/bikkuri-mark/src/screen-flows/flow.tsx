type FlowProps = {
  /** 並べる画面。story の ID と、画面の名前 */
  screens: readonly { storyId: string; label: string }[]
}

/**
 * 流れの中の画面を、スマートフォンの大きさで順に並べる。
 * 画面は表示領域の高さに合わせて並ぶので、1 つずつ iframe に入れて、それぞれに 390 × 844 の表示領域を持たせる
 */
export function Flow({ screens }: FlowProps) {
  return (
    <ol className="flex flex-wrap gap-6 bg-background p-6">
      {screens.map(({ storyId, label }, i) => {
        const src = `iframe.html?id=${encodeURIComponent(storyId)}&viewMode=story`
        return (
          <li key={storyId} className="flex flex-col gap-2">
            <a href={src} target="_blank" rel="noreferrer" className="text-body-s font-bold text-foreground underline">
              {i + 1}. {label}
            </a>
            <iframe title={label} src={src} width={390} height={844} loading="lazy" className="rounded-2xl shadow-overlay" />
          </li>
        )
      })}
    </ol>
  )
}
