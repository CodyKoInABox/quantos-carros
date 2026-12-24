import { describe, expect, it } from "vitest";
import {
  detectarPaginasIntencao,
  HASH_COMPARAR_INTENCAO,
  HASH_MOTOS_EXCLUSIVAS_INTENCAO,
  HASH_RANKING_INTENCAO,
  interpretarIntencaoBuscaGlobal,
  normalizarConsultaNatural,
  PLURAIS_MARCA_PT,
  singularizarTermoMarca,
} from "./busca-global-intencao";
import { HASH_BRASIL, HASH_EXCLUSIVOS } from "./rotas";

const ufs = {
  SP: "São Paulo",
  RJ: "Rio de Janeiro",
  PR: "Paraná",
  MG: "Minas Gerais",
  SC: "Santa Catarina",
  BA: "Bahia",
};

const municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_800_000 },
  "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1_200_000 },
  "4202008": { nome: "Balneário Camboriú", uf: "SC", populacao: 150_000 },
};

const apelidos = {
  floripa: "florianopolis",
  cwb: "curitiba",
  sampa: "sao paulo",
};

const ctx = { ufs, municipios, apelidos };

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
    expect(detectarPaginasIntencao(["ranking", "de", "cidades"])).toContain(
      HASH_RANKING_INTENCAO,
    );
    expect(
      detectarPaginasIntencao(["cidades", "com", "mais", "carros"]),
    ).toContain(HASH_RANKING_INTENCAO);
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
  ])("marca página Brasil em “%s”", (q) => {
    const i = interpretarIntencaoBuscaGlobal(q, ctx);
    expect(i.querBrasil).toBe(true);
    expect(i.paginasPrioritarias).toContain(HASH_BRASIL);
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
});

describe("interpretarIntencaoBuscaGlobal — exclusivos / comparar / ranking", () => {
  it("exclusivos em curitiba", () => {
    const i = interpretarIntencaoBuscaGlobal("exclusivos em curitiba", ctx);
    expect(i.paginasPrioritarias).toContain(HASH_EXCLUSIVOS);
    expect(i.localCandidato).toBe("curitiba");
  });

  it("carros exclusivos / motos exclusivas / carros raros", () => {
    expect(
      interpretarIntencaoBuscaGlobal("carros exclusivos", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_EXCLUSIVOS);
    expect(
      interpretarIntencaoBuscaGlobal("motos exclusivas", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    expect(
      interpretarIntencaoBuscaGlobal("carros raros", ctx).paginasPrioritarias,
    ).toContain(HASH_EXCLUSIVOS);
  });

  it("comparar sp e rj / comparar cidades", () => {
    expect(
      interpretarIntencaoBuscaGlobal("comparar sp e rj", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_COMPARAR_INTENCAO);
    expect(
      interpretarIntencaoBuscaGlobal("comparar cidades", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_COMPARAR_INTENCAO);
  });

  it("ranking de cidades / cidades com mais carros", () => {
    expect(
      interpretarIntencaoBuscaGlobal("ranking de cidades", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_RANKING_INTENCAO);
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais carros", ctx)
        .paginasPrioritarias,
    ).toContain(HASH_RANKING_INTENCAO);
  });
});

describe("interpretarIntencaoBuscaGlobal — sem regressão em termo curto", () => {
  it("mantém consulta simples intacta para fuzzy", () => {
    const i = interpretarIntencaoBuscaGlobal("curitiba", ctx);
    expect(i.consultaBusca).toBe("curitiba");
    expect(i.localCandidato).toBe("curitiba");
  });

  it("consulta vazia", () => {
    const i = interpretarIntencaoBuscaGlobal("   ");
    expect(i.consultaBusca).toBe("");
    expect(i.paginasPrioritarias).toEqual([]);
  });
});
