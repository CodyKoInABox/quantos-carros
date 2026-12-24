/**
 * CSS isolado + divulgação progressiva dos blocos Contexto / Composição /
 * Rankings na ficha do município.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GRUPOS_LEGENDA_PRINCIPAIS,
  partirLegendaComposicao,
  renderizarComposicaoMunicipio,
  type FatiaComposicao,
} from "./municipio-composicao";
import {
  LIMITE_ATALHOS_VISIVEIS,
  htmlBlocoContextoMunicipio,
  htmlComAtalhosMais,
  partirAtalhosVisiveis,
  type AtalhoCompararContexto,
} from "./municipio-contexto";
import { htmlBlocoPosicoesMunicipio } from "./municipio-rankings";
import type { Dados, Frota, Meta, Municipios } from "./dados";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./municipio-blocos-moderno.css");
const contexto = ler("./municipio-contexto.ts");
const composicao = ler("./municipio-composicao.ts");
const rankings = ler("./municipio-rankings.ts");
const main = ler("./main.ts");
const style = ler("./style.css");

function dadosFake(
  municipios: Municipios,
  frotaPorCodigo: Record<string, number[]>,
  colunas: string[] = ["TOTAL", "AUTOMOVEL"],
): Dados {
  const frota: Frota = {
    mes: "2026-01",
    colunas,
    municipios: frotaPorCodigo,
  };
  const meta = {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo", RJ: "Rio de Janeiro" },
    populacao: { ano: 2024, fonte: "", url: "" },
    senatran: {
      fonte: "",
      pagina: "",
      arquivo: "",
      url: "",
      modificado_em: null,
      total_nacional: null,
      municipio_nao_informado: { por_uf: {}, total: 0 },
    },
    malha: { fonte: "", url: "" },
    nomes: { fonte: "", url: "" },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    ],
  } as Meta;
  return {
    meta,
    municipios,
    frota,
    topo: {
      type: "Topology",
      objects: { municipios: { type: "GeometryCollection", geometries: [] } },
      arcs: [],
    },
  };
}

function dadosBenchmark(): Dados {
  return dadosFake(
    {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
      "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 500 },
    },
    {
      "3550308": [800, 600],
      "3509502": [200, 100],
      "3304557": [100, 50],
    },
  );
}

function dadosRankings(): Dados {
  return dadosFake(
    {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
      "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
      "3518800": { nome: "Guarulhos", uf: "SP", populacao: 400 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
      "3500105": { nome: "Adamantina", uf: "SP", populacao: 0 },
    },
    {
      "3550308": [800, 600],
      "3509502": [200, 100],
      "3518800": [200, 90],
      "3304557": [400, 250],
      "3500105": [50, 20],
    },
  );
}

describe("municipio-blocos-moderno.css (isolamento)", () => {
  it("é importado pelos 3 módulos e não edita style.css/main.ts", () => {
    expect(contexto).toContain('import "./municipio-blocos-moderno.css"');
    expect(composicao).toContain('import "./municipio-blocos-moderno.css"');
    expect(rankings).toContain('import "./municipio-blocos-moderno.css"');
    expect(main).not.toContain("municipio-blocos-moderno");
    expect(style).not.toContain("municipio-blocos-moderno");
    expect(style).not.toContain("mun-blocos-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre escopo, tabular-nums e contraste claro/escuro", () => {
    expect(css).toContain(".mun-contexto.mun-blocos-moderno");
    expect(css).toContain(".mun-rankings.mun-blocos-moderno");
    expect(css).toContain(".mun-comp.mun-blocos-moderno");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("--mb-anel");
    expect(css).toContain("--mb-espaco");
    expect(css).toContain(".mun-blocos-mais");
  });

  it("ritmo vertical leve entre mun-bloco / secao na coluna 64rem", () => {
    expect(css).toContain("max-width: 64rem");
    expect(css).toContain("#pagina-municipio > .mun-bloco");
    expect(css).toContain("#pagina-municipio > details.mun-bloco");
    expect(css).toContain(".mun-contexto.mun-blocos-moderno.secao");
    expect(css).toContain(".mun-rankings.mun-blocos-moderno.secao");
    expect(css).toMatch(
      /#pagina-municipio\s*>\s*\.mun-bloco[\s\S]*?background:\s*transparent/,
    );
    expect(css).toMatch(
      /\.mun-contexto\.mun-blocos-moderno\.secao[\s\S]*?border:\s*none/,
    );
    expect(css).toContain("border-top:");
    expect(css).toContain("box-shadow: none");
  });

  it("focus-visible nítido, mobile 360px, reduced-motion e print", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--mb-anel)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-blocos-mais > summary[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-blocos-mais-corpo[\s\S]*?display:\s*block\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?#pagina-municipio\s*>\s*\.mun-bloco/,
    );
  });
});

describe("divulgação progressiva — contexto", () => {
  it("LIMITE_ATALHOS_VISIVEIS e partirAtalhosVisiveis", () => {
    expect(LIMITE_ATALHOS_VISIVEIS).toBe(2);
    const base: AtalhoCompararContexto = {
      tipo: "porte",
      codigo: "1",
      nome: "A",
      uf: "SP",
      populacao: 1,
      hashComparar: "#/comparar?cidades=x,1",
      hashMunicipio: "#/municipio/1-a",
    };
    const itens = [1, 2, 3, 4].map((n) => ({
      ...base,
      codigo: String(n),
      nome: `C${n}`,
    }));
    const { visiveis, resto } = partirAtalhosVisiveis(itens);
    expect(visiveis).toHaveLength(2);
    expect(resto).toHaveLength(2);
    expect(partirAtalhosVisiveis(itens.slice(0, 2)).resto).toEqual([]);
  });

  it("htmlComAtalhosMais só envolve quando há resto", () => {
    expect(htmlComAtalhosMais("<ul></ul>", null, "Ver mais")).toBe("<ul></ul>");
    const com = htmlComAtalhosMais("<ul>a</ul>", "<ul>b</ul>", "Ver mais 2");
    expect(com).toContain('class="mun-blocos-mais mun-ctx-mais"');
    expect(com).toContain("<summary>Ver mais 2</summary>");
    expect(com).toContain('class="mun-blocos-mais-corpo"');
  });

  it("htmlBlocoContextoMunicipio marca mun-blocos-moderno e details", () => {
    const html = htmlBlocoContextoMunicipio(dadosBenchmark(), "3509502");
    expect(html).toContain("mun-contexto mun-blocos-moderno");
    expect(html).toContain("mun-blocos-mais");
    expect(html).toContain("Como as médias são calculadas");
    expect(html).toContain("mun-ctx-barra-valor");
    expect(html).toContain(">Comparar</a>");
  });
});

describe("divulgação progressiva — composição", () => {
  it("GRUPOS_LEGENDA_PRINCIPAIS separa carros e motos", () => {
    expect([...GRUPOS_LEGENDA_PRINCIPAIS].sort()).toEqual([
      "automoveis",
      "motos",
    ]);
  });

  it("partirLegendaComposicao mantém principais visíveis", () => {
    const fatias = [
      { id: "automoveis", rotulo: "A", quantidade: 5, percentual: 50 },
      { id: "motos", rotulo: "M", quantidade: 3, percentual: 30 },
      { id: "outros", rotulo: "O", quantidade: 2, percentual: 20 },
    ] as FatiaComposicao[];
    const { visiveis, resto } = partirLegendaComposicao(fatias);
    expect(visiveis.map((f) => f.id)).toEqual(["automoveis", "motos"]);
    expect(resto.map((f) => f.id)).toEqual(["outros"]);
  });

  it("sem principais ou sem secundários → sem cauda", () => {
    const soSec = [
      { id: "caminhoes", rotulo: "C", quantidade: 1, percentual: 100 },
    ] as FatiaComposicao[];
    expect(partirLegendaComposicao(soSec).resto).toEqual([]);
    const soPri = [
      { id: "automoveis", rotulo: "A", quantidade: 1, percentual: 100 },
    ] as FatiaComposicao[];
    expect(partirLegendaComposicao(soPri).resto).toEqual([]);
  });

  it("renderizarComposicaoMunicipio usa details e preserva todos os dados", () => {
    const html = renderizarComposicaoMunicipio(
      {
        AUTOMOVEL: 564,
        MOTOCICLETA: 231,
        CAMINHONETE: 100,
        CAMINHAO: 55,
        REBOQUE: 50,
      },
      1000,
      "3550308",
    );
    expect(html).toContain("mun-comp mun-blocos-moderno");
    expect(html).toContain("mun-blocos-mais mun-comp-mais");
    expect(html).toMatch(/Ver mais \d+ grupos/);
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).toContain("composicao-seg--motos");
    expect(html).toContain("composicao-seg--caminhonetes");
    expect(html).toContain("564");
    expect(html).toContain("56,4%");
    expect(html.match(/mun-comp-item/g)?.length).toBe(5);
    expect(html).toContain(
      'href="#/pesquisa?local=municipio%3A3550308&amp;tipo=automovel"',
    );
    expect(html).toContain(
      'href="#/pesquisa?local=municipio%3A3550308&amp;tipo=motocicleta"',
    );
  });
});

describe("divulgação progressiva — rankings", () => {
  it("htmlBlocoPosicoesMunicipio marca mun-blocos-moderno e metodologia", () => {
    const html = htmlBlocoPosicoesMunicipio(dadosRankings(), "3550308");
    expect(html).toContain("mun-rankings mun-blocos-moderno");
    expect(html).toContain("mun-rk-metodologia");
    expect(html).toContain("Como a posição é calculada");
    expect(html).toContain("mun-rk-nota");
    expect(html).toContain("Frota total");
    expect(html).toContain("Veículos por 1.000 hab.");
    expect(html).toContain("#1 de ");
    expect(html).toContain("Top ");
  });
});
