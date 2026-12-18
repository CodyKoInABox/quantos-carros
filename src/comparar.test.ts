import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  adicionarCidade,
  crescimentoSerie,
  distribuicaoTipos,
  escopoRankingCidades,
  gruposCombustivel,
  celulaLider,
  hashComparar,
  hashCompararAtualizarCidades,
  indiceBase100,
  lideres,
  lerCidadesComparar,
  moverCidade,
  removerCidade,
  resumoCidade,
  tituloLider,
  topItens,
} from "./comparar";
import { inverterOrdem } from "./comparar-mm-rotas";
import { renderizarComparador } from "./pagina-comparar";
import { lerRota } from "./rotas";
import type { Dados } from "./dados";

/** Container mínimo que só guarda o HTML (sem jsdom). */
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

describe("rota do comparador", () => {
  it("lê #/comparar com e sem cidades", () => {
    expect(lerRota("#/comparar")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "cidades",
      itens: [],
    });
    expect(lerRota("#/comparar/")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "cidades",
      itens: [],
    });
    expect(lerRota("#/comparar?cidades=3550308,3304557")).toEqual({
      pagina: "comparar",
      cidades: ["3550308", "3304557"],
      aba: "cidades",
      itens: [],
    });
  });

  it("não confunde outras rotas", () => {
    expect(lerRota("#/compararx")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/municipio/3550308")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });

  it("aceita vírgula codificada, remove repetidos e inválidos e limita a 3", () => {
    expect(lerCidadesComparar("#/comparar?cidades=3550308%2C3304557")).toEqual([
      "3550308",
      "3304557",
    ]);
    expect(
      lerCidadesComparar(
        "#/comparar?cidades=3550308,3550308,abc,123,3304557,4106902,4314902",
      ),
    ).toEqual(["3550308", "3304557", "4106902"]);
  });

  it("ignora códigos inexistentes quando há verificação", () => {
    const existe = (c: string) => c !== "9999999";
    expect(
      lerCidadesComparar("#/comparar?cidades=9999999,3550308", existe),
    ).toEqual(["3550308"]);
  });

  it("serializa a URL compartilhável", () => {
    expect(hashComparar([])).toBe("#/comparar");
    expect(hashComparar(["3550308", "3304557"])).toBe(
      "#/comparar?cidades=3550308,3304557",
    );
    expect(hashComparar(["3550308", "3550308", "x"])).toBe(
      "#/comparar?cidades=3550308",
    );
  });

  it("inverte a ordem das cidades e preserva query params", () => {
    expect(inverterOrdem(["3550308", "3304557"])).toEqual([
      "3304557",
      "3550308",
    ]);
    expect(inverterOrdem(["a", "b", "c"])).toEqual(["c", "b", "a"]);
    expect(inverterOrdem(["só"])).toEqual(["só"]);
    expect(inverterOrdem([])).toEqual([]);

    expect(
      hashCompararAtualizarCidades(
        "#/comparar?cidades=3550308,3304557",
        inverterOrdem(["3550308", "3304557"]),
      ),
    ).toBe("#/comparar?cidades=3304557,3550308");

    expect(
      hashCompararAtualizarCidades(
        "#/comparar?cidades=3550308,3304557,4106902&foo=1&bar=x",
        inverterOrdem(["3550308", "3304557", "4106902"]),
      ),
    ).toBe("#/comparar?cidades=4106902,3304557,3550308&foo=1&bar=x");

    expect(
      hashCompararAtualizarCidades("#/comparar?foo=1", inverterOrdem([])),
    ).toBe("#/comparar?foo=1");
    expect(
      hashCompararAtualizarCidades(
        "#/comparar?cidades=3550308&foo=1",
        inverterOrdem(["3550308"]),
      ),
    ).toBe("#/comparar?cidades=3550308&foo=1");
  });
});

describe("lista de cidades", () => {
  it("adiciona sem repetir e até 3", () => {
    expect(adicionarCidade(["3550308"], "3304557")).toEqual([
      "3550308",
      "3304557",
    ]);
    expect(adicionarCidade(["3550308"], "3550308")).toEqual(["3550308"]);
    expect(adicionarCidade(["1", "2", "3"], "4")).toEqual(["1", "2", "3"]);
  });

  it("remove e troca a ordem", () => {
    expect(removerCidade(["1", "2", "3"], "2")).toEqual(["1", "3"]);
    expect(moverCidade(["1", "2", "3"], 1, -1)).toEqual(["2", "1", "3"]);
    expect(moverCidade(["1", "2", "3"], 1, 1)).toEqual(["1", "3", "2"]);
    expect(moverCidade(["1", "2"], 0, -1)).toEqual(["1", "2"]);
    expect(moverCidade(["1", "2"], 1, 1)).toEqual(["1", "2"]);
  });
});

describe("índice base 100", () => {
  it("usa o primeiro valor como 100", () => {
    expect(indiceBase100([50, 75, 100])).toEqual([100, 150, 200]);
  });

  it("mantém null e usa o primeiro valor existente (Boa Esperança do Norte)", () => {
    expect(indiceBase100([null, null, 200, 250])).toEqual([
      null,
      null,
      100,
      125,
    ]);
  });

  it("devolve null quando não há dados ou a base é zero", () => {
    expect(indiceBase100([null, null])).toEqual([null, null]);
    expect(indiceBase100([0, 5])).toEqual([null, null]);
  });
});

describe("crescimento da série", () => {
  it("calcula do primeiro valor existente até o último", () => {
    expect(crescimentoSerie([100, 120, 150])).toEqual({
      de: 0,
      inicio: 100,
      fim: 150,
      pct: 50,
    });
    const g = crescimentoSerie([null, null, 200, 220]);
    expect(g?.de).toBe(2);
    expect(g?.pct).toBeCloseTo(10);
  });

  it("é null sem dados", () => {
    expect(crescimentoSerie([null])).toBeNull();
    expect(crescimentoSerie([])).toBeNull();
  });
});

describe("líderes", () => {
  it("destaca o maior valor único", () => {
    expect(lideres([3, 5, 4])).toEqual([1]);
  });

  it("destaca o menor quando menor é melhor (posição de ranking)", () => {
    expect(lideres([3, 5, 4], true)).toEqual([0]);
    expect(lideres([2, 1, 3], true)).toEqual([1]);
  });

  it("destaca empate parcial em primeiro (3 itens, um menor)", () => {
    expect(lideres([5, 5, 1])).toEqual([0, 1]);
    expect(lideres([8, 3, 8, 2])).toEqual([0, 2]);
  });

  it("não destaca empate total", () => {
    expect(lideres([3, 3])).toEqual([]);
    expect(lideres([7, 7, 7])).toEqual([]);
    expect(lideres([1, 1, 1], true)).toEqual([]);
  });

  it("não destaca com menos de 2 valores finitos", () => {
    expect(lideres([])).toEqual([]);
    expect(lideres([3])).toEqual([]);
    expect(lideres([null, null])).toEqual([]);
    expect(lideres([null, 2])).toEqual([]);
    expect(lideres([undefined, 4])).toEqual([]);
    expect(lideres([NaN, Infinity, 9])).toEqual([]);
  });

  it("ignora null/undefined e ainda destaca entre os válidos", () => {
    expect(lideres([null, 4, 9, undefined])).toEqual([2]);
    expect(lideres([null, 2, undefined, 2, 1])).toEqual([1, 3]);
  });

  it("não destaca quando o maior é ≤ 0 (contagem/% com ausência)", () => {
    expect(lideres([0, 0, 0])).toEqual([]);
    expect(lideres([-1, -5, 0])).toEqual([]);
    expect(lideres([-3, -1, -8])).toEqual([]);
    // Em posição (menor é melhor), 1 continua sendo líder mesmo com zeros.
    expect(lideres([0, 2, 3], true)).toEqual([0]);
  });
});

describe("célula líder (HTML)", () => {
  it("expõe título Maior valor / Melhor posição", () => {
    expect(tituloLider()).toBe("Maior valor");
    expect(tituloLider(false)).toBe("Maior valor");
    expect(tituloLider(true)).toBe("Melhor posição");
  });

  it("monta classe, title e sr-only só no líder", () => {
    const lider = celulaLider("num", "São Paulo", "1.234", true);
    expect(lider).toContain('class="num cmp-lider"');
    expect(lider).toContain('title="Maior valor"');
    expect(lider).toContain('data-rotulo="São Paulo"');
    expect(lider).toContain(
      '>1.234<span class="sr-only"> (destaque)</span></td>',
    );

    const posicao = celulaLider("num", "Rio", "1º", true, true);
    expect(posicao).toContain('title="Melhor posição"');
    expect(posicao).toContain("cmp-lider");

    const comum = celulaLider("num cmp-tipo", 'A "B"', "10%", false);
    expect(comum).toBe(
      '<td class="num cmp-tipo" data-rotulo="A &quot;B&quot;">10%</td>',
    );
    expect(comum).not.toContain("cmp-lider");
    expect(comum).not.toContain("title=");
    expect(comum).not.toContain("sr-only");
  });
});

describe("métricas com os dados reais", () => {
  const meta = json<Dados["meta"]>("meta.json");
  const dados = {
    meta,
    municipios: json<Dados["municipios"]>("municipios.json"),
    frota: json<Dados["frota"]>("frota/" + meta.mes_referencia + ".json"),
    topo: null,
  } as unknown as Dados;

  it("resume São Paulo", () => {
    const r = resumoCidade(dados, "3550308")!;
    expect(r.nome).toBe("São Paulo");
    expect(r.uf).toBe("SP");
    expect(r.total).toBeGreaterThan(5_000_000);
    expect(r.porMil).toBeCloseTo((r.total! / r.populacao) * 1000);
    expect(r.posBrTotal?.posicao).toBe(1);
    expect(r.posUfTotal?.posicao).toBe(1);
    expect(resumoCidade(dados, "0000000")).toBeNull();
  });

  it("distribui por tipo com % somando perto de 100", () => {
    const linhas = distribuicaoTipos(dados, ["3550308", "3304557"]);
    expect(linhas[0]!.rotulo).toBe("Automóvel");
    expect(linhas[0]!.valores).toHaveLength(2);
    for (let k = 0; k < 2; k++) {
      const soma = linhas.reduce((a, l) => a + (l.valores[k]!.pct ?? 0), 0);
      expect(soma).toBeGreaterThan(99);
      expect(soma).toBeLessThan(100.01);
    }
    for (let i = 1; i < linhas.length; i++)
      expect(linhas[i - 1]!.maior).toBeGreaterThanOrEqual(linhas[i]!.maior);
  });

  it("destaca o líder no HTML do comparador de municípios", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      renderizarComparador(raiz, dados, ["3550308", "3304557"]);
      const h = html();
      expect(h).toContain("cmp-tabela");
      expect(h).toContain("cmp-lider");
      expect(h).toContain('title="Maior valor"');
      expect(h).toContain('title="Melhor posição"');
      expect(h).toMatch(
        /Total de veículos<\/th><td class="num cmp-lider" title="Maior valor"/,
      );
      expect(h).toMatch(
        /Posição no Brasil \(total\)<\/th><td class="num cmp-lider" title="Melhor posição"/,
      );
      expect(h).toContain('<span class="sr-only"> (destaque)</span>');
      expect(h).toContain('class="cmp-escalonar"');
      expect(h).toContain("Comparar os estados (SP × RJ)");
      expect(h).toContain('href="#/comparar/estados?itens=SP,RJ"');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("omite o atalho de estados quando as cidades são da mesma UF", () => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: { search: "", pathname: "/", hash: "", href: "http://x/" },
    });
    try {
      const { raiz, html } = raizCaptura();
      // São Paulo (SP) e Campinas (SP)
      renderizarComparador(raiz, dados, ["3550308", "3509502"]);
      const h = html();
      expect(h).not.toContain("cmp-escalonar");
      expect(h).not.toContain("Comparar os estados");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("top e combustível", () => {
  it("ordena e limita os maiores", () => {
    const t = topItens(
      [
        { chave: "a", rotulo: "A", qtd: 1 },
        { chave: "b", rotulo: "B", qtd: 5 },
        { chave: "c", rotulo: "C", qtd: 0 },
        { chave: "d", rotulo: "D", qtd: 4 },
      ],
      10,
      2,
    );
    expect(t.map((x) => x.chave)).toEqual(["b", "d"]);
    expect(t[0]!.pct).toBe(50);
  });

  it("agrupa elétricos e híbridos", () => {
    const g = gruposCombustivel(
      new Map([
        ["alcool-gasolina", 50],
        ["gasolina", 20],
        ["diesel", 10],
        ["eletrico", 5],
        ["gasolina-eletrico", 5],
        ["hibrido-plug-in", 10],
      ]),
    );
    expect(g.map((x) => x.qtd)).toEqual([50, 20, 10, 20, 0]);
    expect(g[3]!.pct).toBe(20);
    expect(gruposCombustivel(undefined)[0]!.pct).toBeNull();
  });
});

describe("escopoRankingCidades", () => {
  it("mesma UF → { uf }", () => {
    expect(escopoRankingCidades(["SP", "sp", "Sp"])).toEqual({ uf: "SP" });
    expect(escopoRankingCidades(["pr"])).toEqual({ uf: "PR" });
  });

  it("UFs diferentes da mesma região → { regiao }", () => {
    expect(escopoRankingCidades(["PR", "SC", "RS"])).toEqual({
      regiao: "sul",
    });
    expect(escopoRankingCidades(["sp", "RJ"])).toEqual({
      regiao: "sudeste",
    });
  });

  it("regiões diferentes ou lista vazia → {}", () => {
    expect(escopoRankingCidades(["SP", "PR"])).toEqual({});
    expect(escopoRankingCidades(["AM", "BA", "GO"])).toEqual({});
    expect(escopoRankingCidades([])).toEqual({});
  });
});
