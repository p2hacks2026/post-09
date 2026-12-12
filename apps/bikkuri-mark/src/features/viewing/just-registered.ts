import type { MapSnapshotData } from '@app/features/floor-map/take-map-snapshot'
import type { ViewingMark } from '@app/features/floor-map/viewing-map'

// 登録した直後の閲覧画面だけ、導入の動きを見せる。登録画面から閲覧画面へは画面の中で移るので、メモリに覚えておく。
// URL（`/?mark=<ID>`）は、タグをかざして登録済みのシールを開いたときと同じなので、URL では見分けられない。
// ページを読み込み直すと消えるので、読み込み直しでは導入を繰り返さない
type Registered = { mark: ViewingMark; snapshot: MapSnapshotData | null }

let registered: Registered | null = null

/** 登録が済んだびっくりと、移る直前の地図の絵を覚える。閲覧画面へ移る前に呼ぶ */
export function markJustRegistered(mark: ViewingMark, snapshot: MapSnapshotData | null = null) {
  registered = { mark, snapshot }
}

/** そのシールが登録した直後なら、覚えているものを返す。閲覧画面は、一覧の取得を待たずに登録したびっくりを表示する */
export function justRegistered(id: string | undefined) {
  return registered?.mark.id === id ? registered : null
}

/** 導入を見せ終えたら覚えているものを消す */
export function clearJustRegistered() {
  registered = null
}
