from tag_writer.process import AlreadyWritten, Failed, Mismatch, Result, Unwritable, Written


def format_result(result: Result, succeeded: int) -> str:
    match result:
        case Written(mark_id=mark_id):
            return f"OK {mark_id}（成功 {succeeded} 枚）"
        case AlreadyWritten(mark_id=mark_id):
            return f"書き込み済み {mark_id}"
        case Unwritable(reason=reason):
            return f"書けない: {reason.value}"
        case Mismatch(mark_id=mark_id):
            return f"不一致 {mark_id}（読み直した URL が書いた URL と違う）"
        case Failed(error=error):
            return f"エラー: {error}"
