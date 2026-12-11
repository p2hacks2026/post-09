from ticket_machine.dispenser import Dispenser, run


class FakeServo:
    def __init__(self) -> None:
        self.calls: list[str] = []

    def standby(self) -> None:
        self.calls.append("standby")

    def dispense(self) -> None:
        self.calls.append("dispense")


def test_カードを検出するたびにサーボを1往復させ起動してから排出した枚数を表示する():
    servo = FakeServo()
    lines: list[str] = []
    dispenser = Dispenser(servo, play=lambda: None, show=lines.append)

    dispenser.on_card()
    dispenser.on_card()

    assert servo.calls == ["dispense", "dispense"]
    assert lines == ["排出: 起動してから 1 枚", "排出: 起動してから 2 枚"]


def test_起動するとサーボを待機の角度にしてからカードを待つ():
    servo = FakeServo()
    calls_when_listening: list[list[str]] = []

    run(servo, play=lambda: None, listen=lambda on_card: calls_when_listening.append(list(servo.calls)), show=lambda line: None)

    assert calls_when_listening == [["standby"]]


def test_Ctrl_Cで止めるとサーボの往復の途中でも待機の角度に戻し排出した枚数を表示して終わる():
    servo = FakeServo()
    lines: list[str] = []

    def listen(on_card):
        on_card()
        servo.calls.append("dispense")  # 2 枚目の往復を始めたところで止められた
        raise KeyboardInterrupt

    run(servo, play=lambda: None, listen=listen, show=lines.append)

    assert servo.calls[-1] == "standby"
    assert lines[-1] == "終了: 排出 1 枚"


def test_カードを検出したら音を鳴らしてからサーボを動かす():
    servo = FakeServo()
    dispenser = Dispenser(servo, play=lambda: servo.calls.append("play"), show=lambda line: None)

    dispenser.on_card()

    assert servo.calls == ["play", "dispense"]
