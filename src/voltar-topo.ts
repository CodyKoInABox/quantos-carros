/**
 * Botão flutuante "Voltar ao topo" para páginas longas.
 * Fica oculto no mapa (`#/`) e só aparece após rolar além do limiar.
 */

import { lerRota } from "./rotas";

/** Rolagem mínima (px) para exibir o botão. */
export const LIMIAR_VOLTAR_TOPO_PX = 400;

/** Rótulo acessível e texto do botão. */
export const ROTULO_VOLTAR_TOPO = "Voltar ao topo";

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
    `<button type="button" class="voltar-topo" hidden` +
    ` aria-label="${ROTULO_VOLTAR_TOPO}" title="${ROTULO_VOLTAR_TOPO}">` +
    `<span class="voltar-topo-icone" aria-hidden="true">↑</span>` +
    `<span class="voltar-topo-texto">Topo</span>` +
    `</button>`
  );
}

interface BotaoVoltarTopo {
  hidden: boolean;
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
  classList: { contains(token: string): boolean };
}

interface DocVoltarTopo {
  body: { appendChild(no: Node): Node };
  querySelector(sel: string): BotaoVoltarTopo | null;
  createElement(tag: string): HTMLElement;
}

interface JanelaVoltarTopo {
  scrollY: number;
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
  scrollTo(opcoes: ScrollToOptions): void;
  matchMedia(query: string): { matches: boolean };
}

function garantirBotao(doc: DocVoltarTopo): BotaoVoltarTopo {
  const existente = doc.querySelector("button.voltar-topo");
  if (existente) return existente;
  const wrap = doc.createElement("div");
  wrap.innerHTML = markupVoltarTopo();
  const botao = wrap.firstElementChild as unknown as BotaoVoltarTopo & Node;
  doc.body.appendChild(botao);
  return botao;
}

function aplicarVisibilidade(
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

/**
 * Cria (se preciso) o botão, liga scroll/hashchange/click e devolve
 * uma função que remove os listeners.
 */
export function ligarVoltarTopo(
  doc: DocVoltarTopo = document,
  janela: JanelaVoltarTopo = window,
  limiarPx: number = LIMIAR_VOLTAR_TOPO_PX,
): () => void {
  const botao = garantirBotao(doc);

  const sincronizar = () => aplicarVisibilidade(botao, janela, limiarPx);

  const aoClicar = () => {
    let reduzir: boolean;
    try {
      reduzir = janela.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduzir = false;
    }
    rolarAoTopo((opcoes) => janela.scrollTo(opcoes), reduzir);
  };

  janela.addEventListener("scroll", sincronizar, { passive: true });
  janela.addEventListener("hashchange", sincronizar);
  botao.addEventListener("click", aoClicar);
  sincronizar();

  return () => {
    janela.removeEventListener("scroll", sincronizar);
    janela.removeEventListener("hashchange", sincronizar);
    botao.removeEventListener("click", aoClicar);
    botao.hidden = true;
  };
}
