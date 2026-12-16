import pytest
from pipeline.senatran import manifest as M

BASE = "https://www.gov.br/transportes/pt-br/assuntos/transito"
CS = BASE + "/conteudo-Senatran"


def link(url, texto="Frota por Município e Tipo"):
    return {
        "type": "p",
        "children": [{"type": "link", "data": {"url": url}, "children": [{"text": texto}]}],
    }


def pagina(*urls):
    return {"@type": "Document", "blocks": {str(i): link(u) for i, u in enumerate(urls)}}


def pasta(*nomes):
    return {
        "@type": "Document",
        "items": [{"@id": f"{CS}/{n}", "@type": "File", "title": n} for n in nomes],
    }


@pytest.mark.parametrize(
    ("nome", "esperado"),
    [
        ("frota-por-municipio-e-tipo-janeiro-2026.xlsx", True),
        ("frotapormunicipioetipofevereiro2026.xlsx", True),
        ("Frota_por_municipio_e_tipo_Maro_2026.xlsx", True),
        ("FrotaporMunicpioeTipoABRIL2025.xlsx", True),
        ("copy2_of_Frota_por_municipio_tipo_Maro_2025.xlsx", True),
        ("FrotaMunicModelo07Janeiro2024.xls", True),
        ("frota_munic__outubro_2018.xls", True),
        ("frota-reg-munic-tipo-modelo-07-dezembro2020.xls", True),
        ("frotamunic2013_dezembro.zip", True),
        ("frota_por_municipio_e_tipo-mar_16.rar", True),
        ("C_Frota_por_UF_Municipio_COR_Janeiro_2024.xlsx", False),
        ("A_Frota_por_UF_Municipio_CEP_Janeiro_2024.xlsx", False),
        ("frota_por_uf_municipio_marca_e_modelo_ago_2017.rar", False),
        ("1_frotaporufmunicipioanomodelofabr_abr2014.xlsx", False),
        ("Frota_por_uf_e_tipo_de_veiculo_Abril_2026.xlsx", False),
        ("municipalizacao_rs.xlsx", False),
    ],
)
def test_reconhece_arquivos_por_municipio_e_tipo(nome, esperado):
    assert M.is_municipal_by_type(nome) is esperado


@pytest.mark.parametrize(
    ("url", "mes"),
    [
        (f"{CS}/frota-de-veiculos-2026-2/Frota_por_municipio_e_tipo_Maro_2026.xlsx", "2026-03"),
        (f"{CS}/FrotaporMunicipioeTipoNovembro20242.xlsx", "2024-11"),
        (f"{CS}/Frota_Munic_Modelo_Fevereiro_20241.xls", "2024-02"),
        (f"{CS}/copy3_of_FrotaMunicipioeTipoAbril2024.xlsx", "2024-04"),
        (
            (
                f"{BASE}/arquivos-senatran/estatisticas/renavam/2015/janeiro/"
                "frota_por_municipio_e_tipo_jan_15.rar"
            ),
            "2015-01",
        ),
        (
            (
                f"{BASE}/arquivos-senatran/estatisticas/renavam/2021/marco/"
                "frota-munic-modelo-o7-marco-2021.xls"
            ),
            "2021-03",
        ),
    ],
)
def test_identifica_mes(url, mes):
    assert M.identify_month(url) == (mes, None)


def test_mes_nao_identificado_e_sinalizado():
    mes, motivo = M.identify_month(f"{CS}/frota_por_municipio_e_tipo.xlsx")
    assert mes is None and motivo


def test_normaliza_url_e_ignora_outros_hosts():
    assert (
        M.normalize_url(
            "https://gov.br/transportes/pt-br/assuntos/transito/x/frotamunic-fev-2013.zip"
        )
        == "https://www.gov.br/transportes/pt-br/assuntos/transito/x/frotamunic-fev-2013.zip"
    )
    assert M.normalize_url(f"{CS}/a.xlsx/@@download/file") == f"{CS}/a.xlsx"
    assert M.normalize_url("https://minfraestrutura-my.sharepoint.com/x") is None


def test_manifesto_escolhe_um_arquivo_por_mes_de_forma_deterministica():
    listings = {
        "conteudo-Senatran": pasta(
            "copy_of_FrotaporMunicipioetipoJulho2025.xlsx",
            "FrotaporMunicipioetipoJulho2025.csv",
            "FrotaporMunicipioetipoJulho2025.xlsx",
            "C_Frota_por_UF_Municipio_COR_Julho_2025.xlsx",
        ),
        "2026": pagina(
            f"{CS}/frota-de-veiculos-2026-2/frota_por_municipio_e_tipo_outubro_2026.xlsx"
            "/@@download/file",
            f"{CS}/Frota_por_municipio_e_tipo_Abril_2026.xlsx/@@download/file",
        ),
        "2015": pagina(
            f"{BASE}/arquivos-senatran/estatisticas/renavam/2015/janeiro/"
            "frota_por_municipio_e_tipo_jan_15.rar/@@download/file"
        ),
    }
    m = M.build_manifest(M.collect_candidates(listings))
    assert list(m["months"]) == ["2015-01", "2025-07", "2026-04", "2026-10"]
    julho = m["months"]["2025-07"]
    assert julho["filename"] == "FrotaporMunicipioetipoJulho2025.xlsx"
    assert julho["url"].endswith("/FrotaporMunicipioetipoJulho2025.xlsx/@@download/file")
    assert len(julho["alternatives"]) == 2
    assert m["months"]["2015-01"]["supported"] is False
    assert m["missing_months"][0] == "2015-02" and m["missing_months"][-1] == "2026-09"
    assert "2025-07" not in m["missing_months"]
    assert m["unresolved"] == []
    # mesma entrada em outra ordem gera o mesmo resultado
    invertido = dict(reversed(list(listings.items())))
    assert M.build_manifest(M.collect_candidates(invertido)) == m


def test_arquivo_sem_mes_vai_para_nao_resolvidos():
    listings = {"x": pasta("frota_por_municipio_e_tipo_sem_data.xlsx")}
    m = M.build_manifest(M.collect_candidates(listings))
    assert m["months"] == {}
    assert len(m["unresolved"]) == 1


def test_descobre_paginas_anuais():
    parent = {
        "items": [
            {"@id": f"{CS}/frota-de-veiculos-2026-2", "@type": "Document"},
            {"@id": f"{CS}/frota-de-veiculos-20201656", "@type": "News Item"},
            {"@id": f"{CS}/arquivos-renavam-2025", "@type": "Document"},
            {"@id": f"{CS}/resolucoes-contran", "@type": "Document"},
            {"@id": f"{CS}/Frota_por_municipio_e_tipo_Abril_2026.xlsx", "@type": "File"},
        ]
    }
    assert M.discover_listing_paths(parent) == [
        "arquivos-renavam-2025",
        "frota-de-veiculos-20201656",
        "frota-de-veiculos-2026-2",
    ]
