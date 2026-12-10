// 見間違えやすい 0、1、i、l、o と、大文字を除く。シールの発行のツールも、この定数で ID を作る
export const MARK_ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const MARK_ID_LENGTH = 12;

export const MARK_ID_PATTERN = new RegExp(`^[${MARK_ID_ALPHABET}]{${MARK_ID_LENGTH}}$`);

export function isValidMarkId(id: string): boolean {
  return MARK_ID_PATTERN.test(id);
}
