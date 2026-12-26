/**
 * Orientação e atalhos nas fichas `#/marca/:slug` e `#/modelo/...`:
 * breadcrumb acessível (Início › Marcas › …) + barra enxuta de links
 * contextuais. CSS isolado em `marca-navegacao.css` — sem editar
 * style.css / exclusivos* / regiao* / scripts/.
 */

import "./marca-navegacao.css";

import {
  CATALOGO_EXCLUSIVOS,
  tipoExclusivoDaCategoria,
  type TipoExclusivo,
} from "./exclusivos";
import { esc } from "./html";
import {
  HASH_EXCLUSIVOS,
  HASH_PESQUISA,
  HASH_RANKING_MARCAS,
  hashMarca,
  hashModelo,
} from "./rotas";

/** Wrapper do bloco de orientação (breadcrumb + atalhos). */
export const CLASSE_MARCA_NAV = "marca-navegacao";

/** Classe do breadcrumb (reusa tipografia de `.mun-breadcrumb`). */
export const CLASSE_MARCA_BC = "mun-breadcrumb marca-navegacao-bc";

/** Classe da barra de atalhos. */
export const CLASSE_MARCA_ATALHOS = "marca-navegacao-atalhos";

/** Classe do atalho contextual para o catálogo de exclusivos. */
export const CLASSE_MARCA_ATALHO_EXCLUSIVOS =
  "marca-navegacao-atalho marca-navegacao-atalho-exclusivos";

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
 * `#/marcas` / `#/marcas/` são aliases e redirecionam para cá (ver
 * `hashAliasCanonico` em `rotas.ts`).
 */
export const HASH_CATALOGO_MARCAS = HASH_RANKING_MARCAS;

/** Entrada do comparador de modelos. */
export const HASH_COMPARAR_MODELOS = "#/comparar/modelos";

/** Rótulo do atalho para Carros exclusivos filtrados pela marca. */
export const ROTULO_ATALHO_CARROS_EXCLUSIVOS = "Ver nos Carros exclusivos";

/** Rótulo do atalho para Motos exclusivas filtradas pela marca. */
export const ROTULO_ATALHO_MOTOS_EXCLUSIVAS = "Ver nas Motos exclusivas";

/** Item de atalho da barra contextual. */
export interface AtalhoMarcaNav {
  href: string;
  rotulo: string;
  /** Classe CSS do link (padrão: `marca-navegacao-atalho`). */
  classe?: string;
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

/**
 * Grupos do catálogo oficial de exclusivos em que `slug` aparece.
 * Carros e motos nunca se misturam; ordem estável: carros → motos.
 * Marcas comuns (Fiat, Volkswagen…) devolvem `[]`.
 */
export function gruposExclusivosDaMarca(slug: string): TipoExclusivo[] {
  const s = slug.trim().toLowerCase();
  if (!s) return [];
  let carros = false;
  let motos = false;
  for (const cat of CATALOGO_EXCLUSIVOS) {
    if (!cat.marcas.some((m) => m.slug === s)) continue;
    if (tipoExclusivoDaCategoria(cat.id) === "motos") motos = true;
    else carros = true;
  }
  const out: TipoExclusivo[] = [];
  if (carros) out.push("carros");
  if (motos) out.push("motos");
  return out;
}

/**
 * Deep-link `#/exclusivos` filtrado pela marca (`?marca=<slug>`).
 * Motos: `#/exclusivos?cat=motos-exclusivas&marca=<slug>`.
 * Carros: `#/exclusivos?marca=<slug>` (aba padrão, sem misturar motos).
 */
export function hashExclusivosMarca(
  slug: string,
  tipo: TipoExclusivo = "carros",
): string {
  const s = slug.trim().toLowerCase();
  if (!s) {
    return tipo === "motos"
      ? `${HASH_EXCLUSIVOS}?cat=motos-exclusivas`
      : HASH_EXCLUSIVOS;
  }
  const p = new URLSearchParams();
  if (tipo === "motos") p.set("cat", "motos-exclusivas");
  p.set("marca", s);
  return `${HASH_EXCLUSIVOS}?${p.toString()}`;
}

/**
 * Atalhos contextuais para o catálogo de exclusivos da marca.
 * Só aparece quando a marca está no catálogo oficial; carros ≠ motos.
 */
export function atalhosExclusivosDaMarca(
  slug: string,
): readonly AtalhoMarcaNav[] {
  return gruposExclusivosDaMarca(slug).map((tipo) => ({
    href: hashExclusivosMarca(slug, tipo),
    rotulo:
      tipo === "motos"
        ? ROTULO_ATALHO_MOTOS_EXCLUSIVAS
        : ROTULO_ATALHO_CARROS_EXCLUSIVOS,
    classe: CLASSE_MARCA_ATALHO_EXCLUSIVOS,
  }));
}

/**
 * Atalhos padrão no contexto de uma marca (ou modelo da marca).
 * Com `slug`, inclui atalho(s) de exclusivos só se a marca for do catálogo.
 * Marcas comuns ficam sem o atalho genérico “Ver exclusivos”.
 */
export function atalhosContextoMarca(slug = ""): readonly AtalhoMarcaNav[] {
  return [
    { href: HASH_CATALOGO_MARCAS, rotulo: "Todas as marcas" },
    { href: HASH_COMPARAR_MODELOS, rotulo: "Comparar modelos" },
    ...atalhosExclusivosDaMarca(slug),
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
  slug = "",
): string {
  const itens = atalhosContextoMarca(slug)
    .map((a) => {
      const classe = a.classe ?? "marca-navegacao-atalho";
      return `<a class="${esc(classe)}" href="${esc(a.href)}">${esc(a.rotulo)}</a>`;
    })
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
    htmlAtalhosMarcaNav(ARIA_ATALHOS_MARCA, dados.slug) +
    `</div>`
  );
}

/** Bloco completo de orientação na ficha de modelo. */
export function htmlNavegacaoModelo(dados: DadosNavegacaoModelo): string {
  return (
    `<div class="${CLASSE_MARCA_NAV}">` +
    htmlBreadcrumbModelo(dados) +
    htmlAtalhosMarcaNav(ARIA_ATALHOS_MODELO, dados.marcaSlug) +
    `</div>`
  );
}
