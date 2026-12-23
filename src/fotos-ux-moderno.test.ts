/**
 * Polimento UX/a11y de fotos, miniaturas e cartões visuais:
 * CSS dedicado, aspect-ratio/CLS, fallback, contraste e isolamento.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import { CORES_CARTAO_VISUAL } from "./cartao-visual";
import {
  cartaoFoto,
  ligarErrosDeFoto,
  miniaturaFoto,
  proporcaoFoto,
  type Foto,
} from "./fotos";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./fotos-ux-moderno.css");
const fotosTs = ler("./fotos.ts");
const runtimeTs = ler("./fotos-runtime.ts");
const cartaoTs = ler("./cartao-visual.ts");
const main = ler("./main.ts");
const style = ler("./style.css");

const gol: Foto = {
  url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Gol.jpg/500px-Gol.jpg",
  largura: 500,
  altura: 300,
  autor: "Fulano",
  licenca: "CC BY-SA 4.0",
  licencaUrl: "https://creativecommons.org/licenses/by-sa/4.0",
  fonte: "https://commons.wikimedia.org/wiki/File:Gol.jpg",
  arquivo: "Gol.jpg",
};

describe("fotos-ux-moderno.css (isolamento)", () => {
  it("é importado pelos módulos de foto/cartão e não por style.css / main.ts", () => {
    expect(fotosTs).toContain('import "./fotos-ux-moderno.css"');
    expect(runtimeTs).toContain('import "./fotos-ux-moderno.css"');
    expect(cartaoTs).toContain('import "./fotos-ux-moderno.css"');
    expect(main).not.toContain("fotos-ux-moderno");
    expect(style).not.toContain("fotos-ux-moderno");
    expect(style).not.toContain("foto-ux");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre aspect-ratio, fallback, foco, escuro, 360px, motion e print", () => {
    expect(css).toContain(".foto-modelo.foto-ux");
    expect(css).toContain(".foto-mini.foto-ux");
    expect(css).toContain(".foto-quadro");
    expect(css).toContain(".foto-fallback");
    expect(css).toContain("aspect-ratio");
    expect(css).toContain("--foto-ar");
    expect(css).toContain("foto-carregada");
    expect(css).toContain("foto-falhou");
    expect(css).toContain("foto-ausente");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: no-preference)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.foto-modelo\.foto-ux[\s\S]*box-shadow:\s*none/s,
    );
  });
});

describe("HTML das fotos (UX moderno)", () => {
  it("cartão reserva proporção e usa classes foto-ux / foto-quadro", () => {
    expect(proporcaoFoto(gol)).toBe("500/300");
    const html = cartaoFoto(gol, "Volkswagen Gol");
    expect(html).toContain('class="foto-modelo foto-ux"');
    expect(html).toContain('class="foto-quadro"');
    expect(html).toContain('style="--foto-ar:500/300"');
    expect(html).toContain('style="aspect-ratio:500/300"');
    expect(html).toContain('alt="Volkswagen Gol"');
    expect(html).toContain("<figcaption>");
    expect(html).toContain("data-foto-img");
  });

  it("miniatura usa foto-ux, aspect-ratio e continua decorativa", () => {
    const html = miniaturaFoto(gol);
    expect(html).toContain('class="foto-mini foto-ux"');
    expect(html).toContain('style="aspect-ratio:500/300"');
    expect(html).toContain('alt=""');
    expect(html).toContain("data-foto-img");
  });
});

describe("ligarErrosDeFoto (load / fallback)", () => {
  type Classes = {
    items: Set<string>;
    add: (...c: string[]) => void;
    remove: (...c: string[]) => void;
    contains: (c: string) => boolean;
  };

  function classesFake(inicial: string[] = []): Classes {
    const items = new Set(inicial);
    return {
      items,
      add: (...c) => {
        for (const x of c) items.add(x);
      },
      remove: (...c) => {
        for (const x of c) items.delete(x);
      },
      contains: (c) => items.has(c),
    };
  }

  function imgFake(opts: {
    complete: boolean;
    naturalWidth: number;
    src?: string | null;
    alt?: string;
    classes?: string[];
    figura?: {
      classList: Classes;
      querySelector: (s: string) => unknown;
      hidden: boolean;
    };
  }) {
    const attrs: Record<string, string> = { "data-foto-img": "" };
    if (opts.src) attrs.src = opts.src;
    if (opts.alt !== undefined) attrs.alt = opts.alt;
    const dataset: Record<string, string> = {};
    const listeners: Record<string, Array<() => void>> = {};
    const classList = classesFake(opts.classes ?? []);
    const img = {
      classList,
      dataset,
      complete: opts.complete,
      naturalWidth: opts.naturalWidth,
      alt: opts.alt ?? "",
      hidden: false,
      getAttribute(nome: string) {
        return attrs[nome] ?? null;
      },
      setAttribute(nome: string, valor: string) {
        attrs[nome] = valor;
      },
      removeAttribute(nome: string) {
        delete attrs[nome];
      },
      addEventListener(tipo: string, fn: () => void) {
        (listeners[tipo] ??= []).push(fn);
      },
      closest(sel: string) {
        if (sel === "figure.foto-modelo") return opts.figura ?? null;
        return null;
      },
      listeners,
    };
    return img;
  }

  it("marca foto-carregada quando a imagem já está pronta", () => {
    const figura = {
      classList: classesFake(["foto-modelo", "foto-ux"]),
      querySelector: () => null,
      hidden: false,
    };
    const img = imgFake({
      complete: true,
      naturalWidth: 500,
      src: gol.url,
      alt: "Gol",
      classes: ["foto-ux"],
      figura,
    });
    const raiz = {
      querySelectorAll: () => [img],
    } as unknown as ParentNode;

    ligarErrosDeFoto(raiz);
    expect(img.classList.contains("foto-carregada")).toBe(true);
    expect(figura.classList.contains("foto-carregada")).toBe(true);
  });

  it("cartão com erro ganha fallback acessível sem colapsar o figure", () => {
    const filhos: unknown[] = [];
    const quadro = {
      appendChild(no: unknown) {
        filhos.push(no);
        return no;
      },
    };
    const figura = {
      classList: classesFake(["foto-modelo", "foto-ux"]),
      querySelector(sel: string) {
        if (sel === ".foto-fallback")
          return (
            filhos.find(
              (f) =>
                f &&
                typeof f === "object" &&
                "className" in f &&
                String((f as { className: string }).className).includes(
                  "foto-fallback",
                ),
            ) ?? null
          );
        if (sel === ".foto-quadro") return quadro;
        return null;
      },
      hidden: false,
    };
    const img = imgFake({
      complete: true,
      naturalWidth: 0,
      src: "https://example.invalid/x.jpg",
      alt: "Volkswagen Gol",
      classes: ["foto-ux"],
      figura,
    });
    const created: Array<Record<string, unknown>> = [];
    const doc = {
      createElement(tag: string) {
        const attrs: Record<string, string> = {};
        const no = {
          tag,
          className: "",
          textContent: "",
          setAttribute(n: string, v: string) {
            attrs[n] = v;
          },
          getAttribute(n: string) {
            return attrs[n] ?? null;
          },
        };
        created.push(no);
        return no;
      },
    };
    vi.stubGlobal("document", doc);

    ligarErrosDeFoto({
      querySelectorAll: () => [img],
    } as unknown as ParentNode);

    expect(figura.classList.contains("foto-falhou")).toBe(true);
    expect(figura.hidden).toBe(false);
    expect(filhos).toHaveLength(1);
    const fb = filhos[0] as {
      className: string;
      textContent: string;
      getAttribute: (n: string) => string | null;
    };
    expect(fb.className).toContain("foto-fallback");
    expect(fb.getAttribute("role")).toBe("img");
    expect(fb.getAttribute("aria-label")).toContain("Foto indisponível");
    expect(fb.textContent).toBe("Foto indisponível");
    expect(img.getAttribute("aria-hidden")).toBe("true");
    vi.unstubAllGlobals();
  });

  it("miniatura com erro mantém o slot (foto-falhou) em vez de hidden", () => {
    const img = imgFake({
      complete: true,
      naturalWidth: 0,
      src: "https://example.invalid/x.jpg",
      classes: ["foto-mini", "foto-ux"],
    });
    ligarErrosDeFoto({
      querySelectorAll: () => [img],
    } as unknown as ParentNode);
    expect(img.classList.contains("foto-falhou")).toBe(true);
    expect(img.hidden).toBe(false);
    expect(img.getAttribute("src")).toBeNull();
  });

  it("liga load/error uma vez e não duplica listeners", () => {
    const img = imgFake({
      complete: false,
      naturalWidth: 0,
      src: gol.url,
      classes: ["foto-mini", "foto-ux"],
    });
    const raiz = {
      querySelectorAll: () => [img],
    } as unknown as ParentNode;
    ligarErrosDeFoto(raiz);
    ligarErrosDeFoto(raiz);
    expect(img.dataset.fotoLigada).toBe("1");
    expect(img.listeners.load).toHaveLength(1);
    expect(img.listeners.error).toHaveLength(1);
  });
});
describe("contraste AA dos cartões visuais (claro/escuro)", () => {
  it("texto e texto suave passam AA sobre o painel", () => {
    for (const tema of ["claro", "escuro"] as const) {
      const c = CORES_CARTAO_VISUAL[tema];
      const texto = razaoContraste(c.texto, c.painel);
      const suave = razaoContraste(c.textoSuave, c.painel);
      expect(texto, `${tema}-texto`).toBeGreaterThanOrEqual(
        CONTRASTE_AA_NORMAL,
      );
      expect(suave, `${tema}-suave`).toBeGreaterThanOrEqual(
        CONTRASTE_AA_NORMAL,
      );
      const badge = razaoContraste(c.badgeTexto, c.badgeFundo);
      expect(badge, `${tema}-badge`).toBeGreaterThanOrEqual(
        CONTRASTE_AA_NORMAL,
      );
    }
  });
});
