/**
 * Formatação de participações percentuais nos cartões de ranking
 * (piso < 0,1% / < 0,01%; zero real; variações com sinal intactas).
 */
import { describe, expect, it } from "vitest";
import {
  formatarValorLinha,
  formatarValorLinhaEstado,
  formatarValorLinhaMM,
} from "./cartao-ranking-dados";
import { ESTADO_PADRAO as ESTADO_ESTADOS } from "./ranking-estados";
import { ESTADO_PADRAO as ESTADO_MUNICIPIOS } from "./ranking-municipios";

describe("formatarValorLinha (municípios) — participações minúsculas", () => {
  const estadoPct = { ...ESTADO_MUNICIPIOS, indicador: "motos-pct" as const };
  const estadoVar = {
    ...ESTADO_MUNICIPIOS,
    indicador: "crescimento" as const,
  };

  it("2 casas: zero real, limiar < 0,01% e valores normais", () => {
    expect(formatarValorLinha(0, estadoPct, [])).toBe("0,00%");
    expect(formatarValorLinha(-0, estadoPct, [])).toBe("0,00%");
    expect(formatarValorLinha(0.004, estadoPct, [])).toBe("< 0,01%");
    expect(formatarValorLinha(0.01, estadoPct, [])).toBe("0,01%");
    expect(formatarValorLinha(12.34, estadoPct, [])).toBe("12,34%");
  });

  it("não duplica % e preserva variação com sinal", () => {
    expect(formatarValorLinha(0.004, estadoPct, [])).not.toContain("%%");
    expect(formatarValorLinha(0.05, estadoVar, [])).toMatch(/^\+/);
    expect(formatarValorLinha(0.05, estadoVar, [])).not.toBe("< 0,1%");
    expect(formatarValorLinha(-1.4, estadoVar, [])).toMatch(/^[−-]/);
  });
});

describe("formatarValorLinhaEstado — participações minúsculas", () => {
  const estadoPct = { ...ESTADO_ESTADOS, indicador: "motos-pct" as const };
  const estadoVar = { ...ESTADO_ESTADOS, indicador: "crescimento" as const };

  it("2 casas: zero real, limiar < 0,01% e valores normais", () => {
    expect(formatarValorLinhaEstado(0, estadoPct, [])).toBe("0,00%");
    expect(formatarValorLinhaEstado(0.004, estadoPct, [])).toBe("< 0,01%");
    expect(formatarValorLinhaEstado(0.04, estadoPct, [])).toBe("0,04%");
    expect(formatarValorLinhaEstado(12.34, estadoPct, [])).toBe("12,34%");
  });

  it("variação com sinal não usa o piso de participação", () => {
    expect(formatarValorLinhaEstado(0.05, estadoVar, [])).toMatch(/^\+/);
    expect(formatarValorLinhaEstado(0.05, estadoVar, [])).not.toBe("< 0,1%");
  });
});

describe("formatarValorLinhaMM — % importados minúsculos", () => {
  it("1 casa: zero real, limiar < 0,1% e valores normais (fração 0–1)", () => {
    expect(formatarValorLinhaMM({ ordenarPor: "importados" }, 0)).toBe("0,0%");
    expect(formatarValorLinhaMM({ ordenarPor: "importados" }, 0.00004)).toBe(
      "< 0,1%",
    );
    expect(formatarValorLinhaMM({ ordenarPor: "importados" }, 0.001)).toBe(
      "0,1%",
    );
    expect(formatarValorLinhaMM({ ordenarPor: "importados" }, 0.1234)).toBe(
      "12,3%",
    );
  });

  it("não duplica %", () => {
    expect(
      formatarValorLinhaMM({ ordenarPor: "importados" }, 0.00004),
    ).not.toContain("%%");
  });
});
