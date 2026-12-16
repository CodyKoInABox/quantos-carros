"""Arquivos das dimensões por município do site, em public/data/dim/.

Entrada: os Parquet de pipeline/cache/dimensoes/<mês>/ gerados por "pipeline dimensoes"
(cor, combustível, potência, ano de fabricação/modelo, tipo/espécie/eixos e restrição).

Saída:

- meta.json: mês, fontes (URL e data de modificação de cada arquivo), dimensões com as
  categorias ordenadas (slug estável, rótulo limpo, valor bruto), totais e notas.
- nacional.json: totais do Brasil, das regiões e das UFs em cada categoria.
- uf/<UF>.json: todas as dimensões de cada município da UF (página da cidade).
- mapa/<dimensão>.json: uma dimensão em todos os municípios do país (filtro do mapa).

Codificação (as categorias são posições nas listas do meta.json):

- categóricas (cor, combustivel, potencia, especie, eixos, restricao): lista densa de
  quantidades, uma por categoria, na ordem do meta.json.
- anos (ano_fabricacao, ano_modelo): sequências [início, tamanho, qtd, ...]; o ano 0 junta os
  veículos sem ano informado ou com ano inválido.

A potência vira faixas em cv e os eixos viram faixas (0 e negativos = não informado).
O arquivo de espécie também traz o tipo de veículo, que já vem da frota por tipo.
"""

from __future__ import annotations

import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from typing import Any

import duckdb

CACHE_DIR = Path(__file__).resolve().parent.parent / "cache" / "dimensoes"

# Dimensões do site, na ordem em que aparecem no meta.json. "fonte" é o Parquet de origem.
DIMENSOES: dict[str, dict[str, str]] = {
    "cor": {"nome": "Cor", "fonte": "cor", "tipo": "categorica"},
    "combustivel": {"nome": "Combustível", "fonte": "combustivel", "tipo": "categorica"},
    "potencia": {"nome": "Potência", "fonte": "potencia", "tipo": "categorica"},
    "ano_fabricacao": {"nome": "Ano de fabricação", "fonte": "ano", "tipo": "ano"},
    "ano_modelo": {"nome": "Ano do modelo", "fonte": "ano", "tipo": "ano"},
    "especie": {"nome": "Espécie", "fonte": "especie", "tipo": "categorica"},
    "eixos": {"nome": "Eixos", "fonte": "especie", "tipo": "categorica"},
    "restricao": {"nome": "Restrição", "fonte": "restricao", "tipo": "categorica"},
}
FONTES = ("cor", "combustivel", "potencia", "ano", "especie", "restricao")
MAPA = ("cor", "combustivel", "potencia", "especie", "eixos", "restricao")

REGIOES = {"1": "Norte", "2": "Nordeste", "3": "Sudeste", "4": "Sul", "5": "Centro-Oeste"}

# Faixas de potência (cv): limite superior incluso. A última faixa é "acima de".
POTENCIA_LIMITES = (20, 50, 75, 100, 125, 150, 200, 300, 500)
EIXOS_MAX = 5  # "5 ou mais"

ANO_NAO_INFORMADO = 0


class SiteError(RuntimeError):
    pass


def slug(texto: str) -> str:
    s = unicodedata.normalize("NFKD", texto)
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "x"


# Rótulos limpos para os valores brutos da SENATRAN (chave: valor bruto).
ROTULOS: dict[str, dict[str, str]] = {
    "cor": {"GRENA": "Grená", "FANTASIA": "Fantasia"},
    "combustivel": {
        "ALCOOL/GASOLINA": "Álcool / Gasolina (flex)",
        "GASOLINA/ALCOOL/GAS NATURAL": "Gasolina / Álcool / Gás natural (flex + GNV)",
        "GASOLINA/GAS NATURAL VEICULAR": "Gasolina / Gás natural veicular (GNV)",
        "GASOLINA/ELETRICO": "Gasolina / Elétrico (híbrido)",
        "GASOLINA/ALCOOL/ELETRICO": "Gasolina / Álcool / Elétrico (híbrido flex)",
        "ALCOOL/GAS NATURAL VEICULAR": "Álcool / Gás natural veicular (GNV)",
        "ELETRICO/FONTE EXTERNA": "Elétrico (fonte externa)",
        "ELETRICO/FONTE INTERNA": "Elétrico (fonte interna)",
        "HIBRIDO PLUG-IN": "Híbrido plug-in",
        "DIESEL/ELETRICO": "Diesel / Elétrico (híbrido)",
        "GASOL/GAS NATURAL COMBUSTIVEL": "Gasolina / Gás natural",
        "ALCOOL/GAS NATURAL COMBUSTIVEL": "Álcool / Gás natural",
        "DIESEL/GAS NATURAL VEICULAR": "Diesel / Gás natural veicular (GNV)",
        "DIESEL/GAS NATURAL COMBUSTIVEL": "Diesel / Gás natural",
        "GAS/NATURAL/LIQUEFEITO": "Gás natural liquefeito (GNL)",
        "HIBRIDO/GAS NATURAL VEICULAR": "Híbrido / Gás natural veicular (GNV)",
        "VIDE/CAMPO/OBSERVACAO": "Ver campo observação",
        "GAS METANO": "Gás metano",
        "GAS NATURAL VEICULAR": "Gás natural veicular (GNV)",
        "CELULA COMBUSTIVEL": "Célula de combustível",
        "ETANOL/ELETRICO": "Etanol / Elétrico (híbrido)",
    },
    "restricao": {
        "Sem Restrição": "Sem restrição",
        "Alienação Fiduciária": "Alienação fiduciária",
        "Restrição Administrativa": "Restrição administrativa",
        "Reserva de Domínio": "Reserva de domínio",
        "Restrição por Roubo e Furto": "Restrição por roubo e furto",
        "Restrição Judical": "Restrição judicial",
        "Restrição Beneficiário Tributário": "Restrição de beneficiário tributário",
        "Baixa Alienação por ordem judicial": "Baixa de alienação por ordem judicial",
    },
}
ACENTOS = {
    "ALCOOL": "Álcool",
    "ELETRICO": "Elétrico",
    "HIBRIDO": "Híbrido",
    "GAS": "Gás",
    "GASOGENIO": "Gasogênio",
    "COLECAO": "Coleção",
    "TRACAO": "Tração",
}
SEM_INFO = {"sem informação": "Sem informação", "não identificado": "Não identificado"}


def rotulo(dim: str, bruto: str) -> str:
    """Rótulo de exibição de um valor bruto: tabela fixa, senão capitalização com acentos."""
    fixo = ROTULOS.get(dim, {}).get(bruto)
    if fixo:
        return fixo
    especial = SEM_INFO.get(bruto.strip().lower())
    if especial:
        return especial
    saida = []
    for p in re.split(r"(/)", bruto.strip()):
        if p == "/":
            saida.append(" / ")
            continue
        palavras = []
        for w in p.split(" "):
            if not w:
                continue
            if w.upper() in ACENTOS:
                base = ACENTOS[w.upper()]
            elif w.isupper():
                base = w.capitalize()
            else:
                base = w
            palavras.append(base)
        saida.append(" ".join(palavras))
    return "".join(saida)


def faixas_potencia() -> list[tuple[str, str]]:
    out = [("nao-informada", "Não informada")]
    ant = 0
    for lim in POTENCIA_LIMITES:
        if ant == 0:
            out.append((f"ate-{lim}", f"Até {lim} cv"))
        else:
            out.append((f"{ant + 1}-{lim}", f"{ant + 1} a {lim} cv"))
        ant = lim
    out.append((f"acima-{ant}", f"Acima de {ant} cv"))
    return out


def faixa_potencia(p: int) -> int:
    """Índice da faixa de potência (0 = não informada, para potência <= 0)."""
    if p <= 0:
        return 0
    for i, lim in enumerate(POTENCIA_LIMITES, 1):
        if p <= lim:
            return i
    return len(POTENCIA_LIMITES) + 1


def faixas_eixos() -> list[tuple[str, str]]:
    out = [("nao-informado", "Não informado"), ("1", "1 eixo")]
    out += [(str(n), f"{n} eixos") for n in range(2, EIXOS_MAX)]
    out.append((f"{EIXOS_MAX}-ou-mais", f"{EIXOS_MAX} ou mais eixos"))
    return out


def faixa_eixos(e: int) -> int:
    if e <= 0:
        return 0
    return min(e, EIXOS_MAX)


def ano_valido(valor: str, ano_max: int) -> int:
    """Ano como inteiro, ou 0 (não informado) se não for um ano plausível."""
    if not re.fullmatch(r"\d{4}", valor or ""):
        return ANO_NAO_INFORMADO
    ano = int(valor)
    if ano < 1900 or ano > ano_max:
        return ANO_NAO_INFORMADO
    return ano


def sequencias(cont: dict[int, int]) -> list[int]:
    """{ano: qtd} → [início, tamanho, qtd, ...] com anos consecutivos agrupados."""
    out: list[int] = []
    ini = tam = 0
    atual: list[int] = []
    for ano in sorted(cont):
        if atual and ano == ini + tam:
            atual.append(cont[ano])
            tam += 1
        else:
            if atual:
                out += [ini, tam, *atual]
            ini, tam, atual = ano, 1, [cont[ano]]
    if atual:
        out += [ini, tam, *atual]
    return out


def ler_sequencias(seq: list[int]) -> dict[int, int]:
    out: dict[int, int] = {}
    i = 0
    while i < len(seq):
        if i + 1 >= len(seq):
            raise SiteError("sequência de anos malformada")
        ini, tam = seq[i], seq[i + 1]
        if tam <= 0 or i + 2 + tam > len(seq):
            raise SiteError("sequência de anos malformada")
        for k in range(tam):
            out[ini + k] = seq[i + 2 + k]
        i += 2 + tam
    return out


def _carregar(con: duckdb.DuckDBPyConnection, cache: Path, mes: str) -> dict[str, dict]:
    stats = {}
    for fonte in FONTES:
        p = cache / f"{fonte}.parquet"
        if not p.exists():
            raise SiteError(f"Falta {p}; rode: python -m pipeline dimensoes --month {mes}")
        con.execute(f"create table {fonte} as select * from '{p}'")
        stats[fonte] = json.loads(p.with_suffix(".stats.json").read_text(encoding="utf-8"))
    return stats


def _contagens(
    con: duckdb.DuckDBPyConnection, dim: str, ano_ref: int
) -> tuple[dict[int, dict[Any, int]], dict[Any, tuple[str, str]]]:
    """Por município, {categoria: qtd}, e {categoria: (slug, rótulo)} das categóricas."""
    per: dict[int, dict[Any, int]] = defaultdict(lambda: defaultdict(int))
    if dim in ("ano_fabricacao", "ano_modelo"):
        # Ano-modelo pode ser o ano seguinte ao de referência.
        ano_max = ano_ref + 1
        for cod, a, q in con.execute(
            f"select codigo, {dim}, sum(qtd)::bigint from ano group by 1, 2"
        ).fetchall():
            per[cod][ano_valido(a, ano_max)] += int(q)
        return per, {}
    if dim == "potencia":
        for cod, p, q in con.execute("select codigo, potencia, qtd from potencia").fetchall():
            per[cod][faixa_potencia(p)] += q
        return per, dict(enumerate(faixas_potencia()))
    if dim == "eixos":
        for cod, e, q in con.execute("select codigo, eixos, qtd from especie").fetchall():
            per[cod][faixa_eixos(e)] += q
        return per, dict(enumerate(faixas_eixos()))
    brutos: dict[str, int] = {}
    for cod, v, q in con.execute(
        f"select codigo, {dim}, sum(qtd)::bigint from {dim} group by 1, 2"
    ).fetchall():
        per[cod][v] += int(q)
        brutos[v] = brutos.get(v, 0) + int(q)
    cats: dict[Any, tuple[str, str]] = {}
    usados: set[str] = set()
    for v in sorted(brutos, key=lambda v: (-brutos[v], v)):
        s = base = slug(v)
        n = 2
        while s in usados:
            s, n = f"{base}-{n}", n + 1
        usados.add(s)
        cats[v] = (s, rotulo(dim, v))
    return per, cats


def build(
    cache: Path, municipios: dict[str, Any], mes: str, manifesto: dict[str, Any]
) -> dict[str, Any]:
    """Monta todos os arquivos. Devolve {caminho relativo: conteúdo}."""
    ano_ref = int(mes[:4])
    con = duckdb.connect()
    try:
        stats = _carregar(con, cache, mes)
        dados = {d: _contagens(con, d, ano_ref) for d in DIMENSOES}
    finally:
        con.close()

    codigos = sorted(municipios)
    conhecidos = set(codigos)
    for d, (per, _) in dados.items():
        presentes = {str(c) for c in per}
        extras = presentes - conhecidos
        if extras:
            raise SiteError(f"{d}: municípios fora de municipios.json: {sorted(extras)[:5]}")
        faltando = conhecidos - presentes
        if faltando:
            raise SiteError(f"{d}: {len(faltando)} município(s) sem dados: {sorted(faltando)[:5]}")

    def denso(d: str, cont: dict[Any, int]) -> list[int]:
        return [cont.get(k, 0) for k in dados[d][1]]

    def codificar(d: str, cont: dict[Any, int]) -> list[int]:
        if DIMENSOES[d]["tipo"] == "ano":
            return sequencias(cont)
        return denso(d, cont)

    arquivos: dict[str, Any] = {}

    por_uf: dict[str, list[str]] = defaultdict(list)
    for c in codigos:
        por_uf[municipios[c]["uf"]].append(c)
    for uf, cs in sorted(por_uf.items()):
        arquivos[f"uf/{uf}.json"] = {
            "uf": uf,
            "municipios": {
                c: {d: codificar(d, dados[d][0][int(c)]) for d in DIMENSOES} for c in cs
            },
        }

    for d in MAPA:
        per = dados[d][0]
        arquivos[f"mapa/{d}.json"] = {
            "dimensao": d,
            "municipios": [int(c) for c in codigos],
            "v": [denso(d, per[int(c)]) for c in codigos],
        }

    def somar(cs: list[str]) -> dict[str, Any]:
        out: dict[str, Any] = {}
        for d in DIMENSOES:
            acc: dict[Any, int] = defaultdict(int)
            for c in cs:
                for k, q in dados[d][0][int(c)].items():
                    acc[k] += q
            out[d] = codificar(d, acc)
        return out

    por_regiao: dict[str, list[str]] = defaultdict(list)
    for c in codigos:
        por_regiao[REGIOES[c[0]]].append(c)
    arquivos["nacional.json"] = {
        "brasil": somar(codigos),
        "regioes": {r: somar(por_regiao[r]) for r in REGIOES.values()},
        "ufs": {uf: somar(cs) for uf, cs in sorted(por_uf.items())},
    }

    dims_meta: dict[str, Any] = {}
    for d, info in DIMENSOES.items():
        item: dict[str, Any] = {
            "nome": info["nome"],
            "fonte": info["fonte"],
            "codificacao": "sequencias" if info["tipo"] == "ano" else "densa",
        }
        if info["tipo"] == "ano":
            anos = {a for cont in dados[d][0].values() for a in cont}
            validos = [a for a in anos if a != ANO_NAO_INFORMADO]
            item["ano_min"] = min(validos, default=None)
            item["ano_max"] = max(validos, default=None)
            item["nao_informado"] = ANO_NAO_INFORMADO
        else:
            item["categorias"] = [
                {
                    "slug": s,
                    "rotulo": r,
                    **({} if d in ("potencia", "eixos") else {"bruto": k}),
                }
                for k, (s, r) in dados[d][1].items()
            ]
        dims_meta[d] = item

    fontes = {}
    for fonte in FONTES:
        e = manifesto["dimensoes"][fonte]
        s = stats[fonte]
        fontes[fonte] = {
            "arquivo": e["filename"],
            "url": e["url"],
            "modificado": e.get("modified"),
            "total_arquivo": s["total"],
            "total_municipios": s["total_municipios"],
            "sem_municipio": sum(s["sem_municipio"].values()),
            "sem_municipio_por_rotulo": s["sem_municipio"],
        }
    arquivos["meta.json"] = {
        "mes": mes,
        "fonte": "SENATRAN - Frota por UF e município: cor, combustível, potência, ano de "
        "fabricação/modelo, tipo/espécie/eixos e restrição",
        "pagina": manifesto.get("source"),
        "fontes": fontes,
        "dimensoes": dims_meta,
        "regioes": list(REGIOES.values()),
        "mapa": list(MAPA),
        "notas": {
            "restricao": "Um veículo pode ter mais de uma restrição; a soma das restrições é "
            "maior que a frota.",
            "sem_municipio": "Veículos sem município informado ficam fora dos municípios, das "
            "UFs e das regiões.",
            "ano": "O ano 0 junta veículos sem ano informado ou com ano inválido.",
            "potencia": "Potência em cv; valores menores ou iguais a zero contam como não "
            "informada.",
            "eixos": "Eixos iguais a zero ou negativos contam como não informado.",
        },
    }
    return arquivos


def decodificar(meta: dict, d: str, valor: list[int]) -> dict[Any, int]:
    """Valor codificado → {slug ou ano: qtd} (inverso da codificação)."""
    if meta["dimensoes"][d]["codificacao"] == "sequencias":
        return ler_sequencias(valor)
    cats = meta["dimensoes"][d]["categorias"]
    if len(valor) != len(cats):
        raise SiteError(f"{d}: {len(valor)} valores para {len(cats)} categorias")
    return {c["slug"]: q for c, q in zip(cats, valor, strict=True)}


def validate(arquivos: dict[str, Any], municipios: dict[str, Any]) -> None:
    """Confere somas entre meta, nacional, UFs, municípios e mapa."""
    meta = arquivos["meta.json"]
    nac = arquivos["nacional.json"]
    erros: list[str] = []
    ufs = {k[3:-5]: v for k, v in arquivos.items() if k.startswith("uf/")}
    mapas = {k[5:-5]: v for k, v in arquivos.items() if k.startswith("mapa/")}

    def dec(d: str, v: list[int]) -> dict[Any, int]:
        return decodificar(meta, d, v)

    for d in DIMENSOES:
        esperado = meta["fontes"][DIMENSOES[d]["fonte"]]["total_municipios"]
        somas = {
            "brasil": sum(dec(d, nac["brasil"][d]).values()),
            "regioes": sum(sum(dec(d, r[d]).values()) for r in nac["regioes"].values()),
            "ufs (nacional)": sum(sum(dec(d, u[d]).values()) for u in nac["ufs"].values()),
            "municipios": sum(
                sum(dec(d, m[d]).values()) for u in ufs.values() for m in u["municipios"].values()
            ),
        }
        if d in mapas:
            mp = mapas[d]
            somas["mapa"] = sum(sum(v) for v in mp["v"])
            if [str(c) for c in mp["municipios"]] != sorted(municipios):
                erros.append(f"mapa/{d}: lista de municípios diferente de municipios.json")
        for nome, s in somas.items():
            if s != esperado:
                erros.append(f"{d}: soma {nome} = {s}, esperado {esperado}")
        for uf, u in ufs.items():
            a: dict[Any, int] = defaultdict(int)
            for m in u["municipios"].values():
                for k, q in dec(d, m[d]).items():
                    a[k] += q
            b = dec(d, nac["ufs"][uf][d])
            if {k: q for k, q in a.items() if q} != {k: q for k, q in b.items() if q}:
                erros.append(f"{d}: UF {uf} diferente da soma dos municípios")

    vistos: set[str] = set()
    for u in ufs.values():
        for c in u["municipios"]:
            if c in vistos or municipios.get(c, {}).get("uf") != u["uf"]:
                erros.append(f"município {c} repetido ou na UF errada")
            vistos.add(c)
    if vistos != set(municipios):
        erros.append("municípios das UFs diferentes de municipios.json")
    if erros:
        raise SiteError("validação falhou:\n  " + "\n  ".join(erros))
