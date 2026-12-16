"""População residente estimada por município (IBGE/SIDRA, tabela 6579, último ano)."""

from __future__ import annotations

import json
from pathlib import Path

import requests

from pipeline.senatran.manifest import USER_AGENT

SIDRA_TABELA = 6579
SIDRA_URL = f"https://apisidra.ibge.gov.br/values/t/{SIDRA_TABELA}/n6/all/v/all/p/last%201"
CACHE_PATH = Path(__file__).resolve().parent.parent / "cache" / "ibge" / "populacao_6579.json"
VARIAVEL_POPULACAO = "9324"  # População residente estimada


class PopulacaoError(RuntimeError):
    pass


def fetch_populacao_raw(cache_path: Path = CACHE_PATH, force: bool = False) -> list[dict]:
    if cache_path.exists() and not force:
        return json.loads(cache_path.read_text(encoding="utf-8"))
    resp = requests.get(SIDRA_URL, headers={"User-Agent": USER_AGENT}, timeout=120)
    resp.raise_for_status()
    data = resp.json()
    parse_populacao(data)  # valida antes de gravar no cache
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def parse_populacao(data: list[dict]) -> tuple[dict[str, int], int]:
    """Devolve ({código IBGE: população}, ano de referência)."""
    if not isinstance(data, list) or len(data) < 2:
        raise PopulacaoError("resposta inesperada do SIDRA")
    pop: dict[str, int] = {}
    anos = set()
    for row in data[1:]:
        if row.get("D2C") != VARIAVEL_POPULACAO:
            continue
        code = str(row.get("D1C", ""))
        if len(code) != 7 or not code.isdigit():
            raise PopulacaoError(f"código de município inválido no SIDRA: {code!r}")
        valor = str(row.get("V", "")).strip()
        if not valor.isdigit():
            raise PopulacaoError(f"população indisponível para {code}: {valor!r}")
        if code in pop:
            raise PopulacaoError(f"código repetido no SIDRA: {code}")
        pop[code] = int(valor)
        anos.add(int(row["D3C"]))
    if len(anos) != 1:
        raise PopulacaoError(f"anos de referência inesperados no SIDRA: {sorted(anos)}")
    if len(pop) < 5000:
        raise PopulacaoError(f"SIDRA devolveu só {len(pop)} municípios")
    return pop, anos.pop()
