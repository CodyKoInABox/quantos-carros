/**
 * Mês base do mapa de crescimento (primeiro recorte da série histórica).
 *
 * Fica separado de `destaques.ts` / `presets-mapa.ts` para o chunk inicial
 * e a ponte Ranking ↔ Mapa não puxarem o catálogo pesado de presets.
 */
export const MES_COMPARAR_CRESCIMENTO = "2013-12";

/** Alias usado pelos presets do mapa e por `ranking-para-mapa`. */
export const MES_CRESCIMENTO_PRESET = MES_COMPARAR_CRESCIMENTO;

/** Categoria de combustível do mapa para elétricos/híbridos. */
export const SLUG_ELETRICO_PRESET = "eletrico";
