/**
 * Helpers do layout-base das páginas (em-página vs mapa, breadcrumbs).
 * CSS de polimento em `layout-chrome-moderno.css` — não edita style.css / main.ts.
 */

import "./layout-chrome-moderno.css";

import type { Rota } from "./rotas";

/** Classe CSS dos breadcrumbs internos (município, estado, região). */
export const CLASSE_BREADCRUMB = "mun-breadcrumb";

/**
 * Largura de referência para o polimento mobile dos breadcrumbs /
 * cabeçalhos internos — em ≤360px o CSS evita overflow horizontal.
 */
export const LARGURA_MOBILE_ESTREITA_PX = 360;

/** True quando a rota mostra `#pagina-municipio` (conteúdo rolável), não o mapa. */
export function rotaEmPagina(rota: Pick<Rota, "pagina">): boolean {
  return rota.pagina !== "mapa";
}

/**
 * Alterna `body.em-pagina` para o CSS liberar a altura do documento.
 * Sem isso, `html, body { height: 100% }` trava o rodapé na viewport e ele
 * atravessa o meio das páginas longas ao rolar.
 */
export function aplicarClasseEmPagina(
  body: { classList: { toggle: (token: string, force?: boolean) => boolean } },
  emPagina: boolean,
): void {
  body.classList.toggle("em-pagina", emPagina);
}
