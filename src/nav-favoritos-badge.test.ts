import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CHAVE_FAVORITOS,
  EVENTO_FAVORITOS,
  alternarFavorito,
  ariaLabelNavFavoritos,
  emitirFavoritosMudou,
  limparFavoritos,
  removerFavorito,
  textoBadgeFavoritos,
} from "./favoritos";
import {
  atualizarBadgesFavoritos,
  ligarBadgeFavoritosNav,
} from "./nav-favoritos-badge";

function armazem(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => (k in dados ? dados[k]! : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
    removeItem: (k: string) => {
      delete dados[k];
    },
  };
}

const SP = "3550308";
const RJ = "3304557";
const BH = "3106200";

/** Badge mínimo (sem jsdom). */
function badgeFake(inicial = "") {
  const attrs = new Map<string, string>([["aria-hidden", "true"]]);
  return {
    textContent: inicial,
    hidden: inicial === "",
    getAttribute(n: string) {
      return attrs.get(n) ?? null;
    },
    setAttribute(n: string, v: string) {
      attrs.set(n, v);
    },
  };
}

/** Link Favoritos mínimo com badge filho. */
function linkFake(badge: ReturnType<typeof badgeFake>) {
  const attrs = new Map<string, string>([["aria-label", "Favoritos"]]);
  return {
    badge,
    getAttribute(n: string) {
      return attrs.get(n) ?? null;
    },
    setAttribute(n: string, v: string) {
      attrs.set(n, v);
    },
    querySelector(sel: string) {
      return sel === "[data-favoritos-badge]" ? badge : null;
    },
  };
}

function raizComLinks(links: ReturnType<typeof linkFake>[]) {
  return {
    querySelectorAll(sel: string) {
      return sel === "[data-nav-favoritos]" ? links : [];
    },
  } as unknown as ParentNode;
}

/** Barramento de eventos mínimo (document / window). */
function alvoEventos() {
  const ouvintes = new Map<string, Set<EventListener>>();
  return {
    addEventListener(tipo: string, fn: EventListener) {
      let set = ouvintes.get(tipo);
      if (!set) {
        set = new Set();
        ouvintes.set(tipo, set);
      }
      set.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      ouvintes.get(tipo)?.delete(fn);
    },
    dispatch(tipo: string, ev: Event) {
      for (const fn of [...(ouvintes.get(tipo) ?? [])]) fn(ev);
    },
  };
}

describe("textoBadgeFavoritos / ariaLabelNavFavoritos", () => {
  it("oculta o texto quando a contagem é 0 ou inválida", () => {
    expect(textoBadgeFavoritos(0)).toBe("");
    expect(textoBadgeFavoritos(-1)).toBe("");
    expect(textoBadgeFavoritos(Number.NaN)).toBe("");
    expect(ariaLabelNavFavoritos(0)).toBe("Favoritos");
  });

  it("formata números e 99+", () => {
    expect(textoBadgeFavoritos(1)).toBe("1");
    expect(textoBadgeFavoritos(3)).toBe("3");
    expect(textoBadgeFavoritos(99)).toBe("99");
    expect(textoBadgeFavoritos(100)).toBe("99+");
    expect(textoBadgeFavoritos(250)).toBe("99+");
    expect(ariaLabelNavFavoritos(1)).toBe("Favoritos (1 salvo)");
    expect(ariaLabelNavFavoritos(3)).toBe("Favoritos (3 salvos)");
    expect(ariaLabelNavFavoritos(100)).toBe("Favoritos (99+ salvos)");
  });
});

describe("atualizarBadgesFavoritos", () => {
  it("esconde o badge quando count=0 e mostra quando count>0", () => {
    const b1 = badgeFake();
    const b2 = badgeFake();
    const l1 = linkFake(b1);
    const l2 = linkFake(b2);
    const raiz = raizComLinks([l1, l2]);

    atualizarBadgesFavoritos(0, raiz);
    expect(b1.hidden).toBe(true);
    expect(b1.textContent).toBe("");
    expect(l1.getAttribute("aria-label")).toBe("Favoritos");
    expect(l2.getAttribute("aria-label")).toBe("Favoritos");

    atualizarBadgesFavoritos(3, raiz);
    expect(b1.hidden).toBe(false);
    expect(b1.textContent).toBe("3");
    expect(b2.textContent).toBe("3");
    expect(l1.getAttribute("aria-label")).toBe("Favoritos (3 salvos)");

    atualizarBadgesFavoritos(120, raiz);
    expect(b1.textContent).toBe("99+");
    expect(l1.getAttribute("aria-label")).toBe("Favoritos (99+ salvos)");
  });
});

describe("ligarBadgeFavoritosNav (reativo)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("atualiza ao adicionar, remover e limpar favoritos (evento customizado)", () => {
    const a = armazem();
    const badge = badgeFake();
    const link = linkFake(badge);
    const raiz = raizComLinks([link]);
    const doc = alvoEventos();
    const win = alvoEventos();

    // emitirFavoritosMudou → document.dispatchEvent → nosso barramento.
    vi.stubGlobal("document", {
      dispatchEvent(ev: Event) {
        doc.dispatch(ev.type, ev);
        return true;
      },
      addEventListener: doc.addEventListener.bind(doc),
      removeEventListener: doc.removeEventListener.bind(doc),
    });

    const desligar = ligarBadgeFavoritosNav(raiz, a, {
      alvoEvento: doc,
      alvoStorage: win,
    });
    expect(badge.hidden).toBe(true);

    alternarFavorito(SP, a, { nome: "São Paulo", uf: "SP" });
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toBe("1");
    expect(link.getAttribute("aria-label")).toBe("Favoritos (1 salvo)");

    alternarFavorito(RJ, a, { nome: "Rio de Janeiro", uf: "RJ" });
    alternarFavorito(BH, a, { nome: "Belo Horizonte", uf: "MG" });
    expect(badge.textContent).toBe("3");
    expect(link.getAttribute("aria-label")).toBe("Favoritos (3 salvos)");

    removerFavorito(RJ, a);
    expect(badge.textContent).toBe("2");

    limparFavoritos(a);
    expect(badge.hidden).toBe(true);
    expect(badge.textContent).toBe("");
    expect(link.getAttribute("aria-label")).toBe("Favoritos");

    desligar();
  });

  it("sincroniza via evento storage entre abas", () => {
    const a = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP, RJ]),
    });
    const badge = badgeFake();
    const link = linkFake(badge);
    const raiz = raizComLinks([link]);
    const doc = alvoEventos();
    const win = alvoEventos();

    const desligar = ligarBadgeFavoritosNav(raiz, a, {
      alvoEvento: doc,
      alvoStorage: win,
    });
    expect(badge.textContent).toBe("2");

    delete a.dados[CHAVE_FAVORITOS];
    win.dispatch("storage", {
      key: CHAVE_FAVORITOS,
      newValue: null,
    } as unknown as StorageEvent);
    expect(badge.hidden).toBe(true);
    expect(badge.textContent).toBe("");

    a.dados[CHAVE_FAVORITOS] = JSON.stringify([
      {
        id: `municipio:${SP}`,
        tipo: "municipio",
        titulo: "São Paulo (SP)",
        subtitulo: "Município",
        href: `#/municipio/${SP}`,
        salvoEm: 1,
      },
    ]);
    win.dispatch("storage", {
      key: CHAVE_FAVORITOS,
      newValue: a.dados[CHAVE_FAVORITOS],
    } as unknown as StorageEvent);
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toBe("1");
    expect(link.getAttribute("aria-label")).toBe("Favoritos (1 salvo)");

    desligar();
  });

  it("responde a emitirFavoritosMudou sem reler o armazém", () => {
    const a = armazem();
    const badge = badgeFake();
    const raiz = raizComLinks([linkFake(badge)]);
    const doc = alvoEventos();
    const win = alvoEventos();

    vi.stubGlobal("document", {
      dispatchEvent(ev: Event) {
        doc.dispatch(ev.type, ev);
        return true;
      },
      addEventListener: doc.addEventListener.bind(doc),
      removeEventListener: doc.removeEventListener.bind(doc),
    });

    const desligar = ligarBadgeFavoritosNav(raiz, a, {
      alvoEvento: doc,
      alvoStorage: win,
    });

    emitirFavoritosMudou(7);
    expect(badge.textContent).toBe("7");
    emitirFavoritosMudou(0);
    expect(badge.hidden).toBe(true);

    desligar();
  });

  it("emite EVENTO_FAVORITOS ao gravar e limpar", () => {
    const a = armazem();
    const visto: number[] = [];
    const doc = alvoEventos();
    doc.addEventListener(EVENTO_FAVORITOS, ((ev: Event) => {
      const d = (ev as CustomEvent<{ count: number }>).detail;
      visto.push(d.count);
    }) as EventListener);

    vi.stubGlobal("document", {
      dispatchEvent(ev: Event) {
        doc.dispatch(ev.type, ev);
        return true;
      },
    });

    alternarFavorito(SP, a);
    limparFavoritos(a);
    expect(visto).toEqual([1, 0]);
  });

  it("ignora storage de outras chaves", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP]) });
    const badge = badgeFake();
    const raiz = raizComLinks([linkFake(badge)]);
    const doc = alvoEventos();
    const win = alvoEventos();
    const desligar = ligarBadgeFavoritosNav(raiz, a, {
      alvoEvento: doc,
      alvoStorage: win,
    });
    expect(badge.textContent).toBe("1");
    win.dispatch("storage", {
      key: "outra-chave",
      newValue: "x",
    } as unknown as StorageEvent);
    expect(badge.textContent).toBe("1");
    desligar();
  });
});

describe("markup e CSS do badge Favoritos", () => {
  it("index.html tem o link #/favoritos no topo e na barra mobile", () => {
    const html = readFileSync(
      new URL("../index.html", import.meta.url),
      "utf8",
    );
    expect(html).toContain('data-nav="favoritos"');
    expect(html).toContain('data-nav-mobile="favoritos"');
    expect(html).toContain('href="#/favoritos"');
    expect(html).toContain("data-nav-favoritos");
    expect(html).toContain("data-favoritos-badge");
    expect(html).toContain('class="nav-favoritos-badge"');
  });

  it("main.ts liga o badge reativo", () => {
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(main).toContain('"./nav-favoritos-badge"');
    expect(main).toContain("ligarBadgeFavoritosNav");
  });

  it("CSS moderno: tabular-nums, oculto em zero, escuro, 360px e print", () => {
    const cssTopo = readFileSync(
      new URL("./nav-topo-moderno.css", import.meta.url),
      "utf8",
    );
    const cssExplorar = readFileSync(
      new URL("./nav-explorar-moderno.css", import.meta.url),
      "utf8",
    );
    for (const css of [cssTopo, cssExplorar]) {
      expect(css).toMatch(/\.nav-favoritos-badge\s*\{/);
      expect(css).toMatch(/font-variant-numeric:\s*tabular-nums/);
      expect(css).toMatch(/\.nav-favoritos-badge\[hidden\]/);
      expect(css).toMatch(/data-tema="escuro"[\s\S]*\.nav-favoritos-badge/);
      expect(css).toMatch(
        /@media \(max-width: 360px\)[\s\S]*\.nav-favoritos-badge/,
      );
      expect(css).toMatch(/@media print[\s\S]*\.nav-favoritos-badge/s);
      expect(css).toMatch(/:focus-visible/);
      expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    }
    expect(cssTopo).toMatch(
      /\.nav-favoritos-badge\s*\{[\s\S]*?background:\s*var\(--cor-acento\)/,
    );
    expect(cssExplorar).toMatch(
      /\.nav-favoritos-badge\s*\{[\s\S]*?background:\s*var\(--ne-acento\)/,
    );
    expect(
      readFileSync(
        new URL("./nav-favoritos-badge.ts", import.meta.url),
        "utf8",
      ),
    ).toContain('import "./nav-explorar-moderno.css"');
  });

  it("CSS legado do style.css mantém tokens e barra mobile ≥44px", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(
      /\.nav-favoritos-badge\s*\{[\s\S]*?background:\s*var\(--cor-acento\)/,
    );
    expect(css).toMatch(
      /\.nav-favoritos-badge\s*\{[\s\S]*?color:\s*var\(--cor-sobre-acento\)/,
    );
    expect(css).toMatch(/\.nav-favoritos-badge\[hidden\]/);
    expect(css).toMatch(/@media print[\s\S]*\.nav-favoritos-badge/s);
    expect(css).toMatch(
      /grid-template-columns:\s*repeat\(6,\s*minmax\(0,\s*1fr\)\)/,
    );
    expect(css).toMatch(
      /\.nav-mobile-inferior > a,[\s\S]*?min-height:\s*44px/s,
    );
  });
});
