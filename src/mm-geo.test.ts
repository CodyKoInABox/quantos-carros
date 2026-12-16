import { describe, expect, it } from "vitest";
import {
  agrupar,
  cidadesDoRanking,
  montarGeografia,
  porRegiao,
  porUf,
  somarCidades,
} from "./mm-geo";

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
