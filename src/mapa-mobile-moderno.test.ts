/**
 * CSS moderno do mapa mobile (filtros + cartão): divulgação progressiva,
 * a11y e respiro em 360×800 — isolado de style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(dir, "mapa-mobile-moderno.css"), "utf8");
const filtros = readFileSync(join(dir, "filtros-mapa-mobile.ts"), "utf8");
const cartao = readFileSync(join(dir, "cartao-mapa-mobile.ts"), "utf8");
const main = readFileSync(join(dir, "main.ts"), "utf8");
const style = readFileSync(join(dir, "style.css"), "utf8");

describe("mapa-mobile-moderno.css", () => {
  it("é importado pelos módulos do mapa mobile, não por main/style", () => {
    expect(filtros).toContain('import "./mapa-mobile-moderno.css"');
    expect(cartao).toContain('import "./mapa-mobile-moderno.css"');
    expect(filtros).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(cartao).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(main).not.toContain('import "./mapa-mobile-moderno.css"');
    expect(main).not.toContain("mapa-mobile-ux-moderno");
    expect(style).not.toContain("mapa-mobile-moderno");
    expect(style).not.toContain("mapa-mobile-ux-moderno");
  });

  it("divulgação progressiva: barra enxuta e indicador de filtros ativos", () => {
    expect(css).toMatch(/@media \(max-width:\s*600px\)/);
    expect(css).toContain(".filtros-mapa-abrir");
    expect(css).toContain("data-filtros-ativos");
    expect(css).toContain(".filtros-mapa-badge");
    expect(css).toMatch(
      /\.filtros-mapa-resumo\s*\{[\s\S]*?display:\s*none\s*!important/s,
    );
    expect(css).toContain("overflow-x: clip");
  });

  it("alvos de toque ≥44px, tabular-nums e safe-area da nav", () => {
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/min-width:\s*44px/);
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("--altura-nav-mobile");
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (max-width: 360px)");
  });

  it("cartão sheet: fechar, tipografia e contraste", () => {
    expect(css).toContain(".info.info--sheet");
    expect(css).toContain(".info-fechar");
    expect(css).toContain(".info-principal-valor");
    expect(css).toMatch(/data-tema="escuro"/);
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.info\.info--sheet/);
  });

  it("respeita prefers-reduced-motion e oculta chrome em @media print", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.filtros-mapa-abrir/s,
    );
    expect(css).toMatch(/@media print[\s\S]*\.barra-mapa-mobile/);
    expect(css).toMatch(/@media print[\s\S]*\.filtros-mapa-abrir/);
    expect(css).toMatch(/@media print[\s\S]*\.info\.info--sheet/);
    expect(css).toMatch(/@media print[\s\S]*\.mapa-zoom-controles/);
  });
});
