/**
 * Hierarquia tipográfica / respiro / divulgação progressiva do placar
 * e chips em `#/comparar`: CSS isolado + markup abs/rel.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MAX_CHIPS_SUGESTOES_VAZIAS,
  SUMARIO_CHIPS_MAIS,
  SUMARIO_PLACAR_MAIS,
  calcularLinhaPlacar,
  calcularPlacarTerritorial,
  htmlCelulaDiffComparacao,
  htmlChipsComparar,
  htmlDiffHierarquia,
  htmlPlacarComparacao,
  partesDiffPlacar,
  textoDiffPlacar,
} from "./comparar-ranking-ux";

const ler = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

describe("comparar-hierarquia-moderno.css (isolamento)", () => {
  const css = ler("comparar-hierarquia-moderno.css");
  const ranking = ler("comparar-ranking-ux.ts");
  const style = ler("style.css");
  const main = ler("main.ts");

  it("é importado por comparar-ranking-ux e não por style.css / main.ts", () => {
    expect(ranking).toContain('import "./comparar-hierarquia-moderno.css"');
    expect(style).not.toContain("comparar-hierarquia-moderno");
    expect(main).not.toContain("comparar-hierarquia-moderno");
  });

  it("cobre placar, diff abs/rel, chips, foco e tabular-nums", () => {
    expect(css).toContain(".cmp-hierarquia");
    expect(css).toContain(".cmp-diff-abs");
    expect(css).toContain(".cmp-diff-rel");
    expect(css).toContain(".cmp-placar-mais");
    expect(css).toContain(".cmp-chips-mais");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain(
      ".cmp-pagina-limpa .cmp-placar.cmp-hierarquia .cmp-placar-mais",
    );
  });

  it("tem contraste no tema escuro, motion, 360px, 1440 e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-placar\.cmp-hierarquia \.cmp-placar-acoes[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-chips-mais[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("partesDiffPlacar e htmlDiffHierarquia", () => {
  it("separa valor principal e diferença relativa", () => {
    const linha = calcularLinhaPlacar("frota", "Frota total", 200, 100);
    const partes = partesDiffPlacar(linha);
    expect(partes).toEqual({
      tipo: "valor",
      abs: "+100",
      rel: "(+100,00%)",
    });
    expect(textoDiffPlacar(linha)).toBe("+100 (+100,00%)");

    const html = htmlDiffHierarquia(partes, "cmp-placar-diff");
    expect(html).toContain('class="cmp-diff-abs"');
    expect(html).toContain('class="cmp-diff-rel"');
    expect(html).toContain(">+100<");
    expect(html).toContain(">(+100,00%)<");
  });

  it("trata empate, vazio e divisão por zero", () => {
    expect(partesDiffPlacar(calcularLinhaPlacar("x", "X", 5, 5))).toEqual({
      tipo: "empate",
    });
    expect(partesDiffPlacar(calcularLinhaPlacar("x", "X", null, 1))).toEqual({
      tipo: "vazio",
    });
    const zero = partesDiffPlacar(calcularLinhaPlacar("x", "X", 10, 0));
    expect(zero).toEqual({ tipo: "valor", abs: "+10", rel: null });
    expect(htmlDiffHierarquia({ tipo: "vazio" }, "cmp-diff-hint")).toContain(
      "cmp-diff-vazia",
    );
    expect(htmlDiffHierarquia({ tipo: "empate" }, "cmp-diff-hint")).toContain(
      ">Empate<",
    );
  });
});

describe("placar e células com hierarquia", () => {
  it("htmlPlacarComparacao marca cmp-hierarquia e recolhe Trocar", () => {
    const linhas = calcularPlacarTerritorial(
      { nome: "A", total: 200, porMil: 2, automoveis: 5, motocicletas: 1 },
      { nome: "B", total: 100, porMil: 2, automoveis: 4, motocicletas: 2 },
    );
    const html = htmlPlacarComparacao(
      "São Paulo (SP)",
      "Rio de Janeiro (RJ)",
      linhas,
      "data-cmp-inverter-ordem-mun",
      "#/pesquisa",
    );
    expect(html).toContain('class="cmp-placar cmp-ux-placar cmp-hierarquia"');
    expect(html).toContain("cmp-diff-abs");
    expect(html).toContain("cmp-diff-rel");
    expect(html).toContain(`<details class="cmp-placar-mais">`);
    expect(html).toContain(`<summary>${SUMARIO_PLACAR_MAIS}</summary>`);
    expect(html).toContain("Trocar A ↔ B");
    expect(html).toContain("Abrir na Pesquisa");
    // CTA primário fora do details; Trocar dentro.
    const idxPesquisa = html.indexOf("Abrir na Pesquisa");
    const idxDetails = html.indexOf('class="cmp-placar-mais"');
    const idxTrocar = html.indexOf("Trocar A ↔ B");
    expect(idxPesquisa).toBeGreaterThan(-1);
    expect(idxDetails).toBeGreaterThan(idxPesquisa);
    expect(idxTrocar).toBeGreaterThan(idxDetails);
  });

  it("htmlCelulaDiffComparacao usa abs/rel sem perder aria", () => {
    const lider = htmlCelulaDiffComparacao(200, 100);
    expect(lider).toContain("cmp-diff-abs");
    expect(lider).toContain("cmp-diff-rel");
    expect(lider).toContain('aria-label="A lidera por +100 (+100,00%)"');
    expect(lider).toContain(">+100<");
    expect(lider).toContain(">(+100,00%)<");

    const empate = htmlCelulaDiffComparacao(50, 50);
    expect(empate).toContain(">Empate<");
    expect(empate).toContain('aria-label="Empate"');
  });
});

describe("chips com divulgação progressiva", () => {
  it("mostra no máximo o limite e o restante sob details", () => {
    const chips = Array.from(
      { length: MAX_CHIPS_SUGESTOES_VAZIAS + 3 },
      (_, i) => ({
        href: `#/comparar?cidades=${i}a,${i}b`,
        rotulo: `Par ${i + 1}`,
      }),
    );
    const html = htmlChipsComparar("Sugestões rápidas", chips);
    expect(html).toContain("cmp-hierarquia");
    expect(html).toContain("cmp-chips-primarios");
    expect(html).toContain(`<summary>${SUMARIO_CHIPS_MAIS}</summary>`);
    expect(html).toContain("cmp-chips-mais-lista");
    const fora = html.slice(0, html.indexOf("<details"));
    expect((fora.match(/class="cmp-exemplo preset-chip/g) ?? []).length).toBe(
      MAX_CHIPS_SUGESTOES_VAZIAS,
    );
    const extras = html.slice(html.indexOf("cmp-chips-mais-lista"));
    expect((extras.match(/class="cmp-exemplo preset-chip/g) ?? []).length).toBe(
      3,
    );
    expect(html).not.toMatch(/<details class="cmp-chips-mais"[^>]*\sopen/);
  });

  it("não abre details quando cabe no limite", () => {
    const chips = [
      { href: "#/comparar?cidades=1,2", rotulo: "A × B" },
      { href: "#/comparar?cidades=3,4", rotulo: "C × D" },
    ];
    const html = htmlChipsComparar("Sugestões rápidas", chips);
    expect(html).toContain("A × B");
    expect(html).toContain("cmp-chips-primarios");
    expect(html).not.toContain("cmp-chips-mais");
  });
});
