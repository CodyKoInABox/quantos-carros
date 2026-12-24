import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  GRUPOS_AJUDA,
  criarAjudaAtalhos,
  focaveisNoDialog,
  markupAjudaAtalhos,
  prenderFocoNoTab,
} from "./atalhos-teclado";
import { deveAlternarAjuda, ehCampoDeTexto, ligarAtalhos } from "./atalhos";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

describe("atalhos-moderno.css", () => {
  it("é importado pelo módulo de atalhos e não toca style.css/main.ts", () => {
    const modulo = ler("atalhos-teclado.ts");
    const css = ler("atalhos-moderno.css");
    expect(modulo).toContain('import "./atalhos-moderno.css"');
    expect(modulo).toContain('import "./atalhos-ux-moderno.css"');
    expect(modulo).toContain('import "./atalhos-modal-moderno.css"');
    expect(css).toContain(".atalhos-ajuda-moderna");
    expect(css).toContain("::backdrop");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toMatch(/@media print/);
    expect(css).toContain("kbd");
    expect(ler("style.css")).not.toContain("atalhos-ajuda-moderna");
    expect(ler("main.ts")).not.toContain("atalhos-moderno");
  });
});

describe("markupAjudaAtalhos — agrupamento moderno", () => {
  it("expõe dialog moderno com grupos enxutos e teclas <kbd>", () => {
    const html = markupAjudaAtalhos();
    expect(html).toContain(
      'class="atalhos-ajuda atalhos-ajuda-moderna atalhos-ajuda-ux atalhos-ajuda-modal"',
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('closedby="any"');
    expect(html).toContain("atalhos-ajuda-grupo");
    expect(html).toContain("atalhos-ajuda-grupo-titulo");
    expect(html).toContain("Busca e ajuda");
    expect(html).toContain("Mapa e gráficos");
    expect(html).toContain("Ações rápidas");
    expect(html).toContain("Ir para");
    expect(html).toContain("atalhos-ajuda-lead");
    expect(html).toContain("Esc ou clique fora fecha");
    expect(GRUPOS_AJUDA.length).toBe(4);
    expect(html).toContain("<kbd>?</kbd>");
    expect(html).toContain("<kbd>Ctrl</kbd>");
    expect(html).toContain("<kbd>g</kbd>");
  });
});

describe("prenderFocoNoTab / focaveisNoDialog", () => {
  it("cicla Tab e Shift+Tab entre focáveis do dialog", () => {
    const primeiro = { focus: vi.fn() } as unknown as HTMLElement;
    const ultimo = { focus: vi.fn() } as unknown as HTMLElement;
    const dialog = {
      contains(el: Node | null) {
        return el === primeiro || el === ultimo;
      },
    };

    expect(
      prenderFocoNoTab({ key: "Tab" }, dialog, ultimo, [primeiro, ultimo]),
    ).toBe(true);
    expect(primeiro.focus).toHaveBeenCalled();

    expect(
      prenderFocoNoTab({ key: "Tab", shiftKey: true }, dialog, primeiro, [
        primeiro,
        ultimo,
      ]),
    ).toBe(true);
    expect(ultimo.focus).toHaveBeenCalled();

    expect(
      prenderFocoNoTab({ key: "Tab" }, dialog, primeiro, [primeiro, ultimo]),
    ).toBe(false);
    expect(
      prenderFocoNoTab({ key: "Enter" }, dialog, primeiro, [primeiro, ultimo]),
    ).toBe(false);
    expect(prenderFocoNoTab({ key: "Tab" }, dialog, null, [])).toBe(true);
  });

  it("lista focáveis via querySelectorAll", () => {
    const btn = {
      disabled: false,
      closest() {
        return null;
      },
    };
    const raiz = {
      querySelectorAll(sel: string) {
        expect(sel).toContain("button");
        return [btn];
      },
    };
    expect(focaveisNoDialog(raiz as unknown as ParentNode)).toEqual([btn]);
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
    closest(sel: string) {
      if (sel === "[hidden]") return null;
      return sel === "[data-atalhos-fechar]" || sel === "button"
        ? fecharBtn
        : null;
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
      return el === fecharBtn || el === dialog;
    },
    getBoundingClientRect() {
      return { left: 100, right: 400, top: 80, bottom: 420 };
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
    dispararKey(ev: Record<string, unknown>) {
      const evento = {
        ...ev,
        preventDefault: vi.fn(),
      };
      for (const fn of [...(dialogOuvintes.get("keydown") ?? [])]) {
        fn(evento as unknown as Event);
      }
      return evento;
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
    dispararPointer(
      tipo: "pointerdown" | "pointerup",
      coords: {
        clientX: number;
        clientY: number;
      },
    ) {
      const evento = { ...coords };
      for (const fn of [...(dialogOuvintes.get(tipo) ?? [])]) {
        fn(evento as unknown as Event);
      }
    },
  };
}

describe("criarAjudaAtalhos — abertura, Escape, backdrop e foco", () => {
  it("abre, fecha com Escape via ligarAtalhos e restaura o foco", async () => {
    const ctx = docModal();
    const foco = vi.fn();
    const anterior = {
      tagName: "BUTTON",
      focus: foco,
    } as unknown as HTMLElement;
    ctx.setAtivo(anterior);

    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);

    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    expect(ctx.fecharBtn.focus).toHaveBeenCalled();

    ctx.dispararKey({ key: "Escape" });
    expect(ctx.dialog.open).toBe(false);
    expect(foco).toHaveBeenCalled();
  });

  it("restaura o foco ao fechar pelo controle e prende Tab no botão ×", () => {
    const ctx = docModal();
    const foco = vi.fn();
    const anterior = {
      tagName: "A",
      focus: foco,
    } as unknown as HTMLElement;
    ctx.setAtivo(anterior);

    const ctrl = criarAjudaAtalhos(ctx.doc, ctx.doc.body as HTMLElement);
    expect(ctrl).not.toBeNull();
    ctrl!.abrir();
    expect(ctx.dialog.open).toBe(true);

    ctx.setAtivo(ctx.fecharBtn as unknown as HTMLElement);
    const tab = ctx.dialog.dispararKey({ key: "Tab" });
    expect(tab.preventDefault).toHaveBeenCalled();
    expect(ctx.fecharBtn.focus).toHaveBeenCalled();

    ctrl!.fechar();
    expect(ctx.dialog.open).toBe(false);
    expect(foco).toHaveBeenCalled();
  });

  it("fecha com clique no backdrop (fallback sem closedby nativo)", () => {
    const ctx = docModal();
    // Sem HTMLDialogElement.closedBy (ambiente de teste), o fallback liga.
    const ctrl = criarAjudaAtalhos(ctx.doc, ctx.doc.body as HTMLElement);
    ctrl!.abrir();
    expect(ctx.dialog.open).toBe(true);
    // Clique dentro do dialog: não fecha.
    ctx.dispararPointer("pointerdown", { clientX: 200, clientY: 200 });
    ctx.dispararPointer("pointerup", { clientX: 200, clientY: 200 });
    expect(ctx.dialog.open).toBe(true);
    // Clique no backdrop: fecha.
    ctx.dispararPointer("pointerdown", { clientX: 10, clientY: 10 });
    ctx.dispararPointer("pointerup", { clientX: 10, clientY: 10 });
    expect(ctx.dialog.open).toBe(false);
  });
});

describe("atalhos globais — proteção em campos de formulário", () => {
  it("nunca dispara ? / a / t em input, textarea, select ou contentEditable", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(ehCampoDeTexto({ tagName: tag })).toBe(true);
      expect(deveAlternarAjuda({ key: "?" }, { tagName: tag })).toBe(false);
    }
    expect(ehCampoDeTexto({ tagName: "DIV", isContentEditable: true })).toBe(
      true,
    );
    expect(
      deveAlternarAjuda(
        { key: "?" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
  });

  it("ligarAtalhos ignora ? com foco em campos editáveis", () => {
    const ctx = docModal();
    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      ctx.dispararKey({ key: "?" }, { tagName: tag, isContentEditable: false });
      expect(ctx.dialog.open).toBe(false);
    }
    ctx.dispararKey({ key: "?" }, { tagName: "DIV", isContentEditable: true });
    expect(ctx.dialog.open).toBe(false);
  });
});
