"""Verificação e atualização mensal dos dados: python -m pipeline.atualizar.

    python -m pipeline.atualizar --check              # compara o site com o manifesto local
    python -m pipeline.atualizar --check --remote     # atualiza os manifestos antes de comparar
    python -m pipeline.atualizar --check --remote --json  # mesma verificação, saída em JSON
    python -m pipeline.atualizar --dry-run [--mes AAAA-MM]
    python -m pipeline.atualizar --apply [--mes AAAA-MM]

Códigos de saída de --check: 0 = site em dia, 2 = há mês novo da SENATRAN, 1 = erro.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

REPO_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_DIR / "public" / "data"
MANIFEST_DIR = Path(__file__).resolve().parent / "manifest"

SAIDA_EM_DIA = 0
SAIDA_ERRO = 1
SAIDA_MES_NOVO = 2

MES_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")

PY = sys.executable or "python"


class AtualizarError(Exception):
    """Erro ao ler os metadados ou manifestos."""


def ler_json(path: Path) -> dict[str, Any]:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as e:
        raise AtualizarError(f"arquivo não encontrado: {path}") from e
    except json.JSONDecodeError as e:
        raise AtualizarError(f"JSON inválido em {path}: {e}") from e


def mes_do_site(data_dir: Path | None = None) -> str:
    data_dir = data_dir or DATA_DIR
    mes = ler_json(data_dir / "meta.json").get("mes_referencia")
    if not isinstance(mes, str) or not MES_RE.match(mes):
        raise AtualizarError("public/data/meta.json sem 'mes_referencia' válido")
    return mes


def _meses(manifesto: dict[str, Any]) -> dict[str, Any]:
    meses = manifesto.get("months")
    return meses if isinstance(meses, dict) else {}


def meses_senatran(manifesto: dict[str, Any]) -> list[str]:
    """Meses da SENATRAN em formato suportado (xlsx/xls/csv), em ordem."""
    return sorted(m for m, e in _meses(manifesto).items() if e.get("supported", True))


def meses_renavam(manifesto: dict[str, Any]) -> list[str]:
    return sorted(m for m, e in _meses(manifesto).items() if e.get("format") == "zip")


def meses_dimensoes(manifesto: dict[str, Any]) -> list[str]:
    """Meses com todas as dimensões (sem 'faltando')."""
    return sorted(m for m, e in _meses(manifesto).items() if not e.get("faltando"))


def ultimo(meses: list[str]) -> str | None:
    return meses[-1] if meses else None


def _mes_arquivo(path: Path, chave: str) -> str | None:
    if not path.exists():
        return None
    valor = ler_json(path).get(chave)
    return valor if isinstance(valor, str) else None


@dataclass
class Estado:
    """Mês publicado no site e meses disponíveis nos manifestos."""

    site: str
    senatran: str | None
    historico: str | None
    mm: str | None
    dim: str | None
    renavam: str | None
    dimensoes: str | None
    fonte: str = "manifesto local"
    meses_senatran: list[str] = field(default_factory=list)

    @property
    def mes_novo(self) -> bool:
        return self.senatran is not None and self.senatran > self.site

    @property
    def alvo(self) -> str:
        return self.senatran if self.mes_novo and self.senatran else self.site


def carregar_estado(
    data_dir: Path | None = None,
    manifest_dir: Path | None = None,
    senatran_manifesto: dict[str, Any] | None = None,
    fonte: str = "manifesto local",
) -> Estado:
    data_dir = data_dir or DATA_DIR
    manifest_dir = manifest_dir or MANIFEST_DIR
    site = mes_do_site(data_dir)
    sen = senatran_manifesto or ler_json(manifest_dir / "senatran.json")
    meses = meses_senatran(sen)
    hist_meses = []
    hist_path = data_dir / "historico" / "meta.json"
    if hist_path.exists():
        hist_meses = [m for m in ler_json(hist_path).get("meses", []) if isinstance(m, str)]
    return Estado(
        site=site,
        senatran=ultimo(meses),
        historico=ultimo(hist_meses),
        mm=_mes_arquivo(data_dir / "mm" / "indice.json", "mes"),
        dim=_mes_arquivo(data_dir / "dim" / "meta.json", "mes"),
        renavam=ultimo(meses_renavam(ler_json(manifest_dir / "renavam.json"))),
        dimensoes=ultimo(meses_dimensoes(ler_json(manifest_dir / "dimensoes.json"))),
        fonte=fonte,
        meses_senatran=meses,
    )


def buscar_manifesto_remoto() -> dict[str, Any]:
    """Lê a listagem do gov.br e monta o manifesto da SENATRAN sem salvar nada."""
    from pipeline.senatran import manifest

    client = manifest.Client()
    parent = client.listing("")
    listings = {"conteudo-Senatran": parent}
    for p in manifest.discover_listing_paths(parent):
        listings[p] = client.listing(p)
    return manifest.build_manifest(manifest.collect_candidates(listings))


# ----- Passos -----


@dataclass
class Passo:
    nome: str
    comandos: list[list[str]]
    motivo: str


def _pipe(*args: str) -> list[str]:
    return [PY, "-m", "pipeline", *args]


def planejar(estado: Estado, alvo: str, atualizar_manifestos: bool = True) -> list[Passo]:
    """Passos necessários para levar o site até o mês alvo, na ordem de execução."""
    passos: list[Passo] = []
    if atualizar_manifestos:
        passos.append(
            Passo(
                "manifestos",
                [
                    _pipe("manifest"),
                    _pipe("renavam-manifest"),
                    _pipe("dimensoes-manifest"),
                ],
                "busca os meses publicados pela SENATRAN",
            )
        )
    if alvo > estado.site:
        passos.append(
            Passo("senatran", [_pipe("senatran", "--month", alvo)], f"site em {estado.site}")
        )
        passos.append(
            Passo("site", [_pipe("build", "--month", alvo)], f"gera public/data/ para {alvo}")
        )
    if estado.historico is None or alvo > estado.historico:
        passos.append(
            Passo(
                "historico",
                [_pipe("build-historico")],
                f"série histórica até {estado.historico or 'nenhum mês'}",
            )
        )
    if estado.dim is None or alvo > estado.dim:
        if estado.dimensoes is not None and estado.dimensoes >= alvo:
            passos.append(
                Passo(
                    "dim",
                    [_pipe("dimensoes", "--month", alvo), _pipe("build-dim", "--month", alvo)],
                    f"dimensões do site em {estado.dim or 'nenhum mês'}",
                )
            )
        else:
            passos.append(
                Passo(
                    "dim",
                    [],
                    f"aguardando: dimensões de {alvo} ainda não estão no manifesto "
                    f"(último: {estado.dimensoes or 'nenhum'})",
                )
            )
    if estado.mm is None or alvo > estado.mm:
        if estado.renavam is not None and estado.renavam >= alvo:
            passos.append(
                Passo(
                    "renavam",
                    [_pipe("renavam", "--month", alvo), _pipe("marca-modelo", "--month", alvo)],
                    f"marca/modelo do site em {estado.mm or 'nenhum mês'}",
                )
            )
        else:
            passos.append(
                Passo(
                    "renavam",
                    [],
                    f"aguardando: RENAVAM de {alvo} ainda não está no manifesto "
                    f"(último: {estado.renavam or 'nenhum'})",
                )
            )
    return passos


def formatar_comando(cmd: list[str]) -> str:
    partes = ["python" if c == PY else c for c in cmd]
    return " ".join(partes)


# ----- Relatórios -----


def relatorio_check(estado: Estado) -> tuple[str, int]:
    linhas = [
        "Verificação dos dados (SENATRAN)",
        f"  Mês do site (public/data/meta.json): {estado.site}",
        f"  Último mês da SENATRAN ({estado.fonte}): {estado.senatran or 'nenhum'}",
        f"  Série histórica até: {estado.historico or 'nenhum'}",
        (
            f"  Marca/modelo do site: {estado.mm or 'nenhum'} "
            f"(RENAVAM disponível até {estado.renavam or 'nenhum'})"
        ),
        (
            f"  Dimensões do site: {estado.dim or 'nenhum'} "
            f"(disponíveis até {estado.dimensoes or 'nenhum'})"
        ),
    ]
    passos = planejar(estado, estado.alvo)
    if estado.mes_novo:
        linhas.append(f"Resultado: há mês novo da SENATRAN ({estado.senatran}).")
        codigo = SAIDA_MES_NOVO
    elif passos_com_trabalho(passos):
        linhas.append("Resultado: o mês principal está em dia, mas há partes atrasadas.")
        codigo = SAIDA_MES_NOVO
    else:
        linhas.append("Resultado: o site está em dia.")
        codigo = SAIDA_EM_DIA
    if passos_com_trabalho(passos) or any(not p.comandos for p in passos):
        linhas.append(f"Passos para {estado.alvo}:")
        for p in passos:
            if p.nome == "manifestos":
                continue
            marca = "rodaria" if p.comandos else "pendente"
            linhas.append(f"  - {p.nome}: {marca} ({p.motivo})")
    return "\n".join(linhas), codigo


def passos_com_trabalho(passos: list[Passo]) -> list[Passo]:
    return [p for p in passos if p.comandos and p.nome != "manifestos"]


def relatorio_dry_run(estado: Estado, alvo: str) -> str:
    linhas = [f"Simulação para o mês {alvo} (nada é alterado):"]
    passos = planejar(estado, alvo)
    n = 0
    for p in passos:
        if not p.comandos:
            linhas.append(f"  ({p.nome}: {p.motivo})")
            continue
        for cmd in p.comandos:
            n += 1
            linhas.append(f"  {n}. [{p.nome}] {formatar_comando(cmd)}")
    n += 1
    linhas.append(f"  {n}. [verificação] npm run check:data")
    return "\n".join(linhas)


Executar = Callable[[list[str]], int]


def executar_padrao(cmd: list[str]) -> int:
    return subprocess.run(cmd, cwd=REPO_DIR, check=False).returncode


def aplicar(estado: Estado, alvo: str, executar: Executar = executar_padrao) -> int:
    passos = planejar(estado, alvo)
    for p in passos:
        if not p.comandos:
            print(f"[{p.nome}] pulado: {p.motivo}")
            continue
        for cmd in p.comandos:
            print(f"[{p.nome}] {formatar_comando(cmd)}", flush=True)
            codigo = executar(cmd)
            if codigo != 0:
                print(f"[{p.nome}] falhou com código {codigo}", file=sys.stderr)
                return codigo
    print("[verificação] npm run check:data", flush=True)
    return executar(["npm", "run", "check:data"])


def validar_mes(mes: str, estado: Estado) -> str | None:
    if not MES_RE.match(mes):
        return f"mês inválido: {mes} (use AAAA-MM)"
    if estado.meses_senatran and mes not in estado.meses_senatran:
        return f"mês {mes} não está no manifesto da SENATRAN (ou não é suportado)"
    return None


def estado_json(estado: Estado) -> dict[str, Any]:
    """Resumo da verificação em JSON (para automação, como o workflow mensal)."""
    _, codigo = relatorio_check(estado)
    passos = planejar(estado, estado.alvo)
    return {
        "mes_local": estado.site,
        "mes_remoto": estado.senatran,
        "atualizado": codigo == SAIDA_EM_DIA,
        "mes_novo": estado.mes_novo,
        "fonte": estado.fonte,
        "fontes": {
            "historico": estado.historico,
            "marca_modelo": estado.mm,
            "renavam": estado.renavam,
            "dimensoes_site": estado.dim,
            "dimensoes": estado.dimensoes,
        },
        "passos": [
            {
                "nome": p.nome,
                "situacao": "rodaria" if p.comandos else "pendente",
                "motivo": p.motivo,
            }
            for p in passos
            if p.nome != "manifestos"
        ],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m pipeline.atualizar",
        description="Verifica e atualiza os dados do site quando sai um mês novo da SENATRAN.",
    )
    modo = parser.add_mutually_exclusive_group()
    modo.add_argument("--check", action="store_true", help="verifica se há mês novo (padrão)")
    modo.add_argument("--dry-run", action="store_true", help="lista os comandos, sem executar")
    modo.add_argument("--apply", action="store_true", help="executa os passos e npm run check:data")
    parser.add_argument("--mes", help="mês alvo AAAA-MM (padrão: o mais novo da SENATRAN)")
    parser.add_argument(
        "--json",
        action="store_true",
        dest="json_saida",
        help="com --check, escreve o resultado em JSON na saída padrão",
    )
    parser.add_argument(
        "--remote",
        action="store_true",
        help="com --check, consulta a listagem do gov.br sem salvar o manifesto",
    )
    args = parser.parse_args(argv)
    if args.json_saida and (args.dry_run or args.apply):
        parser.error("--json só pode ser usado com --check")

    try:
        if args.check or not (args.dry_run or args.apply):
            if args.remote:
                estado = carregar_estado(
                    senatran_manifesto=buscar_manifesto_remoto(), fonte="gov.br"
                )
            else:
                estado = carregar_estado()
            texto, codigo = relatorio_check(estado)
            if args.json_saida:
                print(json.dumps(estado_json(estado), ensure_ascii=False, indent=2))
            else:
                print(texto)
            return codigo

        estado = carregar_estado()
        alvo = args.mes or estado.senatran or estado.site
        erro = validar_mes(alvo, estado)
        if erro:
            print(erro, file=sys.stderr)
            return SAIDA_ERRO
        if args.dry_run:
            print(relatorio_dry_run(estado, alvo))
            return SAIDA_EM_DIA
        return aplicar(estado, alvo)
    except AtualizarError as e:
        print(f"erro: {e}", file=sys.stderr)
        return SAIDA_ERRO


if __name__ == "__main__":
    sys.exit(main())
