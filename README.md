# P2HACKS2026 アピールシート

## プロダクト

びっくりMARK

<img width="1016" height="450" alt="image" src="https://github.com/user-attachments/assets/60f00884-3022-465e-83de-df752afbed65" />

## コンセプト

私たちのチームは、「！」を「ハプニング」と定義し、今年で27年目になる未来大の老朽化や不便の放置という問題に対して、楽しく「ハプニング！」をマークして（事務局へ）届けるという方法で解決します。

## 対象ユーザ

- 未来大の老朽化が気になっている人、  
- 未来大の「危ない」、「使えない」、「紛らわしい」ものを見つけた人  
- 、解決して欲しいけど言いに行くのがめんどくさい、誰に言えばいいかわからない人  

## 利用の流れ

大学内の、「」見つけた人がその場所にシールを貼る

シールにスマホをかざし、Webアプリ「」を開く

MAPから場所を指し、問題の説明を書く

## 推しポイント

ここにはプロダクトの推しポイントを書きます。 なぜそのプロダクトはほかのプロダクトより優れているのでしょうか？他のプロダクトにはない特徴は何でしょうか？ほかでもないそのプロダクトによってユーザーはどのような嬉しさを得ますか？

## スクリーンショット(任意)

ここにはスクリーンショットを貼ります。そのままでもよいですし、画像を編集しておしゃれにしてもよいです(全くの捏造というのはしないでください)。GitHubのエディタに画像をドロップ&ドロップすると張り付きます。

## 開発体制

### 役割分担

くま：PM、デザイン、発表スライド作成、プレゼン

Jugeauke：バックエンド、フロントエンド、券売機の動作用ソフトウェア、資材調達、NFCタグ読み書き実装

オホーツク：発券機の中身（ハードウェア）、発券機構（レーザーカッター / MDF）

ゆかりん：発券機のガワ（段ボール工作・塗装）、経理、議事録管理、インタビュー

しょーぴか：発券機のガワ（段ボール工作・塗装）、デモ動画

### 開発における工夫した点

チーム開発における工夫

- 定期ミーティングの開催

#### AIエージェントのための「開発体験向上」

AIエージェントがより効率よく開発を進め、品質の高いコードを低コストに生成できるようにするため、様々な工夫を行った。主だったものは以下のようなもの。

- ドキュメントの整備  
- 動作を保証する仕組み  
- CI/CDによる自動での品質確認  
- 簡易的なデザインシステムの運用による一貫したUI実装の担保

動作保証と品質確認には力を入れた。動作を保証する仕組みはテストだけではない。型の検証・静的解析・ライブラリの利用などがある。

AIに自由にテストを書かせると、不必要なテストがどんどん生成され、テストに掛かる時間やテストの保守管理に問題が発生する。テストを抑制するため、仕組みで解決できる部分に関してはテストをしなくてもよいようにしている。また、過剰なテストもルールを設けて抑制をしている。具体的には下表のようなもの。

| 種類 | テストを書かないもの | 代わりに保証するもの |
| :---- | :---- | :---- |
| 型の検証 | 引数の型、応答のプロパティの有無、画面からの API の呼び方 | TypeScript、Hono RPC |
| 型の検証 | 起こりうる失敗に、漏れなく対応しているか | Effect の失敗の型 |
| 静的解析 | アーキテクチャにおける依存の向き、`throw` や `try/catch` の混入 | ESLint（自作ルールを含む） |
| ライブラリの利用 | ライブラリが持つ機能 | ライブラリ側のテスト |

&nbsp;

| テストを抑制するルール | 例 |
| :---- | :---- |
| 型検査と静的解析で検証できないことだけをテストする | API のレスポンスの型はテストせず、エラーごとのステータスコードをテストする |
| 同じ仕様を、単体テストと E2E テストで重複して検証しない | 条件分岐は単体テストで検証し、E2E テストでは一連の操作が動作することを検証する |
| UI コンポーネントは、満たさないとユーザーが操作できなくなる要件だけをテストする | コメント欄に 140 字を入力しても、スクロールせずに全文が表示される |
| デザインの良し悪しやユーザビリティは自動テストの対象にしない | Storybook で目視で確認する |
| 実装の詳細はテストしない | CSS のクラス名を検証するテストは書かない |

また、開発中に毎回全部のテストを実行すると、テスト待ちが長時間になってしまって開発が遅くなる。AIエージェントによるプログラミングではコードを書く時間より確認する時間のほうが長くなるので、全体を通したテストはCIにまかせ、手元のAIエージェントには自分の変更箇所のチェックのみ実施させた。

AIエージェントに文書で指示しても、守られない場合がある。多くの場合はレビューで確認することになるが、AIエージェントは短時間で大量のコードを生成するため、人間がレビューをするという戦略をとると、チェックする人間がボトルネックになる。そのため、機械的にチェックすることにより、品質を確認している。

| AI が起こしうる誤り | 起きること |
| :---- | :---- |
| API の定義と違う呼び方を画面に書く | 型エラーになる |
| DB の障害などの失敗への対応を書き忘れる | 型エラーになる |
| 設計した層を飛び越えて処理を呼ぶ | ESLint のエラーになり、正しい呼び方が表示される |
| `throw` で例外を投げる | 自作の ESLint ルールのエラーになり、代わりの書き方が表示される |
| API の入力に文字数の上限を付け忘れる | 全 API を調べるテストが失敗する |
| DB のデータを消す・変える SQL を PR に入れる | CI が失敗し、PR に確認項目が投稿される |

加えて、AIエージェントに無計画にUI実装をさせると、全体の見た目の統一が難しい。特にルールなく実装を行うと、ページごとに文字サイズや色が異なるものが生成される。そこで、Storybook上に簡易的なデザインシステムを構築し、整備したデザイントークンをベースに使わせることで、UIの統一感を担保できるようにしている。人間側からも、どのようなルールでデザインが作られるのかが確認できる。

これらの工夫により、少数のAIエージェントアカウントのみで低コストに実装することができた。

## 開発技術

<img src="https://cdn.simpleicons.org/typescript" height="32" alt="TypeScript"> <img src="https://cdn.simpleicons.org/react" height="32" alt="React"> <img src="https://cdn.simpleicons.org/tanstack/000000/ffffff" height="32" alt="TanStack Router"> <img src="https://cdn.simpleicons.org/tailwindcss" height="32" alt="Tailwind CSS"> <img src="https://cdn.simpleicons.org/maplibre/396CB2/5B8FD6" height="32" alt="MapLibre"> <img src="https://cdn.simpleicons.org/storybook" height="32" alt="Storybook"> <img src="https://cdn.simpleicons.org/figma" height="32" alt="Figma"> <img src="https://cdn.simpleicons.org/hono" height="32" alt="Hono"> <img src="https://cdn.simpleicons.org/zod" height="32" alt="Zod"> <img src="https://cdn.simpleicons.org/effect/000000/ffffff" height="32" alt="Effect"> <img src="https://cdn.simpleicons.org/drizzle/6B9E00/C5F74F" height="32" alt="Drizzle"> <img src="https://cdn.simpleicons.org/cloudflareworkers" height="32" alt="Cloudflare Workers"> <img src="https://cdn.simpleicons.org/claudecode" height="32" alt="Claude Code"> <img src="https://cdn.simpleicons.org/pnpm" height="32" alt="pnpm"> <img src="https://cdn.simpleicons.org/eslint/4B32C3/8080F2" height="32" alt="ESLint"> <img src="https://cdn.simpleicons.org/vitest/00A651/00FF74" height="32" alt="Vitest"> <img src="https://cdn.simpleicons.org/githubactions" height="32" alt="GitHub Actions"> <img src="https://cdn.simpleicons.org/python" height="32" alt="Python"> <img src="https://cdn.simpleicons.org/raspberrypi/A22846/E0476A" height="32" alt="Raspberry Pi">

### 利用したプログラミング言語

- TypeScript（Webアプリ）  
  - 型で保証できる部分はテストを書かずに済ませるため  
- Python（発券機、NFC タグの大量書き込みスクリプト）  
  - PaSoRiの動作のため、動作実績があるnfcpyが利用できる言語を選択

### 利用したフレームワーク・ライブラリ

#### Webアプリ フロントエンド

- React 19  
- TanStack Router  
  - Path ParamやQuery Paramを型安全に扱えるため  
- Tailwind CSS 4  
  - デザインシステムで使う値を定数にして配るため  
- MapLibre GL JS / react-maplibre  
  - 学内マップの表示用。ベクタマップの表示で実績があるライブラリを選定

#### API・データベース

- Hono  
- Hono RPC  
  - 型安全にAPI Callを出すため  
- Zod / @hono/zod-openapi  
  - Open API Specificationの自動生成をするため  
- Effect  
  - エラー管理を仕組みで解決するため  
- Drizzle ORM / Drizzle Kit  
  - DBまわりの型やSQL文を安全に生成するため

#### テスト

- Vitest / @cloudflare/vitest-plugin  
- Playwright（E2E テスト）

### その他開発に使用したツール・サービス

#### インフラ

- Cloudflare（Workers / D1 / Workers Builds）

#### 機材

- Raspberry Pi 3 Model B+  
- PaSoRi RC-S380（NFC リーダー）  
- サーボモーター SG90（シールの排出）  
- スピーカー  
- NFC タグ（サンワサプライ MM-NFCT）

#### ハードウェアの制御

- pwm-gpio  
  - 音声再生とサーボの動作を両立するため

#### 開発環境・ビルド

- pnpm

#### AIエージェント関係

- Claude Code  
- Figma MCP

#### コード品質・デザイン

- GitHub Actions  
  - CI実行  
- ESLint / typescript-eslint  
  - アーキテクチャにおける依存の向きの検査  
- Knip  
  - 未使用コードの検出  
- Figma  
- Storybook  
  - デザインシステム
