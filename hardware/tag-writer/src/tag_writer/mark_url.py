import re
from urllib.parse import urlsplit

from tag_writer.mark_id import MARK_ID_ALPHABET, MARK_ID_LENGTH

_MARK_PATH = re.compile(rf"/mark/([{MARK_ID_ALPHABET}]{{{MARK_ID_LENGTH}}})")


def build_mark_url(domain: str, mark_id: str) -> str:
    return f"https://{domain}/mark/{mark_id}"


def extract_mark_id(url: str) -> str | None:
    match = _MARK_PATH.fullmatch(urlsplit(url).path)
    return match.group(1) if match else None
