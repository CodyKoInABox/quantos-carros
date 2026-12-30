/**
 * CSS moderno de `#/favoritos` + estado vazio, remoção e persistência.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  CHAVE_FAVORITOS,
  alternarFavoritoItem,
  itemFavoritoMunicipio,
  limparFavoritos,
  listarFavoritos,
  removerFavorito,
} from "./favoritos";
import {
  HASH_FAV_EXCLUSIVOS_CARROS,
  HASH_FAV_EXCLUSIVOS_MOTOS,
  botaoLimparTodosFavoritos,
  htmlBreadcrumbFavoritos,
  htmlEstadoVazioFavoritos,
  htmlPaginaFavoritos,
  renderizarFavoritos,
} from "./pagina-favoritos";
import { HASH_EXCLUSIVOS, HASH_PESQUISA } from "./rotas";
import * as toast from "./toast";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

const css = () =>
  readFileSync(new URL("./favoritos-moderno.css", import.meta.url), "utf8");
const pagina = () =>
  readFileSync(new URL("./pagina-favoritos.ts", import.meta.url), "utf8");
const style = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = () => readFileSync(new URL("./main.ts", import.meta.url), "utf8");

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

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("bloqueado");
  },
  removeItem: () => {
    throw new Error("bloqueado");
  },
};

const SP = "3550308";
const RJ = "3304557";

describe("favoritos-moderno.css", () => {
  it("é importado por pagina-favoritos e não edita style.css/main.ts", () => {
    expect(pagina()).toContain('import "./favoritos-moderno.css"');
    expect(style()).not.toContain("favoritos-moderno");
    expect(main()).not.toContain("favoritos-moderno");
    expect(css()).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre estado vazio, remoção, claro/escuro, 360/1280, print e motion", () => {
    const texto = css();
    expect(texto).toContain(".fav-moderno");
    expect(texto).toMatch(/64rem/);
    expect(texto).toContain(".fav-breadcrumb");
    expect(texto).toContain(".fav-vazio");
    expect(texto).toContain(".fav-vazio-acao--primaria");
    expect(texto).toContain(".fav-remover");
    expect(texto).toContain(".fav-limpar");
    expect(texto).toContain('data-tema="escuro"');
    expect(texto).toContain("@media (max-width: 360px)");
    expect(texto).toContain("@media (min-width: 1280px)");
    expect(texto).toContain("@media print");
    expect(texto).toContain("@media (prefers-reduced-motion: reduce)");
    expect(texto).toContain("@media (forced-colors: active)");
    expect(texto).toContain(":focus-visible");
    expect(texto).toContain("overflow-x: clip");
    expect(texto).toContain("overflow-wrap: anywhere");
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toContain("print-color-adjust: exact");
    expect(texto).toContain("#57606a");
    expect(texto).toContain("#1f2328");
    expect(texto).toMatch(/@media print[\s\S]*\.fav-remover/);
    expect(texto).toMatch(/@media print[\s\S]*\.fav-vazio-atalhos/);
    expect(texto).toMatch(/@media print[\s\S]*\.fav-topo/);
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
  });
});

describe("estado vazio moderno", () => {
  it("renderiza mensagem curta e atalhos (mapa, pesquisa, rankings, exclusivos)", () => {
    const html = htmlEstadoVazioFavoritos();
    expect(html).toContain('role="status"');
    expect(html).toContain("Nenhum favorito ainda");
    expect(html).toContain("Mapa interativo");
    expect(html).toContain(`href="${HASH_PESQUISA}"`);
    expect(html).toContain("Pesquisar cidade ou marca");
    expect(html).toContain("Rankings");
    expect(html).toContain(`href="${HASH_FAV_EXCLUSIVOS_CARROS}"`);
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`href="${HASH_FAV_EXCLUSIVOS_MOTOS}"`);
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain("fav-vazio-acao--primaria");
    expect(html).toMatch(/estrela|★/);
    expect(HASH_FAV_EXCLUSIVOS_CARROS).toBe(HASH_EXCLUSIVOS);
    expect(HASH_FAV_EXCLUSIVOS_MOTOS).toContain("motos-exclusivas");
    // Sem bloco carregado: sem filtros, busca ou limpar.
    expect(html).not.toContain("data-fav-filtro");
    expect(html).not.toContain("data-fav-busca");
    expect(html).not.toContain("data-fav-limpar");
  });

  it("página vazia mostra breadcrumb + estado vazio (sem controles)", () => {
    const html = htmlPaginaFavoritos([]);
    expect(html).toContain("Favoritos");
    expect(html).toContain(htmlBreadcrumbFavoritos());
    expect(html).toContain("Nenhum favorito ainda");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).not.toContain("data-fav-controles");
    expect(html).not.toContain("Mais ações");
  });
});

describe("adição, remoção e persistência segura", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("adiciona e remove com localStorage tipado", () => {
    const store = armazem();
    const item = itemFavoritoMunicipio(SP, "São Paulo", "SP")!;
    expect(alternarFavoritoItem(item, store).salvo).toBe(true);
    expect(listarFavoritos(store)).toHaveLength(1);
    expect(store.dados[CHAVE_FAVORITOS]).toContain(`municipio:${SP}`);

    expect(removerFavorito(`municipio:${SP}`, store)).toEqual([]);
    expect(listarFavoritos(store)).toEqual([]);
    expect(store.dados[CHAVE_FAVORITOS]).toBe("[]");
  });

  it("não quebra com armazenamento indisponível ou quebrado", () => {
    expect(listarFavoritos(null)).toEqual([]);
    expect(listarFavoritos(quebrado)).toEqual([]);
    expect(() =>
      alternarFavoritoItem(
        itemFavoritoMunicipio(SP, "São Paulo", "SP")!,
        quebrado,
      ),
    ).not.toThrow();
    expect(() => limparFavoritos(quebrado)).not.toThrow();
    expect(() => limparFavoritos(null)).not.toThrow();
  });

  it("Limpar todos tem aria-label contextual nas duas etapas", () => {
    const idle = botaoLimparTodosFavoritos(false);
    expect(idle).toContain('aria-label="Limpar todos os favoritos"');
    expect(idle).toContain(">Limpar todos</button>");
    const conf = botaoLimparTodosFavoritos(true);
    expect(conf).toContain(
      'aria-label="Confirmar limpeza de todos os favoritos"',
    );
    expect(conf).toContain('data-confirmando="true"');
  });

  it("renderizarFavoritos limpa tudo com confirmação e toast", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(
      itemFavoritoMunicipio(RJ, "Rio de Janeiro", "RJ")!,
      store,
    );

    const toastSpy = vi
      .spyOn(toast, "mostrarToast")
      .mockImplementation(() => undefined);

    const attrs = new Map<string, string>();
    const limparBtn = {
      textContent: "Limpar todos",
      getAttribute(n: string) {
        return attrs.has(n) ? attrs.get(n)! : null;
      },
      setAttribute(n: string, v: string) {
        attrs.set(n, v);
      },
      removeAttribute(n: string) {
        attrs.delete(n);
      },
      closest(sel: string) {
        return sel === "[data-fav-limpar]" ? limparBtn : null;
      },
    };

    const listeners = new Map<string, EventListener>();
    const container = {
      innerHTML: "",
      classList: { add() {} },
      addEventListener(tipo: string, fn: EventListener) {
        listeners.set(tipo, fn);
      },
      removeEventListener(tipo: string) {
        listeners.delete(tipo);
      },
      querySelector(sel: string) {
        if (sel === "[data-fav-limpar]")
          return limparBtn as unknown as HTMLElement;
        return null;
      },
    } as unknown as HTMLElement;

    const doc = globalThis as { document?: { title: string } };
    const prev = doc.document;
    doc.document = { title: "" };

    try {
      renderizarFavoritos(container, store);
      expect(listarFavoritos(store)).toHaveLength(2);

      const click = listeners.get("click")!;
      // 1º clique: pede confirmação
      click({ target: limparBtn } as unknown as Event);
      expect(attrs.get("data-confirmando")).toBe("true");
      expect(limparBtn.textContent).toBe("Confirmar?");
      expect(listarFavoritos(store)).toHaveLength(2);

      // 2º clique: limpa e notifica
      click({ target: limparBtn } as unknown as Event);
      expect(listarFavoritos(store)).toEqual([]);
      expect(CHAVE_FAVORITOS in store.dados).toBe(false);
      expect(container.innerHTML).toContain("Nenhum favorito ainda");
      expect(toastSpy).toHaveBeenCalledWith("Favoritos limpos");
    } finally {
      if (prev === undefined) delete doc.document;
      else doc.document = prev;
    }
  });

  it("HTML de item expõe aria-label contextual no Remover", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    const html = htmlPaginaFavoritos(listarFavoritos(store));
    expect(html).toContain('aria-label="Remover São Paulo (SP) dos favoritos"');
    expect(html).toContain('data-fav-remover="municipio:3550308"');
  });
});
