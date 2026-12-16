"""Lê o TXT do RENAVAM com DuckDB e casa os municípios com o código IBGE.

O TXT de outubro/2026 tem 1,2 GB e 22,9 milhões de linhas:
`UF;Município;Marca Modelo;Ano Fabricação Veículo CRV;Qtd. Veículos`, UTF-8, separador `;`.
UF e município vêm por extenso e sem acento ("SAO PAULO"); a quantidade vem como texto (" 1.0").
"""

from __future__ import annotations

import json
from collections import defaultdict
from dataclasses import asdict, dataclass, field
from pathlib import Path

import duckdb

from pipeline.senatran.ibge import MatchError, ibge_uf, normalize_name

UF_SIGLAS = {
    "ACRE": "AC", "ALAGOAS": "AL", "AMAPA": "AP", "AMAZONAS": "AM", "BAHIA": "BA",
    "CEARA": "CE", "DISTRITO FEDERAL": "DF", "ESPIRITO SANTO": "ES", "GOIAS": "GO",
    "MARANHAO": "MA", "MATO GROSSO": "MT", "MATO GROSSO DO SUL": "MS", "MINAS GERAIS": "MG",
    "PARA": "PA", "PARAIBA": "PB", "PARANA": "PR", "PERNAMBUCO": "PE", "PIAUI": "PI",
    "RIO DE JANEIRO": "RJ", "RIO GRANDE DO NORTE": "RN", "RIO GRANDE DO SUL": "RS",
    "RONDONIA": "RO", "RORAIMA": "RR", "SANTA CATARINA": "SC", "SAO PAULO": "SP",
    "SERGIPE": "SE", "TOCANTINS": "TO",
}  # fmt: skip

# Valores que não são município (aparecem como UF e/ou município).
SEM_LOCAL = {"SEM INFORMACAO", "NAO IDENTIFICADO", "NAO SE APLICA", "MUNICIPIO NAO INFORMADO"}

COLUNAS = ["UF", "Município", "Marca Modelo", "Ano Fabricação Veículo CRV", "Qtd. Veículos"]


class ParseError(RuntimeError):
    pass


@dataclass
class Stats:
    linhas: int = 0
    total: int = 0
    total_municipios: int = 0
    municipios: int = 0
    via_alias: int = 0
    sem_municipio: dict[str, int] = field(default_factory=dict)
    ano_sem_informacao: int = 0
    marca_modelo_sem_informacao: int = 0
    marcas_modelos: int = 0

    def to_json(self) -> dict:
        return asdict(self)


def check_header(path: Path) -> None:
    with path.open("rb") as f:
        head = f.read(1 << 16)
    try:
        text = head.decode("utf-8-sig")
    except UnicodeDecodeError as e:
        raise ParseError(f"{path.name}: esperado UTF-8 ({e})") from e
    first = text.splitlines()[0].strip() if text else ""
    if first.split(";") != COLUNAS:
        raise ParseError(f"{path.name}: cabeçalho inesperado: {first!r}")


def load_raw(con: duckdb.DuckDBPyConnection, path: Path) -> None:
    """Cria a tabela `raw(uf, municipio, marca_modelo, ano_txt, qtd)`."""
    check_header(path)
    con.execute(
        """
        create or replace table raw as
        select trim(uf) as uf, trim(municipio) as municipio, trim(marca_modelo) as marca_modelo,
               trim(ano) as ano_txt, cast(trim(qtd) as double) as qtd_d
        from read_csv(?, delim=';', header=true, quote='', escape='', all_varchar=true,
                      names=['uf','municipio','marca_modelo','ano','qtd'],
                      strict_mode=false, null_padding=false)
        """,
        [str(path)],
    )
    bad = con.execute(
        "select count(*) from raw where qtd_d is null or qtd_d <> floor(qtd_d) or qtd_d < 0"
    ).fetchone()[0]
    if bad:
        raise ParseError(f"{bad} linha(s) com quantidade inválida")


def match_locais(
    con: duckdb.DuckDBPyConnection,
    municipios: list[dict],
    aliases: dict[tuple[str, str], int],
) -> Stats:
    """Casa (UF, município) com o código IBGE e cria `casado(codigo, uf, municipio)`."""
    index: dict[tuple[str, str], list[int]] = defaultdict(list)
    for m in municipios:
        index[(ibge_uf(m), normalize_name(m["nome"]))].append(int(m["id"]))

    stats = Stats()
    pares = con.execute(
        "select uf, municipio, sum(qtd_d)::bigint from raw group by 1, 2 order by 1, 2"
    ).fetchall()
    casados: list[tuple[int, str, str]] = []
    sem_par: list[str] = []
    for uf, mun, q in pares:
        sigla = UF_SIGLAS.get(normalize_name(uf))
        nome = normalize_name(mun)
        if sigla is None or nome in SEM_LOCAL:
            rotulo = mun if nome in SEM_LOCAL else uf
            stats.sem_municipio[rotulo] = stats.sem_municipio.get(rotulo, 0) + q
            continue
        codes = index.get((sigla, nome), [])
        if len(codes) > 1:
            raise MatchError(f"nome ambíguo no IBGE: {sigla} {mun} -> {codes}")
        if codes:
            code = codes[0]
        elif (sigla, nome) in aliases:
            code = aliases[(sigla, nome)]
            stats.via_alias += 1
        else:
            sem_par.append(f"{sigla} {mun}")
            continue
        casados.append((code, uf, mun))
    if sem_par:
        raise MatchError(f"{len(sem_par)} município(s) sem código IBGE: " + "; ".join(sem_par))
    codes = [c for c, _, _ in casados]
    if len(codes) != len(set(codes)):
        dup = sorted({c for c in codes if codes.count(c) > 1})
        raise MatchError(f"códigos IBGE repetidos: {dup}")
    con.execute("create or replace table casado(codigo integer, uf varchar, municipio varchar)")
    con.executemany("insert into casado values (?, ?, ?)", casados)
    stats.municipios = len(casados)
    return stats


def build_frota(con: duckdb.DuckDBPyConnection, stats: Stats) -> None:
    """Cria `frota(codigo, marca_modelo, ano, qtd)`, só com municípios casados."""
    con.execute(
        """
        create or replace table frota as
        select c.codigo, r.marca_modelo, try_cast(r.ano_txt as smallint) as ano,
               sum(r.qtd_d)::integer as qtd
        from raw r join casado c using (uf, municipio)
        group by all
        """
    )
    stats.linhas = con.execute("select count(*) from raw").fetchone()[0]
    stats.total = int(con.execute("select sum(qtd_d) from raw").fetchone()[0] or 0)
    stats.total_municipios, stats.ano_sem_informacao, stats.marcas_modelos = con.execute(
        """select coalesce(sum(qtd), 0), coalesce(sum(qtd) filter (where ano is null), 0),
                  count(distinct marca_modelo) from frota"""
    ).fetchone()
    stats.marca_modelo_sem_informacao = con.execute(
        "select coalesce(sum(qtd), 0) from frota where marca_modelo ilike 'sem informa%'"
    ).fetchone()[0]
    soma_sem = sum(stats.sem_municipio.values())
    if stats.total_municipios + soma_sem != stats.total:
        raise ParseError(
            f"soma dos municípios ({stats.total_municipios}) + sem município ({soma_sem}) "
            f"diferente do total ({stats.total})"
        )


def parse(
    txt_path: Path,
    municipios: list[dict],
    aliases: dict[tuple[str, str], int],
    out_parquet: Path,
) -> Stats:
    """Lê o TXT, casa municípios, valida e grava `codigo, marca_modelo, ano, qtd` em Parquet."""
    out_parquet.parent.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect()
    try:
        load_raw(con, txt_path)
        stats = match_locais(con, municipios, aliases)
        build_frota(con, stats)
        tmp = out_parquet.with_suffix(".parquet.part")
        con.execute(
            f"copy (select * from frota order by codigo, marca_modelo, ano) to '{tmp}' "
            "(format parquet, compression zstd)"
        )
        tmp.replace(out_parquet)
    finally:
        con.close()
    out_parquet.with_suffix(".stats.json").write_text(
        json.dumps(stats.to_json(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return stats
