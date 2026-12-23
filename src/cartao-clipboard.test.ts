import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { canvasParaBlobPng, copiarCanvasPngOuBaixar } from "./cartao-clipboard";
import {
  ARIA_COPIAR_CARTAO,
  botaoBaixarCartao,
  botaoCopiarCartao,
  TEXTO_BOTAO_COPIAR_CARTAO,
  TEXTO_IMAGEM_COPIADA,
} from "./cartao-resumo-botao";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const cssModerno = readFileSync(
  join(raiz, "src/cartao-png-ui-moderno.css"),
  "utf8",
);
const moduloClipboard = readFileSync(
  join(raiz, "src/cartao-clipboard.ts"),
  "utf8",
);

function canvasComBlob(blob: Blob): HTMLCanvasElement {
  return {
    toBlob: (cb: (b: Blob | null) => void) => cb(blob),
  } as unknown as HTMLCanvasElement;
}

function docFake(): Document {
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

describe("canvasParaBlobPng", () => {
  it("devolve o blob PNG do canvas", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    await expect(canvasParaBlobPng(canvasComBlob(blob))).resolves.toBe(blob);
  });
});

describe("copiarCanvasPngOuBaixar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("copia via ClipboardItem + clipboard.write e devolve 'copiado'", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const write = vi.fn(async () => undefined);
    class FakeClipboardItem {
      constructor(public readonly items: Record<string, Blob>) {}
    }
    const doc = docFake();
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-teste.png",
      doc,
      { write },
      FakeClipboardItem as unknown as typeof ClipboardItem,
    );
    expect(r).toBe("copiado");
    expect(write).toHaveBeenCalledTimes(1);
    const chamada = write.mock.calls[0] as unknown as [FakeClipboardItem[]];
    expect(chamada[0][0]!.items["image/png"]).toBe(blob);
    expect((doc as Document & { _clicks: string[] })._clicks).toEqual([]);
  });

  it("faz fallback para download quando ClipboardItem está ausente", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const write = vi.fn(async () => undefined);
    const doc = docFake() as Document & { _clicks: string[] };
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:fake",
      revokeObjectURL: () => undefined,
    });
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-teste.png",
      doc,
      { write },
      undefined,
    );
    expect(r).toBe("baixado");
    expect(write).not.toHaveBeenCalled();
    expect(doc._clicks).toEqual(["quantos-carros-teste.png"]);
  });

  it("faz fallback para download quando clipboard.write rejeita", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const write = vi.fn(async () => {
      throw new Error("Permission denied");
    });
    class FakeClipboardItem {
      constructor(public readonly items: Record<string, Blob>) {}
    }
    const doc = docFake() as Document & { _clicks: string[] };
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:fake",
      revokeObjectURL: () => undefined,
    });
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-teste.png",
      doc,
      { write },
      FakeClipboardItem as unknown as typeof ClipboardItem,
    );
    expect(r).toBe("baixado");
    expect(write).toHaveBeenCalledTimes(1);
    expect(doc._clicks).toEqual(["quantos-carros-teste.png"]);
  });
});

describe("botão Copiar imagem", () => {
  it("expõe data-copiar-cartao no HTML compartilhado", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("data-copiar-cartao");
    expect(html).toContain(TEXTO_BOTAO_COPIAR_CARTAO);
    expect(html).toContain("copiar-cartao");
    expect(html).toContain(`aria-label="${ARIA_COPIAR_CARTAO}"`);
    expect(html).toContain("data-cartao-png-status");
    expect(botaoCopiarCartao()).toContain("data-copiar-cartao");
    expect(TEXTO_IMAGEM_COPIADA).toBe("Imagem copiada");
  });

  it("oculta o botão em @media print (style.css e CSS moderno)", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const blocoPrint = css.split("@media print")[1] ?? "";
    expect(blocoPrint).toContain("[data-copiar-cartao]");
    expect(blocoPrint).toContain(".copiar-cartao");
    expect(blocoPrint).toContain("[data-baixar-cartao]");
    expect(cssModerno).toContain("@media print");
    expect(cssModerno).toContain("[data-copiar-cartao]");
    expect(cssModerno).toContain("[data-baixar-cartao]");
    expect(cssModerno).toContain("[data-cartao-png-status]");
    expect(moduloClipboard).toContain('import "./cartao-png-ui-moderno.css"');
  });
});
