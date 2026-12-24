/**
 * Polimento visual das listas de autocomplete de municípios:
 * CSS isolado, marcadores ac-*, a11y e regras mobile/print/tema.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { htmlItemSugestaoBusca } from "./busca-ui";
import {
  TEXTO_BUSCA_VAZIA_COMPARAR,
  htmlBuscaVaziaCompararMunicipio,
  htmlItemSugestaoCompararMunicipio,
} from "./pagina-comparar";
import { htmlListaSugestoesPesquisa } from "./pesquisa-sugestoes";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

const css = ler("autocomplete-busca-moderno.css");
const buscaUi = ler("busca-ui.ts");
const comparar = ler("pagina-comparar.ts");
const pesquisaSug = ler("pesquisa-sugestoes.ts");
const paginaPesquisa = ler("pagina-pesquisa.ts");
const style = ler("style.css");
const main = ler("main.ts");

const IMPORT_CSS = 'import "./autocomplete-busca-moderno.css"';

describe("autocomplete-busca-moderno.css (isolamento)", () => {
  it("é importado pelos módulos de busca e não por style.css / main.ts", () => {
    // Home/mapa: import dinâmico para não inflar index-*.css crítico.
    expect(buscaUi).toContain('import("./autocomplete-busca-moderno.css")');
    expect(buscaUi).not.toContain(IMPORT_CSS);
    expect(comparar).toContain(IMPORT_CSS);
    expect(pesquisaSug).toContain(IMPORT_CSS);
    expect(style).not.toContain("autocomplete-busca-moderno");
    expect(main).not.toContain("autocomplete-busca-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("não é referenciado por style.css / main.ts", () => {
    expect(style).not.toContain("autocomplete-busca-moderno");
    expect(main).not.toContain("autocomplete-busca-moderno");
    expect(css).not.toMatch(/@import\s+/);
  });
});

describe("autocomplete-busca-moderno.css (visual / a11y)", () => {
  it("eleva a superfície do listbox com borda, sombra e raio", () => {
    expect(css).toContain("--acb-borda");
    expect(css).toContain("--acb-sombra");
    expect(css).toContain("--acb-raio");
    expect(css).toContain(".busca-lista.ac-lista");
    expect(css).toContain(".pq-busca-sugestoes.ac-lista");
    expect(css).toContain("box-shadow: var(--acb-sombra)");
    expect(css).toContain("border-radius: var(--acb-raio)");
  });

  it("destaca item ativo via aria-selected, hover e focus-visible", () => {
    expect(css).toContain('aria-selected="true"');
    expect(css).toContain(":hover");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--acb-anel)");
    expect(css).toContain("min-height: 2.5rem");
  });

  it("nome em destaque e UF/métrica com tabular-nums", () => {
    expect(css).toContain(".busca-nome");
    expect(css).toContain(".busca-uf");
    expect(css).toContain(".busca-badge");
    expect(css).toContain(".pq-sugestao-rotulo");
    expect(css).toContain(".pq-sugestao-tipo");
    expect(css).toContain("font-variant-numeric: tabular-nums");
  });

  it("estado vazio discreto sem realce de hover/seleção", () => {
    expect(css).toContain(".busca-vazio");
    expect(css).toMatch(/\.busca-vazio:hover[\s\S]*?background:\s*transparent/);
  });

  it("cobre tema escuro, 1440px, 360px, motion reduzido e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (min-width: 1440px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*min-height:\s*2\.75rem/,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.busca-lista\.ac-lista[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-busca-sugestoes\.ac-lista[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("marcadores ac-busca / ac-lista nos três pontos de autocomplete", () => {
  it("barra do mapa/Home (criarBusca) marca ac-busca e ac-lista", () => {
    expect(buscaUi).toContain(
      'classList.add("busca", "busca-moderna", "ac-busca")',
    );
    expect(buscaUi).toContain('class="busca-lista ac-lista"');
  });

  it("comparador marca ac-busca / ac-lista e renderiza nome + UF badge", () => {
    expect(comparar).toContain('class="cmp-busca busca ac-busca"');
    expect(comparar).toContain('class="busca-lista ac-lista"');
    const item = htmlItemSugestaoCompararMunicipio(
      { nome: "São Paulo", detalhe: "SP" },
      0,
    );
    expect(item).toContain('role="option"');
    expect(item).toContain('aria-selected="false"');
    expect(item).toContain('class="busca-nome"');
    expect(item).toContain('class="busca-uf busca-badge"');
    expect(item).toContain("data-busca-badge");
    expect(item).toContain(">São Paulo</span>");
    expect(item).toContain(">SP</span>");
    expect(htmlBuscaVaziaCompararMunicipio()).toContain("busca-vazio");
    expect(htmlBuscaVaziaCompararMunicipio()).toContain(
      TEXTO_BUSCA_VAZIA_COMPARAR,
    );
    expect(TEXTO_BUSCA_VAZIA_COMPARAR).toBe("Nenhuma cidade encontrada");
  });

  it("busca rápida (#/pesquisa) marca ac-lista no listbox", () => {
    expect(paginaPesquisa).toContain('class="pq-busca-sugestoes ac-lista"');
    expect(paginaPesquisa).toContain('aria-label="Sugestões de busca"');
    const html = htmlListaSugestoesPesquisa(
      [
        {
          id: "mun:4106902",
          tipo: "completar",
          rotulo: "Cidade: Curitiba (PR)",
          filtros: { resto: [] },
          texto: "Curitiba",
        },
      ],
      0,
    );
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain("pq-sugestao-tipo");
    expect(html).toContain("pq-sugestao-rotulo");
    expect(html).toContain(">Cidade<");
    expect(html).toContain(">Curitiba (PR)<");
  });

  it("itens da barra do mapa preservam badge tabular e a11y", () => {
    const html = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: "Curitiba",
        detalhe: "PR",
        href: "#/municipio/4106902-curitiba",
        codigo: "4106902",
        uf: "PR",
      },
      0,
    );
    expect(html).toContain('role="option"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('class="busca-uf busca-badge"');
    expect(html).toContain("data-busca-badge");
    expect(html).toContain(">PR</span>");
  });
});
