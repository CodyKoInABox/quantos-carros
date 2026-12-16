"""Malha municipal do IBGE (API v4), simplificada com o mapshaper."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import requests

from pipeline.senatran.manifest import USER_AGENT

PIPELINE_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = PIPELINE_DIR.parent
CACHE_DIR = PIPELINE_DIR / "cache" / "ibge"

MALHA_QUALIDADE = "maxima"
MALHA_URL = (
    "https://servicodados.ibge.gov.br/api/v4/malhas/paises/BR"
    f"?intrarregiao=municipio&qualidade={MALHA_QUALIDADE}&formato=application/json"
)
MAPSHAPER_VERSION = "0.8.23"
SIMPLIFY_PERCENT = "3%"
QUANTIZATION = 100000
EXPECTED_MUNICIPIOS = 5571


class MalhaError(RuntimeError):
    pass


def fetch_malha(cache_dir: Path = CACHE_DIR, force: bool = False) -> Path:
    path = cache_dir / f"malha_v4_{MALHA_QUALIDADE}.topo.json"
    if path.exists() and not force:
        return path
    resp = requests.get(MALHA_URL, headers={"User-Agent": USER_AGENT}, timeout=300)
    resp.raise_for_status()
    data = resp.json()
    if data.get("type") != "Topology":
        raise MalhaError("a API de malhas do IBGE não devolveu um TopoJSON")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(resp.content)
    return path


def _mapshaper_bin() -> Path:
    local = REPO_DIR / "node_modules" / ".bin" / "mapshaper"
    if local.exists():
        return local
    found = shutil.which("mapshaper")
    if found:
        return Path(found)
    raise MalhaError("mapshaper não encontrado; rode `npm ci` na raiz do repositório")


def check_mapshaper_version() -> None:
    out = subprocess.run(
        [str(_mapshaper_bin()), "--version"], capture_output=True, text=True, check=True
    ).stdout.strip()
    if out != MAPSHAPER_VERSION:
        raise MalhaError(f"mapshaper {out} instalado; esperado {MAPSHAPER_VERSION} (npm ci)")


def simplify_malha(src: Path, dst: Path, work_dir: Path = CACHE_DIR) -> list[str]:
    """Simplifica a malha e grava um TopoJSON com o objeto `municipios`, id = código IBGE.

    Devolve a lista ordenada de códigos presentes na malha.
    """
    check_mapshaper_version()
    work_dir.mkdir(parents=True, exist_ok=True)
    tmp = work_dir / "malha_simplificada.topo.json"
    cmd = [
        str(_mapshaper_bin()),
        "-i",
        str(src),
        "-simplify",
        "visvalingam",
        "weighted",
        SIMPLIFY_PERCENT,
        "keep-shapes",
        "-rename-layers",
        "municipios",
        "-each",
        "id=codarea",
        "-filter-fields",
        "id",
        "-o",
        "format=topojson",
        f"quantization={QUANTIZATION}",
        str(tmp),
    ]
    subprocess.run(cmd, check=True, capture_output=True, text=True)
    topo = json.loads(tmp.read_text(encoding="utf-8"))
    codes = normalize_topology(topo)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(dump_topology(topo), encoding="utf-8")
    return codes


def normalize_topology(topo: dict) -> list[str]:
    """Move `properties.id` para o `id` da geometria e valida os códigos."""
    if topo.get("type") != "Topology" or "municipios" not in topo.get("objects", {}):
        raise MalhaError("TopoJSON simplificado sem o objeto 'municipios'")
    geoms = topo["objects"]["municipios"]["geometries"]
    codes = []
    for g in geoms:
        props = g.pop("properties", None) or {}
        code = g.get("id") or props.get("id")
        code = str(code) if code is not None else ""
        if len(code) != 7 or not code.isdigit():
            raise MalhaError(f"geometria com código inválido: {code!r}")
        g["id"] = code
        codes.append(code)
    if len(set(codes)) != len(codes):
        raise MalhaError("códigos repetidos na malha")
    if len(codes) != EXPECTED_MUNICIPIOS:
        raise MalhaError(f"malha com {len(codes)} municípios; esperado {EXPECTED_MUNICIPIOS}")
    geoms.sort(key=lambda g: g["id"])
    return sorted(codes)


def dump_topology(topo: dict) -> str:
    return json.dumps(topo, ensure_ascii=False, separators=(",", ":")) + "\n"


def topology_codes(path: Path) -> list[str]:
    topo = json.loads(path.read_text(encoding="utf-8"))
    return sorted(str(g["id"]) for g in topo["objects"]["municipios"]["geometries"])
