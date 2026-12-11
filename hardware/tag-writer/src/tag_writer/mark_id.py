from collections.abc import Callable

import nanoid

# apps/bikkuri-mark/shared/entity/mark/id.ts と同じ文字と長さ
MARK_ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"
MARK_ID_LENGTH = 12


def _random_mark_id() -> str:
    return nanoid.generate(MARK_ID_ALPHABET, MARK_ID_LENGTH)


def generate_mark_id(used_ids: set[str], pick: Callable[[], str] = _random_mark_id) -> str:
    while True:
        mark_id = pick()
        if mark_id not in used_ids:
            return mark_id
