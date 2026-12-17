import { describe, expect, it } from "vitest";
import {
  agrupar,
  cidadesDoRanking,
  linkCompararTopCidadesMM,
  linkCompararTopEstadosMM,
  linkCompararTopModelos,
  montarGeografia,
  ORDENS_GRUPOS_MM,
  ordenarGruposMM,
  porRegiao,
  porUf,
  rotuloCompararTopCidadesMM,
  rotuloCompararTopEstadosMM,
  rotuloCompararTopModelos,
  somarCidades,
  valorBarraGrupoMM,
} from "./mm-geo";
import type { Grupo } from "./mm-geo";

const dados = {
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "1100015": { nome: "Alta Floresta", uf: "RO", populacao: 100 },
    "3500105": { nome: "Adamantina", uf: "SP", populacao: 200 },
  },
  frota: {
    colunas: ["TOTAL", "AUTOMOVEL"],
    municipios: {
      "3550308": [500, 1],
      "1100015": [50, 1],
      "3500105": [100, 1],
    },
  },
} as never;

function g(
  chave: string,
  qtd: number,
  frota: number,
  populacao: number,
): Grupo {
  return { chave, qtd, frota, populacao, comVeiculo: qtd > 0 ? 1 : 0 };
}

const nomes: Record<string, string> = {
  SP: "São Paulo",
  RJ: "Rio de Janeiro",
  MG: "Minas Gerais",
  AC: "Acre",
  RR: "Roraima",
};

const ctx = {
  shareBr: 0.1,
  nome: (k: string) => nomes[k] ?? k,
};

describe("mm-geo", () => {
  const geo = montarGeografia(dados);

  it("ordena os municípios por código (posição dos arquivos de marca)", () => {
    expect(geo.codigos).toEqual(["1100015", "3500105", "3550308"]);
    expect(geo.frota).toEqual([50, 100, 500]);
  });

  it("soma listas de cidades", () => {
    expect([
      ...somarCidades([
        [
          [0, 1],
          [2, 5],
        ],
        [[2, 3]],
      ]),
    ]).toEqual([
      [0, 1],
      [2, 8],
    ]);
  });

  it("agrupa por UF e região com a frota de todos os municípios", () => {
    const por = new Map([[2, 10]]);
    const ufs = agrupar(geo, por, porUf(geo));
    expect(ufs).toEqual([
      { chave: "SP", qtd: 10, frota: 600, populacao: 1200, comVeiculo: 1 },
      { chave: "RO", qtd: 0, frota: 50, populacao: 100, comVeiculo: 0 },
    ]);
    expect(agrupar(geo, por, porRegiao(geo)).map((g) => g.chave)).toEqual([
      "Sudeste",
      "Norte",
    ]);
  });

  it("calcula por mil e participação das cidades", () => {
    const [c] = cidadesDoRanking(geo, new Map([[1, 20]]));
    expect(c).toMatchObject({
      codigo: "3500105",
      qtd: 20,
      porMil: 100,
      participacao: 0.2,
    });
  });
});

describe("ordenarGruposMM", () => {
  const lista = [
    g("SP", 100, 1000, 10_000), // pct 0.10, porMil 10, vs 1.0
    g("RJ", 80, 500, 4_000), // pct 0.16, porMil 20, vs 1.6
    g("MG", 100, 2000, 20_000), // pct 0.05, porMil 5, vs 0.5
    g("AC", 50, 0, 1_000), // sem frota
    g("RR", 40, 200, 0), // sem população
  ];

  it("lista as 5 ordens disponíveis", () => {
    expect(ORDENS_GRUPOS_MM.map((o) => o.valor)).toEqual([
      "qtd",
      "pct-frota",
      "por-mil",
      "vs-brasil",
      "nome",
    ]);
  });

  it("qtd: maior quantidade primeiro; empate por chave", () => {
    expect(ordenarGruposMM(lista, "qtd", ctx).map((x) => x.chave)).toEqual([
      "MG",
      "SP",
      "RJ",
      "AC",
      "RR",
    ]);
  });

  it("pct-frota: maior qtd/frota; sem frota no fim", () => {
    // RR 0.20, RJ 0.16, SP 0.10, MG 0.05, AC sem frota
    expect(
      ordenarGruposMM(lista, "pct-frota", ctx).map((x) => x.chave),
    ).toEqual(["RR", "RJ", "SP", "MG", "AC"]);
  });

  it("por-mil: maior (qtd/pop)*1000; sem população no fim", () => {
    // AC 50, RJ 20, SP 10, MG 5, RR sem população
    expect(ordenarGruposMM(lista, "por-mil", ctx).map((x) => x.chave)).toEqual([
      "AC",
      "RJ",
      "SP",
      "MG",
      "RR",
    ]);
  });

  it("vs-brasil: maior razão vs shareBr; nulos no fim", () => {
    // RR 2.0, RJ 1.6, SP 1.0, MG 0.5, AC sem frota
    expect(
      ordenarGruposMM(lista, "vs-brasil", ctx).map((x) => x.chave),
    ).toEqual(["RR", "RJ", "SP", "MG", "AC"]);
  });

  it("vs-brasil com shareBr 0: todos nulos, desempate por qtd", () => {
    expect(
      ordenarGruposMM(lista, "vs-brasil", { ...ctx, shareBr: 0 }).map(
        (x) => x.chave,
      ),
    ).toEqual(["MG", "SP", "RJ", "AC", "RR"]);
  });

  it("nome: A–Z em pt-BR; empate por qtd", () => {
    const empate = [g("SP", 10, 1, 1), g("RJ", 20, 1, 1), g("MG", 30, 1, 1)];
    expect(ordenarGruposMM(empate, "nome", ctx).map((x) => x.chave)).toEqual([
      "MG",
      "RJ",
      "SP",
    ]);
  });

  it("não muta a lista original", () => {
    const orig = lista.map((x) => x.chave);
    ordenarGruposMM(lista, "nome", ctx);
    expect(lista.map((x) => x.chave)).toEqual(orig);
  });
});

describe("valorBarraGrupoMM", () => {
  const sp = g("SP", 100, 1000, 10_000);
  const semFrota = g("AC", 50, 0, 1_000);
  const shareBr = 0.1;

  it("qtd e nome usam a quantidade", () => {
    expect(valorBarraGrupoMM(sp, "qtd", shareBr)).toBe(100);
    expect(valorBarraGrupoMM(sp, "nome", shareBr)).toBe(100);
  });

  it("pct-frota, por-mil e vs-brasil usam a métrica", () => {
    expect(valorBarraGrupoMM(sp, "pct-frota", shareBr)).toBeCloseTo(0.1);
    expect(valorBarraGrupoMM(sp, "por-mil", shareBr)).toBeCloseTo(10);
    expect(valorBarraGrupoMM(sp, "vs-brasil", shareBr)).toBeCloseTo(1);
  });

  it("métrica sem base vira 0 na barra", () => {
    expect(valorBarraGrupoMM(semFrota, "pct-frota", shareBr)).toBe(0);
    expect(valorBarraGrupoMM(semFrota, "vs-brasil", shareBr)).toBe(0);
    expect(valorBarraGrupoMM(g("RR", 1, 10, 0), "por-mil", shareBr)).toBe(0);
  });
});

describe("linkCompararTopModelos", () => {
  it("null com 0 ou 1 modelo", () => {
    expect(linkCompararTopModelos("volkswagen", [])).toBeNull();
    expect(linkCompararTopModelos("volkswagen", [{ slug: "gol" }])).toBeNull();
  });

  it("2 modelos", () => {
    expect(
      linkCompararTopModelos("volkswagen", [
        { slug: "gol" },
        { slug: "fusca" },
      ]),
    ).toBe("#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca");
    expect(rotuloCompararTopModelos(2)).toBe("Comparar 2 modelos");
  });

  it("3 ou mais: só os 3 primeiros", () => {
    expect(
      linkCompararTopModelos("volkswagen", [
        { slug: "gol" },
        { slug: "fusca" },
        { slug: "fox" },
        { slug: "polo" },
      ]),
    ).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca,volkswagen/fox",
    );
    expect(rotuloCompararTopModelos(4)).toBe("Comparar top 3 modelos");
  });
});

describe("linkCompararTopEstadosMM", () => {
  const lista = [
    g("SP", 100, 1000, 10_000), // pct 0.10, porMil 10, vs 1.0
    g("RJ", 80, 500, 4_000), // pct 0.16, porMil 20, vs 1.6
    g("MG", 100, 2000, 20_000), // pct 0.05, porMil 5, vs 0.5
    g("AC", 50, 0, 1_000), // sem frota
    g("RR", 40, 200, 0), // sem população
  ];
  const alvoTotal = 100;
  const frotaBr = 1000; // shareBr = 0.1

  it("null com menos de 2 estados", () => {
    expect(linkCompararTopEstadosMM([], "qtd", alvoTotal, frotaBr)).toBeNull();
    expect(
      linkCompararTopEstadosMM([g("SP", 1, 1, 1)], "qtd", alvoTotal, frotaBr),
    ).toBeNull();
  });

  it("2 estados: n = 2", () => {
    const r = linkCompararTopEstadosMM(
      [g("SP", 10, 1, 1), g("RJ", 5, 1, 1)],
      "qtd",
      alvoTotal,
      frotaBr,
    );
    expect(r).toEqual({
      href: "#/comparar/estados?itens=SP,RJ",
      n: 2,
    });
    expect(rotuloCompararTopEstadosMM(2)).toBe("Comparar top 2 estados");
  });

  it("3+: n = 3; hash muda conforme a ordenação", () => {
    const qtd = linkCompararTopEstadosMM(lista, "qtd", alvoTotal, frotaBr);
    expect(qtd).toEqual({
      href: "#/comparar/estados?itens=MG,SP,RJ",
      n: 3,
    });

    const porMil = linkCompararTopEstadosMM(
      lista,
      "por-mil",
      alvoTotal,
      frotaBr,
    );
    expect(porMil).toEqual({
      href: "#/comparar/estados?itens=AC,RJ,SP",
      n: 3,
    });

    const razao = linkCompararTopEstadosMM(
      lista,
      "vs-brasil",
      alvoTotal,
      frotaBr,
    );
    expect(razao).toEqual({
      href: "#/comparar/estados?itens=RR,RJ,SP",
      n: 3,
    });

    const pctFrota = linkCompararTopEstadosMM(
      lista,
      "pct-frota",
      alvoTotal,
      frotaBr,
    );
    expect(pctFrota).toEqual({
      href: "#/comparar/estados?itens=RR,RJ,SP",
      n: 3,
    });

    expect(qtd!.href).not.toBe(porMil!.href);
    expect(qtd!.href).not.toBe(razao!.href);
    expect(rotuloCompararTopEstadosMM(5)).toBe("Comparar top 3 estados");
  });
});

describe("linkCompararTopCidadesMM", () => {
  it("null com 0 ou 1 cidade", () => {
    expect(linkCompararTopCidadesMM([])).toBeNull();
    expect(linkCompararTopCidadesMM([{ codigo: "3550308" }])).toBeNull();
  });

  it("2 cidades: n = 2", () => {
    expect(
      linkCompararTopCidadesMM([{ codigo: "3550308" }, { codigo: "3304557" }]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557",
      n: 2,
    });
    expect(rotuloCompararTopCidadesMM(2)).toBe("Comparar top 2");
  });

  it("3+: só os 3 primeiros códigos", () => {
    expect(
      linkCompararTopCidadesMM([
        { codigo: "3550308" },
        { codigo: "3304557" },
        { codigo: "2304400" },
        { codigo: "4106902" },
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557,2304400",
      n: 3,
    });
    expect(rotuloCompararTopCidadesMM(4)).toBe("Comparar top 3");
  });
});
