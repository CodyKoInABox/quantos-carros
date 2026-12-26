import { describe, expect, it } from "vitest";
import {
  HASH_RANKING_MARCAS,
  chavePaginaRota,
  extrairTemaBrasil,
  extrairTemaEstado,
  extrairTemaMunicipio,
  extrairTemaRegiao,
  hashAliasCanonico,
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRanking,
  hashRegiao,
  lerRota,
  normalizarSlugTematico,
  slugNome,
} from "./rotas";
import { lerEstadoRankingEstados } from "./ranking-estados";
import { lerEstadoRankingMunicipios } from "./ranking-municipios";
import { regiaoDoCodigo } from "./municipio";

describe("lerRota", () => {
  it("lê o código com ou sem slug", () => {
    expect(lerRota("#/municipio/3550308")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
    expect(lerRota("#/municipio/3550308-sao-paulo")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });

  it("aceita ?com_modelo=1 no município", () => {
    expect(lerRota("#/municipio/3550308-sao-paulo?com_modelo=1")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });

  it("aceita ?q_marcas= e ?q_modelos= no município (com e sem ?com_modelo=1)", () => {
    expect(lerRota("#/municipio/3550308?q_marcas=vw")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
    expect(lerRota("#/municipio/3550308-sao-paulo?q_modelos=gol")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
    expect(
      lerRota(
        "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=fiat&q_modelos=uno",
      ),
    ).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });

  it("volta ao mapa para hash vazio ou inválido", () => {
    expect(lerRota("")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/outra")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/municipio/123")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/municipio/abcdefg")).toEqual({ pagina: "mapa" });
  });
});

describe("hashEstado / hashRegiao", () => {
  it("sem tema gera o hub; com tema anexa a sub-rota", () => {
    expect(hashEstado("sp")).toBe("#/estado/SP");
    expect(hashEstado("sp", null)).toBe("#/estado/SP");
    expect(hashEstado("sp", undefined)).toBe("#/estado/SP");
    expect(hashEstado("sp", "cores")).toBe("#/estado/SP/cores");
    expect(hashEstado("rj", "combustivel")).toBe("#/estado/RJ/combustivel");
    expect(hashEstado("sp", "exclusivos")).toBe("#/estado/SP/exclusivos");
    expect(hashEstado("ba", "historico")).toBe("#/estado/BA/historico");

    expect(hashRegiao("Sul")).toBe("#/regiao/sul");
    expect(hashRegiao("Sul", null)).toBe("#/regiao/sul");
    expect(hashRegiao("sudeste", "cores")).toBe("#/regiao/sudeste/cores");
    expect(hashRegiao("centro-oeste", "marcas")).toBe(
      "#/regiao/centro-oeste/marcas",
    );
    expect(hashRegiao("sudeste", "exclusivos")).toBe(
      "#/regiao/sudeste/exclusivos",
    );
    expect(hashRegiao("nordeste", "historico")).toBe(
      "#/regiao/nordeste/historico",
    );
  });

  it("ida e volta com lerRota nas sub-rotas temáticas", () => {
    expect(lerRota(hashEstado("DF", "modelos"))).toEqual({
      pagina: "estado",
      uf: "DF",
    });
    expect(lerRota(hashRegiao("norte", "tipos-de-veiculos"))).toEqual({
      pagina: "regiao",
      slug: "norte",
    });
  });
});

describe("hashMunicipio", () => {
  it("inclui slug legível", () => {
    expect(hashMunicipio("3550308", "São Paulo")).toBe(
      "#/municipio/3550308-sao-paulo",
    );
    expect(hashMunicipio("1100015", "Alta Floresta D'Oeste")).toBe(
      "#/municipio/1100015-alta-floresta-d-oeste",
    );
    expect(hashMunicipio("3550308")).toBe("#/municipio/3550308");
  });

  it("com tema anexa a sub-rota; sem tema (null/undefined) mantém o hub", () => {
    expect(hashMunicipio("3550308", "São Paulo", "exclusivos")).toBe(
      "#/municipio/3550308-sao-paulo/exclusivos",
    );
    expect(hashMunicipio("3550308", undefined, "exclusivos")).toBe(
      "#/municipio/3550308/exclusivos",
    );
    expect(hashMunicipio("4106902", "Curitiba", "marcas")).toBe(
      "#/municipio/4106902-curitiba/marcas",
    );
    expect(hashMunicipio("3550308", "São Paulo", null)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
    expect(hashMunicipio("3550308", "São Paulo", undefined)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
  });

  it("ida e volta", () => {
    expect(lerRota(hashMunicipio("1300144", "Apuí"))).toEqual({
      pagina: "municipio",
      codigo: "1300144",
    });
    expect(
      lerRota(hashMunicipio("3550308", "São Paulo", "exclusivos")),
    ).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });

  it("slug", () => {
    expect(slugNome("Santa Bárbara d'Oeste")).toBe("santa-barbara-d-oeste");
  });
});

describe("regiaoDoCodigo", () => {
  it("usa o primeiro dígito", () => {
    expect(regiaoDoCodigo("1300144")).toBe("Norte");
    expect(regiaoDoCodigo("2927408")).toBe("Nordeste");
    expect(regiaoDoCodigo("3550308")).toBe("Sudeste");
    expect(regiaoDoCodigo("4106902")).toBe("Sul");
    expect(regiaoDoCodigo("5300108")).toBe("Centro-Oeste");
  });
});

describe("rotas de marca e modelo", () => {
  it("lê marca e modelo", () => {
    expect(lerRota("#/marca/volkswagen")).toEqual({
      pagina: "marca",
      marca: "volkswagen",
    });
    expect(lerRota("#/marca/bugatti?com_modelo=1")).toEqual({
      pagina: "marca",
      marca: "bugatti",
    });
    expect(lerRota("#/modelo/chevrolet/onix")).toEqual({
      pagina: "modelo",
      marca: "chevrolet",
      modelo: "onix",
    });
    expect(lerRota("#/modelo/chevrolet")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/marca/VW")).toEqual({ pagina: "mapa" });
  });
  it("monta os hashes", () => {
    expect(hashMarca("mercedes-benz")).toBe("#/marca/mercedes-benz");
    expect(hashMarca("bugatti", { comModelo: false })).toBe(
      "#/marca/bugatti?com_modelo=0",
    );
    expect(hashMarca("bugatti", { comModelo: true })).toBe(
      "#/marca/bugatti?com_modelo=1",
    );
    expect(hashModelo("vw", "gol")).toBe("#/modelo/vw/gol");
  });
});

describe("rota de pesquisa", () => {
  it("lê #/pesquisa com ou sem query", () => {
    expect(lerRota("#/pesquisa")).toEqual({ pagina: "pesquisa" });
    expect(lerRota("#/pesquisa?cor=vermelha&local=uf:sp")).toEqual({
      pagina: "pesquisa",
    });
  });
});

describe("rotas de ranking", () => {
  it("lê Brasil e UF", () => {
    expect(lerRota("#/ranking")).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/ranking/sp")).toEqual({ pagina: "ranking", uf: "sp" });
    expect(lerRota("#/ranking/sao")).toEqual({ pagina: "mapa" });
  });
  it("monta o hash", () => {
    expect(hashRanking(null)).toBe("#/ranking");
    expect(hashRanking("SP")).toBe("#/ranking/sp");
  });
  it("lê a aba Estados do ranking", () => {
    expect(lerRota("#/ranking/estados")).toEqual({
      pagina: "ranking-estados",
    });
    expect(lerEstadoRankingEstados("#/ranking/estados")).toEqual({
      indicador: "total",
      tipo: "TOTAL",
      regiao: null,
      ordem: "desc",
      ordenarPor: "valor",
      q: "",
    });
    expect(
      lerRota("#/ranking/estados?indicador=crescimento&regiao=nordeste"),
    ).toEqual({
      pagina: "ranking-estados",
    });
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?indicador=crescimento&regiao=nordeste",
      ),
    ).toEqual({
      indicador: "crescimento",
      tipo: "TOTAL",
      regiao: "nordeste",
      ordem: "desc",
      ordenarPor: "valor",
      q: "",
    });
    expect(
      lerRota("#/ranking/estados?tipo=caminhao&indicador=tipo-pct"),
    ).toEqual({
      pagina: "ranking-estados",
    });
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?tipo=caminhao&indicador=tipo-pct",
      ),
    ).toEqual({
      indicador: "tipo-pct",
      tipo: "CAMINHAO",
      regiao: null,
      ordem: "desc",
      ordenarPor: "valor",
      q: "",
    });
    expect(lerRota("#/ranking/estados?q=sul")).toEqual({
      pagina: "ranking-estados",
    });
    expect(lerEstadoRankingEstados("#/ranking/estados?q=sul")).toEqual({
      indicador: "total",
      tipo: "TOTAL",
      regiao: null,
      ordem: "desc",
      ordenarPor: "valor",
      q: "sul",
    });
    expect(lerRota("#/ranking/estadosx")).toEqual({ pagina: "mapa" });
  });
  it("lê a aba Municípios com filtro de região", () => {
    const ordemPadrao = { coluna: "valor", crescente: false };
    expect(lerRota("#/ranking/municipios")).toEqual({
      pagina: "ranking-municipios",
    });
    expect(lerEstadoRankingMunicipios("#/ranking/municipios")).toEqual({
      indicador: "total",
      tipo: "TOTAL",
      regiao: null,
      uf: null,
      pop: 0,
      porte: "",
      ordem: ordemPadrao,
      q: "",
    });
    expect(
      lerRota("#/ranking/municipios?indicador=crescimento&regiao=nordeste"),
    ).toEqual({
      pagina: "ranking-municipios",
    });
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?indicador=crescimento&regiao=nordeste",
      ),
    ).toEqual({
      indicador: "crescimento",
      tipo: "TOTAL",
      regiao: "nordeste",
      uf: null,
      pop: 0,
      porte: "",
      ordem: ordemPadrao,
      q: "",
    });
    expect(lerRota("#/ranking/municipios?regiao=nordeste&uf=ba")).toEqual({
      pagina: "ranking-municipios",
    });
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?regiao=nordeste&uf=ba"),
    ).toEqual({
      indicador: "total",
      tipo: "TOTAL",
      regiao: null,
      uf: "BA",
      pop: 0,
      porte: "",
      ordem: ordemPadrao,
      q: "",
    });
    expect(lerRota("#/ranking/municipios?q=curitiba")).toEqual({
      pagina: "ranking-municipios",
    });
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?q=curitiba"),
    ).toEqual({
      indicador: "total",
      tipo: "TOTAL",
      regiao: null,
      uf: null,
      pop: 0,
      porte: "",
      ordem: ordemPadrao,
      q: "curitiba",
    });
  });
  it("aceita ?q= nas rotas de ranking MM", () => {
    expect(lerRota("#/ranking?q=porsche&tipo=modelos&com_modelo=1")).toEqual({
      pagina: "ranking",
      uf: null,
    });
    expect(lerRota("#/ranking/sp?tipo=marcas&q=vw")).toEqual({
      pagina: "ranking",
      uf: "sp",
    });
  });

  it("alias #/marcas e #/marcas/ abrem o catálogo (ranking), não o mapa", () => {
    expect(lerRota("#/marcas")).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/marcas/")).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/marcas?q=vw")).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/MARCAS/")).toEqual({ pagina: "ranking", uf: null });
    // Não confundir com ficha de marca ou slugs temáticos.
    expect(lerRota("#/marca/fiat")).toEqual({
      pagina: "marca",
      marca: "fiat",
    });
    expect(lerRota("#/marcas/extra")).toEqual({ pagina: "mapa" });
  });

  it("hashAliasCanonico normaliza #/marcas para #/ranking?tipo=marcas", () => {
    expect(hashAliasCanonico("#/marcas")).toBe(HASH_RANKING_MARCAS);
    expect(hashAliasCanonico("#/marcas/")).toBe(HASH_RANKING_MARCAS);
    expect(hashAliasCanonico("#/MARCAS")).toBe(HASH_RANKING_MARCAS);
    expect(hashAliasCanonico("#/marcas?q=vw")).toBe(
      "#/ranking?q=vw&tipo=marcas",
    );
    expect(hashAliasCanonico("#/marcas/?tipo=modelos&q=a")).toBe(
      "#/ranking?tipo=marcas&q=a",
    );
    expect(hashAliasCanonico("#/ranking?tipo=marcas")).toBeNull();
    expect(hashAliasCanonico("#/marca/fiat")).toBeNull();
    expect(hashAliasCanonico("#/")).toBeNull();
  });
});

describe("rota #/destaques", () => {
  it("lê a página de destaques", () => {
    expect(lerRota("#/destaques")).toEqual({ pagina: "destaques" });
    expect(lerRota("#/destaques/")).toEqual({ pagina: "destaques" });
    expect(lerRota("#/destaques?uf=pr")).toEqual({ pagina: "destaques" });
    expect(lerRota("#/destaques?regiao=nordeste")).toEqual({
      pagina: "destaques",
    });
  });

  it("aceita ?q= isolado e combinado com ?tema=", () => {
    expect(lerRota("#/destaques?q=diesel")).toEqual({ pagina: "destaques" });
    expect(lerRota("#/destaques?tema=combustiveis&q=diesel")).toEqual({
      pagina: "destaques",
    });
    expect(lerRota("#/destaques?uf=pr&tema=combustiveis&q=flex")).toEqual({
      pagina: "destaques",
    });
  });
});

describe("rotas territoriais com ?q=", () => {
  it("aceita páginas temáticas #/brasil/<slug> (SEO ↔ SPA)", () => {
    expect(lerRota("#/brasil/combustivel")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/cores")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/ano-fabricacao")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/tipos-de-veiculos")).toEqual({
      pagina: "brasil",
    });
    expect(lerRota("#/brasil/historico")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/combustivel?q=flex")).toEqual({
      pagina: "brasil",
    });
    expect(lerRota("#/brasil/historico?q=frota")).toEqual({
      pagina: "brasil",
    });
    expect(lerRota("#/BRASIL/HISTORICO/")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/inexistente")).toEqual({ pagina: "mapa" });
    expect(chavePaginaRota(lerRota("#/brasil/historico"))).toBe("brasil");
  });

  it("aceita páginas temáticas #/estado/<uf>/<slug> (SEO ↔ SPA)", () => {
    expect(lerRota("#/estado/SP/combustivel")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/sp/cores")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/PR/ano-fabricacao")).toEqual({
      pagina: "estado",
      uf: "PR",
    });
    expect(lerRota("#/estado/rj/tipos-de-veiculos")).toEqual({
      pagina: "estado",
      uf: "RJ",
    });
    expect(lerRota("#/estado/MG/marcas")).toEqual({
      pagina: "estado",
      uf: "MG",
    });
    expect(lerRota("#/estado/BA/modelos")).toEqual({
      pagina: "estado",
      uf: "BA",
    });
    expect(lerRota("#/estado/SP/exclusivos")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/RJ/historico")).toEqual({
      pagina: "estado",
      uf: "RJ",
    });
    expect(lerRota("#/estado/SP/combustivel?q=flex")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/SP/marcas?com_modelo=1")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/SP/exclusivos?q=ferrari")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/ESTADO/sp/CORES/")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/ESTADO/sp/HISTORICO/")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/SP/inexistente")).toEqual({ pagina: "mapa" });
    expect(chavePaginaRota(lerRota("#/estado/SP/exclusivos"))).toBe(
      "estado/SP",
    );
    expect(chavePaginaRota(lerRota("#/estado/SP/historico"))).toBe("estado/SP");
  });

  it("aceita páginas temáticas #/municipio/<cod>/<tema> (SEO ↔ SPA)", () => {
    const hub = { pagina: "municipio" as const, codigo: "3550308" };
    expect(lerRota("#/municipio/3550308")).toEqual(hub);
    expect(lerRota("#/municipio/3550308-sao-paulo")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/exclusivos")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/marcas")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/modelos")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/combustivel")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/cores")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/ano-fabricacao")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/tipos-de-veiculos")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/historico")).toEqual(hub);
    expect(lerRota("#/municipio/3550308-sao-paulo/combustivel")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/cores?q_marcas=vw")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/marcas?com_modelo=1")).toEqual(hub);
    expect(lerRota("#/MUNICIPIO/3550308/CORES/")).toEqual(hub);
    expect(lerRota("#/municipio/3550308/inexistente")).toEqual({
      pagina: "mapa",
    });
    // Sem tema continua idêntico (chave da página inalterada).
    expect(chavePaginaRota(lerRota("#/municipio/3550308/combustivel"))).toBe(
      chavePaginaRota(lerRota("#/municipio/3550308")),
    );
    expect(chavePaginaRota(lerRota("#/municipio/3550308/historico"))).toBe(
      "municipio/3550308",
    );
  });

  it("aceita páginas temáticas #/regiao/<slug>/<tema> (SEO ↔ SPA)", () => {
    expect(lerRota("#/regiao/sul/combustivel")).toEqual({
      pagina: "regiao",
      slug: "sul",
    });
    expect(lerRota("#/regiao/nordeste/cores")).toEqual({
      pagina: "regiao",
      slug: "nordeste",
    });
    expect(lerRota("#/regiao/centro-oeste/ano-fabricacao")).toEqual({
      pagina: "regiao",
      slug: "centro-oeste",
    });
    expect(lerRota("#/regiao/sudeste/tipos-de-veiculos")).toEqual({
      pagina: "regiao",
      slug: "sudeste",
    });
    expect(lerRota("#/regiao/norte/marcas")).toEqual({
      pagina: "regiao",
      slug: "norte",
    });
    expect(lerRota("#/regiao/sul/modelos")).toEqual({
      pagina: "regiao",
      slug: "sul",
    });
    expect(lerRota("#/regiao/sudeste/exclusivos")).toEqual({
      pagina: "regiao",
      slug: "sudeste",
    });
    expect(lerRota("#/regiao/nordeste/historico")).toEqual({
      pagina: "regiao",
      slug: "nordeste",
    });
    expect(lerRota("#/regiao/sul/combustivel?q=flex")).toEqual({
      pagina: "regiao",
      slug: "sul",
    });
    expect(lerRota("#/regiao/sul/marcas?com_modelo=1")).toEqual({
      pagina: "regiao",
      slug: "sul",
    });
    expect(lerRota("#/REGIAO/Sul/CORES/")).toEqual({
      pagina: "regiao",
      slug: "sul",
    });
    expect(lerRota("#/REGIAO/Sudeste/EXCLUSIVOS/")).toEqual({
      pagina: "regiao",
      slug: "sudeste",
    });
    expect(lerRota("#/regiao/sul/inexistente")).toEqual({ pagina: "mapa" });
    expect(chavePaginaRota(lerRota("#/regiao/sudeste/historico"))).toBe(
      "regiao/sudeste",
    );
  });

  it("aceita ?q= em #/brasil, #/estado e #/regiao", () => {
    expect(lerRota("#/brasil?q=nordeste")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil?com_modelo=1&q=nordeste")).toEqual({
      pagina: "brasil",
    });
    expect(lerRota("#/estado/SP?q=campinas")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/sp?com_modelo=1&q=campinas")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/regiao/sul?q=porto")).toEqual({
      pagina: "regiao",
      slug: "sul",
    });
    expect(lerRota("#/regiao/sul?com_modelo=1&q=porto")).toEqual({
      pagina: "regiao",
      slug: "sul",
    });
  });
});

describe("rotas de marca, modelo e exclusivos com ?q=", () => {
  it("aceita ?q= em #/marca e #/modelo (com e sem ?com_modelo=1)", () => {
    expect(lerRota("#/marca/volkswagen?q=sp")).toEqual({
      pagina: "marca",
      marca: "volkswagen",
    });
    expect(lerRota("#/marca/bugatti?com_modelo=1&q=sp")).toEqual({
      pagina: "marca",
      marca: "bugatti",
    });
    expect(lerRota("#/modelo/chevrolet/onix?q=curitiba")).toEqual({
      pagina: "modelo",
      marca: "chevrolet",
      modelo: "onix",
    });
    expect(lerRota("#/modelo/chevrolet/onix?com_modelo=1&q=curitiba")).toEqual({
      pagina: "modelo",
      marca: "chevrolet",
      modelo: "onix",
    });
  });

  it("aceita ?q= em #/exclusivos (aba carros e motos)", () => {
    expect(lerRota("#/exclusivos?q=ferrari")).toEqual({
      pagina: "exclusivos",
    });
    expect(lerRota("#/exclusivos?cat=motos-exclusivas&q=ducati")).toEqual({
      pagina: "exclusivos",
    });
    expect(
      lerRota("#/exclusivos?cat=superesportivos&com_modelo=1&q=ferrari"),
    ).toEqual({ pagina: "exclusivos" });
  });
});

describe("rota #/exclusivos", () => {
  it("lê a página de exclusivos", () => {
    expect(lerRota("#/exclusivos")).toEqual({ pagina: "exclusivos" });
    expect(lerRota("#/exclusivos/")).toEqual({ pagina: "exclusivos" });
    expect(lerRota("#/exclusivos?cat=superesportivos")).toEqual({
      pagina: "exclusivos",
    });
  });
});

describe("rota #/comparar/regioes", () => {
  it("lê a aba regiões e os itens", () => {
    expect(lerRota("#/comparar/regioes")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "regioes",
      itens: [],
    });
    expect(lerRota("#/comparar/regioes?itens=sudeste,nordeste")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "regioes",
      itens: ["sudeste", "nordeste"],
    });
  });
});

describe("aliases amigáveis de sub-rotas temáticas", () => {
  it("normalizarSlugTematico mapeia aliases e canônicos (case-insensitive)", () => {
    expect(normalizarSlugTematico("idade")).toBe("ano-fabricacao");
    expect(normalizarSlugTematico("COMBUSTIVEIS")).toBe("combustivel");
    expect(normalizarSlugTematico("Cor")).toBe("cores");
    expect(normalizarSlugTematico("tipos")).toBe("tipos-de-veiculos");
    expect(normalizarSlugTematico("evolucao")).toBe("historico");
    expect(normalizarSlugTematico("ano-fabricacao")).toBe("ano-fabricacao");
    expect(normalizarSlugTematico("combustivel")).toBe("combustivel");
    expect(normalizarSlugTematico("inexistente")).toBeNull();
    expect(normalizarSlugTematico("marcas", "brasil")).toBeNull();
    expect(normalizarSlugTematico("marcas", "estado-regiao")).toBe("marcas");
  });

  it("lerRota aceita aliases sem cair no mapa", () => {
    expect(lerRota("#/brasil/idade")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/combustiveis")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/cor")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/tipos")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/evolucao")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/BRASIL/IDADE/")).toEqual({ pagina: "brasil" });

    expect(lerRota("#/estado/SP/idade")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/SP/combustiveis")).toEqual({
      pagina: "estado",
      uf: "SP",
    });

    expect(lerRota("#/regiao/sudeste/evolucao")).toEqual({
      pagina: "regiao",
      slug: "sudeste",
    });

    expect(lerRota("#/municipio/3550308/cor")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
    expect(lerRota("#/municipio/3550308-sao-paulo/combustiveis")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });

  it("extrairTema* devolve sempre o slug canônico", () => {
    expect(extrairTemaBrasil("#/brasil/idade")).toBe("ano-fabricacao");
    expect(extrairTemaBrasil("#/brasil/tipos")).toBe("tipos-de-veiculos");
    expect(extrairTemaBrasil("#/brasil/cor")).toBe("cores");
    expect(extrairTemaBrasil("#/brasil/combustiveis")).toBe("combustivel");
    expect(extrairTemaBrasil("#/brasil/evolucao")).toBe("historico");
    expect(extrairTemaBrasil("#/BRASIL/IDADE/")).toBe("ano-fabricacao");
    expect(extrairTemaBrasil("#/brasil/idade?q=2010")).toBe("ano-fabricacao");
    expect(extrairTemaBrasil("#/brasil")).toBeNull();

    expect(extrairTemaEstado("#/estado/SP/combustiveis")).toBe("combustivel");
    expect(extrairTemaEstado("#/estado/sp/IDADE")).toBe("ano-fabricacao");
    expect(extrairTemaEstado("#/estado/SP")).toBeNull();

    expect(extrairTemaRegiao("#/regiao/sudeste/evolucao")).toBe("historico");
    expect(extrairTemaRegiao("#/regiao/sudeste/tipos")).toBe(
      "tipos-de-veiculos",
    );
    expect(extrairTemaRegiao("#/regiao/sudeste")).toBeNull();

    expect(extrairTemaMunicipio("#/municipio/3550308/cor")).toBe("cores");
    expect(extrairTemaMunicipio("#/municipio/3550308-sao-paulo/idade")).toBe(
      "ano-fabricacao",
    );
    expect(extrairTemaMunicipio("#/municipio/3550308")).toBeNull();
  });

  it("hashAliasCanonico reescreve aliases para o hash canônico", () => {
    expect(hashAliasCanonico("#/brasil/idade")).toBe("#/brasil/ano-fabricacao");
    expect(hashAliasCanonico("#/brasil/tipos?q=moto")).toBe(
      "#/brasil/tipos-de-veiculos?q=moto",
    );
    expect(hashAliasCanonico("#/estado/SP/combustiveis")).toBe(
      "#/estado/SP/combustivel",
    );
    expect(hashAliasCanonico("#/regiao/sudeste/evolucao")).toBe(
      "#/regiao/sudeste/historico",
    );
    expect(hashAliasCanonico("#/municipio/3550308/cor")).toBe(
      "#/municipio/3550308/cores",
    );
    expect(hashAliasCanonico("#/municipio/3550308-sao-paulo/cor")).toBe(
      "#/municipio/3550308-sao-paulo/cores",
    );
    // Canônicos não geram rewrite.
    expect(hashAliasCanonico("#/brasil/ano-fabricacao")).toBeNull();
    expect(hashAliasCanonico("#/estado/SP/combustivel")).toBeNull();
  });

  it("hash* helpers geram URL canônica a partir do tema normalizado", () => {
    expect(
      hashEstado("SP", extrairTemaEstado("#/estado/SP/combustiveis")),
    ).toBe("#/estado/SP/combustivel");
    expect(
      hashRegiao("sudeste", extrairTemaRegiao("#/regiao/sudeste/evolucao")),
    ).toBe("#/regiao/sudeste/historico");
    expect(
      hashMunicipio(
        "3550308",
        "São Paulo",
        extrairTemaMunicipio("#/municipio/3550308/cor"),
      ),
    ).toBe("#/municipio/3550308-sao-paulo/cores");
  });
});
