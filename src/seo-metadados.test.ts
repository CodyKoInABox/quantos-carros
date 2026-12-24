import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  DESCRICAO_HOME_BUSCA,
  TITULO_HOME_BUSCA,
  descricaoMarcaBusca,
  descricaoMunicipioBusca,
  frasesSeoPorRota,
  jsonLdBreadcrumbBusca,
  jsonLdDatasetBusca,
  pluralMarcaSeo,
  rotuloSlugSeo,
  tituloMarcaBusca,
  tituloModeloBusca,
  tituloMunicipioBusca,
} from "./seo-metadados";
import { LIMITE_DESC_MAX_PADRAO, LIMITE_TITULO_SEO } from "./seo-meta";
import { NOME_SITE, TITULO_MAPA } from "./titulos";

describe("seo-metadados — constantes da home", () => {
  it("título e descrição cabem nos limites SERP e casam com buscas naturais", () => {
    expect(TITULO_HOME_BUSCA.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(TITULO_HOME_BUSCA).toMatch(/Quantos carros tem no Brasil/i);
    expect(TITULO_HOME_BUSCA).toContain(NOME_SITE);
    expect(TITULO_MAPA).toBe(TITULO_HOME_BUSCA);

    expect(DESCRICAO_HOME_BUSCA.length).toBeGreaterThanOrEqual(120);
    expect(DESCRICAO_HOME_BUSCA.length).toBeLessThanOrEqual(
      LIMITE_DESC_MAX_PADRAO,
    );
    expect(DESCRICAO_HOME_BUSCA).toMatch(/Quantos carros tem no Brasil/i);
    expect(DESCRICAO_HOME_BUSCA).toMatch(/Pesquisa/i);
    expect(DESCRICAO_HOME_BUSCA).toMatch(/carros e motos exclusivos/i);
    expect(DESCRICAO_HOME_BUSCA).toMatch(/SENATRAN/);
    expect(DESCRICAO_HOME_BUSCA).toMatch(/IBGE/);
  });
});

describe("rotuloSlugSeo / pluralMarcaSeo", () => {
  it("capitaliza slugs e pluraliza marcas", () => {
    expect(rotuloSlugSeo("ferrari")).toBe("Ferrari");
    expect(rotuloSlugSeo("mercedes-benz")).toBe("Mercedes Benz");
    expect(pluralMarcaSeo("Ferrari")).toBe("Ferraris");
    expect(pluralMarcaSeo("Fiat")).toBe("Fiats");
    expect(pluralMarcaSeo("BMW")).toBe("BMWs");
    expect(pluralMarcaSeo("Audi")).toBe("Audis");
  });
});

describe("títulos naturais de município / marca / modelo", () => {
  /** Garante título ≤65, com UF quando possível, sem "Frota de" solto. */
  function assertTituloMunicipioLimpo(t: string, uf: string) {
    expect(t.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(t).toContain(NOME_SITE);
    expect(t).toMatch(/Quantos carros tem em /i);
    expect(t).not.toMatch(/\sFrota de(\s|–|$)/u);
    expect(t).not.toMatch(
      /\s(de|da|do|dos|das|em|e|com|Frota|–)\s*–\s*Quantos Carros$/u,
    );
    // UF só some em casos extremos; para os exemplos da suíte deve permanecer.
    expect(t).toContain(`(${uf})`);
  }

  it("município sem total não inventa número", () => {
    const t = tituloMunicipioBusca("Campinas", "SP");
    expect(t).toMatch(/Quantos carros tem em Campinas \(SP\)\?/i);
    expect(t).toContain(NOME_SITE);
    expect(t).not.toMatch(/\d{3}/); // sem frota inventada
    expect(descricaoMunicipioBusca("Campinas", "SP")).not.toMatch(
      /Frota de [\d.]/,
    );
  });

  it("município com total real: frota na description; no título só se couber inteira", () => {
    const t = tituloMunicipioBusca("Campinas", "SP", 1_234_567);
    assertTituloMunicipioLimpo(t, "SP");
    expect(t).toMatch(/Campinas \(SP\)/);
    // "Frota de 1.234.567 veículos" + cidade média estoura 65 — omite do título.
    expect(t).not.toMatch(/Frota de/);
    const d = descricaoMunicipioBusca("Campinas", "SP", 1_234_567);
    expect(d).toMatch(/1\.234\.567/);
    expect(d).toMatch(/SENATRAN/);
  });

  it("municípios curtos, médios e longos mantêm frase + (UF) sem corte sujo", () => {
    const casos: { nome: string; uf: string; total?: number }[] = [
      { nome: "Itu", uf: "SP", total: 50_000 },
      { nome: "São Paulo", uf: "SP", total: 8_000_000 },
      { nome: "Brasília", uf: "DF", total: 1_500_000 },
      { nome: "Alta Floresta D'Oeste", uf: "RO", total: 30_000 },
      { nome: "Vila Bela da Santíssima Trindade", uf: "MT", total: 20_000 },
    ];
    for (const c of casos) {
      const t = tituloMunicipioBusca(c.nome, c.uf, c.total);
      assertTituloMunicipioLimpo(t, c.uf);
      // Nome (ou prefixo significativo) ainda aparece.
      expect(t).toContain(c.nome.split(/\s+/u)[0]!);
    }
  });

  it("marca feminina usa Quantas + plural (Ferrari)", () => {
    const t = tituloMarcaBusca("ferrari");
    expect(t.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(t).toMatch(/Quantas Ferraris existem no Brasil/i);
    expect(t).not.toMatch(/\sFrota de(\s|–|$)/u);
    expect(descricaoMarcaBusca("Ferrari")).toMatch(/SENATRAN/);
  });

  it("marca masculina/genérica usa Quantos", () => {
    const t = tituloMarcaBusca("fiat");
    expect(t.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(t).toMatch(/Quantos Fiat existem no Brasil/i);
  });

  it("modelo monta pergunta natural sem estourar o limite", () => {
    const t = tituloModeloBusca("Volkswagen", "Gol");
    expect(t.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(t).toMatch(/Quantos Volkswagen Gol tem no Brasil/i);
    expect(t).not.toMatch(/\sFrota de(\s|–|$)/u);
  });
});

describe("frasesSeoPorRota — rotas principais", () => {
  const casos: { hash: string; titulo: RegExp; descricao: RegExp }[] = [
    {
      hash: "#/",
      titulo: /Quantos carros tem no Brasil/i,
      descricao: /Quantos carros tem no Brasil/i,
    },
    {
      hash: "#/brasil",
      titulo: /Quantos carros tem no Brasil/i,
      descricao: /frota nacional/i,
    },
    {
      hash: "#/estado/SP",
      titulo: /Quantos carros tem em SP/i,
      descricao: /Frota de veículos em SP/i,
    },
    {
      hash: "#/municipio/3550308",
      titulo: /município 3550308/i,
      descricao: /IBGE 3550308/,
    },
    {
      hash: "#/exclusivos",
      titulo: /Carros exclusivos no Brasil/i,
      descricao: /Carros exclusivos/i,
    },
    {
      hash: "#/ranking/municipios",
      titulo: /Ranking de municípios/i,
      descricao: /frota de veículos/i,
    },
    {
      hash: "#/ranking/estados",
      titulo: /Ranking de estados/i,
      descricao: /SENATRAN/,
    },
    {
      hash: "#/ranking",
      titulo: /Ranking de marcas e modelos/i,
      descricao: /marcas e modelos/i,
    },
    {
      hash: "#/regiao/sudeste",
      titulo: /Região Sudeste/i,
      descricao: /Região Sudeste/i,
    },
    {
      hash: "#/destaques",
      titulo: /Destaques da frota/i,
      descricao: /Pesquisa avançada/i,
    },
    {
      hash: "#/comparar",
      titulo: /Comparar frota entre cidades/i,
      descricao: /cidade/i,
    },
    {
      hash: "#/pesquisa",
      titulo: /Pesquisar quantos carros tem/i,
      descricao: /sem cruzamentos/,
    },
    {
      hash: "#/sobre",
      titulo: /Sobre os dados SENATRAN/i,
      descricao: /Ministério dos Transportes/,
    },
    {
      hash: "#/marca/ferrari",
      titulo: /Quantas Ferraris/i,
      descricao: /Ferrari/,
    },
    {
      hash: "#/modelo/vw/gol",
      titulo: /Quantos Vw Gol/i,
      descricao: /Vw Gol|SENATRAN/,
    },
  ];

  it("gera frases distintas alinhadas a buscas reais", () => {
    const titulos = new Set<string>();
    for (const c of casos) {
      const f = frasesSeoPorRota(lerRota(c.hash));
      expect(f.titulo, c.hash).toMatch(c.titulo);
      expect(f.descricao, c.hash).toMatch(c.descricao);
      expect(f.ogTitle).toBe(f.titulo);
      expect(f.ogDescription).toBe(f.descricao);
      expect(f.hash.startsWith("#/")).toBe(true);
      titulos.add(f.titulo);
    }
    expect(titulos.size).toBe(casos.length);
  });

  it("enriquece município com nome e total reais (total na description)", () => {
    const f = frasesSeoPorRota(lerRota("#/municipio/3509502"), {
      nomeMunicipio: "Campinas",
      uf: "SP",
      totalVeiculos: 500_000,
    });
    expect(f.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(f.titulo).toMatch(/Campinas \(SP\)/);
    expect(f.titulo).not.toMatch(/\sFrota de(\s|–|$)/u);
    expect(f.descricao).toMatch(/500\.000/);
  });

  it("exclusivos diferencia carros e motos sem misturar segmentos", () => {
    const carros = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
    });
    expect(carros.titulo).toMatch(/Carros exclusivos/i);
    expect(carros.titulo).not.toMatch(/Motos/i);
    expect(carros.descricao).toMatch(/sem misturar com motos/i);
    expect(carros.descricao).not.toMatch(/Motos exclusivas/i);
    expect(carros.hash).toBe("#/exclusivos");

    const motos = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
    });
    expect(motos.titulo).toMatch(/Motos exclusivas/i);
    expect(motos.titulo).not.toMatch(/Carros/i);
    expect(motos.descricao).toMatch(/sem misturar com carros/i);
    expect(motos.descricao).not.toMatch(/Carros exclusivos/i);
    expect(motos.hash).toBe("#/exclusivos?cat=motos-exclusivas");
    expect(motos.titulo).not.toBe(carros.titulo);
    expect(motos.descricao).not.toBe(carros.descricao);
  });
});

describe("JSON-LD BreadcrumbList / Dataset", () => {
  it("jsonLdBreadcrumbBusca numera position/name/item", () => {
    const ld = jsonLdBreadcrumbBusca([
      { nome: "Início", url: "https://example/#/" },
      { nome: "Brasil", url: "https://example/#/brasil" },
      { nome: "Região Sul", url: "https://example/#/regiao/sul" },
    ]);
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement).toHaveLength(3);
    expect(ld.itemListElement[0]).toEqual({
      "@type": "ListItem",
      position: 1,
      name: "Início",
      item: "https://example/#/",
    });
    expect(ld.itemListElement[1]!.position).toBe(2);
    expect(ld.itemListElement[1]!.name).toBe("Brasil");
    expect(ld.itemListElement[2]).toMatchObject({
      "@type": "ListItem",
      position: 3,
      name: "Região Sul",
      item: "https://example/#/regiao/sul",
    });
  });

  it("jsonLdDatasetBusca cita SENATRAN/Ministério e IBGE sem inventar totais", () => {
    const ds = jsonLdDatasetBusca();
    expect(ds["@type"]).toBe("Dataset");
    expect(String(ds.description)).toMatch(/Ministério dos Transportes/);
    expect(String(ds.description)).toMatch(/5\.570/);
    expect(ds.temporalCoverage).toBeUndefined();
    const criadores = (
      ds.creator as { name: string; alternateName?: string }[]
    ).map((c) => c.name);
    expect(criadores).toEqual(["SENATRAN", "IBGE"]);
    const senatran = (
      ds.creator as { name: string; alternateName?: string }[]
    ).find((c) => c.name === "SENATRAN");
    expect(senatran?.alternateName).toMatch(/Ministério dos Transportes/);

    const comMes = jsonLdDatasetBusca({ competencia: "2026-10" });
    expect(comMes.temporalCoverage).toBe("2026-10");
    expect(
      jsonLdDatasetBusca({ competencia: "invalido" }).temporalCoverage,
    ).toBe(undefined);
  });
});
