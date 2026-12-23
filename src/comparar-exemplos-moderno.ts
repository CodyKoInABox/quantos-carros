/**
 * Estados vazios modernos de `#/comparar` e Duelo (`#/comparar/modelos`).
 * Sugestões em 1 toque com dados reais (capitais/destaques; duelos carros≠motos).
 * Estilos: `comparar-exemplos-moderno.css` (não editar style.css / main.ts).
 */

import "./comparar-exemplos-moderno.css";

import { hashComparar } from "./comparar";
import {
  PARES_COMPARAR_MODELOS,
  PARES_COMPARAR_MUNICIPIOS,
} from "./comparar-ranking-ux";
import { NOME_SEM_MODELO_INFORMADO } from "./dados-mm";
import {
  chaveEhSemModeloInformado,
  hashDuelo,
  mapaModelosDuelo,
  resolverDuelosPopulares,
  type GrupoDuelo,
} from "./duelo-sugestoes";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import { CAPITAIS } from "./regiao-estado-base";

/** Chips primários visíveis no estado vazio (divulgação progressiva). */
export const MAX_CHIPS_PRIMARIOS = 3;

/** Máximo por grupo (carros / motos) na faixa principal do Duelo. */
export const MAX_CHIPS_DUELO_POR_GRUPO = 2;

export interface ChipExemploModerno {
  href: string;
  rotulo: string;
  /** Só no Duelo: mantém carros e motos em faixas distintas. */
  grupo?: GrupoDuelo;
}

/**
 * Pares curados de capitais e cidades de destaque (códigos IBGE reais).
 * Usados no estado vazio de `#/comparar` sem seleção.
 */
export const PARES_COMPARAR_CAPITAIS_DESTAQUE: readonly {
  codigos: readonly [string, string];
  rotulo: string;
}[] = [
  {
    codigos: [CAPITAIS.SP!, CAPITAIS.RJ!],
    rotulo: "São Paulo × Rio de Janeiro",
  },
  {
    codigos: [CAPITAIS.PR!, CAPITAIS.RS!],
    rotulo: "Curitiba × Porto Alegre",
  },
  {
    codigos: [CAPITAIS.MG!, CAPITAIS.BA!],
    rotulo: "Belo Horizonte × Salvador",
  },
  {
    codigos: [CAPITAIS.DF!, CAPITAIS.GO!],
    rotulo: "Brasília × Goiânia",
  },
  {
    codigos: [CAPITAIS.CE!, CAPITAIS.PE!],
    rotulo: "Fortaleza × Recife",
  },
  {
    codigos: [CAPITAIS.SC!, CAPITAIS.AM!],
    rotulo: "Florianópolis × Manaus",
  },
  // Cidades de destaque (não capitais), já usadas no comparador clássico.
  {
    codigos: ["3509502", "3518800"],
    rotulo: "Campinas × Guarulhos",
  },
];

function rotuloTemSemModelo(rotulo: string): boolean {
  const r = rotulo.trim().toLowerCase();
  return (
    r === NOME_SEM_MODELO_INFORMADO.toLowerCase() ||
    r.includes("sem modelo informado") ||
    r.includes("sem-modelo-informado")
  );
}

function chipSeguroDuelo(chip: ChipExemploModerno): boolean {
  if (!chip.href.includes("/comparar/modelos")) return false;
  if (rotuloTemSemModelo(chip.rotulo)) return false;
  // Extrai slugs do hash `…?itens=a,b`
  const q = chip.href.indexOf("?");
  if (q < 0) return false;
  const itens = new URLSearchParams(chip.href.slice(q + 1)).get("itens");
  if (!itens) return false;
  const partes = itens
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (partes.length !== 2 || partes[0] === partes[1]) return false;
  return (
    !chaveEhSemModeloInformado(partes[0]!) &&
    !chaveEhSemModeloInformado(partes[1]!)
  );
}

/**
 * Gera chips de municípios (capitais + destaques + pares populares),
 * filtrados pelo predicado `existe` (ex.: presença em `dados.municipios`).
 */
export function gerarSugestoesMunicipiosComparar(
  existe: (codigo: string) => boolean,
  limite = 8,
): ChipExemploModerno[] {
  const max = Number.isFinite(limite) && limite > 0 ? Math.floor(limite) : 8;
  const vistos = new Set<string>();
  const out: ChipExemploModerno[] = [];

  const tentar = (codigos: readonly [string, string], rotulo: string) => {
    if (out.length >= max) return;
    const [a, b] = codigos;
    if (!a || !b || a === b) return;
    if (!existe(a) || !existe(b)) return;
    const chave = [a, b].sort().join("\0");
    if (vistos.has(chave)) return;
    vistos.add(chave);
    out.push({ href: hashComparar([a, b]), rotulo });
  };

  for (const p of PARES_COMPARAR_CAPITAIS_DESTAQUE) {
    tentar(p.codigos, p.rotulo);
  }
  for (const p of PARES_COMPARAR_MUNICIPIOS) {
    tentar(p.codigos, p.rotulo);
  }
  return out;
}

type ExisteOuIndice =
  Pick<IndiceMM, "marcas" | "modelos"> | ((chave: string) => boolean);

function predicadoExiste(
  indiceOuExiste: ExisteOuIndice,
): (chave: string) => boolean {
  if (typeof indiceOuExiste === "function") return indiceOuExiste;
  const mapa = mapaModelosDuelo(indiceOuExiste);
  return (chave: string) => {
    if (chaveEhSemModeloInformado(chave)) return false;
    return mapa.has(chave);
  };
}

/**
 * Gera duelos reais separados por grupo. Nunca mistura carros e motos;
 * nunca inclui {@link NOME_SEM_MODELO_INFORMADO}.
 */
export function gerarSugestoesDueloPorGrupo(
  indiceOuExiste: ExisteOuIndice,
  limitePorGrupo = 4,
): { carros: ChipExemploModerno[]; motos: ChipExemploModerno[] } {
  const max =
    Number.isFinite(limitePorGrupo) && limitePorGrupo > 0
      ? Math.floor(limitePorGrupo)
      : 4;
  const existe = predicadoExiste(indiceOuExiste);
  const vistos = new Set<string>();

  const coletar = (grupo: GrupoDuelo): ChipExemploModerno[] => {
    const out: ChipExemploModerno[] = [];
    const add = (itens: readonly [string, string], rotulo: string) => {
      if (out.length >= max) return;
      const [a, b] = itens;
      if (!a || !b || a === b) return;
      if (chaveEhSemModeloInformado(a) || chaveEhSemModeloInformado(b)) return;
      if (rotuloTemSemModelo(rotulo)) return;
      if (!existe(a) || !existe(b)) return;
      const chave = [a, b]
        .map((c) => c.toLowerCase())
        .sort()
        .join("\0");
      if (vistos.has(chave)) return;
      vistos.add(chave);
      const chip: ChipExemploModerno = {
        href: hashDuelo([a, b]),
        rotulo,
        grupo,
      };
      if (!chipSeguroDuelo(chip)) return;
      out.push(chip);
    };

    for (const d of resolverDuelosPopulares(indiceOuExiste, grupo)) {
      add(d.itens, d.rotulo);
    }
    for (const p of PARES_COMPARAR_MODELOS) {
      if (p.grupo !== grupo) continue;
      add(p.itens, p.rotulo);
    }
    return out;
  };

  return { carros: coletar("carros"), motos: coletar("motos") };
}

function htmlListaChips(
  chips: readonly ChipExemploModerno[],
  classeUl = "cmp-ex-moderno-lista",
): string {
  if (!chips.length) return "";
  const itens = chips
    .map(
      (c) =>
        `<li><a class="cmp-exemplo preset-chip cmp-ex-moderno-chip" href="${esc(c.href)}">${esc(c.rotulo)}</a></li>`,
    )
    .join("");
  return `<ul class="${esc(classeUl)}">${itens}</ul>`;
}

function htmlFaixaPrimariaEMais(
  rotulo: string,
  chips: readonly ChipExemploModerno[],
  maxPrimarios: number,
  attrs = "",
): string {
  if (!chips.length) return "";
  const primarios = chips.slice(0, maxPrimarios);
  const extras = chips.slice(maxPrimarios);
  const extraAttr = attrs.trim() ? " " + attrs.trim() : "";
  let html =
    `<div class="cmp-ex-moderno-faixa cmp-sugestoes-vazias"${extraAttr} role="group" aria-label="${esc(rotulo)}">` +
    `<span class="cmp-ex-moderno-rotulo">${esc(rotulo)}</span>` +
    htmlListaChips(primarios) +
    `</div>`;
  if (extras.length) {
    html +=
      `<details class="cmp-ex-moderno-mais">` +
      `<summary>Mais sugestões</summary>` +
      htmlListaChips(extras) +
      `</details>`;
  }
  return html;
}

/**
 * Markup do estado vazio de `#/comparar` (sem cidades selecionadas).
 * Poucos chips visíveis; o restante sob `<details>`.
 */
export function htmlExemplosCompararVazio(
  existe: (codigo: string) => boolean,
  limitePrimarios = MAX_CHIPS_PRIMARIOS,
): string {
  const chips = gerarSugestoesMunicipiosComparar(existe);
  if (!chips.length) return "";
  const max =
    Number.isFinite(limitePrimarios) && limitePrimarios > 0
      ? Math.floor(limitePrimarios)
      : MAX_CHIPS_PRIMARIOS;
  return (
    `<section class="cmp-ex-moderno cmp-exemplos cmp-populares rm-presets" aria-label="Sugestões rápidas">` +
    `<p class="cmp-ex-moderno-intro">Compare capitais e cidades de destaque em 1 toque</p>` +
    htmlFaixaPrimariaEMais("Capitais e destaques", chips, max) +
    `</section>`
  );
}

/**
 * Markup do estado vazio do Duelo: faixas **separadas** de carros e motos.
 * Nunca mistura grupos; nunca sugere {@link NOME_SEM_MODELO_INFORMADO}.
 */
export function htmlExemplosDueloVazio(
  indiceOuExiste: ExisteOuIndice,
  limitePorGrupo = MAX_CHIPS_DUELO_POR_GRUPO,
): string {
  const { carros, motos } = gerarSugestoesDueloPorGrupo(
    indiceOuExiste,
    Math.max(limitePorGrupo, 4),
  );
  if (!carros.length && !motos.length) return "";
  const max =
    Number.isFinite(limitePorGrupo) && limitePorGrupo > 0
      ? Math.floor(limitePorGrupo)
      : MAX_CHIPS_DUELO_POR_GRUPO;

  const faixaGrupo = (grupo: GrupoDuelo, chips: ChipExemploModerno[]) => {
    if (!chips.length) return "";
    const rotulo = grupo === "carros" ? "Duelos de carros" : "Duelos de motos";
    const primarios = chips.slice(0, max);
    const extras = chips.slice(max);
    let html =
      `<div class="cmp-ex-moderno-faixa cmp-sugestoes-vazias" data-grupo="${esc(grupo)}" role="group" aria-label="${esc(rotulo)}">` +
      `<span class="cmp-ex-moderno-rotulo">${esc(rotulo)}</span>` +
      htmlListaChips(primarios) +
      `</div>`;
    if (extras.length) {
      html +=
        `<details class="cmp-ex-moderno-mais" data-grupo="${esc(grupo)}">` +
        `<summary>Mais ${esc(grupo)}</summary>` +
        htmlListaChips(extras) +
        `</details>`;
    }
    return html;
  };

  return (
    `<section class="cmp-ex-moderno cmp-exemplos cmp-populares rm-presets" aria-label="Sugestões rápidas">` +
    `<p class="cmp-ex-moderno-intro">Duelos reais · carros e motos em faixas separadas</p>` +
    faixaGrupo("carros", carros) +
    faixaGrupo("motos", motos) +
    `</section>`
  );
}
