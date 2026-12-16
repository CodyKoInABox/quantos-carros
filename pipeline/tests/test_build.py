import json

import pytest
from pipeline.build import (
    ROTULOS_TIPOS,
    BuildError,
    build_frota,
    build_municipios,
    validate,
)
from pipeline.ibge.malha import MalhaError, normalize_topology
from pipeline.ibge.populacao import PopulacaoError, parse_populacao
from pipeline.senatran.parser import FrotaRow


def localidade(id_, nome, uf):
    return {
        "id": id_,
        "nome": nome,
        "microrregiao": None,
        "regiao-imediata": {"regiao-intermediaria": {"UF": {"sigla": uf}}},
    }


LOCALIDADES = [
    localidade(1100015, "Alta Floresta D'Oeste", "RO"),
    localidade(3550308, "São Paulo", "SP"),
    localidade(5101837, "Boa Esperança do Norte", "MT"),
]
POP = {"1100015": 22724, "3550308": 11900000, "5101837": 5983}
TIPOS = ["AUTOMOVEL", "MOTOCICLETA"]


def linha(total, auto, moto):
    return FrotaRow(
        uf="", municipio="", total=total, tipos={"AUTOMOVEL": auto, "MOTOCICLETA": moto}
    )


ROWS = [(3550308, linha(100, 70, 30)), (1100015, linha(10, 6, 4)), (5101837, linha(5, 2, 3))]


def dados_ok():
    municipios = build_municipios(LOCALIDADES, POP)
    frota = build_frota("2026-10", TIPOS, ROWS)
    return ["1100015", "3550308", "5101837"], municipios, frota


def test_municipios_junta_nomes_uf_e_populacao():
    m = build_municipios(LOCALIDADES, POP)
    assert list(m) == ["1100015", "3550308", "5101837"]
    assert m["3550308"] == {"nome": "São Paulo", "uf": "SP", "populacao": 11900000}
    assert m["5101837"]["uf"] == "MT"


def test_municipio_sem_populacao_falha():
    pop = dict(POP)
    del pop["3550308"]
    with pytest.raises(BuildError, match="sem população.*3550308"):
        build_municipios(LOCALIDADES, pop)


def test_populacao_com_codigo_desconhecido_falha():
    with pytest.raises(BuildError, match="não estão nas localidades"):
        build_municipios(LOCALIDADES, {**POP, "9999999": 1})


def test_frota_formato_compacto_ordenado():
    f = build_frota("2026-10", TIPOS, ROWS)
    assert f["colunas"] == ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"]
    assert list(f["municipios"]) == ["1100015", "3550308", "5101837"]
    assert f["municipios"]["3550308"] == [100, 70, 30]


def test_tipo_sem_rotulo_falha():
    rows = [(1, FrotaRow("", "", 1, {"NAVE": 1}))]
    with pytest.raises(BuildError, match="sem rótulo"):
        build_frota("2026-10", ["NAVE"], rows)


def test_todos_os_tipos_da_senatran_tem_rotulo():
    tipos = [
        "TOTAL", "AUTOMOVEL", "BONDE", "CAMINHAO", "CAMINHAO TRATOR", "CAMINHONETE",
        "CAMIONETA", "CHASSI PLATAF", "CICLOMOTOR", "MICRO-ONIBUS", "MOTOCICLETA",
        "MOTONETA", "ONIBUS", "QUADRICICLO", "REBOQUE", "SEMI-REBOQUE", "SIDE-CAR",
        "OUTROS", "TRATOR ESTEI", "TRATOR RODAS", "TRICICLO", "UTILITARIO",
    ]  # fmt: skip
    assert all(t in ROTULOS_TIPOS for t in tipos)


def test_validacao_ok():
    validate(*dados_ok())


def test_codigo_da_frota_fora_da_malha_falha():
    malha, municipios, frota = dados_ok()
    with pytest.raises(BuildError, match="malha x nomes"):
        validate([*malha[:2], "1234567"], municipios, frota)


def test_municipio_sem_frota_falha():
    malha, municipios, frota = dados_ok()
    del frota["municipios"]["5101837"]
    with pytest.raises(BuildError, match="sem frota.*5101837"):
        validate(malha, municipios, frota)


def test_codigo_da_frota_sem_nome_falha():
    malha, municipios, frota = dados_ok()
    frota["municipios"]["3303807"] = [1, 1, 0]
    with pytest.raises(BuildError, match="só na frota.*3303807"):
        validate(malha, municipios, frota)


def test_populacao_ausente_ou_zero_falha():
    malha, municipios, frota = dados_ok()
    municipios["1100015"]["populacao"] = None
    with pytest.raises(BuildError, match="sem população"):
        validate(malha, municipios, frota)
    municipios["1100015"]["populacao"] = 0
    with pytest.raises(BuildError, match="população zero"):
        validate(malha, municipios, frota)


def test_linha_com_colunas_faltando_falha():
    malha, municipios, frota = dados_ok()
    frota["municipios"]["1100015"] = [10, 6]
    with pytest.raises(BuildError, match="número errado de colunas"):
        validate(malha, municipios, frota)


def sidra(rows):
    header = {"D1C": "Município (Código)"}
    return [header, *rows]


def sidra_row(code, valor, ano="2026", var="9324"):
    return {"D1C": code, "D2C": var, "D3C": ano, "V": valor}


def test_parse_populacao():
    rows = [sidra_row(f"{1100000 + i}", "10") for i in range(5000)]
    pop, ano = parse_populacao(sidra(rows))
    assert ano == 2026 and len(pop) == 5000 and pop["1100000"] == 10


def test_parse_populacao_valor_indisponivel_falha():
    rows = [sidra_row(f"{1100000 + i}", "10") for i in range(5000)]
    rows[3]["V"] = "..."
    with pytest.raises(PopulacaoError, match="indisponível"):
        parse_populacao(sidra(rows))


def test_parse_populacao_anos_misturados_falha():
    rows = [sidra_row(f"{1100000 + i}", "10") for i in range(5000)]
    rows[0]["D3C"] = "2025"
    with pytest.raises(PopulacaoError, match="anos de referência"):
        parse_populacao(sidra(rows))


def topo(ids, props=True):
    geoms = []
    for i in ids:
        g = {"type": "Polygon", "arcs": [[0]]}
        if props:
            g["properties"] = {"id": i}
        else:
            g["id"] = i
        geoms.append(g)
    return {"type": "Topology", "objects": {"municipios": {"geometries": geoms}}, "arcs": []}


def codigos(n=5571):
    return [str(1100000 + i) for i in range(n)]


def test_normalize_topology_move_id_e_ordena():
    ids = list(reversed(codigos()))
    t = topo(ids)
    codes = normalize_topology(t)
    assert codes == sorted(ids)
    g = t["objects"]["municipios"]["geometries"]
    assert g[0] == {"type": "Polygon", "arcs": [[0]], "id": "1100000"}


def test_normalize_topology_perdeu_municipio_falha():
    with pytest.raises(MalhaError, match="5570 municípios"):
        normalize_topology(topo(codigos(5570)))


def test_normalize_topology_codigo_repetido_falha():
    ids = codigos()
    ids[1] = ids[0]
    with pytest.raises(MalhaError, match="repetidos"):
        normalize_topology(topo(ids))


def test_dados_publicados_sao_consistentes():
    """Os arquivos versionados em public/data cobrem os mesmos 5.571 municípios."""
    from pathlib import Path

    data = Path(__file__).resolve().parents[2] / "public" / "data"
    if not data.exists():
        pytest.skip("public/data ainda não gerado")
    meta = json.loads((data / "meta.json").read_text(encoding="utf-8"))
    topo_data = json.loads((data / "municipios.topo.json").read_text(encoding="utf-8"))
    municipios = json.loads((data / "municipios.json").read_text(encoding="utf-8"))
    frota = json.loads(
        (data / "frota" / f"{meta['mes_referencia']}.json").read_text(encoding="utf-8")
    )
    codes = [g["id"] for g in topo_data["objects"]["municipios"]["geometries"]]
    assert len(codes) == 5571
    validate(codes, municipios, frota)
    assert [t["coluna"] for t in meta["tipos"]] == frota["colunas"]
