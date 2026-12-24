/**
 * CSS isolado de toasts + estados de carregamento/erro/vazio.
 * Não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MENSAGEM_ERRO_REDE,
  ROTULO_TENTAR_NOVAMENTE,
  markupErroRede,
} from "./erro-rede";
import { renderizarEstadoVazio, renderizarSkeletonPagina } from "./skeleton";
import {
  CLASSE_TOAST,
  CLASSE_TOAST_FECHAR,
  ID_REGIAO_TOAST,
  ROTULO_FECHAR_TOAST,
  limparToast,
  mostrarToast,
  type DocToast,
} from "./toast";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./feedback-toast-moderno.css");
const toastSrc = ler("./toast.ts");
const skeletonSrc = ler("./skeleton.ts");
const erroSrc = ler("./erro-rede.ts");
const style = ler("./style.css");
const main = ler("./main.ts");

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

describe("feedback-toast-moderno.css (isolamento)", () => {
  it("é importado por toast/skeleton/erro-rede e não por style.css / main.ts", () => {
    expect(toastSrc).toContain('import "./feedback-toast-moderno.css"');
    expect(skeletonSrc).toContain('import "./feedback-toast-moderno.css"');
    expect(erroSrc).toContain('import "./feedback-toast-moderno.css"');
    expect(
      toastSrc.indexOf('import "./feedback-toast-moderno.css"'),
    ).toBeGreaterThan(
      toastSrc.indexOf('import "./estados-feedback-ux-moderno.css"'),
    );
    expect(
      skeletonSrc.indexOf('import "./feedback-toast-moderno.css"'),
    ).toBeGreaterThan(
      skeletonSrc.indexOf('import "./estados-feedback-ux-moderno.css"'),
    );
    expect(
      erroSrc.indexOf('import "./feedback-toast-moderno.css"'),
    ).toBeGreaterThan(
      erroSrc.indexOf('import "./estados-feedback-ux-moderno.css"'),
    );
    expect(style).not.toContain("feedback-toast-moderno");
    expect(main).not.toContain("feedback-toast-moderno");
    expect(toastSrc).not.toContain('import "./style.css"');
    expect(skeletonSrc).not.toContain('import "./style.css"');
    expect(erroSrc).not.toContain('import "./style.css"');
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre superfície, contraste, 600px/360px, motion, print e tema escuro", () => {
    expect(css).toContain(".qc-toast-regiao");
    expect(css).toContain(".qc-toast");
    expect(css).toContain(".qc-toast-mensagem");
    expect(css).toContain(".qc-toast-fechar:focus-visible");
    expect(css).toContain("--ftm-superficie");
    expect(css).toContain("--ftm-sombra");
    expect(css).toContain("--ftm-borda");
    expect(css).toContain("backdrop-filter");
    expect(css).toContain("box-shadow");
    expect(css).toContain(".erro-rede");
    expect(css).toContain(".erro-rede-mensagem");
    expect(css).toContain(".erro-rede-retry:focus-visible");
    expect(css).toContain(".esqueleto");
    expect(css).toContain(".qc-estado-vazio");
    expect(css).toContain(".qc-estado-vazio-titulo");
    expect(css).toContain(".qc-estado-vazio-texto");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("var(--altura-nav-mobile, 58px)");
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.qc-toast[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.qc-toast-regiao/);
    expect(css).toMatch(/@media print[\s\S]*\.esqueleto/);
    expect(css).toMatch(/@media print[\s\S]*\.erro-rede/);
  });

  it("reafirma bottom acima da nav mobile em ≤600px depois da regra base", () => {
    const base = css.search(
      /\.qc-toast-regiao\s*\{[^}]*bottom:\s*max\(1\.15rem/s,
    );
    expect(base).toBeGreaterThanOrEqual(0);
    const depois = css.slice(base);
    expect(depois).toMatch(
      /@media \(max-width: 600px\)\s*\{[\s\S]*?\.qc-toast-regiao\s*\{[^}]*var\(--altura-nav-mobile,\s*58px\)/s,
    );
    // Folga à direita evita sobrepor o ↑ Topo flutuante.
    expect(depois).toMatch(
      /@media \(max-width: 600px\)\s*\{[\s\S]*?\.qc-toast-regiao\s*\{[^}]*right:\s*max\(3\.75rem/s,
    );
    expect(depois).toMatch(
      /@media \(max-width: 600px\)\s*\{[\s\S]*?\.qc-toast\s*\{[^}]*width:\s*max-content/s,
    );
  });
});

describe("toast / skeleton / erro observáveis (pt-BR)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    limparToast();
    vi.useRealTimers();
  });

  it("toast de sucesso/erro mantém a11y e mensagem em português", () => {
    const { doc, nos } = docFake();
    mostrarToast("Link copiado", doc, { tipo: "sucesso" });
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.getAttribute("role")).toBe("status");
    expect(regiao.getAttribute("aria-live")).toBe("polite");
    expect(regiao.filhos[0].className).toContain(`${CLASSE_TOAST}--sucesso`);
    expect(regiao.filhos[0].filhos[1].textContent).toBe("Link copiado");

    mostrarToast("Falha ao exportar", doc, { tipo: "erro" });
    expect(regiao.getAttribute("role")).toBe("alert");
    expect(regiao.getAttribute("aria-live")).toBe("assertive");
    expect(regiao.filhos[0].className).toContain(`${CLASSE_TOAST}--erro`);
    const fechar = regiao.filhos[0].filhos[2];
    expect(fechar.className).toBe(CLASSE_TOAST_FECHAR);
    expect(fechar.getAttribute("aria-label")).toBe(ROTULO_FECHAR_TOAST);
    fechar.listeners.click![0]!();
    expect(regiao.filhos).toHaveLength(0);
  });

  it("skeleton anuncia carregamento e estado vazio permanece polite", () => {
    const skeleton = renderizarSkeletonPagina({ kpis: 2, linhas: 2 });
    expect(skeleton).toContain('role="status"');
    expect(skeleton).toContain('aria-live="polite"');
    expect(skeleton).toContain('aria-busy="true"');
    expect(skeleton).toContain("Carregando conteúdo");

    const vazio = renderizarEstadoVazio({
      titulo: "Nada por aqui",
      texto: "Favorite um município para começar.",
      acao: { rotulo: "Abrir mapa", href: "#/" },
    });
    expect(vazio).toContain('role="status"');
    expect(vazio).toContain("qc-estado-vazio-titulo");
    expect(vazio).toContain("Nada por aqui");
    expect(vazio).toContain("Favorite um município para começar.");
  });

  it("erro de rede expõe alert assertive e retry em português", () => {
    const html = markupErroRede({ detalhe: "HTTP 503" });
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-live="assertive"');
    expect(html).toContain(MENSAGEM_ERRO_REDE);
    expect(html).toContain(ROTULO_TENTAR_NOVAMENTE);
    expect(html).toContain("HTTP 503");
  });
});
