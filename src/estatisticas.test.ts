import { describe, expect, it } from "vitest";
import {
  agregar,
  mesmaUf,
  posicao,
  taxaPorMil,
  taxasPorMil,
} from "./estatisticas";
import { svgLocalizador } from "./localizador";
import type { MunicipioFeature } from "./dados";

describe("posicao", () => {
  const v = new Map([
    ["3500001", 10],
    ["3500002", 30],
    ["3500003", 30],
    ["3300001", 50],
  ]);

  it("ranqueia em ordem decrescente", () => {
    expect(posicao(v, "3300001")).toEqual({ posicao: 1, de: 4 });
    expect(posicao(v, "3500001")).toEqual({ posicao: 4, de: 4 });
  });

  it("dá a mesma posição a empates", () => {
    expect(posicao(v, "3500002")?.posicao).toBe(2);
    expect(posicao(v, "3500003")?.posicao).toBe(2);
  });

  it("restringe ao filtro (estado)", () => {
    expect(posicao(v, "3500001", mesmaUf("3500002"))).toEqual({
      posicao: 3,
      de: 3,
    });
  });

  it("devolve null para código desconhecido", () => {
    expect(posicao(v, "9999999")).toBeNull();
  });
});

describe("agregados", () => {
  const frota = {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL"],
    municipios: {
      "3500001": [100, 60],
      "3500002": [50, 40],
      "3300001": [300, 100],
    },
  };
  const municipios = {
    "3500001": { nome: "A", uf: "SP", populacao: 1000 },
    "3500002": { nome: "B", uf: "SP", populacao: 500 },
    "3300001": { nome: "C", uf: "RJ", populacao: 1500 },
  };

  it("soma veículos e população do Brasil", () => {
    const a = agregar(frota, municipios);
    expect(a[0]).toEqual({ veiculos: 450, populacao: 3000, municipios: 3 });
    expect(taxaPorMil(a[1]!)).toBeCloseTo((200 / 3000) * 1000);
  });

  it("soma só a UF", () => {
    const a = agregar(frota, municipios, mesmaUf("3500001"));
    expect(a[0]).toEqual({ veiculos: 150, populacao: 1500, municipios: 2 });
    expect(taxaPorMil(a[0]!)).toBeCloseTo(100);
  });

  it("taxaPorMil sem população é null", () => {
    expect(taxaPorMil({ veiculos: 1, populacao: 0 })).toBeNull();
  });

  it("taxasPorMil ignora municípios sem população", () => {
    const t = taxasPorMil(
      new Map([
        ["1", 100],
        ["2", 5],
      ]),
      { "1": { nome: "A", uf: "SP", populacao: 2000 } },
    );
    expect([...t]).toEqual([["1", 50]]);
  });
});

describe("svgLocalizador", () => {
  const quad = (x: number, id: string) => ({
    type: "Feature" as const,
    id,
    properties: {},
    geometry: {
      type: "Polygon" as const,
      coordinates: [
        [
          [x, 0],
          [x + 1, 0],
          [x + 1, 1],
          [x, 1],
          [x, 0],
        ],
      ],
    },
  });
  const fc = {
    type: "FeatureCollection",
    features: [quad(0, "3500001"), quad(1, "3500002"), quad(5, "3300001")],
  } as unknown as MunicipioFeature;

  it("desenha a UF e destaca o município", () => {
    const svg = svgLocalizador(fc, "3500002");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg.match(/<path/g)).toHaveLength(2);
    expect(svg).toContain(`class="loc-alvo"`);
  });

  it("vazio para UF sem geometria", () => {
    expect(svgLocalizador(fc, "5300108")).toBe("");
  });
});
