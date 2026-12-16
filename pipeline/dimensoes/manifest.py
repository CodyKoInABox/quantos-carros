"""Descoberta dos arquivos mensais da SENATRAN com outros recortes por município.

Além da frota por município e tipo, a SENATRAN publica todo mês, no gov.br, arquivos por
UF e município com outros recortes: CEP (A), cor (C), combustível (D), potência (E),
ano de fabricação/modelo (F), tipo/espécie/eixos (G) e restrição (H). Este módulo lê as
mesmas listagens ``++api++`` do manifesto da frota por tipo e monta
``pipeline/manifest/dimensoes.json``: mês → dimensão → URL.

O CEP (A) fica de fora: tem 22 mil valores, a maioria inválida (0, 00000...). Não há
arquivo de cilindrada.
"""

from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path
from typing import Any

from pipeline.senatran import manifest as senatran_manifest
from pipeline.senatran.manifest import COPY_PREFIX, SITE_BASE, Candidate, strip_accents

MANIFEST_PATH = Path(__file__).resolve().parent.parent / "manifest" / "dimensoes.json"

# dimensão → trecho do nome do arquivo (sem acentos, minúsculas, só letras)
DIMENSOES = {
    "cor": "cor",
    "combustivel": "combustivel",
    "potencia": "potencia",
    "ano": "anofabmod",
    "especie": "tipoespecieeixos",
    "restricao": "restricao",
}
FORMATOS = ("xlsx", "xls")


def classify(filename: str) -> str | None:
    """Dimensão de um arquivo por UF e município, ou None se não for um dos recortes."""
    stem = filename.rsplit(".", 1)[0]
    compact = re.sub(r"[^a-z0-9]", "", strip_accents(stem).lower())
    compact = COPY_PREFIX.sub("", compact)
    if "municipio" not in compact or "marca" in compact:
        return None
    for dim, pat in DIMENSOES.items():
        if pat in compact:
            return dim
    return None


def collect(listings: dict[str, dict[str, Any]]) -> dict[str, dict[str, Candidate]]:
    """dimensão → URL → candidato, para os arquivos de dimensão das listagens."""
    found: dict[str, dict[str, Candidate]] = defaultdict(dict)
    for source, listing in listings.items():
        for raw in senatran_manifest.extract_file_urls(listing):
            url = senatran_manifest.normalize_url(raw)
            if url is None or not url.startswith(SITE_BASE + "/"):
                continue
            filename = url.rsplit("/", 1)[-1]
            dim = classify(filename)
            if dim is None:
                continue
            cand = found[dim].setdefault(url, Candidate(url=url, filename=filename))
            cand.sources.add(source)
    return found


def _preference(c: Candidate) -> tuple:
    legacy = "/arquivos-denatran/" in c.url
    return (c.fmt not in FORMATOS, legacy, c.is_copy, c.filename.lower(), c.url)


def build_manifest(
    found: dict[str, dict[str, Candidate]],
    metadata: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    metadata = metadata or {}
    by_month: dict[str, dict[str, list[Candidate]]] = defaultdict(lambda: defaultdict(list))
    unresolved = []
    for dim in DIMENSOES:
        for cand in sorted(found.get(dim, {}).values(), key=lambda c: c.url):
            month, reason = senatran_manifest.identify_month(cand.url)
            if month is None:
                unresolved.append(
                    {
                        "dimensao": dim,
                        "url": cand.download_url,
                        "filename": cand.filename,
                        "reason": reason,
                    }
                )
                continue
            by_month[month][dim].append(cand)

    months: dict[str, Any] = {}
    for month in sorted(by_month):
        dims: dict[str, Any] = {}
        for dim in DIMENSOES:
            options = sorted(by_month[month].get(dim, []), key=_preference)
            if not options:
                continue
            chosen = options[0]
            meta = metadata.get(chosen.url, {})
            dims[dim] = {
                "url": chosen.download_url,
                "filename": chosen.filename,
                "format": chosen.fmt,
                "modified": meta.get("modified"),
                "size": meta.get("size"),
                "alternatives": [o.download_url for o in options[1:]],
            }
        months[month] = {
            "dimensoes": dims,
            "faltando": [d for d in DIMENSOES if d not in dims],
        }
    return {
        "source": SITE_BASE,
        "description": "Arquivos mensais da SENATRAN: frota por UF e município por cor, "
        "combustível, potência, ano de fabricação/modelo, tipo/espécie/eixos e restrição.",
        "dimensoes": list(DIMENSOES),
        "months": months,
        "unresolved": unresolved,
    }


def update_manifest(
    client: senatran_manifest.Client, path: Path = MANIFEST_PATH, fetch_metadata: bool = True
) -> dict[str, Any]:
    parent = client.listing("")
    listings = {"conteudo-Senatran": parent}
    for p in senatran_manifest.discover_listing_paths(parent):
        listings[p] = client.listing(p)
    found = collect(listings)
    metadata: dict[str, dict[str, Any]] = {}
    if fetch_metadata:
        draft = build_manifest(found)
        chosen = {e["url"] for m in draft["months"].values() for e in m["dimensoes"].values()}
        for cands in found.values():
            for cand in cands.values():
                if cand.download_url in chosen:
                    metadata[cand.url] = client.file_metadata(cand)
    manifest = build_manifest(found, metadata)
    manifest["listings"] = sorted(listings)
    senatran_manifest.save_manifest(manifest, path)
    return manifest


def load_manifest(path: Path = MANIFEST_PATH) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))
