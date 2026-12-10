import type { MarkKind } from '@shared/entity/mark/mark'

/** びっくりの種類ごとに、画面に出す名前。種類は `markKinds`（shared/entity/mark/mark.ts）に足し、名前をここに足す */
export const bikkuriKinds = {
  abunai: '危ないよ',
  kaiketsu: 'かいけつして',
} as const satisfies Record<MarkKind, string>
