import pytest
from helpers import HEADER, linhas, xlsx_bytes
from pipeline.senatran.parser import ParseError, find_header, parse_file, parse_rows


def test_detecta_cabecalho_pulando_titulo_e_total():
    rows = linhas()
    assert find_header(rows) == 2


def test_cabecalho_ausente_falha():
    with pytest.raises(ParseError, match="cabeçalho"):
        find_header([["a", "b"], [1, 2]])


def test_le_dados_ignorando_cabecalho_duplicado():
    t = parse_rows(linhas())
    assert t.tipos == ["AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"]
    assert [r.municipio for r in t.rows] == [
        "ACRELANDIA",
        "SAO PAULO",
        "MUNICIPIO NAO INFORMADO",
        "PARATI",
    ]
    assert t.total_nacional == 121
    assert t.rows[1].tipos == {"AUTOMOVEL": 70, "MOTOCICLETA": 20, "CAMINHAO": 10}


def test_funciona_sem_cabecalho_duplicado():
    t = parse_rows(linhas(cabecalho_duplicado=False))
    assert len(t.rows) == 4


def test_soma_dos_tipos_diferente_do_total_falha():
    dados = [["AC", "ACRELANDIA", 11, 6, 3, 1]]
    with pytest.raises(ParseError, match="soma dos tipos 10 != TOTAL 11"):
        parse_rows(linhas(dados))


def test_total_nacional_diferente_falha():
    with pytest.raises(ParseError, match="total nacional"):
        parse_rows(linhas(total_nacional=999))


def test_total_nacional_ausente_falha():
    rows = linhas()
    rows[1][2] = None
    with pytest.raises(ParseError, match="total nacional não encontrado"):
        parse_rows(rows)


def test_uf_invalida_falha():
    dados = [["XX", "LUGAR", 1, 1, 0, 0]]
    with pytest.raises(ParseError, match="UF/município inválidos"):
        parse_rows(linhas(dados))


def test_le_xlsx(tmp_path):
    p = tmp_path / "frota.xlsx"
    p.write_bytes(xlsx_bytes(linhas()))
    t = parse_file(p)
    assert len(t.rows) == 4
    assert t.total_nacional == 121


def test_le_xlsx_com_aba_de_glossario(tmp_path):
    p = tmp_path / "frota.xlsx"
    p.write_bytes(xlsx_bytes(linhas(), aba_extra=True))
    assert len(parse_file(p).rows) == 4


def test_le_csv_com_total_formatado(tmp_path):
    rows = linhas()
    rows[1][2] = "  121 "
    texto = "\n".join(",".join("" if c is None else str(c) for c in r) for r in rows)
    p = tmp_path / "frota.csv"
    p.write_text(texto, encoding="utf-8-sig")
    t = parse_file(p)
    assert len(t.rows) == 4
    assert t.total_nacional == 121


def test_csv_com_separador_de_milhar(tmp_path):
    dados = [["SP", "SAO PAULO", '"1,234"', '"1,000"', 200, 34]]
    rows = linhas(dados, total_nacional='"1,234"')
    texto = "\n".join(",".join("" if c is None else str(c) for c in r) for r in rows)
    p = tmp_path / "frota.csv"
    p.write_text(texto, encoding="utf-8")
    assert parse_file(p).rows[0].total == 1234


def test_html_no_lugar_do_arquivo_falha(tmp_path):
    p = tmp_path / "frota.xls"
    p.write_text("<!doctype html><html></html>", encoding="utf-8")
    with pytest.raises(ParseError):
        parse_file(p)


def test_cabecalho_normaliza_espacos_e_acentos():
    rows = linhas()
    rows[2] = [" uf ", "Município", "TOTAL", *HEADER[3:]]
    assert find_header(rows) == 2
