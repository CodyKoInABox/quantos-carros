"""Normalização de marca/modelo do RENAVAM: marca -> modelo -> versão.

A coluna "Marca Modelo" mistura grafias e prefixos: `VW/GOL 1.0`, `I/TOYOTA HILUX CD4X4 SRV`,
`CHEV/ONIX 10MT LT2`, `SR/RANDON SR CA`, `MERCEDES BENZ` (sem barra). Aqui ela vira:

- **marca** canônica (`VOLKSWAGEN`), com nome para exibir ("Volkswagen");
- **modelo** base (`GOL`), por regras revisadas para os modelos mais comuns e uma heurística
  (primeira palavra) para o resto;
- **versão**: o texto do modelo como publicado (`GOL 1.0`), sem a marca;
- atributos: importado (`I/`, `IMP/`) e grupo (veículo, reboque, máquina, sem informação).

As tabelas ficam em `tabelas/marcas.json` e `tabelas/modelos.json`.
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

TABELAS = Path(__file__).resolve().parent / "tabelas"

SEM_INFORMACAO = "SEM INFORMACAO"

# Prefixo antes da barra -> (grupo, importado). A marca vem logo depois da barra.
PREFIXOS = {
    "I": ("veiculo", True),
    "IMP": ("veiculo", True),
    "R": ("reboque", False),
    "SR": ("reboque", False),
    "REB": ("reboque", False),
    "M.A.": ("maquina", False),
    "MA": ("maquina", False),
    "MR": ("maquina", False),
    "MON": ("veiculo", False),
    "SC": ("veiculo", False),
    # Importador: "JTA/SUZUKI EN125 YES", "JTA/ZONTES 350E".
    "JTA": ("veiculo", True),
}

GRUPOS = ("veiculo", "reboque", "maquina", "sem_informacao")


@dataclass(frozen=True)
class Versao:
    bruto: str
    marca: str
    modelo: str
    versao: str
    importado: bool
    grupo: str


def _sem_acento(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


def limpar(texto: str) -> str:
    """Maiúsculas, sem aspas soltas e com espaços simples."""
    s = texto.replace('"', " ").upper()
    return re.sub(r"\s+", " ", s).strip()


@lru_cache(maxsize=1)
def _marcas() -> dict:
    return json.loads((TABELAS / "marcas.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def _modelos() -> dict:
    raw = json.loads((TABELAS / "modelos.json").read_text(encoding="utf-8"))
    regras = {
        marca: [(re.compile(p), base) for p, base in lista]
        for marca, lista in raw["regras"].items()
    }
    return {
        "regras": regras,
        "remover_digitos": set(raw["remover_digitos"]),
        "ignorar_inicio": set(raw["ignorar_inicio"]),
        "nomes": raw["nomes"],
    }


def marca_canonica(marca: str) -> str:
    m = limpar(marca)
    return _marcas()["apelidos"].get(m, m)


def _separar_marca(texto: str) -> tuple[str, str]:
    """("MERCEDES BENZ", "ATEGO 1719") a partir de "MERCEDES BENZ ATEGO 1719"."""
    for multi in _marcas()["multipalavra"]:
        if texto == multi or texto.startswith(multi + " "):
            return multi, texto[len(multi) :].strip()
    primeira, _, resto = texto.partition(" ")
    return primeira, resto.strip()


def modelo_base(marca: str, versao: str) -> str:
    """Modelo base da versão: regras revisadas da marca, depois a heurística."""
    t = _modelos()
    for padrao, base in t["regras"].get(marca, []):
        m = padrao.search(versao)
        if m:
            return m.expand(base).strip()
    palavras = versao.split(" ")
    while len(palavras) > 1 and palavras[0] in t["ignorar_inicio"]:
        palavras = palavras[1:]
    base = palavras[0].strip(".,;:-+") if palavras else ""
    if marca in t["remover_digitos"]:
        m = re.fullmatch(r"([A-Z]{1,4})\d{2,4}[A-Z]?", base)
        if m:
            base = m.group(1)
    return base or "(SEM MODELO)"


def normalizar(bruto: str) -> Versao:
    s = limpar(bruto)
    if not s or _sem_acento(s) in {"SEM INFORMACAO", "NAO IDENTIFICADO", "NAO SE APLICA"}:
        return Versao(bruto, SEM_INFORMACAO, SEM_INFORMACAO, "", False, "sem_informacao")
    grupo, importado = "veiculo", False
    if "/" in s:
        cabeca, _, cauda = s.partition("/")
        cabeca, cauda = cabeca.strip(), cauda.strip()
        if cabeca in PREFIXOS:
            grupo, importado = PREFIXOS[cabeca]
            marca, versao = _separar_marca(cauda)
        else:
            marca, versao = cabeca, cauda
    else:
        marca, versao = _separar_marca(s)
    if "-" in marca and marca not in _marcas()["apelidos"]:
        # "JTA-SUZUKI GSX-S750": o prefixo do importador vem colado na marca.
        antes, _, depois = marca.partition("-")
        if antes in _marcas()["apelidos"] and depois:
            marca = depois
    marca = marca_canonica(marca)
    # "GM/CHEVROLET C10", "JTA/SUZUKI EN125 YES": a marca repetida no começo do modelo.
    primeira, _, resto = versao.partition(" ")
    if resto and marca_canonica(primeira) == marca:
        versao = resto.strip()
    modelo = modelo_base(marca, versao) if versao else "(SEM MODELO)"
    return Versao(bruto, marca, modelo, versao, importado, grupo)


def _titulo(palavra: str, siglas: set[str]) -> str:
    partes = re.split(r"([- ])", palavra)
    out = []
    for p in partes:
        if (
            p in ("-", " ", "")
            or p in siglas
            or any(c.isdigit() for c in p)
            or len(p) <= 2
            or len(p) == 3
            and not re.search(r"[AEIOU]", p)
        ):
            out.append(p)
        else:
            out.append(p[:1] + p[1:].lower())
    return "".join(out)


def nome_marca(marca: str) -> str:
    t = _marcas()
    return t["nomes"].get(marca) or _titulo(marca, set(t["siglas"]))


def nome_modelo(marca: str, modelo: str) -> str:
    t = _modelos()
    nome = t["nomes"].get(f"{marca}|{modelo}") or t["nomes"].get(modelo)
    return nome or _titulo(modelo, set(_marcas()["siglas"]))
