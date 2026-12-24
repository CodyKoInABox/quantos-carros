/**
 * Responsividade do cabeçalho na faixa tablet 601–860px (achado #2).
 * CSS isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

const css = ler("header-tablet-responsivo.css");

describe("header-tablet-responsivo.css — isolamento", () => {
  it("é importado por nav-topo e nav-explorar; não por style/main", () => {
    expect(ler("nav-topo.ts")).toContain(
      'import "./header-tablet-responsivo.css"',
    );
    expect(ler("nav-explorar.ts")).toContain(
      'import "./header-tablet-responsivo.css"',
    );
    expect(ler("style.css")).not.toContain("header-tablet-responsivo");
    expect(ler("main.ts")).not.toContain("header-tablet-responsivo");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });
});

describe("header-tablet-responsivo.css — logo e faixa 601–860px", () => {
  it("impede o logo Quantos Carros de quebrar com white-space: nowrap", () => {
    expect(css).toContain(".cabecalho-marca");
    expect(css).toContain(".cabecalho-marca-link");
    expect(css).toContain(".cabecalho h1");
    expect(css).toMatch(
      /\.cabecalho-marca-link,\s*\.cabecalho h1\s*\{[\s\S]*?white-space:\s*nowrap/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?\.cabecalho-marca\s*\{[\s\S]*?flex-shrink:\s*0/,
    );
    expect(css).toMatch(/flex-wrap:\s*nowrap/);
  });

  it("define layout compacto em 601px–860px (busca ícone, nav densa, ~56px)", () => {
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?min-height:\s*3\.5rem/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?\.cabecalho \.busca-global-botao\s*\{[\s\S]*?flex:\s*none/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?\.cabecalho \.busca-global-botao-texto/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?\.cabecalho \.busca-global-botao-atalho/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?\.busca-global-botao-atalho\s*\{[\s\S]*?display:\s*none/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?\.nav-topo\s*\{/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?\.tema-botao\s*\{[\s\S]*?flex:\s*none/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*860px\)[\s\S]*?white-space:\s*nowrap/,
    );
  });
});
