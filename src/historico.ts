/** Série histórica da frota (public/data/historico/): leitura, decodificação e recortes. */

import { buscarJson } from "./dados";

export type ValorSerie = number | null;

export interface MetaHistorico {
  meses: string[];
  recortes: { mes: string; tipos: string[] }[];
  tipos_cidade: string[];
  observacoes?: string[];
}

export interface NacionalHistorico {
  meses: string[];
  /** "BR", região ("sudeste"…) ou UF → coluna ("TOTAL"…) → valor em cada recorte. */
  series: Record<string, Record<string, number[]>>;
}

export interface UfHistorico {
  uf: string;
  meses: string[];
  colunas: string[];
  codificacao: string;
  municipios: number[];
  /** v[município][coluna][recorte], em diferenças. */
  v: ValorSerie[][][];
}

export interface TipoHistorico {
  meses: string[];
  municipios: number[];
  codificacao: string;
  /** v[município][recorte], em diferenças. */
  v: ValorSerie[][];
}

const cache = new Map<string, Promise<unknown>>();

function carregar<T>(caminho: string): Promise<T> {
  let p = cache.get(caminho);
  if (!p) {
    p = buscarJson<T>(caminho);
    cache.set(caminho, p);
    p.catch(() => cache.delete(caminho));
  }
  return p as Promise<T>;
}

export const carregarMetaHistorico = () =>
  carregar<MetaHistorico>("historico/meta.json");
export const carregarNacionalHistorico = () =>
  carregar<NacionalHistorico>("historico/nacional.json");
export const carregarUfHistorico = (uf: string) =>
  carregar<UfHistorico>(`historico/uf/${uf}.json`);
export const carregarTipoHistorico = (tipo: string) =>
  carregar<TipoHistorico>(`historico/tipo/${tipo}.json`);

/**
 * Desfaz a codificação em diferenças: cada valor é a soma dos anteriores.
 * `null` indica município que ainda não existia e continua `null`.
 */
export function decodificarDiferencas(
  deltas: readonly ValorSerie[],
): ValorSerie[] {
  const out: ValorSerie[] = [];
  let anterior = 0;
  for (const d of deltas) {
    if (d === null || d === undefined) {
      out.push(null);
      continue;
    }
    anterior += d;
    out.push(anterior);
  }
  return out;
}

/** Séries decodificadas do município no arquivo da UF, por coluna; null se não estiver no arquivo. */
export function seriesDoMunicipio(
  arq: UfHistorico,
  codigo: string | number,
): Record<string, ValorSerie[]> | null {
  const i = arq.municipios.indexOf(Number(codigo));
  if (i < 0) return null;
  const linha = arq.v[i] ?? [];
  const out: Record<string, ValorSerie[]> = {};
  arq.colunas.forEach((c, j) => {
    out[c] = decodificarDiferencas(linha[j] ?? []);
  });
  return out;
}

export type VisaoEvolucao = "anual" | "mensal";

/**
 * Índices dos recortes de cada visão.
 * Anual: dezembro de cada ano e o último recorte (o mês mais recente).
 * Mensal: os recortes a partir do primeiro marcado como mensal, ou os 12 últimos.
 */
export function indicesDaVisao(
  meses: readonly string[],
  visao: VisaoEvolucao,
  recortes?: readonly { mes: string; tipos: string[] }[],
): number[] {
  if (meses.length === 0) return [];
  if (visao === "anual") {
    const ultimo = meses.length - 1;
    return meses
      .map((m, i) => (m.endsWith("-12") || i === ultimo ? i : -1))
      .filter((i) => i >= 0);
  }
  let inicio = recortes
    ? meses.findIndex((m) =>
        recortes.find((r) => r.mes === m)?.tipos.includes("mensal"),
      )
    : -1;
  if (inicio < 0) inicio = Math.max(0, meses.length - 12);
  return meses.map((_, i) => i).filter((i) => i >= inicio);
}

export interface Variacao {
  de: number;
  para: number;
  absoluta: number;
  /** Crescimento em % (null se o valor inicial for zero). */
  percentual: number | null;
}

/** Variação entre dois valores; null se algum deles não existir. */
export function variacao(
  de: ValorSerie | undefined,
  para: ValorSerie | undefined,
): Variacao | null {
  if (de === null || de === undefined || para === null || para === undefined)
    return null;
  return {
    de,
    para,
    absoluta: para - de,
    percentual: de === 0 ? null : ((para - de) / de) * 100,
  };
}

/** Índice do primeiro recorte com valor (para séries que começam com null). */
export function primeiroComDados(serie: readonly ValorSerie[]): number {
  return serie.findIndex((v) => v !== null);
}

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

/** "2026-10" → "out/2026". */
export function mesCurto(mes: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(mes);
  const nome = m ? MESES_CURTOS[Number(m[2]) - 1] : undefined;
  return m && nome ? `${nome}/${m[1]}` : mes;
}
