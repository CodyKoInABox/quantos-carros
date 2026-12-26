/**
 * CSS isolado + hierarquia do hero / KPIs / tabelas nas fichas
 * `#/marca/:slug` e `#/modelo/:marca/:slug`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  htmlAcoesHeroMmDetalhe,
  htmlHeroMmDetalhe,
  htmlKpisMmDetalhe,
  htmlVoltarMmDetalhe,
} from "./mm-detalhe-ui";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./marca-modelo-detalhe-moderno.css");
const pagina = ler("./pagina-mm.ts");
const detalheUi = ler("./mm-detalhe-ui.ts");
const main = ler("./main.ts");
const style = ler("./style.css");
const marcasLeitura = ler("./marcas-leitura-moderno.css");

describe("marca-modelo-detalhe-moderno.css (isolamento)", () => {
  it("é importado por pagina-mm.ts e não edita style.css / main.ts", () => {
    expect(pagina).toContain('import "./marca-modelo-detalhe-moderno.css"');
    expect(pagina).toContain('import "./marcas-moderno.css"');
    expect(pagina).toContain('import "./marcas-leitura-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(main).not.toContain("marca-modelo-detalhe-moderno");
    expect(style).not.toContain("marca-modelo-detalhe-moderno");
    expect(style).not.toContain("marca-modelo-detalhe");
    expect(style).not.toContain("--mmd-");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("escopo, tokens, tabular-nums e contraste claro/escuro", () => {
    expect(css).toContain(".mm-detalhe.marca-modelo-detalhe");
    expect(css).toContain(".mm-detalhe-hero.mm-detalhe-hero-fino");
    expect(css).toContain("--mmd-anel");
    expect(css).toContain("--mmd-titulo");
    expect(css).toContain("--mmd-kpi-bg");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain(".mm-detalhe-voltar");
    expect(css).toContain(".mm-detalhe-titulo");
    expect(css).toContain(".mm-kpi-valor");
    expect(css).toContain(".mm-kpi-detalhe");
    expect(css).toContain(".mm-mais-acoes-btn");
    expect(css).toContain("[data-mm-modelos-secao]");
    expect(css).toContain("[data-mm-reg-secao]");
    expect(css).toContain("[data-mm-uf-secao]");
  });

  it("mobile 360/768, overflow e desktop ~1440", () => {
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (max-width: 540px)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("@media (min-width: 1400px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /\.mm-detalhe-acoes\s*>\s*\.mun-acao[\s\S]*?flex:\s*0\s+1\s+auto/,
    );
    expect(css).toMatch(
      /\.mm-detalhe-acoes\s*>\s*\.mm-mais-acoes[\s\S]*?width:\s*auto/,
    );
  });

  it("p.mm-hero-badges no mobile ≤540px usa flex-wrap (selos 100% visíveis)", () => {
    // Causa raiz: marcas-moderno.css @720px força nowrap + overflow-x:auto
    // com scrollbar oculta — em 390px os selos cortam na borda direita.
    expect(css).toContain("@media (max-width: 540px)");
    const bloco540 = css.slice(css.indexOf("@media (max-width: 540px)"));
    const fim540 = bloco540.search(/\n@media /);
    const mobile = fim540 === -1 ? bloco540 : bloco540.slice(0, fim540);
    expect(mobile).toMatch(/p\.mm-hero-badges/);
    expect(mobile).toMatch(/flex-wrap:\s*wrap/);
    expect(mobile).toMatch(/overflow-x:\s*visible/);
    expect(mobile).toMatch(/gap:\s*0\.35rem\s+0\.45rem/);
    // Não reintroduz trilho com rolagem oculta nesta faixa.
    expect(mobile).not.toMatch(/flex-wrap:\s*nowrap/);
    expect(mobile).not.toMatch(/overflow-x:\s*auto/);
    // Em 360px só .exc-selo-mm some; os selos do hero continuam com wrap.
    const bloco360 = css.slice(css.indexOf("@media (max-width: 360px)"));
    const fim360 = bloco360.search(/\n@media /);
    const estreito = fim360 === -1 ? bloco360 : bloco360.slice(0, fim360);
    expect(estreito).toMatch(/\.exc-selo-mm[\s\S]*?display:\s*none/);
    expect(estreito).not.toMatch(
      /p?\.mm-hero-badges[\s\S]{0,80}?display:\s*none/,
    );
  });

  it("print oculta controles interativos", () => {
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mm-detalhe-acoes[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mm-mais-acoes[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mm-cidades-busca-secao[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toContain(".mm-cidades-busca-secao");
    expect(css).toContain("[data-mm-cidades-busca-painel]");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mm-bloco-recolhivel\s*>\s*summary[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.baixar-csv[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("não reescreve o catálogo #/ranking já polido em marcas-leitura", () => {
    expect(css).not.toContain(".rmm.marcas-leitura");
    expect(css).not.toContain(".mm-podio.marcas-leitura");
    expect(css).not.toContain("mlr-acoes");
    expect(css).not.toContain("htmlAcoesLeituraRankingMM");
    expect(marcasLeitura).toContain(".rmm.marcas-leitura");
  });

  it("empilha as duas tabelas de cidades (#mm-cidades) em 1 coluna na coluna ~1024px", () => {
    // Causa raiz: style.css `.pagina-colunas` @900px → 1fr 1fr espreme
    // tabelas ~610px em ~447px e esconde "Por 1.000 hab." / "% da frota".
    expect(pagina).toContain("data-mm-cidades-secao");
    expect(pagina).toMatch(
      /data-mm-cidades-secao[\s\S]*?pagina-colunas[\s\S]*?Em quantidade[\s\S]*?Por 1\.000 habitantes/,
    );
    expect(css).toContain(
      ".mm-detalhe.marca-modelo-detalhe [data-mm-cidades-secao] .pagina-colunas",
    );
    expect(css).toMatch(
      /\[data-mm-cidades-secao\]\s*\.pagina-colunas\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s,
    );
    // Não reabre 2 colunas no desktop da ficha (mantém empilhado em 1440).
    expect(css).not.toMatch(
      /\[data-mm-cidades-secao\]\s*\.pagina-colunas[\s\S]{0,400}?grid-template-columns:\s*(?:1fr\s+1fr|repeat\(\s*2\s*,)/,
    );
  });
});

describe("markup da ficha marca/modelo", () => {
  it("wrapper marca marca-modelo-detalhe junto de marcas-leitura", () => {
    expect(pagina).toContain(
      'class="mm-detalhe mm-moderno marcas-leitura marca-modelo-detalhe"',
    );
    expect(pagina).toContain("marca-modelo-detalhe");
    // Duas fichas (marca + modelo).
    expect(
      pagina.split("marca-modelo-detalhe").length - 1,
    ).toBeGreaterThanOrEqual(2);
  });

  it("hero usa mm-detalhe-hero-fino; KPIs e voltar em pt-BR", () => {
    expect(detalheUi).toContain('class="mm-detalhe-hero mm-detalhe-hero-fino"');
    const g = globalThis as unknown as {
      window?: { location: { pathname: string; search: string } };
    };
    const prev = g.window;
    g.window = { location: { pathname: "/quantos-carros/", search: "" } };
    try {
      const hero = htmlHeroMmDetalhe({
        tituloHtml: "Volkswagen",
        subtituloHtml: "Marca · dados de teste",
        acoesHtml: htmlAcoesHeroMmDetalhe({
          principais: [
            '<a class="mun-acao mun-acao-destaque" href="#/">Ver no mapa</a>',
          ],
          secundarias: [
            '<button type="button" class="copiar-link">Copiar link</button>',
          ],
        }),
      });
      expect(hero).toContain("mm-detalhe-hero-fino");
      expect(hero).toContain("Mais ações");
      expect(hero).toContain("Ver no mapa");

      const kpis = htmlKpisMmDetalhe([
        { rotulo: "Frota no Brasil", valor: "1.234.567" },
        { rotulo: "UF líder", valor: "SP", detalhe: "São Paulo · 28%" },
      ]);
      expect(kpis).toContain("Frota no Brasil");
      expect(kpis).toContain("mm-kpi-valor");
      expect(kpis).toContain("mm-kpi-detalhe");

      expect(htmlVoltarMmDetalhe()).toContain("Voltar ao mapa");
    } finally {
      if (prev === undefined) delete g.window;
      else g.window = prev;
    }
  });

  it("respeita ?com_modelo=1 e exclusivos carros/motos na página", () => {
    expect(pagina).toContain("htmlCheckboxComModelo");
    expect(pagina).toContain("htmlDetalheComModelo");
    expect(pagina).toContain("htmlVazioModelosMarca");
    expect(pagina).toContain("lerComModeloMarcaDoHash");
    expect(pagina).toContain("comModeloMarcaNoHash");
    expect(pagina).toContain('id: "mm-com-modelo"');
    expect(pagina).toContain("ehCategoriaMoto");
    expect(pagina).toContain("hashExclusivosDoGrupo");
    expect(pagina).toContain("eModeloSemInformacao");
  });

  it("ações secundárias (copiar / exportar / duelo) ficam no menu Mais ações", () => {
    expect(pagina).toContain("secundariasMmDetalhe");
    expect(pagina).toContain("botaoCopiarLink");
    expect(pagina).toContain("botaoBaixarCsv");
    expect(pagina).toContain("htmlAtalhoDuelarMaisAcoesMm");
    expect(pagina).toContain("htmlAcoesHeroMmDetalhe");
  });
});
