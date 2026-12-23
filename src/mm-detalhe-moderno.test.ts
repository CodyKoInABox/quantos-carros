/**
 * CSS isolado + divulgação progressiva dos cartões de detalhe MM e geo.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("mm-detalhe-moderno.css");
const ui = ler("mm-detalhe-ui.ts");
const geo = ler("mm-geo.ts");
const regioes = ler("modelo-regioes.ts");
const main = ler("main.ts");
const style = ler("style.css");

describe("CSS dedicado mm-detalhe-moderno", () => {
  it("os três módulos importam o CSS e não editam style.css / main.ts", () => {
    expect(ui).toContain('import "./mm-detalhe-moderno.css"');
    expect(geo).toContain('import "./mm-detalhe-moderno.css"');
    expect(regioes).toContain('import "./mm-detalhe-moderno.css"');
    expect(ui).not.toContain('import "./style.css"');
    expect(geo).not.toContain('import "./style.css"');
    expect(regioes).not.toContain('import "./style.css"');
    expect(main).not.toContain("mm-detalhe-moderno");
    expect(style).not.toContain("mm-detalhe-moderno");
  });

  it("cobre cartões, geo, tabular-nums e breakpoints pedidos", () => {
    expect(css).toContain(".mm-detalhe-cartao");
    expect(css).toContain(".mm-kpi");
    expect(css).toContain(".mm-painel");
    expect(css).toContain("[data-mm-reg-secao]");
    expect(css).toContain("[data-mm-uf-secao]");
    expect(css).toContain(".mm-modelo-regioes");
    expect(css).toContain(".mm-geo-mais");
    expect(css).toContain(".mm-modelo-regioes-mais");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 720px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
  });

  it("print oculta controles secundários e revela caudas", () => {
    expect(css).toMatch(/@media print[\s\S]*\.mm-modelo-regioes-atalhos/);
    expect(css).toMatch(/@media print[\s\S]*\[data-mm-reg-csv\]/);
    expect(css).toMatch(/@media print[\s\S]*\.mm-geo-mais > summary/);
    expect(css).toMatch(
      /@media print[\s\S]*\.mm-modelo-regioes-mais-corpo[\s\S]*display:\s*block/,
    );
  });

  it("painelMmDetalhe e secao de regioes usam cartão moderno", () => {
    expect(ui).toContain("mm-detalhe-cartao");
    expect(ui).toContain("ligarPaineisAcordeaoMm");
    expect(ui).toContain("SELETORES_PAINEIS_ACORDEAO_MM");
    expect(regioes).toContain("mm-detalhe-cartao");
    expect(regioes).toContain("LIMITE_REGIOES_MODELO_VISIVEL");
    expect(regioes).toContain("partirRegioesModeloVisivel");
    expect(geo).toContain("LIMITE_GEO_VISIVEL");
    expect(geo).toContain("partirGeoVisivel");
    expect(geo).toContain("htmlComGeoMais");
    expect(geo).toContain("rotuloGeoMais");
  });
});
