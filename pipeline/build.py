"""Monta os arquivos de dados do site em `public/data/`."""

from __future__ import annotations

import gzip
import json
from pathlib import Path
from typing import Any

from pipeline.ibge.malha import topology_codes
from pipeline.senatran import ibge as senatran_ibge
from pipeline.senatran.ibge import ibge_uf

REPO_DIR = Path(__file__).resolve().parent.parent
PUBLIC_DATA_DIR = REPO_DIR / "public" / "data"

ROTULOS_TIPOS = {
    "TOTAL": "Total",
    "AUTOMOVEL": "Automóvel",
    "BONDE": "Bonde",
    "CAMINHAO": "Caminhão",
    "CAMINHAO TRATOR": "Caminhão-trator",
    "CAMINHONETE": "Caminhonete",
    "CAMIONETA": "Camioneta",
    "CHASSI PLATAF": "Chassi-plataforma",
    "CICLOMOTOR": "Ciclomotor",
    "MICRO-ONIBUS": "Micro-ônibus",
    "MOTOCICLETA": "Motocicleta",
    "MOTONETA": "Motoneta",
    "ONIBUS": "Ônibus",
    "QUADRICICLO": "Quadriciclo",
    "REBOQUE": "Reboque",
    "SEMI-REBOQUE": "Semirreboque",
    "SIDE-CAR": "Side-car",
    "OUTROS": "Outros",
    "TRATOR ESTEI": "Trator de esteiras",
    "TRATOR RODAS": "Trator de rodas",
    "TRICICLO": "Triciclo",
    "UTILITARIO": "Utilitário",
}

UFS = {
    "AC": "Acre", "AL": "Alagoas", "AM": "Amazonas", "AP": "Amapá", "BA": "Bahia",
    "CE": "Ceará", "DF": "Distrito Federal", "ES": "Espírito Santo", "GO": "Goiás",
    "MA": "Maranhão", "MG": "Minas Gerais", "MS": "Mato Grosso do Sul",
    "MT": "Mato Grosso", "PA": "Pará", "PB": "Paraíba", "PE": "Pernambuco", "PI": "Piauí",
    "PR": "Paraná", "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte", "RO": "Rondônia",
    "RR": "Roraima", "RS": "Rio Grande do Sul", "SC": "Santa Catarina", "SE": "Sergipe",
    "SP": "São Paulo", "TO": "Tocantins",
}  # fmt: skip


class BuildError(RuntimeError):
    pass


def build_municipios(
    localidades: list[dict], populacao: dict[str, int]
) -> dict[str, dict[str, Any]]:
    """{código: {nome, uf, populacao}} com nomes acentuados do IBGE."""
    out: dict[str, dict[str, Any]] = {}
    sem_pop = []
    for m in localidades:
        code = str(m["id"])
        if code not in populacao:
            sem_pop.append(code)
            continue
        out[code] = {"nome": m["nome"], "uf": ibge_uf(m), "populacao": populacao[code]}
    if sem_pop:
        raise BuildError(f"{len(sem_pop)} município(s) sem população: {sorted(sem_pop)[:20]}")
    extras = set(populacao) - set(out)
    if extras:
        raise BuildError(
            f"população para códigos que não estão nas localidades: {sorted(extras)[:20]}"
        )
    return dict(sorted(out.items()))


def build_frota(
    month: str, tipos: list[str], rows: list[tuple[int, Any]]
) -> dict[str, Any]:
    """Formato compacto: lista de colunas + linhas por código."""
    colunas = ["TOTAL", *tipos]
    desconhecidos = [c for c in colunas if c not in ROTULOS_TIPOS]
    if desconhecidos:
        raise BuildError(f"tipos de veículo sem rótulo: {desconhecidos}")
    linhas = {}
    for code, row in sorted(rows, key=lambda cr: cr[0]):
        linhas[str(code)] = [row.total, *[row.tipos[t] for t in tipos]]
    return {"mes": month, "colunas": colunas, "municipios": linhas}


def validate(
    codigos_malha: list[str],
    municipios: dict[str, dict[str, Any]],
    frota: dict[str, Any],
) -> None:
    """Confere que malha, nomes/população e frota cobrem exatamente os mesmos municípios."""
    malha = set(codigos_malha)
    nomes = set(municipios)
    frota_codes = set(frota["municipios"])
    erros = []
    if malha != nomes:
        erros.append(
            f"malha x nomes: só na malha {sorted(malha - nomes)[:10]}, "
            f"só nos nomes {sorted(nomes - malha)[:10]}"
        )
    if frota_codes != nomes:
        erros.append(
            f"frota x nomes: só na frota {sorted(frota_codes - nomes)[:10]}, "
            f"sem frota {sorted(nomes - frota_codes)[:10]}"
        )
    sem_pop = [c for c, m in municipios.items() if not isinstance(m.get("populacao"), int)]
    if sem_pop:
        erros.append(f"municípios sem população: {sem_pop[:10]}")
    zero = [c for c, m in municipios.items() if m.get("populacao") == 0]
    if zero:
        erros.append(f"municípios com população zero: {zero[:10]}")
    largura = len(frota["colunas"])
    ruins = [c for c, v in frota["municipios"].items() if len(v) != largura]
    if ruins:
        erros.append(f"linhas da frota com número errado de colunas: {ruins[:10]}")
    if erros:
        raise BuildError("dados inconsistentes:\n  " + "\n  ".join(erros))


def build_meta(
    month: str,
    entry: dict,
    ano_populacao: int,
    tipos: list[str],
    nao_informado: dict[str, int],
    total_nacional: int | None,
) -> dict[str, Any]:
    from pipeline.ibge import malha, populacao

    return {
        "mes_referencia": month,
        "senatran": {
            "fonte": "SENATRAN - Frota de veículos por município e tipo",
            "pagina": manifest_source(),
            "arquivo": entry["filename"],
            "url": entry["url"],
            "modificado_em": entry.get("modified"),
            "total_nacional": total_nacional,
            "municipio_nao_informado": {
                "descricao": (
                    "Veículos sem município informado, fora do mapa "
                    "(por UF de registro)."
                ),
                "por_uf": dict(sorted(nao_informado.items())),
                "total": sum(nao_informado.values()),
            },
        },
        "malha": {
            "fonte": "IBGE - API de malhas geográficas v4, malha municipal",
            "url": malha.MALHA_URL,
            "qualidade": malha.MALHA_QUALIDADE,
            "simplificacao": (
                f"mapshaper {malha.MAPSHAPER_VERSION}, Visvalingam ponderado, "
                f"{malha.SIMPLIFY_PERCENT} dos pontos, keep-shapes, "
                f"quantização {malha.QUANTIZATION}"
            ),
            "observacao": (
                "Cada geometria tem como id o código IBGE de 7 dígitos; "
                "os dois primeiros dígitos identificam a UF."
            ),
        },
        "populacao": {
            "fonte": "IBGE - Estimativas da população residente (SIDRA, tabela 6579)",
            "url": populacao.SIDRA_URL,
            "ano": ano_populacao,
        },
        "nomes": {
            "fonte": "IBGE - API de localidades, municípios",
            "url": senatran_ibge.IBGE_MUNICIPIOS_URL,
        },
        "tipos": [{"coluna": c, "rotulo": ROTULOS_TIPOS[c]} for c in ["TOTAL", *tipos]],
        "ufs": UFS,
    }


def manifest_source() -> str:
    from pipeline.senatran.manifest import SITE_BASE

    return SITE_BASE


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    path.write_text(text, encoding="utf-8")


def file_sizes(path: Path) -> tuple[int, int]:
    data = path.read_bytes()
    return len(data), len(gzip.compress(data, 9, mtime=0))
