import { describe, expect, it } from "vitest";
import { camadaDoTipo, tituloDaLegenda, valoresPorPosicao } from "./camada";

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
];

describe("camada", () => {
  it("nomeia tipos", () => {
    const t = camadaDoTipo(tipos, "TOTAL", new Map());
    expect([t.nome, t.titulo]).toEqual([
      "Veículos (total)",
      "Total de veículos",
    ]);
    expect(camadaDoTipo(tipos, "AUTOMOVEL", new Map()).nome).toBe("Automóvel");
  });

  it("monta o título da legenda por métrica", () => {
    const c = {
      nome: "Chevrolet Onix",
      titulo: "Chevrolet Onix",
      base: new Map(),
      pagina: null,
    };
    expect(tituloDaLegenda(c, "total")).toBe("Chevrolet Onix");
    expect(tituloDaLegenda(c, "por1000")).toBe(
      "Chevrolet Onix por 1.000 habitantes",
    );
    expect(tituloDaLegenda(c, "participacao")).toBe(
      "Chevrolet Onix: % da frota",
    );
  });

  it("preenche com zero os municípios sem o veículo", () => {
    const v = valoresPorPosicao(
      { codigos: ["1", "2", "3"] },
      new Map([[1, 7]]),
    );
    expect([...v]).toEqual([
      ["1", 0],
      ["2", 7],
      ["3", 0],
    ]);
  });
});
