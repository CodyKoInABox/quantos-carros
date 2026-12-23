/**
 * Linha do tempo do mapa: reexporta o período (URL) e a matemática das séries.
 * O período fica em `periodo-mapa.ts` (chunk inicial); `decodificarTipo` /
 * `crescimento` / `valoresNoRecorte` puxam `historico` e entram no chunk lazy.
 */

import { decodificarDiferencas } from "./historico";
import type { TipoHistorico } from "./historico";

export {
  PERIODO_ATUAL,
  TIPOS_LINHA_TEMPO,
  escreverPeriodo,
  lerPeriodo,
  mesmoPeriodo,
  passosAnimacao,
} from "./periodo-mapa";
export type { Periodo } from "./periodo-mapa";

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
