from collections.abc import Callable
from typing import Protocol


class ServoLike(Protocol):
    def standby(self) -> None: ...
    def dispense(self) -> None: ...


class Dispenser:
    def __init__(self, servo: ServoLike, play: Callable[[], None], show: Callable[[str], None] = print) -> None:
        self._servo = servo
        self._play = play
        self._show = show
        self._count = 0

    @property
    def count(self) -> int:
        return self._count

    def on_card(self) -> None:
        self._play()
        self._servo.dispense()
        self._count += 1
        self._show(f"排出: 起動してから {self._count} 枚")


def run(
    servo: ServoLike,
    play: Callable[[], None],
    listen: Callable[[Callable[[], None]], None],
    show: Callable[[str], None] = print,
) -> None:
    servo.standby()
    dispenser = Dispenser(servo, play, show)
    try:
        listen(dispenser.on_card)
    except KeyboardInterrupt:
        pass
    servo.standby()
    show(f"終了: 排出 {dispenser.count} 枚")
