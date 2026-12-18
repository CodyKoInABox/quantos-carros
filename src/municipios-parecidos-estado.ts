/**
 * Municípios de frota parecida no mesmo estado: vizinhos no ranking estadual
 * por frota total. Contas puras, sem DOM.
 */

import { hashComparar } from "./comparar";

export const LIMITE_PADRAO_PARECIDOS = 6;

export interface MunicipioFrotaEstado {
  codigo: string;
  nome: string;
  uf: string;
  total: number;
}

export interface MunicipiosParecidosNoEstado {
  /** Vizinhos no ranking estadual (até `limite`), ordenados por frota desc. */
  vizinhas: MunicipioFrotaEstado[];
  /** Até 2 mais próximos por |Δ frota| (para o atalho de comparação). */
  paraComparar: MunicipioFrotaEstado[];
  /** Hash `#/comparar?cidades=…` com atual + paraComparar, ou null se vazio. */
  compararSemelhantes: string | null;
}

/** Ordenação estadual: frota desc, depois nome, depois código. */
export function compararRankingFrota(
  a: MunicipioFrotaEstado,
  b: MunicipioFrotaEstado,
): number {
  return (
    b.total - a.total ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.codigo.localeCompare(b.codigo)
  );
}

/**
 * Janela de até `limite` vizinhos no ranking, balanceando acima e abaixo do
 * índice atual. No topo ou na base, completa com o lado disponível.
 */
export function selecionarVizinhosRanking<T>(
  ranking: readonly T[],
  indiceAtual: number,
  limite: number,
): T[] {
  const n = ranking.length;
  if (n <= 1 || limite <= 0) return [];
  if (indiceAtual < 0 || indiceAtual >= n) return [];

  const half = Math.floor(limite / 2);
  let start = Math.max(0, indiceAtual - half);
  let end = start + limite + 1; // +1 inclui o atual na janela
  if (end > n) {
    end = n;
    start = Math.max(0, end - limite - 1);
  }
  return [
    ...ranking.slice(start, indiceAtual),
    ...ranking.slice(indiceAtual + 1, end),
  ];
}

/**
 * Até `limite` municípios mais próximos por diferença absoluta de frota
 * (desempate: frota desc, nome, código). Exclui o município atual.
 */
export function municipiosMaisProximosPorFrota(
  atual: MunicipioFrotaEstado,
  candidatos: readonly MunicipioFrotaEstado[],
  limite = 2,
): MunicipioFrotaEstado[] {
  if (limite <= 0) return [];
  return candidatos
    .filter((c) => c.codigo !== atual.codigo && c.uf === atual.uf)
    .sort(
      (a, b) =>
        Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
        b.total - a.total ||
        a.nome.localeCompare(b.nome, "pt-BR") ||
        a.codigo.localeCompare(b.codigo),
    )
    .slice(0, limite);
}

/**
 * Vizinhos de frota parecida no mesmo estado.
 * Filtra pela `uf` do atual, ordena por frota total desc e escolhe até
 * `limite` vizinhos no ranking (balanceando acima/abaixo). UF com um só
 * município (ex.: DF) devolve lista vazia.
 */
export function municipiosParecidosNoEstado(
  atual: MunicipioFrotaEstado,
  todos: readonly MunicipioFrotaEstado[],
  limite = LIMITE_PADRAO_PARECIDOS,
): MunicipiosParecidosNoEstado {
  const daUf = todos
    .filter((m) => m.uf === atual.uf)
    .sort(compararRankingFrota);

  if (daUf.length <= 1) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const indice = daUf.findIndex((m) => m.codigo === atual.codigo);
  if (indice < 0) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const vizinhas = selecionarVizinhosRanking(daUf, indice, Math.max(0, limite));
  const paraComparar = municipiosMaisProximosPorFrota(atual, daUf, 2);
  const compararSemelhantes =
    paraComparar.length >= 1
      ? hashComparar([atual.codigo, ...paraComparar.map((m) => m.codigo)])
      : null;

  return { vizinhas, paraComparar, compararSemelhantes };
}
