import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_PWA_ATUALIZACAO,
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
  urlSwPadrao,
  type DocPwa,
  type JanelaPwa,
  type ServiceWorkerLike,
  type ServiceWorkerRegistrationLike,
} from "./pwa";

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

function workerFake(estadoInicial = "installing"): ServiceWorkerLike & {
  setState(s: string): void;
  listeners: Map<string, Set<EventListener>>;
} {
  const listeners = new Map<string, Set<EventListener>>();
  let state = estadoInicial;
  return {
    get state() {
      return state;
    },
    listeners,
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
  installing?: ServiceWorkerLike | null;
  controller?: ServiceWorkerLike | null;
}) {
  const nos = new Map<string, NoFake>();
  const body = noFake();
  const swListeners = new Map<string, Set<EventListener>>();
  const regListeners = new Map<string, Set<EventListener>>();
  const recarregar = vi.fn();

  let waiting = opts?.waiting ?? null;
  let installing = opts?.installing ?? null;
  const controller = opts?.controller ?? null;

  const reg: ServiceWorkerRegistrationLike & {
    setWaiting(w: ServiceWorkerLike | null): void;
    setInstalling(w: ServiceWorkerLike | null): void;
    dispararUpdateFound(): void;
  } = {
    get waiting() {
      return waiting;
    },
    get installing() {
      return installing;
    },
    setWaiting(w) {
      waiting = w;
    },
    setInstalling(w) {
      installing = w;
    },
    addEventListener(tipo, fn) {
      if (!regListeners.has(tipo)) regListeners.set(tipo, new Set());
      regListeners.get(tipo)!.add(fn);
    },
    removeEventListener(tipo, fn) {
      regListeners.get(tipo)?.delete(fn);
    },
    dispararUpdateFound() {
      for (const fn of [...(regListeners.get("updatefound") ?? [])]) {
        fn(new Event("updatefound"));
      }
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
        controller: controller,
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
    reg,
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

describe("urlSwPadrao", () => {
  it("concatena BASE_URL relativa sem new URL (evita Invalid base URL)", () => {
    expect(urlSwPadrao("/quantos-carros/")).toBe("/quantos-carros/sw.js");
    expect(urlSwPadrao("/quantos-carros")).toBe("/quantos-carros/sw.js");
    expect(urlSwPadrao("/")).toBe("/sw.js");
  });
});

describe("markupPwaAtualizacao", () => {
  it("inclui role=status, aria-live, botão Atualizar e hidden", () => {
    const html = markupPwaAtualizacao();
    expect(html).toContain(`id="${ID_PWA_ATUALIZACAO}"`);
    expect(html).toContain(`class="${CLASSE_PWA_ATUALIZACAO}"`);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("hidden");
    expect(html).toContain(TEXTO_ATUALIZACAO);
    expect(html).toContain(ROTULO_ATUALIZAR);
    expect(html).toContain(`aria-label="${ROTULO_DISPENSAR_ATUALIZACAO}"`);
  });
});

describe("ligarPwaAtualizacao", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("no-op sem serviceWorker", () => {
    const doc: DocPwa = {
      getElementById: () => null,
      createElement: () => noFake() as unknown as HTMLElement,
      body: { appendChild: (n) => n },
    };
    const janela: JanelaPwa = { navigator: {} };
    expect(ligarPwaAtualizacao(doc, janela)).toBeTypeOf("function");
    ligarPwaAtualizacao(undefined, undefined)();
  });

  it("registra o SW e fica oculto na primeira instalação", async () => {
    const installing = workerFake("installing");
    const amb = ambientePwa({ installing, controller: null });
    const dispose = ligarPwaAtualizacao(amb.doc, amb.janela, {
      scriptUrl: "/quantos-carros/sw.js",
      recarregar: amb.recarregar,
    });
    await amb.register.mock.results[0]!.value;
    expect(amb.register).toHaveBeenCalledWith("/quantos-carros/sw.js");
    expect(amb.aviso().hidden).toBe(true);

    installing.setState("installed");
    expect(amb.aviso().hidden).toBe(true);
    dispose();
  });

  it("mostra aviso quando já há waiting com controller", async () => {
    const waiting = workerFake("installed");
    const controller = workerFake("activated");
    const amb = ambientePwa({ waiting, controller });
    ligarPwaAtualizacao(amb.doc, amb.janela, {
      scriptUrl: "/sw.js",
      recarregar: amb.recarregar,
    });
    await amb.register.mock.results[0]!.value;
    expect(amb.aviso().hidden).toBe(false);
    expect(amb.texto().textContent).toBe(TEXTO_ATUALIZACAO);
  });

  it("updatefound → installed com controller exibe o aviso", async () => {
    const controller = workerFake("activated");
    const amb = ambientePwa({ controller });
    ligarPwaAtualizacao(amb.doc, amb.janela, {
      scriptUrl: "/sw.js",
      recarregar: amb.recarregar,
    });
    await amb.register.mock.results[0]!.value;
    expect(amb.aviso().hidden).toBe(true);

    const novo = workerFake("installing");
    amb.reg.setInstalling(novo);
    amb.reg.dispararUpdateFound();
    expect(amb.aviso().hidden).toBe(true);

    novo.setState("installed");
    expect(amb.aviso().hidden).toBe(false);
  });

  it("Atualizar envia SKIP_WAITING e recarrega no controllerchange", async () => {
    const waiting = workerFake("installed");
    const controller = workerFake("activated");
    const amb = ambientePwa({ waiting, controller });
    ligarPwaAtualizacao(amb.doc, amb.janela, {
      scriptUrl: "/sw.js",
      recarregar: amb.recarregar,
    });
    await amb.register.mock.results[0]!.value;

    amb.acao().click();
    expect(waiting.postMessage).toHaveBeenCalledWith(MSG_SKIP_WAITING);

    amb.dispararControllerChange();
    expect(amb.recarregar).toHaveBeenCalledTimes(1);
  });

  it("dispensar oculta sem recarregar", async () => {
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

  it("teardown remove listeners e oculta", async () => {
    const waiting = workerFake("installed");
    const controller = workerFake("activated");
    const amb = ambientePwa({ waiting, controller });
    const dispose = ligarPwaAtualizacao(amb.doc, amb.janela, {
      scriptUrl: "/sw.js",
      recarregar: amb.recarregar,
    });
    await amb.register.mock.results[0]!.value;
    expect(amb.aviso().hidden).toBe(false);
    expect(amb.swListeners.get("controllerchange")?.size).toBe(1);

    dispose();
    expect(amb.aviso().hidden).toBe(true);
    expect(amb.swListeners.get("controllerchange")?.size ?? 0).toBe(0);
  });
});

describe("pwa-ui.css", () => {
  it("define offline flutuante, atualização, alvo 44px, reduced-motion e print", () => {
    const css = readFileSync(join(raiz, "src/pwa-ui.css"), "utf8");
    expect(css).toContain(".qc-offline-banner");
    expect(css).toContain(".qc-pwa-atualizacao");
    expect(css).toContain(".qc-pwa-atualizacao-acao");
    expect(css).toContain("safe-area-inset-bottom");
    expect(css).toContain("--altura-nav-mobile");
    expect(css).toContain("body:has(.qc-offline-banner:not([hidden]))");
    expect(css).toMatch(
      /\.qc-offline-banner-fechar\s*\{[^}]*min-width:\s*44px/s,
    );
    expect(css).toMatch(
      /\.qc-offline-banner-fechar\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(css).toMatch(
      /\.qc-pwa-atualizacao-acao\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.qc-offline-banner/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.qc-offline-banner/);
    expect(css).toMatch(/@media print[\s\S]*\.qc-pwa-atualizacao/);
    expect(css).toContain("var(--cor-texto");
    expect(css).toContain("var(--cor-painel");
  });

  it("offline-banner e pwa importam pwa-ui.css e pwa-offline-moderno.css", () => {
    const offline = readFileSync(join(raiz, "src/offline-banner.ts"), "utf8");
    const pwa = readFileSync(join(raiz, "src/pwa.ts"), "utf8");
    expect(offline).toContain('import "./pwa-ui.css"');
    expect(offline).toContain('import "./pwa-offline-moderno.css"');
    expect(pwa).toContain('import "./pwa-ui.css"');
    expect(pwa).toContain('import "./pwa-offline-moderno.css"');
  });

  it("sw.js público existe e escuta SKIP_WAITING", () => {
    const sw = readFileSync(join(raiz, "public/sw.js"), "utf8");
    expect(sw).toContain("SKIP_WAITING");
    expect(sw).toContain("skipWaiting");
    expect(sw).toContain("clients.claim");
  });
});
