/**
 * Linha do tempo do mapa: reexporta o período (URL) e a matemática das séries.
 * O período fica em `periodo-mapa.ts` (chunk inicial); `decodificarTipo` /
 * `crescimento` / `valoresNoRecorte` puxam `historico` e entram no chunk lazy.
 *
 * CSS moderno isolado: `linha-tempo-moderno.css` + `timeline-home-moderno.css`
 * (também importados pelo chunk inicial via `periodo-mapa.ts`) +
 * `graficos-export-ux-moderno.css` + `graficos-leitura-moderno.css`.
 */

import "./linha-tempo-moderno.css";
import "./timeline-home-moderno.css";
import "./graficos-export-ux-moderno.css";
import "./graficos-leitura-moderno.css";

import { decodificarDiferencas } from "./historico";
import type { TipoHistorico } from "./historico";

export {
  ARIA_PASSO_ANTERIOR,
  ARIA_PASSO_PROXIMO,
  ARIA_PAUSAR,
  ARIA_REPRODUZIR,
  ARIA_SLIDER,
  ARIA_VELOCIDADE,
  INTERVALO_ANIMACAO_MS,
  INTERVALO_ANIMACAO_REDUZIDO_MS,
  PERIODO_ATUAL,
  TIPOS_LINHA_TEMPO,
  VELOCIDADES_LINHA_TEMPO,
  agendarAprimoramentoLinhaTempo,
  aplicarAriaControlesLinhaTempo,
  aprimorarControlesLinhaTempo,
  atributosAriaSlider,
  deslocarIndicePeriodo,
  escreverPeriodo,
  fatorVelocidadeLinhaTempo,
  indiceDoPeriodo,
  intervaloAnimacaoComVelocidade,
  intervaloAnimacaoMs,
  lerPeriodo,
  mesDeCurto,
  mesPorExtenso,
  mesmoPeriodo,
  passosAnimacao,
  periodoDoIndice,
  rotuloAriaPlay,
  sincronizarProgressoSlider,
  textoAriaDeRotulo,
  textoAriaValorPeriodo,
} from "./periodo-mapa";
export type { Periodo, VelocidadeLinhaTempo } from "./periodo-mapa";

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
