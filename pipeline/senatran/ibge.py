"""Casamento dos nomes de município da SENATRAN com os códigos IBGE de 7 dígitos."""

from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import requests

from .manifest import USER_AGENT, strip_accents
from .parser import FrotaTable

IBGE_MUNICIPIOS_URL = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios"
PIPELINE_DIR = Path(__file__).resolve().parent.parent
ALIASES_PATH = PIPELINE_DIR / "manifest" / "senatran_ibge_aliases.json"
IBGE_CACHE_PATH = PIPELINE_DIR / "cache" / "ibge" / "municipios.json"

NAO_INFORMADO = "MUNICIPIO NAO INFORMADO"


class MatchError(RuntimeError):
    pass


def normalize_name(name: str) -> str:
    """Maiúsculas, sem acentos, pontuação vira espaço."""
    s = strip_accents(str(name)).upper()
    s = re.sub(r"[^A-Z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def fetch_ibge_municipios(cache_path: Path = IBGE_CACHE_PATH, force: bool = False) -> list[dict]:
    if cache_path.exists() and not force:
        return json.loads(cache_path.read_text(encoding="utf-8"))
    resp = requests.get(IBGE_MUNICIPIOS_URL, headers={"User-Agent": USER_AGENT}, timeout=120)
    resp.raise_for_status()
    data = resp.json()
    if not isinstance(data, list) or len(data) < 5000:
        raise MatchError("resposta inesperada da API de localidades do IBGE")
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def ibge_uf(m: dict) -> str:
    # Boa Esperança do Norte (MT) não tem microrregião; a região imediata existe em todos.
    ri = m.get("regiao-imediata")
    if ri:
        return ri["regiao-intermediaria"]["UF"]["sigla"]
    return m["microrregiao"]["mesorregiao"]["UF"]["sigla"]


def load_distritos(path: Path = ALIASES_PATH) -> dict[tuple[str, str], int]:
    """Distritos listados como município -> código IBGE do município a que pertencem."""
    raw = json.loads(path.read_text(encoding="utf-8"))
    distritos: dict[tuple[str, str], int] = {}
    for key, value in raw.get("distritos", {}).get("itens", {}).items():
        uf, nome = key.split("|", 1)
        distritos[(uf.strip().upper(), normalize_name(nome))] = int(value["codigo_ibge"])
    return distritos


def load_aliases(path: Path = ALIASES_PATH) -> dict[tuple[str, str], int]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    aliases: dict[tuple[str, str], int] = {}
    for key, value in raw["aliases"].items():
        uf, nome = key.split("|", 1)
        aliases[(uf.strip().upper(), normalize_name(nome))] = int(value["codigo_ibge"])
    return aliases


@dataclass
class MatchResult:
    rows: list[tuple[int, object]] = field(default_factory=list)  # (codigo, FrotaRow)
    nao_informado: dict[str, int] = field(default_factory=dict)  # UF -> total de veículos
    via_alias: int = 0
    distritos: dict[str, int] = field(default_factory=dict)  # "UF NOME" -> veículos somados


def match_municipios(
    table: FrotaTable,
    municipios: list[dict],
    aliases: dict[tuple[str, str], int],
    distritos: dict[tuple[str, str], int] | None = None,
) -> MatchResult:
    index: dict[tuple[str, str], list[int]] = defaultdict(list)
    ids = set()
    for m in municipios:
        index[(ibge_uf(m), normalize_name(m["nome"]))].append(int(m["id"]))
        ids.add(int(m["id"]))

    distritos = distritos or {}
    bad_alias = [
        f"{uf}|{n}" for (uf, n), c in [*aliases.items(), *distritos.items()] if c not in ids
    ]
    if bad_alias:
        raise MatchError(f"apelidos apontam para códigos IBGE inexistentes: {bad_alias}")

    result = MatchResult()
    unmatched: list[str] = []
    pendentes: list[tuple[int, object]] = []  # linhas de distrito, somadas no fim
    for row in table.rows:
        nome = normalize_name(row.municipio)
        if nome == NAO_INFORMADO:
            result.nao_informado[row.uf] = result.nao_informado.get(row.uf, 0) + row.total
            continue
        key = (row.uf, nome)
        codes = index.get(key, [])
        if len(codes) > 1:
            raise MatchError(f"nome ambíguo no IBGE: {row.uf} {row.municipio} -> {codes}")
        if codes:
            code = codes[0]
        elif key in aliases:
            code = aliases[key]
            result.via_alias += 1
        elif key in distritos:
            pendentes.append((distritos[key], row))
            result.distritos[f"{row.uf} {row.municipio}"] = row.total
            continue
        else:
            unmatched.append(f"{row.uf} {row.municipio}")
            continue
        result.rows.append((code, row))

    if unmatched:
        raise MatchError(
            f"{len(unmatched)} município(s) da SENATRAN sem código IBGE: " + "; ".join(unmatched)
        )
    dups = [c for c, n in Counter(c for c, _ in result.rows).items() if n > 1]
    if dups:
        raise MatchError(f"códigos IBGE duplicados após o casamento: {sorted(dups)}")
    if pendentes:
        from .parser import FrotaRow

        por_codigo = {c: i for i, (c, _) in enumerate(result.rows)}
        for code, row in pendentes:
            if code not in por_codigo:
                raise MatchError(
                    f"distrito {row.uf} {row.municipio}: o município {code} não aparece no arquivo"
                )
            i = por_codigo[code]
            base = result.rows[i][1]
            tipos = dict(base.tipos)
            for t, v in row.tipos.items():
                tipos[t] = tipos.get(t, 0) + v
            result.rows[i] = (
                code,
                FrotaRow(
                    uf=base.uf,
                    municipio=base.municipio,
                    total=base.total + row.total,
                    tipos=tipos,
                ),
            )
    result.rows.sort(key=lambda cr: cr[0])
    return result
