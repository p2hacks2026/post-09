from collections.abc import Callable
from dataclasses import dataclass
from enum import Enum
from typing import Protocol, TypeVar

import ndef

from tag_writer.mark_id import generate_mark_id, random_mark_id
from tag_writer.mark_url import build_mark_url, extract_mark_id


class TagPort(Protocol):
    serial: str
    is_writeable: bool
    capacity: int

    def read_ndef(self) -> bytes | None: ...

    def write_ndef(self, data: bytes) -> None: ...

    def reread_ndef(self) -> bytes | None: ...


class UnwritableReason(Enum):
    NOT_FORMATTED = "NDEF 用に初期化されていない"
    READ_ONLY = "書き込みが禁止されている"
    TOO_SMALL = "容量が足りない"


@dataclass(frozen=True)
class Written:
    mark_id: str
    url: str


@dataclass(frozen=True)
class AlreadyWritten:
    mark_id: str


@dataclass(frozen=True)
class Unwritable:
    reason: UnwritableReason


@dataclass(frozen=True)
class Mismatch:
    mark_id: str


@dataclass(frozen=True)
class Failed:
    error: str


Result = Written | AlreadyWritten | Unwritable | Mismatch | Failed


def process_tag(
    tag: TagPort, domain: str, used_ids: set[str], pick: Callable[[], str] = random_mark_id
) -> Result:
    return guard(lambda: _process_tag(tag, domain, used_ids, pick))


R = TypeVar("R")


def guard(run: Callable[[], R]) -> R | Failed:
    # タグが外れたときなどの通信の失敗は nfcpy の種類の違う例外で届く。どれも 1 枚の失敗として扱い、次のタグに進む
    try:
        return run()
    except Exception as error:
        return Failed(type(error).__name__)


def _process_tag(tag: TagPort, domain: str, used_ids: set[str], pick: Callable[[], str]) -> Result:
    current = tag.read_ndef()
    if current is None:
        return Unwritable(UnwritableReason.NOT_FORMATTED)
    if not tag.is_writeable:
        return Unwritable(UnwritableReason.READ_ONLY)
    existing_id = find_mark_id(current)
    if existing_id is not None:
        return AlreadyWritten(existing_id)
    mark_id = generate_mark_id(used_ids, pick)
    used_ids.add(mark_id)
    url = build_mark_url(domain, mark_id)
    message = b"".join(ndef.message_encoder([ndef.UriRecord(url)]))
    if len(message) > tag.capacity:
        return Unwritable(UnwritableReason.TOO_SMALL)
    tag.write_ndef(message)
    reread = tag.reread_ndef()
    if reread is None:
        return Failed("NDEF を読み直せなかった")
    if _uris(reread) != [url]:
        return Mismatch(mark_id)
    return Written(mark_id, url)


def _uris(data: bytes) -> list[str]:
    return [r.iri for r in ndef.message_decoder(data, errors="relax") if isinstance(r, ndef.UriRecord)]


def find_mark_id(data: bytes) -> str | None:
    for uri in _uris(data):
        mark_id = extract_mark_id(uri)
        if mark_id is not None:
            return mark_id
    return None
