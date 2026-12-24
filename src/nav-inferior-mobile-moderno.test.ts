/**
 * Acabamento moderno da barra inferior telefone (≤600px):
 * isolamento do CSS, indicador ativo, 360px, claro e print.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  atualizarNavMobileInferior,
  paginaNavMobileAtiva,
  type PaginaNavMobile,
} from "./nav-mobile-inferior";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = () => ler("./nav-inferior-mobile-moderno.css");
const modulo = () => ler("./nav-mobile-inferior.ts");
const style = () => ler("./style.css");
const main = () => ler("./main.ts");

function navFalso(chaves: string[]) {
  const itens = chaves.map((chave) => {
    const attrs = new Map<string, string>();
    return {
      dataset: { navMobile: chave },
      attrs,
      setAttribute: (n: string, v: string) => void attrs.set(n, v),
      removeAttribute: (n: string) => void attrs.delete(n),
      getAttribute: (n: string) => attrs.get(n) ?? null,
      hasAttribute: (n: string) => attrs.has(n),
    };
  });
  return {
    itens,
    querySelectorAll: () => itens,
  };
}

const ABAS: PaginaNavMobile[] = [
  "mapa",
  "pesquisa",
  "ranking",
  "exclusivos",
  "favoritos",
];

describe("nav-inferior-mobile-moderno.css (isolamento)", () => {
  it("é importado por nav-mobile-inferior e não por style.css / main.ts", () => {
    expect(modulo()).toMatch(
      /void\s+import\(\s*["']\.\/nav-inferior-mobile-moderno\.css["']\s*\)/,
    );
    expect(modulo()).toContain('import "./nav-mobile-ui.css"');
    expect(style()).not.toContain("nav-inferior-mobile-moderno");
    expect(main()).not.toContain("nav-inferior-mobile-moderno");
    expect(modulo()).not.toContain('import "./style.css"');
    expect(css()).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("não mexe na faixa tablet/header 601–860px", () => {
    const texto = css();
    expect(texto).not.toMatch(/@media\s*\(\s*min-width:\s*601px/);
    expect(texto).not.toMatch(/@media\s*\(\s*min-width:\s*860px/);
    expect(texto).not.toMatch(/601px\s*\)\s*and\s*\(\s*max-width:\s*860px/);
    expect(texto).not.toContain(".nav-topo");
    expect(texto).not.toContain(".cabecalho");
    expect(texto).not.toContain("header-busca-global");
  });

  it("escopo telefone ≤600px com altura ~58px e safe-area", () => {
    const texto = css();
    expect(texto).toMatch(/@media \(max-width: 600px\)/);
    expect(texto).toMatch(/--altura-nav-mobile,\s*58px/);
    expect(texto).toMatch(
      /padding-bottom:\s*env\(safe-area-inset-bottom,\s*0px\)/,
    );
    expect(texto).toMatch(/env\(safe-area-inset-left/);
    expect(texto).toMatch(/env\(safe-area-inset-right/);
    expect(texto).toMatch(/border-top:\s*1px\s+solid/);
  });

  it("fundo ~94% + blur(12px) em claro e escuro (sem vazamento de texto)", () => {
    const texto = css();
    /* Claro e escuro: opacidade 92–95% sobre --cor-fundo. */
    const fundos94 = [
      ...texto.matchAll(
        /nav\.nav-mobile-inferior\s*\{[^}]*background:\s*color-mix\(\s*in srgb,\s*var\(--cor-fundo\)\s*(9[2-5])%\s*,\s*transparent\s*\)/g,
      ),
    ];
    expect(fundos94.length).toBeGreaterThanOrEqual(2);
    expect(texto).toMatch(/-webkit-backdrop-filter:\s*blur\(12px\)/);
    expect(texto).toMatch(/backdrop-filter:\s*blur\(12px\)/);
    expect(texto).toContain('data-tema="escuro"');
    /* Não reintroduzir o 72% que vazava texto na auditoria v12. */
    expect(texto).not.toMatch(
      /nav\.nav-mobile-inferior\s*\{[^}]*var\(--cor-fundo\)\s*72%/,
    );
  });

  it("indica aba ativa (aria-current) com pílula, peso e traço além da cor", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[data-nav-mobile\]\[aria-current="page"\]\s*\{/,
    );
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[data-nav-mobile\]\[aria-current="page"\]::before/,
    );
    expect(texto).toMatch(
      /a\[data-nav-mobile\]\[aria-current="page"\]\s*\{[^}]*font-weight:\s*700/s,
    );
    expect(texto).toMatch(
      /a\[data-nav-mobile\]\[aria-current="page"\]\s*\{[^}]*box-shadow:\s*inset/s,
    );
    expect(texto).toMatch(/color:\s*var\(--cor-texto\)/);
    expect(texto).toMatch(/color:\s*var\(--cor-texto-suave\)/);
    expect(texto).toMatch(/var\(--cor-acento\)/);
    expect(texto).toContain('data-tema="escuro"');
  });

  it("garante alvos ≥44px, rótulos legíveis sem truncar e viewport 360px", () => {
    const texto = css();
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toMatch(/min-width:\s*44px/);
    expect(texto).toMatch(/white-space:\s*nowrap/);
    expect(texto).toMatch(/text-overflow:\s*clip/);
    expect(texto).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(texto).toMatch(/@media \(max-width: 360px\)/);
    expect(texto).toMatch(
      /@media \(max-width: 360px\)[\s\S]*?font-size:\s*0\.625rem/,
    );
    expect(texto).toMatch(/overflow-x:\s*clip/);
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[data-nav-mobile\]:focus-visible/,
    );
  });

  it("respeita prefers-reduced-motion e oculta a barra em @media print", () => {
    const texto = css();
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.nav-mobile-inferior/,
    );
    expect(texto).toMatch(
      /@media print[\s\S]*\.nav-mobile-inferior[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe('aria-current="page" — rotas da barra inferior', () => {
  it.each([
    ["Mapa", "mapa" as const, "mapa" as const],
    ["Pesquisa", "pesquisa" as const, "pesquisa" as const],
    ["Rankings", "ranking" as const, "ranking" as const],
    [
      "Rankings (municípios)",
      "ranking-municipios" as const,
      "ranking" as const,
    ],
    ["Rankings (estados)", "ranking-estados" as const, "ranking" as const],
    ["Exclusivos", "exclusivos" as const, "exclusivos" as const],
    ["Favoritos", "favoritos" as const, "favoritos" as const],
  ] as const)(
    "marca só %s com aria-current=page",
    (_rotulo, pagina, esperada) => {
      expect(paginaNavMobileAtiva(pagina)).toBe(esperada);
      const nav = navFalso(ABAS);
      atualizarNavMobileInferior(nav, paginaNavMobileAtiva(pagina));
      for (const item of nav.itens) {
        if (item.dataset.navMobile === esperada) {
          expect(item.getAttribute("aria-current")).toBe("page");
        } else {
          expect(item.getAttribute("aria-current")).toBeNull();
        }
      }
    },
  );

  it("percorre Mapa → Pesquisa → Rankings → Exclusivos → Favoritos", () => {
    const nav = navFalso(ABAS);
    for (const ativa of ABAS) {
      atualizarNavMobileInferior(nav, ativa);
      const marcados = nav.itens.filter(
        (i) => i.getAttribute("aria-current") === "page",
      );
      expect(marcados).toHaveLength(1);
      expect(marcados[0]!.dataset.navMobile).toBe(ativa);
    }
  });
});
