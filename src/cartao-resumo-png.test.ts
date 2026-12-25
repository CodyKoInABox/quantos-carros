import { describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import { calcularComposicaoFrota } from "./composicao-frota";
import { slug } from "./exportar-mapa-png";
import { lugarEstado, lugarRegiao, regiaoPorSlug } from "./regiao-estado";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  formatarKpiCrescimento,
  kpiDestaqueComposicao,
  montarDadosCartaoLugar,
  montarDadosCartaoMunicipio,
  nomeArquivoCartao,
  renderizarCartaoResumoCanvas,
  segmentosComposicaoCartao,
  textoFonteCartao,
  truncarTextoCanvas,
  type DadosCartaoResumo,
} from "./cartao-resumo-png";

const dados = {
  meta: {
    ufs: { SP: "São Paulo", PR: "Paraná", SC: "Santa Catarina" },
    populacao: { ano: 2024 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 11_451_999 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 1_139_000 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_829_225 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHONETE", "CAMINHAO"],
    municipios: {
      "3550308": [8_000_000, 5_000_000, 1_500_000, 800_000, 200_000],
      "3509502": [900_000, 500_000, 200_000, 100_000, 50_000],
      "4106902": [1_592_345, 900_000, 300_000, 200_000, 80_000],
      "4205407": [400_000, 200_000, 100_000, 50_000, 20_000],
    },
  },
} as unknown as Dados;

function mockCtx(): CanvasRenderingContext2D {
  const medidas = new Map<string, number>();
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
    measureText: (t: string) => {
      const w = medidas.get(t) ?? t.length * 8;
      return { width: w } as TextMetrics;
    },
    // usado só em truncarTextoCanvas nos testes diretos
    _setLargura: (t: string, w: number) => medidas.set(t, w),
  } as unknown as CanvasRenderingContext2D & {
    _setLargura: (t: string, w: number) => void;
  };
}

describe("nome do arquivo", () => {
  it("gera slug sem acentos", () => {
    expect(slug("Curitiba")).toBe("curitiba");
    expect(slug("São Paulo")).toBe("sao-paulo");
    expect(slug("Região Sul")).toBe("regiao-sul");
  });

  it("usa o prefixo quantos-carros- com exemplos das páginas", () => {
    expect(nomeArquivoCartao("Curitiba", "PR")).toBe(
      "quantos-carros-curitiba-pr.png",
    );
    expect(nomeArquivoCartao("SP")).toBe("quantos-carros-sp.png");
    expect(nomeArquivoCartao("sul")).toBe("quantos-carros-sul.png");
    expect(nomeArquivoCartao("Brasil")).toBe("quantos-carros-brasil.png");
    expect(nomeArquivoCartao("")).toBe("quantos-carros-cartao.png");
  });
});

describe("fonte e botão", () => {
  it("monta o rodapé no formato do cartão", () => {
    expect(textoFonteCartao("outubro de 2026")).toBe(
      "SENATRAN + IBGE · out/2026 · codykoinabox.github.io/quantos-carros",
    );
  });

  it("expõe os botões Baixar e Copiar no mesmo estilo dos demais", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain("data-copiar-cartao");
    expect(html).toContain("Copiar imagem");
    expect(html).toContain("copiar-link");
    expect(html).toContain("baixar-cartao");
    expect(html).toContain("copiar-cartao");
    expect(html).toContain("aria-label=");
    expect(html).toContain("data-cartao-png-status");
    expect(html).toContain('aria-live="polite"');
  });
});

describe("montagem de KPIs / dados", () => {
  it("monta o cartão do município com título, subtítulo e 4 KPIs", () => {
    const d = montarDadosCartaoMunicipio(dados, "4106902");
    expect(d).not.toBeNull();
    expect(d!.titulo).toBe("Curitiba — PR");
    expect(d!.subtitulo).toContain("Paraná");
    expect(d!.subtitulo).toContain("Região Sul");
    expect(d!.subtitulo).toContain("1.829.225 hab.");
    expect(d!.kpis).toHaveLength(4);
    expect(d!.kpis[0]).toMatchObject({
      rotulo: "Frota total",
      valor: "1.592.345",
    });
    expect(d!.kpis[1].rotulo).toMatch(/1\.000 hab/);
    expect(d!.kpis[2].rotulo).toMatch(/Posição/);
    expect(d!.partesArquivo).toEqual(["Curitiba", "PR"]);
    expect(d!.composicao.length).toBeGreaterThan(0);
  });

  it("usa crescimento quando informado", () => {
    const d = montarDadosCartaoMunicipio(dados, "4106902", {
      crescimento: { percentual: 42.1, anoDe: 2013, anoPara: 2026 },
    });
    expect(d!.kpis[3]).toEqual({
      rotulo: "Crescimento",
      valor: "+42,1%",
      detalhe: "(2013→2026)",
    });
  });

  it("crescimento minúsculo positivo mantém sinal (sem piso < 0,1%)", () => {
    const kpi = formatarKpiCrescimento({
      percentual: 0.04,
      anoDe: 2013,
      anoPara: 2026,
    });
    expect(kpi.valor).toBe("+0,0%");
    expect(kpi.valor).not.toContain("< 0,1%");
  });

  it("cai no destaque de composição sem crescimento", () => {
    const kpi = formatarKpiCrescimento({
      percentual: -3.5,
      anoDe: 2013,
      anoPara: 2026,
    });
    expect(kpi.valor).toBe("−3,5%");
    const fatias = calcularComposicaoFrota(
      { AUTOMOVEL: 100, MOTOCICLETA: 200 },
      300,
    );
    const destaque = kpiDestaqueComposicao(fatias, null, null);
    expect(destaque.rotulo).toBe("Motos");
    expect(destaque.valor).toContain("% da frota");
  });

  it("monta estado, região e Brasil", () => {
    const sp = montarDadosCartaoLugar(dados, lugarEstado("SP", dados.meta.ufs));
    expect(sp.titulo).toBe("São Paulo (SP)");
    expect(sp.partesArquivo).toEqual(["SP"]);
    expect(sp.kpis[2].rotulo).toBe("Municípios");
    expect(sp.kpis[2].valor).toBe("2");

    const sul = montarDadosCartaoLugar(
      dados,
      lugarRegiao(regiaoPorSlug("sul")!),
    );
    expect(sul.titulo).toBe("Região Sul");
    expect(sul.partesArquivo).toEqual(["sul"]);
    expect(sul.subtitulo).toContain("estados");

    const br = montarDadosCartaoLugar(dados, {
      tipo: "brasil",
      chave: "BR",
      chaveHistorico: "BR",
      nome: "Brasil",
      ufs: Object.keys(dados.meta.ufs),
    });
    expect(br.titulo).toBe("Brasil");
    expect(br.partesArquivo).toEqual(["brasil"]);
    expect(br.kpis[2].rotulo).toBe("Municípios");
  });

  it("devolve null para município inexistente", () => {
    expect(montarDadosCartaoMunicipio(dados, "9999999")).toBeNull();
  });
});

describe("segmentos da composição", () => {
  it("omite zeros, usa rótulos curtos e cores do tema", () => {
    const fatias = calcularComposicaoFrota(
      {
        AUTOMOVEL: 650,
        MOTOCICLETA: 170,
        CAMINHONETE: 100,
        CAMINHAO: 60,
        REBOQUE: 20,
      },
      1000,
    );
    const claro = segmentosComposicaoCartao(fatias, "claro");
    expect(claro.map((s) => s.id)).toEqual([
      "automoveis",
      "motos",
      "caminhonetes",
      "caminhoes",
      "outros",
    ]);
    expect(claro[0]!.rotulo).toBe("Automóveis");
    expect(claro[1]!.rotulo).toBe("Motos");
    expect(claro[3]!.rotulo).toBe("Pesados e ônibus");
    expect(claro[0]!.cor).toBe("#0072b2");
    expect(claro[0]!.texto).toContain("%");

    const soAutos = segmentosComposicaoCartao(
      calcularComposicaoFrota({ AUTOMOVEL: 100 }, 100),
      "escuro",
    );
    expect(soAutos).toHaveLength(1);
    expect(soAutos[0]!.cor).toBe("#56b4e9");
  });

  it("participação positiva < 0,1% vira < 0,1% (zero omitido; normais ok)", () => {
    const segs = segmentosComposicaoCartao(
      calcularComposicaoFrota(
        { AUTOMOVEL: 999_960, MOTOCICLETA: 40 },
        1_000_000,
      ),
      "claro",
    );
    const motos = segs.find((s) => s.id === "motos")!;
    expect(motos.texto).toBe("Motos < 0,1%");
    expect(motos.texto).not.toContain("%%");
    expect(segs.find((s) => s.id === "automoveis")!.texto).toBe(
      "Automóveis 100,0%",
    );

    const soAutos = segmentosComposicaoCartao(
      calcularComposicaoFrota({ AUTOMOVEL: 100 }, 100),
      "claro",
    );
    expect(soAutos).toHaveLength(1);
    expect(soAutos[0]!.texto).toBe("Automóveis 100,0%");
    expect(soAutos[0]!.texto).not.toContain("< 0,1%");

    const destaque = kpiDestaqueComposicao(
      calcularComposicaoFrota(
        { AUTOMOVEL: 999_960, MOTOCICLETA: 40 },
        1_000_000,
      ),
      null,
      null,
    );
    expect(destaque.valor).toBe("100,0% da frota");
  });
});

describe("truncamento de títulos", () => {
  it("mantém texto curto e corta com reticências o longo", () => {
    const ctx = mockCtx() as CanvasRenderingContext2D & {
      _setLargura: (t: string, w: number) => void;
    };
    expect(truncarTextoCanvas(ctx, "Curitiba — PR", 500)).toBe("Curitiba — PR");
    ctx._setLargura(
      "Município Com Nome Extremamente Longo Para Caber — XX",
      900,
    );
    const curto = truncarTextoCanvas(
      ctx,
      "Município Com Nome Extremamente Longo Para Caber — XX",
      80,
    );
    expect(curto.endsWith("…")).toBe(true);
    expect(curto.length).toBeLessThan(
      "Município Com Nome Extremamente Longo Para Caber — XX".length,
    );
  });
});

describe("renderização canvas (claro e escuro)", () => {
  function stubCanvas(): HTMLCanvasElement {
    const ctx = mockCtx();
    return {
      width: 0,
      height: 0,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
  }

  const amostra: DadosCartaoResumo = {
    titulo: "Curitiba — PR",
    subtitulo: "Paraná · Região Sul · 1.829.225 hab.",
    kpis: [
      { rotulo: "Frota total", valor: "1.592.345" },
      { rotulo: "Veículos / 1.000 hab.", valor: "870,5" },
      {
        rotulo: "Posição no Brasil",
        valor: "8º",
        detalhe: "de 5.570 · 1º em PR",
      },
      {
        rotulo: "Crescimento",
        valor: "+42,1%",
        detalhe: "(2013→2026)",
      },
    ],
    composicao: calcularComposicaoFrota(
      {
        AUTOMOVEL: 650,
        MOTOCICLETA: 170,
        CAMINHONETE: 100,
        CAMINHAO: 60,
        REBOQUE: 20,
      },
      1000,
    ),
    fonte: textoFonteCartao("outubro de 2026"),
    partesArquivo: ["Curitiba", "PR"],
  };

  it("preenche o canvas em 2× 1200×630 no tema claro", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoResumoCanvas(canvas, amostra, "claro");
    expect(out.width).toBe(LARGURA_CARTAO * ESCALA_CARTAO);
    expect(out.height).toBe(ALTURA_CARTAO * ESCALA_CARTAO);
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const ctx = out.getContext("2d")!;
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it("renderiza também no tema escuro", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoResumoCanvas(canvas, amostra, "escuro");
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const ctx = out.getContext("2d")!;
    expect(ctx.fillText).toHaveBeenCalled();
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("Quantos Carros");
    expect(textos).toContain("Curitiba — PR");
    expect(textos).toContain("Composição da frota");
  });
});
