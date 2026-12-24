/**
 * Menu compacto "Explorar ▾" no cabeçalho: agrupa links secundários
 * (Exclusivos, Comparar, Favoritos, Sobre) com teclado acessível.
 */

import "./nav-topo-moderno.css";
import "./header-busca-global-moderno.css";
import "./nav-explorar-moderno.css";
import "./header-tablet-responsivo.css";

/** Id do botão que abre o menu. */
export const ID_NAV_EXPLORAR_BOTAO = "nav-explorar-botao";

/** Id do painel do menu. */
export const ID_NAV_EXPLORAR_MENU = "nav-explorar-menu";

/** Rótulo acessível do botão. */
export const ROTULO_NAV_EXPLORAR = "Explorar";

/** Páginas secundárias divulgadas no menu Explorar. */
export const PAGINAS_NAV_EXPLORAR = [
  "exclusivos",
  "comparar",
  "favoritos",
  "sobre",
] as const;

export type PaginaNavExplorar = (typeof PAGINAS_NAV_EXPLORAR)[number];

/** True se a página ativa vive no menu Explorar (divulgação progressiva). */
export function paginaNoMenuExplorar(
  pagina: string | null | undefined,
): pagina is PaginaNavExplorar {
  return (
    pagina != null &&
    (PAGINAS_NAV_EXPLORAR as readonly string[]).includes(pagina)
  );
}

export interface BotaoNavExplorar {
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  addEventListener(tipo: string, fn: EventListener, opcoes?: boolean): void;
  focus(): void;
  contains?(no: Node | null): boolean;
}

export interface MenuNavExplorar {
  hidden: boolean | string;
  setAttribute(nome: string, valor: string): void;
  querySelectorAll(sel: string): Iterable<HTMLElement>;
  contains?(no: Node | null): boolean;
  addEventListener?(tipo: string, fn: EventListener): void;
}

export interface ControleNavExplorar {
  aberto(): boolean;
  abrir(): void;
  fechar(): void;
  alternar(): void;
}

export interface OpcoesNavExplorar {
  botao: BotaoNavExplorar;
  menu: MenuNavExplorar;
  /** document para Escape / clique fora (injetável nos testes). */
  doc?: {
    addEventListener(tipo: string, fn: EventListener): void;
    removeEventListener?(tipo: string, fn: EventListener): void;
    activeElement?: Element | null;
  };
}

/**
 * Liga o menu Explorar: clique alterna, Esc fecha, setas percorrem os links,
 * Tab fora ou clique fora fecha. `aria-expanded` acompanha o estado.
 */
export function ligarNavExplorar(
  opcoes: OpcoesNavExplorar,
): ControleNavExplorar {
  const { botao, menu } = opcoes;
  const doc = opcoes.doc ?? (typeof document !== "undefined" ? document : null);

  const links = (): HTMLElement[] =>
    Array.from(menu.querySelectorAll("a[data-nav]"));

  const sincronizar = (aberto: boolean) => {
    botao.setAttribute("aria-expanded", aberto ? "true" : "false");
    menu.hidden = !aberto;
    menu.setAttribute("aria-hidden", aberto ? "false" : "true");
  };

  const aberto = () => botao.getAttribute("aria-expanded") === "true";

  const abrir = () => {
    sincronizar(true);
  };

  const fechar = () => {
    if (!aberto()) return;
    sincronizar(false);
  };

  const alternar = () => {
    if (aberto()) fechar();
    else abrir();
  };

  botao.setAttribute("aria-controls", ID_NAV_EXPLORAR_MENU);
  botao.setAttribute("aria-haspopup", "menu");
  sincronizar(false);

  botao.addEventListener("click", (ev) => {
    ev.preventDefault();
    (ev as Event).stopPropagation?.();
    alternar();
  });

  botao.addEventListener("keydown", ((ev: KeyboardEvent) => {
    if (ev.key === "ArrowDown" || ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (!aberto()) abrir();
      const primeiro = links()[0];
      primeiro?.focus();
      return;
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      fechar();
      botao.focus();
    }
  }) as EventListener);

  menu.addEventListener?.("keydown", ((ev: KeyboardEvent) => {
    const itens = links();
    if (itens.length === 0) return;
    const atual = doc?.activeElement as HTMLElement | null;
    const idx = atual ? itens.indexOf(atual) : -1;

    if (ev.key === "Escape") {
      ev.preventDefault();
      fechar();
      botao.focus();
      return;
    }
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      const prox = itens[(idx + 1) % itens.length];
      prox?.focus();
      return;
    }
    if (ev.key === "ArrowUp") {
      ev.preventDefault();
      const prox = itens[(idx <= 0 ? itens.length : idx) - 1];
      prox?.focus();
      return;
    }
    if (ev.key === "Home") {
      ev.preventDefault();
      itens[0]?.focus();
      return;
    }
    if (ev.key === "End") {
      ev.preventDefault();
      itens[itens.length - 1]?.focus();
      return;
    }
    if (ev.key === "Tab") {
      // Sai do menu composto: fecha para não deixar foco em painel oculto.
      fechar();
    }
  }) as EventListener);

  // Fecha ao escolher um link (navegação).
  for (const a of links()) {
    a.addEventListener("click", () => fechar());
  }

  if (doc) {
    doc.addEventListener("keydown", ((ev: KeyboardEvent) => {
      if (ev.key === "Escape" && aberto()) {
        ev.preventDefault();
        fechar();
        botao.focus();
      }
    }) as EventListener);

    doc.addEventListener("click", ((ev: MouseEvent) => {
      if (!aberto()) return;
      const alvo = ev.target as Node | null;
      if (!alvo) return;
      if (botao.contains?.(alvo) || menu.contains?.(alvo)) return;
      fechar();
    }) as EventListener);
  }

  return { aberto, abrir, fechar, alternar };
}
