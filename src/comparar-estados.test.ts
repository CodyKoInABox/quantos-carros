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
      const { raiz, html } = raizCaptura();
      renderizarComparadorEstados(raiz, dados, ["SP", "RJ"]);
      const h = html();
      expect(h).toContain("cmp-lider");
      expect(h).toContain('title="Maior valor"');
      expect(h).toMatch(
        /Total de veículos<\/th><td class="num cmp-lider" title="Maior valor"/,
      );
      expect(h).toContain('<span class="sr-only"> (destaque)</span>');
      // SP e RJ são da mesma região — sem atalho de regiões, mas com capitais.
      expect(h).not.toContain("Comparar as regiões");
      expect(h).toContain('class="cmp-escalonar"');
      expect(h).toContain("Comparar as capitais (São Paulo × Rio de Janeiro)");
      expect(h).toContain('href="#/comparar?cidades=3550308,3304557"');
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
      expect(h).toContain('class="cmp-escalonar"');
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
      expect(h).toContain(
        'href="#/comparar?cidades=3550308,3304557,3106200"',
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
