import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_TOAST,
  CLASSE_TOAST_FECHAR,
  CLASSE_TOAST_ICONE,
  CLASSE_TOAST_MENSAGEM,
  ID_REGIAO_TOAST,
  ROTULO_FECHAR_TOAST,
  ROTULO_REGIAO_TOAST,
  TEMPO_TOAST_MS,
  limparToast,
  mostrarToast,
  type DocToast,
} from "./toast";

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

function noFake(tag = "div"): NoFake {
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
  void tag;
  return no;
}

function docFake(): { doc: DocToast; body: NoFake; nos: Map<string, NoFake> } {
  const nos = new Map<string, NoFake>();
  const body = noFake("body");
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
        body.appendChild(el);
        return no;
      },
    },
  };
  return { doc, body, nos };
}

describe("toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    limparToast();
    vi.useRealTimers();
  });

  it("cria região aria-live e exibe a mensagem com ícone e fechar", () => {
    const { doc, nos } = docFake();
    mostrarToast("Link copiado", doc);
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.getAttribute("role")).toBe("status");
    expect(regiao.getAttribute("aria-live")).toBe("polite");
    expect(regiao.getAttribute("aria-label")).toBe(ROTULO_REGIAO_TOAST);
    expect(regiao.filhos).toHaveLength(1);
    const toast = regiao.filhos[0];
    expect(toast.className).toBe(`${CLASSE_TOAST} ${CLASSE_TOAST}--info`);
    expect(toast.filhos.map((f) => f.className)).toEqual([
      CLASSE_TOAST_ICONE,
      CLASSE_TOAST_MENSAGEM,
      CLASSE_TOAST_FECHAR,
    ]);
    expect(toast.filhos[1].textContent).toBe("Link copiado");
    expect(toast.filhos[2].getAttribute("aria-label")).toBe(
      ROTULO_FECHAR_TOAST,
    );
    expect(toast.filhos[2].getAttribute("type")).toBe("button");
  });

  it("aplica variante de tipo (sucesso / erro) e aria-live conforme urgência", () => {
    const { doc, nos } = docFake();
    mostrarToast("Salvo", doc, { tipo: "sucesso" });
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.filhos[0].className).toContain(`${CLASSE_TOAST}--sucesso`);
    expect(regiao.getAttribute("role")).toBe("status");
    expect(regiao.getAttribute("aria-live")).toBe("polite");

    mostrarToast("Falhou", doc, { tipo: "erro", duracaoMs: 1000 });
    expect(regiao.filhos[0].className).toContain(`${CLASSE_TOAST}--erro`);
    expect(regiao.getAttribute("role")).toBe("alert");
    expect(regiao.getAttribute("aria-live")).toBe("assertive");

    mostrarToast("Info", doc, { tipo: "info" });
    expect(regiao.getAttribute("role")).toBe("status");
    expect(regiao.getAttribute("aria-live")).toBe("polite");
  });

  it("fecha ao clicar no botão e expõe aria-label de fechar", () => {
    const { doc, nos } = docFake();
    mostrarToast("Fechar-me", doc);
    const fechar = nos.get(ID_REGIAO_TOAST)!.filhos[0].filhos[2];
    expect(fechar.className).toBe(CLASSE_TOAST_FECHAR);
    expect(fechar.getAttribute("aria-label")).toBe(ROTULO_FECHAR_TOAST);
    fechar.listeners.click![0]!();
    expect(nos.get(ID_REGIAO_TOAST)!.filhos).toHaveLength(0);
  });

  it("substitui o toast anterior em vez de empilhar", () => {
    const { doc, nos } = docFake();
    mostrarToast("Primeiro", doc);
    mostrarToast("Segundo", doc);
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.filhos).toHaveLength(1);
    expect(regiao.filhos[0].filhos[1].textContent).toBe("Segundo");
  });

  it("remove o toast após o auto-dismiss", () => {
    const { doc, nos } = docFake();
    mostrarToast("Sumindo", doc);
    expect(nos.get(ID_REGIAO_TOAST)!.filhos).toHaveLength(1);
    vi.advanceTimersByTime(TEMPO_TOAST_MS);
    expect(nos.get(ID_REGIAO_TOAST)!.filhos).toHaveLength(0);
  });

  it("reinicia o timer ao substituir", () => {
    const { doc, nos } = docFake();
    mostrarToast("A", doc);
    vi.advanceTimersByTime(TEMPO_TOAST_MS - 200);
    mostrarToast("B", doc);
    vi.advanceTimersByTime(200);
    expect(nos.get(ID_REGIAO_TOAST)!.filhos[0].filhos[1].textContent).toBe("B");
    vi.advanceTimersByTime(TEMPO_TOAST_MS);
    expect(nos.get(ID_REGIAO_TOAST)!.filhos).toHaveLength(0);
  });

  it("adia o dismiss enquanto o toast tem foco", () => {
    const { doc, nos } = docFake();
    mostrarToast("Foco", doc);
    const toast = nos.get(ID_REGIAO_TOAST)!.filhos[0];
    toast.listeners.focusin![0]!();
    vi.advanceTimersByTime(TEMPO_TOAST_MS);
    expect(nos.get(ID_REGIAO_TOAST)!.filhos).toHaveLength(1);
    toast.listeners.focusout![0]!();
    vi.advanceTimersByTime(800);
    expect(nos.get(ID_REGIAO_TOAST)!.filhos).toHaveLength(0);
  });

  it("ignora mensagem vazia e ausência de document", () => {
    const { doc, nos } = docFake();
    mostrarToast("   ", doc);
    expect(nos.size).toBe(0);
    mostrarToast("oi", undefined);
    expect(nos.size).toBe(0);
  });
});

describe("toast no stylesheet", () => {
  it("define posição com safe-area, reduced-motion e print em feedback-ui.css", async () => {
    const { readFileSync } = await import("node:fs");
    const texto = readFileSync(
      new URL("./feedback-ui.css", import.meta.url),
      "utf8",
    );
    expect(texto).toContain(".qc-toast-regiao");
    expect(texto).toContain("safe-area-inset-bottom");
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.qc-toast/,
    );
    expect(texto).toMatch(/@media print[\s\S]*\.qc-toast-regiao/);
    expect(texto).toContain("backdrop-filter");
    expect(texto).toContain(".qc-toast-fechar");
  });

  it("reafirma bottom acima da nav mobile depois da regra base do toast", async () => {
    const { readFileSync } = await import("node:fs");
    const texto = readFileSync(
      new URL("./feedback-ui.css", import.meta.url),
      "utf8",
    );
    // A regra base (bottom: max(1rem, …)) não pode ficar por último senão
    // anula o deslocamento com --altura-nav-mobile.
    const base = texto.search(
      /\.qc-toast-regiao\s*\{[^}]*bottom:\s*max\(1rem/s,
    );
    expect(base).toBeGreaterThanOrEqual(0);
    const depois = texto.slice(base);
    expect(depois).toMatch(
      /@media \(max-width: 768px\)\s*\{\s*\.qc-toast-regiao\s*\{[^}]*var\(--altura-nav-mobile/s,
    );
  });

  it("importa feedback-ux-moderno.css com folga em 360px e print", async () => {
    const { readFileSync } = await import("node:fs");
    const modulo = readFileSync(new URL("./toast.ts", import.meta.url), "utf8");
    const ux = readFileSync(
      new URL("./feedback-ux-moderno.css", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain('import "./feedback-ux-moderno.css"');
    expect(modulo).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(ux).toMatch(/@media \(max-width: 360px\)[\s\S]*\.qc-toast-regiao/);
    expect(ux).toMatch(/@media print[\s\S]*\.qc-toast-regiao/);
    expect(ux).toContain(":focus-visible");
  });
});
