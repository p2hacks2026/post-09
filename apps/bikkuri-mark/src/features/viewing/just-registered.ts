// 登録した直後の閲覧画面だけ、導入の動きを見せる。登録画面から閲覧画面へは画面の中で移るので、メモリに覚えておく。
// URL（`/?mark=<ID>`）は、タグをかざして登録済みのシールを開いたときと同じなので、URL では見分けられない。
// ページを読み込み直すと消えるので、読み込み直しでは導入を繰り返さない
let registeredId: string | null = null

/** 登録が済んだシールの ID を覚える。閲覧画面へ移る前に呼ぶ */
export function markJustRegistered(id: string) {
  registeredId = id
}

/** そのシールが、登録した直後か */
export function isJustRegistered(id: string | undefined) {
  return id !== undefined && registeredId === id
}

/** 導入を見せ終えたら覚えているものを消す */
export function clearJustRegistered() {
  registeredId = null
}
