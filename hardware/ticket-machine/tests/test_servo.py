from gpiozero.pins.mock import MockFactory, MockPWMPin

from ticket_machine.servo import Servo

# 周期 20 ms のうち、0 度は 1 ms、90 度は 1.5 ms のパルス
DUTY_0 = 0.05
DUTY_90 = 0.075


def _servo(factory: MockFactory, sleeps: list[float]) -> Servo:
    return Servo(standby_angle=0, eject_angle=90, hold_seconds=0.5, pin_factory=factory, sleep=sleeps.append)


def _duties(factory: MockFactory) -> list[float]:
    return [round(s.state, 4) for s in factory.pin(18).states]


def test_排出すると排出の角度まで動かしてから待機の角度に戻す():
    factory = MockFactory(pin_class=MockPWMPin)
    servo = _servo(factory, [])

    servo.dispense()

    duties = [d for d in _duties(factory) if d != 0]
    assert duties == [DUTY_90, DUTY_0]


def test_待機の角度に戻ったら止めておく時間だけ待ってからパルスを止める():
    factory = MockFactory(pin_class=MockPWMPin)
    sleeps: list[float] = []
    servo = _servo(factory, sleeps)

    servo.dispense()

    assert _duties(factory)[-2:] == [DUTY_0, 0]
    assert sleeps == [0.5, 0.5]


def test_待機の角度に戻すと待機の角度のパルスを出してからパルスを止める():
    factory = MockFactory(pin_class=MockPWMPin)
    sleeps: list[float] = []
    servo = _servo(factory, sleeps)

    servo.standby()

    assert _duties(factory) == [0, DUTY_0, 0]
    assert sleeps == [0.5]
