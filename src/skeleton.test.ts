import { describe, expect, it } from "vitest";
import {
  renderizarEstadoVazio,
  renderizarSkeletonCards,
  renderizarSkeletonLista,
  renderizarSkeletonPagina,
  renderizarSkeletonParaRota,
} from "./skeleton";

describe("renderizarSkeletonPagina", () => {
  it("marca status acessível com aria-busy, aria-live e rótulo em português", () => {
    const html = renderizarSkeletonPagina();
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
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
    expect(html.match(/esqueleto-osso--kpi"/g)?.length).toBe(4);
    expect(html.match(/esqueleto-osso--kpi-barra/g)?.length).toBe(4);
    expect(html.match(/esqueleto-osso--linha/g)?.length).toBe(6);
  });

  it("respeita contagens customizadas", () => {
    const html = renderizarSkeletonPagina({ kpis: 2, linhas: 3, cards: 2 });
    expect(html.match(/esqueleto-osso--kpi"/g)?.length).toBe(2);
    expect(html.match(/esqueleto-osso--linha/g)?.length).toBe(3);
    expect(html.match(/esqueleto-osso--card"/g)?.length).toBe(2);
    expect(html.match(/esqueleto-osso--card-barra"/g)?.length).toBe(2);
    expect(html.match(/esqueleto-osso--card-barra-curta/g)?.length).toBe(2);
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
    expect(html.match(/esqueleto-osso--card"/g)?.length).toBe(5);
    expect(html).toContain("esqueleto-osso--card-barra-curta");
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

describe("renderizarEstadoVazio", () => {
  it("monta hierarquia limpa com marca, título e texto", () => {
    const html = renderizarEstadoVazio({
      titulo: "Nenhum resultado",
      texto: "Tente outro filtro.",
    });
    expect(html).toContain('class="qc-estado-vazio qc-estado-vazio--vazio"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("qc-estado-vazio-marca");
    expect(html).toContain("qc-estado-vazio-titulo");
    expect(html).toContain("Nenhum resultado");
    expect(html).toContain("Tente outro filtro.");
  });

  it("renderiza ação como botão ou link e escapa HTML", () => {
    const botao = renderizarEstadoVazio({
      titulo: "Erro <script>",
      variante: "erro",
      acao: { rotulo: "Tentar de novo", attrs: "data-retry" },
    });
    expect(botao).toContain("qc-estado-vazio--erro");
    expect(botao).toContain("Erro &lt;script&gt;");
    expect(botao).toContain('type="button"');
    expect(botao).toContain("data-retry");
    expect(botao).toContain("Tentar de novo");

    const link = renderizarEstadoVazio({
      titulo: "Offline",
      variante: "offline",
      texto: "Sem conexão.",
      acao: { rotulo: "Abrir mapa", href: "#/" },
    });
    expect(link).toContain("qc-estado-vazio--offline");
    expect(link).toContain('href="#/"');
    expect(link).toContain("Abrir mapa");
  });
});

describe("skeleton no stylesheet", () => {
  it("define shimmer, reduced-motion e estados vazios em feedback-ui.css", async () => {
    const { readFileSync } = await import("node:fs");
    const texto = readFileSync(
      new URL("./feedback-ui.css", import.meta.url),
      "utf8",
    );
    expect(texto).toContain("@keyframes esqueleto-shimmer");
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.esqueleto-osso/,
    );
    expect(texto).toContain(".qc-estado-vazio");
    expect(texto).toContain(".qc-estado-vazio-acao");
    expect(texto).toContain("forced-colors");
  });

  it("importa feedback-ux-moderno.css para CLS e reduced-motion", async () => {
    const { readFileSync } = await import("node:fs");
    const modulo = readFileSync(
      new URL("./skeleton.ts", import.meta.url),
      "utf8",
    );
    const ux = readFileSync(
      new URL("./feedback-ux-moderno.css", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain('import "./feedback-ux-moderno.css"');
    expect(modulo).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(ux).toContain("contain: layout style");
    expect(ux).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation:\s*none/,
    );
    expect(ux).toMatch(/@media print[\s\S]*\.esqueleto/);
  });
});
