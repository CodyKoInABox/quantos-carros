/**
 * Botão flutuante "Voltar ao topo" + barra de progresso de leitura
 * para páginas internas longas. Ambos ficam ocultos no mapa (`#/`)
 * e o botão só aparece após rolar além do limiar.
 */

import { lerRota } from "./rotas";

/** Rolagem mínima (px) para exibir o botão. */
export const LIMIAR_VOLTAR_TOPO_PX = 420;

/** Rótulo acessível e texto do botão. */
export const ROTULO_VOLTAR_TOPO = "Voltar ao topo";

/** Classe do botão flutuante. */
export const CLASSE_VOLTAR_TOPO = "voltar-topo";

/** Classe da barra de progresso de leitura (faixa no topo). */
export const CLASSE_PROGRESSO_LEITURA = "progresso-leitura";

/**
 * True quando o hash é o mapa (`#/`, `#`, vazio) ou qualquer rota
 * que `lerRota` trata como mapa (hash desconhecido).
 */
export function hashEhMapa(hash: string): boolean {
  return lerRota(hash).pagina === "mapa";
}

/**
 * Decide se o botão deve aparecer: página ≠ mapa e rolagem > limiar.
 */
export function deveMostrarVoltarTopo(
  scrollY: number,
  hash: string,
  limiarPx: number = LIMIAR_VOLTAR_TOPO_PX,
): boolean {
  if (hashEhMapa(hash)) return false;
  return scrollY > limiarPx;
}

/**
 * Fração [0, 1] do progresso de leitura com base na rolagem da viewport.
 * Sem documento rolável (altura ≤ viewport) devolve 0.
 */
export function fracaoProgressoLeitura(
  scrollY: number,
  scrollHeight: number,
  innerHeight: number,
): number {
  const scrollavel = scrollHeight - innerHeight;
  if (scrollavel <= 0) return 0;
  const bruto = scrollY / scrollavel;
  if (bruto <= 0) return 0;
  if (bruto >= 1) return 1;
  return bruto;
}

/** Respeita `prefers-reduced-motion: reduce`. */
export function prefereMovimentoReduzido(
  consultar: () => boolean = () => {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  },
): boolean {
  return consultar();
}

type ScrollToFn = (opcoes: ScrollToOptions) => void;

/** Rola ao topo; usa `"auto"` se o usuário preferir menos movimento. */
export function rolarAoTopo(
  scrollTo: ScrollToFn = (opcoes) => window.scrollTo(opcoes),
  reduzir: boolean = prefereMovimentoReduzido(),
): void {
  scrollTo({ top: 0, behavior: reduzir ? "auto" : "smooth" });
}

/** Markup do botão (também usado se o HTML já existir no documento). */
export function markupVoltarTopo(): string {
  return (
    `<button type="button" class="${CLASSE_VOLTAR_TOPO}" hidden` +
    ` aria-label="${ROTULO_VOLTAR_TOPO}" title="${ROTULO_VOLTAR_TOPO}">` +
    `<span class="voltar-topo-icone" aria-hidden="true">↑</span>` +
    `<span class="voltar-topo-texto">Topo</span>` +
    `</button>`
  );
}

/** Markup da barra de progresso (decorativa; fora do fluxo de AT). */
export function markupProgressoLeitura(): string {
  return (
    `<div class="${CLASSE_PROGRESSO_LEITURA}" hidden` +
    ` role="presentation" aria-hidden="true">` +
    `<div class="progresso-leitura-barra"></div>` +
    `</div>`
  );
}

interface BotaoVoltarTopo {
  hidden: boolean;
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
  classList: { contains(token: string): boolean };
}

interface BarraProgressoLeitura {
  hidden: boolean;
  style: { transform: string };
  querySelector(sel: string): { style: { transform: string } } | null;
}

interface DocVoltarTopo {
  body: { appendChild(no: Node): Node };
  documentElement: { scrollHeight: number };
  querySelector(sel: string): BotaoVoltarTopo | BarraProgressoLeitura | null;
  createElement(tag: string): HTMLElement;
}

interface JanelaVoltarTopo {
  scrollY: number;
  innerHeight: number;
  location: { hash: string };
  addEventListener(
    tipo: string,
    fn: EventListener,
    opcoes?: AddEventListenerOptions | boolean,
  ): void;
  removeEventListener(
    tipo: string,
    fn: EventListener,
    opcoes?: EventListenerOptions | boolean,
  ): void;
  requestAnimationFrame(callback: FrameRequestCallback): number;
  cancelAnimationFrame(id: number): void;
  scrollTo(opcoes: ScrollToOptions): void;
  matchMedia(query: string): { matches: boolean };
}

function garantirBotao(doc: DocVoltarTopo): BotaoVoltarTopo {
  const existente = doc.querySelector(
    `button.${CLASSE_VOLTAR_TOPO}`,
  ) as BotaoVoltarTopo | null;
  if (existente) return existente;
  const wrap = doc.createElement("div");
  wrap.innerHTML = markupVoltarTopo();
  const botao = wrap.firstElementChild as unknown as BotaoVoltarTopo & Node;
  doc.body.appendChild(botao);
  return botao;
}

function garantirProgresso(doc: DocVoltarTopo): BarraProgressoLeitura {
  const existente = doc.querySelector(
    `.${CLASSE_PROGRESSO_LEITURA}`,
  ) as BarraProgressoLeitura | null;
  if (existente) return existente;
  const wrap = doc.createElement("div");
  wrap.innerHTML = markupProgressoLeitura();
  const barra = wrap.firstElementChild as unknown as BarraProgressoLeitura &
    Node;
  doc.body.appendChild(barra);
  return barra;
}

function aplicarVisibilidadeBotao(
  botao: BotaoVoltarTopo,
  janela: JanelaVoltarTopo,
  limiarPx: number,
): void {
  botao.hidden = !deveMostrarVoltarTopo(
    janela.scrollY,
    janela.location.hash,
    limiarPx,
  );
}

function aplicarProgresso(
  progresso: BarraProgressoLeitura,
  doc: DocVoltarTopo,
  janela: JanelaVoltarTopo,
): void {
  const noMapa = hashEhMapa(janela.location.hash);
  progresso.hidden = noMapa;
  if (noMapa) {
    const fill = progresso.querySelector(".progresso-leitura-barra");
    if (fill) fill.style.transform = "scaleX(0)";
    return;
  }
  const fracao = fracaoProgressoLeitura(
    janela.scrollY,
    doc.documentElement.scrollHeight,
    janela.innerHeight,
  );
  const fill = progresso.querySelector(".progresso-leitura-barra");
  if (fill) fill.style.transform = `scaleX(${fracao})`;
}

/**
 * Cria (se preciso) o botão e a barra de progresso, liga
 * scroll (passivo + rAF)/hashchange/click e devolve uma função
 * que remove os listeners e cancela o frame pendente.
 */
export function ligarVoltarTopo(
  doc: DocVoltarTopo = document,
  janela: JanelaVoltarTopo = window,
  limiarPx: number = LIMIAR_VOLTAR_TOPO_PX,
): () => void {
  const botao = garantirBotao(doc);
  const progresso = garantirProgresso(doc);

  const sincronizar = () => {
    aplicarVisibilidadeBotao(botao, janela, limiarPx);
    aplicarProgresso(progresso, doc, janela);
  };

  let rafId = 0;
  let scrollAgendado = false;
  const aoScroll = () => {
    if (scrollAgendado) return;
    scrollAgendado = true;
    rafId = janela.requestAnimationFrame(() => {
      scrollAgendado = false;
      rafId = 0;
      sincronizar();
    });
  };

  const aoClicar = () => {
    let reduzir: boolean;
    try {
      reduzir = janela.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduzir = false;
    }
    rolarAoTopo((opcoes) => janela.scrollTo(opcoes), reduzir);
  };

  janela.addEventListener("scroll", aoScroll, { passive: true });
  janela.addEventListener("hashchange", sincronizar);
  botao.addEventListener("click", aoClicar);
  sincronizar();

  return () => {
    if (rafId) {
      janela.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    scrollAgendado = false;
    janela.removeEventListener("scroll", aoScroll);
    janela.removeEventListener("hashchange", sincronizar);
    botao.removeEventListener("click", aoClicar);
    botao.hidden = true;
    progresso.hidden = true;
  };
}
