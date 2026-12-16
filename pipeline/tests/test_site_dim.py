import json

import duckdb
import pytest
from pipeline.dimensoes import site
from pipeline.dimensoes.site import (
    SiteError,
    ano_valido,
    build,
    decodificar,
    faixa_eixos,
    faixa_potencia,
    faixas_eixos,
    faixas_potencia,
    ler_sequencias,
    rotulo,
    sequencias,
    slug,
    validate,
)

MUNICIPIOS = {
    "1200013": {"nome": "Acrelândia", "uf": "AC", "populacao": 10},
    "3550308": {"nome": "São Paulo", "uf": "SP", "populacao": 100},
    "3303807": {"nome": "Paraty", "uf": "RJ", "populacao": 20},
}

# codigo, valores..., qtd
DADOS = {
    "cor": (
        "codigo integer, cor varchar, qtd integer",
        [
            (1200013, "BRANCA", 6),
            (1200013, "GRENA", 4),
            (3550308, "BRANCA", 70),
            (3550308, "Sem Informação", 30),
            (3303807, "AZUL", 7),
        ],
    ),
    "combustivel": (
        "codigo integer, combustivel varchar, qtd integer",
        [
            (1200013, "ALCOOL/GASOLINA", 10),
            (3550308, "GASOLINA", 60),
            (3550308, "GASOLINA/ELETRICO", 40),
            (3303807, "ELETRICO", 7),
        ],
    ),
    "potencia": (
        "codigo integer, potencia integer, qtd integer",
        [
            (1200013, 0, 5),
            (1200013, 12, 5),
            (3550308, 100, 50),
            (3550308, 101, 30),
            (3550308, -2, 20),
            (3303807, 999, 7),
        ],
    ),
    "ano": (
        "codigo integer, ano_modelo varchar, ano_fabricacao varchar, qtd integer",
        [
            (1200013, "2011", "2010", 6),
            (1200013, "2011", "2011", 4),
            (3550308, "2027", "2026", 60),
            (3550308, "Sem Informação", "Sem Informação", 30),
            (3550308, "2603", "2020", 10),
            (3303807, "1999", "1998", 7),
        ],
    ),
    "especie": (
        "codigo integer, tipo varchar, especie varchar, eixos integer, qtd integer",
        [
            (1200013, "MOTOCICLETA", "PASSAGEIRO", 0, 10),
            (3550308, "AUTOMOVEL", "PASSAGEIRO", 2, 80),
            (3550308, "CAMINHAO", "CARGA", 3, 15),
            (3550308, "SEMI-REBOQUE", "CARGA", 9, 5),
            (3303807, "REBOQUE", "COLECAO", -2, 7),
        ],
    ),
    "restricao": (
        "codigo integer, restricao varchar, qtd integer",
        [
            (1200013, "Sem Restrição", 8),
            (1200013, "Alienação Fiduciária", 3),
            (3550308, "Sem Restrição", 90),
            (3550308, "Restrição Judical", 20),
            (3303807, "Sem Restrição", 7),
        ],
    ),
}
SEM = {"Sem Informação": 3}


def stats_de(nome, linhas):
    por_mun = {}
    for r in linhas:
        por_mun[str(r[0])] = por_mun.get(str(r[0]), 0) + r[-1]
    total_mun = sum(por_mun.values())
    return {
        "dimensao": nome,
        "total": total_mun + sum(SEM.values()),
        "total_municipios": total_mun,
        "sem_municipio": SEM,
        "total_por_municipio": por_mun,
    }


@pytest.fixture
def cache(tmp_path):
    d = tmp_path / "cache"
    d.mkdir()
    con = duckdb.connect()
    for nome, (cols, linhas) in DADOS.items():
        con.execute(f"create table t({cols})")
        con.executemany(f"insert into t values ({', '.join('?' * len(cols.split(',')))})", linhas)
        con.execute(f"copy t to '{d / nome}.parquet' (format parquet)")
        con.execute("drop table t")
        (d / f"{nome}.stats.json").write_text(json.dumps(stats_de(nome, linhas)), encoding="utf-8")
    con.close()
    return d


MANIFESTO = {
    "source": "https://example.test/",
    "dimensoes": {
        nome: {
            "filename": f"{nome}.xlsx",
            "url": f"https://example.test/{nome}.xlsx",
            "modified": "2026-11-23T15:22:00+00:00",
        }
        for nome in site.FONTES
    },
}


@pytest.fixture
def arquivos(cache):
    return build(cache, MUNICIPIOS, "2026-10", MANIFESTO)


def test_faixas_de_potencia():
    faixas = faixas_potencia()
    assert len(faixas) == 11
    assert faixas[0] == ("nao-informada", "Não informada")
    assert faixas[1] == ("ate-20", "Até 20 cv")
    assert faixas[3] == ("51-75", "51 a 75 cv")
    assert faixas[-1] == ("acima-500", "Acima de 500 cv")
    assert [faixa_potencia(p) for p in (-2, 0, 1, 20, 21, 50, 51, 500, 501, 999)] == [
        0,
        0,
        1,
        1,
        2,
        2,
        3,
        9,
        10,
        10,
    ]
    assert all(faixa_potencia(p) < len(faixas) for p in range(-5, 1200))


def test_faixas_de_eixos():
    assert [f[0] for f in faixas_eixos()] == ["nao-informado", "1", "2", "3", "4", "5-ou-mais"]
    assert [faixa_eixos(e) for e in (-2, 0, 1, 4, 5, 30)] == [0, 0, 1, 4, 5, 5]


def test_rotulos_limpos():
    assert rotulo("cor", "BRANCA") == "Branca"
    assert rotulo("cor", "GRENA") == "Grená"
    assert rotulo("cor", "Sem Informação") == "Sem informação"
    assert rotulo("combustivel", "ALCOOL/GASOLINA") == "Álcool / Gasolina (flex)"
    assert rotulo("combustivel", "ALCOOL") == "Álcool"
    assert rotulo("combustivel", "GASOLINA/ELETRICO") == "Gasolina / Elétrico (híbrido)"
    assert rotulo("combustivel", "HIBRIDO PLUG-IN") == "Híbrido plug-in"
    assert rotulo("especie", "COLECAO") == "Coleção"
    assert rotulo("restricao", "Alienação Fiduciária") == "Alienação fiduciária"
    assert rotulo("restricao", "Restrição Judical") == "Restrição judicial"
    assert rotulo("restricao", "Arrendamento") == "Arrendamento"
    assert slug("Não Identificado") == "nao-identificado"
    assert slug("ALCOOL/GASOLINA") == "alcool-gasolina"


def test_anos():
    assert ano_valido("2010", 2027) == 2010
    assert ano_valido("2027", 2027) == 2027
    assert ano_valido("2603", 2027) == 0
    assert ano_valido("1899", 2027) == 0
    assert ano_valido("Sem Informação", 2027) == 0
    assert sequencias({2010: 1, 2011: 2, 2013: 3, 0: 4}) == [0, 1, 4, 2010, 2, 1, 2, 2013, 1, 3]
    assert sequencias({}) == []
    assert ler_sequencias(sequencias({2010: 1, 2011: 2, 0: 4})) == {0: 4, 2010: 1, 2011: 2}
    with pytest.raises(SiteError, match="malformada"):
        ler_sequencias([2010, 3, 1])


def test_meta(arquivos):
    meta = arquivos["meta.json"]
    assert meta["mes"] == "2026-10"
    assert meta["fontes"]["cor"]["url"] == "https://example.test/cor.xlsx"
    assert meta["fontes"]["cor"]["modificado"] == "2026-11-23T15:22:00+00:00"
    assert meta["fontes"]["cor"]["total_municipios"] == 117
    assert meta["fontes"]["cor"]["sem_municipio"] == 3
    assert meta["fontes"]["restricao"]["total_municipios"] == 128
    assert "mais de uma restrição" in meta["notas"]["restricao"]
    cor = meta["dimensoes"]["cor"]["categorias"]
    assert cor[0] == {"slug": "branca", "rotulo": "Branca", "bruto": "BRANCA"}
    assert [c["slug"] for c in cor] == ["branca", "sem-informacao", "azul", "grena"]
    assert meta["dimensoes"]["potencia"]["categorias"][0] == {
        "slug": "nao-informada",
        "rotulo": "Não informada",
    }
    assert meta["dimensoes"]["ano_modelo"]["ano_max"] == 2027
    assert meta["dimensoes"]["ano_fabricacao"]["codificacao"] == "sequencias"


def test_municipios_e_decodificacao(arquivos):
    meta = arquivos["meta.json"]
    sp = arquivos["uf/SP.json"]["municipios"]["3550308"]
    assert set(arquivos["uf/SP.json"]["municipios"]) == {"3550308"}
    assert decodificar(meta, "cor", sp["cor"]) == {
        "branca": 70,
        "azul": 0,
        "grena": 0,
        "sem-informacao": 30,
    }
    pot = decodificar(meta, "potencia", sp["potencia"])
    assert pot["nao-informada"] == 20
    assert pot["76-100"] == 50
    assert pot["101-125"] == 30
    assert decodificar(meta, "ano_fabricacao", sp["ano_fabricacao"]) == {0: 30, 2020: 10, 2026: 60}
    # Ano-modelo 2603 é inválido e vai para o ano 0; 2027 é aceito.
    assert decodificar(meta, "ano_modelo", sp["ano_modelo"]) == {0: 40, 2027: 60}
    eixos = decodificar(meta, "eixos", sp["eixos"])
    assert eixos == {"nao-informado": 0, "1": 0, "2": 80, "3": 15, "4": 0, "5-ou-mais": 5}
    ac = arquivos["uf/AC.json"]["municipios"]["1200013"]
    assert decodificar(meta, "ano_fabricacao", ac["ano_fabricacao"]) == {2010: 6, 2011: 4}
    assert decodificar(meta, "restricao", ac["restricao"])["alienacao-fiduciaria"] == 3


def test_mapa(arquivos):
    meta = arquivos["meta.json"]
    mp = arquivos["mapa/combustivel.json"]
    assert mp["municipios"] == [1200013, 3303807, 3550308]
    cats = [c["slug"] for c in meta["dimensoes"]["combustivel"]["categorias"]]
    rj = dict(zip(cats, mp["v"][1], strict=True))
    assert rj["eletrico"] == 7
    assert sum(rj.values()) == 7
    assert ({k[5:-5] for k in arquivos if k.startswith("mapa/")}) == set(site.MAPA)


def test_nacional(arquivos):
    meta = arquivos["meta.json"]
    nac = arquivos["nacional.json"]
    assert decodificar(meta, "cor", nac["brasil"]["cor"])["branca"] == 76
    assert decodificar(meta, "cor", nac["regioes"]["Sudeste"]["cor"])["branca"] == 70
    assert decodificar(meta, "cor", nac["regioes"]["Norte"]["cor"])["grena"] == 4
    assert decodificar(meta, "cor", nac["ufs"]["RJ"]["cor"])["azul"] == 7
    assert set(nac["regioes"]) == {"Norte", "Nordeste", "Sudeste", "Sul", "Centro-Oeste"}


def test_validacao(arquivos):
    validate(arquivos, MUNICIPIOS)
    quebrado = json.loads(json.dumps(arquivos))
    quebrado["uf/SP.json"]["municipios"]["3550308"]["cor"][0] += 1
    with pytest.raises(SiteError, match="cor"):
        validate(quebrado, MUNICIPIOS)


def test_municipio_faltando(cache):
    p = cache / "cor.parquet"
    con = duckdb.connect()
    con.execute(f"copy (select * from '{p}' where codigo <> 3303807) to '{p}.tmp' (format parquet)")
    con.close()
    (cache / "cor.parquet.tmp").replace(p)
    with pytest.raises(SiteError):
        build(cache, MUNICIPIOS, "2026-10", MANIFESTO)


def test_idempotente(cache):
    a = build(cache, MUNICIPIOS, "2026-10", MANIFESTO)
    b = build(cache, MUNICIPIOS, "2026-10", MANIFESTO)
    assert json.dumps(a, sort_keys=False) == json.dumps(b, sort_keys=False)
    assert list(a) == list(b)
