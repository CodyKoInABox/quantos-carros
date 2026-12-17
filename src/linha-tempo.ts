/** Linha do tempo do mapa: período escolhido na URL e camadas históricas. */

import { decodificarDiferencas } from "./historico";
import type { TipoHistorico } from "./historico";

/** Tipos com arquivo histórico por município (historico/tipo/<slug>.json). */
export const TIPOS_LINHA_TEMPO: Record<string, string> = {
  TOTAL: "total",
  AUTOMOVEL: "automovel",
  MOTOCICLETA: "motocicleta",
  CAMINHAO: "caminhao",
  ONIBUS: "onibus",
};

export type Periodo =
  | { modo: "atual" }
  /** Frota registrada no recorte `mes`. */
  | { modo: "mes"; mes: string }
  /** Crescimento em % de `de` até o recorte mais recente. */
  | { modo: "crescimento"; de: string };

export const PERIODO_ATUAL: Periodo = { modo: "atual" };

const MES = /^\d{4}-\d{2}$/;

/**
 * Lê ?mes=AAAA-MM ou ?comparar=AAAA-MM. Meses fora da série são ignorados;
 * o último recorte em ?mes equivale ao mapa atual.
 */
export function lerPeriodo(busca: string, meses: readonly string[]): Periodo {
  const p = new URLSearchParams(busca);
  const comparar = p.get("comparar");
  if (comparar && MES.test(comparar) && meses.includes(comparar)) {
    if (comparar !== meses[meses.length - 1])
      return { modo: "crescimento", de: comparar };
    return PERIODO_ATUAL;
  }
  const mes = p.get("mes");
  if (mes && MES.test(mes) && meses.includes(mes)) {
    if (mes === meses[meses.length - 1]) return PERIODO_ATUAL;
    return { modo: "mes", mes };
  }
  return PERIODO_ATUAL;
}

/** Grava o período na query, mantendo os outros parâmetros. */
export function escreverPeriodo(periodo: Periodo, buscaAtual = ""): string {
  const p = new URLSearchParams(buscaAtual);
  p.delete("mes");
  p.delete("comparar");
  if (periodo.modo === "mes") p.set("mes", periodo.mes);
  if (periodo.modo === "crescimento") p.set("comparar", periodo.de);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function mesmoPeriodo(a: Periodo, b: Periodo): boolean {
  if (a.modo !== b.modo) return false;
  if (a.modo === "mes" && b.modo === "mes") return a.mes === b.mes;
  if (a.modo === "crescimento" && b.modo === "crescimento")
    return a.de === b.de;
  return true;
}

/** Séries decodificadas por código IBGE (texto). */
export function decodificarTipo(
  arq: TipoHistorico,
): Map<string, (number | null)[]> {
  const out = new Map<string, (number | null)[]>();
  arq.municipios.forEach((c, i) => {
    out.set(String(c), decodificarDiferencas(arq.v[i] ?? []));
  });
  return out;
}

/** Valores de um recorte; municípios sem dados (null) ficam de fora. */
export function valoresNoRecorte(
  series: Map<string, (number | null)[]>,
  indice: number,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const [c, s] of series) {
    const v = s[indice];
    if (typeof v === "number") out.set(c, v);
  }
  return out;
}

/**
 * Crescimento em % entre dois recortes. Fica de fora quem não tem dados em
 * algum dos dois ou tinha zero no início (crescimento indefinido).
 */
export function crescimento(
  series: Map<string, (number | null)[]>,
  inicio: number,
  fim: number,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const [c, s] of series) {
    const a = s[inicio];
    const b = s[fim];
    if (typeof a !== "number" || typeof b !== "number" || a === 0) continue;
    out.set(c, ((b - a) / a) * 100);
  }
  return out;
}

/** Recortes da animação: dezembros e o recorte mais recente. */
export function passosAnimacao(meses: readonly string[]): string[] {
  const ultimo = meses.length - 1;
  return meses.filter((m, i) => m.endsWith("-12") || i === ultimo);
}
