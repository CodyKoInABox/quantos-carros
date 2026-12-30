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
import { htmlPerfilComparacaoLugares } from "./comparar-perfil";
import { decodificarDimensoes } from "./dim";
import type { MetaDim, NacionalDim } from "./dim";
import { formatarInteiro } from "./format";
import { pct } from "./municipio-mm";
import { regiaoPorSlug } from "./regiao-estado";

function raizCaptura(): {
  raiz: HTMLElement;
  html: () => string;
  classes: () => string[];
} {
  let html = "";
  const classes = new Set<string>();
  const raiz = {
    get innerHTML() {
      return html;
    },
    set innerHTML(v: string) {
      html = v;
    },
    classList: {
      add(...nomes: string[]) {
        for (const n of nomes) classes.add(n);
      },
      remove(...nomes: string[]) {
        for (const n of nomes) classes.delete(n);
      },
      contains(nome: string) {
        return classes.has(nome);
      },
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };
  return {
    raiz: raiz as unknown as HTMLElement,
    html: () => html,
    classes: () => [...classes],
  };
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

  it("aceita alias ?regioes=; ?itens= tem precedência", () => {
    expect(
      lerRegioesComparar("#/comparar/regioes?regioes=sul,sudeste"),
    ).toEqual(["sul", "sudeste"]);
    expect(
      lerRegioesComparar("#/comparar/regioes?itens=&regioes=norte,nordeste"),
    ).toEqual(["norte", "nordeste"]);
    expect(
      lerRegioesComparar(
        "#/comparar/regioes?itens=sudeste,sul&regioes=norte,nordeste",
      ),
    ).toEqual(["sudeste", "sul"]);
    expect(lerRota("#/comparar/regioes?regioes=sul,sudeste")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "regioes",
      itens: ["sul", "sudeste"],
    });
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
    expect(nomeCsvComparacao("regioes", { mes: "2026-10" })).toBe(
      "quantos-carros-comparacao-regioes-2026-10.csv",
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
      const { raiz, html, classes } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, ["sudeste", "nordeste"]);
      const h = html();
      expect(classes()).toEqual(
        expect.arrayContaining(["cmp-pagina-limpa", "cmp-territorio-moderno"]),
      );
      expect(h).toContain("cmp-lider");
      expect(h).toContain('title="Maior valor"');
      expect(h).toMatch(
        /Total de veículos<\/th><td class="num cmp-lider" title="Maior valor"/,
      );
      expect(h).toContain('<span class="sr-only"> (destaque)</span>');
      expect(h).toContain("cmp-placar");
      expect(h).toContain("cmp-placar-diff");
      expect(h).toContain("Placar da comparação");
      expect(h).toContain(
        "Com 2 regiões, a coluna Diferença mostra o afastamento absoluto e percentual.",
      );
      expect(h).not.toContain("(pt-BR)");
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
      expect(h).toContain('class="cmp-escalonar cmp-ux-escalonar"');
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

describe("Perfil da frota do comparador de regiões", () => {
  const metaDim = json<MetaDim>("dim/meta.json");
  const nac = json<NacionalDim>("dim/nacional.json");
  const dimsDe = (slugs: string[]) =>
    slugs.map((s) =>
      decodificarDimensoes(metaDim, nac.regioes[regiaoPorSlug(s)!.nomeDim]),
    );
  const envolver = (nomes: string[]) => (primeira: string, linhas: string) =>
    '<div class="tabela-rolagem"><table class="tabela cmp-tabela "><thead><tr><th scope="col">' +
    primeira +
    "</th>" +
    nomes.map((n) => '<th scope="col">' + n + "</th>").join("") +
    "</tr></thead><tbody>" +
    linhas +
    "</tbody></table></div>";
  const html3 = () =>
    htmlPerfilComparacaoLugares(
      metaDim,
      ["Sudeste", "Sul", "Nordeste"],
      dimsDe(["sudeste", "sul", "nordeste"]),
      envolver(["Sudeste", "Sul", "Nordeste"]),
      { lugar: "regiao", idade: true },
    );
  const tabelaDe = (html: string, titulo: string) => {
    const ini = html.indexOf('<th scope="col">' + titulo + "</th>");
    expect(ini, titulo).toBeGreaterThanOrEqual(0);
    return html.slice(ini, html.indexOf("</table>", ini));
  };
  const rotulosLinhas = (tabela: string) =>
    [...tabela.matchAll(/<th scope="row">([^<]*)<\/th>/g)].map((m) => m[1]!);
  const DIMS = [
    "Combustível",
    "Cor",
    "Potência",
    "Espécie",
    "Eixos",
    "Restrições",
  ];

  it("mostra as 6 dimensões e a idade com dados reais de Sudeste × Sul × Nordeste", () => {
    const h = html3();
    expect(h).toContain("<h3>Perfil da frota</h3>");
    for (const t of DIMS)
      expect(rotulosLinhas(tabelaDe(h, t)).length, t).toBeGreaterThan(0);
    expect(rotulosLinhas(tabelaDe(h, "Combustível"))).toEqual([
      "Flex (álcool/gasolina)",
      "Gasolina",
      "Diesel",
      "Elétrico / híbrido",
      "Álcool",
    ]);
    expect(rotulosLinhas(tabelaDe(h, "Cor"))).toEqual([
      "1ª cor",
      "2ª cor",
      "3ª cor",
    ]);
    expect(rotulosLinhas(tabelaDe(h, "Idade (ano de fabricação)"))).toEqual([
      "Idade média",
      "Ano mediano de fabricação",
      "Com até 5 anos",
      "Com mais de 20 anos",
    ]);
    const ordemMeta = (dim: string) =>
      metaDim.dimensoes[dim]!.categorias!.map((c) => c.rotulo);
    expect(rotulosLinhas(tabelaDe(h, "Potência"))).toEqual(
      ordemMeta("potencia"),
    );
    expect(rotulosLinhas(tabelaDe(h, "Eixos"))).toEqual(ordemMeta("eixos"));
    // Cabeçalho com as regiões.
    expect(tabelaDe(h, "Potência")).toContain('<th scope="col">Nordeste</th>');
    expect(h).toContain("% da frota da região e quantidade");
    expect(h).toContain("Fonte: SENATRAN.");
  });

  it("Restrições: exclui Sem restrição, limita a 8 e usa a frota total como base", () => {
    const h = html3();
    const t = tabelaDe(h, "Restrições");
    const rotulos = rotulosLinhas(t);
    expect(rotulos).not.toContain("Sem restrição");
    expect(rotulos.length).toBeLessThanOrEqual(8);
    expect(rotulos[0]).toBe("Alienação fiduciária");
    // Sudeste: 13.275.216 com alienação fiduciária / 62.508.915 veículos.
    const linha = t.slice(t.indexOf("Alienação fiduciária"));
    const se = linha.slice(0, linha.indexOf("</tr>")).split("<td")[1]!;
    expect(se).toContain(pct((13275216 / 62508915) * 100, 100));
    expect(se).toContain(formatarInteiro(13275216));
    expect(h).toContain(
      'Um veículo pode ter mais de uma restrição. As porcentagens usam a frota de cada região como base; "Sem restrição" não é mostrada.',
    );
  });

  it("destaca a maior participação em cada linha", () => {
    const h = html3();
    for (const nome of [
      ...DIMS.filter((d) => d !== "Cor"),
      "Idade (ano de fabricação)",
    ]) {
      const t = tabelaDe(h, nome);
      expect(t, nome).toContain("cmp-lider");
      for (const linha of t.split("<tr>").slice(2)) {
        const lids = linha.match(/cmp-lider/g)?.length ?? 0;
        expect(lids, nome).toBeLessThanOrEqual(1);
      }
    }
  });

  it("mostra – para região sem dados de perfil", () => {
    const nomes = ["Sudeste", "Sul"];
    const h = htmlPerfilComparacaoLugares(
      metaDim,
      nomes,
      [...dimsDe(["sudeste"]), null],
      envolver(nomes),
      { lugar: "regiao", idade: true },
    );
    for (const nome of [
      "Combustível",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
      "Idade (ano de fabricação)",
    ]) {
      const t = tabelaDe(h, nome);
      expect(t, nome).toMatch(/data-rotulo="Sul">–<\/td>/);
      expect(t, nome).not.toContain("cmp-lider");
    }
    const todos = htmlPerfilComparacaoLugares(
      metaDim,
      nomes,
      [null, null],
      envolver(nomes),
      { lugar: "regiao", idade: true },
    );
    expect(todos).toContain("<h3>Perfil da frota</h3>");
    for (const nome of ["Potência", "Espécie", "Eixos", "Restrições"])
      expect(rotulosLinhas(tabelaDe(todos, nome)), nome).toEqual([]);
  });

  it("inclui o bloco cmp-reg-perfil na página com 2 ou mais regiões", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, ["sudeste", "sul"]);
      expect(html()).toContain(
        '<div class="cmp-reg-perfil" aria-busy="true"><section class="secao"><h3>Perfil da frota</h3>',
      );
      const um = raizCaptura();
      renderizarComparadorRegioes(um.raiz, dados, ["sudeste"]);
      expect(um.html()).not.toContain("cmp-reg-perfil");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("divulgação progressiva do topo (regiões)", () => {
  it("com comparação ativa: details fechado e Comparando antes das ações", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, ["sudeste", "nordeste"]);
      const h = html();
      expect(h).toContain("Comparando:");
      expect(h).toContain("data-cmp-topo-mais");
      expect(h).not.toMatch(/<details class="cmp-topo-mais[^"]*"[^>]*\sopen/);
      expect(h).not.toContain("cmp-voltar-acoes");
      expect(h).toContain("data-cmp-csv");
      expect(h).toContain("Outras comparações");
      expect(h.indexOf("Comparando:")).toBeLessThan(
        h.indexOf("data-cmp-topo-mais"),
      );
      expect(h.indexOf("data-cmp-topo-mais")).toBeLessThan(
        h.indexOf("cmp-placar"),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("estado vazio: sugestões rápidas abertas fora do details", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorRegioes(raiz, dados, []);
      const h = html();
      expect(h).toContain("Comparações populares");
      expect(h).toContain("cmp-sugestoes-vazias");
      expect(h).toContain("data-cmp-topo-mais");
      expect(h).not.toMatch(/<details class="cmp-topo-mais[^"]*"[^>]*\sopen/);
      expect(h.indexOf("Comparações populares")).toBeGreaterThan(
        h.indexOf("cmp-topo-mais-corpo"),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("CSS dedicado Comparar regiões (territórios moderno)", () => {
  const ler = (arquivo: string) =>
    readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");
  const css = ler("comparar-territorios-moderno.css");
  const dsg = ler("duelo-sugestoes-moderno.css");
  const modulo = ler("comparar-regioes.ts");
  const pagina = ler("pagina-comparar-regioes.ts");

  it("módulo importa o CSS e a página marca o escopo moderno", () => {
    expect(modulo).toContain('import "./comparar-territorios-moderno.css"');
    expect(modulo).toContain('import "./comparar-fluxo-ux-moderno.css"');
    expect(modulo).toContain('import "./duelo-sugestoes-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(modulo).toContain("marcarCompararTerritorioModerno");
    expect(modulo).toContain("dsg-territorio");
    expect(modulo).toContain("CLASSE_CMP_FLUXO_UX");
    expect(pagina).toContain("marcarCompararTerritorioModerno(container)");
    expect(pagina).not.toContain('import "./style.css"');
  });

  it("CSS cobre placar, tabular-nums, escuro, 360px, motion e print", () => {
    expect(css).toContain(".cmp-pagina-limpa.cmp-territorio-moderno");
    expect(css).toContain(".cmp-placar");
    expect(css).toContain(".cmp-placar-lider");
    expect(css).toContain(".cmp-est-resumo");
    expect(css).toContain(".cmp-reg-resumo");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("-webkit-print-color-adjust: exact");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-seletor[\s\S]*display:\s*none/,
    );
  });

  it("duelo-sugestoes-moderno.css cobre território dsg, chips e tabular-nums", () => {
    expect(dsg).toContain(".dsg-territorio");
    expect(dsg).toContain(".cmp-sugestoes-vazias");
    expect(dsg).toContain("tabular-nums");
    expect(dsg).toContain("min-height: 44px");
    expect(dsg).toContain("@media (max-width: 360px)");
    expect(dsg).toContain("@media print");
  });
});
