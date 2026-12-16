import json
import re
from pathlib import Path

import pytest
from pipeline.fotos import build, commons

REPO = Path(__file__).resolve().parents[2]
FOTOS = REPO / "public" / "data" / "mm" / "fotos.json"
INDICE = REPO / "public" / "data" / "mm" / "indice.json"


def indice_falso():
    return {
        "mes": "2026-10",
        "grupos": ["veiculo", "reboque"],
        "marcas": {"nome": ["Volkswagen", "Honda"], "slug": ["volkswagen", "honda"]},
        "modelos": {
            "marca": [0, 1, 0],
            "nome": ["Gol", "CG", "SR"],
            "slug": ["gol", "cg", "sr"],
            "grupo": [0, 0, 1],
            "total": [70, 20, 10],
        },
    }


def info(arquivo, licenca="CC BY-SA 4.0", autor='<a href="x">Fulano</a>', mime="image/jpeg"):
    return {
        "thumburl": f"https://thumb.wikimedia.org/x/{arquivo.replace(' ', '_')}?utm=1",
        "thumbwidth": 500,
        "thumbheight": 375,
        "mime": mime,
        "extmetadata": {
            "Artist": {"value": autor},
            "LicenseShortName": {"value": licenca},
            "LicenseUrl": {"value": "http://creativecommons.org/licenses/by-sa/4.0/"},
        },
    }


class ClienteFalso:
    def __init__(self, entidades, imagens, miniaturas_ok=True):
        self._e = entidades
        self._i = imagens
        self._ok = miniaturas_ok

    def entidades(self, ids):
        return {i: self._e[i] for i in ids if i in self._e}

    def imagens(self, arquivos, largura=500):
        return {a: self._i[a] for a in arquivos if a in self._i}

    def miniatura_ok(self, url):
        return self._ok


def entidade(p31, p18=None):
    claims = {
        "P31": [{"mainsnak": {"snaktype": "value", "datavalue": {"value": {"id": q}}}} for q in p31]
    }
    if p18:
        claims["P18"] = [{"mainsnak": {"snaktype": "value", "datavalue": {"value": p18}}}]
    return {"claims": claims}


def test_limpar_autor():
    assert commons.limpar_autor('<a href="x">Passarinho</a>') == "Passarinho"
    assert (
        commons.limpar_autor(
            '<a href="x">Diego HC</a> (<a href="y"><span class="signature-talk">talk</span></a>)'
            " 21:59, 19 February 2017 (UTC)"
        )
        == "Diego HC"
    )
    assert commons.limpar_autor("© M 93") == "M 93"
    assert commons.limpar_autor("A;<br>Cropped by B") == "A; Cropped by B"
    assert commons.limpar_autor("Tom &amp; Jerry") == "Tom & Jerry"
    assert commons.limpar_autor(None) == "Autor não informado"
    assert commons.limpar_autor("<span></span>") == "Autor não informado"


LICENCAS_OK = [
    ("CC0", True),
    ("Public domain", True),
    ("CC BY 2.0", True),
    ("CC BY-SA 4.0", True),
    ("CC BY-SA 3.0 de", True),
    ("CC BY 2.5", True),
    ("Attribution", False),
    ("CC BY-NC 4.0", False),
    ("CC BY-ND 4.0", False),
    ("GFDL", False),
    ("Fair use", False),
    (None, False),
]


@pytest.mark.parametrize(("nome", "ok"), LICENCAS_OK)
def test_licenca_livre(nome, ok):
    assert commons.licenca_livre(nome) is ok


def test_nome_licenca():
    assert commons.nome_licenca("Public domain") == "Domínio público"
    assert commons.nome_licenca("CC BY-SA 4.0") == "CC BY-SA 4.0"


def test_pagina_arquivo():
    assert (
        commons.pagina_arquivo("VW Gol 2009 front.jpg")
        == "https://commons.wikimedia.org/wiki/File:VW_Gol_2009_front.jpg"
    )
    assert "%C3%B2" in commons.pagina_arquivo("Fiat Doblò.jpg")


def test_montar_usa_p18_e_arquivo_alternativo():
    cli = ClienteFalso(
        {"Q1": entidade(["Q3231690"], "Gol.jpg"), "Q2": entidade(["Q23866334"], "CG ruim.jpg")},
        {"Gol.jpg": info("Gol.jpg"), "CG boa.jpg": info("CG boa.jpg", "Public domain")},
    )
    sel = {
        "volkswagen/gol": {"wikidata": "Q1"},
        "honda/cg": {"wikidata": "Q2", "arquivo": "CG_boa.jpg"},
    }
    dados, erros = build.montar(sel, indice_falso(), cli)
    assert erros == []
    gol = dados["modelos"]["volkswagen/gol"]
    assert gol["arquivo"] == "Gol.jpg"
    assert gol["url"] == "https://thumb.wikimedia.org/x/Gol.jpg"  # sem parâmetros de rastreio
    assert gol["autor"] == "Fulano"
    assert gol["licencaUrl"] == "https://creativecommons.org/licenses/by-sa/4.0/"
    assert gol["wikidata"] == "Q1"
    cg = dados["modelos"]["honda/cg"]
    assert cg["arquivo"] == "CG boa.jpg"
    assert cg["licenca"] == "Domínio público"
    assert dados["modelosComFoto"] == 2
    assert dados["coberturaFrota"] == 1.0  # 90 de 90 veículos (reboque fora)


def test_montar_rejeita_item_que_nao_e_veiculo_e_licenca_fechada():
    cli = ClienteFalso(
        {"Q1": entidade(["Q5"], "Gol.jpg"), "Q2": entidade(["Q23866334"], "CG.jpg")},
        {"Gol.jpg": info("Gol.jpg"), "CG.jpg": info("CG.jpg", "CC BY-NC 4.0")},
    )
    sel = {"volkswagen/gol": {"wikidata": "Q1"}, "honda/cg": {"wikidata": "Q2"}}
    dados, erros = build.montar(sel, indice_falso(), cli)
    assert any("não é um modelo de veículo" in e for e in erros)
    assert any("licença" in e for e in erros)
    assert "honda/cg" not in dados["modelos"]


def test_montar_erros_de_modelo_arquivo_e_miniatura():
    cli = ClienteFalso({"Q1": entidade(["Q3231690"])}, {}, miniaturas_ok=False)
    sel = {
        "volkswagen/gol": {"wikidata": "Q1"},
        "honda/cg": {"arquivo": "Sumiu.jpg"},
        "fiat/nao-existe": {"arquivo": "X.jpg"},
    }
    _, erros = build.montar(sel, indice_falso(), cli)
    texto = "\n".join(erros)
    assert "não tem imagem (P18)" in texto
    assert "não encontrado no Commons" in texto
    assert "não existe no indice.json" in texto

    cli = ClienteFalso({}, {"A.jpg": info("A.jpg")}, miniaturas_ok=False)
    _, erros = build.montar({"honda/cg": {"arquivo": "A.jpg"}}, indice_falso(), cli)
    assert any("miniatura não carrega" in e for e in erros)


def test_selecao_versionada():
    sel = commons.carregar_selecao()
    modelos = build.modelos_do_indice(json.loads(INDICE.read_text(encoding="utf-8")))
    assert len(sel) >= 150
    for chave, v in sel.items():
        assert re.fullmatch(r"[a-z0-9-]+/[a-z0-9-]+", chave), chave
        assert chave in modelos, chave
        assert "wikidata" in v or "arquivo" in v, chave
        if "wikidata" in v:
            assert re.fullmatch(r"Q\d+", v["wikidata"]), chave


def test_fotos_json_versionado():
    dados = json.loads(FOTOS.read_text(encoding="utf-8"))
    sel = commons.carregar_selecao()
    assert set(dados["modelos"]) <= set(sel)
    assert dados["modelosComFoto"] == len(dados["modelos"])
    assert dados["modelosComFoto"] >= 150
    for chave, f in dados["modelos"].items():
        assert re.fullmatch(
            r"https://(thumb|upload).wikimedia.org/wikipedia/commons/.+", f["url"]
        ), chave
        assert "?" not in f["url"], chave
        assert f["largura"] > 0 and f["altura"] > 0, chave
        assert f["autor"] and "<" not in f["autor"], chave
        assert f["fonte"].startswith("https://commons.wikimedia.org/wiki/File:"), chave
        lic = f["licenca"]
        assert lic in ("CC0", "Domínio público") or re.fullmatch(
            r"CC BY(-SA)? \d\.\d( [a-z]{2})?", lic
        ), (chave, lic)
    for chave in ("volkswagen/gol", "chevrolet/onix", "honda/cg"):
        assert chave in dados["modelos"]
