import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import type { MetaDim, NacionalDim } from "./dim";
import type { Frota, Meta, Municipios } from "./dados";
import type { ArquivoMarca, IndiceMM } from "./mm";
import { montarGeografia } from "./mm-geo-base";
import {
  ESTADO_PESQUISA_PADRAO,
  NOTA_PLANILHAS_SEPARADAS,
  aplicarFiltrosParser,
  aplicarPresetPesquisa,
  buscaMapaDaPesquisa,
  calcularComparativoPesquisa,
  calcularResultadoPesquisa,
  criteriosAtivos,
  dadosGraficoPesquisa,
  diffRelativa,
  frotaTipoNoLocal,
  frotaTotalNoLocal,
  hashPesquisa,
  lerAnoParam,
  lerCompararParam,
  lerEstadoPesquisa,
  limparFiltrosPesquisa,
  mapaUfDoCriterioPesquisa,
  quantidadeCriterios,
  chipsFiltrosAtivos,
  removerChipFiltro,
  removerCriterio,
  rotuloConsultaPesquisa,
  selecionarBarrasGrafico,
  serializarAno,
  somarAnosNaFaixa,
  totalDimNoLocal,
  totaisUfCartogramaPesquisa,
  trocarLocaisPesquisa,
  type DadosPesquisaExtras,
  type EstadoPesquisa,
} from "./pesquisa";
import { PRESETS_PESQUISA } from "./pesquisa";
import { csvResultadoPesquisa, nomeArquivoCsvPesquisa } from "./pesquisa-csv";
import { parsearBuscaRapida, catalogoPadraoParser } from "./pesquisa-parser";
import { lerRota } from "./rotas";

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
];

const ufs = {
  SP: "São Paulo",
  MG: "Minas Gerais",
  PR: "Paraná",
  SC: "Santa Catarina",
};

const municipios: Municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 12000000 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1200000 },
  "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2500000 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1900000 },
};

const frota: Frota = {
  mes: "2026-10",
  colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
  municipios: {
    "3550308": [1000, 600, 200],
    "3509502": [400, 250, 80],
    "3106200": [500, 300, 100],
    "4106902": [300, 180, 60],
  },
};

const meta = {
  tipos,
  ufs,
  mes_referencia: "2026-10",
  populacao: { ano: 2026 },
} as unknown as Meta;

const metaDim: MetaDim = {
  mes: "2026-10",
  fonte: "teste",
  fontes: {},
  dimensoes: {
    cor: {
      nome: "Cor",
      fonte: "cor",
      codificacao: "densa",
      categorias: [
        { slug: "branca", rotulo: "Branca" },
        { slug: "vermelha", rotulo: "Vermelha" },
      ],
    },
    combustivel: {
      nome: "Combustível",
      fonte: "combustivel",
      codificacao: "densa",
      categorias: [
        { slug: "gasolina", rotulo: "Gasolina" },
        { slug: "eletrico", rotulo: "Elétrico" },
      ],
    },
    ano_fabricacao: {
      nome: "Ano de fabricação",
      fonte: "ano",
      codificacao: "sequencias",
      ano_min: 1900,
      ano_max: 2026,
    },
  },
  regioes: ["Sudeste", "Sul"],
  mapa: ["cor", "combustivel"],
  notas: {},
};

/** Sequência: ano 0 (1 valor) + 2024..2025 (2 valores). */
const seqAnos = [0, 1, 10, 2024, 2, 40, 50];

const nacional: NacionalDim = {
  brasil: {
    cor: [100, 30],
    combustivel: [80, 20],
    ano_fabricacao: seqAnos,
  },
  regioes: {
    Sudeste: {
      cor: [70, 20],
      combustivel: [50, 15],
      ano_fabricacao: seqAnos,
    },
    Sul: {
      cor: [30, 10],
      combustivel: [30, 5],
      ano_fabricacao: seqAnos,
    },
  },
  ufs: {
    SP: {
      cor: [50, 15],
      combustivel: [40, 12],
      ano_fabricacao: seqAnos,
    },
    MG: {
      cor: [20, 5],
      combustivel: [10, 3],
      ano_fabricacao: seqAnos,
    },
    PR: {
      cor: [20, 8],
      combustivel: [20, 4],
      ano_fabricacao: seqAnos,
    },
    SC: {
      cor: [10, 2],
      combustivel: [10, 1],
      ano_fabricacao: seqAnos,
    },
  },
};

const extrasVazio: DadosPesquisaExtras = {
  metaDim: null,
  nacional: null,
  ufDim: null,
  ufDimComparar: null,
  mapas: {},
  indice: null,
  arquivoMarca: null,
  geo: null,
};

const extrasDim: DadosPesquisaExtras = {
  ...extrasVazio,
  metaDim,
  nacional,
};

describe("rota #/pesquisa", () => {
  it("lerRota reconhece a página e ignora a query", () => {
    expect(lerRota("#/pesquisa")).toEqual({ pagina: "pesquisa" });
    expect(lerRota("#/pesquisa?cor=vermelha&local=uf:sp")).toEqual({
      pagina: "pesquisa",
    });
  });
});

describe("serialização / leitura do estado", () => {
  const ctx = { tipos, ufs, municipios };

  it("ida e volta do estado padrão", () => {
    expect(hashPesquisa(ESTADO_PESQUISA_PADRAO)).toBe("#/pesquisa");
    expect(lerEstadoPesquisa("#/pesquisa", ctx)).toEqual(
      ESTADO_PESQUISA_PADRAO,
    );
  });

  it("serializa filtros e local", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      cor: "vermelha",
      tipo: "AUTOMOVEL",
      anoFab: { de: 2020, ate: 2026 },
      q: "teste",
    };
    const h = hashPesquisa(e);
    expect(h).toContain("local=uf%3Asp");
    expect(h).toContain("cor=vermelha");
    expect(h).toContain("tipo=automovel");
    expect(h).toContain("ano_fab=2020-2026");
    expect(h).toContain("q=teste");
    const lido = lerEstadoPesquisa(h, ctx);
    expect(lido.local).toEqual({ tipo: "uf", uf: "SP" });
    expect(lido.cor).toBe("vermelha");
    expect(lido.tipo).toBe("AUTOMOVEL");
    expect(lido.anoFab).toEqual({ de: 2020, ate: 2026 });
    expect(lido.q).toBe("teste");
  });

  it("lerAnoParam aceita exato e faixa", () => {
    expect(lerAnoParam("2025")).toBe(2025);
    expect(lerAnoParam("2020-2026")).toEqual({ de: 2020, ate: 2026 });
    expect(lerAnoParam("abc")).toBeNull();
    expect(serializarAno({ de: 2020, ate: 2026 })).toBe("2020-2026");
    expect(serializarAno(2025)).toBe("2025");
  });

  it("aplica filtros do parser", () => {
    const f = parsearBuscaRapida("vermelha SP", catalogoPadraoParser());
    const e = aplicarFiltrosParser(ESTADO_PESQUISA_PADRAO, f, ctx);
    expect(e.cor).toBe("vermelha");
    expect(e.local).toEqual({ tipo: "uf", uf: "SP" });
  });
});

describe("critérios e múltiplos filtros", () => {
  it("conta 1 critério", () => {
    const e = { ...ESTADO_PESQUISA_PADRAO, cor: "vermelha" };
    expect(quantidadeCriterios(e)).toBe(1);
    expect(criteriosAtivos(e, { tipos, metaDim })[0]!.id).toBe("cor");
  });

  it("conta 2+ critérios sem inventar interseção", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "AUTOMOVEL",
      cor: "vermelha",
    };
    expect(quantidadeCriterios(e)).toBe(2);
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    expect(r.modo).toBe("multiplo");
    if (r.modo !== "multiplo") return;
    expect(r.kpis).toHaveLength(2);
    // Totais oficiais lado a lado (frota tipo + dim cor), sem produto.
    const tipoKpi = r.kpis.find((k) => k.criterio.id === "tipo")!;
    const corKpi = r.kpis.find((k) => k.criterio.id === "cor")!;
    expect(tipoKpi.total).toBe(
      frotaTipoNoLocal(
        { tipo: "uf", uf: "SP" },
        frota,
        municipios,
        "AUTOMOVEL",
      ),
    );
    expect(corKpi.total).toBe(
      totalDimNoLocal(
        { tipo: "uf", uf: "SP" },
        "cor",
        "vermelha",
        metaDim,
        nacional,
      ),
    );
    expect(tipoKpi.total + corKpi.total).not.toBe(tipoKpi.total);
  });

  it("estado vazio", () => {
    const r = calcularResultadoPesquisa(
      ESTADO_PESQUISA_PADRAO,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(r.modo).toBe("vazio");
  });

  it("remover critério e limpar filtros", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      cor: "vermelha",
      tipo: "AUTOMOVEL",
    };
    expect(removerCriterio(e, "cor").cor).toBeNull();
    const limpo = limparFiltrosPesquisa(e);
    expect(limpo.tipo).toBeNull();
    expect(limpo.cor).toBeNull();
    expect(limpo.local).toEqual({ tipo: "brasil" });
    expect(limpo.comparar).toBeNull();
  });

  it("chips ativos incluem Local/Comparar e remoção individual", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "municipio", codigo: "4106902" },
      comparar: { tipo: "uf", uf: "SC" },
      cor: "vermelha",
      anoFab: { de: 2020, ate: 2025 },
    };
    const chips = chipsFiltrosAtivos(e, {
      tipos,
      ufs: meta.ufs,
      municipios,
      metaDim,
    });
    expect(chips.map((c) => c.id)).toEqual([
      "local",
      "comparar",
      "cor",
      "ano_fabricacao",
    ]);
    expect(chips[0]!.rotulo).toMatch(/^Local:/);
    expect(chips[0]!.rotulo).toContain("Curitiba");
    expect(chips[1]!.rotulo).toBe("Comparar: Santa Catarina (SC)");
    expect(chips[2]!.rotulo).toBe("Cor: Vermelha");
    expect(chips[3]!.rotulo).toBe("Ano: 2020–2025");

    expect(removerChipFiltro(e, "cor").cor).toBeNull();
    expect(removerChipFiltro(e, "comparar").comparar).toBeNull();
    expect(removerChipFiltro(e, "local").local).toEqual({ tipo: "brasil" });
    expect(removerChipFiltro(e, "ano_fabricacao").anoFab).toBeNull();
  });

  it("estado padrão não gera chips; com_modelo aparece e remove", () => {
    expect(
      chipsFiltrosAtivos(ESTADO_PESQUISA_PADRAO, {
        tipos,
        ufs: meta.ufs,
        municipios,
        metaDim,
      }),
    ).toEqual([]);

    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comModelo: true,
      combustivel: "eletrico",
    };
    const chips = chipsFiltrosAtivos(e, {
      tipos,
      ufs: meta.ufs,
      municipios,
      metaDim,
    });
    expect(chips.map((c) => c.id)).toEqual([
      "local",
      "combustivel",
      "com_modelo",
    ]);
    expect(chips.at(-1)).toEqual({
      id: "com_modelo",
      rotulo: 'Ignorar "Sem modelo informado"',
      valor: "1",
    });
    expect(removerChipFiltro(e, "com_modelo").comModelo).toBe(false);
  });
});

describe("cálculo com 1 critério", () => {
  it("tipo de veículo em UF — total exato e ranking de municípios", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "AUTOMOVEL",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(r.modo).toBe("unico");
    if (r.modo !== "unico") return;
    expect(r.kpi.total).toBe(850); // 600+250
    expect(r.kpi.frotaLocal).toBe(1400); // 1000+400
    expect(r.kpi.pct).toBeCloseTo((850 / 1400) * 100, 5);
    expect(r.tipoRanking).toBe("municipio");
    expect(r.ranking[0]!.chave).toBe("3550308");
    expect(r.ranking[0]!.qtd).toBe(600);
  });

  it("tipo no Brasil — ranking por UF", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      tipo: "MOTOCICLETA",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(r.modo).toBe("unico");
    if (r.modo !== "unico") return;
    expect(r.kpi.total).toBe(440);
    expect(r.tipoRanking).toBe("uf");
    expect(r.ranking[0]!.chave).toBe("SP");
  });

  it("cartograma UF — totais exatos no Brasil e destaque ao filtrar UF", () => {
    const eBr: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      tipo: "AUTOMOVEL",
    };
    const cartBr = totaisUfCartogramaPesquisa(
      eBr,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(cartBr).not.toBeNull();
    expect(cartBr!.ufSelecionada).toBe("");
    expect(cartBr!.localPai).toEqual({ tipo: "brasil" });
    expect(cartBr!.totais.get("SP")).toBe(850);
    expect(cartBr!.totais.get("MG")).toBe(300);
    expect(cartBr!.totais.get("PR")).toBe(180);

    const eUf: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "AUTOMOVEL",
    };
    const cartUf = totaisUfCartogramaPesquisa(
      eUf,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(cartUf).not.toBeNull();
    expect(cartUf!.ufSelecionada).toBe("SP");
    expect(cartUf!.totais.get("SP")).toBe(850);
    expect(cartUf!.localPai).toEqual({ tipo: "brasil" });

    const eMun: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "municipio", codigo: "3550308" },
      tipo: "AUTOMOVEL",
    };
    expect(
      totaisUfCartogramaPesquisa(
        eMun,
        { meta, municipios, frota },
        extrasVazio,
      ),
    ).toBeNull();
  });

  it("cartograma UF — região filtra só as UFs do recorte", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "regiao", slug: "sul" },
      tipo: "AUTOMOVEL",
    };
    const cart = totaisUfCartogramaPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(cart).not.toBeNull();
    expect(cart!.localPai).toEqual({ tipo: "regiao", slug: "sul" });
    expect(cart!.totais.get("PR")).toBe(180);
    expect(cart!.totais.has("SP")).toBe(false);
  });

  it("cartograma UF — dimensão SENATRAN via nacional.json (sem cruzar planilhas)", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      cor: "vermelha",
    };
    const crits = criteriosAtivos(e, { tipos, metaDim });
    expect(crits).toHaveLength(1);
    const mapa = mapaUfDoCriterioPesquisa(
      crits[0]!,
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    expect(mapa?.get("SP")).toBe(15);
    expect(mapa?.get("PR")).toBe(8);
    const cart = totaisUfCartogramaPesquisa(
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    expect(cart?.totais.get("SP")).toBe(15);
  });

  it("cartograma UF — ausente com 2+ critérios (não inventa cruzamento)", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      tipo: "AUTOMOVEL",
      cor: "vermelha",
    };
    expect(
      totaisUfCartogramaPesquisa(e, { meta, municipios, frota }, extrasDim),
    ).toBeNull();
  });

  it("cor em SP via nacional dim", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      cor: "vermelha",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    expect(r.modo).toBe("unico");
    if (r.modo !== "unico") return;
    expect(r.kpi.total).toBe(15);
  });

  it("faixa de anos soma anos oficiais", () => {
    expect(
      somarAnosNaFaixa(
        new Map([
          [2024, 40],
          [2025, 50],
          [2026, 9],
        ]),
        { de: 2024, ate: 2025 },
      ),
    ).toBe(90);
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      anoFab: { de: 2024, ate: 2025 },
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    expect(r.modo).toBe("unico");
    if (r.modo !== "unico") return;
    expect(r.kpi.total).toBe(90);
  });
});

describe("CSV e mapa", () => {
  it("exporta CSV com BOM e nota em modo múltiplo", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "AUTOMOVEL",
      cor: "vermelha",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    const csv = csvResultadoPesquisa(e, r, "São Paulo (SP)");
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv).toContain("AUTOMOVEL");
    expect(csv).toContain("vermelha");
    expect(csv).toContain(NOTA_PLANILHAS_SEPARADAS.slice(0, 40));
    expect(nomeArquivoCsvPesquisa(e)).toMatch(/\.csv$/);
  });

  it("CSV vazio", () => {
    const csv = csvResultadoPesquisa(
      ESTADO_PESQUISA_PADRAO,
      { modo: "vazio" },
      "Brasil",
    );
    expect(csv).toContain("Nenhum critério");
  });

  it("buscaMapaDaPesquisa para cor, tipo e fallback de ano", () => {
    const eCor: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      cor: "vermelha",
    };
    const crits = criteriosAtivos(eCor, { tipos, metaDim });
    const q = buscaMapaDaPesquisa(eCor, crits);
    expect(q).toContain("dim=cor");
    expect(q).toContain("valor=vermelha");
    expect(q).toContain("uf=SP");

    const eAno: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "regiao", slug: "sul" },
      anoFab: 2025,
    };
    // Anos não têm camada: mantém só o recorte geográfico.
    expect(
      buscaMapaDaPesquisa(eAno, criteriosAtivos(eAno, { tipos, metaDim })),
    ).toBe("?regiao=sul");
  });
});

describe("presets", () => {
  it("aplica preset sem misturar filtros anteriores", () => {
    const atual: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      cor: "azul",
      tipo: "ONIBUS",
      comparar: { tipo: "uf", uf: "MG" },
    };
    const p = PRESETS_PESQUISA.find((x) => x.id === "porsche-br")!;
    const e = aplicarPresetPesquisa(atual, p);
    expect(e.marca).toBe("porsche");
    expect(e.cor).toBeNull();
    expect(e.tipo).toBeNull();
    expect(e.comparar).toEqual({ tipo: "uf", uf: "MG" });
  });
});

describe("totais de frota no local", () => {
  it("soma frota total e tipo", () => {
    expect(frotaTotalNoLocal({ tipo: "brasil" }, frota, municipios)).toBe(2200);
    expect(
      frotaTipoNoLocal(
        { tipo: "municipio", codigo: "4106902" },
        frota,
        municipios,
        "AUTOMOVEL",
      ),
    ).toBe(180);
  });
});

describe("parâmetro comparar na URL", () => {
  const ctx = { tipos, ufs, municipios };

  it("serializa e lê comparar=uf:…", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "MG" },
      combustivel: "eletrico",
    };
    const h = hashPesquisa(e);
    expect(h).toContain("local=uf%3Asp");
    expect(h).toContain("comparar=uf%3Amg");
    const lido = lerEstadoPesquisa(h, ctx);
    expect(lido.local).toEqual({ tipo: "uf", uf: "SP" });
    expect(lido.comparar).toEqual({ tipo: "uf", uf: "MG" });
    expect(lido.combustivel).toBe("eletrico");
  });

  it("aceita comparar=brasil e ignora igual ao local", () => {
    expect(lerCompararParam("brasil", { tipo: "uf", uf: "SP" }, ctx)).toEqual({
      tipo: "brasil",
    });
    expect(lerCompararParam("uf:sp", { tipo: "uf", uf: "SP" }, ctx)).toBeNull();
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "SP" },
    };
    expect(hashPesquisa(e)).not.toContain("comparar=");
  });

  it("troca A ↔ B e limpar tudo zera local/comparar/filtros", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "regiao", slug: "sul" },
      cor: "vermelha",
    };
    const trocado = trocarLocaisPesquisa(e);
    expect(trocado.local).toEqual({ tipo: "regiao", slug: "sul" });
    expect(trocado.comparar).toEqual({ tipo: "uf", uf: "SP" });
    const limpo = limparFiltrosPesquisa(e);
    expect(limpo.cor).toBeNull();
    expect(limpo.local).toEqual({ tipo: "brasil" });
    expect(limpo.comparar).toBeNull();
  });

  it("links antigos sem comparar continuam válidos", () => {
    const lido = lerEstadoPesquisa(
      "#/pesquisa?local=uf%3Asp&cor=vermelha",
      ctx,
    );
    expect(lido.comparar).toBeNull();
    expect(lido.cor).toBe("vermelha");
  });
});

describe("comparativo entre 2 locais", () => {
  it("calcula totais, % e diferenças A−B", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "MG" },
      tipo: "AUTOMOVEL",
    };
    const cmp = calcularComparativoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(cmp).not.toBeNull();
    if (!cmp) return;
    expect(cmp.linhas).toHaveLength(1);
    const l = cmp.linhas[0]!;
    expect(l.totalA).toBe(850);
    expect(l.totalB).toBe(300);
    expect(l.diffAbs).toBe(550);
    expect(l.diffRel).toBeCloseTo((550 / 300) * 100, 5);
    expect(l.pctA).toBeCloseTo((850 / 1400) * 100, 5);
    expect(l.pctB).toBeCloseTo((300 / 500) * 100, 5);
  });

  it("com 2 critérios compara cada dimensão lado a lado", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "PR" },
      tipo: "AUTOMOVEL",
      cor: "vermelha",
    };
    const cmp = calcularComparativoPesquisa(
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    expect(cmp?.multiplo).toBe(true);
    expect(cmp?.linhas).toHaveLength(2);
    expect(cmp?.linhas.map((x) => x.criterio.id)).toEqual(["tipo", "cor"]);
  });

  it("diffRelativa trata divisão por zero", () => {
    expect(diffRelativa(10, 0)).toBeNull();
    expect(diffRelativa(10, 5)).toBe(100);
  });
});

describe("gráfico inline da pesquisa", () => {
  it("gera barras de tipos com destaque no filtrado", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      tipo: "AUTOMOVEL",
    };
    const g = dadosGraficoPesquisa(e, { meta, municipios, frota }, extrasVazio);
    expect(g).not.toBeNull();
    if (!g) return;
    expect(g.titulo).toMatch(/tipo/i);
    expect(g.barras.some((b) => b.destacado && b.chave === "AUTOMOVEL")).toBe(
      true,
    );
    expect(g.barras.length).toBeGreaterThanOrEqual(2);
  });

  it("gera distribuição por cor com destaque", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      cor: "vermelha",
    };
    const g = dadosGraficoPesquisa(e, { meta, municipios, frota }, extrasDim);
    expect(g?.barras.find((b) => b.chave === "vermelha")?.destacado).toBe(true);
    expect(g?.barras.find((b) => b.chave === "vermelha")?.valor).toBe(15);
  });

  it("gera distribuição por ano de fabricação", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      anoFab: { de: 2024, ate: 2025 },
    };
    const g = dadosGraficoPesquisa(e, { meta, municipios, frota }, extrasDim);
    expect(g?.titulo).toMatch(/fabricação/i);
    expect(g?.barras.filter((b) => b.destacado).map((b) => b.chave)).toEqual(
      expect.arrayContaining(["2024", "2025"]),
    );
  });

  it("selecionarBarrasGrafico prioriza destacados e limita", () => {
    const barras = selecionarBarrasGrafico(
      [
        { chave: "a", rotulo: "A", valor: 1, destacado: true },
        { chave: "b", rotulo: "B", valor: 100, destacado: false },
        { chave: "c", rotulo: "C", valor: 50, destacado: false },
        { chave: "d", rotulo: "D", valor: 0, destacado: false },
      ],
      2,
    );
    expect(barras).toHaveLength(2);
    expect(barras.some((b) => b.chave === "a")).toBe(true);
    expect(barras.some((b) => b.chave === "b")).toBe(true);
  });

  it("não gera gráfico em modo múltiplo", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      tipo: "AUTOMOVEL",
      cor: "vermelha",
    };
    expect(
      dadosGraficoPesquisa(e, { meta, municipios, frota }, extrasDim),
    ).toBeNull();
  });
});

describe("rótulo de consulta", () => {
  it("monta rótulo legível com comparação", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "MG" },
      combustivel: "eletrico",
    };
    const r = rotuloConsultaPesquisa(e, {
      tipos,
      ufs,
      municipios,
      metaDim,
    });
    expect(r).toMatch(/Elétrico/);
    expect(r).toMatch(/vs/);
    expect(r).toMatch(/Minas/);
  });
});

/** Fixture mínima MM: Ferrari em SP (pos 2) e MG (pos 0); Civic Honda. */
const indiceMmTeste = {
  mes: "2026-10",
  marcas: [
    {
      id: 0,
      nome: "Ferrari",
      slug: "ferrari",
      grupo: "veiculo",
      total: 80,
      arquivo: -1,
    },
    {
      id: 1,
      nome: "Honda",
      slug: "honda",
      grupo: "veiculo",
      total: 500,
      arquivo: -1,
    },
  ],
  modelos: [
    {
      id: 0,
      marca: 0,
      nome: "488 GTB",
      slug: "488-gtb",
      grupo: "veiculo",
      total: 50,
    },
    {
      id: 1,
      marca: 0,
      nome: "Sem modelo informado",
      slug: "sem-modelo-informado",
      grupo: "sem_informacao",
      total: 30,
    },
    {
      id: 2,
      marca: 1,
      nome: "Civic",
      slug: "civic",
      grupo: "veiculo",
      total: 500,
    },
  ],
  anos: null,
  semAno: 0,
  pedacos: {},
  idadeMinima: 10,
  fonte: {
    fonte: "teste",
    pagina: "",
    arquivo: "",
    url: "",
    modificado_utc: null,
    total_arquivo: 580,
    sem_municipio: 0,
    total_municipios: 580,
    total_por_tipo: 580,
    diferenca_por_tipo: 0,
    marca_modelo_sem_informacao: 30,
  },
} as IndiceMM;

// Geografia ordena códigos: 3106200, 3509502, 3550308, 4106902 → pos 0..3
const geoMmTeste = montarGeografia({ municipios, frota });

const arquivoFerrari: ArquivoMarca = {
  marca: 0,
  modelos: [
    {
      modelo: 0,
      cidades: [
        [0, 10], // BH
        [2, 40], // SP capital
      ],
      anos: null,
      semAno: 0,
      importados: 0,
      versoes: [],
    },
    {
      modelo: 1, // Sem modelo informado
      cidades: [
        [0, 5],
        [2, 25],
      ],
      anos: null,
      semAno: 0,
      importados: 0,
      versoes: [],
    },
  ],
};

const extrasMm: DadosPesquisaExtras = {
  ...extrasDim,
  indice: indiceMmTeste,
  arquivoMarca: arquivoFerrari,
  geo: geoMmTeste,
};

describe("marca/modelo real sem cruzamento inventado", () => {
  it("conta Ferrari só no escopo (UF SP) a partir de mm/", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      marca: "ferrari",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasMm,
    );
    expect(r.modo).toBe("unico");
    if (r.modo !== "unico") return;
    // SP: 40 (488) + 25 (sem modelo) = 65
    expect(r.kpi.total).toBe(65);
    expect(r.kpi.criterio.id).toBe("marca");
  });

  it("respeita com_modelo=1 (ignora Sem modelo informado)", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      marca: "ferrari",
      comModelo: true,
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasMm,
    );
    expect(r.modo).toBe("unico");
    if (r.modo !== "unico") return;
    expect(r.kpi.total).toBe(40);
  });

  it("Ferrari vermelha em SP: blocos separados, sem produto cruzado", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      marca: "ferrari",
      cor: "vermelha",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasMm,
    );
    expect(r.modo).toBe("multiplo");
    if (r.modo !== "multiplo") return;
    expect(r.kpis).toHaveLength(2);
    const marcaKpi = r.kpis.find((k) => k.criterio.id === "marca")!;
    const corKpi = r.kpis.find((k) => k.criterio.id === "cor")!;
    expect(marcaKpi.total).toBe(65);
    expect(corKpi.total).toBe(15); // vermelha em SP (nacional.ufs.SP.cor[1])
    // Nunca inventar interseção (produto ou mínimo como “Ferrari vermelha”).
    expect(marcaKpi.total).not.toBe(corKpi.total);
    expect(marcaKpi.total * corKpi.total).not.toBe(marcaKpi.total);
    const csv = csvResultadoPesquisa(e, r, "São Paulo (SP)");
    expect(csv).toContain(NOTA_PLANILHAS_SEPARADAS.slice(0, 40));
    expect(csv).toContain("ferrari");
    expect(csv).toContain("vermelha");
  });

  it("aplica Civic do parser como honda/civic", () => {
    const f = parsearBuscaRapida("Civic no Brasil", catalogoPadraoParser());
    expect(f.marca).toBe("honda");
    expect(f.modelo).toBe("civic");
    const e = aplicarFiltrosParser(ESTADO_PESQUISA_PADRAO, f, {
      tipos,
      ufs,
      municipios,
    });
    expect(e.marca).toBe("honda");
    expect(e.modelo).toBe("civic");
    expect(e.local).toEqual({ tipo: "brasil" });
  });
});

describe("NOTA_PLANILHAS_SEPARADAS (copy amigável)", () => {
  it("explica bases separadas sem jargão interno", () => {
    expect(NOTA_PLANILHAS_SEPARADAS).toBe(
      "A SENATRAN publica cada característica (tipo, cor, combustível, ano, potência, espécie, eixos, restrição e marca/modelo) em bases separadas, sem dados cruzados por veículo. Por isso, exibimos o total oficial de cada filtro lado a lado.",
    );
    expect(NOTA_PLANILHAS_SEPARADAS).not.toMatch(/microdado/i);
    expect(NOTA_PLANILHAS_SEPARADAS).not.toMatch(/interseção/i);
    expect(NOTA_PLANILHAS_SEPARADAS).not.toContain("planilhas separadas");
    expect(NOTA_PLANILHAS_SEPARADAS).not.toMatch(/^O SENATRAN/);
  });
});

describe("CSV da pesquisa (1 local e comparação)", () => {
  it("exporta ranking de 1 local com BOM", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "AUTOMOVEL",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    const csv = csvResultadoPesquisa(e, r, "São Paulo (SP)");
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv).toContain("Posicao");
    expect(csv).toContain("Participacao_Pct");
    expect(csv).toContain("AUTOMOVEL");
    expect(nomeArquivoCsvPesquisa(e)).toMatch(
      /quantos-carros-pesquisa-tipo-automovel-sp\.csv/,
    );
  });

  it("exporta placar A↔B quando comparação está ativa", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "MG" },
      tipo: "AUTOMOVEL",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    const cmp = calcularComparativoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(cmp).not.toBeNull();
    const csv = csvResultadoPesquisa(e, r, "São Paulo (SP)", {
      comparativo: cmp,
      rotuloComparar: "Minas Gerais (MG)",
    });
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv).toContain("Localidade_A");
    expect(csv).toContain("Localidade_B");
    expect(csv).toContain("São Paulo (SP)");
    expect(csv).toContain("Minas Gerais (MG)");
    expect(csv).toContain("850"); // total A
    expect(csv).toContain("300"); // total B
    expect(nomeArquivoCsvPesquisa(e)).toMatch(/vs-mg/);
  });
});
