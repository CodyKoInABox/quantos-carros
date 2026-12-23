import { readFileSync } from "node:fs";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { Dados } from "./dados";
import {
  botaoCartaoImagem,
  TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
  TITLE_CARTAO_IMAGEM,
} from "./cartao-imagem-botao";
import {
  compartilharOuBaixarPng,
  gerarECompartilharCartao,
  montarPayloadDaRota,
  montarPayloadExclusivoModelo,
  montarPayloadMm,
  montarPayloadMunicipio,
  montarPayloadPesquisa,
  montarPayloadTerritorio,
  nomeArquivoCartaoImagem,
  quebrarLinhasTitulo,
  referenciaOficialTerritorio,
  referenciaSenatran,
  renderizarCartaoImagem,
  RODAPE_OFICIAL_TERRITORIO,
  TEXTO_IMAGEM_BAIXADA,
  type PayloadCartaoImagem,
} from "./cartao-imagem";
import { montarDadosCartaoModeloExclusivo } from "./exclusivos-detalhe";
import { lugarEstado, lugarRegiao, regiaoPorSlug } from "./regiao-estado";
import * as toast from "./toast";

const lerFonte = (arquivo: string) =>
  readFileSync(new URL(arquivo, import.meta.url), "utf8");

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

  it("rodapé oficial de território com mês", () => {
    expect(RODAPE_OFICIAL_TERRITORIO).toBe(
      "Quantos Carros · Dados SENATRAN / IBGE",
    );
    expect(referenciaOficialTerritorio("2026-10")).toBe(
      "Quantos Carros · Dados SENATRAN / IBGE · out/2026",
    );
  });

  it("nomes de arquivo de Estado e Região incluem o mês", () => {
    expect(nomeArquivoCartaoImagem("SP", "2026-10")).toBe(
      "quantos-carros-sp-2026-10.png",
    );
    expect(nomeArquivoCartaoImagem("regiao", "sul", "2026-10")).toBe(
      "quantos-carros-regiao-sul-2026-10.png",
    );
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
    expect(sp.titulo).toBe("São Paulo · SP");
    expect(sp.tema).toBe("escuro");
    expect(sp.metricas[0]).toMatchObject({
      rotulo: "Frota total",
      valor: "8.900.000",
    });
    expect(sp.metricas[1]!.rotulo).toBe("Veículos / 1.000 hab.");
    expect(sp.metricas.some((m) => m.rotulo === "Município líder")).toBe(true);
    expect(sp.subtitulo).toContain("Top municípios:");
    expect(sp.subtitulo).toContain("São Paulo");
    expect(sp.referencia).toContain(RODAPE_OFICIAL_TERRITORIO);
    expect(sp.partesArquivo).toEqual(["SP", "2026-10"]);
    expect(nomeArquivoCartaoImagem(...sp.partesArquivo!)).toBe(
      "quantos-carros-sp-2026-10.png",
    );

    const sul = regiaoPorSlug("sul")!;
    const reg = montarPayloadTerritorio(dados, lugarRegiao(sul), "claro");
    expect(reg.categoria).toBe("Grande Região");
    expect(reg.titulo).toBe("Região Sul");
    expect(reg.metricas[0]!.rotulo).toBe("Frota total");
    expect(reg.metricas.some((m) => m.rotulo === "Município líder")).toBe(true);
    expect(reg.subtitulo).toMatch(/Top municípios:|Tipos:/);
    expect(reg.referencia).toBe(referenciaOficialTerritorio("2026-10"));
    expect(reg.partesArquivo).toEqual(["regiao", "sul", "2026-10"]);
    expect(nomeArquivoCartaoImagem(...reg.partesArquivo!)).toBe(
      "quantos-carros-regiao-sul-2026-10.png",
    );
  });

  it("estado sem população: taxa vira traço e o cartão ainda monta", () => {
    const semPop = {
      ...dados,
      municipios: {
        "3550308": { nome: "São Paulo", uf: "SP", populacao: 0 },
        "3509502": { nome: "Campinas", uf: "SP", populacao: 0 },
      },
      frota: {
        ...dados.frota,
        municipios: {
          "3550308": [8_000_000, 5_000_000, 1_500_000],
          "3509502": [900_000, 500_000, 200_000],
        },
      },
    } as unknown as Dados;
    const sp = montarPayloadTerritorio(
      semPop,
      lugarEstado("SP", semPop.meta.ufs),
      "claro",
    );
    expect(sp.metricas[1]).toMatchObject({
      rotulo: "Veículos / 1.000 hab.",
      valor: "–",
    });
    expect(sp.subtitulo).not.toContain("habitantes");
    expect(sp.metricas.length).toBeGreaterThanOrEqual(2);
    expect(sp.partesArquivo).toEqual(["SP", "2026-10"]);
  });

  it("região sem população: taxa vira traço e mantém líderes", () => {
    const semPop = {
      ...dados,
      municipios: {
        "4106902": { nome: "Curitiba", uf: "PR", populacao: 0 },
        "4205407": { nome: "Florianópolis", uf: "SC", populacao: 0 },
      },
      frota: {
        ...dados.frota,
        municipios: {
          "4106902": [1_592_345, 900_000, 300_000],
          "4205407": [400_000, 200_000, 100_000],
        },
      },
    } as unknown as Dados;
    const sul = regiaoPorSlug("sul")!;
    const reg = montarPayloadTerritorio(semPop, lugarRegiao(sul), "claro");
    expect(reg.categoria).toBe("Grande Região");
    expect(reg.metricas[1]!.valor).toBe("–");
    expect(reg.subtitulo).not.toContain("habitantes");
    expect(reg.partesArquivo).toEqual(["regiao", "sul", "2026-10"]);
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

  it("modelo exclusivo carro vs moto ficam separados no payload", () => {
    const pegadaCarro = {
      total: 10,
      qtdCidades: 2,
      qtdUfs: 2,
      qtdRegioes: 2,
      cidadeLider: {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 100_000,
        total: 7,
        por100Mil: 7,
        pct: 0.7,
      },
      ufLider: {
        uf: "SP",
        nome: "São Paulo",
        populacao: 100_000,
        total: 7,
        por100Mil: 7,
        pct: 0.7,
      },
      regioes: [],
      estados: [
        {
          uf: "SP",
          nome: "São Paulo",
          populacao: 100_000,
          total: 7,
          por100Mil: 7,
          pct: 0.7,
        },
        {
          uf: "PR",
          nome: "Paraná",
          populacao: 50_000,
          total: 3,
          por100Mil: 6,
          pct: 0.3,
        },
      ],
      cidades: [],
      pctCidadeLider: 0.7,
      pctUfLider: 0.7,
      pctTop3Ufs: 1,
    };
    const dadosCarro = montarDadosCartaoModeloExclusivo({
      tipo: "carros",
      marcaNome: "Ferrari",
      modeloNome: "Roma",
      marcaSlug: "ferrari",
      modeloSlug: "roma",
      total: 10,
      pegada: pegadaCarro,
    });
    const carro = montarPayloadExclusivoModelo({
      ...dadosCarro,
      mes: "2026-10",
      tema: "claro",
    });
    expect(carro).not.toBeNull();
    expect(carro!.categoria).toBe("Carro exclusivo");
    expect(carro!.categoria).not.toContain("Moto");
    expect(carro!.referencia).toMatch(/SENATRAN/);
    expect(carro!.partesArquivo?.[0]).toBe("carro-exclusivo");

    const pegadaMoto = {
      ...pegadaCarro,
      total: 1,
      qtdCidades: 1,
      qtdUfs: 1,
      cidadeLider: {
        ...pegadaCarro.cidadeLider!,
        total: 1,
        pct: 1,
      },
      estados: [
        {
          uf: "SP",
          nome: "São Paulo",
          populacao: 100_000,
          total: 1,
          por100Mil: 1,
          pct: 1,
        },
      ],
      pctCidadeLider: 1,
      pctUfLider: 1,
      pctTop3Ufs: 1,
    };
    const dadosMoto = montarDadosCartaoModeloExclusivo({
      tipo: "motos",
      marcaNome: "Ducati",
      modeloNome: "Panigale",
      marcaSlug: "ducati",
      modeloSlug: "panigale",
      total: 1,
      pegada: pegadaMoto,
    });
    const moto = montarPayloadExclusivoModelo({
      ...dadosMoto,
      mes: "2026-10",
      tema: "escuro",
    });
    expect(moto).not.toBeNull();
    expect(moto!.categoria).toBe("Moto exclusiva");
    expect(moto!.categoria).not.toContain("Carro");
    expect(moto!.subtitulo).toContain("Único no Brasil");
    expect(moto!.partesArquivo?.[0]).toBe("moto-exclusiva");
    expect(moto!.tema).toBe("escuro");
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
  it("expõe data-cartao-imagem, aria-label e rótulo Cartão PNG", () => {
    const html = botaoCartaoImagem();
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain("Cartão PNG");
    expect(html).toContain(`aria-label="${TITLE_CARTAO_IMAGEM}"`);
    expect(html).toContain("mun-acao");
    expect(html).toContain("1200×630");
  });

  it("aceita rótulo Baixar cartão PNG com aria-label descritivo", () => {
    const html = botaoCartaoImagem(
      "copiar-link mun-acao cartao-imagem",
      TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
      "Baixar cartão PNG 1200×630 de São Paulo",
    );
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain(
      'aria-label="Baixar cartão PNG 1200×630 de São Paulo"',
    );
  });

  it("módulo do botão importa CSS moderno isolado", () => {
    const fonte = lerFonte("./cartao-imagem-botao.ts");
    const estado = lerFonte("./cartao-png-estado.ts");
    expect(fonte).toContain('import "./cartao-png-ui-moderno.css"');
    expect(fonte).toContain("definirEstadoBotaoCartaoPng");
    expect(fonte).toContain("aria-busy");
    expect(estado).toContain("data-cartao-png-estado");
    expect(estado).toContain("aria-disabled");
  });
});

describe("lazy import do gerador (Estado / Região)", () => {
  it("pagina-regiao-estado só importa o botão leve, não o Canvas", () => {
    const fonte = lerFonte("./pagina-regiao-estado.ts");
    expect(fonte).toContain('from "./cartao-imagem-botao"');
    expect(fonte).toContain("ligarCartaoImagem");
    expect(fonte).toContain("montarPayloadTerritorio");
    expect(fonte).not.toMatch(/from\s+["']\.\/cartao-imagem["']/);
  });

  it("cartao-imagem-botao carrega cartao-imagem só no clique", () => {
    const fonte = lerFonte("./cartao-imagem-botao.ts");
    expect(fonte).toContain('import("./cartao-imagem")');
    expect(fonte).not.toMatch(/^import\s+.+from\s+["']\.\/cartao-imagem["']/m);
    expect(fonte).toContain('from "./cartao-png-estado"');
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
