/**
 * Polimento moderno do nav superior: CSS isolado + contratos a11y.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { atualizarNavTopo, paginaNavAtiva } from "./nav-topo";
import type { PaginaNav } from "./nav-topo";

const css = () =>
  readFileSync(new URL("./nav-topo-moderno.css", import.meta.url), "utf8");
const topo = () =>
  readFileSync(new URL("./nav-topo.ts", import.meta.url), "utf8");
const explorar = () =>
  readFileSync(new URL("./nav-explorar.ts", import.meta.url), "utf8");
const style = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = () => readFileSync(new URL("./main.ts", import.meta.url), "utf8");
const html = () =>
  readFileSync(new URL("../index.html", import.meta.url), "utf8");

function navFalso(chaves: string[]) {
  const links = chaves.map((chave) => {
    const attrs = new Map<string, string>();
    return {
      dataset: { nav: chave },
      attrs,
      setAttribute: (n: string, v: string) => void attrs.set(n, v),
      removeAttribute: (n: string) => void attrs.delete(n),
      getAttribute: (n: string) => attrs.get(n) ?? null,
      hasAttribute: (n: string) => attrs.has(n),
    };
  });
  return { links, querySelectorAll: () => links };
}

const ABAS: PaginaNav[] = [
  "mapa",
  "pesquisa",
  "ranking",
  "brasil",
  "exclusivos",
  "comparar",
  "favoritos",
  "sobre",
];

describe("nav-topo-moderno.css", () => {
  it("é importado por nav-topo e nav-explorar, sem style.css/main.ts", () => {
    expect(topo()).toContain('import "./nav-topo-moderno.css"');
    expect(explorar()).toContain('import "./nav-topo-moderno.css"');
    expect(style()).not.toContain("nav-topo-moderno");
    expect(main()).not.toContain("nav-topo-moderno");
    expect(css()).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("define ativo, focus-visible, escuro, 360px, print e reduced-motion", () => {
    const texto = css();
    expect(texto).toMatch(/\.nav-topo a\[aria-current="page"\]\s*\{/);
    expect(texto).toMatch(/:focus-visible/);
    expect(texto).toMatch(/font-variant-numeric:\s*tabular-nums/);
    expect(texto).toMatch(/\.nav-favoritos-badge\[hidden\]/);
    expect(texto).toMatch(/data-tema="escuro"/);
    expect(texto).toMatch(/@media \(max-width: 360px\)/);
    expect(texto).toMatch(
      /@media print[\s\S]*\.nav-topo[\s\S]*display:\s*none\s*!important/,
    );
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toMatch(/color:\s*var\(--cor-texto\)/);
    expect(texto).toMatch(/color:\s*var\(--cor-texto-suave\)/);
    expect(texto).toMatch(/outline:\s*2px solid/);
  });

  it("markup do Explorar expõe aria-expanded / aria-controls", () => {
    const pagina = html();
    expect(pagina).toContain('id="nav-explorar-botao"');
    expect(pagina).toContain('aria-controls="nav-explorar-menu"');
    expect(pagina).toContain('aria-haspopup="menu"');
    expect(pagina).toContain('aria-expanded="false"');
    expect(pagina).toContain('id="nav-explorar-menu"');
    expect(pagina).toContain('class="nav-favoritos-badge"');
    expect(pagina).toContain("data-favoritos-badge");
  });
});

describe('aria-current="page" nas rotas do nav-topo', () => {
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
    ["Brasil", "brasil" as const, "brasil" as const],
    ["Exclusivos", "exclusivos" as const, "exclusivos" as const],
    ["Comparar", "comparar" as const, "comparar" as const],
    ["Favoritos", "favoritos" as const, "favoritos" as const],
    ["Sobre", "sobre" as const, "sobre" as const],
  ] as const)(
    "marca só %s com aria-current=page",
    (_rotulo, pagina, esperada) => {
      expect(paginaNavAtiva(pagina)).toBe(esperada);
      const nav = navFalso(ABAS);
      atualizarNavTopo(nav, paginaNavAtiva(pagina));
      for (const link of nav.links) {
        if (link.dataset.nav === esperada) {
          expect(link.getAttribute("aria-current")).toBe("page");
        } else {
          expect(link.getAttribute("aria-current")).toBeNull();
        }
      }
    },
  );
});
