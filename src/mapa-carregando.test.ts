import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ligarMapaCarregando,
  TEXTO_CARREGANDO_MAPA,
  TEXTO_ERRO_MAPA,
} from "./mapa-carregando";

/** Elemento mínimo (sem jsdom) com o contrato que o overlay usa. */
function elFake(tag = "div"): HTMLElement {
  const attrs: Record<string, string> = {};
  const classes = new Set<string>();
  let hidden = false;
  let textContent = "";
  const filhos: HTMLElement[] = [];
  const el = {
    tagName: tag.toUpperCase(),
    get hidden() {
      return hidden;
    },
    set hidden(v: boolean) {
      hidden = v;
    },
    get textContent() {
      return textContent;
    },
    set textContent(v: string) {
      textContent = v;
    },
    classList: {
      add: (...noms: string[]) => {
        for (const n of noms) classes.add(n);
      },
      remove: (...noms: string[]) => {
        for (const n of noms) classes.delete(n);
      },
      contains: (n: string) => classes.has(n),
    },
    setAttribute(nome: string, valor: string) {
      attrs[nome] = valor;
    },
    getAttribute(nome: string) {
      return attrs[nome] ?? null;
    },
    querySelector(sel: string) {
      if (sel === ".mapa-carregando-texto") {
        return filhos.find((f) =>
          f.className.includes("mapa-carregando-texto"),
        );
      }
      return null;
    },
    appendChild(filho: HTMLElement) {
      filhos.push(filho);
      return filho;
    },
    className: "",
  } as unknown as HTMLElement & { className: string };
  return el;
}

function montarOverlay(): HTMLElement {
  const raiz = elFake("div");
  raiz.className = "mapa-carregando";
  const texto = elFake("p");
  texto.className = "mapa-carregando-texto";
  texto.textContent = "Carregando dados…";
  // querySelector busca por className contendo o seletor simples.
  (raiz as unknown as { appendChild: (f: HTMLElement) => void }).appendChild(
    texto,
  );
  return raiz;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("ligarMapaCarregando", () => {
  it("aparece com role/status e some ao ficar pronto", () => {
    vi.useFakeTimers();
    const el = montarOverlay();
    const c = ligarMapaCarregando(el, { reduzirMovimento: false });

    c.mostrar(TEXTO_CARREGANDO_MAPA);
    expect(c.estado()).toBe("carregando");
    expect(el.hidden).toBe(false);
    expect(el.getAttribute("role")).toBe("status");
    expect(el.getAttribute("aria-live")).toBe("polite");
    expect(el.getAttribute("aria-busy")).toBe("true");
    expect(el.querySelector(".mapa-carregando-texto")!.textContent).toBe(
      TEXTO_CARREGANDO_MAPA,
    );

    c.ocultar();
    expect(el.classList.contains("mapa-carregando--sumindo")).toBe(true);
    expect(el.getAttribute("aria-busy")).toBe("false");
    vi.advanceTimersByTime(220);
    expect(el.hidden).toBe(true);
    expect(c.estado()).toBe("oculto");
  });

  it("some na hora com prefers-reduced-motion", () => {
    const el = montarOverlay();
    const c = ligarMapaCarregando(el, { reduzirMovimento: true });
    c.mostrar();
    c.ocultar();
    expect(el.hidden).toBe(true);
    expect(c.estado()).toBe("oculto");
    expect(el.classList.contains("mapa-carregando--sumindo")).toBe(false);
  });

  it("mantém mensagem clara em erro de rede", () => {
    const el = montarOverlay();
    const c = ligarMapaCarregando(el, { reduzirMovimento: true });
    c.mostrar();
    expect(el.getAttribute("aria-live")).toBe("polite");
    c.erro(TEXTO_ERRO_MAPA);
    expect(c.estado()).toBe("erro");
    expect(el.hidden).toBe(false);
    expect(el.classList.contains("mapa-carregando--erro")).toBe(true);
    expect(el.getAttribute("aria-busy")).toBe("false");
    expect(el.getAttribute("aria-live")).toBe("assertive");
    expect(el.querySelector(".mapa-carregando-texto")!.textContent).toBe(
      TEXTO_ERRO_MAPA,
    );
    expect(el.getAttribute("aria-label")).toBe(TEXTO_ERRO_MAPA);
  });
});

describe("CSS do overlay do mapa", () => {
  it("reserva espaço no palco e some em print / reduced-motion", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const ux = readFileSync(
      new URL("./mapa-leitura-ux-moderno.css", import.meta.url),
      "utf8",
    );
    expect(css).toMatch(/\.mapa-palco\s*\{[^}]*min-height:\s*min\(72vh/s);
    expect(css).toMatch(
      /\.resumo-mapa\[hidden\]\s*\{\s*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(/\.mapa-carregando/);
    expect(css).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.mapa-carregando/s,
    );
    expect(css).toMatch(
      /@media\s+print\s*\{[\s\S]*?\.mapa-carregando[\s\S]*?display:\s*none\s*!important/s,
    );
    expect(ux).toContain(".mapa-palco .mapa-carregando");
    expect(ux).toMatch(
      /@media print[\s\S]*?\.mapa-carregando[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("mapa-carregando importa o CSS UX isolado", async () => {
    const { readFileSync } = await import("node:fs");
    const fonte = readFileSync(
      new URL("./mapa-carregando.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./mapa-leitura-ux-moderno.css"');
  });
});
