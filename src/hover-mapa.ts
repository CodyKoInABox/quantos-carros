/**
 * Utilidades para o hover (mouse sobre o mapa) ficar leve: evitar trabalho repetido quando o
 * município apontado não mudou e posicionar a dica sem forçar layout a cada movimento.
 */

import "./mapa-leitura-moderno.css";
import "./mapa-leitura-ux-moderno.css";
import "./mapa-controles-flutuantes-moderno.css";

import { esc } from "./html";

/**
 * Guarda o último município destacado e só repassa mudanças reais.
 * Devolve true quando o destaque mudou (e `aplicar` foi chamado).
 */
export function criarDestaqueDeduplicado(
  aplicar: (codigo: string | null, anterior: string | null) => void,
): (codigo: string | null) => boolean {
  let atual: string | null = null;
  return (codigo) => {
    if (codigo === atual) return false;
    const anterior = atual;
    atual = codigo;
    aplicar(codigo, anterior);
    return true;
  };
}

export interface PosicaoDica {
  esquerda: number;
  topo: number;
}

/** Alvo mínimo do balão `#dica` (DOM real ou fake de teste). */
export interface AlvoDica {
  setAttribute(nome: string, valor: string): void;
  getAttribute?(nome: string): string | null;
  style?: { pointerEvents?: string; left?: string; top?: string };
}

/**
 * Garante a11y do tooltip: status educado, atômico, sem capturar ponteiro.
 * O CSS reforça `pointer-events: none` em `.dica`.
 */
export function prepararElementoDica(el: AlvoDica): void {
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.setAttribute("aria-atomic", "true");
  if (el.style) el.style.pointerEvents = "none";
}

/** Aplica `left`/`top` em px a partir de `posicaoDica`. */
export function aplicarPosicaoDica(el: AlvoDica, pos: PosicaoDica): void {
  if (!el.style) return;
  el.style.left = `${pos.esquerda}px`;
  el.style.top = `${pos.topo}px`;
}

/** Margem padrão entre cursor e dica (desktop / área larga). */
export const MARGEM_DICA_PADRAO = 12;

/** Margem reduzida em telas estreitas (ex.: 360px) para caber sem vazamento. */
export const MARGEM_DICA_ESTREITA = 8;

/** Largura (px) abaixo da qual usa margem estreita por padrão. */
export const LARGURA_AREA_ESTREITA_PX = 360;

/** Opções extras de posicionamento da dica (legenda, margem). */
export interface OpcoesPosicaoDica {
  margem?: number;
  /**
   * Reserva o canto inferior direito (legenda desktop) para a dica não cobrir.
   * Ligado por padrão em áreas ≥769px de largura.
   */
  reservarLegenda?: boolean;
  /** Largura reservada no canto inferior direito (px). */
  reservaLargura?: number;
  /** Altura reservada no canto inferior direito (px). */
  reservaAltura?: number;
}

function resolveOpcoesPosicao(
  margemOuOpcoes: number | OpcoesPosicaoDica | undefined,
  areaLargura: number,
): Required<Pick<OpcoesPosicaoDica, "margem" | "reservarLegenda">> &
  Pick<OpcoesPosicaoDica, "reservaLargura" | "reservaAltura"> {
  if (typeof margemOuOpcoes === "number") {
    return {
      margem: margemOuOpcoes,
      reservarLegenda: true,
    };
  }
  if (margemOuOpcoes === undefined) {
    return {
      margem:
        areaLargura <= LARGURA_AREA_ESTREITA_PX
          ? MARGEM_DICA_ESTREITA
          : MARGEM_DICA_PADRAO,
      reservarLegenda: true,
    };
  }
  return {
    margem:
      margemOuOpcoes.margem ??
      (areaLargura <= LARGURA_AREA_ESTREITA_PX
        ? MARGEM_DICA_ESTREITA
        : MARGEM_DICA_PADRAO),
    reservarLegenda: margemOuOpcoes.reservarLegenda ?? true,
    reservaLargura: margemOuOpcoes.reservaLargura,
    reservaAltura: margemOuOpcoes.reservaAltura,
  };
}

function intersectaReserva(
  esquerda: number,
  topo: number,
  largura: number,
  altura: number,
  areaLargura: number,
  areaAltura: number,
  reservaLargura: number,
  reservaAltura: number,
): boolean {
  if (reservaLargura <= 0 || reservaAltura <= 0) return false;
  const rEsq = areaLargura - reservaLargura;
  const rTopo = areaAltura - reservaAltura;
  return !(
    esquerda + largura <= rEsq ||
    esquerda >= areaLargura ||
    topo + altura <= rTopo ||
    topo >= areaAltura
  );
}

/**
 * True se a caixa da dica cabe inteira na área (sem coordenadas negativas
 * nem vazamento pelas bordas).
 */
export function dicaDentroDaArea(
  pos: PosicaoDica,
  largura: number,
  altura: number,
  areaLargura: number,
  areaAltura: number,
): boolean {
  return (
    pos.esquerda >= 0 &&
    pos.topo >= 0 &&
    pos.esquerda + largura <= areaLargura &&
    pos.topo + altura <= areaAltura
  );
}

/**
 * Posição da dica ao lado do cursor (x, y), virando para o outro lado quando não cabe e
 * prendendo nas quatro bordas da área do mapa (desktop e mobile estreito).
 * Em desktop, evita o canto inferior direito onde fica a legenda.
 */
export function posicaoDica(
  x: number,
  y: number,
  largura: number,
  altura: number,
  areaLargura: number,
  areaAltura: number,
  margemOuOpcoes?: number | OpcoesPosicaoDica,
): PosicaoDica {
  const op = resolveOpcoesPosicao(margemOuOpcoes, areaLargura);
  const margem = op.margem;
  const maxEsq = Math.max(0, areaLargura - largura);
  const maxTopo = Math.max(0, areaAltura - altura);

  const prender = (esquerda: number, topo: number): PosicaoDica => ({
    esquerda: Math.max(0, Math.min(esquerda, maxEsq)),
    topo: Math.max(0, Math.min(topo, maxTopo)),
  });

  let esquerda = x + margem;
  let topo = y + margem;
  if (esquerda + largura > areaLargura) esquerda = x - largura - margem;
  if (topo + altura > areaAltura) topo = y - altura - margem;
  const pos = prender(esquerda, topo);

  const reservar =
    op.reservarLegenda && areaLargura >= 769 && areaAltura >= 360;
  if (!reservar) return pos;

  const reservaLargura =
    op.reservaLargura ?? Math.min(288, Math.round(areaLargura * 0.32));
  const reservaAltura =
    op.reservaAltura ?? Math.min(152, Math.round(areaAltura * 0.26));

  if (
    !intersectaReserva(
      pos.esquerda,
      pos.topo,
      largura,
      altura,
      areaLargura,
      areaAltura,
      reservaLargura,
      reservaAltura,
    )
  ) {
    return pos;
  }

  // Tenta empurrar para longe da legenda (esquerda e/ou cima).
  const candidatos: PosicaoDica[] = [
    prender(x - largura - margem, y + margem),
    prender(x + margem, y - altura - margem),
    prender(x - largura - margem, y - altura - margem),
    prender(areaLargura - reservaLargura - largura - margem, pos.topo),
    prender(pos.esquerda, areaAltura - reservaAltura - altura - margem),
  ];

  for (const c of candidatos) {
    if (
      !intersectaReserva(
        c.esquerda,
        c.topo,
        largura,
        altura,
        areaLargura,
        areaAltura,
        reservaLargura,
        reservaAltura,
      )
    ) {
      return c;
    }
  }

  return pos;
}

/** Texto da ação no rodapé do tooltip (desktop). */
export const TEXTO_DICA_ACAO = "Clique para ver a página da cidade";

/**
 * Monta o HTML do tooltip de hover (nome + linhas + ação opcional).
 * Números devem chegar já formatados; o CSS aplica tabular-nums.
 */
export function htmlConteudoDica(opcoes: {
  nome: string;
  uf: string;
  linhas: readonly string[];
  acao?: string | false;
}): string {
  const partes: string[] = [
    `<div><strong>${esc(opcoes.nome)} – ${esc(opcoes.uf)}</strong></div>`,
  ];
  for (const linha of opcoes.linhas) {
    partes.push(`<div>${esc(linha)}</div>`);
  }
  if (opcoes.acao !== false) {
    const texto = opcoes.acao ?? TEXTO_DICA_ACAO;
    partes.push(`<div class="dica-acao">${esc(texto)}</div>`);
  }
  return partes.join("");
}

export interface AlvoDicaMapa {
  classList: { add(...tokens: string[]): void };
  setAttribute(nome: string, valor: string): void;
}

/**
 * Garante role/aria-live no `#dica` (status transitório). Idempotente.
 */
export function prepararDicaMapa(dica: AlvoDicaMapa): void {
  dica.classList.add("dica");
  dica.setAttribute("role", "status");
  dica.setAttribute("aria-live", "polite");
  dica.setAttribute("aria-atomic", "true");
}

/**
 * Junta chamadas repetidas numa só por quadro de animação, usando sempre os argumentos da
 * última chamada. `cancelar` descarta uma chamada pendente (ex.: o mouse saiu do mapa).
 */
export function agruparPorQuadro<A extends unknown[]>(
  fn: (...args: A) => void,
  agendar: (cb: () => void) => number = (cb) => requestAnimationFrame(cb),
  cancelarAgendamento: (id: number) => void = (id) => cancelAnimationFrame(id),
): ((...args: A) => void) & { cancelar: () => void } {
  let id: number | null = null;
  let ultimos: A | null = null;
  const agrupada = (...args: A) => {
    ultimos = args;
    if (id !== null) return;
    id = agendar(() => {
      id = null;
      const a = ultimos;
      ultimos = null;
      if (a) fn(...a);
    });
  };
  return Object.assign(agrupada, {
    cancelar: () => {
      if (id !== null) cancelarAgendamento(id);
      id = null;
      ultimos = null;
    },
  });
}
