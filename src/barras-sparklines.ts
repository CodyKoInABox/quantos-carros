/**
 * Camada visual compartilhada das barras proporcionais (distribuição de
 * frota / rankings) e dos mini-gráficos SVG de evolução (sparklines).
 *
 * Importa `barras-sparklines-moderno.css`. Não editar style.css / main.ts /
 * dimensoes-frota-moderno.css / duelo-modelos-moderno.css.
 */

import "./barras-sparklines-moderno.css";

/** Classe âncora do polimento visual (CSS dedicado). */
export const CLASSE_BARRAS_SPARKLINES = "bs-moderno";

/**
 * Marca um SVG de evolução/comparação para o polimento de sparkline.
 * Idempotente; no-op se `svg` for nulo.
 */
export function marcarSvgSparkline(svg: SVGElement | null | undefined): void {
  if (!svg?.classList?.add) return;
  svg.classList.add(CLASSE_BARRAS_SPARKLINES);
}

/**
 * Largura percentual (0–100) para preenchimento de barra proporcional.
 * Valores inválidos / ≤ 0 → 0; acima do máximo → 100.
 */
export function larguraBarraSparklines(
  valor: number | null | undefined,
  maxLider: number,
): number {
  if (
    valor === null ||
    valor === undefined ||
    !Number.isFinite(valor) ||
    valor <= 0 ||
    !Number.isFinite(maxLider) ||
    maxLider <= 0
  ) {
    return 0;
  }
  return Math.min(100, Math.max(0, (valor / maxLider) * 100));
}

/**
 * HTML da trilha + preenchimento (frota / rankings genéricos).
 * `pctLargura` é clampado em 0–100.
 */
export function htmlBarraProporcionalSparklines(pctLargura: number): string {
  const w = Number.isFinite(pctLargura)
    ? Math.max(0, Math.min(100, pctLargura))
    : 0;
  return (
    `<span class="barra-trilha ${CLASSE_BARRAS_SPARKLINES}" aria-hidden="true">` +
    `<span class="barra" style="width:${w.toFixed(1)}%"></span>` +
    `</span>`
  );
}
