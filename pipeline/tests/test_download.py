import io
import zipfile

import pytest
from pipeline.senatran.download import detect_format
from pipeline.senatran.parser import UnsupportedFormatError, read_rows


def test_detecta_formatos():
    assert detect_format(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1xxxx") == "xls"
    assert detect_format(b"Rar!\x1a\x07\x00") == "rar"
    assert detect_format(b"<!doctype html><html>") == "html"
    assert detect_format(b"UF,MUNICIPIO,TOTAL\n") == "csv"


def test_zip_e_listado_como_nao_suportado(tmp_path):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("Frota Munic.DEZ.2013.xls", b"\xd0\xcf\x11\xe0")
    p = tmp_path / "frotamunic2013_dezembro.zip"
    p.write_bytes(buf.getvalue())
    with pytest.raises(UnsupportedFormatError, match="zip"):
        read_rows(p)


def test_rar_e_listado_como_nao_suportado(tmp_path):
    p = tmp_path / "frota.rar"
    p.write_bytes(b"Rar!\x1a\x07\x00abc")
    with pytest.raises(UnsupportedFormatError, match="rar"):
        read_rows(p)
