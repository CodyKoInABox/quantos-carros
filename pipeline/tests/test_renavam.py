import json
import zipfile

import pytest
from pipeline.renavam.ckan import build_manifest, resource_month
from pipeline.renavam.download import DownloadError, extract_text
from pipeline.renavam.parser import ParseError, parse
from pipeline.senatran.ibge import MatchError
from test_ibge import municipio

BASE = "https://dados.transportes.gov.br/dataset/x/resource/y/download/"
CAB = "UF;Município;Marca Modelo;Ano Fabricação Veículo CRV;Qtd. Veículos"

IBGE = [
    municipio(1200013, "Acrelândia", "AC"),
    municipio(3550308, "São Paulo", "SP"),
    municipio(3303807, "Paraty", "RJ"),
]
ALIASES = {("RJ", "PARATI"): 3303807}

LINHAS = [
    "ACRE;ACRELANDIA;VW/GOL 1.0;2009; 1.0",
    "ACRE;ACRELANDIA;VW/GOL 1.0;2010; 2.0",
    "ACRE;ACRELANDIA;HONDA/CG 160 FAN;Sem Informação; 3.0",
    'SAO PAULO;SAO PAULO;"FORD;2001; 4.0',
    "SAO PAULO;SAO PAULO;CHEV/ONIX 10MT LT2;2020; 10.0",
    "RIO DE JANEIRO;PARATI;I/BMW X1;2015; 5.0",
    "Sem Informação;Sem Informação;VW/GOL 1.0;2000; 7.0",
    "SAO PAULO;Não Identificado;Sem Informação;Sem Informação; 1.0",
]


def escrever(tmp_path, linhas=LINHAS, cab=CAB):
    p = tmp_path / "frota.txt"
    p.write_bytes(("\r\n".join([cab, *linhas]) + "\r\n").encode("utf-8"))
    return p


def test_mes_pelo_nome_do_arquivo():
    assert resource_month(
        BASE + "i_frota_por_uf_municipio_marca_e_modelo_ano_outubro_2026.zip"
    ) == (
        "2026-10",
        "i_frota_por_uf_municipio_marca_e_modelo_ano_outubro_2026.zip",
    )
    assert resource_month(BASE + "I_Frota_por_UF_Municipio_Marca_e_Modelo_Ano_Marco_2020.zip")[
        0
    ] == ("2020-03")
    assert resource_month(BASE + "outro_arquivo.zip")[0] is None


def test_manifesto_escolhe_o_mais_recente_e_lista_faltantes():
    pacote = {
        "resources": [
            {"url": BASE + "i_frota_por_uf_municipio_marca_e_modelo_ano_janeiro_2026.zip",
             "size": 10, "last_modified": "2026-02-01T10:00:00"},
            {"url": BASE + "i_frota_por_uf_municipio_marca_e_modelo_ano_janeiro_2026.zip?v=2",
             "size": 11, "last_modified": "2026-02-05T10:00:00"},
            {"url": BASE + "i_frota_por_uf_municipio_marca_e_modelo_ano_marco_2026.zip",
             "size": 12, "last_modified": "2026-04-01T10:00:00"},
            {"url": BASE + "leiame.pdf"},
        ]
    }  # fmt: skip
    m = build_manifest(pacote)
    assert list(m["months"]) == ["2026-01", "2026-03"]
    assert m["months"]["2026-01"]["size"] == 11
    assert m["missing_months"] == ["2026-02"]
    assert len(m["unresolved"]) == 1


def test_extrai_o_txt_do_zip(tmp_path):
    z = tmp_path / "2026-10.zip"
    with zipfile.ZipFile(z, "w") as f:
        f.writestr("I_Frota.TXT", "conteudo")
    assert extract_text(z).read_text() == "conteudo"

    z2 = tmp_path / "dois.zip"
    with zipfile.ZipFile(z2, "w") as f:
        f.writestr("a.txt", "1")
        f.writestr("b.txt", "2")
    with pytest.raises(DownloadError):
        extract_text(z2)


def test_le_casa_e_valida(tmp_path):
    out = tmp_path / "2026-10.parquet"
    stats = parse(escrever(tmp_path), IBGE, ALIASES, out)
    assert stats.total == 33
    assert stats.total_municipios == 25
    assert stats.sem_municipio == {"Sem Informação": 7, "Não Identificado": 1}
    assert stats.municipios == 3
    assert stats.via_alias == 1
    assert stats.ano_sem_informacao == 3
    assert stats.marcas_modelos == 5

    import duckdb

    rows = duckdb.sql(f"select * from '{out}' order by all").fetchall()
    assert (1200013, "VW/GOL 1.0", 2010, 2) in rows
    assert (1200013, "HONDA/CG 160 FAN", None, 3) in rows
    assert (3550308, '"FORD', 2001, 4) in rows
    assert (3303807, "I/BMW X1", 2015, 5) in rows
    assert json.loads(out.with_suffix(".stats.json").read_text())["total"] == 33


def test_municipio_sem_codigo_falha(tmp_path):
    linhas = [*LINHAS, "SAO PAULO;CIDADE INEXISTENTE;VW/GOL 1.0;2000; 1.0"]
    with pytest.raises(MatchError, match="CIDADE INEXISTENTE"):
        parse(escrever(tmp_path, linhas), IBGE, ALIASES, tmp_path / "x.parquet")


def test_cabecalho_ou_quantidade_invalidos(tmp_path):
    with pytest.raises(ParseError, match="cabeçalho"):
        parse(escrever(tmp_path, cab="A;B;C"), IBGE, ALIASES, tmp_path / "x.parquet")
    with pytest.raises(ParseError, match="quantidade"):
        parse(
            escrever(tmp_path, ["ACRE;ACRELANDIA;VW/GOL 1.0;2009; 1.5"]),
            IBGE,
            ALIASES,
            tmp_path / "x.parquet",
        )
