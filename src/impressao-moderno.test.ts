/**
 * Garante o stylesheet dedicado de impressão/PDF (`impressao-moderno.css`):
 * existe, é importado pelo rodapé e cobre chrome de UI + break-inside.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/impressao-moderno.css");
const rodapeTs = ler("src/rodape.ts");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");

describe("impressao-moderno.css", () => {
  it("existe e é importado por rodape.ts (não por style.css / main.ts)", () => {
    expect(css.length).toBeGreaterThan(0);
    expect(rodapeTs).toContain('import "./impressao-moderno.css"');
    expect(styleCss).not.toContain("impressao-moderno");
    expect(mainTs).not.toContain("impressao-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("contém apenas regras dentro de @media print", () => {
    expect(css).toContain("@media print");
    // Fora do bloco print não deve haver seletores com propriedades de layout.
    const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const fora = semComentarios.split("@media print")[0] ?? "";
    expect(fora.trim()).toBe("");
    // Uma única abertura de @media print (arquivo 100% print).
    expect(semComentarios.match(/@media\s+print/g)?.length).toBe(1);
  });

  it("força fundo branco e texto escuro de alto contraste (tema escuro incluso)", () => {
    const impressao = css.slice(css.indexOf("@media print"));
    expect(impressao).toMatch(/background(?:-color)?:\s*#ffffff\s*!important/);
    expect(impressao).toMatch(/color:\s*#111(?:111)?\s*!important/);
    expect(impressao).toContain("--cor-fundo: #ffffff");
    expect(impressao).toContain("--cor-texto: #111111");
    expect(impressao).toContain(':root[data-tema="escuro"]');
    expect(impressao).toContain("color-scheme: only light");
  });

  it("oculta chrome de UI (header, nav mobile, busca, popovers, toasts, zoom)", () => {
    const impressao = css.slice(css.indexOf("@media print"));

    for (const sel of [
      ".cabecalho",
      ".nav-topo",
      ".nav-explorar",
      ".nav-explorar-menu",
      ".nav-mobile-inferior",
      ".busca-global-botao",
      ".busca-global",
      ".busca-global-moderna",
      "#busca",
      ".tema-botao",
      ".voltar-topo",
      ".progresso-leitura",
      ".qc-toast",
      ".qc-toast-regiao",
      ".atalhos-ajuda",
      ".atalhos-rodape",
      ".atalhos-rodape-area",
      ".pular-conteudo",
      "#qc-anuncio-rota",
      "[popover]",
      ":popover-open",
      "dialog.filtros-mapa-painel",
      ".filtros-mapa-abrir",
      ".mapa-zoom-controles",
      ".mapa-zoom-btn",
      ".maplibregl-ctrl",
      ".barra-mapa-flutuante",
      ".copiar-link",
      ".baixar-csv",
      ".btn-imprimir",
      "[data-imprimir]",
      ".btn-favorito",
      ".df-mais-acoes",
      ".lug-mais-acoes",
      ".rm-mais-acoes",
      ".exc-mais-acoes",
      ".cmp-mais-acoes",
      ".br-mais-acoes",
      ".mun-mais-menu",
      ".mun-breadcrumb",
      ".lug-migalhas",
      ".exc-migalhas",
      ".pq-breadcrumb",
      ".breadcrumb",
      ".fav-controles",
      ".fav-copiar-lista",
      "[data-fav-busca]",
      ".exc-filtros",
      ".dst-temas",
      ".dsg-controle",
      ".descoberta-aleatoria",
      ".rp-ux-controle",
    ]) {
      expect(impressao, sel).toContain(sel);
    }

    expect(impressao).toMatch(
      /\.cabecalho[\s\S]*?\.nav-mobile-inferior[\s\S]*?display:\s*none\s*!important/,
    );
    expect(impressao).toMatch(
      /\.mun-breadcrumb[\s\S]*?\.lug-migalhas[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("evita quebra no meio de cards/KPIs e repete thead", () => {
    const impressao = css.slice(css.indexOf("@media print"));
    expect(impressao).toMatch(/\.mun-kpis[\s\S]*?break-inside:\s*avoid/);
    expect(impressao).toMatch(/\.dst-cartao[\s\S]*?break-inside:\s*avoid/);
    expect(impressao).toMatch(/\.exc-cartao[\s\S]*?break-inside:\s*avoid/);
    expect(impressao).toMatch(/thead\s*\{[^}]*display:\s*table-header-group/s);
    expect(impressao).toMatch(/tfoot\s*\{[^}]*display:\s*table-footer-group/s);
  });
});
