import { describe, expect, it } from "vitest";
import {
  renderizarSkeletonCards,
  renderizarSkeletonLista,
  renderizarSkeletonPagina,
  renderizarSkeletonParaRota,
} from "./skeleton";

describe("renderizarSkeletonPagina", () => {
  it("marca status acessível com aria-busy e rótulo em português", () => {
    const html = renderizarSkeletonPagina();
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Carregando conteúdo"');
    expect(html).toContain('class="sr-only"');
    expect(html).toContain("Carregando conteúdo");
    expect(html).toContain("esqueleto--pagina");
  });

  it("monta título, KPIs e lista por padrão", () => {
    const html = renderizarSkeletonPagina();
    expect(html).toContain("esqueleto-cabecalho");
    expect(html).toContain("esqueleto-kpis");
    expect(html).toContain("esqueleto-lista");
    expect(html.match(/esqueleto-osso--kpi/g)?.length).toBe(4);
    expect(html.match(/esqueleto-osso--linha/g)?.length).toBe(6);
  });

  it("respeita contagens customizadas", () => {
    const html = renderizarSkeletonPagina({ kpis: 2, linhas: 3, cards: 2 });
    expect(html.match(/esqueleto-osso--kpi/g)?.length).toBe(2);
    expect(html.match(/esqueleto-osso--linha/g)?.length).toBe(3);
    expect(html.match(/esqueleto-osso--card/g)?.length).toBe(2);
  });
});

describe("renderizarSkeletonLista", () => {
  it("usa variante lista com linhas", () => {
    const html = renderizarSkeletonLista(4);
    expect(html).toContain("esqueleto--lista");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html.match(/esqueleto-osso--linha/g)?.length).toBe(4);
    expect(html).not.toContain("esqueleto-kpis");
  });
});

describe("renderizarSkeletonCards", () => {
  it("usa variante cards", () => {
    const html = renderizarSkeletonCards(5);
    expect(html).toContain("esqueleto--cards");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html.match(/esqueleto-osso--card/g)?.length).toBe(5);
  });
});

describe("renderizarSkeletonParaRota", () => {
  it("varia o layout conforme a página", () => {
    expect(renderizarSkeletonParaRota("ranking")).toContain("esqueleto-lista");
    expect(renderizarSkeletonParaRota("ranking")).not.toContain(
      "esqueleto-kpis",
    );
    expect(renderizarSkeletonParaRota("brasil")).toContain("esqueleto-kpis");
    expect(renderizarSkeletonParaRota("exclusivos")).toContain(
      "esqueleto-cards",
    );
    expect(renderizarSkeletonParaRota("sobre")).toContain("esqueleto--lista");
  });
});
