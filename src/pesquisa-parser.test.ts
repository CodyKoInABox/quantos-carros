import { describe, expect, it } from "vitest";
import { catalogoPadraoParser, parsearBuscaRapida } from "./pesquisa-parser";

describe("parsearBuscaRapida", () => {
  const cat = catalogoPadraoParser();

  it("reconhece elétrico + município (Curitiba via catálogo extra)", () => {
    const comCidade = {
      ...cat,
      municipios: new Map([["4106902", ["curitiba", "curitiba pr"]]]),
    };
    const r = parsearBuscaRapida("elétrico Curitiba", comCidade);
    expect(r.combustivel).toBe("eletrico");
    expect(r.local).toEqual({ tipo: "municipio", valor: "4106902" });
  });

  it("reconhece cor + UF", () => {
    const r = parsearBuscaRapida("vermelha SP", cat);
    expect(r.cor).toBe("vermelha");
    expect(r.local).toEqual({ tipo: "uf", valor: "SP" });
  });

  it("reconhece ano exato + UF", () => {
    const r = parsearBuscaRapida("2025 RJ", cat);
    expect(r.anoFab).toBe(2025);
    expect(r.local).toEqual({ tipo: "uf", valor: "RJ" });
  });

  it("reconhece faixa de anos", () => {
    const r = parsearBuscaRapida("2020 a 2026 no Sul", cat);
    expect(r.anoFab).toEqual({ de: 2020, ate: 2026 });
    expect(r.local).toEqual({ tipo: "regiao", valor: "sul" });
  });

  it("reconhece marca Porsche", () => {
    const r = parsearBuscaRapida("Porsche", cat);
    expect(r.marca).toBe("porsche");
  });

  it("reconhece motocicleta + Bahia", () => {
    const r = parsearBuscaRapida("motocicleta Bahia", cat);
    expect(r.tipo).toBe("MOTOCICLETA");
    expect(r.local).toEqual({ tipo: "uf", valor: "BA" });
  });

  it("reconhece coleção no Sul", () => {
    const r = parsearBuscaRapida("coleção Sul", cat);
    expect(r.especie).toBe("colecao");
    expect(r.local).toEqual({ tipo: "regiao", valor: "sul" });
  });

  it("reconhece potência acima de 500 + SC", () => {
    const r = parsearBuscaRapida("acima de 500 cv SC", cat);
    expect(r.potencia).toBe("acima-500");
    expect(r.local).toEqual({ tipo: "uf", valor: "SC" });
  });

  it("reconhece Brasil", () => {
    const r = parsearBuscaRapida("Ferrari no Brasil", cat);
    expect(r.marca).toBe("ferrari");
    expect(r.local).toEqual({ tipo: "brasil", valor: "brasil" });
  });

  it("texto vazio devolve resto vazio", () => {
    expect(parsearBuscaRapida("")).toEqual({ resto: [] });
    expect(parsearBuscaRapida("   ")).toEqual({ resto: [] });
  });

  it("guarda tokens desconhecidos em resto", () => {
    const r = parsearBuscaRapida("xyzzy SP", cat);
    expect(r.local).toEqual({ tipo: "uf", valor: "SP" });
    expect(r.resto).toContain("xyzzy");
  });
});
