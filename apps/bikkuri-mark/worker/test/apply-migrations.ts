import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";

// テストのファイルごとに、D1 をマイグレーションを適用した状態にする。適用済みのものは飛ばされる
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
