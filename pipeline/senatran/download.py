"""Download dos arquivos do manifesto, com cache local e detecção de formato."""

from __future__ import annotations

import hashlib
from pathlib import Path

import requests

from .manifest import USER_AGENT

CACHE_DIR = Path(__file__).resolve().parent.parent / "cache"

XLSX_MAGIC = b"PK\x03\x04"
XLS_MAGIC = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"
RAR_MAGIC = b"Rar!\x1a\x07"


class DownloadError(RuntimeError):
    pass


class UnsupportedFormatError(RuntimeError):
    pass


def detect_format(data: bytes) -> str:
    """Detecta o formato pelo conteúdo (a extensão do nome nem sempre é confiável)."""
    head = data[:512]
    if head.startswith(XLSX_MAGIC):
        return "xlsx"  # também vale para .zip; diferenciado pelo chamador se preciso
    if head.startswith(XLS_MAGIC):
        return "xls"
    if head.startswith(RAR_MAGIC):
        return "rar"
    stripped = head.lstrip().lower()
    if stripped.startswith((b"<!doctype html", b"<html")):
        return "html"
    try:
        text = data[:4096].decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            text = data[:4096].decode("latin-1")
        except UnicodeDecodeError:
            return "unknown"
    if "," in text or ";" in text:
        return "csv"
    return "unknown"


def cache_path(month: str, entry: dict, cache_dir: Path = CACHE_DIR) -> Path:
    digest = hashlib.sha1(entry["url"].encode()).hexdigest()[:8]
    return cache_dir / "senatran" / f"{month}_{digest}_{entry['filename']}"


def download(
    month: str,
    entry: dict,
    cache_dir: Path = CACHE_DIR,
    session: requests.Session | None = None,
    force: bool = False,
) -> Path:
    """Baixa o arquivo do mês para o cache (se ainda não estiver lá) e devolve o caminho."""
    path = cache_path(month, entry, cache_dir)
    if path.exists() and not force:
        return path
    session = session or requests.Session()
    resp = session.get(entry["url"], headers={"User-Agent": USER_AGENT}, timeout=120)
    if resp.status_code != 200:
        raise DownloadError(f"{month}: HTTP {resp.status_code} ao baixar {entry['url']}")
    fmt = detect_format(resp.content)
    if fmt == "html":
        raise DownloadError(
            f"{month}: {entry['url']} devolveu HTML em vez do arquivo "
            "(a URL precisa terminar em /@@download/file?)"
        )
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".part")
    tmp.write_bytes(resp.content)
    tmp.replace(path)
    return path
