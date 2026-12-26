import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { lerRota } from "./rotas";
import {
  abaComparar,
  adicionarItem,
  hashCompararEstados,
  hashCompararEstadosAtualizarItens,
  inverterOrdem,
  lerEstadosComparar,
  moverItem,
  removerItem,
} from "./comparar-mm-rotas";
import {
  crescimentoSerie,
  distribuicaoTiposEstados,
  indiceBase100,
  regiaoComumUfs,
  resolverEstados,
  resumoEstado,
} from "./comparar-estados";
import { csvCompararEstados, nomeCsvComparacao } from "./csv-paginas";
import { renderizarComparadorEstados } from "./pagina-comparar-estados";
import type { Dados } from "./dados";
import { htmlPerfilComparacaoLugares } from "./comparar-perfil";
import { decodificarDimensoes } from "./dim";
import type { MetaDim, NacionalDim } from "./dim";
import { formatarInteiro } from "./format";
import { pct } from "./municipio-mm";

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

describe("rotas do comparador de estados", () => {
  it("reconhece a aba estados", () => {
    expect(abaComparar("#/comparar/estados")).toBe("estados");
    expect(abaComparar("#/comparar/estados/")).toBe("estados");
    expect(abaComparar("#/comparar/estados?itens=SP,RJ")).toBe("estados");
    expect(lerRota("#/comparar/estados?itens=SP,RJ,MG")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "estados",
      itens: ["SP", "RJ", "MG"],
    });
    expect(lerRota("#/comparar/estados")).toMatchObject({
      aba: "estados",
      itens: [],
    });
  });

  it("normaliza UFs, remove repetidos/inválidos e limita a 3", () => {
    expect(
      lerEstadosComparar("#/comparar/estados?itens=sp,SP,rj,mg,pr,xx,,<x>,1"),
    ).toEqual(["SP", "RJ", "MG"]);
    expect(lerEstadosComparar("#/comparar/estados?itens=sc%2Cpr%2Crs")).toEqual(
      ["SC", "PR", "RS"],
    );
    expect(
      lerEstadosComparar(
        "#/comparar/estados?itens=SP,ZZ,RJ",
        (u) => u === "SP" || u === "RJ",
      ),
    ).toEqual(["SP", "RJ"]);
    expect(lerEstadosComparar("#/comparar/marcas?itens=SP")).toEqual([]);
  });

  it("aceita aliases ?ufs= e ?estados=; ?itens= tem precedência", () => {
    expect(lerEstadosComparar("#/comparar/estados?ufs=SP,RJ")).toEqual([
      "SP",
      "RJ",
    ]);
    expect(lerEstadosComparar("#/comparar/estados?estados=sp,rj")).toEqual([
      "SP",
      "RJ",
    ]);
    expect(lerEstadosComparar("#/comparar/estados?itens=&ufs=MG,PR")).toEqual([
      "MG",
      "PR",
    ]);
    expect(
      lerEstadosComparar("#/comparar/estados?itens=SP,RJ&ufs=MG,PR"),
    ).toEqual(["SP", "RJ"]);
    expect(
      lerEstadosComparar("#/comparar/estados?ufs=SP,RJ&estados=MG,PR"),
    ).toEqual(["SP", "RJ"]);
    expect(lerRota("#/comparar/estados?ufs=SP,RJ")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "estados",
      itens: ["SP", "RJ"],
    });
  });

  it("escreve a URL e mexe na lista", () => {
    expect(hashCompararEstados([])).toBe("#/comparar/estados");
    expect(hashCompararEstados(["sp", "sp", "rj"])).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
    expect(hashCompararEstados(["SC", "PR", "RS", "BA"])).toBe(
      "#/comparar/estados?itens=SC,PR,RS",
    );
    expect(adicionarItem(["SP", "RJ"], "MG")).toEqual(["SP", "RJ", "MG"]);
    expect(adicionarItem(["SP", "RJ", "MG"], "BA")).toEqual(["SP", "RJ", "MG"]);
    expect(removerItem(["SP", "RJ"], "SP")).toEqual(["RJ"]);
    expect(moverItem(["SP", "RJ", "MG"], 2, -1)).toEqual(["SP", "MG", "RJ"]);
  });

  it("inverte a ordem dos estados e preserva query params", () => {
    expect(inverterOrdem(["SP", "RJ"])).toEqual(["RJ", "SP"]);
    expect(inverterOrdem(["SP", "RJ", "MG"])).toEqual(["MG", "RJ", "SP"]);
    expect(inverterOrdem(["SP"])).toEqual(["SP"]);
    expect(inverterOrdem([])).toEqual([]);

    expect(
      hashCompararEstadosAtualizarItens(
        "#/comparar/estados?itens=SP,RJ",
        inverterOrdem(["SP", "RJ"]),
      ),
    ).toBe("#/comparar/estados?itens=RJ,SP");

    expect(
      hashCompararEstadosAtualizarItens(
        "#/comparar/estados?itens=SP,RJ,MG&foo=1&bar=x",
        inverterOrdem(["SP", "RJ", "MG"]),
      ),
    ).toBe("#/comparar/estados?itens=MG,RJ,SP&foo=1&bar=x");

    expect(
      hashCompararEstadosAtualizarItens(
        "#/comparar/estados?foo=1",
        inverterOrdem([]),
      ),
    ).toBe("#/comparar/estados?foo=1");
    expect(
      hashCompararEstadosAtualizarItens(
        "#/comparar/estados?itens=SP&foo=1",
        inverterOrdem(["SP"]),
      ),
    ).toBe("#/comparar/estados?itens=SP&foo=1");
  });
});

describe("agregação do comparador de estados", () => {
  it("resume estado com região, municípios e taxas", () => {
    const r = resumoEstado(dados, "sp");
    expect(r).not.toBeNull();
    expect(r!.uf).toBe("SP");
    expect(r!.nome).toBe("São Paulo");
    expect(r!.regiao).toBe("Sudeste");
    expect(r!.municipios).toBeGreaterThan(600);
    expect(r!.populacao).toBeGreaterThan(40_000_000);
    expect(r!.total).toBeGreaterThan(20_000_000);
    expect(r!.porMil).toBeGreaterThan(0);
    expect(r!.automoveisPorMil).toBeGreaterThan(0);
    expect(r!.motosPorMil).toBeGreaterThan(0);
    expect(r!.crescimento).toBeNull();
  });

  it("aplica crescimento quando a série histórica é passada", () => {
    const serie = [100, 110, 150];
    const r = resumoEstado(dados, "SP", serie);
    expect(r!.crescimento).toBeCloseTo(50, 5);
  });

  it("ignora UFs desconhecidas ao resolver", () => {
    expect(resolverEstados(dados, ["SP", "ZZ", "rj"]).map((r) => r.uf)).toEqual(
      ["SP", "RJ"],
    );
  });

  it("distribui tipos lado a lado", () => {
    const linhas = distribuicaoTiposEstados(dados, ["SP", "RJ"]);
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

describe("CSV do comparador de estados", () => {
  it("monta CSV com BOM, ; e crescimento", () => {
    const cresc = new Map<string, number | null>([
      ["SP", 40.5],
      ["RJ", 30],
    ]);
    const csv = csvCompararEstados(dados, ["SP", "RJ", "ZZ"], cresc);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const linhas = csv
      .replace(/^\uFEFF/, "")
      .trimEnd()
      .split(/\r?\n/);
    expect(linhas[0]).toBe("Indicador;São Paulo (SP);Rio de Janeiro (RJ)");
    expect(linhas).toContain("UF;SP;RJ");
    expect(linhas).toContain("Região;Sudeste;Sudeste");
    expect(linhas.some((l) => l.startsWith("Total de veículos;"))).toBe(true);
    expect(linhas).toContain("Crescimento 2013 → 2026 (%);40,5;30,0");
    expect(linhas.some((l) => l.startsWith("Automóvel (quantidade);"))).toBe(
      true,
    );
    for (const linha of linhas)
      expect((linha.match(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/g) ?? []).length).toBe(
        2,
      );
    expect(nomeCsvComparacao("estados")).toBe(
      "quantos-carros-comparacao-estados.csv",
    );
    expect(nomeCsvComparacao("estados", { mes: "2026-10" })).toBe(
      "quantos-carros-comparacao-estados-2026-10.csv",
    );
  });
});

describe("regiaoComumUfs", () => {
  it("retorna o slug quando todas as UFs são da mesma região", () => {
    expect(regiaoComumUfs(["PR", "SC", "RS"])).toBe("sul");
    expect(regiaoComumUfs(["sp", "RJ"])).toBe("sudeste");
    expect(regiaoComumUfs(["CE"])).toBe("nordeste");
  });

  it("retorna undefined se regiões diferem ou a lista está vazia", () => {
    expect(regiaoComumUfs(["SP", "PR"])).toBeUndefined();
    expect(regiaoComumUfs([])).toBeUndefined();
  });
});

describe("destaque do líder no HTML", () => {
  it("marca cmp-lider e title no resumo de estados", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html, classes } = raizCaptura();
      renderizarComparadorEstados(raiz, dados, ["SP", "RJ"]);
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
      // SP e RJ são da mesma região — sem atalho de regiões, mas com capitais.
      expect(h).not.toContain("Comparar as regiões");
      expect(h).toContain('class="cmp-escalonar cmp-ux-escalonar"');
      expect(h).toContain("Comparar as capitais (São Paulo × Rio de Janeiro)");
      expect(h).toContain('href="#/comparar?cidades=3550308,3304557"');
      expect(h).toContain("cmp-placar");
      expect(h).toContain("cmp-placar-diff");
      expect(h).toContain("Placar da comparação");
      expect(h).toContain(
        "Com 2 estados, a coluna Diferença mostra o afastamento absoluto e percentual.",
      );
      expect(h).not.toContain("(pt-BR)");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("exibe atalho para regiões quando os estados são de regiões distintas", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorEstados(raiz, dados, ["SP", "PR"]);
      const h = html();
      expect(h).toContain('class="cmp-escalonar cmp-ux-escalonar"');
      expect(h).toContain("Comparar as regiões (Sudeste × Sul)");
      expect(h).toContain('href="#/comparar/regioes?itens=sudeste,sul"');
      expect(h).toContain("Comparar as capitais (São Paulo × Curitiba)");
      expect(h).toContain('href="#/comparar?cidades=3550308,4106902"');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("exibe atalho de capitais com 3 estados", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorEstados(raiz, dados, ["SP", "RJ", "MG"]);
      const h = html();
      expect(h).toContain(
        "Comparar as capitais (São Paulo × Rio de Janeiro × Belo Horizonte)",
      );
      expect(h).toContain('href="#/comparar?cidades=3550308,3304557,3106200"');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("Perfil da frota do comparador de estados", () => {
  const metaDim = json<MetaDim>("dim/meta.json");
  const nac = json<NacionalDim>("dim/nacional.json");
  const dimsDe = (ufs: string[]) =>
    ufs.map((uf) => decodificarDimensoes(metaDim, nac.ufs[uf]));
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
      ["São Paulo", "Rio de Janeiro", "Minas Gerais"],
      dimsDe(["SP", "RJ", "MG"]),
      envolver(["São Paulo", "Rio de Janeiro", "Minas Gerais"]),
      { lugar: "estado", idade: true },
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

  it("mostra as 6 dimensões e a idade com dados reais de SP × RJ × MG", () => {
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
    // Cabeçalho com os estados.
    expect(tabelaDe(h, "Potência")).toContain(
      '<th scope="col">Rio de Janeiro</th>',
    );
    expect(h).toContain("% da frota do estado e quantidade");
    expect(h).toContain("Fonte: SENATRAN.");
  });

  it("Restrições: exclui Sem restrição, limita a 8 e usa a frota total como base", () => {
    const h = html3();
    const t = tabelaDe(h, "Restrições");
    const rotulos = rotulosLinhas(t);
    expect(rotulos).not.toContain("Sem restrição");
    expect(rotulos.length).toBeLessThanOrEqual(8);
    expect(rotulos[0]).toBe("Alienação fiduciária");
    // São Paulo: 6.765.496 com alienação fiduciária / 36.238.056 veículos.
    const linha = t.slice(t.indexOf("Alienação fiduciária"));
    const sp = linha.slice(0, linha.indexOf("</tr>")).split("<td")[1]!;
    expect(sp).toContain(pct((6765496 / 36238056) * 100, 100));
    expect(sp).toContain(formatarInteiro(6765496));
    expect(h).toContain(
      'Um veículo pode ter mais de uma restrição. As porcentagens usam a frota de cada estado como base; "Sem restrição" não é mostrada.',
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

  it("mostra – para estado sem dados de perfil", () => {
    const nomes = ["São Paulo", "Rio de Janeiro"];
    const h = htmlPerfilComparacaoLugares(
      metaDim,
      nomes,
      [...dimsDe(["SP"]), null],
      envolver(nomes),
      { lugar: "estado", idade: true },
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
      expect(t, nome).toMatch(/data-rotulo="Rio de Janeiro">–<\/td>/);
      expect(t, nome).not.toContain("cmp-lider");
    }
    const todos = htmlPerfilComparacaoLugares(
      metaDim,
      nomes,
      [null, null],
      envolver(nomes),
      { lugar: "estado", idade: true },
    );
    expect(todos).toContain("<h3>Perfil da frota</h3>");
    for (const nome of ["Potência", "Espécie", "Eixos", "Restrições"])
      expect(rotulosLinhas(tabelaDe(todos, nome)), nome).toEqual([]);
  });

  it("inclui o bloco cmp-est-perfil na página com 2 ou mais estados", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorEstados(raiz, dados, ["SP", "RJ"]);
      expect(html()).toContain(
        '<div class="cmp-est-perfil" aria-busy="true"><section class="secao"><h3>Perfil da frota</h3>',
      );
      const um = raizCaptura();
      renderizarComparadorEstados(um.raiz, dados, ["SP"]);
      expect(um.html()).not.toContain("cmp-est-perfil");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("divulgação progressiva do topo (estados)", () => {
  it("com comparação ativa: details fechado e Comparando antes das ações", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparadorEstados(raiz, dados, ["SP", "RJ"]);
      const h = html();
      expect(h).toContain("Comparando:");
      expect(h).toContain("data-cmp-topo-mais");
      expect(h).toContain("cmp-topo-mais");
      expect(h).not.toMatch(/<details class="cmp-topo-mais[^"]*"[^>]*\sopen/);
      expect(h).not.toContain("cmp-voltar-acoes");
      expect(h).toContain("data-cmp-csv");
      expect(h).toContain("Outras comparações");
      const idxTitulo = h.indexOf("Comparando:");
      const idxMais = h.indexOf("data-cmp-topo-mais");
      const idxPlacar = h.indexOf("cmp-placar");
      expect(idxTitulo).toBeGreaterThan(-1);
      expect(idxMais).toBeGreaterThan(idxTitulo);
      expect(idxPlacar).toBeGreaterThan(idxMais);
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
      renderizarComparadorEstados(raiz, dados, []);
      const h = html();
      expect(h).toContain("Comparações populares");
      expect(h).toContain("cmp-sugestoes-vazias");
      expect(h).toContain("data-cmp-topo-mais");
      expect(h).not.toMatch(/<details class="cmp-topo-mais[^"]*"[^>]*\sopen/);
      // Chips populares ficam fora do corpo do details (fáceis de clicar).
      const idxSugestoes = h.indexOf("Comparações populares");
      const idxCorpoMais = h.indexOf("cmp-topo-mais-corpo");
      expect(idxSugestoes).toBeGreaterThan(idxCorpoMais);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("CSS dedicado Comparar estados (territórios moderno)", () => {
  const ler = (arquivo: string) =>
    readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");
  const css = ler("comparar-territorios-moderno.css");
  const dsg = ler("duelo-sugestoes-moderno.css");
  const modulo = ler("comparar-estados.ts");
  const pagina = ler("pagina-comparar-estados.ts");

  it("módulo importa o CSS e a página marca o escopo moderno", () => {
    expect(modulo).toContain('import "./comparar-territorios-moderno.css"');
    expect(modulo).toContain('import "./duelo-sugestoes-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(modulo).toContain("marcarCompararTerritorioModerno");
    expect(modulo).toContain("dsg-territorio");
    expect(pagina).toContain("marcarCompararTerritorioModerno(container)");
    expect(pagina).not.toContain('import "./style.css"');
  });

  it("CSS cobre placar, tabular-nums, escuro, 360px, motion e print", () => {
    expect(css).toContain(".cmp-pagina-limpa.cmp-territorio-moderno");
    expect(css).toContain(".cmp-placar");
    expect(css).toContain(".cmp-placar-lider");
    expect(css).toContain(".cmp-diff-hint");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("print-color-adjust: exact");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-placar-acoes[\s\S]*display:\s*none/,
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
