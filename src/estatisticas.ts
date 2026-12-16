/** Agregados, comparações e rankings por município, UF e Brasil. */

import type { Frota, Municipios } from "./dados";

export interface Posicao {
  posicao: number;
  de: number;
}

/**
 * Posição de `codigo` num ranking decrescente (1 = maior valor).
 * Empates recebem a mesma posição. `de` é o número de municípios considerados.
 */
export function posicao(
  valores: Map<string, number>,
  codigo: string,
  filtro?: (c: string) => boolean,
): Posicao | null {
  const alvo = valores.get(codigo);
  if (alvo === undefined) return null;
  let maiores = 0;
  let de = 0;
  for (const [c, v] of valores) {
    if (filtro && !filtro(c)) continue;
    de++;
    if (v > alvo) maiores++;
  }
  return { posicao: maiores + 1, de };
}

export interface Agregado {
  veiculos: number;
  populacao: number;
  municipios: number;
}

/** Soma veículos e população por coluna, para um conjunto de municípios. */
export function agregar(
  frota: Frota,
  municipios: Municipios,
  filtro?: (c: string) => boolean,
): Agregado[] {
  const soma = frota.colunas.map(() => 0);
  let populacao = 0;
  let n = 0;
  for (const [c, linha] of Object.entries(frota.municipios)) {
    if (filtro && !filtro(c)) continue;
    n++;
    populacao += municipios[c]?.populacao ?? 0;
    linha.forEach((v, i) => {
      soma[i] = (soma[i] ?? 0) + v;
    });
  }
  return soma.map((veiculos) => ({ veiculos, populacao, municipios: n }));
}

/** Veículos por 1.000 habitantes de um agregado; null sem população. */
export function taxaPorMil(a: {
  veiculos: number;
  populacao: number;
}): number | null {
  return a.populacao > 0 ? (a.veiculos / a.populacao) * 1000 : null;
}

/** Mesma UF: os dois primeiros dígitos do código IBGE. */
export function mesmaUf(codigo: string): (c: string) => boolean {
  const uf = codigo.slice(0, 2);
  return (c) => c.slice(0, 2) === uf;
}

/** Valores por 1.000 habitantes por código (municípios sem população ficam de fora). */
export function taxasPorMil(
  valores: Map<string, number>,
  municipios: Municipios,
): Map<string, number> {
  const r = new Map<string, number>();
  for (const [c, v] of valores) {
    const p = municipios[c]?.populacao;
    if (p && p > 0) r.set(c, (v / p) * 1000);
  }
  return r;
}
