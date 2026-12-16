"""CLI do pipeline: python -m pipeline <comando>."""

from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

from pipeline.senatran import ibge, manifest
from pipeline.senatran.download import UnsupportedFormatError, download
from pipeline.senatran.parser import parse_file

OUT_DIR = Path(__file__).resolve().parent / "out"


def cmd_manifest(args: argparse.Namespace) -> int:
    m = manifest.update_manifest(manifest.Client(), fetch_metadata=not args.no_metadata)
    months = m["months"]
    supported = sum(1 for e in months.values() if e["supported"])
    print(f"Manifesto salvo em {manifest.MANIFEST_PATH}")
    print(
        f"Meses resolvidos: {len(months)} ({min(months)} a {max(months)}), "
        f"{supported} em formato suportado (xlsx/xls/csv)"
    )
    print(f"Meses faltando no intervalo: {m['missing_months'] or 'nenhum'}")
    print(f"Arquivos não resolvidos: {len(m['unresolved'])}")
    for u in m["unresolved"]:
        print(f"  {u['filename']}: {u['reason']}")
    return 0


def cmd_senatran(args: argparse.Namespace) -> int:
    m = manifest.load_manifest()
    months = m["months"]
    if not months:
        print("Manifesto vazio; rode: python -m pipeline manifest", file=sys.stderr)
        return 1
    month = max(months) if args.month == "latest" else args.month
    if month not in months:
        print(f"Mês {month} não está no manifesto", file=sys.stderr)
        return 1
    entry = months[month]
    path = download(month, entry, force=args.force)
    table = parse_file(path)
    municipios = ibge.fetch_ibge_municipios(force=args.force)
    aliases = ibge.load_aliases()
    result = ibge.match_municipios(table, municipios, aliases)

    out = Path(args.out) if args.out else OUT_DIR / f"frota_{month}.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["codigo_ibge", "uf", "municipio_senatran", "total", *table.tipos])
        for code, row in result.rows:
            w.writerow(
                [code, row.uf, row.municipio, row.total, *[row.tipos[t] for t in table.tipos]]
            )

    ibge_ids = {int(x["id"]) for x in municipios}
    nao_inf = sum(result.nao_informado.values())
    print(f"Mês: {month} ({entry['filename']}, {entry['format']})")
    print(f"Linhas de dados: {len(table.rows)}; total nacional: {table.total_nacional}")
    print(
        f"Municípios casados com código IBGE: {len(result.rows)} "
        f"({result.via_alias} via tabela de apelidos)"
    )
    print("Sem código IBGE: 0")
    print(
        f"'MUNICIPIO NAO INFORMADO' descartado: {result.nao_informado or 'nenhum'} "
        f"({nao_inf} veículos)"
    )
    faltando = ibge_ids - {c for c, _ in result.rows}
    print(f"Municípios do IBGE ({len(ibge_ids)}) sem linha na SENATRAN: {len(faltando)}")
    print(f"Saída: {out}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m pipeline")
    sub = parser.add_subparsers(dest="command", required=True)

    p_manifest = sub.add_parser("manifest", help="atualiza pipeline/manifest/senatran.json")
    p_manifest.add_argument(
        "--no-metadata", action="store_true", help="não busca data de modificação dos arquivos"
    )
    p_manifest.set_defaults(func=cmd_manifest)

    p_sen = sub.add_parser("senatran", help="baixa, lê e casa um mês da frota por município")
    p_sen.add_argument("--month", default="latest", help="YYYY-MM ou 'latest' (padrão)")
    p_sen.add_argument("--out", help="arquivo CSV de saída")
    p_sen.add_argument("--force", action="store_true", help="ignora o cache de downloads")
    p_sen.set_defaults(func=cmd_senatran)

    args = parser.parse_args(argv)
    try:
        return args.func(args)
    except (UnsupportedFormatError, ibge.MatchError) as e:
        print(f"Erro: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
