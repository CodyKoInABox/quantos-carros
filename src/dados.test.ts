import { describe, expect, it } from "vitest";
import { valoresPorCodigo } from "./dados";
import type { TopoMunicipios } from "./dados";
import { divisasEstaduais, municipiosGeoJSON } from "./dados-geo";

// Dois quadrados vizinhos: 1100015 (RO) e 1200013 (AC), compartilhando o arco 1.
const topo = {
  type: "Topology",
  arcs: [
    [
      [0, 0],
      [0, 10],
      [10, 10],
      [10, 0],
      [0, 0],
    ],
    [
      [10, 0],
      [10, 10],
    ],
    [
      [10, 0],
      [20, 0],
      [20, 10],
      [10, 10],
    ],
  ],
  objects: {
    municipios: {
      type: "GeometryCollection",
      geometries: [
        { type: "Polygon", id: "1100015", arcs: [[0, 1]] },
        { type: "Polygon", id: "1200013", arcs: [[2, -2]] },
      ],
    },
  },
} as unknown as TopoMunicipios;

describe("municipiosGeoJSON", () => {
  it("usa o código IBGE como id da feature", () => {
    const fc = municipiosGeoJSON(topo);
    expect(fc.features.map((f) => f.id)).toEqual(["1100015", "1200013"]);
  });
});

describe("divisasEstaduais", () => {
  it("mantém só o arco entre UFs diferentes", () => {
    const m = divisasEstaduais(topo);
    expect(m.type).toBe("MultiLineString");
    expect(m.coordinates).toHaveLength(1);
    expect(m.coordinates[0]).toEqual([
      [10, 0],
      [10, 10],
    ]);
  });
});

describe("valoresPorCodigo", () => {
  const frota = {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL"],
    municipios: { "1100015": [100, 60], "1200013": [50, 20] },
  };

  it("extrai a coluna pedida", () => {
    expect([...valoresPorCodigo(frota, "TOTAL")]).toEqual([
      ["1100015", 100],
      ["1200013", 50],
    ]);
    expect(valoresPorCodigo(frota, "AUTOMOVEL").get("1100015")).toBe(60);
  });

  it("falha para coluna inexistente", () => {
    expect(() => valoresPorCodigo(frota, "BONDE")).toThrow(
      /Coluna inexistente/,
    );
  });
});
