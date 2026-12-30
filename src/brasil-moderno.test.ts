/**
 * Limpeza visual de `#/brasil`: hero no padrão Município, CSS isolado e
 * seletor compacto (pills + select).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  CAT_PILLS_DESTAQUE_BRASIL,
  categoriasDestaqueBrasil,
  htmlSeletorCatBrasil,
} from "./pagina-brasil-cat";
import { htmlSubtituloBrasil } from "./pagina-brasil";
import { ordenarTipos } from "./selecao";

const pagina = readFileSync(
  new URL("./pagina-brasil.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./brasil-moderno.css", import.meta.url),
  "utf8",
);
const catCss = readFileSync(
  new URL("./pagina-brasil-cat.css", import.meta.url),
  "utf8",
);

const tipos = ordenarTipos([
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "MOTONETA", rotulo: "Motoneta" },
  { coluna: "CAMINHONETE", rotulo: "Caminhonete" },
  { coluna: "UTILITARIO", rotulo: "Utilitário" },
  { coluna: "CAMINHAO", rotulo: "Caminhão" },
  { coluna: "BONDE", rotulo: "Bonde" },
]);

const colunas = [
  "TOTAL",
  "AUTOMOVEL",
  "MOTOCICLETA",
  "MOTONETA",
  "CAMINHONETE",
  "UTILITARIO",
  "CAMINHAO",
];

/** Corpo do primeiro `@media (max-width: 768px)` (respeita chaves aninhadas). */
function blocoMedia768(fonte: string): string {
  const start = fonte.search(/@media\s*\(\s*max-width:\s*768px\s*\)/);
  expect(start).toBeGreaterThan(-1);
  const open = fonte.indexOf("{", start);
  expect(open).toBeGreaterThan(start);
  let depth = 0;
  for (let i = open; i < fonte.length; i++) {
    const ch = fonte[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return fonte.slice(open + 1, i);
    }
  }
  throw new Error("bloco @media (max-width: 768px) sem fechamento");
}

describe("CSS dedicado de #/brasil (moderno)", () => {
  it("pagina-brasil importa brasil-moderno.css e não edita style.css", () => {
    expect(pagina).toContain('import "./brasil-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(css).toContain(".br-hero-topo");
    expect(css).toContain(".br-cat-mais-select");
    expect(css).toContain(".mun-nav-pill");
    expect(css).toContain(".br-orientacao");
    expect(css).toContain(".br-descoberta");
    expect(css).toContain(".br-breadcrumb");
    expect(css).toContain("64rem");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).not.toContain("@media (max-width: 720px)");
  });

  it("respeita coluna 64rem: overflow clip, KPIs/Top UFs e diretório de estados", () => {
    expect(css).toMatch(/\.br-moderno\s*\{[^}]*overflow-x:\s*clip/);
    expect(css).toMatch(/\.br-moderno\s*\{[^}]*max-width:\s*100%/);
    expect(css).toContain(".br-top-ufs-sigla");
    expect(css).toContain(".br-tabela-estados");
    expect(css).toContain(".br-tabela-regioes");
    expect(css).toContain(".br-estados-titulo");
    expect(css).toContain(".br-estados-controles");
    expect(css).toContain(".busca-uf");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/@media \(max-width: 360px\)[\s\S]*overflow-x:\s*clip/);
    expect(css).toMatch(
      /@media print[\s\S]*\.br-estados-controles[\s\S]*display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.br-descoberta[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("em ≤768px, identidade do hero não usa flex-basis que vira altura", () => {
    // Desktop ainda pode crescer na linha; em coluna (≤768px, igual a
    // .mun-hero-topo) o basis 12rem virava ~192px — inclusive 721–768.
    expect(css).toMatch(
      /\.br-moderno\s+\.br-hero\s+\.br-hero-identidade\s*\{[^}]*flex:\s*1\s+1\s+12rem/,
    );
    const mobile = blocoMedia768(css);
    expect(mobile).toMatch(
      /\.br-moderno\s+\.br-hero\s+\.br-hero-identidade\s*\{[^}]*flex:\s*0\s+1\s+auto/,
    );
  });

  it("em ≤768px, seletor de categoria não estica chips com flex-basis 12rem", () => {
    expect(css).toMatch(
      /\.br-moderno\s+\.br-cat-seletor\s*\{[^}]*flex:\s*1\s+1\s+12rem/,
    );
    const mobile = blocoMedia768(css);
    expect(mobile).toMatch(
      /\.br-moderno\s+\.br-cat-seletor\s*\{[^}]*flex:\s*0\s+0\s+auto/,
    );
    expect(mobile).toMatch(
      /\.br-moderno\s+\.br-cat-seletor\s*\{[^}]*align-self:\s*stretch/,
    );
    expect(mobile).toMatch(
      /\.br-moderno\s+\.br-cat-seletor\s*\{[^}]*height:\s*auto/,
    );
  });

  it("hero usa mun-hero-topo (título + ações na mesma linha)", () => {
    const fn = pagina.indexOf("function secaoHeroBrasil(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 1600);
    expect(bloco).toContain("htmlOrientacaoBrasil");
    expect(bloco).toContain("br-hero-topo");
    expect(bloco).toContain("br-hero-identidade");
    expect(bloco).toContain("htmlSubtituloBrasil");
    expect(bloco).toContain("htmlAcoesHeroBrasil");
    expect(bloco).toContain("htmlKpisCatBrasil");
    expect(bloco).toContain("htmlSeletorCatBrasil");
    expect(bloco).toContain('htmlNavSecoesTerritorio("brasil")');
    // Orientação no topo; ações após a identidade — não depois do seletor/nav.
    const orientIdx = bloco.indexOf("htmlOrientacaoBrasil");
    const idIdx = bloco.indexOf("br-hero-identidade");
    const acoesIdx = bloco.indexOf("htmlAcoesHeroBrasil");
    const catIdx = bloco.indexOf("htmlSeletorCatBrasil");
    expect(orientIdx).toBeGreaterThan(-1);
    expect(orientIdx).toBeLessThan(idIdx);
    expect(acoesIdx).toBeGreaterThan(idIdx);
    expect(catIdx).toBeGreaterThan(acoesIdx);
  });

  it("mun-nav-secoes fica fora de municipio-cabecalho (sticky no .pagina)", () => {
    const fn = pagina.indexOf("function secaoHeroBrasil(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 1600);
    const fechaHeader = bloco.indexOf("`</header>`");
    const navSecoes = bloco.indexOf('htmlNavSecoesTerritorio("brasil")');
    expect(fechaHeader).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(fechaHeader);
  });

  it("pagina-brasil-cat.css permanece isolado (scroll + a11y)", () => {
    expect(catCss).toContain(".br-cat-pill");
    expect(catCss).toContain("min-height: 44px");
    expect(catCss).toContain("overflow-x: auto");
  });

  it("pagina-brasil também importa pagina-brasil-cat-moderno.css", () => {
    expect(pagina).toContain('import "./pagina-brasil-cat-moderno.css"');
    expect(pagina).toContain("htmlComCatTiposMais");
    expect(pagina).toContain("partirCatTiposVisivel");
  });
});

describe("htmlSubtituloBrasil", () => {
  it("formato discreto: N municípios · mês de AAAA", () => {
    const html = htmlSubtituloBrasil("2026-10", 5571);
    expect(html).toContain("br-hero-meta");
    expect(html).toContain("5.571 municípios");
    expect(html).toContain("outubro de 2026");
    expect(html).not.toContain("Painel nacional");
    expect(html).not.toContain("SENATRAN");
  });
});

describe("subtítulos dos painéis colapsáveis de #/brasil", () => {
  it("usa copy natural no perfil e em marcas/modelos", () => {
    expect(pagina).toContain('"Perfil oficial da frota"');
    expect(pagina).toContain('"Mais comuns e exclusivos"');
    expect(pagina).not.toContain('"Dimensões SENATRAN"');
    expect(pagina).not.toContain('"Ranking interno e exclusivos"');
  });
});

describe("seletor compacto de categoria", () => {
  it("destaque limita pills e select guarda todas as categorias SENATRAN", () => {
    expect([...CAT_PILLS_DESTAQUE_BRASIL]).toEqual([
      "TOTAL",
      "AUTOMOVEL",
      "MOTOCICLETA",
      "MOTONETA",
      "CAMINHONETE",
      "UTILITARIO",
    ]);
    const dest = categoriasDestaqueBrasil(colunas, tipos);
    expect(dest.map((t) => t.coluna)).toEqual([
      "TOTAL",
      "AUTOMOVEL",
      "MOTOCICLETA",
      "MOTONETA",
      "CAMINHONETE",
      "UTILITARIO",
    ]);
    expect(dest.find((t) => t.coluna === "CAMINHAO")).toBeUndefined();

    const html = htmlSeletorCatBrasil(colunas, tipos, "TOTAL");
    expect(html).toContain("br-cat-barra");
    expect(html).toContain("data-br-cat-select");
    expect(html).toContain("Mais categorias");
    expect(html).toContain('data-br-cat="AUTOMOVEL"');
    expect(html).toContain('<option value="CAMINHAO"');
    expect(html).not.toContain('data-br-cat="CAMINHAO"');
    expect(html).not.toContain("Bonde");
  });

  it("categoria fora do destaque aparece selected no select", () => {
    const html = htmlSeletorCatBrasil(colunas, tipos, "CAMINHAO");
    expect(html).toContain(
      '<option value="CAMINHAO" data-br-cat-slug="caminhao" selected>',
    );
    expect(html).not.toContain("br-cat-pill--ativo");
  });
});
