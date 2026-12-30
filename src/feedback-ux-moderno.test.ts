/**
 * Polimento UX de feedback (skeletons, toasts, erro de rede):
 * isolamento do CSS, a11y e regras de mobile/print/tema.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MENSAGEM_ERRO_REDE,
  ROTULO_TENTAR_NOVAMENTE,
  markupErroRede,
} from "./erro-rede";
import { renderizarSkeletonPagina } from "./skeleton";
import {
  CLASSE_TOAST_FECHAR,
  ID_REGIAO_TOAST,
  ROTULO_FECHAR_TOAST,
  limparToast,
  mostrarToast,
  type DocToast,
} from "./toast";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

type NoFake = {
  id: string;
  className: string;
  textContent: string;
  attrs: Record<string, string>;
  filhos: NoFake[];
  listeners: Record<string, Array<(ev?: unknown) => void>>;
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  appendChild(no: NoFake): NoFake;
  replaceChildren(...nos: NoFake[]): void;
  addEventListener(tipo: string, fn: (ev?: unknown) => void): void;
};

function noFake(): NoFake {
  const no: NoFake = {
    id: "",
    className: "",
    textContent: "",
    attrs: {},
    filhos: [],
    listeners: {},
    setAttribute(nome, valor) {
      no.attrs[nome] = valor;
    },
    getAttribute(nome) {
      return no.attrs[nome] ?? null;
    },
    appendChild(filho) {
      no.filhos.push(filho);
      return filho;
    },
    replaceChildren(...nos) {
      no.filhos = [...nos];
      if (nos.length === 0) no.textContent = "";
    },
    addEventListener(tipo, fn) {
      (no.listeners[tipo] ??= []).push(fn);
    },
  };
  return no;
}

function docFake(): { doc: DocToast; nos: Map<string, NoFake> } {
  const nos = new Map<string, NoFake>();
  const doc: DocToast = {
    getElementById(id) {
      return (nos.get(id) as unknown as HTMLElement) ?? null;
    },
    createElement() {
      return noFake() as unknown as HTMLElement;
    },
    body: {
      appendChild(no) {
        const el = no as unknown as NoFake;
        if (el.id) nos.set(el.id, el);
        return no;
      },
    },
  };
  return { doc, nos };
}

describe("feedback-ux-moderno.css (isolamento)", () => {
  const css = ler("./feedback-ux-moderno.css");
  const toast = ler("./toast.ts");
  const skeleton = ler("./skeleton.ts");
  const erro = ler("./erro-rede.ts");
  const style = ler("./style.css");
  const main = ler("./main.ts");

  it("é importado pelos três módulos e não por style.css / main.ts", () => {
    expect(toast).toContain('import "./feedback-ux-moderno.css"');
    expect(skeleton).toContain('import "./feedback-ux-moderno.css"');
    expect(erro).toContain('import "./feedback-ux-moderno.css"');
    expect(toast.indexOf('import "./feedback-ux-moderno.css"')).toBeGreaterThan(
      toast.indexOf('import "./feedback-moderno.css"'),
    );
    expect(
      skeleton.indexOf('import "./feedback-ux-moderno.css"'),
    ).toBeGreaterThan(skeleton.indexOf('import "./feedback-moderno.css"'));
    expect(style).not.toContain("feedback-ux-moderno");
    expect(main).not.toContain("feedback-ux-moderno");
    expect(toast).not.toContain('import "./style.css"');
    expect(skeleton).not.toContain('import "./style.css"');
    expect(erro).not.toContain('import "./style.css"');
  });

  it("cobre skeletons, toasts e erro: CLS, foco, escuro, 360px, motion e print", () => {
    expect(css).toContain(".esqueleto");
    expect(css).toContain("contain: layout style");
    expect(css).toContain(".qc-toast-regiao");
    expect(css).toContain(".qc-toast");
    expect(css).toContain(".erro-rede");
    expect(css).toContain(".erro-rede-retry:focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.esqueleto/);
    expect(css).toMatch(/@media print[\s\S]*?\.qc-toast-regiao/);
    expect(css).toMatch(/@media print[\s\S]*?\.erro-rede/);
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
    expect(css).toMatch(/min-height:\s*44px/);
  });
});

describe("renderização e acessibilidade (skeleton / toast / erro)", () => {
  it("skeleton anuncia carregamento com role=status e aria-live polite", () => {
    const html = renderizarSkeletonPagina({ kpis: 2, linhas: 2 });
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Carregando conteúdo");
  });

  it("toast de erro usa aria-live assertive e fecha pelo botão", () => {
    const { doc, nos } = docFake();
    mostrarToast("Falha ao salvar", doc, { tipo: "erro" });
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.getAttribute("role")).toBe("alert");
    expect(regiao.getAttribute("aria-live")).toBe("assertive");
    const fechar = regiao.filhos[0].filhos[2];
    expect(fechar.className).toBe(CLASSE_TOAST_FECHAR);
    expect(fechar.getAttribute("aria-label")).toBe(ROTULO_FECHAR_TOAST);
    fechar.listeners.click![0]!();
    expect(regiao.filhos).toHaveLength(0);
    limparToast(doc);
  });

  it("erro de rede expõe alert assertive e rótulo de retry em português", () => {
    const html = markupErroRede({ detalhe: "HTTP 503" });
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-live="assertive"');
    expect(html).toContain(MENSAGEM_ERRO_REDE);
    expect(html).toContain(ROTULO_TENTAR_NOVAMENTE);
    expect(html).toContain("HTTP 503");
    expect(html).toContain("data-erro-rede-retry");
  });
});
