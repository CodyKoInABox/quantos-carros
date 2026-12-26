import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { topModelosDaMarcaComparar } from "./comparar-mm";
import type { Dados } from "./dados";
import { decodificarBlocoMarca, decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";

const json = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const indice = decodificarIndice(json("mm/indice.json"));

const dados = {
  municipios: json("municipios.json"),
  frota: json("frota/" + indice.mes + ".json"),
  meta: json("meta.json"),
} as unknown as Dados;

function arquivo(marca: number) {
  const m = indice.marcas[marca]!;
  if (m.arquivo < 0)
    return decodificarBlocoMarca(marca, json("mm/marcas/" + m.slug + ".json"));
  const o = json<{ marcas: Record<string, never> }>(
    "mm/marcas/outras-" + m.arquivo + ".json",
  );
  return decodificarBlocoMarca(marca, o.marcas[String(marca)]!);
}

function raizCaptura(): {
  raiz: HTMLElement;
  html: () => string;
} {
  let html = "";
  const raiz = {
    get innerHTML() {
      return html;
    },
    set innerHTML(v: string) {
      html = v;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };
  return { raiz: raiz as unknown as HTMLElement, html: () => html };
}

vi.mock("./mm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./mm")>();
  return {
    ...actual,
    carregarIndice: (): Promise<IndiceMM> => Promise.resolve(indice),
    carregarMarca: (_ind: IndiceMM, marca: number) =>
      Promise.resolve(arquivo(marca)),
  };
});

describe("atalho modelos líderes no HTML do comparador de marcas", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { title: "" });
    vi.stubGlobal("window", {
      location: {
        search: "",
        pathname: "/",
        hash: "#/comparar/marcas?itens=fiat,volkswagen",
        href: "http://x/#/comparar/marcas?itens=fiat,volkswagen",
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("exibe Comparar modelos líderes com 2 marcas", async () => {
    const { renderizarComparadorMM } = await import("./pagina-comparar-mm");
    const { raiz, html } = raizCaptura();
    await renderizarComparadorMM(raiz, dados, "marcas", ["fiat", "volkswagen"]);
    const h = html();
    const fiat = indice.marcas.find((m) => m.slug === "fiat")!;
    const vw = indice.marcas.find((m) => m.slug === "volkswagen")!;
    const lFiat = topModelosDaMarcaComparar(indice, fiat.id, 1, true)[0]!;
    const lVw = topModelosDaMarcaComparar(indice, vw.id, 1, true)[0]!;
    expect(h).toContain('class="cmp-escalonar cmp-ux-escalonar"');
    expect(h).toContain(
      `Comparar modelos líderes (${lFiat.nome} × ${lVw.nome})`,
    );
    expect(h).toContain(
      `href="#/comparar/modelos?itens=fiat/${lFiat.slug},volkswagen/${lVw.slug}"`,
    );
    const atalho = h.match(
      /<a class="cmp-escalonar(?:\s[^"]*)?"[^>]*>[^<]*<\/a>/,
    )?.[0];
    expect(atalho).toBeTruthy();
    expect(atalho!).not.toContain("Sem modelo informado");
    expect(atalho!).toContain("Uno");
    expect(atalho!).toContain("Gol");
  });

  it("recolhe ações/sugestões em details fechado com comparação ativa (marcas)", async () => {
    const { renderizarComparadorMM } = await import("./pagina-comparar-mm");
    const { raiz, html } = raizCaptura();
    await renderizarComparadorMM(raiz, dados, "marcas", ["fiat", "volkswagen"]);
    const h = html();
    expect(h).toContain("Comparando:");
    expect(h).toContain("data-cmp-topo-mais");
    expect(h).not.toMatch(/<details class="cmp-topo-mais[^"]*"[^>]*\sopen/);
    expect(h).not.toContain("cmp-voltar-acoes");
    expect(h).toContain("Outras comparações");
    expect(h.indexOf("Comparando:")).toBeLessThan(
      h.indexOf("data-cmp-topo-mais"),
    );
    expect(h.indexOf("data-cmp-topo-mais")).toBeLessThan(
      h.indexOf("cmp-placar"),
    );
  });

  it("estado vazio de marcas: sugestões rápidas abertas fora do details", async () => {
    window.location.hash = "#/comparar/marcas";
    const { renderizarComparadorMM } = await import("./pagina-comparar-mm");
    const { raiz, html } = raizCaptura();
    await renderizarComparadorMM(raiz, dados, "marcas", []);
    const h = html();
    expect(h).toContain("Sugestões rápidas");
    expect(h).toContain("cmp-sugestoes-vazias");
    expect(h).toContain("data-cmp-topo-mais");
    expect(h).not.toMatch(/<details class="cmp-topo-mais[^"]*"[^>]*\sopen/);
    expect(h.indexOf("Sugestões rápidas")).toBeGreaterThan(
      h.indexOf("cmp-topo-mais-corpo"),
    );
  });

  it("preserva ?com_modelo=1 no atalho de modelos líderes", async () => {
    window.location.hash =
      "#/comparar/marcas?itens=fiat,volkswagen&com_modelo=1";
    const { renderizarComparadorMM } = await import("./pagina-comparar-mm");
    const { raiz, html } = raizCaptura();
    await renderizarComparadorMM(raiz, dados, "marcas", ["fiat", "volkswagen"]);
    const h = html();
    expect(h).toContain("Comparar modelos líderes");
    expect(h).toContain("com_modelo=1");
    expect(h).toMatch(
      /href="#\/comparar\/modelos\?itens=[^"]+&amp;com_modelo=1"/,
    );
  });

  it("não exibe o atalho na aba modelos (só o inverso marcas)", async () => {
    window.location.hash = "#/comparar/modelos?itens=fiat/uno,volkswagen/gol";
    const { renderizarComparadorMM } = await import("./pagina-comparar-mm");
    const { raiz, html } = raizCaptura();
    await renderizarComparadorMM(raiz, dados, "modelos", [
      "fiat/uno",
      "volkswagen/gol",
    ]);
    const h = html();
    expect(h).toContain("Comparar as marcas (Fiat × Volkswagen)");
    expect(h).not.toContain("Comparar modelos líderes");
  });
});
