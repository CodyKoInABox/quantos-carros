import { describe, expect, it } from "vitest";
import { MAX_ITENS, hashCompararRegioes } from "./comparar-mm-rotas";
import {
  LIMITE_COMPARAR_REGIOES,
  compararRankingFrotaRegiao,
  outrasRegioesDoBrasilPorFrota,
  regioesMaisProximasPorFrota,
  type RegiaoFrota,
} from "./regioes-parecidas";

function r(slug: string, nome: string, total: number): RegiaoFrota {
  return { slug, nome, total };
}

/** As 5 grandes regiões com frotas fictícias (Sudeste > Sul > Nordeste > Centro-Oeste > Norte). */
function cincoRegioes(): RegiaoFrota[] {
  return [
    r("sudeste", "Sudeste", 50_000_000),
    r("sul", "Sul", 25_000_000),
    r("nordeste", "Nordeste", 20_000_000),
    r("centro-oeste", "Centro-Oeste", 12_000_000),
    r("norte", "Norte", 5_000_000),
  ];
}

describe("compararRankingFrotaRegiao", () => {
  it("ordena por frota desc e desempatada por slug", () => {
    const lista = [
      r("sul", "Sul", 100),
      r("sudeste", "Sudeste", 100),
      r("norte", "Norte", 200),
    ];
    expect(
      [...lista].sort(compararRankingFrotaRegiao).map((x) => x.slug),
    ).toEqual(["norte", "sudeste", "sul"]);
  });
});

describe("outrasRegioesDoBrasilPorFrota", () => {
  const todas = cincoRegioes();

  it("exclui a região atual e ordena as outras 4 por frota desc", () => {
    const atual = r("sul", "Sul", 25_000_000);
    const out = outrasRegioesDoBrasilPorFrota(atual, todas);
    expect(out.outras).toHaveLength(4);
    expect(out.outras.map((x) => x.slug)).toEqual([
      "sudeste",
      "nordeste",
      "centro-oeste",
      "norte",
    ]);
    expect(out.outras.map((x) => x.slug)).not.toContain("sul");
  });

  it("1ª em frota (Sudeste): as outras 4 seguem o ranking", () => {
    const atual = r("sudeste", "Sudeste", 50_000_000);
    const out = outrasRegioesDoBrasilPorFrota(atual, todas);
    expect(out.outras.map((x) => x.slug)).toEqual([
      "sul",
      "nordeste",
      "centro-oeste",
      "norte",
    ]);
  });

  it("última em frota (Norte): as outras 4 seguem o ranking", () => {
    const atual = r("norte", "Norte", 5_000_000);
    const out = outrasRegioesDoBrasilPorFrota(atual, todas);
    expect(out.outras.map((x) => x.slug)).toEqual([
      "sudeste",
      "sul",
      "nordeste",
      "centro-oeste",
    ]);
  });

  it("seleciona até LIMITE_COMPARAR_REGIOES vizinhas e monta hash de comparação", () => {
    expect(MAX_ITENS).toBe(3);
    expect(LIMITE_COMPARAR_REGIOES).toBe(2);

    const atual = r("sul", "Sul", 25_000_000);
    const out = outrasRegioesDoBrasilPorFrota(atual, todas);
    // |50M-25M|=25M (SE), |20M-25M|=5M (NE), |12M-25M|=13M (CO), |5M-25M|=20M (N)
    // → Nordeste, Centro-Oeste
    expect(out.paraComparar.map((x) => x.slug)).toEqual([
      "nordeste",
      "centro-oeste",
    ]);
    expect(out.paraComparar).toHaveLength(LIMITE_COMPARAR_REGIOES);
    expect(out.compararRegioes).toBe(
      hashCompararRegioes(["sul", "nordeste", "centro-oeste"]),
    );
    expect(out.compararRegioes!.startsWith("#/comparar/regioes?itens=")).toBe(
      true,
    );
    // Não inclui as 5: o comparador aceita no máximo MAX_ITENS.
    expect(out.compararRegioes!.split(",")).toHaveLength(MAX_ITENS);
  });

  it("slug ausente do conjunto retorna listas vazias", () => {
    expect(
      outrasRegioesDoBrasilPorFrota(r("xyz", "Desconhecida", 1), todas),
    ).toEqual({
      outras: [],
      paraComparar: [],
      compararRegioes: null,
    });
  });

  it("com uma só região retorna listas vazias", () => {
    const sozinha = [r("sul", "Sul", 25_000_000)];
    expect(outrasRegioesDoBrasilPorFrota(sozinha[0]!, sozinha)).toEqual({
      outras: [],
      paraComparar: [],
      compararRegioes: null,
    });
  });

  it("normaliza slug em maiúsculas", () => {
    const out = outrasRegioesDoBrasilPorFrota(
      r("NORDESTE", "Nordeste", 20_000_000),
      todas,
    );
    expect(out.outras.map((x) => x.slug)).not.toContain("nordeste");
    expect(out.outras).toHaveLength(4);
  });
});

describe("regioesMaisProximasPorFrota", () => {
  it("prioriza menor |Δ frota|", () => {
    const atual = r("sul", "Sul", 500);
    const proximas = regioesMaisProximasPorFrota(atual, [
      atual,
      r("nordeste", "Nordeste", 510),
      r("norte", "Norte", 100),
      r("centro-oeste", "Centro-Oeste", 505),
    ]);
    expect(proximas.map((p) => p.slug)).toEqual(["centro-oeste", "nordeste"]);
  });
});
