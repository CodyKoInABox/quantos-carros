import io
import json

import duckdb
import openpyxl
import pytest
from pipeline.dimensoes import manifest as dm
from pipeline.dimensoes.parser import (
    LAYOUTS,
    ParseError,
    check_consistency,
    parse,
    read_rows,
)
from pipeline.senatran.ibge import MatchError
from test_ibge import municipio

BASE = "https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/"

IBGE = [
    municipio(1200013, "Acrelândia", "AC"),
    municipio(3550308, "São Paulo", "SP"),
    municipio(3303807, "Paraty", "RJ"),
]
ALIASES = {("RJ", "PARATI"): 3303807}

COR = [
    ["UF", "Município", "Cor Veículo", "Qtd. Veículos"],
    ["ACRE", "ACRELANDIA", "BRANCA", 6],
    ["ACRE", "ACRELANDIA", "PRETA", 4],
    ["SAO PAULO", "SAO PAULO", "BRANCA", 70],
    ["SAO PAULO", "SAO PAULO", "Sem Informação", 30],
    ["RIO DE JANEIRO", "PARATI", "AZUL", 7],
    ["Sem Informação", "Sem Informação", "BRANCA", 3],
]


def xlsx(abas: list[tuple[str, list[list]]]) -> bytes:
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    for nome, linhas in abas:
        ws = wb.create_sheet(nome)
        for linha in linhas:
            ws.append(linha)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def gravar(tmp_path, abas, nome="cor.xlsx"):
    p = tmp_path / nome
    p.write_bytes(xlsx(abas))
    return p


def ler(parquet):
    return duckdb.sql(f"select * from '{parquet}' order by all").fetchall()


def test_classifica_nomes_de_arquivo():
    assert dm.classify("c_frota_por_uf_municipio_cor_outubro_2026.xlsx") == "cor"
    assert dm.classify("D_Frota_por_UF_Municipio_COMBUSTIVEL_Maro_2026.xlsx") == "combustivel"
    assert dm.classify("copy_of_D_Frota_por_UF_Municipio_COMBUSTIVEL_Julho_2026.xlsx") == (
        "combustivel"
    )
    assert dm.classify("E_Frota_por_UF_Municipio_POTENCIA_Janeiro_2026.xlsx") == "potencia"
    assert dm.classify("F_Frota_por_UF_Municipio_ANO_FAB_MOD_Janeiro_2026.xlsx") == "ano"
    assert dm.classify("G_Frota_por_UF_Municipio_TIPO_ESPECIE_EIXOS_Janeiro_2026.xlsx") == "especie"
    assert dm.classify("H_Frota_por_UF_Municipio_RESTRICAO_Janeiro_2026.xlsx") == "restricao"
    # CEP fica de fora, assim como a frota por tipo e a marca/modelo.
    assert dm.classify("A_Frota_por_UF_Municipio_CEP_Janeiro_2026.xlsx") is None
    assert dm.classify("frota_por_municipio_e_tipo_outubro_2026.xlsx") is None
    assert dm.classify("I_Frota_por_UF_Municipio_Marca_e_Modelo_Ano_Janeiro_2024.xlsx") is None


def listagem(*nomes):
    return {"items": [{"@type": "File", "@id": BASE + n} for n in nomes]}


def test_manifesto_escolhe_original_e_marca_faltantes():
    listings = {
        "x": listagem(
            "frota-de-veiculos-2026-2/c_frota_por_uf_municipio_cor_outubro_2026.xlsx",
            "frota-de-veiculos-2026-2/D_Frota_por_UF_Municipio_COMBUSTIVEL_Julho_2026.xlsx",
            "frota-de-veiculos-2026-2/copy_of_D_Frota_por_UF_Municipio_COMBUSTIVEL_Julho_2026.xlsx",
            "A_Frota_por_UF_Municipio_CEP_Outubro_2026.xlsx",
            "C_Frota_por_UF_Municipio_COR_Junho_202.xlsx",
        )
    }
    m = dm.build_manifest(dm.collect(listings))
    out = m["months"]["2026-10"]
    assert list(out["dimensoes"]) == ["cor"]
    assert out["dimensoes"]["cor"]["url"].endswith(
        "frota-de-veiculos-2026-2/c_frota_por_uf_municipio_cor_outubro_2026.xlsx/@@download/file"
    )
    assert out["faltando"] == ["combustivel", "potencia", "ano", "especie", "restricao"]
    jul = m["months"]["2026-07"]["dimensoes"]["combustivel"]
    assert "copy_of" not in jul["filename"]
    assert len(jul["alternatives"]) == 1
    assert [u["filename"] for u in m["unresolved"]] == [
        "C_Frota_por_UF_Municipio_COR_Junho_202.xlsx"
    ]


def test_le_varias_abas_e_ignora_outras():
    dados = COR[1:]
    blob = xlsx(
        [
            ("Glossário", [["Termos"]]),
            ("Layout C", [COR[0], *dados[:3]]),
            ("Continuação", [COR[0], *dados[3:]]),
        ]
    )
    rows = read_rows(blob, LAYOUTS["cor"])
    assert len(rows) == len(dados)
    assert rows[0] == ("ACRE", "ACRELANDIA", "BRANCA", 6)


def test_cabecalho_inesperado():
    blob = xlsx([("a", [["UF", "Município", "CEP", "Qtd. Veículos"], ["ACRE", "X", "1", 1]])])
    with pytest.raises(ParseError, match="cabeçalho"):
        read_rows(blob, LAYOUTS["cor"])


def test_parse_casa_municipios_e_separa_sem_municipio(tmp_path):
    src = gravar(tmp_path, [("Layout C", COR)])
    out = tmp_path / "cor.parquet"
    s = parse(src, "cor", IBGE, ALIASES, out)
    assert s.linhas == 6
    assert s.total == 120
    assert s.total_municipios == 117
    assert s.municipios == 3
    assert s.via_alias == 1
    assert s.sem_municipio == {"Sem Informação": 3}
    assert s.total_por_municipio == {"1200013": 10, "3303807": 7, "3550308": 100}
    assert ler(out) == [
        (1200013, "BRANCA", 6),
        (1200013, "PRETA", 4),
        (3303807, "AZUL", 7),
        (3550308, "BRANCA", 70),
        (3550308, "Sem Informação", 30),
    ]
    salvo = json.loads(out.with_suffix(".stats.json").read_text(encoding="utf-8"))
    assert salvo["total_municipios"] == 117


def test_potencia_inteira_em_duas_abas(tmp_path):
    cab = ["UF", "Município", "Potência Veículo", "Qtd. Veículos"]
    linhas = [
        ["ACRE", "ACRELANDIA", 0, 5],
        ["SAO PAULO", "SAO PAULO", 100, 9],
        ["RIO DE JANEIRO", "PARATI", -2, 1],
        ["RIO DE JANEIRO", "PARATI", 999, 2],
    ]
    src = gravar(
        tmp_path,
        [("Layout E", [cab, *linhas[:2]]), ("Continuação_Layout E", [cab, *linhas[2:]])],
        "pot.xlsx",
    )
    out = tmp_path / "potencia.parquet"
    s = parse(src, "potencia", IBGE, ALIASES, out)
    assert s.municipios == 3
    assert ler(out) == [
        (1200013, 0, 5),
        (3303807, -2, 1),
        (3303807, 999, 2),
        (3550308, 100, 9),
    ]


def test_municipio_sem_codigo_falha(tmp_path):
    linhas = [*COR, ["SAO PAULO", "CIDADE INEXISTENTE", "BRANCA", 1]]
    src = gravar(tmp_path, [("Layout C", linhas)])
    with pytest.raises(MatchError, match="sem código IBGE"):
        parse(src, "cor", IBGE, ALIASES, tmp_path / "o.parquet")


def test_municipio_do_ibge_ausente_falha(tmp_path):
    linhas = [r for r in COR if r[1] != "PARATI"]
    src = gravar(tmp_path, [("Layout C", linhas)])
    with pytest.raises(MatchError, match="sem linha"):
        parse(src, "cor", IBGE, ALIASES, tmp_path / "o.parquet")


def test_chave_repetida_falha(tmp_path):
    src = gravar(tmp_path, [("Layout C", [*COR, COR[1]])])
    with pytest.raises(ParseError, match="repetida"):
        parse(src, "cor", IBGE, ALIASES, tmp_path / "o.parquet")


def test_quantidade_invalida_falha(tmp_path):
    linhas = [*COR[:2], ["ACRE", "ACRELANDIA", "PRETA", "abc"]]
    src = gravar(tmp_path, [("Layout C", linhas)])
    with pytest.raises(ParseError, match="quantidade inválida"):
        parse(src, "cor", IBGE, ALIASES, tmp_path / "o.parquet")


def test_consistencia_entre_dimensoes(tmp_path):
    src = gravar(tmp_path, [("Layout C", COR)])
    cor = parse(src, "cor", IBGE, ALIASES, tmp_path / "cor.parquet")
    comb_linhas = [
        ["UF", "Município", "Combustível Veículo", "Qtd. Veículos"],
        *[[r[0], r[1], r[2], r[3]] for r in COR[1:]],
    ]
    comb = parse(
        gravar(tmp_path, [("Layout D", comb_linhas)], "d.xlsx"),
        "combustivel",
        IBGE,
        ALIASES,
        tmp_path / "comb.parquet",
    )
    check_consistency({"cor": cor, "combustivel": comb})

    # Restrição pode somar mais (um veículo com várias restrições), nunca menos.
    restr_linhas = [
        ["UF", "MUNICIPIO", "RESTRICAO", "Qtde. Veiculos"],
        *[[r[0], r[1], r[2], r[3]] for r in COR[1:]],
        ["ACRE", "ACRELANDIA", "Alienação Fiduciária", 2],
    ]
    restr = parse(
        gravar(tmp_path, [("Layout H", restr_linhas)], "h.xlsx"),
        "restricao",
        IBGE,
        ALIASES,
        tmp_path / "restr.parquet",
    )
    check_consistency({"cor": cor, "restricao": restr})

    diferente = [
        ["UF", "Município", "Combustível Veículo", "Qtd. Veículos"],
        *[[r[0], r[1], r[2], r[3] + 1] for r in COR[1:]],
    ]
    outro = parse(
        gravar(tmp_path, [("Layout D", diferente)], "d2.xlsx"),
        "combustivel",
        IBGE,
        ALIASES,
        tmp_path / "comb2.parquet",
    )
    with pytest.raises(ParseError, match="total diferente"):
        check_consistency({"cor": cor, "combustivel": outro})
