from collections.abc import Callable
import time

from gpiozero import AngularServo
from gpiozero.pins import Factory


class Servo:
    def __init__(
        self,
        standby_angle: float,
        eject_angle: float,
        hold_seconds: float,
        pin: int = 18,
        pin_factory: Factory | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._standby_angle = standby_angle
        self._eject_angle = eject_angle
        self._hold_seconds = hold_seconds
        self._sleep = sleep
        self._servo = AngularServo(
            pin, min_angle=0, max_angle=180, initial_angle=None, pin_factory=pin_factory
        )

    def standby(self) -> None:
        self._servo.angle = self._standby_angle
        self._sleep(self._hold_seconds)
        # ソフトウェアで作るパルスは揺れるので、待っている間に出し続けるとサーボが震える
        self._servo.angle = None

    def dispense(self) -> None:
        self._servo.angle = self._eject_angle
        self._sleep(self._hold_seconds)
        self.standby()
