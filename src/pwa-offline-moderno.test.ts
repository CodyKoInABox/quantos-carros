/**
 * Polimento do banner offline + aviso PWA: CSS isolado, a11y e fluxos.
 * Não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_OFFLINE_BANNER_FECHAR,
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
import {
  CLASSE_PWA_ATUALIZACAO_ACAO,
  CLASSE_PWA_ATUALIZACAO_FECHAR,
  CLASSE_PWA_ATUALIZACAO_TEXTO,
  ID_PWA_ATUALIZACAO,
  MSG_SKIP_WAITING,
  ROTULO_ATUALIZAR,
  ROTULO_DISPENSAR_ATUALIZACAO,
  TEXTO_ATUALIZACAO,
  ligarPwaAtualizacao,
  markupPwaAtualizacao,
  type DocPwa,
  type JanelaPwa,
  type ServiceWorkerLike,
  type ServiceWorkerRegistrationLike,
} from "./pwa";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(raiz, "src/pwa-offline-moderno.css"), "utf8");
const offlineModulo = readFileSync(join(raiz, "src/offline-banner.ts"), "utf8");
const pwaModulo = readFileSync(join(raiz, "src/pwa.ts"), "utf8");
const styleCss = readFileSync(join(raiz, "src/style.css"), "utf8");
const mainTs = readFileSync(join(raiz, "src/main.ts"), "utf8");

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

function ambienteOffline(onlineInicial: boolean) {
  const nos = new Map<string, NoFake>();
  const body = noFake();
  const ouvintes = new Map<string, Set<EventListener>>();
  let onLine = onlineInicial;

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
    setTimeout: (handler, timeout) =>
      globalThis.setTimeout(handler, timeout) as unknown as number,
    clearTimeout: (id) => globalThis.clearTimeout(id),
  };

  return {
    doc,
    janela,
    nos,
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

function workerFake(estadoInicial = "installed"): ServiceWorkerLike & {
  setState(s: string): void;
} {
  const listeners = new Map<string, Set<EventListener>>();
  let state = estadoInicial;
  return {
    get state() {
      return state;
    },
    setState(s: string) {
      state = s;
      for (const fn of [...(listeners.get("statechange") ?? [])]) {
        fn(new Event("statechange"));
      }
    },
    postMessage: vi.fn(),
    addEventListener(tipo, fn) {
      if (!listeners.has(tipo)) listeners.set(tipo, new Set());
      listeners.get(tipo)!.add(fn);
    },
    removeEventListener(tipo, fn) {
      listeners.get(tipo)?.delete(fn);
    },
  };
}

function ambientePwa(opts?: {
  waiting?: ServiceWorkerLike | null;
  controller?: ServiceWorkerLike | null;
}) {
  const nos = new Map<string, NoFake>();
  const body = noFake();
  const swListeners = new Map<string, Set<EventListener>>();
  const regListeners = new Map<string, Set<EventListener>>();
  const recarregar = vi.fn();
  const waiting = opts?.waiting ?? null;
  const controller = opts?.controller ?? null;

  const reg: ServiceWorkerRegistrationLike = {
    get waiting() {
      return waiting;
    },
    get installing() {
      return null;
    },
    addEventListener(tipo, fn) {
      if (!regListeners.has(tipo)) regListeners.set(tipo, new Set());
      regListeners.get(tipo)!.add(fn);
    },
    removeEventListener(tipo, fn) {
      regListeners.get(tipo)?.delete(fn);
    },
  };

  const register = vi.fn(async () => reg);

  const doc: DocPwa = {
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

  const janela: JanelaPwa = {
    navigator: {
      serviceWorker: {
        controller,
        register,
        addEventListener(tipo, fn) {
          if (!swListeners.has(tipo)) swListeners.set(tipo, new Set());
          swListeners.get(tipo)!.add(fn);
        },
        removeEventListener(tipo, fn) {
          swListeners.get(tipo)?.delete(fn);
        },
      },
    },
    location: { reload: recarregar },
  };

  return {
    doc,
    janela,
    nos,
    register,
    recarregar,
    swListeners,
    aviso() {
      return nos.get(ID_PWA_ATUALIZACAO)!;
    },
    texto() {
      return this.aviso().querySelector(`.${CLASSE_PWA_ATUALIZACAO_TEXTO}`)!;
    },
    acao() {
      return this.aviso().querySelector(
        `.${CLASSE_PWA_ATUALIZACAO_ACAO}`,
      )! as NoFake;
    },
    fechar() {
      return this.aviso().querySelector(
        `.${CLASSE_PWA_ATUALIZACAO_FECHAR}`,
      )! as NoFake;
    },
    dispararControllerChange() {
      for (const fn of [...(swListeners.get("controllerchange") ?? [])]) {
        fn(new Event("controllerchange"));
      }
    },
  };
}

describe("pwa-offline-moderno.css (isolamento)", () => {
  it("é importado por offline-banner e pwa, sem tocar style.css / main.ts", () => {
    expect(offlineModulo).toContain('import "./pwa-offline-moderno.css"');
    expect(pwaModulo).toContain('import "./pwa-offline-moderno.css"');
    expect(
      offlineModulo.indexOf('import "./pwa-offline-moderno.css"'),
    ).toBeGreaterThan(offlineModulo.indexOf('import "./offline-moderno.css"'));
    expect(
      pwaModulo.indexOf('import "./pwa-offline-moderno.css"'),
    ).toBeGreaterThan(pwaModulo.indexOf('import "./pwa-ui.css"'));
    expect(styleCss).not.toContain("pwa-offline-moderno");
    expect(mainTs).not.toContain("pwa-offline-moderno");
    expect(offlineModulo).not.toContain('import "./style.css"');
    expect(pwaModulo).not.toContain('import "./style.css"');
  });

  it("cobre offline + PWA: hairline, hierarquia, 600px/nav, foco, motion e print", () => {
    expect(css).toContain(".qc-offline-banner");
    expect(css).toContain(".qc-pwa-atualizacao");
    expect(css).toContain("--qc-pwa-mod-borda-hairline");
    expect(css).toMatch(
      /\.qc-offline-banner\s*\{[^}]*border:\s*1px solid var\(--qc-pwa-mod-borda-hairline\)/s,
    );
    expect(css).toMatch(
      /\.qc-pwa-atualizacao\s*\{[^}]*border:\s*1px solid var\(--qc-pwa-mod-borda-hairline\)/s,
    );
    expect(css).toContain(".qc-offline-banner-fechar:focus-visible");
    expect(css).toContain(".qc-pwa-atualizacao-fechar:focus-visible");
    expect(css).toContain(".qc-pwa-atualizacao-acao:focus-visible");
    expect(css).toMatch(
      /\.qc-offline-banner-fechar\s*\{[^}]*min-width:\s*44px/s,
    );
    expect(css).toMatch(
      /\.qc-offline-banner-fechar\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(css).toMatch(
      /\.qc-pwa-atualizacao-fechar\s*\{[^}]*min-width:\s*44px/s,
    );
    expect(css).toMatch(
      /\.qc-pwa-atualizacao-fechar\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(css).toMatch(
      /\.qc-pwa-atualizacao-acao\s*\{[^}]*min-height:\s*44px/s,
    );
    /* CTA primário sólido vs. dispensar secundário. */
    expect(css).toMatch(
      /\.qc-pwa-atualizacao-acao\s*\{[^}]*background:\s*var\(--cor-acento/s,
    );
    expect(css).toMatch(
      /\.qc-pwa-atualizacao-acao\s*\{[^}]*color:\s*var\(--cor-sobre-acento/s,
    );
    expect(css).toContain("safe-area-inset-bottom");
    expect(css).toContain("var(--altura-nav-mobile, 58px)");
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?--qc-pwa-folga-base:\s*calc\(\s*var\(--altura-nav-mobile,\s*58px\)\s*\+\s*env\(safe-area-inset-bottom,\s*0px\)/s,
    );
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.qc-offline-banner[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.qc-pwa-atualizacao[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toContain("var(--cor-texto");
    expect(css).toContain("var(--cor-positivo");
    expect(css).toContain("var(--cor-acento");
  });
});

describe("markup acessível (offline + PWA)", () => {
  it("banner offline: role=status, aria-live polite e dispensar rotulado", () => {
    const html = markupOfflineBanner();
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain("hidden");
    expect(html).toContain(`aria-label="${ROTULO_DISPENSAR}"`);
    expect(html).toContain(`title="${ROTULO_DISPENSAR}"`);
    expect(TEXTO_OFFLINE).toMatch(/conexão/i);
    expect(TEXTO_ONLINE).toMatch(/conexão|restabelecida/i);
  });

  it("aviso PWA: role=status, aria-live polite, Atualizar e dispensar", () => {
    const html = markupPwaAtualizacao();
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain("hidden");
    expect(html).toContain(TEXTO_ATUALIZACAO);
    expect(html).toContain(ROTULO_ATUALIZAR);
    expect(html).toContain(`aria-label="${ROTULO_DISPENSAR_ATUALIZACAO}"`);
    expect(html).toContain(`title="${ROTULO_DISPENSAR_ATUALIZACAO}"`);
  });
});

describe("renderização e fluxos (offline)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renderiza offline com ARIA e dispensa pelo botão", () => {
    const amb = ambienteOffline(false);
    ligarOfflineBanner(amb.doc, amb.janela);
    const banner = amb.banner();
    expect(banner.hidden).toBe(false);
    expect(banner.getAttribute("role")).toBe("status");
    expect(banner.getAttribute("aria-live")).toBe("polite");
    expect(banner.getAttribute("aria-atomic")).toBe("true");
    expect(amb.texto().textContent).toBe(TEXTO_OFFLINE);
    expect(amb.fechar().getAttribute("aria-label")).toBe(ROTULO_DISPENSAR);

    amb.fechar().click();
    expect(banner.hidden).toBe(true);
    expect(amb.texto().textContent).toBe("");
  });

  it("offline → online anuncia reconexão e some após o timer", () => {
    const amb = ambienteOffline(true);
    ligarOfflineBanner(amb.doc, amb.janela);
    amb.disparar("offline");
    expect(amb.texto().textContent).toBe(TEXTO_OFFLINE);
    amb.disparar("online");
    expect(amb.banner().hidden).toBe(false);
    expect(amb.texto().textContent).toBe(TEXTO_ONLINE);
    expect(amb.banner().getAttribute("aria-live")).toBe("polite");
    vi.advanceTimersByTime(TEMPO_ONLINE_MS);
    expect(amb.banner().hidden).toBe(true);
  });
});

describe("renderização e fluxos (PWA atualizar / dispensar)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("mostra aviso com ARIA; Atualizar instala (SKIP_WAITING) e dispensar oculta", async () => {
    const waiting = workerFake("installed");
    const controller = workerFake("activated");
    const amb = ambientePwa({ waiting, controller });
    ligarPwaAtualizacao(amb.doc, amb.janela, {
      scriptUrl: "/sw.js",
      recarregar: amb.recarregar,
    });
    await amb.register.mock.results[0]!.value;

    const aviso = amb.aviso();
    expect(aviso.hidden).toBe(false);
    expect(aviso.getAttribute("role")).toBe("status");
    expect(aviso.getAttribute("aria-live")).toBe("polite");
    expect(aviso.getAttribute("aria-atomic")).toBe("true");
    expect(amb.texto().textContent).toBe(TEXTO_ATUALIZACAO);
    expect(amb.acao().textContent).toBe(ROTULO_ATUALIZAR);
    expect(amb.fechar().getAttribute("aria-label")).toBe(
      ROTULO_DISPENSAR_ATUALIZACAO,
    );

    amb.acao().click();
    expect(waiting.postMessage).toHaveBeenCalledWith(MSG_SKIP_WAITING);
    amb.dispararControllerChange();
    expect(amb.recarregar).toHaveBeenCalledTimes(1);
  });

  it("dispensar fecha o aviso sem recarregar", async () => {
    const waiting = workerFake("installed");
    const controller = workerFake("activated");
    const amb = ambientePwa({ waiting, controller });
    ligarPwaAtualizacao(amb.doc, amb.janela, {
      scriptUrl: "/sw.js",
      recarregar: amb.recarregar,
    });
    await amb.register.mock.results[0]!.value;
    amb.fechar().click();
    expect(amb.aviso().hidden).toBe(true);
    expect(amb.recarregar).not.toHaveBeenCalled();
  });
});
