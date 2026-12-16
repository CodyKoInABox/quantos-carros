"""Lista os arquivos mensais do conjunto RENAVAM no CKAN do Ministério dos Transportes.

O arquivo usado é o "I - Quantidade de Veículos por UF Município Marca e Modelo", com grão
UF x município x marca/modelo x ano de fabricação. Ele não fica nas pastas do gov.br: as páginas
anuais da SENATRAN apontam para este conjunto no CKAN.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit

import requests

from pipeline.senatran.manifest import MONTHS, USER_AGENT, strip_accents

PACKAGE_ID = "registro-nacional-de-veiculos-automotores-renavam"
API_URL = "https://dados.transportes.gov.br/api/3/action/package_show"
DATASET_URL = f"https://dados.transportes.gov.br/dataset/{PACKAGE_ID}"
MANIFEST_PATH = Path(__file__).resolve().parent.parent / "manifest" / "renavam.json"

# i_frota_por_uf_municipio_marca_e_modelo_ano_outubro_2026.zip
FILE_RE = re.compile(r"^i_frota_por_uf_municipio_marca_e_modelo(?:_ano)?_([a-z]+)_?(\d{4})\.(\w+)$")


class CkanError(RuntimeError):
    pass


def resource_month(url: str) -> tuple[str | None, str]:
    """("2026-10", "i_frota_..._outubro_2026.zip") a partir da URL do recurso."""
    filename = unquote(urlsplit(url).path.rsplit("/", 1)[-1])
    m = FILE_RE.match(strip_accents(filename).lower())
    if not m or m.group(1) not in MONTHS:
        return None, filename
    return f"{m.group(2)}-{MONTHS[m.group(1)]:02d}", filename


def _month_range(first: str, last: str) -> list[str]:
    y, m = map(int, first.split("-"))
    out = []
    while f"{y}-{m:02d}" <= last:
        out.append(f"{y}-{m:02d}")
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return out


def build_manifest(package: dict[str, Any]) -> dict[str, Any]:
    months: dict[str, dict[str, Any]] = {}
    unresolved = []
    for r in package.get("resources", []):
        url = r.get("url") or ""
        month, filename = resource_month(url)
        if month is None:
            unresolved.append({"url": url, "reason": "nome de arquivo não reconhecido"})
            continue
        entry = {
            "url": url,
            "filename": filename,
            "format": filename.rsplit(".", 1)[-1].lower(),
            "size": r.get("size"),
            # O CKAN grava em UTC sem fuso.
            "modified_utc": r.get("last_modified") or r.get("created"),
        }
        old = months.get(month)
        if old is None or (entry["modified_utc"] or "") > (old["modified_utc"] or ""):
            months[month] = entry
    months = dict(sorted(months.items()))
    missing = _month_range(min(months), max(months)) if months else []
    return {
        "package": PACKAGE_ID,
        "dataset_url": DATASET_URL,
        "months": months,
        "missing_months": [m for m in missing if m not in months],
        "unresolved": unresolved,
    }


def fetch_package(session: requests.Session | None = None) -> dict[str, Any]:
    session = session or requests.Session()
    resp = session.get(
        API_URL, params={"id": PACKAGE_ID}, headers={"User-Agent": USER_AGENT}, timeout=120
    )
    resp.raise_for_status()
    data = resp.json()
    if not data.get("success") or "resources" not in data.get("result", {}):
        raise CkanError("resposta inesperada do CKAN (package_show)")
    return data["result"]


def load_manifest(path: Path = MANIFEST_PATH) -> dict[str, Any]:
    if not path.exists():
        return {"months": {}}
    return json.loads(path.read_text(encoding="utf-8"))


def save_manifest(manifest: dict[str, Any], path: Path = MANIFEST_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
