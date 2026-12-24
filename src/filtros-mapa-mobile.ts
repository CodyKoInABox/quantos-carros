/**
 * Shell do mapa (#/): barra flutuante "Filtros" + painel recolhível
 * (dialog) com controles secundários, presets e zoom por região.
 * Mobile: bottom sheet. Desktop: popover modal translúcido.
 */

import "./mapa-mobile-moderno.css";
import "./mapa-mobile-ux-moderno.css";
import "./filtros-popover-home-moderno.css";

import type { Foco } from "./foco-mapa";
import type { Periodo } from "./periodo-mapa";
import { PERIODO_ATUAL, mesmoPeriodo } from "./periodo-mapa";
import type { Selecao } from "./selecao";
import { SELECAO_PADRAO } from "./selecao";

/** Largura máxima (px) em que a barra/gaveta mobile entram em cena. */
export const LARGURA_FILTROS_MOBILE_PX = 600;

/** Consulta de media alinhada ao CSS `@media (max-width: 600px)`. */
export const QUERY_FILTROS_MOBILE = `(max-width: ${LARGURA_FILTROS_MOBILE_PX}px)`;

/** Id do dialog / painel de filtros (aria-controls / HTML). */
export const ID_FILTROS_MAPA_PAINEL = "filtros-mapa-painel";

/** Id do botão que abre a gaveta. */
export const ID_FILTROS_MAPA_ABRIR = "filtros-mapa-abrir";

/** Id do badge numérico de filtros ativos. */
export const ID_FILTROS_MAPA_BADGE = "filtros-mapa-badge";

/** Id do resumo textual ao lado do botão. */
export const ID_FILTROS_MAPA_RESUMO = "filtros-mapa-resumo";

/** Título acessível do painel. */
export const TITULO_FILTROS_MAPA = "Filtros do mapa";

/** Rótulo do botão. */
export const ROTULO_FILTROS_MAPA = "Filtros";

/** Atributo no botão Abrir quando há filtros não-padrão (indicador CSS). */
export const ATTR_FILTROS_ATIVOS = "data-filtros-ativos";

/** Estado mínimo para contar / resumir filtros ativos no mapa. */
export interface EstadoFiltrosMapa {
  selecao: Selecao;
  periodo: Periodo;
  foco: Foco | null;
}

export interface ItemFiltroAtivo {
  /** Chave estável (tipo, metrica, veiculo, dimensao, periodo, foco). */
  id: string;
  /** Texto curto em português. */
  rotulo: string;
}

/**
 * Lista os recortes que diferem do padrão do mapa (frota total atual, Brasil).
 * Usado no badge e no resumo da barra mobile.
 */
export function listarFiltrosAtivos(
  estado: EstadoFiltrosMapa,
): ItemFiltroAtivo[] {
  const itens: ItemFiltroAtivo[] = [];
  const { selecao, periodo, foco } = estado;

  if (selecao.veiculo) {
    const slug = selecao.veiculo.modelo
      ? `${selecao.veiculo.marca}/${selecao.veiculo.modelo}`
      : selecao.veiculo.marca;
    itens.push({ id: "veiculo", rotulo: `Marca/modelo: ${slug}` });
  } else if (selecao.dimensao) {
    itens.push({
      id: "dimensao",
      rotulo: `${selecao.dimensao.dim}: ${selecao.dimensao.valor}`,
    });
  } else if (selecao.tipo !== SELECAO_PADRAO.tipo) {
    itens.push({ id: "tipo", rotulo: `Tipo: ${selecao.tipo}` });
  }

  if (selecao.metrica !== SELECAO_PADRAO.metrica) {
    const rotulo =
      selecao.metrica === "por1000"
        ? "Por 1.000 hab."
        : selecao.metrica === "pct"
          ? "% da frota"
          : selecao.metrica;
    itens.push({ id: "metrica", rotulo });
  }

  if (!mesmoPeriodo(periodo, PERIODO_ATUAL)) {
    if (periodo.modo === "crescimento") {
      itens.push({
        id: "periodo",
        rotulo: `Crescimento desde ${periodo.de}`,
      });
    } else if (periodo.modo === "mes") {
      itens.push({ id: "periodo", rotulo: `Período: ${periodo.mes}` });
    }
  }

  if (foco) {
    if (foco.tipo === "uf") {
      itens.push({ id: "foco", rotulo: `Estado: ${foco.uf}` });
    } else if (foco.tipo === "regiao") {
      itens.push({ id: "foco", rotulo: `Região: ${foco.slug}` });
    } else {
      itens.push({ id: "foco", rotulo: `Município: ${foco.codigo}` });
    }
  }

  return itens;
}

/** Quantidade de filtros ativos (badge). */
export function contarFiltrosAtivos(estado: EstadoFiltrosMapa): number {
  return listarFiltrosAtivos(estado).length;
}

/**
 * Texto curto para a barra: "Tipo · % da frota" (até 2 itens) ou
 * "3 filtros ativos". Vazio se não houver filtro.
 */
export function textoResumoFiltros(estado: EstadoFiltrosMapa): string {
  const itens = listarFiltrosAtivos(estado);
  if (itens.length === 0) return "";
  if (itens.length <= 2) return itens.map((i) => i.rotulo).join(" · ");
  return `${itens.length} filtros ativos`;
}

/** Verdadeiro na faixa mobile do CSS do mapa. */
export function viewportFiltrosMobile(
  consultar: () => boolean = () => {
    try {
      return window.matchMedia(QUERY_FILTROS_MOBILE).matches;
    } catch {
      return false;
    }
  },
): boolean {
  return consultar();
}

export interface DialogoFiltrosMapa extends HTMLElement {
  open: boolean;
  showModal(): void;
  close(): void;
  getBoundingClientRect(): DOMRect;
  addEventListener(
    tipo: string,
    fn: EventListenerOrEventListenerObject,
    opcoes?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener(
    tipo: string,
    fn: EventListenerOrEventListenerObject,
    opcoes?: boolean | EventListenerOptions,
  ): void;
  querySelector<E extends Element = Element>(sel: string): E | null;
}

export interface BotaoFiltrosMapa {
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  addEventListener(tipo: string, fn: EventListener): void;
  focus(): void;
  /** HTMLElement.hidden em alguns libs DOM pode ser `string | boolean`. */
  hidden: boolean | string;
  disabled?: boolean;
  textContent: string | null;
  querySelector(sel: string): Element | null;
}

export interface BadgeFiltrosMapa {
  hidden: boolean | string;
  textContent: string | null;
}

export interface ResumoFiltrosMapa {
  hidden: boolean | string;
  textContent: string | null;
}

export interface ControleFiltrosMapaMobile {
  aberta(): boolean;
  abrir(): void;
  fechar(): void;
  /** Atualiza badge + resumo a partir do estado atual do mapa. */
  atualizarResumo(estado: EstadoFiltrosMapa): void;
  /** Em mudança de viewport, mantém aria alinhada (fecha só se necessário). */
  sincronizarViewport(): void;
}

export interface OpcoesFiltrosMapaMobile {
  dialog: DialogoFiltrosMapa;
  botaoAbrir: BotaoFiltrosMapa;
  botaoFechar?: BotaoFiltrosMapa | null;
  badge?: BadgeFiltrosMapa | null;
  resumo?: ResumoFiltrosMapa | null;
  /** Consulta se a viewport é mobile (injetável nos testes). */
  ehMobile?: () => boolean;
  /** document/window para matchMedia e foco (testes). */
  doc?: {
    activeElement: Element | null;
  };
  /** Chamado ao abrir a gaveta (ex.: fechar o cartão rápido do município). */
  aoAbrir?: () => void;
}

/**
 * Liga abertura/fechamento do painel de filtros (mobile e desktop),
 * aria-expanded e resumo. Em qualquer viewport o painel é um `<dialog>`
 * modal sob demanda — a barra flutuante mostra só tipo/métrica + Filtros.
 */
export function ligarFiltrosMapaMobile(
  opcoes: OpcoesFiltrosMapaMobile,
): ControleFiltrosMapaMobile {
  const {
    dialog,
    botaoAbrir,
    botaoFechar = null,
    badge = null,
    resumo = null,
    aoAbrir,
  } = opcoes;

  const sincronizarAria = (aberta: boolean) => {
    botaoAbrir.setAttribute("aria-expanded", aberta ? "true" : "false");
  };

  const aberta = () => !!dialog.open;

  const abrir = () => {
    if (dialog.open) return;
    aoAbrir?.();
    dialog.showModal();
    sincronizarAria(true);
  };

  const fechar = () => {
    if (!dialog.open) {
      sincronizarAria(false);
      return;
    }
    dialog.close();
    sincronizarAria(false);
  };

  const sincronizarViewport = () => {
    // O painel continua modal em qualquer largura; só realinha aria.
    sincronizarAria(aberta());
  };

  const atualizarResumo = (estado: EstadoFiltrosMapa) => {
    const n = contarFiltrosAtivos(estado);
    const texto = textoResumoFiltros(estado);
    if (badge) {
      if (n > 0) {
        badge.hidden = false;
        badge.textContent = String(n);
      } else {
        badge.hidden = true;
        badge.textContent = "";
      }
    }
    if (resumo) {
      if (texto) {
        resumo.hidden = false;
        resumo.textContent = texto;
      } else {
        resumo.hidden = true;
        resumo.textContent = "";
      }
    }
    botaoAbrir.setAttribute(
      "aria-label",
      n > 0 ? `${ROTULO_FILTROS_MAPA}, ${n} ativos` : ROTULO_FILTROS_MAPA,
    );
    botaoAbrir.setAttribute(ATTR_FILTROS_ATIVOS, n > 0 ? "true" : "false");
  };

  botaoAbrir.setAttribute("aria-controls", ID_FILTROS_MAPA_PAINEL);
  botaoAbrir.setAttribute("aria-expanded", "false");
  botaoAbrir.setAttribute(ATTR_FILTROS_ATIVOS, "false");
  botaoAbrir.addEventListener("click", () => {
    if (aberta()) fechar();
    else abrir();
  });

  botaoFechar?.addEventListener("click", () => fechar());

  dialog.addEventListener("close", () => {
    sincronizarAria(false);
    // Devolve o foco ao gatilho (showModal já tenta; reforço para fallbacks).
    try {
      botaoAbrir.focus();
    } catch {
      /* ignore */
    }
  });

  // Escape: <dialog> modal já fecha nativamente; reforço para stubs/testes
  // sem cancel nativo (não preventDefault — não bloqueia o dismiss do UA).
  dialog.addEventListener("keydown", (e) => {
    const ev = e as KeyboardEvent;
    if (ev.key !== "Escape" || !dialog.open) return;
    fechar();
  });

  // Light-dismiss onde closedby ainda não existe (Safari etc.).
  const temClosedBy =
    typeof HTMLDialogElement !== "undefined" &&
    "closedBy" in HTMLDialogElement.prototype;
  if (!temClosedBy) {
    const fora = (e: MouseEvent, r: DOMRect) =>
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom;
    let pressionouFora = false;
    dialog.addEventListener("pointerdown", (e) => {
      pressionouFora = fora(e as PointerEvent, dialog.getBoundingClientRect());
    });
    dialog.addEventListener("pointerup", (e) => {
      if (
        pressionouFora &&
        fora(e as PointerEvent, dialog.getBoundingClientRect())
      ) {
        fechar();
      }
    });
  }

  sincronizarAria(false);
  return { aberta, abrir, fechar, atualizarResumo, sincronizarViewport };
}
