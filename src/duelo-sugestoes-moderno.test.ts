/**
 * Polimento visual das sugestões de duelo e blocos Capital / Estados / Regiões:
 * CSS isolado, divulgação progressiva, a11y e regras de mobile/print/tema.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MAX_CHIPS_DUELO_PRIMARIOS,
  MAX_CHIPS_DUELO_VAZIO,
  SUMARIO_DUELO_MAIS,
  botaoDueloAleatorio,
  htmlDuelosPopulares,
  htmlSugestoesDueloVazio,
} from "./duelo-sugestoes";
import {
  CLASSES_ATALHO_CAPITAL,
  CLASSE_ATALHO_CAPITAL,
} from "./comparar-capital";
import { CLASSES_COMPARAR_TERRITORIO_MODERNO as CLASSES_EST } from "./comparar-estados";
import { CLASSES_COMPARAR_TERRITORIO_MODERNO as CLASSES_REG } from "./comparar-regioes";

const ler = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

const css = ler("duelo-sugestoes-moderno.css");
const duelo = ler("duelo-sugestoes.ts");
const capital = ler("comparar-capital.ts");
const estados = ler("comparar-estados.ts");
const regioes = ler("comparar-regioes.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("duelo-sugestoes-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não por style.css / main.ts", () => {
    expect(duelo).toContain('import "./duelo-sugestoes-moderno.css"');
    expect(capital).toContain('import "./duelo-sugestoes-moderno.css"');
    expect(estados).toContain('import "./duelo-sugestoes-moderno.css"');
    expect(regioes).toContain('import "./duelo-sugestoes-moderno.css"');
    expect(style).not.toContain("duelo-sugestoes-moderno");
    expect(main).not.toContain("duelo-sugestoes-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre chips, details, atalho capital, território e foco", () => {
    expect(css).toContain(".dsg-moderno");
    expect(css).toContain(".dsg-faixa");
    expect(css).toContain(".dsg-chip");
    expect(css).toContain(".dsg-mais");
    expect(css).toContain(".dsg-controle");
    expect(css).toContain(".dsg-territorio");
    expect(css).toContain(".cmp-atalho-capital");
    expect(css).toContain(".cmp-sugestoes-vazias");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("64rem");
    expect(css).toMatch(/max-width:\s*min\(64rem,\s*100%\)/);
  });

  it("tem contraste no tema escuro, motion reduzido, 360px, 64rem e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 64rem)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(
      /@media \(min-width: 64rem\)[\s\S]*\.dsg-lista[\s\S]*minmax\(min\(100%,\s*17rem\),\s*1fr\)/,
    );
    expect(css).toMatch(
      /\.dsg-chip:hover[\s\S]*border-color:[\s\S]*cor-acento/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.dsg-moderno[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-atalho-capital[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.dsg-controle[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("marcadores de escopo moderno", () => {
  it("capital exporta classes dsg-atalho sem perder cmp-atalho-capital", () => {
    expect(CLASSE_ATALHO_CAPITAL).toBe("cmp-atalho-capital");
    expect(CLASSES_ATALHO_CAPITAL).toContain("cmp-atalho-capital");
    expect(CLASSES_ATALHO_CAPITAL).toContain("dsg-atalho");
  });

  it("estados e regiões marcam dsg-territorio no container", () => {
    expect(CLASSES_EST).toContain("cmp-territorio-moderno");
    expect(CLASSES_EST).toContain("dsg-territorio");
    expect(CLASSES_REG).toContain("cmp-territorio-moderno");
    expect(CLASSES_REG).toContain("dsg-territorio");
  });
});

describe("renderização e a11y das sugestões de duelo", () => {
  it("htmlSugestoesDueloVazio usa section, chips e details acessíveis", () => {
    const html = htmlSugestoesDueloVazio(() => true);
    expect(html).toContain('<section class="dsg-moderno cmp-sugestoes-vazias"');
    expect(html).toContain('aria-label="Sugestões rápidas"');
    expect(html).toContain('role="group"');
    expect(html).toContain("dsg-chip");
    expect(html).toContain(`<summary>${SUMARIO_DUELO_MAIS}</summary>`);
    expect(html).not.toMatch(/Sem modelo informado/i);
    expect(MAX_CHIPS_DUELO_VAZIO).toBeGreaterThanOrEqual(2);
    expect(MAX_CHIPS_DUELO_PRIMARIOS).toBeGreaterThanOrEqual(2);
  });

  it("htmlDuelosPopulares separa carros e motos com divulgação progressiva", () => {
    const html = htmlDuelosPopulares(() => true);
    expect(html).toContain('aria-label="Duelos populares"');
    expect(html).toContain('data-grupo="carros"');
    expect(html).toContain('data-grupo="motos"');
    expect(html).toContain("<summary>Mais carros</summary>");
    expect(html).not.toMatch(/Sem modelo informado/i);
  });

  it("botão duelo aleatório tem alvo tátil e some na impressão via dsg-controle", () => {
    const botao = botaoDueloAleatorio();
    expect(botao).toContain('type="button"');
    expect(botao).toContain("dsg-controle");
    expect(botao).toContain('aria-label="Duelo aleatório"');
    expect(css).toContain(".duelo-aleatorio.dsg-controle");
    expect(css).toMatch(/min-height:\s*44px/);
  });
});
