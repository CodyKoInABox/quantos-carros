import json

import pytest
from helpers import linhas
from pipeline.senatran.ibge import (
    ALIASES_PATH,
    MatchError,
    load_aliases,
    match_municipios,
    normalize_name,
)
from pipeline.senatran.parser import parse_rows


def municipio(id_, nome, uf, com_microrregiao=True):
    ufobj = {"sigla": uf}
    return {
        "id": id_,
        "nome": nome,
        "microrregiao": {"mesorregiao": {"UF": ufobj}} if com_microrregiao else None,
        "regiao-imediata": {"regiao-intermediaria": {"UF": ufobj}},
    }


IBGE = [
    municipio(1200013, "Acrelândia", "AC"),
    municipio(3550308, "São Paulo", "SP"),
    municipio(3303807, "Paraty", "RJ"),
    municipio(5101837, "Boa Esperança do Norte", "MT", com_microrregiao=False),
    municipio(4317103, "Sant'Ana do Livramento", "RS"),
]
ALIASES = {("RJ", "PARATI"): 3303807}


def test_normaliza_nomes():
    assert normalize_name("São Paulo") == "SAO PAULO"
    assert normalize_name("Sant'Ana do Livramento") == "SANT ANA DO LIVRAMENTO"
    assert normalize_name("Guajará-Mirim") == "GUAJARA MIRIM"
    assert normalize_name("  Olho   d'Água  ") == "OLHO D AGUA"
    assert normalize_name("BARAO D0 MONTE ALTO") == "BARAO D0 MONTE ALTO"


def test_casa_por_nome_e_apelido_e_descarta_nao_informado():
    t = parse_rows(linhas())
    r = match_municipios(t, IBGE, ALIASES)
    assert [c for c, _ in r.rows] == [1200013, 3303807, 3550308]
    assert r.via_alias == 1
    assert r.nao_informado == {"SP": 4}


def test_municipio_sem_microrregiao_usa_regiao_imediata():
    dados = [["MT", "BOA ESPERANCA DO NORTE", 5, 5, 0, 0]]
    r = match_municipios(parse_rows(linhas(dados)), IBGE, {})
    assert [c for c, _ in r.rows] == [5101837]


def test_nome_sem_codigo_falha():
    with pytest.raises(MatchError, match="RJ PARATI"):
        match_municipios(parse_rows(linhas()), IBGE, {})


def test_codigo_duplicado_falha():
    dados = [
        ["RJ", "PARATY", 1, 1, 0, 0],
        ["RJ", "PARATI", 2, 2, 0, 0],
    ]
    with pytest.raises(MatchError, match="duplicados"):
        match_municipios(parse_rows(linhas(dados)), IBGE, ALIASES)


def test_mesmo_nome_em_outra_uf_nao_casa():
    dados = [["MG", "SAO PAULO", 1, 1, 0, 0]]
    with pytest.raises(MatchError, match="MG SAO PAULO"):
        match_municipios(parse_rows(linhas(dados)), IBGE, {})


def test_tabela_de_apelidos_versionada_tem_44_entradas():
    aliases = load_aliases()
    assert len(aliases) == 44
    # grafias antigas dos meses históricos
    assert aliases[("MG", "GOUVEA")] == 3127602
    assert aliases[("MG", "BRASOPOLIS")] == 3108909
    assert aliases[("PB", "CAMPO DE SANTANA")] == 2516409
    assert aliases[("SP", "EMBU")] == 3515004
    assert aliases[("MG", "BARAO D0 MONTE ALTO")] == 3105509
    assert aliases[("SC", "SAO MIGUEL D OESTE")] == 4217204
    raw = json.loads(ALIASES_PATH.read_text(encoding="utf-8"))
    codigos = [v["codigo_ibge"] for v in raw["aliases"].values()]
    assert len(set(codigos)) == len(codigos)
