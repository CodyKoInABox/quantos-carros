import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { copiarCanvasPngOuBaixar } from "./cartao-clipboard";
import {
  canvasParaBlob,
  distribuirLegenda,
  escalaExportacao,
  montarSubtitulo,
  nomeArquivoPng,
  periodoCurto,
  slug,
  textoFonte,
} from "./exportar-mapa-png";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("período e subtítulo", () => {
  it("abrevia o mês por extenso", () => {
    expect(periodoCurto("outubro de 2026")).toBe("out/2026");
    expect(periodoCurto("dezembro de 2020")).toBe("dez/2020");
    expect(periodoCurto("março de 2014")).toBe("mar/2014");
  });

  it("mantém períodos já curtos ou de crescimento", () => {
    expect(periodoCurto("dez/2013 → out/2026")).toBe("dez/2013 → out/2026");
    expect(periodoCurto("")).toBe("");
  });

  it("monta o subtítulo com recorte e período", () => {
    expect(montarSubtitulo("Brasil", "outubro de 2026")).toBe(
      "Brasil · out/2026",
    );
    expect(montarSubtitulo("Região Nordeste", "dezembro de 2020")).toBe(
      "Região Nordeste · dez/2020",
    );
    expect(montarSubtitulo("São Paulo", "dez/2013 → out/2026")).toBe(
      "São Paulo · dez/2013 → out/2026",
    );
    expect(montarSubtitulo("", "")).toBe("Brasil");
  });

  it("monta a linha de fonte", () => {
    expect(textoFonte("outubro de 2026")).toBe(
      "Fonte: SENATRAN (out/2026) · IBGE · codykoinabox.github.io/quantos-carros",
    );
  });
});

describe("nome do arquivo", () => {
  it("gera slug sem acentos", () => {
    expect(slug("Região Nordeste")).toBe("regiao-nordeste");
    expect(slug("Motocicletas por 1.000 hab.")).toBe(
      "motocicletas-por-1-000-hab",
    );
    expect(slug("Total: % da frota")).toBe("total-pct-da-frota");
    expect(slug("Motocicleta (% da frota)")).toBe("motocicleta-pct-da-frota");
    expect(slug("Automóvel (% da frota)")).toBe("automovel-pct-da-frota");
  });

  it("inclui título, recorte e período", () => {
    expect(
      nomeArquivoPng("Total de veículos", "Brasil", "outubro de 2026"),
    ).toBe("quantos-carros-mapa-total-de-veiculos-brasil-out-2026.png");
    expect(
      nomeArquivoPng(
        "Total de veículos: crescimento (%)",
        "São Paulo",
        "dez/2013 → out/2026",
      ),
    ).toBe(
      "quantos-carros-mapa-total-de-veiculos-crescimento-pct-sao-paulo-dez-2013-a-out-2026.png",
    );
  });

  it("tem um nome padrão quando não há texto", () => {
    expect(nomeArquivoPng("", "", "")).toBe("quantos-carros-mapa-brasil.png");
  });
});

describe("layout", () => {
  it("usa pelo menos 2× e não reduz o canvas do mapa", () => {
    expect(escalaExportacao(1000, 1000)).toBe(2);
    expect(escalaExportacao(3000, 1000)).toBe(3);
    expect(escalaExportacao(800, 0)).toBe(2);
  });

  it("quebra a legenda em linhas que cabem na largura", () => {
    const itens = [1, 2, 3, 4, 5].map((n) => ({
      cor: "#000",
      rotulo: String(n),
      largura: 100,
    }));
    const linhas = distribuirLegenda(itens, 320, 10);
    expect(linhas.map((l) => l.length)).toEqual([3, 2]);
    expect(distribuirLegenda([], 320, 10)).toEqual([]);
    // Item maior que a largura fica sozinho, sem sumir.
    expect(
      distribuirLegenda([{ cor: "", rotulo: "x", largura: 500 }], 100, 10),
    ).toHaveLength(1);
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

  it("resolve com o blob gerado", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const ok = {
      toBlob: (cb: (b: Blob | null) => void) => cb(blob),
    } as unknown as HTMLCanvasElement;
    await expect(canvasParaBlob(ok)).resolves.toBe(blob);
  });
});

describe("copiar imagem do mapa", () => {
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

  it("expõe o botão Copiar imagem ao lado de Salvar imagem no HTML", () => {
    const html = readFileSync(join(raiz, "index.html"), "utf8");
    expect(html).toContain('id="salvar-imagem"');
    expect(html).toContain('id="copiar-imagem"');
    expect(html).toContain("copiar-imagem-mapa");
    expect(html).toContain("Copiar imagem");
  });

  it("oculta Salvar e Copiar imagem em @media print", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const blocoPrint = css.split("@media print")[1] ?? "";
    expect(blocoPrint).toContain(".salvar-imagem");
    expect(blocoPrint).toContain(".copiar-imagem-mapa");
    expect(blocoPrint).toContain("#copiar-imagem");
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
      "quantos-carros-mapa-teste.png",
      doc,
      { write },
      FakeClipboardItem as unknown as typeof ClipboardItem,
    );
    expect(r).toBe("copiado");
    expect(write).toHaveBeenCalledTimes(1);
    expect(doc._clicks).toEqual([]);
  });

  it("faz fallback para download e devolve 'baixado'", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const doc = docFake();
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:fake",
      revokeObjectURL: () => undefined,
    });
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-mapa-teste.png",
      doc,
      undefined,
      undefined,
    );
    expect(r).toBe("baixado");
    expect(doc._clicks).toEqual(["quantos-carros-mapa-teste.png"]);
  });
});
