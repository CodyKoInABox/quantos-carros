import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hashComparar } from "./comparar";
import {
  compararRankingFrota,
  htmlListaFrotaParecidaEstado,
  htmlSecaoFrotaParecidaEstado,
  LIMITE_VISIVEL_PARECIDOS,
  municipiosMaisProximosPorFrota,
  municipiosParecidosNoEstado,
  partirParecidosVisivel,
  selecionarVizinhosRanking,
  type MunicipioFrotaEstado,
} from "./municipios-parecidos-estado";

function m(
  codigo: string,
  nome: string,
  uf: string,
  total: number,
): MunicipioFrotaEstado {
  return { codigo, nome, uf, total };
}

/** SP fictício: 9 municípios, frota 900…100. */
function spRanking(): MunicipioFrotaEstado[] {
  return [
    m("3550308", "São Paulo", "SP", 900),
    m("3509502", "Campinas", "SP", 800),
    m("3518800", "Guarulhos", "SP", 700),
    m("3543402", "Ribeirão Preto", "SP", 600),
    m("3549904", "São José dos Campos", "SP", 500),
    m("3513009", "Cotia", "SP", 400),
    m("3515004", "Embu", "SP", 300),
    m("3534401", "Osasco", "SP", 200),
    m("3525904", "Jundiaí", "SP", 100),
  ];
}

describe("compararRankingFrota", () => {
  it("ordena por frota desc e desempatada por nome/código", () => {
    const lista = [
      m("2", "Beta", "SP", 100),
      m("1", "Alfa", "SP", 100),
      m("3", "Gama", "SP", 200),
    ];
    expect([...lista].sort(compararRankingFrota).map((x) => x.codigo)).toEqual([
      "3",
      "1",
      "2",
    ]);
  });
});

describe("selecionarVizinhosRanking", () => {
  const ranking = [0, 1, 2, 3, 4, 5, 6, 7, 8];

  it("balanceia acima e abaixo no meio", () => {
    expect(selecionarVizinhosRanking(ranking, 4, 6)).toEqual([
      1, 2, 3, 5, 6, 7,
    ]);
  });

  it("completa abaixo quando está no topo", () => {
    expect(selecionarVizinhosRanking(ranking, 0, 6)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it("completa acima quando está na base", () => {
    expect(selecionarVizinhosRanking(ranking, 8, 6)).toEqual([
      2, 3, 4, 5, 6, 7,
    ]);
  });

  it("retorna vazio com um único item", () => {
    expect(selecionarVizinhosRanking([42], 0, 6)).toEqual([]);
  });
});

describe("municipiosParecidosNoEstado", () => {
  const todos = [
    ...spRanking(),
    m("3304557", "Rio de Janeiro", "RJ", 850),
    m("3300209", "Angra", "RJ", 50),
    m("5300108", "Brasília", "DF", 1000),
  ];

  it("meio do ranking estadual: vizinhos balanceados por posição", () => {
    const atual = m("3549904", "São José dos Campos", "SP", 500);
    const r = municipiosParecidosNoEstado(atual, todos, 6);
    expect(r.vizinhas.map((v) => v.codigo)).toEqual([
      "3509502", // Campinas 800
      "3518800", // Guarulhos 700
      "3543402", // Ribeirão 600
      "3513009", // Cotia 400
      "3515004", // Embu 300
      "3534401", // Osasco 200
    ]);
    expect(r.vizinhas.every((v) => v.uf === "SP")).toBe(true);
    expect(r.vizinhas.map((v) => v.codigo)).not.toContain("3549904");
  });

  it("1º lugar do estado: completa com os abaixo", () => {
    const atual = m("3550308", "São Paulo", "SP", 900);
    const r = municipiosParecidosNoEstado(atual, todos, 6);
    expect(r.vizinhas.map((v) => v.codigo)).toEqual([
      "3509502",
      "3518800",
      "3543402",
      "3549904",
      "3513009",
      "3515004",
    ]);
  });

  it("último lugar do estado: completa com os acima", () => {
    const atual = m("3525904", "Jundiaí", "SP", 100);
    const r = municipiosParecidosNoEstado(atual, todos, 6);
    expect(r.vizinhas.map((v) => v.codigo)).toEqual([
      "3518800",
      "3543402",
      "3549904",
      "3513009",
      "3515004",
      "3534401",
    ]);
  });

  it("UF com 1 município (DF) retorna lista vazia", () => {
    const atual = m("5300108", "Brasília", "DF", 1000);
    const r = municipiosParecidosNoEstado(atual, todos);
    expect(r).toEqual({
      vizinhas: [],
      paraComparar: [],
      compararSemelhantes: null,
    });
  });

  it("gera lista e hash para Comparar com semelhantes", () => {
    const atual = m("3549904", "São José dos Campos", "SP", 500);
    const r = municipiosParecidosNoEstado(atual, todos);
    // |600-500|=100 e |400-500|=100 → Ribeirão (600) e Cotia (400); empate por frota desc
    expect(r.paraComparar.map((v) => v.codigo)).toEqual(["3543402", "3513009"]);
    expect(r.compararSemelhantes).toBe(
      hashComparar(["3549904", "3543402", "3513009"]),
    );
    expect(r.compararSemelhantes!.startsWith("#/comparar?cidades=")).toBe(true);
  });

  it("com só 1 vizinho na UF, comparar usa [atual, vizinho]", () => {
    const lista = [
      m("3304557", "Rio de Janeiro", "RJ", 850),
      m("3300209", "Angra", "RJ", 50),
    ];
    const r = municipiosParecidosNoEstado(lista[0]!, lista);
    expect(r.vizinhas).toHaveLength(1);
    expect(r.paraComparar.map((v) => v.codigo)).toEqual(["3300209"]);
    expect(r.compararSemelhantes).toBe(hashComparar(["3304557", "3300209"]));
  });
});

describe("municipiosMaisProximosPorFrota", () => {
  it("prioriza menor |Δ frota|", () => {
    const atual = m("A", "Atual", "SP", 500);
    const proximos = municipiosMaisProximosPorFrota(atual, [
      atual,
      m("B", "Quase", "SP", 510),
      m("C", "Longe", "SP", 100),
      m("D", "OutroUF", "RJ", 505),
    ]);
    expect(proximos.map((p) => p.codigo)).toEqual(["B", "C"]);
  });
});

describe("HTML / divulgação progressiva (parecidos)", () => {
  it("importa CSS dedicado e parte no limite visível", () => {
    const src = readFileSync(
      new URL("./municipios-parecidos-estado.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('import "./uf-blocos-moderno.css"');
    expect(LIMITE_VISIVEL_PARECIDOS).toBe(3);
    const { visiveis, resto } = partirParecidosVisivel([1, 2, 3, 4, 5], 3);
    expect(visiveis).toEqual([1, 2, 3]);
    expect(resto).toEqual([4, 5]);
  });

  it("lista e seção renderizam com a11y e details quando longo", () => {
    const todos = spRanking();
    const atual = todos[4]!;
    const r = municipiosParecidosNoEstado(atual, todos, 6);
    const lista = htmlListaFrotaParecidaEstado(r.vizinhas, {
      codigoAtual: atual.codigo,
      nomeAtual: atual.nome,
      totalAtual: atual.total,
      maxFrota: 900,
    });
    expect(lista).toContain("uf-blocos-mais");
    expect(lista).toContain("pp-comparar");

    const secao = htmlSecaoFrotaParecidaEstado({
      nomeEstado: "São Paulo",
      nomeAtual: atual.nome,
      codigoAtual: atual.codigo,
      totalAtual: atual.total,
      resultado: r,
    });
    expect(secao).toContain("uf-blocos-parecidos");
    expect(secao).toContain('aria-labelledby="fp-titulo"');
  });
});
