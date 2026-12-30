/**
 * Polimento visual/a11y dos controles de zoom/reset e da legenda coroplética.
 * CSS isolado — não edita style.css / main.ts / mapa-card-moderno.css.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  ROTULO_EXPANDIR_LEGENDA,
  ROTULO_RECOLHER_LEGENDA,
  formatarExtremaLegenda,
  formatarRotuloFaixa,
  formatarValorLegenda,
  htmlCabecalhoLegenda,
} from "./legenda";
import {
  ROTULO_AFASTAR,
  ROTULO_APROXIMAR,
  ROTULO_CENTRALIZAR,
  ROTULO_GRUPO_ZOOM,
  TITLE_AFASTAR,
  TITLE_APROXIMAR,
  TITLE_CENTRALIZAR,
  htmlControlesZoomMapa,
} from "./mapa-zoom-controles";

const dir = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(dir, "mapa-controles-moderno.css"), "utf8");
const zoomModulo = readFileSync(join(dir, "mapa-zoom-controles.ts"), "utf8");
const main = readFileSync(join(dir, "main.ts"), "utf8");
const style = readFileSync(join(dir, "style.css"), "utf8");
const cardModerno = readFileSync(join(dir, "mapa-card-moderno.css"), "utf8");

describe("mapa-controles-moderno.css", () => {
  it("é importado pelo módulo de zoom do mapa, sem tocar style/main/card", () => {
    expect(zoomModulo).toContain('import "./mapa-controles-moderno.css"');
    expect(main).not.toContain("mapa-controles-moderno");
    expect(style).not.toContain("mapa-controles-moderno");
    expect(cardModerno).not.toContain("mapa-controles-moderno");
  });

  it("zoom: tokens DS, alvo ≥40px, focus-visible e modo escuro", () => {
    expect(css).toContain(".mapa-zoom-controles");
    expect(css).toContain(".mapa-zoom-btn");
    expect(css).toContain(".mapa-zoom-btn--reset");
    expect(css).toContain("--ds-card-borda");
    expect(css).toContain("--ds-controle-raio");
    expect(css).toMatch(/min-width:\s*40px/);
    expect(css).toMatch(/min-height:\s*40px/);
    expect(css).toMatch(
      /\.mapa-zoom-btn:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-zoom-controles/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.mapa-zoom-controles/);
  });

  it("legenda: compacta, tabular-nums e focus-visible no toggle", () => {
    expect(css).toContain(".mapa-palco .legenda");
    expect(css).toContain(".mapa-palco .legenda-titulo");
    expect(css).toContain(".mapa-palco .legenda-extrema");
    expect(css).toMatch(
      /\.mapa-palco \.legenda\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(/\.mapa-palco \.legenda li\s*\{[\s\S]*?tabular-nums/s);
    expect(css).toMatch(
      /\.mapa-palco \.legenda-toggle:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-palco \.legenda/);
    expect(css).toContain("max-width: min(16.5rem");
  });
});

describe("ARIA / rótulos dos controles de zoom", () => {
  it("expõe group + botões com aria-label e title em português", () => {
    const html = htmlControlesZoomMapa();
    expect(html).toContain('role="group"');
    expect(html).toContain(`aria-label="${ROTULO_GRUPO_ZOOM}"`);
    expect(ROTULO_GRUPO_ZOOM).toMatch(/zoom/i);

    expect(html).toContain(`aria-label="${ROTULO_APROXIMAR}"`);
    expect(html).toContain(`title="${TITLE_APROXIMAR}"`);
    expect(TITLE_APROXIMAR).toContain("+");

    expect(html).toContain(`aria-label="${ROTULO_AFASTAR}"`);
    expect(html).toContain(`title="${TITLE_AFASTAR}"`);
    expect(TITLE_AFASTAR).toContain("−");

    expect(html).toContain(`aria-label="${ROTULO_CENTRALIZAR}"`);
    expect(html).toContain(`title="${TITLE_CENTRALIZAR}"`);
    expect(ROTULO_CENTRALIZAR.toLowerCase()).toContain("brasil");
    expect(TITLE_CENTRALIZAR).toContain("0");
  });
});

describe("formatação de faixas da legenda", () => {
  it("monta rótulos tabulares limpos (pt-BR) sem repetir min=max", () => {
    expect(formatarRotuloFaixa("12.345", "45.678")).toBe("12.345 – 45.678");
    expect(formatarRotuloFaixa("0", "1.000")).toBe("0 – 1.000");
    expect(formatarRotuloFaixa("12,5%", "64,2%")).toBe("12,5% – 64,2%");
    expect(formatarRotuloFaixa("10", "10")).toBe("10");
    expect(formatarExtremaLegenda("1", "100")).toBe("1 – 100");
  });

  it("formatarValorLegenda alimenta faixas de total / por mil / %", () => {
    expect(formatarValorLegenda("total", 1234567)).toBe("1.234.567");
    expect(formatarValorLegenda("por1000", 42.7)).toBe("42,7");
    expect(formatarValorLegenda("pct", 8.5)).toBe("8,5%");

    const min = formatarValorLegenda("total", 1000);
    const max = formatarValorLegenda("total", 5000);
    expect(formatarRotuloFaixa(min, max)).toBe("1.000 – 5.000");
  });

  it("toggle da legenda leva aria-label e title coerentes", () => {
    const recolhida = htmlCabecalhoLegenda(
      "Frota",
      "veículos",
      "1 – 10",
      false,
    );
    expect(recolhida).toContain(`aria-label="${ROTULO_EXPANDIR_LEGENDA}"`);
    expect(recolhida).toContain(`title="${ROTULO_EXPANDIR_LEGENDA}"`);

    const expandida = htmlCabecalhoLegenda("Frota", "veículos", "1 – 10", true);
    expect(expandida).toContain(`aria-label="${ROTULO_RECOLHER_LEGENDA}"`);
    expect(expandida).toContain(`title="${ROTULO_RECOLHER_LEGENDA}"`);
  });
});
