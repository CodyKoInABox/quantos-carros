import { describe, expect, it } from "vitest";
import {
  calcularCidadesParecidas,
  distanciaPorte,
  elegivel,
  selecionarParecidas,
  temFrotaValida,
  temPopulacaoValida,
  type EntradaParecida,
} from "./cidades-parecidas";
import type { Dados, Frota, Meta, Municipios } from "./dados";

function entrada(
  codigo: string,
  nome: string,
  uf: string,
  populacao: number,
  total: number | null,
): EntradaParecida {
  return { codigo, nome, uf, populacao, total };
}

function dadosFake(
  municipios: Municipios,
  totais: Record<string, number>,
): Dados {
  const frota: Frota = {
    mes: "2026-01",
    colunas: ["TOTAL"],
    municipios: Object.fromEntries(
      Object.entries(totais).map(([c, t]) => [c, [t]]),
    ),
  };
  const meta = {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo", DF: "Distrito Federal", RJ: "Rio de Janeiro" },
    populacao: { ano: 2024, fonte: "", url: "" },
    senatran: {
      fonte: "",
      pagina: "",
      arquivo: "",
      url: "",
      modificado_em: null,
      total_nacional: null,
      municipio_nao_informado: { por_uf: {}, total: 0 },
    },
    malha: { fonte: "", url: "" },
    nomes: { fonte: "", url: "" },
    tipos: [{ coluna: "TOTAL", rotulo: "Total" }],
  } as Meta;
  return {
    meta,
    municipios,
    frota,
    topo: {
      type: "Topology",
      objects: { municipios: { type: "GeometryCollection", geometries: [] } },
      arcs: [],
    },
  };
}

describe("temPopulacaoValida / temFrotaValida", () => {
  it("exige população e frota positivas", () => {
    expect(temPopulacaoValida(1)).toBe(true);
    expect(temPopulacaoValida(0)).toBe(false);
    expect(temPopulacaoValida(-3)).toBe(false);
    expect(temFrotaValida(10)).toBe(true);
    expect(temFrotaValida(0)).toBe(false);
    expect(temFrotaValida(null)).toBe(false);
  });
});

describe("distanciaPorte", () => {
  it("usa distância relativa por log quando ambos são positivos", () => {
    expect(distanciaPorte(500_000, 500_000)).toBe(0);
    expect(distanciaPorte(400_000, 500_000)).toBeCloseTo(
      Math.abs(Math.log(400_000 / 500_000)),
    );
    // 400k fica mais perto de 500k do que 100k
    expect(distanciaPorte(400_000, 500_000)).toBeLessThan(
      distanciaPorte(100_000, 500_000),
    );
  });

  it("cai para diferença absoluta sem valores positivos", () => {
    expect(distanciaPorte(0, 100)).toBe(100);
    expect(distanciaPorte(50, 0)).toBe(50);
  });
});

describe("selecionarParecidas", () => {
  const atual = entrada("A", "Atual", "SP", 500_000, 400_000);

  it("escolhe pelos mais próximos em população e exclui a atual", () => {
    const peers = selecionarParecidas(atual, [
      atual,
      entrada("B", "Quase", "SP", 480_000, 1),
      entrada("C", "Longe", "SP", 50_000, 1),
      entrada("D", "Médio", "SP", 520_000, 1),
      entrada("E", "Outro estado", "RJ", 501_000, 1),
    ]);
    // |log(501/500)| < |log(520/500)| < |log(480/500)| < |log(50/500)|
    expect(peers.map((p) => p.codigo)).toEqual(["E", "D", "B", "C"]);
    expect(peers.every((p) => p.codigo !== "A")).toBe(true);
  });

  it("desempata por código quando a distância é igual", () => {
    const peers = selecionarParecidas(
      entrada("Z", "Z", "SP", 100, 10),
      [entrada("20", "Dois", "SP", 200, 1), entrada("10", "Um", "SP", 200, 1)],
      2,
    );
    expect(peers.map((p) => p.codigo)).toEqual(["10", "20"]);
  });

  it("ignora candidatos sem população quando a atual tem população", () => {
    const peers = selecionarParecidas(atual, [
      entrada("B", "Ok", "SP", 490_000, 1),
      entrada("C", "Sem pop", "SP", 0, 999_999),
    ]);
    expect(peers.map((p) => p.codigo)).toEqual(["B"]);
    expect(elegivel(atual, entrada("C", "Sem pop", "SP", 0, 1))).toBe(false);
  });

  it("sem população na atual, ranqueia pela frota total", () => {
    const semPop = entrada("A", "Atual", "SP", 0, 100_000);
    const peers = selecionarParecidas(semPop, [
      entrada("B", "Perto", "SP", 0, 95_000),
      entrada("C", "Longe", "SP", 0, 10_000),
      entrada("D", "Sem frota", "SP", 0, null),
      entrada("E", "Zero", "SP", 0, 0),
    ]);
    expect(peers.map((p) => p.codigo)).toEqual(["B", "C"]);
  });
});

describe("calcularCidadesParecidas", () => {
  it("prefere a mesma UF e monta a URL de comparar com as 2 mais próximas", () => {
    const municipios: Municipios = {
      "3509502": { nome: "Campinas", uf: "SP", populacao: 500_000 },
      "3501608": { nome: "Americana", uf: "SP", populacao: 480_000 },
      "3518800": { nome: "Guarulhos", uf: "SP", populacao: 520_000 },
      "3534401": { nome: "Osasco", uf: "SP", populacao: 450_000 },
      "3547809": { nome: "Santo André", uf: "SP", populacao: 540_000 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 501_000 },
    };
    const totais: Record<string, number> = {
      "3509502": 400_000,
      "3501608": 300_000,
      "3518800": 310_000,
      "3534401": 290_000,
      "3547809": 320_000,
      "3304557": 500_000,
    };
    const r = calcularCidadesParecidas(
      dadosFake(municipios, totais),
      "3509502",
    );
    expect(r).not.toBeNull();
    expect(r!.escopo).toBe("uf");
    expect(r!.subtitulo).toBe("Mesmo porte em SP");
    expect(r!.peers).toHaveLength(4);
    expect(r!.peers.every((p) => p.uf === "SP")).toBe(true);
    expect(r!.peers.map((p) => p.codigo)).not.toContain("3509502");
    // |log(520/500)| < |log(480/500)| → Guarulhos antes de Americana
    expect(r!.peers.map((p) => p.codigo)).toEqual([
      "3518800",
      "3501608",
      "3547809",
      "3534401",
    ]);
    expect(r!.hashCompararTop2).toBe(
      "#/comparar?cidades=3509502,3518800,3501608",
    );
    expect(r!.peers[0]!.hashComparar).toBe(
      "#/comparar?cidades=3509502,3518800",
    );
    expect(r!.peers[0]!.hash).toBe("#/municipio/3518800-guarulhos");
  });

  it("em Brasília/DF (só 1 município) cai para o Brasil", () => {
    const municipios: Municipios = {
      "5300108": { nome: "Brasília", uf: "DF", populacao: 3_000_000 },
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
      "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2_500_000 },
      "2927408": { nome: "Salvador", uf: "BA", populacao: 2_800_000 },
      "2304400": { nome: "Fortaleza", uf: "CE", populacao: 2_700_000 },
    };
    const totais = Object.fromEntries(
      Object.keys(municipios).map((c) => [c, 1_000_000]),
    );
    const r = calcularCidadesParecidas(
      dadosFake(municipios, totais),
      "5300108",
    );
    expect(r!.escopo).toBe("brasil");
    expect(r!.subtitulo).toBe("Mesmo porte no Brasil");
    expect(r!.peers).toHaveLength(4);
    expect(r!.peers.map((p) => p.codigo)).not.toContain("5300108");
    // Mais próximas em população de 3M: Salvador 2.8M, Fortaleza 2.7M, BH 2.5M…
    expect(r!.peers[0]!.codigo).toBe("2927408");
    expect(r!.peers[1]!.codigo).toBe("2304400");
    expect(r!.hashCompararTop2).toBe(
      "#/comparar?cidades=5300108,2927408,2304400",
    );
  });

  it("com população zero, usa frota e ainda exclui a atual", () => {
    const municipios: Municipios = {
      "1000001": { nome: "Sem Pop", uf: "SP", populacao: 0 },
      "1000002": { nome: "A", uf: "SP", populacao: 0 },
      "1000003": { nome: "B", uf: "SP", populacao: 0 },
      "1000004": { nome: "C", uf: "SP", populacao: 0 },
      "1000005": { nome: "D", uf: "SP", populacao: 0 },
    };
    const totais = {
      "1000001": 100_000,
      "1000002": 98_000,
      "1000003": 102_000,
      "1000004": 50_000,
      "1000005": 200_000,
    };
    const r = calcularCidadesParecidas(
      dadosFake(municipios, totais),
      "1000001",
    );
    expect(r!.escopo).toBe("uf");
    // |log(102k/100k)| < |log(98k/100k)|
    expect(r!.peers.map((p) => p.codigo)).toEqual([
      "1000003",
      "1000002",
      "1000004",
      "1000005",
    ]);
    expect(r!.hashCompararTop2).toBe(
      "#/comparar?cidades=1000001,1000003,1000002",
    );
  });

  it("retorna null para código inexistente", () => {
    expect(calcularCidadesParecidas(dadosFake({}, {}), "9999999")).toBeNull();
  });
});
