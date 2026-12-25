/**
 * Polimento UX da barra inferior + Voltar ao topo:
 * isolamento do CSS, a11y, rolagem/reduced-motion e regras mobile/print.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  atualizarNavMobileInferior,
  paginaNavMobileAtiva,
  type PaginaNavMobile,
} from "./nav-mobile-inferior";
import {
  CLASSE_VOLTAR_TOPO,
  LIMIAR_VOLTAR_TOPO_PX,
  ROTULO_VOLTAR_TOPO,
  deveMostrarVoltarTopo,
  ligarVoltarTopo,
  markupVoltarTopo,
  rolarAoTopo,
} from "./voltar-topo";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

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

describe("nav-mobile-ux-moderno.css (isolamento)", () => {
  const css = ler("./nav-mobile-ux-moderno.css");
  const navModulo = ler("./nav-mobile-inferior.ts");
  const voltarModulo = ler("./voltar-topo.ts");
  const style = ler("./style.css");
  const main = ler("./main.ts");

  it("é importado pelos módulos e não por style.css / main.ts", () => {
    expect(navModulo).toContain('import "./nav-mobile-ux-moderno.css"');
    expect(voltarModulo).toContain('import "./nav-mobile-ux-moderno.css"');
    expect(style).not.toContain("nav-mobile-ux-moderno");
    expect(main).not.toContain("nav-mobile-ux-moderno");
    expect(navModulo).not.toContain('import "./style.css"');
    expect(voltarModulo).not.toContain('import "./style.css"');
  });

  it("barra: alvos ≥44px, safe-area, ativo, 360px, foco, escuro, motion e print", () => {
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/min-width:\s*44px/);
    expect(css).toMatch(/env\(safe-area-inset-bottom/);
    expect(css).toMatch(/env\(safe-area-inset-left/);
    expect(css).toMatch(/env\(safe-area-inset-right/);
    expect(css).toMatch(
      /\.nav-mobile-inferior > a\[aria-current="page"\]\s*\{/,
    );
    expect(css).toMatch(
      /\.nav-mobile-inferior > a\[aria-current="page"\]::before/,
    );
    expect(css).toMatch(
      /a\[aria-current="page"\]\s*\{[^}]*font-weight:\s*700/s,
    );
    expect(css).toMatch(
      /a\[aria-current="page"\]\s*\{[^}]*box-shadow:\s*inset/s,
    );
    expect(css).toMatch(/text-overflow:\s*clip/);
    expect(css).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(css).toMatch(/@media \(max-width: 360px\)/);
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*?font-size:\s*0\.625rem/,
    );
    expect(css).toMatch(/overflow-x:\s*clip/);
    expect(css).toMatch(/scroll-padding-bottom:/);
    expect(css).toMatch(
      /\.nav-mobile-inferior > a:focus-visible,[\s\S]*?outline:\s*2px/,
    );
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.nav-mobile-inferior/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.nav-mobile-inferior[\s\S]*display:\s*none\s*!important/,
    );
  });

  it("voltar-topo: discreto, acima da nav, folga de toast, AA, foco e print", () => {
    expect(css).toMatch(/\.voltar-topo\s*\{/);
    expect(css).toMatch(/\.voltar-topo\s*\{[\s\S]*?min-height:\s*44px/s);
    expect(css).toMatch(/\.voltar-topo\s*\{[\s\S]*?min-width:\s*44px/s);
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*altura-nav-mobile/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*z-index:\s*40/,
    );
    /* Mobile: círculo 36×36, só ↑, canto inferior direito (+ 0.75rem). */
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*\+\s*0\.75rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*right:\s*max\(\s*0\.75rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*width:\s*36px/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*height:\s*36px/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*opacity:\s*0\.82/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*border-radius:\s*50%/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo-texto[\s\S]*display:\s*none/,
    );
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*html body\.em-pagina \.pagina[\s\S]*padding-bottom[\s\S]*36px/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*\.voltar-topo[\s\S]*width:\s*36px/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*html body\.em-pagina \.pagina[\s\S]*padding-bottom[\s\S]*36px/,
    );
    expect(css).toMatch(/\.qc-toast-regiao[\s\S]*padding-inline-end/);
    expect(css).toMatch(/\.voltar-topo:focus-visible/);
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo:focus-visible[\s\S]*opacity:\s*1/,
    );
    expect(css).toMatch(/:root\[data-tema="escuro"\][\s\S]*\.voltar-topo/);
    expect(css).toMatch(
      /@media print[\s\S]*\.voltar-topo[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.voltar-topo/,
    );
  });
});

describe("estado ativo da barra (aria-current)", () => {
  it.each(ABAS)("marca só %s com aria-current=page", (ativa) => {
    const nav = navFalso(ABAS);
    atualizarNavMobileInferior(nav, ativa);
    for (const item of nav.itens) {
      if (item.dataset.navMobile === ativa) {
        expect(item.getAttribute("aria-current")).toBe("page");
      } else {
        expect(item.getAttribute("aria-current")).toBeNull();
      }
    }
  });

  it("mapeia rankings aninhados para a aba ranking", () => {
    expect(paginaNavMobileAtiva("ranking-municipios")).toBe("ranking");
    expect(paginaNavMobileAtiva("ranking-estados")).toBe("ranking");
    const nav = navFalso(ABAS);
    atualizarNavMobileInferior(nav, paginaNavMobileAtiva("ranking-municipios"));
    expect(
      nav.itens
        .find((i) => i.dataset.navMobile === "ranking")!
        .getAttribute("aria-current"),
    ).toBe("page");
  });
});

describe("voltar-topo: rolagem, limiar e reduced-motion", () => {
  it("só aparece após rolagem real além do limiar (e nunca no mapa)", () => {
    expect(deveMostrarVoltarTopo(0, "#/brasil")).toBe(false);
    expect(deveMostrarVoltarTopo(LIMIAR_VOLTAR_TOPO_PX, "#/brasil")).toBe(
      false,
    );
    expect(deveMostrarVoltarTopo(LIMIAR_VOLTAR_TOPO_PX + 1, "#/brasil")).toBe(
      true,
    );
    expect(deveMostrarVoltarTopo(9999, "#/")).toBe(false);
  });

  it("rolarAoTopo usa auto com prefers-reduced-motion e smooth caso contrário", () => {
    const scrollTo = vi.fn();
    rolarAoTopo(scrollTo, true);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    scrollTo.mockClear();
    rolarAoTopo(scrollTo, false);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("markup acessível e ligarVoltarTopo respeita limiar + reduced-motion no clique", () => {
    const html = markupVoltarTopo();
    expect(html).toContain(`aria-label="${ROTULO_VOLTAR_TOPO}"`);
    expect(html).toContain(`class="${CLASSE_VOLTAR_TOPO}"`);
    expect(html).toContain("hidden");

    const ouvintes = new Map<string, Set<EventListener>>();
    const botaoOuvintes = new Set<EventListener>();
    const fill = { style: { transform: "scaleX(0)" } };
    const progresso = {
      hidden: true,
      style: { transform: "" },
      querySelector: (sel: string) =>
        sel === ".progresso-leitura-barra" ? fill : null,
    };
    const botao = {
      hidden: true,
      classList: { contains: (t: string) => t === CLASSE_VOLTAR_TOPO },
      addEventListener: (_t: string, fn: EventListener) => {
        botaoOuvintes.add(fn);
      },
      removeEventListener: (_t: string, fn: EventListener) => {
        botaoOuvintes.delete(fn);
      },
    };
    const estado = {
      hash: "#/brasil",
      scrollY: 0,
      reduzir: true,
      scrollHeight: 3000,
      innerHeight: 800,
    };
    const scrollTo = vi.fn();
    const janela = {
      get scrollY() {
        return estado.scrollY;
      },
      get innerHeight() {
        return estado.innerHeight;
      },
      location: {
        get hash() {
          return estado.hash;
        },
      },
      addEventListener(tipo: string, fn: EventListener) {
        let s = ouvintes.get(tipo);
        if (!s) {
          s = new Set();
          ouvintes.set(tipo, s);
        }
        s.add(fn);
      },
      removeEventListener(tipo: string, fn: EventListener) {
        ouvintes.get(tipo)?.delete(fn);
      },
      requestAnimationFrame: (cb: FrameRequestCallback) => {
        cb(0);
        return 1;
      },
      cancelAnimationFrame: vi.fn(),
      scrollTo,
      matchMedia: (query: string) => ({
        matches: query.includes("prefers-reduced-motion") && estado.reduzir,
      }),
    };
    const doc = {
      body: { appendChild: vi.fn() },
      documentElement: {
        get scrollHeight() {
          return estado.scrollHeight;
        },
      },
      querySelector(sel: string) {
        if (sel === `button.${CLASSE_VOLTAR_TOPO}`) return botao;
        if (sel === `.progresso-leitura`) return progresso;
        return null;
      },
      createElement: vi.fn(),
    };

    vi.stubGlobal("window", {
      matchMedia: janela.matchMedia,
    });
    try {
      ligarVoltarTopo(doc as never, janela as never);
      expect(botao.hidden).toBe(true);

      estado.scrollY = LIMIAR_VOLTAR_TOPO_PX + 10;
      for (const fn of [...(ouvintes.get("scroll") ?? [])]) {
        fn(new Event("scroll"));
      }
      expect(botao.hidden).toBe(false);

      for (const fn of [...botaoOuvintes]) fn(new Event("click"));
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
