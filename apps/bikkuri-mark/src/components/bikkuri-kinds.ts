import type { MarkKind } from '@shared/entity/mark/mark'

/** びっくりの種類ごとに、画面に出す名前。種類は `markKinds`（shared/entity/mark/mark.ts）に足し、名前をここに足す */
export const bikkuriKinds = {
  abunai: '危ないよ',
  kaiketsu: 'かいけつして',
} as const satisfies Record<MarkKind, string>

/** 種類ごとの「！」の塗り（Tailwind のクラス）。コンポーネントのファイルに置くと、react-refresh のルールに触れる */
export const bikkuriMarkFills = {
  abunai: 'fill-kind-abunai',
  kaiketsu: 'fill-kind-kaiketsu',
} as const satisfies Record<MarkKind, string>
