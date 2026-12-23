import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarJson, carregarDados, resetBuscarJsonParaTestes } from "./dados";
import {
  carregarMetaDim,
  carregarNacionalDim,
  resetCacheDadosDimParaTestes,
} from "./dados-dim";
import { carregarJsonMm, resetCacheDadosMmParaTestes } from "./dados-mm";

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

  it("remove do cache em erro e permite retry", async () => {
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
    const ok = await buscarJson<{ retry: boolean }>("mm/indice.json");
    expect(ok).toEqual({ retry: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("carregarDados — deduplicação em voo", () => {
  it("chamadas paralelas compartilham a mesma Promise", async () => {
    const fetchMock = vi.fn(async (url: string) => {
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
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([carregarDados(), carregarDados()]);
    expect(a).toBe(b);
    expect(a.meta.mes_referencia).toBe("2026-10");
    // meta + 3 paralelos; segunda carregarDados não refetcha
    expect(fetchMock.mock.calls.length).toBe(4);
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
});
