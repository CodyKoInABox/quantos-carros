import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import {
  agregarExclusivosPorLocal,
  linkCompararTopCidadesExclusivos,
  linkCompararTopEstadosExclusivos,
  POP_MINIMA_EXCLUSIVOS_PER_CAPITA,
  somarPosicoesMarcas,
} from "./exclusivos-geo";
import type { ArquivoMarca } from "./mm";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RO: "Rondônia",
      RJ: "Rio de Janeiro",
    },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 100_000 },
    "1100015": { nome: "Alta Floresta", uf: "RO", populacao: 5_000 },
    "3500105": { nome: "Adamantina", uf: "SP", populacao: 25_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 80_000 },
  },
  frota: {
    colunas: ["TOTAL"],
    municipios: {
      "3550308": [500],
      "1100015": [50],
      "3500105": [100],
      "3304557": [400],
    },
  },
} as unknown as Dados;

function marca(
  id: number,
  cidadesPorModelo: [number, number][][],
): ArquivoMarca {
  return {
    marca: id,
    modelos: cidadesPorModelo.map((cidades, i) => ({
      modelo: id * 10 + i,
      cidades,
      anos: null,
      semAno: 0,
      importados: 0,
      versoes: [],
    })),
  };
}

describe("somarPosicoesMarcas", () => {
  it("soma marcas com municípios em comum e exclusivos", () => {
    const a = marca(1, [
      [
        [0, 2],
        [2, 5],
      ],
      [[2, 1]],
    ]);
    const b = marca(2, [
      [
        [1, 3],
        [2, 4],
      ],
    ]);
    expect([...somarPosicoesMarcas([a, b])]).toEqual([
      [0, 2],
      [2, 10],
      [1, 3],
    ]);
  });

  it("retorna mapa vazio sem marcas", () => {
    expect([...somarPosicoesMarcas([])]).toEqual([]);
  });
});

describe("agregarExclusivosPorLocal", () => {
  // geo.codigos ordenados: 1100015(0), 3304557(1), 3500105(2), 3550308(3)
  const porPosicao = new Map([
    [0, 4], // Alta Floresta RO — pop 5k (abaixo do mínimo per capita)
    [1, 20], // Rio de Janeiro RJ — pop 80k
    [2, 10], // Adamantina SP — pop 25k
    [3, 30], // São Paulo SP — pop 100k
  ]);

  it("ordena cidades por total e calcula por 100 mil", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao, 10);
    expect(r.total).toBe(64);
    expect(r.cidadesComRegistro).toBe(4);
    expect(r.cidadesPorTotal.map((c) => c.codigo)).toEqual([
      "3550308",
      "3304557",
      "3500105",
      "1100015",
    ]);
    expect(r.cidadesPorTotal[0]).toMatchObject({
      nome: "São Paulo",
      uf: "SP",
      total: 30,
    });
    expect(r.cidadesPorTotal[0]!.por100Mil).toBeCloseTo(30);
  });

  it("ordena por 100 mil hab. respeitando população mínima", () => {
    expect(POP_MINIMA_EXCLUSIVOS_PER_CAPITA).toBe(20_000);
    const r = agregarExclusivosPorLocal(dados, porPosicao, 10);
    // Alta Floresta (5k) fica de fora; Adamantina 40/100k, RJ 25, SP 30
    expect(r.cidadesPor100Mil.map((c) => c.codigo)).toEqual([
      "3500105",
      "3550308",
      "3304557",
    ]);
    expect(r.cidadesPor100Mil[0]!.por100Mil).toBeCloseTo(40);
  });

  it("agrega estados com percentuais", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao, 10);
    expect(r.estados).toEqual([
      { uf: "SP", nome: "São Paulo", total: 40, pct: 40 / 64 },
      { uf: "RJ", nome: "Rio de Janeiro", total: 20, pct: 20 / 64 },
      { uf: "RO", nome: "Rondônia", total: 4, pct: 4 / 64 },
    ]);
  });

  it("respeita o limite", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao, 2);
    expect(r.cidadesPorTotal).toHaveLength(2);
    expect(r.estados).toHaveLength(2);
  });

  it("caso vazio", () => {
    const r = agregarExclusivosPorLocal(dados, new Map(), 10);
    expect(r).toEqual({
      total: 0,
      cidadesPorTotal: [],
      cidadesPor100Mil: [],
      estados: [],
      cidadesComRegistro: 0,
    });
  });
});

describe("linkCompararTopCidadesExclusivos", () => {
  const c = (codigo: string) => ({ codigo });

  it("retorna null com 0 ou 1 cidade", () => {
    expect(linkCompararTopCidadesExclusivos([])).toBeNull();
    expect(linkCompararTopCidadesExclusivos([c("3550308")])).toBeNull();
  });

  it("compara as 2 primeiras quando há exatamente 2", () => {
    expect(linkCompararTopCidadesExclusivos([c("3550308"), c("3304557")])).toBe(
      "#/comparar?cidades=3550308,3304557",
    );
  });

  it("limita a 3 cidades", () => {
    expect(
      linkCompararTopCidadesExclusivos([
        c("3550308"),
        c("3304557"),
        c("3500105"),
        c("1100015"),
      ]),
    ).toBe("#/comparar?cidades=3550308,3304557,3500105");
  });
});

describe("linkCompararTopEstadosExclusivos", () => {
  const e = (uf: string) => ({ uf });

  it("retorna null com 0 ou 1 estado", () => {
    expect(linkCompararTopEstadosExclusivos([])).toBeNull();
    expect(linkCompararTopEstadosExclusivos([e("SP")])).toBeNull();
  });

  it("compara as 2 primeiras quando há exatamente 2", () => {
    expect(linkCompararTopEstadosExclusivos([e("SP"), e("RJ")])).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
  });

  it("limita a 3 estados", () => {
    expect(
      linkCompararTopEstadosExclusivos([e("SP"), e("RJ"), e("MG"), e("PR")]),
    ).toBe("#/comparar/estados?itens=SP,RJ,MG");
  });
});
