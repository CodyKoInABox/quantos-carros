import { describe, expect, it } from "vitest";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";
import {
  CAPITAIS,
  REGIOES,
  agregarLugar,
  crescimentoSerie,
  distribuicaoTipos,
  ehOrdemEstadosRegiao,
  hrefRankingPosicaoEstado,
  indiceBase100,
  linkCompararTopEstadosRegiao,
  lugarEstado,
  lugarRegiao,
  ordenarEstadosRegiao,
  outrasRegioesDoBrasil,
  outrosEstadosDaRegiao,
  porMil,
  posicaoEntre,
  posicaoEstadoNaRegiao,
  regiaoDaUf,
  regiaoPorSlug,
  resumoPorUf,
  rotuloCompararOutrasRegioes,
  rotuloCompararOutrosEstados,
  topMunicipios,
} from "./regiao-estado";
import type { ResumoEstado } from "./regiao-estado";
import { hashRankingEstados, lerEstadoRankingEstados } from "./ranking-estados";
import { hashEstado, hashRegiao, lerRota } from "./rotas";
import {
  buscar,
  criarIndice,
  criarIndiceLugares,
  criarIndiceVeiculos,
  limitarPorTipo,
} from "./busca";
import { somarLugaresMM, idadeMediaAnos } from "./pagina-regiao-estado";
import type { Dados } from "./dados";

const UFS = {
  SP: "São Paulo",
  RJ: "Rio de Janeiro",
  PR: "Paraná",
  RS: "Rio Grande do Sul",
  SC: "Santa Catarina",
  BA: "Bahia",
  CE: "Ceará",
};

const dados = {
  meta: { ufs: { SP: "São Paulo", PR: "Paraná", SC: "Santa Catarina" } },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 400 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 0 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [800, 500, 200],
      "3509502": [300, 200, 50],
      "4106902": [200, 100, 80],
      "4205407": [50, 20, 20],
    },
  },
} as unknown as Dados;

describe("regiões", () => {
  it("cobre as 27 UFs sem repetição", () => {
    const todas = REGIOES.flatMap((r) => r.ufs);
    expect(todas).toHaveLength(27);
    expect(new Set(todas).size).toBe(27);
    expect(REGIOES.map((r) => r.slug)).toEqual([
      "norte",
      "nordeste",
      "sudeste",
      "sul",
      "centro-oeste",
    ]);
  });
  it("acha região por slug e por UF", () => {
    expect(regiaoPorSlug("NORDESTE")?.nome).toBe("Nordeste");
    expect(regiaoPorSlug("xyz")).toBeNull();
    expect(regiaoDaUf("sp")?.slug).toBe("sudeste");
    expect(regiaoDaUf("DF")?.slug).toBe("centro-oeste");
    expect(regiaoDaUf("XX")).toBeNull();
  });
  it("capitais de todas as UFs", () => {
    expect(Object.keys(CAPITAIS)).toHaveLength(27);
    for (const u of REGIOES.flatMap((r) => r.ufs))
      expect(CAPITAIS[u]).toMatch(/^\d{7}$/);
  });
  it("monta lugares", () => {
    expect(lugarEstado("sp", UFS)).toMatchObject({
      chave: "SP",
      nome: "São Paulo",
      ufs: ["SP"],
    });
    expect(lugarRegiao(regiaoPorSlug("sul")!).ufs).toEqual(["PR", "RS", "SC"]);
  });
});

describe("rotas de estado e região", () => {
  it("lê UF sem diferenciar maiúsculas", () => {
    expect(lerRota("#/estado/SP")).toEqual({ pagina: "estado", uf: "SP" });
    expect(lerRota("#/estado/sp")).toEqual({ pagina: "estado", uf: "SP" });
    expect(lerRota("#/estado/Mg/")).toEqual({ pagina: "estado", uf: "MG" });
    expect(lerRota("#/estado/sao")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/estado/")).toEqual({ pagina: "mapa" });
  });
  it("lê região", () => {
    expect(lerRota("#/regiao/nordeste")).toEqual({
      pagina: "regiao",
      slug: "nordeste",
    });
    expect(lerRota("#/regiao/Centro-Oeste")).toEqual({
      pagina: "regiao",
      slug: "centro-oeste",
    });
    expect(lerRota("#/regiao/")).toEqual({ pagina: "mapa" });
  });
  it("monta hashes canônicos", () => {
    expect(hashEstado("sp")).toBe("#/estado/SP");
    expect(hashRegiao("Sul")).toBe("#/regiao/sul");
    expect(lerRota(hashEstado("df"))).toEqual({ pagina: "estado", uf: "DF" });
    expect(lerRota(hashRegiao("centro-oeste"))).toEqual({
      pagina: "regiao",
      slug: "centro-oeste",
    });
  });
});

describe("agregados", () => {
  it("soma estado e região", () => {
    const sp = agregarLugar(dados, ["SP"]);
    expect(sp.total).toBe(1100);
    expect(sp.populacao).toBe(1500);
    expect(sp.municipios).toBe(2);
    const sul = agregarLugar(dados, ["PR", "SC"]);
    expect(sul.total).toBe(250);
    expect(agregarLugar(dados, null).total).toBe(1350);
    expect(agregarLugar(dados, ["XX"]).municipios).toBe(0);
  });
  it("por 1.000 hab. sem população é null", () => {
    expect(porMil(10, 0)).toBeNull();
    expect(porMil(500, 1000)).toBe(500);
    const sc = agregarLugar(dados, ["SC"]);
    expect(sc.lista[0]!.porMil).toBeNull();
  });
  it("resumo e ranking por UF", () => {
    const r = resumoPorUf(dados);
    expect(r.get("SP")!.total).toBe(1100);
    const p = posicaoEntre(new Map([...r].map(([u, x]) => [u, x.total])), "PR");
    expect(p).toEqual({ posicao: 2, de: 3 });
    expect(posicaoEntre(new Map([["A", null]]), "A")).toBeNull();
    expect(posicaoEntre(new Map([["A", 1]]), "B")).toBeNull();
  });
  it("posição do estado na própria região", () => {
    const totais = new Map<string, number | null>([
      ["SP", 1100],
      ["RJ", 300],
      ["MG", 500],
      ["ES", 100],
      ["PR", 200],
      ["SC", 50],
      ["RS", 250],
    ]);
    expect(posicaoEstadoNaRegiao(totais, "SP")).toEqual({
      posicao: 1,
      de: 4,
    });
    expect(posicaoEstadoNaRegiao(totais, "pr")).toEqual({
      posicao: 2,
      de: 3,
    });
    expect(posicaoEstadoNaRegiao(totais, "XX")).toBeNull();
    expect(
      posicaoEstadoNaRegiao(totais, "SP", regiaoPorSlug("sul")),
    ).toBeNull();
  });
  it("top municípios", () => {
    const sp = agregarLugar(dados, ["SP"]);
    expect(topMunicipios(sp.lista, "total", 1).map((m) => m.nome)).toEqual([
      "São Paulo",
    ]);
    expect(topMunicipios(sp.lista, "porMil").map((m) => m.nome)).toEqual([
      "São Paulo",
      "Campinas",
    ]);
    // município sem população fica fora do ranking por 1.000 hab.
    expect(topMunicipios(agregarLugar(dados, ["SC"]).lista, "porMil")).toEqual(
      [],
    );
  });
  it("distribuição por tipo", () => {
    const tipos = [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
      { coluna: "ONIBUS", rotulo: "Ônibus" },
    ];
    const l = distribuicaoTipos(
      dados.frota,
      tipos,
      agregarLugar(dados, ["SP"]),
      agregarLugar(dados, null),
    );
    expect(l.map((x) => x.coluna)).toEqual(["AUTOMOVEL", "MOTOCICLETA"]);
    expect(l[0]!.pct).toBeCloseTo((700 / 1100) * 100);
    expect(l[0]!.pctBr).toBeCloseTo((820 / 1350) * 100);
    const vazio = distribuicaoTipos(
      dados.frota,
      tipos,
      agregarLugar(dados, ["XX"]),
      agregarLugar(dados, null),
    );
    expect(vazio[0]!.pct).toBeNull();
  });
});

describe("hrefRankingPosicaoEstado", () => {
  it("round-trip Brasil e com região (total e por-mil)", () => {
    for (const indicador of ["total", "por-mil"] as const) {
      for (const regiao of [null, "sudeste", "sul"] as const) {
        const href = hrefRankingPosicaoEstado(indicador, regiao);
        expect(lerEstadoRankingEstados(href)).toEqual({
          indicador,
          tipo: "TOTAL",
          regiao,
          ordem: "desc",
        });
      }
    }
  });
  it("hashes canônicos iguais a hashRankingEstados", () => {
    for (const indicador of ["total", "por-mil"] as const) {
      for (const regiao of [null, "nordeste", "centro-oeste"] as const) {
        expect(hrefRankingPosicaoEstado(indicador, regiao)).toBe(
          hashRankingEstados({
            indicador,
            tipo: "TOTAL",
            regiao,
            ordem: "desc",
          }),
        );
      }
    }
    expect(hrefRankingPosicaoEstado("total")).toBe("#/ranking/estados");
    expect(hrefRankingPosicaoEstado("por-mil", "centro-oeste")).toBe(
      "#/ranking/estados?indicador=por-mil&regiao=centro-oeste",
    );
  });
});

describe("séries", () => {
  it("crescimento", () => {
    expect(crescimentoSerie([100, 150])).toBeCloseTo(50);
    expect(crescimentoSerie([null, 100, 200])).toBeCloseTo(100);
    expect(crescimentoSerie([0, 10])).toBeNull();
    expect(crescimentoSerie(undefined)).toBeNull();
    expect(crescimentoSerie([5])).toBeNull();
    expect(crescimentoSerie([10, null])).toBeNull();
  });
  it("índice base 100", () => {
    expect(indiceBase100([50, 75, null])).toEqual([100, 150, null]);
    expect(indiceBase100([null, null])).toEqual([null, null]);
    expect(indiceBase100([0, 5])).toEqual([null, null]);
  });
});

describe("busca de estados e regiões", () => {
  const mm = {
    marcas: [
      {
        id: 0,
        nome: "SP",
        slug: "sp",
        grupo: "veiculo",
        total: 10,
        arquivo: -1,
      },
    ],
    modelos: [
      { id: 0, marca: 0, nome: "Sul", slug: "sul", grupo: "veiculo", total: 5 },
    ],
  } as unknown as Parameters<typeof criarIndiceVeiculos>[0];
  const indice = criarIndice({
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1 },
    "4119905": { nome: "Ponta Grossa", uf: "PR", populacao: 1 },
  })
    .concat(criarIndiceLugares(UFS))
    .concat(criarIndiceVeiculos(mm));
  const topo = (q: string) => limitarPorTipo(buscar(indice, q, 200), 5, 10)[0]!;

  it("cria 5 regiões e um item por UF", () => {
    const l = criarIndiceLugares(UFS);
    expect(l.filter((i) => i.tipo === "regiao")).toHaveLength(5);
    expect(l.filter((i) => i.tipo === "estado")).toHaveLength(7);
  });
  it("nome do estado", () => {
    expect(topo("Paraná")).toMatchObject({
      tipo: "estado",
      hash: "#/estado/PR",
    });
    expect(topo("parana")).toMatchObject({
      tipo: "estado",
      hash: "#/estado/PR",
    });
  });
  it("sigla do estado vem antes de marca com o mesmo nome", () => {
    expect(topo("SP")).toMatchObject({ tipo: "estado", hash: "#/estado/SP" });
  });
  it("região vem antes de modelo com o mesmo nome", () => {
    expect(topo("Sul")).toMatchObject({ tipo: "regiao", hash: "#/regiao/sul" });
    expect(topo("nordeste").hash).toBe("#/regiao/nordeste");
    expect(topo("centro-oeste").hash).toBe("#/regiao/centro-oeste");
  });
});

describe("ordenarEstadosRegiao", () => {
  const linhas: ResumoEstado[] = [
    {
      uf: "SP",
      nome: "São Paulo",
      total: 1100,
      populacao: 1500,
      porMil: 733.3,
      municipios: 2,
    },
    {
      uf: "PR",
      nome: "Paraná",
      total: 200,
      populacao: 400,
      porMil: 500,
      municipios: 1,
    },
    {
      uf: "SC",
      nome: "Santa Catarina",
      total: 50,
      populacao: 0,
      porMil: null,
      municipios: 1,
    },
    {
      uf: "RJ",
      nome: "Rio de Janeiro",
      total: 300,
      populacao: 800,
      porMil: 375,
      municipios: 1,
    },
  ];
  const cresc = new Map<string, number | null>([
    ["SP", 40],
    ["PR", 80],
    ["SC", null],
    ["RJ", 10],
  ]);
  const ufs = (
    ordem: Parameters<typeof ordenarEstadosRegiao>[1],
    c: typeof cresc | null = cresc,
  ) => ordenarEstadosRegiao(linhas, ordem, c).map((e) => e.uf);

  it("por total, porMil e população; null no fim", () => {
    expect(ufs("total")).toEqual(["SP", "RJ", "PR", "SC"]);
    expect(ufs("porMil")).toEqual(["SP", "PR", "RJ", "SC"]);
    expect(ufs("populacao")).toEqual(["SP", "RJ", "PR", "SC"]);
    expect(ehOrdemEstadosRegiao("porMil")).toBe(true);
    expect(ehOrdemEstadosRegiao("nome")).toBe(false);
  });
  it("por crescimento; cresc null trata todos como ausentes", () => {
    expect(ufs("crescimento")).toEqual(["PR", "SP", "RJ", "SC"]);
    // Sem mapa: todos null → desempate por total desc e UF.
    expect(ufs("crescimento", null)).toEqual(["SP", "RJ", "PR", "SC"]);
  });
});

describe("linkCompararTopEstadosRegiao", () => {
  const linhas: ResumoEstado[] = [
    {
      uf: "SP",
      nome: "São Paulo",
      total: 1100,
      populacao: 1500,
      porMil: 733.3,
      municipios: 2,
    },
    {
      uf: "PR",
      nome: "Paraná",
      total: 200,
      populacao: 400,
      porMil: 500,
      municipios: 1,
    },
    {
      uf: "RJ",
      nome: "Rio de Janeiro",
      total: 300,
      populacao: 800,
      porMil: 375,
      municipios: 1,
    },
    {
      uf: "SC",
      nome: "Santa Catarina",
      total: 50,
      populacao: 100,
      porMil: 500,
      municipios: 1,
    },
  ];
  const cresc = new Map<string, number | null>([
    ["SP", 40],
    ["PR", 80],
    ["RJ", 10],
    ["SC", 90],
  ]);

  it("null com menos de 2 estados", () => {
    expect(linkCompararTopEstadosRegiao([])).toBeNull();
    expect(linkCompararTopEstadosRegiao([{ uf: "SP" }])).toBeNull();
  });
  it("2 estados: n = 2", () => {
    expect(linkCompararTopEstadosRegiao([{ uf: "SP" }, { uf: "PR" }])).toEqual({
      href: "#/comparar/estados?itens=SP,PR",
      n: 2,
    });
  });
  it("3+: n = 3 e acompanha a ordenação", () => {
    const total = linkCompararTopEstadosRegiao(
      ordenarEstadosRegiao(linhas, "total", cresc),
    );
    expect(total).toEqual({
      href: "#/comparar/estados?itens=SP,RJ,PR",
      n: 3,
    });
    const porMil = linkCompararTopEstadosRegiao(
      ordenarEstadosRegiao(linhas, "porMil", cresc),
    );
    expect(porMil).toEqual({
      href: "#/comparar/estados?itens=SP,PR,SC",
      n: 3,
    });
    const crescimento = linkCompararTopEstadosRegiao(
      ordenarEstadosRegiao(linhas, "crescimento", cresc),
    );
    expect(crescimento).toEqual({
      href: "#/comparar/estados?itens=SC,PR,SP",
      n: 3,
    });
    expect(total!.href).not.toBe(porMil!.href);
    expect(total!.href).not.toBe(crescimento!.href);
  });
});

/** Monta Dados mínimos para `outrosEstadosDaRegiao` a partir de pop/frota por UF. */
function dadosPorUf(
  porUf: Record<string, { nome: string; populacao: number; total: number }>,
): Dados {
  const ufs: Record<string, string> = {};
  const municipios: Dados["municipios"] = {};
  const frotaMun: Record<string, number[]> = {};
  let i = 0;
  for (const [uf, v] of Object.entries(porUf)) {
    ufs[uf] = v.nome;
    const codigo = String(1000000 + i++);
    municipios[codigo] = { nome: `Cap ${uf}`, uf, populacao: v.populacao };
    frotaMun[codigo] = [v.total];
  }
  return {
    meta: { ufs },
    municipios,
    frota: { mes: "2026-10", colunas: ["TOTAL"], municipios: frotaMun },
  } as unknown as Dados;
}

describe("outrosEstadosDaRegiao", () => {
  it("Sul (SC): devolve PR e RS e hashCompararTop com os 3", () => {
    // Populações próximas às reais para o ranking por proximidade.
    const d = dadosPorUf({
      SC: { nome: "Santa Catarina", populacao: 7_600_000, total: 5_000_000 },
      PR: { nome: "Paraná", populacao: 11_400_000, total: 8_000_000 },
      RS: {
        nome: "Rio Grande do Sul",
        populacao: 10_800_000,
        total: 7_500_000,
      },
    });
    const r = outrosEstadosDaRegiao(d, "sc");
    expect(r).not.toBeNull();
    expect(r!.regiao.slug).toBe("sul");
    expect(r!.hashRegiao).toBe("#/regiao/sul");
    expect(r!.totalNaRegiao).toBe(2);
    expect(r!.estados.map((e) => e.uf)).toEqual(["RS", "PR"]);
    expect(r!.estados[0]).toMatchObject({
      uf: "RS",
      nome: "Rio Grande do Sul",
      hash: "#/estado/RS",
      hashComparar: hashCompararEstados(["SC", "RS"]),
    });
    expect(r!.estados[0]!.porMil).toBeCloseTo((7_500_000 / 10_800_000) * 1000);
    expect(r!.hashCompararTop).toBe(hashCompararEstados(["SC", "RS", "PR"]));
    expect(rotuloCompararOutrosEstados(r!.estados)).toBe(
      "Comparar com RS e PR",
    );
  });

  it("Nordeste: com > 4 estados, retorna os 4 mais próximos em população", () => {
    const d = dadosPorUf({
      AL: { nome: "Alagoas", populacao: 3_100_000, total: 1_000_000 },
      BA: { nome: "Bahia", populacao: 14_100_000, total: 4_000_000 },
      CE: { nome: "Ceará", populacao: 8_800_000, total: 3_000_000 },
      MA: { nome: "Maranhão", populacao: 6_800_000, total: 2_000_000 },
      PB: { nome: "Paraíba", populacao: 4_000_000, total: 1_200_000 },
      PE: { nome: "Pernambuco", populacao: 9_100_000, total: 3_200_000 },
      PI: { nome: "Piauí", populacao: 3_300_000, total: 1_100_000 },
      RN: {
        nome: "Rio Grande do Norte",
        populacao: 3_300_000,
        total: 1_150_000,
      },
      SE: { nome: "Sergipe", populacao: 2_200_000, total: 800_000 },
    });
    // PE (~9,1M): mais próximos CE (8,8M), MA (6,8M), BA (14,1M), PB (4,0M)
    const r = outrosEstadosDaRegiao(d, "PE");
    expect(r).not.toBeNull();
    expect(r!.regiao.slug).toBe("nordeste");
    expect(r!.totalNaRegiao).toBe(8);
    expect(r!.estados).toHaveLength(4);
    expect(r!.estados.map((e) => e.uf)).toEqual(["CE", "MA", "BA", "PB"]);
    expect(r!.hashCompararTop).toBe(hashCompararEstados(["PE", "CE", "MA"]));
    expect(rotuloCompararOutrosEstados(r!.estados)).toBe(
      "Comparar com CE e MA",
    );
    // Limite explícito menor ainda prioriza proximidade.
    const top2 = outrosEstadosDaRegiao(d, "PE", 2);
    expect(top2!.estados.map((e) => e.uf)).toEqual(["CE", "MA"]);
  });

  it("UF desconhecida ou dados mínimos devolve null / lista vazia coerente", () => {
    expect(outrosEstadosDaRegiao(dados, "XX")).toBeNull();
    expect(outrosEstadosDaRegiao(dados, "BA")).toBeNull(); // BA não está em meta.ufs
    // Só a própria UF no meta: região Sul existe, mas sem peers com resumo.
    const soSc = dadosPorUf({
      SC: { nome: "Santa Catarina", populacao: 100, total: 50 },
    });
    const r = outrosEstadosDaRegiao(soSc, "SC");
    expect(r).not.toBeNull();
    expect(r!.totalNaRegiao).toBe(2); // PR e RS na região, mesmo sem dados
    expect(r!.estados).toHaveLength(2);
    expect(r!.estados.every((e) => e.populacao === 0 && e.total === 0)).toBe(
      true,
    );
    expect(r!.hashCompararTop).toBe(hashCompararEstados(["SC", "PR", "RS"]));
    expect(rotuloCompararOutrosEstados([])).toBe("");
    expect(rotuloCompararOutrosEstados([{ uf: "PR" }])).toBe("Comparar com PR");
  });
});

describe("outrasRegioesDoBrasil", () => {
  // Uma UF por região com pop/frota aproximadas (só para ordenar por proximidade).
  const d = dadosPorUf({
    SP: { nome: "São Paulo", populacao: 85_000_000, total: 50_000_000 }, // Sudeste
    BA: { nome: "Bahia", populacao: 55_000_000, total: 20_000_000 }, // Nordeste
    PR: { nome: "Paraná", populacao: 30_000_000, total: 18_000_000 }, // Sul
    AM: { nome: "Amazonas", populacao: 18_000_000, total: 5_000_000 }, // Norte
    GO: { nome: "Goiás", populacao: 16_000_000, total: 8_000_000 }, // Centro-Oeste
  });

  it("devolve as 4 demais regiões ordenadas por proximidade populacional", () => {
    const r = outrasRegioesDoBrasil(d, "sudeste");
    expect(r).not.toBeNull();
    expect(r!.regioes).toHaveLength(4);
    expect(r!.regioes.map((x) => x.slug)).toEqual([
      "nordeste",
      "sul",
      "norte",
      "centro-oeste",
    ]);
    expect(r!.regioes[0]).toMatchObject({
      slug: "nordeste",
      nome: "Nordeste",
      hash: "#/regiao/nordeste",
      hashComparar: hashCompararRegioes(["sudeste", "nordeste"]),
    });
    expect(r!.regioes[0]!.porMil).toBeCloseTo((20_000_000 / 55_000_000) * 1000);
    expect(r!.hashBrasil).toBe("#/brasil");
  });

  it("hashComparar e hashCompararTop válidos; rótulo com nomes", () => {
    const r = outrasRegioesDoBrasil(d, "SUL");
    expect(r).not.toBeNull();
    // Sul (~30M): Nordeste (55M) e Norte (18M) mais próximos que Sudeste (85M)
    // e Centro-Oeste (16M) — log: |ln(30/55)|≈0.61, |ln(30/18)|≈0.51 → Norte, Nordeste
    expect(r!.regioes.map((x) => x.slug)).toEqual([
      "norte",
      "nordeste",
      "centro-oeste",
      "sudeste",
    ]);
    expect(r!.regioes[0]!.hashComparar).toBe(
      hashCompararRegioes(["sul", "norte"]),
    );
    expect(r!.hashCompararTop).toBe(
      hashCompararRegioes(["sul", "norte", "nordeste"]),
    );
    expect(r!.rotuloCompararTop).toBe("Comparar com Norte e Nordeste");
    expect(rotuloCompararOutrasRegioes(r!.regioes)).toBe(
      "Comparar com Norte e Nordeste",
    );
    expect(rotuloCompararOutrasRegioes([])).toBe("");
    expect(rotuloCompararOutrasRegioes([{ nome: "Norte" }])).toBe(
      "Comparar com Norte",
    );
  });

  it("slug desconhecido retorna null", () => {
    expect(outrasRegioesDoBrasil(d, "xyz")).toBeNull();
    expect(outrasRegioesDoBrasil(d, "")).toBeNull();
  });
});

describe("marcas e perfil", () => {
  it("soma modelos de várias UFs", () => {
    const a = {
      modelos: [
        { modelo: 1, qtd: 3, idade: null },
        { modelo: 2, qtd: 1, idade: null },
      ],
      anos: null,
      semAno: 0,
    };
    const b = {
      modelos: [{ modelo: 2, qtd: 4, idade: null }],
      anos: null,
      semAno: 0,
    };
    expect(somarLugaresMM([a, b]).sort((x, y) => x.modelo - y.modelo)).toEqual([
      { modelo: 1, qtd: 3 },
      { modelo: 2, qtd: 5 },
    ]);
    expect(somarLugaresMM([])).toEqual([]);
  });
  it("idade média ignora ano não informado", () => {
    expect(
      idadeMediaAnos(
        new Map([
          [0, 100],
          [2016, 10],
          [2026, 10],
        ]),
        2026,
      ),
    ).toBeCloseTo(5);
    expect(idadeMediaAnos(new Map([[0, 5]]), 2026)).toBeNull();
    expect(idadeMediaAnos(undefined, 2026)).toBeNull();
  });
});
