import { afterEach, describe, expect, it, vi } from "vitest";
import { canvasParaBlobPng, copiarCanvasPngOuBaixar } from "./cartao-clipboard";
import { canvasParaBlob } from "./exportar-mapa-png";
import {
  formatarLugarTitulo,
  montarSubtituloGrafico,
  montarTituloGrafico,
  nomeArquivoGrafico,
  periodoDoTituloSecao,
  resolverVarsCss,
  slug,
  TEMPO_FEEDBACK_GRAFICO_MS,
  textoFonte,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COPIADA,
} from "./exportar-grafico-png";

describe("título e subtítulo do gráfico", () => {
  it("formata o lugar a partir do h2 da página", () => {
    expect(formatarLugarTitulo("São Paulo – SP")).toBe("São Paulo (SP)");
    expect(formatarLugarTitulo("São Paulo - SP")).toBe("São Paulo (SP)");
    expect(formatarLugarTitulo("São Paulo (SP)")).toBe("São Paulo (SP)");
    expect(formatarLugarTitulo("Região Nordeste")).toBe("Região Nordeste");
    expect(formatarLugarTitulo("Brasil")).toBe("Brasil");
    expect(formatarLugarTitulo("Comparando: Campinas × Santos")).toBe(
      "Campinas × Santos",
    );
    expect(formatarLugarTitulo("")).toBe("Brasil");
  });

  it("monta o título de exportação", () => {
    expect(montarTituloGrafico("São Paulo – SP")).toBe(
      "Evolução da frota — São Paulo (SP)",
    );
    expect(montarTituloGrafico("Brasil")).toBe("Evolução da frota — Brasil");
  });

  it("monta o subtítulo com período e métrica", () => {
    expect(montarSubtituloGrafico("2013 → 2026", "Total de veículos")).toBe(
      "2013 → 2026 · Total de veículos",
    );
    expect(montarSubtituloGrafico("", "Índice (2013 = 100)")).toBe(
      "Índice (2013 = 100)",
    );
    expect(montarSubtituloGrafico("Últimos 12 meses", "Motocicleta")).toBe(
      "Últimos 12 meses · Motocicleta",
    );
  });

  it("extrai o período do h3 da seção", () => {
    expect(periodoDoTituloSecao("Evolução da frota (2013–2026)")).toBe(
      "2013 → 2026",
    );
    expect(
      periodoDoTituloSecao("Evolução da frota brasileira (2013-2026)"),
    ).toBe("2013 → 2026");
    expect(periodoDoTituloSecao("Sem anos")).toBe("2013 → 2026");
  });

  it("monta a linha de fonte como no mapa", () => {
    expect(textoFonte("outubro de 2026")).toBe(
      "Fonte: SENATRAN (out/2026) · IBGE · codykoinabox.github.io/quantos-carros",
    );
  });
});

describe("nome do arquivo", () => {
  it("gera slug sem acentos", () => {
    expect(slug("São Paulo (SP)")).toBe("sao-paulo-sp");
    expect(slug("Região Nordeste")).toBe("regiao-nordeste");
  });

  it("usa o prefixo quantos-carros-evolucao-", () => {
    expect(nomeArquivoGrafico("São Paulo (SP)")).toBe(
      "quantos-carros-evolucao-sao-paulo-sp.png",
    );
    expect(nomeArquivoGrafico("Brasil")).toBe(
      "quantos-carros-evolucao-brasil.png",
    );
    expect(nomeArquivoGrafico("")).toBe("quantos-carros-evolucao-grafico.png");
  });

  it("preserva YYYY-MM quando a última parte é mês de referência", () => {
    expect(nomeArquivoGrafico("São Paulo (SP)", "2026-10")).toBe(
      "quantos-carros-evolucao-sao-paulo-sp-2026-10.png",
    );
    expect(nomeArquivoGrafico("Brasil", "outubro de 2026")).toBe(
      "quantos-carros-evolucao-brasil-outubro-de-2026.png",
    );
  });
});

describe("resolução de variáveis CSS", () => {
  it("resolve var(--nome) a partir do mapa", () => {
    const vars = {
      "--cor-acento": "#2171b5",
      "--cor-linha": "#e5e9ee",
      "--cor-texto-suave": "#57606a",
    };
    expect(resolverVarsCss("var(--cor-acento)", vars)).toBe("#2171b5");
    expect(resolverVarsCss("1px solid var(--cor-linha)", vars)).toBe(
      "1px solid #e5e9ee",
    );
  });

  it("respeita fallback e encadeamento", () => {
    const vars = {
      "--a": "var(--b)",
      "--b": "#112233",
    };
    expect(resolverVarsCss("var(--a)", vars)).toBe("#112233");
    expect(resolverVarsCss("var(--inexistente, #abc)", {})).toBe("#abc");
    expect(resolverVarsCss("var(--x)", {})).toBe("var(--x)");
  });
});

describe("erros", () => {
  it("rejeita quando o canvas não gera PNG", async () => {
    const semBlob = {
      toBlob: (cb: (b: Blob | null) => void) => cb(null),
    } as unknown as HTMLCanvasElement;
    await expect(canvasParaBlob(semBlob)).rejects.toThrow(/PNG/);
    const vazio = {
      toBlob: (cb: (b: Blob | null) => void) => cb(new Blob([])),
    } as unknown as HTMLCanvasElement;
    await expect(canvasParaBlob(vazio)).rejects.toThrow(/PNG/);
  });
});

describe("copiar imagem do gráfico", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function canvasComBlob(blob: Blob): HTMLCanvasElement {
    return {
      toBlob: (cb: (b: Blob | null) => void) => cb(blob),
    } as unknown as HTMLCanvasElement;
  }

  function docFake(): Document & { _clicks: string[] } {
    const clicks: string[] = [];
    const a = {
      href: "",
      download: "",
      rel: "",
      click: () => {
        clicks.push(a.download);
      },
      remove: () => undefined,
    };
    return {
      createElement: () => a,
      body: { appendChild: () => a },
      _clicks: clicks,
    } as unknown as Document & { _clicks: string[] };
  }

  it("reexporta feedback de cópia/fallback usados na UI", () => {
    expect(TEXTO_IMAGEM_COPIADA).toBe("Imagem copiada");
    expect(TEXTO_IMAGEM_BAIXADA).toBe("Imagem baixada");
    expect(TEMPO_FEEDBACK_GRAFICO_MS).toBe(1800);
  });

  it("copia via ClipboardItem e devolve 'copiado'", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const write = vi.fn(async () => undefined);
    class FakeClipboardItem {
      constructor(public readonly items: Record<string, Blob>) {}
    }
    const doc = docFake();
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-evolucao-teste.png",
      doc,
      { write },
      FakeClipboardItem as unknown as typeof ClipboardItem,
    );
    expect(r).toBe("copiado");
    expect(write).toHaveBeenCalledTimes(1);
    expect(doc._clicks).toEqual([]);
    await expect(canvasParaBlobPng(canvasComBlob(blob))).resolves.toBe(blob);
  });

  it("faz fallback para download e devolve 'baixado'", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const write = vi.fn(async () => {
      throw new Error("Permission denied");
    });
    class FakeClipboardItem {
      constructor(public readonly items: Record<string, Blob>) {}
    }
    const doc = docFake();
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:fake",
      revokeObjectURL: () => undefined,
    });
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-evolucao-teste.png",
      doc,
      { write },
      FakeClipboardItem as unknown as typeof ClipboardItem,
    );
    expect(r).toBe("baixado");
    expect(doc._clicks).toEqual(["quantos-carros-evolucao-teste.png"]);
  });
});
