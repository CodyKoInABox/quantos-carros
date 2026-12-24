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
  it("município sem total não inventa número", () => {
    const t = tituloMunicipioBusca("Campinas", "SP");
    expect(t).toMatch(/Quantos carros tem em Campinas \(SP\)\?/i);
    expect(t).toContain(NOME_SITE);
    expect(t).not.toMatch(/\d{3}/); // sem frota inventada
    expect(descricaoMunicipioBusca("Campinas", "SP")).not.toMatch(
      /Frota de [\d.]/,
    );
  });

  it("município com total real inclui a frota formatada", () => {
    const t = tituloMunicipioBusca("Campinas", "SP", 1_234_567);
    expect(t).toMatch(/Frota de 1\.234\.567 veículos/);
    const d = descricaoMunicipioBusca("Campinas", "SP", 1_234_567);
    expect(d).toMatch(/1\.234\.567/);
    expect(d).toMatch(/SENATRAN/);
  });

  it("marca feminina usa Quantas + plural (Ferrari)", () => {
    const t = tituloMarcaBusca("ferrari");
    expect(t).toMatch(/Quantas Ferraris existem no Brasil/i);
    expect(descricaoMarcaBusca("Ferrari")).toMatch(/SENATRAN/);
  });

  it("marca masculina/genérica usa Quantos", () => {
    expect(tituloMarcaBusca("fiat")).toMatch(/Quantos Fiat existem no Brasil/i);
  });

  it("modelo monta pergunta natural", () => {
    const t = tituloModeloBusca("Volkswagen", "Gol");
    expect(t).toMatch(/Quantos Volkswagen Gol tem no Brasil/i);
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
      descricao: /exclusivos/i,
    },
    {
      hash: "#/ranking/municipios",
      titulo: /ranking de municípios/i,
      descricao: /frota de veículos/i,
    },
    {
      hash: "#/ranking/estados",
      titulo: /ranking de estados/i,
      descricao: /SENATRAN/,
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

  it("enriquece município com nome e total reais", () => {
    const f = frasesSeoPorRota(lerRota("#/municipio/3509502"), {
      nomeMunicipio: "Campinas",
      uf: "SP",
      totalVeiculos: 500_000,
    });
    expect(f.titulo).toMatch(/Campinas \(SP\)/);
    expect(f.titulo).toMatch(/500\.000/);
    expect(f.descricao).toMatch(/500\.000/);
  });
});

describe("JSON-LD BreadcrumbList / Dataset", () => {
  it("jsonLdBreadcrumbBusca numera posições", () => {
    const ld = jsonLdBreadcrumbBusca([
      { nome: "Início", url: "https://example/#/" },
      { nome: "Brasil", url: "https://example/#/brasil" },
    ]);
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement).toHaveLength(2);
    expect(ld.itemListElement[0]!.position).toBe(1);
    expect(ld.itemListElement[1]!.name).toBe("Brasil");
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
