import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import type { MetaDim, NacionalDim } from "./dim";
import type { Frota, Meta, Municipios } from "./dados";
import {
  ESTADO_PESQUISA_PADRAO,
  NOTA_PLANILHAS_SEPARADAS,
  aplicarFiltrosParser,
  aplicarPresetPesquisa,
  buscaMapaDaPesquisa,
  calcularResultadoPesquisa,
  criteriosAtivos,
  csvResultadoPesquisa,
  frotaTipoNoLocal,
  frotaTotalNoLocal,
  hashPesquisa,
  lerAnoParam,
  lerEstadoPesquisa,
  limparFiltrosPesquisa,
  nomeArquivoCsvPesquisa,
  quantidadeCriterios,
  removerCriterio,
  serializarAno,
  somarAnosNaFaixa,
  totalDimNoLocal,
  type DadosPesquisaExtras,
  type EstadoPesquisa,
} from "./pesquisa";
import { PRESETS_PESQUISA } from "./pesquisa";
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
    expect(limpo.local).toEqual({ tipo: "uf", uf: "SP" });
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

  it("buscaMapaDaPesquisa para cor e tipo", () => {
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
      anoFab: 2025,
    };
    expect(
      buscaMapaDaPesquisa(eAno, criteriosAtivos(eAno, { tipos, metaDim })),
    ).toBeNull();
  });
});

describe("presets", () => {
  it("aplica preset sem misturar filtros anteriores", () => {
    const atual: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      cor: "azul",
      tipo: "ONIBUS",
    };
    const p = PRESETS_PESQUISA.find((x) => x.id === "porsche-br")!;
    const e = aplicarPresetPesquisa(atual, p);
    expect(e.marca).toBe("porsche");
    expect(e.cor).toBeNull();
    expect(e.tipo).toBeNull();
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
