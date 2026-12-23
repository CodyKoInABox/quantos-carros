import { describe, expect, it } from "vitest";
import {
  catalogoPadraoParser,
  filtrosParserTemConteudo,
  parsearBuscaRapida,
} from "./pesquisa-parser";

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

  it("reconhece modelo Civic e marca Honda", () => {
    const r = parsearBuscaRapida("Civic no Brasil", cat);
    expect(r.marca).toBe("honda");
    expect(r.modelo).toBe("civic");
    expect(r.local).toEqual({ tipo: "brasil", valor: "brasil" });
  });

  it("reconhece Honda Civic como marca+modelo compostos", () => {
    const r = parsearBuscaRapida("Honda Civic em SP", cat);
    expect(r.marca).toBe("honda");
    expect(r.modelo).toBe("civic");
    expect(r.local).toEqual({ tipo: "uf", valor: "SP" });
  });

  it("reconhece Toyota em MG", () => {
    const r = parsearBuscaRapida("Toyota em MG", cat);
    expect(r.marca).toBe("toyota");
    expect(r.local).toEqual({ tipo: "uf", valor: "MG" });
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

describe("expressões naturais expandido", () => {
  const cat = catalogoPadraoParser();

  it("reconhece décadas anos 80 / 90 / 2000", () => {
    expect(parsearBuscaRapida("anos 80", cat).anoFab).toEqual({
      de: 1980,
      ate: 1989,
    });
    expect(parsearBuscaRapida("anos 90", cat).anoFab).toEqual({
      de: 1990,
      ate: 1999,
    });
    expect(parsearBuscaRapida("anos 2000", cat).anoFab).toEqual({
      de: 2000,
      ate: 2009,
    });
  });

  it("reconhece antes de / depois de", () => {
    expect(parsearBuscaRapida("antes de 1990", cat).anoFab).toEqual({
      de: 1900,
      ate: 1989,
    });
    expect(parsearBuscaRapida("depois de 2020", cat).anoFab).toEqual({
      de: 2021,
      ate: 2027,
    });
  });

  it("reconhece entre 2015 e 2020", () => {
    expect(parsearBuscaRapida("entre 2015 e 2020", cat).anoFab).toEqual({
      de: 2015,
      ate: 2020,
    });
  });

  it("reconhece carros antigos / relíquias / zero km / novos", () => {
    const antigos = parsearBuscaRapida("carros antigos", cat);
    expect(antigos.tipo).toBe("AUTOMOVEL");
    expect(antigos.anoFab).toEqual({ de: 1900, ate: 1990 });
    expect(parsearBuscaRapida("relíquias", cat).anoFab).toEqual({
      de: 1900,
      ate: 1990,
    });
    expect(parsearBuscaRapida("zero km", cat).anoFab).toEqual({
      de: 2026,
      ate: 2027,
    });
    expect(parsearBuscaRapida("novos", cat).anoFab).toEqual({
      de: 2025,
      ate: 2027,
    });
  });

  it("reconhece plurais de cores", () => {
    expect(parsearBuscaRapida("vermelhos", cat).cor).toBe("vermelha");
    expect(parsearBuscaRapida("pretos", cat).cor).toBe("preta");
    expect(parsearBuscaRapida("brancos", cat).cor).toBe("branca");
    expect(parsearBuscaRapida("azuis", cat).cor).toBe("azul");
    expect(parsearBuscaRapida("amarelos", cat).cor).toBe("amarela");
    expect(parsearBuscaRapida("verdes", cat).cor).toBe("verde");
    expect(parsearBuscaRapida("pratas", cat).cor).toBe("prata");
  });

  it("reconhece plurais de tipos coloquiais", () => {
    expect(parsearBuscaRapida("carros", cat).tipo).toBe("AUTOMOVEL");
    expect(parsearBuscaRapida("motos", cat).tipo).toBe("MOTOCICLETA");
    expect(parsearBuscaRapida("motocicletas", cat).tipo).toBe("MOTOCICLETA");
    expect(parsearBuscaRapida("caminhões", cat).tipo).toBe("CAMINHAO");
    expect(parsearBuscaRapida("ônibus", cat).tipo).toBe("ONIBUS");
    expect(parsearBuscaRapida("caminhonetes", cat).tipo).toBe("CAMINHONETE");
    expect(parsearBuscaRapida("utilitários", cat).tipo).toBe("UTILITARIO");
    expect(parsearBuscaRapida("reboques", cat).tipo).toBe("REBOQUE");
  });

  it("reconhece combustíveis e restrições comuns", () => {
    expect(parsearBuscaRapida("elétricos", cat).combustivel).toBe("eletrico");
    expect(parsearBuscaRapida("híbridos", cat).combustivel).toBe("hibrido");
    expect(parsearBuscaRapida("flex", cat).combustivel).toBe("alcool-gasolina");
    expect(parsearBuscaRapida("diesel", cat).combustivel).toBe("diesel");
    expect(parsearBuscaRapida("gnv", cat).combustivel).toBe(
      "gas-natural-veicular",
    );
    expect(parsearBuscaRapida("etanol", cat).combustivel).toBe("alcool");
    expect(parsearBuscaRapida("álcool", cat).combustivel).toBe("alcool");
    expect(parsearBuscaRapida("alienação", cat).restricao).toBe(
      "alienacao-fiduciaria",
    );
    expect(parsearBuscaRapida("financiados", cat).restricao).toBe(
      "alienacao-fiduciaria",
    );
    expect(parsearBuscaRapida("judicial", cat).restricao).toBe(
      "restricao-judical",
    );
    expect(parsearBuscaRapida("roubo", cat).restricao).toBe(
      "restricao-por-roubo-e-furto",
    );
  });

  it("combina frase natural completa", () => {
    const comCidade = {
      ...cat,
      municipios: new Map([["4106902", ["curitiba", "curitiba pr"]]]),
    };
    const r = parsearBuscaRapida("carros vermelhos em Curitiba", comCidade);
    expect(r.tipo).toBe("AUTOMOVEL");
    expect(r.cor).toBe("vermelha");
    expect(r.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(filtrosParserTemConteudo(r)).toBe(true);
  });

  it("coleção continua distinta de carros antigos", () => {
    expect(parsearBuscaRapida("coleção", cat).especie).toBe("colecao");
    expect(parsearBuscaRapida("clássicos", cat).especie).toBe("colecao");
    expect(parsearBuscaRapida("antigos", cat).especie).toBeUndefined();
    expect(parsearBuscaRapida("antigos", cat).anoFab).toEqual({
      de: 1900,
      ate: 1990,
    });
  });
});
