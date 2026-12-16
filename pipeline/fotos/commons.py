"""Fotos dos modelos mais comuns: Wikidata (item + imagem P18) e Wikimedia Commons (licença/autor).

A escolha de qual item/arquivo representa cada modelo é revisada à mão e fica em
`pipeline/fotos/selecao.json` (chave `marca/modelo`, com o slug de cada um):

- `wikidata`: item do modelo no Wikidata. Precisa ser um modelo de veículo (P31) e ter imagem (P18).
- `arquivo`: arquivo do Commons usado no lugar do P18, quando o P18 não serve (outra geração,
  outra carroceria, licença fora da lista) ou quando o modelo não tem item com imagem.

`python -m pipeline fotos` confere tudo de novo (tipo do item, licença livre, miniatura acessível)
e grava `public/data/mm/fotos.json`, usado pelas páginas de modelo, marca, ranking e cidade.
"""

from __future__ import annotations

import html
import json
import re
import time
from pathlib import Path
from typing import Any
from urllib.parse import quote

import requests

USER_AGENT = "quantos-carros/1.0 (https://github.com/CodyKoInABox/quantos-carros)"
WD_API = "https://www.wikidata.org/w/api.php"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
LARGURA = 500  # largura pedida da miniatura (o Commons arredonda para um tamanho padrão)
PAUSA = 0.3  # segundos entre chamadas

SELECAO_PATH = Path(__file__).resolve().parent / "selecao.json"

# P31 aceitos: modelos/séries de carro, moto, caminhão, ônibus e veículo em geral.
CLASSES_VEICULO = {
    "Q3231690",  # car model
    "Q59773381",  # car model series
    "Q23866334",  # motorcycle model
    "Q71310524",  # motorcycle model series
    "Q21546143",  # truck model
    "Q29048322",  # vehicle model
    "Q29048319",  # vehicle model series
    "Q23867828",  # scooter model
    "Q23038372",  # bus bodywork model
    "Q23039057",  # bus model
    "Q23034867",  # bus chassis model
    "Q811701",  # model series
    "Q10929058",  # product model
    "Q34493",  # motorcycle
    "Q193234",  # motor scooter
    "Q215601",  # pickup truck
    "Q1420",  # car
    "Q167270",  # trademark (ex.: Mobylette, também classificado como motorcycle model)
}

# Licenças livres aceitas (LicenseShortName do Commons), com o nome mostrado no site.
LICENCAS = {
    "CC0": "CC0",
    "Public domain": "Domínio público",
}
_CC = re.compile(r"^CC BY(?:-SA)? \d\.\d(?: [a-z]{2})?$")


class FotosError(RuntimeError):
    pass


def licenca_livre(nome: str | None) -> bool:
    if not nome:
        return False
    return nome in LICENCAS or bool(_CC.match(nome))


def nome_licenca(nome: str) -> str:
    return LICENCAS.get(nome, nome)


def limpar_autor(valor: str | None) -> str:
    """Tira as tags HTML do campo Artist e normaliza espaços."""
    if not valor:
        return "Autor não informado"
    texto = re.sub(r"<br\s*/?>", "; ", valor)
    texto = re.sub(r"<[^>]+>", "", texto)
    texto = html.unescape(texto).replace("\xa0", " ")
    texto = re.sub(r"\s+", " ", texto).strip()
    # assinaturas com data: "Fulano (talk) 21:59, 19 February 2017 (UTC)"
    texto = re.sub(r"\s*\((?:talk|discussão|Diskussion)\).*$", "", texto)
    texto = re.sub(r"\s+\d{1,2}:\d{2},\s.*$", "", texto)
    texto = re.sub(r";\s*;+", ";", texto).strip("; ")
    texto = re.sub(r"^©\s*", "", texto)
    texto = re.sub(r"^User:", "", texto)
    return texto or "Autor não informado"


def pagina_arquivo(arquivo: str) -> str:
    return "https://commons.wikimedia.org/wiki/File:" + quote(
        arquivo.replace(" ", "_"), safe=":/,()'!*"
    )


class Cliente:
    def __init__(self, session: requests.Session | None = None, pausa: float = PAUSA) -> None:
        self.session = session or requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT})
        self.pausa = pausa

    def get(self, url: str, params: dict[str, Any]) -> dict[str, Any]:
        ultimo = ""
        for tentativa in range(5):
            try:
                resp = self.session.get(url, params={**params, "format": "json"}, timeout=60)
                if resp.status_code == 200:
                    dados = resp.json()
                    if "error" not in dados:
                        time.sleep(self.pausa)
                        return dados
                    ultimo = str(dados["error"].get("code"))
                else:
                    ultimo = f"HTTP {resp.status_code}"
            except (requests.RequestException, ValueError) as e:
                ultimo = str(e)
            time.sleep(2 * (tentativa + 1))
        raise FotosError(f"falha ao consultar {url}: {ultimo}")

    def entidades(self, ids: list[str]) -> dict[str, dict[str, Any]]:
        out: dict[str, dict[str, Any]] = {}
        ids = sorted(set(ids))
        for i in range(0, len(ids), 50):
            d = self.get(
                WD_API,
                {
                    "action": "wbgetentities",
                    "ids": "|".join(ids[i : i + 50]),
                    "props": "claims|labels",
                    "languages": "pt|en",
                },
            )
            out.update(d.get("entities", {}))
        return out

    def imagens(self, arquivos: list[str], largura: int = LARGURA) -> dict[str, dict[str, Any]]:
        """imageinfo (+extmetadata) de cada arquivo; chave = nome do arquivo com espaços."""
        out: dict[str, dict[str, Any]] = {}
        arquivos = sorted({a.replace("_", " ") for a in arquivos})
        for i in range(0, len(arquivos), 40):
            d = self.get(
                COMMONS_API,
                {
                    "action": "query",
                    "titles": "|".join("File:" + a for a in arquivos[i : i + 40]),
                    "prop": "imageinfo",
                    "iiprop": "url|size|mime|extmetadata",
                    "iiurlwidth": largura,
                    "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl",
                    "formatversion": 2,
                },
            )
            for p in d.get("query", {}).get("pages", []):
                if "imageinfo" in p:
                    out[p["title"][5:]] = p["imageinfo"][0]
        return out

    def miniatura_ok(self, url: str) -> bool:
        try:
            resp = self.session.get(url, timeout=60, stream=True)
            ok = resp.status_code == 200 and resp.headers.get("Content-Type", "").startswith(
                "image/"
            )
            resp.close()
            time.sleep(self.pausa)
            return ok
        except requests.RequestException:
            return False


def valores(entidade: dict[str, Any], prop: str) -> list[Any]:
    return [
        c["mainsnak"].get("datavalue", {}).get("value")
        for c in entidade.get("claims", {}).get(prop, [])
        if c["mainsnak"].get("snaktype") == "value"
    ]


def eh_veiculo(entidade: dict[str, Any]) -> bool:
    return any(
        isinstance(v, dict) and v.get("id") in CLASSES_VEICULO for v in valores(entidade, "P31")
    )


def carregar_selecao(path: Path = SELECAO_PATH) -> dict[str, dict[str, str]]:
    return json.loads(path.read_text(encoding="utf-8"))
