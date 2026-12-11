import argparse
import sys
from collections.abc import Callable
from datetime import datetime
from pathlib import Path

import nfc

from tag_writer.erase import Erased, erase_tag
from tag_writer.ledger import WrittenTag, append_written_tag, load_used_ids
from tag_writer.nfc_tag import NfcTag
from tag_writer.output import format_erase_result, format_result
from tag_writer.process import Written, process_tag


def parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="シールの NFC タグに、新しいシールの URL を続けて書き込む")
    parser.add_argument("domain", nargs="?", help="URL のドメイン。https://<domain>/mark/<ID> を書き込む")
    parser.add_argument("--erase", action="store_true", help="書き込まずに、置いたタグの NDEF メッセージを空にする")
    parser.add_argument("--csv", type=Path, default=Path("tags.csv"), help="書き込んだタグの記録（既定: tags.csv）")
    parser.add_argument("--device", default="usb", help="nfcpy に渡す読み取り機のパス（既定: usb）")
    args = parser.parse_args(argv)
    if not args.erase and args.domain is None:
        parser.error("書き込むときは、URL のドメインを指定してください")
    if args.erase and args.domain is not None:
        parser.error("--erase では、URL のドメインを指定しません")
    return args


class LedgerError(Exception):
    """CSV に追記できなかった。

    nfcpy の connect は OSError を受け止めて False を返すので、そのままでは黙って止まる。
    OSError でない例外に包んで connect の外まで届け、エラーとして表示する。
    """


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if args.erase:
        banner = "消去: 置いたタグの NDEF メッセージを空にする"
        on_tag, summary = _eraser()
    else:
        banner = f"書き込み: https://{args.domain}/mark/<ID>、記録: {args.csv}"
        on_tag, summary = _writer(args.domain, args.csv)

    def on_connect(tag: nfc.tag.Tag) -> bool:
        print(on_tag(NfcTag(tag)), flush=True)
        # True を返すと、nfcpy はタグが外れるまで待ってから connect を返す
        return True

    try:
        clf = nfc.ContactlessFrontend(args.device)
    except OSError as error:
        print(f"読み取り機を開けない: {error}", file=sys.stderr)
        return 1

    print(banner)
    print("タグを置いてください（Ctrl+C で終了）", flush=True)
    try:
        with clf:
            # Ctrl+C と読み取り機の入出力のエラーでは、connect は False を返す
            while clf.connect(rdwr={"on-connect": on_connect}) is not False:
                pass
    except KeyboardInterrupt:
        pass
    except LedgerError as error:
        print(f"記録の CSV に追記できない: {error.__cause__}", file=sys.stderr)
        print(summary())
        return 1
    print(summary())
    return 0


def _writer(domain: str, csv_path: Path) -> tuple[Callable[[NfcTag], str], Callable[[], str]]:
    used_ids = load_used_ids(csv_path)
    succeeded = 0

    def on_tag(tag: NfcTag) -> str:
        nonlocal succeeded
        result = process_tag(tag, domain, used_ids)
        if isinstance(result, Written):
            try:
                append_written_tag(
                    csv_path, WrittenTag(datetime.now().astimezone(), result.mark_id, result.url, tag.serial)
                )
            except OSError as error:
                raise LedgerError() from error
            succeeded += 1
        return format_result(result, succeeded)

    return on_tag, lambda: f"終了: 成功 {succeeded} 枚"


def _eraser() -> tuple[Callable[[NfcTag], str], Callable[[], str]]:
    erased = 0

    def on_tag(tag: NfcTag) -> str:
        nonlocal erased
        result = erase_tag(tag)
        if isinstance(result, Erased):
            erased += 1
        return format_erase_result(result, erased)

    return on_tag, lambda: f"終了: 空にした {erased} 枚"


if __name__ == "__main__":
    sys.exit(main())
