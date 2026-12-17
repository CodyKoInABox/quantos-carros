"""Testes da extração de zip e rar e da soma de distritos (sem rede)."""

from __future__ import annotations

import io
import shutil
import subprocess
import zipfile

import pytest
from helpers import linhas, xlsx_bytes
from pipeline.senatran import arquivo
from pipeline.senatran.download import UnsupportedFormatError
from pipeline.senatran.ibge import MatchError, load_distritos, match_municipios
from pipeline.senatran.parser import parse_file, parse_rows
from test_ibge import IBGE


def _zip(conteudo: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for nome, dados in conteudo.items():
            z.writestr(nome, dados)
    return buf.getvalue()


def test_le_planilha_dentro_de_zip(tmp_path):
    p = tmp_path / "frotamunic2013_dezembro.zip"
    p.write_bytes(_zip({"Frota Munic.DEZ.2013.xlsx": xlsx_bytes(linhas())}))
    t = parse_file(p)
    assert t.total_nacional == 121
    assert len(t.rows) == 4


def test_zip_sem_planilha_falha(tmp_path):
    p = tmp_path / "vazio.zip"
    p.write_bytes(_zip({"leia-me.txt": b"nada"}))
    with pytest.raises(UnsupportedFormatError, match="planilha"):
        parse_file(p)


def test_zip_com_duas_planilhas_falha(tmp_path):
    p = tmp_path / "duas.zip"
    x = xlsx_bytes(linhas())
    p.write_bytes(_zip({"a.xlsx": x, "b.xlsx": x}))
    with pytest.raises(UnsupportedFormatError, match="exatamente uma"):
        parse_file(p)


def test_rar_sem_unar_explica_como_instalar(tmp_path, monkeypatch):
    monkeypatch.setattr(arquivo, "ferramenta_rar", lambda: None)
    p = tmp_path / "frota.rar"
    p.write_bytes(b"Rar!\x1a\x07\x00abc")
    with pytest.raises(UnsupportedFormatError, match="unar"):
        parse_file(p)


@pytest.mark.skipif(shutil.which("unar") is None, reason="unar não instalado")
def test_le_planilha_dentro_de_rar(tmp_path):
    origem = tmp_path / "frota.xlsx"
    origem.write_bytes(xlsx_bytes(linhas()))
    rar = tmp_path / "frota.rar"
    # rar não tem compactador livre; o bsdtar/unar também não cria rar. Usa o rar se existir.
    if shutil.which("rar") is None:
        pytest.skip("sem compactador rar para gerar o arquivo de teste")
    subprocess.run(["rar", "a", "-ep", str(rar), str(origem)], check=True, capture_output=True)
    assert parse_file(rar).total_nacional == 121


PITANGUEIRAS = {
    "id": 3539509,
    "nome": "Pitangueiras",
    "microrregiao": {"mesorregiao": {"UF": {"sigla": "SP"}}},
}


def test_distrito_e_somado_ao_municipio():
    dados = [
        ["SP", "PITANGUEIRAS", 100, 70, 20, 10],
        ["SP", "IBITIUVA", 1, 0, 0, 1],
    ]
    r = match_municipios(
        parse_rows(linhas(dados)), [*IBGE, PITANGUEIRAS], {}, {("SP", "IBITIUVA"): 3539509}
    )
    assert [c for c, _ in r.rows] == [3539509]
    assert r.rows[0][1].total == 101
    assert r.rows[0][1].tipos == {"AUTOMOVEL": 70, "MOTOCICLETA": 20, "CAMINHAO": 11}
    assert r.distritos == {"SP IBITIUVA": 1}


def test_distrito_sem_o_municipio_falha():
    dados = [["SP", "IBITIUVA", 1, 0, 0, 1]]
    with pytest.raises(MatchError, match="distrito"):
        match_municipios(
            parse_rows(linhas(dados)), [*IBGE, PITANGUEIRAS], {}, {("SP", "IBITIUVA"): 3539509}
        )


def test_distrito_versionado():
    assert load_distritos() == {("SP", "IBITIUVA"): 3539509}
