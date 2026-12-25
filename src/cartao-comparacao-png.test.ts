import { describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import { calcularComposicaoFrota } from "./composicao-frota";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  nomeArquivoCartao,
  segmentosComposicaoCartao,
} from "./cartao-resumo-png";
import {
  montarDadosCartaoComparacaoCidades,
  montarDadosCartaoComparacaoEstados,
  montarDadosCartaoComparacaoRegioes,
  partesArquivoComparacao,
  renderizarCartaoComparacaoCanvas,
  textoCrescimentoComparacao,
  tituloComparacao,
  type DadosCartaoComparacao,
} from "./cartao-comparacao-png";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      MG: "Minas Gerais",
      PR: "Paraná",
      SC: "Santa Catarina",
      RS: "Rio Grande do Sul",
      BA: "Bahia",
    },
    populacao: { ano: 2024 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 11_451_999 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_211_223 },
    "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2_315_560 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_829_225 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 1_139_000 },
    "4314902": { nome: "Porto Alegre", uf: "RS", populacao: 1_300_000 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 2_400_000 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHONETE", "CAMINHAO"],
    municipios: {
      "3550308": [8_000_000, 5_000_000, 1_500_000, 800_000, 200_000],
      "3304557": [3_000_000, 1_800_000, 700_000, 300_000, 100_000],
      "3106200": [1_800_000, 1_100_000, 400_000, 180_000, 60_000],
      "4106902": [1_592_345, 900_000, 300_000, 200_000, 80_000],
      "3509502": [900_000, 500_000, 200_000, 100_000, 50_000],
      "4314902": [1_000_000, 600_000, 200_000, 120_000, 40_000],
      "4205407": [400_000, 200_000, 100_000, 50_000, 20_000],
      "2927408": [1_200_000, 500_000, 450_000, 100_000, 50_000],
    },
  },
} as unknown as Dados;

function mockCtx(): CanvasRenderingContext2D {
  return {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textBaseline: "alphabetic",
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    measureText: (t: string) => ({ width: t.length * 8 }) as TextMetrics,
  } as unknown as CanvasRenderingContext2D;
}

describe("partes e nome de arquivo da comparação", () => {
  it("monta comparacao-a-vs-b e comparacao-a-vs-b-vs-c", () => {
    expect(partesArquivoComparacao(["São Paulo", "Rio de Janeiro"])).toEqual([
      "comparacao",
      "São Paulo",
      "vs",
      "Rio de Janeiro",
    ]);
    expect(partesArquivoComparacao(["SP", "RJ", "MG"])).toEqual([
      "comparacao",
      "SP",
      "vs",
      "RJ",
      "vs",
      "MG",
    ]);
  });

  it("gera slug sem acentos e com vs", () => {
    expect(
      nomeArquivoCartao(
        ...partesArquivoComparacao(["São Paulo", "Rio de Janeiro"]),
      ),
    ).toBe("quantos-carros-comparacao-sao-paulo-vs-rio-de-janeiro.png");
    expect(
      nomeArquivoCartao(...partesArquivoComparacao(["SP", "RJ", "MG"])),
    ).toBe("quantos-carros-comparacao-sp-vs-rj-vs-mg.png");
    expect(
      nomeArquivoCartao(
        ...partesArquivoComparacao(["sudeste", "nordeste", "sul"]),
      ),
    ).toBe("quantos-carros-comparacao-sudeste-vs-nordeste-vs-sul.png");
  });

  it("trunca nomes de arquivo longos com segurança", () => {
    const longo = "a".repeat(200);
    const nome = nomeArquivoCartao(
      ...partesArquivoComparacao([longo, longo, longo]),
    );
    expect(nome.startsWith("quantos-carros-")).toBe(true);
    expect(nome.endsWith(".png")).toBe(true);
    expect(nome.length).toBeLessThanOrEqual("quantos-carros-".length + 120 + 4);
  });
});

describe("montagem dos dados comparativos", () => {
  it("monta 2 e 3 cidades com composição e KPIs", () => {
    const dois = montarDadosCartaoComparacaoCidades(dados, [
      "3550308",
      "3304557",
    ]);
    expect(dois).not.toBeNull();
    expect(dois!.escopo).toBe("cidades");
    expect(dois!.itens).toHaveLength(2);
    expect(dois!.titulo).toBe("São Paulo × Rio de Janeiro");
    expect(dois!.itens[0]!.frotaTotal).toBe(8_000_000);
    expect(dois!.itens[0]!.composicao.length).toBeGreaterThan(0);
    expect(dois!.itens[0]!.cor).toBe("#1f6feb");
    expect(dois!.itens[1]!.cor).toBe("#d9480f");
    expect(dois!.partesArquivo).toEqual([
      "comparacao",
      "São Paulo",
      "vs",
      "Rio de Janeiro",
    ]);

    const tres = montarDadosCartaoComparacaoCidades(
      dados,
      ["3550308", "3304557", "3106200"],
      [
        { percentual: 42.1, anoDe: 2013, anoPara: 2026 },
        null,
        { percentual: 35.0, anoDe: 2013, anoPara: 2026 },
      ],
    );
    expect(tres!.itens).toHaveLength(3);
    expect(tres!.titulo).toContain("Belo Horizonte");
    expect(tres!.itens[0]!.crescimento?.percentual).toBeCloseTo(42.1);
    expect(tres!.itens[1]!.crescimento).toBeNull();
    expect(tres!.itens[2]!.cor).toBe("#8250df");
  });

  it("devolve null com menos de 2 cidades", () => {
    expect(montarDadosCartaoComparacaoCidades(dados, ["3550308"])).toBeNull();
    expect(montarDadosCartaoComparacaoCidades(dados, [])).toBeNull();
  });

  it("monta 2 e 3 estados com UF no arquivo", () => {
    const dois = montarDadosCartaoComparacaoEstados(dados, ["SP", "RJ"]);
    expect(dois).not.toBeNull();
    expect(dois!.escopo).toBe("estados");
    expect(dois!.itens).toHaveLength(2);
    expect(dois!.itens[0]!.nomeCurto).toBe("SP");
    expect(dois!.titulo).toBe("SP × RJ");
    expect(dois!.partesArquivo).toEqual(["comparacao", "SP", "vs", "RJ"]);

    const tres = montarDadosCartaoComparacaoEstados(dados, ["sp", "rj", "mg"]);
    expect(tres!.itens).toHaveLength(3);
    expect(nomeArquivoCartao(...tres!.partesArquivo)).toBe(
      "quantos-carros-comparacao-sp-vs-rj-vs-mg.png",
    );
  });

  it("monta 3 regiões com composição", () => {
    const d = montarDadosCartaoComparacaoRegioes(dados, [
      "sudeste",
      "nordeste",
      "sul",
    ]);
    expect(d).not.toBeNull();
    expect(d!.escopo).toBe("regioes");
    expect(d!.itens).toHaveLength(3);
    expect(d!.titulo).toBe("Sudeste × Nordeste × Sul");
    expect(d!.itens.every((i) => i.composicao.length > 0)).toBe(true);
    expect(d!.itens[0]!.subtitulo).toMatch(/estados/);
    expect(nomeArquivoCartao(...d!.partesArquivo)).toBe(
      "quantos-carros-comparacao-sudeste-vs-nordeste-vs-sul.png",
    );
  });

  it("calcula composições SENATRAN por item", () => {
    const d = montarDadosCartaoComparacaoCidades(dados, [
      "3550308",
      "3304557",
    ])!;
    const ids = d.itens[0]!.composicao.map((f) => f.id);
    expect(ids).toContain("automoveis");
    expect(ids).toContain("motos");
    const somaPct = d.itens[0]!.composicao.reduce(
      (a, f) => a + f.percentual,
      0,
    );
    expect(somaPct).toBeGreaterThan(99);
    expect(somaPct).toBeLessThanOrEqual(100.1);
  });
});

describe("texto de crescimento e título", () => {
  it("formata crescimento com seta espaçada", () => {
    expect(
      textoCrescimentoComparacao({
        percentual: 42.1,
        anoDe: 2013,
        anoPara: 2026,
      }),
    ).toBe("+42,1% (2013 → 2026)");
    expect(
      textoCrescimentoComparacao({
        percentual: -3.5,
        anoDe: 2015,
        anoPara: 2026,
      }),
    ).toBe("−3,5% (2015 → 2026)");
  });

  it("crescimento minúsculo positivo mantém sinal (sem piso de participação)", () => {
    expect(
      textoCrescimentoComparacao({
        percentual: 0.04,
        anoDe: 2013,
        anoPara: 2026,
      }),
    ).toBe("+0,0% (2013 → 2026)");
    expect(
      textoCrescimentoComparacao({
        percentual: 0,
        anoDe: 2013,
        anoPara: 2026,
      }),
    ).toBe("0,0% (2013 → 2026)");
  });

  it("legenda de composição (via segmentosComposicaoCartao) usa piso < 0,1%", () => {
    const segs = segmentosComposicaoCartao(
      calcularComposicaoFrota(
        { AUTOMOVEL: 999_960, MOTOCICLETA: 40 },
        1_000_000,
      ),
      "claro",
    );
    expect(segs.find((s) => s.id === "motos")!.texto).toBe("Motos < 0,1%");
    expect(segs.find((s) => s.id === "automoveis")!.texto).toBe(
      "Automóveis 100,0%",
    );
  });

  it("junta nomes com ×", () => {
    expect(tituloComparacao(["Sudeste", "Nordeste", "Sul"])).toBe(
      "Sudeste × Nordeste × Sul",
    );
  });
});

describe("renderização canvas comparativa (claro e escuro)", () => {
  function stubCanvas(): HTMLCanvasElement {
    const ctx = mockCtx();
    return {
      width: 0,
      height: 0,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
  }

  function amostra(n: 2 | 3): DadosCartaoComparacao {
    return montarDadosCartaoComparacaoCidades(
      dados,
      n === 2 ? ["3550308", "3304557"] : ["3550308", "3304557", "3106200"],
      Array.from({ length: n }, () => ({
        percentual: 40,
        anoDe: 2013,
        anoPara: 2026,
      })),
    )!;
  }

  it("preenche o canvas 2× 1200×630 no tema claro (3 itens)", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoComparacaoCanvas(canvas, amostra(3), "claro");
    expect(out.width).toBe(LARGURA_CARTAO * ESCALA_CARTAO);
    expect(out.height).toBe(ALTURA_CARTAO * ESCALA_CARTAO);
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const ctx = out.getContext("2d")!;
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled();
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("Quantos Carros · Comparação");
    expect(textos).toContain("Cidades");
    expect(textos).toContain("Composição da frota");
    expect(textos.some((t) => String(t).includes("São Paulo"))).toBe(true);
  });

  it("renderiza 2 itens no tema escuro com legenda compartilhada", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoComparacaoCanvas(canvas, amostra(2), "escuro");
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const ctx = out.getContext("2d")!;
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("Quantos Carros · Comparação");
    expect(textos).toContain("Automóveis");
    expect(textos).toContain("Motos");
  });

  it("renderiza regiões no tema claro", () => {
    const d = montarDadosCartaoComparacaoRegioes(dados, [
      "sudeste",
      "nordeste",
      "sul",
    ])!;
    const canvas = stubCanvas();
    renderizarCartaoComparacaoCanvas(canvas, d, "claro");
    const ctx = canvas.getContext("2d")!;
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("Regiões");
    expect(textos.some((t) => String(t).includes("Sudeste"))).toBe(true);
  });
});

describe("composição reutilizada", () => {
  it("bate com calcularComposicaoFrota direto", () => {
    const fatias = calcularComposicaoFrota(
      {
        AUTOMOVEL: 5_000_000,
        MOTOCICLETA: 1_500_000,
        CAMINHONETE: 800_000,
        CAMINHAO: 200_000,
        TOTAL: 8_000_000,
      },
      8_000_000,
    );
    const d = montarDadosCartaoComparacaoCidades(dados, [
      "3550308",
      "3304557",
    ])!;
    expect(d.itens[0]!.composicao.map((f) => f.id)).toEqual(
      fatias.map((f) => f.id),
    );
    expect(d.itens[0]!.composicao[0]!.quantidade).toBe(fatias[0]!.quantidade);
  });
});
