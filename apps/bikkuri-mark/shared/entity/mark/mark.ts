/** 階の ID。研究棟の 1 階は 6、2 階は 7、3 階は R と呼ぶ（部屋番号とエレベーターの案内に合わせる） */
export const floorIds = ["1", "2", "3", "4", "5", "6", "7", "R"] as const;
export type FloorId = (typeof floorIds)[number];

/** びっくりの種類 */
export const markKinds = ["abunai", "kaiketsu"] as const;
export type MarkKind = (typeof markKinds)[number];

/** シールの ID の最大の長さ（UTF-16 のコード単位） */
export const MAX_ID_LENGTH = 256;

/** 登録されたシール */
export interface Mark {
  id: string;
  floor: FloorId;
  /** 図面上の位置 [x, y]。地図で選んだ位置の座標で、実在の緯度・経度とは対応しない */
  position: [number, number];
  kind: MarkKind;
  comment: string;
}
