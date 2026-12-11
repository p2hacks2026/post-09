import ndef

from tag_writer.process import (
    AlreadyWritten,
    Failed,
    Mismatch,
    Unwritable,
    UnwritableReason,
    Written,
    process_tag,
)


def _message(*records: ndef.Record) -> bytes:
    return b"".join(ndef.message_encoder(list(records)))


class FakeTag:
    def __init__(self, data: bytes | None = b"", writeable: bool = True, capacity: int = 137):
        self.serial = "04a1b2c3d4e5f6"
        self.data = data
        self.is_writeable = writeable
        self.capacity = capacity
        self.written: list[bytes] = []

    def read_ndef(self) -> bytes | None:
        return self.data

    def write_ndef(self, data: bytes) -> None:
        self.written.append(data)
        self.data = data

    def reread_ndef(self) -> bytes | None:
        return self.data


def _process(tag, used_ids=None, pick=lambda: "k7m2x9qa4hzp"):
    return process_tag(tag, "example.com", set() if used_ids is None else used_ids, pick=pick)


def test_NDEF用に初期化されていないタグには書かない():
    tag = FakeTag(data=None)
    assert _process(tag) == Unwritable(UnwritableReason.NOT_FORMATTED)
    assert tag.written == []


def test_書き込みが禁止されたタグには書かない():
    tag = FakeTag(writeable=False)
    assert _process(tag) == Unwritable(UnwritableReason.READ_ONLY)
    assert tag.written == []


def test_markのURLが入っているタグには書かず入っていたIDを返す():
    tag = FakeTag(
        data=_message(ndef.TextRecord("memo"), ndef.UriRecord("https://other.example/mark/abcdefghjkmn"))
    )
    assert _process(tag) == AlreadyWritten("abcdefghjkmn")
    assert tag.written == []


def test_それ以外のタグには新しいIDのURLレコード1件だけを書く():
    tag = FakeTag(data=_message(ndef.TextRecord("memo")))
    url = "https://example.com/mark/k7m2x9qa4hzp"
    assert _process(tag) == Written("k7m2x9qa4hzp", url)
    assert tag.written == [_message(ndef.UriRecord(url))]


def test_書くNDEFメッセージより容量が小さいタグには書かない():
    tag = FakeTag(capacity=10)
    assert _process(tag) == Unwritable(UnwritableReason.TOO_SMALL)
    assert tag.written == []


class CorruptingTag(FakeTag):
    def reread_ndef(self) -> bytes | None:
        return _message(ndef.UriRecord("https://example.com/mark/abcdefghjkmn"))


def test_読み直したURLが書いたURLと違えば不一致にする():
    assert _process(CorruptingTag()) == Mismatch("k7m2x9qa4hzp")


class RemovedTag(FakeTag):
    def write_ndef(self, data: bytes) -> None:
        raise TimeoutError("tag removed")


def test_書き込みの途中で失敗したらエラーの種類を返す():
    assert _process(RemovedTag()) == Failed("TimeoutError")


def test_書き込みに失敗したIDも使ったIDに加え次は別のIDを作る():
    used_ids: set[str] = set()
    candidates = iter(["k7m2x9qa4hzp", "k7m2x9qa4hzp", "abcdefghjkmn"])
    pick = lambda: next(candidates)
    assert _process(RemovedTag(), used_ids, pick) == Failed("TimeoutError")
    assert _process(FakeTag(), used_ids, pick) == Written("abcdefghjkmn", "https://example.com/mark/abcdefghjkmn")
    assert used_ids == {"k7m2x9qa4hzp", "abcdefghjkmn"}


class VanishingTag(FakeTag):
    def reread_ndef(self) -> bytes | None:
        return None


def test_読み直せなかったら失敗にする():
    assert _process(VanishingTag()) == Failed("NDEF を読み直せなかった")
