/**
 * Limpeza visual de `#/marca/:slug` e `#/modelo/...`: CSS isolado +
 * divulgação progressiva (atalhos secundários recolhidos, Pesquisa no menu).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const pagina = ler("pagina-mm.ts");
const css = ler("marcas-moderno.css");
const detalheUi = ler("mm-detalhe-ui.ts");

describe("CSS dedicado marcas-moderno", () => {
  it("pagina-mm importa marcas-moderno.css e não edita style.css", () => {
    expect(pagina).toContain('import "./marcas-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(css).toContain(".mm-moderno");
    expect(css).toContain(".mm-kpi-valor");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".mm-bloco-recolhivel");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(/64rem/);
    expect(css).toContain(":focus-visible");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("focus-within");
  });

  it("KPIs pedem valor limpo (ellipsis) e detalhe fora do número", () => {
    expect(css).toMatch(
      /\.mm-moderno \.mm-kpi-valor[^}]*text-overflow:\s*ellipsis/s,
    );
    expect(css).toMatch(
      /\.mm-moderno \.mm-kpi-valor[^}]*white-space:\s*nowrap/s,
    );
    expect(css).toContain(".mm-kpi-detalhe");
    expect(css).toMatch(
      /\.mm-moderno \.mm-kpi-valor[^}]*font-variant-numeric:\s*tabular-nums/s,
    );
  });

  it("migalhas e links da tabela sem azul/sublinhado de descanso; hover/focus nítidos", () => {
    expect(css).toContain(".mm-detalhe-voltar a");
    expect(css).toMatch(
      /\.mm-moderno \.mm-detalhe-voltar a(?::visited)?[^}]*text-decoration:\s*none/s,
    );
    expect(css).toMatch(
      /\.mm-moderno \.tabela-rolagem \.tabela a(?::visited)?[^}]*text-decoration:\s*none/s,
    );
    expect(css).toMatch(
      /\.mm-moderno \.tabela-rolagem \.tabela a:hover[\s\S]*text-decoration:\s*underline/,
    );
    expect(css).toMatch(
      /\.mm-moderno \.tabela-rolagem \.tabela a:focus-visible[\s\S]*outline:\s*2px solid/,
    );
  });

  it("desktop 64rem respira KPIs/tabela; 360px e print cobrem overflow/controles", () => {
    expect(css).toMatch(
      /@media \(min-width:\s*64rem\)[\s\S]*\.mm-moderno \.mm-kpi/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*max-width:\s*100%/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.mm-bloco-recolhivel > summary[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*transition:\s*none/,
    );
  });
});

describe("HTML da ficha marca/modelo (divulgação progressiva)", () => {
  it("wrapper mm-moderno e Pesquisa no menu Mais ações", () => {
    expect(pagina).toContain(
      'class="mm-detalhe mm-moderno marcas-leitura marca-modelo-detalhe"',
    );
    expect(pagina).toContain("linkPesquisaMaisAcoesMm");
    expect(pagina).toContain("Explorar na Pesquisa avançada");
    // Não renderiza mais o bloco solto acima da dobra.
    expect(pagina).not.toContain("atalhoPesquisaDaPagina");
    expect(pagina).not.toContain("htmlAtalhoPesquisaMm");
  });

  it("atalhos de modelos e nota de ordenação ficam em details recolhidos", () => {
    expect(pagina).toContain('class="mm-bloco-recolhivel mm-modelos-atalhos"');
    expect(pagina).toContain("Comparar, duelo e sorteios");
    expect(pagina).toContain('class="mm-bloco-recolhivel mm-nota-recolhida"');
    expect(pagina).toContain("Sobre a ordenação e o CSV");
    // No retorno da seção: tabela, depois atalhos, depois nota.
    const secao = pagina.indexOf("function secaoModelosDaMarca(");
    expect(secao).toBeGreaterThan(-1);
    const corpo = pagina.slice(secao, secao + 5500);
    const montagem = corpo.indexOf("data-mm-modelos-tabela");
    expect(montagem).toBeGreaterThan(-1);
    const aposTabela = corpo.slice(montagem);
    expect(aposTabela).toContain("atalhosSecundarios");
    expect(aposTabela).toContain("notaOrdenacao");
    expect(aposTabela.indexOf("atalhosSecundarios")).toBeLessThan(
      aposTabela.indexOf("notaOrdenacao"),
    );
  });

  it("migalha usa marca-navegacao (catálogo #/ranking?tipo=marcas; sem #/marcas)", () => {
    expect(pagina).toContain("htmlNavegacaoMarca");
    expect(pagina).toContain("htmlNavegacaoModelo");
    expect(pagina).toContain('from "./marca-navegacao"');
    expect(pagina).toContain("hashRanking(null)");
    expect(pagina).not.toContain('href="#/marcas"');
  });

  it("impressão abre blocos recolhíveis junto com painéis", () => {
    expect(detalheUi).toContain(
      "details.mm-painel, details.mm-bloco-recolhivel",
    );
  });

  it("respeita ?com_modelo=1 e exclusivos carros/motos na página", () => {
    expect(pagina).toContain("htmlCheckboxComModelo");
    expect(pagina).toContain("htmlDetalheComModelo");
    expect(pagina).toContain("htmlVazioModelosMarca");
    expect(pagina).toContain("lerComModeloMarcaDoHash");
    expect(pagina).toContain("comModeloMarcaNoHash");
    expect(pagina).toContain("data-mm-mostrar-sem-modelo");
    expect(pagina).toContain("totalOficial");
    expect(pagina).toContain('id: "mm-com-modelo"');
    expect(pagina).toContain("ehCategoriaMoto");
    expect(pagina).toContain("hashExclusivosDoGrupo");
  });

  it("primário Ver no mapa força texto sobre o acento (vence a:link)", () => {
    expect(css).toContain("a.mun-acao-destaque:link");
    expect(css).toContain("var(--cor-sobre-acento");
    expect(css).toContain("[data-mm-modelos-sorteios]");
  });
});
