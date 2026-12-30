/**
 * Badge reativo de contagem de favoritos nos links da navegação global
 * (`[data-nav-favoritos]` + `[data-favoritos-badge]`).
 *
 * Atualiza sem polling: escuta {@link EVENTO_FAVORITOS} nesta aba e o evento
 * `storage` (outras abas / `localStorage.clear`).
 */

import "./nav-explorar-moderno.css";
import {
  CHAVE_FAVORITOS,
  EVENTO_FAVORITOS,
  ariaLabelNavFavoritos,
  contarFavoritos,
  textoBadgeFavoritos,
  type DetalheFavoritosMudou,
} from "./favoritos";

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type AlvoEventos = {
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
};

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Aplica texto, `hidden` e `aria-label` em todos os links de Favoritos. */
export function atualizarBadgesFavoritos(
  count: number,
  raiz: ParentNode = document,
): void {
  const texto = textoBadgeFavoritos(count);
  const aria = ariaLabelNavFavoritos(count);
  for (const link of raiz.querySelectorAll<HTMLElement>(
    "[data-nav-favoritos]",
  )) {
    link.setAttribute("aria-label", aria);
    const badge = link.querySelector<HTMLElement>("[data-favoritos-badge]");
    if (!badge) continue;
    if (!texto) {
      badge.textContent = "";
      badge.hidden = true;
      badge.setAttribute("aria-hidden", "true");
    } else {
      badge.textContent = texto;
      badge.hidden = false;
      badge.setAttribute("aria-hidden", "true");
    }
  }
}

export type OpcoesLigarBadgeFavoritos = {
  /** Onde escutar {@link EVENTO_FAVORITOS} (padrão: `document`). */
  alvoEvento?: AlvoEventos;
  /** Onde escutar `storage` (padrão: `window`). */
  alvoStorage?: AlvoEventos;
};

/**
 * Sincroniza os badges com o armazém e liga os listeners reativos.
 * Devolve função que remove os listeners.
 */
export function ligarBadgeFavoritosNav(
  raiz: ParentNode = document,
  armazem: Armazem | null = armazemPadrao(),
  opcoes: OpcoesLigarBadgeFavoritos = {},
): () => void {
  const alvoEvento = opcoes.alvoEvento ?? document;
  const alvoStorage = opcoes.alvoStorage ?? window;

  const sincronizar = () => {
    atualizarBadgesFavoritos(contarFavoritos(armazem), raiz);
  };
  sincronizar();

  const aoMudar = (ev: Event) => {
    const detail = (ev as CustomEvent<DetalheFavoritosMudou>).detail;
    if (detail && typeof detail.count === "number") {
      atualizarBadgesFavoritos(detail.count, raiz);
      return;
    }
    sincronizar();
  };

  const aoStorage = (ev: Event) => {
    const key = (ev as StorageEvent).key;
    if (key !== null && key !== CHAVE_FAVORITOS) return;
    sincronizar();
  };

  alvoEvento.addEventListener(EVENTO_FAVORITOS, aoMudar);
  alvoStorage.addEventListener("storage", aoStorage);
  return () => {
    alvoEvento.removeEventListener(EVENTO_FAVORITOS, aoMudar);
    alvoStorage.removeEventListener("storage", aoStorage);
  };
}
