/**
 * CSS/HTML UX de `#/favoritos`: isolamento, divulgação progressiva,
 * cartões e acessibilidade (foco, tema, 360px, motion, print).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  alternarFavoritoItem,
  itemFavoritoEstado,
  itemFavoritoMarca,
  itemFavoritoMunicipio,
  listarFavoritos,
} from "./favoritos";
import {
  botaoLimparFiltrosFavoritos,
  htmlLimparFiltrosFavoritosSeAtivo,
  qtdFiltrosFavoritosAtivos,
  rotuloLimparFiltrosFavoritos,
  temFiltrosFavoritosAtivos,
} from "./favoritos-filtros";
import { htmlPaginaFavoritos, renderizarFavoritos } from "./pagina-favoritos";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

const css = () =>
  readFileSync(new URL("./favoritos-ux-moderno.css", import.meta.url), "utf8");
const filtros = () =>
  readFileSync(new URL("./favoritos-filtros.ts", import.meta.url), "utf8");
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

const SP = "3550308";
const RJ = "3304557";

describe("favoritos-ux-moderno.css (isolamento)", () => {
  it("é importado pelos módulos alterados e não por style.css/main.ts", () => {
    expect(filtros()).toContain('import "./favoritos-ux-moderno.css"');
    expect(pagina()).toContain('import "./favoritos-ux-moderno.css"');
    expect(style()).not.toContain("favoritos-ux-moderno");
    expect(main()).not.toContain("favoritos-ux-moderno");
    expect(css()).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre filtros, cartões, tabular-nums, foco, escuro, 360, motion e print", () => {
    const texto = css();
    expect(texto).toContain(".fav-limpar-filtros");
    expect(texto).toContain(".fav-item");
    expect(texto).toContain(".fav-filtro");
    expect(texto).toContain("font-variant-numeric: tabular-nums");
    expect(texto).toContain(":focus-visible");
    expect(texto).toContain('data-tema="escuro"');
    expect(texto).toContain("@media (max-width: 360px)");
    expect(texto).toContain("@media (min-width: 1280px)");
    expect(texto).toContain("@media (prefers-reduced-motion: reduce)");
    expect(texto).toContain("@media print");
    expect(texto).toMatch(/@media print[\s\S]*\.fav-limpar-filtros/);
    expect(texto).toMatch(/@media print[\s\S]*\.fav-filtros/);
    expect(texto).toMatch(/@media print[\s\S]*display:\s*none/);
    expect(texto).toContain("overflow-x: clip");
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toContain("max-width: 100%");
  });

  it("faixa de abas/chips no mobile usa flex-wrap (Marcas/Modelos 100% visível)", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*flex-wrap:\s*wrap/,
    );
    expect(texto).toMatch(
      /\.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*overflow-x:\s*visible/,
    );
    expect(texto).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*\.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*flex-wrap:\s*wrap/s,
    );
    expect(texto).not.toMatch(
      /\.fav-filtros \.mun-nav-secoes-rolagem\s*\{[^}]*flex-wrap:\s*nowrap/,
    );
  });
});

describe("divulgação progressiva — Limpar filtros", () => {
  it("estado padrão não ativa a pill", () => {
    expect(temFiltrosFavoritosAtivos({})).toBe(false);
    expect(
      temFiltrosFavoritosAtivos({ filtroTipo: "todos", ordem: "recentes" }),
    ).toBe(false);
    expect(htmlLimparFiltrosFavoritosSeAtivo({})).toBe("");
    expect(qtdFiltrosFavoritosAtivos({})).toBe(0);
  });

  it("detecta busca, ordem, tipo e UF", () => {
    expect(temFiltrosFavoritosAtivos({ busca: "fiat" })).toBe(true);
    expect(temFiltrosFavoritosAtivos({ ordem: "nome" })).toBe(true);
    expect(temFiltrosFavoritosAtivos({ filtroTipo: "municipio" })).toBe(true);
    expect(temFiltrosFavoritosAtivos({ filtroUf: "SP" })).toBe(true);
  });

  it("rótulo singular com 1 critério e plural com vários", () => {
    expect(rotuloLimparFiltrosFavoritos({ busca: "x" })).toBe("Limpar filtro");
    expect(
      rotuloLimparFiltrosFavoritos({ busca: "x", filtroTipo: "estado" }),
    ).toBe("Limpar filtros");
    const singular = botaoLimparFiltrosFavoritos("Limpar filtro");
    expect(singular).toContain("data-fav-limpar-filtros");
    expect(singular).toContain("fav-limpar-filtros");
    expect(singular).toContain('aria-label="Limpar filtro"');
    expect(singular).toContain(">Limpar filtro</button>");
  });

  it("HTML da página só inclui a pill com filtro ativo", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(itemFavoritoMarca("fiat", "Fiat"), store);
    const lista = listarFavoritos(store);

    const limpo = htmlPaginaFavoritos(lista);
    expect(limpo).not.toContain("data-fav-limpar-filtros");
    expect(limpo).not.toContain(">Limpar filtros</button>");
    expect(limpo).not.toContain(">Limpar filtro</button>");

    const comTipo = htmlPaginaFavoritos(lista, "municipio");
    expect(comTipo).toContain("data-fav-limpar-filtros");
    expect(comTipo).toContain("Limpar filtro");
    expect(comTipo).toContain('data-fav-id="municipio:3550308"');
    expect(comTipo).toContain('class="fav-item-titulo">São Paulo</span>');
    expect(comTipo).not.toContain('data-fav-id="marca:fiat"');

    const comBusca = htmlPaginaFavoritos(lista, "todos", { busca: "fiat" });
    expect(comBusca).toContain("data-fav-limpar-filtros");
    expect(comBusca).toContain("Fiat");
  });
});

describe("renderização, estado vazio e acessibilidade", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lista vazia sem filtros, sem limpar e com estado limpo", () => {
    const html = htmlPaginaFavoritos([]);
    expect(html).toContain("Nenhum favorito ainda");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain('href="#/exclusivos?cat=motos-exclusivas"');
    expect(html).not.toContain("data-fav-filtro");
    expect(html).not.toContain("data-fav-limpar-filtros");
    expect(html).not.toContain("data-fav-controles");
  });

  it("filtros por tipo só com 2+ categorias; cartões com Remover acessível", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(
      itemFavoritoMunicipio(RJ, "Rio de Janeiro", "RJ")!,
      store,
    );
    const soMun = listarFavoritos(store);
    expect(htmlPaginaFavoritos(soMun)).not.toContain('data-fav-filtro="');

    alternarFavoritoItem(itemFavoritoEstado("SP", "São Paulo"), store);
    const mista = listarFavoritos(store);
    const html = htmlPaginaFavoritos(mista);
    expect(html).toContain('aria-label="Filtrar favoritos por tipo"');
    expect(html).toContain('data-fav-filtro="municipio"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('aria-label="Remover São Paulo (SP) dos favoritos"');
    expect(html).toContain('class="fav-lista"');
    expect(html).toContain('class="fav-item fav-item--cards"');
  });

  it("Limpar filtros reseta busca, ordem, tipo e UF na interação", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(itemFavoritoMarca("fiat", "Fiat"), store);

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
        if (sel === "[data-fav-limpar]") return null;
        if (sel === "[data-fav-busca]") {
          return { focus() {}, setSelectionRange() {} };
        }
        return null;
      },
    } as unknown as HTMLElement;

    const doc = globalThis as { document?: { title: string } };
    const prev = doc.document;
    doc.document = { title: "" };

    try {
      renderizarFavoritos(container, store);
      expect(container.innerHTML).toContain('data-fav-id="municipio:3550308"');
      expect(container.innerHTML).toContain("Fiat");

      const click = listeners.get("click")!;
      const elFiltro = {
        getAttribute(n: string) {
          return n === "data-fav-filtro" ? "municipio" : null;
        },
        hasAttribute(n: string) {
          return n === "data-fav-filtro-uf" ? false : false;
        },
      };
      const filtroBtn = {
        closest(sel: string) {
          return sel === "[data-fav-filtro]" ? elFiltro : null;
        },
      };

      click({ target: filtroBtn } as unknown as Event);
      expect(container.innerHTML).toContain("data-fav-limpar-filtros");
      expect(container.innerHTML).toContain('data-fav-id="municipio:3550308"');
      expect(container.innerHTML).toContain(
        'class="fav-item-titulo">São Paulo</span>',
      );
      expect(container.innerHTML).not.toContain('data-fav-id="marca:fiat"');

      const limparBtn = {
        closest(sel: string) {
          return sel === "[data-fav-limpar-filtros]" ? limparBtn : null;
        },
      };
      click({ target: limparBtn } as unknown as Event);
      expect(container.innerHTML).toContain("Fiat");
      expect(container.innerHTML).toContain('data-fav-id="municipio:3550308"');
      expect(container.innerHTML).not.toContain("data-fav-limpar-filtros");
    } finally {
      if (prev === undefined) delete doc.document;
      else doc.document = prev;
    }
  });
});
