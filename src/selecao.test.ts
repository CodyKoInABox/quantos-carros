import { describe, expect, it } from "vitest";
import {
  escreverSelecao,
  lerSelecao,
  ordenarTipos,
  porMilHabitantes,
  slugTipo,
  valoresDaSelecao,
} from "./selecao";
import { limitesParaValores } from "./escala";
import { formatarPorMil } from "./format";

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "CAMINHAO TRATOR", rotulo: "Caminhão-trator" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "BONDE", rotulo: "Bonde" },
];

describe("ordenarTipos", () => {
  it("coloca os tipos mais relevantes primeiro e mantém os demais no fim", () => {
    expect(ordenarTipos(tipos).map((t) => t.coluna)).toEqual([
      "TOTAL",
      "AUTOMOVEL",
      "MOTOCICLETA",
      "CAMINHAO TRATOR",
      "BONDE",
    ]);
  });
});

describe("URL da seleção", () => {
  it("gera slugs sem acento e sem espaços", () => {
    expect(slugTipo("CAMINHAO TRATOR")).toBe("caminhao-trator");
    expect(slugTipo("MICRO-ONIBUS")).toBe("micro-onibus");
  });

  it("lê tipo e métrica da query", () => {
    expect(
      lerSelecao("?tipo=caminhao-trator&metrica=por-1000-habitantes", tipos),
    ).toEqual({ tipo: "CAMINHAO TRATOR", metrica: "por1000" });
  });

  it("usa o padrão para valores ausentes ou desconhecidos", () => {
    expect(lerSelecao("", tipos)).toEqual({ tipo: "TOTAL", metrica: "total" });
    expect(lerSelecao("?tipo=nave&metrica=xyz", tipos)).toEqual({
      tipo: "TOTAL",
      metrica: "total",
    });
  });

  it("escreve a query omitindo os valores padrão", () => {
    expect(escreverSelecao({ tipo: "TOTAL", metrica: "total" })).toBe("");
    expect(escreverSelecao({ tipo: "MOTOCICLETA", metrica: "total" })).toBe(
      "?tipo=motocicleta",
    );
    expect(escreverSelecao({ tipo: "TOTAL", metrica: "por1000" })).toBe(
      "?metrica=por-1000-habitantes",
    );
  });

  it("mantém outros parâmetros", () => {
    expect(
      escreverSelecao({ tipo: "BONDE", metrica: "total" }, "?x=1&tipo=bonde"),
    ).toBe("?x=1&tipo=bonde");
  });

  it("ida e volta preserva a seleção", () => {
    for (const t of tipos) {
      for (const metrica of ["total", "por1000"] as const) {
        const s = { tipo: t.coluna, metrica };
        expect(lerSelecao(escreverSelecao(s), tipos)).toEqual(s);
      }
    }
  });
});

describe("por 1.000 habitantes", () => {
  it("calcula a taxa", () => {
    expect(porMilHabitantes(2967, 6857)).toBeCloseTo(432.7, 1);
  });

  it("devolve null sem população", () => {
    expect(porMilHabitantes(10, 0)).toBeNull();
    expect(porMilHabitantes(10, undefined)).toBeNull();
  });

  it("valoresDaSelecao divide pela população só no modo por habitante", () => {
    const valores = new Map([
      ["1", 100],
      ["2", 50],
      ["3", 7],
    ]);
    const municipios = {
      "1": { nome: "A", uf: "SP", populacao: 1000 },
      "2": { nome: "B", uf: "SP", populacao: 0 },
    };
    expect(valoresDaSelecao(valores, municipios, "total")).toBe(valores);
    expect([...valoresDaSelecao(valores, municipios, "por1000")]).toEqual([
      ["1", 100],
    ]);
  });

  it("formata com precisão adequada", () => {
    expect(formatarPorMil(0)).toBe("0");
    expect(formatarPorMil(0.0002)).toBe("< 0,001");
    expect(formatarPorMil(0.0234)).toBe("0,023");
    expect(formatarPorMil(12.34)).toBe("12,3");
    expect(formatarPorMil(1043.2)).toBe("1.043");
  });
});

describe("limitesParaValores", () => {
  it("usa quantis comuns quando há poucos zeros", () => {
    const valores = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(limitesParaValores(valores, 7)).toHaveLength(6);
  });

  it("separa o zero quando ele é comum", () => {
    const valores = [
      ...Array<number>(80).fill(0),
      ...Array.from({ length: 20 }, (_, i) => i + 1),
    ];
    const limites = limitesParaValores(valores, 7);
    expect(limites[0]).toBe(1);
    expect(limites.length).toBeGreaterThan(1);
    expect(limites.length).toBeLessThanOrEqual(6);
  });

  it("não quebra quando todos são zero", () => {
    expect(limitesParaValores([0, 0, 0], 7)).toEqual([]);
  });
});
