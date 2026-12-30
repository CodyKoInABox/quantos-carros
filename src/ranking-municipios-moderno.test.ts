/**
 * Polimento visual/a11y do ranking de municípios: CSS dedicado, célula
 * tipográfica, chrome com divulgação progressiva e isolamento de style.css.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLASSE_BARRA_RANKING_MODERNO,
  CLASSE_CHROME_RANKING_MODERNO,
  abasRanking,
  htmlBarraRanking,
  htmlMaisAcoesRanking,
  htmlPainelFiltrosRanking,
  htmlTopoRanking,
  htmlVoltarRanking,
} from "./ranking-chrome";
import {
  CLASSE_CELULA_MUNICIPIO_RANKING,
  CLASSE_NOME_MUNICIPIO_RANKING,
  ESTADO_PADRAO,
  hashRankingMunicipios,
  htmlNomeMunicipioRanking,
  lerEstadoRankingMunicipios,
} from "./ranking-municipios";
import { CLASSE_RANKING_MUNICIPIOS_MODERNO } from "./ranking-municipios-estado";
import {
  CLASSE_VER_NO_MAPA_RANKING,
  hashMapaDoRankingMunicipios,
  hashRankingDoMapa,
} from "./ranking-para-mapa";
import { SELECAO_PADRAO } from "./selecao";
import { PERIODO_ATUAL } from "./periodo-mapa";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("ranking-municipios-moderno.css");
const chrome = ler("ranking-chrome.ts");
const municipios = ler("ranking-municipios.ts");
const estado = ler("ranking-municipios-estado.ts");
const ponte = ler("ranking-para-mapa.ts");
const pagina = ler("pagina-ranking-municipios.ts");
const main = ler("main.ts");
const style = ler("style.css");

describe("CSS dedicado ranking-municipios-moderno (isolamento)", () => {
  it("é importado pelos módulos do escopo e não toca style.css / main.ts", () => {
    expect(chrome).toContain('import "./ranking-municipios-moderno.css"');
    expect(municipios).toContain('import "./ranking-municipios-moderno.css"');
    expect(estado).toContain('import "./ranking-municipios-moderno.css"');
    expect(ponte).toContain('import "./ranking-municipios-moderno.css"');
    expect(chrome).not.toContain('import "./style.css"');
    expect(municipios).not.toContain('import "./style.css"');
    expect(estado).not.toContain('import "./style.css"');
    expect(ponte).not.toContain('import "./style.css"');
    expect(main).not.toContain("ranking-municipios-moderno");
    expect(style).not.toContain("rmm-mun-nome");
    expect(style).not.toContain("rmm-chrome");
    expect(style).not.toContain("--rmmun-anel");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre tabular-nums, UF, Ver no mapa, focus, escuro, 360px, motion e print", () => {
    expect(css).toContain(".rmm-mun");
    expect(css).toContain(".rmm-mun-nome");
    expect(css).toContain(".rmm-chrome");
    expect(css).toContain(".rmm-barra");
    expect(css).toContain(".rm-tabela");
    expect(css).toContain('data-rotulo="UF"');
    expect(css).toContain("a.rm-ver-mapa");
    expect(css).toContain("a.rmm-ver-mapa");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("min-height: 40px");
    expect(css).toContain("min-width: 44px");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*a\.rm-ver-mapa[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.rm-barra\.rmm-barra[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.rm-mais-acoes[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/s,
    );
  });

  it("compacta chrome/barra/resumo no mobile ≤640px sem perder toque ≥40px", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-chrome\.rmm-chrome \.rm-chrome-topo[\s\S]*?margin-bottom:\s*0\.25rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-barra\.rmm-barra[\s\S]*?margin-bottom:\s*0\.35rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-resumo-recorte[\s\S]*?margin:\s*0\.12rem 0 0\.35rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-mais-acoes-botao[\s\S]*?min-height:\s*40px/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-filtros-botao[\s\S]*?min-height:\s*40px/,
    );
  });
});

describe("renderização e acessibilidade do chrome / célula", () => {
  it("topo e barra usam classes modernas e mantêm divulgação progressiva", () => {
    expect(CLASSE_CHROME_RANKING_MODERNO).toContain("rmm-chrome");
    expect(CLASSE_BARRA_RANKING_MODERNO).toContain("rmm-barra");
    expect(CLASSE_RANKING_MUNICIPIOS_MODERNO).toBe("rmm-chrome");

    const g = globalThis as {
      window?: { location: { pathname: string; search: string } };
    };
    const prev = g.window;
    g.window = { location: { pathname: "/quantos-carros/", search: "" } };
    try {
      const topo = htmlTopoRanking({
        titulo: "Ranking de municípios – Brasil",
        subtitulo: "Total · maiores",
        maisAcoesHtml: htmlMaisAcoesRanking({
          itensHtml: '<button type="button">Copiar link</button>',
        }),
      });
      expect(topo).toContain(`class="${CLASSE_CHROME_RANKING_MODERNO}"`);
      expect(topo).toContain("← Voltar ao mapa");
      expect(topo).toContain('aria-haspopup="true"');
      expect(topo).toContain("Mais ações");
      expect(htmlVoltarRanking()).toContain("data-voltar");
    } finally {
      if (prev === undefined) delete g.window;
      else g.window = prev;
    }

    const barra = htmlBarraRanking({
      abasHtml: abasRanking("municipios", null),
      buscaHtml: '<input id="rm-busca" />',
      filtrosHtml: htmlPainelFiltrosRanking({
        ativos: 2,
        corpo: "<label>Tipo</label>",
      }),
    });
    expect(barra).toContain(`class="${CLASSE_BARRA_RANKING_MODERNO}"`);
    expect(barra).toContain("rm-filtros-badge");
    expect(barra).toContain('aria-current="page"');
    expect(barra).toContain(">Cidades</a>");
  });

  it("célula do município separa posição e nome com tabular-nums / foco", () => {
    const html = htmlNomeMunicipioRanking(
      { codigo: "3550308", nome: "São Paulo", uf: "SP" },
      1,
    );
    expect(html).toContain(`class="${CLASSE_CELULA_MUNICIPIO_RANKING}"`);
    expect(html).toContain(`class="${CLASSE_NOME_MUNICIPIO_RANKING}"`);
    expect(html).toContain('class="rm-pos rm-pos-podio-1"');
    expect(html).toContain("#1");
    expect(html).toContain("São Paulo");
    expect(html).toContain("#/municipio/");
    expect(html.indexOf("rm-pos")).toBeLessThan(
      html.indexOf(CLASSE_NOME_MUNICIPIO_RANKING),
    );
  });

  it("página usa a classe da ponte Ver no mapa", () => {
    expect(CLASSE_VER_NO_MAPA_RANKING).toContain("rm-ver-mapa");
    expect(CLASSE_VER_NO_MAPA_RANKING).toContain("rmm-ver-mapa");
    expect(pagina).toContain("CLASSE_VER_NO_MAPA_RANKING");
    expect(pagina).toContain("htmlNomeMunicipioRanking");
  });
});

describe("cálculos, filtros e deep links preservados", () => {
  it("hash e ponte Ranking ↔ Mapa continuam canônicos", () => {
    expect(hashRankingMunicipios(ESTADO_PADRAO)).toBe("#/ranking/municipios");
    expect(
      hashRankingMunicipios({
        ...ESTADO_PADRAO,
        uf: "SP",
        indicador: "por-mil",
      }),
    ).toBe("#/ranking/municipios?indicador=por-mil&uf=sp");
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?indicador=por-mil&uf=sp",
      ),
    ).toMatchObject({ indicador: "por-mil", uf: "SP" });

    expect(hashMapaDoRankingMunicipios(ESTADO_PADRAO)).toBe("#/");
    expect(
      hashMapaDoRankingMunicipios({
        ...ESTADO_PADRAO,
        indicador: "por-mil",
        uf: "SP",
      }),
    ).toBe("#/?metrica=por-1000-habitantes&uf=SP");
    expect(
      hashRankingDoMapa(SELECAO_PADRAO, PERIODO_ATUAL, {
        tipo: "uf",
        uf: "RJ",
      }),
    ).toBe("#/ranking/municipios?uf=rj");
  });
});
