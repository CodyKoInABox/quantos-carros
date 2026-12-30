import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_OFFLINE_BANNER,
  CLASSE_OFFLINE_BANNER_FECHAR,
  CLASSE_OFFLINE_BANNER_ONLINE,
  CLASSE_OFFLINE_BANNER_TEXTO,
  ID_OFFLINE_BANNER,
  ROTULO_DISPENSAR,
  TEMPO_ONLINE_MS,
  TEXTO_OFFLINE,
  TEXTO_ONLINE,
  ligarOfflineBanner,
  markupOfflineBanner,
  type DocOfflineBanner,
  type JanelaOfflineBanner,
} from "./offline-banner";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

type NoFake = {
  id: string;
  className: string;
  textContent: string;
  hidden: boolean;
  attrs: Record<string, string>;
  classTokens: Set<string>;
  filhos: NoFake[];
  listeners: Map<string, Set<EventListener>>;
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  appendChild(no: NoFake): NoFake;
  querySelector(sel: string): NoFake | null;
  classList: {
    add(token: string): void;
    remove(token: string): void;
    contains(token: string): boolean;
  };
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
  click(): void;
};

function noFake(): NoFake {
  const no: NoFake = {
    id: "",
    className: "",
    textContent: "",
    hidden: false,
    attrs: {},
    classTokens: new Set(),
    filhos: [],
    listeners: new Map(),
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
    querySelector(sel) {
      const classe = sel.startsWith(".") ? sel.slice(1) : sel;
      for (const f of no.filhos) {
        if (f.className === classe || f.classTokens.has(classe)) return f;
        if (f.id === sel.replace(/^#/, "")) return f;
      }
      return null;
    },
    classList: {
      add(token) {
        no.classTokens.add(token);
        const partes = no.className.split(/\s+/).filter(Boolean);
        if (!partes.includes(token)) {
          no.className = [...partes, token].join(" ");
        }
      },
      remove(token) {
        no.classTokens.delete(token);
        no.className = no.className
          .split(/\s+/)
          .filter((t) => t && t !== token)
          .join(" ");
      },
      contains(token) {
        return (
          no.classTokens.has(token) || no.className.split(/\s+/).includes(token)
        );
      },
    },
    addEventListener(tipo, fn) {
      if (!no.listeners.has(tipo)) no.listeners.set(tipo, new Set());
      no.listeners.get(tipo)!.add(fn);
    },
    removeEventListener(tipo, fn) {
      no.listeners.get(tipo)?.delete(fn);
    },
    click() {
      for (const fn of [...(no.listeners.get("click") ?? [])]) {
        fn(new Event("click"));
      }
    },
  };
  return no;
}

function ambienteFalso(onlineInicial: boolean) {
  const nos = new Map<string, NoFake>();
  const body = noFake();
  const ouvintes = new Map<string, Set<EventListener>>();
  let onLine = onlineInicial;
  const clearTimeoutSpy = vi.fn((id: number) => {
    globalThis.clearTimeout(id);
  });
  const setTimeoutSpy = vi.fn((handler: () => void, timeout: number) => {
    return globalThis.setTimeout(handler, timeout) as unknown as number;
  });

  const doc: DocOfflineBanner = {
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
        if (el.className) {
          for (const t of el.className.split(/\s+/).filter(Boolean)) {
            el.classTokens.add(t);
          }
        }
        body.appendChild(el);
        return no;
      },
    },
  };

  const janela: JanelaOfflineBanner = {
    navigator: {
      get onLine() {
        return onLine;
      },
    },
    addEventListener(tipo, fn) {
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, new Set());
      ouvintes.get(tipo)!.add(fn);
    },
    removeEventListener(tipo, fn) {
      ouvintes.get(tipo)?.delete(fn);
    },
    setTimeout: setTimeoutSpy,
    clearTimeout: clearTimeoutSpy,
  };

  return {
    doc,
    janela,
    nos,
    ouvintes,
    setTimeoutSpy,
    clearTimeoutSpy,
    setOnline(v: boolean) {
      onLine = v;
    },
    disparar(tipo: "offline" | "online") {
      onLine = tipo === "online";
      for (const fn of [...(ouvintes.get(tipo) ?? [])]) {
        fn(new Event(tipo));
      }
    },
    banner() {
      return nos.get(ID_OFFLINE_BANNER)!;
    },
    texto() {
      return this.banner().querySelector(`.${CLASSE_OFFLINE_BANNER_TEXTO}`)!;
    },
    fechar() {
      return this.banner().querySelector(
        `.${CLASSE_OFFLINE_BANNER_FECHAR}`,
      )! as NoFake;
    },
  };
}

describe("markupOfflineBanner", () => {
  it("inclui role=status, aria-live, textos de acessibilidade e hidden", () => {
    const html = markupOfflineBanner();
    expect(html).toContain(`id="${ID_OFFLINE_BANNER}"`);
    expect(html).toContain(`class="${CLASSE_OFFLINE_BANNER}"`);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain("hidden");
    expect(html).toContain(`aria-label="${ROTULO_DISPENSAR}"`);
    expect(html).toContain(`title="${ROTULO_DISPENSAR}"`);
    expect(html).toContain("×");
  });
});

describe("ligarOfflineBanner", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("inicia online: banner oculto", () => {
    const amb = ambienteFalso(true);
    const dispose = ligarOfflineBanner(amb.doc, amb.janela);
    const banner = amb.banner();
    expect(banner.hidden).toBe(true);
    expect(banner.getAttribute("role")).toBe("status");
    expect(banner.getAttribute("aria-live")).toBe("polite");
    expect(amb.texto().textContent).toBe("");
    dispose();
  });

  it("inicia offline: banner visível com mensagem", () => {
    const amb = ambienteFalso(false);
    ligarOfflineBanner(amb.doc, amb.janela);
    const banner = amb.banner();
    expect(banner.hidden).toBe(false);
    expect(amb.texto().textContent).toBe(TEXTO_OFFLINE);
    expect(banner.classList.contains(CLASSE_OFFLINE_BANNER_ONLINE)).toBe(false);
  });

  it("offline → online: mostra reconexão e auto-oculta após ~3s", () => {
    const amb = ambienteFalso(true);
    ligarOfflineBanner(amb.doc, amb.janela);
    expect(amb.banner().hidden).toBe(true);

    amb.disparar("offline");
    expect(amb.banner().hidden).toBe(false);
    expect(amb.texto().textContent).toBe(TEXTO_OFFLINE);

    amb.disparar("online");
    expect(amb.banner().hidden).toBe(false);
    expect(amb.texto().textContent).toBe(TEXTO_ONLINE);
    expect(amb.banner().classList.contains(CLASSE_OFFLINE_BANNER_ONLINE)).toBe(
      true,
    );

    vi.advanceTimersByTime(TEMPO_ONLINE_MS - 1);
    expect(amb.banner().hidden).toBe(false);

    vi.advanceTimersByTime(1);
    expect(amb.banner().hidden).toBe(true);
    expect(amb.texto().textContent).toBe("");
  });

  it("usa o timer da janela injetada (clearTimeout limpo)", () => {
    const amb = ambienteFalso(true);
    ligarOfflineBanner(amb.doc, amb.janela);
    amb.disparar("offline");
    amb.disparar("online");
    expect(amb.setTimeoutSpy).toHaveBeenCalledWith(
      expect.any(Function),
      TEMPO_ONLINE_MS,
    );
    // Novo offline cancela o timer de reconexão.
    amb.disparar("offline");
    expect(amb.clearTimeoutSpy).toHaveBeenCalled();
    expect(amb.texto().textContent).toBe(TEXTO_OFFLINE);
  });

  it("botão dispensar oculta o banner enquanto offline", () => {
    const amb = ambienteFalso(false);
    ligarOfflineBanner(amb.doc, amb.janela);
    expect(amb.banner().hidden).toBe(false);
    amb.fechar().click();
    expect(amb.banner().hidden).toBe(true);
    expect(amb.texto().textContent).toBe("");
  });

  it("dispensar offline não mostra reconexão ao voltar online", () => {
    const amb = ambienteFalso(false);
    ligarOfflineBanner(amb.doc, amb.janela);
    amb.fechar().click();
    amb.disparar("online");
    expect(amb.banner().hidden).toBe(true);
    expect(amb.setTimeoutSpy).not.toHaveBeenCalled();
  });

  it("dispensar é temporário: novo offline reexibe o banner", () => {
    const amb = ambienteFalso(false);
    ligarOfflineBanner(amb.doc, amb.janela);
    amb.fechar().click();
    expect(amb.banner().hidden).toBe(true);

    amb.disparar("online");
    amb.disparar("offline");
    expect(amb.banner().hidden).toBe(false);
    expect(amb.texto().textContent).toBe(TEXTO_OFFLINE);
    expect(amb.banner().getAttribute("role")).toBe("status");
    expect(amb.banner().getAttribute("aria-live")).toBe("polite");
  });

  it("mantém atributos ARIA ao alternar offline ↔ online", () => {
    const amb = ambienteFalso(true);
    ligarOfflineBanner(amb.doc, amb.janela);

    amb.disparar("offline");
    expect(amb.banner().getAttribute("role")).toBe("status");
    expect(amb.banner().getAttribute("aria-live")).toBe("polite");
    expect(amb.banner().getAttribute("aria-atomic")).toBe("true");
    expect(amb.fechar().getAttribute("aria-label")).toBe(ROTULO_DISPENSAR);

    amb.disparar("online");
    expect(amb.banner().hidden).toBe(false);
    expect(amb.banner().getAttribute("role")).toBe("status");
    expect(amb.banner().getAttribute("aria-live")).toBe("polite");
    expect(amb.texto().textContent).toBe(TEXTO_ONLINE);
  });

  it("teardown remove listeners, cancela timer e oculta", () => {
    const amb = ambienteFalso(true);
    const dispose = ligarOfflineBanner(amb.doc, amb.janela);
    amb.disparar("offline");
    amb.disparar("online");
    expect(amb.setTimeoutSpy).toHaveBeenCalled();
    expect(amb.ouvintes.get("offline")?.size).toBe(1);
    expect(amb.ouvintes.get("online")?.size).toBe(1);

    dispose();
    expect(amb.clearTimeoutSpy).toHaveBeenCalled();
    expect(amb.ouvintes.get("offline")?.size ?? 0).toBe(0);
    expect(amb.ouvintes.get("online")?.size ?? 0).toBe(0);
    expect(amb.banner().hidden).toBe(true);

    amb.disparar("offline");
    expect(amb.banner().hidden).toBe(true);
  });

  it("no-op sem document/window", () => {
    expect(ligarOfflineBanner(undefined, undefined)).toBeTypeOf("function");
    ligarOfflineBanner(undefined, undefined)();
  });
});

describe("offline-banner no stylesheet", () => {
  it("define banner flutuante, alvo 44px, reduced-motion e print em pwa-ui.css", () => {
    const css = readFileSync(join(raiz, "src/pwa-ui.css"), "utf8");
    expect(css).toContain(".qc-offline-banner");
    expect(css).toContain(".qc-offline-banner-fechar");
    expect(css).toContain("safe-area-inset-bottom");
    expect(css).toContain("--altura-nav-mobile");
    expect(css).toMatch(
      /\.qc-offline-banner-fechar\s*\{[^}]*min-width:\s*44px/s,
    );
    expect(css).toMatch(
      /\.qc-offline-banner-fechar\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.qc-offline-banner/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.qc-offline-banner/);
    expect(css).toContain("var(--cor-texto");
    expect(css).toContain("var(--cor-painel");
  });

  it("offline-banner importa pwa-ui, offline-moderno, pwa-offline-moderno e liga o PWA", () => {
    const fonte = readFileSync(join(raiz, "src/offline-banner.ts"), "utf8");
    expect(fonte).toContain('import "./pwa-ui.css"');
    expect(fonte).toContain('import "./offline-moderno.css"');
    expect(fonte).toContain('import "./pwa-offline-moderno.css"');
    expect(fonte).toContain('from "./pwa"');
    expect(fonte).toContain("ligarPwaAtualizacao");
  });
});
