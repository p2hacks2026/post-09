import argparse
import functools
import math
from pathlib import Path
import sys
from collections.abc import Callable

import nfc

from ticket_machine.dispenser import run
from ticket_machine.servo import Servo
from ticket_machine.sound import Sound

DEFAULT_SOUND = Path(__file__).parent / "sounds" / "touch.wav"


def _angle(value: str) -> float:
    angle = float(value)
    if not 0 <= angle <= 180:
        raise argparse.ArgumentTypeError("角度は 0 から 180 までで指定してください")
    return angle


def _positive_seconds(value: str) -> float:
    seconds = float(value)
    if not math.isfinite(seconds) or seconds <= 0:
        raise argparse.ArgumentTypeError("移動時間は 0 より大きい有限の秒数で指定してください")
    return seconds


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="カードのタッチでシールを 1 枚排出する")
    parser.add_argument("--standby-angle", type=_angle, required=True, help="シールを出していないときのサーボの角度（0〜180 度）")
    parser.add_argument("--eject-angle", type=_angle, required=True, help="シールを押し出すときのサーボの角度（0〜180 度）")
    parser.add_argument("--hold-seconds", type=float, default=0.5, help="排出の角度で止めておく時間（秒、既定: 0.5）")
    parser.add_argument("--move-seconds", type=_positive_seconds, default=1.0, help="角度間の片道移動時間（秒、既定: 1.0）")
    parser.add_argument("--device", default="usb", help="nfcpy に渡す読み取り機のパス（既定: usb）")
    parser.add_argument("--sound", type=Path, default=DEFAULT_SOUND, help="カードを検出したときに鳴らす WAV ファイル（既定: 同梱のタッチ音）")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        clf = nfc.ContactlessFrontend(args.device)
    except OSError as error:
        print(f"読み取り機を開けない: {error}", file=sys.stderr)
        return 1

    def listen(on_card: Callable[[], None]) -> None:
        def on_connect(tag: nfc.tag.Tag) -> bool:
            on_card()
            # True を返すと、nfcpy はカードが離れるまで待ってから connect を返す
            return True

        with clf:
            # Ctrl+C と読み取り機の入出力のエラーでは、connect は False を返す
            while clf.connect(rdwr={"on-connect": on_connect}) is not False:
                pass

    show = functools.partial(print, flush=True)
    servo = Servo(args.standby_angle, args.eject_angle, args.hold_seconds, args.move_seconds)
    sound = Sound(args.sound, show=show)
    print("カードをタッチしてください（Ctrl+C で終了）", flush=True)
    run(servo, sound.play, listen, show=show)
    return 0


if __name__ == "__main__":
    sys.exit(main())
