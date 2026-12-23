/**
 * Período do mapa na URL (?mes= / ?comparar=) e constantes da linha do tempo.
 * Sem dependência de `historico.ts` — fica no chunk inicial; a matemática das
 * séries históricas fica em `linha-tempo.ts` (carregada sob demanda).
 */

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

/** Recortes da animação: dezembros e o recorte mais recente. */
export function passosAnimacao(meses: readonly string[]): string[] {
  const ultimo = meses.length - 1;
  return meses.filter((m, i) => m.endsWith("-12") || i === ultimo);
}
