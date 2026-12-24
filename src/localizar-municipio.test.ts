import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Position } from "geojson";

import type { MunicipioFeature, TopoMunicipios } from "./dados";
import { municipiosGeoJSON } from "./dados-geo";
import {
  localizarMunicipio,
  pontoNoAnel,
  pontoNoPoligono,
} from "./localizar-municipio";

describe("mapa-mobile-ux-moderno.css (localizar-municipio)", () => {
  it("é importado pelo módulo e não por main/style", () => {
    const modulo = readFileSync(
      new URL("./localizar-municipio.ts", import.meta.url),
      "utf8",
    );
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(modulo).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(main).not.toContain("mapa-mobile-ux-moderno");
    expect(style).not.toContain("mapa-mobile-ux-moderno");
  });
});

const quadrado = (x: number, y: number, l: number): Position[][] => [
  [
    [x, y],
    [x + l, y],
    [x + l, y + l],
    [x, y + l],
    [x, y],
  ],
];

/** Quadrado com buraco, em coordenadas dentro da caixa do Brasil. */
const comBuraco = (): Position[][] => [
  [
    [-50, -10],
    [-40, -10],
    [-40, 0],
    [-50, 0],
    [-50, -10],
  ],
  [
    [-47, -7],
    [-43, -7],
    [-43, -3],
    [-47, -3],
    [-47, -7],
  ],
];

const fcSintetica: MunicipioFeature = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "pol-1",
      properties: {},
      geometry: { type: "Polygon", coordinates: quadrado(-47, -24, 1) },
    },
    {
      type: "Feature",
      id: "pol-buraco",
      properties: {},
      geometry: { type: "Polygon", coordinates: comBuraco() },
    },
    {
      type: "Feature",
      id: "multi-ilhas",
      properties: {},
      geometry: {
        type: "MultiPolygon",
        coordinates: [quadrado(-48, -23, 0.5), quadrado(-45, -25, 0.5)],
      },
    },
  ],
};

describe("pontoNoAnel / pontoNoPoligono", () => {
  it("detecta dentro e fora de um Polygon simples", () => {
    const aneis = quadrado(-47, -24, 1);
    expect(pontoNoPoligono(-46.5, -23.5, aneis)).toBe(true);
    expect(pontoNoPoligono(-48, -23.5, aneis)).toBe(false);
    expect(pontoNoAnel(-46.5, -23.5, aneis[0]!)).toBe(true);
  });

  it("trata buraco (interior ring) como fora", () => {
    const aneis = comBuraco();
    expect(pontoNoPoligono(-49, -9, aneis)).toBe(true);
    expect(pontoNoPoligono(-45, -5, aneis)).toBe(false);
    expect(pontoNoPoligono(-39, -5, aneis)).toBe(false);
  });
});

describe("localizarMunicipio (sintético)", () => {
  it("acha Polygon e MultiPolygon (ilha)", () => {
    expect(localizarMunicipio(-46.5, -23.5, fcSintetica)).toBe("pol-1");
    expect(localizarMunicipio(-47.75, -22.75, fcSintetica)).toBe("multi-ilhas");
    expect(localizarMunicipio(-44.75, -24.75, fcSintetica)).toBe("multi-ilhas");
  });

  it("respeita buraco e ponto fora de qualquer feature", () => {
    expect(localizarMunicipio(-45, -5, fcSintetica)).toBe(null);
    expect(localizarMunicipio(-49, -9, fcSintetica)).toBe("pol-buraco");
    expect(localizarMunicipio(-50, -20, fcSintetica)).toBe(null);
  });

  it("rejeita coordenadas fora do Brasil (Lisboa, Nova York, oceano)", () => {
    expect(localizarMunicipio(-9.1393, 38.7223, fcSintetica)).toBe(null); // Lisboa
    expect(localizarMunicipio(-74.006, 40.7128, fcSintetica)).toBe(null); // NY
    expect(localizarMunicipio(-30, 0, fcSintetica)).toBe(null); // Atlântico
  });

  it("usa o filtro de bbox (ponto perto mas fora do polígono)", () => {
    // Longe do bbox de pol-1 (−47..−46, −24..−23).
    expect(localizarMunicipio(-40, -20, fcSintetica)).toBe(null);
  });
});

describe("localizarMunicipio (malha real IBGE)", () => {
  const topo = JSON.parse(
    readFileSync(
      new URL("../public/data/municipios.topo.json", import.meta.url),
      "utf8",
    ),
  ) as TopoMunicipios;
  const municipios = municipiosGeoJSON(topo);

  it("carrega a malha com milhares de municípios", () => {
    expect(municipios.features.length).toBeGreaterThan(5000);
  });

  it.each([
    ["São Paulo", -46.6333, -23.5505, "3550308"],
    ["Brasília", -47.8825, -15.7942, "5300108"],
    ["Florianópolis", -48.548, -27.5954, "4205407"],
    ["Manaus", -60.0217, -3.119, "1302603"],
  ] as const)("localiza %s (%f, %f) → %s", (_nome, lng, lat, codigo) => {
    expect(localizarMunicipio(lng, lat, municipios)).toBe(codigo);
  });

  it("devolve null para Lisboa e Nova York na malha real", () => {
    expect(localizarMunicipio(-9.1393, 38.7223, municipios)).toBe(null);
    expect(localizarMunicipio(-74.006, 40.7128, municipios)).toBe(null);
  });
});
