import { createRoute } from "@hono/zod-openapi";
import { problemResponse } from "@worker/error/problem";
import { markIdParam, markListPayload, markPayload } from "@worker/interfaces/payloads/mark";
import { createHandler } from "./handler";

// ルートの定義を API の仕様として先に置く（docs/spec/index.md の「文書の構成」）。
// ハンドラーはまだ実装していないので、例外を投げて 500 を返す
const notImplemented = () => {
  throw new Error("未実装です");
};

const markHandlers = {
  listMarksHandler: createHandler(
    createRoute({
      method: "get",
      path: "/marks",
      tags: ["Mark API"],
      summary: "登録されたすべてのシールを取得する",
      description: [
        "閲覧画面がマーカーを表示するために呼ぶ。",
        "",
        "- 並び順は保証しない",
        "- 階や種類での絞り込みはしない。クエリ文字列は読まず、付いていても無視する",
      ].join("\n"),
      responses: {
        200: {
          description: "登録されたすべてのシール。登録がなければ空の配列",
          content: { "application/json": { schema: markListPayload } },
        },
        500: problemResponse("保存先の読み込みに失敗した"),
      },
    }),
    notImplemented,
  ),
  getMarkHandler: createHandler(
    createRoute({
      method: "get",
      path: "/marks/{id}",
      tags: ["Mark API"],
      summary: "1 枚のシールを取得する",
      description: [
        "登録画面が、開いた時点でシールが登録済みかを確かめるために呼ぶ。未登録のシールには 404 を返す。",
        "",
        "- ID が 256 字を超えるときは、保存先を読まずに 422 を返す",
      ].join("\n"),
      request: { params: markIdParam },
      responses: {
        200: {
          description: "その ID のシールが登録されている",
          content: { "application/json": { schema: markPayload } },
        },
        404: problemResponse("その ID のシールが登録されていない"),
        500: problemResponse("保存先の読み込みに失敗した"),
      },
    }),
    notImplemented,
  ),
  registerMarkHandler: createHandler(
    createRoute({
      method: "post",
      path: "/marks",
      tags: ["Mark API"],
      summary: "シールを登録する",
      description: [
        "登録画面が、びっくりの種類のボタンを押したときに呼ぶ。登録は 1 つのシールにつき 1 回だけで、登録したシールは変更も削除もできない。",
        "",
        "- 409 のときは、保存済みの内容を変えない",
        "- 同時に同じ ID を登録したときは、先に保存したほうに 201、保存できなかったほうに 409 を返す",
        "- 本文が形に合わないときは、同じ ID が登録済みでも、保存先を読まずに 422 を返す",
        "- 本文のうち、形にない項目は無視する",
      ].join("\n"),
      request: {
        body: { required: true, content: { "application/json": { schema: markPayload } } },
      },
      responses: {
        201: {
          description: "登録した。本文は登録したシール",
          content: { "application/json": { schema: markPayload } },
        },
        409: problemResponse("その ID のシールがすでに登録されている"),
        500: problemResponse("保存先への書き込みに失敗した"),
      },
    }),
    notImplemented,
  ),
};

export default markHandlers;
