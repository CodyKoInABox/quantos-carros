import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  adicionarCidade,
  crescimentoSerie,
  distribuicaoTipos,
  escopoRankingCidades,
  gruposCombustivel,
  hashComparar,
  hashCompararAtualizarCidades,
  indiceBase100,
  lideres,
  lerCidadesComparar,
  moverCidade,
  removerCidade,
  resumoCidade,
  topItens,
} from "./comparar";
import { inverterOrdem } from "./comparar-mm-rotas";
import { lerRota } from "./rotas";
import type { Dados } from "./dados";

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
  it("destaca o maior, ou o menor quando pedido", () => {
    expect(lideres([3, 5, 4])).toEqual([1]);
    expect(lideres([3, 5, 4], true)).toEqual([0]);
    expect(lideres([5, 5, 1])).toEqual([0, 1]);
  });

  it("não destaca com um valor só, todos iguais ou null", () => {
    expect(lideres([3])).toEqual([]);
    expect(lideres([3, 3])).toEqual([]);
    expect(lideres([null, null])).toEqual([]);
    expect(lideres([null, 2])).toEqual([]);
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
