/**
 * Modernização visual de `#/comparar` e Duelo (`#/comparar/modelos`):
 * CSS isolado + marcação `.cmp-moderno` nos módulos das páginas.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

const css = ler("comparar-duelo-moderno.css");
const paginaComparar = ler("pagina-comparar.ts");
const paginaDuelo = ler("pagina-comparar-mm.ts");

describe("CSS dedicado Comparar / Duelo (moderno)", () => {
  it("módulos importam comparar-duelo-moderno.css e não editam style.css", () => {
    expect(paginaComparar).toContain('import "./comparar-duelo-moderno.css"');
    expect(paginaDuelo).toContain('import "./comparar-duelo-moderno.css"');
    expect(paginaComparar).not.toContain('import "./style.css"');
    expect(paginaDuelo).not.toContain('import "./style.css"');
  });

  it("marca cmp-moderno nas páginas Comparar e Duelo", () => {
    expect(paginaComparar).toContain(
      'classList?.add("cmp-pagina-limpa", "cmp-moderno")',
    );
    // Marcas/Modelos: escopo via marcarCompararMmModerno; Duelo ainda liga cmp-moderno.
    expect(paginaDuelo).toContain("marcarCompararMmModerno");
    expect(paginaDuelo).toContain('classList?.add("cmp-moderno")');
    expect(paginaDuelo).toContain('classList?.remove("cmp-moderno")');
  });

  it("CSS cobre seletor, sugestões, placar, resumo, motion, print e tema", () => {
    expect(css).toContain(".cmp-pagina-limpa.cmp-moderno");
    expect(css).toContain(".cmp-seletor");
    expect(css).toContain(".cmp-inverter-selecao");
    expect(css).toContain(".cmp-sugestoes-vazias");
    expect(css).toContain("grid-template-columns");
    expect(css).toContain(".cmp-em-resumo");
    expect(css).toContain(".cmp-placar");
    expect(css).toContain(".cmp-placar-lider");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".cmp-barra");
    expect(css).toContain(".cmp-mais-acoes-gatilho");
    expect(css).toContain(".mun-acao-destaque");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("overflow-x: clip");
  });

  it("Duelo continua excluindo Sem modelo informado nas sugestões", () => {
    const duelo = ler("duelo-sugestoes.ts");
    expect(duelo).toContain("Sem modelo informado");
    expect(duelo).toContain("chaveEhSemModeloInformado");
    expect(duelo).toContain("eModeloSemInformacao");
    expect(duelo).toContain("htmlSugestoesDueloVazio");
  });
});
