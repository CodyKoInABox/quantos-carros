/**
 * Polimento moderno da barra inferior mobile: CSS isolado + aria-current.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  atualizarNavMobileInferior,
  paginaNavMobileAtiva,
  type PaginaNavMobile,
} from "./nav-mobile-inferior";

const css = () =>
  readFileSync(new URL("./nav-mobile-moderno.css", import.meta.url), "utf8");
const modulo = () =>
  readFileSync(new URL("./nav-mobile-inferior.ts", import.meta.url), "utf8");
const style = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = () => readFileSync(new URL("./main.ts", import.meta.url), "utf8");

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

describe("nav-mobile-moderno.css", () => {
  it("é importado async por nav-mobile-inferior e não por style.css/main.ts", () => {
    expect(modulo()).toMatch(
      /void\s+import\(\s*["']\.\/nav-mobile-moderno\.css["']\s*\)/,
    );
    expect(modulo()).toContain('import "./nav-mobile-ux-moderno.css"');
    expect(modulo()).toContain('import "./nav-mobile-ui.css"');
    expect(style()).not.toContain("nav-mobile-moderno.css");
    expect(main()).not.toContain("nav-mobile-moderno.css");
    expect(style()).not.toContain("nav-mobile-ux-moderno");
    expect(main()).not.toContain("nav-mobile-ux-moderno");
  });

  it("define indicador ativo, safe-area, print e reduced-motion", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[aria-current="page"\]\s*\{/,
    );
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[aria-current="page"\]::before/,
    );
    expect(texto).toMatch(/env\(safe-area-inset-bottom/);
    expect(texto).toMatch(
      /@media print[\s\S]*\.nav-mobile-inferior[\s\S]*display:\s*none\s*!important/,
    );
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.nav-mobile-inferior/,
    );
    expect(texto).toMatch(/transform:\s*none/);
  });

  it("garante alvos ≥44px, rótulos nowrap e viewport 360px", () => {
    const texto = css();
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toMatch(/min-width:\s*44px/);
    expect(texto).toMatch(/white-space:\s*nowrap/);
    expect(texto).toMatch(/@media \(max-width: 360px\)/);
    expect(texto).toMatch(/data-tema="escuro"/);
    expect(texto).toMatch(/color:\s*var\(--cor-texto\)/);
    expect(texto).toMatch(/color:\s*var\(--cor-texto-suave\)/);
  });
});

describe('aria-current="page" nas rotas principais da barra', () => {
  it.each([
    ["Home (Mapa)", "mapa" as const, "mapa" as const],
    ["Pesquisa", "pesquisa" as const, "pesquisa" as const],
    ["Rankings", "ranking" as const, "ranking" as const],
    [
      "Rankings (municípios)",
      "ranking-municipios" as const,
      "ranking" as const,
    ],
    ["Rankings (estados)", "ranking-estados" as const, "ranking" as const],
    ["Exclusivos", "exclusivos" as const, "exclusivos" as const],
    ["Favoritos/Mais", "favoritos" as const, "favoritos" as const],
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

  it("percorre Home → Pesquisa → Rankings → Exclusivos → Favoritos", () => {
    const nav = navFalso(ABAS);
    const ordem: PaginaNavMobile[] = [
      "mapa",
      "pesquisa",
      "ranking",
      "exclusivos",
      "favoritos",
    ];
    for (const ativa of ordem) {
      atualizarNavMobileInferior(nav, ativa);
      const marcados = nav.itens.filter(
        (i) => i.getAttribute("aria-current") === "page",
      );
      expect(marcados).toHaveLength(1);
      expect(marcados[0]!.dataset.navMobile).toBe(ativa);
    }
  });
});
