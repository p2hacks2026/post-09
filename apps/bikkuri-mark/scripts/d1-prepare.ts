// デプロイの前に、D1 を用意してマイグレーションを適用する。Workers Builds のデプロイとプレビューのコマンドから呼ぶ（docs/develop/deploy.md）
// 使い方: node scripts/d1-prepare.ts production|preview
//
// wrangler.jsonc には database_id を書かない。テンプレートをコピーした人の Cloudflare アカウントで D1 がそれぞれ作られ、
// ID をリポジトリに残さずに済むため。代わりに、ここで ID を調べて、`vite build` が出力した wrangler.json に書き込む。
// プレビュー（wrangler preview）は D1 を自動で作らず、ID がないと D1 を結び付けられないので、本番と同じく ID を書き込む。
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

type D1Binding = {
  binding: string;
  database_name: string;
  database_id?: string;
  migrations_dir?: string;
};

type OutputConfig = {
  d1_databases?: D1Binding[];
  previews?: { d1_databases?: D1Binding[] };
};

const target = process.argv[2];
if (target !== "production" && target !== "preview") {
  throw new Error("Usage: node scripts/d1-prepare.ts production|preview");
}

const wrangler = (args: string[]): string =>
  execFileSync("wrangler", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

const findDatabaseId = (name: string): string | undefined => {
  try {
    const info = JSON.parse(wrangler(["d1", "info", name, "--json"])) as {
      uuid: string;
    };
    return info.uuid;
  } catch (error) {
    // 見つからないときだけ作る。認証やネットワークの失敗で作り直さないよう、ほかの失敗はそのまま投げる
    const { stdout, stderr } = error as { stdout?: unknown; stderr?: unknown };
    const output = `${String(stdout ?? "")}${String(stderr ?? "")}`;
    if (output.includes("Couldn't find a D1 DB")) return undefined;
    throw error;
  }
};

const ensureDatabase = (name: string): string => {
  const existing = findDatabaseId(name);
  if (existing !== undefined) return existing;
  console.log(`Creating D1 database ${name}`);
  wrangler(["d1", "create", name, "--no-update-config"]);
  const created = findDatabaseId(name);
  if (created === undefined) throw new Error(`D1 database ${name} was not found after creation`);
  return created;
};

// `wrangler d1 migrations apply` は、適用先の D1 を設定ファイルの d1_databases から探す。
// プレビューの D1 は previews の下にあって見つからないので、適用のためだけの設定ファイルを一時的に作る
const applyMigrations = (database: D1Binding, databaseId: string, migrationsDir: string) => {
  const configPath = join(mkdtempSync(join(tmpdir(), "d1-prepare-")), "wrangler.json");
  const config = {
    name: "d1-prepare",
    d1_databases: [
      {
        binding: database.binding,
        database_name: database.database_name,
        database_id: databaseId,
        migrations_dir: migrationsDir,
      },
    ],
  };
  writeFileSync(configPath, JSON.stringify(config));
  execFileSync(
    "wrangler",
    ["d1", "migrations", "apply", database.binding, "--remote", "--config", configPath],
    { stdio: "inherit" },
  );
};

// `vite build` が作る .wrangler/deploy/config.json が、デプロイで使う wrangler.json の場所を指す
const redirect = JSON.parse(readFileSync(".wrangler/deploy/config.json", "utf8")) as {
  configPath: string;
};
const outputPath = resolve(".wrangler/deploy", redirect.configPath);
const output = JSON.parse(readFileSync(outputPath, "utf8")) as OutputConfig;
const databases =
  target === "production" ? (output.d1_databases ?? []) : (output.previews?.d1_databases ?? []);

for (const database of databases) {
  const databaseId = database.database_id ?? ensureDatabase(database.database_name);
  database.database_id = databaseId;
  // 出力の wrangler.json では、本番の migrations_dir だけが出力のフォルダからの相対パスに書き換えられている
  const migrationsDir =
    target === "production"
      ? resolve(dirname(outputPath), database.migrations_dir ?? "migrations")
      : resolve(database.migrations_dir ?? "migrations");
  applyMigrations(database, databaseId, migrationsDir);
}

writeFileSync(outputPath, JSON.stringify(output));
