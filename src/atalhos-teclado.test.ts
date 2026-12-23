import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  GRUPOS_AJUDA,
  criarAjudaAtalhos,
  markupAjudaAtalhos,
} from "./atalhos-teclado";
import { deveAlternarAjuda, ehCampoDeTexto, ligarAtalhos } from "./atalhos";

const cssAjuda = () =>
  readFileSync(new URL("./atalhos-teclado.css", import.meta.url), "utf8");

describe("markupAjudaAtalhos", () => {
  it("expõe dialog acessível com atalhos reais do app", () => {
    const html = markupAjudaAtalhos();
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="atalhos-ajuda-titulo"');
    expect(html).toContain("atalhos-ajuda-moderna");
    expect(html).toContain("<kbd>?</kbd>");
    expect(html).toContain("Abrir ou fechar esta ajuda");
    expect(html).toContain("<kbd>Ctrl</kbd>");
    expect(html).toContain("<kbd>K</kbd>");
    expect(html).toContain("Abrir a busca global");
    expect(html).toContain("<kbd>/</kbd>");
    expect(html).toContain("<kbd>Esc</kbd>");
    expect(html).toContain("Fechar modais, menus, busca ou painéis");
    expect(html).toContain("<kbd>g</kbd>");
    expect(html).toContain("<kbd>m</kbd>");
    expect(html).toContain("Ir para o Mapa");
    expect(html).toContain("<kbd>b</kbd>");
    expect(html).toContain("Ir para o Brasil");
    expect(html).toContain("<kbd>r</kbd>");
    expect(html).toContain("Ir para Rankings");
    expect(html).toContain("<kbd>x</kbd>");
    expect(html).toContain("Ir para Exclusivos");
    expect(html).toContain("<kbd>p</kbd>");
    expect(html).toContain("Ir para Pesquisa");
    expect(html).toContain("<kbd>←</kbd>");
    expect(html).toContain("<kbd>→</kbd>");
    expect(html).toContain("<kbd>+</kbd>");
    expect(html).toContain("<kbd>=</kbd>");
    expect(html).toContain("<kbd>-</kbd>");
    expect(html).toContain("<kbd>0</kbd>");
    expect(html).toContain("Aproximar o mapa");
    expect(html).toContain("Afastar o mapa");
    expect(html).toContain("Centralizar no Brasil");
    expect(html).toContain("Navegar pontos nos gráficos interativos");
    expect(html).toContain("data-atalhos-fechar");
    expect(GRUPOS_AJUDA.map((g) => g.titulo)).toEqual([
      "Busca e ajuda",
      "Mapa e gráficos",
      "Ações rápidas",
      "Ir para",
    ]);
  });
});

describe("deveAlternarAjuda (?)", () => {
  it("abre fora de campos e sem Ctrl/Meta/Alt", () => {
    expect(deveAlternarAjuda({ key: "?" }, { tagName: "BODY" })).toBe(true);
    expect(deveAlternarAjuda({ key: "?", shiftKey: true }, null)).toBe(true);
  });

  it("ignora quando o foco está em input, textarea, select ou contentEditable", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveAlternarAjuda({ key: "?" }, { tagName: tag })).toBe(false);
      expect(ehCampoDeTexto({ tagName: tag })).toBe(true);
    }
    expect(
      deveAlternarAjuda(
        { key: "?" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
  });

  it("ignora com modificadores", () => {
    expect(deveAlternarAjuda({ key: "?", ctrlKey: true }, null)).toBe(false);
    expect(deveAlternarAjuda({ key: "?", metaKey: true }, null)).toBe(false);
    expect(deveAlternarAjuda({ key: "?", altKey: true }, null)).toBe(false);
  });
});

/** Documento mínimo para o modal ? (sem jsdom). */
function docModal() {
  const ouvintes = new Map<string, Set<EventListener>>();
  const dialogOuvintes = new Map<string, Set<EventListener>>();
  let ativo: HTMLElement | null = null;

  const fecharBtn = {
    tagName: "BUTTON",
    disabled: false,
    focus: vi.fn(),
    closest() {
      return null;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!dialogOuvintes.has(tipo)) dialogOuvintes.set(tipo, new Set());
      dialogOuvintes.get(tipo)!.add(fn);
    },
  };

  const dialog = {
    open: false,
    className: "atalhos-ajuda atalhos-ajuda-moderna atalhos-ajuda-ux",
    tagName: "DIALOG",
    showModal() {
      this.open = true;
    },
    close() {
      if (!this.open) return;
      this.open = false;
      for (const fn of dialogOuvintes.get("close") ?? []) {
        fn({} as Event);
      }
    },
    contains(el: unknown) {
      return el === fecharBtn;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!dialogOuvintes.has(tipo)) dialogOuvintes.set(tipo, new Set());
      dialogOuvintes.get(tipo)!.add(fn);
    },
    querySelector(sel: string) {
      if (sel === "[data-atalhos-fechar]") return fecharBtn;
      return null;
    },
    querySelectorAll(sel: string) {
      if (sel.includes("button")) return [fecharBtn];
      return [];
    },
  };

  const bodyKids: unknown[] = [];
  const body = {
    appendChild(el: unknown) {
      bodyKids.push(el);
      return el;
    },
    querySelector(sel: string) {
      if (sel === "dialog.atalhos-ajuda" && bodyKids.length) return dialog;
      return null;
    },
  };

  const input = {
    tagName: "INPUT",
    type: "search",
    value: "",
    focus: vi.fn(),
    select: vi.fn(),
    blur: vi.fn(),
    getAttribute() {
      return "combobox";
    },
  };

  const busca = {
    querySelector(sel: string) {
      if (sel === "input") return input;
      if (sel === ".busca-lista") return { hidden: true };
      return null;
    },
    contains(el: unknown) {
      return el === input;
    },
  };

  const doc = {
    body,
    get activeElement() {
      return ativo;
    },
    createElement(tag: string) {
      if (tag === "div") {
        return {
          innerHTML: "",
          querySelector(sel: string) {
            if (sel === "dialog" && this.innerHTML.includes("atalhos-ajuda"))
              return dialog;
            return null;
          },
        };
      }
      return {};
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, new Set());
      ouvintes.get(tipo)!.add(fn);
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };

  return {
    doc: doc as unknown as Document,
    busca: busca as unknown as HTMLElement,
    dialog,
    fecharBtn,
    setAtivo(el: HTMLElement | null) {
      ativo = el;
    },
    dispararKey(
      ev: Record<string, unknown>,
      alvo: unknown = { tagName: "BODY" },
    ) {
      const evento = {
        ...ev,
        target: alvo,
        preventDefault: vi.fn(),
      };
      for (const fn of [...(ouvintes.get("keydown") ?? [])]) {
        fn(evento as unknown as Event);
      }
      return evento;
    },
  };
}

describe("atalhos-teclado.css", () => {
  it("isola estilos, reduced-motion e print", () => {
    const fonte = readFileSync(
      new URL("./atalhos-teclado.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./atalhos-teclado.css"');
    expect(fonte).toContain('import "./atalhos-moderno.css"');
    expect(fonte).toContain('import "./atalhos-ux-moderno.css"');
    const css = cssAjuda();
    expect(css).toContain(".atalhos-ajuda");
    expect(css).toContain(".atalhos-ajuda::backdrop");
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/@media print/);
    expect(css).toContain("display: none !important");
    expect(css).toContain("--cor-anel-foco");
  });
});

describe("criarAjudaAtalhos — foco", () => {
  it("restaura o foco ao fechar", () => {
    const ctx = docModal();
    const foco = vi.fn();
    const anterior = {
      tagName: "BUTTON",
      focus: foco,
    } as unknown as HTMLElement;
    ctx.setAtivo(anterior);

    const ctrl = criarAjudaAtalhos(ctx.doc, ctx.doc.body as HTMLElement);
    expect(ctrl).not.toBeNull();
    ctrl!.abrir();
    expect(ctx.dialog.open).toBe(true);
    expect(ctx.fecharBtn.focus).toHaveBeenCalled();

    ctrl!.fechar();
    expect(ctx.dialog.open).toBe(false);
    expect(foco).toHaveBeenCalled();
  });
});

describe("ligarAtalhos — modal ?", () => {
  it("abre e fecha com ?, restaura foco e ignora em campos de texto", async () => {
    const ctx = docModal();
    const foco = vi.fn();
    const anterior = { tagName: "A", focus: foco } as unknown as HTMLElement;
    ctx.setAtivo(anterior);

    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);

    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);

    ctx.dispararKey({ key: "?" });
    expect(ctx.dialog.open).toBe(false);
    expect(foco).toHaveBeenCalled();

    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      ctx.dispararKey({ key: "?" }, { tagName: tag });
      expect(ctx.dialog.open).toBe(false);
    }
  });
});
