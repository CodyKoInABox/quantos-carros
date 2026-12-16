"""Download do zip mensal do RENAVAM (~140 MB) e extração do TXT para o cache."""

from __future__ import annotations

import shutil
import zipfile
from pathlib import Path

import requests

from pipeline.senatran.manifest import USER_AGENT

CACHE_DIR = Path(__file__).resolve().parent.parent / "cache" / "renavam"


class DownloadError(RuntimeError):
    pass


def download_zip(
    month: str,
    entry: dict,
    cache_dir: Path = CACHE_DIR,
    session: requests.Session | None = None,
    force: bool = False,
) -> Path:
    """Baixa em streaming para `<cache>/<mês>.zip`; reaproveita o cache se o tamanho bater."""
    path = cache_dir / f"{month}.zip"
    size = entry.get("size")
    if path.exists() and not force and (not size or path.stat().st_size == size):
        return path
    session = session or requests.Session()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".zip.part")
    with session.get(
        entry["url"], headers={"User-Agent": USER_AGENT}, timeout=300, stream=True
    ) as resp:
        if resp.status_code != 200:
            raise DownloadError(f"{month}: HTTP {resp.status_code} ao baixar {entry['url']}")
        with tmp.open("wb") as f:
            for chunk in resp.iter_content(1 << 20):
                f.write(chunk)
    if size and tmp.stat().st_size != size:
        raise DownloadError(
            f"{month}: tamanho {tmp.stat().st_size} diferente do informado no CKAN ({size})"
        )
    if not zipfile.is_zipfile(tmp):
        raise DownloadError(f"{month}: o arquivo baixado não é um zip")
    tmp.replace(path)
    return path


def extract_text(zip_path: Path, force: bool = False) -> Path:
    """Extrai o único .txt/.csv do zip para o lado dele e devolve o caminho."""
    with zipfile.ZipFile(zip_path) as z:
        members = [i for i in z.infolist() if i.filename.lower().endswith((".txt", ".csv"))]
        if len(members) != 1:
            names = [i.filename for i in z.infolist()]
            raise DownloadError(f"{zip_path.name}: esperado 1 arquivo .txt/.csv, achei {names}")
        info = members[0]
        out = zip_path.with_suffix(".txt")
        if out.exists() and not force and out.stat().st_size == info.file_size:
            return out
        tmp = out.with_suffix(".txt.part")
        with z.open(info) as src, tmp.open("wb") as dst:
            shutil.copyfileobj(src, dst, 1 << 20)
        tmp.replace(out)
        return out
