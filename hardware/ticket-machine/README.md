# ticket-machine

カードをタッチすると、サーボでシールを 1 枚排出する発券機のプログラムです。Raspberry Pi 3 Model B+ と PaSoRi（RC-S380）で動かします。何をするかは仕様（[docs/spec/発券機.md](../docs/spec/発券機.md)）に書いてあります。

Raspberry Pi 3 Model B+ で、学生証をタッチするとサーボが排出の角度まで動いて待機の角度に戻ることを確かめました。

## セットアップ

Raspberry Pi で、1 回だけ行います。

1. サーボをつなぐ

   [hardware.md](../hardware.md) の「配線」のとおりに、SG90 をジャンパワイヤでつなぎます。

2. PaSoRi を今のユーザーから使えるようにし、uv を入れる

   [tag-writer の README](../tag-writer/README.md) の「セットアップ」の 1 と 2 を行います。tag-writer のセットアップを済ませていれば、この手順は要りません。

3. サーボのパルスを出す `pwm-gpio` を有効にする

   サーボのパルスは、カーネルの `pwm-gpio` のドライバーが GPIO4 から出します。`/boot/firmware/config.txt` の最後に次の 1 行を足し、再起動します。

   ```text
   dtoverlay=pwm-gpio,gpio=4
   ```

   再起動したら、PWM ができたかを確かめます。

   ```sh
   ls -l /sys/class/pwm/
   ```

   `pwmchip0 -> ../../devices/platform/pwm_gpio@4/pwm/pwmchip0` のように、`pwm_gpio@4` を指す `pwmchip0` があれば使えます。プログラムは `pwmchip0` に書き込みます。

   `/sys/class/pwm/pwmchip0/export` には、gpio のグループが書き込めます。`groups` の出力に `gpio` がなければ、グループに入ってからログインし直します。

   ```sh
   groups
   sudo adduser $USER gpio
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

起動すると、サーボが待機の角度に動きます。カードをタッチするたびに、音が鳴り、サーボが排出の角度まで動いて待機の角度に戻り、1 行表示されます。音を鳴らせなかったときは、その理由も 1 行表示されます。サーボはそのまま動きます。カードを置いたままでは 2 枚目は出ません。Ctrl+C で止めると、サーボを待機の角度に戻し、排出した枚数を表示して終わります。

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
| `--move-seconds <秒>` | 待機角度と排出角度の間を片道で移動する時間。既定は 1.0。小さくすると速く、大きくすると遅くなる |
| `--device <パス>` | nfcpy に渡す読み取り機のパス。既定は `usb`（最初に見つかった USB の読み取り機） |
| `--sound <パス>` | カードをタッチしたときに `aplay` で鳴らす WAV ファイル。既定は同梱のタッチ音（`src/ticket_machine/sounds/touch.wav`） |

移動時間は角度指示を段階的に更新して実現します。起動時はサーボの現在角度が分からないため、最初に待機角度へ動かすときだけ目標角度を直接指示します。

角度とパルスの幅は、0 度で 1 ms、180 度で 2 ms に対応させています。サーボが思った角度まで回らないときは、この対応を直す必要があります。

### 同梱のタッチ音を作り直す

同梱のタッチ音は短く高い音を 2 回鳴らす音で、正弦波から合成しています。音の高さや長さは `tools/make_touch_sound.py` の定数で決めています。定数を変えたら、`hardware/` で次を実行して作り直します。

```sh
uv run python ticket-machine/tools/make_touch_sound.py
```

## テスト

サーボと読み取り機がなくても動くテストです。サーボは `/sys/class/pwm/pwmchip0` への書き込みを記録する偽物に置き換えます。`hardware/` で実行します。

```sh
uv run pytest ticket-machine/tests
```
