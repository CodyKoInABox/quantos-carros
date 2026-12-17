"""Extração dos arquivos compactados da SENATRAN: .zip (2013) e .rar (2015–2016).

O zip é lido com o ``zipfile`` da biblioteca padrão. O rar precisa de um programa
externo: o ``unar`` (pacote ``unar`` do Debian/Ubuntu) funciona com todos os arquivos
rar da SENATRAN; o 7-Zip do Debian responde "Unsupported Method" neles. Se o ``unar``
não estiver instalado, o erro explica o que instalar.
"""

from __future__ import annotations

import io
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

PLANILHAS = (".xlsx", ".xls", ".csv")


class ArchiveError(RuntimeError):
    pass


def _escolher(nomes: list[str]) -> str:
    candidatos = sorted(n for n in nomes if n.lower().endswith(PLANILHAS) and not n.endswith("/"))
    if len(candidatos) != 1:
        raise ArchiveError(
            f"esperava exatamente uma planilha no arquivo compactado, encontrei {candidatos}"
        )
    return candidatos[0]


def extrair_zip(data: bytes) -> tuple[str, bytes]:
    """Devolve (nome, conteúdo) da única planilha dentro do zip."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            nome = _escolher(z.namelist())
            return nome, z.read(nome)
    except zipfile.BadZipFile as e:
        raise ArchiveError(f"zip inválido: {e}") from e


def ferramenta_rar() -> str | None:
    """Programa disponível para extrair rar (só o unar é conhecido por funcionar)."""
    return shutil.which("unar")


def extrair_rar(path: Path) -> tuple[str, bytes]:
    """Devolve (nome, conteúdo) da única planilha dentro do rar, usando o unar."""
    unar = ferramenta_rar()
    if unar is None:
        raise ArchiveError(
            f"{path.name}: arquivo rar, e o programa 'unar' não está instalado "
            "(instale com: sudo apt-get install unar)"
        )
    with tempfile.TemporaryDirectory() as tmp:
        proc = subprocess.run(
            [unar, "-q", "-f", "-o", tmp, str(path)],
            capture_output=True,
            text=True,
            timeout=120,
            check=False,
        )
        arquivos = [p for p in Path(tmp).rglob("*") if p.is_file()]
        if proc.returncode != 0 or not arquivos:
            detalhe = (proc.stderr or proc.stdout).strip()[:300]
            raise ArchiveError(f"{path.name}: falha ao extrair o rar com unar: {detalhe}")
        nome = _escolher([str(p.relative_to(tmp)) for p in arquivos])
        return nome, (Path(tmp) / nome).read_bytes()
