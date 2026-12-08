import type { StorybookConfig } from '@storybook/react-vite'
import type { PluginOption } from 'vite'

// vite.config.ts のうち、Storybook では使わないプラグイン。
// storybook-dev-server は pnpm dev で Storybook を起動するもの。cloudflare() は Worker を動かすもので、story は Worker を使わない
const isExcludedPlugin = (name: string) =>
  name === 'storybook-dev-server' || name.startsWith('vite-plugin-cloudflare')

const withoutExcludedPlugins = (plugins: PluginOption[]): PluginOption[] =>
  plugins.flatMap((plugin) => {
    if (Array.isArray(plugin)) return [withoutExcludedPlugins(plugin)]
    if (plugin && 'name' in plugin && isExcludedPlugin(plugin.name)) return []
    return [plugin]
  })

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  framework: '@storybook/react-vite',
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
