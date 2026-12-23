import { describe, expect, it } from "vitest";
import {
  CHIPS_RARIDADE_EXCLUSIVOS,
  badgeRaridadeExclusivos,
  badgesPegadaGeografica,
  ehChipRaridadeExclusivos,
  ehFaixaRaridadeExclusivos,
  nivelRaridadeExclusivos,
  passaFaixaRaridadeExclusivos,
  rotuloNivelRaridadeExclusivos,
} from "./exclusivos-raridade";

describe("nivelRaridadeExclusivos", () => {
  it("classifica faixas sem inventar totais", () => {
    expect(nivelRaridadeExclusivos(1)).toBe("unico");
    expect(nivelRaridadeExclusivos(2)).toBe("ultrararo");
    expect(nivelRaridadeExclusivos(5)).toBe("ultrararo");
    expect(nivelRaridadeExclusivos(6)).toBe("raro");
    expect(nivelRaridadeExclusivos(20)).toBe("raro");
    expect(nivelRaridadeExclusivos(21)).toBeNull();
    expect(nivelRaridadeExclusivos(0)).toBeNull();
  });

  it("rotula badges em pt-BR", () => {
    expect(rotuloNivelRaridadeExclusivos("unico")).toBe("Único no Brasil");
    expect(rotuloNivelRaridadeExclusivos("ultrararo")).toBe("Ultrarraro");
    expect(rotuloNivelRaridadeExclusivos("raro")).toBe("Raro");
    expect(badgeRaridadeExclusivos(1)?.rotulo).toBe("Único no Brasil");
    expect(badgeRaridadeExclusivos(100)).toBeNull();
  });
});

describe("passaFaixaRaridadeExclusivos", () => {
  it("filtra chips rápidos (1 · 2–5 · 6–10) de forma exclusiva", () => {
    expect(passaFaixaRaridadeExclusivos(1, "todos")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(1, "unico")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(2, "unico")).toBe(false);

    expect(passaFaixaRaridadeExclusivos(1, "de2a5")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(2, "de2a5")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(5, "de2a5")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(6, "de2a5")).toBe(false);

    expect(passaFaixaRaridadeExclusivos(5, "de6a10")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(6, "de6a10")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(10, "de6a10")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(11, "de6a10")).toBe(false);
  });

  it("mantém faixas legadas cumulativas", () => {
    expect(passaFaixaRaridadeExclusivos(5, "ate5")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(6, "ate5")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(20, "ate20")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(21, "ate20")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(21, "acima20")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(20, "acima20")).toBe(false);
  });

  it("valida valores de URL e chips", () => {
    expect(ehFaixaRaridadeExclusivos("unico")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("de2a5")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("de6a10")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("ate5")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("xyz")).toBe(false);
    expect(ehChipRaridadeExclusivos("de2a5")).toBe(true);
    expect(ehChipRaridadeExclusivos("ate20")).toBe(false);
    expect(CHIPS_RARIDADE_EXCLUSIVOS.map((c) => c.valor)).toEqual([
      "todos",
      "unico",
      "de2a5",
      "de6a10",
    ]);
  });
});

describe("badgesPegadaGeografica", () => {
  it("monta textos a partir de contagens reais", () => {
    expect(
      badgesPegadaGeografica({
        qtdCidades: 3,
        qtdUfs: 2,
        liderNome: "São Paulo",
        liderUf: "SP",
      }),
    ).toEqual(["Em 3 cidades · 2 UFs", "Líder: São Paulo (SP)"]);
    expect(
      badgesPegadaGeografica({
        qtdCidades: 1,
        qtdUfs: 1,
        liderNome: "X",
        liderUf: "SC",
      }),
    ).toEqual(["Em 1 cidade · 1 UF", "Líder: X (SC)"]);
    expect(badgesPegadaGeografica({ qtdCidades: 0, qtdUfs: 0 })).toEqual([]);
  });

  it("acrescenta % de concentração quando informado", () => {
    expect(
      badgesPegadaGeografica({
        qtdCidades: 2,
        qtdUfs: 1,
        liderNome: "São Paulo",
        liderUf: "SP",
        liderPct: 0.7,
      })[1],
    ).toMatch(/Líder: São Paulo \(SP\) — 70/);
  });
});
