"""Arquivos de marca/modelo do site, em `public/data/mm/`.

Formato pensado para um site estático leve (carregamento sob demanda):

- `indice.json`: marcas e modelos (nome, slug, grupo, total no Brasil), totais por ano de
  fabricação no Brasil e o mapa de pedaços dos municípios. Usado pela busca, rankings e páginas.
- `uf/<UF>.json`: totais por modelo e por ano de fabricação na UF (comparação estado x cidade).
- `cidades/<UF>-<n>.json`: por município, os modelos com quantidade e idade média, e a frota
  por ano de fabricação. As UFs grandes são divididas em pedaços para a página da cidade
  baixar pouco.
- `marcas/<slug>.json`: por modelo da marca, quantidade em cada município, anos de fabricação
  no Brasil, importados e versões. Usado nas páginas de marca/modelo e no filtro do mapa.

Ids de modelo e marca são posições nas listas do `indice.json` (ordenadas pelo total no
Brasil). Municípios são identificados pela posição do código na lista ordenada dos códigos de
`municipios.json`. Listas de ids vêm em delta (cada número é a diferença para o anterior).
"""

from __future__ import annotations

import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from typing import Any

import duckdb

from pipeline.renavam import normaliza

GRUPOS = {g: i for i, g in enumerate(normaliza.GRUPOS)}
ANO_MIN = 1950  # anos anteriores entram no primeiro balde ("1950 ou antes")
ALVO_PEDACO = 300_000  # bytes de JSON por pedaço de municípios (~100 KB com gzip)
ALVO_OUTRAS = 300_000  # bytes de JSON por arquivo que junta marcas pequenas
MIN_ARQUIVO_PROPRIO = 1_000  # marcas com menos veículos dividem arquivo ("outras-N")
MIN_IDADE = 10  # idade média por município x modelo só quando há pelo menos 10 veículos


class SiteError(RuntimeError):
    pass


def slug(texto: str) -> str:
    s = unicodedata.normalize("NFKD", texto)
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "x"


def delta(valores: list[int]) -> list[int]:
    out, ant = [], 0
    for v in valores:
        out.append(v - ant)
        ant = v
    return out


def histograma(pares: list[tuple[int, int]], ano_ref: int) -> list[int]:
    """[primeiro ano, qtd, qtd, ...] de pares (ano, qtd); vazio se não houver anos."""
    if not pares:
        return []
    cont: dict[int, int] = defaultdict(int)
    for ano, q in pares:
        cont[min(max(ano, ANO_MIN), ano_ref)] += q
    ini, fim = min(cont), max(cont)
    return [ini, *[cont.get(a, 0) for a in range(ini, fim + 1)]]


def normalizar_tabela(con: duckdb.DuckDBPyConnection) -> None:
    """Cria `norm(marca_modelo, marca, modelo, versao, importado, grupo)`."""
    brutos = [r[0] for r in con.execute("select distinct marca_modelo from frota").fetchall()]
    linhas = []
    for b in brutos:
        v = normaliza.normalizar(b)
        linhas.append((b, v.marca, v.modelo, v.versao, v.importado, v.grupo))
    con.execute(
        "create or replace table norm(marca_modelo varchar, marca varchar, modelo varchar, "
        "versao varchar, importado boolean, grupo varchar)"
    )
    con.executemany("insert into norm values (?, ?, ?, ?, ?, ?)", linhas)


def build(parquet: Path, municipios: dict[str, Any], mes: str) -> dict[str, Any]:
    """Monta todos os arquivos. Devolve {caminho relativo: conteúdo}."""
    ano_ref = int(mes[:4])
    con = duckdb.connect()
    con.execute(f"create table frota as select * from '{parquet}'")
    codigos = sorted(municipios)
    pos_cod = {c: i for i, c in enumerate(codigos)}
    cods_frota = {str(c) for (c,) in con.execute("select distinct codigo from frota").fetchall()}
    if cods_frota - set(codigos):
        raise SiteError(f"municípios fora de municipios.json: {sorted(cods_frota - set(codigos))}")
    normalizar_tabela(con)
    con.execute(
        "create table f as select f.codigo, n.marca, n.modelo, n.versao, n.importado, n.grupo, "
        "f.ano, f.qtd from frota f join norm n using (marca_modelo)"
    )

    # Marcas e modelos ordenados pelo total no Brasil.
    marcas_rows = con.execute(
        "select marca, sum(qtd)::bigint t from f group by 1 order by t desc, marca"
    ).fetchall()
    marca_id = {m: i for i, (m, _) in enumerate(marcas_rows)}
    grupo_marca = dict(
        con.execute(
            "select marca, arg_max(grupo, q) from (select marca, grupo, sum(qtd) q from f "
            "group by 1, 2) group by 1"
        ).fetchall()
    )
    modelos_rows = con.execute(
        "select marca, modelo, sum(qtd)::bigint t, "
        "coalesce(sum(qtd) filter (where importado), 0)::bigint imp "
        "from f group by 1, 2 order by t desc, marca, modelo"
    ).fetchall()
    modelo_id = {(m, mo): i for i, (m, mo, _, _) in enumerate(modelos_rows)}
    grupo_modelo = {
        (m, mo): g
        for m, mo, g in con.execute(
            "select marca, modelo, arg_max(grupo, q) from (select marca, modelo, grupo, "
            "sum(qtd) q from f group by 1, 2, 3) group by 1, 2"
        ).fetchall()
    }

    nomes_marca = [normaliza.nome_marca(m) for m, _ in marcas_rows]
    slugs_marca = _slugs_unicos([slug(n) for n in nomes_marca])
    nomes_modelo = [normaliza.nome_modelo(m, mo) for m, mo, _, _ in modelos_rows]
    slugs_modelo: list[str] = [""] * len(modelos_rows)
    por_marca: dict[str, list[int]] = defaultdict(list)
    for i, (m, _, _, _) in enumerate(modelos_rows):
        por_marca[m].append(i)
    for m, ids in por_marca.items():
        for i, s in zip(ids, _slugs_unicos([slug(nomes_modelo[i]) for i in ids]), strict=True):
            slugs_modelo[i] = s

    con.execute("create table mid(marca varchar, modelo varchar, id integer)")
    con.executemany(
        "insert into mid values (?, ?, ?)", [(m, mo, i) for (m, mo), i in modelo_id.items()]
    )
    con.execute("create table g as select f.*, mid.id from f join mid using (marca, modelo)")

    arquivos: dict[str, Any] = {}

    # Ano de fabricação no Brasil.
    anos_br = con.execute(
        "select ano, sum(qtd)::bigint from g where ano is not null group by 1"
    ).fetchall()
    sem_ano_br = con.execute("select coalesce(sum(qtd), 0) from g where ano is null").fetchone()[0]

    # Municípios: modelos, idade média e anos.
    cidade_modelos: dict[str, tuple[list[int], list[int], list[int]]] = {}
    rows = con.execute(
        "select codigo, id, sum(qtd)::bigint, sum(qtd * ano) filter (where ano is not null), "
        "sum(qtd) filter (where ano is not null) from g group by 1, 2 order by 1, 2"
    ).fetchall()
    atual = None
    for cod, mid_, q, soma_ano, q_ano in rows:
        c = str(cod)
        if c != atual:
            cidade_modelos[c] = ([], [], [])
            atual = c
        ids, qs, idades = cidade_modelos[c]
        ids.append(mid_)
        qs.append(int(q))
        if q >= MIN_IDADE:
            idades.append(round((ano_ref - soma_ano / q_ano) * 10) if q_ano else -1)
    cidade_anos: dict[str, list[tuple[int, int]]] = defaultdict(list)
    for cod, ano, q in con.execute(
        "select codigo, ano, sum(qtd)::bigint from g where ano is not null group by 1, 2"
    ).fetchall():
        cidade_anos[str(cod)].append((ano, int(q)))
    cidade_sem_ano = {
        str(c): int(q)
        for c, q in con.execute(
            "select codigo, sum(qtd)::bigint from g where ano is null group by 1"
        ).fetchall()
    }

    pedacos: dict[str, list[str]] = {}
    por_uf: dict[str, list[str]] = defaultdict(list)
    for c in codigos:
        por_uf[municipios[c]["uf"]].append(c)
    for uf, cods in sorted(por_uf.items()):
        atuais: dict[str, Any] = {}
        tamanho = 0
        inicios: list[str] = []
        n = 0

        def gravar(uf=uf):
            nonlocal atuais, tamanho, n
            arquivos[f"cidades/{uf}-{n}.json"] = {"uf": uf, "municipios": atuais}
            atuais, tamanho, n = {}, 0, n + 1

        for c in cods:
            ids, qs, idades = cidade_modelos.get(c, ([], [], []))
            item = {
                "m": delta(ids),
                "q": qs,
                "i": idades,
                "a": histograma(cidade_anos.get(c, []), ano_ref),
                "s": cidade_sem_ano.get(c, 0),
            }
            t = len(json.dumps(item, separators=(",", ":")))
            if atuais and tamanho + t > ALVO_PEDACO:
                gravar()
            if not atuais:
                inicios.append(c)
            atuais[c] = item
            tamanho += t
        gravar()
        pedacos[uf] = inicios

    # UFs: totais por modelo e anos.
    uf_case = (
        "case "
        + " ".join(
            f"when codigo // 100000 = {int(uf_cod)} then '{uf}'" for uf, uf_cod in _ufs(municipios)
        )
        + " end"
    )
    con.execute(f"create table gu as select *, {uf_case} as uf from g")
    for uf in sorted(por_uf):
        r = con.execute(
            "select id, sum(qtd)::bigint from gu where uf = ? group by 1 order by 1", [uf]
        ).fetchall()
        anos = con.execute(
            "select ano, sum(qtd)::bigint from gu where uf = ? and ano is not null group by 1",
            [uf],
        ).fetchall()
        sem = con.execute(
            "select coalesce(sum(qtd), 0) from gu where uf = ? and ano is null", [uf]
        ).fetchone()[0]
        arquivos[f"uf/{uf}.json"] = {
            "uf": uf,
            "m": delta([i for i, _ in r]),
            "q": [int(q) for _, q in r],
            "a": histograma(anos, ano_ref),
            "s": int(sem),
        }

    # Marcas: municípios por modelo, anos, versões.
    cid_rows = con.execute(
        "select id, codigo, sum(qtd)::bigint from g group by 1, 2 order by 1, 2"
    ).fetchall()
    modelo_cidades: dict[int, tuple[list[int], list[int]]] = defaultdict(lambda: ([], []))
    for mid_, cod, q in cid_rows:
        a, b = modelo_cidades[mid_]
        a.append(pos_cod[str(cod)])
        b.append(int(q))
    modelo_anos: dict[int, list[tuple[int, int]]] = defaultdict(list)
    for mid_, ano, q in con.execute(
        "select id, ano, sum(qtd)::bigint from g where ano is not null group by 1, 2"
    ).fetchall():
        modelo_anos[mid_].append((ano, int(q)))
    modelo_sem_ano = dict(
        con.execute("select id, sum(qtd)::bigint from g where ano is null group by 1").fetchall()
    )
    modelo_versoes: dict[int, list[list[Any]]] = defaultdict(list)
    for mid_, versao, q in con.execute(
        "select id, versao, sum(qtd)::bigint q from g group by 1, 2 order by 1, q desc, 2"
    ).fetchall():
        modelo_versoes[mid_].append([versao, int(q)])
    arquivo_marca: list[int] = []
    outras: dict[str, Any] = {}
    tam_outras, n_outras = 0, 0
    for mid_marca, (m, total) in enumerate(marcas_rows):
        ids = por_marca[m]
        dados = {
            "modelos": ids,
            "cidades": [[delta(modelo_cidades[i][0]), modelo_cidades[i][1]] for i in ids],
            "anos": [histograma(modelo_anos.get(i, []), ano_ref) for i in ids],
            "semAno": [int(modelo_sem_ano.get(i, 0)) for i in ids],
            "importados": [int(modelos_rows[i][3]) for i in ids],
            "versoes": [modelo_versoes[i] for i in ids],
        }
        if total >= MIN_ARQUIVO_PROPRIO:
            arquivos[f"marcas/{slugs_marca[mid_marca]}.json"] = {"marca": mid_marca, **dados}
            arquivo_marca.append(-1)
            continue
        t = len(json.dumps(dados, ensure_ascii=False, separators=(",", ":")))
        if outras and tam_outras + t > ALVO_OUTRAS:
            arquivos[f"marcas/outras-{n_outras}.json"] = {"marcas": outras}
            outras, tam_outras, n_outras = {}, 0, n_outras + 1
        outras[str(mid_marca)] = dados
        tam_outras += t
        arquivo_marca.append(n_outras)
    if outras:
        arquivos[f"marcas/outras-{n_outras}.json"] = {"marcas": outras}

    arquivos["indice.json"] = {
        "mes": mes,
        "marcas": {
            "nome": nomes_marca,
            "slug": slugs_marca,
            "grupo": [GRUPOS[grupo_marca[m]] for m, _ in marcas_rows],
            "total": [int(t) for _, t in marcas_rows],
            "arquivo": arquivo_marca,
        },
        "modelos": {
            "marca": [marca_id[m] for m, _, _, _ in modelos_rows],
            "nome": nomes_modelo,
            "slug": slugs_modelo,
            "grupo": [GRUPOS[grupo_modelo[(m, mo)]] for m, mo, _, _ in modelos_rows],
            "total": [int(t) for _, _, t, _ in modelos_rows],
        },
        "grupos": list(normaliza.GRUPOS),
        "anos": histograma(anos_br, ano_ref),
        "semAno": int(sem_ano_br),
        "pedacos": pedacos,
        "idadeMinima": MIN_IDADE,
    }
    con.close()
    return arquivos


def _ufs(municipios: dict[str, Any]) -> list[tuple[str, str]]:
    vistos: dict[str, str] = {}
    for c, m in municipios.items():
        vistos.setdefault(m["uf"], c[:2])
    return sorted(vistos.items())


def _slugs_unicos(slugs: list[str]) -> list[str]:
    vistos: dict[str, int] = {}
    out = []
    for s in slugs:
        n = vistos.get(s, 0) + 1
        vistos[s] = n
        out.append(s if n == 1 else f"{s}-{n}")
    return out


def fonte(entry: dict, stats: dict, total_por_tipo: int) -> dict[str, Any]:
    """Bloco de fonte e totais exibido no site (notas sobre o que fica de fora)."""
    return {
        "fonte": "RENAVAM - Frota de veículos por UF, município, marca/modelo e ano de fabricação",
        "pagina": "https://dados.transportes.gov.br/dataset/registro-nacional-de-veiculos-automotores-renavam",
        "arquivo": entry["filename"],
        "url": entry["url"],
        "modificado_utc": entry.get("modified_utc"),
        "total_arquivo": stats["total"],
        "sem_municipio": sum(stats["sem_municipio"].values()),
        "total_municipios": stats["total_municipios"],
        "total_por_tipo": total_por_tipo,
        "diferenca_por_tipo": total_por_tipo - stats["total_municipios"],
        "marca_modelo_sem_informacao": stats["marca_modelo_sem_informacao"],
    }


def validate(arquivos: dict[str, Any], stats: dict) -> None:
    """Confere que as somas dos arquivos batem com o total dos municípios do RENAVAM."""
    esperado = stats["total_municipios"]
    ind = arquivos["indice.json"]
    checks = {
        "marcas": sum(ind["marcas"]["total"]),
        "modelos": sum(ind["modelos"]["total"]),
        "ufs": sum(sum(v["q"]) for k, v in arquivos.items() if k.startswith("uf/")),
        "municipios": sum(
            sum(sum(it["q"]) for it in v["municipios"].values())
            for k, v in arquivos.items()
            if k.startswith("cidades/")
        ),
        "anos": sum(ind["anos"][1:]) + ind["semAno"],
    }
    soma_marcas = 0
    for k, v in arquivos.items():
        if k.startswith("marcas/"):
            blocos = [v] if "modelos" in v else list(v["marcas"].values())
            soma_marcas += sum(sum(q) for b in blocos for _, q in b["cidades"])
    checks["arquivos de marca"] = soma_marcas
    erradas = {k: v for k, v in checks.items() if v != esperado}
    if erradas:
        raise SiteError(f"somas diferentes do total dos municípios ({esperado}): {erradas}")
