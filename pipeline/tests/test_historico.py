"""Testes da série histórica (sem rede)."""

from __future__ import annotations

import pytest
from pipeline import historico
from pipeline.historico import HistoricoError, Serie


def test_recortes_alvo_dezembros_e_ultimos_12_meses():
    meses = [f"{a}-{m:02d}" for a in range(2013, 2027) for m in range(1, 13)]
    meses = [m for m in meses if "2013-01" <= m <= "2026-10"]
    alvos = historico.recortes_alvo(meses)
    assert [m for m, _ in alvos] == [
        *[f"{a}-12" for a in range(2013, 2025)],
        "2025-11",
        "2025-12",
        *[f"2026-{m:02d}" for m in range(1, 11)],
    ]
    assert dict(alvos)["2025-12"] == ["anual", "mensal"]
    assert dict(alvos)["2013-12"] == ["anual"]
    assert dict(alvos)["2026-01"] == ["mensal"]
    assert len(alvos) == 24


def test_recortes_alvo_vazio():
    assert historico.recortes_alvo([]) == []


def test_diferencas_e_acumular_com_null():
    valores = [None, None, 10, 15, 12]
    d = historico.diferencas(valores)
    assert d == [None, None, 10, 5, -3]
    assert historico.acumular(d) == valores
    assert historico.acumular(historico.diferencas([3, 3, 0])) == [3, 3, 0]


def _serie():
    s = Serie(["AUTOMOVEL", "MOTOCICLETA"], [1100013, 3550308, 5101837])
    s.adicionar(  # Boa Esperança do Norte ainda não existia
        "2013-12",
        {1100015: [10, 6, 4], 3550308: [100, 70, 30]},
    )
    return s


def test_serie_aceita_boa_esperanca_ausente_e_grava_null():
    s = Serie(["AUTOMOVEL"], [1100015, 5101837])
    s.adicionar("2013-12", {1100015: [10, 10]})
    assert s.valor("2013-12", 5101837, 0) is None
    assert historico.ausentes(s) == {"2013-12": [5101837]}
    t = historico.build_tipo(s, 0)
    assert t["municipios"] == [1100015, 5101837]
    assert t["v"] == [[10], [None]]
    assert t["codificacao"] == "diferencas"


def test_serie_recusa_outro_municipio_ausente():
    s = Serie(["AUTOMOVEL"], [1100015, 3550308, 5101837])
    with pytest.raises(HistoricoError, match="3550308"):
        s.adicionar("2013-12", {1100015: [10, 10]})


def test_serie_recusa_codigo_desconhecido_e_repetido():
    s = Serie(["AUTOMOVEL"], [1100015])
    with pytest.raises(HistoricoError, match="fora"):
        s.adicionar("2013-12", {1100015: [1, 1], 9999999: [1, 1]})
    s.adicionar("2014-12", {1100015: [1, 1]})
    with pytest.raises(HistoricoError, match="repetido"):
        s.adicionar("2014-12", {1100015: [1, 1]})


def test_nacional_soma_brasil_regioes_e_ufs():
    s = Serie(["AUTOMOVEL", "MOTOCICLETA"], [1100015, 3550308, 5101837])
    s.adicionar("2013-12", {1100015: [10, 6, 4], 3550308: [100, 70, 30]})
    s.adicionar("2025-12", {1100015: [20, 12, 8], 3550308: [150, 100, 50], 5101837: [7, 5, 2]})
    uf = {1100015: "RO", 3550308: "SP", 5101837: "MT"}
    n = historico.build_nacional(s, uf)
    assert n["meses"] == ["2013-12", "2025-12"]
    assert n["series"]["BR"]["TOTAL"] == [110, 177]
    assert n["series"]["norte"]["TOTAL"] == [10, 20]
    assert n["series"]["sudeste"]["AUTOMOVEL"] == [70, 100]
    assert n["series"]["centro-oeste"]["TOTAL"] == [0, 7]
    assert n["series"]["MT"]["MOTOCICLETA"] == [0, 2]
    assert n["series"]["SP"]["TOTAL"] == [100, 150]
    # regiões não colidem com siglas de UF
    assert "RO" in n["series"] and "norte" in n["series"]


def test_build_uf_so_municipios_da_uf_e_tipos_da_cidade():
    s = Serie(["AUTOMOVEL", "MOTOCICLETA", "BONDE"], [1100015, 3550308, 3500105])
    s.adicionar(
        "2013-12",
        {1100015: [10, 6, 4, 0], 3550308: [100, 70, 30, 0], 3500105: [5, 3, 2, 0]},
    )
    s.adicionar(
        "2014-12",
        {1100015: [11, 6, 5, 0], 3550308: [120, 80, 40, 0], 3500105: [5, 3, 2, 0]},
    )
    uf = {1100015: "RO", 3550308: "SP", 3500105: "SP"}
    d = historico.build_uf(s, "SP", uf)
    assert d["municipios"] == [3500105, 3550308]
    assert d["colunas"] == ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"]
    assert d["v"][1][0] == [100, 20]
    assert [historico.acumular(x) for x in d["v"][1]] == [[100, 120], [70, 80], [30, 40]]


def test_slug_tipo():
    assert historico.slug_tipo("TOTAL") == "total"
    assert historico.slug_tipo("CAMINHAO TRATOR") == "caminhao-trator"
    assert historico.slug_tipo("MICRO-ONIBUS") == "micro-onibus"


def test_validacao_confere_somas(tmp_path):
    import json

    s = Serie(["AUTOMOVEL", "MOTOCICLETA"], [1100015, 3550308, 5101837])
    s.adicionar("2013-12", {1100015: [10, 6, 4], 3550308: [100, 70, 30]})
    s.adicionar("2025-12", {1100015: [20, 12, 8], 3550308: [150, 100, 50], 5101837: [7, 5, 2]})
    uf = {1100015: "RO", 3550308: "SP", 5101837: "MT"}
    nacional = historico.build_nacional(s, uf)
    from pipeline.build import UFS

    def grava(caminho, dados):
        caminho.parent.mkdir(parents=True, exist_ok=True)
        caminho.write_text(json.dumps(dados), encoding="utf-8")

    grava(tmp_path / "meta.json", {})
    grava(tmp_path / "nacional.json", nacional)
    for col in historico.TIPOS_MAPA:
        if col in s.colunas:
            grava(
                tmp_path / "tipo" / f"{historico.slug_tipo(col)}.json",
                historico.build_tipo(s, s.colunas.index(col)),
            )
    for u in UFS:
        grava(tmp_path / "uf" / f"{u}.json", historico.build_uf(s, u, uf))
    historico.validate(tmp_path, s, nacional, list(UFS))

    nacional["series"]["BR"]["TOTAL"][0] += 1
    with pytest.raises(HistoricoError, match="inconsistente"):
        historico.validate(tmp_path, s, nacional, list(UFS))
