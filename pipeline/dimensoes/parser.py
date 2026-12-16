"""Leitura dos arquivos de dimensão por UF e município (xlsx) e casamento com o código IBGE.

Layout comum: cabeçalho na primeira linha, `UF`, `Município`, uma ou mais colunas de
dimensão e `Qtd. Veículos` na última. A UF vem por extenso ("SAO PAULO") e o município sem
acento, sem código IBGE. A potência passa de 1 milhão de linhas e continua numa segunda aba.

Saída: um Parquet por dimensão em ``pipeline/cache/dimensoes/<mês>/<dimensão>.parquet`` com
``codigo`` (IBGE), as colunas da dimensão e ``qtd``, e um ``.stats.json`` com os totais.
"""

from __future__ import annotations

import csv
import io
import json
import re
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

import duckdb

from pipeline.renavam.parser import SEM_LOCAL, UF_SIGLAS
from pipeline.senatran.ibge import MatchError, ibge_uf, normalize_name
from pipeline.senatran.manifest import strip_accents

CACHE_DIR = Path(__file__).resolve().parent.parent / "cache" / "dimensoes"


class ParseError(RuntimeError):
    pass


@dataclass(frozen=True)
class Layout:
    dimensao: str
    cabecalho: tuple[str, ...]  # colunas do meio, normalizadas
    colunas: tuple[str, ...]  # nomes no Parquet
    tipos: tuple[str, ...]  # "texto" ou "inteiro"


LAYOUTS = {
    "cor": Layout("cor", ("COR VEICULO",), ("cor",), ("texto",)),
    "combustivel": Layout("combustivel", ("COMBUSTIVEL VEICULO",), ("combustivel",), ("texto",)),
    "potencia": Layout("potencia", ("POTENCIA VEICULO",), ("potencia",), ("inteiro",)),
    "ano": Layout(
        "ano",
        ("ANO MODELO", "ANO FABRICACAO CRV"),
        ("ano_modelo", "ano_fabricacao"),
        ("texto", "texto"),
    ),
    "especie": Layout(
        "especie",
        ("TIPO VEICULO", "ESPECIE VEICULO", "EIXOS"),
        ("tipo", "especie", "eixos"),
        ("texto", "texto", "inteiro"),
    ),
    "restricao": Layout("restricao", ("RESTRICAO",), ("restricao",), ("texto",)),
}

# Dimensões em que um veículo pode contar mais de uma vez (várias restrições).
MULTIPLAS = {"restricao"}


def _norm(value: Any) -> str:
    if value is None:
        return ""
    s = strip_accents(str(value)).upper()
    return re.sub(r"\s+", " ", s).strip()


def _qtd(value: Any, where: str) -> int:
    if isinstance(value, bool) or value is None:
        raise ParseError(f"{where}: quantidade inválida {value!r}")
    if isinstance(value, int):
        q = value
    elif isinstance(value, float) and value.is_integer():
        q = int(value)
    elif isinstance(value, str) and re.fullmatch(r"\s*\d+(\.0+)?\s*", value):
        q = int(float(value))
    else:
        raise ParseError(f"{where}: quantidade inválida {value!r}")
    if q < 0:
        raise ParseError(f"{where}: quantidade negativa {q}")
    return q


def _inteiro(value: Any, where: str) -> int:
    if isinstance(value, bool) or value is None:
        raise ParseError(f"{where}: valor inválido {value!r}")
    if isinstance(value, int):
        return value
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, str) and re.fullmatch(r"\s*-?\d+\s*", value):
        return int(value)
    raise ParseError(f"{where}: valor não inteiro {value!r}")


def _texto(value: Any, where: str) -> str:
    if value is None:
        raise ParseError(f"{where}: valor vazio")
    s = re.sub(r"\s+", " ", str(value)).strip()
    if not s:
        raise ParseError(f"{where}: valor vazio")
    return s


def read_rows(data: bytes, layout: Layout, nome: str = "arquivo") -> list[tuple]:
    """Lê todas as abas com o cabeçalho esperado. Devolve (uf, municipio, *dims, qtd)."""
    import openpyxl

    esperado = ("UF", "MUNICIPIO", *layout.cabecalho)
    largura = len(esperado) + 1
    wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    out: list[tuple] = []
    abas = 0
    errors: list[str] = []
    try:
        for ws in wb:
            it = ws.iter_rows(values_only=True)
            header = next(it, None)
            if header is None:
                continue
            cells = tuple(_norm(c) for c in header[:largura])
            if cells[: len(esperado)] != esperado or not cells[-1].startswith("QT"):
                continue
            abas += 1
            for i, row in enumerate(it, start=2):
                row = list(row) + [None] * (largura - len(row))
                if all(c is None or str(c).strip() == "" for c in row[:largura]):
                    continue
                where = f"{nome}/{ws.title} linha {i}"
                try:
                    uf = _texto(row[0], where + " UF")
                    mun = _texto(row[1], where + " município")
                    dims = []
                    for j, tipo in enumerate(layout.tipos):
                        v = row[2 + j]
                        dims.append(_inteiro(v, where) if tipo == "inteiro" else _texto(v, where))
                    q = _qtd(row[largura - 1], where)
                except ParseError as e:
                    errors.append(str(e))
                    continue
                out.append((uf, mun, *dims, q))
    finally:
        wb.close()
    if not abas:
        raise ParseError(f"{nome}: nenhuma aba com o cabeçalho {list(esperado)} + quantidade")
    if errors:
        raise ParseError("erros no arquivo:\n  " + "\n  ".join(errors[:20]))
    if not out:
        raise ParseError(f"{nome}: nenhuma linha de dados")
    return out


def match_locais(
    pares: dict[tuple[str, str], int],
    municipios: list[dict],
    aliases: dict[tuple[str, str], int],
) -> tuple[dict[tuple[str, str], int], dict[str, int], int]:
    """Casa (UF, município) → código. Devolve (casados, sem município, via apelido).

    Falha se algum nome ficar sem código ou se dois nomes caírem no mesmo código.
    """
    index: dict[tuple[str, str], list[int]] = defaultdict(list)
    for m in municipios:
        index[(ibge_uf(m), normalize_name(m["nome"]))].append(int(m["id"]))
    casados: dict[tuple[str, str], int] = {}
    sem: dict[str, int] = {}
    sem_par: list[str] = []
    via_alias = 0
    for (uf, mun), q in sorted(pares.items()):
        sigla = UF_SIGLAS.get(normalize_name(uf))
        nome = normalize_name(mun)
        if sigla is None or nome in SEM_LOCAL:
            rotulo = mun if nome in SEM_LOCAL else uf
            sem[rotulo] = sem.get(rotulo, 0) + q
            continue
        codes = index.get((sigla, nome), [])
        if len(codes) > 1:
            raise MatchError(f"nome ambíguo no IBGE: {sigla} {mun} -> {codes}")
        if codes:
            code = codes[0]
        elif (sigla, nome) in aliases:
            code = aliases[(sigla, nome)]
            via_alias += 1
        else:
            sem_par.append(f"{sigla} {mun}")
            continue
        casados[(uf, mun)] = code
    if sem_par:
        raise MatchError(f"{len(sem_par)} município(s) sem código IBGE: " + "; ".join(sem_par))
    codes = list(casados.values())
    dup = sorted(c for c, n in Counter(codes).items() if n > 1)
    if dup:
        raise MatchError(f"códigos IBGE repetidos após o casamento: {dup}")
    return casados, sem, via_alias


@dataclass
class Stats:
    dimensao: str
    linhas: int = 0
    total: int = 0
    total_municipios: int = 0
    municipios: int = 0
    via_alias: int = 0
    sem_municipio: dict[str, int] = field(default_factory=dict)
    valores: int = 0
    total_por_municipio: dict[str, int] = field(default_factory=dict)

    def to_json(self) -> dict:
        return asdict(self)


def parse(
    path: Path,
    dimensao: str,
    municipios: list[dict],
    aliases: dict[tuple[str, str], int],
    out_parquet: Path,
) -> Stats:
    """Lê o xlsx da dimensão, casa municípios, valida e grava o Parquet e o .stats.json."""
    layout = LAYOUTS[dimensao]
    rows = read_rows(path.read_bytes(), layout, path.name)

    nd = len(layout.colunas)
    chaves = Counter(r[:-1] for r in rows)
    dups = [k for k, n in chaves.items() if n > 1]
    if dups:
        raise ParseError(f"{path.name}: {len(dups)} chave(s) repetida(s), ex.: {dups[:5]}")

    por_local: dict[tuple[str, str], int] = defaultdict(int)
    for r in rows:
        por_local[(r[0], r[1])] += r[-1]
    casados, sem, via_alias = match_locais(por_local, municipios, aliases)
    ibge_ids = {int(m["id"]) for m in municipios}
    faltando = ibge_ids - set(casados.values())
    if faltando:
        raise MatchError(
            f"{path.name}: {len(faltando)} município(s) do IBGE sem linha: {sorted(faltando)[:10]}"
        )

    agg: dict[tuple, int] = defaultdict(int)
    for r in rows:
        code = casados.get((r[0], r[1]))
        if code is None:
            continue
        agg[(code, *r[2 : 2 + nd])] += r[-1]

    stats = Stats(dimensao=dimensao)
    stats.linhas = len(rows)
    stats.total = sum(r[-1] for r in rows)
    stats.total_municipios = sum(agg.values())
    stats.municipios = len(casados)
    stats.via_alias = via_alias
    stats.sem_municipio = dict(sorted(sem.items()))
    stats.valores = len({k[1:] for k in agg})
    tot_mun: dict[str, int] = defaultdict(int)
    for k, q in agg.items():
        tot_mun[str(k[0])] += q
    stats.total_por_municipio = dict(sorted(tot_mun.items()))
    if stats.total_municipios + sum(sem.values()) != stats.total:
        raise ParseError(f"{path.name}: somas dos municípios e sem município não fecham")

    out_parquet.parent.mkdir(parents=True, exist_ok=True)
    cols = ", ".join(
        f"{c} {'integer' if t == 'inteiro' else 'varchar'}"
        for c, t in zip(layout.colunas, layout.tipos, strict=True)
    )
    con = duckdb.connect()
    try:
        con.execute(f"create table d(codigo integer, {cols}, qtd integer)")
        # `executemany` leva vários minutos com centenas de milhares de linhas; via CSV é < 1 s.
        csv_tmp = out_parquet.with_suffix(".csv.part")
        try:
            with csv_tmp.open("w", encoding="utf-8", newline="") as f:
                w = csv.writer(f, lineterminator="\n")
                w.writerows((*k, q) for k, q in sorted(agg.items(), key=lambda kv: kv[0]))
            tipos_csv = {"column0": "INTEGER"}
            for j, t in enumerate(layout.tipos, start=1):
                tipos_csv[f"column{j}"] = "INTEGER" if t == "inteiro" else "VARCHAR"
            tipos_csv[f"column{nd + 1}"] = "INTEGER"
            con.execute(
                "insert into d select * from read_csv(?, header=false, columns=?, "
                f"quote={chr(39)}{chr(34)}{chr(39)}, escape={chr(39)}{chr(34)}{chr(39)})",
                [str(csv_tmp), tipos_csv],
            )
        finally:
            csv_tmp.unlink(missing_ok=True)
        n = con.execute("select count(*) from d").fetchone()[0]
        if n != len(agg):
            raise ParseError(f"{path.name}: gravadas {n} linhas, esperadas {len(agg)}")
        tmp = out_parquet.with_suffix(".parquet.part")
        ordem = ", ".join(["codigo", *layout.colunas])
        con.execute(
            f"copy (select * from d order by {ordem}) to '{tmp}' (format parquet, compression zstd)"
        )
        tmp.replace(out_parquet)
    finally:
        con.close()
    out_parquet.with_suffix(".stats.json").write_text(
        json.dumps(stats.to_json(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return stats


def check_consistency(stats: dict[str, Stats]) -> None:
    """Confere os totais por município entre as dimensões de um mesmo mês.

    Todas as dimensões, exceto restrição, contam cada veículo uma vez: os totais por
    município precisam ser iguais. Na restrição, um veículo pode ter mais de uma restrição,
    então o total de cada município precisa ser maior ou igual ao das outras.
    """
    base_nome = next((d for d in stats if d not in MULTIPLAS), None)
    if base_nome is None:
        return
    base = stats[base_nome].total_por_municipio
    for dim, s in stats.items():
        atual = s.total_por_municipio
        if set(atual) != set(base):
            raise ParseError(f"{dim}: municípios diferentes de {base_nome}")
        if dim in MULTIPLAS:
            ruins = [c for c in base if atual[c] < base[c]]
        else:
            ruins = [c for c in base if atual[c] != base[c]]
        if ruins:
            raise ParseError(
                f"{dim}: total diferente de {base_nome} em {len(ruins)} município(s), "
                f"ex.: {ruins[:5]}"
            )
