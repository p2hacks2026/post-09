from pathlib import Path

from ticket_machine.servo import Servo

# 周期 20 ms のうち、0 度は 1 ms、90 度は 1.5 ms のパルス（ナノ秒）
DUTY_0 = "1000000"
DUTY_90 = "1500000"


class Writes:
    def __init__(self, chip: Path) -> None:
        self.chip = chip
        self.log: list[tuple[str, str]] = []

    def __call__(self, path: Path, value: str) -> None:
        self.log.append((path.relative_to(self.chip).as_posix(), value))

    def values(self, name: str) -> list[str]:
        return [value for path, value in self.log if path == name]


def _servo(chip: Path, writes: Writes, sleeps: list[float], move_seconds: float = 0.04) -> Servo:
    (chip / "pwm0").mkdir(exist_ok=True)
    return Servo(
        standby_angle=0,
        eject_angle=90,
        hold_seconds=0.5,
        move_seconds=move_seconds,
        chip=chip,
        write=writes,
        sleep=sleeps.append,
    )


def test_排出すると排出の角度まで動かしてから待機の角度に戻す(tmp_path):
    writes = Writes(tmp_path)
    servo = _servo(tmp_path, writes, [])
    servo.standby()
    writes.log.clear()

    servo.dispense()

    assert writes.values("pwm0/duty_cycle") == ["1250000", DUTY_90, "1250000", DUTY_0]


def test_往復のあいだだけパルスを出し待機の角度に戻ったら止めておく時間だけ待って止める(tmp_path):
    writes = Writes(tmp_path)
    sleeps: list[float] = []
    servo = _servo(tmp_path, writes, sleeps)
    servo.standby()
    writes.log.clear()
    sleeps.clear()

    servo.dispense()

    assert [entry for entry in writes.log if entry[0] != "pwm0/period"] == [
        ("pwm0/duty_cycle", "1250000"),
        ("pwm0/enable", "1"),
        ("pwm0/duty_cycle", DUTY_90),
        ("pwm0/duty_cycle", DUTY_0),
        ("pwm0/duty_cycle", "1250000"),
        ("pwm0/enable", "0"),
    ]
    assert sleeps == [0.02, 0.02, 0.5, 0.02, 0.02, 0.5]


def test_pwm0がなければexportしてから周期を20msにする(tmp_path):
    writes = Writes(tmp_path)

    Servo(standby_angle=0, eject_angle=90, hold_seconds=0.5, chip=tmp_path, write=writes, sleep=lambda s: None)

    assert writes.log == [("export", "0"), ("pwm0/period", "20000000")]


def test_移動時間に応じて角度を段階的に更新する(tmp_path):
    writes = Writes(tmp_path)
    sleeps: list[float] = []
    servo = _servo(tmp_path, writes, sleeps, move_seconds=0.06)

    servo.standby()
    writes.log.clear()
    sleeps.clear()

    servo.dispense()

    assert writes.values("pwm0/duty_cycle") == ["1166667", "1333333", "1500000", "1333333", "1166667", DUTY_0]
    assert sleeps == [0.02] * 6 + [0.5, 0.5]


def test_pwm0がすでにあればexportせずに周期を20msにする(tmp_path):
    writes = Writes(tmp_path)

    _servo(tmp_path, writes, [])

    assert writes.log == [("pwm0/period", "20000000")]
