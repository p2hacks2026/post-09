from collections.abc import Callable
from pathlib import Path
import time


PERIOD_NS = 20_000_000


class Servo:
    def __init__(
        self,
        standby_angle: float,
        eject_angle: float,
        hold_seconds: float,
        chip: Path = Path("/sys/class/pwm/pwmchip0"),
        write: Callable[[Path, str], None] = lambda path, value: path.write_text(value),
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._standby_angle = standby_angle
        self._eject_angle = eject_angle
        self._hold_seconds = hold_seconds
        self._pwm = chip / "pwm0"
        self._write = write
        self._sleep = sleep
        self._enabled = False
        if not self._pwm.exists():
            write(chip / "export", "0")
        write(self._pwm / "period", str(PERIOD_NS))

    def _move(self, angle: float) -> None:
        self._write(self._pwm / "duty_cycle", str(_pulse_ns(angle)))
        if not self._enabled:
            self._write(self._pwm / "enable", "1")
            self._enabled = True

    def standby(self) -> None:
        self._move(self._standby_angle)
        self._sleep(self._hold_seconds)
        # パルスを止めると、待っている間はサーボが力をかけずに止まる
        self._write(self._pwm / "enable", "0")
        self._enabled = False

    def dispense(self) -> None:
        self._move(self._eject_angle)
        self._sleep(self._hold_seconds)
        self.standby()


def _pulse_ns(angle: float) -> int:
    # 0〜180 度を 1〜2 ms に対応させる。何 ms で何度になるかはサーボの個体で違うので、実機で合わせ直すことがある
    return round(1_000_000 + angle / 180 * 1_000_000)
