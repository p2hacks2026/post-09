import type { Preview } from '@storybook/react-vite'
import '../src/index.css'

const preview: Preview = {
  parameters: {
    options: {
      storySort: {
        order: [
          'はじめに',
          'コンセプト',
          '原則',
          '基本デザイン',
          ['色', 'タイポグラフィ', 'リンク', '余白', '角丸', '影', 'アニメーション', 'ターゲットサイズ', 'レイアウト', '文言と書式'],
          'UI',
          'デザインパターン',
          ['フィードバック', '確認', '読み込み中と処理中', '何もないとき'],
          '開発',
          ['コンポーネントの作り方', 'スタイルの指定', '色の変数'],
          '参考文献',
        ],
      },
    },
  },
}

export default preview
