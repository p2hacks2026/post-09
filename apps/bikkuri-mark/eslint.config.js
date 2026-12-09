import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
import local from './eslint/local-rules.js'

// docs/develop/api.md の層の分け方を import の制限で確かめる。
// 同じルールを後の設定で書くと前の設定は置き換わるので、どの設定にも parentImport を入れる
const parentImport = {
  group: ['../*', '../**'],
  message: 'フォルダをまたぐ import は ../ でなく、@app/*、@shared/*、@worker/* のエイリアスで書く',
}
const restrictImports = (...patterns) => ({
  '@typescript-eslint/no-restricted-imports': ['error', { patterns: [...patterns, parentImport] }],
})
// ユースケース、service、domain に共通の制限
const useCaseBase = [
  {
    group: ['@app/*', '@app/**'],
    message: '画面のコードは Worker から使わない',
  },
  {
    group: ['@worker/interfaces/*', '@worker/interfaces/**'],
    message: 'ユースケースは interfaces を使わない。依存は interfaces → ユースケース → service と domain → entity の向きだけにする',
  },
  {
    group: ['hono', 'hono/*', '@hono/*'],
    message: 'ユースケースは Hono と HTTP を知らない。HTTP の扱いは worker/interfaces/ に書く',
  },
]
const fromApp = {
  group: ['@app/*', '@app/**'],
  message: '画面のコードは Worker から使わない',
}

export default defineConfig([
  globalIgnores(['dist', 'src/routeTree.gen.ts']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: restrictImports({
      group: ['@worker/*', '@worker/**'],
      allowTypeImports: true,
      message: '画面からは Worker を import type でだけ読む。値として読むと Worker の実装が画面のバンドルに入る',
    }),
  },
  {
    files: ['shared/**/*.ts'],
    rules: restrictImports({
      group: ['@app/*', '@app/**', '@worker/*', '@worker/**'],
      message: 'entity はほかの層を使わない',
    }),
  },
  {
    files: ['worker/**/*.ts'],
    rules: restrictImports(fromApp),
  },
  {
    files: ['worker/interfaces/**/*.ts'],
    rules: restrictImports(fromApp, {
      group: ['@worker/*/service/**', '@worker/*/domain/**'],
      message: 'interfaces はユースケースだけを呼ぶ。service と domain はユースケースから使う',
    }),
  },
  {
    // ユースケース。worker/error/ と worker/db/ はユースケースと interfaces の両方が使う共通の部品なので除く
    files: ['worker/**/*.ts'],
    // テストは確かめる対象のユースケースを読むので、ユースケースどうしの制限から外す
    ignores: ['worker/interfaces/**', 'worker/error/**', 'worker/db/**', 'worker/test/**', 'worker/index.ts', 'worker/**/*.test.ts'],
    rules: restrictImports(...useCaseBase, {
      group: ['@worker/*/*', '!@worker/*/service', '!@worker/*/service/**', '!@worker/*/domain', '!@worker/*/domain/**', '!@worker/db/**', '!@worker/error/**', '!@worker/interfaces/**'],
      message: 'ユースケースからほかのユースケースを呼ばない。共通の処理は service か domain に置く',
    }),
  },
  {
    files: ['worker/*/service/**/*.ts'],
    ignores: ['worker/**/*.test.ts'],
    rules: restrictImports(...useCaseBase, {
      group: ['@worker/*/*', '!@worker/db/**', '!@worker/error/**', '!@worker/interfaces/**'],
      message: 'service はユースケース、ほかの service、domain を使わない。組み合わせるのはユースケースの役目',
    }),
  },
  {
    files: ['worker/*/domain/**/*.ts'],
    rules: restrictImports(
      ...useCaseBase,
      {
        // 親のフォルダを除外すると ! で戻せないので、@worker/* でなく 2 段目から書く
        group: ['@worker/*/*', '!@worker/*/domain', '!@worker/*/domain/**'],
        message: 'domain はほかの domain と entity だけを使う。D1 などの入出力は service に書く',
      },
      {
        group: ['drizzle-orm', 'drizzle-orm/*'],
        message: 'domain は D1 を使わない。読み書きは service に書く',
      },
    ),
  },
  {
    files: ['worker/**/*.ts', 'src/**/*.{ts,tsx}'],
    plugins: { local },
  },
  {
    files: ['worker/**/*.ts'],
    ignores: ['worker/interfaces/**', 'worker/test/**', 'worker/**/*.test.ts'],
    rules: {
      'local/effect-run-at-edge': 'error',
      'local/no-throw': 'error',
    },
  },
  {
    files: ['worker/**/*.ts'],
    ignores: ['worker/*/service/**', 'worker/test/**', 'worker/**/*.test.ts'],
    rules: {
      'local/no-fetch': ['error', { message: 'Worker で fetch を呼ぶのは service（worker/<機能名>/service/）だけにする。外部への通信は入出力なので service に置く' }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/**/*.stories.{ts,tsx}'],
    rules: {
      'local/no-fetch': ['error', { message: '画面から API を呼ぶときは fetch でなく src/api/client.ts の apiClient を使う。型で API の定義との食い違いを見つけられる' }],
    },
  },
  {
    // ハンドラーは createRoute の summary と description が説明を持つので、関数でない export は対象にしない
    files: ['worker/**/*.ts'],
    ignores: ['worker/test/**', 'worker/**/*.test.ts'],
    rules: { 'local/require-tsdoc': 'error' },
  },
  {
    files: ['worker/*/domain/**/*.ts'],
    ignores: ['worker/**/*.test.ts'],
    rules: {
      'local/domain-pure': 'error',
      'local/domain-has-test': 'error',
      'local/require-tsdoc': ['error', { example: true }],
    },
  },
])
