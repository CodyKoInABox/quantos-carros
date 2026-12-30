/**
 * CSS + markup de leitura dos resultados / filtros secundários em `#/pesquisa`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("pesquisa-resultados-moderno.css");
const pagina = ler("pagina-pesquisa.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("pesquisa-resultados-moderno.css (isolamento)", () => {
  it("é importado por pagina-pesquisa e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./pesquisa-resultados-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(main).not.toContain("pesquisa-resultados-moderno");
    expect(style).not.toContain("pesquisa-resultados-moderno");
    expect(style).not.toContain("pq-resultados-mod");
    expect(style).not.toContain("--pq-res-gap");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre filtros secundários, resultados, ranking, tabular-nums e foco", () => {
    expect(css).toContain(".pq-filtros-topo.pq-filtros-mod");
    expect(css).toContain(".pq-mais-filtros");
    expect(css).toContain(".pq-resultado.pq-resultados-mod");
    expect(css).toContain(".pq-kpi");
    expect(css).toContain(".pq-rank-tabela");
    expect(css).toContain(".pq-rank-linha");
    expect(css).toContain(".pq-rank-nome");
    expect(css).toContain(".pq-rank-qtd");
    expect(css).toContain(".pq-rank-meta");
    expect(css).toContain(".pq-placar-total");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain(":focus-within");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("min-width: 44px");
    expect(css).toContain("touch-action: manipulation");
  });

  it("refina hairlines, hover de linhas/cards e estado vazio", () => {
    expect(css).toContain("--pq-res-sep:");
    expect(css).toContain("--pq-res-hover:");
    expect(css).toContain("--pq-res-vazio-bg:");
    expect(css).toContain("--pq-res-vazio-borda:");
    expect(css).toContain(".pq-resultado.pq-resultados-mod.rm-vazio");
    expect(css).toContain("border: 1px dashed var(--pq-res-vazio-borda)");
    expect(css).toMatch(
      /@media \(hover:\s*hover\)\s+and\s+\(pointer:\s*fine\)[\s\S]*\.pq-rank-linha:hover/,
    );
    expect(css).toMatch(
      /@media \(hover:\s*hover\)\s+and\s+\(pointer:\s*fine\)[\s\S]*\.pq-card-criterio:hover/,
    );
    expect(css).toMatch(
      /@media \(hover:\s*hover\)\s+and\s+\(pointer:\s*fine\)[\s\S]*\.pq-placar-linha:hover/,
    );
    expect(css).toContain(".pq-rank-linha:focus-within");
    expect(css).toContain("border-bottom: 1px solid var(--pq-res-sep)");
  });

  it("tem contraste no tema escuro, 360px, motion, forced-colors e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-filtros-topo\.pq-filtros-mod[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-resultados-mod\s+\.pq-acoes[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-atalhos-com-resultado[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*\.pq-card-criterio[\s\S]*max-width:\s*100%/,
    );
  });

  it("recolhe filtros secundários no mobile e compacta atalhos com resultado", () => {
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*\.pq-mais-filtros:not\(\[open\]\)/,
    );
    expect(css).toContain(".pq-atalhos-com-resultado");
    expect(css).toContain(".pq-exemplos-recolhido");
    expect(css).toContain("grid-template-areas");
  });
});

describe("contraste AA dos tokens de resultados", () => {
  it("pares claro/escuro de nome, meta e quantidade passam WCAG AA", () => {
    const pares = [
      { frente: "#1f2328", fundo: "#ffffff" },
      { frente: "#57606a", fundo: "#f6f8fa" },
      { frente: "#e6edf3", fundo: "#0f172a" },
      { frente: "#a3b1c2", fundo: "#1e293b" },
      { frente: "#f0f3f6", fundo: "#0f172a" },
    ];
    for (const { frente, fundo } of pares) {
      const razao = razaoContraste(frente, fundo);
      expect(razao, `${frente} sobre ${fundo}`).not.toBeNull();
      expect(razao!).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
    }
  });
});

describe("markup de #/pesquisa (filtros + resultados)", () => {
  it("marca filtros e resultados com classes modernas", () => {
    expect(pagina).toContain('class="pq-filtros-topo pq-filtros-mod"');
    expect(pagina).toContain("pq-resultados-mod");
    expect(pagina).toContain('class="resumo pq-resumo pq-kpi"');
    expect(pagina).toContain('aria-label="Totais oficiais"');
    expect(pagina).toContain("pq-rank-tabela");
    expect(pagina).toContain('class="pq-rank-linha"');
    expect(pagina).toContain("pq-rank-pos");
    expect(pagina).toContain("pq-rank-nome");
    expect(pagina).toContain("pq-rank-qtd");
    expect(pagina).toContain("pq-rank-pct");
    expect(pagina).toContain("pq-rank-pormil");
    expect(pagina).toContain("pq-rank-barra");
    expect(pagina).toContain("pq-rank-link");
    expect(pagina).toContain("pq-rank-meta");
  });

  it("mantém Mais filtros fechado, com_modelo e exclusivos separados", () => {
    expect(pagina).toContain('id="pq-mais-filtros"');
    expect(pagina).not.toMatch(/id="pq-mais-filtros"[^>]*\sopen/);
    expect(pagina).toContain("htmlCheckboxComModelo");
    expect(pagina).toContain('id: "pq-com-modelo"');
    expect(pagina).toContain("Carros exclusivos");
    expect(pagina).toContain("Motos exclusivas");
    expect(pagina).toContain("tipoExclusivoDaCategoria");
    expect(pagina).toContain("painel permanece fechado por padrão");
  });

  it("mantém busca e filtros essenciais como protagonistas do hero", () => {
    expect(pagina).toContain('class="pq-hero-busca"');
    expect(pagina).toContain('class="pq-essenciais"');
    expect(pagina).toContain('id="pq-escopo"');
    expect(pagina).toContain('id="pq-tipo"');
    expect(pagina).toContain('id="pq-marca"');
    expect(pagina).toContain("Mais filtros");
    // Controles secundários dentro do details, não na linha essencial.
    const idxMais = pagina.indexOf('id="pq-mais-filtros"');
    const idxCor = pagina.indexOf('id="pq-cor"');
    const idxComb = pagina.indexOf('id="pq-combustivel"');
    const idxCmp = pagina.indexOf('id="pq-comparar"');
    expect(idxMais).toBeGreaterThan(0);
    expect(idxCor).toBeGreaterThan(idxMais);
    expect(idxComb).toBeGreaterThan(idxMais);
    expect(idxCmp).toBeGreaterThan(idxMais);
  });
});
