/**
 * CSS isolado de tabelas: cabeçalhos ordenáveis, nums, vazio de filtro,
 * claro/escuro, mobile e print. Importado via `ordenacao-url.ts`.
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

describe("tabelas-moderno.css (a11y / ordenação)", () => {
  it("ordenacao-url importa o CSS dedicado e não toca style.css", () => {
    expect(ordenacao).toContain('import "./tabelas-moderno.css"');
    expect(ordenacao).not.toContain('import "./style.css"');
    expect(ordenacao).toContain("ariaSortDeDirecao");
    expect(ordenacao).toContain("indicadorOrdHtml");
  });

  it("estiliza cabeçalhos com aria-sort e hover discreto no .br-ordenar", () => {
    expect(css).toContain('aria-sort="ascending"');
    expect(css).toContain('aria-sort="descending"');
    expect(css).toContain('aria-sort="none"');
    expect(css).toContain(".br-ordenar:hover");
    expect(css).toContain(".br-ordenar:focus-visible");
    expect(css).toContain(".br-ordenar.ativo");
    expect(css).toContain(".br-ord-ind");
    expect(css).toContain("box-shadow: inset 0 -2px 0");
  });

  it("garante tabular-nums e alinhamento à direita em colunas .num", () => {
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("text-align: right");
    expect(css).toContain(".tabela .num");
    expect(css).toContain(".rm-tabela .num");
    expect(css).toContain(".rmm-tabela .num");
  });

  it("oferece hover de linha e foco visível em links da tabela", () => {
    expect(css).toContain("tbody tr:hover");
    expect(css).toContain("a:focus-visible");
    expect(css).toContain(".tabela-posicao-link:focus-visible");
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
  });
});
