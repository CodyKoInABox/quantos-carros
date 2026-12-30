/**
 * CSS isolado de tabelas ordenáveis: cabeçalhos, setas, hover, tabular-nums,
 * wrappers com scroll seguro em 360px, claro/escuro e print.
 * Importado via `ordenacao-url.ts` (sem tocar style.css / main.ts / rankings-*).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  new URL("./tabelas-moderno.css", import.meta.url),
  "utf8",
);
const ordenacao = readFileSync(
  new URL("./ordenacao-url.ts", import.meta.url),
  "utf8",
);
const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");

describe("tabelas-moderno.css (isolamento)", () => {
  it("ordenacao-url importa o CSS dedicado e não toca style.css / main.ts", () => {
    expect(ordenacao).toContain('import "./tabelas-moderno.css"');
    expect(ordenacao).not.toContain('import "./style.css"');
    expect(ordenacao).toContain("ariaSortDeDirecao");
    expect(ordenacao).toContain("indicadorOrdHtml");
    expect(style).not.toContain("tabelas-moderno");
    expect(main).not.toContain("tabelas-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*rankings-/);
    expect(css).not.toMatch(/@import\s+["'].*barras-sparklines/);
  });
});

describe("tabelas-moderno.css (a11y / ordenação / visual)", () => {
  it("estiliza cabeçalhos com aria-sort e indicador da coluna ativa", () => {
    expect(css).toContain('aria-sort="ascending"');
    expect(css).toContain('aria-sort="descending"');
    expect(css).toContain('aria-sort="none"');
    expect(css).toContain(".br-ordenar:hover");
    expect(css).toContain(".br-ordenar:focus-visible");
    expect(css).toContain(".br-ordenar.ativo");
    expect(css).toContain(".br-ord-ind");
    expect(css).toContain("box-shadow: inset 0 -2px 0");
    expect(css).toContain("white-space: nowrap");
  });

  it("garante nowrap nos botões de ordenação e setas", () => {
    expect(css).toMatch(/\.br-ordenar\s*\{[^}]*white-space:\s*nowrap/s);
    expect(css).toContain(".br-ord-ind");
    expect(css).toContain('span[aria-hidden="true"]');
  });

  it("garante tabular-nums e alinhamento à direita em colunas .num", () => {
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("text-align: right");
    expect(css).toContain(".tabela .num");
    expect(css).toContain(".rm-tabela .num");
    expect(css).toContain(".rmm-tabela .num");
  });

  it("oferece divisórias horizontais sutis e hover discreto nas linhas", () => {
    expect(css).toContain("--tb-sep");
    expect(css).toMatch(
      /\.tabela tbody th[\s\S]*?border-bottom:\s*1px solid var\(--tb-sep\)/,
    );
    expect(css).toContain("tbody tr:hover");
    expect(css).toContain("--tb-hover-linha");
    expect(css).toContain("a:focus-visible");
    expect(css).toContain(".tabela-posicao-link:focus-visible");
  });

  it("wrappers .tabela-rolagem rolam com touch sem estourar a página", () => {
    expect(css).toContain(".tabela-rolagem:has(.tabela)");
    expect(css).toContain(".tabela-rolagem:has(.rm-tabela)");
    expect(css).toContain(".tabela-rolagem:has(.rmm-tabela)");
    expect(css).toMatch(
      /\.tabela-rolagem:has\(\.tabela\)[\s\S]*?overflow-x:\s*auto/s,
    );
    expect(css).toContain("-webkit-overflow-scrolling: touch");
    expect(css).toContain("overscroll-behavior-x: contain");
    expect(css).toContain("max-width: 100%");
    expect(css).toContain("min-width: 0");
  });

  it("acolhe estados vazios de filtro (.rm-vazio / .rf-vazio)", () => {
    expect(css).toContain(".rm-vazio");
    expect(css).toContain(".rf-vazio");
    expect(css).toContain("border: 1px dashed");
    expect(css).toContain(".rm-vazio .filtro-limpar");
    expect(css).toContain(".filtro-limpar:focus-visible");
  });

  it("cobre desktop, mobile 360, tema escuro, reduced-motion e print", () => {
    expect(css).toContain("@media (min-width: 1024px)");
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*overflow-x:\s*auto[\s\S]*-webkit-overflow-scrolling:\s*touch/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.tabela-rolagem:has\(\.tabela\)[\s\S]*overflow:\s*visible\s*!important/s,
    );
  });
});
