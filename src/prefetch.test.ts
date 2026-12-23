import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CHAVES_PREFETCH_OCIOSO,
  chavePrefetchDeHref,
  chavesPrefetchedParaTestes,
  devePrefetch,
  loadersPadrao,
  prefetchChave,
  resetPrefetchParaTestes,
  SELETOR_LINKS_PREFETCH,
  type ChavePrefetch,
  type PrefetchLoader,
} from "./prefetch";

afterEach(() => {
  resetPrefetchParaTestes();
});

describe("devePrefetch", () => {
  it("permite sem info de conexão", () => {
    expect(devePrefetch(null)).toBe(true);
    expect(devePrefetch(undefined)).toBe(true);
    expect(devePrefetch({})).toBe(true);
  });

  it("bloqueia saveData", () => {
    expect(devePrefetch({ saveData: true })).toBe(false);
    expect(devePrefetch({ saveData: false, effectiveType: "4g" })).toBe(true);
  });

  it("bloqueia 2g e slow-2g", () => {
    expect(devePrefetch({ effectiveType: "2g" })).toBe(false);
    expect(devePrefetch({ effectiveType: "slow-2g" })).toBe(false);
    expect(devePrefetch({ effectiveType: "3g" })).toBe(true);
    expect(devePrefetch({ effectiveType: "4g" })).toBe(true);
  });
});

describe("chavePrefetchDeHref", () => {
  it("mapeia as rotas principais do nav", () => {
    expect(chavePrefetchDeHref("#/brasil")).toBe("brasil");
    expect(chavePrefetchDeHref("#/ranking")).toBe("ranking");
    expect(chavePrefetchDeHref("#/rankings")).toBe("ranking");
    expect(chavePrefetchDeHref("#/exclusivos")).toBe("exclusivos");
    expect(chavePrefetchDeHref("#/comparar")).toBe("comparar");
    expect(chavePrefetchDeHref("#/pesquisa")).toBe("pesquisa");
    expect(chavePrefetchDeHref("#/pesquisa?cor=vermelha")).toBe("pesquisa");
    expect(chavePrefetchDeHref("#/favoritos")).toBe("favoritos");
    expect(chavePrefetchDeHref("#/destaques")).toBe("destaques");
    expect(chavePrefetchDeHref("#/sobre")).toBe("sobre");
  });

  it("mapeia rankings territoriais e o atalho Ver ranking", () => {
    expect(chavePrefetchDeHref("#/ranking/municipios")).toBe(
      "ranking-municipios",
    );
    expect(chavePrefetchDeHref("#/rankings/municipios/")).toBe(
      "ranking-municipios",
    );
    expect(chavePrefetchDeHref("#/ranking/estados")).toBe("ranking-estados");
    expect(chavePrefetchDeHref("#/rankings/estados")).toBe("ranking-estados");
  });

  it("ignora mapa e rotas sem prefetch dedicado", () => {
    expect(chavePrefetchDeHref("#/")).toBeNull();
    expect(chavePrefetchDeHref("#/municipio/3550308")).toBeNull();
    expect(chavePrefetchDeHref("#/ranking/sp")).toBeNull();
  });

  it("aceita URL absoluta com hash", () => {
    expect(chavePrefetchDeHref("https://exemplo/quantos-carros/#/brasil")).toBe(
      "brasil",
    );
    expect(
      chavePrefetchDeHref("https://exemplo/quantos-carros/#/favoritos"),
    ).toBe("favoritos");
  });
});

describe("loadersPadrao", () => {
  it("expõe um loader por chave de prefetch", () => {
    const loaders = loadersPadrao();
    const chaves: ChavePrefetch[] = [
      "brasil",
      "ranking",
      "ranking-municipios",
      "ranking-estados",
      "exclusivos",
      "comparar",
      "pesquisa",
      "favoritos",
      "destaques",
      "sobre",
      "busca-global",
    ];
    for (const chave of chaves) {
      expect(typeof loaders[chave]).toBe("function");
    }
  });

  it("lista ociosa cobre o nav principal sem repetir mapa", () => {
    expect(CHAVES_PREFETCH_OCIOSO).toContain("pesquisa");
    expect(CHAVES_PREFETCH_OCIOSO).toContain("favoritos");
    expect(CHAVES_PREFETCH_OCIOSO).toContain("busca-global");
    expect(CHAVES_PREFETCH_OCIOSO).not.toContain("destaques");
    expect(SELETOR_LINKS_PREFETCH).toContain("#ver-ranking");
    expect(SELETOR_LINKS_PREFETCH).toContain("#rodape");
  });
});

describe("prefetchChave", () => {
  it("deduplica: cada chave dispara o loader no máximo uma vez", async () => {
    const loader = vi.fn<PrefetchLoader>(() => Promise.resolve("ok"));
    expect(
      prefetchChave("brasil", {
        loaders: { brasil: loader },
        conexao: { effectiveType: "4g" },
      }),
    ).toBe(true);
    expect(
      prefetchChave("brasil", {
        loaders: { brasil: loader },
        conexao: { effectiveType: "4g" },
      }),
    ).toBe(false);
    await vi.waitFor(() => expect(loader).toHaveBeenCalledTimes(1));
    expect(chavesPrefetchedParaTestes().has("brasil")).toBe(true);
  });

  it("não dispara em saveData ou 2g", () => {
    const loader = vi.fn<PrefetchLoader>(() => Promise.resolve());
    expect(
      prefetchChave("ranking", {
        loaders: { ranking: loader },
        conexao: { saveData: true },
      }),
    ).toBe(false);
    expect(
      prefetchChave("ranking", {
        loaders: { ranking: loader },
        conexao: { effectiveType: "slow-2g" },
      }),
    ).toBe(false);
    expect(loader).not.toHaveBeenCalled();
    expect(chavesPrefetchedParaTestes().size).toBe(0);
  });

  it("aquece JSON de índice só nas rotas que dependem dele", async () => {
    const chunk = vi.fn(() => Promise.resolve());
    const indiceMm = vi.fn(() => Promise.resolve("mm"));
    const nacionalDim = vi.fn(() => Promise.resolve("dim"));

    prefetchChave("ranking", {
      loaders: { ranking: chunk },
      aquecedores: { indiceMm, nacionalDim },
      conexao: {},
    });
    await vi.waitFor(() => expect(indiceMm).toHaveBeenCalledTimes(1));
    expect(nacionalDim).not.toHaveBeenCalled();

    resetPrefetchParaTestes();
    indiceMm.mockClear();
    nacionalDim.mockClear();

    prefetchChave("brasil", {
      loaders: { brasil: chunk },
      aquecedores: { indiceMm, nacionalDim },
      conexao: {},
    });
    await vi.waitFor(() => expect(nacionalDim).toHaveBeenCalledTimes(1));
    expect(indiceMm).not.toHaveBeenCalled();
  });

  it("silencia erros do loader e do aquecedor", async () => {
    const loader = vi.fn(() => Promise.reject(new Error("rede")));
    const indiceMm = vi.fn(() => Promise.reject(new Error("json")));
    expect(() =>
      prefetchChave("exclusivos", {
        loaders: { exclusivos: loader },
        aquecedores: { indiceMm },
        conexao: {},
      }),
    ).not.toThrow();
    await vi.waitFor(() => expect(loader).toHaveBeenCalledTimes(1));
    expect(chavesPrefetchedParaTestes().has("exclusivos")).toBe(true);
    // Segunda chamada continua deduplicada mesmo após falha.
    expect(
      prefetchChave("exclusivos", {
        loaders: { exclusivos: loader },
        conexao: {},
      }),
    ).toBe(false);
  });
});
