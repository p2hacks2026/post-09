from tag_writer.output import format_result
from tag_writer.process import AlreadyWritten, Failed, Mismatch, Unwritable, UnwritableReason, Written


def test_書き込んだときはIDと成功した枚数を表示する():
    line = format_result(Written("k7m2x9qa4hzp", "https://example.com/mark/k7m2x9qa4hzp"), succeeded=3)
    assert line == "OK k7m2x9qa4hzp（成功 3 枚）"


def test_書き込まなかったときは結果ごとの理由とIDを表示する():
    assert [
        format_result(AlreadyWritten("abcdefghjkmn"), succeeded=0),
        format_result(Unwritable(UnwritableReason.READ_ONLY), succeeded=0),
        format_result(Mismatch("k7m2x9qa4hzp"), succeeded=0),
        format_result(Failed("TimeoutError"), succeeded=0),
    ] == [
        "書き込み済み abcdefghjkmn",
        "書けない: 書き込みが禁止されている",
        "不一致 k7m2x9qa4hzp（読み直した URL が書いた URL と違う）",
        "エラー: TimeoutError",
    ]
