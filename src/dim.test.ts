import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  decodificarDimensoes,
  lerDensa,
  lerSequencias,
  participacao,
  razaoParticipacao,
  resumirAnosDim,
  soma,
  textoRazao,
} from "./dim";
import type { MetaDim, UfDim } from "./dim";

const ler = <T>(p: string) =>
  JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")) as T;

describe("lerSequencias", () => {
  it("expande sequências de anos consecutivos", () => {
    const m = lerSequencias([0, 1, 5, 1990, 3, 1, 2, 3, 2000, 1, 7]);
    expect([...m]).toEqual([
      [0, 5],
      [1990, 1],
      [1991, 2],
      [1992, 3],
      [2000, 7],
    ]);
  });

  it("aceita lista vazia", () => {
    expect(lerSequencias([]).size).toBe(0);
  });

  it("rejeita sequência truncada", () => {
    expect(() => lerSequencias([1990, 3, 1])).toThrow();
    expect(() => lerSequencias([1990])).toThrow();
    expect(() => lerSequencias([1990, 0])).toThrow();
  });
});

describe("lerDensa", () => {
  const cats = [
    { slug: "a", rotulo: "A" },
    { slug: "b", rotulo: "B" },
  ];
  it("associa cada valor ao slug na mesma ordem", () => {
    expect([...lerDensa([3, 4], cats)]).toEqual([
      ["a", 3],
      ["b", 4],
    ]);
  });
  it("rejeita tamanho diferente", () => {
    expect(() => lerDensa([1], cats)).toThrow();
  });
});

describe("arquivos reais de dim/uf", () => {
  const meta = ler<MetaDim>("../public/data/dim/meta.json");

  it("decodifica São Paulo com totais iguais entre as dimensões", () => {
    const sp = ler<UfDim>("../public/data/dim/uf/SP.json");
    const d = decodificarDimensoes(meta, sp.municipios["3550308"]);
    expect(d).not.toBeNull();
    const total = soma(d!.categorias.cor!.values());
    expect(total).toBeGreaterThan(10_000_000);
    for (const dim of ["combustivel", "potencia", "especie", "eixos"])
      expect(soma(d!.categorias[dim]!.values())).toBe(total);
    expect(soma(d!.anos.ano_fabricacao!.values())).toBe(total);
    expect(soma(d!.anos.ano_modelo!.values())).toBe(total);
    expect(d!.categorias.cor!.size).toBe(
      meta.dimensoes.cor!.categorias!.length,
    );
  });

  it("decodifica todos os municípios do DF", () => {
    const df = ler<UfDim>("../public/data/dim/uf/DF.json");
    for (const bruto of Object.values(df.municipios)) {
      const d = decodificarDimensoes(meta, bruto)!;
      expect(soma(d.anos.ano_fabricacao!.values())).toBe(
        soma(d.categorias.combustivel!.values()),
      );
    }
  });

  it("devolve null para município ausente", () => {
    expect(decodificarDimensoes(meta, undefined)).toBeNull();
  });
});

describe("participação e comparação", () => {
  it("calcula participação", () => {
    expect(participacao(1, 4)).toBe(0.25);
    expect(participacao(1, 0)).toBeNull();
  });

  it("calcula a razão entre participações", () => {
    expect(razaoParticipacao(20, 100, 10, 100)).toBe(2);
    expect(razaoParticipacao(5, 100, 10, 100)).toBe(0.5);
    expect(razaoParticipacao(5, 100, 0, 100)).toBeNull();
    expect(razaoParticipacao(5, 0, 1, 100)).toBeNull();
  });

  it("descreve a razão em português", () => {
    expect(textoRazao(null)).toBe("–");
    expect(textoRazao(1)).toBe("parecido");
    expect(textoRazao(2)).toBe("2,0× mais comum");
    expect(textoRazao(0.5)).toBe("2,0× menos comum");
    expect(textoRazao(0)).toBe("nenhum aqui");
  });

  it("soma valores", () => {
    expect(soma([1, 2, 3])).toBe(6);
  });
});

describe("resumirAnosDim", () => {
  it("acha ano mais comum, mediana e sem ano", () => {
    const r = resumirAnosDim(
      new Map([
        [0, 4],
        [2000, 1],
        [2010, 5],
        [2020, 2],
      ]),
    );
    expect(r).toEqual({
      total: 8,
      semAno: 4,
      anoMaisComum: 2010,
      mediana: 2010,
    });
  });

  it("lida com mapa vazio", () => {
    expect(resumirAnosDim(undefined)).toEqual({
      total: 0,
      semAno: 0,
      anoMaisComum: null,
      mediana: null,
    });
  });
});
