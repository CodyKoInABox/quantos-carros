import { afterEach, describe, expect, it } from "vitest";
import {
  aplicarIndicadorCache,
  chaveBaseCamada,
  chavePinturaIndicador,
  CLASSE_CACHE_HIT,
  CLASSE_CACHE_INDICADOR,
  CLASSE_CACHE_MISS,
  consultarPinturaIndicador,
  criarCacheLru,
  htmlIndicadorCache,
  obterPinturaIndicador,
  resetCacheIndicadorParaTestes,
  tamanhoCacheIndicadorParaTestes,
  TEXTO_CACHE_HIT,
  TEXTO_CACHE_MISS,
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

  it("consultarPinturaIndicador distingue miss e hit", () => {
    const base = new Map([["3550308", 50]]);
    const total = new Map([["3550308", 100]]);
    const chave = {
      base: chaveBaseCamada({ tipo: "CAMINHAO" }),
      metrica: "total" as const,
    };
    const miss = consultarPinturaIndicador(chave, base, municipios, total);
    expect(miss.doCache).toBe(false);
    const hit = consultarPinturaIndicador(chave, base, municipios, total);
    expect(hit.doCache).toBe(true);
    expect(hit.pintura).toBe(miss.pintura);
  });
});

describe("indicador discreto de cache (UX)", () => {
  it("htmlIndicadorCache monta status aria-live com hit/miss", () => {
    const hit = htmlIndicadorCache(true);
    expect(hit).toContain(CLASSE_CACHE_INDICADOR);
    expect(hit).toContain(CLASSE_CACHE_HIT);
    expect(hit).toContain(TEXTO_CACHE_HIT);
    expect(hit).toContain('role="status"');
    expect(hit).toContain('aria-live="polite"');

    const miss = htmlIndicadorCache(false);
    expect(miss).toContain(CLASSE_CACHE_MISS);
    expect(miss).toContain(TEXTO_CACHE_MISS);
  });

  it("aplicarIndicadorCache atualiza classes e texto", () => {
    const classes = new Set<string>();
    const attrs: Record<string, string> = {};
    let text: string | null = "";
    const el = {
      classList: {
        add(...tokens: string[]) {
          for (const t of tokens) classes.add(t);
        },
        remove(...tokens: string[]) {
          for (const t of tokens) classes.delete(t);
        },
        contains(token: string) {
          return classes.has(token);
        },
      },
      get textContent() {
        return text;
      },
      set textContent(v: string | null) {
        text = v;
      },
      setAttribute(n: string, v: string) {
        attrs[n] = v;
      },
      hidden: true,
    };
    aplicarIndicadorCache(el, false);
    expect(classes.has(CLASSE_CACHE_MISS)).toBe(true);
    expect(text).toBe(TEXTO_CACHE_MISS);
    aplicarIndicadorCache(el, true);
    expect(classes.has(CLASSE_CACHE_HIT)).toBe(true);
    expect(classes.has(CLASSE_CACHE_MISS)).toBe(false);
    expect(text).toBe(TEXTO_CACHE_HIT);
    expect(attrs.role).toBe("status");
    expect(el.hidden).toBe(false);
  });
});
