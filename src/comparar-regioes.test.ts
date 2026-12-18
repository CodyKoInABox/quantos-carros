import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { lerRota } from "./rotas";
import {
  abaComparar,
  adicionarItem,
  hashCompararRegioes,
  hashCompararRegioesAtualizarItens,
  inverterOrdem,
  lerRegioesComparar,
  moverItem,
  removerItem,
} from "./comparar-mm-rotas";
import {
  crescimentoSerie,
  distribuicaoTiposRegioes,
  indiceBase100,
  resolverRegioes,
  resumoRegiao,
} from "./comparar-regioes";
import { csvCompararRegioes, nomeCsvComparacao } from "./csv-paginas";
import { renderizarComparadorRegioes } from "./pagina-comparar-regioes";
import type { Dados } from "./dados";

function raizCaptura(): { raiz: HTMLElement; html: () => string } {
  let html = "";
  const raiz = {
    get innerHTML() {
      return html;
    },
    set innerHTML(v: string) {
      html = v;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };
  return { raiz: raiz as unknown as HTMLElement, html: () => html };
}

const json = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = json<{
  mes_referencia: string;
  ufs: Record<string, string>;
  populacao: { ano: number };
  tipos: { coluna: string; rotulo: string }[];
}>("meta.json");

const dados = {
  municipios: json("municipios.json"),
  frota: json("frota/" + meta.mes_referencia + ".json"),
  meta,
} as unknown as Dados;

describe("rotas do comparador de regiões", () => {
  it("reconhece a aba regiões", () => {
    expect(abaComparar("#/comparar/regioes")).toBe("regioes");
    expect(abaComparar("#/comparar/regioes/")).toBe("regioes");
    expect(abaComparar("#/comparar/regioes?itens=sudeste,nordeste")).toBe(
      "regioes",
    );
    expect(lerRota("#/comparar/regioes?itens=sudeste,nordeste,sul")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "regioes",
      itens: ["sudeste", "nordeste", "sul"],
    });
    expect(lerRota("#/comparar/regioes")).toMatchObject({
      aba: "regioes",
      itens: [],
    });
  });

  it("normaliza slugs, remove repetidos/inválidos e limita a 5", () => {
    expect(
      lerRegioesComparar(
        "#/comparar/regioes?itens=Sudeste,sudeste,nordeste,sul,norte,xx,,<x>,1,centro-oeste",
      ),
    ).toEqual(["sudeste", "nordeste", "sul", "norte", "centro-oeste"]);
    expect(
      lerRegioesComparar("#/comparar/regioes?itens=centro-oeste%2Cnorte%2Csul"),
    ).toEqual(["centro-oeste", "norte", "sul"]);
    expect(
      lerRegioesComparar(
        "#/comparar/regioes?itens=sudeste,xyz,nordeste",
        (s) => s === "sudeste" || s === "nordeste",
      ),
    ).toEqual(["sudeste", "nordeste"]);
    expect(lerRegioesComparar("#/comparar/estados?itens=sudeste")).toEqual([]);
  });

  it("escreve a URL e mexe na lista", () => {
    expect(hashCompararRegioes([])).toBe("#/comparar/regioes");
    expect(hashCompararRegioes(["Sudeste", "sudeste", "nordeste"])).toBe(
      "#/comparar/regioes?itens=sudeste,nordeste",
    );
    expect(
      hashCompararRegioes([
        "sudeste",
        "nordeste",
        "sul",
        "norte",
        "centro-oeste",
      ]),
    ).toBe("#/comparar/regioes?itens=sudeste,nordeste,sul,norte,centro-oeste");
    expect(adicionarItem(["sudeste", "nordeste"], "sul")).toEqual([
      "sudeste",
      "nordeste",
      "sul",
    ]);
    expect(adicionarItem(["sudeste", "nordeste", "sul"], "norte")).toEqual([
      "sudeste",
      "nordeste",
      "sul",
    ]);
    expect(adicionarItem(["sudeste", "nordeste", "sul"], "norte", 5)).toEqual([
      "sudeste",
      "nordeste",
      "sul",
      "norte",
    ]);
    expect(
      adicionarItem(
        ["sudeste", "nordeste", "sul", "norte", "centro-oeste"],
        "xx",
        5,
      ),
    ).toEqual(["sudeste", "nordeste", "sul", "norte", "centro-oeste"]);
    expect(removerItem(["sudeste", "nordeste"], "sudeste")).toEqual([
      "nordeste",
    ]);
    expect(moverItem(["sudeste", "nordeste", "sul"], 2, -1)).toEqual([
      "sudeste",
      "sul",
      "nordeste",
    ]);
  });

  it("inverte a ordem das regiões e preserva query params", () => {
    expect(inverterOrdem(["sudeste", "nordeste"])).toEqual([
      "nordeste",
      "sudeste",
    ]);
    expect(inverterOrdem(["sudeste", "nordeste", "sul"])).toEqual([
      "sul",
      "nordeste",
      "sudeste",
    ]);
    expect(inverterOrdem(["sudeste"])).toEqual(["sudeste"]);
    expect(inverterOrdem([])).toEqual([]);

    expect(
      hashCompararRegioesAtualizarItens(
        "#/comparar/regioes?itens=sudeste,nordeste",
        inverterOrdem(["sudeste", "nordeste"]),
      ),
    ).toBe("#/comparar/regioes?itens=nordeste,sudeste");

    expect(
      hashCompararRegioesAtualizarItens(
        "#/comparar/regioes?itens=sudeste,nordeste,sul&foo=1&bar=x",
        inverterOrdem(["sudeste", "nordeste", "sul"]),
      ),
    ).toBe("#/comparar/regioes?itens=sul,nordeste,sudeste&foo=1&bar=x");

    expect(
      hashCompararRegioesAtualizarItens(
        "#/comparar/regioes?foo=1",
        inverterOrdem([]),
      ),
    ).toBe("#/comparar/regioes?foo=1");
    expect(
      hashCompararRegioesAtualizarItens(
        "#/comparar/regioes?itens=sudeste&foo=1",
        inverterOrdem(["sudeste"]),
      ),
    ).toBe("#/comparar/regioes?itens=sudeste&foo=1");
  });
});

describe("agregação do comparador de regiões", () => {
  it("resume região com estados, municípios, taxas e participação", () => {
    const r = resumoRegiao(dados, "sudeste");
    expect(r).not.toBeNull();
    expect(r!.slug).toBe("sudeste");
    expect(r!.nome).toBe("Sudeste");
    expect(r!.estados).toBe(4);
    expect(r!.municipios).toBeGreaterThan(1600);
    expect(r!.populacao).toBeGreaterThan(80_000_000);
    expect(r!.total).toBeGreaterThan(40_000_000);
    expect(r!.porMil).toBeGreaterThan(0);
    expect(r!.automoveisPorMil).toBeGreaterThan(0);
    expect(r!.motosPorMil).toBeGreaterThan(0);
    expect(r!.participacaoBr).toBeGreaterThan(40);
    expect(r!.crescimento).toBeNull();
  });

  it("aplica crescimento quando a série histórica é passada", () => {
    const serie = [100, 110, 150];
    const r = resumoRegiao(dados, "sul", serie);
    expect(r!.crescimento).toBeCloseTo(50, 5);
  });

  it("ignora slugs desconhecidos ao resolver", () => {
    expect(
      resolverRegioes(dados, ["sudeste", "xyz", "Nordeste"]).map((r) => r.slug),
    ).toEqual(["sudeste", "nordeste"]);
  });

  it("distribui tipos lado a lado", () => {
    const linhas = distribuicaoTiposRegioes(dados, ["sudeste", "nordeste"]);
    expect(linhas.length).toBeGreaterThan(3);
    expect(linhas[0]!.valores).toHaveLength(2);
    expect(linhas.every((l) => l.coluna !== "TOTAL")).toBe(true);
    const autos = linhas.find((l) => l.coluna === "AUTOMOVEL");
    expect(autos).toBeDefined();
    expect(autos!.valores[0]!.qtd).toBeGreaterThan(autos!.valores[1]!.qtd);
  });

  it("índice base 100 e crescimento detalhado", () => {
    expect(indiceBase100([50, 75, 100])).toEqual([100, 150, 200]);
    expect(indiceBase100([null, 50, 100])).toEqual([null, 100, 200]);
    expect(crescimentoSerie([100, 120, 150])).toEqual({
      de: 0,
      inicio: 100,
      fim: 150,
      pct: 50,
    });
    expect(crescimentoSerie([null, null])).toBeNull();
  });
});

describe("CSV do comparador de regiões", () => {
  it("monta CSV com BOM, ; e crescimento", () => {
    const cresc = new Map<string, number | null>([
      ["sudeste", 40.5],
      ["nordeste", 30],
    ]);
    const csv = csvCompararRegioes(
      dados,
      ["sudeste", "nordeste", "xyz"],
      cresc,
    );
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const linhas = csv
      .replace(/^\uFEFF/, "")
      .trimEnd()
      .split(/\r?\n/);
    expect(linhas[0]).toBe("Indicador;Sudeste;Nordeste");
    expect(linhas).toContain("Slug;sudeste;nordeste");
    expect(linhas).toContain("Estados (UFs);4;9");
    expect(linhas.some((l) => l.startsWith("Total de veículos;"))).toBe(true);
    expect(linhas.some((l) => l.startsWith("% da frota do Brasil;"))).toBe(
      true,
    );
    expect(linhas).toContain("Crescimento 2013 → 2026 (%);40,5;30,0");
    expect(linhas.some((l) => l.startsWith("Automóvel (quantidade);"))).toBe(
      true,
    );
    for (const linha of linhas)
      expect((linha.match(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/g) ?? []).length).toBe(
        2,
      );
    expect(nomeCsvComparacao("regioes")).toBe(
      "quantos-carros-comparacao-regioes.csv",
    );
  });
});

describe("destaque do líder no HTML", () => {
  it("marca cmp-lider e title no resumo de regiões", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, ["sudeste", "nordeste"]);
      const h = html();
      expect(h).toContain("cmp-lider");
      expect(h).toContain('title="Maior valor"');
      expect(h).toMatch(
        /Total de veículos<\/th><td class="num cmp-lider" title="Maior valor"/,
      );
      expect(h).toContain('<span class="sr-only"> (destaque)</span>');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("exibe atalho Comparar estados líderes com 2 regiões", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, ["sudeste", "sul"]);
      const h = html();
      expect(h).toContain('class="cmp-escalonar"');
      expect(h).toContain("Comparar estados líderes (SP × PR)");
      expect(h).toContain('href="#/comparar/estados?itens=SP,PR"');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("exibe atalho Comparar estados líderes com 3 regiões", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, ["sudeste", "nordeste", "sul"]);
      const h = html();
      expect(h).toContain("Comparar estados líderes (SP × BA × PR)");
      expect(h).toContain('href="#/comparar/estados?itens=SP,BA,PR"');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("omite o atalho de estados líderes com menos de 2 regiões", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, ["sudeste"]);
      const h = html();
      expect(h).not.toContain("cmp-escalonar");
      expect(h).not.toContain("Comparar estados líderes");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
