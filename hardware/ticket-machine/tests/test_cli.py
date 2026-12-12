import pytest

from ticket_machine.cli import parse_args


def test_待機と排出の角度を受け取る():
    args = parse_args(["--standby-angle", "0", "--eject-angle", "90"])
    assert (args.standby_angle, args.eject_angle) == (0, 90)


@pytest.mark.parametrize("argv", [["--eject-angle", "90"], ["--standby-angle", "0"]])
def test_待機と排出の角度のどちらかがなければ起動しない(argv):
    with pytest.raises(SystemExit):
        parse_args(argv)


@pytest.mark.parametrize("angle", ["-1", "181"])
def test_角度が0から180の外なら起動しない(angle):
    with pytest.raises(SystemExit):
        parse_args(["--standby-angle", angle, "--eject-angle", "90"])


def test_止めておく時間を省略すると0_5秒():
    args = parse_args(["--standby-angle", "0", "--eject-angle", "90"])
    assert args.hold_seconds == 0.5


def test_片道の移動時間を省略すると1秒():
    args = parse_args(["--standby-angle", "0", "--eject-angle", "90"])
    assert args.move_seconds == 1.0


def test_片道の移動時間を指定できる():
    args = parse_args(["--standby-angle", "0", "--eject-angle", "90", "--move-seconds", "2"])
    assert args.move_seconds == 2.0


@pytest.mark.parametrize("seconds", ["0", "-1", "inf", "nan"])
def test_片道の移動時間は正の有限値に限る(seconds):
    with pytest.raises(SystemExit):
        parse_args(["--standby-angle", "0", "--eject-angle", "90", "--move-seconds", seconds])


def test_読み取り機を省略するとusb():
    args = parse_args(["--standby-angle", "0", "--eject-angle", "90"])
    assert args.device == "usb"


def test_音のファイルを省略すると同梱のタッチ音を使う():
    args = parse_args(["--standby-angle", "0", "--eject-angle", "90"])
    assert args.sound.name == "touch.wav"
    assert args.sound.is_file()
