import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { BOM_UTF8 } from "./csv";
import { hashCompararEstados } from "./comparar-mm-rotas";
import {
  CAPITAIS,
  ORDEM_MM_LUGAR_PADRAO,
  ORDEM_PADRAO_TIPOS_LUGAR,
  REGIOES,
  agregarLugar,
  botaoEstadoAleatorioRegiao,
  botaoSortearDueloEstadosRegiao,
  crescimentoSerie,
  csvMmLugar,
  csvTiposLugar,
  direcaoInicialOrdemTiposLugar,
  direcaoPadraoColunaMmLugar,
  distribuicaoTipos,
  ehColunaOrdemMmLugar,
  ehColunaOrdemTiposLugar,
  ehOrdemEstadosRegiao,
  hrefRankingPosicaoEstado,
  indiceBase100,
  linkCompararTopEstadosRegiao,
  lugarEstado,
  lugarRegiao,
  nomeArquivoCsvMmLugar,
  nomeArquivoCsvTiposLugar,
  ordenarEstadosRegiao,
  ordenarLinhasTiposLugar,
  ordenarMmLugar,
  outrosEstadosDaRegiao,
  porMil,
  posicaoEntre,
  posicaoEstadoNaRegiao,
  proximaOrdemMmLugar,
  proximaOrdemTiposLugar,
  razaoVsBrasilTipo,
  regiaoDaUf,
  regiaoPorSlug,
  resumoPorUf,
  rotuloCompararOutrosEstados,
  sortearDueloEstadosRegiao,
  sortearEstadoRegiao,
  temEstadosParaAleatoriaRegiao,
  temEstadosParaDueloRegiao,
  topMunicipios,
  ufsDistintasEstadosRegiao,
} from "./regiao-estado";
import type {
  LinhaMmLugar,
  LinhaTipo,
  Lugar,
  ResumoEstado,
} from "./regiao-estado";
import { hashRankingEstados, lerEstadoRankingEstados } from "./ranking-estados";
import { chavePaginaRota, hashEstado, hashRegiao, lerRota } from "./rotas";
import {
  buscar,
  criarIndice,
  criarIndiceLugares,
  criarIndiceVeiculos,
  limitarPorTipo,
} from "./busca";
import {
  agendarReScrollAposListaMunicipios,
  idadeMediaAnos,
  idSecaoTemaLugar,
  linhasMmLugar,
  secaoPerfil,
  somarLugaresMM,
  temaComAncoraAbaixoDaListaMunicipios,
  temaRotaLugar,
  topsMmLugar,
} from "./pagina-regiao-estado";
import { decodificarDimensoes, linhasPerfilFrotaCsv } from "./dim";
import type { MetaDim, NacionalDim } from "./dim";
import { formatarInteiro } from "./format";
import { pct } from "./municipio-mm";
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
  it("aceita ?com_modelo=1 em estado e região", () => {
    expect(lerRota("#/estado/SP?com_modelo=1")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/regiao/sudeste?com_modelo=1")).toEqual({
      pagina: "regiao",
      slug: "sudeste",
    });
  });
  it("aceita ?q= isolado e combinado com ?com_modelo=1", () => {
    expect(lerRota("#/estado/SP?q=campinas")).toEqual({
      pagina: "estado",
      uf: "SP",
    });
    expect(lerRota("#/estado/SP?com_modelo=1&q=campinas")).toEqual({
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
          ordenarPor: "valor",
          q: "",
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
            ordenarPor: "valor",
            q: "",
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

describe("sortearEstadoRegiao / botaoEstadoAleatorioRegiao", () => {
  const sul = REGIOES.find((r) => r.slug === "sul")!.ufs;

  it("null / botão oculto com 0 estados", () => {
    expect(sortearEstadoRegiao([])).toBeNull();
    expect(botaoEstadoAleatorioRegiao([])).toBe("");
    expect(temEstadosParaAleatoriaRegiao(0)).toBe(false);
    expect(temEstadosParaAleatoriaRegiao(1)).toBe(true);
    expect(temEstadosParaAleatoriaRegiao(Number.NaN)).toBe(false);
  });

  it("1 estado: botão visível e rota #/estado/<UF>", () => {
    const uma = ["sp"];
    expect(sortearEstadoRegiao(uma, () => 0)).toBe(hashEstado("SP"));
    expect(sortearEstadoRegiao(uma, () => 0)).toBe("#/estado/SP");
    const html = botaoEstadoAleatorioRegiao(uma);
    expect(html).toContain('class="copiar-link rp-ux-controle"');
    expect(html).toContain("data-lug-est-aleatorio");
    expect(html).toContain("Estado aleatório");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Estado aleatório desta região"');
    expect(html).toContain('title="Abrir um estado aleatório desta região"');
  });

  it("≥2 estados: sorteia só UFs da região e usa hashEstado", () => {
    for (let n = 0; n < 40; n++) {
      const hash = sortearEstadoRegiao(sul)!;
      expect(hash.startsWith("#/estado/")).toBe(true);
      const uf = hash.slice("#/estado/".length);
      expect(sul).toContain(uf);
      expect(hash).toBe(hashEstado(uf));
      expect(lerRota(hash)).toEqual({ pagina: "estado", uf });
    }
    expect(sortearEstadoRegiao(sul, () => 0)).toBe(hashEstado(sul[0]!));
    expect(sortearEstadoRegiao(sul, () => 0.9999)).toBe(
      hashEstado(sul[sul.length - 1]!),
    );
    expect(sortearEstadoRegiao(sul, () => 1)).toBe(
      hashEstado(sul[sul.length - 1]!),
    );
    expect(sortearEstadoRegiao(sul, () => -0.5)).toBe(hashEstado(sul[0]!));
  });

  it("deduplica UFs e ignora vazias", () => {
    expect(ufsDistintasEstadosRegiao([" sp ", "SP", "", "rj"])).toEqual([
      "SP",
      "RJ",
    ]);
    expect(
      ufsDistintasEstadosRegiao([{ uf: " sp " }, { uf: "SP" }, { uf: "mg" }]),
    ).toEqual(["SP", "MG"]);
    expect(sortearEstadoRegiao(["SP", "sp", ""], () => 0)).toBe(
      hashEstado("SP"),
    );
  });
});

describe("sortearDueloEstadosRegiao / botaoSortearDueloEstadosRegiao", () => {
  const sul = REGIOES.find((r) => r.slug === "sul")!.ufs;

  it("null / botão oculto com 0 ou 1 estado", () => {
    expect(sortearDueloEstadosRegiao([])).toBeNull();
    expect(sortearDueloEstadosRegiao(["SP"])).toBeNull();
    expect(botaoSortearDueloEstadosRegiao([])).toBe("");
    expect(botaoSortearDueloEstadosRegiao(["SP"])).toBe("");
    expect(temEstadosParaDueloRegiao(0)).toBe(false);
    expect(temEstadosParaDueloRegiao(1)).toBe(false);
    expect(temEstadosParaDueloRegiao(2)).toBe(true);
    // Duplicatas não contam como 2 elegíveis.
    expect(sortearDueloEstadosRegiao(["SP", "sp"])).toBeNull();
    expect(botaoSortearDueloEstadosRegiao(["SP", "sp"])).toBe("");
  });

  it("2 UFs sempre distintas e rota válida de #/comparar/estados", () => {
    const ufs = ["SP", "RJ", "MG"];
    const hash = sortearDueloEstadosRegiao(ufs, () => 0);
    expect(hash).toBe(hashCompararEstados(["SP", "RJ"]));
    expect(hash).toMatch(/^#\/comparar\/estados\?itens=[A-Z]{2},[A-Z]{2}$/);
    expect(lerRota(hash!)).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "estados",
      itens: ["SP", "RJ"],
    });

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloEstadosRegiao(ufs)!;
      expect(h.startsWith("#/comparar/estados?itens=")).toBe(true);
      const par = h.split("itens=")[1]!.split(",");
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
      expect(ufs).toContain(par[0]!);
      expect(ufs).toContain(par[1]!);
      expect(h).toBe(hashCompararEstados(par));
    }

    expect(sortearDueloEstadosRegiao(ufs, () => 0.9999)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosRegiao(ufs, () => 1)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosRegiao(ufs, () => -0.5)).toBe(
      hashCompararEstados(["SP", "RJ"]),
    );
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloEstadosRegiao(ufs, () => seq[k++] ?? 0)).toBe(
      hashCompararEstados(["MG", "SP"]),
    );
  });

  it("respeita as UFs da região atual (ex.: Sul)", () => {
    const set = new Set(sul);
    for (let n = 0; n < 30; n++) {
      const h = sortearDueloEstadosRegiao(sul)!;
      const par = h.split("itens=")[1]!.split(",");
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
      expect(set.has(par[0]!)).toBe(true);
      expect(set.has(par[1]!)).toBe(true);
      expect(set.has("SP")).toBe(false);
    }
  });

  it("botão HTML com classe, data-lug-est-duelo e data-sortear-duelo", () => {
    const html = botaoSortearDueloEstadosRegiao(["SP", "RJ"]);
    expect(html).toContain('class="copiar-link rp-ux-controle"');
    expect(html).toContain("data-lug-est-duelo");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Sortear duelo entre dois estados"');
    expect(html).toContain(
      'title="Sortear dois estados distintos desta região para comparar"',
    );
  });

  it("página liga o clique em #/regiao e não em #/estado", () => {
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoEstadoAleatorioRegiao");
    expect(pagina).toContain("botaoSortearDueloEstadosRegiao");
    expect(pagina).toContain("sortearEstadoRegiao");
    expect(pagina).toContain("sortearDueloEstadosRegiao");
    expect(pagina).toContain('"[data-lug-est-aleatorio]"');
    expect(pagina).toContain('"[data-lug-est-duelo]"');
    expect(pagina).toContain("sortearEstadoRegiao(lugar.ufs)");
    expect(pagina).toContain("sortearDueloEstadosRegiao(lugar.ufs)");
    expect(pagina).toContain("window.location.hash = hash");

    // Botões secundários entram via helper recolhido em secaoEstadosRegiao.
    const idxHelper = pagina.indexOf(
      "function htmlAtalhosSecundariosEstadosRegiao",
    );
    const idxSecao = pagina.indexOf("function secaoEstadosRegiao");
    const idxAleatorio = pagina.indexOf(
      "botaoEstadoAleatorioRegiao(ufs)",
      idxHelper,
    );
    const idxDuelo = pagina.indexOf(
      "botaoSortearDueloEstadosRegiao(ufs)",
      idxHelper,
    );
    expect(idxHelper).toBeGreaterThan(-1);
    expect(idxSecao).toBeGreaterThan(idxHelper);
    expect(idxAleatorio).toBeGreaterThan(idxHelper);
    expect(idxDuelo).toBeGreaterThan(idxAleatorio);
    expect(pagina).toContain(
      "htmlAtalhosSecundariosEstadosRegiao(c.lugar.ufs)",
    );
    expect(pagina).toContain("Mais atalhos");

    // secaoEstadosRegiao só é chamada quando lugar.tipo === "regiao".
    expect(pagina).toContain('if (lugar.tipo === "regiao")');
    expect(pagina).toContain('estados = secaoEstadosRegiao(c, null, "total")');
    // Página de estado monta "Outros estados" / frota parecida, não a seção.
    const idxMun = pagina.indexOf("function secaoMunicipios");
    const trechoEstado = pagina.slice(
      idxMun,
      pagina.indexOf("function linhasEstadosDoLugar"),
    );
    expect(trechoEstado).toContain("secaoOutrosEstadosDaRegiao");
    expect(trechoEstado).toContain("secaoEstadosFrotaParecida");
    expect(trechoEstado).not.toContain(
      "htmlAtalhosSecundariosEstadosRegiao(c.lugar.ufs)",
    );
  });

  it("markup dos controles da região inclui os botões; estado (≥1 UF) não", () => {
    // Simula a barra .lug-estados-controles de #/regiao/<slug>.
    const controlesRegiao =
      botaoEstadoAleatorioRegiao(sul) + botaoSortearDueloEstadosRegiao(sul);
    expect(controlesRegiao).toContain("data-lug-est-aleatorio");
    expect(controlesRegiao).toContain("data-lug-est-duelo");
    expect(controlesRegiao).toContain("Estado aleatório");
    expect(controlesRegiao).toContain("Sortear duelo");

    // #/estado/<uf> não monta secaoEstadosRegiao — sem esses data-attrs.
    const controlesEstado =
      botaoEstadoAleatorioRegiao([]) + botaoSortearDueloEstadosRegiao([]);
    expect(controlesEstado).toBe("");
    expect(controlesEstado).not.toContain("data-lug-est-aleatorio");
    expect(controlesEstado).not.toContain("data-lug-est-duelo");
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

const linhasCsv = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

const baseTiposLugar = (): LinhaTipo[] => [
  {
    coluna: "AUTOMOVEL",
    rotulo: "Automóvel",
    qtd: 300,
    pct: 60,
    pctBr: 50,
  },
  {
    coluna: "MOTOCICLETA",
    rotulo: "Motocicleta",
    qtd: 150,
    pct: 30,
    pctBr: 40,
  },
  {
    coluna: "CAMINHAO",
    rotulo: "Caminhão",
    qtd: 50,
    pct: 10,
    pctBr: 10,
  },
];

const nomesTipos = (linhas: readonly LinhaTipo[]) =>
  linhas.map((l) => l.rotulo);

describe("ordenarLinhasTiposLugar", () => {
  it("quantidade desc (padrão) e asc", () => {
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "qtd",
          crescente: false,
        }),
      ),
    ).toEqual(["Automóvel", "Motocicleta", "Caminhão"]);
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "qtd",
          crescente: true,
        }),
      ),
    ).toEqual(["Caminhão", "Motocicleta", "Automóvel"]);
  });

  it("% da frota desc e asc", () => {
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "pct",
          crescente: false,
        }),
      ),
    ).toEqual(["Automóvel", "Motocicleta", "Caminhão"]);
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "pct",
          crescente: true,
        }),
      ),
    ).toEqual(["Caminhão", "Motocicleta", "Automóvel"]);
  });

  it("% no Brasil desc e asc", () => {
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "pctBr",
          crescente: false,
        }),
      ),
    ).toEqual(["Automóvel", "Motocicleta", "Caminhão"]);
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "pctBr",
          crescente: true,
        }),
      ),
    ).toEqual(["Caminhão", "Motocicleta", "Automóvel"]);
  });

  it("vs. Brasil desc e asc (Automóvel 1,2×; Caminhão 1×; Motocicleta 0,75×)", () => {
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "vsBr",
          crescente: false,
        }),
      ),
    ).toEqual(["Automóvel", "Caminhão", "Motocicleta"]);
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "vsBr",
          crescente: true,
        }),
      ),
    ).toEqual(["Motocicleta", "Caminhão", "Automóvel"]);
  });

  it("Tipo A–Z e Z–A", () => {
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "tipo",
          crescente: true,
        }),
      ),
    ).toEqual(["Automóvel", "Caminhão", "Motocicleta"]);
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(baseTiposLugar(), {
          coluna: "tipo",
          crescente: false,
        }),
      ),
    ).toEqual(["Motocicleta", "Caminhão", "Automóvel"]);
  });

  it("desempate determinístico por rótulo A–Z (empate em qtd)", () => {
    const empate: LinhaTipo[] = [
      { coluna: "B", rotulo: "Beta", qtd: 10, pct: 50, pctBr: 50 },
      { coluna: "A", rotulo: "Alfa", qtd: 10, pct: 50, pctBr: 50 },
      { coluna: "C", rotulo: "Gama", qtd: 10, pct: 50, pctBr: 50 },
    ];
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(empate, {
          coluna: "qtd",
          crescente: false,
        }),
      ),
    ).toEqual(["Alfa", "Beta", "Gama"]);
  });

  it("nulls de pct / pctBr / vsBr ficam no fim em qualquer direção", () => {
    const comNull: LinhaTipo[] = [
      { coluna: "A", rotulo: "Com", qtd: 1, pct: 10, pctBr: 5 },
      { coluna: "B", rotulo: "Sem", qtd: 2, pct: null, pctBr: null },
      { coluna: "C", rotulo: "Meio", qtd: 3, pct: 20, pctBr: 8 },
    ];
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(comNull, {
          coluna: "pct",
          crescente: false,
        }),
      ),
    ).toEqual(["Meio", "Com", "Sem"]);
    expect(
      nomesTipos(
        ordenarLinhasTiposLugar(comNull, {
          coluna: "vsBr",
          crescente: true,
        }),
      ),
    ).toEqual(["Com", "Meio", "Sem"]);
  });

  it("não altera a lista original", () => {
    const lista = baseTiposLugar();
    const copia = lista.map((l) => l.coluna);
    ordenarLinhasTiposLugar(lista, { coluna: "tipo", crescente: true });
    expect(lista.map((l) => l.coluna)).toEqual(copia);
  });
});

describe("proximaOrdemTiposLugar", () => {
  it("1º clique numérico: desc; novo clique inverte", () => {
    const a = proximaOrdemTiposLugar(ORDEM_PADRAO_TIPOS_LUGAR, "pct");
    expect(a).toEqual({ coluna: "pct", crescente: false });
    expect(proximaOrdemTiposLugar(a, "pct")).toEqual({
      coluna: "pct",
      crescente: true,
    });
  });

  it("1º clique em Tipo: A–Z; novo clique inverte", () => {
    const a = proximaOrdemTiposLugar(ORDEM_PADRAO_TIPOS_LUGAR, "tipo");
    expect(a).toEqual({ coluna: "tipo", crescente: true });
    expect(proximaOrdemTiposLugar(a, "tipo")).toEqual({
      coluna: "tipo",
      crescente: false,
    });
  });

  it("trocar de coluna reinicia a direção padrão", () => {
    const tipoAsc = { coluna: "tipo" as const, crescente: true };
    expect(proximaOrdemTiposLugar(tipoAsc, "qtd")).toEqual({
      coluna: "qtd",
      crescente: false,
    });
  });
});

describe("ehColunaOrdemTiposLugar / direcaoInicialOrdemTiposLugar / razaoVsBrasilTipo", () => {
  it("reconhece colunas válidas", () => {
    expect(ehColunaOrdemTiposLugar("qtd")).toBe(true);
    expect(ehColunaOrdemTiposLugar("tipo")).toBe(true);
    expect(ehColunaOrdemTiposLugar("vsBr")).toBe(true);
    expect(ehColunaOrdemTiposLugar("xyz")).toBe(false);
  });

  it("direção inicial: numérico desc, tipo asc", () => {
    expect(direcaoInicialOrdemTiposLugar("qtd")).toBe(false);
    expect(direcaoInicialOrdemTiposLugar("pct")).toBe(false);
    expect(direcaoInicialOrdemTiposLugar("pctBr")).toBe(false);
    expect(direcaoInicialOrdemTiposLugar("vsBr")).toBe(false);
    expect(direcaoInicialOrdemTiposLugar("tipo")).toBe(true);
  });

  it("razão vs. Brasil", () => {
    expect(
      razaoVsBrasilTipo({
        coluna: "A",
        rotulo: "A",
        qtd: 1,
        pct: 60,
        pctBr: 50,
      }),
    ).toBeCloseTo(1.2);
    expect(
      razaoVsBrasilTipo({
        coluna: "B",
        rotulo: "B",
        qtd: 1,
        pct: 10,
        pctBr: null,
      }),
    ).toBeNull();
    expect(
      razaoVsBrasilTipo({
        coluna: "C",
        rotulo: "C",
        qtd: 1,
        pct: 10,
        pctBr: 0,
      }),
    ).toBeNull();
  });
});

describe("csvTiposLugar / nomeArquivoCsvTiposLugar", () => {
  it("cabeçalho, ordem padrão, valores e nomes de arquivo", () => {
    const linhas = ordenarLinhasTiposLugar(
      baseTiposLugar(),
      ORDEM_PADRAO_TIPOS_LUGAR,
    );
    const csv = csvTiposLugar(linhas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasCsv(csv);
    expect(l[0]).toBe("Tipo;Quantidade;% da frota;% no Brasil;vs. Brasil");
    expect(l[1]).toBe("Automóvel;300;60,0;50,0;1,20");
    expect(l[2]).toBe("Motocicleta;150;30,0;40,0;0,75");
    expect(l[3]).toBe("Caminhão;50;10,0;10,0;1,00");
    expect(nomeArquivoCsvTiposLugar({ tipo: "estado", chave: "SP" })).toBe(
      "quantos-carros-sp-tipos.csv",
    );
    expect(nomeArquivoCsvTiposLugar({ tipo: "regiao", chave: "sudeste" })).toBe(
      "quantos-carros-regiao-sudeste-tipos.csv",
    );
  });

  it("CSV respeita a ordem ativa (Tipo A–Z)", () => {
    const linhas = ordenarLinhasTiposLugar(baseTiposLugar(), {
      coluna: "tipo",
      crescente: true,
    });
    const l = linhasCsv(csvTiposLugar(linhas));
    expect(l.slice(1)).toEqual([
      "Automóvel;300;60,0;50,0;1,20",
      "Caminhão;50;10,0;10,0;1,00",
      "Motocicleta;150;30,0;40,0;0,75",
    ]);
  });

  it("escapa células com aspas e ponto e vírgula", () => {
    const csv = csvTiposLugar([
      {
        coluna: "X",
        rotulo: 'Tipo "especial";raro',
        qtd: 10,
        pct: 12.5,
        pctBr: null,
      },
    ]);
    expect(linhasCsv(csv)[1]).toBe('"Tipo ""especial"";raro";10;12,5;;');
  });
});

describe("ordenarMmLugar / proximaOrdemMmLugar", () => {
  const linhas: LinhaMmLugar[] = [
    { id: 2, nome: "Volkswagen", qtd: 100, pct: 50, vsBr: 1.2 },
    { id: 1, nome: "Fiat", qtd: 80, pct: 40, vsBr: 0.8 },
    { id: 0, nome: "Chevrolet", qtd: 100, pct: 50, vsBr: 1.2 },
    { id: 3, nome: "Sem pct", qtd: 10, pct: null, vsBr: null },
  ];
  const ids = (ordem: Parameters<typeof ordenarMmLugar>[1]) =>
    ordenarMmLugar(linhas, ordem).map((l) => l.id);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemMmLugar("qtd")).toBe(true);
    expect(ehColunaOrdemMmLugar("pct")).toBe(true);
    expect(ehColunaOrdemMmLugar("vsBr")).toBe(true);
    expect(ehColunaOrdemMmLugar("nome")).toBe(true);
    expect(ehColunaOrdemMmLugar("total")).toBe(false);
    expect(direcaoPadraoColunaMmLugar("nome")).toBe("asc");
    expect(direcaoPadraoColunaMmLugar("qtd")).toBe("desc");
    expect(direcaoPadraoColunaMmLugar("pct")).toBe("desc");
    expect(direcaoPadraoColunaMmLugar("vsBr")).toBe("desc");
    expect(ORDEM_MM_LUGAR_PADRAO).toEqual({ coluna: "qtd", direcao: "desc" });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemMmLugar(ORDEM_MM_LUGAR_PADRAO, "pct");
    expect(a).toEqual({ coluna: "pct", direcao: "desc" });
    expect(proximaOrdemMmLugar(a, "pct")).toEqual({
      coluna: "pct",
      direcao: "asc",
    });
    expect(proximaOrdemMmLugar(a, "nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    const n = proximaOrdemMmLugar(ORDEM_MM_LUGAR_PADRAO, "nome");
    expect(n).toEqual({ coluna: "nome", direcao: "asc" });
    expect(proximaOrdemMmLugar(n, "nome")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
    const v = proximaOrdemMmLugar(ORDEM_MM_LUGAR_PADRAO, "vsBr");
    expect(v).toEqual({ coluna: "vsBr", direcao: "desc" });
    expect(proximaOrdemMmLugar(v, "vsBr")).toEqual({
      coluna: "vsBr",
      direcao: "asc",
    });
  });

  it("qtd desc/asc com desempate por id", () => {
    // Chevrolet (0) e Volkswagen (2) empatam em 100 → id menor primeiro
    expect(ids({ coluna: "qtd", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "qtd", direcao: "asc" })).toEqual([3, 1, 0, 2]);
  });

  it("pct desc/asc; nulls no fim", () => {
    expect(ids({ coluna: "pct", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "pct", direcao: "asc" })).toEqual([1, 0, 2, 3]);
  });

  it("vsBr desc/asc; nulls no fim", () => {
    expect(ids({ coluna: "vsBr", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "vsBr", direcao: "asc" })).toEqual([1, 0, 2, 3]);
  });

  it("nome A–Z / Z–A; empate por qtd desc e id", () => {
    expect(ids({ coluna: "nome", direcao: "asc" })).toEqual([0, 1, 3, 2]);
    expect(ids({ coluna: "nome", direcao: "desc" })).toEqual([2, 3, 1, 0]);
    const empate: LinhaMmLugar[] = [
      { id: 2, nome: "X", qtd: 1, pct: 0, vsBr: 0 },
      { id: 1, nome: "X", qtd: 9, pct: 0, vsBr: 0 },
    ];
    expect(
      ordenarMmLugar(empate, { coluna: "nome", direcao: "asc" }).map(
        (l) => l.id,
      ),
    ).toEqual([1, 2]);
  });

  it("não muta a lista original", () => {
    const orig = linhas.map((l) => l.id);
    ordenarMmLugar(linhas, { coluna: "nome", direcao: "asc" });
    expect(linhas.map((l) => l.id)).toEqual(orig);
  });
});

describe("csvMmLugar / nomeArquivoCsvMmLugar / topsMmLugar", () => {
  it("CSV de marcas e modelos; nomes de arquivo com slug e com-modelo", () => {
    const csvM = csvMmLugar("marca", [
      { nome: "Fiat", qtd: 80, pct: 40, vsBr: 1.25 },
    ]);
    expect(csvM.startsWith(BOM_UTF8)).toBe(true);
    expect(linhasCsv(csvM)[0]).toBe("Marca;Quantidade;% da frota;vs. Brasil");
    expect(linhasCsv(csvM)[1]).toBe("Fiat;80;40,0;1,25");
    const csvMo = csvMmLugar("modelo", [
      { nome: "Fiat Uno", qtd: 8, pct: 61.5, vsBr: 2 },
    ]);
    expect(linhasCsv(csvMo)[0]).toBe("Modelo;Quantidade;% da frota;vs. Brasil");
    expect(linhasCsv(csvMo)[1]).toBe("Fiat Uno;8;61,5;2,00");
    expect(
      nomeArquivoCsvMmLugar({ tipo: "estado", chave: "SP" }, "marca"),
    ).toBe("quantos-carros-sp-marcas.csv");
    expect(
      nomeArquivoCsvMmLugar({ tipo: "estado", chave: "SP" }, "modelo", {
        comModelo: true,
      }),
    ).toBe("quantos-carros-sp-modelos-com-modelo.csv");
    expect(
      nomeArquivoCsvMmLugar({ tipo: "regiao", chave: "sudeste" }, "marca"),
    ).toBe("quantos-carros-regiao-sudeste-marcas.csv");
    expect(
      nomeArquivoCsvMmLugar({ tipo: "regiao", chave: "sudeste" }, "modelo", {
        comModelo: true,
      }),
    ).toBe("quantos-carros-regiao-sudeste-modelos-com-modelo.csv");
  });

  it("marcas e modelos: CSV acompanha a ordem ativa (nome A–Z)", () => {
    const linhas: LinhaMmLugar[] = [
      { id: 2, nome: "Volkswagen", qtd: 100, pct: 50, vsBr: 1 },
      { id: 1, nome: "Fiat", qtd: 80, pct: 40, vsBr: 0.8 },
      { id: 0, nome: "Chevrolet", qtd: 20, pct: 10, vsBr: 0.5 },
    ];
    const ordenadas = ordenarMmLugar(linhas, {
      coluna: "nome",
      direcao: "asc",
    });
    const l = linhasCsv(csvMmLugar("marca", ordenadas));
    expect(l[1]).toBe("Chevrolet;20;10,0;0,50");
    expect(l[2]).toBe("Fiat;80;40,0;0,80");
    expect(l[3]).toBe("Volkswagen;100;50,0;1,00");
  });

  it("topsMmLugar + comModelo: CSV na ordem ativa sem Sem modelo informado", () => {
    const indice = {
      marcas: [
        {
          id: 0,
          nome: "Fiat",
          slug: "fiat",
          grupo: "veiculo" as const,
          total: 20,
          arquivo: -1,
        },
      ],
      modelos: [
        {
          id: 0,
          marca: 0,
          nome: "Uno",
          slug: "uno",
          grupo: "veiculo" as const,
          total: 8,
        },
        {
          id: 1,
          marca: 0,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "veiculo" as const,
          total: 100,
        },
        {
          id: 2,
          marca: 0,
          nome: "Palio",
          slug: "palio",
          grupo: "veiculo" as const,
          total: 5,
        },
      ],
    };
    const somados = [
      { modelo: 0, qtd: 8 },
      { modelo: 1, qtd: 100 },
      { modelo: 2, qtd: 5 },
    ];
    const semFiltro = topsMmLugar(indice, somados);
    expect(semFiltro.modelos.map((m) => m.id)).toEqual([1, 0, 2]);
    expect(semFiltro.totalModelos).toBe(113);
    expect(semFiltro.marcas.map((m) => m.id)).toEqual([0]);
    expect(semFiltro.totalMarcas).toBe(113);

    const comModelo = topsMmLugar(indice, somados, { comModelo: true });
    expect(comModelo.modelos.map((m) => m.id)).toEqual([0, 2]);
    expect(comModelo.totalModelos).toBe(13);
    expect(comModelo.marcas.map((m) => m.id)).toEqual([0]);
    expect(comModelo.totalMarcas).toBe(113);

    const totalBr = 1000;
    const base = linhasMmLugar(
      indice,
      "modelo",
      comModelo.modelos,
      comModelo.totalModelos,
      totalBr,
    );
    const ordenadas = ordenarMmLugar(base, {
      coluna: "nome",
      direcao: "asc",
    });
    expect(ordenadas.map((l) => l.nome)).toEqual(["Fiat Palio", "Fiat Uno"]);
    const l = linhasCsv(csvMmLugar("modelo", ordenadas));
    expect(l[1]).toBe("Fiat Palio;5;38,5;76,92");
    expect(l[2]).toBe("Fiat Uno;8;61,5;76,92");
  });
});

// Frota total real (public/data), base das porcentagens de Restrições.
const municipiosReais = JSON.parse(
  readFileSync(
    new URL("../public/data/municipios.json", import.meta.url),
    "utf8",
  ),
) as Dados["municipios"];
const frotaReal = JSON.parse(
  readFileSync(
    new URL("../public/data/frota/2026-10.json", import.meta.url),
    "utf8",
  ),
) as Dados["frota"];
const dadosReais = {
  municipios: municipiosReais,
  frota: frotaReal,
} as Pick<Dados, "frota" | "municipios">;
function frotaDe(lugar: Lugar): { local: number; br: number } {
  return {
    local: agregarLugar(dadosReais, lugar.ufs).total,
    br: agregarLugar(dadosReais, null).total,
  };
}

describe("Perfil da frota: tabela Eixos (#/estado e #/regiao)", () => {
  const meta = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/meta.json", import.meta.url),
      "utf8",
    ),
  ) as MetaDim;
  const nac = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/nacional.json", import.meta.url),
      "utf8",
    ),
  ) as NacionalDim;
  const br = decodificarDimensoes(meta, nac.brasil);
  const lugares: {
    nome: string;
    lugar: Lugar;
    bruto: (typeof nac.ufs)[string];
    coluna: string;
  }[] = [
    {
      nome: "estado SP",
      lugar: lugarEstado("SP", { SP: "São Paulo" }),
      bruto: nac.ufs.SP!,
      coluna: "Estado",
    },
    {
      nome: "região Sudeste",
      lugar: lugarRegiao(regiaoPorSlug("sudeste")!),
      bruto: nac.regioes.Sudeste!,
      coluna: "Região",
    },
  ];
  // Mesma formatação das tabelas do perfil (pct com 1 casa, 2 casas abaixo de 1%).
  const pctTxt = (v: number) => pct(v, 100);

  for (const { nome, lugar, bruto, coluna } of lugares) {
    describe(nome, () => {
      const local = decodificarDimensoes(meta, bruto);
      const html = secaoPerfil(lugar, meta, local, br, frotaDe(lugar));
      const titulos = [...html.matchAll(/<h4>([^<]+)<\/h4>/g)].map((m) => m[1]);
      const blocoEixos =
        html.split("<h4>Eixos</h4>")[1]?.split("</table>")[0] ?? "";
      const linhasEixos = blocoEixos
        .split("<tr>")
        .slice(2)
        .map((tr) => {
          const celulas = [
            ...tr.matchAll(/<(?:th|td)\b[^>]*>(.*?)<\/(?:th|td)>/g),
          ];
          return [
            celulas[0]?.[1],
            celulas[1]?.[1],
            celulas[2]?.[1],
            celulas[3]?.[1],
          ];
        });

      it("mostra Combustível, Cor, Idade, Potência, Espécie, Eixos e Restrições, nessa ordem", () => {
        expect(titulos).toEqual([
          "Combustível",
          "Cor",
          "Idade (ano de fabricação)",
          "Potência",
          "Espécie",
          "Eixos",
          "Restrições",
        ]);
      });

      it("ancora o sub-bloco de Cores com id=lug-cores e scroll-margin", () => {
        expect(html).toContain('id="lug-cores"');
        expect(html).toMatch(
          /id="lug-cores"[^>]*class="subsecao mun-secao-alvo"/,
        );
        expect(html.indexOf('id="lug-cores"')).toBeGreaterThan(
          html.indexOf('id="lug-cor-combustivel"'),
        );
        expect(html.indexOf("<h4>Cor</h4>")).toBeGreaterThan(
          html.indexOf('id="lug-cores"'),
        );
      });

      it("Eixos na ordem das categorias, com os valores reais e a comparação com o Brasil", () => {
        const cats = meta.dimensoes.eixos?.categorias ?? [];
        const vals = local!.categorias.eixos!;
        const valsBr = br!.categorias.eixos!;
        const total = [...vals.values()].reduce((a, b) => a + b, 0);
        const totalBr = [...valsBr.values()].reduce((a, b) => a + b, 0);
        const esperadas = cats
          .filter((c) => (vals.get(c.slug) ?? 0) > 0)
          .map((c) => c.rotulo);
        expect(esperadas.length).toBeGreaterThan(1);
        expect(linhasEixos.map((l) => l[0])).toEqual(esperadas);
        expect(linhasEixos[0]?.[0]).toBe("Não informado");
        expect(blocoEixos).toContain(
          '<th scope="col" class="num">' + coluna + "</th>",
        );
        for (const [rotulo, pLocal, pBr, qtd] of linhasEixos) {
          const slug = cats.find((c) => c.rotulo === rotulo)!.slug;
          expect(qtd).toBe(formatarInteiro(vals.get(slug) ?? 0));
          expect(pLocal).toBe(pctTxt(((vals.get(slug) ?? 0) / total) * 100));
          expect(pBr).toBe(pctTxt(((valsBr.get(slug) ?? 0) / totalBr) * 100));
        }
        const dois = linhasEixos.find((l) => l[0] === "2 eixos");
        expect(dois?.[3]).toBe(formatarInteiro(vals.get("2") ?? 0));
      });

      it("layout: Espécie | Eixos numa linha .pagina-colunas depois da Idade e antes de Restrições e da legenda", () => {
        const idade = html.indexOf("<h4>Idade (ano de fabricação)</h4>");
        const especie = html.indexOf("<h4>Espécie</h4>");
        const eixos = html.indexOf("<h4>Eixos</h4>");
        const restr = html.indexOf("<h4>Restrições</h4>");
        const legenda = html.indexOf("lug-legenda-barras");
        expect(idade).toBeGreaterThan(-1);
        expect(especie).toBeGreaterThan(idade);
        expect(eixos).toBeGreaterThan(especie);
        expect(restr).toBeGreaterThan(eixos);
        expect(legenda).toBeGreaterThan(restr);
        expect(html.slice(idade, especie)).toContain(
          '<div class="pagina-colunas">',
        );
        expect(html.slice(especie, eixos)).not.toContain(
          '<div class="pagina-colunas">',
        );
        expect(html.slice(eixos, restr)).toContain(
          '</div><div class="pagina-colunas">',
        );
        expect(html.slice(restr, legenda)).not.toContain(
          '<div class="pagina-colunas">',
        );
      });

      it("sem dados de perfil: mensagem e nenhuma tabela", () => {
        const vazio = secaoPerfil(lugar, meta, null, br, frotaDe(lugar));
        expect(vazio).toContain("Sem dados de perfil para este lugar.");
        expect(vazio).not.toContain("<h4>Eixos</h4>");
      });
    });
  }

  it("oculta categorias de eixos zeradas, mantendo a ordem original", () => {
    const sp = decodificarDimensoes(meta, nac.ufs.SP!)!;
    const eixos = new Map(sp.categorias.eixos!);
    eixos.set("3", 0);
    const local = {
      ...sp,
      categorias: { ...sp.categorias, eixos },
    };
    const html = secaoPerfil(
      lugares[0]!.lugar,
      meta,
      local,
      br,
      frotaDe(lugares[0]!.lugar),
    );
    const bloco = html.split("<h4>Eixos</h4>")[1]?.split("</table>")[0] ?? "";
    expect(bloco).not.toContain("3 eixos");
    expect(bloco.indexOf("2 eixos")).toBeLessThan(bloco.indexOf("4 eixos"));
  });

  it("CSV do perfil (#/estado e #/regiao) cobre as 6 dimensões da SENATRAN e a idade, com Eixos", () => {
    const dims = new Set(linhasPerfilFrotaCsv(meta, br).map((l) => l.dimensao));
    expect([...dims]).toEqual([
      "Combustível",
      "Cor",
      "Idade",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });
});

describe("Perfil da frota: tabela Potência (#/estado e #/regiao)", () => {
  const meta = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/meta.json", import.meta.url),
      "utf8",
    ),
  ) as MetaDim;
  const nac = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/nacional.json", import.meta.url),
      "utf8",
    ),
  ) as NacionalDim;
  const br = decodificarDimensoes(meta, nac.brasil);
  const lugares: {
    nome: string;
    lugar: Lugar;
    bruto: (typeof nac.ufs)[string];
    coluna: string;
  }[] = [
    {
      nome: "estado SP",
      lugar: lugarEstado("SP", { SP: "São Paulo" }),
      bruto: nac.ufs.SP!,
      coluna: "Estado",
    },
    {
      nome: "região Sudeste",
      lugar: lugarRegiao(regiaoPorSlug("sudeste")!),
      bruto: nac.regioes.Sudeste!,
      coluna: "Região",
    },
  ];
  // Mesma formatação das tabelas do perfil (pct com 1 casa, 2 casas abaixo de 1%).
  const pctTxt = (v: number) => pct(v, 100);
  const NOTA_CV =
    "Potência em cv. A cilindrada não está nos dados abertos usados aqui.";
  const blocoPotencia = (html: string) =>
    html.split("<h4>Potência</h4>")[1]?.split("</table>")[0] ?? "";
  const linhasDe = (bloco: string) =>
    bloco
      .split("<tr>")
      .slice(2)
      .map((tr) => {
        const celulas = [
          ...tr.matchAll(/<(?:th|td)\b[^>]*>(.*?)<\/(?:th|td)>/g),
        ];
        return [
          celulas[0]?.[1],
          celulas[1]?.[1],
          celulas[2]?.[1],
          celulas[3]?.[1],
        ];
      });

  for (const { nome, lugar, bruto, coluna } of lugares) {
    describe(nome, () => {
      const local = decodificarDimensoes(meta, bruto);
      const html = secaoPerfil(lugar, meta, local, br, frotaDe(lugar));
      const titulos = [...html.matchAll(/<h4>([^<]+)<\/h4>/g)].map((m) => m[1]);
      const bloco = blocoPotencia(html);
      const linhas = linhasDe(bloco);

      it("mostra Combustível, Cor, Idade, Potência, Espécie, Eixos e Restrições, nessa ordem", () => {
        expect(titulos).toEqual([
          "Combustível",
          "Cor",
          "Idade (ano de fabricação)",
          "Potência",
          "Espécie",
          "Eixos",
          "Restrições",
        ]);
      });

      it("Potência na ordem das categorias, com os valores reais e a comparação com o Brasil", () => {
        const cats = meta.dimensoes.potencia?.categorias ?? [];
        const vals = local!.categorias.potencia!;
        const valsBr = br!.categorias.potencia!;
        const total = [...vals.values()].reduce((a, b) => a + b, 0);
        const totalBr = [...valsBr.values()].reduce((a, b) => a + b, 0);
        const esperadas = cats
          .filter((c) => (vals.get(c.slug) ?? 0) > 0)
          .map((c) => c.rotulo);
        expect(esperadas.length).toBe(cats.length);
        expect(linhas.map((l) => l[0])).toEqual(esperadas);
        expect(linhas[0]?.[0]).toBe("Não informada");
        expect(linhas.at(-1)?.[0]).toBe("Acima de 500 cv");
        expect(bloco).toContain(
          '<th scope="col" class="num">' + coluna + "</th>",
        );
        expect(bloco).toContain('<th scope="col" class="num">Brasil</th>');
        for (const [rotulo, pLocal, pBr, qtd] of linhas) {
          const slug = cats.find((c) => c.rotulo === rotulo)!.slug;
          expect(qtd).toBe(formatarInteiro(vals.get(slug) ?? 0));
          expect(pLocal).toBe(pctTxt(((vals.get(slug) ?? 0) / total) * 100));
          expect(pBr).toBe(pctTxt(((valsBr.get(slug) ?? 0) / totalBr) * 100));
        }
        // Barras duplas: uma para o lugar e outra para o Brasil em cada linha.
        const barras = bloco.split("<tr>").slice(2);
        for (const tr of barras)
          expect(tr.split("lug-barra lug-barra-br").length).toBe(2);
      });

      it("nota de cv igual à de #/brasil, logo depois da tabela Potência", () => {
        const depois = html.split("<h4>Potência</h4>")[1] ?? "";
        const nota = depois.indexOf('<p class="nota">' + NOTA_CV + "</p>");
        expect(nota).toBeGreaterThan(depois.indexOf("</table>"));
        expect(nota).toBeLessThan(depois.indexOf("<h4>Eixos</h4>"));
      });

      it("layout: Idade | Potência numa linha .pagina-colunas e Espécie | Eixos na linha seguinte", () => {
        const idade = html.indexOf("<h4>Idade (ano de fabricação)</h4>");
        const pot = html.indexOf("<h4>Potência</h4>");
        const eixos = html.indexOf("<h4>Eixos</h4>");
        const legenda = html.indexOf("<h4>Restrições</h4>");
        const abre = html.lastIndexOf('<div class="pagina-colunas">', idade);
        const secundarias = html.indexOf('class="dim-frota-secundarias"');
        expect(abre).toBeGreaterThan(html.indexOf("<h4>Cor</h4>"));
        expect(pot).toBeGreaterThan(idade);
        expect(secundarias).toBeGreaterThan(pot);
        expect(eixos).toBeGreaterThan(secundarias);
        expect(legenda).toBeGreaterThan(eixos);
        expect(html.slice(idade, pot)).not.toContain(
          '<div class="pagina-colunas">',
        );
        expect(html.slice(pot, eixos)).toContain("dim-frota-secundarias");
        expect(html.slice(pot, eixos)).toContain(
          '<div class="pagina-colunas">',
        );
        expect(html.slice(pot, eixos)).toContain("<h4>Espécie</h4>");
        expect(html.slice(eixos, legenda)).toContain(
          '</div><div class="pagina-colunas">',
        );
      });

      it("sem dados de perfil: mensagem e nenhuma tabela", () => {
        const vazio = secaoPerfil(lugar, meta, null, br, frotaDe(lugar));
        expect(vazio).toContain("Sem dados de perfil para este lugar.");
        expect(vazio).not.toContain("<h4>Potência</h4>");
      });
    });
  }

  it("oculta categorias de potência zeradas, mantendo a ordem original", () => {
    const sp = decodificarDimensoes(meta, nac.ufs.SP!)!;
    const potencia = new Map(sp.categorias.potencia!);
    potencia.set("21-50", 0);
    const local = {
      ...sp,
      categorias: { ...sp.categorias, potencia },
    };
    const html = secaoPerfil(
      lugares[0]!.lugar,
      meta,
      local,
      br,
      frotaDe(lugares[0]!.lugar),
    );
    const linhas = linhasDe(blocoPotencia(html));
    const rotulos = linhas.map((l) => l[0]);
    expect(rotulos).not.toContain("21 a 50 cv");
    expect(rotulos).toEqual([
      "Não informada",
      "Até 20 cv",
      "51 a 75 cv",
      "76 a 100 cv",
      "101 a 125 cv",
      "126 a 150 cv",
      "151 a 200 cv",
      "201 a 300 cv",
      "301 a 500 cv",
      "Acima de 500 cv",
    ]);
    // Percentuais recalculados sobre o total sem a categoria zerada.
    const total = [...potencia.values()].reduce((a, b) => a + b, 0);
    expect(linhas[1]?.[1]).toBe(
      pctTxt(((potencia.get("ate-20") ?? 0) / total) * 100),
    );
  });

  it("CSV do perfil (#/estado e #/regiao) cobre as 6 dimensões da SENATRAN e a idade, com Potência", () => {
    const dims = new Set(linhasPerfilFrotaCsv(meta, br).map((l) => l.dimensao));
    expect([...dims]).toEqual([
      "Combustível",
      "Cor",
      "Idade",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });
});

describe("Perfil da frota: tabelas Espécie e Restrições (#/estado e #/regiao)", () => {
  const meta = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/meta.json", import.meta.url),
      "utf8",
    ),
  ) as MetaDim;
  const nac = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/nacional.json", import.meta.url),
      "utf8",
    ),
  ) as NacionalDim;
  const br = decodificarDimensoes(meta, nac.brasil);
  const lugares: {
    nome: string;
    lugar: Lugar;
    bruto: (typeof nac.ufs)[string];
    coluna: string;
  }[] = [
    {
      nome: "estado SP",
      lugar: lugarEstado("SP", { SP: "São Paulo" }),
      bruto: nac.ufs.SP!,
      coluna: "Estado",
    },
    {
      nome: "região Sudeste",
      lugar: lugarRegiao(regiaoPorSlug("sudeste")!),
      bruto: nac.regioes.Sudeste!,
      coluna: "Região",
    },
  ];
  // Mesma formatação das tabelas do perfil (pct com 1 casa, 2 casas abaixo de 1%).
  const pctTxt = (v: number) => pct(v, 100);
  const NOTA_RESTR =
    'Um veículo pode ter mais de uma restrição. As porcentagens usam a frota como base; "Sem restrição" não é mostrada.';
  const blocoDe = (html: string, titulo: string) =>
    html.split("<h4>" + titulo + "</h4>")[1]?.split("</table>")[0] ?? "";
  /** Aceita `<tr>` e `<tr class="dim-topo">`. */
  const linhasCorpo = (bloco: string) => bloco.split(/<tr\b[^>]*>/).slice(2);
  const linhasDe = (bloco: string) =>
    linhasCorpo(bloco).map((tr) => {
      const celulas = [...tr.matchAll(/<(?:th|td)\b[^>]*>(.*?)<\/(?:th|td)>/g)];
      return [
        celulas[0]?.[1],
        celulas[1]?.[1],
        celulas[2]?.[1],
        celulas[3]?.[1],
      ];
    });
  const ranking = (
    cats: { slug: string; rotulo: string }[],
    vals: Map<string, number>,
    excluir: string[],
    n: number,
  ) =>
    cats
      .filter((c) => !excluir.includes(c.slug) && (vals.get(c.slug) ?? 0) > 0)
      .sort(
        (a, b) =>
          (vals.get(b.slug) ?? 0) - (vals.get(a.slug) ?? 0) ||
          a.rotulo.localeCompare(b.rotulo, "pt-BR"),
      )
      .slice(0, n);
  const somaMapa = (m: Map<string, number> | undefined) =>
    m ? [...m.values()].reduce((a, b) => a + b, 0) : 0;
  const barrasDuplas = (bloco: string) => {
    for (const tr of linhasCorpo(bloco))
      expect(tr.split("lug-barra lug-barra-br").length).toBe(2);
  };

  for (const { nome, lugar, bruto, coluna } of lugares) {
    describe(nome, () => {
      const local = decodificarDimensoes(meta, bruto);
      const frota = frotaDe(lugar);
      const html = secaoPerfil(lugar, meta, local, br, frota);
      const titulos = [...html.matchAll(/<h4>([^<]+)<\/h4>/g)].map((m) => m[1]);

      it("títulos das seções de perfil (cor/combustível e ano/potência)", () => {
        expect(html).toContain("<h2>Cor e combustível</h2>");
        expect(html).toContain("<h2>Ano e potência</h2>");
        expect(html).not.toContain("Perfil da frota: combustível, cor e idade");
      });

      it("mostra as 7 tabelas na ordem de #/brasil", () => {
        expect(titulos).toEqual([
          "Combustível",
          "Cor",
          "Idade (ano de fabricação)",
          "Potência",
          "Espécie",
          "Eixos",
          "Restrições",
        ]);
      });

      it("Espécie: ranking com os valores reais e a comparação com o Brasil", () => {
        const cats = meta.dimensoes.especie?.categorias ?? [];
        const vals = local!.categorias.especie!;
        const valsBr = br!.categorias.especie!;
        const total = somaMapa(vals);
        const totalBr = somaMapa(valsBr);
        const bloco = blocoDe(html, "Espécie");
        const linhas = linhasDe(bloco);
        // Cauda longa sob <details class="dim-mais"> (LIMITE_DIM_VISIVEL = 8).
        const esperadas = ranking(cats, vals, [], 8);
        expect(linhas.length).toBe(esperadas.length);
        expect(linhas.map((l) => l[0])).toEqual(esperadas.map((c) => c.rotulo));
        expect(linhas[0]?.[0]).toBe("Passageiro");
        expect(bloco).toContain('class="dim-topo"');
        expect(bloco).toContain(
          '<th scope="col" class="num">' + coluna + "</th>",
        );
        expect(bloco).toContain('<th scope="col" class="num">Brasil</th>');
        for (const [rotulo, pLocal, pBr, qtd] of linhas) {
          const slug = cats.find((c) => c.rotulo === rotulo)!.slug;
          expect(qtd).toBe(formatarInteiro(vals.get(slug) ?? 0));
          expect(pLocal).toBe(pctTxt(((vals.get(slug) ?? 0) / total) * 100));
          expect(pBr).toBe(pctTxt(((valsBr.get(slug) ?? 0) / totalBr) * 100));
        }
        barrasDuplas(bloco);
      });

      it('Restrições: sem "Sem restrição", porcentagens sobre a frota total (local e Brasil)', () => {
        const cats = meta.dimensoes.restricao?.categorias ?? [];
        const vals = local!.categorias.restricao!;
        const valsBr = br!.categorias.restricao!;
        const bloco = blocoDe(html, "Restrições");
        const linhas = linhasDe(bloco);
        const esperadas = ranking(cats, vals, ["sem-restricao"], 8);
        expect(frota.local).toBeGreaterThan(0);
        expect(frota.br).toBeGreaterThan(frota.local);
        // A frota total difere da soma das restrições (um veículo pode ter mais de uma).
        expect(somaMapa(vals)).toBeGreaterThan(frota.local);
        expect(linhas.length).toBe(esperadas.length);
        expect(linhas.map((l) => l[0])).toEqual(esperadas.map((c) => c.rotulo));
        expect(linhas[0]?.[0]).toBe("Alienação fiduciária");
        // Diferente da base "soma das restrições".
        const primeira = esperadas[0]!.slug;
        expect(linhas[0]?.[1]).not.toBe(
          pctTxt(((vals.get(primeira) ?? 0) / somaMapa(vals)) * 100),
        );
        expect(bloco).not.toContain("Sem restrição");
        expect(bloco).toContain(
          '<th scope="col" class="num">' + coluna + "</th>",
        );
        expect(bloco).toContain('<th scope="col" class="num">Brasil</th>');
        for (const [rotulo, pLocal, pBr, qtd] of linhas) {
          const slug = cats.find((c) => c.rotulo === rotulo)!.slug;
          expect(qtd).toBe(formatarInteiro(vals.get(slug) ?? 0));
          expect(pLocal).toBe(
            pctTxt(((vals.get(slug) ?? 0) / frota.local) * 100),
          );
          expect(pBr).toBe(pctTxt(((valsBr.get(slug) ?? 0) / frota.br) * 100));
        }
        barrasDuplas(bloco);
      });

      it("nota de Restrições igual à de #/brasil, logo depois da tabela", () => {
        const depois = html.split("<h4>Restrições</h4>")[1] ?? "";
        const nota = depois.indexOf('<p class="nota">' + NOTA_RESTR + "</p>");
        expect(nota).toBeGreaterThan(depois.indexOf("</table>"));
        expect(nota).toBeLessThan(depois.indexOf("lug-legenda-barras"));
      });

      it("layout: Espécie | Eixos numa linha e Restrições na linha seguinte, antes da legenda", () => {
        const pot = html.indexOf("<h4>Potência</h4>");
        const secundarias = html.indexOf('class="dim-frota-secundarias"');
        const especie = html.indexOf("<h4>Espécie</h4>");
        const eixos = html.indexOf("<h4>Eixos</h4>");
        const restr = html.indexOf("<h4>Restrições</h4>");
        const legenda = html.indexOf("lug-legenda-barras");
        expect(secundarias).toBeGreaterThan(pot);
        expect(especie).toBeGreaterThan(secundarias);
        expect(eixos).toBeGreaterThan(especie);
        expect(restr).toBeGreaterThan(eixos);
        expect(legenda).toBeGreaterThan(restr);
        expect(html.slice(pot, especie)).toContain("dim-frota-secundarias");
        expect(html.slice(pot, especie)).toContain(
          '<div class="pagina-colunas">',
        );
        expect(html.slice(especie, eixos)).not.toContain(
          '<div class="pagina-colunas">',
        );
        expect(html.slice(eixos, restr)).toContain(
          '</div><div class="pagina-colunas">',
        );
        expect(html.slice(restr, legenda)).not.toContain(
          '<div class="pagina-colunas">',
        );
        expect(html.split('<div class="pagina-colunas">').length - 1).toBe(4);
        expect(html).toContain(
          "<summary>Espécie, eixos e restrições</summary>",
        );
      });

      it("sem dados de perfil: mensagem e nenhuma tabela", () => {
        const vazio = secaoPerfil(lugar, meta, null, br, frota);
        expect(vazio).toContain("Sem dados de perfil para este lugar.");
        expect(vazio).toContain("<h2>Cor e combustível</h2>");
        expect(vazio).toContain("<h2>Ano e potência</h2>");
        expect(vazio).not.toContain("<h4>Espécie</h4>");
        expect(vazio).not.toContain("<h4>Restrições</h4>");
      });
    });
  }

  it("Espécie oculta categorias zeradas, mantendo o ranking", () => {
    const sp = decodificarDimensoes(meta, nac.ufs.SP!)!;
    const especie = new Map(sp.categorias.especie!);
    especie.set("colecao", 0);
    const local = { ...sp, categorias: { ...sp.categorias, especie } };
    const html = secaoPerfil(
      lugares[0]!.lugar,
      meta,
      local,
      br,
      frotaDe(lugares[0]!.lugar),
    );
    const rotulos = linhasDe(blocoDe(html, "Espécie")).map((l) => l[0]);
    expect(rotulos).not.toContain("Coleção");
    expect(rotulos[0]).toBe("Passageiro");
  });

  it("CSV do perfil (#/estado e #/regiao) cobre as 6 dimensões da SENATRAN e a idade, com Espécie e Restrições", () => {
    const dims = new Set(linhasPerfilFrotaCsv(meta, br).map((l) => l.dimensao));
    expect([...dims]).toEqual([
      "Combustível",
      "Cor",
      "Idade",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });
});

describe("temas de #/estado/<uf>/<tema> e #/regiao/<slug>/<tema>", () => {
  const TEMAS = [
    "combustivel",
    "cores",
    "ano-fabricacao",
    "tipos-de-veiculos",
    "marcas",
    "modelos",
    "exclusivos",
    "historico",
  ] as const;

  it("mapeia os 8 slugs para o tema e a seção", () => {
    expect(temaRotaLugar("#/estado/SP/combustivel")).toBe("combustivel");
    expect(temaRotaLugar("#/estado/SP/cores")).toBe("cores");
    expect(temaRotaLugar("#/estado/SP/ano-fabricacao")).toBe("ano-fabricacao");
    expect(temaRotaLugar("#/estado/SP/tipos-de-veiculos")).toBe(
      "tipos-de-veiculos",
    );
    expect(temaRotaLugar("#/estado/SP/marcas")).toBe("marcas");
    expect(temaRotaLugar("#/estado/SP/modelos")).toBe("modelos");
    expect(temaRotaLugar("#/estado/SP/exclusivos")).toBe("exclusivos");
    expect(temaRotaLugar("#/estado/SP/historico")).toBe("historico");
    expect(temaRotaLugar("#/regiao/sul/combustivel")).toBe("combustivel");
    expect(temaRotaLugar("#/regiao/centro-oeste/cores")).toBe("cores");
    expect(temaRotaLugar("#/regiao/nordeste/ano-fabricacao")).toBe(
      "ano-fabricacao",
    );
    expect(temaRotaLugar("#/regiao/sudeste/tipos-de-veiculos")).toBe(
      "tipos-de-veiculos",
    );
    expect(temaRotaLugar("#/regiao/norte/marcas")).toBe("marcas");
    expect(temaRotaLugar("#/regiao/sul/modelos")).toBe("modelos");
    expect(temaRotaLugar("#/regiao/sudeste/exclusivos")).toBe("exclusivos");
    expect(temaRotaLugar("#/regiao/nordeste/historico")).toBe("historico");
    expect(idSecaoTemaLugar("combustivel")).toBe("lug-cor-combustivel");
    expect(idSecaoTemaLugar("cores")).toBe("lug-cores");
    expect(idSecaoTemaLugar("ano-fabricacao")).toBe("lug-ano-potencia");
    expect(idSecaoTemaLugar("tipos-de-veiculos")).toBe("lug-tipos");
    expect(idSecaoTemaLugar("marcas")).toBe("lug-marcas");
    expect(idSecaoTemaLugar("modelos")).toBe("lug-marcas");
    expect(idSecaoTemaLugar("exclusivos")).toBe("exclusivos-estado");
    expect(idSecaoTemaLugar("exclusivos", "estado")).toBe("exclusivos-estado");
    expect(idSecaoTemaLugar("exclusivos", "regiao")).toBe("exclusivos-regiao");
    expect(idSecaoTemaLugar("historico")).toBe("lug-evolucao");
    expect(idSecaoTemaLugar("historico", "regiao")).toBe("lug-evolucao");
  });

  it("é case-insensitive e ignora barra final nos 8 slugs (estado e região)", () => {
    for (const tema of TEMAS) {
      expect(temaRotaLugar(`#/Estado/sp/${tema.toUpperCase()}/`)).toBe(tema);
      expect(temaRotaLugar(`#/REGIAO/Sul/${tema.toUpperCase()}`)).toBe(tema);
    }
  });

  it("preserva query params e devolve null sem tema", () => {
    for (const tema of TEMAS) {
      expect(temaRotaLugar(`#/estado/SP/${tema}?q=flex`)).toBe(tema);
      expect(temaRotaLugar(`#/regiao/sul/${tema}?com_modelo=1&q=porto`)).toBe(
        tema,
      );
    }
    expect(temaRotaLugar("#/estado/SP")).toBeNull();
    expect(temaRotaLugar("#/estado/SP/")).toBeNull();
    expect(temaRotaLugar("#/estado/SP?q=campinas")).toBeNull();
    expect(temaRotaLugar("#/regiao/sul")).toBeNull();
    expect(temaRotaLugar("#/regiao/sul/")).toBeNull();
    expect(temaRotaLugar("#/regiao/sul?q=porto")).toBeNull();
    expect(temaRotaLugar("#/estado/SP/inexistente")).toBeNull();
    expect(temaRotaLugar("#/regiao/sul/inexistente")).toBeNull();
    expect(temaRotaLugar("#/brasil/combustivel")).toBeNull();
    expect(temaRotaLugar("#/destaques")).toBeNull();
  });

  it("pagina-regiao-estado rola para a seção do tema após montar o DOM", () => {
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("temaRotaLugar");
    expect(pagina).toContain("idSecaoTemaLugar");
    expect(pagina).toContain("rolarParaTemaLugarSeHouver");
    expect(pagina).toContain("ENTRADA_TEMA_SCROLL_INSTANTANEO");
    expect(pagina).toMatch(
      /rolarParaSecaoTerritorio\(\s*container,\s*secaoId,\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    // /cores → #lug-cores; fallback para a seção pai se o sub-bloco ainda não existir.
    expect(pagina).toContain('id: "lug-cores"');
    expect(pagina).toMatch(
      /rolarParaSecaoTerritorio\(\s*container,\s*"lug-cor-combustivel",\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    // Exclusivos/histórico: re-rola após preenchimento assíncrono.
    expect(pagina).toContain('temaAtivoScroll === "exclusivos"');
    expect(pagina).toContain('temaAtivoScroll === "historico"');
    expect(pagina).toContain("ID_EXCLUSIVOS_ESTADO");
    expect(pagina).toContain("ID_EXCLUSIVOS_REGIAO");
    // Histórico (abaixo da lista): re-rola após cartões de municípios.
    expect(pagina).toContain("agendarReScrollAposListaMunicipios");
    expect(pagina).toContain("temaComAncoraAbaixoDaListaMunicipios");
    expect(pagina).toContain(
      "agendarReScrollAposListaMunicipios(container, id, hashAtual)",
    );
    // Orientação (breadcrumb) e pills recebem o tema ativo da sub-rota.
    expect(pagina).toContain(
      "const temaAtivo = temaRotaLugar(window.location.hash)",
    );
    expect(pagina).toMatch(
      /htmlOrientacaoEstado\(lugar\.chave, lugar\.nome, temaAtivo\)/,
    );
    expect(pagina).toMatch(
      /htmlOrientacaoRegiao\(lugar\.chave, lugar\.nome, temaAtivo\)/,
    );
    expect(pagina).toMatch(
      /htmlNavPillsTerritorio\(\s*\{[^}]*\},\s*dados\.meta\.ufs,\s*temaAtivo,\s*\)/,
    );
  });

  it("marca histórico como tema abaixo da lista de municípios", () => {
    expect(temaComAncoraAbaixoDaListaMunicipios("historico")).toBe(true);
    expect(temaComAncoraAbaixoDaListaMunicipios("exclusivos")).toBe(false);
    expect(temaComAncoraAbaixoDaListaMunicipios("marcas")).toBe(false);
    expect(temaComAncoraAbaixoDaListaMunicipios("combustivel")).toBe(false);
    expect(temaComAncoraAbaixoDaListaMunicipios(null)).toBe(false);
  });

  it("re-rola após a lista de municípios e cancela se o usuário rolou", () => {
    const frames: FrameRequestCallback[] = [];
    const requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    const listeners = new Map<string, EventListener>();
    const addEventListener = vi.fn(
      (tipo: string, fn: EventListenerOrEventListenerObject) => {
        listeners.set(tipo, fn as EventListener);
      },
    );
    const removeEventListener = vi.fn();
    const scrollIntoView = vi.fn();
    const alvo = {
      id: "lug-evolucao",
      scrollIntoView,
      parentElement: null,
      closest: () => null,
    } as unknown as HTMLElement;
    const container = {
      isConnected: true,
      querySelector: (sel: string) => (sel === "#lug-evolucao" ? alvo : null),
    } as unknown as HTMLElement;

    const loc = { hash: "#/estado/sp/historico" };
    vi.stubGlobal("requestAnimationFrame", requestAnimationFrame);
    // Sem prefers-reduced-motion: re-scroll pós-lista ainda deve ser instantâneo.
    vi.stubGlobal("window", {
      addEventListener,
      removeEventListener,
      location: loc,
      matchMedia: () => ({ matches: false }),
    });

    agendarReScrollAposListaMunicipios(container, 1, loc.hash, () => 1);

    expect(temaComAncoraAbaixoDaListaMunicipios("historico")).toBe(true);
    expect(requestAnimationFrame).toHaveBeenCalled();
    expect(addEventListener).toHaveBeenCalledWith(
      "wheel",
      expect.any(Function),
      expect.objectContaining({ passive: true }),
    );
    expect(addEventListener).toHaveBeenCalledWith(
      "touchmove",
      expect.any(Function),
      expect.objectContaining({ passive: true }),
    );

    const drenarFrames = () => {
      let guard = 0;
      while (frames.length > 0 && guard < 8) {
        const cb = frames.shift()!;
        cb(0 as unknown as DOMHighResTimeStamp);
        guard += 1;
      }
    };

    // Dois frames (lista → layout) + rAF interno de rolarParaTemaLugarSeHouver.
    expect(frames).toHaveLength(1);
    drenarFrames();
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    });
    expect(removeEventListener).toHaveBeenCalled();

    // Cancelamento: wheel antes do 2º frame impede o re-scroll.
    scrollIntoView.mockClear();
    frames.length = 0;
    listeners.clear();
    addEventListener.mockClear();
    removeEventListener.mockClear();
    agendarReScrollAposListaMunicipios(container, 2, loc.hash, () => 2);
    frames.shift()!(0 as unknown as DOMHighResTimeStamp);
    listeners.get("wheel")?.(new Event("wheel"));
    drenarFrames();
    expect(scrollIntoView).not.toHaveBeenCalled();

    // Render obsoleto (usuário mudou de rota) também cancela.
    scrollIntoView.mockClear();
    frames.length = 0;
    agendarReScrollAposListaMunicipios(container, 3, loc.hash, () => 99);
    drenarFrames();
    expect(scrollIntoView).not.toHaveBeenCalled();

    // Temas acima da lista (exclusivos) não agendam re-scroll pós-lista.
    requestAnimationFrame.mockClear();
    agendarReScrollAposListaMunicipios(
      container,
      4,
      "#/estado/sp/exclusivos",
      () => 4,
    );
    expect(requestAnimationFrame).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  it("exclusivos de estado/região aumentam scroll-margin-top sob a nav sticky", () => {
    const est = readFileSync(
      new URL("./estado-exclusivos.css", import.meta.url),
      "utf8",
    );
    const reg = readFileSync(
      new URL("./regiao-exclusivos.css", import.meta.url),
      "utf8",
    );
    expect(est).toMatch(
      /\.est-exc\.mun-secao-alvo[\s\S]*scroll-margin-top:\s*6\.75rem/,
    );
    expect(reg).toMatch(
      /\.reg-exc\.mun-secao-alvo[\s\S]*scroll-margin-top:\s*6\.75rem/,
    );
  });

  it("lerRota aceita os 8 slugs em estado e região sem mudar a chave da página", () => {
    for (const tema of TEMAS) {
      expect(lerRota(`#/estado/SP/${tema}`)).toEqual({
        pagina: "estado",
        uf: "SP",
      });
      expect(lerRota(`#/regiao/sul/${tema}`)).toEqual({
        pagina: "regiao",
        slug: "sul",
      });
      expect(chavePaginaRota(lerRota(`#/estado/SP/${tema}`))).toBe("estado/SP");
      expect(chavePaginaRota(lerRota(`#/regiao/sul/${tema}`))).toBe(
        "regiao/sul",
      );
    }
  });
});
