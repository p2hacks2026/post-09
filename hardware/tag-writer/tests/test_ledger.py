from datetime import datetime, timedelta, timezone

from tag_writer.ledger import WrittenTag, append_written_tag, load_used_ids

JST = timezone(timedelta(hours=9))


def _written(mark_id: str) -> WrittenTag:
    return WrittenTag(
        written_at=datetime(2026, 12, 11, 10, 0, 0, tzinfo=JST),
        mark_id=mark_id,
        url=f"https://example.com/mark/{mark_id}",
        serial="04a1b2c3d4e5f6",
    )


def test_CSVがなければ見出しの行を付けて作り1行を書く(tmp_path):
    path = tmp_path / "tags.csv"
    append_written_tag(path, _written("k7m2x9qa4hzp"))
    assert path.read_text().splitlines() == [
        "written_at,id,url,serial",
        "2026-12-11T10:00:00+09:00,k7m2x9qa4hzp,https://example.com/mark/k7m2x9qa4hzp,04a1b2c3d4e5f6",
    ]


def test_CSVがあれば見出しを付けずに行を足す(tmp_path):
    path = tmp_path / "tags.csv"
    append_written_tag(path, _written("k7m2x9qa4hzp"))
    append_written_tag(path, _written("abcdefghjkmn"))
    lines = path.read_text().splitlines()
    assert len(lines) == 3
    assert lines[2].split(",")[1] == "abcdefghjkmn"


def test_起動時にCSVのすべての行のIDを読む(tmp_path):
    path = tmp_path / "tags.csv"
    append_written_tag(path, _written("k7m2x9qa4hzp"))
    append_written_tag(path, _written("abcdefghjkmn"))
    assert load_used_ids(path) == {"k7m2x9qa4hzp", "abcdefghjkmn"}


def test_CSVがなければ使ったIDはない(tmp_path):
    assert load_used_ids(tmp_path / "tags.csv") == set()
