/**
 * CSS dedicado exclusivos-detalhe-moderno + divulgação progressiva /
 * separação carros↔motos nos blocos de detalhe, perfil e raridade.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import { htmlFichaResumoExclusivo } from "./exclusivos-detalhe";
import { htmlLegendaRaridadeExclusivos } from "./exclusivos-raridade";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("exclusivos-detalhe-moderno.css");
const detalhe = ler("exclusivos-detalhe.ts");
const perfil = ler("exclusivos-perfil-local.ts");
const raridade = ler("exclusivos-raridade.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("exclusivos-detalhe-moderno.css (import isolado)", () => {
  it("é importado pelos 3 módulos e não toca style.css / main.ts", () => {
    expect(detalhe).toContain('import "./exclusivos-detalhe-moderno.css"');
    expect(perfil).toContain('import "./exclusivos-detalhe-moderno.css"');
    expect(raridade).toContain('import "./exclusivos-detalhe-moderno.css"');
    expect(detalhe).not.toContain('import "./style.css"');
    expect(perfil).not.toContain('import "./style.css"');
    expect(raridade).not.toContain('import "./style.css"');
    expect(main).not.toContain("exclusivos-detalhe-moderno");
    expect(style).not.toContain("exclusivos-detalhe-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre KPIs, perfil, raridade, tabular-nums, foco, 360px, escuro, print e motion", () => {
    expect(css).toContain(".exc-det-kpi");
    expect(css).toContain(".exc-det-kpi-mais");
    expect(css).toContain(".exc-perfil-local");
    expect(css).toContain(".exc-perfil-mais");
    expect(css).toContain(".exc-perfil-kpis");
    expect(css).toContain(".exc-badge-raridade");
    expect(css).toContain(".exc-raridade-legenda");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-det-nav[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-perfil-acoes[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("contraste AA dos tokens tipográficos", () => {
  const claro = { texto: "#1f2328", suave: "#57606a", fundo: "#ffffff" };
  const escuro = { texto: "#e6edf3", suave: "#8b949e", fundo: "#0d1117" };

  it("texto e texto suave ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste(claro.texto, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.suave, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.suave, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("divulgação progressiva (renderização)", () => {
  it("ficha-resumo mantém KPIs visíveis e secundários em details", () => {
    const html = htmlFichaResumoExclusivo({
      unidades: 4,
      nivelRaridade: "Raríssimo (2–5)",
      qtdCidades: 2,
      qtdEstados: 1,
      cidadeLider: {
        nome: "São Paulo",
        uf: "SP",
        codigo: "3550308",
        hrefMunicipio: "#/municipio/3550308-sao-paulo/exclusivos",
        hrefMapa: "#/?municipio=3550308",
      },
    });
    expect(html).toContain("Unidades no Brasil");
    expect(html).toContain("Raríssimo (2–5)");
    expect(html).toContain("#/municipio/3550308-sao-paulo/exclusivos");
    expect(html).toContain("exc-raridade-legenda");
    expect(html).toContain("exc-det-kpi-mais");
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("legenda de raridade não mistura carros e motos", () => {
    const html = htmlLegendaRaridadeExclusivos();
    expect(html).toContain("exc-raridade-legenda");
    expect(html).not.toMatch(/carro|moto/i);
    expect(html).toContain("Único no Brasil");
    expect(html).toContain("Ultrarraro");
    expect(html).toContain("Raro");
  });
});
