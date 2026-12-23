import { afterEach, describe, expect, it } from "vitest";
import {
  chaveBaseCamada,
  chavePinturaIndicador,
  criarCacheLru,
  obterPinturaIndicador,
  resetCacheIndicadorParaTestes,
  tamanhoCacheIndicadorParaTestes,
} from "./mapa-indicador-cache";
import type { Municipios } from "./dados";

afterEach(() => {
  resetCacheIndicadorParaTestes();
});

const municipios: Municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 500 },
  "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 0 },
};

describe("criarCacheLru", () => {
  it("expulsa a entrada menos recente ao estourar o limite", () => {
    const c = criarCacheLru<number>(2);
    c.set("a", 1);
    c.set("b", 2);
    expect(c.size()).toBe(2);
    c.set("c", 3);
    expect(c.has("a")).toBe(false);
    expect(c.get("b")).toBe(2);
    expect(c.get("c")).toBe(3);
  });

  it("get promove a chave (LRU)", () => {
    const c = criarCacheLru<string>(2);
    c.set("a", "A");
    c.set("b", "B");
    expect(c.get("a")).toBe("A"); // a vira a mais recente
    c.set("c", "C");
    expect(c.has("b")).toBe(false);
    expect(c.has("a")).toBe(true);
  });
});

describe("chaveBaseCamada / chavePinturaIndicador", () => {
  it("distingue tipo, dimensão, MM e métrica", () => {
    expect(chaveBaseCamada({ tipo: "AUTOMOVEL" })).toBe(
      "tipo:AUTOMOVEL|p:atual",
    );
    expect(
      chaveBaseCamada({
        tipo: "TOTAL",
        dimensao: { dim: "cor", valor: "branca" },
      }),
    ).toBe("dim:cor/branca|p:atual");
    expect(
      chaveBaseCamada({
        tipo: "TOTAL",
        veiculo: { marca: "fiat", modelo: "uno" },
      }),
    ).toBe("mm:fiat/uno|p:atual");
    expect(
      chavePinturaIndicador({
        base: "tipo:AUTOMOVEL|p:atual",
        metrica: "por1000",
      }),
    ).toBe("tipo:AUTOMOVEL|p:atual|m:por1000|c:7");
    expect(
      chavePinturaIndicador({
        base: "tipo:AUTOMOVEL|p:atual",
        metrica: "total",
      }),
    ).not.toBe(
      chavePinturaIndicador({
        base: "tipo:AUTOMOVEL|p:atual",
        metrica: "por1000",
      }),
    );
  });
});

describe("obterPinturaIndicador", () => {
  it("cacheia pintura: segunda chamada devolve a mesma referência", () => {
    const base = new Map([
      ["3550308", 100],
      ["3304557", 40],
      ["3106200", 10],
    ]);
    const total = new Map([
      ["3550308", 200],
      ["3304557", 80],
      ["3106200", 20],
    ]);
    const chave = {
      base: chaveBaseCamada({ tipo: "AUTOMOVEL" }),
      metrica: "por1000" as const,
    };
    const a = obterPinturaIndicador(chave, base, municipios, total);
    expect(tamanhoCacheIndicadorParaTestes()).toBe(1);
    const b = obterPinturaIndicador(chave, base, municipios, total);
    expect(b).toBe(a);
    expect(b.valores.get("3550308")).toBe(100);
    expect(b.limites.length).toBeGreaterThan(0);
    expect(b.cores.length).toBe(b.limites.length + 1);
    expect(Array.isArray(b.cor)).toBe(true);
  });

  it("métricas diferentes geram entradas distintas", () => {
    const base = new Map([
      ["3550308", 100],
      ["3304557", 40],
    ]);
    const total = new Map([
      ["3550308", 200],
      ["3304557", 80],
    ]);
    const totalP = obterPinturaIndicador(
      { base: chaveBaseCamada({ tipo: "AUTOMOVEL" }), metrica: "total" },
      base,
      municipios,
      total,
    );
    const pct = obterPinturaIndicador(
      { base: chaveBaseCamada({ tipo: "AUTOMOVEL" }), metrica: "pct" },
      base,
      municipios,
      total,
    );
    expect(totalP).not.toBe(pct);
    expect(totalP.valores.get("3550308")).toBe(100);
    expect(pct.valores.get("3550308")).toBe(50);
    expect(tamanhoCacheIndicadorParaTestes()).toBe(2);
  });

  it("voltar de por1000 → total → por1000 é hit de cache", () => {
    const base = new Map([["3550308", 50]]);
    const total = new Map([["3550308", 100]]);
    const kPor = {
      base: chaveBaseCamada({ tipo: "MOTOCICLETA" }),
      metrica: "por1000" as const,
    };
    const kTot = {
      base: chaveBaseCamada({ tipo: "MOTOCICLETA" }),
      metrica: "total" as const,
    };
    const p1 = obterPinturaIndicador(kPor, base, municipios, total);
    obterPinturaIndicador(kTot, base, municipios, total);
    const p2 = obterPinturaIndicador(kPor, base, municipios, total);
    expect(p2).toBe(p1);
  });
});
