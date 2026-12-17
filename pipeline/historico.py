"""Série histórica da frota por município e tipo, em public/data/historico/.

Recortes: dezembro de cada ano, de 2013 até o último dezembro publicado, e todos os
meses dos últimos 12 meses publicados.

Saída:

- meta.json: recortes em ordem (mês, tipo anual/mensal, arquivo de origem, URL, data de
  modificação, municípios presentes, "município não informado"), tipos de veículo com
  rótulos, fontes e observações.
- nacional.json: Brasil, regiões e UFs em cada recorte, para TOTAL e cada tipo.
- tipo/<tipo>.json: um tipo em todos os municípios e recortes (linha do tempo do mapa).
- uf/<UF>.json: todos os tipos principais de cada município da UF, em todos os recortes
  (evolução na página da cidade).

Municípios que ainda não existiam num recorte (Boa Esperança do Norte/MT, 5101837, antes
de 2025-07) ficam com ``null`` nesse recorte.

Codificação: nos arquivos ``tipo/`` e ``uf/``, as séries vêm como diferenças em relação ao
recorte anterior (o primeiro valor é o próprio valor). Isso reduz o tamanho com gzip em
cerca de 35%. Para ler, some acumulando: ``valor[i] = valor[i-1] + delta[i]``. O
``nacional.json`` vem com os valores absolutos.
"""

from __future__ import annotations

import re
import unicodedata
from pathlib import Path
from typing import Any

from pipeline.build import UFS

# Único município que pode faltar num recorte antigo (instalado em 2025).
MUNICIPIOS_POSTERIORES = {5101837}

REGIOES = {"1": "norte", "2": "nordeste", "3": "sudeste", "4": "sul", "5": "centro-oeste"}

MESES_RECENTES = 12

# Tipos com série municipal própria em tipo/<tipo>.json (linha do tempo do mapa).
TIPOS_MAPA = ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO", "ONIBUS"]
# Tipos guardados por município nos arquivos uf/<UF>.json (evolução na página da cidade).
TIPOS_CIDADE = ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO", "ONIBUS"]
PRIMEIRO_DEZEMBRO = "2013-12"


class HistoricoError(RuntimeError):
    pass


def slug_tipo(coluna: str) -> str:
    s = unicodedata.normalize("NFKD", coluna)
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def recortes_alvo(meses: list[str]) -> list[tuple[str, list[str]]]:
    """Lista ordenada de (mês, tipos de recorte), com tipos em {"anual", "mensal"}."""
    meses = sorted(meses)
    if not meses:
        return []
    recentes = set(meses[-MESES_RECENTES:])
    ultimo_dez = max((m for m in meses if m.endswith("-12")), default="")
    dezembros = {m for m in meses if m.endswith("-12") and PRIMEIRO_DEZEMBRO <= m <= ultimo_dez}
    out = []
    for m in sorted(recentes | dezembros):
        tipos = []
        if m in dezembros:
            tipos.append("anual")
        if m in recentes:
            tipos.append("mensal")
        out.append((m, tipos))
    return out


def regiao_de(codigo: int | str) -> str:
    return REGIOES[str(codigo)[0]]


class Serie:
    """Guarda, por recorte, {código: [TOTAL, *tipos]} e os totais publicados."""

    def __init__(self, tipos: list[str], codigos: list[int]):
        self.tipos = tipos
        self.colunas = ["TOTAL", *tipos]
        self.codigos = sorted(codigos)
        self.meses: list[str] = []
        self.dados: dict[str, dict[int, list[int]]] = {}

    def adicionar(self, mes: str, linhas: dict[int, list[int]]) -> None:
        if mes in self.dados:
            raise HistoricoError(f"recorte repetido: {mes}")
        extras = set(linhas) - set(self.codigos)
        if extras:
            raise HistoricoError(f"{mes}: códigos fora da lista de municípios: {sorted(extras)}")
        faltando = set(self.codigos) - set(linhas)
        inesperados = faltando - MUNICIPIOS_POSTERIORES
        if inesperados:
            raise HistoricoError(
                f"{mes}: {len(inesperados)} município(s) sem dados: {sorted(inesperados)[:10]}"
            )
        self.meses.append(mes)
        self.dados[mes] = linhas

    def valor(self, mes: str, codigo: int, coluna: int) -> int | None:
        linha = self.dados[mes].get(codigo)
        return None if linha is None else linha[coluna]


def _soma(valores: list[int | None]) -> int:
    return sum(v for v in valores if v is not None)


def build_nacional(serie: Serie, uf_por_codigo: dict[int, str]) -> dict[str, Any]:
    """Totais do Brasil, das regiões e das UFs: {chave: {coluna: [valores por recorte]}}."""
    grupos: dict[str, list[int]] = {"BR": list(serie.codigos)}
    for c in serie.codigos:
        grupos.setdefault(regiao_de(c), []).append(c)
        grupos.setdefault(uf_por_codigo[c], []).append(c)
    ordem = [
        "BR",
        *[r for r in REGIOES.values() if r in grupos],
        *[u for u in sorted(UFS) if u in grupos],
    ]
    saida: dict[str, Any] = {}
    for g in ordem:
        saida[g] = {
            col: [_soma([serie.valor(m, c, j) for c in grupos[g]]) for m in serie.meses]
            for j, col in enumerate(serie.colunas)
        }
    return {"meses": serie.meses, "series": saida}


def diferencas(valores: list[int | None]) -> list[int | None]:
    """Diferenças em relação ao recorte anterior; ``null`` continua ``null``."""
    out: list[int | None] = []
    anterior = 0
    for v in valores:
        if v is None:
            out.append(None)
            continue
        out.append(v - anterior)
        anterior = v
    return out


def acumular(deltas: list[int | None]) -> list[int | None]:
    """Inverso de :func:`diferencas`."""
    out: list[int | None] = []
    anterior = 0
    for d in deltas:
        if d is None:
            out.append(None)
            continue
        anterior += d
        out.append(anterior)
    return out


def build_tipo(serie: Serie, coluna: int) -> dict[str, Any]:
    return {
        "meses": serie.meses,
        "municipios": serie.codigos,
        "codificacao": "diferencas",
        "v": [diferencas([serie.valor(m, c, coluna) for m in serie.meses]) for c in serie.codigos],
    }


def build_uf(serie: Serie, uf: str, uf_por_codigo: dict[int, str]) -> dict[str, Any]:
    codigos = [c for c in serie.codigos if uf_por_codigo[c] == uf]
    colunas = [c for c in TIPOS_CIDADE if c in serie.colunas]
    indices = [serie.colunas.index(c) for c in colunas]
    return {
        "uf": uf,
        "meses": serie.meses,
        "colunas": colunas,
        "codificacao": "diferencas",
        "municipios": codigos,
        "v": [
            [diferencas([serie.valor(m, c, j) for m in serie.meses]) for j in indices]
            for c in codigos
        ],
    }


def ausentes(serie: Serie) -> dict[str, list[int]]:
    """Por recorte, os municípios sem linha (ficam null)."""
    out = {}
    for m in serie.meses:
        falta = [c for c in serie.codigos if c not in serie.dados[m]]
        if falta:
            out[m] = falta
    return out


def arquivos_esperados(serie: Serie, ufs: list[str]) -> list[str]:
    return [
        "meta.json",
        "nacional.json",
        *[f"tipo/{slug_tipo(c)}.json" for c in TIPOS_MAPA if c in serie.colunas],
        *[f"uf/{uf}.json" for uf in sorted(ufs)],
    ]


def validate(out_dir: Path, serie: Serie, nacional: dict[str, Any], ufs: list[str]) -> None:
    """Confere que os totais nacionais batem com a soma dos municípios em cada arquivo."""
    import json

    erros = []
    esperados = set(arquivos_esperados(serie, ufs))
    existentes = {str(p.relative_to(out_dir)) for p in out_dir.rglob("*.json")}
    if esperados != existentes:
        erros.append(
            f"arquivos: faltam {sorted(esperados - existentes)}, "
            f"sobram {sorted(existentes - esperados)}"
        )
    n = len(serie.meses)
    regioes = [g for g in REGIOES.values() if g in nacional["series"]]
    for j, col in enumerate(serie.colunas):
        br = nacional["series"]["BR"][col]
        if len(br) != n:
            erros.append(f"nacional BR {col}: {len(br)} valores para {n} recortes")
        soma_regioes = [sum(nacional["series"][g][col][i] for g in regioes) for i in range(n)]
        soma_ufs = [
            sum(nacional["series"][uf][col][i] for uf in UFS if uf in nacional["series"])
            for i in range(n)
        ]
        if soma_regioes != br or soma_ufs != br:
            erros.append(f"nacional {col}: regiões ou UFs não somam o Brasil")
        p = out_dir / "tipo" / f"{slug_tipo(col)}.json"
        if p.exists():
            t = json.loads(p.read_text(encoding="utf-8"))
            if t["municipios"] != serie.codigos or t["meses"] != serie.meses:
                erros.append(f"{p.name}: municípios ou meses diferentes")
            linhas_abs = [acumular(linha) for linha in t["v"]]
            somas = [_soma([linha[i] for linha in linhas_abs]) for i in range(n)]
            if somas != br:
                erros.append(f"tipo/{p.name}: soma dos municípios != Brasil")
    soma_uf = {col: [0] * n for col in serie.colunas}
    for uf in ufs:
        p = out_dir / "uf" / f"{uf}.json"
        if not p.exists():
            continue
        d = json.loads(p.read_text(encoding="utf-8"))
        for linhas in d["v"]:
            for j, col in enumerate(d["colunas"]):
                for i, v in enumerate(acumular(linhas[j])):
                    soma_uf[col][i] += v or 0
    for col in TIPOS_CIDADE:
        if col in serie.colunas and soma_uf[col] != nacional["series"]["BR"][col]:
            erros.append(f"uf/*.json {col}: soma dos municípios != Brasil")
    if erros:
        raise HistoricoError("série histórica inconsistente:\n  " + "\n  ".join(erros))
