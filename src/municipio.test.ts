import { describe, expect, it } from "vitest";
import { hrefPosicaoRankingMunicipio } from "./municipio";
import { lerEstadoRankingMunicipios } from "./ranking-municipios";

describe("hrefPosicaoRankingMunicipio", () => {
  const indicadores = ["total", "por-mil", "automoveis-por-mil"] as const;

  it("round-trip com UF e no Brasil, com pop: 0", () => {
    for (const indicador of indicadores) {
      for (const uf of ["SP", null] as const) {
        const href = hrefPosicaoRankingMunicipio(indicador, uf);
        const estado = lerEstadoRankingMunicipios(href);
        expect(estado).toEqual({
          indicador,
          tipo: "TOTAL",
          regiao: null,
          uf,
          pop: 0,
          porte: "",
          ordem: "desc",
        });
      }
    }
  });

  it("normaliza UF para maiúsculas no round-trip", () => {
    const href = hrefPosicaoRankingMunicipio("por-mil", "pr");
    expect(lerEstadoRankingMunicipios(href).uf).toBe("PR");
  });
});
