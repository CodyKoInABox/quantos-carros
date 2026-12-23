import { describe, expect, it, vi } from "vitest";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
} from "./cartao-resumo-png";
import {
  TOP_N_FAVORITAS,
  cabecalhoCartaoFavoritas,
  desenharCartaoFavoritas,
  nomeArquivoCartaoFavoritasPng,
  prepararCartaoFavoritasPng,
  rotuloContagemFavoritas,
  totaisCombinadosFavoritas,
  type DadosCartaoFavoritas,
} from "./cartao-favoritas-png";
import type { ItemResumoFavorita } from "./copiar-resumo";
import { SITE } from "./exportar-mapa-png";
import { formatarInteiro, formatarPorMil } from "./format";

function cidade(
  p: Partial<ItemResumoFavorita> &
    Pick<ItemResumoFavorita, "codigo" | "nome" | "uf" | "total">,
): ItemResumoFavorita {
  return {
    populacao: 0,
    porMil: null,
    ...p,
  };
}

function mockCtx() {
  return {
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((t: string) => ({ width: String(t).length * 8 })),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    arc: vi.fn(),
    font: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    textBaseline: "top",
    textAlign: "left",
  };
}

function stubCanvas(): HTMLCanvasElement {
  const ctx = mockCtx();
  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

const SP = cidade({
  codigo: "3550308",
  nome: "São Paulo",
  uf: "SP",
  total: 9_000_000,
  populacao: 12_000_000,
  porMil: (9_000_000 / 12_000_000) * 1000,
});
const RJ = cidade({
  codigo: "3304557",
  nome: "Rio de Janeiro",
  uf: "RJ",
  total: 4_000_000,
  populacao: 6_000_000,
  porMil: (4_000_000 / 6_000_000) * 1000,
});
const BH = cidade({
  codigo: "3106200",
  nome: "Belo Horizonte",
  uf: "MG",
  total: 1_500_000,
  populacao: 2_500_000,
  porMil: (1_500_000 / 2_500_000) * 1000,
});
const MES = "2026-10";

describe("rotuloContagemFavoritas / cabecalho", () => {
  it("singular e plural", () => {
    expect(rotuloContagemFavoritas(1)).toBe("1 cidade");
    expect(rotuloContagemFavoritas(3)).toBe("3 cidades");
    expect(cabecalhoCartaoFavoritas(1)).toBe(
      "Quantos Carros · Cidades favoritas (1 cidade)",
    );
    expect(cabecalhoCartaoFavoritas(12)).toBe(
      "Quantos Carros · Cidades favoritas (12 cidades)",
    );
  });
});

describe("nomeArquivoCartaoFavoritasPng", () => {
  it("gera quantos-carros-favoritas.png", () => {
    expect(nomeArquivoCartaoFavoritasPng()).toBe(
      "quantos-carros-favoritas.png",
    );
  });
});

describe("totaisCombinadosFavoritas", () => {
  it("soma frota e população e calcula taxa combinada", () => {
    const t = totaisCombinadosFavoritas([SP, RJ]);
    expect(t.frota).toBe(13_000_000);
    expect(t.populacao).toBe(18_000_000);
    expect(t.porMil).toBeCloseTo((13_000_000 / 18_000_000) * 1000, 5);
  });

  it("omite população zero e devolve porMil null quando nenhuma tem pop", () => {
    const soSemPop = [
      cidade({
        codigo: "1",
        nome: "A",
        uf: "SC",
        total: 100,
        populacao: 0,
      }),
    ];
    const t = totaisCombinadosFavoritas(soSemPop);
    expect(t.frota).toBe(100);
    expect(t.populacao).toBe(0);
    expect(t.porMil).toBeNull();
  });
});

describe("prepararCartaoFavoritasPng", () => {
  it("0 favoritas → null", () => {
    expect(prepararCartaoFavoritasPng([], MES)).toBeNull();
  });

  it("1 favorita: KPIs, 1 item e sem '+X outras'", () => {
    const d = prepararCartaoFavoritasPng([SP], MES);
    expect(d).not.toBeNull();
    expect(d!.cabecalho).toBe("Quantos Carros · Cidades favoritas (1 cidade)");
    expect(d!.subtitulo).toBe("outubro de 2026");
    expect(d!.itens).toHaveLength(1);
    expect(d!.itens[0]).toMatchObject({
      posicao: 1,
      nome: "São Paulo",
      uf: "SP",
      frota: 9_000_000,
      frotaTexto: formatarInteiro(9_000_000),
      porMilTexto: formatarPorMil((9_000_000 / 12_000_000) * 1000),
      fracao: 1,
    });
    expect(d!.outras).toBe(0);
    expect(d!.kpis[0].valor).toBe(formatarInteiro(9_000_000));
    expect(d!.kpis[1].valor).toBe(formatarInteiro(12_000_000));
    expect(d!.kpis[2].valor).toBe(
      formatarPorMil((9_000_000 / 12_000_000) * 1000),
    );
    expect(d!.arquivo).toBe("quantos-carros-favoritas.png");
    expect(d!.fonte).toContain("SENATRAN + IBGE");
    expect(d!.fonte).toContain(SITE);
  });

  it("3 favoritas: ordena por frota desc e KPIs combinados", () => {
    const d = prepararCartaoFavoritasPng([BH, SP, RJ], MES)!;
    expect(d.cabecalho).toContain("3 cidades");
    expect(d.itens.map((i) => i.nome)).toEqual([
      "São Paulo",
      "Rio de Janeiro",
      "Belo Horizonte",
    ]);
    expect(d.itens[0]!.fracao).toBe(1);
    expect(d.itens[1]!.fracao).toBeCloseTo(4_000_000 / 9_000_000, 5);
    expect(d.itens[2]!.fracao).toBeCloseTo(1_500_000 / 9_000_000, 5);
    expect(d.outras).toBe(0);

    const frota = 9_000_000 + 4_000_000 + 1_500_000;
    const pop = 12_000_000 + 6_000_000 + 2_500_000;
    expect(d.kpis[0].valor).toBe(formatarInteiro(frota));
    expect(d.kpis[1].valor).toBe(formatarInteiro(pop));
    expect(d.kpis[2].valor).toBe(formatarPorMil((frota / pop) * 1000));
  });

  it(">8 favoritas: top 8 e nota '+X outras'", () => {
    const muitas: ItemResumoFavorita[] = [];
    for (let i = 0; i < 11; i++) {
      muitas.push(
        cidade({
          codigo: String(4100000 + i),
          nome: `Cidade ${i}`,
          uf: "PR",
          total: (11 - i) * 10_000,
          populacao: 100_000,
          porMil: ((11 - i) * 10_000) / 100,
        }),
      );
    }
    const d = prepararCartaoFavoritasPng(muitas, MES)!;
    expect(d.itens).toHaveLength(TOP_N_FAVORITAS);
    expect(d.itens).toHaveLength(8);
    expect(d.outras).toBe(3);
    expect(d.itens[0]!.nome).toBe("Cidade 0");
    expect(d.itens[0]!.frota).toBe(110_000);
    expect(d.itens[7]!.nome).toBe("Cidade 7");
    expect(d.cabecalho).toContain("11 cidades");
    expect(d.kpis[0].valor).toBe(
      formatarInteiro(muitas.reduce((s, c) => s + c.total, 0)),
    );
  });

  it("cidade sem população omite taxa na linha e no KPI combinado se todas sem pop", () => {
    const sem = cidade({
      codigo: "4202404",
      nome: "Blumenau",
      uf: "SC",
      total: 200_000,
      populacao: 0,
      porMil: null,
    });
    const d = prepararCartaoFavoritasPng([sem], MES)!;
    expect(d.itens[0]!.porMilTexto).toBeNull();
    expect(d.kpis[1].valor).toBe("–");
    expect(d.kpis[2].valor).toBe("–");
  });
});

describe("desenharCartaoFavoritas", () => {
  function amostra(
    parcial: Partial<DadosCartaoFavoritas> = {},
  ): DadosCartaoFavoritas {
    return {
      cabecalho: "Quantos Carros · Cidades favoritas (3 cidades)",
      subtitulo: "outubro de 2026",
      kpis: [
        { rotulo: "Frota combinada", valor: "14.500.000", detalhe: "veículos" },
        {
          rotulo: "População combinada",
          valor: "20.500.000",
          detalhe: "habitantes",
        },
        {
          rotulo: "Veículos / 1.000 hab.",
          valor: "707,3",
          detalhe: "combinado",
        },
      ],
      itens: [
        {
          posicao: 1,
          nome: "São Paulo",
          uf: "SP",
          frota: 9_000_000,
          frotaTexto: "9.000.000",
          porMilTexto: "750",
          fracao: 1,
        },
        {
          posicao: 2,
          nome: "Rio de Janeiro",
          uf: "RJ",
          frota: 4_000_000,
          frotaTexto: "4.000.000",
          porMilTexto: "666,7",
          fracao: 0.44,
        },
        {
          posicao: 3,
          nome: "Belo Horizonte",
          uf: "MG",
          frota: 1_500_000,
          frotaTexto: "1.500.000",
          porMilTexto: "600",
          fracao: 0.17,
        },
      ],
      outras: 0,
      fonte: `SENATRAN + IBGE · out/2026 · ${SITE}`,
      arquivo: "quantos-carros-favoritas.png",
      ...parcial,
    };
  }

  it("preenche o canvas 2× 1200×630 nos temas claro e escuro", () => {
    for (const tema of ["claro", "escuro"] as const) {
      const canvas = stubCanvas();
      const out = desenharCartaoFavoritas(amostra(), tema, canvas);
      expect(out.width).toBe(LARGURA_CARTAO * ESCALA_CARTAO);
      expect(out.height).toBe(ALTURA_CARTAO * ESCALA_CARTAO);
      expect(out.width).toBe(2400);
      expect(out.height).toBe(1260);
      const ctx = out.getContext("2d")!;
      expect(ctx.fillRect).toHaveBeenCalled();
      const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
        (c) => c[0],
      );
      expect(textos).toContain(
        "Quantos Carros · Cidades favoritas (3 cidades)",
      );
      expect(textos).toContain("Frota combinada");
      expect(textos).toContain("População combinada");
      expect(textos.some((t) => String(t).includes("São Paulo"))).toBe(true);
      expect(textos.some((t) => String(t).includes("9.000.000"))).toBe(true);
      expect(textos).toContain(amostra().fonte);
    }
  });

  it("mostra '+X outras' quando houver truncamento", () => {
    const canvas = stubCanvas();
    desenharCartaoFavoritas(amostra({ outras: 4 }), "claro", canvas);
    const ctx = canvas.getContext("2d")!;
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("+4 outras");
  });

  it("usa paleta distinta entre claro e escuro (fundo)", () => {
    const fillsC: string[] = [];
    const fillsE: string[] = [];
    const c2 = stubCanvas();
    const e2 = stubCanvas();
    const ctxC2 = c2.getContext("2d")!;
    const ctxE2 = e2.getContext("2d")!;
    Object.defineProperty(ctxC2, "fillStyle", {
      set(v: string) {
        fillsC.push(String(v));
      },
      get() {
        return fillsC[fillsC.length - 1] ?? "";
      },
    });
    Object.defineProperty(ctxE2, "fillStyle", {
      set(v: string) {
        fillsE.push(String(v));
      },
      get() {
        return fillsE[fillsE.length - 1] ?? "";
      },
    });
    desenharCartaoFavoritas(amostra(), "claro", c2);
    desenharCartaoFavoritas(amostra(), "escuro", e2);
    expect(fillsC).toContain("#ffffff");
    expect(
      fillsE.some((c) => c === "#0b1220" || c === "#152033" || c === "#111827"),
    ).toBe(true);
    expect(fillsC).not.toEqual(fillsE);
  });
});
