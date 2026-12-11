from tag_writer.erase import Erased, EraseResult, NotEmptied
from tag_writer.process import AlreadyWritten, Failed, Mismatch, Result, Unwritable, Written

# 端末に送ると音が鳴る。タグを置く人が、画面を見なくても成功に気づけるようにする
BELL = "\a"


def format_result(result: Result, succeeded: int) -> str:
    match result:
        case Written(mark_id=mark_id):
            return f"OK {mark_id}（成功 {succeeded} 枚）{BELL}"
        case AlreadyWritten(mark_id=mark_id):
            return f"書き込み済み {mark_id}"
        case Unwritable(reason=reason):
            return f"書けない: {reason.value}"
        case Mismatch(mark_id=mark_id):
            return f"不一致 {mark_id}（読み直した URL が書いた URL と違う）"
        case Failed(error=error):
            return f"エラー: {error}"


def format_erase_result(result: EraseResult, erased: int) -> str:
    match result:
        case Erased(mark_id=None):
            return f"OK 空にした（空にした {erased} 枚）{BELL}"
        case Erased(mark_id=mark_id):
            return f"OK 空にした {mark_id}（空にした {erased} 枚）{BELL}"
        case Unwritable(reason=reason):
            return f"消せない: {reason.value}"
        case NotEmptied():
            return "不一致（読み直した NDEF メッセージが空でない）"
        case Failed(error=error):
            return f"エラー: {error}"
