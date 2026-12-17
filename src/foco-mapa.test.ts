import { describe, expect, it } from "vitest";

import type { MunicipioFeature, Municipios } from "./dados";
import {
  caixaDasFeatures,
  caixaDoFoco,
  descreverFoco,
  escreverFoco,
  focoDoSeletor,
  lerFoco,
  mesmoFoco,
  opcoesSeletor,
  pertenceAoFoco,
  valorSeletor,
  zoomMaximoDoFoco,
} from "./foco-mapa";
import { escreverSelecao, lerSelecao } from "./selecao";
import { escreverPeriodo, lerPeriodo } from "./linha-tempo";

const municipios: Municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 1 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1 },
};
const ufs = { SP: "São Paulo", RJ: "Rio de Janeiro", PR: "Paraná" };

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
