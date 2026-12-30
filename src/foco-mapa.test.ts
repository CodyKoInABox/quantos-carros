import { describe, expect, it } from "vitest";

import type { Frota, MunicipioFeature, Municipios } from "./dados";
import {
  ROTULO_VER_BRASIL_TODO,
  caixaDasFeatures,
  caixaDoFoco,
  codigosDoFoco,
  criarIndiceCodigosPorUf,
  descreverFoco,
  escreverFoco,
  focoDoSeletor,
  formatarResumoFoco,
  htmlAvisoFoco,
  lerFoco,
  mesmoFoco,
  opcoesSeletor,
  pertenceAoFoco,
  resumoFoco,
  valorSeletor,
  zoomMaximoDoFoco,
} from "./foco-mapa";
import { escreverSelecao, lerSelecao } from "./selecao";
import { escreverPeriodo, lerPeriodo } from "./periodo-mapa";

const municipios: Municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 1 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1 },
};
const ufs = { SP: "São Paulo", RJ: "Rio de Janeiro", PR: "Paraná" };

/** Fixture rica para resumoFoco / formatarResumoFoco (SP, RJ, PR, DF). */
const municipiosResumo: Municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1_200_000 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_700_000 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_900_000 },
  "5300108": { nome: "Brasília", uf: "DF", populacao: 3_000_000 },
  "9999999": { nome: "Sem frota", uf: "SP", populacao: 0 },
};
const frotaResumo: Frota = {
  mes: "2026-10",
  colunas: ["TOTAL", "AUTOMOVEL"],
  municipios: {
    "3550308": [9_000_000, 7_000_000],
    "3509502": [900_000, 700_000],
    "3304557": [4_000_000, 3_000_000],
    "4106902": [1_500_000, 1_100_000],
    "5300108": [2_000_000, 1_500_000],
    // 9999999 ausente → frota 0
  },
};
const dadosResumo = { municipios: municipiosResumo, frota: frotaResumo };

const quadrado = (x: number, y: number, l: number) => [
  [
    [x, y],
    [x + l, y],
    [x + l, y + l],
    [x, y + l],
    [x, y],
  ],
];

const fc: MunicipioFeature = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "3550308",
      properties: {},
      geometry: { type: "Polygon", coordinates: quadrado(-47, -24, 1) },
    },
    {
      type: "Feature",
      id: 3509502 as unknown as string,
      properties: {},
      geometry: {
        type: "MultiPolygon",
        coordinates: [quadrado(-48, -23, 0.5), quadrado(-45, -25, 0.5)],
      },
    },
    {
      type: "Feature",
      id: "3304557",
      properties: {},
      geometry: { type: "Polygon", coordinates: quadrado(-44, -23.5, 1) },
    },
    {
      type: "Feature",
      id: "4106902",
      properties: {},
      geometry: { type: "Polygon", coordinates: quadrado(-50, -26, 1) },
    },
  ],
};

describe("lerFoco", () => {
  it("lê município, estado e região", () => {
    expect(lerFoco("?municipio=3550308", municipios, ufs)).toEqual({
      tipo: "municipio",
      codigo: "3550308",
    });
    expect(lerFoco("?uf=sp", municipios, ufs)).toEqual({
      tipo: "uf",
      uf: "SP",
    });
    expect(lerFoco("?regiao=Nordeste", municipios, ufs)).toEqual({
      tipo: "regiao",
      slug: "nordeste",
    });
    expect(lerFoco("?regiao=centro-oeste", municipios, ufs)).toEqual({
      tipo: "regiao",
      slug: "centro-oeste",
    });
  });

  it("ignora valores inválidos", () => {
    expect(lerFoco("", municipios, ufs)).toBeNull();
    expect(lerFoco("?municipio=9999999", municipios, ufs)).toBeNull();
    expect(lerFoco("?municipio=abc", municipios, ufs)).toBeNull();
    expect(lerFoco("?uf=XX", municipios, ufs)).toBeNull();
    expect(lerFoco("?regiao=atlantida", municipios, ufs)).toBeNull();
  });

  it("é exclusivo: município > estado > região", () => {
    expect(
      lerFoco("?uf=RJ&regiao=sul&municipio=3550308", municipios, ufs),
    ).toEqual({ tipo: "municipio", codigo: "3550308" });
    expect(lerFoco("?regiao=sul&uf=RJ", municipios, ufs)).toEqual({
      tipo: "uf",
      uf: "RJ",
    });
    // Inválido não bloqueia o próximo.
    expect(lerFoco("?municipio=1&uf=RJ", municipios, ufs)).toEqual({
      tipo: "uf",
      uf: "RJ",
    });
  });
});

describe("escreverFoco", () => {
  it("grava um único parâmetro de foco e mantém os outros", () => {
    const base = "?tipo=motocicleta&uf=RJ&regiao=sul";
    expect(escreverFoco({ tipo: "municipio", codigo: "3550308" }, base)).toBe(
      "?tipo=motocicleta&municipio=3550308",
    );
    expect(escreverFoco({ tipo: "uf", uf: "SP" }, base)).toBe(
      "?tipo=motocicleta&uf=SP",
    );
    expect(escreverFoco({ tipo: "regiao", slug: "sul" }, "?uf=SP")).toBe(
      "?regiao=sul",
    );
    expect(escreverFoco(null, "?municipio=3550308&mes=2015-12")).toBe(
      "?mes=2015-12",
    );
    expect(escreverFoco(null, "")).toBe("");
  });

  it("ida e volta", () => {
    for (const f of [
      { tipo: "municipio", codigo: "3304557" },
      { tipo: "uf", uf: "PR" },
      { tipo: "regiao", slug: "sudeste" },
      null,
    ] as const) {
      expect(lerFoco(escreverFoco(f, "?metrica=x"), municipios, ufs)).toEqual(
        f,
      );
    }
  });

  it("convive com os filtros e o período do mapa", () => {
    const tipos = [{ coluna: "MOTOCICLETA", rotulo: "Motocicleta" }];
    let busca = escreverFoco({ tipo: "uf", uf: "SP" }, "");
    busca = escreverSelecao(
      {
        tipo: "MOTOCICLETA",
        metrica: "por1000",
        veiculo: null,
        dimensao: null,
      },
      busca,
    );
    busca = escreverPeriodo({ modo: "mes", mes: "2015-12" }, busca);
    expect(lerFoco(busca, municipios, ufs)).toEqual({ tipo: "uf", uf: "SP" });
    expect(lerSelecao(busca, tipos)).toMatchObject({
      tipo: "MOTOCICLETA",
      metrica: "por1000",
    });
    expect(lerPeriodo(busca, ["2015-12", "2026-10"])).toEqual({
      modo: "mes",
      mes: "2015-12",
    });
    // Trocar a seleção ou o período não tira o foco.
    expect(
      lerFoco(
        escreverPeriodo(lerPeriodo(busca, ["2015-12", "2026-10"]), busca),
        municipios,
        ufs,
      ),
    ).toEqual({ tipo: "uf", uf: "SP" });
    // Trocar o foco não tira os filtros.
    const outra = escreverFoco({ tipo: "regiao", slug: "sul" }, busca);
    expect(lerSelecao(outra, tipos).tipo).toBe("MOTOCICLETA");
    expect(new URLSearchParams(outra).get("mes")).toBe("2015-12");
    // Filtro de marca/modelo e dimensão também.
    const mm = escreverFoco(
      { tipo: "municipio", codigo: "3550308" },
      "?marca=volkswagen&modelo=gol&comparar=2013-12",
    );
    expect(lerSelecao(mm, tipos).veiculo).toEqual({
      marca: "volkswagen",
      modelo: "gol",
    });
    expect(lerFoco(mm, municipios, ufs)?.tipo).toBe("municipio");
  });
});

describe("caixas", () => {
  it("Polygon e MultiPolygon", () => {
    expect(caixaDasFeatures(fc, (c) => c === "3550308")).toEqual([
      -47, -24, -46, -23,
    ]);
    expect(caixaDasFeatures(fc, (c) => c === "3509502")).toEqual([
      -48, -25, -44.5, -22.5,
    ]);
    expect(caixaDasFeatures(fc, () => false)).toBeNull();
  });

  it("caixa do município, estado, região e Brasil", () => {
    expect(
      caixaDoFoco(fc, { tipo: "municipio", codigo: "3304557" }, municipios),
    ).toEqual([-44, -23.5, -43, -22.5]);
    expect(caixaDoFoco(fc, { tipo: "uf", uf: "SP" }, municipios)).toEqual([
      -48, -25, -44.5, -22.5,
    ]);
    expect(
      caixaDoFoco(fc, { tipo: "regiao", slug: "sudeste" }, municipios),
    ).toEqual([-48, -25, -43, -22.5]);
    expect(caixaDoFoco(fc, null, municipios)).toEqual([-50, -26, -43, -22.5]);
  });

  it("pertencimento e zoom máximo", () => {
    expect(
      pertenceAoFoco("4106902", { tipo: "regiao", slug: "sul" }, municipios),
    ).toBe(true);
    expect(
      pertenceAoFoco("3550308", { tipo: "regiao", slug: "sul" }, municipios),
    ).toBe(false);
    expect(
      pertenceAoFoco("3509502", { tipo: "uf", uf: "SP" }, municipios),
    ).toBe(true);
    expect(
      zoomMaximoDoFoco({ tipo: "municipio", codigo: "3550308" }),
    ).toBeLessThan(zoomMaximoDoFoco({ tipo: "uf", uf: "SP" }));
  });

  it("codigosDoFoco com índice por UF evita varrer todos os municípios", () => {
    const porUf = criarIndiceCodigosPorUf(municipios);
    expect(porUf.get("SP")?.sort()).toEqual(["3509502", "3550308"]);
    expect(
      codigosDoFoco({ tipo: "uf", uf: "SP" }, municipios, porUf).sort(),
    ).toEqual(["3509502", "3550308"]);
    expect(
      codigosDoFoco(
        { tipo: "regiao", slug: "sudeste" },
        municipios,
        porUf,
      ).sort(),
    ).toEqual(["3304557", "3509502", "3550308"]);
    expect(
      codigosDoFoco(
        { tipo: "municipio", codigo: "3550308" },
        municipios,
        porUf,
      ),
    ).toEqual(["3550308"]);
    // Sem índice: mesmo resultado (caminho legado).
    expect(codigosDoFoco({ tipo: "uf", uf: "SP" }, municipios).sort()).toEqual([
      "3509502",
      "3550308",
    ]);
  });
});

describe("interface", () => {
  it("mesmoFoco", () => {
    expect(mesmoFoco(null, null)).toBe(true);
    expect(mesmoFoco(null, { tipo: "uf", uf: "SP" })).toBe(false);
    expect(
      mesmoFoco({ tipo: "uf", uf: "SP" }, { tipo: "regiao", slug: "sul" }),
    ).toBe(false);
    expect(
      mesmoFoco(
        { tipo: "municipio", codigo: "1" },
        { tipo: "municipio", codigo: "1" },
      ),
    ).toBe(true);
  });

  it("textos do aviso", () => {
    expect(
      descreverFoco({ tipo: "municipio", codigo: "3550308" }, municipios, ufs),
    ).toEqual({
      rotulo: "São Paulo (SP)",
      pagina: "#/municipio/3550308-sao-paulo",
      abrir: "Abrir página",
    });
    expect(
      descreverFoco({ tipo: "uf", uf: "RJ" }, municipios, ufs).pagina,
    ).toBe("#/estado/RJ");
    expect(
      descreverFoco({ tipo: "regiao", slug: "sul" }, municipios, ufs),
    ).toMatchObject({ rotulo: "Região Sul", pagina: "#/regiao/sul" });
  });

  it("htmlAvisoFoco monta banner acessível em português", () => {
    const d = descreverFoco({ tipo: "uf", uf: "SP" }, municipios, ufs);
    const html = htmlAvisoFoco(d, "9.900.000 veículos");
    expect(html).toContain("São Paulo");
    expect(html).toContain("foco-mapa-resumo");
    expect(html).toContain(`aria-label="${ROTULO_VER_BRASIL_TODO}"`);
    expect(html).toContain("foco-brasil");
    expect(html).toContain("foco-fechar");
    expect(html).toContain('href="#/estado/SP"');
    expect(ROTULO_VER_BRASIL_TODO.toLowerCase()).toContain("brasil");
  });

  it("seletor de recorte", () => {
    const html = opcoesSeletor(ufs);
    expect(html).toContain('<option value="">Brasil todo</option>');
    expect(html).toContain('<option value="regiao:centro-oeste">');
    expect(html.indexOf("Paraná")).toBeLessThan(html.indexOf("Rio de Janeiro"));
    expect(valorSeletor({ tipo: "uf", uf: "SP" })).toBe("uf:SP");
    expect(valorSeletor({ tipo: "municipio", codigo: "3550308" })).toBe("");
    expect(focoDoSeletor("regiao:norte")).toEqual({
      tipo: "regiao",
      slug: "norte",
    });
    expect(focoDoSeletor("uf:SP")).toEqual({ tipo: "uf", uf: "SP" });
    expect(focoDoSeletor("")).toBeNull();
  });
});

describe("resumoFoco", () => {
  it("agrega UF (SP) com frota, população, porMil, municípios e % do Brasil", () => {
    const r = resumoFoco({ tipo: "uf", uf: "SP" }, dadosResumo);
    // SP: 9M + 900k + 0 (sem frota) = 9.900.000; pop 12M + 1,2M + 0; 3 municípios
    expect(r.veiculos).toBe(9_900_000);
    expect(r.populacao).toBe(13_200_000);
    expect(r.municipios).toBe(3);
    expect(r.porMil).toBeCloseTo((9_900_000 / 13_200_000) * 1000, 6);
    // Brasil: 9M+900k+4M+1,5M+2M = 17.400.000
    expect(r.pctBrasil).toBeCloseTo((9_900_000 / 17_400_000) * 100, 6);
  });

  it("DF tem 1 município (singular na formatação)", () => {
    const r = resumoFoco({ tipo: "uf", uf: "DF" }, dadosResumo);
    expect(r.municipios).toBe(1);
    expect(r.veiculos).toBe(2_000_000);
    expect(r.populacao).toBe(3_000_000);
    expect(r.porMil).toBeCloseTo((2_000_000 / 3_000_000) * 1000, 6);
    expect(formatarResumoFoco(r, { tipo: "uf", uf: "DF" })).toBe(
      "2.000.000 veículos · 667 por 1.000 hab. · 1 município (11,49% do Brasil)",
    );
  });

  it("agrega região (sudeste = SP + RJ)", () => {
    const r = resumoFoco({ tipo: "regiao", slug: "sudeste" }, dadosResumo);
    expect(r.veiculos).toBe(13_900_000);
    expect(r.populacao).toBe(19_900_000);
    expect(r.municipios).toBe(4); // SP×3 + RJ×1
    expect(r.porMil).toBeCloseTo((13_900_000 / 19_900_000) * 1000, 6);
    expect(r.pctBrasil).toBeCloseTo((13_900_000 / 17_400_000) * 100, 6);
  });

  it("município isolado", () => {
    const r = resumoFoco({ tipo: "municipio", codigo: "3550308" }, dadosResumo);
    expect(r.veiculos).toBe(9_000_000);
    expect(r.populacao).toBe(12_000_000);
    expect(r.municipios).toBe(1);
    expect(r.porMil).toBeCloseTo(750, 6);
    expect(r.pctBrasil).toBeCloseTo((9_000_000 / 17_400_000) * 100, 6);
  });

  it("população zero → porMil null; frota zero → veículos 0", () => {
    const r = resumoFoco({ tipo: "municipio", codigo: "9999999" }, dadosResumo);
    expect(r.veiculos).toBe(0);
    expect(r.populacao).toBe(0);
    expect(r.porMil).toBeNull();
    expect(r.municipios).toBe(1);
    expect(r.pctBrasil).toBe(0);
  });

  it("frota nacional zero → pctBrasil null", () => {
    const vazio: Frota = {
      mes: "2026-10",
      colunas: ["TOTAL"],
      municipios: {},
    };
    const r = resumoFoco(
      { tipo: "uf", uf: "SP" },
      { municipios: municipiosResumo, frota: vazio },
    );
    expect(r.veiculos).toBe(0);
    expect(r.pctBrasil).toBeNull();
  });
});

describe("formatarResumoFoco", () => {
  it("UF: veículos · porMil · N municípios (% do Brasil)", () => {
    const foco = { tipo: "uf" as const, uf: "SP" };
    const r = resumoFoco(foco, dadosResumo);
    expect(formatarResumoFoco(r, foco)).toBe(
      "9.900.000 veículos · 750 por 1.000 hab. · 3 municípios (56,90% do Brasil)",
    );
  });

  it("região: mesmo formato da UF", () => {
    const foco = { tipo: "regiao" as const, slug: "sul" };
    const r = resumoFoco(foco, dadosResumo);
    // Só Curitiba (PR)
    expect(formatarResumoFoco(r, foco)).toBe(
      "1.500.000 veículos · 789 por 1.000 hab. · 1 município (8,62% do Brasil)",
    );
  });

  it("município: só veículos e porMil (sem contagem nem %)", () => {
    const foco = { tipo: "municipio" as const, codigo: "3550308" };
    const r = resumoFoco(foco, dadosResumo);
    expect(formatarResumoFoco(r, foco)).toBe(
      "9.000.000 veículos · 750 por 1.000 hab.",
    );
  });

  it("omite porMil quando população <= 0", () => {
    const foco = { tipo: "municipio" as const, codigo: "9999999" };
    const r = resumoFoco(foco, dadosResumo);
    expect(formatarResumoFoco(r, foco)).toBe("0 veículos");
  });

  it("UF sem população omite porMil mas mantém municípios e %", () => {
    const mun: Municipios = {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 0 },
      "3509502": { nome: "Campinas", uf: "SP", populacao: 0 },
    };
    const frota: Frota = {
      mes: "2026-10",
      colunas: ["TOTAL"],
      municipios: { "3550308": [100], "3509502": [50] },
    };
    const foco = { tipo: "uf" as const, uf: "SP" };
    const r = resumoFoco(foco, { municipios: mun, frota });
    expect(r.porMil).toBeNull();
    expect(formatarResumoFoco(r, foco)).toBe(
      "150 veículos · 2 municípios (100,00% do Brasil)",
    );
  });
});
