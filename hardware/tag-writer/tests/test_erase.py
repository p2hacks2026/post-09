import ndef

from tag_writer.erase import Erased, NotEmptied, erase_tag
from tag_writer.process import Failed, Unwritable, UnwritableReason
from test_process import FakeTag, RemovedTag, VanishingTag, _message

# TNF が Empty のレコード 1 件。レコードのないメッセージは nfcpy 1.0.4 が Type 2 タグに書けない
EMPTY_MESSAGE = bytes.fromhex("d00000")


def test_NDEF用に初期化されていないタグは消さない():
    tag = FakeTag(data=None)
    assert erase_tag(tag) == Unwritable(UnwritableReason.NOT_FORMATTED)
    assert tag.written == []


def test_書き込みが禁止されたタグは消さない():
    tag = FakeTag(writeable=False)
    assert erase_tag(tag) == Unwritable(UnwritableReason.READ_ONLY)
    assert tag.written == []


def test_シールのURLが入ったタグを空にして入っていたIDを返す():
    tag = FakeTag(data=_message(ndef.UriRecord("https://example.com/mark/abcdefghjkmn")))
    assert erase_tag(tag) == Erased("abcdefghjkmn")
    assert tag.written == [EMPTY_MESSAGE]


def test_すでに空のタグにも空を書いて成功にする():
    tag = FakeTag(data=b"")
    assert erase_tag(tag) == Erased(None)
    assert tag.written == [EMPTY_MESSAGE]


class StubbornTag(FakeTag):
    def reread_ndef(self) -> bytes | None:
        return _message(ndef.TextRecord("still here"))


def test_読み直したNDEFメッセージが空でなければ空にならなかったとする():
    assert erase_tag(StubbornTag()) == NotEmptied()


def test_読み直せなかったら失敗にする():
    assert erase_tag(VanishingTag()) == Failed("NDEF を読み直せなかった")


def test_書き込みの途中で失敗したらエラーの種類を返す():
    assert erase_tag(RemovedTag()) == Failed("TimeoutError")


class RecordlessTag(FakeTag):
    def reread_ndef(self) -> bytes | None:
        return b""


def test_読み直したNDEFメッセージにレコードがなければ空とする():
    assert erase_tag(RecordlessTag()) == Erased(None)
