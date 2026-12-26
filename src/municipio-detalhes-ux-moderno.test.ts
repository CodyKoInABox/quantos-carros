/**
 * CSS isolado + divulgação progressiva dos blocos de detalhe na ficha
 * do município (contexto, rankings, composição, dimensões).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderizarComposicaoMunicipio } from "./municipio-composicao";
import { htmlBlocoContextoMunicipio } from "./municipio-contexto";
import {
  htmlNotaMetodologicaDim,
  notaTiposCombustivelZerados,
  notaVeiculosSemAnoDim,
  secaoAnosPlaceholder,
  secaoDimensoesPlaceholder,
} from "./municipio-dim";
import { htmlBlocoPosicoesMunicipio } from "./municipio-rankings";
import type { Dados, Frota, Meta, Municipios } from "./dados";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./municipio-detalhes-ux-moderno.css");
const contexto = ler("./municipio-contexto.ts");
const rankings = ler("./municipio-rankings.ts");
const composicao = ler("./municipio-composicao.ts");
const dim = ler("./municipio-dim.ts");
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

describe("municipio-detalhes-ux-moderno.css (isolamento)", () => {
  it("é importado pelos 4 módulos e não edita style.css/main.ts", () => {
    expect(contexto).toContain('import "./municipio-detalhes-ux-moderno.css"');
    expect(rankings).toContain('import "./municipio-detalhes-ux-moderno.css"');
    expect(composicao).toContain(
      'import "./municipio-detalhes-ux-moderno.css"',
    );
    expect(dim).toContain('import "./municipio-detalhes-ux-moderno.css"');
    expect(main).not.toContain("municipio-detalhes-ux-moderno");
    expect(style).not.toContain("municipio-detalhes-ux-moderno");
    expect(style).not.toContain("mun-detalhes-ux");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("escopo, tabular-nums e contraste claro/escuro", () => {
    expect(css).toContain(".mun-detalhes-ux");
    expect(css).toContain(".dim-cidade.mun-detalhes-ux");
    expect(css).toContain(".dim-anos.mun-detalhes-ux");
    expect(css).toContain(".mun-contexto.mun-detalhes-ux");
    expect(css).toContain(".mun-rankings.mun-detalhes-ux");
    expect(css).toContain(".mun-comp.mun-detalhes-ux");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("--mdu-anel");
    expect(css).toContain(".mun-detalhes-mais");
    expect(css).toContain("content-visibility: auto");
  });

  it("focus-visible nítido, mobile 360px, reduced-motion e print", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--mdu-anel)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-detalhes-mais > summary[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-detalhes-mais-corpo[\s\S]*?display:\s*block\s*!important/,
    );
  });
});

describe("marcadores mun-detalhes-ux nos blocos", () => {
  it("contexto, rankings e composição marcam mun-detalhes-ux", () => {
    const ctx = htmlBlocoContextoMunicipio(dadosBenchmark(), "3509502");
    expect(ctx).toContain("mun-contexto mun-blocos-moderno mun-detalhes-ux");

    const rk = htmlBlocoPosicoesMunicipio(dadosRankings(), "3550308");
    expect(rk).toContain("mun-rankings mun-blocos-moderno mun-detalhes-ux");

    const comp = renderizarComposicaoMunicipio(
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
    expect(comp).toContain("mun-blocos-moderno mun-detalhes-ux");
    expect(comp).toContain("composicao-seg--automoveis");
    expect(comp).toContain("56,4%");
  });

  it("placeholders de dimensões marcam mun-detalhes-ux sem inventar dados", () => {
    const dimHtml = secaoDimensoesPlaceholder("3550308");
    expect(dimHtml).toContain('class="dim-cidade mun-detalhes-ux"');
    expect(dimHtml).toContain('data-dim-codigo="3550308"');
    expect(dimHtml).toContain("esqueleto");
    expect(dimHtml).not.toContain("TOP 1");

    const anos = secaoAnosPlaceholder("3550308");
    expect(anos).toContain('class="dim-anos mun-detalhes-ux"');
    expect(anos).toContain('data-dim-anos="3550308"');
    expect(anos).toContain("esqueleto");
  });
});

describe("htmlNotaMetodologicaDim (divulgação progressiva)", () => {
  it("envolve nota em details com summary escapado", () => {
    const html = htmlNotaMetodologicaDim(
      "Como o combustível é contado",
      `<p class="nota">Cada veículo conta uma vez.</p>`,
    );
    expect(html).toContain('class="mun-detalhes-mais mun-dim-nota-mais"');
    expect(html).toContain("<summary>Como o combustível é contado</summary>");
    expect(html).toContain('class="mun-detalhes-mais-corpo"');
    expect(html).toContain("Cada veículo conta uma vez.");
  });

  it("escapa HTML no summary", () => {
    const html = htmlNotaMetodologicaDim(
      `<img src=x onerror=alert(1)>`,
      `<p class="nota">ok</p>`,
    );
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<img src=x");
  });

  it("municipio-dim usa notas metodológicas sob demanda", () => {
    expect(dim).toContain("htmlNotaMetodologicaDim");
    expect(dim).toContain("Como o combustível é contado");
    expect(dim).toContain("Como a potência é medida");
    expect(dim).toContain("Como as restrições são contadas");
    expect(dim).toContain("Fonte dos anos e o que fica de fora");
    expect(dim).toContain("Fontes SENATRAN deste perfil");
    expect(dim).toContain("notaVeiculosSemAnoDim");
    expect(dim).toContain("notaTiposCombustivelZerados");
    expect(dim).not.toContain("veículo(s)");
    expect(dim).not.toContain("tipo(s)");
  });
});

describe("notaVeiculosSemAnoDim (concordância singular/plural)", () => {
  it("usa singular e fica quando o total é 1", () => {
    expect(notaVeiculosSemAnoDim(1, 0)).toBe(
      "1 veículo sem ano de fabricação e 0 sem ano do modelo fica de fora das porcentagens.",
    );
  });

  it("usa plural e ficam com mais de um veículo no total", () => {
    expect(notaVeiculosSemAnoDim(4, 2)).toBe(
      "4 veículos sem ano de fabricação e 2 sem ano do modelo ficam de fora das porcentagens.",
    );
    expect(notaVeiculosSemAnoDim(1, 1)).toBe(
      "1 veículo sem ano de fabricação e 1 sem ano do modelo ficam de fora das porcentagens.",
    );
  });
});

describe("notaTiposCombustivelZerados (concordância singular/plural)", () => {
  it("usa singular e fica com 1 tipo", () => {
    expect(notaTiposCombustivelZerados(1)).toBe(
      " 1 tipo de combustível sem nenhum veículo aqui fica de fora.",
    );
  });

  it("usa plural e ficam com mais de um tipo", () => {
    expect(notaTiposCombustivelZerados(3)).toBe(
      " 3 tipos de combustível sem nenhum veículo aqui ficam de fora.",
    );
  });
});
