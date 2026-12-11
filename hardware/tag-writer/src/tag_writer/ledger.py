import csv
import os
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

_HEADER = ["written_at", "id", "url", "serial"]


@dataclass(frozen=True)
class WrittenTag:
    written_at: datetime
    mark_id: str
    url: str
    serial: str


def append_written_tag(path: Path, written: WrittenTag) -> None:
    is_new = not path.exists()
    with path.open("a", newline="", encoding="utf-8") as file:
        writer = csv.writer(file, lineterminator="\n")
        if is_new:
            writer.writerow(_HEADER)
        writer.writerow([written.written_at.isoformat(), written.mark_id, written.url, written.serial])
        # 書いた直後に電源が落ちても、書き込んだタグの ID が記録に残るようにする
        file.flush()
        os.fsync(file.fileno())


def load_used_ids(path: Path) -> set[str]:
    if not path.exists():
        return set()
    with path.open(newline="", encoding="utf-8") as file:
        return {row["id"] for row in csv.DictReader(file)}
