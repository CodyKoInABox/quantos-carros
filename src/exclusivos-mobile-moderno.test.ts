/**
 * CSS isolado de mobile para `#/exclusivos`: alternador carros/motos,
 * cards escaneáveis, controles discretos e separação estrita de tipos.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  hashExclusivos,
  montarExclusivos,
  tipoExclusivoDaCategoria,
  topModelosExclusivos,
} from "./exclusivos";
import {
  htmlBarraSecundariaExclusivos,
  htmlFaixaResumoExclusivos,
} from "./pagina-exclusivos";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "", hash: "#/exclusivos" },
};

const lerArquivo = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const lerJson = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const css = lerArquivo("exclusivos-mobile-moderno.css");
const pagina = lerArquivo("pagina-exclusivos.ts");
const celulaCss = lerArquivo("exclusivos-celula-moderno.css");
const style = lerArquivo("style.css");
const main = lerArquivo("main.ts");

const indice: IndiceMM = decodificarIndice(
  lerJson<Parameters<typeof decodificarIndice>[0]>("mm/indice.json"),
);

describe("exclusivos-mobile-moderno.css (isolamento)", () => {
  it("é importado pela página e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./exclusivos-mobile-moderno.css"');
    expect(pagina).toContain('import "./exclusivos-celula-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(main).not.toContain("exclusivos-mobile-moderno");
    expect(style).not.toContain("exclusivos-mobile-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("preserva a célula de marca desktop (PR #758) sem sobrescrevê-la", () => {
    expect(celulaCss).toContain(".exc-celula-marca");
    expect(celulaCss).toContain(".exc-celula-marca-mais");
    expect(celulaCss).toContain("@media (min-width: 1000px)");
    // O CSS mobile não redefine a célula de marca desktop.
    expect(css).not.toContain(".exc-celula-marca-principal");
    expect(css).not.toContain(".exc-celula-marca-mais-resumo");
  });

  it("cobre alternador ≥44px, cards, tabular-nums, 360px, escuro, motion e print", () => {
    expect(css).toContain(".exc-tipo-seg");
    expect(css).toContain(".exc-tipo-seg-item");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(".exc-cartao-modelo");
    expect(css).toContain(".exc-modelo-detalhe-btn");
    expect(css).toContain(".exc-cartao-modelo-marca");
    expect(css).toContain(".exc-cartao-modelo-total");
    expect(css).toContain(".exc-modelo-badges");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(".exc-tabela-marcas");
    expect(css).toContain(".exc-barra-secundaria");
    expect(css).toContain(".exc-toolbar");
    expect(css).toContain("[data-exc-sorteios]");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (max-width: 430px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
  });

  it("mantém rótulos das abas em uma linha no desktop (≥768px)", () => {
    expect(css).toMatch(
      /@media\s*\(min-width:\s*768px\)\s*\{[^}]*\.exc-tipo-seg-item[^}]*white-space:\s*nowrap/s,
    );
  });

  it("print oculta o alternador e controles interativos", () => {
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toContain(".exc-tipo-seg");
    expect(print).toContain(".exc-controles");
    expect(print).toContain("[data-exc-sorteios]");
    expect(print).toContain("display: none !important");
  });
});

describe("alternador e cards — carros vs motos estritos", () => {
  it("abas linkam hashes distintos e rótulos em pt-BR", () => {
    expect(pagina).toContain("Carros exclusivos");
    expect(pagina).toContain("Motos exclusivas");
    expect(pagina).toContain('aria-label="Tipo de exclusivos"');
    expect(pagina).toContain('categoria: "todas"');
    expect(pagina).toContain('categoria: "motos-exclusivas"');
    expect(pagina).toContain("hashExclusivosEstado");
    expect(hashExclusivos("todas")).toContain("#/exclusivos");
    expect(hashExclusivos("motos-exclusivas")).toContain(
      "cat=motos-exclusivas",
    );
    expect(hashExclusivos("todas")).not.toContain("motos-exclusivas");
  });

  it("aria da busca e sorteio separam carros de motos", () => {
    expect(pagina).toContain("Buscar marca ou modelo em Motos exclusivas");
    expect(pagina).toContain("Buscar marca ou modelo em Carros exclusivos");
    expect(tipoExclusivoDaCategoria("todas")).toBe("carros");
    expect(tipoExclusivoDaCategoria("motos-exclusivas")).toBe("motos");
    expect(tipoExclusivoDaCategoria(ESTADO_EXCLUSIVOS_PADRAO.categoria)).toBe(
      "carros",
    );
  });

  it("hierarquia do card: modelo → marca → badges → quantidade", () => {
    const fn = pagina.indexOf("function cartaoModeloExclusivo(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 1800);
    const iModelo = bloco.indexOf("exc-modelo-detalhe-btn");
    const iMarca = bloco.indexOf("exc-cartao-modelo-marca");
    const iTotal = bloco.indexOf("exc-cartao-modelo-total");
    // Uso no template: badges imediatamente antes do total.
    const trechoCorpo = bloco.slice(iMarca, iTotal + 40);
    expect(iModelo).toBeGreaterThan(-1);
    expect(iMarca).toBeGreaterThan(iModelo);
    expect(iTotal).toBeGreaterThan(iMarca);
    expect(trechoCorpo).toMatch(/exc-cartao-modelo-marca[\s\S]*badges\s*\+/);
    expect(trechoCorpo.indexOf("badges")).toBeLessThan(
      trechoCorpo.indexOf("exc-cartao-modelo-total"),
    );
  });

  it("KPIs e barra secundária não misturam carros e motos", () => {
    const carros = montarExclusivos(indice, "todas");
    const motos = montarExclusivos(indice, "motos-exclusivas");
    const kpiCarros = htmlFaixaResumoExclusivos(carros);
    const kpiMotos = htmlFaixaResumoExclusivos(motos);
    expect(kpiCarros).toContain("nas quatro categorias de carros");
    expect(kpiCarros).not.toContain("de motos exclusivas");
    expect(kpiMotos).toContain("de motos exclusivas");
    expect(kpiMotos).not.toContain("nas quatro categorias de carros");

    const barraCarros = htmlBarraSecundariaExclusivos(carros);
    const barraMotos = htmlBarraSecundariaExclusivos(motos);
    for (const c of carros.comparativos) {
      expect(barraMotos).not.toContain(c.titulo);
    }
    for (const c of motos.comparativos) {
      expect(barraCarros).not.toContain(c.titulo);
    }
  });

  it("respeita ?com_modelo=1 e exclui Sem modelo informado nos cards", () => {
    expect(pagina).toContain("comModelo");
    expect(pagina).toContain("htmlCheckboxComModelo");
    expect(pagina).toMatch(
      /topModelosExclusivos\(\s*indice,\s*m\.marcas,\s*Infinity,\s*comModelo/,
    );
    const marcas = montarExclusivos(indice, "todas").marcas;
    const { itens: comFiltro } = topModelosExclusivos(
      indice,
      marcas,
      Infinity,
      true,
    );
    expect(comFiltro.length).toBeGreaterThan(0);
    expect(
      comFiltro.every((m) => m.modeloNome !== "Sem modelo informado"),
    ).toBe(true);
    const { itens: semFiltro } = topModelosExclusivos(
      indice,
      marcas,
      Infinity,
      false,
    );
    expect(semFiltro.length).toBeGreaterThanOrEqual(comFiltro.length);
  });
});
