/**
 * CSS unificado dos menus "Mais ações" (details / popover).
 * Isolamento do stylesheet + contratos visuais / a11y.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  htmlMaisAcoesRanking,
  ID_RM_MAIS_ACOES_BOTAO,
  ID_RM_MAIS_ACOES_MENU,
} from "./ranking-chrome";
import { htmlMaisAcoesLugar } from "./territorio-ux";
import { htmlMaisAcoes } from "./comparar-ui";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const IMPORT_CSS = 'import "./mais-acoes-menu-moderno.css"';
const css = ler("src/mais-acoes-menu-moderno.css");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");

const modulosCompartilhados = [
  "src/ranking-chrome.ts",
  "src/comparar-ui.ts",
  "src/territorio-ux.ts",
  "src/municipio.ts",
  "src/pagina-brasil.ts",
  "src/exclusivos-painel.ts",
  "src/pagina-exclusivos.ts",
] as const;

describe("mais-acoes-menu-moderno.css (isolamento)", () => {
  it("é importado pelos módulos compartilhados e não por style.css / main.ts", () => {
    for (const caminho of modulosCompartilhados) {
      expect(ler(caminho)).toContain(IMPORT_CSS);
      expect(ler(caminho)).not.toContain('import "./style.css"');
    }
    expect(styleCss).not.toContain("mais-acoes-menu-moderno");
    expect(mainTs).not.toContain("mais-acoes-menu-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("não edita CSS específicos de página", () => {
    expect(ler("src/municipio-moderno.css")).not.toContain(
      "mais-acoes-menu-moderno",
    );
    expect(ler("src/brasil-moderno.css")).not.toContain(
      "mais-acoes-menu-moderno",
    );
    expect(ler("src/comparar-ui.css")).not.toContain("mais-acoes-menu-moderno");
    expect(ler("src/exclusivos-moderno.css")).not.toContain(
      "mais-acoes-menu-moderno",
    );
    expect(ler("src/territorio-ux-moderno.css")).not.toContain(
      "mais-acoes-menu-moderno",
    );
  });
});

describe("mais-acoes-menu-moderno.css — cobertura visual / a11y", () => {
  it("cobre gatilhos summary/botão, painel, itens ≥38px, escuro, 600/360px, motion e print", () => {
    expect(css).toContain(".exc-mais-acoes-resumo");
    expect(css).toContain(".exc-det-mais-acoes-resumo");
    expect(css).toContain("::-webkit-details-marker");
    expect(css).toContain("::marker");
    expect(css).toContain(".exc-mais-acoes-resumo::after");
    expect(css).toContain(".exc-det-mais-acoes-resumo::after");
    expect(css).toMatch(/\[open\]\s*>\s*\.exc-mais-acoes-resumo::after/);
    expect(css).toContain(":focus-visible");
    expect(css).toContain("--mam-anel");
    expect(css).toContain("--mam-sombra");
    expect(css).toContain(".mun-mais-trigger");
    expect(css).toContain(".lug-mais-acoes-btn");
    expect(css).toContain(".br-mais-acoes-btn");
    expect(css).toContain(".rm-mais-acoes-botao");
    expect(css).toContain(".cmp-mais-acoes-gatilho");
    expect(css).toContain(".mun-mais-menu");
    expect(css).toContain(".lug-mais-acoes-menu");
    expect(css).toContain(".br-mais-acoes-menu");
    expect(css).toContain(".rm-mais-acoes-menu");
    expect(css).toContain(".cmp-mais-acoes-painel");
    expect(css).toContain(".exc-mais-acoes-corpo");
    expect(css).toMatch(/min-height:\s*38px/);
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("max-width: calc(100vw - 1.25rem)");
    expect(css).toContain("max-width: calc(100vw - 1rem)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*\.rm-mais-acoes[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-mais-acoes[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.mun-mais-wrap[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("markup Mais ações — divulgação progressiva (pt-BR)", () => {
  it("rankings: botão + menu com rótulo Mais ações", () => {
    const html = htmlMaisAcoesRanking({
      itensHtml:
        '<a class="rm-mais-acoes-item" href="#/pesquisa">Pesquisar</a>',
    });
    expect(html).toContain('class="rm-mais-acoes"');
    expect(html).toContain("Mais ações");
    expect(html).toContain(`id="${ID_RM_MAIS_ACOES_BOTAO}"`);
    expect(html).toContain(`id="${ID_RM_MAIS_ACOES_MENU}"`);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("rm-mais-acoes-seta");
  });

  it("território: overflow lug-mais-acoes com marcador moderno", () => {
    const html = htmlMaisAcoesLugar([
      '<a class="lug-mais-acoes-ctrl" href="#/pesquisa">Pesquisar</a>',
    ]);
    expect(html).toContain('class="lug-mais-acoes lug-ux-moderno"');
    expect(html).toContain("Mais ações");
    expect(html).toContain("data-lug-mais-acoes");
    expect(html).toContain("lug-mais-acoes-item");
  });

  it("comparar: menu acessível com seta e painel popover", () => {
    const html = htmlMaisAcoes([
      '<button type="button" class="copiar-link">Copiar link</button>',
    ]);
    expect(html).toContain("cmp-mais-acoes");
    expect(html).toContain("Mais ações");
    expect(html).toContain("cmp-mais-acoes-seta");
    expect(html).toContain("cmp-mais-acoes-painel");
    expect(html).toContain('popover="auto"');
  });
});
