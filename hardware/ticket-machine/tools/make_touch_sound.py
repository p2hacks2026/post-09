"""同梱のタッチ音 src/ticket_machine/sounds/touch.wav を作る。

交通系 IC カードの読み取り機のような、短く高い音を 2 回鳴らす音を正弦波から合成する。
hardware/ で `uv run python ticket-machine/tools/make_touch_sound.py` を実行する。
"""

import math
from pathlib import Path
import struct
import wave

RATE = 44_100
FREQUENCY = 2_000
BEEP_SECONDS = 0.06
GAP_SECONDS = 0.04
FADE_SECONDS = 0.005
AMPLITUDE = 0.6


def beep() -> list[float]:
    count = round(BEEP_SECONDS * RATE)
    fade = round(FADE_SECONDS * RATE)
    samples = []
    for i in range(count):
        # 端を急に切ると、プツッという雑音が出る
        envelope = min(1.0, i / fade, (count - 1 - i) / fade)
        samples.append(AMPLITUDE * envelope * math.sin(2 * math.pi * FREQUENCY * i / RATE))
    return samples


def main() -> None:
    samples = beep() + [0.0] * round(GAP_SECONDS * RATE) + beep()
    path = Path(__file__).resolve().parent.parent / "src" / "ticket_machine" / "sounds" / "touch.wav"
    with wave.open(str(path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(b"".join(struct.pack("<h", round(s * 32767)) for s in samples))
    print(path)


if __name__ == "__main__":
    main()
