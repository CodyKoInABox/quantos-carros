/**
 * Polimento visual do modal de Atalhos (`?` / botão Atalhos):
 * isolamento do CSS, chips <kbd>, fechar ≥40px, 360/1440, tema e print.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { criarAjudaAtalhos, markupAjudaAtalhos } from "./atalhos-teclado";
import { ligarAtalhos } from "./atalhos";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

describe("atalhos-modal-moderno.css (isolamento)", () => {
  const css = ler("atalhos-modal-moderno.css");
  const teclado = ler("atalhos-teclado.ts");
  const style = ler("style.css");
  const main = ler("main.ts");
  const rodape = ler("rodape-moderno.css");
  const homeMapa = ler("home-mapa-ui.css");

  it("é importado pelo módulo de atalhos e não toca arquivos proibidos", () => {
    expect(teclado).toContain('import "./atalhos-modal-moderno.css"');
    expect(
      teclado.indexOf('import "./atalhos-modal-moderno.css"'),
    ).toBeGreaterThan(teclado.indexOf('import "./atalhos-ux-moderno.css"'));
    expect(style).not.toContain("atalhos-modal-moderno");
    expect(main).not.toContain("atalhos-modal-moderno");
    expect(rodape).not.toContain("atalhos-modal-moderno");
    expect(homeMapa).not.toContain("atalhos-modal-moderno");
    expect(teclado).not.toContain('import "./style.css"');
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
    expect(css).not.toMatch(/@import\s+["'].*rodape-moderno/);
    expect(css).not.toMatch(/@import\s+["'].*home-mapa-ui/);
  });

  it("cobre kbd, fechar ≥40px, foco, escuro, 360/1440, motion e print", () => {
    expect(css).toContain(".atalhos-ajuda-modal");
    expect(css).toContain("kbd");
    expect(css).toContain("border-bottom-width");
    expect(css).toContain("box-shadow");
    expect(css).toContain(".atalhos-ajuda-fechar");
    expect(css).toContain(".atalhos-ajuda-fechar:focus-visible");
    expect(css).toMatch(/--amm-alvo:\s*2\.5rem/);
    expect(css).toMatch(/min-width:\s*var\(--amm-alvo\)/);
    expect(css).toMatch(/min-height:\s*var\(--amm-alvo\)/);
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1440px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toContain("grid-template-columns");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(
      /@media print[\s\S]*\.atalhos-ajuda-modal[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.atalhos-ajuda-fechar[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("var(--cor-texto");
    expect(css).toContain("var(--cor-texto-suave");
  });

  it("equilibra o subtítulo do lead (sem órfão 'fecha.')", () => {
    expect(css).toMatch(/\.atalhos-ajuda-lead\s*\{[^}]*text-wrap:\s*balance/s);
  });
});

describe("markupAjudaAtalhos — classe modal moderna", () => {
  it("expõe dialog com atalhos-ajuda-modal, ARIA e teclas <kbd>", () => {
    const html = markupAjudaAtalhos();
    expect(html).toContain("atalhos-ajuda-modal");
    expect(html).toContain("atalhos-ajuda-moderna");
    expect(html).toContain("atalhos-ajuda-ux");
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="atalhos-ajuda-titulo"');
    expect(html).toContain("Atalhos de teclado");
    expect(html).toContain("Esc ou clique fora fecha");
    expect(html).toContain("data-atalhos-fechar");
    expect(html).toContain('aria-label="Fechar"');
    expect(html).toContain("<kbd>?</kbd>");
    expect(html).toContain("<kbd>Ctrl</kbd>");
    expect(html).toContain("atalhos-ajuda-grupo");
    expect(html).toContain("Busca e ajuda");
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
    className:
      "atalhos-ajuda atalhos-ajuda-moderna atalhos-ajuda-ux atalhos-ajuda-modal",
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
  };
}

describe("criarAjudaAtalhos — abertura e Escape (camada modal)", () => {
  it("abre com ?, foca o fechar e restaura o foco no Escape", async () => {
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
    expect(ctx.dialog.className).toContain("atalhos-ajuda-modal");
    expect(ctx.fecharBtn.focus).toHaveBeenCalled();

    ctx.dispararKey({ key: "Escape" });
    expect(ctx.dialog.open).toBe(false);
    expect(foco).toHaveBeenCalled();
  });

  it("restaura o foco ao fechar pelo controle", () => {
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

    ctrl!.fechar();
    expect(ctx.dialog.open).toBe(false);
    expect(foco).toHaveBeenCalled();
  });
});
