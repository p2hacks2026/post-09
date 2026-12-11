import argparse
import sys
from datetime import datetime
from pathlib import Path

import nfc

from tag_writer.ledger import WrittenTag, append_written_tag, load_used_ids
from tag_writer.nfc_tag import NfcTag
from tag_writer.output import format_result
from tag_writer.process import Written, process_tag


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="シールの NFC タグに、新しいシールの URL を続けて書き込む")
    parser.add_argument("domain", help="URL のドメイン。https://<domain>/mark/<ID> を書き込む")
    parser.add_argument("--csv", type=Path, default=Path("tags.csv"), help="書き込んだタグの記録（既定: tags.csv）")
    parser.add_argument("--device", default="usb", help="nfcpy に渡す読み取り機のパス（既定: usb）")
    args = parser.parse_args(argv)

    used_ids = load_used_ids(args.csv)
    succeeded = 0

    def on_connect(tag: nfc.tag.Tag) -> bool:
        nonlocal succeeded
        nfc_tag = NfcTag(tag)
        result = process_tag(nfc_tag, args.domain, used_ids)
        if isinstance(result, Written):
            append_written_tag(
                args.csv,
                WrittenTag(datetime.now().astimezone(), result.mark_id, result.url, nfc_tag.serial),
            )
            succeeded += 1
        print(format_result(result, succeeded), flush=True)
        # True を返すと、nfcpy はタグが外れるまで待ってから connect を返す
        return True

    try:
        clf = nfc.ContactlessFrontend(args.device)
    except OSError as error:
        print(f"読み取り機を開けない: {error}", file=sys.stderr)
        return 1

    print(f"タグを置いてください（Ctrl+C で終了）。記録: {args.csv}", flush=True)
    try:
        with clf:
            # Ctrl+C と読み取り機の入出力のエラーでは、connect は False を返す
            while clf.connect(rdwr={"on-connect": on_connect}) is not False:
                pass
    except KeyboardInterrupt:
        pass
    print(f"終了: 成功 {succeeded} 枚")
    return 0


if __name__ == "__main__":
    sys.exit(main())
