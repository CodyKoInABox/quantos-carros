import { describe, expect, it, vi } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  CORES_CARTAO_VISUAL,
  ajustarTextoCartao,
  desenharRodapeCartao,
  desenharRotuloListaCartao,
  desenharTituloCartao,
  iniciarCartaoVisual,
  quebrarLinhasCartao,
  truncarTextoCartao,
  type AreaPainelCartao,
} from "./cartao-visual";

function mockCtx(larguraPorChar = 8): CanvasRenderingContext2D & {
  _set: (t: string, w: number) => void;
  _fillTexts: string[];
} {
  const medidas = new Map<string, number>();
  const fillTexts: string[] = [];
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: '700 36px "Segoe UI"',
    textBaseline: "top" as CanvasTextBaseline,
    textAlign: "left" as CanvasTextAlign,
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn((t: string) => {
      fillTexts.push(String(t));
    }),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    createLinearGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),
    measureText: (t: string) => {
      if (medidas.has(t)) return { width: medidas.get(t)! } as TextMetrics;
      // Largura sensível ao px da fonte → permite testar redução adaptativa.
      const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
      const px = m ? Number(m[1]) : 16;
      const fator = (px / 16) * (larguraPorChar / 8);
      return { width: String(t).length * 8 * fator } as TextMetrics;
    },
    _set: (t: string, w: number) => medidas.set(t, w),
    get _fillTexts() {
      return fillTexts;
    },
  };
  return ctx as unknown as CanvasRenderingContext2D & {
    _set: (t: string, w: number) => void;
    _fillTexts: string[];
  };
}

describe("truncarTextoCartao", () => {
  it("mantém texto que cabe e trunca com …", () => {
    const ctx = mockCtx();
    expect(truncarTextoCartao(ctx, "Curitiba — PR", 500)).toBe("Curitiba — PR");
    const curto = truncarTextoCartao(
      ctx,
      "Vila Bela da Santíssima Trindade — MT",
      80,
    );
    expect(curto.endsWith("…")).toBe(true);
    expect(ctx.measureText(curto).width).toBeLessThanOrEqual(80);
  });
});

describe("quebrarLinhasCartao", () => {
  it("quebra municípios longos sem invadir a largura", () => {
    const ctx = mockCtx(10);
    const nome = "São José do Vale do Rio Preto — RJ";
    const linhas = quebrarLinhasCartao(ctx, nome, 140, 2);
    expect(linhas.length).toBeGreaterThanOrEqual(1);
    expect(linhas.length).toBeLessThanOrEqual(2);
    for (const l of linhas) {
      expect(ctx.measureText(l).width).toBeLessThanOrEqual(140);
    }
  });

  it("trunca a última linha com reticências quando ainda extrapola", () => {
    const ctx = mockCtx(10);
    const nome =
      "Vila Bela da Santíssima Trindade do Extremo Oeste Amazônico — MT";
    const linhas = quebrarLinhasCartao(ctx, nome, 100, 2);
    expect(linhas).toHaveLength(2);
    expect(linhas[1]!.endsWith("…")).toBe(true);
  });
});

describe("ajustarTextoCartao", () => {
  it("mantém fonte máxima quando o nome curto cabe", () => {
    const ctx = mockCtx();
    const r = ajustarTextoCartao(ctx, "São Paulo — SP", 600, {
      pxMax: 40,
      pxMin: 20,
      maxLinhas: 2,
    });
    expect(r.px).toBe(40);
    expect(r.linhas).toEqual(["São Paulo — SP"]);
  });

  it("reduz a fonte antes de truncar nomes longos de município", () => {
    const ctx = mockCtx(10);
    const nome = "São José do Vale do Rio Preto — RJ";
    const largura = 280;
    const r = ajustarTextoCartao(ctx, nome, largura, {
      pxMax: 40,
      pxMin: 20,
      maxLinhas: 2,
      passo: 2,
    });
    expect(r.px).toBeLessThan(40);
    expect(r.px).toBeGreaterThanOrEqual(20);
    expect(r.linhas.every((l) => !l.endsWith("…"))).toBe(true);
    for (const l of r.linhas) {
      expect(ctx.measureText(l).width).toBeLessThanOrEqual(largura);
    }
  });

  it("trunca com … no piso de fonte para marca/modelo longos", () => {
    const ctx = mockCtx(12);
    const nome =
      "Automobili Lamborghini Super Trofeo Stradale Edição Limitada Extrema";
    const r = ajustarTextoCartao(ctx, nome, 90, {
      peso: "600",
      pxMax: 28,
      pxMin: 18,
      maxLinhas: 1,
      passo: 1,
    });
    expect(r.px).toBe(18);
    expect(r.linhas).toHaveLength(1);
    expect(r.linhas[0]!.endsWith("…")).toBe(true);
    expect(ctx.measureText(r.linhas[0]!).width).toBeLessThanOrEqual(90);
  });
});

describe("desenharTituloCartao / desenharRodapeCartao", () => {
  function areaDe(ctx: CanvasRenderingContext2D): AreaPainelCartao {
    return iniciarCartaoVisual(ctx, "claro", 2400, 1260, 2);
  }

  it("desenha título longo de município sem cortar o badge lateral", () => {
    const ctx = mockCtx(10);
    const area = areaDe(ctx);
    desenharTituloCartao(
      ctx,
      area,
      area.y0,
      "Vila Bela da Santíssima Trindade — MT",
      36,
      2,
    );
    expect(ctx._fillTexts.length).toBeGreaterThan(0);
    for (const t of ctx._fillTexts) {
      expect(ctx.measureText(t).width).toBeLessThanOrEqual(area.util + 1);
    }
  });

  it("mantém rodapé de fonte legível e alinhado (mês de competência)", () => {
    const ctx = mockCtx();
    const area = areaDe(ctx);
    const fonte = "Fonte: SENATRAN • outubro de 2026";
    desenharRodapeCartao(ctx, area, fonte);
    expect(ctx._fillTexts).toContain(fonte);
    expect(ctx.textBaseline).toBe("bottom");
  });

  it("reduz fonte do rodapé antes de truncar quando esquerda+direita apertam", () => {
    const ctx = mockCtx(10);
    const area = areaDe(ctx);
    const esquerda =
      "Fonte: SENATRAN • outubro de 2026 · codykoinabox.github.io/quantos-carros";
    const direita = "codykoinabox.github.io/quantos-carros";
    desenharRodapeCartao(ctx, area, esquerda, direita);
    // Divisor + 2 textos (esquerda/direita).
    expect(ctx._fillTexts.length).toBe(2);
    const fontePx = Number(/(\d+)px/.exec(ctx.font)?.[1] ?? 0);
    expect(fontePx).toBeGreaterThanOrEqual(18); // 9 * s=2
    expect(fontePx).toBeLessThanOrEqual(22); // 11 * s=2
  });

  it("rodapé desenha divisor sutil acima da atribuição SENATRAN", () => {
    const ctx = mockCtx();
    const area = areaDe(ctx);
    desenharRodapeCartao(ctx, area, "Fonte: SENATRAN • outubro de 2026");
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx._fillTexts).toContain("Fonte: SENATRAN • outubro de 2026");
  });
});

describe("desenharRotuloListaCartao", () => {
  it("mantém município curto intacto", () => {
    const ctx = mockCtx();
    const cores = CORES_CARTAO_VISUAL.claro;
    const out = desenharRotuloListaCartao(
      ctx,
      "1. Curitiba (PR)",
      0,
      20,
      400,
      cores,
      2,
      14,
    );
    expect(out).toBe("1. Curitiba (PR)");
    expect(ctx._fillTexts).toContain("1. Curitiba (PR)");
  });

  it("reduz fonte ou trunca nomes longos de município/modelo com …", () => {
    const ctx = mockCtx(12);
    const cores = CORES_CARTAO_VISUAL.claro;
    const nome =
      "1. Vila Bela da Santíssima Trindade (MT) — Super Trofeo Stradale";
    const largura = 120;
    const out = desenharRotuloListaCartao(
      ctx,
      nome,
      0,
      20,
      largura,
      cores,
      2,
      14,
    );
    expect(out.length).toBeGreaterThan(0);
    expect(ctx.measureText(out).width).toBeLessThanOrEqual(largura);
    // No piso, deve caber (com ou sem reticências).
    expect(out === nome || out.endsWith("…")).toBe(true);
  });
});

describe("CORES_CARTAO_VISUAL (contraste AA)", () => {
  it("texto, suave e badge passam AA no claro e no escuro", () => {
    for (const tema of ["claro", "escuro"] as const) {
      const c = CORES_CARTAO_VISUAL[tema];
      expect(razaoContraste(c.texto, c.painel)!).toBeGreaterThanOrEqual(
        CONTRASTE_AA_NORMAL,
      );
      expect(razaoContraste(c.textoSuave, c.painel)!).toBeGreaterThanOrEqual(
        CONTRASTE_AA_NORMAL,
      );
      expect(
        razaoContraste(c.badgeTexto, c.badgeFundo)!,
      ).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
    }
  });
});
