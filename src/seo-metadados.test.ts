import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  DESCRICAO_HOME_BUSCA,
  TEMAS_BRASIL_SEO,
  TEMAS_ESTADO_REGIAO_SEO,
  TEMAS_MUNICIPIO_SEO,
  TITULO_HOME_BUSCA,
  descricaoExclusivosBusca,
  descricaoMarcaBusca,
  descricaoModeloBusca,
  descricaoMunicipioBusca,
  descricaoPesquisaBusca,
  eNomeSemModeloInformadoSeo,
  frasesSeoPorRota,
  hashExclusivosSeo,
  hashPesquisaSeo,
  jsonLdBreadcrumbBusca,
  jsonLdDatasetBusca,
  locativoEstadoSeo,
  locativoRegiaoSeo,
  lugarExclusivosSeo,
  nomeModeloSeoSeguro,
  pluralMarcaSeo,
  rotuloBreadcrumbBrasilTema,
  rotuloBreadcrumbEstadoRegiaoTema,
  rotuloSlugSeo,
  sanitizarConsultaPesquisaSeo,
  temaBrasilDoHash,
  temaEstadoDoHash,
  temaRegiaoDoHash,
  tituloExclusivosBusca,
  tituloMarcaBusca,
  tituloModeloBusca,
  tituloMunicipioBusca,
  tituloPesquisaBusca,
  comparativoRankingTerritorioSeo,
  cortarDescricaoSeo,
  descricaoMunicipiosEstadoBusca,
  descricaoRankingMmBusca,
  descricaoRankingTerritorioBusca,
  exclusivasRankingMmSeoValido,
  hashEstadoMunicipiosSeo,
  hashRankingMmSeo,
  indicadorMunicipiosEstadoSeoValido,
  limparFinalDescricaoSeo,
  porteRankingSeoValido,
  rankingFiltroExtraDoHash,
  hashRankingTerritorioSeo,
  rankingOrdemAscDoHash,
  rankingOrdemDescDoHash,
  recorteRankingSeo,
  tituloJaIncluiEscopoSeo,
  tituloMunicipiosEstadoBusca,
  tituloRankingMmBusca,
  tituloRankingTerritorioBusca,
  urlCanonicoBrasil,
  urlCanonicoBrasilTema,
  urlCanonicoCompararSeo,
  urlCanonicoEstado,
  urlCanonicoEstadoTema,
  urlCanonicoExclusivosSeo,
  urlCanonicoPesquisaSeo,
  urlCanonicoRankingMmSeo,
  urlCanonicoRankingTerritorioSeo,
  urlCanonicoRegiao,
  urlCanonicoRegiaoTema,
  type ContextoSeoMetadados,
} from "./seo-metadados";
import {
  LIMITE_DESC_MAX,
  LIMITE_DESC_MAX_PADRAO,
  LIMITE_DESC_MIN,
  LIMITE_TITULO_SEO,
  filtrosMunicipiosEstadoDoHash,
  filtrosRankingDoHash,
  inserirEscopoNoTituloSeo,
  metaPorRota,
  sanitizarDescricaoSeo,
  tituloDocumentRankingTerritorio,
} from "./seo-meta";
import { NOME_SITE, TITULO_MAPA } from "./titulos";

/** Última palavra sem pontuação — para assert de fim limpo. */
function ultimaPalavraSeo(texto: string): string {
  const t = texto.trim().replace(/[.,;:!?…]+$/u, "");
  return (t.split(/\s+/u).at(-1) ?? "").toLowerCase();
}

const PREPOSICOES_SOLTAS_SEO = new Set([
  "de",
  "da",
  "do",
  "dos",
  "das",
  "em",
  "e",
  "com",
  "para",
  "por",
  "na",
  "no",
  "nas",
  "nos",
  "a",
  "o",
  "as",
  "os",
]);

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

  it('nunca inclui "Sem modelo informado" em título/description de modelo', () => {
    const t = tituloModeloBusca("Ferrari", "Sem modelo informado");
    expect(t).not.toMatch(/Sem modelo informado/i);
    expect(t).toMatch(/Quantos Ferrari existem no Brasil/i);
    const d = descricaoModeloBusca("Ferrari", "Sem modelo informado");
    expect(d).not.toMatch(/Sem modelo informado/i);
    const composto = tituloModeloBusca(
      "Bugatti",
      "Bugatti Sem modelo informado",
    );
    expect(composto).not.toMatch(/Sem modelo informado/i);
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
      titulo: /maior frota/i,
      descricao: /maior frota|frota total/i,
    },
    {
      hash: "#/ranking/estados",
      titulo: /maior frota/i,
      descricao: /maior frota|frota total/i,
    },
    {
      hash: "#/ranking",
      titulo: /Ranking de marcas e modelos de carros/i,
      descricao: /marcas e modelos de carros/i,
    },
    {
      hash: "#/regiao/sudeste",
      titulo: /Região Sudeste/i,
      descricao: /Região Sudeste/i,
    },
    {
      hash: "#/destaques",
      titulo: /Destaques da frota de carros/i,
      descricao: /Pesquisa avançada/i,
    },
    {
      hash: "#/comparar",
      titulo: /Comparar frota de carros entre cidades/i,
      descricao: /cidade/i,
    },
    {
      hash: "#/comparar/estados",
      titulo: /Comparar frota de carros entre estados/i,
      descricao: /estados/i,
    },
    {
      hash: "#/comparar/regioes",
      titulo: /Comparar frota de carros entre regiões/i,
      descricao: /regiões/i,
    },
    {
      hash: "#/comparar/marcas",
      titulo: /Comparar marcas e modelos de carros/i,
      descricao: /marcas e modelos de carros/i,
    },
    {
      hash: "#/comparar/modelos",
      titulo: /Comparar modelos de carros/i,
      descricao: /modelos de carros/i,
    },
    {
      hash: "#/favoritos",
      titulo: /Favoritos da frota de carros/i,
      descricao: /favoritos/i,
    },
    {
      hash: "#/pesquisa",
      titulo: /Pesquisar quantos carros tem/i,
      descricao: /cidade|estado|marca|SENATRAN|IBGE/i,
    },
    {
      hash: "#/sobre",
      titulo: /Sobre a frota de carros|Sobre os dados SENATRAN/i,
      descricao: /Ministério dos Transportes|SENATRAN|IBGE|GPL-3\.0/i,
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

  it("description de #/sobre evita jargão interno e cabe inteira (≤150)", () => {
    const desc = frasesSeoPorRota(lerRota("#/sobre")).descricao;
    expect(desc).toMatch(/SENATRAN/i);
    expect(desc).toMatch(/IBGE/i);
    expect(desc).toMatch(/GPL-3\.0/);
    expect(desc).toMatch(/Ministério dos Transportes/);
    expect(desc).not.toMatch(/planilhas por dimensão/i);
    expect(desc).not.toMatch(/cruzamento individual/i);
    expect(desc.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(desc.length).toBeLessThanOrEqual(150);
    expect(desc).toBe(sanitizarDescricaoSeo(desc, LIMITE_DESC_MAX));
  });

  it("descriptions de marcas/modelos mencionam SENATRAN uma vez só", () => {
    const marcas = descricaoRankingMmBusca(null, { tipoRankingMm: "marcas" });
    const modelos = descricaoRankingMmBusca(null, {
      tipoRankingMm: "modelos",
    });
    expect(marcas).toContain("dados oficiais da SENATRAN");
    expect(modelos).toContain("dados oficiais da SENATRAN");
    expect(marcas).not.toMatch(/SENATRAN[\s\S]*SENATRAN/);
    expect(modelos).not.toMatch(/SENATRAN[\s\S]*SENATRAN/);
    expect(marcas).not.toContain("frota SENATRAN");
    expect(modelos).not.toContain("frota SENATRAN");

    const viaRotaMarcas = frasesSeoPorRota(lerRota("#/ranking"), {
      tipoRankingMm: "marcas",
    }).descricao;
    const viaRotaModelos = frasesSeoPorRota(lerRota("#/ranking"), {
      tipoRankingMm: "modelos",
    }).descricao;
    expect(viaRotaMarcas).toBe(marcas);
    expect(viaRotaModelos).toBe(modelos);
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
    // "Quantos Carros" (sufixo do site) contém "Carros"; o segmento é a cabeça.
    expect(motos.titulo).not.toMatch(/Carros exclusivos/i);
    expect(motos.descricao).toMatch(/sem misturar com carros/i);
    expect(motos.descricao).not.toMatch(/Carros exclusivos/i);
    expect(motos.hash).toBe("#/exclusivos?cat=motos-exclusivas");
    expect(motos.titulo).not.toBe(carros.titulo);
    expect(motos.descricao).not.toBe(carros.descricao);
  });
});

describe("seo-metadados — exclusivos com filtros territoriais", () => {
  it("lugarExclusivosSeo prioriza município › UF › região › Brasil", () => {
    expect(
      lugarExclusivosSeo({
        nomeMunicipio: "Curitiba",
        uf: "PR",
        cidadeExclusivos: "4106902",
      }),
    ).toBe("em Curitiba (PR)");
    expect(lugarExclusivosSeo({ uf: "SP" })).toBe("em SP");
    expect(
      lugarExclusivosSeo({
        regiaoExclusivos: "sul",
        nomeRegiaoExclusivos: "Sul",
      }),
    ).toBe("no Sul");
    expect(lugarExclusivosSeo({ regiaoExclusivos: "centro-oeste" })).toBe(
      "no Centro-Oeste",
    );
    expect(lugarExclusivosSeo({})).toBe("no Brasil");
    // Código IBGE sem mapa: fallback limpo (UF se houver, senão Brasil).
    expect(lugarExclusivosSeo({ cidadeExclusivos: "4106902" })).toBe(
      "no Brasil",
    );
    expect(lugarExclusivosSeo({ cidadeExclusivos: "4106902", uf: "PR" })).toBe(
      "em PR",
    );
    expect(lugarExclusivosSeo({ cidadeExclusivos: "Curitiba" })).toBe(
      "em Curitiba",
    );
  });

  it("títulos naturais refletem cidade, UF, região e separam carros/motos", () => {
    const curitiba = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
      nomeMunicipio: "Curitiba",
      uf: "PR",
      cidadeExclusivos: "4106902",
    });
    expect(curitiba.titulo).toBe(
      "Carros exclusivos em Curitiba (PR) – Quantos Carros",
    );
    expect(curitiba.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(curitiba.titulo).not.toMatch(/Motos/i);
    expect(curitiba.descricao).toMatch(/Carros exclusivos em Curitiba \(PR\)/i);
    expect(curitiba.descricao).toMatch(/sem misturar com motos/i);
    expect(curitiba.descricao).not.toMatch(/Motos exclusivas/i);
    expect(curitiba.ogTitle).toBe(curitiba.titulo);
    expect(curitiba.ogDescription).toBe(curitiba.descricao);
    expect(curitiba.hash).toBe("#/exclusivos?cidade=4106902");

    const motosSp = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
      uf: "SP",
    });
    expect(motosSp.titulo).toBe("Motos exclusivas em SP – Quantos Carros");
    expect(motosSp.titulo).not.toMatch(/Carros exclusivos/i);
    expect(motosSp.descricao).toMatch(/Motos exclusivas em SP/i);
    expect(motosSp.descricao).toMatch(/sem misturar com carros/i);
    expect(motosSp.descricao).not.toMatch(/Carros exclusivos/i);
    expect(motosSp.hash).toBe("#/exclusivos?cat=motos-exclusivas&uf=sp");

    const carrosSul = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
      regiaoExclusivos: "sul",
    });
    expect(carrosSul.titulo).toBe("Carros exclusivos no Sul – Quantos Carros");
    expect(carrosSul.titulo).not.toMatch(/Motos/i);
    expect(carrosSul.hash).toBe("#/exclusivos?regiao=sul");

    const motosBr = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
    });
    expect(motosBr.titulo).toBe("Motos exclusivas no Brasil – Quantos Carros");
    expect(motosBr.titulo).not.toMatch(/Carros exclusivos/i);
    expect(motosBr.hash).toBe("#/exclusivos?cat=motos-exclusivas");
  });

  it("hashExclusivosSeo / tituloExclusivosBusca não misturam segmentos", () => {
    expect(
      hashExclusivosSeo({
        grupoExclusivo: "carros",
        cidadeExclusivos: "3550308",
      }),
    ).toBe("#/exclusivos?cidade=3550308");
    expect(
      hashExclusivosSeo({ grupoExclusivo: "motos", regiaoExclusivos: "norte" }),
    ).toBe("#/exclusivos?cat=motos-exclusivas&regiao=norte");

    const tCarros = tituloExclusivosBusca({
      grupoExclusivo: "carros",
      uf: "RJ",
    });
    const tMotos = tituloExclusivosBusca({
      grupoExclusivo: "motos",
      uf: "RJ",
    });
    expect(tCarros).toMatch(/^Carros exclusivos em RJ/);
    expect(tCarros).not.toMatch(/Motos/i);
    expect(tMotos).toMatch(/^Motos exclusivas em RJ/);
    expect(tMotos).not.toMatch(/Carros exclusivos/i);
    expect(
      descricaoExclusivosBusca({ grupoExclusivo: "carros", uf: "RJ" }),
    ).not.toMatch(/Motos exclusivas/i);
    expect(
      descricaoExclusivosBusca({ grupoExclusivo: "motos", uf: "RJ" }),
    ).not.toMatch(/Carros exclusivos/i);
  });

  it("?marca= reflete no título/hash sem misturar carros e motos", () => {
    const carros = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
      marcaExclusivos: "ferrari",
      nomeMarca: "Ferrari",
      uf: "SP",
    });
    expect(carros.titulo).toMatch(/Carros exclusivos Ferrari em SP/i);
    expect(carros.titulo).not.toMatch(/Motos/i);
    expect(carros.descricao).toMatch(/Carros exclusivos Ferrari em SP/i);
    expect(carros.descricao).toMatch(/sem misturar com motos/i);
    expect(carros.descricao).not.toMatch(/Motos exclusivas/i);
    expect(carros.hash).toBe("#/exclusivos?marca=ferrari&uf=sp");

    const motos = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
      marcaExclusivos: "ducati",
      cidadeExclusivos: "4106902",
      nomeMunicipio: "Curitiba",
      uf: "PR",
    });
    expect(motos.titulo).toMatch(/Motos exclusivas Ducati em Curitiba \(PR\)/i);
    expect(motos.titulo).not.toMatch(/Carros exclusivos/i);
    expect(motos.descricao).toMatch(/sem misturar com carros/i);
    expect(motos.descricao).not.toMatch(/Carros exclusivos/i);
    expect(motos.hash).toBe(
      "#/exclusivos?cat=motos-exclusivas&marca=ducati&cidade=4106902",
    );

    // Combinações de parâmetros: cat × cidade × uf × regiao × marca.
    const combos: ContextoSeoMetadados[] = [
      { grupoExclusivo: "carros", marcaExclusivos: "porsche" },
      {
        grupoExclusivo: "motos",
        marcaExclusivos: "harley-davidson",
        regiaoExclusivos: "sul",
      },
      {
        grupoExclusivo: "carros",
        marcaExclusivos: "lamborghini",
        cidadeExclusivos: "Curitiba",
        uf: "PR",
      },
      { grupoExclusivo: "motos", uf: "RJ", marcaExclusivos: "triumph" },
    ];
    for (const ctx of combos) {
      const f = frasesSeoPorRota(lerRota("#/exclusivos"), ctx);
      const t = f.titulo + " " + f.descricao + " " + f.hash;
      if (ctx.grupoExclusivo === "motos") {
        expect(t).toMatch(/Motos exclusivas/i);
        expect(t).not.toMatch(/Carros exclusivos/i);
        expect(f.hash).toContain("cat=motos-exclusivas");
      } else {
        expect(t).toMatch(/Carros exclusivos/i);
        expect(t).not.toMatch(/Motos exclusivas/i);
        expect(f.hash).not.toContain("motos-exclusivas");
      }
      expect(t).not.toMatch(/Sem modelo informado/i);
    }
  });
});

describe("seo-metadados — pesquisa com ?q=", () => {
  it("sanitizarConsultaPesquisaSeo limpa controles e respeita o teto", () => {
    expect(sanitizarConsultaPesquisaSeo("  Ferrari   em Curitiba ")).toBe(
      "Ferrari em Curitiba",
    );
    expect(sanitizarConsultaPesquisaSeo("a\u0000b\nc")).toBe("abc");
    expect(sanitizarConsultaPesquisaSeo("")).toBe("");
    const longa = "palavra ".repeat(30).trim();
    const s = sanitizarConsultaPesquisaSeo(longa, 40);
    expect(s.length).toBeLessThanOrEqual(40);
    expect(s).not.toMatch(/\s$/);
  });

  it("reflete a consulta no título, description, OG e hash", () => {
    const f = frasesSeoPorRota(lerRota("#/pesquisa"), {
      consultaPesquisa: "Ferrari em Curitiba",
    });
    expect(f.titulo).toBe("Pesquisa: Ferrari em Curitiba – Quantos Carros");
    expect(f.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(f.descricao).toMatch(/Ferrari em Curitiba/);
    expect(f.descricao).toMatch(/SENATRAN/);
    expect(f.ogTitle).toBe(f.titulo);
    expect(f.ogDescription).toBe(f.descricao);
    expect(f.hash).toBe("#/pesquisa?q=Ferrari%20em%20Curitiba");
  });

  it("consulta vazia mantém a frase genérica de pesquisa", () => {
    const f = frasesSeoPorRota(lerRota("#/pesquisa"), { consultaPesquisa: "" });
    expect(f.titulo).toMatch(/Pesquisar quantos carros tem/i);
    expect(f.hash).toBe("#/pesquisa");
    expect(f.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/pesquisa/",
    );
    expect(tituloPesquisaBusca("   ")).toMatch(/Pesquisar quantos carros tem/i);
    const hubDesc = descricaoPesquisaBusca("");
    expect(hubDesc).toMatch(/cidade/i);
    expect(hubDesc).toMatch(/estado/i);
    expect(hubDesc).toMatch(/marca/i);
    expect(hubDesc).toMatch(/modelo/i);
    expect(hubDesc).toMatch(/SENATRAN/i);
    expect(hubDesc).toMatch(/IBGE/i);
    expect(hubDesc).not.toMatch(/dimensão SENATRAN/i);
    expect(hubDesc).not.toMatch(/sem cruzamentos/i);
    expect(hubDesc.length).toBeGreaterThanOrEqual(120);
    expect(hubDesc.length).toBeLessThanOrEqual(160);
    expect(hashPesquisaSeo("")).toBe("#/pesquisa");
  });

  it("descriptions de pesquisa evitam jargão interno (dimensão SENATRAN / sem cruzamentos)", () => {
    const hub = descricaoPesquisaBusca("");
    const comQ = descricaoPesquisaBusca("Ferrari em Curitiba");
    const filtros = descricaoPesquisaBusca({
      marcaPesquisa: "ferrari",
      nomeMarca: "Ferrari",
      localPesquisa: "uf:sp",
      nomeEstado: "São Paulo",
      uf: "SP",
    });
    const viaRota = frasesSeoPorRota(lerRota("#/pesquisa")).descricao;
    for (const d of [hub, comQ, filtros, viaRota]) {
      expect(d).not.toMatch(/dimensão SENATRAN/i);
      expect(d).not.toMatch(/sem cruzamentos/i);
      expect(d).not.toMatch(/cruzamentos inventados/i);
      expect(d).toMatch(/SENATRAN/i);
    }
    expect(comQ).toMatch(/Ferrari em Curitiba/);
    expect(filtros).toMatch(/Ferrari/);
    expect(filtros).toMatch(/São Paulo|SP/i);
  });

  it("consulta longa não estoura o limite SERP do título", () => {
    const q =
      "Ferrari vermelha turbo em Curitiba Paraná região Sul frota SENATRAN";
    const t = tituloPesquisaBusca(q);
    expect(t.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(t).toContain(NOME_SITE);
    expect(t).toMatch(/^Pesquisa:/);
  });

  it("filtros estruturados geram título natural; ?q= tem prioridade", () => {
    const marcaUf = frasesSeoPorRota(lerRota("#/pesquisa"), {
      marcaPesquisa: "ferrari",
      nomeMarca: "Ferrari",
      localPesquisa: "uf:sp",
      nomeEstado: "São Paulo",
      uf: "SP",
    });
    expect(marcaUf.titulo).toMatch(
      /Ferrari em São Paulo \(SP\).*pesquisa de frota/i,
    );
    expect(marcaUf.titulo).toContain(NOME_SITE);
    expect(marcaUf.descricao.length).toBeLessThanOrEqual(
      LIMITE_DESC_MAX_PADRAO,
    );
    expect(marcaUf.descricao).toMatch(/Ferrari/);
    expect(marcaUf.descricao).toMatch(/SENATRAN/);
    expect(marcaUf.hash).toBe("#/pesquisa?local=uf%3Asp&marca=ferrari");

    const tipoUf = frasesSeoPorRota(lerRota("#/pesquisa"), {
      tipoPesquisa: "caminhao",
      localPesquisa: "uf:pr",
      nomeEstado: "Paraná",
      uf: "PR",
    });
    expect(tipoUf.titulo).toMatch(/Caminhões no Paraná/i);
    expect(tipoUf.titulo).toMatch(/pesquisa de frota/i);
    expect(tipoUf.hash).toBe("#/pesquisa?local=uf%3Apr&tipo=caminhao");

    const marcaCidade = frasesSeoPorRota(lerRota("#/pesquisa"), {
      marcaPesquisa: "ferrari",
      nomeMarca: "Ferrari",
      localPesquisa: "municipio:3550308",
      nomeMunicipio: "São Paulo",
      uf: "SP",
    });
    expect(marcaCidade.titulo).toMatch(
      /Ferrari em São Paulo \(SP\).*pesquisa de frota/i,
    );
    expect(marcaCidade.hash).toBe(
      "#/pesquisa?local=municipio%3A3550308&marca=ferrari",
    );

    const soMarca = tituloPesquisaBusca({
      marcaPesquisa: "porsche",
      nomeMarca: "Porsche",
    });
    expect(soMarca).toMatch(/Porsche.*pesquisa de frota/i);

    // ?q= prevalece sobre filtros estruturados no título/hash.
    const comQ = frasesSeoPorRota(lerRota("#/pesquisa"), {
      consultaPesquisa: "Ferrari em Curitiba",
      marcaPesquisa: "ferrari",
      localPesquisa: "uf:pr",
    });
    expect(comQ.titulo).toBe("Pesquisa: Ferrari em Curitiba – Quantos Carros");
    expect(comQ.hash).toBe("#/pesquisa?q=Ferrari%20em%20Curitiba");

    // Fallback sem filtros.
    expect(tituloPesquisaBusca({})).toMatch(/Pesquisar quantos carros tem/i);
    expect(hashPesquisaSeo({})).toBe("#/pesquisa");
  });

  it("pesquisa nunca inclui Sem modelo informado no título/description/hash", () => {
    const f = frasesSeoPorRota(lerRota("#/pesquisa"), {
      marcaPesquisa: "ferrari",
      nomeMarca: "Ferrari",
      modeloPesquisa: "sem-modelo-informado",
      nomeModelo: "Sem modelo informado",
      localPesquisa: "uf:sp",
      nomeEstado: "São Paulo",
      uf: "SP",
    });
    expect(f.titulo).not.toMatch(/Sem modelo informado/i);
    expect(f.descricao).not.toMatch(/Sem modelo informado/i);
    expect(f.hash).not.toMatch(/sem-modelo-informado/);
    expect(f.hash).toContain("marca=ferrari");
    expect(f.titulo).toMatch(/Ferrari em São Paulo/i);
  });

  it("tipo moto não mistura copy de carros na description da pesquisa", () => {
    const f = descricaoPesquisaBusca({
      tipoPesquisa: "motocicleta",
      localPesquisa: "uf:sc",
      nomeEstado: "Santa Catarina",
      uf: "SC",
    });
    expect(f).toMatch(/Motos/i);
    expect(f).toMatch(/pesquisa de motos/i);
    expect(f).not.toMatch(/pesquisa de carros/i);
    expect(f).toMatch(/SENATRAN/);
  });
});

describe("seo-metadados — Sem modelo informado", () => {
  it("detecta canônico e composto; nomeModeloSeoSeguro omite genéricos", () => {
    expect(eNomeSemModeloInformadoSeo("Sem modelo informado")).toBe(true);
    expect(eNomeSemModeloInformadoSeo("Bugatti Sem modelo informado")).toBe(
      true,
    );
    expect(eNomeSemModeloInformadoSeo("Gol")).toBe(false);
    expect(nomeModeloSeoSeguro("Sem modelo informado", "458")).toBe("458");
    expect(
      nomeModeloSeoSeguro("Sem modelo informado", "sem-modelo-informado"),
    ).toBe("");
    expect(nomeModeloSeoSeguro("", "gol")).toBe("Gol");
  });

  it("frasesSeoPorRota de #/modelo nunca vaza Sem modelo informado", () => {
    const f = frasesSeoPorRota(
      lerRota("#/modelo/ferrari/sem-modelo-informado"),
      {
        nomeMarca: "Ferrari",
        nomeModelo: "Sem modelo informado",
      },
    );
    expect(f.titulo).not.toMatch(/Sem modelo informado/i);
    expect(f.descricao).not.toMatch(/Sem modelo informado/i);
    expect(f.ogTitle).not.toMatch(/Sem modelo informado/i);
    expect(f.ogDescription).not.toMatch(/Sem modelo informado/i);
  });
});

describe("seo-metadados — canonicals estáticos de hubs territoriais", () => {
  it("hub Brasil aponta para /brasil/", () => {
    expect(urlCanonicoBrasil()).toBe(
      "https://codykoinabox.github.io/quantos-carros/brasil/",
    );
    const f = frasesSeoPorRota(lerRota("#/brasil"));
    expect(f.hash).toBe("#/brasil");
    expect(f.url).toBe("https://codykoinabox.github.io/quantos-carros/brasil/");
  });

  it("hubs de estado (27 UFs) apontam para /estado/<uf>/", () => {
    const ufs = [
      "AC",
      "AL",
      "AM",
      "AP",
      "BA",
      "CE",
      "DF",
      "ES",
      "GO",
      "MA",
      "MG",
      "MS",
      "MT",
      "PA",
      "PB",
      "PE",
      "PI",
      "PR",
      "RJ",
      "RN",
      "RO",
      "RR",
      "RS",
      "SC",
      "SE",
      "SP",
      "TO",
    ];
    expect(ufs).toHaveLength(27);
    for (const uf of ufs) {
      expect(urlCanonicoEstado(uf), uf).toBe(
        `https://codykoinabox.github.io/quantos-carros/estado/${uf.toLowerCase()}/`,
      );
      const f = frasesSeoPorRota(lerRota(`#/estado/${uf}`));
      expect(f.url, uf).toBe(
        `https://codykoinabox.github.io/quantos-carros/estado/${uf.toLowerCase()}/`,
      );
    }
    expect(urlCanonicoEstado("sp")).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/sp/",
    );
    expect(urlCanonicoEstado("XX")).toBeUndefined();
    expect(urlCanonicoEstado("")).toBeUndefined();
  });

  it("hubs de região IBGE apontam para /regiao/<slug>/", () => {
    const regioes = ["norte", "nordeste", "sudeste", "sul", "centro-oeste"];
    for (const slug of regioes) {
      expect(urlCanonicoRegiao(slug), slug).toBe(
        `https://codykoinabox.github.io/quantos-carros/regiao/${slug}/`,
      );
      const f = frasesSeoPorRota(lerRota(`#/regiao/${slug}`));
      expect(f.url, slug).toBe(
        `https://codykoinabox.github.io/quantos-carros/regiao/${slug}/`,
      );
    }
    expect(urlCanonicoRegiao("SUDESTE")).toBe(
      "https://codykoinabox.github.io/quantos-carros/regiao/sudeste/",
    );
    expect(urlCanonicoRegiao("atlantida")).toBeUndefined();
  });

  it("temas territoriais preservam canonical estático próprio (não o hub)", () => {
    const brasilTema = frasesSeoPorRota(lerRota("#/brasil"), {
      temaBrasil: "cores",
    });
    expect(brasilTema.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/brasil/cores/",
    );
    const estadoTema = frasesSeoPorRota(lerRota("#/estado/SP"), {
      temaEstadoRegiao: "marcas",
    });
    expect(estadoTema.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/sp/marcas/",
    );
    const regiaoTema = frasesSeoPorRota(lerRota("#/regiao/sudeste"), {
      temaEstadoRegiao: "historico",
    });
    expect(regiaoTema.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/regiao/sudeste/historico/",
    );
  });
});

describe("seo-metadados — meta descriptions temáticas sem jargão interno", () => {
  const JARGAO_DESCRIPTION_PROIBIDO = [
    /f_ano_fab_mod/i,
    /ano_fabricacao/i,
    /sem cruzar outras/i,
    /sem inventar totais/i,
    /outras planilhas/i,
  ] as const;

  function assertDescricaoTematicaLimpa(desc: string, rotulo: string) {
    expect(desc.length, rotulo).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(desc.length, rotulo).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    for (const proibido of JARGAO_DESCRIPTION_PROIBIDO) {
      expect(desc, `${rotulo} contém ${proibido}`).not.toMatch(proibido);
    }
  }

  it("metaPorRota: descriptions temáticas (Brasil/estado/região/município) sem jargão de planilha", () => {
    for (const tema of TEMAS_BRASIL_SEO) {
      const meta = metaPorRota(lerRota(`#/brasil/${tema}`), {
        temaBrasil: tema,
      });
      assertDescricaoTematicaLimpa(meta.descricao, `#/brasil/${tema}`);
    }

    for (const tema of TEMAS_ESTADO_REGIAO_SEO) {
      const metaEstado = metaPorRota(lerRota(`#/estado/SP/${tema}`), {
        temaEstadoRegiao: tema,
        nomeEstado: "São Paulo",
        uf: "SP",
      });
      assertDescricaoTematicaLimpa(metaEstado.descricao, `#/estado/SP/${tema}`);

      const metaRegiao = metaPorRota(lerRota(`#/regiao/sudeste/${tema}`), {
        temaEstadoRegiao: tema,
        nomeRegiaoExclusivos: "Sudeste",
      });
      assertDescricaoTematicaLimpa(
        metaRegiao.descricao,
        `#/regiao/sudeste/${tema}`,
      );
    }

    for (const tema of TEMAS_MUNICIPIO_SEO) {
      const meta = metaPorRota(lerRota(`#/municipio/3550308/${tema}`), {
        temaMunicipio: tema,
        nomeMunicipio: "São Paulo",
        uf: "SP",
      });
      assertDescricaoTematicaLimpa(
        meta.descricao,
        `#/municipio/3550308/${tema}`,
      );
    }
  });
});

describe("seo-metadados — tema Brasil histórico", () => {
  it("TEMAS_BRASIL_SEO inclui histórico", () => {
    expect(TEMAS_BRASIL_SEO).toEqual([
      "combustivel",
      "cores",
      "ano-fabricacao",
      "tipos-de-veiculos",
      "historico",
    ]);
    expect(rotuloBreadcrumbBrasilTema("historico")).toBe("Histórico");
  });

  it("temaBrasilDoHash aceita histórico", () => {
    expect(temaBrasilDoHash("#/brasil/historico")).toBe("historico");
    expect(temaBrasilDoHash("#/BRASIL/HISTORICO/")).toBe("historico");
    expect(temaBrasilDoHash("#/brasil/historico?q=frota")).toBe("historico");
    expect(temaBrasilDoHash("#/brasil")).toBeNull();
    expect(temaBrasilDoHash("#/brasil/cores")).toBe("cores");
  });

  it("temaBrasilDoHash normaliza aliases amigáveis para o canônico", () => {
    expect(temaBrasilDoHash("#/brasil/idade")).toBe("ano-fabricacao");
    expect(temaBrasilDoHash("#/brasil/combustiveis")).toBe("combustivel");
    expect(temaBrasilDoHash("#/brasil/cor")).toBe("cores");
    expect(temaBrasilDoHash("#/brasil/tipos")).toBe("tipos-de-veiculos");
    expect(temaBrasilDoHash("#/brasil/evolucao")).toBe("historico");
    expect(urlCanonicoBrasilTema(temaBrasilDoHash("#/brasil/idade")!)).toBe(
      "https://codykoinabox.github.io/quantos-carros/brasil/ano-fabricacao/",
    );
    expect(urlCanonicoBrasilTema(temaBrasilDoHash("#/brasil/tipos")!)).toBe(
      "https://codykoinabox.github.io/quantos-carros/brasil/tipos-de-veiculos/",
    );
    expect(
      frasesSeoPorRota(lerRota("#/brasil/idade"), {
        temaBrasil: temaBrasilDoHash("#/brasil/idade")!,
      }).url,
    ).toMatch(/\/brasil\/ano-fabricacao\/$/);
  });

  it("canonical de histórico aponta para /brasil/historico/", () => {
    expect(urlCanonicoBrasilTema("historico")).toBe(
      "https://codykoinabox.github.io/quantos-carros/brasil/historico/",
    );
    expect(urlCanonicoBrasilTema("cores")).toBe(
      "https://codykoinabox.github.io/quantos-carros/brasil/cores/",
    );
  });

  it("frasesSeoPorRota cobre evolução/histórico da frota no Brasil", () => {
    const hist = frasesSeoPorRota(lerRota("#/brasil"), {
      temaBrasil: "historico",
    });
    expect(hist.titulo).toMatch(/evolução da frota de veículos no Brasil/i);
    expect(hist.descricao).toMatch(/histórico de carros no Brasil/i);
    expect(hist.descricao).toMatch(/SENATRAN/i);
    expect(hist.titulo + hist.descricao).not.toMatch(/\d{1,3}(?:\.\d{3})+/);
    expect(hist.url).toMatch(/\/brasil\/historico\/$/);
    expect(hist.hash).toBe("#/brasil/historico");
  });
});

describe("seo-metadados — temas estado/região exclusivos e histórico", () => {
  it("TEMAS_ESTADO_REGIAO_SEO inclui exclusivos e histórico", () => {
    expect(TEMAS_ESTADO_REGIAO_SEO).toEqual([
      "combustivel",
      "cores",
      "ano-fabricacao",
      "tipos-de-veiculos",
      "marcas",
      "modelos",
      "exclusivos",
      "historico",
    ]);
    expect(rotuloBreadcrumbEstadoRegiaoTema("exclusivos")).toBe("Exclusivos");
    expect(rotuloBreadcrumbEstadoRegiaoTema("historico")).toBe("Histórico");
  });

  it("temaEstadoDoHash / temaRegiaoDoHash aceitam exclusivos e histórico", () => {
    expect(temaEstadoDoHash("#/estado/SP/exclusivos")).toBe("exclusivos");
    expect(temaEstadoDoHash("#/estado/rj/historico")).toBe("historico");
    expect(temaEstadoDoHash("#/estado/SP/exclusivos?q=ferrari")).toBe(
      "exclusivos",
    );
    expect(temaRegiaoDoHash("#/regiao/sudeste/exclusivos")).toBe("exclusivos");
    expect(temaRegiaoDoHash("#/regiao/nordeste/historico")).toBe("historico");
    expect(temaEstadoDoHash("#/estado/SP")).toBeNull();
    expect(temaRegiaoDoHash("#/regiao/sul")).toBeNull();
  });

  it("temaEstadoDoHash / temaRegiaoDoHash normalizam aliases amigáveis", () => {
    expect(temaEstadoDoHash("#/estado/SP/combustiveis")).toBe("combustivel");
    expect(temaEstadoDoHash("#/estado/SP/idade")).toBe("ano-fabricacao");
    expect(temaRegiaoDoHash("#/regiao/sudeste/evolucao")).toBe("historico");
    expect(temaRegiaoDoHash("#/regiao/sudeste/cor")).toBe("cores");
    expect(
      urlCanonicoEstadoTema(
        "SP",
        temaEstadoDoHash("#/estado/SP/combustiveis")!,
      ),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/sp/combustivel/",
    );
    expect(
      urlCanonicoRegiaoTema(
        "sudeste",
        temaRegiaoDoHash("#/regiao/sudeste/evolucao")!,
      ),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/regiao/sudeste/historico/",
    );
  });

  it("canonicals de exclusivos/histórico apontam para URLs estáticas reais", () => {
    expect(urlCanonicoEstadoTema("SP", "exclusivos")).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/sp/",
    );
    expect(urlCanonicoEstadoTema("SP", "historico")).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/sp/historico/",
    );
    expect(urlCanonicoEstadoTema("SP", "cores")).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/sp/cores/",
    );
    expect(urlCanonicoRegiaoTema("sudeste", "exclusivos")).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/regiao/sudeste/",
    );
    expect(urlCanonicoRegiaoTema("sudeste", "historico")).toBe(
      "https://codykoinabox.github.io/quantos-carros/regiao/sudeste/historico/",
    );
  });

  it("frasesSeoPorRota usa preposição locativa correta em exclusivos/histórico", () => {
    expect(locativoEstadoSeo("São Paulo", "SP")).toBe("em São Paulo");
    expect(locativoEstadoSeo("Rio de Janeiro", "RJ")).toBe("no Rio de Janeiro");
    expect(locativoEstadoSeo("Bahia", "BA")).toBe("na Bahia");
    expect(locativoRegiaoSeo("Sudeste")).toBe("no Sudeste");

    const excSp = frasesSeoPorRota(lerRota("#/estado/SP"), {
      temaEstadoRegiao: "exclusivos",
      nomeEstado: "São Paulo",
    });
    expect(excSp.titulo).toMatch(/exclusivos em São Paulo/i);
    expect(excSp.descricao).toMatch(/em São Paulo/i);
    expect(excSp.url).toMatch(/\/exclusivos\/carros\/sp\/$/);
    expect(excSp.hash).toBe("#/estado/SP/exclusivos");

    const histSudeste = frasesSeoPorRota(lerRota("#/regiao/sudeste"), {
      temaEstadoRegiao: "historico",
    });
    expect(histSudeste.titulo).toMatch(/evolução da frota no Sudeste/i);
    expect(histSudeste.descricao).toMatch(/no Sudeste/i);
    expect(histSudeste.url).toMatch(/\/regiao\/sudeste\/historico\/$/);
    expect(histSudeste.hash).toBe("#/regiao/sudeste/historico");

    const histBa = frasesSeoPorRota(lerRota("#/estado/BA"), {
      temaEstadoRegiao: "historico",
      nomeEstado: "Bahia",
    });
    expect(histBa.titulo).toMatch(/na Bahia/i);
    expect(histBa.url).toMatch(/\/estado\/ba\/historico\/$/);
  });
});

describe("seo-metadados — canonicals estáticos de rankings", () => {
  it("hub padrão (frota total) ≠ tipo=automovel (só carros)", () => {
    const hubMun = frasesSeoPorRota(lerRota("#/ranking/municipios"));
    expect(hubMun.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-maior-frota/",
    );
    expect(hubMun.titulo).toMatch(/maior frota de veículos/i);
    expect(hubMun.descricao).toMatch(/frota total/i);
    expect(hubMun.titulo).not.toMatch(/mais carros/i);

    const carrosMun = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      tipoRanking: "automovel",
    });
    expect(carrosMun.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-mais-carros/",
    );
    expect(carrosMun.titulo).toMatch(/mais (carros|automóveis)/i);

    const hubEst = frasesSeoPorRota(lerRota("#/ranking/estados"));
    expect(hubEst.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-maior-frota/",
    );
    expect(hubEst.titulo).toMatch(/maior frota de veículos/i);
    expect(hubEst.descricao).toMatch(/frota total/i);
    expect(hubEst.titulo).not.toMatch(/mais carros/i);

    const carrosEst = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      tipoRanking: "automovel",
    });
    expect(carrosEst.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-mais-carros/",
    );
    expect(carrosEst.titulo).toMatch(/mais (carros|automóveis)/i);
  });

  it("mapeia hubs e filtros conhecidos para /rankings/<slug>/", () => {
    // Hub padrão = frota total → *-maior-frota (não *-mais-carros).
    expect(urlCanonicoRankingTerritorioSeo("municipios")).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-maior-frota/",
    );
    // `tipo=total` vira null no recorte — mesmo canonical da frota total.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "total",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-maior-frota/",
    );
    // Automóveis explícitos → *-mais-carros.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "automovel",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-mais-carros/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "automoveis-por-mil",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/carros-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-veiculos-por-habitante/",
    );
    // `tipo=total` vira null no recorte — mesmo canonical da frota total.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
        tipoRanking: "total",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-veiculos-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
        tipoRanking: "automovel",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/carros-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "motocicleta",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-mais-motos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "motocicletas-por-mil",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/motos-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
        tipoRanking: "motocicleta",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/motos-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-mais-caminhoes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "caminhonete",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-mais-caminhonetes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "onibus",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-mais-onibus/",
    );

    expect(urlCanonicoRankingTerritorioSeo("estados")).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-maior-frota/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "total",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-maior-frota/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "automovel",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-mais-carros/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "automoveis-por-mil",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-carros-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-veiculos-por-habitante/",
    );
    // `tipo=total` vira null no recorte — mesmo canonical da frota total.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
        tipoRanking: "total",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-veiculos-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
        tipoRanking: "automovel",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-carros-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "motocicleta",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-mais-motos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "motocicletas-por-mil",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-motos-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
        tipoRanking: "motocicleta",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-motos-por-habitante/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", { tipoRanking: "caminhao" }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-mais-caminhoes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "caminhonete",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-mais-caminhonetes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", { tipoRanking: "onibus" }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-mais-onibus/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "eletricos",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-veiculos-eletricos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "eletricos",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-veiculos-eletricos/",
    );
    // `eletricos` zera tipo (SO_TOTAL) — `tipo=` no hash não muda o canonical.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "eletricos",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-veiculos-eletricos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "crescimento",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-crescimento-frota/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "crescimento",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-crescimento-frota/",
    );
    // `crescimento` zera tipo (SO_TOTAL) — `tipo=` no hash não muda o canonical.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "crescimento",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-crescimento-frota/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "crescimento",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-crescimento-frota/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "motos-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-motos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "motos-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-motos/",
    );
    // `motos-pct` zera tipo (SO_TOTAL) — `tipo=` no hash não muda o canonical.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "motos-pct",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-motos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "motos-pct",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-motos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "eletricos-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-eletricos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "eletricos-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-eletricos/",
    );
    // `eletricos-pct` zera tipo (SO_TOTAL) — `tipo=` no hash não muda o canonical.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "eletricos-pct",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-eletricos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "eletricos-pct",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-eletricos/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "diesel-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-diesel/",
    );
    // `diesel-pct` zera tipo (SO_TOTAL); asc → SPA; municípios → página estática.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "diesel-pct",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-diesel/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "diesel-pct",
        rankingOrdemAsc: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "diesel-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-diesel/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "flex-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-flex/",
    );
    // `flex-pct` zera tipo (SO_TOTAL); asc → SPA; municípios → página estática.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "flex-pct",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-flex/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "flex-pct",
        rankingOrdemAsc: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "flex-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-flex/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-gasolina/",
    );
    // `gasolina-pct` zera tipo (SO_TOTAL); asc → SPA; municípios → página estática.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "gasolina-pct",
        tipoRanking: "caminhao",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-gasolina/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "gasolina-pct",
        rankingOrdemAsc: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-gasolina/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "idade-media",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-frota-mais-nova/",
    );
    // idade-media + ord=valor-desc (frota mais antiga) → página estática irmã.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "idade-media",
        rankingOrdemDesc: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-frota-mais-antiga/",
    );
    // idade-media só nos estados — em municípios a SPA cai no hub padrão.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "idade-media",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-maior-frota/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "idade-media",
        rankingOrdemDesc: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-maior-frota/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-carros/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-carros/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "caminhao",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-caminhoes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "caminhao",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-caminhoes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-caminhonetes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-caminhonetes/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-onibus/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-onibus/",
    );
    // Frota total crescente (`ord=valor-asc`) → *-menos-carros.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-menos-carros/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-menos-carros/",
    );

    expect(urlCanonicoRankingMmSeo(null)).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-mais-registradas/",
    );
    expect(urlCanonicoRankingMmSeo(null, { tipoRankingMm: "marcas" })).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-mais-registradas/",
    );
    expect(urlCanonicoRankingMmSeo(null, { tipoRankingMm: "modelos" })).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-mais-registrados/",
    );
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "modelos",
        comModeloRankingMm: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-mais-registrados/",
    );
    // Marcas/modelos exclusivos (carros ≠ motos) → páginas estáticas dedicadas.
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "marcas",
        exclusivasRankingMm: "carros",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-carros-exclusivos/",
    );
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "marcas",
        exclusivasRankingMm: "motos",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-motos-exclusivas/",
    );
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "modelos",
        exclusivasRankingMm: "carros",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-carros-exclusivos/",
    );
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "modelos",
        exclusivasRankingMm: "motos",
        comModeloRankingMm: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-motos-exclusivas/",
    );
  });

  it("não mapeia quando há filtro extra ou indicador sem página estática", () => {
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "caminhao",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "crescimento",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "eletricos",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "eletricos",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "crescimento",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "motos-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "motos-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "idade-media",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    // Frota mais antiga com recorte (região/busca) → hash SPA, não a página nacional.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "idade-media",
        rankingOrdemDesc: true,
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "caminhao",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "caminhao",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    // tipo-pct de outros tipos ainda sem página estática.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "utilitario",
        indicadorRanking: "tipo-pct",
      }),
    ).toBeUndefined();
    // Ordem crescente com filtro extra / tipo / indicador → SPA.
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        tipoRanking: "caminhao",
      }),
    ).toBeUndefined();
    // tipo-pct + ord=valor-asc → SPA (igual aos irmãos automovel/caminhão).
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        tipoRanking: "caminhao",
        indicadorRanking: "tipo-pct",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        indicadorRanking: "crescimento",
      }),
    ).toBeUndefined();
    // Estados + ord=valor-asc com tipo/indicador/filtro → SPA.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        tipoRanking: "motocicleta",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        indicadorRanking: "motos-pct",
      }),
    ).toBeUndefined();
    // por-mil + tipo sem página estática → SPA (não cai em veiculos-por-habitante).
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
        tipoRanking: "caminhao",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
        tipoRanking: "onibus",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        indicadorRanking: "por-mil",
        rankingOrdemAsc: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
        tipoRanking: "caminhao",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
        tipoRanking: "onibus",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "por-mil",
        rankingOrdemAsc: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        tipoRanking: "utilitario",
      }),
    ).toBeUndefined();
    expect(urlCanonicoRankingMmSeo("sp", { tipoRankingMm: "marcas" })).toBe(
      undefined,
    );
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "marcas",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();

    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?uf=sp&tipo=caminhao",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=por-mil",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=por-mil&regiao=sudeste",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=por-mil&ord=asc",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?indicador=automoveis-por-mil",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?indicador=eletricos",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=eletricos&regiao=sudeste",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?indicador=eletricos&uf=sp",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?indicador=crescimento",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?indicador=crescimento&uf=sp",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=crescimento",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=crescimento&regiao=sudeste",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?indicador=motos-pct",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?indicador=motos-pct&uf=sp",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=motos-pct",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=motos-pct&regiao=sudeste",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?tipo=automovel&indicador=tipo-pct&regiao=sul",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?tipo=caminhao&indicador=tipo-pct&regiao=sul",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct&regiao=sul",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?tipo=onibus&indicador=tipo-pct&regiao=sul",
        "territorio",
      ),
    ).toBe(true);
    // `ord=valor-asc` / `ordem=asc` sozinhos não bloqueiam (*-menos-carros).
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?ord=valor-asc",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash("#/ranking/municipios?ordem=asc", "territorio"),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash("#/ranking/estados?ord=valor-asc", "territorio"),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash("#/ranking/estados?ordem=asc", "territorio"),
    ).toBe(false);
    expect(rankingOrdemAscDoHash("#/ranking/municipios?ord=valor-asc")).toBe(
      true,
    );
    expect(rankingOrdemAscDoHash("#/ranking/municipios?ordem=asc")).toBe(true);
    expect(rankingOrdemAscDoHash("#/ranking/estados?ord=valor-asc")).toBe(true);
    expect(rankingOrdemAscDoHash("#/ranking/estados?ordem=asc")).toBe(true);
    expect(rankingOrdemAscDoHash("#/ranking/municipios")).toBe(false);
    expect(rankingOrdemAscDoHash("#/ranking/municipios?ord=valor-desc")).toBe(
      false,
    );
    expect(rankingOrdemDescDoHash("#/ranking/estados?ord=valor-desc")).toBe(
      true,
    );
    expect(
      rankingOrdemDescDoHash(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc",
      ),
    ).toBe(true);
    expect(rankingOrdemDescDoHash("#/ranking/estados?ordem=desc")).toBe(true);
    expect(rankingOrdemDescDoHash("#/ranking/estados?ord=valor-asc")).toBe(
      false,
    );
    expect(rankingOrdemDescDoHash("#/ranking/estados")).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?ord=valor-asc&uf=sp",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?regiao=norte&ord=valor-asc",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?ord=valor-desc",
        "territorio",
      ),
    ).toBe(true);
    // idade-media + valor-desc sozinho não bloqueia (frota-mais-antiga).
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&ordem=desc",
        "territorio",
      ),
    ).toBe(false);
    // Com região/busca, continua bloqueando o canonical nacional.
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc&regiao=sul",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc&q=parana",
        "territorio",
      ),
    ).toBe(true);
    // valor-desc sem idade-media continua filtro extra.
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=crescimento&ord=valor-desc",
        "territorio",
      ),
    ).toBe(true);
    // exclusivas=carros|1|motos sozinho não bloqueia (páginas estáticas).
    expect(
      rankingFiltroExtraDoHash("#/ranking?tipo=marcas&exclusivas=1", "mm"),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash("#/ranking?tipo=marcas&exclusivas=carros", "mm"),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash("#/ranking?tipo=marcas&exclusivas=motos", "mm"),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking?tipo=modelos&exclusivas=carros",
        "mm",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1",
        "mm",
      ),
    ).toBe(false);
    // Com busca/ordem/mínimo, continua filtro extra (hash SPA).
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking?tipo=marcas&exclusivas=carros&q=ferrari",
        "mm",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking?tipo=marcas&exclusivas=motos&ord=nome-asc",
        "mm",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking?tipo=marcas&exclusivas=1&min=100",
        "mm",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking?tipo=modelos&exclusivas=carros&q=cayenne",
        "mm",
      ),
    ).toBe(true);
    expect(rankingFiltroExtraDoHash("#/ranking?tipo=modelos", "mm")).toBe(
      false,
    );
  });

  it("marcas exclusivas: título/description/canonical separam carros e motos", () => {
    expect(exclusivasRankingMmSeoValido("1")).toBe("carros");
    expect(exclusivasRankingMmSeoValido("carros")).toBe("carros");
    expect(exclusivasRankingMmSeoValido("motos")).toBe("motos");
    expect(exclusivasRankingMmSeoValido("xyz")).toBeNull();
    expect(exclusivasRankingMmSeoValido("")).toBeNull();

    const carros = {
      tipoRankingMm: "marcas" as const,
      exclusivasRankingMm: "carros" as const,
    };
    const motos = {
      tipoRankingMm: "marcas" as const,
      exclusivasRankingMm: "motos" as const,
    };

    const tCarros = tituloRankingMmBusca(null, carros);
    const dCarros = descricaoRankingMmBusca(null, carros);
    expect(tCarros).toMatch(/Marcas de carros exclusivos/i);
    expect(tCarros).not.toMatch(/motos/i);
    expect(dCarros).toMatch(/carros exclusivos/i);
    expect(dCarros).toMatch(/sem misturar motos/i);
    expect(dCarros).not.toMatch(/motos exclusivas/i);
    expect(dCarros).toMatch(/SENATRAN/);
    expect(urlCanonicoRankingMmSeo(null, carros)).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-carros-exclusivos/",
    );
    expect(hashRankingMmSeo(null, carros)).toBe(
      "#/ranking?tipo=marcas&exclusivas=1",
    );

    const tMotos = tituloRankingMmBusca(null, motos);
    const dMotos = descricaoRankingMmBusca(null, motos);
    expect(tMotos).toMatch(/Marcas de motos exclusivas/i);
    expect(tMotos).not.toMatch(/carros exclusivos/i);
    expect(dMotos).toMatch(/motos exclusivas/i);
    expect(dMotos).toMatch(/sem misturar carros/i);
    expect(dMotos).not.toMatch(/carros exclusivos/i);
    expect(dMotos).toMatch(/SENATRAN/);
    expect(urlCanonicoRankingMmSeo(null, motos)).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-motos-exclusivas/",
    );
    expect(hashRankingMmSeo(null, motos)).toBe(
      "#/ranking?tipo=marcas&exclusivas=motos",
    );

    // Sem tipo=marcas|modelos, exclusivas não cai em página estática.
    expect(
      urlCanonicoRankingMmSeo(null, { exclusivasRankingMm: "motos" }),
    ).toBeUndefined();
    // UF ou filtro extra → hash SPA.
    expect(
      urlCanonicoRankingMmSeo("sp", {
        tipoRankingMm: "marcas",
        exclusivasRankingMm: "carros",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "marcas",
        exclusivasRankingMm: "carros",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();

    const viaRotaCarros = frasesSeoPorRota(lerRota("#/ranking"), carros);
    expect(viaRotaCarros.titulo).toBe(tCarros);
    expect(viaRotaCarros.descricao).toBe(dCarros);
    expect(viaRotaCarros.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-carros-exclusivos/",
    );
    const viaRotaMotos = frasesSeoPorRota(lerRota("#/ranking"), motos);
    expect(viaRotaMotos.titulo).toBe(tMotos);
    expect(viaRotaMotos.descricao).toBe(dMotos);
    expect(viaRotaMotos.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/marcas-motos-exclusivas/",
    );
  });

  it("modelos exclusivos: título/description/canonical separam carros e motos", () => {
    const carros = {
      tipoRankingMm: "modelos" as const,
      exclusivasRankingMm: "carros" as const,
    };
    const carrosComModelo = {
      ...carros,
      comModeloRankingMm: true,
    };
    const motos = {
      tipoRankingMm: "modelos" as const,
      exclusivasRankingMm: "motos" as const,
    };
    const motosComModelo = {
      ...motos,
      comModeloRankingMm: true,
    };

    const tCarros = tituloRankingMmBusca(null, carros);
    const dCarros = descricaoRankingMmBusca(null, carros);
    expect(tCarros).toMatch(/Modelos de carros exclusivos/i);
    expect(tCarros).not.toMatch(/motos/i);
    expect(dCarros).toMatch(/modelos de carros exclusivos/i);
    expect(dCarros).toMatch(/sem misturar motos/i);
    expect(dCarros).not.toMatch(/motos exclusivas/i);
    expect(dCarros).toMatch(/SENATRAN/);
    expect(urlCanonicoRankingMmSeo(null, carros)).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-carros-exclusivos/",
    );
    expect(urlCanonicoRankingMmSeo(null, carrosComModelo)).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-carros-exclusivos/",
    );
    expect(hashRankingMmSeo(null, carros)).toBe(
      "#/ranking?tipo=modelos&exclusivas=1",
    );
    expect(hashRankingMmSeo(null, carrosComModelo)).toBe(
      "#/ranking?tipo=modelos&com_modelo=1&exclusivas=1",
    );
    // com_modelo não muda título/description.
    expect(tituloRankingMmBusca(null, carrosComModelo)).toBe(tCarros);
    expect(descricaoRankingMmBusca(null, carrosComModelo)).toBe(dCarros);

    const tMotos = tituloRankingMmBusca(null, motos);
    const dMotos = descricaoRankingMmBusca(null, motos);
    expect(tMotos).toMatch(/Modelos de motos exclusivas/i);
    expect(tMotos).not.toMatch(/carros exclusivos/i);
    expect(dMotos).toMatch(/modelos de motos exclusivas/i);
    expect(dMotos).toMatch(/sem misturar carros/i);
    expect(dMotos).not.toMatch(/carros exclusivos/i);
    expect(dMotos).toMatch(/SENATRAN/);
    expect(urlCanonicoRankingMmSeo(null, motos)).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-motos-exclusivas/",
    );
    expect(urlCanonicoRankingMmSeo(null, motosComModelo)).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-motos-exclusivas/",
    );
    expect(hashRankingMmSeo(null, motos)).toBe(
      "#/ranking?tipo=modelos&exclusivas=motos",
    );
    expect(hashRankingMmSeo(null, motosComModelo)).toBe(
      "#/ranking?tipo=modelos&com_modelo=1&exclusivas=motos",
    );

    // UF ou filtro extra → hash SPA.
    expect(
      urlCanonicoRankingMmSeo("sp", {
        tipoRankingMm: "modelos",
        exclusivasRankingMm: "carros",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingMmSeo(null, {
        tipoRankingMm: "modelos",
        exclusivasRankingMm: "motos",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();

    const viaRotaCarros = frasesSeoPorRota(lerRota("#/ranking"), carros);
    expect(viaRotaCarros.titulo).toBe(tCarros);
    expect(viaRotaCarros.descricao).toBe(dCarros);
    expect(viaRotaCarros.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-carros-exclusivos/",
    );
    const viaRotaMotos = frasesSeoPorRota(lerRota("#/ranking"), motos);
    expect(viaRotaMotos.titulo).toBe(tMotos);
    expect(viaRotaMotos.descricao).toBe(dMotos);
    expect(viaRotaMotos.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/modelos-motos-exclusivas/",
    );
  });
});

describe("seo-metadados — canonicals estáticos de pesquisa e comparar", () => {
  it("hub #/pesquisa sem q/filtros aponta para /pesquisa/", () => {
    expect(urlCanonicoPesquisaSeo()).toBe(
      "https://codykoinabox.github.io/quantos-carros/pesquisa/",
    );
    expect(urlCanonicoPesquisaSeo("")).toBe(
      "https://codykoinabox.github.io/quantos-carros/pesquisa/",
    );
    expect(urlCanonicoPesquisaSeo({ consultaPesquisa: "   " })).toBe(
      "https://codykoinabox.github.io/quantos-carros/pesquisa/",
    );
    const f = frasesSeoPorRota(lerRota("#/pesquisa"));
    expect(f.hash).toBe("#/pesquisa");
    expect(f.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/pesquisa/",
    );
  });

  it("pesquisa com q= ou filtros estruturados mantém hash SPA", () => {
    expect(urlCanonicoPesquisaSeo("Ferrari")).toBeUndefined();
    expect(urlCanonicoPesquisaSeo({ consultaPesquisa: "gol" })).toBeUndefined();
    expect(
      urlCanonicoPesquisaSeo({ marcaPesquisa: "ferrari" }),
    ).toBeUndefined();
    expect(
      urlCanonicoPesquisaSeo({ tipoPesquisa: "caminhao" }),
    ).toBeUndefined();
    expect(urlCanonicoPesquisaSeo({ localPesquisa: "uf:sp" })).toBeUndefined();
    expect(
      frasesSeoPorRota(lerRota("#/pesquisa"), {
        marcaPesquisa: "ferrari",
        localPesquisa: "uf:sp",
        nomeMarca: "Ferrari",
        nomeEstado: "São Paulo",
        uf: "SP",
      }).url,
    ).toBeUndefined();
  });

  it("hub #/comparar (cidades vazio) aponta para /comparar/", () => {
    expect(urlCanonicoCompararSeo()).toBe(
      "https://codykoinabox.github.io/quantos-carros/comparar/",
    );
    expect(urlCanonicoCompararSeo("cidades", [])).toBe(
      "https://codykoinabox.github.io/quantos-carros/comparar/",
    );
    expect(urlCanonicoCompararSeo("cidades", ["3550308"])).toBe(
      "https://codykoinabox.github.io/quantos-carros/comparar/",
    );
    const f = frasesSeoPorRota(lerRota("#/comparar"));
    expect(f.hash).toBe("#/comparar");
    expect(f.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/comparar/",
    );
  });

  it("comparar com duelo ou outras abas mantém hash SPA", () => {
    expect(
      urlCanonicoCompararSeo("cidades", ["3550308", "3304557"]),
    ).toBeUndefined();
    expect(urlCanonicoCompararSeo("estados")).toBeUndefined();
    expect(urlCanonicoCompararSeo("marcas")).toBeUndefined();
    expect(urlCanonicoCompararSeo("modelos")).toBeUndefined();
    expect(frasesSeoPorRota(lerRota("#/comparar/estados")).url).toBeUndefined();
    expect(
      frasesSeoPorRota(lerRota("#/comparar?cidades=3550308,3304557")).url,
    ).toBeUndefined();
  });
});

describe("seo-metadados — canonicals estáticos de exclusivos", () => {
  it("mapeia hubs e recortes uf/região para /exclusivos/{carros|motos}/…", () => {
    expect(urlCanonicoExclusivosSeo()).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/",
    );
    expect(urlCanonicoExclusivosSeo({ grupoExclusivo: "carros" })).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/",
    );
    expect(urlCanonicoExclusivosSeo({ grupoExclusivo: "motos" })).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/motos/",
    );
    expect(urlCanonicoExclusivosSeo({ uf: "SP" })).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/sp/",
    );
    expect(
      urlCanonicoExclusivosSeo({ grupoExclusivo: "motos", uf: "SC" }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/motos/sc/",
    );
    expect(urlCanonicoExclusivosSeo({ regiaoExclusivos: "sudeste" })).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/regiao/sudeste/",
    );
    expect(
      urlCanonicoExclusivosSeo({
        grupoExclusivo: "motos",
        regiaoExclusivos: "norte",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/motos/regiao/norte/",
    );
    // UF tem prioridade sobre região (espelha hashExclusivosSeo).
    expect(
      urlCanonicoExclusivosSeo({
        uf: "PR",
        regiaoExclusivos: "sul",
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/pr/",
    );
  });

  it("não mapeia com cidade/marca ou UF/região inválidos", () => {
    expect(
      urlCanonicoExclusivosSeo({ cidadeExclusivos: "4106902" }),
    ).toBeUndefined();
    expect(
      urlCanonicoExclusivosSeo({
        grupoExclusivo: "motos",
        cidadeExclusivos: "3550308",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoExclusivosSeo({ marcaExclusivos: "ferrari" }),
    ).toBeUndefined();
    expect(
      urlCanonicoExclusivosSeo({
        grupoExclusivo: "motos",
        marcaExclusivos: "ducati",
        uf: "SP",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoExclusivosSeo({
        marcaExclusivos: "ferrari",
        cidadeExclusivos: "4106902",
      }),
    ).toBeUndefined();
    expect(urlCanonicoExclusivosSeo({ uf: "XX" })).toBeUndefined();
    expect(
      urlCanonicoExclusivosSeo({ regiaoExclusivos: "atlantida" }),
    ).toBeUndefined();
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

describe("seo-metadados — título/description com porte e ord=valor-asc", () => {
  it("porteRankingSeoValido aceita slugs canônicos e alias 500k+", () => {
    expect(porteRankingSeoValido("ate-20k")).toBe("ate-20k");
    expect(porteRankingSeoValido("20k-100k")).toBe("20k-100k");
    expect(porteRankingSeoValido("100k-500k")).toBe("100k-500k");
    expect(porteRankingSeoValido("acima-500k")).toBe("acima-500k");
    expect(porteRankingSeoValido("500k+")).toBe("acima-500k");
    expect(porteRankingSeoValido("500k")).toBe("acima-500k");
    expect(porteRankingSeoValido("gigante")).toBeNull();
    expect(porteRankingSeoValido("")).toBeNull();
    expect(porteRankingSeoValido(null)).toBeNull();
  });

  it("comparativoRankingTerritorioSeo troca mais/maior por menos/menor", () => {
    expect(comparativoRankingTerritorioSeo(null, null, false)).toBe(
      "mais carros",
    );
    expect(comparativoRankingTerritorioSeo(null, null, true)).toBe(
      "menos carros",
    );
    expect(
      comparativoRankingTerritorioSeo("automoveis-por-mil", null, true),
    ).toMatch(/menor taxa de carros por habitante/);
    expect(comparativoRankingTerritorioSeo("motos-pct", null, true)).toMatch(
      /menor proporção de motos/,
    );
    expect(comparativoRankingTerritorioSeo("eletricos-pct", null, false)).toBe(
      "maior % de elétricos e híbridos",
    );
    expect(comparativoRankingTerritorioSeo("eletricos-pct", null, true)).toBe(
      "menor proporção de elétricos",
    );
    expect(comparativoRankingTerritorioSeo("diesel-pct", null, false)).toBe(
      "maior proporção de veículos a diesel",
    );
    expect(comparativoRankingTerritorioSeo("diesel-pct", null, true)).toBe(
      "menor proporção de veículos a diesel",
    );
    expect(comparativoRankingTerritorioSeo("flex-pct", null, false)).toBe(
      "maior proporção de veículos flex",
    );
    expect(comparativoRankingTerritorioSeo("flex-pct", null, true)).toBe(
      "menor proporção de veículos flex",
    );
    expect(comparativoRankingTerritorioSeo("gasolina-pct", null, false)).toBe(
      "maior proporção de veículos a gasolina",
    );
    expect(comparativoRankingTerritorioSeo("gasolina-pct", null, true)).toBe(
      "menor proporção de veículos a gasolina",
    );
    expect(comparativoRankingTerritorioSeo("idade-media", null, false)).toBe(
      "a frota mais nova",
    );
    expect(
      comparativoRankingTerritorioSeo("idade-media", null, false, true),
    ).toBe("a frota mais antiga");
    expect(
      tituloRankingTerritorioBusca("estados", {
        indicadorRanking: "idade-media",
      }),
    ).toMatch(/estados com a frota mais nova/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        indicadorRanking: "idade-media",
      }),
    ).toMatch(/idade média|frota mais nova/i);
    // Em municípios o indicador não existe — título/hash/canonical caem no hub.
    expect(
      tituloRankingTerritorioBusca("municipios", {
        indicadorRanking: "idade-media",
      }),
    ).toBeNull();
    expect(
      recorteRankingSeo({ indicadorRanking: "idade-media" }, "municipios"),
    ).toEqual({ indicador: null, tipo: null });
    expect(
      hashRankingTerritorioSeo("#/ranking/municipios", {
        indicadorRanking: "idade-media",
      }),
    ).toBe("#/ranking/municipios");
    expect(
      frasesSeoPorRota(lerRota("#/ranking/municipios"), {
        indicadorRanking: "idade-media",
      }),
    ).toMatchObject({
      hash: "#/ranking/municipios",
      url: "https://codykoinabox.github.io/quantos-carros/rankings/cidades-maior-frota/",
    });
    // Com filtro geo, canonical fica no hash SPA sem o indicador inválido.
    expect(
      frasesSeoPorRota(lerRota("#/ranking/municipios"), {
        indicadorRanking: "idade-media",
        rankingFiltroExtra: true,
        uf: "SP",
      }).hash,
    ).toBe("#/ranking/municipios");
    expect(
      hashRankingTerritorioSeo("#/ranking/estados", {
        indicadorRanking: "idade-media",
      }),
    ).toBe("#/ranking/estados?indicador=idade-media");
    expect(
      tituloRankingTerritorioBusca("municipios", {
        indicadorRanking: "eletricos-pct",
      }),
    ).toMatch(/cidades com maior % de elétricos e híbridos/i);
    expect(
      tituloRankingTerritorioBusca("estados", {
        indicadorRanking: "eletricos-pct",
      }),
    ).toMatch(/estados com maior % de elétricos e híbridos/i);
    expect(
      tituloRankingTerritorioBusca("estados", {
        indicadorRanking: "diesel-pct",
      }),
    ).toMatch(/estados com maior proporção de veículos a diesel/i);
    expect(
      tituloRankingTerritorioBusca("municipios", {
        indicadorRanking: "diesel-pct",
      }),
    ).toMatch(/cidades com maior proporção de veículos a diesel/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        indicadorRanking: "diesel-pct",
      }),
    ).toMatch(/proporção de veículos a diesel|diesel/i);
    expect(
      descricaoRankingTerritorioBusca("municipios", {
        indicadorRanking: "diesel-pct",
      }),
    ).toMatch(/proporção de veículos a diesel|diesel/i);
    expect(
      hashRankingTerritorioSeo("#/ranking/estados", {
        indicadorRanking: "diesel-pct",
      }),
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      hashRankingTerritorioSeo("#/ranking/municipios", {
        indicadorRanking: "diesel-pct",
      }),
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      recorteRankingSeo({ indicadorRanking: "diesel-pct" }, "municipios"),
    ).toEqual({ indicador: "diesel-pct", tipo: null });
    expect(
      tituloRankingTerritorioBusca("estados", {
        indicadorRanking: "flex-pct",
      }),
    ).toMatch(/estados com maior proporção de carros flex/i);
    expect(
      tituloRankingTerritorioBusca("municipios", {
        indicadorRanking: "flex-pct",
      }),
    ).toMatch(/cidades com maior proporção de carros flex/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        indicadorRanking: "flex-pct",
      }),
    ).toMatch(/proporção de (carros|veículos) flex|alcool-gasolina|flex/i);
    expect(
      descricaoRankingTerritorioBusca("municipios", {
        indicadorRanking: "flex-pct",
      }),
    ).toMatch(/proporção de (carros|veículos) flex|alcool-gasolina|flex/i);
    expect(
      hashRankingTerritorioSeo("#/ranking/estados", {
        indicadorRanking: "flex-pct",
      }),
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      hashRankingTerritorioSeo("#/ranking/municipios", {
        indicadorRanking: "flex-pct",
      }),
    ).toBe("#/ranking/municipios?indicador=flex-pct");
    expect(
      recorteRankingSeo({ indicadorRanking: "flex-pct" }, "municipios"),
    ).toEqual({ indicador: "flex-pct", tipo: null });
    expect(
      tituloRankingTerritorioBusca("estados", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toMatch(/estados com maior proporção de gasolina/i);
    expect(
      tituloRankingTerritorioBusca("municipios", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toMatch(/cidades com maior proporção de (veículos a )?gasolina/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toMatch(/proporção de veículos a gasolina|slug gasolina|gasolina/i);
    expect(
      descricaoRankingTerritorioBusca("municipios", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toMatch(/proporção de veículos a gasolina|slug gasolina|gasolina/i);
    expect(
      hashRankingTerritorioSeo("#/ranking/estados", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(
      hashRankingTerritorioSeo("#/ranking/municipios", {
        indicadorRanking: "gasolina-pct",
      }),
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(
      recorteRankingSeo({ indicadorRanking: "gasolina-pct" }, "municipios"),
    ).toEqual({ indicador: "gasolina-pct", tipo: null });
    expect(
      descricaoRankingTerritorioBusca("municipios", {
        indicadorRanking: "eletricos-pct",
      }),
    ).toMatch(/participação de elétricos e híbridos na frota/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        indicadorRanking: "eletricos-pct",
      }),
    ).toMatch(/participação de elétricos e híbridos na frota/i);
    expect(
      descricaoRankingTerritorioBusca("municipios", {
        indicadorRanking: "eletricos-pct",
      }),
    ).not.toMatch(/SENATRAN \(combustível\)|hash|slug|indicador=/i);
    expect(comparativoRankingTerritorioSeo("crescimento", null, true)).toMatch(
      /menor crescimento da frota/,
    );
    expect(comparativoRankingTerritorioSeo(null, "motocicleta", true)).toBe(
      "menos motos",
    );
    expect(
      comparativoRankingTerritorioSeo("tipo-pct", "automovel", false),
    ).toMatch(/maior % de carros na frota/);
    expect(
      comparativoRankingTerritorioSeo("tipo-pct", "automovel", true),
    ).toMatch(/menor proporção de carros/);
    expect(
      tituloRankingTerritorioBusca("estados", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de carros na frota/i);
    expect(
      tituloRankingTerritorioBusca("municipios", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de carros na frota/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de carros na frota|participação do tipo SENATRAN/i);
    expect(
      hashRankingTerritorioSeo("#/ranking/estados", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe("#/ranking/estados?tipo=automovel&indicador=tipo-pct");
    expect(
      hashRankingTerritorioSeo("#/ranking/municipios", {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe("#/ranking/municipios?tipo=automovel&indicador=tipo-pct");
    expect(
      frasesSeoPorRota(lerRota("#/ranking/estados"), {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatchObject({
      hash: "#/ranking/estados?tipo=automovel&indicador=tipo-pct",
      url: "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-carros/",
    });
    expect(
      frasesSeoPorRota(lerRota("#/ranking/municipios"), {
        tipoRanking: "automovel",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatchObject({
      hash: "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
      url: "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-carros/",
    });
    expect(
      comparativoRankingTerritorioSeo("tipo-pct", "caminhao", true),
    ).toMatch(/menor proporção de caminhões/);
    expect(
      comparativoRankingTerritorioSeo("tipo-pct", "caminhonete", false),
    ).toMatch(/maior % de caminhonetes na frota/);
    expect(
      comparativoRankingTerritorioSeo("tipo-pct", "caminhonete", true),
    ).toMatch(/menor proporção de caminhonetes/);
    expect(
      tituloRankingTerritorioBusca("estados", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de caminhonetes na frota/i);
    expect(
      tituloRankingTerritorioBusca("municipios", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de caminhonetes na frota/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de caminhonetes na frota|participação do tipo SENATRAN/i);
    expect(
      hashRankingTerritorioSeo("#/ranking/estados", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe("#/ranking/estados?tipo=caminhonete&indicador=tipo-pct");
    expect(
      hashRankingTerritorioSeo("#/ranking/municipios", {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct");
    expect(
      frasesSeoPorRota(lerRota("#/ranking/estados"), {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatchObject({
      hash: "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
      url: "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-caminhonetes/",
    });
    expect(
      frasesSeoPorRota(lerRota("#/ranking/municipios"), {
        tipoRanking: "caminhonete",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatchObject({
      hash: "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
      url: "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-caminhonetes/",
    });
    expect(
      comparativoRankingTerritorioSeo("tipo-pct", "onibus", false),
    ).toMatch(/maior % de ônibus na frota/);
    expect(comparativoRankingTerritorioSeo("tipo-pct", "onibus", true)).toMatch(
      /menor proporção de ônibus/,
    );
    expect(
      tituloRankingTerritorioBusca("estados", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de ônibus na frota/i);
    expect(
      tituloRankingTerritorioBusca("municipios", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de ônibus na frota/i);
    expect(
      descricaoRankingTerritorioBusca("estados", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatch(/% de ônibus na frota|participação do tipo SENATRAN/i);
    expect(
      hashRankingTerritorioSeo("#/ranking/estados", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe("#/ranking/estados?tipo=onibus&indicador=tipo-pct");
    expect(
      hashRankingTerritorioSeo("#/ranking/municipios", {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct");
    expect(
      frasesSeoPorRota(lerRota("#/ranking/estados"), {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatchObject({
      hash: "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
      url: "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-onibus/",
    });
    expect(
      frasesSeoPorRota(lerRota("#/ranking/municipios"), {
        tipoRanking: "onibus",
        indicadorRanking: "tipo-pct",
      }),
    ).toMatchObject({
      hash: "#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
      url: "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-onibus/",
    });
  });

  it("ord=valor-asc personaliza título e description (municípios e estados)", () => {
    const munAsc = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      rankingOrdemAsc: true,
    });
    expect(munAsc.titulo).toMatch(/cidades com menos carros/i);
    expect(munAsc.titulo).not.toMatch(/mais carros/i);
    expect(munAsc.descricao).toMatch(/menos carros/i);
    expect(munAsc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-menos-carros/",
    );

    const estAsc = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      rankingOrdemAsc: true,
    });
    expect(estAsc.titulo).toMatch(/estados com menos carros/i);
    expect(estAsc.descricao).toMatch(/menos carros/i);
    expect(estAsc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-menos-carros/",
    );
  });

  it("porte personaliza título de municípios (rótulos naturais)", () => {
    const pequena = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      porteRanking: "ate-20k",
      rankingFiltroExtra: true,
    });
    expect(pequena.titulo).toMatch(/cidades pequenas/i);
    expect(pequena.titulo).toMatch(/até 20 mil/i);
    expect(pequena.titulo).toMatch(/mais carros/i);
    expect(pequena.descricao).toMatch(/cidades pequenas|até 20 mil/i);
    // Com porte → hash SPA (sem path estático).
    expect(pequena.url).toBeUndefined();

    const metro = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      porteRanking: "acima-500k",
      rankingFiltroExtra: true,
    });
    expect(metro.titulo).toMatch(/metrópoles/i);
    expect(metro.titulo).toMatch(/>\s?500 mil/i);
    expect(metro.titulo).toMatch(/mais carros/i);
    expect(metro.descricao).toMatch(/metrópoles|> 500 mil/i);

    // Porte inválido / só em estados → hub padrão.
    expect(
      tituloRankingTerritorioBusca("municipios", {
        porteRanking: "xyz" as never,
      }),
    ).toBeNull();
    expect(
      tituloRankingTerritorioBusca("estados", { porteRanking: "ate-20k" }),
    ).toBeNull();
  });

  it("combina uf + ord=valor-asc e porte + uf", () => {
    const ufAsc = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      rankingOrdemAsc: true,
      uf: "SP",
      rankingFiltroExtra: true,
    });
    expect(ufAsc.titulo).toMatch(/são paulo/i);
    expect(ufAsc.titulo).toMatch(/menos carros/i);
    expect(ufAsc.url).toBeUndefined();

    const porteUf = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      porteRanking: "ate-20k",
      uf: "SP",
      rankingFiltroExtra: true,
    });
    expect(porteUf.titulo).toMatch(/cidades pequenas/i);
    expect(porteUf.titulo).toMatch(/são paulo/i);
    expect(porteUf.titulo).toMatch(/mais carros/i);
  });

  it("ord=valor-asc com indicadores e tipos distintos", () => {
    const casos: {
      ctx: ContextoSeoMetadados;
      titulo: RegExp;
      escopo: "municipios" | "estados";
    }[] = [
      {
        escopo: "municipios",
        ctx: {
          rankingOrdemAsc: true,
          indicadorRanking: "automoveis-por-mil",
          rankingFiltroExtra: true,
        },
        titulo: /menor taxa de carros por habitante/i,
      },
      {
        escopo: "municipios",
        ctx: {
          rankingOrdemAsc: true,
          indicadorRanking: "motos-pct",
          rankingFiltroExtra: true,
        },
        titulo: /menor proporção de motos/i,
      },
      {
        escopo: "municipios",
        ctx: {
          rankingOrdemAsc: true,
          indicadorRanking: "crescimento",
          rankingFiltroExtra: true,
        },
        titulo: /menor crescimento da frota/i,
      },
      {
        escopo: "municipios",
        ctx: {
          rankingOrdemAsc: true,
          tipoRanking: "motocicleta",
          rankingFiltroExtra: true,
        },
        titulo: /menos motos/i,
      },
      {
        escopo: "estados",
        ctx: {
          rankingOrdemAsc: true,
          indicadorRanking: "motos-pct",
          rankingFiltroExtra: true,
        },
        titulo: /menor proporção de motos/i,
      },
      {
        escopo: "municipios",
        ctx: {
          rankingOrdemAsc: true,
          porteRanking: "100k-500k",
          indicadorRanking: "automoveis-por-mil",
          rankingFiltroExtra: true,
        },
        titulo: /cidades grandes|100 mil|menor taxa de carros/i,
      },
    ];

    for (const c of casos) {
      const t = tituloRankingTerritorioBusca(c.escopo, c.ctx);
      expect(t, JSON.stringify(c.ctx)).toMatch(c.titulo);
      const d = descricaoRankingTerritorioBusca(c.escopo, c.ctx);
      expect(d, JSON.stringify(c.ctx)).toBeTruthy();
      // Com filtro extra / indicador+asc → sem path estático “menos-carros”.
      expect(urlCanonicoRankingTerritorioSeo(c.escopo, c.ctx)).toBeUndefined();
    }
  });

  it("preserva canonical *-menos-carros só com ord=valor-asc sozinho", () => {
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-menos-carros/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-menos-carros/",
    );
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        porteRanking: "ate-20k",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("municipios", {
        rankingOrdemAsc: true,
        uf: "SP",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        tipoRanking: "motocicleta",
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        rankingOrdemAsc: true,
        indicadorRanking: "motos-pct",
      }),
    ).toBeUndefined();
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?porte=ate-20k",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?ord=valor-asc&porte=ate-20k",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/municipios?ord=valor-asc",
        "territorio",
      ),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash("#/ranking/estados?ord=valor-asc", "territorio"),
    ).toBe(false);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?regiao=norte&ord=valor-asc",
        "territorio",
      ),
    ).toBe(true);
  });

  it("títulos cabem no limite SERP com porte + uf + asc", () => {
    const combos: ContextoSeoMetadados[] = [
      { rankingOrdemAsc: true },
      { porteRanking: "ate-20k", rankingFiltroExtra: true },
      {
        porteRanking: "acima-500k",
        uf: "SP",
        rankingOrdemAsc: true,
        rankingFiltroExtra: true,
      },
      {
        porteRanking: "100k-500k",
        regiaoRanking: "sudeste",
        rankingOrdemAsc: true,
        indicadorRanking: "automoveis-por-mil",
        rankingFiltroExtra: true,
      },
      {
        rankingOrdemAsc: true,
        indicadorRanking: "crescimento",
        uf: "RN",
        rankingFiltroExtra: true,
      },
    ];
    for (const ctx of combos) {
      const t = tituloRankingTerritorioBusca("municipios", ctx);
      expect(t).toBeTruthy();
      expect(t!.length, t!).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    }
  });

  it("não duplica UF/região no <title> quando o recorte já está no ranking", () => {
    const casos: { hash: string; lugar: string; noTitulo: RegExp }[] = [
      {
        hash: "#/ranking/municipios?uf=SP&ord=valor-asc",
        lugar: "São Paulo",
        noTitulo: /são paulo/i,
      },
      {
        hash: "#/ranking/municipios?porte=ate-20k&uf=MG",
        lugar: "Minas Gerais",
        noTitulo: /minas gerais/i,
      },
      {
        hash: "#/ranking/municipios?porte=ate-20k&uf=MG&ord=valor-asc",
        lugar: "Minas Gerais",
        noTitulo: /minas gerais|em mg/i,
      },
      {
        hash: "#/ranking/municipios?porte=20k-100k&uf=SP&ord=valor-asc",
        lugar: "São Paulo",
        noTitulo: /são paulo|em sp/i,
      },
      {
        hash: "#/ranking/municipios?porte=ate-20k&regiao=sul&ord=valor-asc",
        lugar: "Sul",
        noTitulo: /\bsul\b/i,
      },
      {
        hash: "#/ranking/municipios?porte=100k-500k&regiao=nordeste&ord=valor-asc",
        lugar: "Nordeste",
        noTitulo: /nordeste/i,
      },
    ];

    for (const c of casos) {
      const filtros = filtrosRankingDoHash(c.hash);
      const meta = metaPorRota(lerRota(c.hash), filtros);
      expect(meta.titulo, c.hash).toMatch(c.noTitulo);
      expect(tituloJaIncluiEscopoSeo(meta.titulo, c.lugar), c.hash).toBe(true);

      const docTitle = tituloDocumentRankingTerritorio("ranking-municipios", {
        hash: c.hash,
        lugar: c.lugar,
      });
      // Escopo já no ranking → document.title = meta (sem " – São Paulo" extra).
      expect(docTitle, c.hash).toBe(meta.titulo);
      expect(docTitle, c.hash).toMatch(c.noTitulo);
      expect(docTitle, c.hash).not.toMatch(
        new RegExp(
          `(${c.lugar.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}|MG|SP|Sul|Nordeste)\\s*[–—-]\\s*${c.lugar.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}`,
          "i",
        ),
      );
      expect(docTitle, c.hash).not.toMatch(
        /\s[–—-]\s*(São Paulo|Minas Gerais|Sul|Nordeste)\s[–—-]\s*Quantos Carros$/u,
      );

      expect(inserirEscopoNoTituloSeo(meta.titulo, c.lugar), c.hash).toBe(
        meta.titulo,
      );
    }
  });

  it("descriptions de porte+uf/região+asc cabem inteiras sem conjunção solta", () => {
    const casos: { hash: string }[] = [
      { hash: "#/ranking/municipios?porte=ate-20k&uf=MG" },
      { hash: "#/ranking/municipios?porte=ate-20k&uf=MG&ord=valor-asc" },
      { hash: "#/ranking/municipios?uf=SP&ord=valor-asc" },
      { hash: "#/ranking/municipios?porte=20k-100k&uf=SP&ord=valor-asc" },
      { hash: "#/ranking/municipios?porte=ate-20k&regiao=sul&ord=valor-asc" },
      {
        hash: "#/ranking/municipios?porte=acima-500k&regiao=sudeste&ord=valor-asc",
      },
      {
        hash: "#/ranking/municipios?porte=100k-500k&uf=RN&ord=valor-asc",
      },
    ];

    for (const c of casos) {
      const filtros = filtrosRankingDoHash(c.hash);
      const bruto = descricaoRankingTerritorioBusca("municipios", filtros);
      expect(bruto, c.hash).toBeTruthy();
      expect(bruto!.length, c.hash + " bruto=" + bruto).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(bruto!.length, c.hash + " bruto=" + bruto).toBeLessThanOrEqual(
        LIMITE_DESC_MAX,
      );
      expect(
        PREPOSICOES_SOLTAS_SEO.has(ultimaPalavraSeo(bruto!)),
        bruto ?? undefined,
      ).toBe(false);

      const meta = metaPorRota(lerRota(c.hash), filtros);
      expect(meta.descricao.length, c.hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, c.hash).toBeLessThanOrEqual(
        LIMITE_DESC_MAX,
      );
      expect(
        PREPOSICOES_SOLTAS_SEO.has(ultimaPalavraSeo(meta.descricao)),
        meta.descricao,
      ).toBe(false);
      expect(meta.descricao, c.hash).not.toMatch(
        /\b(e|de|da|do|em|com|para|por)\s*$/iu,
      );
      // Não termina a meio da frase clássica da auditoria.
      expect(meta.descricao, c.hash).not.toMatch(/SENATRAN e\s*$/u);
    }
  });

  it("cortarDescricaoSeo nunca termina em preposição/conjunção solta", () => {
    const cortada = cortarDescricaoSeo(
      "Cidades pequenas de Minas Gerais com mais carros no Brasil: frota por município, densidade e participação, com dados oficiais da SENATRAN e do IBGE.",
      152,
    );
    expect(cortada.length).toBeLessThanOrEqual(152);
    expect(cortada).not.toMatch(/\b(e|de|da|do|em|com|para|por)\s*$/iu);
    expect(PREPOSICOES_SOLTAS_SEO.has(ultimaPalavraSeo(cortada))).toBe(false);
    expect(limparFinalDescricaoSeo("dados oficiais da SENATRAN e")).toBe(
      "dados oficiais da SENATRAN",
    );
    expect(
      sanitizarDescricaoSeo(
        "Ranking longo com dados oficiais da SENATRAN e do IBGE e mais texto que estoura.",
        60,
      ),
    ).not.toMatch(/\b(e|de|da|do|em|com)\s*$/iu);
  });
});

describe("seo-metadados — diesel-pct estados/cidades-proporcao-diesel", () => {
  it("diesel-pct: canonical, título e description alinham à página estática", () => {
    const diesel = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "diesel-pct",
    });
    expect(diesel.titulo).toMatch(
      /Estados com maior proporção de veículos a diesel/i,
    );
    expect(diesel.descricao).toMatch(/diesel/i);
    expect(diesel.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-diesel/",
    );
    expect(diesel.hash).toBe("#/ranking/estados?indicador=diesel-pct");

    const dieselMun = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      indicadorRanking: "diesel-pct",
    });
    expect(dieselMun.titulo).toMatch(
      /Cidades com maior proporção de veículos a diesel/i,
    );
    expect(dieselMun.descricao).toMatch(/diesel/i);
    expect(dieselMun.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-diesel/",
    );
    expect(dieselMun.hash).toBe("#/ranking/municipios?indicador=diesel-pct");

    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "diesel-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    const comRegiao = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "diesel-pct",
      rankingFiltroExtra: true,
      regiaoRanking: "centro-oeste",
    });
    expect(comRegiao.url).toBeUndefined();
    expect(comRegiao.hash).toBe("#/ranking/estados?indicador=diesel-pct");

    const comUf = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      indicadorRanking: "diesel-pct",
      rankingFiltroExtra: true,
      uf: "SP",
    });
    expect(comUf.url).toBeUndefined();
    expect(comUf.hash).toBe("#/ranking/municipios?indicador=diesel-pct");
  });
});

describe("seo-metadados — flex-pct estados/cidades-proporcao-flex", () => {
  it("flex-pct: canonical, título e description alinham à página estática", () => {
    const flex = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "flex-pct",
    });
    expect(flex.titulo).toMatch(/Estados com maior proporção de carros flex/i);
    expect(flex.descricao).toMatch(/flex|alcool-gasolina/i);
    expect(flex.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-flex/",
    );
    expect(flex.hash).toBe("#/ranking/estados?indicador=flex-pct");

    const flexMun = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      indicadorRanking: "flex-pct",
    });
    expect(flexMun.titulo).toMatch(
      /Cidades com maior proporção de carros flex/i,
    );
    expect(flexMun.descricao).toMatch(/flex|alcool-gasolina/i);
    expect(flexMun.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-flex/",
    );
    expect(flexMun.hash).toBe("#/ranking/municipios?indicador=flex-pct");

    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "flex-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    const comRegiao = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "flex-pct",
      rankingFiltroExtra: true,
      regiaoRanking: "centro-oeste",
    });
    expect(comRegiao.url).toBeUndefined();
    expect(comRegiao.hash).toBe("#/ranking/estados?indicador=flex-pct");

    const comUf = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      indicadorRanking: "flex-pct",
      rankingFiltroExtra: true,
      uf: "SP",
    });
    expect(comUf.url).toBeUndefined();
    expect(comUf.hash).toBe("#/ranking/municipios?indicador=flex-pct");
  });
});

describe("seo-metadados — gasolina-pct estados/cidades-proporcao-gasolina", () => {
  it("gasolina-pct: canonical, título e description alinham à página estática", () => {
    const gasolina = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "gasolina-pct",
    });
    expect(gasolina.titulo).toMatch(/Estados com maior proporção de gasolina/i);
    expect(gasolina.descricao).toMatch(/gasolina/i);
    expect(gasolina.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-proporcao-gasolina/",
    );
    expect(gasolina.hash).toBe("#/ranking/estados?indicador=gasolina-pct");

    const gasolinaMun = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      indicadorRanking: "gasolina-pct",
    });
    expect(gasolinaMun.titulo).toMatch(
      /Cidades com maior proporção de (veículos a )?gasolina/i,
    );
    expect(gasolinaMun.descricao).toMatch(/gasolina/i);
    expect(gasolinaMun.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/cidades-proporcao-gasolina/",
    );
    expect(gasolinaMun.hash).toBe(
      "#/ranking/municipios?indicador=gasolina-pct",
    );

    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "gasolina-pct",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    const comRegiao = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "gasolina-pct",
      rankingFiltroExtra: true,
      regiaoRanking: "centro-oeste",
    });
    expect(comRegiao.url).toBeUndefined();
    expect(comRegiao.hash).toBe("#/ranking/estados?indicador=gasolina-pct");

    const comUf = frasesSeoPorRota(lerRota("#/ranking/municipios"), {
      indicadorRanking: "gasolina-pct",
      rankingFiltroExtra: true,
      uf: "SP",
    });
    expect(comUf.url).toBeUndefined();
    expect(comUf.hash).toBe("#/ranking/municipios?indicador=gasolina-pct");
  });
});

describe("seo-metadados — idade-media nova × antiga e exclusivos carros × motos", () => {
  it("idade-media: canonicals e copy separam frota mais nova e mais antiga", () => {
    const nova = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "idade-media",
    });
    expect(nova.titulo).toMatch(/Estados com a frota mais nova do Brasil/i);
    expect(nova.titulo).not.toMatch(/antiga/i);
    expect(nova.descricao).toMatch(/frota mais nova/i);
    expect(nova.descricao).not.toMatch(/frota mais antiga/i);
    expect(nova.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-frota-mais-nova/",
    );
    expect(nova.hash).toBe("#/ranking/estados?indicador=idade-media");

    const antiga = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "idade-media",
      rankingOrdemDesc: true,
    });
    expect(antiga.titulo).toMatch(/Estados com a frota mais antiga do Brasil/i);
    expect(antiga.titulo).not.toMatch(/nova/i);
    expect(antiga.descricao).toMatch(/frota mais antiga/i);
    expect(antiga.descricao).not.toMatch(/frota mais nova/i);
    expect(antiga.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-frota-mais-antiga/",
    );
    expect(antiga.hash).toBe(
      "#/ranking/estados?indicador=idade-media&ord=valor-desc",
    );

    // Asc explícito continua na página “mais nova”.
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "idade-media",
        rankingOrdemAsc: true,
      }),
    ).toBe(
      "https://codykoinabox.github.io/quantos-carros/rankings/estados-frota-mais-nova/",
    );
  });

  it("idade-media: região ou busca não colapsam no canonical estático nacional", () => {
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&regiao=sudeste",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&q=rio",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc&regiao=norte",
        "territorio",
      ),
    ).toBe(true);
    expect(
      rankingFiltroExtraDoHash(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc&q=bahia",
        "territorio",
      ),
    ).toBe(true);

    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "idade-media",
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();
    expect(
      urlCanonicoRankingTerritorioSeo("estados", {
        indicadorRanking: "idade-media",
        rankingOrdemDesc: true,
        rankingFiltroExtra: true,
      }),
    ).toBeUndefined();

    const novaReg = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "idade-media",
      rankingFiltroExtra: true,
      regiaoRanking: "sudeste",
    });
    expect(novaReg.url).toBeUndefined();
    expect(novaReg.hash).toBe("#/ranking/estados?indicador=idade-media");

    const antigaQ = frasesSeoPorRota(lerRota("#/ranking/estados"), {
      indicadorRanking: "idade-media",
      rankingOrdemDesc: true,
      rankingFiltroExtra: true,
    });
    expect(antigaQ.url).toBeUndefined();
    expect(antigaQ.hash).toBe(
      "#/ranking/estados?indicador=idade-media&ord=valor-desc",
    );
  });

  it("#/exclusivos separa carros e motos sem misturar no título/description", () => {
    const carros = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
    });
    expect(carros.titulo).toMatch(/^Carros exclusivos/i);
    expect(carros.titulo).not.toMatch(/motos/i);
    expect(carros.descricao).toMatch(/^Carros exclusivos/i);
    expect(carros.descricao).toMatch(/sem misturar com motos/i);
    expect(carros.descricao).not.toMatch(/motos exclusivas/i);
    expect(carros.descricao).not.toMatch(/carros e motos/i);
    expect(carros.hash).toBe("#/exclusivos");
    expect(carros.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/carros/",
    );

    const motos = frasesSeoPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
    });
    expect(motos.titulo).toMatch(/^Motos exclusivas/i);
    expect(motos.titulo).not.toMatch(/Carros exclusivos/i);
    expect(motos.descricao).toMatch(/^Motos exclusivas/i);
    expect(motos.descricao).toMatch(/sem misturar com carros/i);
    expect(motos.descricao).not.toMatch(/Carros exclusivos/i);
    expect(motos.descricao).not.toMatch(/carros e motos/i);
    expect(motos.hash).toBe("#/exclusivos?cat=motos-exclusivas");
    expect(motos.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/exclusivos/motos/",
    );

    expect(motos.titulo).not.toBe(carros.titulo);
    expect(motos.descricao).not.toBe(carros.descricao);
    expect(tituloExclusivosBusca({ grupoExclusivo: "carros" })).not.toMatch(
      /motos/i,
    );
    expect(tituloExclusivosBusca({ grupoExclusivo: "motos" })).not.toMatch(
      /Carros exclusivos/i,
    );
    expect(descricaoExclusivosBusca({ grupoExclusivo: "carros" })).not.toMatch(
      /carros e motos/i,
    );
    expect(descricaoExclusivosBusca({ grupoExclusivo: "motos" })).not.toMatch(
      /carros e motos/i,
    );
  });
});

describe("seo-metadados — #/estado/<UF>?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|gasolina-pct", () => {
  const urlSp = "https://codykoinabox.github.io/quantos-carros/estado/sp/";
  const hubSp = frasesSeoPorRota(lerRota("#/estado/SP"));

  it("indicadorMunicipiosEstadoSeoValido aceita idade-media, eletricos-pct, diesel-pct, flex-pct, gasolina-pct e tipo-pct", () => {
    expect(indicadorMunicipiosEstadoSeoValido("idade-media")).toBe(
      "idade-media",
    );
    expect(indicadorMunicipiosEstadoSeoValido("eletricos-pct")).toBe(
      "eletricos-pct",
    );
    expect(indicadorMunicipiosEstadoSeoValido("diesel-pct")).toBe("diesel-pct");
    expect(indicadorMunicipiosEstadoSeoValido("flex-pct")).toBe("flex-pct");
    expect(indicadorMunicipiosEstadoSeoValido("gasolina-pct")).toBe(
      "gasolina-pct",
    );
    expect(indicadorMunicipiosEstadoSeoValido("tipo-pct")).toBe("tipo-pct");
    expect(indicadorMunicipiosEstadoSeoValido("IDADE-MEDIA")).toBe(
      "idade-media",
    );
    expect(indicadorMunicipiosEstadoSeoValido("DIESEL-PCT")).toBe("diesel-pct");
    expect(indicadorMunicipiosEstadoSeoValido("FLEX-PCT")).toBe("flex-pct");
    expect(indicadorMunicipiosEstadoSeoValido("GASOLINA-PCT")).toBe(
      "gasolina-pct",
    );
    expect(indicadorMunicipiosEstadoSeoValido("TIPO-PCT")).toBe("tipo-pct");
    expect(indicadorMunicipiosEstadoSeoValido("crescimento")).toBeNull();
    expect(indicadorMunicipiosEstadoSeoValido("total")).toBeNull();
    expect(indicadorMunicipiosEstadoSeoValido("")).toBeNull();
    expect(indicadorMunicipiosEstadoSeoValido(null)).toBeNull();
  });

  it("hub #/estado/<UF> sem indicador permanece inalterado", () => {
    expect(hubSp.titulo).toMatch(/Quantos carros tem em SP/i);
    expect(hubSp.descricao).toMatch(/Frota de veículos em SP/i);
    expect(hubSp.hash).toBe("#/estado/SP");
    expect(hubSp.url).toBe(urlSp);
    expect(hubSp.ogTitle).toBe(hubSp.titulo);
    expect(hubSp.ogDescription).toBe(hubSp.descricao);
    expect(tituloMunicipiosEstadoBusca("SP", {})).toBeNull();
    expect(descricaoMunicipiosEstadoBusca("SP", {})).toBeNull();
    expect(hashEstadoMunicipiosSeo("SP", {})).toBe("#/estado/SP");
    expect(filtrosMunicipiosEstadoDoHash("#/estado/SP")).toEqual({});
    expect(filtrosMunicipiosEstadoDoHash("#/estado/SP?q=campinas")).toEqual({});
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/SP/cores?indicador=idade-media"),
    ).toEqual({});
  });

  it("idade-media: padrão/desc = frota mais antiga; asc = frota mais nova", () => {
    const padrao = frasesSeoPorRota(lerRota("#/estado/SP"), {
      indicadorMunicipiosEstado: "idade-media",
      nomeEstado: "São Paulo",
    });
    expect(padrao.titulo).toMatch(/frota mais antiga/i);
    expect(padrao.titulo).not.toMatch(/nova/i);
    expect(padrao.titulo).toMatch(/São Paulo \(SP\)|em SP/i);
    expect(padrao.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(padrao.descricao).toMatch(/frota mais antiga|idade média/i);
    expect(padrao.descricao).not.toMatch(/frota mais nova/i);
    expect(padrao.descricao.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(padrao.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(padrao.hash).toBe("#/estado/SP?indicador=idade-media");
    expect(padrao.url).toBe(urlSp);
    expect(padrao.ogTitle).toBe(padrao.titulo);
    expect(padrao.ogDescription).toBe(padrao.descricao);
    expect(padrao.titulo).not.toBe(hubSp.titulo);
    expect(padrao.descricao).not.toBe(hubSp.descricao);

    const desc = frasesSeoPorRota(lerRota("#/estado/SP"), {
      indicadorMunicipiosEstado: "idade-media",
      municipiosEstadoOrdemDesc: true,
      nomeEstado: "São Paulo",
    });
    expect(desc.titulo).toMatch(/frota mais antiga/i);
    expect(desc.titulo).not.toMatch(/nova/i);
    expect(desc.descricao).toMatch(/frota mais antiga|idade média/i);
    expect(desc.hash).toBe("#/estado/SP?indicador=idade-media&ord=valor-desc");
    expect(desc.url).toBe(urlSp);

    const asc = frasesSeoPorRota(lerRota("#/estado/SP"), {
      indicadorMunicipiosEstado: "idade-media",
      municipiosEstadoOrdemAsc: true,
      nomeEstado: "São Paulo",
    });
    expect(asc.titulo).toMatch(/frota mais nova/i);
    expect(asc.titulo).not.toMatch(/antiga/i);
    expect(asc.descricao).toMatch(/frota mais nova|idade média/i);
    expect(asc.descricao).not.toMatch(/frota mais antiga/i);
    expect(asc.hash).toBe("#/estado/SP?indicador=idade-media&ord=valor-asc");
    expect(asc.url).toBe(urlSp);
    expect(asc.ogTitle).toBe(asc.titulo);
    expect(asc.ogDescription).toBe(asc.descricao);
    expect(asc.titulo).not.toBe(padrao.titulo);
  });

  it("eletricos-pct: padrão/desc = maior %; asc = menor proporção", () => {
    const padrao = frasesSeoPorRota(lerRota("#/estado/MG"), {
      indicadorMunicipiosEstado: "eletricos-pct",
      nomeEstado: "Minas Gerais",
    });
    expect(padrao.titulo).toMatch(/elétrico/i);
    expect(padrao.titulo).toMatch(/%|proporção|híbrido/i);
    expect(padrao.titulo).not.toMatch(/menor/i);
    expect(padrao.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(padrao.descricao).toMatch(/elétrico|híbrido/i);
    expect(padrao.descricao).toMatch(/maior|participação/i);
    expect(padrao.descricao).not.toMatch(/menor proporção/i);
    expect(padrao.descricao.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(padrao.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(padrao.hash).toBe("#/estado/MG?indicador=eletricos-pct");
    expect(padrao.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/mg/",
    );
    expect(padrao.ogTitle).toBe(padrao.titulo);
    expect(padrao.ogDescription).toBe(padrao.descricao);

    const desc = frasesSeoPorRota(lerRota("#/estado/MG"), {
      indicadorMunicipiosEstado: "eletricos-pct",
      municipiosEstadoOrdemDesc: true,
      nomeEstado: "Minas Gerais",
    });
    expect(desc.titulo).toMatch(/elétrico/i);
    expect(desc.titulo).not.toMatch(/menor/i);
    expect(desc.hash).toBe(
      "#/estado/MG?indicador=eletricos-pct&ord=valor-desc",
    );
    expect(desc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/mg/",
    );

    const asc = frasesSeoPorRota(lerRota("#/estado/MG"), {
      indicadorMunicipiosEstado: "eletricos-pct",
      municipiosEstadoOrdemAsc: true,
      nomeEstado: "Minas Gerais",
    });
    expect(asc.titulo).toMatch(/menor|proporção|%/i);
    expect(asc.titulo).toMatch(/elétrico/i);
    expect(asc.descricao).toMatch(/menor proporção|menor %/i);
    expect(asc.hash).toBe("#/estado/MG?indicador=eletricos-pct&ord=valor-asc");
    expect(asc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/mg/",
    );
    expect(asc.ogTitle).toBe(asc.titulo);
    expect(asc.ogDescription).toBe(asc.descricao);
    expect(asc.titulo).not.toBe(padrao.titulo);
  });

  it("diesel-pct: padrão/desc = maior %; asc = menor proporção", () => {
    const padrao = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "diesel-pct",
      nomeEstado: "Paraná",
    });
    expect(padrao.titulo).toMatch(/diesel/i);
    expect(padrao.titulo).toMatch(/%|proporção|veículo/i);
    expect(padrao.titulo).not.toMatch(/menor/i);
    expect(padrao.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(padrao.descricao).toMatch(/diesel/i);
    expect(padrao.descricao).toMatch(/maior|proporção|participação/i);
    expect(padrao.descricao).not.toMatch(/menor proporção/i);
    expect(padrao.descricao.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(padrao.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(padrao.hash).toBe("#/estado/PR?indicador=diesel-pct");
    expect(padrao.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );
    expect(padrao.ogTitle).toBe(padrao.titulo);
    expect(padrao.ogDescription).toBe(padrao.descricao);

    const desc = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "diesel-pct",
      municipiosEstadoOrdemDesc: true,
      nomeEstado: "Paraná",
    });
    expect(desc.titulo).toMatch(/diesel/i);
    expect(desc.titulo).not.toMatch(/menor/i);
    expect(desc.hash).toBe("#/estado/PR?indicador=diesel-pct&ord=valor-desc");
    expect(desc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );

    const asc = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "diesel-pct",
      municipiosEstadoOrdemAsc: true,
      nomeEstado: "Paraná",
    });
    expect(asc.titulo).toMatch(/menor|proporção|%/i);
    expect(asc.titulo).toMatch(/diesel/i);
    expect(asc.descricao).toMatch(/menor proporção|menor %/i);
    expect(asc.hash).toBe("#/estado/PR?indicador=diesel-pct&ord=valor-asc");
    expect(asc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );
    expect(asc.ogTitle).toBe(asc.titulo);
    expect(asc.ogDescription).toBe(asc.descricao);
    expect(asc.titulo).not.toBe(padrao.titulo);
  });

  it("flex-pct: padrão/desc = maior %; asc = menor proporção", () => {
    const padrao = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "flex-pct",
      nomeEstado: "Paraná",
    });
    expect(padrao.titulo).toMatch(/flex/i);
    expect(padrao.titulo).toMatch(/%|proporção|veículo/i);
    expect(padrao.titulo).not.toMatch(/menor/i);
    expect(padrao.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(padrao.descricao).toMatch(/flex/i);
    expect(padrao.descricao).toMatch(/maior|proporção|participação/i);
    expect(padrao.descricao).not.toMatch(/menor proporção/i);
    expect(padrao.descricao.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(padrao.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(padrao.hash).toBe("#/estado/PR?indicador=flex-pct");
    expect(padrao.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );
    expect(padrao.ogTitle).toBe(padrao.titulo);
    expect(padrao.ogDescription).toBe(padrao.descricao);

    const desc = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "flex-pct",
      municipiosEstadoOrdemDesc: true,
      nomeEstado: "Paraná",
    });
    expect(desc.titulo).toMatch(/flex/i);
    expect(desc.titulo).not.toMatch(/menor/i);
    expect(desc.hash).toBe("#/estado/PR?indicador=flex-pct&ord=valor-desc");
    expect(desc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );

    const asc = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "flex-pct",
      municipiosEstadoOrdemAsc: true,
      nomeEstado: "Paraná",
    });
    expect(asc.titulo).toMatch(/menor|proporção|%/i);
    expect(asc.titulo).toMatch(/flex/i);
    expect(asc.descricao).toMatch(/menor proporção|menor %/i);
    expect(asc.hash).toBe("#/estado/PR?indicador=flex-pct&ord=valor-asc");
    expect(asc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );
    expect(asc.ogTitle).toBe(asc.titulo);
    expect(asc.ogDescription).toBe(asc.descricao);
    expect(asc.titulo).not.toBe(padrao.titulo);
  });

  it("gasolina-pct: padrão/desc = maior %; asc = menor proporção", () => {
    const padrao = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "gasolina-pct",
      nomeEstado: "Paraná",
    });
    expect(padrao.titulo).toMatch(/gasolina/i);
    expect(padrao.titulo).toMatch(/%|proporção|veículo/i);
    expect(padrao.titulo).not.toMatch(/menor/i);
    expect(padrao.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(padrao.descricao).toMatch(/gasolina/i);
    expect(padrao.descricao).toMatch(/maior|proporção|participação/i);
    expect(padrao.descricao).not.toMatch(/menor proporção/i);
    expect(padrao.descricao.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(padrao.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(padrao.hash).toBe("#/estado/PR?indicador=gasolina-pct");
    expect(padrao.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );
    expect(padrao.ogTitle).toBe(padrao.titulo);
    expect(padrao.ogDescription).toBe(padrao.descricao);

    const desc = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "gasolina-pct",
      municipiosEstadoOrdemDesc: true,
      nomeEstado: "Paraná",
    });
    expect(desc.titulo).toMatch(/gasolina/i);
    expect(desc.titulo).not.toMatch(/menor/i);
    expect(desc.hash).toBe("#/estado/PR?indicador=gasolina-pct&ord=valor-desc");
    expect(desc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );

    const asc = frasesSeoPorRota(lerRota("#/estado/PR"), {
      indicadorMunicipiosEstado: "gasolina-pct",
      municipiosEstadoOrdemAsc: true,
      nomeEstado: "Paraná",
    });
    expect(asc.titulo).toMatch(/menor|proporção|%/i);
    expect(asc.titulo).toMatch(/gasolina/i);
    expect(asc.descricao).toMatch(/menor proporção|menor %/i);
    expect(asc.hash).toBe("#/estado/PR?indicador=gasolina-pct&ord=valor-asc");
    expect(asc.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );
    expect(asc.ogTitle).toBe(asc.titulo);
    expect(asc.ogDescription).toBe(asc.descricao);
    expect(asc.titulo).not.toBe(padrao.titulo);
  });

  it("tipo-pct: padrão/desc = maior % de carros/motos; asc = menor; sem tipo → hub", () => {
    const padrao = frasesSeoPorRota(lerRota("#/estado/SP"), {
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "automovel",
      nomeEstado: "São Paulo",
    });
    expect(padrao.titulo).toMatch(/carros/i);
    expect(padrao.titulo).toMatch(/%|proporção/i);
    expect(padrao.titulo).not.toMatch(/menor/i);
    expect(padrao.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(padrao.descricao).toMatch(/carros/i);
    expect(padrao.descricao).toMatch(/maior|proporção|participação/i);
    expect(padrao.hash).toBe("#/estado/SP?tipo=automovel&indicador=tipo-pct");
    expect(padrao.url).toBe(urlSp);
    expect(padrao.ogTitle).toBe(padrao.titulo);

    const asc = frasesSeoPorRota(lerRota("#/estado/SP"), {
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "automovel",
      municipiosEstadoOrdemAsc: true,
      nomeEstado: "São Paulo",
    });
    expect(asc.titulo).toMatch(/menor|proporção|%/i);
    expect(asc.titulo).toMatch(/carros/i);
    expect(asc.hash).toBe(
      "#/estado/SP?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
    );
    expect(asc.url).toBe(urlSp);

    const motos = frasesSeoPorRota(lerRota("#/estado/PI"), {
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "motocicleta",
      nomeEstado: "Piauí",
    });
    expect(motos.titulo).toMatch(/motos/i);
    expect(motos.hash).toBe("#/estado/PI?tipo=motocicleta&indicador=tipo-pct");
    expect(motos.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pi/",
    );

    const caminhonetes = frasesSeoPorRota(lerRota("#/estado/MT"), {
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "caminhonete",
      nomeEstado: "Mato Grosso",
    });
    expect(caminhonetes.titulo).toMatch(/caminhonetes/i);
    expect(caminhonetes.titulo).toMatch(/%|proporção/i);
    expect(caminhonetes.titulo).not.toMatch(/menor/i);
    expect(caminhonetes.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(caminhonetes.descricao).toMatch(/caminhonetes/i);
    expect(caminhonetes.hash).toBe(
      "#/estado/MT?tipo=caminhonete&indicador=tipo-pct",
    );
    expect(caminhonetes.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/mt/",
    );

    const onibus = frasesSeoPorRota(lerRota("#/estado/BA"), {
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "onibus",
      nomeEstado: "Bahia",
    });
    expect(onibus.titulo).toMatch(/ônibus/i);
    expect(onibus.titulo).toMatch(/%|proporção/i);
    expect(onibus.titulo).not.toMatch(/menor/i);
    expect(onibus.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(onibus.descricao).toMatch(/ônibus/i);
    expect(onibus.hash).toBe("#/estado/BA?tipo=onibus&indicador=tipo-pct");
    expect(onibus.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/ba/",
    );

    // Sem tipo válido → título/hash de hub (não personaliza).
    expect(
      tituloMunicipiosEstadoBusca("SP", {
        indicadorMunicipiosEstado: "tipo-pct",
      }),
    ).toBeNull();
    expect(
      tituloMunicipiosEstadoBusca("SP", {
        indicadorMunicipiosEstado: "tipo-pct",
        tipoMunicipiosEstado: "total",
      }),
    ).toBeNull();
    expect(
      hashEstadoMunicipiosSeo("SP", {
        indicadorMunicipiosEstado: "tipo-pct",
      }),
    ).toBe("#/estado/SP");
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/SP?indicador=tipo-pct"),
    ).toEqual({});
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?tipo=total&indicador=tipo-pct",
      ),
    ).toEqual({});
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?tipo=automovel&indicador=tipo-pct",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "automovel",
    });
  });

  it("filtrosMunicipiosEstadoDoHash / metaPorRota derivam do hash SPA", () => {
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/SP?indicador=idade-media"),
    ).toEqual({ indicadorMunicipiosEstado: "idade-media" });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "idade-media",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?indicador=idade-media&ord=valor-desc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "idade-media",
      municipiosEstadoOrdemDesc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/RJ?indicador=eletricos-pct"),
    ).toEqual({ indicadorMunicipiosEstado: "eletricos-pct" });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/RJ?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "eletricos-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/PR?indicador=diesel-pct"),
    ).toEqual({ indicadorMunicipiosEstado: "diesel-pct" });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/PR?indicador=diesel-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "diesel-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/PR?indicador=flex-pct"),
    ).toEqual({ indicadorMunicipiosEstado: "flex-pct" });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/PR?indicador=flex-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "flex-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/PR?indicador=gasolina-pct"),
    ).toEqual({ indicadorMunicipiosEstado: "gasolina-pct" });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/PR?indicador=gasolina-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "gasolina-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/SP?indicador=crescimento"),
    ).toEqual({});

    const metaIdade = metaPorRota(lerRota("#/estado/SP"), {
      ...filtrosMunicipiosEstadoDoHash("#/estado/SP?indicador=idade-media"),
      nomeEstado: "São Paulo",
    });
    expect(metaIdade.titulo).toMatch(/frota mais antiga/i);
    expect(metaIdade.url).toBe(urlSp);

    const metaNova = metaPorRota(lerRota("#/estado/SP"), {
      ...filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
      ),
      nomeEstado: "São Paulo",
    });
    expect(metaNova.titulo).toMatch(/frota mais nova/i);
    expect(metaNova.url).toBe(urlSp);

    const metaEle = metaPorRota(lerRota("#/estado/BA"), {
      ...filtrosMunicipiosEstadoDoHash("#/estado/BA?indicador=eletricos-pct"),
      nomeEstado: "Bahia",
    });
    expect(metaEle.titulo).toMatch(/elétrico/i);
    expect(metaEle.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/ba/",
    );

    const metaDiesel = metaPorRota(lerRota("#/estado/PR"), {
      ...filtrosMunicipiosEstadoDoHash("#/estado/PR?indicador=diesel-pct"),
      nomeEstado: "Paraná",
    });
    expect(metaDiesel.titulo).toMatch(/diesel/i);
    expect(metaDiesel.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );

    const metaFlex = metaPorRota(lerRota("#/estado/PR"), {
      ...filtrosMunicipiosEstadoDoHash("#/estado/PR?indicador=flex-pct"),
      nomeEstado: "Paraná",
    });
    expect(metaFlex.titulo).toMatch(/flex/i);
    expect(metaFlex.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );

    const metaGasolina = metaPorRota(lerRota("#/estado/PR"), {
      ...filtrosMunicipiosEstadoDoHash("#/estado/PR?indicador=gasolina-pct"),
      nomeEstado: "Paraná",
    });
    expect(metaGasolina.titulo).toMatch(/gasolina/i);
    expect(metaGasolina.url).toBe(
      "https://codykoinabox.github.io/quantos-carros/estado/pr/",
    );

    // Hub padrão continua idêntico.
    const metaHub = metaPorRota(lerRota("#/estado/SP"));
    expect(metaHub.titulo).toMatch(/Quantos carros tem em SP/i);
    expect(metaHub.titulo).toBe(hubSp.titulo);
    expect(metaHub.descricao).toBe(hubSp.descricao);
    expect(metaHub.url).toBe(urlSp);
  });
});
