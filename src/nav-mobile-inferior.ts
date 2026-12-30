/**
 * Barra de navegação inferior no mobile (≤768px): Mapa, Pesquisa, Rankings,
 * Exclusivos e Favoritos. A busca global fica no cabeçalho (Ctrl+K).
 */

import "./nav-mobile-ui.css";
/* UX compartilhado com voltar-topo (import estático: dedupe no bundle). */
import "./nav-mobile-ux-moderno.css";
/* Chunks separados: não inflam o CSS crítico do index (teto bundle-inicial). */
void import("./nav-mobile-moderno.css");
void import("./mobile-polish.css");
/* Acabamento telefone ≤600px por último (não cobre header 601–860px). */
void import("./nav-inferior-mobile-moderno.css");
import type { Rota } from "./rotas";

/** Itens com destino de rota na barra inferior. */
export type PaginaNavMobile =
  "mapa" | "pesquisa" | "ranking" | "exclusivos" | "favoritos";

/** Qual item da barra corresponde à rota (ou null se nenhum). */
export function paginaNavMobileAtiva(
  pagina: Rota["pagina"],
): PaginaNavMobile | null {
  switch (pagina) {
    case "mapa":
      return "mapa";
    case "pesquisa":
      return "pesquisa";
    case "ranking":
    case "ranking-municipios":
    case "ranking-estados":
      return "ranking";
    case "exclusivos":
      return "exclusivos";
    case "favoritos":
      return "favoritos";
    default:
      return null;
  }
}

interface ItemNavMobile {
  dataset: { navMobile?: string };
  setAttribute(nome: string, valor: string): void;
  removeAttribute(nome: string): void;
}

interface NavMobileInferior {
  querySelectorAll(sel: string): Iterable<ItemNavMobile>;
}

/**
 * Atualiza aria-current nos links com data-nav-mobile.
 * Itens sem rota correspondente (ex.: legado "buscar") não recebem aria-current.
 */
export function atualizarNavMobileInferior(
  nav: NavMobileInferior,
  ativa: PaginaNavMobile | null,
): void {
  for (const el of nav.querySelectorAll("[data-nav-mobile]")) {
    const chave = el.dataset.navMobile;
    if (chave && chave === ativa) {
      el.setAttribute("aria-current", "page");
    } else {
      el.removeAttribute("aria-current");
    }
  }
}
