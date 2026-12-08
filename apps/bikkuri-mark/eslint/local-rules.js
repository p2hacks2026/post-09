// このリポジトリの層の決まりのうち、import の制限では書けない「コードの中身」を見るルール。
// どのファイルに掛けるかは eslint.config.js で決め、説明は docs/develop/lint-rules.md に書く。
import { existsSync } from 'node:fs'

const isMember = (node, object, properties) =>
  node.type === 'MemberExpression' &&
  node.object.type === 'Identifier' &&
  node.object.name === object &&
  node.property.type === 'Identifier' &&
  properties.includes(node.property.name)

const effectRunAtEdge = {
  meta: {
    type: 'problem',
    docs: { description: 'Effect を実行するのは interfaces だけにする' },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        if (isMember(node.callee, 'Effect', ['runPromise', 'runSync', 'runFork', 'runPromiseExit', 'runSyncExit'])) {
          context.report({
            node,
            message:
              'Effect を実行するのは worker/interfaces/ だけにする。ユースケース、service、domain は Effect を返し、ハンドラー（createEffectHandler）が実行する',
          })
        }
      },
    }
  },
}

const noThrow = {
  meta: {
    type: 'problem',
    docs: { description: 'ユースケース、service、domain では throw と try/catch を使わない' },
    schema: [],
  },
  create(context) {
    return {
      ThrowStatement(node) {
        context.report({
          node,
          message: 'throw の代わりに Effect.fail で失敗を返す。throw した失敗は型に出ず、ハンドラーで応答を決められない',
        })
      },
      TryStatement(node) {
        context.report({
          node,
          message: 'try/catch の代わりに Effect.tryPromise（D1 なら tryDatabase）で失敗を Effect に変える',
        })
      },
    }
  },
}

const domainPure = {
  meta: {
    type: 'problem',
    docs: { description: 'domain は時刻、乱数、入出力、async を使わない' },
    schema: [],
  },
  create(context) {
    const report = (node, what) => {
      context.report({
        node,
        message: `domain では ${what} を使わない。同じ入力に同じ値を返すようにして、値を渡すだけでテストできるようにする。必要な値はユースケースから引数で渡す`,
      })
    }
    const reportAsync = (node) => {
      if (node.async) report(node, 'async')
    }
    return {
      CallExpression(node) {
        if (isMember(node.callee, 'Date', ['now'])) report(node, 'Date.now()')
        if (isMember(node.callee, 'Math', ['random'])) report(node, 'Math.random()')
        if (isMember(node.callee, 'performance', ['now'])) report(node, 'performance.now()')
        if (isMember(node.callee, 'crypto', ['randomUUID', 'getRandomValues'])) report(node, 'crypto の乱数')
        if (node.callee.type === 'Identifier' && node.callee.name === 'fetch') report(node, 'fetch')
      },
      NewExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'Date' && node.arguments.length === 0) {
          report(node, '引数のない new Date()（今の時刻）')
        }
      },
      FunctionDeclaration: reportAsync,
      FunctionExpression: reportAsync,
      ArrowFunctionExpression: reportAsync,
    }
  },
}

const domainHasTest = {
  meta: {
    type: 'problem',
    docs: { description: 'domain のファイルには、隣にテストを置く' },
    schema: [],
  },
  create(context) {
    return {
      Program(node) {
        const filename = context.filename
        if (filename.endsWith('.test.ts')) return
        const testFile = filename.replace(/\.ts$/, '.test.ts')
        if (!existsSync(testFile)) {
          context.report({
            node,
            message: `domain のファイルには、隣にテスト（${testFile.split('/').pop()}）を置く。判断の決まりは domain のテストで確かめる`,
          })
        }
      },
    }
  },
}

const noFetch = {
  meta: {
    type: 'problem',
    docs: { description: 'fetch を直接呼ぶ場所を限る' },
    schema: [{ type: 'object', properties: { message: { type: 'string' } }, additionalProperties: false }],
  },
  create(context) {
    const message = context.options[0]?.message ?? 'ここでは fetch を直接呼ばない'
    return {
      CallExpression(node) {
        const callee = node.callee
        if (
          (callee.type === 'Identifier' && callee.name === 'fetch') ||
          isMember(callee, 'globalThis', ['fetch']) ||
          isMember(callee, 'window', ['fetch'])
        ) {
          context.report({ node, message })
        }
      },
    }
  },
}

// export する関数を、宣言のノード、名前、引数、値を返すかの組にする
const exportedFunctions = (node) => {
  const declaration = node.declaration
  if (!declaration) return []
  if (declaration.type === 'FunctionDeclaration') {
    return [{ target: node, name: declaration.id?.name ?? 'default', fn: declaration }]
  }
  if (declaration.type !== 'VariableDeclaration') return []
  return declaration.declarations.flatMap((declarator) => {
    let init = declarator.init
    while (init && (init.type === 'TSAsExpression' || init.type === 'TSSatisfiesExpression')) init = init.expression
    if (!init || (init.type !== 'ArrowFunctionExpression' && init.type !== 'FunctionExpression')) return []
    return [{ target: node, name: declarator.id.name, fn: init }]
  })
}

const returnsValue = (fn) => {
  if (fn.body.type !== 'BlockStatement') return true
  let found = false
  const visit = (node) => {
    if (found || !node || typeof node.type !== 'string') return
    if (node !== fn && (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression')) return
    if (node.type === 'ReturnStatement' && node.argument) {
      found = true
      return
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === 'parent') continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(fn.body)
  return found
}

const requireTsdoc = {
  meta: {
    type: 'problem',
    docs: { description: 'export する関数に TSDoc を書く' },
    schema: [{ type: 'object', properties: { example: { type: 'boolean' } }, additionalProperties: false }],
  },
  create(context) {
    const requireExample = context.options[0]?.example ?? false
    const sourceCode = context.sourceCode
    const check = (node) => {
      for (const { target, name, fn } of exportedFunctions(node)) {
        const comment = sourceCode
          .getCommentsBefore(target)
          .filter((c) => c.type === 'Block' && c.value.startsWith('*'))
          .pop()
        const missing = []
        const text = comment?.value ?? ''
        const description = text
          .split('\n')
          .map((line) => line.replace(/^\s*\*\s?/, ''))
          .filter((line) => !line.trim().startsWith('@'))
          .join('')
          .replace(/^\*/, '')
          .trim()
        if (!comment || description === '') missing.push('何をする関数かの説明')
        for (const param of fn.params) {
          const paramName = param.type === 'Identifier' ? param.name : param.type === 'AssignmentPattern' && param.left.type === 'Identifier' ? param.left.name : undefined
          if (paramName && !new RegExp(`@param\\s+(\\{[^}]*\\}\\s+)?\\[?${paramName}\\b`).test(text)) missing.push(`@param ${paramName}`)
        }
        if (returnsValue(fn) && !/@returns?\b/.test(text)) missing.push('@returns')
        if (requireExample && !/@example\b/.test(text)) missing.push('@example')
        if (missing.length > 0) {
          context.report({
            node: target,
            message: `export する関数 ${name} の TSDoc に、${missing.join('、')} を書く。使う人と AI エージェントが、実装を読まずに使い方を知るため`,
          })
        }
      }
    }
    return {
      ExportNamedDeclaration: check,
      ExportDefaultDeclaration: check,
    }
  },
}

export default {
  rules: {
    'effect-run-at-edge': effectRunAtEdge,
    'no-throw': noThrow,
    'domain-pure': domainPure,
    'domain-has-test': domainHasTest,
    'no-fetch': noFetch,
    'require-tsdoc': requireTsdoc,
  },
}
