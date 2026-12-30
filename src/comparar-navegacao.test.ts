/**
 * Orientação do comparador: breadcrumb + faixa de 4 modos.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ARIA_BREADCRUMB_COMPARAR,
  ARIA_MODOS_COMPARAR,
  CLASSE_CMP_BC,
  CLASSE_CMP_MODOS,
  CLASSE_CMP_NAV,
  HASH_COMPARAR_CIDADES,
  HASH_COMPARAR_ESTADOS,
  HASH_COMPARAR_MM,
  HASH_COMPARAR_MODELOS,
  HASH_COMPARAR_REGIOES,
  HASH_INICIO_COMPARAR,
  htmlBreadcrumbComparar,
  htmlModosComparar,
  htmlOrientacaoComparar,
  modoCompararDeAba,
  modosComparar,
} from "./comparar-navegacao";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("comparar-navegacao.css");
const modulo = ler("comparar-navegacao.ts");
const paginaComparar = ler("pagina-comparar.ts");
const paginaEstados = ler("pagina-comparar-estados.ts");
const paginaRegioes = ler("pagina-comparar-regioes.ts");
const paginaMm = ler("pagina-comparar-mm.ts");

describe("comparar-navegacao (isolamento)", () => {
  it("módulo dedicado + CSS importado; páginas integram sem tocar style/SEO/busca", () => {
    expect(modulo).toContain('import "./comparar-navegacao.css"');
    expect(paginaComparar).toContain('from "./comparar-navegacao"');
    expect(paginaComparar).toContain("htmlOrientacaoComparar");
    expect(paginaComparar).toContain('htmlOrientacaoComparar("cidades")');
    expect(paginaComparar).not.toContain("abasComparar(");
    expect(paginaEstados).toContain('from "./comparar-navegacao"');
    expect(paginaEstados).toContain("htmlOrientacaoComparar");
    expect(paginaRegioes).toContain('from "./comparar-navegacao"');
    expect(paginaRegioes).toContain("htmlOrientacaoComparar");
    expect(paginaMm).toContain('from "./comparar-navegacao"');
    expect(paginaMm).toContain("htmlOrientacaoComparar");
    expect(paginaEstados).not.toContain('import "./style.css"');
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).toContain(".cmp-navegacao");
    expect(css).toContain("64rem");
    expect(modulo).not.toContain("seo-metadados");
    expect(modulo).not.toContain("gerar-seo-estatico");
    expect(modulo).not.toMatch(/from "\.\/busca/);
    expect(modulo).not.toContain("ranking-chrome");
  });

  it("CSS cobre claro/escuro, 360px, focus-visible, motion e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.cmp-navegacao-modos[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toContain('content: "›" / ""');
    expect(css).toContain('aria-current="page"');
  });

  it("mobile ≤540px usa grid 2×2 sem cortar rótulos das 4 abas", () => {
    expect(css).toContain("@media (max-width: 540px)");
    const bloco540 = css.slice(css.indexOf("@media (max-width: 540px)"));
    const fim540 = bloco540.search(/\n@media /);
    const mobile = fim540 === -1 ? bloco540 : bloco540.slice(0, fim540);

    expect(mobile).toMatch(/\.cmp-navegacao-modos\s*\{[\s\S]*?display:\s*grid/);
    expect(mobile).toMatch(
      /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    );
    expect(mobile).toMatch(
      /\.cmp-navegacao-modo(?:,|\s|:visited)[\s\S]*?white-space:\s*normal/,
    );
    expect(mobile).toMatch(
      /\.cmp-navegacao-modo(?:,|\s|:visited)[\s\S]*?overflow:\s*visible/,
    );
    expect(mobile).toMatch(
      /\.cmp-navegacao-modo(?:,|\s|:visited)[\s\S]*?text-overflow:\s*unset/,
    );
    expect(mobile).toMatch(
      /\.cmp-navegacao-modo(?:,|\s|:visited)[\s\S]*?min-height:\s*44px/,
    );
    // Desktop permanece faixa horizontal; o grid só sobrescreve no breakpoint.
    expect(css).toMatch(
      /\.cmp-navegacao-modos\s*\{[\s\S]*?display:\s*flex[\s\S]*?flex-wrap:\s*nowrap/,
    );
  });
});

describe("modosComparar / modoCompararDeAba", () => {
  it("expõe 4 modos na ordem Cidades → Estados → Regiões → Marcas e modelos", () => {
    const modos = modosComparar();
    expect(modos.map((m) => m.rotulo)).toEqual([
      "Cidades",
      "Estados",
      "Regiões",
      "Marcas e modelos",
    ]);
    expect(modos.map((m) => m.href)).toEqual([
      HASH_COMPARAR_CIDADES,
      HASH_COMPARAR_ESTADOS,
      HASH_COMPARAR_REGIOES,
      HASH_COMPARAR_MM,
    ]);
    expect(HASH_COMPARAR_MM).toBe("#/comparar/marcas");
    expect(HASH_COMPARAR_MODELOS).toBe("#/comparar/modelos");
  });

  it("agrupa marcas e modelos no modo mm", () => {
    expect(modoCompararDeAba("cidades")).toBe("cidades");
    expect(modoCompararDeAba("estados")).toBe("estados");
    expect(modoCompararDeAba("regioes")).toBe("regioes");
    expect(modoCompararDeAba("marcas")).toBe("mm");
    expect(modoCompararDeAba("modelos")).toBe("mm");
  });
});

describe("breadcrumb nas 4 rotas", () => {
  it("Hub #/comparar: Início › Comparar com aria-current em Comparar", () => {
    const html = htmlBreadcrumbComparar("cidades");
    expect(html).toContain(`class="${CLASSE_CMP_BC}"`);
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_COMPARAR}"`);
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain(`href="${HASH_INICIO_COMPARAR}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain(`href="${HASH_COMPARAR_CIDADES}"`);
    expect(html).toContain(">Comparar</a>");
    expect(html).toMatch(
      /href="#\/comparar"[^>]*aria-current="page"[^>]*>Comparar<\/a>/,
    );
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).not.toContain(">Estados</a>");
    expect(html).not.toContain(">Regiões</a>");
    expect(html).not.toContain(">Marcas e modelos</a>");
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Comparar"));
  });

  it("Estados: Início › Comparar › Estados com aria-label e aria-current", () => {
    const html = htmlBreadcrumbComparar("estados");
    expect(html).toContain(`class="${CLASSE_CMP_BC}"`);
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_COMPARAR}"`);
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain(`href="${HASH_INICIO_COMPARAR}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain(`href="${HASH_COMPARAR_CIDADES}"`);
    expect(html).toContain(">Comparar</a>");
    expect(html).toContain(`href="${HASH_COMPARAR_ESTADOS}"`);
    expect(html).toContain(">Estados</a>");
    expect(html).toMatch(
      /href="#\/comparar\/estados"[^>]*aria-current="page"[^>]*>Estados<\/a>/,
    );
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Comparar"));
    expect(html.indexOf("Comparar")).toBeLessThan(html.indexOf("Estados"));
  });

  it("Regiões: Início › Comparar › Regiões", () => {
    const html = htmlBreadcrumbComparar("regioes");
    expect(html).toContain(`href="${HASH_COMPARAR_REGIOES}"`);
    expect(html).toContain(">Regiões</a>");
    expect(html).toMatch(
      /href="#\/comparar\/regioes"[^>]*aria-current="page"[^>]*>Regiões<\/a>/,
    );
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain(`href="${HASH_INICIO_COMPARAR}"`);
    expect(html).toContain(`href="${HASH_COMPARAR_CIDADES}"`);
    expect(html.indexOf("Comparar")).toBeLessThan(html.indexOf("Regiões"));
  });

  it("Marcas e modelos: Início › Comparar › Marcas e modelos", () => {
    const html = htmlBreadcrumbComparar("mm");
    expect(html).toContain(`href="${HASH_COMPARAR_MM}"`);
    expect(html).toContain(">Marcas e modelos</a>");
    expect(html).toMatch(
      /href="#\/comparar\/marcas"[^>]*aria-current="page"[^>]*>Marcas e modelos<\/a>/,
    );
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain(`href="${HASH_INICIO_COMPARAR}"`);
    expect(html).toContain(`href="${HASH_COMPARAR_CIDADES}"`);
    expect(html.indexOf("Comparar")).toBeLessThan(
      html.indexOf("Marcas e modelos"),
    );
  });
});

describe("faixa de 4 modos", () => {
  it("destaca Estados com aria-current e classe ativa", () => {
    const html = htmlModosComparar("estados");
    expect(html).toContain(`class="${CLASSE_CMP_MODOS}"`);
    expect(html).toContain(`aria-label="${ARIA_MODOS_COMPARAR}"`);
    expect(html).toContain(">Cidades</a>");
    expect(html).toContain(">Estados</a>");
    expect(html).toContain(">Regiões</a>");
    expect(html).toContain(">Marcas e modelos</a>");
    expect(html).toContain(`href="${HASH_COMPARAR_CIDADES}"`);
    expect(html).toContain(`href="${HASH_COMPARAR_ESTADOS}"`);
    expect(html).toContain(`href="${HASH_COMPARAR_REGIOES}"`);
    expect(html).toContain(`href="${HASH_COMPARAR_MM}"`);
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(/href="#\/comparar\/estados"[^>]*aria-current="page"/);
    expect(html).toContain("cmp-modo-ativo");
    // Um modo só — não expõe abas separadas Marcas | Modelos.
    expect(html).not.toMatch(/>Marcas<\/a>/);
    expect(html).not.toMatch(/>Modelos<\/a>/);
    expect(html).not.toMatch(/>Municípios<\/a>/);
  });

  it("marcas e modelos compartilham o destaque do modo mm", () => {
    const html = htmlModosComparar("mm");
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(/href="#\/comparar\/marcas"[^>]*aria-current="page"/);
    expect(html).toContain(">Marcas e modelos</a>");
  });

  it("Regiões e Cidades também marcam aria-current no modo certo", () => {
    const reg = htmlModosComparar("regioes");
    expect(reg).toMatch(/href="#\/comparar\/regioes"[^>]*aria-current="page"/);
    const cid = htmlModosComparar("cidades");
    expect(cid).toMatch(
      /class="cmp-navegacao-modo cmp-modo-ativo" href="#\/comparar" aria-current="page"/,
    );
    expect(cid).not.toMatch(
      /href="#\/comparar\/estados"[^>]*aria-current="page"/,
    );
  });
});

describe("orientação completa e integração", () => {
  it("htmlOrientacaoComparar junta breadcrumb + modos sem blocos pesados", () => {
    const html = htmlOrientacaoComparar("estados");
    expect(html.startsWith(`<div class="${CLASSE_CMP_NAV}"`)).toBe(true);
    expect(html).toContain("data-cmp-orientacao");
    expect(html).toContain("data-cmp-breadcrumb");
    expect(html).toContain("data-cmp-modos");
    expect(html).toContain("Você está em");
    expect(html).toContain(ARIA_MODOS_COMPARAR);
    expect(html.indexOf("data-cmp-breadcrumb")).toBeLessThan(
      html.indexOf("data-cmp-modos"),
    );
    expect(html).toContain(">Estados</a>");
    expect(html).toContain(">Cidades</a>");
  });

  it("hub #/comparar também junta breadcrumb Início › Comparar + modos", () => {
    const html = htmlOrientacaoComparar("cidades");
    expect(html).toContain("data-cmp-orientacao");
    expect(html).toContain("data-cmp-breadcrumb");
    expect(html).toContain("data-cmp-modos");
    expect(html).toMatch(
      /href="#\/comparar"[^>]*aria-current="page"[^>]*>Comparar<\/a>/,
    );
    expect(html).toMatch(
      /class="cmp-navegacao-modo cmp-modo-ativo" href="#\/comparar" aria-current="page"/,
    );
    expect(html).not.toContain(">Estados</a></li>");
  });

  it("cada página Comparar usa orientação com o modo certo", () => {
    expect(paginaComparar).toContain('htmlOrientacaoComparar("cidades")');
    expect(paginaEstados).toContain('htmlOrientacaoComparar("estados")');
    expect(paginaRegioes).toContain('htmlOrientacaoComparar("regioes")');
    expect(paginaMm).toContain('htmlOrientacaoComparar("mm")');
  });
});
