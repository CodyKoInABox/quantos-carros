import json
from pathlib import Path

import pytest
from pipeline import atualizar as A


def _escrever(path: Path, dados: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(dados), encoding="utf-8")


@pytest.fixture
def repo(tmp_path: Path) -> tuple[Path, Path]:
    data = tmp_path / "data"
    man = tmp_path / "manifest"
    _escrever(data / "meta.json", {"mes_referencia": "2026-10"})
    _escrever(data / "historico" / "meta.json", {"meses": ["2025-12", "2026-09", "2026-10"]})
    _escrever(data / "mm" / "indice.json", {"mes": "2026-10"})
    _escrever(data / "dim" / "meta.json", {"mes": "2026-10"})
    _escrever(
        man / "senatran.json",
        {"months": {"2026-09": {"supported": True}, "2026-10": {"supported": True}}},
    )
    _escrever(man / "renavam.json", {"months": {"2026-10": {"format": "zip"}}})
    _escrever(man / "dimensoes.json", {"months": {"2026-10": {"dimensoes": {}, "faltando": []}}})
    return data, man


def test_check_em_dia(repo):
    data, man = repo
    estado = A.carregar_estado(data, man)
    texto, codigo = A.relatorio_check(estado)
    assert codigo == A.SAIDA_EM_DIA
    assert "está em dia" in texto
    assert estado.site == "2026-10"


def test_check_mes_novo(repo):
    data, man = repo
    _escrever(
        man / "senatran.json",
        {
            "months": {
                "2026-10": {"supported": True},
                "2026-11": {"supported": True},
                "2026-12": {"supported": False},
            }
        },
    )
    _escrever(man / "renavam.json", {"months": {"2026-11": {"format": "zip"}}})
    _escrever(man / "dimensoes.json", {"months": {"2026-11": {"faltando": []}}})
    estado = A.carregar_estado(data, man)
    texto, codigo = A.relatorio_check(estado)
    assert codigo == A.SAIDA_MES_NOVO
    assert estado.senatran == "2026-11"  # 2026-12 não é suportado
    for nome in ("senatran", "site", "historico", "dim", "renavam"):
        assert f"- {nome}: rodaria" in texto


def test_check_partes_atrasadas(repo):
    data, man = repo
    _escrever(data / "mm" / "indice.json", {"mes": "2026-09"})
    estado = A.carregar_estado(data, man)
    texto, codigo = A.relatorio_check(estado)
    assert codigo == A.SAIDA_MES_NOVO
    assert "- renavam: rodaria" in texto
    assert "- senatran" not in texto


def test_fonte_aguardando(repo):
    data, man = repo
    estado = A.carregar_estado(data, man)
    passos = {p.nome: p for p in A.planejar(estado, "2026-11")}
    assert passos["dim"].comandos == []
    assert "aguardando" in passos["renavam"].motivo


def test_dry_run_ordem(repo):
    data, man = repo
    estado = A.carregar_estado(data, man)
    texto = A.relatorio_dry_run(estado, "2026-11")
    comandos = [linha.split("] ", 1)[1] for linha in texto.splitlines() if "] " in linha]
    assert comandos == [
        "python -m pipeline manifest",
        "python -m pipeline renavam-manifest",
        "python -m pipeline dimensoes-manifest",
        "python -m pipeline senatran --month 2026-11",
        "python -m pipeline build --month 2026-11",
        "python -m pipeline build-historico",
        "npm run check:data",
    ]


def test_apply_para_na_falha(repo):
    data, man = repo
    estado = A.carregar_estado(data, man)
    chamados: list[list[str]] = []

    def executar(cmd):
        chamados.append(cmd)
        return 3 if "build" in cmd else 0

    assert A.aplicar(estado, "2026-11", executar) == 3
    assert chamados[-1][3] == "build"


def test_apply_termina_com_check_data(repo):
    data, man = repo
    estado = A.carregar_estado(data, man)
    chamados: list[list[str]] = []

    def executar(cmd):
        chamados.append(cmd)
        return 0

    assert A.aplicar(estado, "2026-10", executar) == 0
    assert chamados[-1] == ["npm", "run", "check:data"]


def test_cli_check_e_erros(repo, monkeypatch, capsys):
    data, man = repo
    monkeypatch.setattr(A, "DATA_DIR", data)
    monkeypatch.setattr(A, "MANIFEST_DIR", man)
    assert A.main(["--check"]) == 0
    assert A.main(["--dry-run", "--mes", "2026-1"]) == A.SAIDA_ERRO
    assert A.main(["--dry-run", "--mes", "2030-01"]) == A.SAIDA_ERRO
    (data / "meta.json").write_text("{}", encoding="utf-8")
    assert A.main(["--check"]) == A.SAIDA_ERRO
    capsys.readouterr()


def test_cli_remote_usa_manifesto_remoto(repo, monkeypatch, capsys):
    data, man = repo
    monkeypatch.setattr(A, "DATA_DIR", data)
    monkeypatch.setattr(A, "MANIFEST_DIR", man)
    monkeypatch.setattr(
        A, "buscar_manifesto_remoto", lambda: {"months": {"2026-11": {"supported": True}}}
    )
    assert A.main(["--check", "--remote"]) == A.SAIDA_MES_NOVO
    assert "(gov.br)" in capsys.readouterr().out


def test_json_em_dia(repo):
    data, man = repo
    dados = A.estado_json(A.carregar_estado(data, man))
    assert dados["mes_local"] == "2026-10"
    assert dados["mes_remoto"] == "2026-10"
    assert dados["atualizado"] is True
    assert dados["mes_novo"] is False
    assert dados["fontes"] == {
        "historico": "2026-10",
        "marca_modelo": "2026-10",
        "renavam": "2026-10",
        "dimensoes_site": "2026-10",
        "dimensoes": "2026-10",
    }
    assert dados["passos"] == []


def test_json_mes_novo(repo):
    data, man = repo
    _escrever(
        man / "senatran.json",
        {"months": {"2026-10": {"supported": True}, "2026-11": {"supported": True}}},
    )
    dados = A.estado_json(A.carregar_estado(data, man))
    assert dados["mes_local"] == "2026-10"
    assert dados["mes_remoto"] == "2026-11"
    assert dados["atualizado"] is False
    assert dados["mes_novo"] is True
    passos = {p["nome"]: p["situacao"] for p in dados["passos"]}
    assert passos["senatran"] == "rodaria"
    assert passos["dim"] == "pendente"  # dimensões de 2026-11 ainda não publicadas


def test_json_partes_atrasadas(repo):
    data, man = repo
    _escrever(data / "mm" / "indice.json", {"mes": "2026-09"})
    dados = A.estado_json(A.carregar_estado(data, man))
    assert dados["mes_novo"] is False
    assert dados["atualizado"] is False
    assert dados["fontes"]["marca_modelo"] == "2026-09"


def test_cli_json_stdout_so_json(repo, monkeypatch, capsys):
    data, man = repo
    monkeypatch.setattr(A, "DATA_DIR", data)
    monkeypatch.setattr(A, "MANIFEST_DIR", man)
    monkeypatch.setattr(
        A, "buscar_manifesto_remoto", lambda: {"months": {"2026-11": {"supported": True}}}
    )
    assert A.main(["--check", "--remote", "--json"]) == A.SAIDA_MES_NOVO
    dados = json.loads(capsys.readouterr().out)
    assert dados["mes_remoto"] == "2026-11"
    assert dados["fonte"] == "gov.br"
    assert dados["atualizado"] is False
    with pytest.raises(SystemExit) as e:
        A.main(["--apply", "--json"])
    assert e.value.code == 2
