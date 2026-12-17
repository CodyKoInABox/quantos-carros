"""Leitura do arquivo "frota por município e tipo" (xlsx, xls, csv, zip ou rar)."""

from __future__ import annotations

import csv
import io
import re
import zipfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from .download import UnsupportedFormatError, detect_format
from .manifest import strip_accents

UFS = {
    "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT",
    "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
}  # fmt: skip


class ParseError(ValueError):
    pass


@dataclass
class FrotaRow:
    uf: str
    municipio: str
    total: int
    tipos: dict[str, int]


@dataclass
class FrotaTable:
    tipos: list[str]
    rows: list[FrotaRow]
    total_nacional: int | None
    titulo: str | None = None
    avisos: list[str] = field(default_factory=list)


def _norm_header(value: Any) -> str:
    if value is None:
        return ""
    s = strip_accents(str(value)).upper()
    return re.sub(r"\s+", " ", s).strip()


def _to_int(value: Any, where: str) -> int:
    if value is None or (isinstance(value, str) and not value.strip()):
        raise ParseError(f"{where}: valor vazio")
    if isinstance(value, bool):
        raise ParseError(f"{where}: valor booleano inesperado")
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        if value.is_integer():
            return int(value)
        raise ParseError(f"{where}: valor não inteiro {value!r}")
    s = str(value).strip().replace("\xa0", "")
    s = re.sub(r"[.\s,]", "", s)  # separadores de milhar
    if not re.fullmatch(r"-?\d+", s):
        raise ParseError(f"{where}: valor não numérico {value!r}")
    return int(s)


def read_rows(path: Path) -> list[list[Any]]:
    """Lê a planilha (ou CSV) como lista de linhas. Em xlsx/xls escolhe a aba com o cabeçalho."""
    data = path.read_bytes()
    fmt = detect_format(data)
    if fmt == "xlsx":
        if _zip_has_spreadsheet(data):
            return _read_xlsx(data)
        # .zip de 2013: contém uma planilha .xls
        from .arquivo import ArchiveError, extrair_zip

        try:
            _, interno = extrair_zip(data)
        except ArchiveError as e:
            raise UnsupportedFormatError(f"{path.name}: {e}") from e
        return _read_planilha(interno, path.name)
    if fmt == "rar":
        from .arquivo import ArchiveError, extrair_rar

        try:
            _, interno = extrair_rar(path)
        except ArchiveError as e:
            raise UnsupportedFormatError(str(e)) from e
        return _read_planilha(interno, path.name)
    return _read_planilha(data, path.name)


def _read_planilha(data: bytes, nome: str) -> list[list[Any]]:
    fmt = detect_format(data)
    if fmt == "xlsx" and _zip_has_spreadsheet(data):
        return _read_xlsx(data)
    if fmt == "xls":
        return _read_xls(data)
    if fmt == "csv":
        return _read_csv(data)
    if fmt in ("xlsx", "rar"):
        raise UnsupportedFormatError(f"{nome}: arquivo compactado dentro de outro compactado")
    raise ParseError(f"{nome}: formato não reconhecido ({fmt})")


def _zip_has_spreadsheet(data: bytes) -> bool:
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        return any(n.startswith("xl/") for n in z.namelist())


def _pick_sheet(sheets: list[tuple[str, list[list[Any]]]]) -> list[list[Any]]:
    for _, rows in sheets:
        try:
            find_header(rows)
            return rows
        except ParseError:
            continue
    raise ParseError("nenhuma aba contém o cabeçalho UF/MUNICIPIO/TOTAL")


def _read_xlsx(data: bytes) -> list[list[Any]]:
    import openpyxl

    wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    try:
        sheets = [(ws.title, [list(r) for r in ws.iter_rows(values_only=True)]) for ws in wb]
    finally:
        wb.close()
    return _pick_sheet(sheets)


def _read_xls(data: bytes) -> list[list[Any]]:
    import xlrd

    wb = xlrd.open_workbook(file_contents=data)
    sheets = []
    for ws in wb.sheets():
        rows = []
        for i in range(ws.nrows):
            row = []
            for cell in ws.row(i):
                v = cell.value
                if cell.ctype == xlrd.XL_CELL_EMPTY:
                    v = None
                row.append(v)
            rows.append(row)
        sheets.append((ws.name, rows))
    return _pick_sheet(sheets)


def _read_csv(data: bytes) -> list[list[Any]]:
    for enc in ("utf-8-sig", "latin-1"):
        try:
            text = data.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    sample = text[:4096]
    delim = ";" if sample.count(";") > sample.count(",") else ","
    return [list(r) for r in csv.reader(io.StringIO(text), delimiter=delim)]


def find_header(rows: list[list[Any]]) -> int:
    """Índice da primeira linha de cabeçalho (UF, MUNICIPIO, TOTAL, ...)."""
    for i, row in enumerate(rows[:50]):
        cells = [_norm_header(c) for c in row[:3]]
        if cells == ["UF", "MUNICIPIO", "TOTAL"]:
            return i
    raise ParseError("cabeçalho UF/MUNICIPIO/TOTAL não encontrado nas primeiras 50 linhas")


def _is_header(row: list[Any]) -> bool:
    return [_norm_header(c) for c in row[:3]] == ["UF", "MUNICIPIO", "TOTAL"]


def _find_national_total(rows: list[list[Any]], header: int) -> int | None:
    for row in rows[:header]:
        if len(row) > 2 and row[2] not in (None, ""):
            try:
                return _to_int(row[2], "total nacional")
            except ParseError:
                continue
    return None


def parse_rows(rows: list[list[Any]]) -> FrotaTable:
    header = find_header(rows)
    names = [_norm_header(c) for c in rows[header]]
    while names and not names[-1]:
        names.pop()
    if any(not n for n in names):
        raise ParseError(f"cabeçalho com coluna sem nome: {names}")
    if len(set(names)) != len(names):
        raise ParseError(f"cabeçalho com colunas repetidas: {names}")
    tipos = names[3:]
    if not tipos:
        raise ParseError("cabeçalho sem colunas de tipo de veículo")

    titulo = None
    if header > 0 and rows[0] and isinstance(rows[0][0], str):
        titulo = rows[0][0].strip()
    total_nacional = _find_national_total(rows, header)

    out: list[FrotaRow] = []
    errors: list[str] = []
    for idx in range(header + 1, len(rows)):
        row = list(rows[idx]) + [None] * (len(names) - len(rows[idx]))
        line = idx + 1
        if all(c is None or str(c).strip() == "" for c in row[: len(names)]):
            continue
        if _is_header(row):
            continue  # cabeçalho duplicado
        uf = _norm_header(row[0])
        municipio = str(row[1]).strip() if row[1] is not None else ""
        if uf not in UFS or not municipio:
            errors.append(f"linha {line}: UF/município inválidos ({row[0]!r}, {row[1]!r})")
            continue
        try:
            total = _to_int(row[2], f"linha {line} TOTAL")
            counts = {t: _to_int(row[3 + j], f"linha {line} {t}") for j, t in enumerate(tipos)}
        except ParseError as e:
            errors.append(str(e))
            continue
        soma = sum(counts.values())
        if soma != total:
            errors.append(
                f"linha {line} ({uf} {municipio}): soma dos tipos {soma} != TOTAL {total}"
            )
        out.append(FrotaRow(uf=uf, municipio=municipio, total=total, tipos=counts))

    if errors:
        raise ParseError("erros no arquivo:\n  " + "\n  ".join(errors[:20]))
    if not out:
        raise ParseError("nenhuma linha de dados encontrada")

    soma_total = sum(r.total for r in out)
    if total_nacional is None:
        raise ParseError("total nacional não encontrado acima do cabeçalho")
    if soma_total != total_nacional:
        raise ParseError(
            f"soma dos TOTAL por município {soma_total} != total nacional {total_nacional}"
        )
    return FrotaTable(tipos=tipos, rows=out, total_nacional=total_nacional, titulo=titulo)


def parse_file(path: Path) -> FrotaTable:
    return parse_rows(read_rows(path))
