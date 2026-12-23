import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buscarJson,
  carregarDados,
  resetBuscarJsonParaTestes,
  tamanhoCacheJsonResolvidoParaTestes,
} from "./dados";
import {
  carregarMetaDim,
  carregarNacionalDim,
  carregarUfDim,
  resetCacheDadosDimParaTestes,
  tamanhoCacheDadosDimParaTestes,
} from "./dados-dim";
import {
  carregarJsonMm,
  resetCacheDadosMmParaTestes,
  tamanhoCacheDadosMmParaTestes,
} from "./dados-mm";

afterEach(() => {
  resetBuscarJsonParaTestes();
  resetCacheDadosDimParaTestes();
  resetCacheDadosMmParaTestes();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubFetch(payload: unknown, status = 200) {
  const fetchMock = vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("buscarJson — deduplicação em voo", () => {
  it("duas chamadas simultâneas disparam um único fetch", async () => {
    const fetchMock = stubFetch({ ok: true });
    const a = buscarJson<{ ok: boolean }>("municipios.json");
    const b = buscarJson<{ ok: boolean }>("municipios.json");
    const [ra, rb] = await Promise.all([a, b]);
    expect(ra).toEqual({ ok: true });
    expect(rb).toBe(ra);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reusa JSON resolvido em memória sem novo fetch", async () => {
    const fetchMock = stubFetch({ n: 1 });
    const a = await buscarJson<{ n: number }>("meta.json");
    const b = await buscarJson<{ n: number }>("meta.json");
    expect(a).toEqual({ n: 1 });
    expect(b).toBe(a);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tamanhoCacheJsonResolvidoParaTestes()).toBe(1);
  });

  it("com cacheResolvido:false não retém sucesso (só em voo)", async () => {
    const fetchMock = stubFetch({ x: 1 });
    await buscarJson("mm/indice.json", { cacheResolvido: false });
    expect(tamanhoCacheJsonResolvidoParaTestes()).toBe(0);
    await buscarJson("mm/indice.json", { cacheResolvido: false });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("remove do cache em HTTP não-OK e permite retry", async () => {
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

    await expect(buscarJson("mm/indice.json")).rejects.toThrow(/503/);
    expect(tamanhoCacheJsonResolvidoParaTestes()).toBe(0);
    const ok = await buscarJson<{ retry: boolean }>("mm/indice.json");
    expect(ok).toEqual({ retry: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("remove do cache quando fetch rejeita (rede) e permite retry", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(buscarJson("frota/2026-10.json")).rejects.toThrow(
      /Failed to fetch/,
    );
    expect(tamanhoCacheJsonResolvidoParaTestes()).toBe(0);
    await expect(buscarJson("frota/2026-10.json")).resolves.toEqual({
      ok: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejeição concorrente compartilhada limpa e permite retry", async () => {
    const d = deferred<Response>();
    const fetchMock = vi.fn(() => d.promise);
    vi.stubGlobal("fetch", fetchMock);

    const a = buscarJson("topo.json");
    const b = buscarJson("topo.json");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    d.reject(new TypeError("offline"));
    await expect(a).rejects.toThrow(/offline/);
    await expect(b).rejects.toThrow(/offline/);
    expect(tamanhoCacheJsonResolvidoParaTestes()).toBe(0);

    stubFetch({ topo: true });
    await expect(buscarJson("topo.json")).resolves.toEqual({ topo: true });
  });
});

describe("carregarDados — deduplicação em voo", () => {
  function stubDadosOk() {
    return vi.fn(async (url: string) => {
      const u = String(url);
      if (u.endsWith("meta.json"))
        return {
          ok: true,
          status: 200,
          json: async () => ({ mes_referencia: "2026-10" }),
        };
      if (u.includes("municipios.json"))
        return { ok: true, status: 200, json: async () => ({}) };
      if (u.includes("frota/"))
        return {
          ok: true,
          status: 200,
          json: async () => ({ mes: "2026-10", colunas: [], municipios: {} }),
        };
      if (u.includes("municipios.topo.json"))
        return {
          ok: true,
          status: 200,
          json: async () => ({
            type: "Topology",
            arcs: [],
            objects: {
              municipios: { type: "GeometryCollection", geometries: [] },
            },
          }),
        };
      return { ok: false, status: 404, json: async () => ({}) };
    });
  }

  it("chamadas paralelas compartilham a mesma Promise", async () => {
    const fetchMock = stubDadosOk();
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([carregarDados(), carregarDados()]);
    expect(a).toBe(b);
    expect(a.meta.mes_referencia).toBe("2026-10");
    // meta + 3 paralelos; segunda carregarDados não refetcha
    expect(fetchMock.mock.calls.length).toBe(4);
  });

  it("após erro limpa dadosPromise e retry reusa JSONs já ok", async () => {
    let falhouFrota = false;
    const fetchMock = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.endsWith("meta.json"))
        return {
          ok: true,
          status: 200,
          json: async () => ({ mes_referencia: "2026-10" }),
        };
      if (u.includes("municipios.json"))
        return { ok: true, status: 200, json: async () => ({ m: 1 }) };
      if (u.includes("frota/")) {
        if (!falhouFrota) {
          falhouFrota = true;
          return { ok: false, status: 503, json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ mes: "2026-10", colunas: [], municipios: {} }),
        };
      }
      if (u.includes("municipios.topo.json"))
        return {
          ok: true,
          status: 200,
          json: async () => ({
            type: "Topology",
            arcs: [],
            objects: {
              municipios: { type: "GeometryCollection", geometries: [] },
            },
          }),
        };
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(carregarDados()).rejects.toThrow(/503/);
    const ok = await carregarDados();
    expect(ok.meta.mes_referencia).toBe("2026-10");
    // 1ª tentativa: meta + municipios + frota(fail) + topo (Promise.all)
    // 2ª: meta/municipios/topo do cache resolvido; só frota refetch
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.filter((u) => u.endsWith("meta.json"))).toHaveLength(1);
    expect(urls.filter((u) => u.includes("frota/"))).toHaveLength(2);
  });
});

describe("dados-dim / dados-mm — deduplicação em voo", () => {
  it("carregarNacionalDim e carregarMetaDim deduplicam", async () => {
    const fetchMock = stubFetch({ mes: "2026-10" });
    const [a, b] = await Promise.all([
      carregarNacionalDim(),
      carregarNacionalDim(),
    ]);
    expect(a).toBe(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resetBuscarJsonParaTestes();
    resetCacheDadosDimParaTestes();
    const fetch2 = stubFetch({ dimensoes: {} });
    const [c, d] = await Promise.all([carregarMetaDim(), carregarMetaDim()]);
    expect(c).toBe(d);
    expect(fetch2).toHaveBeenCalledTimes(1);
  });

  it("carregarJsonMm deduplica mm/indice e mm/marcas", async () => {
    const fetchMock = stubFetch({ marcas: [] });
    const [a, b] = await Promise.all([
      carregarJsonMm("mm/indice.json"),
      carregarJsonMm("mm/indice.json"),
    ]);
    expect(a).toBe(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resetBuscarJsonParaTestes();
    resetCacheDadosMmParaTestes();
    const fetch2 = stubFetch({ marca: 1 });
    const [c, d] = await Promise.all([
      carregarJsonMm("mm/marcas/fiat.json"),
      carregarJsonMm("mm/marcas/fiat.json"),
    ]);
    expect(c).toBe(d);
    expect(fetch2).toHaveBeenCalledTimes(1);
  });

  it("mm remove em voo após fetch rejeitado e permite retry", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ retry: true }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(carregarJsonMm("mm/marcas/fiat.json")).rejects.toThrow(
      /network down/,
    );
    expect(tamanhoCacheDadosMmParaTestes()).toBe(0);
    const ok = await carregarJsonMm<{ retry: boolean }>("mm/marcas/fiat.json");
    expect(ok).toEqual({ retry: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(tamanhoCacheDadosMmParaTestes()).toBe(1);
  });

  it("dim remove em voo após HTTP erro e permite retry", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ uf: "RJ", municipios: {} }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(carregarUfDim("RJ")).rejects.toThrow(/502/);
    expect(tamanhoCacheDadosDimParaTestes()).toBe(0);
    const ok = await carregarUfDim("RJ");
    expect(ok).toEqual({ uf: "RJ", municipios: {} });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(tamanhoCacheDadosDimParaTestes()).toBe(1);
  });
});
