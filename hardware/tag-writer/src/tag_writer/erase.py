from dataclasses import dataclass

import ndef

from tag_writer.process import Failed, TagPort, Unwritable, UnwritableReason, find_mark_id, guard


@dataclass(frozen=True)
class Erased:
    mark_id: str | None


@dataclass(frozen=True)
class NotEmptied:
    pass


EraseResult = Erased | NotEmptied | Unwritable | Failed

# レコードのないメッセージ（0 バイト）は、nfcpy 1.0.4 の Type 2 タグの書き込みが UnboundLocalError で落ちる。
# TNF が Empty のレコード 1 件にすると 3 バイトになり、その不具合を通らない
EMPTY_MESSAGE = b"".join(ndef.message_encoder([ndef.Record()]))


def erase_tag(tag: TagPort) -> EraseResult:
    return guard(lambda: _erase_tag(tag))


def _erase_tag(tag: TagPort) -> EraseResult:
    current = tag.read_ndef()
    if current is None:
        return Unwritable(UnwritableReason.NOT_FORMATTED)
    if not tag.is_writeable:
        return Unwritable(UnwritableReason.READ_ONLY)
    tag.write_ndef(EMPTY_MESSAGE)
    reread = tag.reread_ndef()
    if reread is None:
        return Failed("NDEF を読み直せなかった")
    if not _is_empty(reread):
        return NotEmptied()
    return Erased(find_mark_id(current))


def _is_empty(data: bytes) -> bool:
    return all(record.type == "" for record in ndef.message_decoder(data, errors="relax"))
