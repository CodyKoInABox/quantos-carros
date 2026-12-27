/**
 * Participações percentuais nas páginas de ranking (municípios e estados):
 * piso < 0,01% / < 0,1%; zero real; variação com sinal intacta.
 */
import { describe, expect, it } from "vitest";
import { formatarValor as formatarValorEstados } from "./pagina-ranking-estados";
import { formatarValor as formatarValorMunicipios } from "./pagina-ranking-municipios";
import { ESTADO_PADRAO as ESTADO_ESTADOS } from "./ranking-estados";
import type { LinhaRankingEstado } from "./ranking-estados";
import { ESTADO_PADRAO as ESTADO_MUNICIPIOS } from "./ranking-municipios";
import type { LinhaRankingMunicipio } from "./ranking-municipios";

function linhaMun(valor: number): LinhaRankingMunicipio {
  return {
    codigo: "3550308",
    nome: "São Paulo",
    uf: "SP",
    populacao: 1,
    total: 1,
    valor,
    posicao: 1,
  };
}

function linhaEst(valor: number): LinhaRankingEstado {
  return {
    uf: "SP",
    nome: "São Paulo",
    regiaoSlug: "sudeste",
    regiao: "Sudeste",
    populacao: 1,
    municipios: 1,
    total: 1,
    pctBrasil: valor,
    valor,
    posicao: 1,
  };
}

describe("formatarValor (ranking municípios) — participações minúsculas", () => {
  const estadoPct = { ...ESTADO_MUNICIPIOS, indicador: "motos-pct" as const };
  const estadoEletricosPct = {
    ...ESTADO_MUNICIPIOS,
    indicador: "eletricos-pct" as const,
  };
  const estadoVar = {
    ...ESTADO_MUNICIPIOS,
    indicador: "crescimento" as const,
  };

  it("2 casas: zero real, limiar < 0,01% e valores normais", () => {
    expect(formatarValorMunicipios(linhaMun(0), estadoPct)).toBe("0,00%");
    expect(formatarValorMunicipios(linhaMun(0.004), estadoPct)).toBe("< 0,01%");
    expect(formatarValorMunicipios(linhaMun(0.01), estadoPct)).toBe("0,01%");
    expect(formatarValorMunicipios(linhaMun(12.34), estadoPct)).toBe("12,34%");
  });

  it("eletricos-pct: mesmo piso e 2 casas de motos-pct / tipo-pct", () => {
    expect(formatarValorMunicipios(linhaMun(0), estadoEletricosPct)).toBe(
      "0,00%",
    );
    expect(formatarValorMunicipios(linhaMun(0.004), estadoEletricosPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorMunicipios(linhaMun(0.01), estadoEletricosPct)).toBe(
      "0,01%",
    );
    expect(formatarValorMunicipios(linhaMun(12.34), estadoEletricosPct)).toBe(
      "12,34%",
    );
  });

  it("diesel-pct: mesmo piso e 2 casas de pct", () => {
    const estadoDieselPct = {
      ...ESTADO_MUNICIPIOS,
      indicador: "diesel-pct" as const,
    };
    expect(formatarValorMunicipios(linhaMun(0), estadoDieselPct)).toBe("0,00%");
    expect(formatarValorMunicipios(linhaMun(0.004), estadoDieselPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorMunicipios(linhaMun(12.34), estadoDieselPct)).toBe(
      "12,34%",
    );
  });

  it("flex-pct: mesmo piso e 2 casas de pct", () => {
    const estadoFlexPct = {
      ...ESTADO_MUNICIPIOS,
      indicador: "flex-pct" as const,
    };
    expect(formatarValorMunicipios(linhaMun(0), estadoFlexPct)).toBe("0,00%");
    expect(formatarValorMunicipios(linhaMun(0.004), estadoFlexPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorMunicipios(linhaMun(12.34), estadoFlexPct)).toBe(
      "12,34%",
    );
  });

  it("gasolina-pct: mesmo piso e 2 casas de pct", () => {
    const estadoGasolinaPct = {
      ...ESTADO_MUNICIPIOS,
      indicador: "gasolina-pct" as const,
    };
    expect(formatarValorMunicipios(linhaMun(0), estadoGasolinaPct)).toBe(
      "0,00%",
    );
    expect(formatarValorMunicipios(linhaMun(0.004), estadoGasolinaPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorMunicipios(linhaMun(12.34), estadoGasolinaPct)).toBe(
      "12,34%",
    );
  });

  it("variação com sinal não usa o piso de participação", () => {
    expect(formatarValorMunicipios(linhaMun(0.05), estadoVar)).toMatch(/^\+/);
    expect(formatarValorMunicipios(linhaMun(0.05), estadoVar)).not.toBe(
      "< 0,1%",
    );
    expect(formatarValorMunicipios(linhaMun(-1.4), estadoVar)).toMatch(/^[−-]/);
  });
});

describe("formatarValor (ranking estados) — participações minúsculas", () => {
  const estadoPct = { ...ESTADO_ESTADOS, indicador: "motos-pct" as const };
  const estadoEletricosPct = {
    ...ESTADO_ESTADOS,
    indicador: "eletricos-pct" as const,
  };
  const estadoVar = { ...ESTADO_ESTADOS, indicador: "crescimento" as const };

  it("2 casas: zero real, limiar < 0,01% e valores normais", () => {
    expect(formatarValorEstados(linhaEst(0), estadoPct)).toBe("0,00%");
    expect(formatarValorEstados(linhaEst(0.004), estadoPct)).toBe("< 0,01%");
    expect(formatarValorEstados(linhaEst(0.04), estadoPct)).toBe("0,04%");
    expect(formatarValorEstados(linhaEst(12.34), estadoPct)).toBe("12,34%");
  });

  it("eletricos-pct: mesmo piso e 2 casas de motos-pct / tipo-pct", () => {
    expect(formatarValorEstados(linhaEst(0), estadoEletricosPct)).toBe("0,00%");
    expect(formatarValorEstados(linhaEst(0.004), estadoEletricosPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorEstados(linhaEst(12.34), estadoEletricosPct)).toBe(
      "12,34%",
    );
  });

  it("diesel-pct: mesmo piso e 2 casas de pct", () => {
    const estadoDieselPct = {
      ...ESTADO_ESTADOS,
      indicador: "diesel-pct" as const,
    };
    expect(formatarValorEstados(linhaEst(0), estadoDieselPct)).toBe("0,00%");
    expect(formatarValorEstados(linhaEst(0.004), estadoDieselPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorEstados(linhaEst(12.34), estadoDieselPct)).toBe(
      "12,34%",
    );
  });

  it("flex-pct: mesmo piso e 2 casas de pct", () => {
    const estadoFlexPct = {
      ...ESTADO_ESTADOS,
      indicador: "flex-pct" as const,
    };
    expect(formatarValorEstados(linhaEst(0), estadoFlexPct)).toBe("0,00%");
    expect(formatarValorEstados(linhaEst(0.004), estadoFlexPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorEstados(linhaEst(12.34), estadoFlexPct)).toBe("12,34%");
  });

  it("gasolina-pct: mesmo piso e 2 casas de pct", () => {
    const estadoGasolinaPct = {
      ...ESTADO_ESTADOS,
      indicador: "gasolina-pct" as const,
    };
    expect(formatarValorEstados(linhaEst(0), estadoGasolinaPct)).toBe("0,00%");
    expect(formatarValorEstados(linhaEst(0.004), estadoGasolinaPct)).toBe(
      "< 0,01%",
    );
    expect(formatarValorEstados(linhaEst(12.34), estadoGasolinaPct)).toBe(
      "12,34%",
    );
  });

  it("variação com sinal não usa o piso de participação", () => {
    expect(formatarValorEstados(linhaEst(0.05), estadoVar)).toMatch(/^\+/);
    expect(formatarValorEstados(linhaEst(0.05), estadoVar)).not.toBe("< 0,1%");
  });

  it("idade-media: anos com vírgula decimal", () => {
    const estadoIdade = {
      ...ESTADO_ESTADOS,
      indicador: "idade-media" as const,
    };
    expect(formatarValorEstados(linhaEst(12.345), estadoIdade)).toBe(
      "12,35 anos",
    );
    expect(formatarValorEstados(linhaEst(0), estadoIdade)).toBe("0,00 anos");
  });
});
