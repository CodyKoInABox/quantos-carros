/**
 * Garante o stylesheet dedicado de impressão/PDF: chrome oculto, contraste
 * claro e tipografia legível em qualquer ficha/relatório.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(raiz, "src/print-polish.css"), "utf8");
const a11y = readFileSync(join(raiz, "src/a11y-navegacao.ts"), "utf8");

describe("print-polish.css", () => {
  it("a11y-navegacao importa o stylesheet dedicado", () => {
    expect(a11y).toContain('import "./print-polish.css"');
    expect(a11y).toContain('import "./a11y-focus.css"');
  });

  it("define @media print com fundo branco e texto #111", () => {
    expect(css).toContain("@media print");
    expect(css).toMatch(/background(?:-color)?:\s*#fff\s*!important/);
    expect(css).toMatch(/color:\s*#111\s*!important/);
    expect(css).toContain("--cor-fundo: #fff");
    expect(css).toContain("--cor-texto: #111");
    expect(css).toContain(':root[data-tema="escuro"]');
    expect(css).toContain("color-scheme: only light");
  });

  it("oculta o chrome interativo (header, nav, busca, mobile, PWA, toasts)", () => {
    const inicio = css.indexOf("@media print");
    expect(inicio).toBeGreaterThan(-1);
    const impressao = css.slice(inicio);

    for (const sel of [
      ".cabecalho",
      ".nav-topo",
      ".nav-explorar",
      ".nav-explorar-menu",
      ".nav-mobile-inferior",
      ".busca-global-botao",
      ".busca-global",
      ".busca-global-moderna",
      ".tema-botao",
      ".voltar-topo",
      ".progresso-leitura",
      ".qc-offline-banner",
      ".qc-pwa-atualizacao",
      ".qc-toast",
      ".qc-toast-regiao",
      ".atalhos-ajuda",
      ".pular-conteudo",
      ".copiar-link",
      ".btn-imprimir",
      "[data-imprimir]",
      ".btn-favorito",
      "button.rm-csv",
      ".mun-acoes-rapidas",
      ".mun-breadcrumb",
      ".lug-migalhas",
      ".exc-migalhas",
      ".pq-breadcrumb",
      ".breadcrumb",
      ".df-hero-acoes",
      ".df-mais-acoes",
      ".df-fav-barra",
      ".cmp-topo-acoes",
      ".cmp-mais-acoes",
      ".exc-filtros",
      ".dst-temas",
      ".fav-filtros",
      ".rm-mais-acoes",
      ".ev-controles",
      ".ev-mais",
      ".mm-detalhe-acoes",
      ".lug-mun-controles",
      ".br-acoes-hero",
      ".barra-mapa-mobile",
      ".filtros-mapa-abrir",
    ]) {
      expect(impressao, sel).toContain(sel);
    }

    expect(impressao).toMatch(
      /\.cabecalho[\s\S]*?\.nav-topo[\s\S]*?\.nav-mobile-inferior[\s\S]*?display:\s*none\s*!important;/,
    );
    expect(impressao).toMatch(
      /\.mun-breadcrumb[\s\S]*?\.lug-migalhas[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("evita quebra em KPIs/SVG/linhas e repete thead com tabular-nums", () => {
    expect(css).toMatch(/\.mun-kpis[\s\S]*?break-inside:\s*avoid/);
    expect(css).toContain(".ev-svg");
    expect(css).toMatch(/\btr\b[\s\S]*?break-inside:\s*avoid/);
    expect(css).toMatch(/thead\s*\{[^}]*display:\s*table-header-group/s);
    expect(css).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it("preserva rodapé discreto com SENATRAN / IBGE via .so-impressao", () => {
    expect(css).toMatch(
      /\.so-impressao\s*\{[^}]*display:\s*block\s*!important/s,
    );
    expect(css).toContain(".so-impressao-fonte");
    expect(css).toContain(".rodape");
    // O markup em imprimir.ts usa FONTE_OFICIAL = "SENATRAN / IBGE";
    // o CSS só precisa manter o bloco visível e legível.
    const imprimir = readFileSync(join(raiz, "src/imprimir.ts"), "utf8");
    expect(imprimir).toContain('FONTE_OFICIAL = "SENATRAN / IBGE"');
    expect(imprimir).toContain("so-impressao-fonte");
  });
});
