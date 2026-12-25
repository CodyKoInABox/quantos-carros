/**
 * CSS/HTML de cards, estado vazio e ações secundárias em `#/favoritos`.
 * Isolamento: não edita `style.css` / `main.ts`.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  alternarFavoritoItem,
  itemFavoritoMarca,
  itemFavoritoMunicipio,
  itemFavoritoRegiao,
  listarFavoritos,
} from "./favoritos";
import {
  htmlCompararRapidoFavoritos,
  htmlEstadoVazioFavoritos,
  htmlPaginaFavoritos,
  partesTituloFavorito,
} from "./pagina-favoritos";
import { HASH_DESTAQUES } from "./rotas";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

const css = () =>
  readFileSync(
    new URL("./favoritos-cards-moderno.css", import.meta.url),
    "utf8",
  );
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

describe("favoritos-cards-moderno.css (isolamento)", () => {
  it("é importado por pagina-favoritos e não por style.css/main.ts", () => {
    expect(pagina()).toContain('import "./favoritos-cards-moderno.css"');
    expect(style()).not.toContain("favoritos-cards-moderno");
    expect(main()).not.toContain("favoritos-cards-moderno");
    expect(css()).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre cards, vazio, comparar discreto, tabular-nums, tema, 360/1440, print", () => {
    const texto = css();
    expect(texto).toContain(".fav-cards");
    expect(texto).toMatch(/64rem/);
    expect(texto).toContain(".fav-vazio--cards");
    expect(texto).toContain(".fav-item--cards");
    expect(texto).toContain(".fav-item-principal");
    expect(texto).toContain(".fav-item-uf");
    expect(texto).toContain(".fav-comparar-rapido--discreto");
    expect(texto).toContain("font-variant-numeric: tabular-nums");
    expect(texto).toContain(":focus-visible");
    expect(texto).toContain('data-tema="escuro"');
    expect(texto).toContain("@media (max-width: 360px)");
    expect(texto).toContain("@media (min-width: 1440px)");
    expect(texto).toContain("@media (prefers-reduced-motion: reduce)");
    expect(texto).toContain("@media print");
    expect(texto).toContain("@media (forced-colors: active)");
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toContain("overflow-x: clip");
    expect(texto).toContain("overflow-wrap: anywhere");
    expect(texto).toContain("#57606a");
    expect(texto).toContain("#1f2328");
    expect(texto).toMatch(/@media print[\s\S]*\.fav-remover/);
    expect(texto).toMatch(/@media print[\s\S]*\.fav-comparar-rapido--discreto/);
    expect(texto).toMatch(/@media print[\s\S]*\.df-mais-acoes/);
    expect(texto).toMatch(/@media print[\s\S]*display:\s*none/);
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(texto).toMatch(
      /@media \(min-width: 900px\)[\s\S]*\.fav-remover[\s\S]*opacity:\s*0/,
    );
  });
});

describe("partesTituloFavorito", () => {
  it("separa Nome (UF) e preserva títulos sem UF", () => {
    expect(partesTituloFavorito("São Paulo (SP)")).toEqual({
      nome: "São Paulo",
      uf: "SP",
    });
    expect(partesTituloFavorito("Rio de Janeiro (RJ)")).toEqual({
      nome: "Rio de Janeiro",
      uf: "RJ",
    });
    expect(partesTituloFavorito("Fiat")).toEqual({ nome: "Fiat", uf: null });
    expect(partesTituloFavorito("  ")).toEqual({ nome: "", uf: null });
    expect(partesTituloFavorito("Sudeste")).toEqual({
      nome: "Sudeste",
      uf: null,
    });
  });
});

describe("estado vazio acolhedor", () => {
  it("mantém CTAs úteis e marca fav-vazio--cards", () => {
    const html = htmlEstadoVazioFavoritos();
    expect(html).toContain("fav-vazio--cards");
    expect(html).toContain('role="status"');
    expect(html).toContain("Nenhum favorito ainda");
    expect(html).toContain("Mapa interativo");
    expect(html).toContain("Pesquisar cidade ou marca");
    expect(html).toContain("Rankings");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain('href="#/exclusivos?cat=motos-exclusivas"');
    expect(html).toContain("fav-vazio-acao--primaria");
    expect(html).toMatch(/estrela|★/);
    expect(html).not.toContain("Explorar destaques");
    expect(html).not.toContain(HASH_DESTAQUES);
    expect(html).not.toContain("data-fav-filtro");
    expect(html).not.toContain("data-fav-limpar");
    expect(html).not.toContain("Mais ações");
    expect(html.length).toBeLessThan(1200);
  });
});

describe("cards com hierarquia tipográfica", () => {
  it("nome + UF separados e badge de categoria", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(itemFavoritoMarca("fiat", "Fiat"), store);
    const html = htmlPaginaFavoritos(listarFavoritos(store));

    expect(html).toContain('class="fav-item fav-item--cards"');
    expect(html).toContain('class="fav-item-principal"');
    expect(html).toContain('class="fav-item-titulo">São Paulo</span>');
    expect(html).toContain('class="fav-item-uf">SP</span>');
    expect(html).toContain("fav-badge--municipio");
    expect(html).toContain(">Município</span>");
    expect(html).toContain('aria-label="Remover São Paulo (SP) dos favoritos"');

    expect(html).toContain('class="fav-item-titulo">Fiat</span>');
    expect(html).toContain("fav-badge--marca");
    const itemFiat =
      /data-fav-id="marca:fiat"[^>]*>[\s\S]*?<\/li>/.exec(html)?.[0] ?? "";
    expect(itemFiat).toContain("Fiat");
    expect(itemFiat).not.toContain("fav-item-uf");
  });

  it("região sem UF só mostra o nome + badge", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoRegiao("sudeste", "Sudeste"), store);
    const html = htmlPaginaFavoritos(listarFavoritos(store));
    expect(html).toContain('class="fav-item-titulo">Sudeste</span>');
    expect(html).not.toContain("fav-item-uf");
    expect(html).toContain("fav-badge--regiao");
  });
});

describe("ações secundárias discretas", () => {
  it("Comparar rápido usa marcador discreto; lote fica em Mais ações", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(
      itemFavoritoMunicipio(RJ, "Rio de Janeiro", "RJ")!,
      store,
    );
    const lista = listarFavoritos(store);

    const atalho = htmlCompararRapidoFavoritos(lista);
    expect(atalho).toContain("fav-comparar-rapido--discreto");
    expect(atalho).toContain("data-fav-comparar-rapido");
    expect(atalho).toContain("Comparar 2 primeiras");

    const html = htmlPaginaFavoritos(lista);
    expect(html).toContain("fav-comparar-rapido--discreto");
    expect(html).toContain("Mais ações");
    expect(html).toContain("data-df-mais-acoes");
    expect(html).toContain("data-fav-limpar");
    expect(html).toContain("Copiar lista");
    expect(html).toContain("data-fav-ordem");
    // Ações de lote (limpar/exportar/ordenar) no menu, não soltas no topo.
    expect(html).toMatch(
      /data-df-mais-acoes[\s\S]*data-fav-limpar[\s\S]*<\/div><\/div>/,
    );
    expect(html).toMatch(
      /data-df-mais-acoes[\s\S]*data-fav-copiar-lista[\s\S]*<\/div><\/div>/,
    );
  });

  it("página marca fav-cards no container via render (classes no módulo)", () => {
    expect(pagina()).toContain('"fav-cards"');
    expect(pagina()).toContain("fav-vazio--cards");
    expect(pagina()).toContain("fav-item--cards");
    expect(pagina()).toContain("fav-comparar-rapido--discreto");
  });
});
