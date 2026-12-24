/**
 * CSS de leitura dos gráficos / linha do tempo / exportação PNG·CSV:
 * isolamento, tipografia tabular e viewports 360 / 1440.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { htmlTooltipEvolucao, prepararDica } from "./grafico-interativo";
import {
  botaoCopiarGrafico,
  botaoSalvarGrafico,
  botaoSoSalvarGrafico,
  cabecalhoEvolucao,
} from "./salvar-grafico";
import { botaoBaixarCsv } from "./csv";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./graficos-leitura-moderno.css");
const grafico = ler("./grafico-interativo.ts");
const linha = ler("./linha-tempo.ts");
const periodo = ler("./periodo-mapa.ts");
const salvar = ler("./salvar-grafico.ts");
const csvBotao = ler("./csv-botao.ts");
const main = ler("./main.ts");
const style = ler("./style.css");

describe("graficos-leitura-moderno.css (isolamento)", () => {
  it("é importado pelos módulos de gráfico/timeline/export e não por style/main", () => {
    expect(grafico).toContain('import "./graficos-leitura-moderno.css"');
    expect(linha).toContain('import "./graficos-leitura-moderno.css"');
    expect(periodo).toContain('import "./graficos-leitura-moderno.css"');
    expect(salvar).toContain('import "./graficos-leitura-moderno.css"');
    expect(csvBotao).toContain('import "./graficos-leitura-moderno.css"');
    expect(grafico).not.toContain('import "./style.css"');
    expect(linha).not.toContain('import "./style.css"');
    expect(salvar).not.toContain('import "./style.css"');
    expect(csvBotao).not.toContain('import "./style.css"');
    expect(main).not.toContain("graficos-leitura-moderno");
    expect(style).not.toContain("graficos-leitura-moderno");
    expect(style).not.toContain("--glr-eixo");
    expect(style).not.toContain("--glr-texto");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre eixos, tooltip, legendas, PNG/CSV, escuro, 360, 1440, motion e print", () => {
    expect(css).toContain(".ev-rotulo-y");
    expect(css).toContain(".ev-rotulo-x");
    expect(css).toContain("--glr-eixo");
    expect(css).toContain(".ev-dica");
    expect(css).toContain(".ge-ux-num");
    expect(css).toContain(".cmp-legenda");
    expect(css).toContain(".composicao-legenda");
    expect(css).toContain(".ev-janela-pilulas");
    expect(css).toContain(".ev-janela-pilula");
    expect(css).toContain(".linha-tempo");
    expect(css).toContain(".lt-controles");
    expect(css).toContain(".ev-cabecalho-acoes");
    expect(css).toContain(".salvar-grafico");
    expect(css).toContain(".copiar-grafico");
    expect(css).toContain(".baixar-csv");
    expect(css).toContain("[data-baixar-csv]");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1440px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.salvar-grafico[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.baixar-csv[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.lt-play[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.ev-janela-pilulas[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.ev-janela-pilulas[\s\S]*?flex-wrap:\s*nowrap/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.ev-cabecalho-acoes[\s\S]*?min-height:\s*44px/,
    );
  });
});

describe("comportamento observável (tooltip / exportação / pt-BR)", () => {
  it("tooltip envolve valores em ge-ux-num com tabular-nums no CSS de leitura", () => {
    const html = htmlTooltipEvolucao({
      mes: "2026-10",
      indice: 0,
      series: [{ nome: "Frota", valor: 12345 }],
    });
    expect(html).toContain("<strong>");
    expect(html).toContain("out/2026");
    expect(html).toContain('class="ge-ux-num"');
    expect(html).toContain("12.345 veículos");
    expect(html).toContain("Frota:");
    expect(css).toMatch(
      /\.ev-dica\s+\.ge-ux-num[\s\S]*?font-variant-numeric:\s*tabular-nums/,
    );
    expect(css).toMatch(
      /\.ev-rotulo-y[\s\S]*?font-variant-numeric:\s*tabular-nums/,
    );
    expect(css).toMatch(
      /\.cmp-legenda[\s\S]*?font-variant-numeric:\s*tabular-nums/,
    );
  });

  it("prepararDica marca ev-dica / ge-ux-dica com status aria-live", () => {
    const attrs = new Map<string, string>();
    const dica = {
      classList: { add: vi.fn() },
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
    };
    prepararDica(dica as never);
    expect(dica.classList.add).toHaveBeenCalledWith("ev-dica", "ge-ux-dica");
    expect(attrs.get("role")).toBe("status");
    expect(attrs.get("aria-live")).toBe("polite");
  });

  it("botões PNG e CSV em pt-BR com classes cobertas pelo CSS", () => {
    expect(botaoSoSalvarGrafico()).toContain("Salvar gráfico");
    expect(botaoSoSalvarGrafico()).toContain("ge-ux-png");
    expect(botaoCopiarGrafico()).toContain("Copiar imagem");
    expect(botaoSalvarGrafico()).toContain("ge-ux-png");
    expect(cabecalhoEvolucao("Evolução da frota")).toContain(
      "ev-cabecalho-acoes",
    );
    expect(cabecalhoEvolucao("Evolução da frota")).toContain(
      "Evolução da frota",
    );
    const csv = botaoBaixarCsv();
    expect(csv).toContain("Baixar CSV");
    expect(csv).toContain("baixar-csv");
    expect(csv).toContain("data-baixar-csv");
    expect(css).toContain(".ev-cabecalho-acoes .baixar-csv");
    expect(css).toContain(".ev-cabecalho-acoes .ge-ux-png");
  });
});
