# くまとゆかいな仲間たち ハードウェア

## 使用機器

- Raspberry Pi（以下:ラズパイ）
- PASORI（以下：リーダー）
- サーボモーターSG90
- スピーカー

## 言語

Python使用予定

## 文書

- 仕様: [docs/spec/index.md](docs/spec/index.md)
- タグの書き込みのセットアップと使い方: [tag-writer/README.md](tag-writer/README.md)
- 発券機のセットアップと使い方: [ticket-machine/README.md](ticket-machine/README.md)

## 配線

### サーボモーター（SG90）

ラズパイ（Raspberry Pi 3 Model B+）の 40 ピンのヘッダに、ジャンパワイヤでつなぐ。ピン番号はヘッダの物理的な番号。

| SG90 の線 | 役割 | ヘッダのピン |
| --- | --- | --- |
| 赤 | 電源（5V） | 2 |
| 茶 | GND | 6 |
| 橙 | 信号 | 7（GPIO4） |

信号のパルスは、カーネルの `pwm-gpio` のドライバーで出す（`/boot/firmware/config.txt` に `dtoverlay=pwm-gpio,gpio=4`）。3.5mm の音声出力が PWM の回路を使うため、PWM の回路は使わない。
