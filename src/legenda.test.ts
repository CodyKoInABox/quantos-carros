import { describe, expect, it } from "vitest";
import { formatarPctDaFrota, formatarValorLegenda } from "./legenda";
import { legendaLocalizador } from "./municipio";

describe("legendaLocalizador", () => {
  it("não repete o nome quando a cidade tem o nome do estado", () => {
    expect(legendaLocalizador("São Paulo", "SP", "São Paulo")).toBe(
      "São Paulo em destaque no mapa do estado.",
    );
    expect(legendaLocalizador("Rio de Janeiro", "RJ", "Rio de Janeiro")).toBe(
      "Rio de Janeiro em destaque no mapa do estado.",
    );
  });

  it("cita o estado nos outros casos", () => {
    expect(legendaLocalizador("Campinas", "SP", "São Paulo")).toBe(
      "Localização de Campinas no estado: São Paulo.",
    );
  });

  it("usa Distrito Federal para o DF", () => {
    expect(legendaLocalizador("Brasília", "DF", "Distrito Federal")).toBe(
      "Localização de Brasília no Distrito Federal.",
    );
  });
});

describe("formatarValorLegenda", () => {
  it("formata totais e por 1.000 hab.", () => {
    expect(formatarValorLegenda("total", 12345)).toBe("12.345");
    expect(formatarValorLegenda("por1000", 12.34)).toBe("12,3");
  });

  it("formata quebras de % da frota com o símbolo de porcentagem", () => {
    expect(formatarValorLegenda("pct", 12.5)).toBe("12,5%");
    expect(formatarValorLegenda("pct", 45)).toBe("45%");
    expect(formatarValorLegenda("pct", 0)).toBe("0%");
    expect(formatarValorLegenda("pct", 64.2)).toBe("64,2%");
    expect(formatarValorLegenda("pct", 0.023)).toBe("0,023%");
  });
});

describe("formatarPctDaFrota", () => {
  it("monta o texto do balão e da barra lateral", () => {
    expect(formatarPctDaFrota(64.2)).toBe("64,2% da frota");
    expect(formatarPctDaFrota(45)).toBe("45% da frota");
  });
});
