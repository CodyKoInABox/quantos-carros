import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_TOAST,
  ID_REGIAO_TOAST,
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
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  appendChild(no: NoFake): NoFake;
  replaceChildren(...nos: NoFake[]): void;
};

function noFake(tag = "div"): NoFake {
  const no: NoFake = {
    id: "",
    className: "",
    textContent: "",
    attrs: {},
    filhos: [],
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

  it("cria região aria-live e exibe a mensagem", () => {
    const { doc, nos } = docFake();
    mostrarToast("Link copiado", doc);
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.getAttribute("role")).toBe("status");
    expect(regiao.getAttribute("aria-live")).toBe("polite");
    expect(regiao.filhos).toHaveLength(1);
    expect(regiao.filhos[0].className).toBe(CLASSE_TOAST);
    expect(regiao.filhos[0].textContent).toBe("Link copiado");
  });

  it("substitui o toast anterior em vez de empilhar", () => {
    const { doc, nos } = docFake();
    mostrarToast("Primeiro", doc);
    mostrarToast("Segundo", doc);
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.filhos).toHaveLength(1);
    expect(regiao.filhos[0].textContent).toBe("Segundo");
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
    expect(nos.get(ID_REGIAO_TOAST)!.filhos[0].textContent).toBe("B");
    vi.advanceTimersByTime(TEMPO_TOAST_MS);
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
  it("define posição com safe-area, reduced-motion e print", async () => {
    const { readFileSync } = await import("node:fs");
    const texto = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(texto).toContain(".qc-toast-regiao");
    expect(texto).toContain("safe-area-inset-bottom");
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.qc-toast/,
    );
    expect(texto).toMatch(/@media print[\s\S]*\.qc-toast-regiao/);
  });

  it("reafirma bottom acima da nav mobile depois da regra base do toast", async () => {
    const { readFileSync } = await import("node:fs");
    const texto = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    // A regra base (bottom: max(1rem, …)) não pode ficar por último senão
    // anula o deslocamento com --altura-nav-mobile.
    const base = texto.search(
      /\.qc-toast-regiao\s*\{[^}]*bottom:\s*max\(1rem/s,
    );
    expect(base).toBeGreaterThanOrEqual(0);
    const depois = texto.slice(base);
    expect(depois).toMatch(
      /@media \(max-width: 768px\)\s*\{\s*\.qc-toast-regiao\s*\{[^}]*var\(--altura-nav-mobile\)/s,
    );
  });
});
