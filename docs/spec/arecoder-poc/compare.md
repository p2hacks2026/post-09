# 文字起こし方式の比較ページ

同じ録音を複数の文字起こし方式にかけ、録音のどの時刻に何が文字になったかを、方式ごとのログとして書き出すページ。
検知のページ（`public/index.html`）とは別のページで、検知のページの動作は変えない。

## 置き場所

- ページ: `apps/arecoder-poc/public/compare.html`。`wrangler dev` では `/compare.html` で開く
- 次の処理は DOM やブラウザの API に触れない関数として `apps/arecoder-poc/public/compare/` の下の ES モジュールに置き、ページから読み込む。それ以外の処理はページに書く
  - 録音のファイル名を作る（拡張子の決め方を含む）
  - ログを保存するファイル名を作る
  - ヘッダーの行を作る
  - 時刻（`+12.345`、`+12.340〜+15.800`）を書く
  - 結果の行を作る（トークンの書き方を含む）
  - Whisper の戻り値の `chunks` から、結果の行を作る
- そのモジュールのテストは `apps/arecoder-poc/test/` の下に置き、`apps/arecoder-poc` で `pnpm test`（`node --test`）で実行する

## 入力

### 録音

次のどちらかで、比べる音声を 1 つ用意する。

- マイクから録音する。「録音開始」「録音停止」のボタンで、`MediaRecorder` で録る
- 手元の音声ファイルを選ぶ（`<input type="file" accept="audio/*">`）

用意した音声は `<audio controls>` で聞き直せる。録音した音声は「録音を保存」でファイルに保存できる。ファイル名は `arecoder-recording-<日時>.<拡張子>` とする。

- 日時は保存のボタンを押した時刻を `Date.prototype.toISOString()` で書き、`:` と `.` を `-` に置き換えたもの（例: `2026-12-07T05-30-12-345Z`）。ログを保存するファイル名の日時も同じ書き方にする
- 拡張子は `MediaRecorder` の `mimeType` から `;` 以降（`;codecs=opus` など）を除いた型で決める。`audio/webm` なら `webm`、`audio/ogg` なら `ogg`、`audio/mp4` なら `m4a`、それ以外なら `bin`

音声の長さは用意した音声を `AudioContext` の `decodeAudioData()` で読み、得た `AudioBuffer` の `duration` を使う。`MediaRecorder` で録った webm は、`<audio>` の `duration` が `Infinity` になることがあるため。

### 方式

ラジオボタンで次の 3 つから 1 つを選び、「実行」で、用意した音声にかける。

| 方式の名前 | 内容 |
| --- | --- |
| `web-speech-default` | 検知のページと同じ設定の `SpeechRecognition`（`lang = "ja-JP"`、`continuous = true`、`interimResults = true`）。`processLocally` は設定しない |
| `web-speech-local` | `web-speech-default` の設定に加えて、`processLocally = true` にする |
| `whisper` | Transformers.js で Whisper を動かす |

#### Web Speech API の 2 つの方式

- 用意した音声を `<audio>` で頭から再生し、その要素の `captureStream()` から得た音声トラックを `recognition.start(track)` に渡す。マイクの音は使わない
- 再生が終わったら `recognition.stop()` を呼ぶ。`end` が来たら実行を終える
- 実行中に `end` が来て、再生がまだ終わっていなければ、同じトラックで `start(track)` を呼び直す
- 「中止」で再生を止め、`recognition.abort()` を呼ぶ

`web-speech-local` を選んだときは、ページに次を出す。

- `SpeechRecognition.available({ langs: ["ja-JP"], processLocally: true })` の結果（`available`、`downloadable`、`downloading`、`unavailable` のどれか）
- 「言語パックを入れる」ボタン。押すと `SpeechRecognition.install({ langs: ["ja-JP"] })` を呼び、結果（`true` か `false`、または例外）をページに出す

ブラウザに `available` や `install` が無いとき、これらの関数や `start(track)` が例外を投げたとき、`error` イベントが来たときは、ログに `[error]` の行を出し、ページは止めない。

#### Whisper

- Transformers.js は `https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2` から ES モジュールとして読み込む
- モデルは次から選ぶ。初期値は `onnx-community/whisper-base`
  - `onnx-community/whisper-base`
  - `onnx-community/whisper-small`
  - `onnx-community/whisper-large-v3-turbo`
  - `onnx-community/kotoba-whisper-v2.2-ONNX`
- モデルは `<select>` で選ぶ
- `pipeline("automatic-speech-recognition", モデル, { device })` で読み込む。`device` は、`navigator.gpu` があれば `"webgpu"`、なければ `"wasm"`
- 用意した音声の Blob の URL を、次のオプションで渡す: `{ language: "japanese", task: "transcribe", chunk_length_s: 30, stride_length_s: 5, return_timestamps: true }`
- モデルの読み込み中と文字起こし中は、そのことをページに出す
- Whisper には「中止」を設けない
- モデルの読み込みか文字起こしで例外が出たら、ログに `[error]` の行を出し、ページは止めない

## 出力

### ログ

実行するたびに、ログを空にしてから、1 行目にヘッダーの行を出し、続けて結果の行を出す。ログはページの下部に、古いものから順に出す。

ヘッダーの行は次の形。

```text
# method=<方式の名前> audio=<音声の名前> duration=<音声の長さ（秒、小数 3 桁）> started=<実行を始めた日時（ISO 8601）> <方式ごとの設定>
```

- 実行を始めた日時は「実行」を押した時刻を `Date.prototype.toISOString()` で書いたもの
- 音声の名前は録音なら `recording`、ファイルならファイル名
- 方式ごとの設定は `web-speech-local` なら `available=<available() の結果>`、`whisper` なら `model=<モデル> device=<device>`。`web-speech-default` には付けない

結果の行は次の形。

```text
<時刻> [<種類>] <テキスト> | <トークン>
```

- 時刻は音声の頭からの秒数を `+` に続けて小数 3 桁で書く（例: `+12.345`）。Web Speech API の方式では、その行を出すとき（結果やイベントを受け取ったとき、例外を捕まえたとき）の `<audio>` の `currentTime`。Whisper の `[chunk]` の行では、そのチャンクの開始時刻と終了時刻を `〜` でつなぐ（例: `+12.340〜+15.800`）。終了時刻が `null` のときは開始時刻だけを書く。Whisper の `[error]` の行は `+0.000` とする
- 種類は次のとおり
  - Web Speech API: `interim`、`final`、`event`、`error`。`result` イベントを受け取るたびに、`event.resultIndex` から `event.results.length - 1` までの結果を 1 つにつき 1 行出す。テキストは `result[0].transcript`。`result.isFinal` が真なら `final`、偽なら `interim`。`event` は `start`、`audiostart`、`soundstart`、`speechstart`、`speechend`、`soundend`、`audioend`、`nomatch`、`end` で、テキストにイベントの名前を書く。`error` は、テキストに `error` と、あれば `message` を書く
  - Whisper: `chunk`。`return_timestamps: true` で返った `chunks` の 1 つにつき 1 行
- トークンはテキストを kuromoji.js（`/dict/` の IPA 辞書）で解析し、各トークンの `surface_form` と `pos` を `/` でつないだものを、半角空白 1 つでつないで書く（例: `あっ/感動詞 そう/副詞`）。テキストが空ならトークンも空にし、行は `| ` で終わる。`event` と `error` の行には ` | <トークン>` を付けない

Whisper では、文字起こしが終わったあとに、次の行を 1 行出す。

```text
# whisper load_ms=<モデルの読み込みにかかったミリ秒> transcribe_ms=<文字起こしにかかったミリ秒>
```

`load_ms` は `pipeline()` を呼んでから解決するまで、`transcribe_ms` は文字起こしの関数を呼んでから解決するまでの時間を、`performance.now()` で測った整数のミリ秒。

### 書き出し

- 「ログをコピー」で、ログのすべての行を改行でつないでクリップボードにコピーする
- 「ログを保存」で、同じ内容を `arecoder-compare-<方式の名前>-<日時>.txt` としてダウンロードする

## まだ決まっていないこと

- Whisper の `dtype`。指定せず、Transformers.js の既定にしている
- `<audio>` を消音にしたとき、`captureStream()` のトラックに音が流れるか。確かめるまで、再生は消音にしない
- 3 つの方式を 1 回の操作で続けて実行するか。今は 1 つずつ選んで実行する
