import { describe, expect, it } from "vitest";
import {
  ARIA_PAUSAR,
  ARIA_REPRODUZIR,
  PERIODO_ATUAL,
  TIPOS_LINHA_TEMPO,
  crescimento,
  decodificarTipo,
  escreverPeriodo,
  lerPeriodo,
  mesPorExtenso,
  mesmoPeriodo,
  passosAnimacao,
  rotuloAriaPlay,
  textoAriaValorPeriodo,
  valoresNoRecorte,
} from "./linha-tempo";

const MESES = [
  "2013-12",
  "2014-12",
  "2015-12",
  "2016-12",
  "2017-12",
  "2018-12",
  "2019-12",
  "2020-12",
  "2021-12",
  "2022-12",
  "2023-12",
  "2024-12",
  "2025-11",
  "2025-12",
  "2026-01",
  "2026-02",
  "2026-03",
  "2026-04",
  "2026-05",
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
];

describe("lerPeriodo", () => {
  it("sem parâmetros, mostra o mapa atual", () => {
    expect(lerPeriodo("", MESES)).toEqual(PERIODO_ATUAL);
    expect(lerPeriodo("?tipo=automovel", MESES)).toEqual(PERIODO_ATUAL);
  });

  it("lê ?mes= e ?comparar=", () => {
    expect(lerPeriodo("?mes=2015-12", MESES)).toEqual({
      modo: "mes",
      mes: "2015-12",
    });
    expect(lerPeriodo("?comparar=2013-12", MESES)).toEqual({
      modo: "crescimento",
      de: "2013-12",
    });
  });

  it("ignora meses fora da série ou mal formados; o último mês é o atual", () => {
    expect(lerPeriodo("?mes=2012-12", MESES)).toEqual(PERIODO_ATUAL);
    expect(lerPeriodo("?mes=abc", MESES)).toEqual(PERIODO_ATUAL);
    expect(lerPeriodo("?mes=2026-10", MESES)).toEqual(PERIODO_ATUAL);
    expect(lerPeriodo("?comparar=2026-10", MESES)).toEqual(PERIODO_ATUAL);
  });

  it("?comparar tem prioridade sobre ?mes", () => {
    expect(lerPeriodo("?mes=2015-12&comparar=2013-12", MESES)).toEqual({
      modo: "crescimento",
      de: "2013-12",
    });
  });
});

describe("escreverPeriodo", () => {
  it("grava o período e mantém os outros parâmetros", () => {
    expect(
      escreverPeriodo({ modo: "mes", mes: "2015-12" }, "?tipo=automovel"),
    ).toBe("?tipo=automovel&mes=2015-12");
    expect(
      escreverPeriodo({ modo: "crescimento", de: "2013-12" }, "?mes=2015-12"),
    ).toBe("?comparar=2013-12");
  });

  it("remove os parâmetros no período atual", () => {
    expect(escreverPeriodo(PERIODO_ATUAL, "?mes=2015-12&tipo=onibus")).toBe(
      "?tipo=onibus",
    );
    expect(escreverPeriodo(PERIODO_ATUAL, "?comparar=2013-12")).toBe("");
  });

  it("ida e volta pela URL", () => {
    for (const p of [
      { modo: "mes", mes: "2020-12" } as const,
      { modo: "crescimento", de: "2013-12" } as const,
      PERIODO_ATUAL,
    ]) {
      expect(mesmoPeriodo(lerPeriodo(escreverPeriodo(p), MESES), p)).toBe(true);
    }
  });
});

describe("camadas históricas", () => {
  const arq = {
    meses: MESES,
    municipios: [5101837, 3550308, 1],
    codificacao: "diferencas",
    v: [
      [...Array<null>(12).fill(null), 198, 41, ...Array<number>(10).fill(10)],
      [100, 50, ...Array<number>(21).fill(0), 50],
      [0, 0, ...Array<number>(22).fill(0)],
    ],
  };

  it("decodifica as séries por código", () => {
    const s = decodificarTipo(arq);
    expect(s.get("3550308")![0]).toBe(100);
    expect(s.get("3550308")![1]).toBe(150);
    expect(s.get("3550308")![23]).toBe(200);
    expect(s.get("5101837")![11]).toBeNull();
    expect(s.get("5101837")![12]).toBe(198);
  });

  it("valoresNoRecorte deixa de fora quem não tem dados", () => {
    const s = decodificarTipo(arq);
    const v = valoresNoRecorte(s, 0);
    expect(v.has("5101837")).toBe(false);
    expect(v.get("3550308")).toBe(100);
    expect(valoresNoRecorte(s, 12).get("5101837")).toBe(198);
  });

  it("crescimento em % entre dois recortes", () => {
    const s = decodificarTipo(arq);
    const g = crescimento(s, 0, 23);
    expect(g.get("3550308")).toBeCloseTo(100);
    // Boa Esperança do Norte não existia em 2013; município com zero no início fica de fora.
    expect(g.has("5101837")).toBe(false);
    expect(g.has("1")).toBe(false);
  });

  it("crescimento pode ser negativo", () => {
    const g = crescimento(new Map([["a", [200, 150]]]), 0, 1);
    expect(g.get("a")).toBeCloseTo(-25);
  });
});

describe("passosAnimacao", () => {
  it("dezembros e o recorte mais recente", () => {
    const passos = passosAnimacao(MESES);
    expect(passos).toHaveLength(14);
    expect(passos[0]).toBe("2013-12");
    expect(passos[12]).toBe("2025-12");
    expect(passos[13]).toBe("2026-10");
  });

  it("tipos disponíveis", () => {
    expect(Object.values(TIPOS_LINHA_TEMPO)).toEqual([
      "total",
      "automovel",
      "motocicleta",
      "caminhao",
      "onibus",
    ]);
  });
});

describe("acessibilidade da linha do tempo (reexport)", () => {
  it("expõe mês por extenso e rótulos ARIA em português", () => {
    expect(mesPorExtenso("2026-10")).toBe("Outubro de 2026");
    expect(textoAriaValorPeriodo({ modo: "mes", mes: "2026-10" }, MESES)).toBe(
      "Outubro de 2026",
    );
    expect(rotuloAriaPlay(false)).toBe(ARIA_REPRODUZIR);
    expect(rotuloAriaPlay(true)).toBe(ARIA_PAUSAR);
  });
});
