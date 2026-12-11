from tag_writer.mark_url import build_mark_url, extract_mark_id


def test_ドメインとIDからシールのURLを組み立てる():
    assert build_mark_url("example.com", "k7m2x9qa4hzp") == "https://example.com/mark/k7m2x9qa4hzp"


def test_パスがmarkと形式に合うIDのURLからIDを取り出す():
    assert extract_mark_id("http://other.example/mark/k7m2x9qa4hzp") == "k7m2x9qa4hzp"


def test_IDが形式に合わないURLからはIDを取り出さない():
    assert extract_mark_id("https://example.com/mark/k7m2x9qa4hz0") is None


def test_パスがmarkでないURLからはIDを取り出さない():
    assert extract_mark_id("https://example.com/register/k7m2x9qa4hzp") is None
