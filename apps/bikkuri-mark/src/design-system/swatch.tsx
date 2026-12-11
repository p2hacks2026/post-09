import type { ReactNode } from 'react'

/** 色の見本。ドキュメントのページの表で、色を見せるために使う */
export function Chip({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-block',
        width: 18,
        height: 18,
        marginRight: 8,
        verticalAlign: '-4px',
        borderRadius: 4,
        background: color,
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.15)',
      }}
    />
  )
}

/** 表のセルに入れる、コードの表示。変数の名前も値も、この表示にそろえる */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code
      style={{
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '85%',
        padding: '1px 5px',
        borderRadius: 3,
        background: 'rgba(0,0,0,0.04)',
        border: '1px solid rgba(0,0,0,0.08)',
      }}
    >
      {children}
    </code>
  )
}

/** 色の見本と、変数の名前を並べたもの。変数のセルは、どの表でもこの形にする */
export function Var({ name }: { name: string }) {
  return (
    <>
      <Chip color={`var(${name})`} />
      <Code>{name}</Code>
    </>
  )
}

/** 前景と背景の組み合わせの見本 */
export function Pair({ fg, bg, children }: { fg: string; bg: string; children?: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 4,
        color: `var(${fg})`,
        background: `var(${bg})`,
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.15)',
      }}
    >
      {children ?? 'Aa あ'}
    </span>
  )
}

/** 文字の見本。役割ごとの書体、大きさ、太さで描く */
export function Text({
  font,
  size,
  weight,
  line,
  children,
}: {
  font: 'display' | 'sans'
  size: number
  weight: number
  line?: number
  children: ReactNode
}) {
  return (
    <span
      style={{
        fontFamily: font === 'display' ? 'var(--font-display)' : 'var(--font-sans)',
        fontSize: size,
        fontWeight: weight,
        lineHeight: line ? `${line}px` : 1.3,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}

/** 角丸と影の見本 */
export function Box({
  radius = 0,
  shadow = 'inset 0 0 0 1px rgba(0,0,0,0.12)',
  bg = 'var(--surface)',
  width = 72,
  height = 40,
}: {
  radius?: number
  shadow?: string
  bg?: string
  width?: number
  height?: number
}) {
  return (
    <span
      style={{ display: 'inline-block', width, height, borderRadius: radius, background: bg, boxShadow: shadow, verticalAlign: 'middle' }}
    />
  )
}
