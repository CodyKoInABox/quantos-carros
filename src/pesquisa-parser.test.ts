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

describe("perguntas naturais — veículos exclusivos (carros ≠ motos)", () => {
  const cat = catalogoComCidades();

  it.each([
    "carros exclusivos em curitiba",
    "Carros Exclusivos em Curitiba",
    "carros exclusivos em cúritiba",
    "exclusivos em curitiba",
  ])("cidade carros: “%s” → #/exclusivos?cidade=…", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.exclusivos).toBe("carros");
    expect(r.tipo).toBeUndefined();
    expect(r.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(r.resto).toEqual([]);
    expect(hrefExclusivosDoParser(r)).toBe("#/exclusivos?cidade=4106902");
    expect(hrefExclusivosDoParser(r)).not.toContain("motos");
  });

  it.each([
    "exclusivos em sao paulo",
    "Exclusivos em São Paulo",
    "quais carros exclusivos tem em sao paulo",
  ])("são paulo (UF) carros: “%s”", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.exclusivos).toBe("carros");
    expect(r.tipo).toBeUndefined();
    // Homônimo cidade/UF: o parser prioriza a UF (como em “elétricos em SP”).
    expect(r.local).toEqual({ tipo: "uf", valor: "SP" });
    expect(r.resto).not.toContain("quais");
    expect(r.resto).not.toContain("exclusivos");
    expect(hrefExclusivosDoParser(r)).toBe("#/exclusivos?uf=sp");
  });

  it.each([
    "motos exclusivas em curitiba",
    "MOTOS EXCLUSIVAS EM CURITIBA",
    "motos exclusivas em cúritiba",
  ])("cidade motos: “%s” → cat=motos-exclusivas", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.exclusivos).toBe("motos");
    expect(r.tipo).toBeUndefined();
    expect(r.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(r.resto).toEqual([]);
    expect(hrefExclusivosDoParser(r)).toBe(
      "#/exclusivos?cat=motos-exclusivas&cidade=4106902",
    );
    expect(hrefExclusivosDoParser(r)).not.toMatch(/#\/exclusivos$/);
  });

  it.each([
    ["carros exclusivos em sp", "SP", "carros", "#/exclusivos?uf=sp"],
    ["carros exclusivos em SC", "SC", "carros", "#/exclusivos?uf=sc"],
    [
      "motos exclusivas em sc",
      "SC",
      "motos",
      "#/exclusivos?cat=motos-exclusivas&uf=sc",
    ],
    [
      "motos exclusivas em sp",
      "SP",
      "motos",
      "#/exclusivos?cat=motos-exclusivas&uf=sp",
    ],
  ])("UF: “%s” → %s / %s", (q, uf, grupo, href) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.exclusivos).toBe(grupo);
    expect(r.tipo).toBeUndefined();
    expect(r.local).toEqual({ tipo: "uf", valor: uf });
    expect(r.resto).toEqual([]);
    expect(hrefExclusivosDoParser(r)).toBe(href);
  });

  it.each([
    "carros exclusivos no sul",
    "carros exclusivos na região sul",
    "carros exclusivos na regiao sul",
  ])("região carros: “%s” → #/exclusivos?regiao=sul", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.exclusivos).toBe("carros");
    expect(r.tipo).toBeUndefined();
    expect(r.local).toEqual({ tipo: "regiao", valor: "sul" });
    expect(r.resto).not.toContain("regiao");
    expect(r.resto).not.toContain("ranking");
    expect(hrefExclusivosDoParser(r)).toBe("#/exclusivos?regiao=sul");
  });

  it("motos exclusivas no sul nunca aponta para aba de carros", () => {
    const r = parsearBuscaRapida("motos exclusivas no sul", cat);
    expect(r.exclusivos).toBe("motos");
    expect(r.local).toEqual({ tipo: "regiao", valor: "sul" });
    expect(hrefExclusivosDoParser(r)).toBe(
      "#/exclusivos?cat=motos-exclusivas&regiao=sul",
    );
    expect(hrefExclusivosDoParser(r)).not.toBe("#/exclusivos?regiao=sul");
  });

  it("rio grande do sul não colapsa na região “sul”", () => {
    const r = parsearBuscaRapida("carros exclusivos no rio grande do sul", cat);
    expect(r.exclusivos).toBe("carros");
    expect(r.local).toEqual({ tipo: "uf", valor: "RS" });
    expect(hrefExclusivosDoParser(r)).toBe("#/exclusivos?uf=rs");
    expect(hrefExclusivosDoParser(r)).not.toContain("regiao=sul");
  });

  it.each([
    "carros exclusivos no brasil",
    "Carros exclusivos no Brasil",
    "carros exclusivos no país",
    "carros exclusivos no pais",
    "ranking de carros exclusivos",
    "Ranking de Carros Exclusivos",
  ])("nacionais carros: “%s” → #/exclusivos (sem #/brasil/#/ranking)", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.exclusivos).toBe("carros");
    expect(r.tipo).toBeUndefined();
    expect(r.resto).not.toContain("ranking");
    expect(r.resto).not.toContain("pais");
    expect(hrefExclusivosDoParser(r)).toBe("#/exclusivos");
    expect(hrefExclusivosDoParser(r)).not.toContain("motos");
    expect(hrefExclusivosDoParser(r)).not.toContain("brasil");
    expect(hrefExclusivosDoParser(r)).not.toContain("ranking");
  });

  it.each([
    "motos exclusivas no brasil",
    "Motos exclusivas no Brasil?",
    "motos exclusivas no país",
    "ranking de motos exclusivas",
    "ranking de motos exclusivas no brasil",
  ])("nacionais motos: “%s” → #/exclusivos?cat=motos-exclusivas", (q) => {
    const r = parsearBuscaRapida(q, cat);
    expect(r.exclusivos).toBe("motos");
    expect(r.tipo).toBeUndefined();
    expect(r.resto).not.toContain("ranking");
    expect(hrefExclusivosDoParser(r)).toBe("#/exclusivos?cat=motos-exclusivas");
    expect(hrefExclusivosDoParser(r)).not.toBe("#/exclusivos");
  });

  it("nunca mistura hrefs de carros e motos exclusivos", () => {
    const pares: [string, string][] = [
      ["carros exclusivos em curitiba", "motos exclusivas em curitiba"],
      ["carros exclusivos em sp", "motos exclusivas em sp"],
      ["carros exclusivos no sul", "motos exclusivas no sul"],
      ["carros exclusivos no brasil", "motos exclusivas no brasil"],
      ["ranking de carros exclusivos", "ranking de motos exclusivas"],
      ["carros raros", "motos exclusivas"],
    ];
    for (const [qCarros, qMotos] of pares) {
      const c = parsearBuscaRapida(qCarros, cat);
      const m = parsearBuscaRapida(qMotos, cat);
      expect(c.exclusivos).toBe("carros");
      expect(m.exclusivos).toBe("motos");
      expect(hrefExclusivosDoParser(c)).not.toBe(hrefExclusivosDoParser(m));
      expect(hrefExclusivosDoParser(c)!).not.toContain("motos-exclusivas");
      expect(hrefExclusivosDoParser(m)!).toContain("motos-exclusivas");
    }
  });

  it("consultas de frota/marca existentes não viram exclusivos", () => {
    expect(
      parsearBuscaRapida("quantos carros em curitiba", cat).exclusivos,
    ).toBeUndefined();
    expect(
      parsearBuscaRapida("quantas ferraris em sao paulo", cat).exclusivos,
    ).toBeUndefined();
    expect(
      parsearBuscaRapida("quantos carros no brasil", cat).exclusivos,
    ).toBeUndefined();
    expect(parsearBuscaRapida("vermelha SP", cat).exclusivos).toBeUndefined();
    expect(parsearBuscaRapida("elétricos", cat).exclusivos).toBeUndefined();
    expect(parsearBuscaRapida("anos 90", cat).exclusivos).toBeUndefined();
    expect(parsearBuscaRapida("Porsche", cat).exclusivos).toBeUndefined();

    const frota = parsearBuscaRapida("quantos carros em curitiba", cat);
    expect(frota.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(frota.tipo).toBe("AUTOMOVEL");
    expect(hrefExclusivosDoParser(frota)).toBeNull();

    const brasil = parsearBuscaRapida("quantos carros no brasil", cat);
    expect(brasil.local).toEqual({ tipo: "brasil", valor: "brasil" });
    expect(hrefExclusivosDoParser(brasil)).toBeNull();
  });
});

describe("perguntas naturais — marca/modelo + tipo + localidade", () => {
  const cat = catalogoComCidades();

  it.each([
    [
      "quantas ferraris tem em sp?",
      "ferrari",
      undefined,
      undefined,
      "uf",
      "SP",
    ],
    [
      "quantos porsches existem no rio de janeiro?",
      "porsche",
      undefined,
      undefined,
      "uf",
      "RJ",
    ],
    [
      "quantas motos honda em minas gerais",
      "honda",
      undefined,
      "MOTOCICLETA",
      "uf",
      "MG",
    ],
    [
      "quantos carros fiat no parana",
      "fiat",
      undefined,
      "AUTOMOVEL",
      "uf",
      "PR",
    ],
    [
      "quantas bmw em curitiba",
      "bmw",
      undefined,
      undefined,
      "municipio",
      "4106902",
    ],
    [
      "quantos fuscas em são paulo",
      "volkswagen",
      "fusca",
      undefined,
      "uf",
      "SP",
    ],
    ["quantos fuscas tem em sp?", "volkswagen", "fusca", undefined, "uf", "SP"],
    [
      "quantos golfs em curitiba",
      "volkswagen",
      "golf",
      undefined,
      "municipio",
      "4106902",
    ],
    [
      "quantos carros da fiat no parana",
      "fiat",
      undefined,
      "AUTOMOVEL",
      "uf",
      "PR",
    ],
    [
      "quantas motos da honda em minas",
      "honda",
      undefined,
      "MOTOCICLETA",
      "uf",
      "MG",
    ],
    [
      "quantos carros toyota no sul",
      "toyota",
      undefined,
      "AUTOMOVEL",
      "regiao",
      "sul",
    ],
  ] as const)(
    "resolve “%s” → marca/modelo/tipo/local",
    (q, marca, modelo, tipo, localTipo, localValor) => {
      const r = parsearBuscaRapida(q, cat);
      expect(r.marca).toBe(marca);
      expect(r.modelo).toBe(modelo);
      expect(r.tipo).toBe(tipo);
      expect(r.local).toEqual({ tipo: localTipo, valor: localValor });
      expect(r.exclusivos).toBeUndefined();
      expect(r.resto).toEqual([]);
      expect(filtrosParserTemConteudo(r)).toBe(true);
    },
  );

  it("nunca fabrica nem aceita Sem modelo informado", () => {
    for (const q of [
      "Sem modelo informado",
      "sem modelo informado em sp",
      "quantos sem modelo informado",
    ]) {
      const r = parsearBuscaRapida(q, cat);
      expect(r.marca).toBeUndefined();
      expect(r.modelo).toBeUndefined();
      expect(r.resto.join(" ")).not.toMatch(/sem modelo informado/i);
    }
  });

  it("mantém carros exclusivos ≠ motos exclusivas em frases naturais", () => {
    const carros = parsearBuscaRapida(
      "quantos carros exclusivos tem em curitiba?",
      cat,
    );
    expect(carros.exclusivos).toBe("carros");
    expect(carros.tipo).toBeUndefined();
    expect(hrefExclusivosDoParser(carros)).toBe("#/exclusivos?cidade=4106902");

    const motos = parsearBuscaRapida(
      "quantas motos exclusivas existem no brasil?",
      cat,
    );
    expect(motos.exclusivos).toBe("motos");
    expect(motos.tipo).toBeUndefined();
    expect(hrefExclusivosDoParser(motos)).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(hrefExclusivosDoParser(carros)).not.toBe(
      hrefExclusivosDoParser(motos),
    );
  });
});
