import type { StorybookConfig } from '@storybook/react-vite'
import remarkGfm from 'remark-gfm'
import type { PluginOption } from 'vite'

// vite.config.ts のうち、Storybook では使わないプラグイン。
// storybook-dev-server は pnpm dev で Storybook を起動するもの。cloudflare() は Worker を動かすもので、story は Worker を使わない。
// tanstackRouter() は src/routes/ から src/routeTree.gen.ts を作る。story はルートを使わず、dev サーバーと二重に作って見張ることになる
const isExcludedPlugin = (name: string) =>
  name === 'storybook-dev-server' || name.startsWith('vite-plugin-cloudflare') || name.startsWith('tanstack')

const withoutExcludedPlugins = (plugins: PluginOption[]): PluginOption[] =>
  plugins.flatMap((plugin) => {
    if (Array.isArray(plugin)) return [withoutExcludedPlugins(plugin)]
    if (plugin && 'name' in plugin && isExcludedPlugin(plugin.name)) return []
    return [plugin]
  })

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: [
    {
      name: '@storybook/addon-docs',
      // MDX の標準は Markdown の表とチェックリストを解釈しないので、GitHub の書き方を足す
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
  ],
  framework: '@storybook/react-vite',
  // Storybook 11 は preview.ts の parameters.options.storySort を読まない
  storySorts: [
    {
      order: [
        'はじめに',
        'コンセプト',
        '原則',
        '画面の流れ',
        [
          '登録する',
          ['全体', 'エリア', 'ピン', 'コメント', 'タイプ', '登録した直後', '登録したびっくり'],
          '登録できない',
          ['全体'],
          '閲覧する',
          ['全体'],
        ],
        '基本デザイン',
        ['用語', 'パレット', '色', '文字', 'レイアウト', '余白', '角丸', '影', '動き'],
        'UI',
        [
          'ScreenHeader',
          'Logo',
          'BackButton',
          'BikkuriButton',
          'BikkuriFilterButton',
          'Textarea',
          'StepIndicator',
          'InlineMessage',
          'DeliveredToast',
          'ErrorScreen',
          'ElevatorSlider',
          'BikkuriMarker',
          'PlacementMap',
          'ViewingMap',
          'FloorMap',
        ],
        'デザインパターン',
        ['ステップ形式の入力', 'エラーの表示', '完了の通知'],
        '開発',
        ['コンポーネントの作り方', 'スタイルの指定', '色の変数'],
        '参考文献',
      ],
    },
  ],
  // 利用状況を storybook.js.org に送らない
  core: { disableTelemetry: true },
  viteFinal: (viteConfig, { configType }) => ({
    ...viteConfig,
    plugins: withoutExcludedPlugins(viteConfig.plugins ?? []),
    // /storybook/ の proxy は、アプリの開発サーバーのためのもの
    server: { ...viteConfig.server, proxy: undefined },
    // pnpm dev では /storybook/ の下にプロキシされる。iframe が読む Vite のファイルを
    // アプリの開発サーバーのパスと分けるため、開発時だけ base を /storybook/ にする
    ...(configType === 'DEVELOPMENT' ? { base: '/storybook/' } : {}),
  }),
}

export default config
