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

/**
 * Posição da dica ao lado do cursor (x, y), virando para o outro lado quando não cabe e
 * prendendo nas quatro bordas da área do mapa (desktop e mobile estreito).
 */
export function posicaoDica(
  x: number,
  y: number,
  largura: number,
  altura: number,
  areaLargura: number,
  areaAltura: number,
  margem = 12,
): PosicaoDica {
  let esquerda = x + margem;
  let topo = y + margem;
  if (esquerda + largura > areaLargura) esquerda = x - largura - margem;
  if (topo + altura > areaAltura) topo = y - altura - margem;
  // Após o flip, ainda pode sobrar (dica maior que a área): prende nas 4 bordas.
  const maxEsq = Math.max(0, areaLargura - largura);
  const maxTopo = Math.max(0, areaAltura - altura);
  return {
    esquerda: Math.max(0, Math.min(esquerda, maxEsq)),
    topo: Math.max(0, Math.min(topo, maxTopo)),
  };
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
