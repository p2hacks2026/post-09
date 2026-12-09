import { spawn } from 'node:child_process'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

import { cloudflare } from "@cloudflare/vite-plugin";

const STORYBOOK_PORT = 6006

// pnpm dev で Storybook の開発サーバーも起動し、/storybook/ から見られるようにする。
// Storybook はこの設定ファイルを読み込むので、.storybook/main.ts の viteFinal でこのプラグインと proxy を外している
function storybookDevServer(): Plugin {
  return {
    name: 'storybook-dev-server',
    // 起動した Storybook もこの設定ファイルを読むので、Storybook の中では起動しない
    apply: (_, env) => env.command === 'serve' && !process.env.STORYBOOK_DEV_SERVER_CHILD,
    configureServer(server) {
      const storybook = spawn(
        'pnpm',
        ['exec', 'storybook', 'dev', '-p', String(STORYBOOK_PORT), '--ci', '--exact-port', '--quiet'],
        { stdio: 'inherit', env: { ...process.env, STORYBOOK_DEV_SERVER_CHILD: '1' } },
      )
      const stop = () => storybook.kill()
      server.httpServer?.on('close', stop)
      process.on('exit', stop)

      // 末尾のスラッシュがないと、Storybook の画面の相対パスが / からの参照になる
      server.middlewares.use((req, res, next) => {
        if (req.url === '/storybook' || req.url?.startsWith('/storybook?')) {
          res.statusCode = 301
          res.setHeader('Location', req.url.replace('/storybook', '/storybook/'))
          res.end()
          return
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  resolve: { tsconfigPaths: true },
  server: {
    proxy: {
      // Storybook のサーバーは / で受けるので、HTTP は /storybook を外して送る
      '/storybook/': {
        target: `http://localhost:${STORYBOOK_PORT}`,
        rewrite: (path) => path.replace(/^\/storybook/, ''),
      },
      // WebSocket のうち、Vite の HMR は base（/storybook/）で受けるので外さない。
      // Storybook の画面と iframe をつなぐ通信は / の下で受けるので外す。
      // Vite は WebSocket の接続を ws: true の設定にだけ渡すので、上の設定とは分けている
      '^/storybook/': {
        target: `http://localhost:${STORYBOOK_PORT}`,
        ws: true,
        rewrite: (path) => path.replace(/^\/storybook(?=\/storybook-server-channel)/, ''),
      },
    },
  },
  // tanstackRouter は src/routes/ から src/routeTree.gen.ts を作る。react() より前に置く（TanStack Router の資料）
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss(), cloudflare(), storybookDevServer()],
})
