import { Effect } from "effect";
import type { Platform } from "@shared/entity/platform/platform";

/**
 * この Worker が動くプラットフォームの情報を返す。
 *
 * @returns プラットフォームの名前を持つ値で成功する Effect
 */
export const getPlatform = (): Effect.Effect<Platform> => {
  return Effect.succeed({ name: "Cloudflare" });
};
