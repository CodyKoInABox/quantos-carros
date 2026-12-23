import { describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import {
  fracoesBarraComparativa,
  montarPayloadComparacaoEstados,
  montarPayloadComparacaoMunicipios,
  montarPayloadComparacaoRegioes,
  montarPayloadDueloModelos,
  nomeArquivoCartaoImagem,
  partesArquivoComparativo,
  renderizarCartaoComparativo,
  textoLiderancaComparativo,
  type PayloadCartaoComparativo,
} from "./cartao-imagem";

const dados = {
  meta: {
    mes_referencia: "2026-10",
    ufs: {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      PR: "Paraná",
      SC: "Santa Catarina",
      BA: "Bahia",
    },
    populacao: { ano: 2024 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
    senatran: { url: "", modificado_em: null },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 11_451_999 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_211_223 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_829_225 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 2_400_000 },
    "3500105": { nome: "Zerópolis", uf: "SP", populacao: 10_000 },
    "3300100": { nome: "Zerolândia", uf: "RJ", populacao: 10_000 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [8_000_000, 5_000_000, 1_500_000],
      "3304557": [3_000_000, 1_800_000, 700_000],
      "4106902": [1_592_345, 900_000, 300_000],
      "4205407": [400_000, 200_000, 100_000],
      "2927408": [1_200_000, 500_000, 450_000],
      "3500105": [0, 0, 0],
      "3300100": [0, 0, 0],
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
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    measureText: (t: string) => ({ width: t.length * 8 }) as TextMetrics,
  } as unknown as CanvasRenderingContext2D;
}

describe("partes e nome de arquivo comparativo", () => {
  it("monta comparacao-a-vs-b e duelo-a-vs-b", () => {
    expect(partesArquivoComparativo("comparacao", "São Paulo", "Rio")).toEqual([
      "comparacao",
      "São Paulo",
      "vs",
      "Rio",
    ]);
    expect(
      partesArquivoComparativo("duelo", "volkswagen-gol", "fiat-uno"),
    ).toEqual(["duelo", "volkswagen-gol", "vs", "fiat-uno"]);
  });

  it("gera slug seguro sem acentos", () => {
    expect(
      nomeArquivoCartaoImagem(
        ...partesArquivoComparativo(
          "comparacao",
          "São Paulo",
          "Rio de Janeiro",
        ),
      ),
    ).toBe("quantos-carros-comparacao-sao-paulo-vs-rio-de-janeiro.png");
    expect(
      nomeArquivoCartaoImagem(
        ...partesArquivoComparativo("duelo", "volkswagen-gol", "fiat-uno"),
      ),
    ).toBe("quantos-carros-duelo-volkswagen-gol-vs-fiat-uno.png");
  });

  it("trunca nomes de arquivo longos com segurança", () => {
    const longo = "a".repeat(200);
    const nome = nomeArquivoCartaoImagem(
      ...partesArquivoComparativo("comparacao", longo, longo),
    );
    expect(nome.startsWith("quantos-carros-")).toBe(true);
    expect(nome.endsWith(".png")).toBe(true);
    expect(nome.length).toBeLessThanOrEqual("quantos-carros-".length + 120 + 4);
  });
});

describe("liderança e barra proporcional", () => {
  it("indica líder e diferença", () => {
    expect(
      textoLiderancaComparativo("São Paulo", "Rio", 8_000_000, 3_000_000),
    ).toBe("São Paulo lidera · +5.000.000 veículos");
    expect(textoLiderancaComparativo("A", "B", 10, 40)).toBe(
      "B lidera · +30 veículos",
    );
  });

  it("trata empate e zero", () => {
    expect(textoLiderancaComparativo("A", "B", 100, 100)).toBe(
      "Empate · 100 veículos cada",
    );
    expect(textoLiderancaComparativo("A", "B", 0, 0)).toBe(
      "Empate · ambos com zero",
    );
  });

  it("calcula frações da barra (inclui empate em zero)", () => {
    expect(fracoesBarraComparativa(75, 25)).toEqual({ a: 0.75, b: 0.25 });
    expect(fracoesBarraComparativa(0, 0)).toEqual({ a: 0.5, b: 0.5 });
    expect(fracoesBarraComparativa(-10, 10)).toEqual({ a: 0, b: 1 });
  });
});

describe("montagem dos dados do cartão comparativo", () => {
  it("monta municípios A × B com KPIs reais", () => {
    const p = montarPayloadComparacaoMunicipios(
      dados,
      "3550308",
      "3304557",
      "claro",
    );
    expect(p).not.toBeNull();
    expect(p!.categoria).toBe("Comparação");
    expect(p!.titulo).toBe("São Paulo × Rio de Janeiro");
    expect(p!.lados).toHaveLength(2);
    expect(p!.lados[0]!.valorBarra).toBe(8_000_000);
    expect(p!.lados[1]!.valorBarra).toBe(3_000_000);
    expect(p!.lados[0]!.metricas[0]!.valor).toBe("8.000.000");
    expect(p!.lideranca).toContain("São Paulo lidera");
    expect(p!.referencia).toBe("SENATRAN · out/2026");
    expect(p!.partesArquivo).toEqual([
      "comparacao",
      "São Paulo",
      "vs",
      "Rio de Janeiro",
    ]);
    expect(nomeArquivoCartaoImagem(...p!.partesArquivo!)).toBe(
      "quantos-carros-comparacao-sao-paulo-vs-rio-de-janeiro.png",
    );
  });

  it("devolve null com município inválido ou iguais", () => {
    expect(
      montarPayloadComparacaoMunicipios(dados, "3550308", "0000000"),
    ).toBeNull();
    expect(
      montarPayloadComparacaoMunicipios(dados, "3550308", "3550308"),
    ).toBeNull();
  });

  it("monta empate e frota zero em municípios", () => {
    const p = montarPayloadComparacaoMunicipios(
      dados,
      "3500105",
      "3300100",
      "escuro",
    );
    expect(p).not.toBeNull();
    expect(p!.lados[0]!.valorBarra).toBe(0);
    expect(p!.lados[1]!.valorBarra).toBe(0);
    expect(p!.lideranca).toBe("Empate · ambos com zero");
    expect(p!.tema).toBe("escuro");
  });

  it("monta estados A × B", () => {
    const p = montarPayloadComparacaoEstados(dados, "SP", "RJ", "claro");
    expect(p).not.toBeNull();
    expect(p!.titulo).toBe("SP × RJ");
    expect(p!.subtitulo).toContain("Estados");
    expect(p!.lados[0]!.nome).toContain("São Paulo");
    expect(p!.lados[0]!.valorBarra).toBeGreaterThan(p!.lados[1]!.valorBarra);
    expect(p!.partesArquivo).toEqual(["comparacao", "SP", "vs", "RJ"]);
    expect(nomeArquivoCartaoImagem(...p!.partesArquivo!)).toBe(
      "quantos-carros-comparacao-sp-vs-rj.png",
    );
  });

  it("devolve null com UF inválida ou iguais", () => {
    expect(montarPayloadComparacaoEstados(dados, "SP", "XX")).toBeNull();
    expect(montarPayloadComparacaoEstados(dados, "sp", "SP")).toBeNull();
  });

  it("monta regiões A × B", () => {
    const p = montarPayloadComparacaoRegioes(dados, "sudeste", "sul", "claro");
    expect(p).not.toBeNull();
    expect(p!.titulo).toBe("Sudeste × Sul");
    expect(p!.lados[0]!.subtitulo).toMatch(/estados/);
    expect(p!.partesArquivo).toEqual(["comparacao", "sudeste", "vs", "sul"]);
    expect(nomeArquivoCartaoImagem(...p!.partesArquivo!)).toBe(
      "quantos-carros-comparacao-sudeste-vs-sul.png",
    );
  });

  it("devolve null com região inválida ou iguais", () => {
    expect(montarPayloadComparacaoRegioes(dados, "sudeste", "xyz")).toBeNull();
    expect(montarPayloadComparacaoRegioes(dados, "sul", "sul")).toBeNull();
  });

  it("monta duelo de modelos com UFs e municípios", () => {
    const p = montarPayloadDueloModelos({
      nomeA: "Volkswagen Gol",
      nomeB: "Fiat Uno",
      totalA: 4_000_000,
      totalB: 3_000_000,
      municipiosA: 4_500,
      municipiosB: 4_200,
      ufsPresentesA: 27,
      ufsPresentesB: 26,
      mes: "2026-10",
      parteArquivoA: "volkswagen-gol",
      parteArquivoB: "fiat-uno",
      tema: "claro",
    });
    expect(p).not.toBeNull();
    expect(p!.categoria).toBe("Duelo");
    expect(p!.titulo).toBe("Duelo: Volkswagen Gol × Fiat Uno");
    expect(p!.lados[0]!.metricas.map((m) => m.rotulo)).toEqual([
      "Frota no Brasil",
      "Municípios",
      "UFs com presença",
    ]);
    expect(p!.lados[0]!.metricas[2]!.valor).toBe("27");
    expect(p!.lados[1]!.metricas[2]!.valor).toBe("26");
    expect(p!.lideranca).toContain("Volkswagen Gol lidera");
    expect(nomeArquivoCartaoImagem(...p!.partesArquivo!)).toBe(
      "quantos-carros-duelo-volkswagen-gol-vs-fiat-uno.png",
    );
  });

  it("duelo empata e rejeita nomes vazios", () => {
    const empate = montarPayloadDueloModelos({
      nomeA: "A",
      nomeB: "B",
      totalA: 0,
      totalB: 0,
      municipiosA: 0,
      municipiosB: 0,
      ufsPresentesA: 0,
      ufsPresentesB: 0,
      mes: "2026-10",
    });
    expect(empate!.lideranca).toBe("Empate · ambos com zero");
    expect(
      montarPayloadDueloModelos({
        nomeA: "  ",
        nomeB: "B",
        totalA: 1,
        totalB: 2,
        municipiosA: 1,
        municipiosB: 1,
        ufsPresentesA: 1,
        ufsPresentesB: 1,
        mes: "2026-10",
      }),
    ).toBeNull();
  });
});

describe("renderização canvas comparativa", () => {
  function stubCanvas(): HTMLCanvasElement {
    const ctx = mockCtx();
    return {
      width: 0,
      height: 0,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
  }

  function amostra(): PayloadCartaoComparativo {
    return montarPayloadComparacaoMunicipios(
      dados,
      "3550308",
      "3304557",
      "claro",
    )!;
  }

  it("preenche canvas 2× 1200×630 no tema claro", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoComparativo(amostra(), canvas);
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const ctx = out.getContext("2d")!;
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled();
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("Quantos Carros");
    expect(textos.some((t) => String(t).includes("São Paulo"))).toBe(true);
    expect(textos.some((t) => String(t).includes("Frota"))).toBe(true);
  });

  it("renderiza duelo no tema escuro", () => {
    const p = montarPayloadDueloModelos({
      nomeA: "Gol",
      nomeB: "Uno",
      totalA: 100,
      totalB: 50,
      municipiosA: 10,
      municipiosB: 8,
      ufsPresentesA: 5,
      ufsPresentesB: 4,
      mes: "2026-10",
      tema: "escuro",
    })!;
    const canvas = stubCanvas();
    renderizarCartaoComparativo(p, canvas);
    const textos = (
      canvas.getContext("2d")!.fillText as ReturnType<typeof vi.fn>
    ).mock.calls.map((c) => c[0]);
    expect(textos).toContain("Quantos Carros");
    expect(textos).toContain("Duelo");
    expect(textos.some((t) => String(t).includes("Duelo:"))).toBe(true);
  });
});
