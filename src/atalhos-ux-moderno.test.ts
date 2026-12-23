/**
 * Polimento UX do modal de atalhos e do botão Imprimir / PDF:
 * isolamento do CSS, a11y (ARIA, Escape, foco) e regras mobile/print/tema.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { criarAjudaAtalhos, markupAjudaAtalhos } from "./atalhos-teclado";
import { botaoImprimir, ARIA_IMPRIMIR } from "./imprimir";
import { ligarAtalhos } from "./atalhos";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

describe("atalhos-ux-moderno.css (isolamento)", () => {
  const css = ler("atalhos-ux-moderno.css");
  const teclado = ler("atalhos-teclado.ts");
  const ajuda = ler("atalhos-ajuda.ts");
  const imprimir = ler("imprimir.ts");
  const style = ler("style.css");
  const main = ler("main.ts");

  it("é importado pelos módulos do escopo e não por style.css / main.ts", () => {
    expect(teclado).toContain('import "./atalhos-ux-moderno.css"');
    expect(ajuda).toContain('import "./atalhos-ux-moderno.css"');
    expect(imprimir).toContain('import "./atalhos-ux-moderno.css"');
    expect(
      teclado.indexOf('import "./atalhos-ux-moderno.css"'),
    ).toBeGreaterThan(teclado.indexOf('import "./atalhos-moderno.css"'));
    expect(style).not.toContain("atalhos-ux-moderno");
    expect(main).not.toContain("atalhos-ux-moderno");
    expect(teclado).not.toContain('import "./style.css"');
    expect(imprimir).not.toContain('import "./style.css"');
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre modal + imprimir: kbd, foco, escuro, 360px, motion e print", () => {
    expect(css).toContain(".atalhos-ajuda-moderna");
    expect(css).toContain(".atalhos-ajuda-ux");
    expect(css).toContain("kbd");
    expect(css).toContain("border-bottom-width");
    expect(css).toContain(".atalhos-ajuda-fechar:focus-visible");
    expect(css).toContain(".btn-imprimir:focus-visible");
    expect(css).toContain("[data-imprimir]:focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*\.atalhos-ajuda[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.btn-imprimir[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\[data-imprimir\][\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("var(--cor-texto");
    expect(css).toContain("var(--cor-texto-suave");
  });
});

describe("markupAjudaAtalhos — ARIA e agrupamento UX", () => {
  it("expõe dialog com role, aria-modal, aria-labelledby e classe UX", () => {
    const html = markupAjudaAtalhos();
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="atalhos-ajuda-titulo"');
    expect(html).toContain("atalhos-ajuda-moderna");
    expect(html).toContain("atalhos-ajuda-ux");
    expect(html).toContain('closedby="any"');
    expect(html).toContain("atalhos-ajuda-grupo");
    expect(html).toContain("<kbd>?</kbd>");
    expect(html).toContain("data-atalhos-fechar");
  });
});

describe("botaoImprimir — ação secundária", () => {
  it("mantém classes discretas, aria-label e data-imprimir", () => {
    const h = botaoImprimir();
    expect(h).toContain("copiar-link");
    expect(h).toContain("btn-imprimir");
    expect(h).toContain("data-imprimir");
    expect(h).toContain(`aria-label="${ARIA_IMPRIMIR}"`);
    expect(h).toContain("imprimir-rotulo");
    expect(h).toContain("imprimir-icone");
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
      coords: { clientX: number; clientY: number },
    ) {
      const evento = { ...coords };
      for (const fn of [...(dialogOuvintes.get(tipo) ?? [])]) {
        fn(evento as unknown as Event);
      }
    },
  };
}

describe("criarAjudaAtalhos — abertura, Escape, clique fora e foco", () => {
  it("abre, fecha com Escape e devolve o foco ao disparador", async () => {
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

  it("restaura o foco ao fechar pelo controle e fecha no clique fora", () => {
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
    expect(ctx.fecharBtn.focus).toHaveBeenCalled();

    ctx.dispararPointer("pointerdown", { clientX: 10, clientY: 10 });
    ctx.dispararPointer("pointerup", { clientX: 10, clientY: 10 });
    expect(ctx.dialog.open).toBe(false);
    expect(foco).toHaveBeenCalled();
  });
});
