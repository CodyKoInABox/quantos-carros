import { describe, expect, it } from "vitest";
import {
  ARIA_SLIDER,
  PERIODO_ATUAL,
  TIPOS_LINHA_TEMPO,
  atributosAriaSlider,
  escreverPeriodo,
  intervaloAnimacaoMs,
  lerPeriodo,
  mesPorExtenso,
  mesmoPeriodo,
  passosAnimacao,
  textoAriaValorPeriodo,
} from "./periodo-mapa";
import { crescimento, decodificarTipo, valoresNoRecorte } from "./linha-tempo";
import { mesCurto } from "./mes-formato";
import { mesCurto as mesCurtoHistorico } from "./historico";

describe("periodo-mapa", () => {
  const meses = ["2013-12", "2024-12", "2026-10"];

  it("lê e escreve ?mes= / ?comparar=", () => {
    expect(lerPeriodo("?mes=2024-12", meses)).toEqual({
      modo: "mes",
      mes: "2024-12",
    });
    expect(lerPeriodo("?comparar=2013-12", meses)).toEqual({
      modo: "crescimento",
      de: "2013-12",
    });
    expect(lerPeriodo("?mes=2026-10", meses)).toEqual(PERIODO_ATUAL);
    expect(escreverPeriodo({ modo: "mes", mes: "2024-12" })).toBe(
      "?mes=2024-12",
    );
  });

  it("mesmoPeriodo e passosAnimacao", () => {
    expect(mesmoPeriodo(PERIODO_ATUAL, { modo: "atual" })).toBe(true);
    expect(
      mesmoPeriodo(
        { modo: "mes", mes: "2024-12" },
        { modo: "mes", mes: "2024-12" },
      ),
    ).toBe(true);
    expect(passosAnimacao(meses)).toEqual(["2013-12", "2024-12", "2026-10"]);
    expect(TIPOS_LINHA_TEMPO.TOTAL).toBe("total");
  });

  it("ARIA do mês e ritmo confortável da animação", () => {
    expect(mesPorExtenso("2026-10")).toBe("Outubro de 2026");
    expect(textoAriaValorPeriodo({ modo: "mes", mes: "2026-10" }, meses)).toBe(
      "Outubro de 2026",
    );
    expect(atributosAriaSlider(PERIODO_ATUAL, meses)["aria-label"]).toBe(
      ARIA_SLIDER,
    );
    expect(atributosAriaSlider(PERIODO_ATUAL, meses)["aria-valuetext"]).toBe(
      "Outubro de 2026",
    );
    expect(intervaloAnimacaoMs(true)).toBeGreaterThan(
      intervaloAnimacaoMs(false),
    );
  });
});

describe("mes-formato", () => {
  it("formata competência curta e coincide com historico", () => {
    expect(mesCurto("2026-10")).toBe("out/2026");
    expect(mesCurto("2026-10")).toBe(mesCurtoHistorico("2026-10"));
    expect(mesCurto("lixo")).toBe("lixo");
  });
});

describe("linha-tempo (séries) continua disponível", () => {
  it("decodifica, recorta e calcula crescimento", () => {
    const series = decodificarTipo({
      meses: ["a", "b"],
      municipios: [1, 2],
      codificacao: "diff",
      v: [
        [10, 5],
        [null, 3],
      ],
    });
    expect(series.get("1")).toEqual([10, 15]);
    expect(valoresNoRecorte(series, 0).get("1")).toBe(10);
    expect(crescimento(series, 0, 1).get("1")).toBeCloseTo(50);
  });
});
