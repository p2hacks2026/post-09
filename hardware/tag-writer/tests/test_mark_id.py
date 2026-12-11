import re

from tag_writer.mark_id import generate_mark_id


def test_生成したIDは31字から選んだ12字である():
    mark_id = generate_mark_id(set())
    assert re.fullmatch(r"[23456789abcdefghjkmnpqrstuvwxyz]{12}", mark_id)


def test_使ったIDと重なる候補は捨てて作り直す():
    candidates = iter(["aaaaaaaaaaaa", "bbbbbbbbbbbb"])
    mark_id = generate_mark_id({"aaaaaaaaaaaa"}, pick=lambda: next(candidates))
    assert mark_id == "bbbbbbbbbbbb"
