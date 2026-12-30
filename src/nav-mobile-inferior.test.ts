import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  atualizarNavMobileInferior,
  paginaNavMobileAtiva,
} from "./nav-mobile-inferior";

const cssGlobal = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");
const cssNav = () =>
  readFileSync(new URL("./nav-mobile-ui.css", import.meta.url), "utf8");
const modulo = () =>
  readFileSync(new URL("./nav-mobile-inferior.ts", import.meta.url), "utf8");
const html = () =>
  readFileSync(new URL("../index.html", import.meta.url), "utf8");

describe("paginaNavMobileAtiva", () => {
  it("mapeia as rotas dos 5 itens com destino", () => {
    expect(paginaNavMobileAtiva("mapa")).toBe("mapa");
    expect(paginaNavMobileAtiva("pesquisa")).toBe("pesquisa");
    expect(paginaNavMobileAtiva("ranking")).toBe("ranking");
    expect(paginaNavMobileAtiva("ranking-municipios")).toBe("ranking");
    expect(paginaNavMobileAtiva("ranking-estados")).toBe("ranking");
    expect(paginaNavMobileAtiva("exclusivos")).toBe("exclusivos");
    expect(paginaNavMobileAtiva("favoritos")).toBe("favoritos");
  });

  it("não marca itens em páginas só do nav-topo", () => {
    expect(paginaNavMobileAtiva("brasil")).toBeNull();
    expect(paginaNavMobileAtiva("comparar")).toBeNull();
    expect(paginaNavMobileAtiva("sobre")).toBeNull();
    expect(paginaNavMobileAtiva("destaques")).toBeNull();
    expect(paginaNavMobileAtiva("municipio")).toBeNull();
    expect(paginaNavMobileAtiva("marca")).toBeNull();
  });
});

describe("atualizarNavMobileInferior", () => {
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

  it("define aria-current=page só no item de rota ativo", () => {
    const nav = navFalso([
      "mapa",
      "pesquisa",
      "ranking",
      "exclusivos",
      "favoritos",
    ]);
    atualizarNavMobileInferior(nav, "ranking");
    expect(
      nav.itens.map((a) => [
        a.dataset.navMobile,
        a.getAttribute("aria-current"),
      ]),
    ).toEqual([
      ["mapa", null],
      ["pesquisa", null],
      ["ranking", "page"],
      ["exclusivos", null],
      ["favoritos", null],
    ]);
  });

  it.each(["mapa", "pesquisa", "ranking", "exclusivos", "favoritos"] as const)(
    "atualiza aria-current=page em %s (Home/Pesquisa/Rankings/Exclusivos/Favoritos)",
    (ativa) => {
      const nav = navFalso([
        "mapa",
        "pesquisa",
        "ranking",
        "exclusivos",
        "favoritos",
      ]);
      atualizarNavMobileInferior(nav, ativa);
      for (const item of nav.itens) {
        if (item.dataset.navMobile === ativa) {
          expect(item.getAttribute("aria-current")).toBe("page");
        } else {
          expect(item.hasAttribute("aria-current")).toBe(false);
        }
      }
    },
  );

  it("limpa aria-current ao sair das rotas da barra", () => {
    const nav = navFalso(["mapa", "pesquisa"]);
    atualizarNavMobileInferior(nav, "mapa");
    expect(nav.itens[0]!.getAttribute("aria-current")).toBe("page");
    atualizarNavMobileInferior(nav, null);
    expect(nav.itens[0]!.hasAttribute("aria-current")).toBe(false);
    expect(nav.itens[1]!.hasAttribute("aria-current")).toBe(false);
  });

  it("troca o item marcado ao mudar de rota", () => {
    const nav = navFalso(["mapa", "pesquisa", "exclusivos"]);
    atualizarNavMobileInferior(nav, "mapa");
    atualizarNavMobileInferior(nav, "pesquisa");
    expect(nav.itens[0]!.getAttribute("aria-current")).toBeNull();
    expect(nav.itens[1]!.getAttribute("aria-current")).toBe("page");
    expect(nav.itens[2]!.getAttribute("aria-current")).toBeNull();
  });
});

describe("markup da barra (5 abas) e busca no cabeçalho", () => {
  it("index.html tem a barra com 5 alvos (sem aba Buscar)", () => {
    const markup = html();
    expect(markup).toContain(
      'class="nav-mobile-inferior" aria-label="Navegação rápida"',
    );
    expect(markup).toContain('data-nav-mobile="mapa"');
    expect(markup).toContain('href="#/"');
    expect(markup).toContain('data-nav-mobile="pesquisa"');
    expect(markup).toContain('href="#/pesquisa"');
    expect(markup).toContain('data-nav-mobile="ranking"');
    expect(markup).toContain('href="#/ranking"');
    expect(markup).toContain('data-nav-mobile="exclusivos"');
    expect(markup).toContain('href="#/exclusivos"');
    expect(markup).toContain('data-nav-mobile="favoritos"');
    expect(markup).toContain('href="#/favoritos"');
    expect(markup).toContain("data-nav-favoritos");
    expect(markup).toContain("data-favoritos-badge");
    expect(markup).not.toContain('data-nav-mobile="buscar"');
    expect(markup).not.toContain("nav-mobile-inferior-buscar");
  });

  it("busca global permanece no cabeçalho (mesmo contrato do Ctrl+K)", () => {
    const markup = html();
    expect(markup).toContain('id="busca-global-botao"');
    expect(markup).toContain("data-busca-global");
    const atalhos = readFileSync(
      new URL("./atalhos.ts", import.meta.url),
      "utf8",
    );
    expect(atalhos).toContain('closest?.("[data-busca-global]")');
  });
});

describe("nav-mobile-ui.css (estilos isolados da barra)", () => {
  it("o módulo importa o CSS dedicado e chunks async (moderno + polish)", () => {
    expect(modulo()).toContain('import "./nav-mobile-ui.css"');
    expect(modulo()).toContain('import "./nav-mobile-ux-moderno.css"');
    expect(modulo()).toMatch(
      /void\s+import\(\s*["']\.\/nav-mobile-moderno\.css["']\s*\)/,
    );
    expect(modulo()).toMatch(
      /void\s+import\(\s*["']\.\/mobile-polish\.css["']\s*\)/,
    );
    expect(modulo()).toMatch(
      /void\s+import\(\s*["']\.\/nav-inferior-mobile-moderno\.css["']\s*\)/,
    );
  });

  it("só aparece em ≤768px, usa safe-area e some na impressão", () => {
    const texto = cssNav();
    expect(texto).toMatch(
      /@media \(max-width: 768px\)[\s\S]*?--altura-nav-mobile:\s*58px/,
    );
    expect(texto).toMatch(/\.nav-mobile-inferior\s*\{[\s\S]*?display:\s*none/s);
    expect(texto).toMatch(
      /@media \(max-width: 768px\)[\s\S]*?\.nav-mobile-inferior\s*\{[\s\S]*?position:\s*fixed/s,
    );
    expect(texto).toMatch(
      /padding-bottom:\s*max\([^)]*env\(safe-area-inset-bottom/s,
    );
    expect(texto).toMatch(/@media print[\s\S]*\.nav-mobile-inferior/s);
  });

  it("fundo translúcido com blur e fallback sólido", () => {
    const texto = cssNav();
    expect(texto).toMatch(
      /\.nav-mobile-inferior\s*\{[\s\S]*?background:\s*var\(--cor-painel\)/s,
    );
    expect(texto).toMatch(/@supports[\s\S]*backdrop-filter:\s*blur\(/s);
    expect(texto).toMatch(/-webkit-backdrop-filter:\s*blur\(/);
    expect(texto).toMatch(
      /@supports[\s\S]*background:\s*color-mix\([^)]*var\(--cor-fundo\)/s,
    );
  });

  it("garante alvos de toque ≥44px, touch-action e contraste via tokens AA", () => {
    const texto = cssNav();
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a,[\s\S]*?min-height:\s*44px/s,
    );
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a,[\s\S]*?min-width:\s*44px/s,
    );
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a,[\s\S]*?touch-action:\s*manipulation/s,
    );
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a,[\s\S]*?color:\s*var\(--cor-texto-suave\)/s,
    );
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[aria-current="page"\]\s*\{[\s\S]*?color:\s*var\(--cor-texto\)/s,
    );
    // Indicador além da cor (WCAG 1.4.1): pílula + barra superior.
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[aria-current="page"\]\s*\{[\s\S]*?box-shadow:\s*inset/s,
    );
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a\[aria-current="page"\]\s*\{[\s\S]*?background:\s*color-mix\([^)]*var\(--cor-acento\)/s,
    );
    expect(texto).toMatch(
      /grid-template-columns:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)/,
    );
  });

  it("expõe foco visível por teclado", () => {
    const texto = cssNav();
    expect(texto).toMatch(
      /\.nav-mobile-inferior > a:focus-visible,[\s\S]*?outline:\s*2px\s+solid\s+var\(--cor-foco\)/s,
    );
  });

  it("respeita prefers-reduced-motion", () => {
    const texto = cssNav();
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.nav-mobile-inferior/s,
    );
  });

  it("mantém o badge de Favoritos posicionado na barra", () => {
    const texto = cssNav();
    expect(texto).toMatch(
      /\.nav-mobile-inferior\s+\.nav-favoritos-badge\s*\{[\s\S]*?position:\s*absolute/s,
    );
  });
});

describe("coordenação com style.css (padding / flutuantes)", () => {
  it("style.css reserva --altura-nav-mobile no desktop e no mobile", () => {
    const texto = cssGlobal();
    expect(texto).toMatch(/--altura-nav-mobile:\s*0px/);
    expect(texto).toMatch(
      /@media \(max-width: 768px\)[\s\S]*?--altura-nav-mobile:\s*58px/,
    );
  });

  it("coordena cartão, onboarding, toast, legenda e padding das páginas", () => {
    const texto = cssGlobal();
    expect(texto).toMatch(
      /\.info\s*\{[\s\S]*?var\(--altura-nav-mobile\)[\s\S]*?safe-area-inset-bottom/s,
    );
    expect(texto).toMatch(
      /\.onboarding-mapa\s*\{[\s\S]*?var\(--altura-nav-mobile\)[\s\S]*?safe-area-inset-bottom/s,
    );
    expect(texto).toMatch(
      /\.qc-toast-regiao\s*\{[\s\S]*?var\(--altura-nav-mobile\)[\s\S]*?safe-area-inset-bottom/s,
    );
    expect(texto).toMatch(
      /\.legenda\s*\{[\s\S]*?var\(--altura-nav-mobile\)[\s\S]*?safe-area-inset-bottom/s,
    );
    expect(texto).toMatch(
      /\.pagina,[\s\S]*?#pagina-municipio[\s\S]*?var\(--altura-nav-mobile\)/s,
    );
    expect(texto).toMatch(/\.rodape\s*\{[\s\S]*?var\(--altura-nav-mobile\)/s);
  });

  it("reafirma onboarding acima da nav depois da regra base (cascade)", () => {
    const texto = cssGlobal();
    const base = texto.search(/\.onboarding-mapa\s*\{[^}]*bottom:\s*0\.75rem/s);
    expect(base).toBeGreaterThanOrEqual(0);
    const depois = texto.slice(base);
    expect(depois).toMatch(
      /@media \(max-width: 768px\)\s*\{\s*\.onboarding-mapa\s*\{[^}]*var\(--altura-nav-mobile\)/s,
    );
  });

  it("main.ts sincroniza a barra com a rota", () => {
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(main).toContain('"./nav-mobile-inferior"');
    expect(main).toContain("atualizarNavMobileInferior");
    expect(main).toContain("paginaNavMobileAtiva");
    expect(main).toContain(".nav-mobile-inferior");
  });
});
