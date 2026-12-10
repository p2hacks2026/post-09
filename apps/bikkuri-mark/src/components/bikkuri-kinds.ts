/** びっくりの種類と、画面に出す名前。種類を足すときはここに足す */
export const bikkuriKinds = {
  abunai: '危ないよ',
  kaiketsu: 'かいけつして',
} as const

export type BikkuriKind = keyof typeof bikkuriKinds

export const bikkuriKindIds = Object.keys(bikkuriKinds) as BikkuriKind[]
