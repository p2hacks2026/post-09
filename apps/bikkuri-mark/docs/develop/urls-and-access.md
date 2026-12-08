# 公開の設定

デプロイした Worker を、どの URL で、誰に公開するかを設定します。デプロイの手順は [deploy.md](deploy.md) にあります。

## 公開する URL

公開する URL は `wrangler.jsonc` の `workers_dev` と `routes` で決めます。workers.dev の設定はデプロイのたびに `wrangler.jsonc` の値に戻るので、`wrangler.jsonc` で変えます。
プレビューの URL は `preview_urls: true` で作られます。どちらの公開の形でも、プレビューの URL は workers.dev の下にできます。

### workers.dev の URL で公開する

テンプレートの設定（`workers_dev: true`）のまま使います。URL は `https://<Worker の名前>.<アカウントのサブドメイン>.workers.dev` です。

### 独自ドメインで公開する

`routes` に独自ドメインを足し、`workers_dev` を `false` にします。workers.dev の URL も残すときは、`workers_dev` を `true` のままにします。

```jsonc
"workers_dev": false,
"routes": [{ "pattern": "app.example.com", "custom_domain": true }],
```

ドメインは同じ Cloudflare アカウントのゾーンにあるものを使います。そのホスト名に CNAME のレコードがあると、独自ドメインを作れません。詳しくは [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) を参照してください。

## アクセスの制限

Cloudflare Access で、サインインした人だけが見られるようにします。設定はダッシュボードで行います。

| 守る範囲 | 設定する場所 |
|---|---|
| プレビューの URL | Worker の Access タブ → Protect this Worker behind Access → Previews only |
| 本番を含む Worker 全体 | Worker の Access タブ → Protect this Worker behind Access → All traffic |
| `/storybook/` や `/api/v1/docs` などのパス | Zero Trust → Access → Applications で、ホスト名とパスを指定した self-hosted のアプリケーションを作る |

詳しくは [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) を参照してください。
