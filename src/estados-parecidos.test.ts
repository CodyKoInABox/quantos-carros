import { describe, expect, it } from "vitest";
import { hashCompararEstados } from "./comparar-mm-rotas";
import {
  compararRankingFrotaEstado,
  estadosFrotaParecida,
  estadosMaisProximosPorFrota,
  type EstadoFrota,
} from "./estados-parecidos";

function e(uf: string, nome: string, total: number): EstadoFrota {
  return { uf, nome, total };
}

/**
 * Ranking nacional fictício (27 UFs), frota 2700…100.
 * Posições: SP=1º, …, SC=6º, GO=8º, …, RR=27º.
 */
function rankingNacional(): EstadoFrota[] {
  return [
    e("SP", "São Paulo", 2700),
    e("MG", "Minas Gerais", 2600),
    e("PR", "Paraná", 2500),
    e("RS", "Rio Grande do Sul", 2400),
    e("RJ", "Rio de Janeiro", 2300),
    e("SC", "Santa Catarina", 2200),
    e("BA", "Bahia", 2100),
    e("GO", "Goiás", 2000),
    e("PE", "Pernambuco", 1900),
    e("CE", "Ceará", 1800),
    e("MT", "Mato Grosso", 1700),
    e("DF", "Distrito Federal", 1600),
    e("ES", "Espírito Santo", 1500),
    e("PA", "Pará", 1400),
    e("MS", "Mato Grosso do Sul", 1300),
    e("MA", "Maranhão", 1200),
    e("PB", "Paraíba", 1100),
    e("RN", "Rio Grande do Norte", 1000),
    e("AL", "Alagoas", 900),
    e("PI", "Piauí", 800),
    e("AM", "Amazonas", 700),
    e("SE", "Sergipe", 600),
    e("RO", "Rondônia", 500),
    e("TO", "Tocantins", 400),
    e("AC", "Acre", 300),
    e("AP", "Amapá", 200),
    e("RR", "Roraima", 100),
  ];
}

describe("compararRankingFrotaEstado", () => {
  it("ordena por frota desc e desempatada por sigla UF", () => {
    const lista = [
      e("RJ", "Rio de Janeiro", 100),
      e("PR", "Paraná", 100),
      e("SP", "São Paulo", 200),
    ];
    expect(
      [...lista].sort(compararRankingFrotaEstado).map((x) => x.uf),
    ).toEqual(["SP", "PR", "RJ"]);
  });
});

describe("estadosFrotaParecida", () => {
  const todos = rankingNacional();

  it("meio do ranking (SC): vizinhos balanceados por posição", () => {
    const atual = e("SC", "Santa Catarina", 2200);
    const r = estadosFrotaParecida(atual, todos, 6);
    // índice 5 → 3 acima + 3 abaixo: PR, RS, RJ | BA, GO, PE
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "PR",
      "RS",
      "RJ",
      "BA",
      "GO",
      "PE",
    ]);
    expect(r.vizinhas.map((v) => v.uf)).not.toContain("SC");
  });

  it("meio do ranking (GO): vizinhos balanceados por posição", () => {
    const atual = e("GO", "Goiás", 2000);
    const r = estadosFrotaParecida(atual, todos, 6);
    // índice 7 → 3 acima + 3 abaixo: RJ, SC, BA | PE, CE, MT
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "RJ",
      "SC",
      "BA",
      "PE",
      "CE",
      "MT",
    ]);
  });

  it("1º lugar (SP): completa com os abaixo", () => {
    const atual = e("SP", "São Paulo", 2700);
    const r = estadosFrotaParecida(atual, todos, 6);
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "MG",
      "PR",
      "RS",
      "RJ",
      "SC",
      "BA",
    ]);
  });

  it("último lugar (RR): completa com os acima", () => {
    const atual = e("RR", "Roraima", 100);
    const r = estadosFrotaParecida(atual, todos, 6);
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "AM",
      "SE",
      "RO",
      "TO",
      "AC",
      "AP",
    ]);
  });

  it("gera lista e hash para Comparar com semelhantes", () => {
    const atual = e("SC", "Santa Catarina", 2200);
    const r = estadosFrotaParecida(atual, todos);
    // |2300-2200|=100 (RJ) e |2100-2200|=100 (BA); empate por frota desc → RJ, BA
    expect(r.paraComparar.map((v) => v.uf)).toEqual(["RJ", "BA"]);
    expect(r.compararSemelhantes).toBe(hashCompararEstados(["SC", "RJ", "BA"]));
    expect(r.compararSemelhantes!.startsWith("#/comparar/estados?itens=")).toBe(
      true,
    );
  });

  it("UF ausente do ranking retorna lista vazia", () => {
    const r = estadosFrotaParecida(e("XX", "Desconhecida", 1), todos);
    expect(r).toEqual({
      vizinhas: [],
      paraComparar: [],
      compararSemelhantes: null,
    });
  });

  it("com uma só UF retorna lista vazia", () => {
    const sozinha = [e("SP", "São Paulo", 2700)];
    expect(estadosFrotaParecida(sozinha[0]!, sozinha)).toEqual({
      vizinhas: [],
      paraComparar: [],
      compararSemelhantes: null,
    });
  });
});

describe("estadosMaisProximosPorFrota", () => {
  it("prioriza menor |Δ frota|", () => {
    const atual = e("SC", "Santa Catarina", 500);
    const proximos = estadosMaisProximosPorFrota(atual, [
      atual,
      e("GO", "Goiás", 510),
      e("RR", "Roraima", 100),
      e("BA", "Bahia", 505),
    ]);
    expect(proximos.map((p) => p.uf)).toEqual(["BA", "GO"]);
  });
});
