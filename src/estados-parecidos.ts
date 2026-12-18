/**
 * Estados de frota parecida: vizinhos no ranking nacional por frota total.
 * Contas puras, sem DOM.
 */

import { hashCompararEstados } from "./comparar-mm-rotas";
import { selecionarVizinhosRanking } from "./municipios-parecidos-estado";

export const LIMITE_PADRAO_ESTADOS_PARECIDOS = 6;

export interface EstadoFrota {
  uf: string;
  nome: string;
  total: number;
}

export interface EstadosFrotaParecida {
  /** Vizinhos no ranking nacional (até `limite`), ordenados por frota desc. */
  vizinhas: EstadoFrota[];
  /** Até 2 mais próximos por |Δ frota| (para o atalho de comparação). */
  paraComparar: EstadoFrota[];
  /** Hash `#/comparar/estados?itens=…` com atual + paraComparar, ou null se vazio. */
  compararSemelhantes: string | null;
}

/** Ordenação nacional: frota desc, desempate determinístico por sigla UF. */
export function compararRankingFrotaEstado(
  a: EstadoFrota,
  b: EstadoFrota,
): number {
  return b.total - a.total || a.uf.localeCompare(b.uf);
}

/**
 * Até `limite` estados mais próximos por diferença absoluta de frota
 * (desempate: frota desc, depois sigla UF). Exclui a UF atual.
 */
export function estadosMaisProximosPorFrota(
  atual: EstadoFrota,
  candidatos: readonly EstadoFrota[],
  limite = 2,
): EstadoFrota[] {
  if (limite <= 0) return [];
  const u = atual.uf.toUpperCase();
  return candidatos
    .filter((c) => c.uf.toUpperCase() !== u)
    .sort(
      (a, b) =>
        Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
        b.total - a.total ||
        a.uf.localeCompare(b.uf),
    )
    .slice(0, limite);
}

/**
 * Vizinhos de frota parecida no ranking nacional de UFs.
 * Ordena por frota total desc (desempate por sigla) e escolhe até `limite`
 * vizinhos no ranking (balanceando acima/abaixo). Com uma só UF, devolve
 * lista vazia.
 */
export function estadosFrotaParecida(
  atual: EstadoFrota,
  todos: readonly EstadoFrota[],
  limite = LIMITE_PADRAO_ESTADOS_PARECIDOS,
): EstadosFrotaParecida {
  const u = atual.uf.toUpperCase();
  const ranking = [...todos]
    .map((e) => ({
      uf: e.uf.toUpperCase(),
      nome: e.nome,
      total: e.total,
    }))
    .sort(compararRankingFrotaEstado);

  if (ranking.length <= 1) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const indice = ranking.findIndex((e) => e.uf === u);
  if (indice < 0) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const atualNorm = ranking[indice]!;
  const vizinhas = selecionarVizinhosRanking(
    ranking,
    indice,
    Math.max(0, limite),
  );
  const paraComparar = estadosMaisProximosPorFrota(atualNorm, ranking, 2);
  const compararSemelhantes =
    paraComparar.length >= 1
      ? hashCompararEstados([atualNorm.uf, ...paraComparar.map((e) => e.uf)])
      : null;

  return { vizinhas, paraComparar, compararSemelhantes };
}
