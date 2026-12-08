# デザイン

bikkuri-mark のデザインの仕様は、Storybook のデザインシステムに書いてある。`pnpm dev` の `/storybook/` か、`pnpm storybook` で起動した Storybook で見る。

| 内容 | Storybook のページ | 置き場所 |
|---|---|---|
| 構成 | はじめに | `src/design-system/introduction.mdx` |
| bikkuri-mark とデザインシステムが目指すもの | コンセプト | `src/design-system/concept.mdx` |
| コンセプトのもとで、画面を作るときに守る決まり | 原則 | `src/design-system/principles.mdx` |
| すべてのコンポーネントが共通で使う値と、その使い方 | 基本デザイン | `src/design-system/foundations/` |
| コンポーネント | UI | `src/components/*.mdx` |
| 複数の画面で繰り返し使う構成 | デザインパターン | `src/design-system/patterns/` |
| コンポーネントの作り方、スタイルの指定、色の変数 | 開発 | `src/design-system/develop-*.mdx` |
| 参考にした資料 | 参考文献 | `src/design-system/references.mdx` |

置き場所は `apps/bikkuri-mark/` からのパス。まだページやフォルダがないもの（下の「まだ決まっていないこと」）は、作るときに置く場所を示す。

## まだ決まっていないこと

- コンセプト、原則、参考文献の中身
- 基本デザインとデザインパターンの中身。どちらもまだページがない
- コンポーネント。`src/components/` はまだない
