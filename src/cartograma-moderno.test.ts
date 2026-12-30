/**
 * Polimento visual moderno do cartograma de 27 UFs: CSS isolado,
 * meta enxuta (legenda + status) e a11y de foco.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { htmlCartogramaUf } from "./mapa-uf-cartograma";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const modulo = ler("mapa-uf-cartograma.ts");
const css = ler("cartograma-moderno.css");
const cssBase = ler("cartograma-ui.css");

describe("cartograma-moderno.css", () => {
  it("mapa-uf-cartograma importa o CSS moderno após o isolado", () => {
    expect(modulo).toContain('import "./cartograma-ui.css"');
    expect(modulo).toContain('import "./cartograma-moderno.css"');
    expect(modulo).toContain('import "./uf-blocos-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(modulo).not.toContain('import "./main.ts"');
    const ui = modulo.indexOf('import "./cartograma-ui.css"');
    const moderno = modulo.indexOf('import "./cartograma-moderno.css"');
    const blocos = modulo.indexOf('import "./uf-blocos-moderno.css"');
    expect(moderno).toBeGreaterThan(ui);
    expect(blocos).toBeGreaterThan(moderno);
  });

  it("tiles, foco, tipografia tabular e contraste claro/escuro", () => {
    expect(css).toContain(".cartouf-uf");
    expect(css).toContain("aspect-ratio");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("lining-nums");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("--cartouf-n0-bg");
    expect(css).toContain("--cartouf-n6-fg");
    expect(css).toContain("--cartouf-elevacao");
    expect(css).toContain("--ds-controle-raio");
    expect(css).toContain("--ds-card-borda");
    expect(css).toContain("--cor-anel-foco");
  });

  it("cabeçalho/legenda enxutos, mobile 360px, tablet 601–768 e impressão", () => {
    expect(css).toContain(".cartouf-cabeca");
    expect(css).toContain(".cartouf-meta");
    expect(css).toContain(".cartouf-legenda");
    expect(css).toContain(".cartouf-status");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 601px) and (max-width: 768px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media print");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("print-color-adjust");
  });

  it("no mobile ≤640/≤420 ajusta tipografia para caber valores como 319,8 mil", () => {
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (max-width: 420px)");
    const m640 = css.slice(
      css.indexOf("@media (max-width: 640px)"),
      css.indexOf("@media (max-width: 420px)"),
    );
    expect(m640).toMatch(/\.cartouf-valor\s*\{[^}]*font-size:\s*0\.6rem/s);
    expect(m640).toMatch(/\.cartouf-uf\s*\{[^}]*padding:\s*0\.2rem 0\.05rem/s);
    const m420 = css.slice(
      css.indexOf("@media (max-width: 420px)"),
      css.indexOf("@media (max-width: 360px)"),
    );
    expect(m420).toMatch(/\.cartouf-valor\s*\{[^}]*font-size:\s*0\.55rem/s);
    expect(m420).toMatch(/\.cartouf-uf\s*\{[^}]*padding:\s*0\.14rem 0\.02rem/s);
    expect(m420).toContain("--cartouf-gap: 0.2rem");
  });

  it("hover com elevação sem anel; foco e seleção com anel nítido", () => {
    expect(css).toMatch(
      /\.cartouf-uf:hover:not\(:disabled\):not\(:focus-visible\)/,
    );
    expect(css).toMatch(
      /\.cartouf-uf:hover:not\(:disabled\):not\(:focus-visible\):not\(\.cartouf-uf--sel\)\s*\{[^}]*--cartouf-elevacao/s,
    );
    expect(css).toMatch(/\.cartouf-uf:focus-visible\s*\{[^}]*outline:\s*2px/s);
    expect(css).toMatch(/\.cartouf-uf--sel\s*\{[^}]*outline:\s*2px/s);
    expect(css).toMatch(
      /\.cartouf-uf--sel\s*\{[^}]*color-mix\(\s*in oklab,\s*var\(--cartouf-anel\)/s,
    );
  });

  it("não substitui o stylesheet base (camada complementar)", () => {
    expect(cssBase).toContain(".cartouf-uf");
    expect(cssBase).toContain("contrast-color");
    expect(css).not.toContain("contrast-color");
  });
});

describe("htmlCartogramaUf (meta moderna)", () => {
  it("agrupa legenda e status em .cartouf-meta sem alterar ARIA", () => {
    const html = htmlCartogramaUf({
      totais: { SP: 70, RJ: 20, PR: 10 },
      ufSelecionada: "SP",
      idPrefixo: "mod",
    });
    expect(html).toContain('class="cartouf-meta"');
    expect(html).toContain('class="cartouf-legenda"');
    expect(html).toContain('data-cartouf-status aria-live="polite"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toMatch(/aria-label="Escala de intensidade:/);
    const metaIdx = html.indexOf('class="cartouf-meta"');
    const legendaIdx = html.indexOf('class="cartouf-legenda"');
    const statusIdx = html.indexOf("data-cartouf-status aria-live");
    expect(metaIdx).toBeGreaterThan(-1);
    expect(legendaIdx).toBeGreaterThan(metaIdx);
    expect(statusIdx).toBeGreaterThan(legendaIdx);
  });
});
