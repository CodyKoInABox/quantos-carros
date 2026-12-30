import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEXTO_COPIADO,
  TEXTO_FALHOU,
  TEMPO_AVISO_MS,
  botaoCopiarLink,
  elementoVisivel,
  mostrarAviso,
  mostrarAvisoDiscreto,
} from "./copiar-link";
import {
  TITLE_COMPARTILHAR,
  TITLE_COPIAR_LINK,
  compartilharRota,
} from "./compartilhar";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const modulo = readFileSync(join(raiz, "src/copiar-link.ts"), "utf8");
const css = readFileSync(join(raiz, "src/compartilhar-moderno.css"), "utf8");

describe("isolamento CSS / módulo", () => {
  it("importa CSS dedicado", () => {
    expect(modulo).toContain('import "./compartilhar-moderno.css"');
    expect(modulo).toContain('import "./acoes-compartilhar-ux-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
  });

  it("CSS cobre foco, tema escuro e print nos botões de compartilhar", () => {
    expect(css).toContain(".copiar-link:focus-visible");
    expect(css).toContain("[data-copiar-link]:focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media print");
    expect(css).toMatch(/\.copiar-link[\s\S]*?display:\s*none/s);
  });
});

describe("botão e feedback acessível pt-BR", () => {
  it("gera HTML com aria-label, title, role=status e aria-live", () => {
    const h = botaoCopiarLink();
    expect(h).toContain("data-copiar-link");
    expect(h).toContain('role="status"');
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('aria-atomic="true"');
    expect(h).toContain("data-copiar-status");
    expect(h).toMatch(/aria-label="[^"]+"/);
    expect(h).toMatch(/title="[^"]+"/);
    expect(h).toContain(TITLE_COPIAR_LINK);
  });

  it("textos de feedback em português", () => {
    expect(TEXTO_COPIADO).toBe("Link copiado!");
    expect(TEXTO_FALHOU).toBe("Não foi possível copiar");
    expect(TEMPO_AVISO_MS).toBe(2000);
    expect(TITLE_COMPARTILHAR).toMatch(/Compartilhar/);
    expect(TITLE_COPIAR_LINK).toMatch(/Copiar/);
  });

  it("mostrarAviso preenche o status aria-live e limpa depois", () => {
    vi.useFakeTimers();
    const status = {
      textContent: "",
    };
    const botao = {
      parentElement: {
        querySelector: () => status,
      },
    } as unknown as Element;
    mostrarAviso(botao, TEXTO_COPIADO);
    expect(status.textContent).toBe(TEXTO_COPIADO);
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(status.textContent).toBe("");
    vi.useRealTimers();
  });

  it("mostrarAvisoDiscreto cria região sr-only acessível", () => {
    vi.useFakeTimers();
    type NoStatus = {
      id: string;
      className: string;
      textContent: string;
      attrs: Record<string, string>;
      setAttribute(n: string, v: string): void;
      getAttribute(n: string): string | null;
    };
    const nos = new Map<string, NoStatus>();
    const doc = {
      getElementById(id: string) {
        return nos.get(id) ?? null;
      },
      createElement() {
        const no: NoStatus = {
          id: "",
          className: "",
          textContent: "",
          attrs: {},
          setAttribute(n, v) {
            no.attrs[n] = v;
          },
          getAttribute(n) {
            return no.attrs[n] ?? null;
          },
        };
        return no;
      },
      body: {
        appendChild(no: NoStatus) {
          if (no.id) nos.set(no.id, no);
          return no;
        },
      },
    } as unknown as Document;

    mostrarAvisoDiscreto(TEXTO_COPIADO, doc);
    const status = nos.get("qc-copiar-link-aviso")!;
    expect(status.className).toBe("sr-only");
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe(TEXTO_COPIADO);
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(status.textContent).toBe("");
    vi.useRealTimers();
  });
});

describe("visibilidade e fallback de compartilhar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("elementoVisivel respeita hidden", () => {
    const oculto = {
      hidden: true,
      closest: () => null,
    } as unknown as HTMLElement;
    expect(elementoVisivel(oculto)).toBe(false);
    const visivel = {
      hidden: false,
      closest: () => null,
      getClientRects: () => [{ width: 10, height: 10 }],
    } as unknown as HTMLElement;
    expect(elementoVisivel(visivel)).toBe(true);
  });

  it("AbortError no share não dispara aviso de falha (silencioso)", async () => {
    const share = vi.fn(async () => {
      const err = new Error("cancelado");
      err.name = "AbortError";
      throw err;
    });
    const writeText = vi.fn(async () => undefined);
    const r = await compartilharRota(
      { titulo: "Brasil", url: "https://exemplo.test/#/brasil" },
      { share, clipboard: { writeText } },
      undefined,
    );
    expect(r).toBe("cancelado");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("fallback de clipboard preserva ?com_modelo=1 e cat de exclusivos", async () => {
    const writeText = vi.fn(async () => undefined);
    const r = await compartilharRota(
      {
        titulo: "Motos",
        url: "https://exemplo.test/#/exclusivos?cat=motos-exclusivas&com_modelo=1&q=",
      },
      { clipboard: { writeText } },
      undefined,
    );
    expect(r).toBe("copiado");
    expect(writeText).toHaveBeenCalledWith(
      "https://exemplo.test/#/exclusivos?cat=motos-exclusivas&com_modelo=1",
    );
  });
});
