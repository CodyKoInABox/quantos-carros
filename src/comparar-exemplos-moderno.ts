/**
 * Estados vazios modernos de `#/comparar` e Duelo (`#/comparar/modelos`).
 * Exemplos em 1 toque organizados por intenção (Cidades, Estados, Regiões,
 * Marcas de carros ≠ Marcas de motos). Estilos: `comparar-exemplos-moderno.css`
 * (não editar style.css / main.ts).
 */

import "./comparar-exemplos-moderno.css";

import { hashComparar } from "./comparar";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import {
  PARES_COMPARAR_ESTADOS,
  PARES_COMPARAR_MARCAS,
  PARES_COMPARAR_MODELOS,
  PARES_COMPARAR_MUNICIPIOS,
  PARES_COMPARAR_REGIOES,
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

/** Chips primários visíveis por faixa (divulgação progressiva). */
export const MAX_CHIPS_PRIMARIOS = 3;

/** Máximo por grupo (carros / motos) na faixa principal do Duelo. */
export const MAX_CHIPS_DUELO_POR_GRUPO = 2;

/** Máximo visível nas faixas secundárias (estados, regiões, marcas). */
export const MAX_CHIPS_INTENCAO = 2;

/**
 * Intenção didática do exemplo — o que o duelo compara.
 * Marcas de carros e de motos ficam sempre em intenções distintas.
 */
export type IntencaoExemploComparar =
  "cidades" | "estados" | "regioes" | "marcas-carros" | "marcas-motos";

/** Rótulos claros na UI (títulos de faixa). */
export const ROTULOS_INTENCAO_EXEMPLO: Record<IntencaoExemploComparar, string> =
  {
    cidades: "Cidades",
    estados: "Estados",
    regioes: "Regiões",
    "marcas-carros": "Marcas de carros",
    "marcas-motos": "Marcas de motos",
  };

/** Ordem de exibição no estado vazio de `#/comparar`. */
export const ORDEM_INTENCOES_EXEMPLO: readonly IntencaoExemploComparar[] = [
  "cidades",
  "estados",
  "regioes",
  "marcas-carros",
  "marcas-motos",
];

/**
 * Slugs de marcas tratadas como duelo de motos nos exemplos curados.
 * Nunca misturar com pares de carros na mesma faixa.
 */
const SLUGS_MARCAS_MOTOS = new Set(["honda", "yamaha", "suzuki", "kawasaki"]);

export interface ChipExemploModerno {
  href: string;
  rotulo: string;
  /** Duelo de modelos ou faixa de marcas: carros ≠ motos. */
  grupo?: GrupoDuelo;
  /** Intenção territorial / marcas no hub de `#/comparar`. */
  intencao?: IntencaoExemploComparar;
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

function itensDoHash(href: string): string[] {
  const q = href.indexOf("?");
  if (q < 0) return [];
  const itens = new URLSearchParams(href.slice(q + 1)).get("itens");
  if (!itens) return [];
  return itens
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function chipSeguroDuelo(chip: ChipExemploModerno): boolean {
  if (!chip.href.includes("/comparar/modelos")) return false;
  if (rotuloTemSemModelo(chip.rotulo)) return false;
  const partes = itensDoHash(chip.href);
  if (partes.length !== 2 || partes[0] === partes[1]) return false;
  return (
    !chaveEhSemModeloInformado(partes[0]!) &&
    !chaveEhSemModeloInformado(partes[1]!)
  );
}

/** Valida href de marca: rota real, 2 slugs, sem "Sem modelo informado". */
function chipSeguroMarca(chip: ChipExemploModerno): boolean {
  if (!chip.href.startsWith("#/comparar/marcas?itens=")) return false;
  if (rotuloTemSemModelo(chip.rotulo)) return false;
  const partes = itensDoHash(chip.href);
  if (partes.length !== 2 || partes[0] === partes[1]) return false;
  return partes.every(
    (p) => !chaveEhSemModeloInformado(p) && /^[a-z0-9-]+$/.test(p),
  );
}

function grupoMarcaDosItens(
  itens: readonly [string, string],
): GrupoDuelo | null {
  const aMoto = SLUGS_MARCAS_MOTOS.has(itens[0].toLowerCase());
  const bMoto = SLUGS_MARCAS_MOTOS.has(itens[1].toLowerCase());
  if (aMoto && bMoto) return "motos";
  if (!aMoto && !bMoto) return "carros";
  // Mistura carro×moto: inválido para os exemplos.
  return null;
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
    const href = hashComparar([a, b]);
    if (!href.startsWith("#/comparar?cidades=")) return;
    out.push({ href, rotulo, intencao: "cidades" });
  };

  for (const p of PARES_COMPARAR_CAPITAIS_DESTAQUE) {
    tentar(p.codigos, p.rotulo);
  }
  for (const p of PARES_COMPARAR_MUNICIPIOS) {
    tentar(p.codigos, p.rotulo);
  }
  return out;
}

/** Chips de estados para `#/comparar/estados?itens=…`. */
export function gerarSugestoesEstadosComparar(
  existe?: (uf: string) => boolean,
  limite = 4,
): ChipExemploModerno[] {
  const max = Number.isFinite(limite) && limite > 0 ? Math.floor(limite) : 4;
  const out: ChipExemploModerno[] = [];
  for (const p of PARES_COMPARAR_ESTADOS) {
    if (out.length >= max) break;
    const [a, b] = p.itens;
    if (!a || !b || a === b) continue;
    if (existe && (!existe(a) || !existe(b))) continue;
    const href = hashCompararEstados([a, b]);
    if (!href.startsWith("#/comparar/estados?itens=")) continue;
    out.push({ href, rotulo: p.rotulo, intencao: "estados" });
  }
  return out;
}

/** Chips de regiões para `#/comparar/regioes?itens=…`. */
export function gerarSugestoesRegioesComparar(
  limite = 4,
): ChipExemploModerno[] {
  const max = Number.isFinite(limite) && limite > 0 ? Math.floor(limite) : 4;
  const out: ChipExemploModerno[] = [];
  for (const p of PARES_COMPARAR_REGIOES) {
    if (out.length >= max) break;
    const [a, b] = p.itens;
    if (!a || !b || a === b) continue;
    const href = hashCompararRegioes([a, b]);
    if (!href.startsWith("#/comparar/regioes?itens=")) continue;
    out.push({ href, rotulo: p.rotulo, intencao: "regioes" });
  }
  return out;
}

/**
 * Chips de marcas separados por grupo. Nunca mistura carros e motos;
 * nunca inclui {@link NOME_SEM_MODELO_INFORMADO}.
 */
export function gerarSugestoesMarcasPorGrupo(
  existe?: (slug: string) => boolean,
  limitePorGrupo = 4,
): { carros: ChipExemploModerno[]; motos: ChipExemploModerno[] } {
  const max =
    Number.isFinite(limitePorGrupo) && limitePorGrupo > 0
      ? Math.floor(limitePorGrupo)
      : 4;
  const carros: ChipExemploModerno[] = [];
  const motos: ChipExemploModerno[] = [];

  for (const p of PARES_COMPARAR_MARCAS) {
    const [a, b] = p.itens;
    if (!a || !b || a === b) continue;
    if (chaveEhSemModeloInformado(a) || chaveEhSemModeloInformado(b)) continue;
    if (rotuloTemSemModelo(p.rotulo)) continue;
    if (existe && (!existe(a) || !existe(b))) continue;
    const grupo = grupoMarcaDosItens(p.itens);
    if (!grupo) continue;
    const alvo = grupo === "carros" ? carros : motos;
    if (alvo.length >= max) continue;
    const intencao: IntencaoExemploComparar =
      grupo === "carros" ? "marcas-carros" : "marcas-motos";
    const chip: ChipExemploModerno = {
      href: hashCompararMM("marcas", [a, b], { comModelo: p.comModelo }),
      rotulo: p.rotulo,
      grupo,
      intencao,
    };
    if (!chipSeguroMarca(chip)) continue;
    alvo.push(chip);
  }
  return { carros, motos };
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

function htmlFaixaIntencao(
  intencao: IntencaoExemploComparar,
  chips: readonly ChipExemploModerno[],
  maxPrimarios: number,
  attrsExtras = "",
): string {
  if (!chips.length) return "";
  const rotulo = ROTULOS_INTENCAO_EXEMPLO[intencao];
  const primarios = chips.slice(0, maxPrimarios);
  const extras = chips.slice(maxPrimarios);
  const attrs =
    ` data-intencao="${esc(intencao)}"` +
    (attrsExtras.trim() ? " " + attrsExtras.trim() : "");
  let html =
    `<div class="cmp-ex-moderno-faixa cmp-sugestoes-vazias"${attrs} role="group" aria-label="${esc(rotulo)}">` +
    `<span class="cmp-ex-moderno-rotulo">${esc(rotulo)}</span>` +
    htmlListaChips(primarios) +
    `</div>`;
  if (extras.length) {
    html +=
      `<details class="cmp-ex-moderno-mais" data-intencao="${esc(intencao)}">` +
      `<summary>Mais ${esc(rotulo.toLowerCase())}</summary>` +
      htmlListaChips(extras) +
      `</details>`;
  }
  return html;
}

/**
 * Markup do estado vazio de `#/comparar` (sem cidades selecionadas).
 * Organizado por intenção; poucos chips por faixa; extras sob `<details>`.
 */
export function htmlExemplosCompararVazio(
  existe: (codigo: string) => boolean,
  limitePrimarios = MAX_CHIPS_PRIMARIOS,
): string {
  const maxCid =
    Number.isFinite(limitePrimarios) && limitePrimarios > 0
      ? Math.floor(limitePrimarios)
      : MAX_CHIPS_PRIMARIOS;
  const cidades = gerarSugestoesMunicipiosComparar(existe);
  // Sem cidades resolvíveis, o hub de `#/comparar` fica vazio (contrato do
  // predicado `existe` da aba Municípios).
  if (!cidades.length) return "";

  const estados = gerarSugestoesEstadosComparar(undefined, MAX_CHIPS_INTENCAO);
  const regioes = gerarSugestoesRegioesComparar(MAX_CHIPS_INTENCAO);
  const { carros: marcasCarros, motos: marcasMotos } =
    gerarSugestoesMarcasPorGrupo(undefined, MAX_CHIPS_INTENCAO);

  // Cidades em destaque; demais intenções sob divulgação progressiva.
  const outras =
    htmlFaixaIntencao("estados", estados, MAX_CHIPS_INTENCAO) +
    htmlFaixaIntencao("regioes", regioes, MAX_CHIPS_INTENCAO) +
    htmlFaixaIntencao(
      "marcas-carros",
      marcasCarros,
      MAX_CHIPS_INTENCAO,
      'data-grupo="carros"',
    ) +
    htmlFaixaIntencao(
      "marcas-motos",
      marcasMotos,
      MAX_CHIPS_INTENCAO,
      'data-grupo="motos"',
    );

  const blocoOutras = outras
    ? `<details class="cmp-ex-moderno-mais cmp-ex-moderno-outras">` +
      `<summary>Estados, regiões e marcas</summary>` +
      `<div class="cmp-ex-moderno-outras-corpo">` +
      outras +
      `</div></details>`
    : "";

  return (
    `<section class="cmp-ex-moderno cmp-exemplos cmp-populares rm-presets" aria-label="Sugestões rápidas">` +
    `<p class="cmp-ex-moderno-intro">Compare em 1 toque — cidades, estados, regiões ou marcas</p>` +
    htmlFaixaIntencao("cidades", cidades, maxCid) +
    blocoOutras +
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
