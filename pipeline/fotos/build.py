"""Gera `public/data/mm/fotos.json` a partir de `pipeline/fotos/selecao.json`."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from pipeline.fotos import commons
from pipeline.fotos.commons import FotosError

REPO_DIR = Path(__file__).resolve().parents[2]
INDICE_PATH = REPO_DIR / "public" / "data" / "mm" / "indice.json"
SAIDA_PATH = REPO_DIR / "public" / "data" / "mm" / "fotos.json"


def modelos_do_indice(indice: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """`marca/modelo` (slugs) -> {nome, total, grupo}."""
    m, ma = indice["modelos"], indice["marcas"]
    out = {}
    for i, nome in enumerate(m["nome"]):
        b = m["marca"][i]
        out[f"{ma['slug'][b]}/{m['slug'][i]}"] = {
            "nome": f"{ma['nome'][b]} {nome}",
            "total": m["total"][i],
            "grupo": indice["grupos"][m["grupo"][i]],
        }
    return out


def montar(
    selecao: dict[str, dict[str, str]],
    indice: dict[str, Any],
    cliente: commons.Cliente,
    verificar_miniaturas: bool = True,
) -> tuple[dict[str, Any], list[str]]:
    modelos = modelos_do_indice(indice)
    erros: list[str] = []
    for chave in selecao:
        if chave not in modelos:
            erros.append(f"{chave}: modelo não existe no indice.json")

    entidades = cliente.entidades([v["wikidata"] for v in selecao.values() if "wikidata" in v])
    arquivos: dict[str, str] = {}
    for chave, v in selecao.items():
        arquivo = v.get("arquivo")
        qid = v.get("wikidata")
        if qid:
            e = entidades.get(qid)
            if not e or "missing" in e:
                erros.append(f"{chave}: item {qid} não encontrado no Wikidata")
                continue
            if not commons.eh_veiculo(e):
                erros.append(f"{chave}: item {qid} não é um modelo de veículo (P31)")
            if not arquivo:
                p18 = commons.valores(e, "P18")
                if not p18:
                    erros.append(f"{chave}: item {qid} não tem imagem (P18)")
                    continue
                arquivo = p18[0]
        if not arquivo:
            erros.append(f"{chave}: sem wikidata e sem arquivo")
            continue
        arquivos[chave] = arquivo.replace("_", " ")

    infos = cliente.imagens(list(arquivos.values()))
    fotos: dict[str, dict[str, Any]] = {}
    for chave, arquivo in arquivos.items():
        ii = infos.get(arquivo)
        if not ii:
            erros.append(f"{chave}: arquivo '{arquivo}' não encontrado no Commons")
            continue
        em = ii.get("extmetadata", {})
        licenca = (em.get("LicenseShortName") or {}).get("value")
        if not commons.licenca_livre(licenca):
            erros.append(f"{chave}: licença '{licenca}' não está na lista de licenças livres")
            continue
        if not str(ii.get("mime", "")).startswith("image/") or ii.get("mime") == "image/svg+xml":
            erros.append(f"{chave}: '{arquivo}' não é uma foto ({ii.get('mime')})")
            continue
        url = ii["thumburl"].split("?")[0]
        if verificar_miniaturas and not cliente.miniatura_ok(url):
            erros.append(f"{chave}: miniatura não carrega ({url})")
            continue
        foto: dict[str, Any] = {
            "url": url,
            "largura": ii["thumbwidth"],
            "altura": ii["thumbheight"],
            "autor": commons.limpar_autor((em.get("Artist") or {}).get("value")),
            "licenca": commons.nome_licenca(licenca),
        }
        lic_url = (em.get("LicenseUrl") or {}).get("value")
        if lic_url:
            foto["licencaUrl"] = lic_url.replace("http://", "https://")
        foto["fonte"] = commons.pagina_arquivo(arquivo)
        foto["arquivo"] = arquivo
        if "wikidata" in selecao[chave]:
            foto["wikidata"] = selecao[chave]["wikidata"]
        fotos[chave] = foto

    total_br = sum(v["total"] for v in modelos.values() if v["grupo"] == "veiculo")
    coberto = sum(modelos[k]["total"] for k in fotos if k in modelos)
    saida = {
        "mes": indice["mes"],
        "fonte": "Wikimedia Commons (fotos) e Wikidata (itens dos modelos)",
        "larguraMiniatura": commons.LARGURA,
        "modelosComFoto": len(fotos),
        "coberturaFrota": round(coberto / total_br, 4) if total_br else 0,
        "modelos": dict(sorted(fotos.items())),
    }
    return saida, erros


def gerar(cliente: commons.Cliente | None = None, saida: Path = SAIDA_PATH) -> dict[str, Any]:
    indice = json.loads(INDICE_PATH.read_text(encoding="utf-8"))
    dados, erros = montar(commons.carregar_selecao(), indice, cliente or commons.Cliente())
    if erros:
        raise FotosError("\n".join(erros))
    saida.write_text(
        json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    return dados
