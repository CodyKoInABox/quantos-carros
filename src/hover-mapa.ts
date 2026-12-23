/**
 * Utilidades para o hover (mouse sobre o mapa) ficar leve: evitar trabalho repetido quando o
 * município apontado não mudou e posicionar a dica sem forçar layout a cada movimento.
 */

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
): Required<Pick<OpcoesPosicaoDica, "margem" | "reservarLegenda">> &
  Pick<OpcoesPosicaoDica, "reservaLargura" | "reservaAltura"> {
  if (typeof margemOuOpcoes === "number" || margemOuOpcoes === undefined) {
    return {
      margem: margemOuOpcoes ?? 12,
      reservarLegenda: true,
    };
  }
  return {
    margem: margemOuOpcoes.margem ?? 12,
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
  margemOuOpcoes: number | OpcoesPosicaoDica = 12,
): PosicaoDica {
  const op = resolveOpcoesPosicao(margemOuOpcoes);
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
