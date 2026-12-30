/**
 * Navegação do cabeçalho: marca o link da página atual com aria-current="page".
 */

import "./nav-topo-moderno.css";
import "./nav-explorar-moderno.css";
import "./header-busca-global-moderno.css";
import "./header-tablet-responsivo.css";
import { comportamentoScrollSuave } from "./movimento";
import { paginaNoMenuExplorar } from "./nav-explorar";
import type { Rota } from "./rotas";

/** Páginas com link dedicado no nav-topo. */
export type PaginaNav =
  | "mapa"
  | "brasil"
  | "ranking"
  | "exclusivos"
  | "comparar"
  | "pesquisa"
  | "favoritos"
  | "sobre";

/** Qual item do nav corresponde à rota (ou null se nenhum). */
export function paginaNavAtiva(pagina: Rota["pagina"]): PaginaNav | null {
  switch (pagina) {
    case "mapa":
      return "mapa";
    case "brasil":
      return "brasil";
    case "ranking":
    case "ranking-municipios":
    case "ranking-estados":
      return "ranking";
    case "exclusivos":
      return "exclusivos";
    case "comparar":
      return "comparar";
    case "pesquisa":
      return "pesquisa";
    case "favoritos":
      return "favoritos";
    case "sobre":
      return "sobre";
    default:
      return null;
  }
}

interface LinkNav {
  dataset: { nav?: string };
  setAttribute(nome: string, valor: string): void;
  removeAttribute(nome: string): void;
  /** Presente no DOM real; opcional nos stubs de teste. */
  scrollIntoView?(opcoes?: ScrollIntoViewOptions): void;
}

interface ExplorarNav {
  setAttribute(nome: string, valor: string): void;
  removeAttribute(nome: string): void;
}

interface NavTopo {
  querySelectorAll(sel: string): Iterable<LinkNav>;
  /** Opcional nos stubs: marca o wrapper Explorar quando a rota é secundária. */
  querySelector?(sel: string): ExplorarNav | null;
}

/**
 * Atualiza aria-current nos links com data-nav. Remove o atributo dos demais.
 * Quando a rota ativa vive no menu Explorar, marca `.nav-explorar` com
 * `data-explorar-ativo` para o botão refletir o estado sem expandir o chrome.
 * No mobile o nav é faixa com overflow-x; centraliza o item ativo na vista.
 */
export function atualizarNavTopo(nav: NavTopo, ativa: PaginaNav | null): void {
  for (const a of nav.querySelectorAll("a[data-nav]")) {
    if (a.dataset.nav === ativa) {
      a.setAttribute("aria-current", "page");
      a.scrollIntoView?.({
        inline: "center",
        block: "nearest",
        behavior: comportamentoScrollSuave(),
      });
    } else a.removeAttribute("aria-current");
  }

  const explorar = nav.querySelector?.(".nav-explorar");
  if (explorar) {
    if (paginaNoMenuExplorar(ativa)) {
      explorar.setAttribute("data-explorar-ativo", "true");
    } else {
      explorar.removeAttribute("data-explorar-ativo");
    }
  }
}
