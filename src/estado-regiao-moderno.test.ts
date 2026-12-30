/**
 * Limpeza visual de `#/estado/:uf` e `#/regiao/:slug`: hero alinhado ao
 * design system, CSS isolado e ações Ver no mapa / Rankings / Mais ações.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pagina = readFileSync(
  new URL("./pagina-regiao-estado.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./estado-regiao-moderno.css", import.meta.url),
  "utf8",
);
const buscaCss = readFileSync(
  new URL("./estado-regiao-busca.css", import.meta.url),
  "utf8",
);

describe("CSS dedicado de estado/região (moderno)", () => {
  it("pagina-regiao-estado importa estado-regiao-moderno.css e não edita style.css", () => {
    expect(pagina).toContain('import "./estado-regiao-moderno.css"');
    expect(pagina).toContain('import "./estado-hero-kpis-moderno.css"');
    expect(pagina).toContain('import "./estado-regiao-busca.css"');
    expect(pagina).toContain('import "./pagina-regiao-ux-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(css).toContain(".lug-hero-topo");
    expect(css).toContain(".lug-hero-identidade");
    expect(css).toContain(".mun-nav-pill");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 720px)");
    expect(css).toContain("scrollbar-width: none");
    expect(css).toContain("a.mun-acao-destaque:visited");
    expect(css).toContain("cor-sobre-acento");
  });

  it("hero usa lug-hero-topo (título + ações na mesma linha)", () => {
    const fn = pagina.indexOf("function secaoHeroLugar(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 2400);
    expect(bloco).toContain("lug-hero-topo");
    expect(bloco).toContain("lug-hero-identidade");
    expect(bloco).toContain("lug-hero-meta");
    expect(bloco).toContain("lug-hero-kpis-moderno");
    expect(bloco).toContain("htmlKpisTerritorio");
    expect(bloco).toContain("htmlNavSecoesTerritorio");
    expect(bloco).toContain("htmlOrientacaoEstado");
    expect(bloco).toContain("htmlOrientacaoRegiao");
    // Orientação (breadcrumb + Explorar) antes do topo; ações após identidade.
    const orIdx = bloco.indexOf("orientacao +");
    const idIdx = bloco.indexOf("lug-hero-identidade");
    const acoesIdx = bloco.indexOf("acoes +");
    const kpisIdx = bloco.indexOf("htmlKpisTerritorio");
    expect(orIdx).toBeGreaterThan(-1);
    expect(orIdx).toBeLessThan(idIdx);
    expect(acoesIdx).toBeGreaterThan(idIdx);
    expect(kpisIdx).toBeGreaterThan(acoesIdx);
  });

  it("CSS cobre orientação Explorar, 64rem, escuro, 360px e print", () => {
    expect(css).toContain(".lug-orientacao");
    expect(css).toContain(".lug-descoberta");
    expect(css).toContain(".lug-descoberta-atalho");
    expect(css).toContain(".lug-descoberta-rotulo");
    expect(css).toContain("max-width: min(64rem, 100%)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.lug-descoberta[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("mun-nav-secoes fica fora de municipio-cabecalho (sticky no .pagina)", () => {
    const fn = pagina.indexOf("function secaoHeroLugar(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 2400);
    const fechaHeader = bloco.indexOf("`</header>`");
    const navSecoes = bloco.indexOf("htmlNavSecoesTerritorio");
    expect(fechaHeader).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(fechaHeader);
  });

  it("renderizar marca a página com classe lug-moderno e lug-pagina-ux", () => {
    expect(pagina).toContain(
      'container.classList.add("lug-moderno", "lug-pagina-ux")',
    );
    expect(pagina).toContain(
      'container.classList.toggle("lug-pagina-regiao", lugar.tipo === "regiao")',
    );
    expect(pagina).toContain(
      'container.classList.toggle("lug-rc", lugar.tipo === "regiao")',
    );
  });

  it("subtítulos dos painéis colapsáveis usam copy natural", () => {
    expect(pagina).toContain('"Perfil oficial da frota"');
    expect(pagina).toContain('"Mais comuns e destaques"');
    expect(pagina).not.toContain('"Dimensões SENATRAN"');
    expect(pagina).not.toContain('"Ranking interno da frota"');
  });

  it("busca rápida permanece isolada em estado-regiao-busca.css", () => {
    expect(buscaCss).toContain(".lug-mun-busca-wrap");
    expect(buscaCss).toContain("min-height: 44px");
    expect(buscaCss).toContain("font-variant-numeric: tabular-nums");
  });
});
