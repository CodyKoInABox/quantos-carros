/**
 * Orientação do comparador (`#/comparar` e sub-rotas `#/comparar/estados`,
 * `#/comparar/regioes`, `#/comparar/marcas`, `#/comparar/modelos`):
 * breadcrumb acessível + faixa enxuta dos 4 modos
 * (Cidades | Estados | Regiões | Marcas e modelos).
 * CSS isolado em `comparar-navegacao.css` — não editar style.css / SEO / busca.
 */

import "./comparar-navegacao.css";

import { esc } from "./html";

/** Home / mapa (`#/`) — âncora do breadcrumb `Início`. */
export const HASH_INICIO_COMPARAR = "#/";

/** Hub do comparador (modo Cidades). */
export const HASH_COMPARAR_CIDADES = "#/comparar";

/** Comparador de estados. */
export const HASH_COMPARAR_ESTADOS = "#/comparar/estados";

/** Comparador de regiões. */
export const HASH_COMPARAR_REGIOES = "#/comparar/regioes";

/**
 * Entrada do modo Marcas e modelos.
 * Marcas e Modelos compartilham o mesmo modo na faixa; a rota canônica
 * de entrada é marcas (modelos continua em `#/comparar/modelos`).
 */
export const HASH_COMPARAR_MM = "#/comparar/marcas";

/** Rota do Duelo / modelos (mesma família do modo MM). */
export const HASH_COMPARAR_MODELOS = "#/comparar/modelos";

/** Wrapper do bloco de orientação (breadcrumb + modos). */
export const CLASSE_CMP_NAV = "cmp-navegacao";

/** Classe do breadcrumb (reusa tipografia `.mun-breadcrumb`). */
export const CLASSE_CMP_BC = "mun-breadcrumb cmp-navegacao-bc";

/** Classe da faixa de modos. */
export const CLASSE_CMP_MODOS = "cmp-navegacao-modos";

/** `aria-label` do breadcrumb. */
export const ARIA_BREADCRUMB_COMPARAR = "Você está em";

/** `aria-label` da faixa de modos. */
export const ARIA_MODOS_COMPARAR = "Modo de comparação";

/**
 * Modo ativo na orientação.
 * `mm` cobre `#/comparar/marcas` e `#/comparar/modelos`.
 */
export type ModoCompararNav = "cidades" | "estados" | "regioes" | "mm";

/** Rótulo do último degrau do breadcrumb por modo (sem cidades — hub). */
export const ROTULO_BREADCRUMB_MODO: Record<
  Exclude<ModoCompararNav, "cidades">,
  string
> = {
  estados: "Estados",
  regioes: "Regiões",
  mm: "Marcas e modelos",
};

/** Href canônico do último degrau do breadcrumb. */
export const HASH_BREADCRUMB_MODO: Record<
  Exclude<ModoCompararNav, "cidades">,
  string
> = {
  estados: HASH_COMPARAR_ESTADOS,
  regioes: HASH_COMPARAR_REGIOES,
  mm: HASH_COMPARAR_MM,
};

/** Item da faixa de modos. */
export interface ModoCompararItem {
  id: ModoCompararNav;
  href: string;
  rotulo: string;
}

/** Os 4 modos, ordem fixa e escaneável. */
export function modosComparar(): readonly ModoCompararItem[] {
  return [
    { id: "cidades", href: HASH_COMPARAR_CIDADES, rotulo: "Cidades" },
    { id: "estados", href: HASH_COMPARAR_ESTADOS, rotulo: "Estados" },
    { id: "regioes", href: HASH_COMPARAR_REGIOES, rotulo: "Regiões" },
    { id: "mm", href: HASH_COMPARAR_MM, rotulo: "Marcas e modelos" },
  ];
}

/**
 * Converte a aba interna do comparador (`abasComparar`) no modo da faixa.
 * `marcas` e `modelos` → `mm`.
 */
export function modoCompararDeAba(
  aba: "cidades" | "estados" | "regioes" | "marcas" | "modelos",
): ModoCompararNav {
  if (aba === "marcas" || aba === "modelos") return "mm";
  return aba;
}

function itemBc(href: string, rotulo: string, atual = false): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/**
 * Breadcrumb acessível:
 * - Hub `#/comparar`: Início › Comparar
 * - Sub-rotas: Início › Comparar › Estados | Regiões | Marcas e modelos
 */
export function htmlBreadcrumbComparar(modo: ModoCompararNav): string {
  const degraus =
    modo === "cidades"
      ? itemBc(HASH_INICIO_COMPARAR, "Início") +
        itemBc(HASH_COMPARAR_CIDADES, "Comparar", true)
      : itemBc(HASH_INICIO_COMPARAR, "Início") +
        itemBc(HASH_COMPARAR_CIDADES, "Comparar") +
        itemBc(HASH_BREADCRUMB_MODO[modo], ROTULO_BREADCRUMB_MODO[modo], true);
  return (
    `<nav class="${CLASSE_CMP_BC}" data-cmp-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_COMPARAR}">` +
    `<ol>` +
    degraus +
    `</ol></nav>`
  );
}

/**
 * Faixa enxuta: Cidades | Estados | Regiões | Marcas e modelos.
 * Destaca o modo atual com `aria-current="page"` (e classe `cmp-modo-ativo`).
 */
export function htmlModosComparar(ativo: ModoCompararNav): string {
  const links = modosComparar()
    .map((m) => {
      const atual = m.id === ativo;
      return (
        `<a class="cmp-navegacao-modo${atual ? " cmp-modo-ativo" : ""}" ` +
        `href="${esc(m.href)}"` +
        (atual ? ' aria-current="page"' : "") +
        `>${esc(m.rotulo)}</a>`
      );
    })
    .join("");
  return (
    `<nav class="${CLASSE_CMP_MODOS}" data-cmp-modos ` +
    `aria-label="${ARIA_MODOS_COMPARAR}">` +
    links +
    `</nav>`
  );
}

/**
 * Orientação do topo: breadcrumb + faixa de modos.
 * Um bloco só — sem painéis pesados; cabe na coluna central de 64rem.
 */
export function htmlOrientacaoComparar(modo: ModoCompararNav): string {
  return (
    `<div class="${CLASSE_CMP_NAV}" data-cmp-orientacao>` +
    htmlBreadcrumbComparar(modo) +
    htmlModosComparar(modo) +
    `</div>`
  );
}
