import nfc.tag


class NfcTag:
    """nfcpy のタグを process_tag の TagPort に合わせる。"""

    def __init__(self, tag: nfc.tag.Tag) -> None:
        self._tag = tag
        self.serial = tag.identifier.hex()

    @property
    def is_writeable(self) -> bool:
        return self._tag.ndef.is_writeable

    @property
    def capacity(self) -> int:
        return self._tag.ndef.capacity

    def read_ndef(self) -> bytes | None:
        ndef = self._tag.ndef
        return None if ndef is None else ndef.octets

    def write_ndef(self, data: bytes) -> None:
        self._tag.ndef.octets = data

    def reread_ndef(self) -> bytes | None:
        # octets は書いた値を覚えているだけなので、has_changed でタグから読み直させる。
        # 読めなかったときは tag.ndef が None になる
        self._tag.ndef.has_changed
        ndef = self._tag.ndef
        return None if ndef is None else ndef.octets
