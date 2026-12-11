from dataclasses import dataclass

from tag_writer.process import Failed, TagPort, Unwritable, UnwritableReason, find_mark_id, guard


@dataclass(frozen=True)
class Erased:
    mark_id: str | None


@dataclass(frozen=True)
class AlreadyEmpty:
    pass


@dataclass(frozen=True)
class NotEmptied:
    pass


EraseResult = Erased | AlreadyEmpty | NotEmptied | Unwritable | Failed


def erase_tag(tag: TagPort) -> EraseResult:
    return guard(lambda: _erase_tag(tag))


def _erase_tag(tag: TagPort) -> EraseResult:
    current = tag.read_ndef()
    if current is None:
        return Unwritable(UnwritableReason.NOT_FORMATTED)
    if not tag.is_writeable:
        return Unwritable(UnwritableReason.READ_ONLY)
    tag.write_ndef(b"")
    reread = tag.reread_ndef()
    if reread is None:
        return Failed("NDEF を読み直せなかった")
    if reread != b"":
        return NotEmptied()
    return Erased(find_mark_id(current))
