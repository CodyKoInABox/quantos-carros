/**
 * CSS isolado + divulgação progressiva das dimensões nacionais em `#/brasil`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { secaoPerfil } from "./pagina-brasil";
import { decodificarDimensoes } from "./dim";
import type { MetaDim, NacionalDim } from "./dim";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("brasil-dimensoes-moderno.css");
const pagina = ler("pagina-brasil.ts");
const brasilModerno = ler("brasil-moderno.css");
const catModerno = ler("pagina-brasil-cat-moderno.css");
const main = ler("main.ts");
const style = ler("style.css");

const meta = JSON.parse(ler("../public/data/dim/meta.json")) as MetaDim;
const nac = JSON.parse(ler("../public/data/dim/nacional.json")) as NacionalDim;

describe("brasil-dimensoes-moderno.css (import isolado)", () => {
  it("é importado por pagina-brasil.ts e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./brasil-dimensoes-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(main).not.toContain("brasil-dimensoes-moderno");
    expect(style).not.toContain("brasil-dimensoes-moderno");
    expect(style).not.toContain("br-dim-secundarias");
  });

  it("cobre tipografia tabular, contraste e breakpoints 1440/720/360", () => {
    expect(css).toContain(".br-perfil");
    expect(css).toContain(".br-evolucao");
    expect(css).toContain("#br-cor-combustivel");
    expect(css).toContain("#br-ano-potencia");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("td.num:nth-of-type(1)");
    expect(css).toContain("td.num:nth-of-type(2)");
    expect(css).toContain('data-rotulo="Quantidade"');
    expect(css).toContain(".dim-topo");
    expect(css).toContain(".br-dim-secundarias");
    expect(css).toContain(".barra-trilha");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (min-width: 900px)");
    expect(css).toContain("@media (max-width: 720px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
  });

  it("print oculta controles interativos de evolução e summary secundário", () => {
    expect(css).toMatch(
      /@media print[\s\S]*\.br-dim-secundarias > summary[\s\S]*display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.br-evolucao \.ev-controles[\s\S]*display:\s*none/,
    );
  });

  it("preserva flex em coluna do hero/chips (0 1 auto / 0 0 auto)", () => {
    expect(brasilModerno).toMatch(/\.br-acoes-hero \{[\s\S]*?flex:\s*0 1 auto/);
    expect(brasilModerno).toMatch(
      /\.mun-kpis\[data-br-kpis\] dt \{[\s\S]*?flex:\s*0 0 auto/,
    );
    expect(brasilModerno).toMatch(/\.br-cat-mais \{[\s\S]*?flex:\s*0 0 auto/);
    expect(catModerno).toMatch(/\.br-cat-mais \{[\s\S]*?flex:\s*0 0 auto/);

    // Reforço no CSS novo em 720/360 — não troca para grow que abre vão.
    expect(css).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.br-acoes-hero \{[\s\S]*?flex:\s*0 1 auto/,
    );
    expect(css).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.br-cat-mais \{[\s\S]*?flex:\s*0 0 auto/,
    );
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.br-acoes-hero \{[\s\S]*?flex:\s*0 1 auto/,
    );
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.br-cat-mais \{[\s\S]*?flex:\s*0 0 auto/,
    );
    expect(css).not.toMatch(/\.br-acoes-hero \{[^}]*flex:\s*1\s+1/);
    expect(css).not.toMatch(/\.br-cat-pill \{[^}]*flex:\s*1\s+1\s+100%/);
  });
});

describe("secaoPerfil: divulgação progressiva das dimensões secundárias", () => {
  const br = decodificarDimensoes(meta, nac.brasil);
  const html = secaoPerfil(meta, br, 0);

  it("recolhe espécie, eixos e restrições sob details (mesma planilha)", () => {
    expect(html).toContain('class="br-dim-secundarias"');
    expect(html).toContain("<summary>Espécie, eixos e restrições</summary>");
    expect(html).toContain('class="br-dim-secundarias-corpo"');
    const secundarias = html.indexOf('class="br-dim-secundarias"');
    const especie = html.indexOf("<h4>Espécie</h4>");
    const eixos = html.indexOf("<h4>Eixos</h4>");
    const restr = html.indexOf("<h4>Restrições</h4>");
    expect(secundarias).toBeGreaterThan(-1);
    expect(especie).toBeGreaterThan(secundarias);
    expect(eixos).toBeGreaterThan(especie);
    expect(restr).toBeGreaterThan(eixos);
  });

  it("marca a linha líder com dim-topo e mantém as 6 dimensões", () => {
    expect(html).toContain('class="dim-topo"');
    expect(pagina).toContain("classesLinhaDim");
    const titulos = [...html.matchAll(/<h4>([^<]+)<\/h4>/g)].map((m) => m[1]);
    expect(titulos).toEqual([
      "Combustível",
      "Cor",
      "Idade (ano de fabricação)",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });

  it("ancora o sub-bloco de Cores com id=br-cores e scroll-margin", () => {
    expect(html).toContain('id="br-cores"');
    expect(html).toMatch(/id="br-cores"[^>]*class="subsecao mun-secao-alvo"/);
    expect(html.indexOf('id="br-cores"')).toBeGreaterThan(
      html.indexOf('id="br-cor-combustivel"'),
    );
    expect(html.indexOf("<h4>Cor</h4>")).toBeGreaterThan(
      html.indexOf('id="br-cores"'),
    );
  });

  it("não inventa cruzamento entre planilhas SENATRAN", () => {
    expect(pagina).toContain("sem cruzar planilhas");
    // Combustível vem de grupos da mesma dimensão; restrições usam frotaTotal
    // como base explícita — nunca misturam cor×potência etc.
    expect(pagina).toContain("gruposCombustivel(comb)");
    expect(pagina).toContain("base: frotaTotal");
  });
});
