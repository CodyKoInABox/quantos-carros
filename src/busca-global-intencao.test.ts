import { describe, expect, it } from "vitest";
import { criarIndiceVeiculos } from "./busca";
import {
  classificarLocalIntencao,
  codigoMunicipioDoLocalTematicoIntencao,
  detectarDimensaoBrasilIntencao,
  detectarPaginasIntencao,
  detectarSlugDimensaoIntencao,
  detectarSlugDimensaoMunicipioIntencao,
  detectarSlugTipoPctRankingIntencao,
  detectarSlugTipoRankingIntencao,
  ehHrefEstadoRegiaoTematicoIntencao,
  ehHrefMunicipioTematicoIntencao,
  HASH_BRASIL_ANO_FABRICACAO_INTENCAO,
  HASH_BRASIL_COMBUSTIVEL_INTENCAO,
  HASH_BRASIL_CORES_INTENCAO,
  HASH_BRASIL_HISTORICO_INTENCAO,
  HASH_BRASIL_TIPOS_INTENCAO,
  HASH_COMPARAR_ESTADOS_INTENCAO,
  HASH_COMPARAR_INTENCAO,
  HASH_COMPARAR_MARCAS_INTENCAO,
  HASH_COMPARAR_MODELOS_INTENCAO,
  HASH_COMPARAR_REGIOES_INTENCAO,
  HASH_MOTOS_EXCLUSIVAS_INTENCAO,
  HASH_RANKING_ESTADOS_CRESCIMENTO_INTENCAO,
  HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
  HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO,
  HASH_ESTADO_ELETRICOS_PCT_INTENCAO,
  HASH_ESTADO_IDADE_MEDIA_INTENCAO,
  HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
  HASH_RANKING_ESTADOS_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_INTENCAO,
  HASH_RANKING_MARCAS_INTENCAO,
  HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
  HASH_RANKING_MARCAS_MOTOS_INTENCAO,
  HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO,
  HASH_RANKING_MODELOS_INTENCAO,
  HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
  HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
  HASH_RANKING_MUNICIPIOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
  detectarPorteMunicipioIntencao,
  ehHrefEstadoEletricosPctIntencao,
  ehHrefEstadoIdadeMediaIntencao,
  hashEstadoEletricosPctComOrdAscIntencao,
  hashEstadoEletricosPctIntencao,
  hashEstadoIdadeMediaComOrdAscIntencao,
  hashEstadoIdadeMediaIntencao,
  hashRankingEstadosComRegiaoIntencao,
  hashRankingMunicipiosComPorteIntencao,
  hashRankingMunicipiosComRegiaoIntencao,
  hashRankingMunicipiosComUfIntencao,
  hashRankingMunicipiosIndicadorComUfIntencao,
  hashRankingTerritorialComOrdAscIntencao,
  hashRankingTerritorialComOrdDescIntencao,
  ORD_RANKING_TERRITORIAL_ASC_INTENCAO,
  ORD_RANKING_TERRITORIAL_DESC_INTENCAO,
  temIntencaoCrescimentoRankingTokens,
  temIntencaoDieselPctEstadosTokens,
  temIntencaoDieselPctMunicipiosTokens,
  temIntencaoFlexPctEstadosTokens,
  temIntencaoFlexPctMunicipiosTokens,
  temIntencaoGasolinaPctEstadosTokens,
  temIntencaoGasolinaPctMunicipiosTokens,
  temIntencaoEletricosPctCidadesUfTokens,
  temIntencaoEletricosPctTokens,
  temIntencaoFrotaMaisAntigaTokens,
  temIntencaoFrotaMaisNovaTokens,
  temIntencaoFrotaPorMilTokens,
  temIntencaoIdadeMediaCidadesUfTokens,
  temIntencaoIdadeMediaEstadosTokens,
  temIntencaoMotosPctTokens,
  temIntencaoOrdemCrescenteTokens,
  temIntencaoPorHabitanteTokens,
  temIntencaoTipoPctTokens,
  temIntencaoTipoPorMilTokens,
  temLexMotorizacaoTokens,
  temLexPctFrotaTokens,
  temTokenEletricoHibrido,
  temTokenFlexCombustivel,
  temTokenGasolinaPura,
  ehHrefCompararIntencao,
  ehHrefRankingMmExclusivasIntencao,
  ehHrefRankingMmIntencao,
  extrairMarcasCompararIntencao,
  extrairModelosCompararIntencao,
  extrairMunicipiosCompararIntencao,
  extrairRegioesCompararIntencao,
  extrairUfsCompararIntencao,
  hashCompararCidadesIntencao,
  hashCompararEstadosIntencao,
  hashCompararMarcasIntencao,
  hashCompararModelosIntencao,
  hashCompararRegioesIntencao,
  hashRankingEstadosTipoIntencao,
  hashRankingEstadosTipoPctIntencao,
  hashRankingEstadosTipoPorMilIntencao,
  hashRankingMmUfIntencao,
  hashRankingMunicipiosTipoIntencao,
  hashRankingMunicipiosTipoPctIntencao,
  hashRankingMunicipiosTipoPorMilIntencao,
  hashTemaEstadoIntencao,
  hashTemaMunicipioIntencao,
  hashTemaRegiaoIntencao,
  interpretarIntencaoBuscaGlobal,
  montarSubtituloExclusivos,
  normalizarConsultaNatural,
  PLURAIS_MARCA_PT,
  resolverHrefCompararIntencao,
  resolverHrefRankingMmIntencao,
  singularizarTermoMarca,
  slugRegiaoDoLocalTematicoIntencao,
  ufDoLocalTematicoIntencao,
} from "./busca-global-intencao";
import { HASH_BRASIL, HASH_EXCLUSIVOS } from "./rotas";

const ufs = {
  SP: "São Paulo",
  RJ: "Rio de Janeiro",
  PR: "Paraná",
  MG: "Minas Gerais",
  SC: "Santa Catarina",
  BA: "Bahia",
  RS: "Rio Grande do Sul",
  CE: "Ceará",
  PE: "Pernambuco",
  GO: "Goiás",
  PB: "Paraíba",
  PI: "Piauí",
  MS: "Mato Grosso do Sul",
  MT: "Mato Grosso",
};

const municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_800_000 },
  "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1_200_000 },
  "4202008": { nome: "Balneário Camboriú", uf: "SC", populacao: 150_000 },
  "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2_500_000 },
  "4314902": { nome: "Porto Alegre", uf: "RS", populacao: 1_400_000 },
  "2304400": { nome: "Fortaleza", uf: "CE", populacao: 2_400_000 },
  "2611606": { nome: "Recife", uf: "PE", populacao: 1_500_000 },
  "5208707": { nome: "Goiânia", uf: "GO", populacao: 1_400_000 },
  "2927408": { nome: "Salvador", uf: "BA", populacao: 2_400_000 },
  "3548500": { nome: "Santos", uf: "SP", populacao: 430_000 },
  "3543402": { nome: "Ribeirão Preto", uf: "SP", populacao: 700_000 },
  "4209102": { nome: "Joinville", uf: "SC", populacao: 590_000 },
  // Homônimo menor — população resolve quando a UF é omitida.
  "2504009": { nome: "Campina Grande", uf: "PB", populacao: 400_000 },
  "5002704": { nome: "Campo Grande", uf: "MS", populacao: 900_000 },
  "2202709": { nome: "Campinas", uf: "PI", populacao: 5_000 },
};

const apelidos = {
  floripa: "florianopolis",
  cwb: "curitiba",
  sampa: "sao paulo",
  bh: "belo horizonte",
  poa: "porto alegre",
};

const mmComparar = {
  marcas: [
    {
      id: 0,
      nome: "Ferrari",
      slug: "ferrari",
      grupo: "veiculo" as const,
      total: 100,
      arquivo: -1,
    },
    {
      id: 1,
      nome: "Porsche",
      slug: "porsche",
      grupo: "veiculo" as const,
      total: 200,
      arquivo: -1,
    },
    {
      id: 2,
      nome: "Toyota",
      slug: "toyota",
      grupo: "veiculo" as const,
      total: 800,
      arquivo: -1,
    },
    {
      id: 3,
      nome: "Honda",
      slug: "honda",
      grupo: "veiculo" as const,
      total: 700,
      arquivo: -1,
    },
    {
      id: 4,
      nome: "BMW",
      slug: "bmw",
      grupo: "veiculo" as const,
      total: 300,
      arquivo: -1,
    },
    {
      id: 5,
      nome: "Mercedes-Benz",
      slug: "mercedes-benz",
      grupo: "veiculo" as const,
      total: 280,
      arquivo: -1,
    },
    {
      id: 6,
      nome: "Volkswagen",
      slug: "volkswagen",
      grupo: "veiculo" as const,
      total: 1000,
      arquivo: -1,
    },
    {
      id: 7,
      nome: "Fiat",
      slug: "fiat",
      grupo: "veiculo" as const,
      total: 900,
      arquivo: -1,
    },
    {
      id: 8,
      nome: "Chevrolet",
      slug: "chevrolet",
      grupo: "veiculo" as const,
      total: 850,
      arquivo: -1,
    },
    {
      id: 9,
      nome: "Hyundai",
      slug: "hyundai",
      grupo: "veiculo" as const,
      total: 600,
      arquivo: -1,
    },
    {
      id: 10,
      nome: "Sem modelo informado",
      slug: "sem-modelo-informado",
      grupo: "veiculo" as const,
      total: 9999,
      arquivo: -1,
    },
  ],
  modelos: [
    {
      id: 0,
      nome: "Onix",
      slug: "onix",
      marca: 8,
      grupo: "veiculo" as const,
      total: 400,
    },
    {
      id: 1,
      nome: "HB20",
      slug: "hb20",
      marca: 9,
      grupo: "veiculo" as const,
      total: 350,
    },
    {
      id: 2,
      nome: "Gol",
      slug: "gol",
      marca: 6,
      grupo: "veiculo" as const,
      total: 500,
    },
    {
      id: 3,
      nome: "Palio",
      slug: "palio",
      marca: 7,
      grupo: "veiculo" as const,
      total: 300,
    },
    {
      id: 4,
      nome: "Sem modelo informado",
      slug: "sem-modelo-informado",
      marca: 6,
      grupo: "veiculo" as const,
      total: 1,
    },
  ],
};
const marcasComparar = criarIndiceVeiculos(mmComparar);
const ctx = { ufs, municipios, apelidos };
const ctxMm = { ...ctx, marcas: marcasComparar };

describe("normalizarConsultaNatural", () => {
  it("remove interrogação/exclamação e normaliza acentos", () => {
    expect(normalizarConsultaNatural("Quantos carros em Curitiba??")).toBe(
      "quantos carros em curitiba",
    );
    expect(normalizarConsultaNatural("Frota do Paraná!")).toBe(
      "frota do parana",
    );
  });
});

describe("singularizarTermoMarca", () => {
  it("usa o mapa de plurais comuns", () => {
    for (const [plural, singular] of Object.entries(PLURAIS_MARCA_PT)) {
      expect(singularizarTermoMarca(plural)).toBe(singular);
    }
  });

  it("singulariza heurística leve (s / ches)", () => {
    expect(singularizarTermoMarca("Ferraris")).toBe("ferrari");
    expect(singularizarTermoMarca("PORSCHES")).toBe("porsche");
    expect(singularizarTermoMarca("fuscas")).toBe("fusca");
    expect(singularizarTermoMarca("bmw")).toBe("bmw");
  });
});

describe("detectarPaginasIntencao", () => {
  it("detecta comparar, ranking e exclusivos", () => {
    expect(detectarPaginasIntencao(["comparar", "sp", "e", "rj"])).toEqual([
      HASH_COMPARAR_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["ranking", "de", "cidades"])).toEqual([
      HASH_RANKING_MUNICIPIOS_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "carros"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    // Frota total (indicador padrão) — “maior” (sing.) e “mais veículos”.
    expect(
      detectarPaginasIntencao(["cidades", "com", "maior", "frota"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "frota",
        "de",
        "veiculos",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "veiculos"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "municipios",
        "com",
        "maior",
        "frota",
        "de",
        "veiculos",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      detectarPaginasIntencao(["estados", "com", "maior", "frota"]),
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "frota",
        "de",
        "veiculos",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "ranking",
        "de",
        "estados",
        "por",
        "frota",
        "total",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    // Não hijack: tipo / elétricos / per capita / crescimento / idade.
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "motos"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "veiculos",
        "eletricos",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO]);
    expect(detectarPaginasIntencao(["veiculos", "por", "habitante"])).toEqual([
      HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "municipios",
        "com",
        "maior",
        "crescimento",
        "da",
        "frota",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO]);
    expect(detectarPaginasIntencao(["carros", "exclusivos"])).toEqual([
      HASH_EXCLUSIVOS,
    ]);
    expect(detectarPaginasIntencao(["motos", "exclusivas"])).toEqual([
      HASH_MOTOS_EXCLUSIVAS_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["carros", "raros"])).toEqual([
      HASH_EXCLUSIVOS,
    ]);
  });

  it("separa carros e motos exclusivos quando ambos aparecem", () => {
    expect(
      detectarPaginasIntencao(["carros", "e", "motos", "exclusivos"]),
    ).toEqual([HASH_EXCLUSIVOS, HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
  });

  it("ranking de exclusivos prioriza #/exclusivos (não ranking de frota)", () => {
    expect(
      detectarPaginasIntencao(["ranking", "de", "carros", "exclusivos"]),
    ).toEqual([HASH_EXCLUSIVOS]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "motos", "exclusivas"]),
    ).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "carros", "exclusivos"]),
    ).not.toContain(HASH_RANKING_INTENCAO);
    expect(
      detectarPaginasIntencao(["ranking", "de", "carros", "exclusivos"]),
    ).not.toContain(HASH_RANKING_MUNICIPIOS_INTENCAO);
  });

  it("ranking de municípios / estados / habitante / motos (rotas reais)", () => {
    expect(
      detectarPaginasIntencao(["municipios", "com", "mais", "carros"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(detectarPaginasIntencao(["ranking", "de", "estados"])).toEqual([
      HASH_RANKING_ESTADOS_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["estados", "com", "mais", "carros"]),
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    expect(detectarPaginasIntencao(["carros", "por", "habitante"])).toEqual([
      HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "carros",
        "por",
        "habitante",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "estados", "por", "habitante"]),
    ).toEqual([HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "mais",
        "carros",
        "por",
        "habitante",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO]);
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "motos"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO]);
    expect(
      detectarPaginasIntencao(["estados", "com", "mais", "motos"]),
    ).toEqual([HASH_RANKING_ESTADOS_MOTOS_INTENCAO]);
    expect(detectarPaginasIntencao(["motos", "por", "habitante"])).toEqual([
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "motos",
        "por",
        "habitante",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "mais",
        "motos",
        "por",
        "habitante",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO]);
    expect(
      detectarPaginasIntencao(["estados", "com", "mais", "veiculos"]),
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "caminhoes"]),
    ).toEqual([hashRankingMunicipiosTipoIntencao("caminhao")]);
    expect(
      detectarPaginasIntencao(["estados", "com", "mais", "onibus"]),
    ).toEqual([hashRankingEstadosTipoIntencao("onibus")]);
    expect(detectarPaginasIntencao(["ranking", "de", "caminhoes"])).toEqual([
      hashRankingMunicipiosTipoIntencao("caminhao"),
    ]);
    // tipo-pct: proporção/percentual/participação + tipo SENATRAN.
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "caminhoes",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("caminhao")]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "percentual",
        "de",
        "onibus",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("onibus")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "caminhoes",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("caminhao")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "participacao",
        "de",
        "caminhonetes",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("caminhonete")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "caminhonetes",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("caminhonete")]);
    expect(
      detectarPaginasIntencao([
        "percentual",
        "de",
        "caminhonetes",
        "por",
        "estado",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("caminhonete")]);
    expect(
      detectarPaginasIntencao([
        "participacao",
        "de",
        "picapes",
        "na",
        "frota",
        "por",
        "cidade",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("caminhonete")]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "caminhonetes",
        "na",
        "frota",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("caminhonete")]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "picapes",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("caminhonete")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "pickups",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("caminhonete")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "onibus",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("onibus")]);
    expect(
      detectarPaginasIntencao(["percentual", "de", "onibus", "por", "estado"]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("onibus")]);
    expect(
      detectarPaginasIntencao([
        "participacao",
        "de",
        "coletivos",
        "na",
        "frota",
        "por",
        "cidade",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("onibus")]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "onibus",
        "na",
        "frota",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("onibus")]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "coletivos",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("onibus")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "coletivos",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("onibus")]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "carros",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("automovel")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "carros",
      ]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("automovel")]);
    expect(
      detectarPaginasIntencao(["percentual", "de", "carros", "por", "estado"]),
    ).toEqual([hashRankingEstadosTipoPctIntencao("automovel")]);
    expect(
      detectarPaginasIntencao([
        "participacao",
        "de",
        "automoveis",
        "na",
        "frota",
        "por",
        "cidade",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("automovel")]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "carros",
        "na",
        "frota",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPctIntencao("automovel")]);
    // Motos-pct não regrede para tipo-pct.
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "motos",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO]);
    // por-mil: per capita de outros tipos SENATRAN / frota total.
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "caminhoes",
        "por",
        "habitante",
      ]),
    ).toEqual([hashRankingMunicipiosTipoPorMilIntencao("caminhao")]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "mais",
        "onibus",
        "por",
        "habitante",
      ]),
    ).toEqual([hashRankingEstadosTipoPorMilIntencao("onibus")]);
    expect(
      detectarPaginasIntencao(["caminhonetes", "por", "1000", "hab"]),
    ).toEqual([hashRankingMunicipiosTipoPorMilIntencao("caminhonete")]);
    expect(detectarPaginasIntencao(["veiculos", "por", "habitante"])).toEqual([
      HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["frota", "por", "habitante"])).toEqual([
      HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["taxa", "de", "motorizacao"])).toEqual([
      HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["motorizacao", "por", "cidade"])).toEqual([
      HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "mais",
        "veiculos",
        "por",
        "habitante",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO]);
    // Carros/motos por habitante não regredem para por-mil genérico/tipo.
    expect(detectarPaginasIntencao(["carros", "por", "habitante"])).toEqual([
      HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["motos", "por", "habitante"])).toEqual([
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ]);
    // Volume absoluto sem habitante permanece em ?tipo=.
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "caminhoes"]),
    ).toEqual([hashRankingMunicipiosTipoIntencao("caminhao")]);
    expect(detectarPaginasIntencao(["ranking"])).toEqual([
      HASH_RANKING_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "carros",
        "eletricos",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO]);
    expect(detectarPaginasIntencao(["ranking", "de", "hibridos"])).toEqual([
      HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["estados", "com", "mais", "eletricos"]),
    ).toEqual([HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO]);
    // diesel-pct: estados e municípios; proporção / mais veículos a diesel.
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "mais",
        "veiculos",
        "a",
        "diesel",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "estados", "por", "diesel"]),
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao(["percentual", "de", "diesel", "por", "estado"]),
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "carros",
        "a",
        "diesel",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "municipios",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["cidades", "mais", "diesel"])).toEqual([
      HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["cidades", "menos", "diesel"])).toEqual([
      HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "cidades", "por", "diesel"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    // Sem “estado”/“cidade” → dimensão combustível (não hijack diesel-pct).
    expect(detectarPaginasIntencao(["carros", "a", "diesel"])).toEqual([
      HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao(["estados", "com", "mais", "caminhoes"]),
    ).toEqual([hashRankingEstadosTipoIntencao("caminhao")]);
    // flex-pct: estados e municípios; proporção / mais carros flex / bicombustível.
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao(["estados", "com", "mais", "carros", "flex"]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "estados", "por", "flex"]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["ranking", "flex"])).toEqual([
      HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "proporcao",
        "de",
        "veiculos",
        "flex",
        "por",
        "estado",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["estados", "menos", "flex"])).toEqual([
      HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "mais",
        "carros",
        "bicombustivel",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "proporcao",
        "de",
        "alcool",
        "e",
        "gasolina",
        "por",
        "estado",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "carros", "flex"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "municipios",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["cidades", "mais", "flex"])).toEqual([
      HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["cidades", "mais", "bicombustiveis"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["cidades", "menos", "flex"])).toEqual([
      HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "cidades", "por", "flex"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    // Sem “estado”/“cidade” → dimensão combustível (não hijack flex-pct).
    expect(detectarPaginasIntencao(["carros", "flex"])).toEqual([
      HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    ]);
    // gasolina-pct: estados e municípios; proporção / mais carros a gasolina.
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "estados",
        "com",
        "mais",
        "carros",
        "a",
        "gasolina",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "estados", "por", "gasolina"]),
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["ranking", "gasolina"])).toEqual([
      HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["ranking", "gasolina", "estados"])).toEqual(
      [HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO],
    );
    expect(
      detectarPaginasIntencao(["proporcao", "de", "gasolina", "por", "estado"]),
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["estados", "menos", "gasolina"])).toEqual([
      HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "carros",
        "a",
        "gasolina",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "municipios",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(detectarPaginasIntencao(["cidades", "mais", "gasolina"])).toEqual([
      HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["cidades", "menos", "gasolina"])).toEqual([
      HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "cidades", "por", "gasolina"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    // Álcool+gasolina / flex continuam em flex-pct (não hijack gasolina-pct).
    expect(
      detectarPaginasIntencao([
        "proporcao",
        "de",
        "alcool",
        "e",
        "gasolina",
        "por",
        "estado",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "proporcao",
        "de",
        "alcool/gasolina",
        "por",
        "estado",
      ]),
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "cidades",
        "com",
        "mais",
        "carros",
        "alcool",
        "e",
        "gasolina",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    // Sem “estado”/“cidade” → dimensão combustível (não hijack gasolina-pct).
    expect(detectarPaginasIntencao(["carros", "a", "gasolina"])).toEqual([
      HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["cidades", "que", "mais", "cresceram"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO]);
    expect(
      detectarPaginasIntencao([
        "municipios",
        "com",
        "maior",
        "crescimento",
        "da",
        "frota",
      ]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO]);
    expect(
      detectarPaginasIntencao(["ranking", "de", "crescimento", "da", "frota"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO]);
    expect(
      detectarPaginasIntencao(["estados", "que", "mais", "cresceram"]),
    ).toEqual([HASH_RANKING_ESTADOS_CRESCIMENTO_INTENCAO]);
    // Sem sinal de ranking: elétricos / crescimento continuam temáticos.
    expect(detectarPaginasIntencao(["carros", "eletricos"])).toEqual([
      HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["crescimento", "da", "frota"])).toEqual([
      HASH_BRASIL_HISTORICO_INTENCAO,
    ]);
  });

  it("temTokenEletricoHibrido / temIntencaoCrescimentoRankingTokens", () => {
    expect(temTokenEletricoHibrido(new Set(["eletricos"]))).toBe(true);
    expect(temTokenEletricoHibrido(new Set(["hibridos"]))).toBe(true);
    expect(temTokenEletricoHibrido(new Set(["flex"]))).toBe(false);
    expect(
      temIntencaoCrescimentoRankingTokens([
        "cidades",
        "que",
        "mais",
        "cresceram",
      ]),
    ).toBe(true);
    expect(
      temIntencaoCrescimentoRankingTokens([
        "maior",
        "crescimento",
        "da",
        "frota",
      ]),
    ).toBe(true);
    expect(
      temIntencaoCrescimentoRankingTokens(["ranking", "de", "crescimento"]),
    ).toBe(true);
    expect(
      temIntencaoCrescimentoRankingTokens(["crescimento", "da", "frota"]),
    ).toBe(false);
    expect(
      temIntencaoCrescimentoRankingTokens(["evolucao", "da", "frota"]),
    ).toBe(false);
    expect(
      hashRankingMunicipiosIndicadorComUfIntencao(
        HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
        "SP",
      ),
    ).toBe("#/ranking/municipios?indicador=eletricos&uf=sp");
    expect(
      hashRankingMunicipiosIndicadorComUfIntencao(
        HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
        "sc",
      ),
    ).toBe("#/ranking/municipios?indicador=crescimento&uf=sc");
    expect(
      hashRankingMunicipiosIndicadorComUfIntencao(
        HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
        "SP",
      ),
    ).toBeNull();
    // Helpers generalizados: UF/região em qualquer ranking territorial.
    expect(
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "SP",
      ),
    ).toBe("#/ranking/municipios?uf=sp");
    expect(
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
        "MG",
      ),
    ).toBe("#/ranking/municipios?tipo=motocicleta&uf=mg");
    expect(
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoIntencao("caminhao"),
        "PR",
      ),
    ).toBe("#/ranking/municipios?tipo=caminhao&uf=pr");
    expect(
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
        "SP",
      ),
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil&uf=sp");
    expect(
      hashRankingMunicipiosComRegiaoIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "sudeste",
      ),
    ).toBe("#/ranking/municipios?regiao=sudeste");
    expect(
      hashRankingMunicipiosComRegiaoIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
        "nordeste",
      ),
    ).toBe("#/ranking/municipios?tipo=motocicleta&regiao=nordeste");
    expect(
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
        "nordeste",
      ),
    ).toBe("#/ranking/estados?tipo=motocicleta&regiao=nordeste");
    expect(
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
        "sul",
      ),
    ).toBe("#/ranking/estados?indicador=automoveis-por-mil&regiao=sul");
    expect(
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
        "sudeste",
      ),
    ).toBe("#/ranking/estados?indicador=eletricos&regiao=sudeste");
    expect(
      hashRankingMunicipiosComRegiaoIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "atlantida",
      ),
    ).toBeNull();
    expect(
      hashRankingMunicipiosComUfIntencao("#/ranking/municipios?uf=sp", "MG"),
    ).toBeNull();
    // Porte populacional (`?porte=` — ordem após uf/regiao em hashRankingMunicipios).
    expect(
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "ate-20k",
      ),
    ).toBe("#/ranking/municipios?porte=ate-20k");
    expect(
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
        "ate-20k",
      ),
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil&porte=ate-20k");
    expect(
      hashRankingMunicipiosComPorteIntencao(
        hashRankingMunicipiosComUfIntencao(
          HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
          "MG",
        )!,
        "20k-100k",
      ),
    ).toBe("#/ranking/municipios?tipo=motocicleta&uf=mg&porte=20k-100k");
    expect(
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_ESTADOS_INTENCAO,
        "ate-20k",
      ),
    ).toBeNull();
    expect(
      hashRankingMunicipiosComPorteIntencao(
        "#/ranking/municipios?porte=ate-20k",
        "20k-100k",
      ),
    ).toBeNull();
    expect(
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "gigante",
      ),
    ).toBeNull();
    // Ordenação crescente (`?ord=valor-asc` — após porte na query canônica).
    expect(ORD_RANKING_TERRITORIAL_ASC_INTENCAO).toBe("valor-asc");
    expect(
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_MUNICIPIOS_INTENCAO),
    ).toBe("#/ranking/municipios?ord=valor-asc");
    expect(
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_ESTADOS_INTENCAO),
    ).toBe("#/ranking/estados?ord=valor-asc");
    expect(
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
      ),
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil&ord=valor-asc");
    expect(
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosComPorteIntencao(
          hashRankingMunicipiosComUfIntencao(
            HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
            "SP",
          )!,
          "100k-500k",
        )!,
      ),
    ).toBe(
      "#/ranking/municipios?tipo=motocicleta&uf=sp&porte=100k-500k&ord=valor-asc",
    );
    expect(
      hashRankingTerritorialComOrdAscIntencao(
        "#/ranking/municipios?ord=valor-asc",
      ),
    ).toBeNull();
    expect(
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_INTENCAO),
    ).toBeNull();
    expect(temIntencaoOrdemCrescenteTokens(["menos", "carros"])).toBe(true);
    expect(temIntencaoOrdemCrescenteTokens(["menor", "frota"])).toBe(true);
    expect(temIntencaoOrdemCrescenteTokens(["menores", "frotas"])).toBe(true);
    expect(temIntencaoOrdemCrescenteTokens(["mais", "carros"])).toBe(false);
    expect(
      temIntencaoCrescimentoRankingTokens([
        "cidades",
        "com",
        "menor",
        "crescimento",
      ]),
    ).toBe(true);
  });

  it("detectarPorteMunicipioIntencao — frases explícitas, nunca nomes próprios", () => {
    expect(detectarPorteMunicipioIntencao(["cidades", "pequenas"])).toBe(
      "ate-20k",
    );
    expect(detectarPorteMunicipioIntencao(["municipios", "pequenos"])).toBe(
      "ate-20k",
    );
    expect(detectarPorteMunicipioIntencao(["porte", "pequeno"])).toBe(
      "ate-20k",
    );
    expect(detectarPorteMunicipioIntencao(["ate", "20", "mil"])).toBe(
      "ate-20k",
    );
    expect(detectarPorteMunicipioIntencao(["cidades", "medias"])).toBe(
      "20k-100k",
    );
    expect(detectarPorteMunicipioIntencao(["municipios", "medios"])).toBe(
      "20k-100k",
    );
    expect(detectarPorteMunicipioIntencao(["porte", "medio"])).toBe("20k-100k");
    expect(detectarPorteMunicipioIntencao(["cidades", "grandes"])).toBe(
      "100k-500k",
    );
    expect(detectarPorteMunicipioIntencao(["municipios", "grandes"])).toBe(
      "100k-500k",
    );
    expect(detectarPorteMunicipioIntencao(["porte", "grande"])).toBe(
      "100k-500k",
    );
    expect(detectarPorteMunicipioIntencao(["metropoles"])).toBe("acima-500k");
    expect(detectarPorteMunicipioIntencao(["metropole"])).toBe("acima-500k");
    expect(detectarPorteMunicipioIntencao(["acima", "de", "500", "mil"])).toBe(
      "acima-500k",
    );
    expect(detectarPorteMunicipioIntencao(["mais", "de", "500", "mil"])).toBe(
      "acima-500k",
    );
    // Nomes próprios com “grande” / “grosso” — nunca viram porte.
    expect(detectarPorteMunicipioIntencao(["campina", "grande"])).toBeNull();
    expect(detectarPorteMunicipioIntencao(["campo", "grande"])).toBeNull();
    expect(detectarPorteMunicipioIntencao(["rio", "grande"])).toBeNull();
    expect(detectarPorteMunicipioIntencao(["praia", "grande"])).toBeNull();
    expect(detectarPorteMunicipioIntencao(["varzea", "grande"])).toBeNull();
    expect(detectarPorteMunicipioIntencao(["mato", "grosso"])).toBeNull();
    expect(
      detectarPorteMunicipioIntencao([
        "cidades",
        "do",
        "rio",
        "grande",
        "do",
        "sul",
        "com",
        "mais",
        "carros",
      ]),
    ).toBeNull();
    expect(detectarPorteMunicipioIntencao(["grande"])).toBeNull();
    expect(detectarPorteMunicipioIntencao(["pequenas"])).toBeNull();
  });

  it("detectarSlugTipoRankingIntencao — slugs SENATRAN reais", () => {
    expect(detectarSlugTipoRankingIntencao(["caminhoes"])).toBe("caminhao");
    expect(detectarSlugTipoRankingIntencao(["caminhonetes"])).toBe(
      "caminhonete",
    );
    expect(detectarSlugTipoRankingIntencao(["camionetas"])).toBe("camioneta");
    expect(detectarSlugTipoRankingIntencao(["onibus"])).toBe("onibus");
    expect(detectarSlugTipoRankingIntencao(["coletivo"])).toBe("onibus");
    expect(detectarSlugTipoRankingIntencao(["coletivos"])).toBe("onibus");
    expect(detectarSlugTipoRankingIntencao(["micro", "onibus"])).toBe(
      "micro-onibus",
    );
    expect(detectarSlugTipoRankingIntencao(["microonibus"])).toBe(
      "micro-onibus",
    );
    expect(detectarSlugTipoRankingIntencao(["utilitarios"])).toBe("utilitario");
    expect(detectarSlugTipoRankingIntencao(["motonetas"])).toBe("motoneta");
    expect(detectarSlugTipoRankingIntencao(["reboques"])).toBe("reboque");
    // Motocicleta não compete com o atalho de motos.
    expect(detectarSlugTipoRankingIntencao(["motos"])).toBeNull();
    expect(detectarSlugTipoRankingIntencao(["motocicletas"])).toBeNull();
    expect(detectarSlugTipoRankingIntencao(["carros"])).toBeNull();
    expect(hashRankingMunicipiosTipoIntencao("caminhao")).toBe(
      "#/ranking/municipios?tipo=caminhao",
    );
    expect(hashRankingEstadosTipoIntencao("onibus")).toBe(
      "#/ranking/estados?tipo=onibus",
    );
    expect(HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO).toBe(
      hashRankingMunicipiosTipoIntencao("motocicleta"),
    );
    expect(HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO).toBe(
      "#/ranking/estados?indicador=motocicletas-por-mil",
    );
    expect(HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO).toBe(
      "#/ranking/municipios?indicador=motos-pct",
    );
    expect(HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO).toBe(
      "#/ranking/estados?indicador=motos-pct",
    );
    expect(HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO).toBe(
      "#/ranking/municipios?indicador=eletricos-pct",
    );
    expect(HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO).toBe(
      "#/ranking/estados?indicador=eletricos-pct",
    );
    expect(HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO).toBe(
      "#/ranking/municipios?indicador=diesel-pct",
    );
    expect(HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO).toBe(
      "#/ranking/estados?indicador=diesel-pct",
    );
    expect(HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO).toBe(
      "#/ranking/estados?indicador=flex-pct",
    );
    expect(HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO).toBe(
      "#/ranking/municipios?indicador=gasolina-pct",
    );
    expect(HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO).toBe(
      "#/ranking/estados?indicador=gasolina-pct",
    );
    expect(HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO).toBe(
      "#/ranking/estados?indicador=idade-media",
    );
    expect(HASH_ESTADO_IDADE_MEDIA_INTENCAO).toBe(
      "#/estado/?indicador=idade-media",
    );
    expect(hashEstadoIdadeMediaIntencao("sp")).toBe(
      "#/estado/SP?indicador=idade-media",
    );
    expect(
      hashEstadoIdadeMediaComOrdAscIntencao(hashEstadoIdadeMediaIntencao("MG")),
    ).toBe("#/estado/MG?indicador=idade-media&ord=valor-asc");
    expect(
      hashEstadoIdadeMediaComOrdAscIntencao(
        "#/estado/MG?indicador=idade-media&ord=valor-asc",
      ),
    ).toBeNull();
    expect(
      ehHrefEstadoIdadeMediaIntencao(
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
      ),
    ).toBe(true);
    expect(ehHrefEstadoIdadeMediaIntencao("#/estado/SP/ano-fabricacao")).toBe(
      false,
    );
    expect(HASH_ESTADO_ELETRICOS_PCT_INTENCAO).toBe(
      "#/estado/?indicador=eletricos-pct",
    );
    expect(hashEstadoEletricosPctIntencao("sp")).toBe(
      "#/estado/SP?indicador=eletricos-pct",
    );
    expect(
      hashEstadoEletricosPctComOrdAscIntencao(
        hashEstadoEletricosPctIntencao("SC"),
      ),
    ).toBe("#/estado/SC?indicador=eletricos-pct&ord=valor-asc");
    expect(
      hashEstadoEletricosPctComOrdAscIntencao(
        "#/estado/SC?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toBeNull();
    expect(
      ehHrefEstadoEletricosPctIntencao(
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toBe(true);
    expect(ehHrefEstadoEletricosPctIntencao("#/estado/SP/combustivel")).toBe(
      false,
    );
    expect(
      ehHrefEstadoEletricosPctIntencao("#/estado/SP?indicador=idade-media"),
    ).toBe(false);
    expect(ORD_RANKING_TERRITORIAL_DESC_INTENCAO).toBe("valor-desc");
    expect(
      hashRankingTerritorialComOrdDescIntencao(
        HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
      ),
    ).toBe("#/ranking/estados?indicador=idade-media&ord=valor-desc");
    expect(
      hashRankingTerritorialComOrdDescIntencao(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc",
      ),
    ).toBeNull();
    // tipo-pct: `tipo` antes de `indicador` (hashRankingMunicipios/Estados).
    expect(hashRankingMunicipiosTipoPctIntencao("caminhao")).toBe(
      "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
    );
    expect(hashRankingEstadosTipoPctIntencao("onibus")).toBe(
      "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
    );
    expect(hashRankingMunicipiosTipoPctIntencao("automovel")).toBe(
      "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
    );
    // por-mil: mesmo contrato (`tipo` antes de `indicador`).
    expect(hashRankingMunicipiosTipoPorMilIntencao("caminhao")).toBe(
      "#/ranking/municipios?tipo=caminhao&indicador=por-mil",
    );
    expect(hashRankingEstadosTipoPorMilIntencao("onibus")).toBe(
      "#/ranking/estados?tipo=onibus&indicador=por-mil",
    );
    expect(HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO).toBe(
      "#/ranking/municipios?indicador=por-mil",
    );
    expect(HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO).toBe(
      "#/ranking/estados?indicador=por-mil",
    );
  });

  it("temIntencaoMotosPctTokens — proporção / percentual / mais moto que carro", () => {
    expect(
      temIntencaoMotosPctTokens(["maior", "proporcao", "de", "motos"]),
    ).toBe(true);
    expect(
      temIntencaoMotosPctTokens(["maior", "percentual", "de", "motos"]),
    ).toBe(true);
    expect(
      temIntencaoMotosPctTokens([
        "participacao",
        "de",
        "motos",
        "por",
        "cidade",
      ]),
    ).toBe(true);
    expect(
      temIntencaoMotosPctTokens([
        "porcentagem",
        "de",
        "motos",
        "por",
        "municipio",
      ]),
    ).toBe(true);
    expect(temIntencaoMotosPctTokens(["mais", "moto", "que", "carro"])).toBe(
      true,
    );
    expect(temIntencaoMotosPctTokens(["mais", "motos", "que", "carros"])).toBe(
      true,
    );
    // Volume absoluto e per capita não são motos-pct.
    expect(temIntencaoMotosPctTokens(["cidades", "com", "mais", "motos"])).toBe(
      false,
    );
    expect(temIntencaoMotosPctTokens(["motos", "por", "habitante"])).toBe(
      false,
    );
    expect(temIntencaoMotosPctTokens(["proporcao", "de", "carros"])).toBe(
      false,
    );
  });

  it("temIntencaoIdadeMediaEstadosTokens — frota mais nova/antiga por estado", () => {
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "estados",
        "com",
        "a",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "estados",
        "com",
        "carros",
        "mais",
        "novos",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "idade",
        "media",
        "da",
        "frota",
        "por",
        "estado",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "estados",
        "com",
        "a",
        "frota",
        "mais",
        "antiga",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "estados",
        "com",
        "carros",
        "mais",
        "velhos",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "estados",
        "com",
        "frota",
        "mais",
        "velha",
      ]),
    ).toBe(true);
    expect(temIntencaoFrotaMaisNovaTokens(["frota", "mais", "nova"])).toBe(
      true,
    );
    expect(temIntencaoFrotaMaisAntigaTokens(["frota", "mais", "antiga"])).toBe(
      true,
    );
    expect(temIntencaoFrotaMaisAntigaTokens(["carros", "mais", "velhos"])).toBe(
      true,
    );
    // Sem estado → página temática / outro destino.
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "idade",
        "da",
        "frota",
        "no",
        "brasil",
      ]),
    ).toBe(false);
    expect(
      temIntencaoIdadeMediaEstadosTokens(["idade", "da", "frota", "em", "sp"]),
    ).toBe(false);
    // Marcas/modelos não competem com o ranking de estados.
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "marcas",
        "com",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoIdadeMediaEstadosTokens([
        "modelos",
        "com",
        "frota",
        "mais",
        "antiga",
      ]),
    ).toBe(false);
    // Ranking genérico de estados sem sinal de idade.
    expect(
      temIntencaoIdadeMediaEstadosTokens(["ranking", "de", "estados"]),
    ).toBe(false);
  });

  it("temIntencaoIdadeMediaCidadesUfTokens — frota mais nova/antiga nas cidades de um estado", () => {
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "cidades",
        "de",
        "sp",
        "com",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "municipios",
        "de",
        "mg",
        "com",
        "carros",
        "mais",
        "antigos",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "cidades",
        "com",
        "carros",
        "mais",
        "velhos",
        "no",
        "parana",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "idade",
        "media",
        "da",
        "frota",
        "das",
        "cidades",
        "de",
        "sc",
      ]),
    ).toBe(true);
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "frota",
        "mais",
        "velha",
        "cidades",
        "do",
        "rs",
      ]),
    ).toBe(true);
    // Sem cidade/município → temática / ranking de estados.
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "idade",
        "da",
        "frota",
        "em",
        "sp",
      ]),
    ).toBe(false);
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "estados",
        "com",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "marcas",
        "com",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoIdadeMediaCidadesUfTokens([
        "modelos",
        "com",
        "frota",
        "mais",
        "antiga",
      ]),
    ).toBe(false);
  });

  it("temIntencaoEletricosPctCidadesUfTokens — % de elétricos nas cidades de um estado", () => {
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "cidades",
        "de",
        "sp",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "municipios",
        "de",
        "mg",
        "com",
        "mais",
        "carros",
        "eletricos",
        "proporcionalmente",
      ]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "percentual",
        "de",
        "carros",
        "eletricos",
        "nas",
        "cidades",
        "do",
        "parana",
      ]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "cidades",
        "de",
        "sc",
        "com",
        "menor",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(true);
    // Nacional / estados / volume absoluto / marcas — não competem.
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(true); // cidade + pct; UF resolvida depois
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "cidades",
        "de",
        "sp",
        "com",
        "mais",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoEletricosPctCidadesUfTokens([
        "marcas",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
  });

  it("temIntencaoDieselPctEstadosTokens — % de diesel por estado", () => {
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "veiculos",
        "a",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "carros",
        "a",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "ranking",
        "de",
        "estados",
        "por",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "percentual",
        "de",
        "diesel",
        "por",
        "estado",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "menor",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "menos",
        "veiculos",
        "a",
        "diesel",
      ]),
    ).toBe(true);
    // Sem estado → dimensão combustível / outro destino.
    expect(
      temIntencaoDieselPctEstadosTokens(["maior", "proporcao", "de", "diesel"]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(false);
    // Não hijack: elétricos, caminhões, frota total, idade média, marcas.
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "caminhoes",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctEstadosTokens(["estados", "com", "maior", "frota"]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "estados",
        "com",
        "a",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctEstadosTokens([
        "marcas",
        "com",
        "mais",
        "carros",
        "a",
        "diesel",
      ]),
    ).toBe(false);
  });

  it("temIntencaoDieselPctMunicipiosTokens — % de diesel por cidade/município", () => {
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "municipios",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "carros",
        "a",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "veiculos",
        "a",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctMunicipiosTokens(["cidades", "mais", "diesel"]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctMunicipiosTokens(["cidades", "menos", "diesel"]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "ranking",
        "de",
        "cidades",
        "por",
        "diesel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "com",
        "menor",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(true);
    // Sem cidade → dimensão combustível / outro destino.
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(false);
    // Não hijack: elétricos, caminhões, frota total, idade média, marcas.
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "caminhoes",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "frota",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "cidades",
        "de",
        "sp",
        "com",
        "a",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoDieselPctMunicipiosTokens([
        "marcas",
        "com",
        "mais",
        "carros",
        "a",
        "diesel",
      ]),
    ).toBe(false);
  });

  it("temTokenFlexCombustivel — flex / bicombustível / álcool+gasolina", () => {
    expect(temTokenFlexCombustivel(new Set(["flex"]))).toBe(true);
    expect(temTokenFlexCombustivel(new Set(["bicombustivel"]))).toBe(true);
    expect(temTokenFlexCombustivel(new Set(["bicombustiveis"]))).toBe(true);
    expect(temTokenFlexCombustivel(new Set(["alcool", "gasolina"]))).toBe(true);
    expect(temTokenFlexCombustivel(new Set(["etanol", "gasolina"]))).toBe(true);
    expect(temTokenFlexCombustivel(new Set(["alcool/gasolina"]))).toBe(true);
    expect(temTokenFlexCombustivel(new Set(["etanol/gasolina"]))).toBe(true);
    expect(temTokenFlexCombustivel(new Set(["gasolina"]))).toBe(false);
    expect(temTokenFlexCombustivel(new Set(["alcool"]))).toBe(false);
    expect(temTokenFlexCombustivel(new Set(["diesel"]))).toBe(false);
  });

  it("temTokenGasolinaPura — gasolina isolada, sem flex/álcool", () => {
    expect(temTokenGasolinaPura(new Set(["gasolina"]))).toBe(true);
    expect(temTokenGasolinaPura(new Set(["gasolina", "pura"]))).toBe(true);
    expect(temTokenGasolinaPura(new Set(["alcool", "gasolina"]))).toBe(false);
    expect(temTokenGasolinaPura(new Set(["etanol", "gasolina"]))).toBe(false);
    expect(temTokenGasolinaPura(new Set(["alcool/gasolina"]))).toBe(false);
    expect(temTokenGasolinaPura(new Set(["flex"]))).toBe(false);
    expect(temTokenGasolinaPura(new Set(["diesel"]))).toBe(false);
  });

  it("temIntencaoFlexPctEstadosTokens — % de flex por estado", () => {
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "carros",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "veiculos",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "ranking",
        "de",
        "estados",
        "por",
        "flex",
      ]),
    ).toBe(true);
    expect(temIntencaoFlexPctEstadosTokens(["ranking", "flex"])).toBe(true);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "proporcao",
        "de",
        "veiculos",
        "flex",
        "por",
        "estado",
      ]),
    ).toBe(true);
    expect(temIntencaoFlexPctEstadosTokens(["estados", "menos", "flex"])).toBe(
      true,
    );
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "menor",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "carros",
        "bicombustivel",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "proporcao",
        "de",
        "alcool",
        "e",
        "gasolina",
        "por",
        "estado",
      ]),
    ).toBe(true);
    // Sem estado → dimensão combustível / outro destino.
    expect(
      temIntencaoFlexPctEstadosTokens(["maior", "proporcao", "de", "flex"]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(false);
    // Não hijack: diesel, elétricos, caminhões, frota total, idade, marcas.
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctEstadosTokens(["estados", "com", "mais", "caminhoes"]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctEstadosTokens(["estados", "com", "maior", "frota"]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "estados",
        "com",
        "a",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctEstadosTokens([
        "marcas",
        "com",
        "mais",
        "carros",
        "flex",
      ]),
    ).toBe(false);
  });

  it("temIntencaoGasolinaPctEstadosTokens — % de gasolina pura por estado", () => {
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "carros",
        "a",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "veiculos",
        "a",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "ranking",
        "de",
        "estados",
        "por",
        "gasolina",
      ]),
    ).toBe(true);
    expect(temIntencaoGasolinaPctEstadosTokens(["ranking", "gasolina"])).toBe(
      true,
    );
    expect(
      temIntencaoGasolinaPctEstadosTokens(["ranking", "gasolina", "estados"]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "proporcao",
        "de",
        "gasolina",
        "por",
        "estado",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctEstadosTokens(["estados", "menos", "gasolina"]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "menor",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(true);
    // Sem estado → dimensão combustível / outro destino.
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(false);
    // Não hijack: flex / álcool+gasolina, diesel, elétricos, caminhões, frota.
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "proporcao",
        "de",
        "alcool",
        "e",
        "gasolina",
        "por",
        "estado",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "proporcao",
        "de",
        "alcool/gasolina",
        "por",
        "estado",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "mais",
        "caminhoes",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens(["estados", "com", "maior", "frota"]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "estados",
        "com",
        "a",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctEstadosTokens([
        "marcas",
        "com",
        "mais",
        "carros",
        "a",
        "gasolina",
      ]),
    ).toBe(false);
  });

  it("temIntencaoGasolinaPctMunicipiosTokens — % de gasolina pura por cidade/município", () => {
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "municipios",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "carros",
        "a",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "veiculos",
        "a",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens(["cidades", "mais", "gasolina"]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens(["cidades", "menos", "gasolina"]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "ranking",
        "de",
        "cidades",
        "por",
        "gasolina",
      ]),
    ).toBe(true);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "menor",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(true);
    // Sem cidade → dimensão combustível / outro destino.
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "gasolina",
      ]),
    ).toBe(false);
    // Não hijack: flex / álcool+gasolina, diesel, elétricos, caminhões, frota.
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "carros",
        "alcool",
        "e",
        "gasolina",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "alcool/gasolina",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "caminhoes",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "frota",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "cidades",
        "de",
        "sp",
        "com",
        "a",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoGasolinaPctMunicipiosTokens([
        "marcas",
        "com",
        "mais",
        "carros",
        "a",
        "gasolina",
      ]),
    ).toBe(false);
  });

  it("temIntencaoFlexPctMunicipiosTokens — % de flex por cidade/município", () => {
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "municipios",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "carros",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "veiculos",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens(["cidades", "mais", "flex"]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens(["cidades", "mais", "bicombustiveis"]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens(["cidades", "menos", "flex"]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "ranking",
        "de",
        "cidades",
        "por",
        "flex",
      ]),
    ).toBe(true);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "com",
        "menor",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(true);
    // Sem cidade → dimensão combustível / outro destino.
    expect(
      temIntencaoFlexPctMunicipiosTokens(["maior", "proporcao", "de", "flex"]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "estados",
        "com",
        "maior",
        "proporcao",
        "de",
        "flex",
      ]),
    ).toBe(false);
    // Não hijack: diesel, elétricos, caminhões, frota total, idade média, marcas.
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "diesel",
      ]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "com",
        "maior",
        "proporcao",
        "de",
        "eletricos",
      ]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "com",
        "mais",
        "caminhoes",
      ]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctMunicipiosTokens(["cidades", "com", "maior", "frota"]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "cidades",
        "de",
        "sp",
        "com",
        "a",
        "frota",
        "mais",
        "nova",
      ]),
    ).toBe(false);
    expect(
      temIntencaoFlexPctMunicipiosTokens([
        "marcas",
        "com",
        "mais",
        "carros",
        "flex",
      ]),
    ).toBe(false);
  });

  it("temIntencaoEletricosPctTokens — proporção / % de elétricos e híbridos", () => {
    expect(
      temIntencaoEletricosPctTokens(["maior", "proporcao", "de", "eletricos"]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctTokens(["maior", "%", "de", "eletricos"]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctTokens(["proporcao", "de", "carros", "eletricos"]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctTokens([
        "mais",
        "carros",
        "eletricos",
        "proporcionalmente",
      ]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctTokens([
        "maior",
        "percentual",
        "de",
        "veiculos",
        "eletricos",
      ]),
    ).toBe(true);
    expect(
      temIntencaoEletricosPctTokens([
        "participacao",
        "de",
        "hibridos",
        "por",
        "cidade",
      ]),
    ).toBe(true);
    expect(temLexPctFrotaTokens(["maior", "%", "de", "eletricos"])).toBe(true);
    expect(temLexPctFrotaTokens(["proporcionalmente"])).toBe(true);
    expect(temLexPctFrotaTokens(["proporcional"])).toBe(true);
    // Volume absoluto sem lexema de % permanece em `eletricos`.
    expect(
      temIntencaoEletricosPctTokens([
        "cidades",
        "com",
        "mais",
        "carros",
        "eletricos",
      ]),
    ).toBe(false);
    expect(temIntencaoEletricosPctTokens(["mais", "eletricos"])).toBe(false);
    // Sem elétrico/híbrido não é eletricos-pct.
    expect(
      temIntencaoEletricosPctTokens(["maior", "proporcao", "de", "motos"]),
    ).toBe(false);
  });

  it("temIntencaoTipoPctTokens — proporção de tipos SENATRAN (não motos)", () => {
    expect(
      temLexPctFrotaTokens(["maior", "proporcao", "de", "caminhoes"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["maior", "proporcao", "de", "caminhoes"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["maior", "percentual", "de", "caminhonetes"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "participacao",
        "de",
        "onibus",
        "por",
        "cidade",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["maior", "proporcao", "de", "carros"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["maior", "percentual", "de", "automoveis"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "participacao",
        "de",
        "automoveis",
        "na",
        "frota",
        "por",
        "cidade",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["percentual", "de", "carros", "por", "estado"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "cidades",
        "com",
        "menor",
        "proporcao",
        "de",
        "carros",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "participacao",
        "de",
        "picapes",
        "na",
        "frota",
        "por",
        "cidade",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "percentual",
        "de",
        "caminhonetes",
        "por",
        "estado",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "cidades",
        "com",
        "menor",
        "proporcao",
        "de",
        "picapes",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["maior", "proporcao", "de", "pickups"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "participacao",
        "de",
        "coletivos",
        "na",
        "frota",
        "por",
        "cidade",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["percentual", "de", "onibus", "por", "estado"]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens([
        "cidades",
        "com",
        "menor",
        "proporcao",
        "de",
        "onibus",
      ]),
    ).toBe(true);
    expect(
      temIntencaoTipoPctTokens(["maior", "proporcao", "de", "coletivos"]),
    ).toBe(true);
    expect(detectarSlugTipoPctRankingIntencao(["caminhoes"])).toBe("caminhao");
    expect(detectarSlugTipoPctRankingIntencao(["caminhonetes"])).toBe(
      "caminhonete",
    );
    expect(detectarSlugTipoPctRankingIntencao(["picape"])).toBe("caminhonete");
    expect(detectarSlugTipoPctRankingIntencao(["picapes"])).toBe("caminhonete");
    expect(detectarSlugTipoPctRankingIntencao(["pickup"])).toBe("caminhonete");
    expect(detectarSlugTipoPctRankingIntencao(["pickups"])).toBe("caminhonete");
    expect(detectarSlugTipoPctRankingIntencao(["onibus"])).toBe("onibus");
    expect(detectarSlugTipoPctRankingIntencao(["coletivo"])).toBe("onibus");
    expect(detectarSlugTipoPctRankingIntencao(["coletivos"])).toBe("onibus");
    expect(detectarSlugTipoPctRankingIntencao(["carros"])).toBe("automovel");
    expect(detectarSlugTipoPctRankingIntencao(["automoveis"])).toBe(
      "automovel",
    );
    expect(detectarSlugTipoPctRankingIntencao(["carro"])).toBe("automovel");
    expect(detectarSlugTipoPctRankingIntencao(["automovel"])).toBe("automovel");
    // Volume absoluto sem lexema de % não é tipo-pct.
    expect(
      temIntencaoTipoPctTokens(["cidades", "com", "mais", "caminhoes"]),
    ).toBe(false);
    expect(
      temIntencaoTipoPctTokens(["cidades", "com", "mais", "caminhonetes"]),
    ).toBe(false);
    expect(
      temIntencaoTipoPctTokens(["cidades", "com", "mais", "picapes"]),
    ).toBe(false);
    expect(temIntencaoTipoPctTokens(["cidades", "com", "mais", "onibus"])).toBe(
      false,
    );
    expect(
      temIntencaoTipoPctTokens(["cidades", "com", "mais", "coletivos"]),
    ).toBe(false);
    expect(temIntencaoTipoPctTokens(["cidades", "com", "mais", "carros"])).toBe(
      false,
    );
    expect(temIntencaoTipoPctTokens(["estados", "com", "mais", "carros"])).toBe(
      false,
    );
    // Per capita não é tipo-pct.
    expect(temIntencaoTipoPctTokens(["carros", "por", "habitante"])).toBe(
      false,
    );
    // Motos continuam em motos-pct (não tipo-pct).
    expect(temIntencaoTipoPctTokens(["proporcao", "de", "motos"])).toBe(false);
    expect(temIntencaoMotosPctTokens(["proporcao", "de", "motos"])).toBe(true);
    // Elétricos/híbridos ficam em eletricos-pct (não tipo-pct / automovel).
    expect(
      temIntencaoTipoPctTokens(["proporcao", "de", "carros", "eletricos"]),
    ).toBe(false);
    expect(
      temIntencaoEletricosPctTokens(["proporcao", "de", "carros", "eletricos"]),
    ).toBe(true);
    // Combustíveis dedicados não são tipo-pct de automóvel.
    expect(temIntencaoTipoPctTokens(["proporcao", "de", "flex"])).toBe(false);
    expect(temIntencaoTipoPctTokens(["proporcao", "de", "diesel"])).toBe(false);
    expect(temIntencaoTipoPctTokens(["proporcao", "de", "gasolina"])).toBe(
      false,
    );
    // Sem tipo concreto.
    expect(temIntencaoTipoPctTokens(["maior", "proporcao"])).toBe(false);
  });

  it("temIntencaoPorHabitanteTokens — habitante / hab / per capita / por mil", () => {
    expect(temIntencaoPorHabitanteTokens(["por", "habitante"])).toBe(true);
    expect(temIntencaoPorHabitanteTokens(["por", "habitantes"])).toBe(true);
    expect(temIntencaoPorHabitanteTokens(["por", "mil", "hab"])).toBe(true);
    expect(temIntencaoPorHabitanteTokens(["por", "1000", "habitantes"])).toBe(
      true,
    );
    expect(temIntencaoPorHabitanteTokens(["per", "capita"])).toBe(true);
    expect(temIntencaoPorHabitanteTokens(["por", "mil"])).toBe(true);
    expect(temIntencaoPorHabitanteTokens(["motos", "por", "mil"])).toBe(true);
    expect(
      temIntencaoPorHabitanteTokens(["cidades", "com", "mais", "motos"]),
    ).toBe(false);
    expect(temIntencaoPorHabitanteTokens(["carros"])).toBe(false);
  });

  it("temIntencaoTipoPorMilTokens / frota — per capita de tipos e frota total", () => {
    expect(temLexMotorizacaoTokens(["taxa", "de", "motorizacao"])).toBe(true);
    expect(
      temIntencaoTipoPorMilTokens([
        "cidades",
        "com",
        "mais",
        "caminhoes",
        "por",
        "habitante",
      ]),
    ).toBe(true);
    expect(temIntencaoTipoPorMilTokens(["onibus", "por", "1000", "hab"])).toBe(
      true,
    );
    expect(
      temIntencaoTipoPorMilTokens(["caminhonetes", "por", "habitante"]),
    ).toBe(true);
    // Volume absoluto sem habitante não é por-mil.
    expect(
      temIntencaoTipoPorMilTokens(["cidades", "com", "mais", "caminhoes"]),
    ).toBe(false);
    // Carros/motos ficam nos indicadores dedicados.
    expect(temIntencaoTipoPorMilTokens(["carros", "por", "habitante"])).toBe(
      false,
    );
    expect(temIntencaoTipoPorMilTokens(["motos", "por", "habitante"])).toBe(
      false,
    );
    expect(temIntencaoFrotaPorMilTokens(["veiculos", "por", "habitante"])).toBe(
      true,
    );
    expect(temIntencaoFrotaPorMilTokens(["frota", "por", "habitante"])).toBe(
      true,
    );
    expect(temIntencaoFrotaPorMilTokens(["taxa", "de", "motorizacao"])).toBe(
      true,
    );
    expect(temIntencaoFrotaPorMilTokens(["motorizacao", "por", "cidade"])).toBe(
      true,
    );
    expect(
      temIntencaoFrotaPorMilTokens([
        "estados",
        "com",
        "mais",
        "veiculos",
        "por",
        "habitante",
      ]),
    ).toBe(true);
    // Carros/motos/tipos concretos não são frota total.
    expect(temIntencaoFrotaPorMilTokens(["carros", "por", "habitante"])).toBe(
      false,
    );
    expect(temIntencaoFrotaPorMilTokens(["motos", "por", "habitante"])).toBe(
      false,
    );
    expect(
      temIntencaoFrotaPorMilTokens(["caminhoes", "por", "habitante"]),
    ).toBe(false);
  });

  it("resolverHrefRankingMmIntencao — marcas/modelos com rotas reais", () => {
    expect(resolverHrefRankingMmIntencao(["ranking", "de", "marcas"])).toBe(
      HASH_RANKING_MARCAS_INTENCAO,
    );
    expect(resolverHrefRankingMmIntencao(["marcas", "mais", "populares"])).toBe(
      HASH_RANKING_MARCAS_INTENCAO,
    );
    expect(
      resolverHrefRankingMmIntencao([
        "marcas",
        "com",
        "mais",
        "carros",
        "no",
        "brasil",
      ]),
    ).toBe(HASH_RANKING_MARCAS_INTENCAO);
    expect(resolverHrefRankingMmIntencao(["ranking", "de", "modelos"])).toBe(
      HASH_RANKING_MODELOS_INTENCAO,
    );
    expect(
      resolverHrefRankingMmIntencao([
        "modelos",
        "mais",
        "populares",
        "no",
        "brasil",
      ]),
    ).toBe(HASH_RANKING_MODELOS_INTENCAO);
    expect(
      resolverHrefRankingMmIntencao([
        "carros",
        "mais",
        "comuns",
        "no",
        "brasil",
      ]),
    ).toBe(HASH_RANKING_MODELOS_INTENCAO);
    expect(
      resolverHrefRankingMmIntencao([
        "motos",
        "mais",
        "comuns",
        "no",
        "brasil",
      ]),
    ).toBe(HASH_RANKING_MODELOS_MOTOS_INTENCAO);
    expect(
      resolverHrefRankingMmIntencao(["marcas", "com", "mais", "motos"]),
    ).toBe(HASH_RANKING_MARCAS_MOTOS_INTENCAO);
    expect(resolverHrefRankingMmIntencao(["marcas", "de", "motos"])).toBe(
      HASH_RANKING_MARCAS_MOTOS_INTENCAO,
    );
    expect(resolverHrefRankingMmIntencao(["modelos", "de", "motos"])).toBe(
      HASH_RANKING_MODELOS_MOTOS_INTENCAO,
    );
    expect(resolverHrefRankingMmIntencao(["ranking"])).toBeNull();
    expect(resolverHrefRankingMmIntencao(["marcas", "exclusivas"])).toBe(
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    );
    expect(
      resolverHrefRankingMmIntencao(["marcas", "de", "carros", "exclusivos"]),
    ).toBe(HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO);
    expect(resolverHrefRankingMmIntencao(["marcas", "de", "supercarros"])).toBe(
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    );
    expect(
      resolverHrefRankingMmIntencao(["modelos", "de", "motos", "exclusivas"]),
    ).toBe(HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(
      resolverHrefRankingMmIntencao(["carros", "mais", "exclusivos"]),
    ).toBe(HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO);
    // Sem marcas/modelos → null (página `#/exclusivos`).
    expect(
      resolverHrefRankingMmIntencao(["ranking", "de", "carros", "exclusivos"]),
    ).toBeNull();
    expect(ehHrefRankingMmIntencao(HASH_RANKING_MARCAS_INTENCAO)).toBe(true);
    expect(ehHrefRankingMmIntencao(HASH_RANKING_MODELOS_INTENCAO)).toBe(true);
    expect(ehHrefRankingMmIntencao("#/ranking/sp?tipo=marcas")).toBe(true);
    expect(
      ehHrefRankingMmIntencao(
        "#/ranking/mg?tipo=modelos&exclusivas=motos&com_modelo=1",
      ),
    ).toBe(true);
    expect(
      ehHrefRankingMmExclusivasIntencao(
        HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
      ),
    ).toBe(true);
    expect(
      ehHrefRankingMmExclusivasIntencao(HASH_RANKING_MARCAS_INTENCAO),
    ).toBe(false);
    expect(ehHrefRankingMmIntencao(HASH_RANKING_INTENCAO)).toBe(false);
    expect(ehHrefRankingMmIntencao("#/ranking/sp")).toBe(false);
    expect(ehHrefRankingMmIntencao(HASH_RANKING_ESTADOS_INTENCAO)).toBe(false);
    expect(hashRankingMmUfIntencao("SP", HASH_RANKING_MARCAS_INTENCAO)).toBe(
      "#/ranking/sp?tipo=marcas",
    );
    expect(
      hashRankingMmUfIntencao("MG", HASH_RANKING_MODELOS_MOTOS_INTENCAO),
    ).toBe("#/ranking/mg?tipo=modelos&exclusivas=motos&com_modelo=1");
    expect(
      hashRankingMmUfIntencao(
        "SP",
        HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
      ),
    ).toBe("#/ranking/sp?tipo=marcas&exclusivas=carros");
    expect(hashRankingMmUfIntencao("SP", HASH_RANKING_INTENCAO)).toBeNull();
  });

  it("dimensões temáticas nacionais (combustível / cores / ano / tipos / histórico)", () => {
    expect(detectarPaginasIntencao(["frota", "por", "combustivel"])).toEqual([
      HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["carros", "eletricos"])).toEqual([
      HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["cores", "de", "carros"])).toEqual([
      HASH_BRASIL_CORES_INTENCAO,
    ]);
    expect(
      detectarPaginasIntencao(["cor", "mais", "comum", "de", "carro"]),
    ).toEqual([HASH_BRASIL_CORES_INTENCAO]);
    expect(
      detectarPaginasIntencao(["carros", "por", "ano", "de", "fabricacao"]),
    ).toEqual([HASH_BRASIL_ANO_FABRICACAO_INTENCAO]);
    expect(detectarPaginasIntencao(["idade", "da", "frota"])).toEqual([
      HASH_BRASIL_ANO_FABRICACAO_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["tipos", "de", "veiculos"])).toEqual([
      HASH_BRASIL_TIPOS_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["quantos", "caminhoes"])).toEqual([
      HASH_BRASIL_TIPOS_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["evolucao", "da", "frota"])).toEqual([
      HASH_BRASIL_HISTORICO_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["historico", "de", "carros"])).toEqual([
      HASH_BRASIL_HISTORICO_INTENCAO,
    ]);
    expect(detectarPaginasIntencao(["crescimento", "da", "frota"])).toEqual([
      HASH_BRASIL_HISTORICO_INTENCAO,
    ]);
    // Exclusivos / ranking ganham da dimensão.
    expect(detectarPaginasIntencao(["eletricos", "exclusivos"])).toEqual([
      HASH_EXCLUSIVOS,
    ]);
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "carros"]),
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
  });
});

describe("detectarDimensaoBrasilIntencao / detectarSlugDimensaoIntencao", () => {
  it("prioriza combustível sobre cores quando ambos aparecem", () => {
    expect(
      detectarDimensaoBrasilIntencao(["carros", "brancos", "eletricos"]),
    ).toBe(HASH_BRASIL_COMBUSTIVEL_INTENCAO);
    expect(
      detectarSlugDimensaoIntencao(["carros", "brancos", "eletricos"]),
    ).toBe("combustivel");
  });

  it("detecta histórico nacional e marcas/modelos sem página #/brasil", () => {
    expect(detectarDimensaoBrasilIntencao(["evolucao", "da", "frota"])).toBe(
      HASH_BRASIL_HISTORICO_INTENCAO,
    );
    expect(detectarDimensaoBrasilIntencao(["historico", "brasil"])).toBe(
      HASH_BRASIL_HISTORICO_INTENCAO,
    );
    expect(detectarSlugDimensaoIntencao(["marcas", "mais", "comuns"])).toBe(
      "marcas",
    );
    expect(detectarSlugDimensaoIntencao(["modelos", "mais", "comuns"])).toBe(
      "modelos",
    );
    expect(detectarDimensaoBrasilIntencao(["marcas", "mais", "comuns"])).toBe(
      null,
    );
  });
});

describe("ufDoLocalTematicoIntencao / slugRegiaoDoLocalTematicoIntencao", () => {
  it("homônimos cidade+UF preferem o estado na página temática", () => {
    expect(ufDoLocalTematicoIntencao("sao paulo", ctx)).toBe("SP");
    expect(ufDoLocalTematicoIntencao("rio de janeiro", ctx)).toBe("RJ");
    expect(ufDoLocalTematicoIntencao("sp", ctx)).toBe("SP");
    expect(ufDoLocalTematicoIntencao("minas gerais", ctx)).toBe("MG");
    expect(ufDoLocalTematicoIntencao("curitiba", ctx)).toBeNull();
  });

  it("resolve slugs de região", () => {
    expect(slugRegiaoDoLocalTematicoIntencao("nordeste")).toBe("nordeste");
    expect(slugRegiaoDoLocalTematicoIntencao("centro oeste")).toBe(
      "centro-oeste",
    );
    expect(slugRegiaoDoLocalTematicoIntencao("sul")).toBe("sul");
  });
});

describe("codigoMunicipioDoLocalTematicoIntencao / detectarSlugDimensaoMunicipioIntencao", () => {
  it("não rouba homônimos cidade+UF nem regiões", () => {
    expect(codigoMunicipioDoLocalTematicoIntencao("sao paulo", ctx)).toBeNull();
    expect(codigoMunicipioDoLocalTematicoIntencao("sp", ctx)).toBeNull();
    expect(codigoMunicipioDoLocalTematicoIntencao("nordeste", ctx)).toBeNull();
  });

  it("resolve cidade única, apelido e desambiguação por UF/população", () => {
    expect(codigoMunicipioDoLocalTematicoIntencao("curitiba", ctx)).toBe(
      "4106902",
    );
    expect(codigoMunicipioDoLocalTematicoIntencao("cwb", ctx)).toBe("4106902");
    expect(codigoMunicipioDoLocalTematicoIntencao("campinas sp", ctx)).toBe(
      "3509502",
    );
    expect(codigoMunicipioDoLocalTematicoIntencao("campinas pi", ctx)).toBe(
      "2202709",
    );
    // Sem UF → maior população (Campinas/SP).
    expect(codigoMunicipioDoLocalTematicoIntencao("campinas", ctx)).toBe(
      "3509502",
    );
  });

  it("detecta histórico / evolução / crescimento (Brasil, UF, região ou município)", () => {
    expect(
      detectarSlugDimensaoMunicipioIntencao(["historico", "da", "frota"]),
    ).toBe("historico");
    expect(
      detectarSlugDimensaoMunicipioIntencao(["evolucao", "da", "frota"]),
    ).toBe("historico");
    expect(detectarSlugDimensaoIntencao(["historico", "da", "frota"])).toBe(
      "historico",
    );
    expect(detectarSlugDimensaoIntencao(["evolucao", "da", "frota"])).toBe(
      "historico",
    );
    expect(detectarSlugDimensaoIntencao(["crescimento", "da", "frota"])).toBe(
      "historico",
    );
    expect(detectarDimensaoBrasilIntencao(["crescimento", "da", "frota"])).toBe(
      HASH_BRASIL_HISTORICO_INTENCAO,
    );
  });
});

describe("classificarLocalIntencao / montarSubtituloExclusivos", () => {
  it("classifica cidade, estado e região", () => {
    expect(classificarLocalIntencao("curitiba", ctx)).toBe("cidade");
    expect(classificarLocalIntencao("sc", ctx)).toBe("estado");
    expect(classificarLocalIntencao("santa catarina", ctx)).toBe("estado");
    expect(classificarLocalIntencao("sul", ctx)).toBe("regiao");
    expect(classificarLocalIntencao("centro oeste", ctx)).toBe("regiao");
    expect(classificarLocalIntencao("sampa", ctx)).toBe("cidade");
    expect(classificarLocalIntencao("sao paulo", ctx)).toBe("cidade");
  });

  it("monta subtítulos separados para carros e motos", () => {
    expect(montarSubtituloExclusivos("carros", "cidade")).toBe(
      "seção de carros exclusivos da cidade",
    );
    expect(montarSubtituloExclusivos("motos", "estado")).toBe(
      "seção de motos exclusivas do estado",
    );
    expect(montarSubtituloExclusivos("carros", "regiao")).toBe(
      "seção de carros exclusivos da região",
    );
    expect(montarSubtituloExclusivos("motos", "brasil")).toBe(
      "ranking de motos exclusivas no Brasil",
    );
    expect(montarSubtituloExclusivos("carros", null)).toBe(
      "página de carros exclusivos",
    );
  });
});

describe("interpretarIntencaoBuscaGlobal — municípios", () => {
  it.each([
    "quantos carros em curitiba",
    "quantos carros tem em curitiba?",
    "Quantos carros em Curitiba",
    "frota de curitiba",
    "frota de campinas",
  ])("extrai município de “%s”", (q) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.perguntaNatural).toBe(true);
    expect(i.localCandidato).toMatch(/curitiba|campinas/);
    expect(i.consultaBusca).toMatch(/curitiba|campinas/);
    expect(i.grupoExclusivos).toBeNull();
  });

  it("aceita floripa / florianopolis sem acento", () => {
    const a = interpretarIntencaoBuscaGlobal(
      "quantos carros tem em florianopolis",
      ctx,
    );
    expect(a.localCandidato).toBe("florianopolis");
    const b = interpretarIntencaoBuscaGlobal("quantos carros em floripa", ctx);
    expect(b.localCandidato).toBe("floripa");
  });
});

describe("interpretarIntencaoBuscaGlobal — Brasil", () => {
  it.each([
    "quantos carros no brasil",
    "frota do brasil",
    "total de veiculos no brasil",
    "total de veículos no Brasil?",
    "quantas motos no brasil",
  ])("marca página Brasil em “%s”", (q) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.querBrasil).toBe(true);
    expect(i.paginasPrioritarias).toContain(HASH_BRASIL);
    expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias).not.toContain(HASH_RANKING_INTENCAO);
    expect(i.paginasPrioritarias).not.toContain(
      HASH_RANKING_MUNICIPIOS_INTENCAO,
    );
  });
});

describe("interpretarIntencaoBuscaGlobal — estados", () => {
  it.each([
    ["quantos carros em sp", "sp"],
    ["quantos carros em minas gerais", "minas gerais"],
    ["frota do parana", "parana"],
  ])("extrai UF de “%s”", (q, local) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.localCandidato).toBe(local);
  });
});

describe("interpretarIntencaoBuscaGlobal — marcas", () => {
  it.each([
    ["quantas ferraris no brasil", "ferrari"],
    ["quantas porsches", "porsche"],
    ["carros da volkswagen", "volkswagen"],
    ["quantas lamborghinis", "lamborghini"],
    ["bmws", "bmw"],
  ])("singulariza marca em “%s”", (q, marca) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.marcasCandidatas).toContain(marca);
    expect(i.consultaBusca).toContain(marca);
  });

  it("marca + município juntos", () => {
    const i = interpretarIntencaoBuscaGlobal(
      "quantas ferraris em sao paulo",
      ctx,
    );
    expect(i.marcasCandidatas).toContain("ferrari");
    expect(i.localCandidato).toMatch(/sao paulo/);
  });

  it("marca + balneario camboriu", () => {
    const i = interpretarIntencaoBuscaGlobal(
      "porsche em balneario camboriu",
      ctx,
    );
    expect(i.marcasCandidatas).toContain("porsche");
    expect(i.localCandidato).toBe("balneario camboriu");
  });

  it("modelo + local: preserva marca e código numérico (911 / 488)", () => {
    const a = interpretarIntencaoBuscaGlobal(
      "quantos porsche 911 em sao paulo",
      ctx,
    );
    expect(a.marcasCandidatas).toEqual(
      expect.arrayContaining(["porsche", "911"]),
    );
    expect(a.localCandidato).toMatch(/sao paulo/);

    const b = interpretarIntencaoBuscaGlobal(
      "quantas ferrari 488 no brasil",
      ctx,
    );
    expect(b.marcasCandidatas).toEqual(
      expect.arrayContaining(["ferrari", "488"]),
    );
    expect(b.querBrasil).toBe(true);
  });

  it("modelo + cidade/UF/região (civic / strada)", () => {
    const cidade = interpretarIntencaoBuscaGlobal(
      "quantos civic em curitiba",
      ctx,
    );
    expect(cidade.marcasCandidatas).toContain("civic");
    expect(cidade.localCandidato).toBe("curitiba");

    const uf = interpretarIntencaoBuscaGlobal("honda civic no parana", ctx);
    expect(uf.marcasCandidatas).toEqual(
      expect.arrayContaining(["honda", "civic"]),
    );
    expect(uf.localCandidato).toBe("parana");

    const regiao = interpretarIntencaoBuscaGlobal(
      "quantos fiat strada no sul",
      ctx,
    );
    expect(regiao.marcasCandidatas).toEqual(
      expect.arrayContaining(["fiat", "strada"]),
    );
    expect(regiao.localCandidato).toBe("sul");
  });
});

describe("interpretarIntencaoBuscaGlobal — exclusivos locais (cidade/UF/região)", () => {
  it.each([
    "carros exclusivos em curitiba",
    "Carros Exclusivos em Curitiba",
    "carros exclusivos em cúritiba",
    "exclusivos em curitiba",
  ])("cidade: “%s” → #/exclusivos + subtítulo da cidade", (q) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias).not.toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(i.paginasPrioritarias.some(ehHrefEstadoRegiaoTematicoIntencao)).toBe(
      false,
    );
    expect(i.localCandidato).toBe("curitiba");
    expect(i.grupoExclusivos).toBe("carros");
    expect(i.subtituloExclusivos).toBe("seção de carros exclusivos da cidade");
    expect(i.consultaBusca).toBe("curitiba");
  });

  it.each([
    "motos exclusivas em curitiba",
    "MOTOS EXCLUSIVAS EM CURITIBA",
    "motos exclusivas em sp",
    "quais motos exclusivas tem em floripa",
  ])("motos + local: “%s” → motos (nunca carros)", (q) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias.some(ehHrefEstadoRegiaoTematicoIntencao)).toBe(
      false,
    );
    expect(i.localCandidato).toMatch(/curitiba|sp|floripa/);
    expect(i.grupoExclusivos).toBe("motos");
    expect(i.subtituloExclusivos).toMatch(/motos exclusivas/);
    expect(i.subtituloExclusivos).not.toMatch(/carros/);
  });

  it.each([
    [
      "carros exclusivos em sc",
      "sc",
      hashTemaEstadoIntencao("SC", "exclusivos"),
    ],
    [
      "carros exclusivos em SC",
      "sc",
      hashTemaEstadoIntencao("SC", "exclusivos"),
    ],
    [
      "carros exclusivos em santa catarina",
      "santa catarina",
      hashTemaEstadoIntencao("SC", "exclusivos"),
    ],
    ["exclusivos em sp", "sp", hashTemaEstadoIntencao("SP", "exclusivos")],
    [
      "exclusivos em sao paulo",
      "sao paulo",
      hashTemaEstadoIntencao("SP", "exclusivos"),
    ],
    [
      "quais carros exclusivos tem no rio de janeiro",
      "rio de janeiro",
      hashTemaEstadoIntencao("RJ", "exclusivos"),
    ],
    [
      "carros exclusivos no sul",
      "sul",
      hashTemaRegiaoIntencao("sul", "exclusivos"),
    ],
    [
      "carros exclusivos na região sul",
      "sul",
      hashTemaRegiaoIntencao("sul", "exclusivos"),
    ],
    [
      "carros exclusivos no centro-oeste",
      "centro oeste",
      hashTemaRegiaoIntencao("centro-oeste", "exclusivos"),
    ],
    ["exclusivos no sul", "sul", hashTemaRegiaoIntencao("sul", "exclusivos")],
    ["motos raras no sudeste", "sudeste", HASH_MOTOS_EXCLUSIVAS_INTENCAO],
  ])("UF/região: “%s” → %s", (q, local, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.localCandidato).toBe(local);
    if (href === HASH_MOTOS_EXCLUSIVAS_INTENCAO) {
      expect(i.grupoExclusivos).toBe("motos");
      expect(i.subtituloExclusivos).toBe("seção de motos exclusivas da região");
    } else {
      expect(i.grupoExclusivos).toBe("carros");
      expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
      expect(i.paginasPrioritarias).not.toContain(
        HASH_MOTOS_EXCLUSIVAS_INTENCAO,
      );
      const tipo = href.startsWith("#/regiao/") ? "regiao" : "estado";
      expect(i.subtituloExclusivos).toBe(
        tipo === "estado"
          ? "seção de carros exclusivos do estado"
          : "seção de carros exclusivos da região",
      );
    }
  });

  it("motos exclusivas em sp → #/exclusivos?cat=… (nunca /estado/…/exclusivos)", () => {
    const i = interpretarIntencaoBuscaGlobal("motos exclusivas em sp", ctx);
    expect(i.localCandidato).toBe("sp");
    expect(i.grupoExclusivos).toBe("motos");
    expect(i.subtituloExclusivos).toBe("seção de motos exclusivas do estado");
    expect(i.paginasPrioritarias).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(i.paginasPrioritarias).not.toContain(
      hashTemaEstadoIntencao("SP", "exclusivos"),
    );
  });

  it("rio grande do sul não colapsa em região “sul”", () => {
    const i = interpretarIntencaoBuscaGlobal(
      "carros exclusivos no rio grande do sul",
      ctx,
    );
    expect(i.localCandidato).toBe("rio grande do sul");
    expect(i.paginasPrioritarias).toEqual([
      hashTemaEstadoIntencao("RS", "exclusivos"),
    ]);
    expect(i.subtituloExclusivos).toBe("seção de carros exclusivos do estado");
  });
});

describe("interpretarIntencaoBuscaGlobal — exclusivos nacionais / ranking", () => {
  it.each([
    "carros exclusivos no brasil",
    "Carros exclusivos no Brasil",
    "carros exclusivos no país",
    "ranking de carros exclusivos",
    "Ranking de Carros Exclusivos",
  ])("carros nacionais: “%s” → #/exclusivos (aba carros)", (q) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([HASH_EXCLUSIVOS]);
    expect(i.paginasPrioritarias).not.toContain(HASH_BRASIL);
    expect(i.paginasPrioritarias).not.toContain(HASH_RANKING_INTENCAO);
    expect(i.paginasPrioritarias).not.toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(i.grupoExclusivos).toBe("carros");
    expect(i.querBrasil).toBe(false);
    expect(i.subtituloExclusivos).toMatch(/carros exclusivos/);
    expect(i.subtituloExclusivos).not.toMatch(/motos/);
  });

  it.each([
    "motos exclusivas no brasil",
    "Motos exclusivas no Brasil?",
    "ranking de motos exclusivas",
    "ranking de motos exclusivas no brasil",
  ])("motos nacionais: “%s” → #/exclusivos?cat=motos-exclusivas", (q) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias).not.toContain(HASH_BRASIL);
    expect(i.paginasPrioritarias).not.toContain(HASH_RANKING_INTENCAO);
    expect(i.grupoExclusivos).toBe("motos");
    expect(i.querBrasil).toBe(false);
    expect(i.subtituloExclusivos).toMatch(/motos exclusivas/);
    expect(i.subtituloExclusivos).not.toMatch(/carros/);
  });

  it("carros exclusivos / motos exclusivas / carros raros (sem local)", () => {
    const carros = interpretarIntencaoBuscaGlobal("carros exclusivos", ctx);
    expect(carros.paginasPrioritarias).toEqual([HASH_EXCLUSIVOS]);
    expect(carros.grupoExclusivos).toBe("carros");

    const motos = interpretarIntencaoBuscaGlobal("motos exclusivas", ctx);
    expect(motos.paginasPrioritarias).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(motos.grupoExclusivos).toBe("motos");

    const raros = interpretarIntencaoBuscaGlobal("carros raros", ctx);
    expect(raros.paginasPrioritarias).toEqual([HASH_EXCLUSIVOS]);
    expect(raros.grupoExclusivos).toBe("carros");
  });

  it("nunca mistura páginas de carros e motos exclusivos no mesmo grupo", () => {
    const soCarros = interpretarIntencaoBuscaGlobal(
      "carros exclusivos em curitiba",
      ctx,
    );
    expect(soCarros.grupoExclusivos).toBe("carros");
    expect(soCarros.paginasPrioritarias).not.toContain(
      HASH_MOTOS_EXCLUSIVAS_INTENCAO,
    );

    const soMotos = interpretarIntencaoBuscaGlobal(
      "motos exclusivas no sul",
      ctx,
    );
    expect(soMotos.grupoExclusivos).toBe("motos");
    expect(soMotos.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(soMotos.localCandidato).toBe("sul");
  });
});

describe("interpretarIntencaoBuscaGlobal — ranking MM de marcas/modelos exclusivos", () => {
  it.each([
    [
      "marcas de carros exclusivos",
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    [
      "marcas exclusivas de carros",
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    ["marcas de supercarros", HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO],
    [
      "ranking marcas carros exclusivos",
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    [
      "ranking de marcas exclusivas",
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    [
      "Marcas Exclusivas de Carros",
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    [
      "marcas de carros exclusivos",
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
  ] as const)("marcas carros: “%s”", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias).not.toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(i.paginasPrioritarias).not.toContain(
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO,
    );
    expect(href).toContain("exclusivas=carros");
    expect(href).not.toContain("motos");
  });

  it.each([
    [
      "marcas de motos exclusivas",
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO,
    ],
    [
      "marcas exclusivas de motos",
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO,
    ],
    [
      "ranking marcas motos exclusivas",
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO,
    ],
    [
      "Marcas Exclusivas de Motos",
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO,
    ],
  ] as const)("marcas motos: “%s”", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias).not.toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(i.paginasPrioritarias).not.toContain(
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    );
    expect(href).toContain("exclusivas=motos");
    expect(href).not.toContain("carros");
  });

  it.each([
    [
      "modelos de carros exclusivos",
      HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    [
      "modelos exclusivos de carros",
      HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    ["carros mais exclusivos", HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO],
    [
      "supercarros mais exclusivos",
      HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
    [
      "Modelos Exclusivos de Carros",
      HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
    ],
  ] as const)("modelos carros: “%s”", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias).not.toContain(
      HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
    );
    expect(href).toContain("exclusivas=carros");
    expect(href).not.toContain("motos");
  });

  it.each([
    [
      "modelos de motos exclusivas",
      HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
    ],
    [
      "modelos exclusivos de motos",
      HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
    ],
    ["motos mais exclusivas", HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO],
    [
      "Modelos Exclusivos de Motos",
      HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
    ],
  ] as const)("modelos motos: “%s”", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.paginasPrioritarias).not.toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(i.paginasPrioritarias).not.toContain(
      HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
    );
    expect(href).toContain("exclusivas=motos");
    expect(href).not.toContain("carros");
  });

  it("acentos e plurais não mudam o destino", () => {
    expect(
      interpretarIntencaoBuscaGlobal("marcas de carros exclusívos", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("modelos de motos exclusívas", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("marca exclusiva de carro", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("modelo exclusivo de moto", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO]);
  });

  it("nunca cruza carros ↔ motos nas rotas de ranking exclusivas", () => {
    for (const q of [
      "marcas de carros exclusivos",
      "modelos de carros exclusivos",
      "carros mais exclusivos",
      "supercarros mais exclusivos",
    ]) {
      const hrefs = interpretarIntencaoBuscaGlobal(q, ctx).paginasPrioritarias;
      expect(hrefs.some((h) => h.includes("exclusivas=motos"))).toBe(false);
      expect(hrefs.some((h) => h.includes("motos-exclusivas"))).toBe(false);
    }
    for (const q of [
      "marcas de motos exclusivas",
      "modelos de motos exclusivas",
      "motos mais exclusivas",
    ]) {
      const hrefs = interpretarIntencaoBuscaGlobal(q, ctx).paginasPrioritarias;
      expect(hrefs.some((h) => h.includes("exclusivas=carros"))).toBe(false);
      expect(hrefs).not.toContain(HASH_EXCLUSIVOS);
    }
  });

  it("não regressa #/exclusivos sem marcas/modelos", () => {
    expect(
      interpretarIntencaoBuscaGlobal("carros exclusivos", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_EXCLUSIVOS]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de carros exclusivos", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_EXCLUSIVOS]);
    expect(
      interpretarIntencaoBuscaGlobal("motos exclusivas", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de motos exclusivas", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
  });
});

describe("comparar estados / regiões / cidades / marcas / modelos (hrefs reais)", () => {
  it("monta ?itens= / ?cidades= com UFs, regiões, cidades, marcas e modelos válidos", () => {
    expect(hashCompararEstadosIntencao(["sp", "RJ", "sp"])).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
    expect(hashCompararRegioesIntencao(["Sudeste", "sul", "xyz"])).toBe(
      "#/comparar/regioes?itens=sudeste,sul",
    );
    expect(hashCompararCidadesIntencao(["4106902", "3509502", "4106902"])).toBe(
      "#/comparar?cidades=4106902,3509502",
    );
    expect(hashCompararCidadesIntencao(["abc", "123"])).toBe("#/comparar");
    expect(hashCompararMarcasIntencao(["Ferrari", "porsche", "ferrari"])).toBe(
      "#/comparar/marcas?itens=ferrari,porsche",
    );
    expect(
      hashCompararModelosIntencao([
        "chevrolet/onix",
        "hyundai/hb20",
        "lixo",
        "chevrolet/onix",
      ]),
    ).toBe("#/comparar/modelos?itens=chevrolet/onix,hyundai/hb20");
    expect(ehHrefCompararIntencao("#/comparar/estados?itens=SP,RJ")).toBe(true);
    expect(ehHrefCompararIntencao("#/comparar?cidades=4106902,3509502")).toBe(
      true,
    );
    expect(ehHrefCompararIntencao("#/comparar/marcas?itens=fiat,vw")).toBe(
      true,
    );
    expect(ehHrefCompararIntencao("#/comparar/modelos")).toBe(true);
  });

  it("extrai UFs, regiões, municípios, marcas e modelos na ordem da consulta", () => {
    expect(extrairUfsCompararIntencao(["sp", "e", "rj"], ctx)).toEqual([
      "SP",
      "RJ",
    ]);
    expect(
      extrairUfsCompararIntencao(["sao", "paulo", "vs", "parana"], ctx),
    ).toEqual(["SP", "PR"]);
    expect(extrairRegioesCompararIntencao(["norte", "vs", "nordeste"])).toEqual(
      ["norte", "nordeste"],
    );
    expect(
      extrairRegioesCompararIntencao(["sudeste", "x", "centro", "oeste"]),
    ).toEqual(["sudeste", "centro-oeste"]);
    expect(
      extrairMunicipiosCompararIntencao(["campinas", "e", "curitiba"], ctx),
    ).toEqual(["3509502", "4106902"]);
    expect(
      extrairMunicipiosCompararIntencao(
        ["campinas", "sp", "x", "campinas", "pi"],
        ctx,
      ),
    ).toEqual(["3509502", "2202709"]);
    // Homônimo sem UF → maior população (Campinas/SP).
    expect(
      extrairMunicipiosCompararIntencao(["campinas", "vs", "recife"], ctx),
    ).toEqual(["3509502", "2611606"]);
    expect(
      extrairMunicipiosCompararIntencao(["cwb", "x", "floripa"], ctx),
    ).toEqual(["4106902", "4205407"]);
    expect(
      extrairMarcasCompararIntencao(["ferrari", "e", "porsche"], ctxMm),
    ).toEqual(["ferrari", "porsche"]);
    expect(
      extrairMarcasCompararIntencao(["toyota", "x", "honda"], ctxMm),
    ).toEqual(["toyota", "honda"]);
    expect(
      extrairModelosCompararIntencao(["onix", "vs", "hb20"], ctxMm),
    ).toEqual(["chevrolet/onix", "hyundai/hb20"]);
    expect(
      extrairModelosCompararIntencao(["gol", "x", "palio"], ctxMm),
    ).toEqual(["volkswagen/gol", "fiat/palio"]);
    expect(
      extrairMarcasCompararIntencao(["sem", "modelo", "informado"], ctxMm),
    ).toEqual([]);
    expect(
      extrairModelosCompararIntencao(["sem", "modelo", "informado"], ctxMm),
    ).toEqual([]);
  });

  it.each([
    ["comparar sp e rj", "#/comparar/estados?itens=SP,RJ"],
    ["sp x mg", "#/comparar/estados?itens=SP,MG"],
    ["sao paulo vs parana", "#/comparar/estados?itens=SP,PR"],
    ["comparar bahia e ceara", "#/comparar/estados?itens=BA,CE"],
    // Homônimos cidade+UF dos dois lados → estados (PR #988).
    ["sao paulo x rio de janeiro", "#/comparar/estados?itens=SP,RJ"],
    ["sao paulo vs minas gerais", "#/comparar/estados?itens=SP,MG"],
    ["comparar sudeste e sul", "#/comparar/regioes?itens=sudeste,sul"],
    ["norte vs nordeste", "#/comparar/regioes?itens=norte,nordeste"],
    ["sudeste x centro-oeste", "#/comparar/regioes?itens=sudeste,centro-oeste"],
    ["comparar campinas e curitiba", "#/comparar?cidades=3509502,4106902"],
    ["curitiba vs porto alegre", "#/comparar?cidades=4106902,4314902"],
    ["santos x ribeirao preto", "#/comparar?cidades=3548500,3543402"],
    ["belo horizonte contra salvador", "#/comparar?cidades=3106200,2927408"],
    [
      "comparar florianopolis e joinville",
      "#/comparar?cidades=4205407,4209102",
    ],
    // Misto: um lado é cidade inequívoca → municípios (não estados).
    ["sao paulo x curitiba", "#/comparar?cidades=3550308,4106902"],
    ["campinas sp x curitiba pr", "#/comparar?cidades=3509502,4106902"],
    [
      "comparar cidades sao paulo e rio de janeiro",
      "#/comparar?cidades=3550308,3304557",
    ],
    ["comparar ferrari e porsche", "#/comparar/marcas?itens=ferrari,porsche"],
    ["toyota x honda", "#/comparar/marcas?itens=toyota,honda"],
    ["bmw vs mercedes", "#/comparar/marcas?itens=bmw,mercedes-benz"],
    ["bmw vs mercedes-benz", "#/comparar/marcas?itens=bmw,mercedes-benz"],
    ["volkswagen contra fiat", "#/comparar/marcas?itens=volkswagen,fiat"],
    ["onix vs hb20", "#/comparar/modelos?itens=chevrolet/onix,hyundai/hb20"],
    ["gol x palio", "#/comparar/modelos?itens=volkswagen/gol,fiat/palio"],
    ["comparar estados", HASH_COMPARAR_ESTADOS_INTENCAO],
    ["comparar regioes", HASH_COMPARAR_REGIOES_INTENCAO],
    ["comparar marcas", HASH_COMPARAR_MARCAS_INTENCAO],
    ["comparar modelos", HASH_COMPARAR_MODELOS_INTENCAO],
    ["comparar cidades", HASH_COMPARAR_INTENCAO],
  ])("resolver “%s” → %s", (q, href) => {
    const tokens = normalizarConsultaNatural(q).split(" ").filter(Boolean);
    expect(resolverHrefCompararIntencao(tokens, ctxMm)).toBe(href);
  });

  it("UFs/regiões ganham de marcas quando ambos casam", () => {
    const tokens = normalizarConsultaNatural("sp x rj")
      .split(" ")
      .filter(Boolean);
    expect(resolverHrefCompararIntencao(tokens, ctxMm)).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
    const reg = normalizarConsultaNatural("norte vs nordeste")
      .split(" ")
      .filter(Boolean);
    expect(resolverHrefCompararIntencao(reg, ctxMm)).toBe(
      "#/comparar/regioes?itens=norte,nordeste",
    );
  });

  it("não inventa marcas/modelos fora do índice", () => {
    const tokens = normalizarConsultaNatural("comparar acme e zedauto")
      .split(" ")
      .filter(Boolean);
    expect(resolverHrefCompararIntencao(tokens, ctxMm)).toBe(
      HASH_COMPARAR_INTENCAO,
    );
    expect(
      resolverHrefCompararIntencao(
        normalizarConsultaNatural("xyz vs abc").split(" ").filter(Boolean),
        ctxMm,
      ),
    ).toBeNull();
  });
});

describe("interpretarIntencaoBuscaGlobal — comparar / ranking (sem exclusivos)", () => {
  it.each([
    ["comparar sp e rj", "#/comparar/estados?itens=SP,RJ"],
    ["sp x mg", "#/comparar/estados?itens=SP,MG"],
    ["sao paulo vs parana", "#/comparar/estados?itens=SP,PR"],
    ["comparar bahia e ceara", "#/comparar/estados?itens=BA,CE"],
    ["sao paulo x rio de janeiro", "#/comparar/estados?itens=SP,RJ"],
    ["comparar sudeste e sul", "#/comparar/regioes?itens=sudeste,sul"],
    ["norte vs nordeste", "#/comparar/regioes?itens=norte,nordeste"],
    ["sudeste x centro-oeste", "#/comparar/regioes?itens=sudeste,centro-oeste"],
    ["comparar campinas e curitiba", "#/comparar?cidades=3509502,4106902"],
    ["curitiba vs porto alegre", "#/comparar?cidades=4106902,4314902"],
    ["santos x ribeirao preto", "#/comparar?cidades=3548500,3543402"],
    ["belo horizonte contra salvador", "#/comparar?cidades=3106200,2927408"],
    [
      "comparar florianopolis e joinville",
      "#/comparar?cidades=4205407,4209102",
    ],
    ["sao paulo x curitiba", "#/comparar?cidades=3550308,4106902"],
    ["campinas sp x curitiba pr", "#/comparar?cidades=3509502,4106902"],
    ["comparar ferrari e porsche", "#/comparar/marcas?itens=ferrari,porsche"],
    ["toyota x honda", "#/comparar/marcas?itens=toyota,honda"],
    ["bmw vs mercedes", "#/comparar/marcas?itens=bmw,mercedes-benz"],
    ["volkswagen contra fiat", "#/comparar/marcas?itens=volkswagen,fiat"],
    ["onix vs hb20", "#/comparar/modelos?itens=chevrolet/onix,hyundai/hb20"],
    ["gol x palio", "#/comparar/modelos?itens=volkswagen/gol,fiat/palio"],
    ["comparar cidades", HASH_COMPARAR_INTENCAO],
  ])("comparar: “%s” → %s (sem ruído fuzzy)", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctxMm);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.grupoExclusivos).toBeNull();
    if (href.includes("itens=") || href.includes("cidades=")) {
      expect(i.consultaBusca).toBe("");
      expect(i.localCandidato).toBeNull();
      expect(i.marcasCandidatas).toEqual([]);
    }
  });

  it.each([
    ["ranking de cidades", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["cidades com mais carros", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["municipios com mais carros", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["ranking de municipios", HASH_RANKING_MUNICIPIOS_INTENCAO],
    // Frota total (indicador padrão) — maior/mais + frota/veículos.
    ["cidades com maior frota", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["cidades com maior frota de veículos", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["cidades com maior frota de veiculos", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["cidades com mais veículos", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["cidades com mais veiculos", HASH_RANKING_MUNICIPIOS_INTENCAO],
    [
      "municípios com maior frota de veículos",
      HASH_RANKING_MUNICIPIOS_INTENCAO,
    ],
    [
      "municipios com maior frota de veiculos",
      HASH_RANKING_MUNICIPIOS_INTENCAO,
    ],
    [
      "cidades com menor frota de veículos",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
      )!,
    ],
    [
      "cidades com menor frota de veiculos",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
      )!,
    ],
    ["estados com maior frota", HASH_RANKING_ESTADOS_INTENCAO],
    ["estados com maior frota de veículos", HASH_RANKING_ESTADOS_INTENCAO],
    ["estados com maior frota de veiculos", HASH_RANKING_ESTADOS_INTENCAO],
    ["estados com mais veículos", HASH_RANKING_ESTADOS_INTENCAO],
    ["ranking de estados por frota total", HASH_RANKING_ESTADOS_INTENCAO],
    [
      "estados com menor frota de veículos",
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_ESTADOS_INTENCAO)!,
    ],
    [
      "estados com menor frota de veiculos",
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_ESTADOS_INTENCAO)!,
    ],
    ["carros por habitante", HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO],
    [
      "mais carros por habitante",
      HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "cidades com mais carros por habitante",
      HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
    ],
    ["cidades com mais motos", HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO],
    ["municipios com mais motos", HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO],
    [
      "cidades com maior proporção de motos",
      HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "cidades com maior percentual de motos",
      HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "participação de motos por cidade",
      HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "porcentagem de motos por município",
      HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "onde tem mais moto que carro",
      HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "estados com maior proporção de motos",
      HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "estados com maior percentual de motos",
      HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "participação de motos por estado",
      HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "porcentagem de motos por estado",
      HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
    ],
    [
      "cidades com maior proporção de carros elétricos",
      HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO,
    ],
    [
      "cidades com maior % de elétricos",
      HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO,
    ],
    [
      "proporção de elétricos por cidade",
      HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO,
    ],
    [
      "estados com maior proporção de carros elétricos",
      HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO,
    ],
    [
      "estados com maior % de veículos elétricos",
      HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO,
    ],
    [
      "proporção de elétricos por estado",
      HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO,
    ],
    [
      "estados com maior proporção de diesel",
      HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
    ],
    [
      "estados com mais veículos a diesel",
      HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
    ],
    [
      "estados com mais carros a diesel",
      HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
    ],
    ["ranking de estados por diesel", HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO],
    [
      "percentual de diesel por estado",
      HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
    ],
    [
      "estados com menor proporção de diesel",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com menos veículos a diesel",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com maior proporção de flex",
      HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
    ],
    ["estados com mais carros flex", HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO],
    ["estados com mais veículos flex", HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO],
    ["ranking de estados por flex", HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO],
    ["ranking flex", HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO],
    [
      "proporção de veículos flex por estado",
      HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
    ],
    [
      "estados menos flex",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com mais carros bicombustível",
      HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
    ],
    [
      "proporção de álcool e gasolina por estado",
      HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
    ],
    [
      "estados com menor proporção de flex",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com menos carros flex",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com maior proporção de gasolina",
      HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    ],
    [
      "estados com mais carros a gasolina",
      HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    ],
    [
      "estados com mais veículos a gasolina",
      HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    ],
    [
      "ranking de estados por gasolina",
      HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    ],
    ["ranking gasolina", HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO],
    ["ranking gasolina estados", HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO],
    [
      "proporção de gasolina por estado",
      HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    ],
    [
      "estados menos gasolina",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com menor proporção de gasolina",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com menos carros a gasolina",
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
      )!,
    ],
    [
      "estados com a frota mais nova",
      HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
    ],
    [
      "estados com carros mais novos",
      HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
    ],
    [
      "idade média da frota por estado",
      HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
    ],
    [
      "estados com a frota mais antiga",
      hashRankingTerritorialComOrdDescIntencao(
        HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
      )!,
    ],
    [
      "estados com carros mais velhos",
      hashRankingTerritorialComOrdDescIntencao(
        HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
      )!,
    ],
    [
      "estados com frota mais velha",
      hashRankingTerritorialComOrdDescIntencao(
        HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
      )!,
    ],
    [
      "cidades de SP com frota mais nova",
      hashEstadoIdadeMediaComOrdAscIntencao(
        hashEstadoIdadeMediaIntencao("SP"),
      )!,
    ],
    [
      "municípios de MG com carros mais antigos",
      hashEstadoIdadeMediaIntencao("MG"),
    ],
    [
      "cidades com carros mais velhos no paraná",
      hashEstadoIdadeMediaIntencao("PR"),
    ],
    [
      "idade média da frota das cidades de SC",
      hashEstadoIdadeMediaIntencao("SC"),
    ],
    ["frota mais velha cidades do RS", hashEstadoIdadeMediaIntencao("RS")],
    [
      "cidades de SP com maior proporção de elétricos",
      hashEstadoEletricosPctIntencao("SP"),
    ],
    [
      "municípios de MG com mais carros elétricos proporcionalmente",
      hashEstadoEletricosPctIntencao("MG"),
    ],
    [
      "percentual de carros elétricos nas cidades do Paraná",
      hashEstadoEletricosPctIntencao("PR"),
    ],
    [
      "cidades de SC com menor proporção de elétricos",
      hashEstadoEletricosPctComOrdAscIntencao(
        hashEstadoEletricosPctIntencao("SC"),
      )!,
    ],
    [
      "cidades com maior proporção de caminhões",
      hashRankingMunicipiosTipoPctIntencao("caminhao"),
    ],
    [
      "cidades com maior percentual de ônibus",
      hashRankingMunicipiosTipoPctIntencao("onibus"),
    ],
    [
      "estados com maior proporção de caminhões",
      hashRankingEstadosTipoPctIntencao("caminhao"),
    ],
    [
      "estados com maior participação de caminhonetes",
      hashRankingEstadosTipoPctIntencao("caminhonete"),
    ],
    [
      "cidades com maior proporção de caminhonetes",
      hashRankingMunicipiosTipoPctIntencao("caminhonete"),
    ],
    [
      "cidades com maior proporção de caminhonetes na frota",
      hashRankingMunicipiosTipoPctIntencao("caminhonete"),
    ],
    [
      "municípios com maior proporção de caminhonetes",
      hashRankingMunicipiosTipoPctIntencao("caminhonete"),
    ],
    [
      "participação de picapes na frota por cidade",
      hashRankingMunicipiosTipoPctIntencao("caminhonete"),
    ],
    [
      "percentual de caminhonetes por cidade",
      hashRankingMunicipiosTipoPctIntencao("caminhonete"),
    ],
    [
      "cidades com maior proporção de picapes",
      hashRankingMunicipiosTipoPctIntencao("caminhonete"),
    ],
    [
      "estados com maior proporção de caminhonetes",
      hashRankingEstadosTipoPctIntencao("caminhonete"),
    ],
    [
      "percentual de caminhonetes por estado",
      hashRankingEstadosTipoPctIntencao("caminhonete"),
    ],
    [
      "proporção de caminhonetes por estado",
      hashRankingEstadosTipoPctIntencao("caminhonete"),
    ],
    [
      "proporção de pickups por estado",
      hashRankingEstadosTipoPctIntencao("caminhonete"),
    ],
    [
      "participação de picapes na frota por estado",
      hashRankingEstadosTipoPctIntencao("caminhonete"),
    ],
    [
      "estados menor % de picapes",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("caminhonete"),
      )!,
    ],
    [
      "municípios menor % de picapes na frota",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("caminhonete"),
      )!,
    ],
    [
      "cidades com menor proporção de caminhonetes",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("caminhonete"),
      )!,
    ],
    [
      "estados com menor proporção de picapes",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("caminhonete"),
      )!,
    ],
    [
      "cidades com maior proporção de ônibus",
      hashRankingMunicipiosTipoPctIntencao("onibus"),
    ],
    [
      "cidades com maior proporção de ônibus na frota",
      hashRankingMunicipiosTipoPctIntencao("onibus"),
    ],
    [
      "municípios com maior proporção de ônibus",
      hashRankingMunicipiosTipoPctIntencao("onibus"),
    ],
    [
      "participação de coletivos na frota por cidade",
      hashRankingMunicipiosTipoPctIntencao("onibus"),
    ],
    [
      "percentual de ônibus por cidade",
      hashRankingMunicipiosTipoPctIntencao("onibus"),
    ],
    [
      "cidades com maior proporção de coletivos",
      hashRankingMunicipiosTipoPctIntencao("onibus"),
    ],
    [
      "estados com maior proporção de ônibus",
      hashRankingEstadosTipoPctIntencao("onibus"),
    ],
    [
      "percentual de ônibus por estado",
      hashRankingEstadosTipoPctIntencao("onibus"),
    ],
    [
      "proporção de ônibus por estado",
      hashRankingEstadosTipoPctIntencao("onibus"),
    ],
    [
      "proporção de coletivos por estado",
      hashRankingEstadosTipoPctIntencao("onibus"),
    ],
    [
      "participação de ônibus na frota por estado",
      hashRankingEstadosTipoPctIntencao("onibus"),
    ],
    [
      "estados menor % de onibus",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("onibus"),
      )!,
    ],
    [
      "municípios menor % de onibus na frota",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("onibus"),
      )!,
    ],
    [
      "cidades com menor proporção de ônibus",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("onibus"),
      )!,
    ],
    [
      "estados com menor proporção de coletivos",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("onibus"),
      )!,
    ],
    [
      "cidades com maior proporção de carros",
      hashRankingMunicipiosTipoPctIntencao("automovel"),
    ],
    [
      "cidades com maior proporção de carros na frota",
      hashRankingMunicipiosTipoPctIntencao("automovel"),
    ],
    [
      "municípios com maior proporção de carros",
      hashRankingMunicipiosTipoPctIntencao("automovel"),
    ],
    [
      "participação de automóveis na frota por cidade",
      hashRankingMunicipiosTipoPctIntencao("automovel"),
    ],
    [
      "percentual de carros por cidade",
      hashRankingMunicipiosTipoPctIntencao("automovel"),
    ],
    [
      "estados com maior proporção de carros",
      hashRankingEstadosTipoPctIntencao("automovel"),
    ],
    [
      "percentual de carros por estado",
      hashRankingEstadosTipoPctIntencao("automovel"),
    ],
    [
      "proporção de carros por estado",
      hashRankingEstadosTipoPctIntencao("automovel"),
    ],
    [
      "participação de carros na frota por estado",
      hashRankingEstadosTipoPctIntencao("automovel"),
    ],
    [
      "cidades com menor proporção de carros",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("automovel"),
      )!,
    ],
    [
      "estados com menor proporção de carros",
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("automovel"),
      )!,
    ],
    [
      "cidades com mais caminhões por habitante",
      hashRankingMunicipiosTipoPorMilIntencao("caminhao"),
    ],
    [
      "estados com mais ônibus por habitante",
      hashRankingEstadosTipoPorMilIntencao("onibus"),
    ],
    [
      "caminhonetes por 1000 hab",
      hashRankingMunicipiosTipoPorMilIntencao("caminhonete"),
    ],
    ["veículos por habitante", HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO],
    ["frota por habitante", HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO],
    ["taxa de motorização", HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO],
    ["motorização por cidade", HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO],
    [
      "estados com mais veículos por habitante",
      HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO,
    ],
    ["estados com mais carros", HASH_RANKING_ESTADOS_INTENCAO],
    ["estados com mais veiculos", HASH_RANKING_ESTADOS_INTENCAO],
    ["ranking de estados", HASH_RANKING_ESTADOS_INTENCAO],
    ["estados com mais motos", HASH_RANKING_ESTADOS_MOTOS_INTENCAO],
    [
      "ranking de estados por habitante",
      HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "estados com mais carros por habitante",
      HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "automoveis por habitante",
      HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "motos por habitante",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "cidades com mais motos por habitante",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "motocicletas por 1000 habitantes",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    ["motos por mil hab", HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO],
    [
      "ranking motos per capita",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "moto por habitante",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "motocicleta por habitante",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "estados com mais motos por habitante",
      HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "ufs com mais motos por mil habitantes",
      HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "estados motos per capita",
      HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    ["ranking de marcas", HASH_RANKING_MARCAS_INTENCAO],
    ["marcas mais populares", HASH_RANKING_MARCAS_INTENCAO],
    ["marcas com mais carros no brasil", HASH_RANKING_MARCAS_INTENCAO],
    ["marcas mais comuns", HASH_RANKING_MARCAS_INTENCAO],
    ["ranking de modelos", HASH_RANKING_MODELOS_INTENCAO],
    ["modelos mais populares no brasil", HASH_RANKING_MODELOS_INTENCAO],
    ["modelos mais comuns", HASH_RANKING_MODELOS_INTENCAO],
    ["carros mais comuns no brasil", HASH_RANKING_MODELOS_INTENCAO],
    ["motos mais comuns no brasil", HASH_RANKING_MODELOS_MOTOS_INTENCAO],
    ["marcas com mais motos", HASH_RANKING_MARCAS_MOTOS_INTENCAO],
    // Rankings por tipo SENATRAN real (`slugTipo` / meta.tipos).
    [
      "cidades com mais caminhões",
      hashRankingMunicipiosTipoIntencao("caminhao"),
    ],
    [
      "municipios com mais caminhoes",
      hashRankingMunicipiosTipoIntencao("caminhao"),
    ],
    ["ranking de caminhoes", hashRankingMunicipiosTipoIntencao("caminhao")],
    ["estados com mais caminhões", hashRankingEstadosTipoIntencao("caminhao")],
    [
      "ranking de estados com mais caminhoes",
      hashRankingEstadosTipoIntencao("caminhao"),
    ],
    [
      "cidades com mais caminhonetes",
      hashRankingMunicipiosTipoIntencao("caminhonete"),
    ],
    ["estados com mais ônibus", hashRankingEstadosTipoIntencao("onibus")],
    [
      "cidades com mais utilitários",
      hashRankingMunicipiosTipoIntencao("utilitario"),
    ],
    [
      "cidades com mais camionetas",
      hashRankingMunicipiosTipoIntencao("camioneta"),
    ],
    [
      "cidades com mais micro-ônibus",
      hashRankingMunicipiosTipoIntencao("micro-onibus"),
    ],
    [
      "municipios com mais microonibus",
      hashRankingMunicipiosTipoIntencao("micro-onibus"),
    ],
    ["estados com mais motonetas", hashRankingEstadosTipoIntencao("motoneta")],
    ["cidades com mais reboques", hashRankingMunicipiosTipoIntencao("reboque")],
    // Elétricos / híbridos e crescimento da frota (`?indicador=` real).
    [
      "cidades com mais carros elétricos",
      HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
    ],
    [
      "municípios com mais veículos elétricos",
      HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
    ],
    ["ranking de carros elétricos", HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO],
    ["ranking de híbridos", HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO],
    ["cidades com mais híbridos", HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO],
    [
      "estados com mais carros elétricos",
      HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
    ],
    [
      "ranking de estados com mais elétricos",
      HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
    ],
    ["estados com mais híbridos", HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO],
    [
      "cidades que mais cresceram",
      HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
    ],
    [
      "municípios com maior crescimento da frota",
      HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
    ],
    [
      "ranking de crescimento da frota",
      HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
    ],
    ["estados que mais cresceram", HASH_RANKING_ESTADOS_CRESCIMENTO_INTENCAO],
    [
      "ranking de estados que mais cresceram",
      HASH_RANKING_ESTADOS_CRESCIMENTO_INTENCAO,
    ],
  ])("“%s” → %s", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.grupoExclusivos).toBeNull();
    expect(i.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);
    expect(i.paginasPrioritarias).not.toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(i.consultaBusca).toBe("");
    expect(i.marcasCandidatas).toEqual([]);
  });

  it("ranking elétricos/crescimento + UF → ?indicador=&uf= (hashRankingMunicipios)", () => {
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de sp com mais carros elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
        "SP",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades de sc que mais cresceram", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
        "SC",
      ),
    ]);
    // Temáticos sem pedido de ranking continuam combustível / histórico.
    expect(
      interpretarIntencaoBuscaGlobal("carros elétricos no brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_COMBUSTIVEL_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("combustível no brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_COMBUSTIVEL_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("carros elétricos em sp", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaEstadoIntencao("SP", "combustivel")]);
    expect(
      interpretarIntencaoBuscaGlobal("híbridos em minas gerais", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaEstadoIntencao("MG", "combustivel")]);
    expect(
      interpretarIntencaoBuscaGlobal("carros elétricos em curitiba", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaMunicipioIntencao("4106902", "combustivel")]);
    expect(
      interpretarIntencaoBuscaGlobal("evolução da frota", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_HISTORICO_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("histórico da frota", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_HISTORICO_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("crescimento da frota no brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_HISTORICO_INTENCAO]);
  });

  it("ranking territorial + UF/região → query real (hashRankingMunicipios/Estados)", () => {
    // Municípios + UF.
    expect(
      interpretarIntencaoBuscaGlobal("cidades de sp com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "SP",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades de mg com mais motos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
        "MG",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades do pr com mais caminhões", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoIntencao("caminhao"),
        "PR",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades de sc com mais caminhonetes", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoIntencao("caminhonete"),
        "SC",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades da ba com mais ônibus", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoIntencao("onibus"),
        "BA",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de sp com mais carros por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
        "SP",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do ce com mais motos por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
        "CE",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do pi com maior proporção de motos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
        "PI",
      ),
    ]);
    // Municípios + região (sem UF).
    expect(
      interpretarIntencaoBuscaGlobal("cidades do sudeste com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComRegiaoIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "sudeste",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades do nordeste com mais motos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComRegiaoIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
        "nordeste",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do nordeste com maior percentual de motos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComRegiaoIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
        "nordeste",
      ),
    ]);
    // Estados + região.
    expect(
      interpretarIntencaoBuscaGlobal("estados do nordeste com mais motos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
        "nordeste",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do nordeste com maior proporção de motos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
        "nordeste",
      ),
    ]);
    // tipo-pct + UF / região.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de mg com maior proporção de caminhões",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoPctIntencao("caminhao"),
        "MG",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sul com maior percentual de ônibus",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComRegiaoIntencao(
        hashRankingMunicipiosTipoPctIntencao("onibus"),
        "sul",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com maior participação de caminhões",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        hashRankingEstadosTipoPctIntencao("caminhao"),
        "sul",
      ),
    ]);
    // tipo-pct automóvel (proporção de carros) + UF / região / menor.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com maior proporção de carros",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoPctIntencao("automovel"),
        "SP",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sul com menor proporção de carros",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosComRegiaoIntencao(
          hashRankingMunicipiosTipoPctIntencao("automovel"),
          "sul",
        )!,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do nordeste com maior proporção de carros",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        hashRankingEstadosTipoPctIntencao("automovel"),
        "nordeste",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de carros",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("automovel"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de carros",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("automovel"),
      ),
    ]);
    // tipo-pct caminhonete / picape + UF / região / menor.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com maior proporção de caminhonetes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoPctIntencao("caminhonete"),
        "SP",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sul com menor proporção de picapes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosComRegiaoIntencao(
          hashRankingMunicipiosTipoPctIntencao("caminhonete"),
          "sul",
        )!,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do centro-oeste com maior proporção de caminhonetes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        hashRankingEstadosTipoPctIntencao("caminhonete"),
        "centro-oeste",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de picapes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("caminhonete"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de caminhonetes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("caminhonete"),
      ),
    ]);
    // tipo-pct ônibus / coletivo + UF / região / menor.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com maior proporção de ônibus",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoPctIntencao("onibus"),
        "SP",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sul com menor proporção de coletivos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosComRegiaoIntencao(
          hashRankingMunicipiosTipoPctIntencao("onibus"),
          "sul",
        )!,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do nordeste com maior proporção de ônibus",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        hashRankingEstadosTipoPctIntencao("onibus"),
        "nordeste",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de coletivos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("onibus"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de ônibus",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("onibus"),
      ),
    ]);
    // Não-regressão: volume absoluto / per capita / elétricos ≠ tipo-pct carros.
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais caminhonetes", ctx)
        .paginasPrioritarias,
    ).toEqual([hashRankingMunicipiosTipoIntencao("caminhonete")]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais ônibus", ctx)
        .paginasPrioritarias,
    ).toEqual([hashRankingMunicipiosTipoIntencao("onibus")]);
    expect(
      interpretarIntencaoBuscaGlobal("carros por habitante", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com maior proporção de carros elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com maior proporção de motos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO]);
    // por-mil + UF / região.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de mg com mais caminhões por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComUfIntencao(
        hashRankingMunicipiosTipoPorMilIntencao("caminhao"),
        "MG",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com mais ônibus por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        hashRankingEstadosTipoPorMilIntencao("onibus"),
        "sul",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sudeste com mais veículos por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComRegiaoIntencao(
        HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
        "sudeste",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com mais carros por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
        "sul",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sudeste com mais carros elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
        "sudeste",
      ),
    ]);
    // Não-regressão: sem ranking → lugar/temática; MM por UF intacto.
    expect(
      interpretarIntencaoBuscaGlobal("quantos carros em sp", ctx)
        .paginasPrioritarias,
    ).toEqual([]);
    expect(
      interpretarIntencaoBuscaGlobal("quantos carros em sp", ctx)
        .localCandidato,
    ).toBe("sp");
    expect(
      interpretarIntencaoBuscaGlobal("quantas motos no nordeste", ctx)
        .paginasPrioritarias,
    ).toEqual([]);
    expect(
      interpretarIntencaoBuscaGlobal("quantas motos no nordeste", ctx)
        .localCandidato,
    ).toBe("nordeste");
    expect(
      interpretarIntencaoBuscaGlobal("marcas mais registradas em sp", ctx)
        .paginasPrioritarias,
    ).toEqual([hashRankingMmUfIntencao("SP", HASH_RANKING_MARCAS_INTENCAO)]);
  });

  it("ranking municipal + porte populacional → ?porte= (hashRankingMunicipios)", () => {
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades pequenas com mais carros por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
        "ate-20k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades medias de mg com mais motos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        hashRankingMunicipiosComUfIntencao(
          HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
          "MG",
        )!,
        "20k-100k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("metropoles com mais eletricos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
        "acima-500k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades grandes do sul com maior crescimento da frota",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        hashRankingMunicipiosComRegiaoIntencao(
          HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
          "sul",
        )!,
        "100k-500k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades pequenas com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_INTENCAO,
        "ate-20k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "municipios medios com mais veiculos por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
        "20k-100k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades grandes com maior proporção de motos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
        "100k-500k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades pequenas com maior proporção de caminhões",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        hashRankingMunicipiosTipoPctIntencao("caminhao"),
        "ate-20k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "metropoles com mais caminhões por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        hashRankingMunicipiosTipoPorMilIntencao("caminhao"),
        "acima-500k",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades medias com mais caminhonetes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingMunicipiosComPorteIntencao(
        hashRankingMunicipiosTipoIntencao("caminhonete"),
        "20k-100k",
      ),
    ]);
    // Estados: porte NÃO se aplica.
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com mais carros por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
        "sul",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais eletricos", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO]);
    // Idade média por estado + região (padrão SPA = frota mais nova, sem ord).
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com a frota mais nova",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
        "sul",
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sudeste com a frota mais antiga",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdDescIntencao(
        hashRankingEstadosComRegiaoIntencao(
          HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
          "sudeste",
        )!,
      ),
    ]);
    // diesel-pct por estado (padrão desc; menor/menos → ord=valor-asc).
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais veiculos a diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais carros a diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de estados por diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("percentual de diesel por estado", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menos veiculos a diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
        "sul",
      ),
    ]);
    // diesel-pct por município (padrão desc; menor/menos → ord=valor-asc).
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros a diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais veiculos a diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "municípios com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades mais diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de cidades por diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades menos diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sudeste com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=diesel-pct&regiao=sudeste");
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=diesel-pct&uf=sp");
    // Estados / flex / elétricos / combustível intactos.
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("carros a diesel", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_COMBUSTIVEL_INTENCAO]);
    // flex-pct por estado (padrão desc; menor/menos → ord=valor-asc).
    expect(
      interpretarIntencaoBuscaGlobal("estados com maior proporção de flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais carros flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais veiculos flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de estados por flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking flex", ctx).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "proporcao de veiculos flex por estado",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados menos flex", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com mais carros bicombustivel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "proporcao de alcool e gasolina por estado",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menor proporção de flex", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menos carros flex", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com maior proporção de flex",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
        "sul",
      ),
    ]);
    // flex-pct por município (padrão desc; menor/menos → ord=valor-asc).
    expect(
      interpretarIntencaoBuscaGlobal("cidades com maior proporção de flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais veiculos flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "municípios com maior proporção de flex",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades mais flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades mais bicombustíveis", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de cidades por flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades menos flex", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com menor proporção de flex", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sudeste com maior proporção de flex",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=flex-pct&regiao=sudeste");
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com maior proporção de flex",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=flex-pct&uf=sp");
    // gasolina-pct por estado (padrão desc; menor/menos → ord=valor-asc).
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais carros a gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com mais veiculos a gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de estados por gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking gasolina estados", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("proporcao de gasolina por estado", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados menos gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menos carros a gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados do sul com maior proporção de gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingEstadosComRegiaoIntencao(
        HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
        "sul",
      ),
    ]);
    // gasolina-pct por município (padrão desc; menor/menos → ord=valor-asc).
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com maior proporção de gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros a gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com mais veiculos a gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "municípios com maior proporção de gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades mais gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de cidades por gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades menos gasolina", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sudeste com maior proporção de gasolina",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=gasolina-pct&regiao=sudeste");
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com maior proporção de gasolina",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=gasolina-pct&uf=sp");
    // Não-regressão gasolina: flex / álcool+gasolina / diesel / estados / frota.
    expect(
      interpretarIntencaoBuscaGlobal(
        "proporcao de alcool e gasolina por estado",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "proporcao de alcool/gasolina por estado",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com maior proporção de flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com maior proporção de flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com mais carros álcool e gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de gasolina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    // Não-regressão: diesel municípios / estados flex / elétricos / frota.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com maior proporção de flex", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("carros flex", ctx).paginasPrioritarias,
    ).toEqual([HASH_BRASIL_COMBUSTIVEL_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de diesel",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais caminhões", ctx)
        .paginasPrioritarias,
    ).toEqual([hashRankingEstadosTipoIntencao("caminhao")]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com maior frota", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    // Não-regressão: idade da frota sem “estado” continua temática.
    expect(
      interpretarIntencaoBuscaGlobal("idade da frota no brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_ANO_FABRICACAO_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("idade da frota em sp", ctx)
        .paginasPrioritarias[0],
    ).toMatch(/^#\/estado\/SP\/ano-fabricacao$/i);
    // Idade média nas cidades de um estado (padrão municipal = valor desc).
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de São Paulo com a frota mais nova",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashEstadoIdadeMediaComOrdAscIntencao(hashEstadoIdadeMediaIntencao("SP")),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "municípios de Minas Gerais com carros mais antigos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([hashEstadoIdadeMediaIntencao("MG")]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "idade média das cidades de santa catarina",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([hashEstadoIdadeMediaIntencao("SC")]);
    // Sem UF citada, o placeholder de idade-média municipal some.
    expect(
      interpretarIntencaoBuscaGlobal("cidades com frota mais nova", ctx)
        .paginasPrioritarias,
    ).not.toContain(HASH_ESTADO_IDADE_MEDIA_INTENCAO);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com frota mais nova",
        ctx,
      ).paginasPrioritarias.some(ehHrefEstadoIdadeMediaIntencao),
    ).toBe(false);
    // Não-regressão: elétricos (volume) / marcas / modelos.
    expect(
      interpretarIntencaoBuscaGlobal("cidades de SP com mais eletricos", ctx)
        .paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=eletricos&uf=sp");
    expect(
      interpretarIntencaoBuscaGlobal(
        "marcas com frota mais nova",
        ctx,
      ).paginasPrioritarias.some(ehHrefEstadoIdadeMediaIntencao),
    ).toBe(false);
    expect(
      interpretarIntencaoBuscaGlobal(
        "modelos com frota mais antiga",
        ctx,
      ).paginasPrioritarias.some(ehHrefEstadoIdadeMediaIntencao),
    ).toBe(false);
    // % de elétricos nas cidades de um estado (padrão municipal = valor desc).
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com maior proporção de elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([hashEstadoEletricosPctIntencao("SP")]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "municípios de MG com mais carros elétricos proporcionalmente",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([hashEstadoEletricosPctIntencao("MG")]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "percentual de carros elétricos nas cidades do Paraná",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([hashEstadoEletricosPctIntencao("PR")]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SC com menor proporção de elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashEstadoEletricosPctComOrdAscIntencao(
        hashEstadoEletricosPctIntencao("SC"),
      ),
    ]);
    // Sem UF → ranking nacional; estados / região / porte / volume intactos.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com maior proporção de elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com maior proporção de elétricos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades do sudeste com maior proporção de elétricos",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=eletricos-pct&regiao=sudeste");
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de elétricos",
        ctx,
      ).paginasPrioritarias[0],
    ).toBe("#/ranking/municipios?indicador=eletricos-pct&ord=valor-asc");
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades de SP com mais eletricos",
        ctx,
      ).paginasPrioritarias.some(ehHrefEstadoEletricosPctIntencao),
    ).toBe(false);
    expect(
      interpretarIntencaoBuscaGlobal(
        "idade da frota em SP",
        ctx,
      ).paginasPrioritarias.some(ehHrefEstadoEletricosPctIntencao),
    ).toBe(false);
    // Nomes próprios com “grande” → município, nunca porte=100k-500k.
    expect(
      interpretarIntencaoBuscaGlobal("Campina Grande", ctx).paginasPrioritarias,
    ).toEqual([]);
    expect(
      interpretarIntencaoBuscaGlobal("Campina Grande", ctx).localCandidato,
    ).toBe("campina grande");
    expect(
      interpretarIntencaoBuscaGlobal("Campo Grande", ctx).paginasPrioritarias,
    ).toEqual([]);
    expect(
      interpretarIntencaoBuscaGlobal("Campo Grande", ctx).localCandidato,
    ).toBe("campo grande");
    expect(
      interpretarIntencaoBuscaGlobal(
        "quantos carros em Campina Grande",
        ctx,
      ).paginasPrioritarias.some((h) => h.includes("porte=")),
    ).toBe(false);
    expect(
      interpretarIntencaoBuscaGlobal(
        "quantos carros em Campo Grande",
        ctx,
      ).paginasPrioritarias.some((h) => h.includes("porte=")),
    ).toBe(false);
    expect(
      interpretarIntencaoBuscaGlobal(
        "Campina Grande",
        ctx,
      ).paginasPrioritarias.some((h) => h.includes("porte=100k-500k")),
    ).toBe(false);
    expect(
      interpretarIntencaoBuscaGlobal(
        "Campo Grande",
        ctx,
      ).paginasPrioritarias.some((h) => h.includes("porte=100k-500k")),
    ).toBe(false);
  });

  it("ranking territorial + menos/menor/menores → ?ord=valor-asc", () => {
    expect(
      interpretarIntencaoBuscaGlobal("cidades com menos carros", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_MUNICIPIOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com menor frota", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_MUNICIPIOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("menores frotas do brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_MUNICIPIOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("municipios com menos veiculos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_MUNICIPIOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menos carros", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_ESTADOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menor frota", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_ESTADOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com menor frota de veículos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_MUNICIPIOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menor frota de veiculos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(HASH_RANKING_ESTADOS_INTENCAO),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com menos motos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
      ),
    ]);
    // Indicadores + tipos + geo + porte.
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menos carros por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporcao de motos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de carros",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("automovel"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de carros",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("automovel"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de caminhonetes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("caminhonete"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de picapes",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("caminhonete"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor proporção de ônibus",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoPctIntencao("onibus"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com menor proporção de coletivos",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosTipoPctIntencao("onibus"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades com menor crescimento da frota",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com menos eletricos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com menos caminhoes", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosTipoIntencao("caminhao"),
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades de sp com menos carros", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosComUfIntencao(
          HASH_RANKING_MUNICIPIOS_INTENCAO,
          "SP",
        )!,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal("estados do nordeste com menos motos", ctx)
        .paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingEstadosComRegiaoIntencao(
          HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
          "nordeste",
        )!,
      ),
    ]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "cidades grandes com menos carros por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([
      hashRankingTerritorialComOrdAscIntencao(
        hashRankingMunicipiosComPorteIntencao(
          HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
          "100k-500k",
        )!,
      ),
    ]);
    // Não-regressão: sem menos/menor/menores → desc (sem ord).
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    // Falsos positivos: fora de ranking territorial.
    expect(
      interpretarIntencaoBuscaGlobal("quantos carros em campinas", ctx)
        .paginasPrioritarias,
    ).toEqual([]);
    expect(
      interpretarIntencaoBuscaGlobal("carros eletricos no brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_COMBUSTIVEL_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "marcas com menos carros",
        ctx,
      ).paginasPrioritarias.some((h) => h.includes("ord=valor-asc")),
    ).toBe(false);
  });

  it("tipo SENATRAN + território → temática local (não ranking nacional)", () => {
    expect(
      interpretarIntencaoBuscaGlobal("caminhões em Campinas", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaMunicipioIntencao("3509502", "tipos-de-veiculos")]);
    expect(
      interpretarIntencaoBuscaGlobal("ônibus em SP", ctx).paginasPrioritarias,
    ).toEqual([hashTemaEstadoIntencao("SP", "tipos-de-veiculos")]);
    expect(
      interpretarIntencaoBuscaGlobal("tipos de veículos no Paraná", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaEstadoIntencao("PR", "tipos-de-veiculos")]);
    expect(
      interpretarIntencaoBuscaGlobal("caminhonetes no sul", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaRegiaoIntencao("sul", "tipos-de-veiculos")]);
    // Sem ranking: frota por tipo no Brasil permanece temática nacional.
    expect(
      interpretarIntencaoBuscaGlobal("quantos caminhoes no brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_TIPOS_INTENCAO]);
  });

  it("ranking por tipo SENATRAN não regressa motos / habitante / exclusivos", () => {
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais motos", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais motos", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_MOTOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("carros por habitante", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("motos por habitante", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com mais motos por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "estados com mais carros por habitante",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("estados com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_ESTADOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("motos exclusivas", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_MOTOS_EXCLUSIVAS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de marcas", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MARCAS_INTENCAO]);
  });

  it("não confunde ranking de frota com exclusivos ou Brasil", () => {
    const ranking = interpretarIntencaoBuscaGlobal(
      "cidades com mais carros",
      ctx,
    );
    expect(ranking.querBrasil).toBe(false);
    expect(ranking.paginasPrioritarias).not.toContain(HASH_BRASIL);

    const motosCid = interpretarIntencaoBuscaGlobal(
      "cidades com mais motos",
      ctx,
    );
    expect(motosCid.paginasPrioritarias).toEqual([
      HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
    ]);
    expect(motosCid.paginasPrioritarias).not.toContain(
      HASH_MOTOS_EXCLUSIVAS_INTENCAO,
    );

    const marcasBr = interpretarIntencaoBuscaGlobal(
      "marcas mais populares no brasil",
      ctx,
    );
    expect(marcasBr.paginasPrioritarias).toEqual([
      HASH_RANKING_MARCAS_INTENCAO,
    ]);
    expect(marcasBr.paginasPrioritarias).not.toContain(HASH_BRASIL);
    expect(marcasBr.consultaBusca).toBe("");
  });

  it("ranking MM por UF usa #/ranking/<uf>; município/região temáticos e nacionais intactos", () => {
    expect(
      interpretarIntencaoBuscaGlobal("marcas mais comuns em sp", ctx)
        .paginasPrioritarias,
    ).toEqual([hashRankingMmUfIntencao("SP", HASH_RANKING_MARCAS_INTENCAO)]);
    expect(
      interpretarIntencaoBuscaGlobal("modelos mais comuns em sp", ctx)
        .paginasPrioritarias,
    ).toEqual([hashRankingMmUfIntencao("SP", HASH_RANKING_MODELOS_INTENCAO)]);
    expect(
      interpretarIntencaoBuscaGlobal("marcas em campinas", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaMunicipioIntencao("3509502", "marcas")]);
    expect(
      interpretarIntencaoBuscaGlobal("ranking de marcas", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MARCAS_INTENCAO]);
  });

  it("não quebra intenções já existentes (marca, exclusivos, cores)", () => {
    expect(
      interpretarIntencaoBuscaGlobal("ferrari em curitiba", ctx)
        .paginasPrioritarias,
    ).toEqual([]);
    expect(
      interpretarIntencaoBuscaGlobal("carros exclusivos em sp", ctx)
        .paginasPrioritarias[0],
    ).toBe("#/estado/SP/exclusivos");
    expect(
      interpretarIntencaoBuscaGlobal("cores de carros no brasil", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_BRASIL_CORES_INTENCAO]);
  });
});

describe("interpretarIntencaoBuscaGlobal — dimensões temáticas nacionais", () => {
  it.each([
    ["carros eletricos no brasil", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["quantos carros eletricos no brasil", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["Carros Elétricos no Brasil", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["carros hibridos no brasil", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["frota por combustivel", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["combustivel dos carros", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["cores de carros no brasil", HASH_BRASIL_CORES_INTENCAO],
    ["cor mais comum de carro", HASH_BRASIL_CORES_INTENCAO],
    ["carros brancos no brasil", HASH_BRASIL_CORES_INTENCAO],
    ["frota por cor", HASH_BRASIL_CORES_INTENCAO],
    ["carros por ano de fabricacao", HASH_BRASIL_ANO_FABRICACAO_INTENCAO],
    ["idade da frota", HASH_BRASIL_ANO_FABRICACAO_INTENCAO],
    ["ano de fabricacao no brasil", HASH_BRASIL_ANO_FABRICACAO_INTENCAO],
    ["Ano de fabricação no Brasil", HASH_BRASIL_ANO_FABRICACAO_INTENCAO],
    ["tipos de veiculos no brasil", HASH_BRASIL_TIPOS_INTENCAO],
    ["quantos caminhoes no brasil", HASH_BRASIL_TIPOS_INTENCAO],
    ["frota por tipo", HASH_BRASIL_TIPOS_INTENCAO],
    ["evolucao da frota no brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["historico de carros no brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["crescimento da frota brasileira", HASH_BRASIL_HISTORICO_INTENCAO],
    ["evolucao de veiculos no brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["historico da frota brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["historico da frota", HASH_BRASIL_HISTORICO_INTENCAO],
  ])("“%s” → %s (sem #/brasil genérico)", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.querBrasil).toBe(false);
    expect(i.paginasPrioritarias).not.toContain(HASH_BRASIL);
    expect(i.grupoExclusivos).toBeNull();
    expect(i.marcasCandidatas).not.toContain("eletrico");
    expect(i.marcasCandidatas).not.toContain("branco");
    expect(i.marcasCandidatas).not.toContain("caminhao");
  });

  it("cor/combustível específico + cidade → sub-rota municipal (pesquisa no motor)", () => {
    const corCid = interpretarIntencaoBuscaGlobal(
      "carros brancos em curitiba",
      ctx,
    );
    expect(corCid.localCandidato).toBe("curitiba");
    expect(corCid.paginasPrioritarias).toEqual([
      hashTemaMunicipioIntencao("4106902", "cores"),
    ]);
    expect(corCid.paginasPrioritarias).not.toContain(
      HASH_BRASIL_CORES_INTENCAO,
    );
    expect(corCid.paginasPrioritarias).not.toContain(HASH_BRASIL);
    expect(corCid.paginasPrioritarias).not.toContain(
      hashTemaEstadoIntencao("PR", "cores"),
    );
  });

  it("cor/combustível específico + UF/região → sub-rota temática (pesquisa no motor)", () => {
    const eleUf = interpretarIntencaoBuscaGlobal("eletricos em sp", ctx);
    expect(eleUf.localCandidato).toBe("sp");
    expect(eleUf.paginasPrioritarias).not.toContain(
      HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    );
    expect(eleUf.paginasPrioritarias).toEqual([
      hashTemaEstadoIntencao("SP", "combustivel"),
    ]);

    const hibPr = interpretarIntencaoBuscaGlobal(
      "carros hibridos no parana",
      ctx,
    );
    expect(hibPr.paginasPrioritarias).toEqual([
      hashTemaEstadoIntencao("PR", "combustivel"),
    ]);
  });

  it("não confunde dimensão com exclusivos, ranking ou cidade/marca", () => {
    expect(
      interpretarIntencaoBuscaGlobal("eletricos exclusivos", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_EXCLUSIVOS);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MUNICIPIOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("quantos carros no brasil", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_BRASIL);
    expect(
      interpretarIntencaoBuscaGlobal("quantos carros no brasil", ctx)
        .paginasPrioritarias,
    ).not.toContain(HASH_BRASIL_COMBUSTIVEL_INTENCAO);
  });
});

describe("interpretarIntencaoBuscaGlobal — dimensões + estado/região", () => {
  it.each([
    ["combustivel em sp", hashTemaEstadoIntencao("SP", "combustivel")],
    [
      "carros eletricos em sao paulo",
      hashTemaEstadoIntencao("SP", "combustivel"),
    ],
    ["carros hibridos no parana", hashTemaEstadoIntencao("PR", "combustivel")],
    ["cores de carros em minas gerais", hashTemaEstadoIntencao("MG", "cores")],
    ["cores no nordeste", hashTemaRegiaoIntencao("nordeste", "cores")],
    ["ano de fabricacao em sc", hashTemaEstadoIntencao("SC", "ano-fabricacao")],
    ["idade da frota no sul", hashTemaRegiaoIntencao("sul", "ano-fabricacao")],
    [
      "tipos de veiculos no rio de janeiro",
      hashTemaEstadoIntencao("RJ", "tipos-de-veiculos"),
    ],
    [
      "tipos de veiculos no centro-oeste",
      hashTemaRegiaoIntencao("centro-oeste", "tipos-de-veiculos"),
    ],
    ["marcas no nordeste", hashTemaRegiaoIntencao("nordeste", "marcas")],
    ["modelos no sudeste", hashTemaRegiaoIntencao("sudeste", "modelos")],
    // Sem sinal de ranking (“mais”/“ranking”/…) → temática de estado.
    ["marcas em sp", hashTemaEstadoIntencao("SP", "marcas")],
    ["modelos em mg", hashTemaEstadoIntencao("MG", "modelos")],
    ["evolucao da frota em sp", hashTemaEstadoIntencao("SP", "historico")],
    [
      "historico de carros em minas gerais",
      hashTemaEstadoIntencao("MG", "historico"),
    ],
    [
      "evolucao da frota no sudeste",
      hashTemaRegiaoIntencao("sudeste", "historico"),
    ],
    [
      "historico de veiculos no sul",
      hashTemaRegiaoIntencao("sul", "historico"),
    ],
    [
      "crescimento da frota no nordeste",
      hashTemaRegiaoIntencao("nordeste", "historico"),
    ],
  ])("“%s” → %s", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.paginasPrioritarias).not.toContain(HASH_BRASIL);
    expect(i.grupoExclusivos).toBeNull();
  });

  it("marca/modelo específico + lugar não vira página de marcas/modelos", () => {
    const ferrari = interpretarIntencaoBuscaGlobal("ferrari em sp", ctx);
    expect(ferrari.marcasCandidatas).toContain("ferrari");
    expect(ferrari.paginasPrioritarias).not.toContain(
      hashTemaEstadoIntencao("SP", "marcas"),
    );
    expect(ferrari.paginasPrioritarias).not.toContain(
      hashRankingMmUfIntencao("SP", HASH_RANKING_MARCAS_INTENCAO),
    );

    const porsche = interpretarIntencaoBuscaGlobal("porsche no rj", ctx);
    expect(porsche.marcasCandidatas).toContain("porsche");
    expect(porsche.paginasPrioritarias).not.toContain(
      hashRankingMmUfIntencao("RJ", HASH_RANKING_MARCAS_INTENCAO),
    );

    const corolla = interpretarIntencaoBuscaGlobal("corolla em curitiba", ctx);
    expect(corolla.marcasCandidatas).toContain("corolla");
    expect(corolla.paginasPrioritarias).not.toContain(
      hashTemaEstadoIntencao("PR", "modelos"),
    );
    expect(corolla.paginasPrioritarias).not.toContain(
      hashTemaMunicipioIntencao("4106902", "modelos"),
    );
  });
});

describe("interpretarIntencaoBuscaGlobal — ranking MM por UF", () => {
  it.each([
    [
      "marcas mais registradas em SP",
      hashRankingMmUfIntencao("SP", HASH_RANKING_MARCAS_INTENCAO),
    ],
    [
      "ranking de marcas em Minas Gerais",
      hashRankingMmUfIntencao("MG", HASH_RANKING_MARCAS_INTENCAO),
    ],
    [
      "marcas mais comuns no PR",
      hashRankingMmUfIntencao("PR", HASH_RANKING_MARCAS_INTENCAO),
    ],
    [
      "marcas mais comuns em São Paulo",
      hashRankingMmUfIntencao("SP", HASH_RANKING_MARCAS_INTENCAO),
    ],
    [
      "modelos mais registrados no RJ",
      hashRankingMmUfIntencao("RJ", HASH_RANKING_MODELOS_INTENCAO),
    ],
    [
      "carros mais populares em Santa Catarina",
      hashRankingMmUfIntencao("SC", HASH_RANKING_MODELOS_INTENCAO),
    ],
    [
      "modelos mais comuns em MG",
      hashRankingMmUfIntencao("MG", HASH_RANKING_MODELOS_INTENCAO),
    ],
    [
      "marcas de motos em SP",
      hashRankingMmUfIntencao("SP", HASH_RANKING_MARCAS_MOTOS_INTENCAO),
    ],
    [
      "motos mais comuns em MG",
      hashRankingMmUfIntencao("MG", HASH_RANKING_MODELOS_MOTOS_INTENCAO),
    ],
    [
      "modelos de motos na Bahia",
      hashRankingMmUfIntencao("BA", HASH_RANKING_MODELOS_MOTOS_INTENCAO),
    ],
  ])("“%s” → %s", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.paginasPrioritarias[0]).toMatch(/^#\/ranking\/[a-z]{2}\?/);
    expect(i.paginasPrioritarias).not.toContain(
      hashTemaEstadoIntencao("SP", "marcas"),
    );
    expect(i.consultaBusca).toBe("");
    expect(i.grupoExclusivos).toBeNull();
  });

  it("não regressa ranking nacional nem temática sem ranking", () => {
    expect(
      interpretarIntencaoBuscaGlobal("ranking de marcas", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MARCAS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("modelos mais comuns", ctx)
        .paginasPrioritarias,
    ).toEqual([HASH_RANKING_MODELOS_INTENCAO]);
    expect(
      interpretarIntencaoBuscaGlobal("combustivel em SP", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaEstadoIntencao("SP", "combustivel")]);
    expect(
      interpretarIntencaoBuscaGlobal("cores em MG", ctx).paginasPrioritarias,
    ).toEqual([hashTemaEstadoIntencao("MG", "cores")]);
    expect(
      interpretarIntencaoBuscaGlobal("marcas no nordeste", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaRegiaoIntencao("nordeste", "marcas")]);
    expect(
      interpretarIntencaoBuscaGlobal(
        "modelos mais comuns em belo horizonte",
        ctx,
      ).paginasPrioritarias,
    ).toEqual([hashTemaMunicipioIntencao("3106200", "modelos")]);
  });
});

describe("interpretarIntencaoBuscaGlobal — dimensões + município", () => {
  it.each([
    [
      "marcas mais vendidas em curitiba",
      hashTemaMunicipioIntencao("4106902", "marcas"),
    ],
    ["marcas em campinas", hashTemaMunicipioIntencao("3509502", "marcas")],
    [
      "modelos mais comuns em belo horizonte",
      hashTemaMunicipioIntencao("3106200", "modelos"),
    ],
    [
      "combustivel em porto alegre",
      hashTemaMunicipioIntencao("4314902", "combustivel"),
    ],
    [
      "carros eletricos em curitiba",
      hashTemaMunicipioIntencao("4106902", "combustivel"),
    ],
    [
      "cores de carros em recife",
      hashTemaMunicipioIntencao("2611606", "cores"),
    ],
    [
      "ano de fabricacao em fortaleza",
      hashTemaMunicipioIntencao("2304400", "ano-fabricacao"),
    ],
    [
      "idade da frota em florianopolis",
      hashTemaMunicipioIntencao("4205407", "ano-fabricacao"),
    ],
    [
      "tipos de veiculos em goiania",
      hashTemaMunicipioIntencao("5208707", "tipos-de-veiculos"),
    ],
    [
      "historico da frota em campinas",
      hashTemaMunicipioIntencao("3509502", "historico"),
    ],
    [
      "evolucao da frota em curitiba",
      hashTemaMunicipioIntencao("4106902", "historico"),
    ],
  ])("“%s” → %s", (q, href) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.paginasPrioritarias).toEqual([href]);
    expect(i.paginasPrioritarias).not.toContain(HASH_BRASIL);
    expect(i.grupoExclusivos).toBeNull();
  });

  it("desambigua homônimo por UF; sem UF usa população", () => {
    const comUf = interpretarIntencaoBuscaGlobal(
      "combustivel em campinas sp",
      ctx,
    );
    expect(comUf.paginasPrioritarias).toEqual([
      hashTemaMunicipioIntencao("3509502", "combustivel"),
    ]);
    const semUf = interpretarIntencaoBuscaGlobal(
      "combustivel em campinas",
      ctx,
    );
    expect(semUf.paginasPrioritarias).toEqual([
      hashTemaMunicipioIntencao("3509502", "combustivel"),
    ]);
  });

  it("homônimo cidade+UF continua no estado; exclusivos não viram /municipio/…/exclusivos", () => {
    expect(
      interpretarIntencaoBuscaGlobal("combustivel em sao paulo", ctx)
        .paginasPrioritarias,
    ).toEqual([hashTemaEstadoIntencao("SP", "combustivel")]);

    const carros = interpretarIntencaoBuscaGlobal(
      "carros exclusivos em sao paulo",
      ctx,
    );
    expect(carros.paginasPrioritarias).toEqual([
      hashTemaEstadoIntencao("SP", "exclusivos"),
    ]);
    expect(
      carros.paginasPrioritarias.some(ehHrefMunicipioTematicoIntencao),
    ).toBe(false);
    expect(carros.grupoExclusivos).toBe("carros");

    const motos = interpretarIntencaoBuscaGlobal(
      "motos exclusivas em curitiba",
      ctx,
    );
    expect(motos.paginasPrioritarias).toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(motos.grupoExclusivos).toBe("motos");
    expect(
      motos.paginasPrioritarias.some(ehHrefMunicipioTematicoIntencao),
    ).toBe(false);
  });
});

describe("interpretarIntencaoBuscaGlobal — sem regressão em termo curto", () => {
  it("mantém consulta simples intacta para fuzzy", () => {
    const i = interpretarIntencaoBuscaGlobal("curitiba", ctx);
    expect(i.consultaBusca).toBe("curitiba");
    expect(i.localCandidato).toBe("curitiba");
    expect(i.grupoExclusivos).toBeNull();
  });

  it("consulta vazia", () => {
    const i = interpretarIntencaoBuscaGlobal("   ");
    expect(i.consultaBusca).toBe("");
    expect(i.paginasPrioritarias).toEqual([]);
    expect(i.grupoExclusivos).toBeNull();
    expect(i.subtituloExclusivos).toBeNull();
  });

  it("não quebra intenções existentes de frota/marca/Brasil", () => {
    const frota = interpretarIntencaoBuscaGlobal(
      "quantos carros em curitiba",
      ctx,
    );
    expect(frota.localCandidato).toBe("curitiba");
    expect(frota.paginasPrioritarias).not.toContain(HASH_EXCLUSIVOS);

    const ferrari = interpretarIntencaoBuscaGlobal(
      "quantas ferraris em sao paulo",
      ctx,
    );
    expect(ferrari.marcasCandidatas).toContain("ferrari");
    expect(ferrari.grupoExclusivos).toBeNull();

    const brasil = interpretarIntencaoBuscaGlobal(
      "quantos carros no brasil",
      ctx,
    );
    expect(brasil.querBrasil).toBe(true);
    expect(brasil.paginasPrioritarias).toContain(HASH_BRASIL);
  });
});
