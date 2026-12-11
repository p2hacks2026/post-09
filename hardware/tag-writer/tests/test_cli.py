import pytest

from tag_writer.cli import parse_args


def test_消去のモードはドメインなしで起動できる():
    args = parse_args(["--erase"])
    assert args.erase is True
    assert args.domain is None


def test_書き込むときはドメインがなければ起動しない():
    with pytest.raises(SystemExit):
        parse_args([])


def test_消去のモードではドメインを受け取らない():
    with pytest.raises(SystemExit):
        parse_args(["--erase", "example.com"])
