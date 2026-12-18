/**
 * Outras regiões do Brasil: as demais grandes regiões ordenadas por frota
 * total, com atalho de comparação (atual + vizinhas mais próximas em frota).
 * Contas puras, sem DOM.
 */

import { MAX_ITENS, hashCompararRegioes } from "./comparar-mm-rotas";

/** Quantas regiões vizinhas cabem no comparador além da atual. */
export const LIMITE_COMPARAR_REGIOES = Math.max(0, MAX_ITENS - 1);

export interface RegiaoFrota {
  slug: string;
  nome: string;
  total: number;
}

export interface OutrasRegioesBrasil {
  /** As demais regiões (sem a atual), frota total desc. */
  outras: RegiaoFrota[];
  /** Até `LIMITE_COMPARAR_REGIOES` mais próximas por |Δ frota|. */
  paraComparar: RegiaoFrota[];
  /** Hash `#/comparar/regioes?itens=…` com atual + paraComparar, ou null. */
  compararRegioes: string | null;
}

/** Ordenação: frota desc, desempate determinístico por slug. */
export function compararRankingFrotaRegiao(
  a: RegiaoFrota,
  b: RegiaoFrota,
): number {
  return b.total - a.total || a.slug.localeCompare(b.slug);
}

/**
 * Até `limite` regiões mais próximas por diferença absoluta de frota
 * (desempate: frota desc, depois slug). Exclui a região atual.
 */
export function regioesMaisProximasPorFrota(
  atual: RegiaoFrota,
  candidatas: readonly RegiaoFrota[],
  limite = LIMITE_COMPARAR_REGIOES,
): RegiaoFrota[] {
  if (limite <= 0) return [];
  const s = atual.slug.toLowerCase();
  return candidatas
    .filter((c) => c.slug.toLowerCase() !== s)
    .sort(
      (a, b) =>
        Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
        b.total - a.total ||
        a.slug.localeCompare(b.slug),
    )
    .slice(0, limite);
}

/**
 * Outras regiões do Brasil a partir do conjunto das 5 grandes regiões.
 * Devolve as demais ordenadas por frota total desc e o atalho de comparação
 * (atual + até `LIMITE_COMPARAR_REGIOES` vizinhas), respeitando `MAX_ITENS`
 * de `#/comparar/regioes`.
 */
export function outrasRegioesDoBrasilPorFrota(
  atual: RegiaoFrota,
  todas: readonly RegiaoFrota[],
): OutrasRegioesBrasil {
  const s = atual.slug.toLowerCase();
  const ranking = [...todas]
    .map((r) => ({
      slug: r.slug.toLowerCase(),
      nome: r.nome,
      total: r.total,
    }))
    .sort(compararRankingFrotaRegiao);

  const atualNorm = ranking.find((r) => r.slug === s);
  if (!atualNorm || ranking.length <= 1) {
    return { outras: [], paraComparar: [], compararRegioes: null };
  }

  const outras = ranking.filter((r) => r.slug !== s);
  const paraComparar = regioesMaisProximasPorFrota(
    atualNorm,
    ranking,
    LIMITE_COMPARAR_REGIOES,
  );
  const compararRegioes =
    paraComparar.length >= 1
      ? hashCompararRegioes([
          atualNorm.slug,
          ...paraComparar.map((r) => r.slug),
        ])
      : null;

  return { outras, paraComparar, compararRegioes };
}
