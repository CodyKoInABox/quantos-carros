/**
 * Orientação e atalhos nas fichas `#/marca/:slug` e `#/modelo/...`:
 * breadcrumb acessível (Início › Marcas › …) + barra enxuta de links
 * contextuais. CSS isolado em `marca-navegacao.css` — sem editar
 * style.css / exclusivos* / regiao* / scripts/.
 */

import "./marca-navegacao.css";

import { esc } from "./html";
import { HASH_EXCLUSIVOS, HASH_PESQUISA, hashMarca, hashModelo } from "./rotas";

/** Wrapper do bloco de orientação (breadcrumb + atalhos). */
export const CLASSE_MARCA_NAV = "marca-navegacao";

/** Classe do breadcrumb (reusa tipografia de `.mun-breadcrumb`). */
export const CLASSE_MARCA_BC = "mun-breadcrumb marca-navegacao-bc";

/** Classe da barra de atalhos. */
export const CLASSE_MARCA_ATALHOS = "marca-navegacao-atalhos";

/** `aria-label` do breadcrumb. */
export const ARIA_BREADCRUMB_MARCA = "Você está em";

/** `aria-label` dos atalhos na ficha de marca. */
export const ARIA_ATALHOS_MARCA = "Atalhos da marca";

/** `aria-label` dos atalhos na ficha de modelo. */
export const ARIA_ATALHOS_MODELO = "Atalhos do modelo";

/** Home do site (mapa). */
export const HASH_INICIO = "#/";

/**
 * Catálogo de marcas (`#/ranking?tipo=marcas`).
 * Não existe rota `#/marcas` — o ranking é o índice.
 */
export const HASH_CATALOGO_MARCAS = "#/ranking?tipo=marcas";

/** Entrada do comparador de modelos. */
export const HASH_COMPARAR_MODELOS = "#/comparar/modelos";

/** Item de atalho da barra contextual. */
export interface AtalhoMarcaNav {
  href: string;
  rotulo: string;
}

/** Dados mínimos para montar a orientação da ficha de marca. */
export interface DadosNavegacaoMarca {
  slug: string;
  nome: string;
}

/** Dados mínimos para montar a orientação da ficha de modelo. */
export interface DadosNavegacaoModelo {
  marcaSlug: string;
  nomeMarca: string;
  modeloSlug: string;
  nomeModelo: string;
}

/** Hash do catálogo de marcas (atalho “Todas as marcas”). */
export function hashCatalogoMarcas(): string {
  return HASH_CATALOGO_MARCAS;
}

/** Atalhos padrão no contexto de uma marca (ou modelo da marca). */
export function atalhosContextoMarca(): readonly AtalhoMarcaNav[] {
  return [
    { href: HASH_CATALOGO_MARCAS, rotulo: "Todas as marcas" },
    { href: HASH_COMPARAR_MODELOS, rotulo: "Comparar modelos" },
    { href: HASH_EXCLUSIVOS, rotulo: "Ver exclusivos" },
    { href: HASH_PESQUISA, rotulo: "Pesquisar outra marca" },
  ];
}

function itemBc(href: string, rotulo: string, atual = false): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/**
 * Breadcrumb acessível: Início › Marcas › [Nome da Marca].
 * Separador › vem do CSS (tipografia-interna / marca-navegacao).
 */
export function htmlBreadcrumbMarca(dados: DadosNavegacaoMarca): string {
  const nome = dados.nome.trim() || dados.slug;
  const hrefMarca = hashMarca(dados.slug);
  return (
    `<nav class="${CLASSE_MARCA_BC}" aria-label="${ARIA_BREADCRUMB_MARCA}">` +
    `<ol>` +
    itemBc(HASH_INICIO, "Início") +
    itemBc(HASH_CATALOGO_MARCAS, "Marcas") +
    itemBc(hrefMarca, nome, true) +
    `</ol></nav>`
  );
}

/**
 * Breadcrumb: Início › Marcas › [Marca] › [Modelo].
 */
export function htmlBreadcrumbModelo(dados: DadosNavegacaoModelo): string {
  const nomeMarca = dados.nomeMarca.trim() || dados.marcaSlug;
  const nomeModelo = dados.nomeModelo.trim() || dados.modeloSlug;
  return (
    `<nav class="${CLASSE_MARCA_BC}" aria-label="${ARIA_BREADCRUMB_MARCA}">` +
    `<ol>` +
    itemBc(HASH_INICIO, "Início") +
    itemBc(HASH_CATALOGO_MARCAS, "Marcas") +
    itemBc(hashMarca(dados.marcaSlug), nomeMarca) +
    itemBc(hashModelo(dados.marcaSlug, dados.modeloSlug), nomeModelo, true) +
    `</ol></nav>`
  );
}

/** Barra enxuta de atalhos (links claros, sem poluir o hero). */
export function htmlAtalhosMarcaNav(
  ariaLabel: string = ARIA_ATALHOS_MARCA,
): string {
  const itens = atalhosContextoMarca()
    .map(
      (a) =>
        `<a class="marca-navegacao-atalho" href="${esc(a.href)}">${esc(a.rotulo)}</a>`,
    )
    .join("");
  return (
    `<nav class="${CLASSE_MARCA_ATALHOS}" aria-label="${esc(ariaLabel)}">` +
    itens +
    `</nav>`
  );
}

/** Bloco completo de orientação na ficha de marca. */
export function htmlNavegacaoMarca(dados: DadosNavegacaoMarca): string {
  return (
    `<div class="${CLASSE_MARCA_NAV}">` +
    htmlBreadcrumbMarca(dados) +
    htmlAtalhosMarcaNav(ARIA_ATALHOS_MARCA) +
    `</div>`
  );
}

/** Bloco completo de orientação na ficha de modelo. */
export function htmlNavegacaoModelo(dados: DadosNavegacaoModelo): string {
  return (
    `<div class="${CLASSE_MARCA_NAV}">` +
    htmlBreadcrumbModelo(dados) +
    htmlAtalhosMarcaNav(ARIA_ATALHOS_MODELO) +
    `</div>`
  );
}
