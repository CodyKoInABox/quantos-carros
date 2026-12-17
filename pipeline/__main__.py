"""CLI do pipeline: python -m pipeline <comando>."""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

from pipeline import build, historico
from pipeline.dimensoes import manifest as dim_manifest
from pipeline.dimensoes import parser as dim_parser
from pipeline.dimensoes import site as dim_site
from pipeline.fotos import build as fotos_build
from pipeline.fotos import commons as fotos_commons
from pipeline.ibge import malha, populacao
from pipeline.renavam import ckan as renavam_ckan
from pipeline.renavam import download as renavam_download
from pipeline.renavam import parser as renavam_parser
from pipeline.renavam import site as renavam_site
from pipeline.senatran import download as download_mod
from pipeline.senatran import ibge, manifest
from pipeline.senatran import parser as parser_mod
from pipeline.senatran.download import DownloadError, UnsupportedFormatError, download
from pipeline.senatran.parser import parse_file

OUT_DIR = Path(__file__).resolve().parent / "out"
NOMES_REGIOES = {
    "norte": "Norte",
    "nordeste": "Nordeste",
    "sudeste": "Sudeste",
    "sul": "Sul",
    "centro-oeste": "Centro-Oeste",
}

REPO_DIR = Path(__file__).resolve().parent.parent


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
    result = ibge.match_municipios(table, municipios, aliases, ibge.load_distritos())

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


def cmd_build(args: argparse.Namespace) -> int:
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

    # SENATRAN
    path = download(month, entry, force=args.force)
    table = parse_file(path)
    localidades = ibge.fetch_ibge_municipios(force=args.force)
    matched = ibge.match_municipios(table, localidades, ibge.load_aliases(), ibge.load_distritos())

    # IBGE: população, nomes, malha
    pop, ano_pop = populacao.parse_populacao(populacao.fetch_populacao_raw(force=args.force))
    malha_src = malha.fetch_malha(force=args.force)

    out_dir = Path(args.out_dir) if args.out_dir else build.PUBLIC_DATA_DIR
    topo_path = out_dir / "municipios.topo.json"
    codigos_malha = malha.simplify_malha(malha_src, topo_path)

    municipios = build.build_municipios(localidades, pop)
    frota = build.build_frota(month, table.tipos, matched.rows)
    build.validate(codigos_malha, municipios, frota)
    meta = build.build_meta(
        month, entry, ano_pop, table.tipos, matched.nao_informado, table.total_nacional
    )

    build.write_json(out_dir / "municipios.json", municipios)
    build.write_json(out_dir / "frota" / f"{month}.json", frota)
    build.write_json(out_dir / "meta.json", meta)

    # Remove arquivos de frota de outros meses, para o diretório refletir o mês gerado.
    for old in sorted((out_dir / "frota").glob("*.json")):
        if old.name != f"{month}.json":
            old.unlink()

    print(f"Mês de referência: {month} ({entry['filename']})")
    print(
        f"Municípios: malha {len(codigos_malha)}, nomes {len(municipios)}, frota "
        f"{len(frota['municipios'])}; população {ano_pop}"
    )
    print(f"'MUNICIPIO NAO INFORMADO' fora do mapa: {matched.nao_informado or 'nenhum'}")
    print("Arquivos (bytes brutos / gzip):")
    files = [
        topo_path,
        out_dir / "municipios.json",
        out_dir / "frota" / f"{month}.json",
        out_dir / "meta.json",
    ]
    for f in files:
        raw, gz = build.file_sizes(f)
        print(f"  {f.relative_to(REPO_DIR) if f.is_relative_to(REPO_DIR) else f}: {raw} / {gz}")
    return 0


def cmd_renavam_manifest(args: argparse.Namespace) -> int:
    m = renavam_ckan.build_manifest(renavam_ckan.fetch_package())
    renavam_ckan.save_manifest(m)
    months = m["months"]
    print(f"Manifesto salvo em {renavam_ckan.MANIFEST_PATH}")
    print(f"Meses: {len(months)} ({min(months)} a {max(months)})")
    print(f"Meses faltando no intervalo: {m['missing_months'] or 'nenhum'}")
    print(f"Recursos não reconhecidos: {len(m['unresolved'])}")
    return 0


def cmd_renavam(args: argparse.Namespace) -> int:
    months = renavam_ckan.load_manifest()["months"]
    if not months:
        print("Manifesto vazio; rode: python -m pipeline renavam-manifest", file=sys.stderr)
        return 1
    month = max(months) if args.month == "latest" else args.month
    if month not in months:
        print(f"Mês {month} não está no manifesto", file=sys.stderr)
        return 1
    entry = months[month]
    if entry["format"] != "zip":
        print(f"Mês {month}: formato {entry['format']} não suportado", file=sys.stderr)
        return 1
    zip_path = renavam_download.download_zip(month, entry, force=args.force)
    txt = renavam_download.extract_text(zip_path, force=args.force)
    out = renavam_download.CACHE_DIR / f"{month}.parquet"
    stats = renavam_parser.parse(txt, ibge.fetch_ibge_municipios(), ibge.load_aliases(), out)
    print(f"Mês: {month} ({entry['filename']})")
    print(f"Linhas: {stats.linhas}; total: {stats.total}")
    print(f"Municípios casados: {stats.municipios} ({stats.via_alias} via apelido)")
    print(f"Sem município: {stats.sem_municipio}")
    print(f"Ano de fabricação sem informação: {stats.ano_sem_informacao}")
    print(f"Marca/modelo 'Sem Informação': {stats.marca_modelo_sem_informacao}")
    print(f"Marcas/modelos distintos: {stats.marcas_modelos}")
    print(f"Saída: {out}")
    return 0


def cmd_marca_modelo(args: argparse.Namespace) -> int:
    months = renavam_ckan.load_manifest()["months"]
    month = max(months) if args.month == "latest" else args.month
    parquet = renavam_download.CACHE_DIR / f"{month}.parquet"
    if not parquet.exists():
        print(f"Falta {parquet}; rode: python -m pipeline renavam --month {month}", file=sys.stderr)
        return 1
    stats = json.loads(parquet.with_suffix(".stats.json").read_text(encoding="utf-8"))
    data_dir = Path(args.data_dir) if args.data_dir else build.PUBLIC_DATA_DIR
    municipios = json.loads((data_dir / "municipios.json").read_text(encoding="utf-8"))
    frota_tipo = json.loads((data_dir / "frota" / f"{month}.json").read_text(encoding="utf-8"))
    i_total = frota_tipo["colunas"].index("TOTAL")
    total_tipo = sum(v[i_total] for v in frota_tipo["municipios"].values())

    arquivos = renavam_site.build(parquet, municipios, month)
    renavam_site.validate(arquivos, stats)
    arquivos["indice.json"]["fonte"] = renavam_site.fonte(months[month], stats, total_tipo)

    out = data_dir / "mm"
    for old in sorted(out.rglob("*.json")) if out.exists() else []:
        old.unlink()
    tamanhos: dict[str, list[int]] = {}
    for rel, conteudo in sorted(arquivos.items()):
        path = out / rel
        build.write_json(path, conteudo)
        raw, gz = build.file_sizes(path)
        grupo = rel.split("/")[0] if "/" in rel else rel
        t = tamanhos.setdefault(grupo, [0, 0, 0, 0])
        t[0] += 1
        t[1] += raw
        t[2] += gz
        t[3] = max(t[3], gz)
    print(f"Mês: {month}; total nos municípios: {stats['total_municipios']}")
    print(f"Diferença para a frota por tipo: {total_tipo - stats['total_municipios']}")
    print("Arquivos em public/data/mm (quantidade, bytes, gzip, maior gzip):")
    for grupo, (n, raw, gz, maior) in tamanhos.items():
        print(f"  {grupo}: {n} arquivo(s), {raw} B, {gz} B gzip, maior {maior} B gzip")
    return 0


def cmd_dimensoes_manifest(args: argparse.Namespace) -> int:
    m = dim_manifest.update_manifest(manifest.Client(), fetch_metadata=not args.no_metadata)
    months = m["months"]
    print(f"Manifesto salvo em {dim_manifest.MANIFEST_PATH}")
    print(f"Meses: {len(months)} ({min(months)} a {max(months)})")
    for mes, info in months.items():
        if info["faltando"]:
            print(f"  {mes}: faltando {', '.join(info['faltando'])}")
    print(f"Arquivos não resolvidos: {len(m['unresolved'])}")
    for u in m["unresolved"]:
        print(f"  {u['filename']}: {u['reason']}")
    return 0


def cmd_dimensoes(args: argparse.Namespace) -> int:
    months = dim_manifest.load_manifest()["months"]
    if not months:
        print("Manifesto vazio; rode: python -m pipeline dimensoes-manifest", file=sys.stderr)
        return 1
    month = max(months) if args.month == "latest" else args.month
    if month not in months:
        print(f"Mês {month} não está no manifesto", file=sys.stderr)
        return 1
    dims = months[month]["dimensoes"]
    faltando = months[month]["faltando"]
    if faltando:
        print(f"Mês {month}: faltam as dimensões {', '.join(faltando)}", file=sys.stderr)
        return 1
    municipios = ibge.fetch_ibge_municipios(force=args.force)
    aliases = ibge.load_aliases()
    stats: dict[str, dim_parser.Stats] = {}
    for dim in dim_manifest.DIMENSOES:
        entry = dims[dim]
        if entry["format"] != "xlsx":
            print(f"{month}/{dim}: formato {entry['format']} não suportado", file=sys.stderr)
            return 1
        path = download(month, entry, force=args.force)
        out = dim_parser.CACHE_DIR / month / f"{dim}.parquet"
        s = dim_parser.parse(path, dim, municipios, aliases, out)
        stats[dim] = s
        print(
            f"{dim}: {entry['filename']}; linhas {s.linhas}; total {s.total}; "
            f"nos municípios {s.total_municipios}; municípios {s.municipios} "
            f"({s.via_alias} via apelido); sem município {sum(s.sem_municipio.values())}; "
            f"valores {s.valores}"
        )
    dim_parser.check_consistency(stats)
    print(
        f"Totais por município consistentes entre as dimensões. Saída: {dim_parser.CACHE_DIR / month}"
    )
    return 0


def cmd_build_dim(args: argparse.Namespace) -> int:
    manifesto = dim_manifest.load_manifest()
    months = manifesto["months"]
    if not months:
        print("Manifesto vazio; rode: python -m pipeline dimensoes-manifest", file=sys.stderr)
        return 1
    month = max(months) if args.month == "latest" else args.month
    if month not in months:
        print(f"Mês {month} não está no manifesto das dimensões", file=sys.stderr)
        return 1
    data_dir = Path(args.data_dir) if args.data_dir else build.PUBLIC_DATA_DIR
    municipios = json.loads((data_dir / "municipios.json").read_text(encoding="utf-8"))
    cache = dim_parser.CACHE_DIR / month

    arquivos = dim_site.build(cache, municipios, month, months[month])
    dim_site.validate(arquivos, municipios)

    out = data_dir / "dim"
    for old in sorted(out.rglob("*.json")) if out.exists() else []:
        old.unlink()
    tamanhos: dict[str, list[int]] = {}
    for rel, conteudo in sorted(arquivos.items()):
        path = out / rel
        build.write_json(path, conteudo)
        raw, gz = build.file_sizes(path)
        grupo = rel.split("/")[0] if "/" in rel else rel
        t = tamanhos.setdefault(grupo, [0, 0, 0, 0])
        t[0] += 1
        t[1] += raw
        t[2] += gz
        t[3] = max(t[3], gz)
    meta = arquivos["meta.json"]
    print(f"Mês: {month}")
    for fonte, f in meta["fontes"].items():
        print(
            f"  {fonte}: nos municípios {f['total_municipios']}; sem município {f['sem_municipio']}"
        )
    for d, info in meta["dimensoes"].items():
        if "categorias" in info:
            print(f"  {d}: {len(info['categorias'])} categorias")
        else:
            print(f"  {d}: anos {info['ano_min']} a {info['ano_max']}")
    print("Arquivos em public/data/dim (quantidade, bytes, gzip, maior gzip):")
    total = 0
    for grupo, (n, raw, gz, maior) in tamanhos.items():
        total += gz
        print(f"  {grupo}: {n} arquivo(s), {raw} B, {gz} B gzip, maior {maior} B gzip")
    print(f"  total: {total} B gzip")
    return 0


def cmd_build_historico(args: argparse.Namespace) -> int:
    m = manifest.load_manifest()
    months = m["months"]
    if not months:
        print("Manifesto vazio; rode: python -m pipeline manifest", file=sys.stderr)
        return 1
    data_dir = Path(args.data_dir) if args.data_dir else build.PUBLIC_DATA_DIR
    municipios = json.loads((data_dir / "municipios.json").read_text(encoding="utf-8"))
    uf_por_codigo = {int(c): v["uf"] for c, v in municipios.items()}

    localidades = ibge.fetch_ibge_municipios(force=args.force)
    aliases = ibge.load_aliases()
    distritos = ibge.load_distritos()

    alvos = historico.recortes_alvo(list(months))
    serie: historico.Serie | None = None
    recortes_meta: list[dict] = []
    pulados: list[dict] = []
    for mes, tipos_recorte in alvos:
        entry = months[mes]
        path = None
        erros_download = []
        for url in [entry["url"], *entry.get("alternatives", [])]:
            try:
                path = download(mes, dict(entry, url=url), force=args.force)
                break
            except download_mod.DownloadError as e:
                erros_download.append(str(e))
        if path is None:
            pulados.append({"mes": mes, "motivo": "; ".join(erros_download)})
            continue
        try:
            table = parse_file(path)
        except UnsupportedFormatError as e:
            pulados.append({"mes": mes, "motivo": str(e)})
            continue
        matched = ibge.match_municipios(table, localidades, aliases, distritos)
        if serie is None:
            serie = historico.Serie(table.tipos, sorted(uf_por_codigo))
        elif table.tipos != serie.tipos:
            raise historico.HistoricoError(
                f"{mes}: tipos de veículo diferentes dos outros recortes: {table.tipos}"
            )
        linhas = {
            code: [row.total, *[row.tipos[t] for t in table.tipos]] for code, row in matched.rows
        }
        serie.adicionar(mes, linhas)
        nao_inf = sum(matched.nao_informado.values())
        soma = sum(v[0] for v in linhas.values())
        if table.total_nacional is not None and soma + nao_inf != table.total_nacional:
            raise historico.HistoricoError(
                f"{mes}: soma dos municípios {soma} + não informado {nao_inf} "
                f"!= total nacional {table.total_nacional}"
            )
        recortes_meta.append(
            {
                "mes": mes,
                "tipos": tipos_recorte,
                "arquivo": entry["filename"],
                "url": entry["url"],
                "modificado_em": entry.get("modified"),
                "municipios": len(linhas),
                "total_publicado": table.total_nacional,
                "total_municipios": soma,
                "municipio_nao_informado": {
                    "por_uf": dict(sorted(matched.nao_informado.items())),
                    "total": nao_inf,
                },
                "distritos_somados": matched.distritos,
            }
        )
        print(
            f"{mes}: {len(linhas)} municípios, total {soma} "
            f"(+{nao_inf} sem município informado), {', '.join(tipos_recorte)}"
        )

    if serie is None:
        raise historico.HistoricoError("nenhum recorte pôde ser lido")
    for p in pulados:
        print(f"{p['mes']}: pulado ({p['motivo']})", file=sys.stderr)

    nacional = historico.build_nacional(serie, uf_por_codigo)
    faltando = historico.ausentes(serie)
    meta = {
        "meses": serie.meses,
        "recortes": recortes_meta,
        "pulados": pulados,
        "tipos": [
            {
                "coluna": c,
                "rotulo": build.ROTULOS_TIPOS[c],
                "arquivo": (
                    f"tipo/{historico.slug_tipo(c)}.json" if c in historico.TIPOS_MAPA else None
                ),
            }
            for c in serie.colunas
        ],
        "tipos_cidade": [c for c in historico.TIPOS_CIDADE if c in serie.colunas],
        "codificacao": (
            "Nos arquivos tipo/ e uf/, cada série municipal vem como diferenças em relação "
            "ao recorte anterior (o primeiro valor é o próprio valor). Some acumulando para "
            "obter os valores; null indica município que ainda não existia."
        ),
        "regioes": {k: NOMES_REGIOES[k] for k in historico.REGIOES.values()},
        "municipios_ausentes": faltando,
        "fontes": {
            "senatran": {
                "fonte": "SENATRAN - Frota de veículos por município e tipo",
                "pagina": manifest.SITE_BASE,
            },
            "nomes": {
                "fonte": "IBGE - API de localidades, municípios",
                "url": ibge.IBGE_MUNICIPIOS_URL,
            },
        },
        "observacoes": [
            "Cada recorte é a frota registrada no mês indicado, como publicada pela SENATRAN.",
            "Os totais são a soma dos municípios; veículos sem município informado ficam de fora.",
            "null indica município que ainda não existia no recorte (Boa Esperança do Norte/MT).",
            "Distritos listados como município (Ibitiúva/SP) foram somados ao município.",
        ],
    }

    out = data_dir / "historico"
    for old in sorted(out.rglob("*.json")) if out.exists() else []:
        old.unlink()
    build.write_json(out / "meta.json", meta)
    build.write_json(out / "nacional.json", nacional)
    for col in historico.TIPOS_MAPA:
        j = serie.colunas.index(col)
        build.write_json(
            out / "tipo" / f"{historico.slug_tipo(col)}.json", historico.build_tipo(serie, j)
        )
    ufs = sorted(set(uf_por_codigo.values()))
    for uf in ufs:
        build.write_json(out / "uf" / f"{uf}.json", historico.build_uf(serie, uf, uf_por_codigo))
    historico.validate(out, serie, nacional, ufs)

    print(f"Recortes: {len(serie.meses)} ({serie.meses[0]} a {serie.meses[-1]})")
    print("Arquivos em public/data/historico (bytes / gzip):")
    grupos: dict[str, list[int]] = {}
    for f in sorted(out.rglob("*.json")):
        raw, gz = build.file_sizes(f)
        rel = f.relative_to(out)
        g = rel.parts[0] if len(rel.parts) > 1 else rel.name
        t = grupos.setdefault(g, [0, 0, 0, 0])
        t[0] += 1
        t[1] += raw
        t[2] += gz
        t[3] = max(t[3], gz)
    total = 0
    for g, (n, raw, gz, maior) in grupos.items():
        total += gz
        print(f"  {g}: {n} arquivo(s), {raw} B, {gz} B gzip, maior {maior} B gzip")
    print(f"  total: {total} B gzip")
    return 0


def cmd_fotos(args: argparse.Namespace) -> int:
    dados = fotos_build.gerar()
    print(
        f"Fotos: {dados['modelosComFoto']} modelos, "
        f"{dados['coberturaFrota'] * 100:.1f}% da frota de veículos"
    )
    print(f"Arquivo salvo em {fotos_build.SAIDA_PATH}")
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

    p_build = sub.add_parser("build", help="gera os dados do site em public/data/")
    p_build.add_argument("--month", default="latest", help="YYYY-MM ou 'latest' (padrão)")
    p_build.add_argument("--out-dir", help="diretório de saída (padrão: public/data)")
    p_build.add_argument("--force", action="store_true", help="ignora o cache de downloads")
    p_build.set_defaults(func=cmd_build)

    p_rm = sub.add_parser("renavam-manifest", help="atualiza pipeline/manifest/renavam.json (CKAN)")
    p_rm.set_defaults(func=cmd_renavam_manifest)

    p_ren = sub.add_parser("renavam", help="baixa e lê a frota por marca/modelo de um mês")
    p_ren.add_argument("--month", default="latest", help="YYYY-MM ou 'latest' (padrão)")
    p_ren.add_argument("--force", action="store_true", help="ignora o cache de downloads")
    p_ren.set_defaults(func=cmd_renavam)

    p_mm = sub.add_parser("marca-modelo", help="gera public/data/mm/ (marca/modelo)")
    p_mm.add_argument("--month", default="latest", help="YYYY-MM ou 'latest' (padrão)")
    p_mm.add_argument("--data-dir", help="diretório de dados (padrão: public/data)")
    p_mm.set_defaults(func=cmd_marca_modelo)

    p_dm = sub.add_parser(
        "dimensoes-manifest", help="atualiza pipeline/manifest/dimensoes.json (gov.br)"
    )
    p_dm.add_argument(
        "--no-metadata", action="store_true", help="não busca data de modificação dos arquivos"
    )
    p_dm.set_defaults(func=cmd_dimensoes_manifest)

    p_dim = sub.add_parser(
        "dimensoes", help="baixa e lê as dimensões por município (cor, combustível, ...)"
    )
    p_dim.add_argument("--month", default="latest", help="YYYY-MM ou 'latest' (padrão)")
    p_dim.add_argument("--force", action="store_true", help="ignora o cache de downloads")
    p_dim.set_defaults(func=cmd_dimensoes)

    p_bd = sub.add_parser("build-dim", help="gera public/data/dim/ (dimensões por município)")
    p_bd.add_argument("--month", default="latest", help="YYYY-MM ou 'latest' (padrão)")
    p_bd.add_argument("--data-dir", help="diretório de dados (padrão: public/data)")
    p_bd.set_defaults(func=cmd_build_dim)

    p_hist = sub.add_parser(
        "build-historico", help="gera public/data/historico/ (série histórica da frota por tipo)"
    )
    p_hist.add_argument("--data-dir", help="diretório de dados (padrão: public/data)")
    p_hist.add_argument("--force", action="store_true", help="ignora o cache de downloads")
    p_hist.set_defaults(func=cmd_build_historico)

    p_fotos = sub.add_parser(
        "fotos", help="gera public/data/mm/fotos.json (fotos dos modelos no Wikimedia Commons)"
    )
    p_fotos.set_defaults(func=cmd_fotos)

    args = parser.parse_args(argv)
    try:
        return args.func(args)
    except (
        UnsupportedFormatError,
        DownloadError,
        historico.HistoricoError,
        parser_mod.ParseError,
        ibge.MatchError,
        build.BuildError,
        malha.MalhaError,
        populacao.PopulacaoError,
        renavam_ckan.CkanError,
        renavam_download.DownloadError,
        renavam_parser.ParseError,
        renavam_site.SiteError,
        dim_parser.ParseError,
        dim_site.SiteError,
        fotos_commons.FotosError,
    ) as e:
        print(f"Erro: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
