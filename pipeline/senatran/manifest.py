"""Descoberta dos arquivos mensais "frota por município e tipo" da SENATRAN.

Os nomes dos arquivos mudam de mês para mês (maiúsculas, separadores, erros de
digitação como "Maro", prefixos ``copy_of_``), então o pipeline lê as listagens
JSON do Plone (``++api++``) e monta um manifesto mês → URL, versionado no repo.
"""

from __future__ import annotations

import json
import re
import unicodedata
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit, urlunsplit

import requests

API_BASE = "https://www.gov.br/transportes/++api++/pt-br/assuntos/transito/conteudo-Senatran"
SITE_BASE = "https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran"
MANIFEST_PATH = Path(__file__).resolve().parent.parent / "manifest" / "senatran.json"

SUPPORTED_FORMATS = ("xlsx", "xls", "csv")
KNOWN_FORMATS = SUPPORTED_FORMATS + ("zip", "rar")

USER_AGENT = "quantos-carros-pipeline (+https://github.com/CodyKoInABox/quantos-carros)"

MONTHS = {
    "janeiro": 1, "jan": 1,
    "fevereiro": 2, "fev": 2,
    "marco": 3, "maro": 3, "mar": 3,
    "abril": 4, "abr": 4,
    "maio": 5, "mai": 5,
    "junho": 6, "jun": 6,
    "julho": 7, "jul": 7,
    "agosto": 8, "ago": 8,
    "setembro": 9, "set": 9,
    "outubro": 10, "out": 10,
    "novembro": 11, "nov": 11,
    "dezembro": 12, "dez": 12,
}  # fmt: skip

# Arquivos por município de OUTRO recorte (cor, combustível, CEP...).
OTHER_BREAKDOWN = re.compile(
    r"cep|cor|combust|potenc|restric|fab|especie|marca|modeloano|quantidade|recomposicao"
)
# Aceita o erro de digitação "municpio" (sem o "i").
MUNICIPAL_BY_TYPE = re.compile(r"munici?p?(io)?(e)?tipo|munici?p?(io)?modelo|frotamunic")
COPY_PREFIX = re.compile(r"^copy(\d*)_of_")


@dataclass
class Candidate:
    url: str  # URL do arquivo, sem /@@download/file
    filename: str
    sources: set[str] = field(default_factory=set)
    month: str | None = None
    reason: str | None = None

    @property
    def fmt(self) -> str:
        return self.filename.rsplit(".", 1)[-1].lower()

    @property
    def is_copy(self) -> bool:
        return bool(COPY_PREFIX.match(self.filename.lower()))

    @property
    def download_url(self) -> str:
        return self.url + "/@@download/file"

    def api_url(self) -> str:
        path = urlsplit(self.url).path.replace("/transportes/", "/transportes/++api++/", 1)
        return urlunsplit(("https", "www.gov.br", path, "", ""))


def strip_accents(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    return "".join(ch for ch in s if not unicodedata.combining(ch))


def normalize_url(url: str) -> str | None:
    """Normaliza o host e remove o sufixo /@@download/...; None se não for do gov.br."""
    url = unquote(url.strip())
    if url.startswith("/"):
        url = "https://www.gov.br" + url
    parts = urlsplit(url)
    if parts.netloc not in ("www.gov.br", "gov.br"):
        return None
    path = re.sub(r"/@@download/.*$", "", parts.path).rstrip("/")
    return urlunsplit(("https", "www.gov.br", path, "", ""))


def is_municipal_by_type(filename: str) -> bool:
    stem = filename.rsplit(".", 1)[0]
    compact = re.sub(r"[^a-z0-9]", "", strip_accents(stem).lower())
    compact = COPY_PREFIX.sub("", compact)
    if "munic" not in compact:
        return False
    if OTHER_BREAKDOWN.search(compact):
        return False
    return bool(MUNICIPAL_BY_TYPE.search(compact))


def identify_month(url: str) -> tuple[str | None, str | None]:
    """Devolve (YYYY-MM, None) ou (None, motivo) para um arquivo municipal."""
    parts = urlsplit(url).path.split("/")
    filename = parts[-1]
    stem = strip_accents(filename.rsplit(".", 1)[0]).lower()
    compact = re.sub(r"[^a-z0-9]", "", stem)
    compact = COPY_PREFIX.sub("", compact)

    months = {num for name, num in MONTHS.items() if name in compact}
    if not months:
        return None, "mês não identificado no nome do arquivo"
    if len(months) > 1:
        return None, f"mais de um mês possível no nome do arquivo: {sorted(months)}"
    month = months.pop()

    years = {int(y) for y in re.findall(r"(20\d{2})", compact)}
    dup_suffix = re.search(r"(20\d{2})\d$", compact)
    if dup_suffix:
        years = {int(dup_suffix.group(1))}
    elif not years:
        two = re.search(r"[a-z](\d{2})$", compact)
        if two and 13 <= int(two.group(1)) <= 40:
            years = {2000 + int(two.group(1))}
    folder_years = {int(p) for p in parts[:-1] if re.fullmatch(r"20\d{2}", p)}
    if not years:
        years = folder_years
    if len(years) != 1:
        return None, "ano não identificado" if not years else f"anos conflitantes: {sorted(years)}"
    year = years.pop()
    if folder_years and folder_years != {year}:
        return None, f"ano do nome ({year}) difere do ano da pasta ({sorted(folder_years)})"
    return f"{year:04d}-{month:02d}", None


def _walk_links(node: Any, out: list[str]) -> None:
    if isinstance(node, dict):
        if node.get("type") == "link":
            url = (node.get("data") or {}).get("url")
            if url:
                out.append(url)
        for value in node.values():
            _walk_links(value, out)
    elif isinstance(node, list):
        for value in node:
            _walk_links(value, out)


def extract_file_urls(listing: dict[str, Any]) -> list[str]:
    """URLs de arquivos numa listagem ++api++ (itens de pasta e links do corpo)."""
    urls: list[str] = []
    for item in listing.get("items") or []:
        if item.get("@type") in ("File", "Image") and item.get("@id"):
            urls.append(item["@id"])
    _walk_links(listing.get("blocks"), urls)
    return urls


class Client:
    def __init__(self, session: requests.Session | None = None, timeout: float = 60) -> None:
        self.session = session or requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT})
        self.timeout = timeout

    def get_json(self, url: str) -> dict[str, Any]:
        resp = self.session.get(url, headers={"Accept": "application/json"}, timeout=self.timeout)
        resp.raise_for_status()
        return resp.json()

    def listing(self, path: str) -> dict[str, Any]:
        url = f"{API_BASE}/{path}" if path else API_BASE
        data = self.get_json(f"{url}?b_size=1000")
        total = data.get("items_total")
        if total is not None and total > len(data.get("items") or []):
            raise RuntimeError(f"Listagem paginada não suportada em {url}: {total} itens")
        return data

    def file_metadata(self, candidate: Candidate) -> dict[str, Any]:
        try:
            data = self.get_json(candidate.api_url())
        except (requests.RequestException, ValueError):
            return {}
        f = data.get("file") or {}
        return {"modified": data.get("modified"), "size": f.get("size")}


def discover_listing_paths(parent: dict[str, Any]) -> list[str]:
    """Páginas anuais (frota-de-veiculos-AAAA[-sufixo]) e subpastas arquivos-renavam-AAAA."""
    paths = []
    for item in parent.get("items") or []:
        name = item["@id"].rstrip("/").rsplit("/", 1)[-1]
        if item.get("@type") in ("Document", "Folder", "News Item") and re.fullmatch(
            r"(frota-de-veiculos|arquivos-renavam)-\d{4}(\d+|-\d+)?", name
        ):
            paths.append(name)
    return sorted(paths)


def collect_candidates(listings: dict[str, dict[str, Any]]) -> dict[str, Candidate]:
    candidates: dict[str, Candidate] = {}
    for source, listing in listings.items():
        for raw in extract_file_urls(listing):
            url = normalize_url(raw)
            if url is None:
                continue
            filename = url.rsplit("/", 1)[-1]
            if not re.search(r"\.[a-z0-9]+$", filename.lower()):
                continue
            if not is_municipal_by_type(filename):
                continue
            cand = candidates.setdefault(url, Candidate(url=url, filename=filename))
            cand.sources.add(source)
    for cand in candidates.values():
        if cand.fmt not in KNOWN_FORMATS:
            cand.reason = f"extensão desconhecida: .{cand.fmt}"
            continue
        cand.month, cand.reason = identify_month(cand.url)
    return candidates


def _preference(c: Candidate) -> tuple:
    fmt_rank = (
        SUPPORTED_FORMATS.index(c.fmt) if c.fmt in SUPPORTED_FORMATS else len(SUPPORTED_FORMATS)
    )
    # Caminho antigo "arquivos-denatran" (link legado, hoje 404) fica por último.
    legacy = "/arquivos-denatran/" in c.url
    return (fmt_rank, legacy, c.is_copy, c.filename.lower(), c.url)


def _month_range(first: str, last: str) -> list[str]:
    y, m = map(int, first.split("-"))
    out = []
    while f"{y:04d}-{m:02d}" <= last:
        out.append(f"{y:04d}-{m:02d}")
        m += 1
        if m == 13:
            y, m = y + 1, 1
    return out


def build_manifest(
    candidates: dict[str, Candidate],
    metadata: dict[str, dict[str, Any]] | None = None,
    previous: dict[str, Any] | None = None,
) -> dict[str, Any]:
    metadata = metadata or {}
    by_month: dict[str, list[Candidate]] = defaultdict(list)
    unresolved = []
    for cand in sorted(candidates.values(), key=lambda c: c.url):
        if cand.month is None:
            unresolved.append(
                {
                    "url": cand.download_url,
                    "filename": cand.filename,
                    "reason": cand.reason,
                    "sources": sorted(cand.sources),
                }
            )
        else:
            by_month[cand.month].append(cand)

    months: dict[str, Any] = {}
    for month in sorted(by_month):
        options = sorted(by_month[month], key=_preference)
        chosen = options[0]
        meta = metadata.get(chosen.url)
        if meta is None and previous:
            old = (previous.get("months") or {}).get(month) or {}
            if old.get("url") == chosen.download_url:
                meta = {k: old.get(k) for k in ("modified", "size")}
        meta = meta or {}
        months[month] = {
            "url": chosen.download_url,
            "filename": chosen.filename,
            "format": chosen.fmt,
            "supported": chosen.fmt in SUPPORTED_FORMATS,
            "modified": meta.get("modified"),
            "size": meta.get("size"),
            "alternatives": [o.download_url for o in options[1:]],
        }

    missing = (
        [k for k in _month_range(min(months), max(months)) if k not in months] if months else []
    )

    return {
        "source": SITE_BASE,
        "description": "Arquivos mensais da SENATRAN: frota por município e tipo.",
        "months": months,
        "missing_months": missing,
        "unresolved": unresolved,
    }


def load_manifest(path: Path = MANIFEST_PATH) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def save_manifest(manifest: dict[str, Any], path: Path = MANIFEST_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def update_manifest(
    client: Client, path: Path = MANIFEST_PATH, fetch_metadata: bool = True
) -> dict[str, Any]:
    parent = client.listing("")
    listings = {"conteudo-Senatran": parent}
    for p in discover_listing_paths(parent):
        listings[p] = client.listing(p)
    candidates = collect_candidates(listings)
    previous = load_manifest(path) if path.exists() else None
    metadata: dict[str, dict[str, Any]] = {}
    if fetch_metadata:
        chosen_urls = {
            e["url"] for e in build_manifest(candidates, previous=previous)["months"].values()
        }
        for cand in candidates.values():
            if cand.download_url in chosen_urls:
                metadata[cand.url] = client.file_metadata(cand)
    manifest = build_manifest(candidates, metadata=metadata, previous=previous)
    manifest["listings"] = sorted(listings)
    save_manifest(manifest, path)
    return manifest
