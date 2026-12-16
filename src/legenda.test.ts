import { describe, expect, it } from "vitest";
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
