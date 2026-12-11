from pathlib import Path

from ticket_machine.sound import Sound


class FakeProcess:
    def __init__(self, returncode: int = 0) -> None:
        self.returncode = returncode
        self.waited = False

    def wait(self) -> int:
        self.waited = True
        return self.returncode


class FakePopen:
    def __init__(self, process: FakeProcess | None = None, error: OSError | None = None) -> None:
        self.process = process or FakeProcess()
        self.error = error
        self.commands: list[list[str]] = []

    def __call__(self, command: list[str], **kwargs) -> FakeProcess:
        if self.error is not None:
            raise self.error
        self.commands.append(command)
        return self.process


def _wav(tmp_path: Path) -> Path:
    path = tmp_path / "touch.wav"
    path.write_bytes(b"RIFF")
    return path


def test_再生するとaplayに音のファイルを渡して起動し終わりを待たない(tmp_path):
    wav = _wav(tmp_path)
    popen = FakePopen()
    spawned: list = []

    Sound(wav, show=lambda line: None, popen=popen, spawn=spawned.append).play()

    assert popen.commands == [["aplay", "-q", str(wav)]]
    assert popen.process.waited is False


def test_再生するときに音のファイルを読めなければ失敗を1行表示しaplayを起動しない(tmp_path):
    popen = FakePopen()
    lines: list[str] = []

    Sound(tmp_path / "missing.wav", show=lines.append, popen=popen, spawn=lambda f: f()).play()

    assert popen.commands == []
    assert len(lines) == 1
    assert lines[0].startswith("音を鳴らせない: ")


def test_aplayを起動できなければ失敗を1行表示する(tmp_path):
    lines: list[str] = []
    popen = FakePopen(error=FileNotFoundError("aplay"))

    Sound(_wav(tmp_path), show=lines.append, popen=popen, spawn=lambda f: f()).play()

    assert len(lines) == 1
    assert lines[0].startswith("音を鳴らせない: ")


def test_aplayが失敗して終わったら失敗を1行表示する(tmp_path):
    lines: list[str] = []
    popen = FakePopen(process=FakeProcess(returncode=1))

    Sound(_wav(tmp_path), show=lines.append, popen=popen, spawn=lambda f: f()).play()

    assert lines == ["音を鳴らせない: aplay が終了コード 1 で終わった"]


def test_aplayが正常に終わったら何も表示しない(tmp_path):
    lines: list[str] = []

    Sound(_wav(tmp_path), show=lines.append, popen=FakePopen(), spawn=lambda f: f()).play()

    assert lines == []
