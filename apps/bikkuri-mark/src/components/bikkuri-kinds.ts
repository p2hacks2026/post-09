import type { MarkKind } from '@shared/entity/mark/mark'

/** びっくりの種類ごとに、画面に出す名前。種類は `markKinds`（shared/entity/mark/mark.ts）に足し、名前をここに足す */
export const bikkuriKinds = {
  abunai: '危ない',
  tsukaenai: '使えない',
  magirawashii: '紛らわしい',
} as const satisfies Record<MarkKind, string>

/** 種類を選ぶ人に、どんなときに選ぶかを伝える説明 */
export const bikkuriDescriptions = {
  abunai: '安全を脅かしている',
  tsukaenai: '行動を妨げている',
  magirawashii: '行動を誤りそう',
} as const satisfies Record<MarkKind, string>

/** 種類ごとの「！」の塗り（Tailwind のクラス）。コンポーネントのファイルに置くと、react-refresh のルールに触れる */
export const bikkuriMarkFills = {
  abunai: 'fill-kind-abunai',
  tsukaenai: 'fill-kind-tsukaenai',
  magirawashii: 'fill-kind-magirawashii',
} as const satisfies Record<MarkKind, string>
