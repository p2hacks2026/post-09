# lint で確かめること

`pnpm lint` は、層の向きの import（[api.md](api.md) の「層の分け方」）のほかに、次のことを確かめます。ルールは `eslint/local-rules.js` にあり、どのファイルに掛けるかは `eslint.config.js` で決めています。

| ルール | 対象 | 確かめること |
|---|---|---|
| `local/effect-run-at-edge` | `worker/interfaces/` のほかの Worker のコード | `Effect.runPromise` などで Effect を実行しない。実行するのはハンドラー（`createEffectHandler`） |
| `local/no-throw` | `worker/interfaces/` のほかの Worker のコード | `throw` と `try`/`catch` を使わない。失敗は `Effect.fail` で返し、例外は `Effect.tryPromise`（D1 なら `tryDatabase`）で Effect に変える |
| `local/no-fetch` | service のほかの Worker のコードと、画面 | `fetch` を直接呼ばない。Worker の外部への通信は service に置き、画面は `apiClient` を使う |
| `local/domain-pure` | domain | 今の時刻（`Date.now()`、引数のない `new Date()`）、乱数、`fetch`、`async` を使わない。要る値はユースケースから引数で渡す |
| `local/domain-has-test` | domain | ファイルごとに、隣にテスト（`<名前>.test.ts`）を置く |
| `local/require-tsdoc` | Worker のコード | export する関数に TSDoc を書く。何をする関数かの説明と、引数ごとの `@param`、値を返すなら `@returns` が要る。domain では `@example` も要る |

テストのファイルは上のルールの対象になりません。ハンドラーは関数でなく `createRoute` の定義との組を export するので、TSDoc は要りません。ルートの説明は `createRoute` の `summary` と `description` に書きます。
