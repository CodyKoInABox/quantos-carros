import { describe, expect, it, vi } from "vitest";
import { atualizarNavTopo, paginaNavAtiva } from "./nav-topo";

describe("paginaNavAtiva", () => {
  it("mapeia as páginas do cabeçalho", () => {
    expect(paginaNavAtiva("mapa")).toBe("mapa");
    expect(paginaNavAtiva("brasil")).toBe("brasil");
    expect(paginaNavAtiva("ranking")).toBe("ranking");
    expect(paginaNavAtiva("ranking-municipios")).toBe("ranking");
    expect(paginaNavAtiva("ranking-estados")).toBe("ranking");
    expect(paginaNavAtiva("exclusivos")).toBe("exclusivos");
    expect(paginaNavAtiva("comparar")).toBe("comparar");
    expect(paginaNavAtiva("pesquisa")).toBe("pesquisa");
    expect(paginaNavAtiva("favoritos")).toBe("favoritos");
    expect(paginaNavAtiva("sobre")).toBe("sobre");
  });

  it("não marca o nav em páginas internas", () => {
    expect(paginaNavAtiva("municipio")).toBeNull();
    expect(paginaNavAtiva("marca")).toBeNull();
    expect(paginaNavAtiva("modelo")).toBeNull();
    expect(paginaNavAtiva("estado")).toBeNull();
    expect(paginaNavAtiva("regiao")).toBeNull();
    expect(paginaNavAtiva("destaques")).toBeNull();
  });
});

describe("atualizarNavTopo", () => {
  function navFalso(chaves: string[]) {
    const links = chaves.map((chave) => {
      const attrs = new Map<string, string>();
      const scrollCalls: ScrollIntoViewOptions[] = [];
      return {
        dataset: { nav: chave },
        attrs,
        scrollCalls,
        setAttribute: (n: string, v: string) => void attrs.set(n, v),
        removeAttribute: (n: string) => void attrs.delete(n),
        getAttribute: (n: string) => attrs.get(n) ?? null,
        hasAttribute: (n: string) => attrs.has(n),
        scrollIntoView: (opcoes?: ScrollIntoViewOptions) => {
          if (opcoes) scrollCalls.push(opcoes);
        },
      };
    });
    return {
      links,
      querySelectorAll: () => links,
    };
  }

  it("define aria-current=page só no link ativo", () => {
    const nav = navFalso([
      "mapa",
      "brasil",
      "ranking",
      "exclusivos",
      "comparar",
      "pesquisa",
      "favoritos",
      "sobre",
    ]);
    atualizarNavTopo(nav, "brasil");
    expect(
      nav.links.map((a) => [a.dataset.nav, a.getAttribute("aria-current")]),
    ).toEqual([
      ["mapa", null],
      ["brasil", "page"],
      ["ranking", null],
      ["exclusivos", null],
      ["comparar", null],
      ["pesquisa", null],
      ["favoritos", null],
      ["sobre", null],
    ]);
  });

  it("remove aria-current quando nenhuma página do nav está ativa", () => {
    const nav = navFalso([
      "mapa",
      "brasil",
      "ranking",
      "exclusivos",
      "comparar",
      "pesquisa",
      "favoritos",
      "sobre",
    ]);
    atualizarNavTopo(nav, "ranking");
    atualizarNavTopo(nav, null);
    for (const a of nav.links) {
      expect(a.hasAttribute("aria-current")).toBe(false);
    }
  });

  it("troca o link marcado ao mudar de rota", () => {
    const nav = navFalso([
      "mapa",
      "brasil",
      "ranking",
      "exclusivos",
      "comparar",
      "favoritos",
      "sobre",
    ]);
    atualizarNavTopo(nav, "mapa");
    atualizarNavTopo(nav, "comparar");
    expect(nav.links[0]!.getAttribute("aria-current")).toBeNull();
    expect(nav.links[4]!.getAttribute("aria-current")).toBe("page");
  });

  it("marca Favoritos com aria-current=page", () => {
    const nav = navFalso(["mapa", "pesquisa", "favoritos", "sobre"]);
    atualizarNavTopo(nav, "favoritos");
    expect(nav.links[2]!.getAttribute("aria-current")).toBe("page");
  });

  it("centraliza o link ativo na faixa do nav (overflow-x no mobile)", () => {
    const nav = navFalso([
      "mapa",
      "brasil",
      "comparar",
      "pesquisa",
      "favoritos",
      "sobre",
    ]);
    atualizarNavTopo(nav, "favoritos");
    expect(nav.links[4]!.scrollCalls).toEqual([
      { inline: "center", block: "nearest", behavior: "smooth" },
    ]);
    expect(nav.links[0]!.scrollCalls).toEqual([]);
  });

  it("respeita prefers-reduced-motion na rolagem do link ativo", () => {
    vi.stubGlobal("window", {
      matchMedia: (query: string) => ({
        matches: query.includes("prefers-reduced-motion: reduce"),
      }),
    });
    try {
      const nav = navFalso(["mapa", "favoritos", "sobre"]);
      atualizarNavTopo(nav, "favoritos");
      expect(nav.links[1]!.scrollCalls).toEqual([
        { inline: "center", block: "nearest", behavior: "auto" },
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
