# tag-writer

シールの NFC タグに、新しいシールの URL を続けて書き込むプログラムです。発券機の Raspberry Pi と PaSoRi（RC-S380）で動かします。何をするかは仕様（[docs/spec/タグの書き込み.md](../docs/spec/タグの書き込み.md)）に書いてあります。

## 確かめた環境

次の環境で、2 枚のタグに続けて書き込み、スマートフォンでかざして bikkuri-mark が開くことを確かめました。`--erase` で書き込んだタグを空にし、同じタグをもう一度置いても空のままであることと、空にしたタグに書き直せることも確かめました。成功したときに端末の音が鳴ることも確かめています。

| 項目 | 版 |
|---|---|
| OS | Debian GNU/Linux 13（trixie）、aarch64 |
| Python | 3.13.5 |
| uv | 0.13.14 |
| 読み取り機 | SONY RC-S380/S（USB の ID `054c:06c1`） |

## セットアップ

Raspberry Pi で、1 回だけ行います。

1. libusb と uv を入れる

   ```sh
   sudo apt install libusb-1.0-0
   curl -LsSf https://astral.sh/uv/install.sh | sh
   ```

   Debian 13（trixie）には libusb が最初から入っており、`apt install` は何も変えません。uv は `~/.local/bin` に入り、インストーラーがシェルの設定ファイルに PATH の設定を書き足します。シェルを開き直してから、uv が使えるかを確かめてください。

   ```sh
   uv --version
   ```

2. PaSoRi を今のユーザーから使えるようにする

   PaSoRi をつなぎ、nfcpy に読み取り機を探させます。リポジトリを置く前でも、uv の一時的な環境で動かせます。

   ```sh
   uv run --no-project --with nfcpy python -m nfc
   ```

   USB の機器の持ち主は最初は `root` なので、「found usb:054c:06c1 at usb:001:004 but access is denied」のように表示されます。続けて nfcpy が機器のグループを `plugdev` にする udev の規則を足すコマンドを表示します。表示されたコマンドを実行します。RC-S380/S（`054c:06c1`）では、次のコマンドでした。

   ```sh
   sudo sh -c 'echo SUBSYSTEM==\"usb\", ACTION==\"add\", ATTRS{idVendor}==\"054c\", ATTRS{idProduct}==\"06c1\", GROUP=\"plugdev\" >> /etc/udev/rules.d/nfcdev.rules'
   sudo udevadm control -R
   ```

   ユーザーが `plugdev` のグループに入っていなければ、nfcpy は `adduser` でグループに入るコマンドも表示します。そのときは、それも実行します。

   PaSoRi を USB から抜いて挿し直し、もう一度 `uv run --no-project --with nfcpy python -m nfc` を実行します。「found SONY RC-S380/S NFC Port-100 v1.11 at usb:001:005」のように、読み取り機の名前が表示されれば使えます。

3. リポジトリを置き、依存を入れる

   ```sh
   git clone https://github.com/p2hacks2026/post-09.git
   cd post-09/hardware
   uv sync
   uv run tag-writer --help
   ```

   最後の行で、tag-writer の使い方が表示されれば、セットアップは終わりです。

## 使い方

`hardware/` で実行します。

```sh
uv run tag-writer <ドメイン>
```

タグを読み取り機に置くと、1 枚ごとに結果が 1 行表示されます。書き込みに成功したときは、端末の音も鳴ります。表示が出たらタグを外し、次のタグを置きます。Ctrl+C で止めると、成功した枚数を表示して終わります。

```text
OK k7m2x9qa4hzp（成功 1 枚）
書き込み済み k7m2x9qa4hzp
書けない: NDEF 用に初期化されていない
```

| オプション | 内容 |
|---|---|
| `--csv <パス>` | 書き込んだタグの記録。既定は、実行したディレクトリの `tags.csv` |
| `--device <パス>` | nfcpy に渡す読み取り機のパス。既定は `usb`（最初に見つかった USB の読み取り機） |

記録の CSV には ID が入ります。ID を知った人は誰でもそのシールを登録できるので、リポジトリに入れたり共有したりしないでください。`hardware/` の下の `tags.csv` は `.gitignore` で除外しています。`--csv` でほかの名前にするときは、`hardware/` の外に置いてください。

### タグを空にする

試しに書いたタグや書き間違えたタグは、空にしてから書き直します。tag-writer は、シールの URL が入ったタグには書かないためです。

```sh
uv run tag-writer --erase
```

置いたタグには、中身によらず空の NDEF メッセージを書き、空になったかを読み直して確かめます。同じタグを何度置いても、空になれば `OK 空にした` と表示され、端末の音が鳴ります。記録の CSV は変えないので、空にしたタグの ID が、ほかのタグに書かれることはありません。

```text
OK 空にした k7m2x9qa4hzp（空にした 1 枚）
OK 空にした（空にした 2 枚）
消せない: 書き込みが禁止されている
```

## 更新

```sh
git pull
uv sync
```

## テスト

読み取り機がなくても動くテストです。`hardware/` で実行します。

```sh
uv run pytest tag-writer/tests
```
