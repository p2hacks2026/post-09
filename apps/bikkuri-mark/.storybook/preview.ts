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
          [],
          'UI',
          'デザインパターン',
          [],
          '開発',
          ['コンポーネントの作り方', 'スタイルの指定', '色の変数'],
          '参考文献',
        ],
      },
    },
  },
}

export default preview
