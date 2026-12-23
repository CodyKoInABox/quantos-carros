/**
 * CSS isolado de histórico / sugestões / exemplos em `#/pesquisa`.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (nome: string) => readFileSync(join(dir, nome), "utf8");

describe("pesquisa-ux-moderno.css", () => {
  const css = ler("pesquisa-ux-moderno.css");

  it("é importado pelos três módulos e não toca style.css/main.ts", () => {
    expect(ler("pesquisa-historico.ts")).toContain(
      'import "./pesquisa-ux-moderno.css"',
    );
    expect(ler("pesquisa-sugestoes.ts")).toContain(
      'import "./pesquisa-ux-moderno.css"',
    );
    expect(ler("pesquisa-exemplos.ts")).toContain(
      'import "./pesquisa-ux-moderno.css"',
    );
    expect(ler("style.css")).not.toContain("pesquisa-ux-moderno");
    expect(ler("main.ts")).not.toContain("pesquisa-ux-moderno");
  });

  it("cobre histórico, sugestões e exemplos com foco visível", () => {
    expect(css).toContain(".pq-recentes");
    expect(css).toContain(".pq-recente-chip:focus-visible");
    expect(css).toContain(".pq-recente-remover:focus-visible");
    expect(css).toContain(".pq-recentes-limpar:focus-visible");
    expect(css).toContain(".pq-busca-sugestoes");
    expect(css).toContain(".pq-sugestao:focus-visible");
    expect(css).toContain(".pq-exemplo-chip:focus-visible");
    expect(css).toContain(".pq-exemplos-toggle:focus-visible");
  });

  it("tem contraste no tema escuro, motion reduzido e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-recentes[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-busca-sugestoes[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-exemplos[\s\S]*display:\s*none\s*!important/,
    );
  });

  it("evita overflow horizontal em ~360px", () => {
    expect(css).toMatch(/@media \(max-width:\s*380px\)/);
    expect(css).toMatch(/overflow-x:\s*clip/);
    expect(css).toContain("max-width: 100%");
  });

  it("hierarquiza exemplos sob histórico via :has", () => {
    expect(css).toContain(":has(.pq-recentes)");
    expect(css).toContain("border-style: dashed");
  });
});

describe("pagina-pesquisa usa helpers UX", () => {
  const src = ler("pagina-pesquisa.ts");

  it("delega histórico e listbox aos módulos dedicados", () => {
    expect(src).toContain("htmlHistoricoPesquisa");
    expect(src).toContain("htmlListaSugestoesPesquisa");
    expect(src).toContain("temHistorico");
    expect(src).toContain("comModelo: e.comModelo");
    expect(src).not.toContain("function htmlHistoricoBuscas");
  });
});
