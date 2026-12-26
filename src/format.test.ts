import { describe, expect, it } from "vitest";
import {
  FORMAT_VAZIO,
  formatarCompacto,
  formatarContagem,
  notaVeiculosSemMunicipioMapa,
  formatarData,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPct,
  formatarPercentual,
  formatarPorMil,
  formatarVariacaoPct,
  numeroFinito,
  porHabitante,
} from "./format";

const semNbsp = (s: string) => s.replace(/\u00a0/g, " ");

/** Entradas que nenhum formatador numérico deve renderizar como NaN/∞/-0. */
const NAO_FINITOS: Array<number | null | undefined> = [
  NaN,
  Infinity,
  -Infinity,
  null,
  undefined,
];

describe("numeroFinito", () => {
  it("preserva finitos e normaliza -0", () => {
    expect(numeroFinito(0)).toBe(0);
    expect(numeroFinito(-0)).toBe(0);
    expect(Object.is(numeroFinito(-0), -0)).toBe(false);
    expect(numeroFinito(42.5)).toBe(42.5);
    expect(numeroFinito(-1)).toBe(-1);
  });

  it("rejeita nulos e não-finitos", () => {
    for (const v of NAO_FINITOS) {
      expect(numeroFinito(v)).toBeNull();
    }
  });
});

describe("formatarInteiro", () => {
  it("usa ponto como separador de milhar", () => {
    expect(formatarInteiro(1234567)).toBe("1.234.567");
    expect(formatarInteiro(10187619)).toBe("10.187.619");
  });

  it("mantém números pequenos sem separador", () => {
    expect(formatarInteiro(729)).toBe("729");
  });

  it("formata zero e -0 sem hífen", () => {
    expect(formatarInteiro(0)).toBe("0");
    expect(formatarInteiro(-0)).toBe("0");
  });

  it("arredonda para inteiro", () => {
    expect(formatarInteiro(12.4)).toBe("12");
    expect(formatarInteiro(12.5)).toBe("13");
  });

  it("números grandes em pt-BR", () => {
    expect(formatarInteiro(1_234_567_890)).toBe("1.234.567.890");
  });

  it("não retorna NaN, Infinity nem -0 para entradas inválidas", () => {
    for (const v of NAO_FINITOS) {
      const s = formatarInteiro(v);
      expect(s).toBe(FORMAT_VAZIO);
      expect(s).not.toMatch(/NaN|Infinity|-0|∞/i);
    }
  });
});

describe("formatarDecimal", () => {
  it("usa vírgula e duas casas", () => {
    expect(formatarDecimal(0.4321)).toBe("0,43");
    expect(formatarDecimal(0.5)).toBe("0,50");
    expect(formatarDecimal(12.345)).toBe("12,35");
  });

  it("normaliza -0 e rejeita não-finitos", () => {
    expect(formatarDecimal(-0)).toBe("0,00");
    for (const v of NAO_FINITOS) {
      expect(formatarDecimal(v)).toBe(FORMAT_VAZIO);
    }
  });
});

describe("formatarCompacto", () => {
  it("compacta milhares e preserva pequenos", () => {
    expect(semNbsp(formatarCompacto(12345))).toBe("12,3 mil");
    expect(formatarCompacto(729)).toBe("729");
    expect(formatarCompacto(0)).toBe("0");
    expect(formatarCompacto(-0)).toBe("0");
  });

  it("rejeita não-finitos", () => {
    for (const v of NAO_FINITOS) {
      expect(formatarCompacto(v)).toBe(FORMAT_VAZIO);
    }
  });
});

describe("formatarPorMil", () => {
  it("escalas: <0,001 · até 3 casas · 1 casa · inteiro", () => {
    expect(formatarPorMil(0)).toBe("0");
    expect(formatarPorMil(-0)).toBe("0");
    expect(formatarPorMil(0.0002)).toBe("< 0,001");
    expect(formatarPorMil(0.0234)).toBe("0,023");
    expect(formatarPorMil(12.34)).toBe("12,3");
    expect(formatarPorMil(1043.2)).toBe("1.043");
  });

  it("rejeita não-finitos", () => {
    for (const v of NAO_FINITOS) {
      expect(formatarPorMil(v)).toBe(FORMAT_VAZIO);
    }
  });
});

describe("formatarPct / formatarPercentual (participação)", () => {
  it("1 casa: zero real, limiar < 0,1% e valores normais", () => {
    expect(formatarPct(0, 1)).toBe("0,0%");
    expect(formatarPct(-0, 1)).toBe("0,0%");
    expect(formatarPercentual(0)).toBe("0,0%");

    expect(formatarPct(0.004, 1)).toBe("< 0,1%");
    expect(formatarPct(0.04, 1)).toBe("< 0,1%");
    expect(formatarPercentual(0.04)).toBe("< 0,1%");

    expect(formatarPct(0.1, 1)).toBe("0,1%");
    expect(formatarPct(12.34, 1)).toBe("12,3%");
    expect(formatarPercentual(12.34)).toBe("12,3%");
    expect(formatarPercentual(-1.44)).toBe("-1,4%");
  });

  it("2 casas: zero real, limiar < 0,01% e valores normais", () => {
    expect(formatarPct(0, 2)).toBe("0,00%");
    expect(formatarPct(-0, 2)).toBe("0,00%");

    expect(formatarPct(0.004, 2)).toBe("< 0,01%");
    expect(formatarPct(0.04, 2)).toBe("0,04%");
    expect(formatarPct(0.01, 2)).toBe("0,01%");
    expect(formatarPct(12.34, 2)).toBe("12,34%");
  });

  it("não duplica % e rejeita não-finitos", () => {
    expect(formatarPct(0.004, 1)).toBe("< 0,1%");
    expect(formatarPct(0.004, 1)).not.toContain("%%");
    expect(formatarPct(0.004, 2)).toBe("< 0,01%");
    expect(formatarPct(0.004, 2)).not.toContain("%%");
    for (const v of NAO_FINITOS) {
      expect(formatarPct(v, 1)).toBe(FORMAT_VAZIO);
      expect(formatarPercentual(v)).toBe(FORMAT_VAZIO);
    }
  });
});

describe("formatarVariacaoPct", () => {
  it("sinal tipográfico e duas casas (sem limiar de participação)", () => {
    expect(formatarVariacaoPct(12.345)).toBe("+12,35%");
    expect(formatarVariacaoPct(2.3)).toBe("+2,30%");
    expect(formatarVariacaoPct(-1.4)).toBe("−1,40%");
    expect(formatarVariacaoPct(-4)).toBe("−4,00%");
    expect(formatarVariacaoPct(0)).toBe("0,00%");
    expect(formatarVariacaoPct(-0)).toBe("0,00%");
    // Variações minúsculas positivas continuam com sinal + casas (não "< 0,01%").
    expect(formatarVariacaoPct(0.004)).toBe("+0,00%");
  });

  it("fallback limpo para nulos e divisão por zero / não-finitos", () => {
    expect(formatarVariacaoPct(null)).toBe(FORMAT_VAZIO);
    expect(formatarVariacaoPct(undefined)).toBe(FORMAT_VAZIO);
    expect(formatarVariacaoPct(NaN)).toBe(FORMAT_VAZIO);
    expect(formatarVariacaoPct(Infinity)).toBe(FORMAT_VAZIO);
    expect(formatarVariacaoPct(-Infinity)).toBe(FORMAT_VAZIO);
    // 1/0 → Infinity no JS; o helper não vaza isso na UI.
    expect(formatarVariacaoPct(1 / 0)).toBe(FORMAT_VAZIO);
  });
});

describe("formatarContagem (pluralização pt-BR)", () => {
  it("singular e plural de veículo", () => {
    expect(formatarContagem(1, "veículo", "veículos")).toBe("1 veículo");
    expect(formatarContagem(2, "veículo", "veículos")).toBe("2 veículos");
    expect(formatarContagem(0, "veículo", "veículos")).toBe("0 veículos");
  });

  it("municípios com milhar pt-BR", () => {
    expect(formatarContagem(1, "município", "municípios")).toBe("1 município");
    expect(formatarContagem(5_570, "município", "municípios")).toBe(
      "5.570 municípios",
    );
  });

  it("rejeita não-finitos e -0 vira zero no plural", () => {
    expect(formatarContagem(-0, "cidade", "cidades")).toBe("0 cidades");
    for (const v of NAO_FINITOS) {
      expect(formatarContagem(v, "cidade", "cidades")).toBe(FORMAT_VAZIO);
    }
  });
});

describe("notaVeiculosSemMunicipioMapa (concordância do rodapé)", () => {
  it("usa singular com 1 veículo e plural com 4", () => {
    expect(notaVeiculosSemMunicipioMapa(1)).toBe(
      " 1 veículo sem município informado não aparece no mapa.",
    );
    expect(notaVeiculosSemMunicipioMapa(4)).toBe(
      " 4 veículos sem município informado não aparecem no mapa.",
    );
  });

  it("omite a nota quando a contagem é zero ou inválida", () => {
    expect(notaVeiculosSemMunicipioMapa(0)).toBe("");
    expect(notaVeiculosSemMunicipioMapa(-1)).toBe("");
    for (const v of NAO_FINITOS) {
      expect(notaVeiculosSemMunicipioMapa(v)).toBe("");
    }
  });
});

describe("formatarMes / formatarData", () => {
  it("mês de referência em português", () => {
    expect(formatarMes("2026-10")).toBe("outubro de 2026");
    expect(formatarMes("2024-03")).toBe("março de 2024");
    expect(formatarMes("2026-01")).toBe("janeiro de 2026");
    expect(formatarMes("2026-12")).toBe("dezembro de 2026");
    expect(() => formatarMes("2026-13")).toThrow(/inválido/);
    expect(() => formatarMes("lixo")).toThrow(/inválido/);
  });

  it("data no horário de Brasília", () => {
    expect(formatarData("2026-11-23T15:22:00+00:00")).toBe("23/11/2026");
    expect(formatarData("2026-11-24T01:00:00+00:00")).toBe("23/11/2026");
    expect(() => formatarData("não-é-data")).toThrow(/inválida/);
  });
});

describe("porHabitante", () => {
  it("calcula razão e evita divisão por zero / inválidos", () => {
    expect(porHabitante(2967, 6857)).toBeCloseTo(0.4327, 4);
    expect(porHabitante(10, 0)).toBeNull();
    expect(porHabitante(10, undefined)).toBeNull();
    expect(porHabitante(10, -5)).toBeNull();
    expect(porHabitante(NaN, 100)).toBeNull();
    expect(porHabitante(10, Infinity)).toBeNull();
  });
});
