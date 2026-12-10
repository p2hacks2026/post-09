import { z } from "@hono/zod-openapi";
import { isValidComment } from "@shared/entity/mark/comment";
import { floorIds, markKinds, MAX_ID_LENGTH } from "@shared/entity/mark/mark";

// コメントは書記素で 140 字まで。書記素 1 字は UTF-16 で何単位にもなりうるので、書記素で数える前に、
// 巨大な文字列を UTF-16 の長さで断る。140 字の絵文字の組み合わせ（1 字で十数単位）が収まる大きさにする
const MAX_COMMENT_UTF16_LENGTH = 4096;

export const markIdParam = z.object({
  id: z
    .string()
    .min(1)
    .max(MAX_ID_LENGTH)
    .openapi({
      param: { name: "id", in: "path" },
      description: "シールの ID。デコードした文字列の長さを UTF-16 のコード単位で数える。大文字と小文字を区別し、正規化せずに完全一致で照合する",
      example: "abc123",
    }),
});

export const markPayload = z
  .object({
    id: z.string().min(1).max(MAX_ID_LENGTH).openapi({
      description: "シールの ID。シールの NFC タグに書き込んだ URL `/mark/<ID>` の `<ID>`。長さは UTF-16 のコード単位で数える",
      example: "abc123",
    }),
    floor: z.enum(floorIds).openapi({
      description: "階。`1`〜`5` は本部棟の 1〜5 階、`6` と `7` は研究棟の 1 階と 2 階（R6、R7）、`R` は研究棟の 3 階（RF）",
      example: "1",
    }),
    position: z.tuple([z.number(), z.number()]).openapi({
      description:
        "図面上の位置 [x, y]。地図の座標で、x は地図の経度、y は緯度にあたる。図面は、東西と南北をメートルで測った平面を、原点が経度・緯度 0 度になるよう `src/features/floor-map/floors.ts` の `toLngLat` で地図に置いたもので、実在の場所とは対応しない。`PlacementMap` が返す座標は、この値になっている。どちらも有限の数",
      example: [0.0001, 0.0002],
    }),
    kind: z.enum(markKinds).openapi({
      description: "びっくりの種類。`abunai` は「危ないよ」、`kaiketsu` は「かいけつして」",
      example: "abunai",
    }),
    comment: z
      .string()
      .max(MAX_COMMENT_UTF16_LENGTH)
      .refine(isValidComment, { message: "コメントは書記素で数えて 1〜140 字にしてください" })
      .openapi({
        description:
          "びっくりの内容。書記素（拡張書記素クラスター）で数えて 1〜140 字。空白と改行も 1 字と数え、前後の空白は取り除かない",
        example: "段差があります",
      }),
  })
  .openapi("Mark");

export const markListPayload = z.object({
  marks: z.array(markPayload),
});
