# tag-writer

シールの NFC タグに、新しいシールの URL を続けて書き込むプログラムです。発券機の Raspberry Pi と PaSoRi（RC-S380）で動かします。何をするかは仕様（[docs/spec/タグの書き込み.md](../docs/spec/タグの書き込み.md)）に書いてあります。

## セットアップ

Raspberry Pi で、1 回だけ行います。

1. libusb と uv を入れる

   ```sh
   sudo apt install libusb-1.0-0
   curl -LsSf https://astral.sh/uv/install.sh | sh
   source $HOME/.local/bin/env
   uv --version
   ```

   Debian 13（trixie）には libusb が最初から入っており、`apt install` は何も変えません。uv は `~/.local/bin` に入ります。`source` の行で、今のシェルの PATH に `~/.local/bin` を足します。新しく開いたシェルでは、この行は要りません。

2. リポジトリを置き、依存を入れる

   ```sh
   git clone https://github.com/p2hacks2026/post-09.git
   cd post-09/hardware
   uv sync
   ```

3. PaSoRi をつなぎ、nfcpy から使えるかを確かめる

   ```sh
   uv run python -m nfc
   ```

   読み取り機が見つかれば、その名前が表示されます。権限が足りないときやカーネルのドライバーが読み取り機を使っているときは、nfcpy が udev の規則を足すコマンドやドライバーを止めるコマンドを表示します。表示されたコマンドを実行し、PaSoRi を挿し直してから、もう一度確かめてください。

## 使い方

`hardware/` で実行します。

```sh
uv run --package tag-writer tag-writer <ドメイン>
```

タグを読み取り機に置くと、1 枚ごとに結果が 1 行表示されます。表示が出たらタグを外し、次のタグを置きます。Ctrl+C で止めると、成功した枚数を表示して終わります。

```text
OK k7m2x9qa4hzp（成功 1 枚）
書き込み済み k7m2x9qa4hzp
書けない: NDEF 用に初期化されていない
```

| オプション | 内容 |
|---|---|
| `--csv <パス>` | 書き込んだタグの記録。既定は、実行したディレクトリの `tags.csv` |
| `--device <パス>` | nfcpy に渡す読み取り機のパス。既定は `usb`（最初に見つかった USB の読み取り機） |

記録の CSV には ID が入ります。ID を知った人は誰でもそのシールを登録できるので、リポジトリに入れたり共有したりしないでください。`hardware/tag-writer/` の下の CSV は `.gitignore` で除外しています。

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
