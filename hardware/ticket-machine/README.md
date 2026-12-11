# ticket-machine

カードをタッチすると、サーボでシールを 1 枚排出する発券機のプログラムです。Raspberry Pi 3 Model B+ と PaSoRi（RC-S380）で動かします。何をするかは仕様（[docs/spec/発券機.md](../docs/spec/発券機.md)）に書いてあります。

今は仕様のうちサーボで排出するところまでを作っています。音はまだ鳴らしません。

実機ではまだ動かしていません。

## セットアップ

Raspberry Pi で、1 回だけ行います。

1. サーボをつなぐ

   [hardware.md](../hardware.md) の「配線」のとおりに、SG90 をジャンパワイヤでつなぎます。

2. PaSoRi を今のユーザーから使えるようにし、uv を入れる

   [tag-writer の README](../tag-writer/README.md) の「セットアップ」の 1 と 2 を行います。tag-writer のセットアップを済ませていれば、この手順は要りません。

3. RPi.GPIO をビルドするための道具を入れる

   サーボのパルスは gpiozero が RPi.GPIO を使って出します。RPi.GPIO は、Python 3.13 用の配布物がないので、`uv sync` のときにソースからビルドします。

   ```sh
   sudo apt install gcc python3-dev
   ```

4. リポジトリを置き、依存を入れる

   ```sh
   git clone https://github.com/p2hacks2026/post-09.git
   cd post-09/hardware
   uv sync
   uv run ticket-machine --help
   ```

   最後の行で、ticket-machine の使い方が表示されれば、セットアップは終わりです。

## 使い方

`hardware/` で実行します。角度はシールを押し出す仕組みに合わせて決めます。

```sh
uv run ticket-machine --standby-angle <待機の角度> --eject-angle <排出の角度>
```

起動すると、サーボが待機の角度に動きます。カードをタッチするたびに、サーボが排出の角度まで動いて待機の角度に戻り、1 行表示されます。カードを置いたままでは 2 枚目は出ません。Ctrl+C で止めると、サーボを待機の角度に戻し、排出した枚数を表示して終わります。

```text
カードをタッチしてください（Ctrl+C で終了）
排出: 起動してから 1 枚
排出: 起動してから 2 枚
終了: 排出 2 枚
```

| オプション | 内容 |
|---|---|
| `--standby-angle <度>` | シールを出していないときのサーボの角度。0〜180。必須 |
| `--eject-angle <度>` | シールを押し出すときのサーボの角度。0〜180。必須 |
| `--hold-seconds <秒>` | 排出の角度で止めておく時間。待機の角度に戻ってから、パルスを止めるまでも同じだけ待つ。既定は 0.5 |
| `--device <パス>` | nfcpy に渡す読み取り機のパス。既定は `usb`（最初に見つかった USB の読み取り機） |

角度とパルスの幅は、gpiozero の既定（0 度で 1 ms、180 度で 2 ms）で対応させています。サーボが思った角度まで回らないときは、この対応を直す必要があります。

## テスト

サーボと読み取り機がなくても動くテストです。サーボは gpiozero の偽のピンに置き換えます。`hardware/` で実行します。

```sh
uv run pytest ticket-machine/tests
```
