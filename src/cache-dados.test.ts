import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CAPACIDADE_CACHE_DIM,
  CAPACIDADE_CACHE_MM,
  CacheLruAssincrono,
  devePrefetch,
  lerConexao,
} from "./cache-dados";
import {
  carregarJsonMm,
  resetCacheDadosMmParaTestes,
  tamanhoCacheDadosMmParaTestes,
} from "./dados-mm";
import {
  carregarUfDim,
  resetCacheDadosDimParaTestes,
  tamanhoCacheDadosDimParaTestes,
} from "./dados-dim";
import { resetBuscarJsonParaTestes } from "./dados";
import {
  prefetchChave,
  resetPrefetchParaTestes,
  type PrefetchLoader,
} from "./prefetch";

afterEach(() => {
  resetBuscarJsonParaTestes();
  resetCacheDadosMmParaTestes();
  resetCacheDadosDimParaTestes();
  resetPrefetchParaTestes();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("CacheLruAssincrono — deduplicação em voo", () => {
  it("chamadas concorrentes da mesma chave disparam carregar uma vez", async () => {
    const cache = new CacheLruAssincrono<number>(4);
    const d = deferred<number>();
    const carregar = vi.fn(() => d.promise);

    const a = cache.obter("x", carregar);
    const b = cache.obter("x", carregar);
    expect(carregar).toHaveBeenCalledTimes(1);

    d.resolve(42);
    await expect(Promise.all([a, b])).resolves.toEqual([42, 42]);
    expect(cache.tamanho).toBe(1);
  });

  it("chaves distintas não compartilham a Promise", async () => {
    const cache = new CacheLruAssincrono<string>(4);
    const carregar = vi.fn(async (chave: string) => chave);
    const [a, b] = await Promise.all([
      cache.obter("a", () => carregar("a")),
      cache.obter("b", () => carregar("b")),
    ]);
    expect(a).toBe("a");
    expect(b).toBe("b");
    expect(carregar).toHaveBeenCalledTimes(2);
  });
});

describe("CacheLruAssincrono — eviction LRU", () => {
  it("expulsa a menos recentemente usada ao estourar a capacidade", async () => {
    const cache = new CacheLruAssincrono<string>(2);
    await cache.obter("a", async () => "A");
    await cache.obter("b", async () => "B");
    expect(cache.chaves()).toEqual(["a", "b"]);

    await cache.obter("c", async () => "C");
    expect(cache.tem("a")).toBe(false);
    expect(cache.chaves()).toEqual(["b", "c"]);
  });

  it("hit promove a chave (ordem de acesso)", async () => {
    const cache = new CacheLruAssincrono<string>(2);
    await cache.obter("a", async () => "A");
    await cache.obter("b", async () => "B");
    // Reacesso de "a" → "b" vira a mais antiga.
    await expect(cache.obter("a", async () => "NOVO")).resolves.toBe("A");
    await cache.obter("c", async () => "C");
    expect(cache.tem("b")).toBe(false);
    expect(cache.tem("a")).toBe(true);
    expect(cache.tem("c")).toBe(true);
  });

  it("capacidade mínima é 1", async () => {
    const cache = new CacheLruAssincrono<number>(0);
    expect(cache.capacidade).toBe(1);
    await cache.obter("a", async () => 1);
    await cache.obter("b", async () => 2);
    expect(cache.tamanho).toBe(1);
    expect(cache.tem("a")).toBe(false);
    expect(cache.tem("b")).toBe(true);
  });
});

describe("CacheLruAssincrono — limpeza após rejeição", () => {
  it("remove entrada em voo e permite retry limpo", async () => {
    const cache = new CacheLruAssincrono<string>(4);
    const carregar = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("rede"))
      .mockResolvedValueOnce("ok");

    await expect(cache.obter("k", carregar)).rejects.toThrow("rede");
    expect(cache.tem("k")).toBe(false);
    expect(cache.tamanho).toBe(0);

    await expect(cache.obter("k", carregar)).resolves.toBe("ok");
    expect(carregar).toHaveBeenCalledTimes(2);
    expect(cache.tamanho).toBe(1);
  });

  it("rejeição concorrente compartilhada limpa uma vez só", async () => {
    const cache = new CacheLruAssincrono<number>(4);
    const d = deferred<number>();
    const carregar = vi.fn(() => d.promise);
    const a = cache.obter("x", carregar);
    const b = cache.obter("x", carregar);
    d.reject(new Error("falhou"));
    await expect(a).rejects.toThrow("falhou");
    await expect(b).rejects.toThrow("falhou");
    expect(cache.tem("x")).toBe(false);

    await expect(cache.obter("x", async () => 7)).resolves.toBe(7);
  });

  it("sucesso antigo após limpar()+nova geração não sobrescreve o LRU", async () => {
    const cache = new CacheLruAssincrono<string>(4);
    const d1 = deferred<string>();
    const d2 = deferred<string>();
    const p1 = cache.obter("k", () => d1.promise);
    cache.limpar();
    const p2 = cache.obter("k", () => d2.promise);
    d1.resolve("velho");
    d2.resolve("novo");
    await expect(p1).resolves.toBe("velho");
    await expect(p2).resolves.toBe("novo");
    await expect(cache.obter("k", async () => "outro")).resolves.toBe("novo");
    expect(cache.tamanho).toBe(1);
  });
});

describe("devePrefetch / lerConexao — Save-Data e 2G", () => {
  it("permite sem conexão ou em 3g/4g", () => {
    expect(devePrefetch(null)).toBe(true);
    expect(devePrefetch(undefined)).toBe(true);
    expect(devePrefetch({})).toBe(true);
    expect(devePrefetch({ effectiveType: "3g" })).toBe(true);
    expect(devePrefetch({ effectiveType: "4g", saveData: false })).toBe(true);
  });

  it("bloqueia saveData e effectiveType 2g/slow-2g", () => {
    expect(devePrefetch({ saveData: true })).toBe(false);
    expect(devePrefetch({ effectiveType: "2g" })).toBe(false);
    expect(devePrefetch({ effectiveType: "slow-2g" })).toBe(false);
    expect(devePrefetch({ saveData: true, effectiveType: "4g" })).toBe(false);
  });

  it("lerConexao lê navigator.connection", () => {
    expect(lerConexao({ connection: { saveData: true } })).toEqual({
      saveData: true,
    });
    expect(lerConexao({ connection: null })).toBeNull();
    expect(lerConexao(null)).toBeNull();
    expect(lerConexao(undefined)).toBeNull();
  });
});

describe("prefetch — respeito a Save-Data / slow-2g", () => {
  it("não dispara loader com saveData ou slow-2g", () => {
    const loader = vi.fn<PrefetchLoader>(() => Promise.resolve());
    expect(
      prefetchChave("brasil", {
        loaders: { brasil: loader },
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
  });

  it("dispara em 4g sem saveData", async () => {
    const loader = vi.fn<PrefetchLoader>(() => Promise.resolve("ok"));
    expect(
      prefetchChave("pesquisa", {
        loaders: { pesquisa: loader },
        conexao: { effectiveType: "4g" },
      }),
    ).toBe(true);
    await vi.waitFor(() => expect(loader).toHaveBeenCalledTimes(1));
  });
});

describe("integração mm/dim — LRU + dedupe", () => {
  it("capacidades padrão são seguras para mobile", () => {
    expect(CAPACIDADE_CACHE_MM).toBe(48);
    expect(CAPACIDADE_CACHE_DIM).toBe(32);
  });

  it("carregarJsonMm deduplica e guarda no LRU", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ marcas: [] }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([
      carregarJsonMm("mm/indice.json"),
      carregarJsonMm("mm/indice.json"),
    ]);
    expect(a).toBe(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tamanhoCacheDadosMmParaTestes()).toBe(1);

    // Hit de cache: sem novo fetch.
    await carregarJsonMm("mm/indice.json");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("carregarUfDim deduplica por UF", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ uf: "SP", municipios: {} }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([
      carregarUfDim("SP"),
      carregarUfDim("SP"),
    ]);
    expect(a).toBe(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tamanhoCacheDadosDimParaTestes()).toBe(1);
  });

  it("mm remove em voo após erro e permite retry", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ retry: true }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(carregarJsonMm("mm/marcas/fiat.json")).rejects.toThrow(/503/);
    expect(tamanhoCacheDadosMmParaTestes()).toBe(0);
    const ok = await carregarJsonMm<{ retry: boolean }>("mm/marcas/fiat.json");
    expect(ok).toEqual({ retry: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("hit de cache mm após sucesso não refetcha (prefetch + clique)", async () => {
    const fetchMock = stubFetchMm({ marcas: [1] });
    const prefetched = carregarJsonMm("mm/indice.json");
    const clicked = carregarJsonMm("mm/indice.json");
    const [a, b] = await Promise.all([prefetched, clicked]);
    expect(a).toBe(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await carregarJsonMm("mm/indice.json");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

function stubFetchMm(payload: unknown) {
  const fetchMock = vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => payload,
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
