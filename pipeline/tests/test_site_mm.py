import duckdb
import pytest
from pipeline.renavam import site
from pipeline.renavam.site import SiteError, build, delta, histograma, slug, validate

MUNICIPIOS = {
    "1200013": {"nome": "Acrelândia", "uf": "AC", "populacao": 10},
    "3550308": {"nome": "São Paulo", "uf": "SP", "populacao": 100},
    "3303807": {"nome": "Paraty", "uf": "RJ", "populacao": 20},
}

LINHAS = [
    (1200013, "VW/GOL 1.0", 2010, 3),
    (1200013, "VW/GOL 1.6", None, 1),
    (1200013, "HONDA/CG 160 FAN", 2020, 12),
    (3550308, "VW/GOL 1.0", 2000, 20),
    (3550308, "CHEV/ONIX 10MT LT2", 2022, 30),
    (3550308, "I/TOYOTA HILUX CD4X4 SRV", 1940, 1),
    (3303807, "SR/RANDON SR CA", 2015, 2),
]


@pytest.fixture
def arquivos(tmp_path, monkeypatch):
    monkeypatch.setattr(site, "MIN_ARQUIVO_PROPRIO", 0)
    p = tmp_path / "f.parquet"
    con = duckdb.connect()
    con.execute("create table t(codigo integer, marca_modelo varchar, ano smallint, qtd integer)")
    con.executemany("insert into t values (?, ?, ?, ?)", LINHAS)
    con.execute(f"copy t to '{p}' (format parquet)")
    return build(p, MUNICIPIOS, "2026-10")


def test_auxiliares():
    assert slug("Citroën C4 Picasso") == "citroen-c4-picasso"
    assert delta([1, 4, 4, 10]) == [1, 3, 0, 6]
    assert histograma([(1940, 1), (2010, 2), (2012, 3)], 2026)[0] == 1950
    assert histograma([(2010, 2), (2012, 3)], 2026) == [2010, 2, 0, 3]
    assert histograma([], 2026) == []


def test_indice(arquivos):
    ind = arquivos["indice.json"]
    assert ind["marcas"]["nome"] == ["Chevrolet", "Volkswagen", "Honda", "Randon", "Toyota"]
    assert ind["marcas"]["total"] == [30, 24, 12, 2, 1]
    i_gol = ind["modelos"]["nome"].index("Gol")
    assert ind["modelos"]["total"][i_gol] == 24
    assert ind["modelos"]["slug"][i_gol] == "gol"
    assert ind["marcas"]["grupo"][ind["marcas"]["nome"].index("Randon")] == 1
    assert ind["semAno"] == 1
    assert set(ind["pedacos"]) == {"AC", "RJ", "SP"}
    assert ind["marcas"]["arquivo"] == [-1] * 5


def test_cidade_com_idade_media_esparsa(arquivos):
    ind = arquivos["indice.json"]
    ac = arquivos["cidades/AC-0.json"]["municipios"]["1200013"]
    ids, ant = [], 0
    for d in ac["m"]:
        ant += d
        ids.append(ant)
    nomes = [ind["modelos"]["nome"][i] for i in ids]
    assert dict(zip(nomes, ac["q"], strict=True)) == {"Gol": 4, "CG": 12}
    # só a CG tem 10 ou mais veículos: idade média de 6,0 anos
    assert ac["i"] == [60]
    assert ac["s"] == 1
    assert ac["a"] == [2010, 3, *[0] * 9, 12]


def test_marcas_e_uf(arquivos):
    vw = arquivos["marcas/volkswagen.json"]
    assert vw["cidades"][0] == [[0, 2], [4, 20]]  # Acrelândia e São Paulo (posições 0 e 2)
    assert vw["versoes"][0] == [["GOL 1.0", 23], ["GOL 1.6", 1]]
    assert sum(arquivos["uf/SP.json"]["q"]) == 51


def test_marcas_pequenas_dividem_arquivo(tmp_path, monkeypatch):
    monkeypatch.setattr(site, "MIN_ARQUIVO_PROPRIO", 13)
    p = tmp_path / "f.parquet"
    con = duckdb.connect()
    con.execute("create table t(codigo integer, marca_modelo varchar, ano smallint, qtd integer)")
    con.executemany("insert into t values (?, ?, ?, ?)", LINHAS)
    con.execute(f"copy t to '{p}' (format parquet)")
    arq = build(p, MUNICIPIOS, "2026-10")
    ind = arq["indice.json"]
    honda = ind["marcas"]["nome"].index("Honda")
    assert ind["marcas"]["arquivo"][honda] == 0
    assert str(honda) in arq["marcas/outras-0.json"]["marcas"]
    assert "marcas/honda.json" not in arq


def test_validacao(arquivos):
    validate(arquivos, {"total_municipios": 69})
    with pytest.raises(SiteError):
        validate(arquivos, {"total_municipios": 70})
