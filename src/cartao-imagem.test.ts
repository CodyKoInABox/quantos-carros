import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { Dados } from "./dados";
import { botaoCartaoImagem } from "./cartao-imagem-botao";
import {
  compartilharOuBaixarPng,
  gerarECompartilharCartao,
  montarPayloadDaRota,
  montarPayloadMm,
  montarPayloadMunicipio,
  montarPayloadPesquisa,
  montarPayloadTerritorio,
  nomeArquivoCartaoImagem,
  quebrarLinhasTitulo,
  referenciaSenatran,
  renderizarCartaoImagem,
  TEXTO_IMAGEM_BAIXADA,
  type PayloadCartaoImagem,
} from "./cartao-imagem";
import { lugarEstado, lugarRegiao, regiaoPorSlug } from "./regiao-estado";
import * as toast from "./toast";

const dados = {
  meta: {
    mes_referencia: "2026-10",
    ufs: { SP: "São Paulo", PR: "Paraná", SC: "Santa Catarina" },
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
    "3509502": { nome: "Campinas", uf: "SP", populacao: 1_139_000 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_829_225 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [8_000_000, 5_000_000, 1_500_000],
      "3509502": [900_000, 500_000, 200_000],
      "4106902": [1_592_345, 900_000, 300_000],
      "4205407": [400_000, 200_000, 100_000],
    },
  },
} as unknown as Dados;

function mockCtx(
  larguraPorChar = 8,
): CanvasRenderingContext2D & { _set: (t: string, w: number) => void } {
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
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    measureText: (t: string) => {
      const w = medidas.get(t) ?? t.length * larguraPorChar;
      return { width: w } as TextMetrics;
    },
    _set: (t: string, w: number) => medidas.set(t, w),
  } as unknown as CanvasRenderingContext2D & {
    _set: (t: string, w: number) => void;
  };
}

describe("nome de arquivo sanitizado", () => {
  it("gera slug sem acentos e com prefixo quantos-carros-", () => {
    expect(nomeArquivoCartaoImagem("São Paulo", "SP")).toBe(
      "quantos-carros-sao-paulo-sp.png",
    );
    expect(nomeArquivoCartaoImagem("Região Sul")).toBe(
      "quantos-carros-regiao-sul.png",
    );
    expect(nomeArquivoCartaoImagem("")).toBe("quantos-carros-cartao.png");
  });

  it("referencia SENATRAN curta", () => {
    expect(referenciaSenatran("2026-10")).toBe("SENATRAN · out/2026");
  });
});

describe("quebra de linha de títulos longos", () => {
  it("mantém título curto em uma linha", () => {
    const ctx = mockCtx();
    expect(quebrarLinhasTitulo(ctx, "São Paulo · SP", 400)).toEqual([
      "São Paulo · SP",
    ]);
  });

  it("quebra em duas linhas e trunca com reticências", () => {
    const ctx = mockCtx(10);
    const titulo =
      "Nome Extremamente Longo De Um Município Imaginário Com Muitas Palavras";
    const linhas = quebrarLinhasTitulo(ctx, titulo, 120, 2);
    expect(linhas.length).toBe(2);
    expect(linhas[1]!.endsWith("…")).toBe(true);
    for (const l of linhas) {
      expect(ctx.measureText(l).width).toBeLessThanOrEqual(120);
    }
  });

  it("trunca palavra única maior que a largura", () => {
    const ctx = mockCtx(10);
    const linhas = quebrarLinhasTitulo(ctx, "Supercalifragilistico", 50, 1);
    expect(linhas).toHaveLength(1);
    expect(linhas[0]!.endsWith("…")).toBe(true);
  });
});

describe("montagem de payload real por tipo de página", () => {
  it("município: categoria, título, subtítulo e KPIs oficiais", () => {
    const p = montarPayloadMunicipio(dados, "3550308", "claro");
    expect(p).not.toBeNull();
    expect(p!.categoria).toBe("Município");
    expect(p!.titulo).toBe("São Paulo · SP");
    expect(p!.subtitulo).toContain("Região Sudeste");
    expect(p!.subtitulo).toContain("11.451.999 habitantes");
    expect(p!.referencia).toBe("SENATRAN · out/2026");
    expect(p!.metricas.length).toBeGreaterThanOrEqual(2);
    expect(p!.metricas.length).toBeLessThanOrEqual(4);
    expect(p!.metricas[0]).toMatchObject({
      rotulo: "Frota total",
      valor: "8.000.000",
    });
    expect(p!.partesArquivo).toEqual(["São Paulo", "SP"]);
  });

  it("Brasil / estado / região", () => {
    const br = montarPayloadTerritorio(
      dados,
      {
        tipo: "brasil",
        chave: "BR",
        chaveHistorico: "BR",
        nome: "Brasil",
        ufs: Object.keys(dados.meta.ufs),
      },
      "claro",
    );
    expect(br.categoria).toBe("Brasil");
    expect(br.titulo).toBe("Brasil");
    expect(br.metricas[0]!.valor).toMatch(/\d/);

    const sp = montarPayloadTerritorio(
      dados,
      lugarEstado("SP", dados.meta.ufs),
      "escuro",
    );
    expect(sp.categoria).toBe("Estado");
    expect(sp.titulo).toContain("SP");
    expect(sp.tema).toBe("escuro");

    const sul = regiaoPorSlug("sul")!;
    const reg = montarPayloadTerritorio(dados, lugarRegiao(sul), "claro");
    expect(reg.categoria).toBe("Região");
    expect(reg.titulo).toBe("Região Sul");
  });

  it("modelo / marca", () => {
    const marca = montarPayloadMm({
      tipo: "marca",
      titulo: "Ferrari",
      subtitulo: "1ª no ranking de exclusivos",
      total: 12_345,
      frotaBrasil: 100_000_000,
      municipios: 200,
      posicao: 1,
      mes: "2026-10",
      partesArquivo: ["marca", "ferrari"],
      tema: "claro",
    });
    expect(marca.categoria).toBe("Marca");
    expect(marca.titulo).toBe("Ferrari");
    expect(marca.metricas[0]!.valor).toBe("12.345");

    const modelo = montarPayloadMm({
      tipo: "modelo",
      titulo: "Ferrari 296 GTB",
      total: 500,
      frotaBrasil: 100_000_000,
      municipios: 40,
      mes: "2026-10",
      partesArquivo: ["modelo", "ferrari", "296-gtb"],
    });
    expect(modelo.categoria).toBe("Modelo");
    expect(modelo.titulo).toBe("Ferrari 296 GTB");
  });

  it("pesquisa com resultado válido", () => {
    const p = montarPayloadPesquisa({
      titulo: "Elétricos em SP",
      subtitulo: "Consulta avançada",
      metricas: [
        { rotulo: "Total oficial", valor: "42.000" },
        { rotulo: "% da frota local", valor: "1,2%" },
        { rotulo: "Por 1.000 hab.", valor: "0,9" },
      ],
      mes: "2026-10",
      partesArquivo: ["pesquisa", "eletricos", "sp"],
    });
    expect(p).not.toBeNull();
    expect(p!.categoria).toBe("Pesquisa");
    expect(p!.titulo).toBe("Elétricos em SP");
    expect(p!.metricas).toHaveLength(3);
  });

  it("pesquisa rejeita menos de 2 métricas", () => {
    expect(
      montarPayloadPesquisa({
        titulo: "Vazio",
        metricas: [{ rotulo: "Total", valor: "1" }],
        mes: "2026-10",
      }),
    ).toBeNull();
  });

  it("montarPayloadDaRota cobre as rotas territoriais", () => {
    expect(
      montarPayloadDaRota(dados, "#/municipio/3550308-sao-paulo")?.categoria,
    ).toBe("Município");
    expect(montarPayloadDaRota(dados, "#/brasil")?.categoria).toBe("Brasil");
    expect(montarPayloadDaRota(dados, "#/estado/sp")?.titulo).toContain("SP");
    expect(montarPayloadDaRota(dados, "#/regiao/sul")?.titulo).toBe(
      "Região Sul",
    );
    expect(montarPayloadDaRota(dados, "#/pesquisa")).toBeNull();
  });
});

describe("botão", () => {
  it("expõe data-cartao-imagem e rótulo Cartão PNG", () => {
    const html = botaoCartaoImagem();
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain("Cartão PNG");
    expect(html).toContain("mun-acao");
    expect(html).toContain("1200×630");
  });
});

describe("navigator.canShare + AbortError + fallback download/toast", () => {
  beforeEach(() => {
    vi.spyOn(toast, "mostrarToast").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function blobFake(): Blob {
    return new Blob(["png"], { type: "image/png" });
  }

  function docFake(): Document {
    const clicks: string[] = [];
    const a = {
      href: "",
      download: "",
      rel: "",
      click: () => clicks.push("click"),
      remove: vi.fn(),
    };
    return {
      createElement: () => a as unknown as HTMLElement,
      body: { appendChild: vi.fn() },
      _clicks: clicks,
    } as unknown as Document;
  }

  it("compartilha via navigator.share quando canShare(files) é true", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn().mockReturnValue(true);
    const r = await compartilharOuBaixarPng(
      blobFake(),
      "quantos-carros-sao-paulo-sp.png",
      { title: "São Paulo" },
      { share, canShare },
      docFake(),
    );
    expect(r).toBe("compartilhado");
    expect(canShare).toHaveBeenCalled();
    expect(share).toHaveBeenCalled();
    const arg = share.mock.calls[0]![0] as ShareData;
    expect(arg.files?.[0]).toBeInstanceOf(File);
    expect(arg.files?.[0]!.name).toBe("quantos-carros-sao-paulo-sp.png");
    expect(toast.mostrarToast).not.toHaveBeenCalled();
  });

  it("AbortError do share é silencioso (cancelado)", async () => {
    const share = vi
      .fn()
      .mockRejectedValue(
        Object.assign(new Error("cancel"), { name: "AbortError" }),
      );
    const r = await compartilharOuBaixarPng(
      blobFake(),
      "quantos-carros-teste.png",
      { title: "Teste" },
      { share, canShare: () => true },
      docFake(),
    );
    expect(r).toBe("cancelado");
    expect(toast.mostrarToast).not.toHaveBeenCalled();
  });

  it("sem canShare de arquivos: download + toast", async () => {
    const doc = docFake();
    const r = await compartilharOuBaixarPng(
      blobFake(),
      "quantos-carros-brasil.png",
      { title: "Brasil" },
      { share: vi.fn(), canShare: () => false },
      doc,
    );
    expect(r).toBe("baixado");
    expect(toast.mostrarToast).toHaveBeenCalledWith(TEXTO_IMAGEM_BAIXADA, doc);
  });

  it("desktop sem Web Share: download + toast", async () => {
    const doc = docFake();
    const r = await compartilharOuBaixarPng(
      blobFake(),
      "quantos-carros-sp.png",
      { title: "SP" },
      {},
      doc,
    );
    expect(r).toBe("baixado");
    expect(toast.mostrarToast).toHaveBeenCalledWith(TEXTO_IMAGEM_BAIXADA, doc);
  });
});

describe("renderização canvas", () => {
  it("gera canvas 1200×630 × escala 2", () => {
    const payload: PayloadCartaoImagem = {
      categoria: "Município",
      titulo: "Curitiba · PR",
      subtitulo: "Região Sul · 1.829.225 habitantes",
      metricas: [
        { rotulo: "Frota total", valor: "1.592.345" },
        { rotulo: "Veículos / 1.000 hab.", valor: "870,5" },
        { rotulo: "Posição no Brasil", valor: "8º", detalhe: "de 5.570" },
      ],
      referencia: "SENATRAN · out/2026",
      tema: "claro",
      partesArquivo: ["Curitiba", "PR"],
    };

    const canvas = {
      width: 0,
      height: 0,
      getContext: () => mockCtx(),
      toBlob: (cb: (b: Blob | null) => void) =>
        cb(new Blob(["x"], { type: "image/png" })),
    } as unknown as HTMLCanvasElement;

    const out = renderizarCartaoImagem(payload, canvas);
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
  });

  it("gerarECompartilharCartao usa download quando não há share", async () => {
    vi.spyOn(toast, "mostrarToast").mockImplementation(() => undefined);
    const clicks: string[] = [];
    const a = {
      href: "",
      download: "",
      rel: "",
      click: () => clicks.push(a.download),
      remove: vi.fn(),
    };
    const canvasEl = {
      width: 0,
      height: 0,
      getContext: () => mockCtx(),
      toBlob: (cb: (b: Blob | null) => void) =>
        cb(new Blob(["png"], { type: "image/png" })),
    };
    const doc = {
      createElement: (tag: string) =>
        tag === "canvas" ? canvasEl : (a as unknown as HTMLElement),
      body: { appendChild: vi.fn() },
      documentElement: { getAttribute: () => "claro" },
    } as unknown as Document;

    vi.stubGlobal("document", doc);
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:fake",
      revokeObjectURL: () => undefined,
    });

    const p = montarPayloadMunicipio(dados, "4106902", "claro")!;
    const r = await gerarECompartilharCartao(p, {}, doc);
    expect(r).toBe("baixado");
    expect(clicks).toEqual(["quantos-carros-curitiba-pr.png"]);
    expect(toast.mostrarToast).toHaveBeenCalledWith(TEXTO_IMAGEM_BAIXADA, doc);
    vi.unstubAllGlobals();
  });
});
