# あ検知 PoC

ブラウザの音声認識で、驚いたりひらめいたりしたときに出る語（「あっ」「えっ」「なるほど」など）を検知できるかを確かめるための検証用ページ。検知したら画面に「あ！」と出す。製品ではない。

## 仕組み

- Web Speech API の `SpeechRecognition`（`lang: "ja-JP"`、`continuous`、`interimResults`）で音声を文字にする
- 認識結果を kuromoji.js（IPA 辞書）で形態素解析する。トークンの品詞と表層形の組が `public/exclamation-candidates.csv` にあり、その語の分類を画面上部で選んでいれば、検知とする
  - CSV は、IPA 辞書の感動詞とフィラーから、驚きや気づきに使う語を抜き出したもの。列は「品詞,表層形,読み,分類,理由」で、分類は「驚き」「気づき」「感動」「要検討」のどれか
  - 照合は品詞と表層形の完全一致。そのため、kuromoji が CSV と違う品詞や形に分けた語（「あれっ」→ `あれ/名詞 っ/動詞`、「ア」→ `ア/名詞`、「あー」→ `あー/フィラー`）は検知しない
  - 分類の初期値は「驚き」「気づき」。選んだ内容はブラウザの localStorage に保存する
- 検知したら画面中央に「あ！」を出し、約 1 秒でフェードアウトさせる。続けて検知したら最初から出し直す
- 同じ認識結果は interim から final まで何度も届くので、結果ごとに検知済みの語の数を覚え、それを超えた分だけ出す
- 画面下部に、final の結果と、新たに検知した interim の結果を、時刻・テキスト・トークンと品詞の形で出す
- 「診断」にチェックを入れると、すべての interim の結果と、認識のイベント（`start`、`audiostart`、`speechstart`、`end` など）もログに出す。イベントには、何回目のセッションかと、そのセッションで `start()` を呼んでからの経過時間を付ける
- ログは「ログをコピー」でクリップボードに、「ログを保存」でテキストファイルに、古いものから順に書き出せる。画面には新しい 200 行だけを出すが、書き出すのは「ログを消す」を押してからのすべての行
- 「端末上で認識する」にチェックを入れると、`processLocally = true` にして、Chrome の端末上で認識させる。日本語の言語パックの状態（`SpeechRecognition.available()` の結果）を表示し、「言語パックを入れる」で `SpeechRecognition.install()` を呼ぶ
- 「言語パックの診断」で、言語（`ja-JP`、`en-US`）と品質（指定なし、`command`、`dictation`、`conversation`）の組み合わせごとの `available()` の結果をログに一覧で出し、選んだ組み合わせで `install()` を呼べる
- 「全部 0 の区間を測る」で、マイクの音（ブラウザのエコー除去などは切る）のサンプルが全部 0 になる区間を測り、1 秒以上続いた区間の長さをログに出す。Chrome は全部 0 の音声が 10 秒以上続くと端末上の認識エンジン（SODA）を破棄し、音が戻ると作り直すため
- 入力が「マイク」で「録音する」にチェックがあれば、認識と同時にマイクの音を録音する。停止後に「録音を保存」で保存できる。ログには、録音を始めた時刻の行が出る
- 入力を「録音を流す」にすると、選んだ録音を頭から実時間で再生し、その音声トラックを `recognition.start(track)` に渡して認識させる。再生が終わると停止する

`processLocally` を指定しないとき、端末で処理するかサーバーで処理するかはブラウザが選ぶ。

## 構成

```text
public/              静的アセットとして配信するディレクトリ（wrangler.jsonc の assets.directory）
  index.html         ページ本体
  exclamation-candidates.csv  検知する語の一覧
  vendor/kuromoji.js kuromoji 0.1.2 の build/kuromoji.js を写したもの
  dict/*.dat.gz      kuromoji 0.1.2 の IPA 辞書を写したもの
scripts/copy-assets.mjs  node_modules/kuromoji から上の 2 つを public/ に写し直す
wrangler.jsonc       Worker のコードを持たない、静的アセットだけの Workers の設定
```

`public/vendor/` と `public/dict/` はリポジトリに入れている。デプロイのときにビルドの手順を要らなくするため。kuromoji を更新したときは `pnpm copy-assets` で写し直してコミットする。

辞書は 12 ファイルで合計約 18 MB、最大の `base.dat.gz` が約 4 MB で、静的アセットの 1 ファイルの上限（25 MiB）に収まる。

## ローカルで確かめる

```sh
pnpm install
pnpm dev
```

Chrome で <http://localhost:8787/> を開く。`localhost` は安全なコンテキストとして扱われるので、マイクを使える。

1. 「辞書と 95 語の一覧を読み込みました」と出て、開始ボタンが押せるようになるのを待つ
2. 開始を押し、マイクの使用を許可する
3. 「あっ」「えっ」「なるほど」などと話し、「あ！」が出ることと、下のログに `あっ/感動詞` などが強調されて出ることを確かめる

## デプロイ

GitHub 連携（Workers Builds）でデプロイする。

1. このリポジトリを GitHub に push する
2. Cloudflare のダッシュボードで **Workers & Pages** を開き、**Create application** を選ぶ
3. **GitHub** を選ぶ。求められたら GitHub で認証し、Cloudflare Workers & Pages の GitHub App をリポジトリの持ち主のアカウントに入れる
4. 一覧からこのリポジトリを選ぶ
5. 設定を次のようにして、**Save and Deploy** を選ぶ
   - Worker の名前: `arecoder-poc`。wrangler.jsonc の `name` と違うとビルドが失敗する
   - Build command: 空のまま（ビルドは要らない）
   - Deploy command: `npx wrangler deploy`（既定値のまま）
   - Root directory: `apps/arecoder-poc`
6. 表示される `workers.dev` の URL を開いて確かめる

以後、本番のブランチ（既定は `main`）に push するたびにデプロイされる。ほかのブランチへの push では、Preview command（既定は `npx wrangler preview`）が実行される。

ビルド環境は、依存を自動でインストールしてからコマンドを実行する。pnpm の版は `package.json` の `packageManager`（`pnpm@12.18.0`）で、Node.js の版は `.node-version`（`24`）で決まる。リポジトリの直下の `package.json` の `packageManager` も読まれるので、同じ値にしておく。
`packageManager` がないと、ビルド環境の既定の pnpm 9.10.0 が使われる。このリポジトリの `pnpm-lock.yaml` と `pnpm-workspace.yaml` は pnpm 12 で作ったものなので、外さない。

出典: [Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)、[Configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)、[Build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)（2026-12-07 に確認）

## 辞書の .gz が二重に展開されないかを確かめる

kuromoji.js は辞書の `.gz` を自分で展開する。応答に `Content-Encoding: gzip` が付いていると、ブラウザが先に展開してしまい、kuromoji.js の展開が失敗する。
次のことを確かめる。

### curl で確かめる

```sh
URL=http://localhost:8787   # デプロイ後は workers.dev の URL に置き換える
curl -sI -H 'Accept-Encoding: gzip, br' "$URL/dict/base.dat.gz"
curl -s "$URL/dict/base.dat.gz" | head -c 2 | xxd
```

- 1 つ目の応答に `Content-Encoding` が無く、`Content-Type` が `application/gzip` であること
- 2 つ目の出力が `1f8b`（gzip の先頭 2 バイト）であること

`wrangler dev`（wrangler 4.171.0）では、どちらもこのとおりになることを確かめた。デプロイ後の本番の応答はまだ確かめていない。

### ブラウザで確かめる

1. DevTools の Network タブを開いてからページを再読み込みする
2. `base.dat.gz` などの `.dat.gz` の行を選び、Response Headers に `Content-Encoding` が無いことを確かめる
3. 画面に「辞書を読み込みました」と出て、Console にエラーが無いことを確かめる。二重に展開されていると、ここで「辞書の読み込みに失敗しました」と出る

もし `Content-Encoding` が付いていたら、`public/_headers` で `/dict/*` の応答から外す（`! Content-Encoding`）ことを試す。
