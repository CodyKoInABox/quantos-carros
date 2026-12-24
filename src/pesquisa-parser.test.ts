import { describe, expect, it } from "vitest";
import {
  catalogoPadraoParser,
  detectarExclusivosParser,
  filtrosParserTemConteudo,
  hrefExclusivosDoParser,
  parsearBuscaRapida,
} from "./pesquisa-parser";

/** Catálogo com municípios usados nas perguntas naturais. */
function catalogoComCidades() {
  const cat = catalogoPadraoParser();
  return {
    ...cat,
    municipios: new Map([
      ["4106902", ["curitiba", "curitiba pr"]],
      ["3509502", ["campinas", "campinas sp"]],
      ["4205407", ["florianopolis", "florianopolis sc"]],
      ["3550308", ["sao paulo", "sao paulo sp"]],
      ["4202008", ["balneario camboriu", "balneario camboriu sc"]],
    ]),
  };
}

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

describe("perguntas naturais em pt-BR", () => {
  const cat = catalogoComCidades();

  it.each([
    "quantos carros em curitiba",
    "quantos carros tem em curitiba?",
    "Quantos carros em Curitiba",
    "frota de curitiba",
  ])("resolve município em “%s”", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(r.resto).not.toContain("quantos");
    expect(r.resto).not.toContain("tem");
    expect(r.resto).not.toContain("frota");
    expect(filtrosParserTemConteudo(r)).toBe(true);
  });

  it("frota de campinas → município", () => {
    const r = parsearBuscaRapida("frota de campinas", cat);
    expect(r.local).toEqual({ tipo: "municipio", valor: "3509502" });
    expect(r.resto).toEqual([]);
  });

  it("florianopolis sem acento", () => {
    const r = parsearBuscaRapida("quantos carros tem em florianopolis", cat);
    expect(r.local).toEqual({ tipo: "municipio", valor: "4205407" });
    expect(r.tipo).toBe("AUTOMOVEL");
  });

  it.each([
    "quantos carros no brasil",
    "frota do brasil",
    "total de veículos no Brasil?",
  ])("resolve Brasil em “%s”", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.local).toEqual({ tipo: "brasil", valor: "brasil" });
    expect(r.resto).not.toContain("quantos");
    expect(r.resto).not.toContain("frota");
    expect(r.resto).not.toContain("total");
  });

  it.each([
    ["quantos carros em sp", "SP"],
    ["quantos carros em minas gerais", "MG"],
    ["frota do parana", "PR"],
  ])("resolve UF em “%s”", (q, uf) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.local).toEqual({ tipo: "uf", valor: uf });
  });

  it.each([
    ["quantas ferraris", "ferrari"],
    ["quantas porsches", "porsche"],
    ["quantas lamborghinis", "lamborghini"],
    ["bmws", "bmw"],
    ["carros da volkswagen", "volkswagen"],
    ["Ferraris", "ferrari"],
    ["PORSCHES", "porsche"],
  ])("singulariza marca em “%s” → %s", (q, marca) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.marca).toBe(marca);
    expect(r.resto).not.toContain(q.toLowerCase().split(/\s+/).pop());
  });

  it("marca plural + local (cidade ou UF)", () => {
    const sp = parsearBuscaRapida("quantas ferraris em sao paulo", cat);
    expect(sp.marca).toBe("ferrari");
    expect(sp.local?.tipo === "uf" || sp.local?.tipo === "municipio").toBe(
      true,
    );

    const sc = parsearBuscaRapida("quantas porsches em santa catarina", cat);
    expect(sc.marca).toBe("porsche");
    expect(sc.local).toEqual({ tipo: "uf", valor: "SC" });

    const mg = parsearBuscaRapida("carros da volkswagen em mg", cat);
    expect(mg.marca).toBe("volkswagen");
    expect(mg.tipo).toBe("AUTOMOVEL");
    expect(mg.local).toEqual({ tipo: "uf", valor: "MG" });
  });

  it("preserva carros exclusivos ≠ motos exclusivas", () => {
    const carros = parsearBuscaRapida("carros exclusivos em curitiba", cat);
    expect(carros.exclusivos).toBe("carros");
    expect(carros.tipo).toBeUndefined();
    expect(carros.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(carros.resto).not.toContain("exclusivos");
    expect(hrefExclusivosDoParser(carros)).toBe("#/exclusivos?cidade=4106902");

    const motos = parsearBuscaRapida("motos exclusivas", cat);
    expect(motos.exclusivos).toBe("motos");
    expect(motos.tipo).toBeUndefined();
    expect(hrefExclusivosDoParser(motos)).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );

    const raros = parsearBuscaRapida("carros raros", cat);
    expect(raros.exclusivos).toBe("carros");
    expect(hrefExclusivosDoParser(raros)).toBe("#/exclusivos");

    expect(hrefExclusivosDoParser(carros)).not.toBe(
      hrefExclusivosDoParser(motos),
    );
  });

  it("detectarExclusivosParser separa grupos", () => {
    expect(detectarExclusivosParser(["carros", "exclusivos"])).toBe("carros");
    expect(detectarExclusivosParser(["motos", "exclusivas"])).toBe("motos");
    expect(detectarExclusivosParser(["exclusivos"])).toBe("carros");
    expect(detectarExclusivosParser(["ferrari", "em", "sp"])).toBeNull();
  });

  it("consulta simples continua intacta (sem regressão)", () => {
    expect(parsearBuscaRapida("Curitiba", cat).local).toEqual({
      tipo: "municipio",
      valor: "4106902",
    });
    expect(parsearBuscaRapida("Porsche", cat).marca).toBe("porsche");
    expect(parsearBuscaRapida("vermelha SP", cat)).toMatchObject({
      cor: "vermelha",
      local: { tipo: "uf", valor: "SP" },
    });
  });
});
