export const MAX_COMMENT_LENGTH = 140;

// 絵文字の組み合わせや結合文字を 1 字と数えるため、UTF-16 の長さではなく書記素で数える
const segmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });

/**
 * コメントの字数を、書記素（見た目の 1 文字）で数える。
 * @param comment 利用者が入力したコメント
 * @returns 字数
 */
export function commentLength(comment: string): number {
  return [...segmenter.segment(comment)].length;
}

/**
 * コメントとして登録できるかを判定する。字数は書記素（見た目の 1 文字）で数え、1〜140 字を受け付ける。
 * @param comment 利用者が入力したコメント
 * @returns 登録できるなら true
 */
export function isValidComment(comment: string): boolean {
  const length = commentLength(comment);
  return length >= 1 && length <= MAX_COMMENT_LENGTH;
}
