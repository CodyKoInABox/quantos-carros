/**
 * Modernização dos gráficos SVG de evolução histórica (CSS isolado + barra).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { htmlBarraControlesEvolucao } from "./grafico-interativo";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
] as const;

describe("evolucao-moderno.css", () => {
  const css = ler("./evolucao-moderno.css");
  const modulo = ler("./grafico-interativo.ts");
  const mun = ler("./municipio-historico.ts");
  const br = ler("./pagina-brasil.ts");
  const lug = ler("./pagina-regiao-estado.ts");
  const main = ler("./main.ts");
  const style = ler("./style.css");

  it("é importado por grafico-interativo depois de graficos-ui.css", () => {
    expect(modulo).toContain('import "./graficos-ui.css"');
    expect(modulo).toContain('import "./evolucao-moderno.css"');
    expect(modulo.indexOf('import "./evolucao-moderno.css"')).toBeGreaterThan(
      modulo.indexOf('import "./graficos-ui.css"'),
    );
  });

  it("não edita style.css nem main.ts", () => {
    expect(main).not.toContain("evolucao-moderno");
    expect(style).not.toContain("evolucao-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("páginas de território usam a barra moderna e eixos SVG", () => {
    expect(mun).toContain("htmlBarraControlesEvolucao");
    expect(br).toContain("htmlBarraControlesEvolucao");
    expect(lug).toContain("htmlBarraControlesEvolucao");
    expect(mun).toContain("ev-eixo-y");
    expect(br).toContain("ev-eixo-x");
    expect(lug).toContain("ev-eixo-y");
  });

  it("tipografia tabular, grade clara/escura e eixos discretos", () => {
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".ev-grade");
    expect(css).toContain(".ev-eixo-x");
    expect(css).toContain(".ev-eixo-y");
    expect(css).toContain("--ev-grade-opacidade");
    expect(css).toContain('data-tema="escuro"');
  });

  it("barra enxuta com divulgação progressiva", () => {
    expect(css).toContain(".ev-barra");
    expect(css).toContain(".ev-barra-primaria");
    expect(css).toContain(".ev-mais");
    expect(css).toContain(".ev-mais-corpo");
  });

  it("tooltip, reduced-motion, print e viewports 360/1280", () => {
    expect(css).toContain(".ev-dica");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1280px)");
  });
});

describe("htmlBarraControlesEvolucao", () => {
  it("mantém visão primária e categorias em details", () => {
    const html = htmlBarraControlesEvolucao({
      nameVisao: "ev-visao",
      visao: "anual",
      tipos,
      coluna: "TOTAL",
    });
    expect(html).toContain('class="ev-controles ev-barra"');
    expect(html).toContain("ev-barra-primaria");
    expect(html).toContain('name="ev-visao"');
    expect(html).toContain('value="anual" checked');
    expect(html).toContain("Últimos 12 meses");
    expect(html).toContain('<details class="ev-mais">');
    expect(html).toContain("<summary>Mais opções</summary>");
    expect(html).toContain('class="ev-coluna"');
    expect(html).toContain('value="TOTAL" selected');
    expect(html).toContain("Automóvel");
  });

  it("aceita escala Total/Índice na faixa primária e classe no select", () => {
    const html = htmlBarraControlesEvolucao({
      nameVisao: "lug-visao",
      visao: "mensal",
      tipos,
      coluna: "AUTOMOVEL",
      classeSelect: "lug-coluna",
      primariaExtra:
        `<fieldset class="controle metrica lug-modo">` +
        `<label><input type="radio" name="lug-modo" value="absoluto" /> Total</label>` +
        `</fieldset>`,
      rotuloMais: "Categoria",
    });
    expect(html).toContain('value="mensal" checked');
    expect(html).toContain("lug-modo");
    expect(html).toContain("Total");
    expect(html).toContain('class="ev-coluna lug-coluna"');
    expect(html).toContain("<summary>Categoria</summary>");
    expect(html).toContain('value="AUTOMOVEL" selected');
  });
});
