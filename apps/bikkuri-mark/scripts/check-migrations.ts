export type Risk = { rule: string; line: number; text: string };

const rules: { rule: string; test: (line: string) => boolean }[] = [
  { rule: "drop", test: (line) => /\bDROP\b/i.test(line) },
  { rule: "rename", test: (line) => /\bRENAME\b/i.test(line) },
  { rule: "recreate", test: (line) => /\b__new_/.test(line) },
  // 外部キーの ON UPDATE / ON DELETE に反応しないよう、文の先頭だけを見る
  { rule: "update-delete", test: (line) => /^\s*(UPDATE|DELETE)\b/i.test(line) },
  // すでに行がある表に DEFAULT のない NOT NULL 列は足せず、適用が失敗する
  {
    rule: "not-null-without-default",
    test: (line) => /\bALTER\s+TABLE\b.*\bADD\b/i.test(line) && /\bNOT\s+NULL\b/i.test(line) && !/\bDEFAULT\b/i.test(line),
  },
];

export const findRisks = (sql: string): Risk[] =>
  sql.split("\n").flatMap((text, index) =>
    rules.filter(({ test }) => test(text)).map(({ rule }) => ({ rule, line: index + 1, text: text.trim() })),
  );

// ここから下は CI（.github/workflows/bikkuri-mark.yml）から呼ぶコマンド。
// 使い方: node scripts/check-migrations.ts <書き出すファイル> <PR で足した .sql>...
// チェックリストを書き出し、検出したものがあれば終了コード 1 で終わる
const labels: Record<string, string> = {
  drop: "`DROP` がない",
  rename: "`RENAME` がない",
  recreate: "表の作り直し（`__new_` で始まる表）がない",
  "update-delete": "`UPDATE` と `DELETE` がない",
  "not-null-without-default": "`NOT NULL` で `DEFAULT` のない `ADD COLUMN` がない",
};

// SQL はバッククォートを含むので、2 つのバッククォートで囲んでコードとして表示する
const code = (text: string) => `\`\` ${text} \`\``;

const buildChecklist = (files: { path: string; sql: string }[]): { body: string; failed: boolean } => {
  const risks = files.flatMap(({ path, sql }) => findRisks(sql).map((risk) => ({ ...risk, path })));
  const names = files.map(({ path }) => path.split("/").at(-1) ?? path);
  const lines = ["<!-- bikkuri-mark-migrations -->", "## マイグレーションのチェックリスト", "", "### SQL の自動検査"];
  for (const [rule, label] of Object.entries(labels)) {
    const found = risks.filter((risk) => risk.rule === rule);
    lines.push(`- [${found.length === 0 ? "x" : " "}] ${label}`);
    for (const risk of found) lines.push(`  - \`${risk.path}:${risk.line}\` ${code(risk.text)}`);
  }
  if (risks.length > 0) {
    lines.push(
      "",
      "### 見つかったものへの対応",
      "- [ ] 消したり変えたりする理由を PR に書いた",
      "- [ ] 消えたり変わったりするデータを PR に書いた",
      "- [ ] 今の本番のコードが、消す列や表を使っていないことを確かめた",
    );
  }
  lines.push(
    "",
    "### 本番に適用する（マージの前）",
    "- [ ] `apps/bikkuri-mark` で `pnpm db:migrate:remote` を実行した",
    ...names.map((name) => `- [ ] \`Migrations to be applied:\` の表に \`${name}\` がある`),
    "- [ ] `Migrations to be applied:` の表に、上のほかのファイルがない",
    `- [ ] \`About to apply ${names.length} migration(s)\` の確認に \`y\` と答えた`,
    ...names.map((name) => `- [ ] 適用後の表で、\`${name}\` の \`status\` が \`✅\` である`),
    "",
    "### マージのあと",
    "- [ ] PR をマージした",
    "- [ ] Workers Builds のビルドの履歴で、デプロイが成功したことを確かめた",
    "- [ ] 本番で、この変更が関わる画面が動くことを確かめた",
  );
  return { body: `${lines.join("\n")}\n`, failed: risks.length > 0 };
};

if (import.meta.main) {
  const { readFileSync, writeFileSync } = await import("node:fs");
  const [out, ...paths] = process.argv.slice(2);
  if (out === undefined) throw new Error("Usage: node scripts/check-migrations.ts <out> <sql files>...");
  if (paths.length > 0) {
    const { body, failed } = buildChecklist(paths.map((path) => ({ path, sql: readFileSync(path, "utf8") })));
    writeFileSync(out, body);
    if (failed) process.exitCode = 1;
  }
}
