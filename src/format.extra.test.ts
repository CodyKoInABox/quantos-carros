import { describe, expect, it } from "vitest";
import {
  formatarData,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  porHabitante,
} from "./format";

const semNbsp = (s: string) => s.replace(/\u00a0/g, " ");

describe("formatação", () => {
  it("formata mês de referência", () => {
    expect(formatarMes("2026-10")).toBe("outubro de 2026");
    expect(formatarMes("2024-03")).toBe("março de 2024");
    expect(() => formatarMes("2026-13")).toThrow();
  });

  it("formata data no horário de Brasília", () => {
    // 23/11/2026 15:22 UTC = 12:22 em Brasília
    expect(formatarData("2026-11-23T15:22:00+00:00")).toBe("23/11/2026");
    // 01:00 UTC ainda é o dia anterior em Brasília
    expect(formatarData("2026-11-24T01:00:00+00:00")).toBe("23/11/2026");
  });

  it("formata decimais com vírgula", () => {
    expect(formatarDecimal(0.4321)).toBe("0,43");
    expect(formatarInteiro(10187619)).toBe("10.187.619");
  });

  it("calcula veículos por habitante", () => {
    expect(porHabitante(2967, 6857)).toBeCloseTo(0.4327, 4);
    expect(porHabitante(10, 0)).toBeNull();
    expect(porHabitante(10, undefined)).toBeNull();
  });

  it("compacto", async () => {
    const { formatarCompacto } = await import("./format");
    expect(semNbsp(formatarCompacto(12345))).toBe("12,3 mil");
    expect(formatarCompacto(729)).toBe("729");
  });
});
