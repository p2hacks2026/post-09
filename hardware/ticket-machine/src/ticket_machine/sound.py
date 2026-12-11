from collections.abc import Callable
from pathlib import Path
import subprocess
import threading


class Sound:
    def __init__(
        self,
        path: Path,
        show: Callable[[str], None] = print,
        popen: Callable[..., subprocess.Popen] = subprocess.Popen,
        spawn: Callable[[Callable[[], None]], None] = lambda f: threading.Thread(target=f, daemon=True).start(),
    ) -> None:
        self._path = path
        self._show = show
        self._popen = popen
        self._spawn = spawn

    def play(self) -> None:
        try:
            # aplay は別のプロセスで動くので、読めないファイルはここで見つけて表示する
            with self._path.open("rb"):
                pass
            process = self._popen(["aplay", "-q", str(self._path)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError as error:
            self._show(f"音を鳴らせない: {error}")
            return

        def watch() -> None:
            returncode = process.wait()
            if returncode != 0:
                self._show(f"音を鳴らせない: aplay が終了コード {returncode} で終わった")

        self._spawn(watch)
