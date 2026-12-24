/**
 * Leitura visual da tabela/cards e pódio em `#/ranking(s)`:
 * CSS isolado, hierarquia pos/nome/métrica/barra, PR #756 preservado.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  htmlCabecalhoLinhaRankingMM,
  htmlCelulaQtdRankingMM,
  htmlItemAbrirPesquisaCatalogoMM,
  maxQtdRankingMM,
} from "./ranking-mm-ux";
import { htmlPodioMM, selecionarPodioMM } from "./mm-podio";
import { controlesMM } from "./ranking-mm-vista";
import { ESTADO_MM_PADRAO } from "./ranking-mm";

const pagina = readFileSync(
  new URL("./pagina-ranking.ts", import.meta.url),
  "utf8",
);
const vista = readFileSync(
  new URL("./ranking-mm-vista.ts", import.meta.url),
  "utf8",
);
const podioTs = readFileSync(new URL("./mm-podio.ts", import.meta.url), "utf8");
const css = readFileSync(
  new URL("./rankings-tabela-moderno.css", import.meta.url),
  "utf8",
);
const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
const acoesCss = readFileSync(
  new URL("./rankings-acoes-mobile-moderno.css", import.meta.url),
  "utf8",
);

describe("rankings-tabela-moderno.css (isolamento)", () => {
  it("é importado pelos módulos de rankings e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./rankings-tabela-moderno.css"');
    expect(vista).toContain('import "./rankings-tabela-moderno.css"');
    expect(podioTs).toContain('import "./rankings-tabela-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(vista).not.toContain('import "./style.css"');
    expect(podioTs).not.toContain('import "./style.css"');
    expect(style).not.toContain("rankings-tabela-moderno");
    expect(style).not.toContain("--rtt-anel");
    expect(main).not.toContain("rankings-tabela-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre pódio, tabela, barra, tabular-nums, escuro, 360/1440 e print", () => {
    expect(css).toContain(".rmm.rankings-tabela");
    expect(css).toContain(".mm-podio.rankings-tabela");
    expect(css).toContain(".rmm-linha-cab");
    expect(css).toContain(".rmm-linha-nome");
    expect(css).toContain(".rm-valor-num");
    expect(css).toContain(".rm-barra-inline");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (min-width: 1440px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.mm-podio-duelo[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.rmm-acoes[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toContain("tabela-cartoes");
  });
});

describe("marcador rankings-tabela na renderização", () => {
  it("vista e pódio usam rankings-tabela junto de marcas-leitura", () => {
    const html = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
    );
    expect(html).toContain("rankings-tabela");
    expect(html).toContain("marcas-leitura");
    expect(html).toContain(
      'class="secao rmm rmm-moderno mm-ranking-ux marcas-leitura rankings-tabela"',
    );

    const podio = htmlPodioMM(
      selecionarPodioMM(
        "marcas",
        [
          { chave: "volkswagen", nome: "Volkswagen", qtd: 200_000, pos: 1 },
          { chave: "fiat", nome: "Fiat", qtd: 150_000, pos: 2 },
          { chave: "chevrolet", nome: "Chevrolet", qtd: 120_000, pos: 3 },
        ],
        1_000_000,
      )!,
    );
    expect(podio).toContain(
      'class="mm-podio mm-ranking-ux marcas-leitura rankings-tabela"',
    );
    expect(podio).toContain("mm-podio-medalha");
    expect(podio).toContain("mm-podio-qtd");
    expect(podio).toContain("rm-pos-podio-1");
  });

  it("linha e célula mantêm hierarquia posição / nome / métrica / barra", () => {
    const cab = htmlCabecalhoLinhaRankingMM(
      2,
      '<a href="#/marca/fiat">Fiat</a>',
    );
    expect(cab).toContain('class="rmm-linha-cab"');
    expect(cab).toContain('class="rmm-linha-nome"');
    expect(cab).toContain("rm-pos-podio-2");
    expect(cab.indexOf("rm-pos")).toBeLessThan(cab.indexOf("rmm-linha-nome"));

    const max = maxQtdRankingMM([{ qtd: 9000 }, { qtd: 4500 }]);
    const cel = htmlCelulaQtdRankingMM(4500, max, true);
    expect(cel).toContain("rm-valor-celula");
    expect(cel).toContain("rm-valor-num");
    expect(cel).toContain("rm-barra-inline");
    expect(cel).toContain('style="width:50.0%"');
    expect(cel).toContain("rmm-destaque");
  });
});

describe("preserva PR #756 (Abrir na Pesquisa em Mais ações)", () => {
  it("pagina-ranking mantém overflow e CSS de ações mobile", () => {
    expect(pagina).toContain('import "./rankings-acoes-mobile-moderno.css"');
    expect(pagina).toContain("rm-acoes-overflow");
    expect(pagina).toContain("htmlItensSecundariosCatalogoMM");
    expect(pagina).not.toContain("htmlAcaoPrimariaCatalogoMM");
    expect(pagina).not.toContain("rm-acao-primaria");
    expect(acoesCss).toContain(".rm-chrome-acoes.rm-acoes-overflow");
    expect(acoesCss).toContain("@media (max-width: 360px)");
    expect(acoesCss).toMatch(/@media print[\s\S]*display:\s*none/s);

    const item = htmlItemAbrirPesquisaCatalogoMM("#/pesquisa?local=uf%3Asp");
    expect(item).toContain('class="rm-mais-acoes-item"');
    expect(item).toContain("Abrir na Pesquisa");
    expect(item).not.toContain("rm-acao-primaria");
  });
});
