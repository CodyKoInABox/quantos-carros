/**
 * Limpeza visual de `#/ranking`: KPIs únicos, 1 primário, CSS isolado,
 * notas recolhidas e tabela acima da dobra.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pagina = readFileSync(
  new URL("./pagina-ranking.ts", import.meta.url),
  "utf8",
);
const vista = readFileSync(
  new URL("./ranking-mm-vista.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./ranking-moderno.css", import.meta.url),
  "utf8",
);
const ux = readFileSync(new URL("./ranking-mm-ux.ts", import.meta.url), "utf8");

describe("CSS dedicado de #/ranking (moderno)", () => {
  it("pagina-ranking importa ranking-moderno.css e não edita style.css", () => {
    expect(pagina).toContain('import "./ranking-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(css).toContain("a.rm-link");
    expect(css).toContain(".rm-chrome-voltar a[data-voltar]");
    expect(css).toContain(".rm-toolbar-lugar");
    expect(css).toContain(".rm-kpis");
    expect(css).toContain(".rm-notas-colunas");
    expect(css).toContain("width: max-content");
    expect(css).toContain(".rm-abas-bloco");
    expect(css).toContain(".rm-abas-orientacao");
    expect(css).toContain(".rm-abas-atalhos");
    expect(css).toContain(".rm-orientacao");
    expect(css).toContain(".rm-breadcrumb");
    expect(css).toContain(".rm-descoberta-nav");
    expect(css).toContain(".rm-descoberta-atalho");
    expect(css).toContain("max-width: min(64rem, 100%)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("aba-ranking.aba-ativa::after");
    expect(css).toContain("var(--cor-acento)");
    expect(css).toContain("var(--cor-sobre-acento");
    expect(css).toContain("font-weight: 750");
    expect(css).toContain("border-block-end");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.rm-descoberta-nav[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.rm-abas-atalhos[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("compacta o topo no mobile ≤640px (tabela mais cedo na 1ª dobra)", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-orientacao[\s\S]*?margin-bottom:\s*0\.35rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-descoberta-nav[\s\S]*?\.rm-abas-atalhos[\s\S]*?\.rm-nota-ordem[\s\S]*?display:\s*none/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-abas-orientacao[\s\S]*?font-size:\s*0\.8rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-orientacao \.rm-breadcrumb a[\s\S]*?min-height:\s*40px/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-filtros-botao[\s\S]*?min-height:\s*40px/,
    );
    // Desktop / print intactos: descoberta só some no mobile e no print.
    expect(css).toContain(".rm-descoberta-nav {");
    expect(css).toContain(".rm-abas-atalhos {");
  });

  it("unifica KPIs e remove fileira/bullets/ações duplicadas", () => {
    expect(pagina).toContain("Marca líder");
    expect(pagina).toContain("Modelo líder");
    expect(pagina).toContain("rm-kpis");
    expect(pagina).toContain("toolbarLugar");
    expect(pagina).toContain("htmlItensSecundariosCatalogoMM");
    expect(pagina).toContain("rm-acoes-overflow");
    expect(pagina).toContain("textoSubtituloCatalogoMM");
    expect(pagina).toContain("notasCatalogo");
    expect(pagina).not.toContain("htmlAcaoPrimariaCatalogoMM");
    expect(pagina).not.toContain("htmlKpisCatalogoMM");
    expect(pagina).not.toContain("htmlAcoesRapidasRankingResumo");
    expect(pagina).not.toContain("htmlAcoesRapidasCatalogoMM");
    expect(pagina).not.toContain('class="destaques"');
    expect(pagina).not.toContain("Marca mais comum");
    expect(pagina).not.toContain("Abrir recorte na Pesquisa");
  });

  it("links de marca/modelo e voltar usam classe sem azul cru", () => {
    expect(pagina).toContain('class="rm-link"');
    expect(css).toContain("text-decoration: none");
    expect(css).toContain("text-underline-offset");
  });

  it("nota metodológica fica em details abaixo do corpo (só no explorador)", () => {
    expect(vista).toContain('class="rm-notas-colunas rmm-nota"');
    expect(vista).toContain("Notas sobre as colunas");
    expect(vista).toContain("Idade média, % de importados");
    expect(vista).toContain("e.tipo === null");
    expect(vista).toContain('class="rmm-corpo"');
    // Montagem: corpo primeiro, depois notasHtml concatenado.
    expect(vista).toMatch(/rmm-corpo[\s\S]*?\+[\s\S]*?notasHtml/);
  });

  it("helpers do catálogo expõem overflow Pesquisa + secundárias + subtítulo", () => {
    expect(ux).toContain("htmlItemAbrirPesquisaCatalogoMM");
    expect(ux).toContain("htmlItensSecundariosCatalogoMM");
    expect(ux).toContain("textoSubtituloCatalogoMM");
    expect(ux).toContain("hrefPesquisaCatalogoMM");
    expect(ux).toContain("hrefMapaCatalogoMM");
  });

  it("filtro de marcas: placeholder conciso e input#rmm-q com largura confortável", () => {
    // Regressão Playwright v32: "Ex.: ferrari, quantas ferraris…" (~196px)
    // cortava em input de ~134px (88px úteis) em desktop 1024–1440px.
    expect(vista).toContain('"Filtrar marca…"');
    expect(vista).not.toContain("Ex.: ferrari, quantas ferraris");
    expect(vista).toContain('"Filtrar modelo ou marca..."');
    expect(vista).toContain('aria-label="${esc(rotuloBusca)}"');

    expect(css).toMatch(
      /\.rmm > \.rm-barra > \.rm-barra-direita \.rmm-busca[\s\S]*?flex:\s*1\s+1\s+12rem/s,
    );
    expect(css).toMatch(
      /\.rmm > \.rm-barra > \.rm-barra-direita \.rmm-busca[\s\S]*?min-width:\s*11rem/s,
    );
    expect(css).toMatch(
      /\.rmm > \.rm-barra > \.rm-barra-direita \.rmm-busca[\s\S]*?max-width:\s*18rem/s,
    );
    // Mobile ≤640px: busca em largura cheia (cabe em 390px).
    expect(css).toMatch(
      /@media \(max-width:\s*640px\)[\s\S]*?\.rmm > \.rm-barra > \.rm-barra-direita \.rmm-busca[\s\S]*?flex:\s*1\s+1\s+100%/s,
    );
  });
});
