import app from "@worker/interfaces/server";
import { markRedirect } from "@worker/interfaces/handlers/mark-redirect";

// /mark/<ID> は利用者のブラウザが直接開く URL で、API（/api/v1）とはエラーの返し方が違うので、別の Hono に振り分ける
export default {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const handler = pathname.startsWith("/mark/") ? markRedirect : app;
    return handler.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
