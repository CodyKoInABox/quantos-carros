/**
 * Contrato do CSS UX compartilhado de estados parecidos, retrato/resumo
 * nacional e cards de regiões em `#/brasil` (coluna 64rem).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

const css = ler("brasil-estados-ux-moderno.css");
const brasil = ler("brasil.ts");
const retrato = ler("brasil-retrato.ts");
const parecidos = ler("estados-parecidos.ts");
const main = ler("main.ts");
const style = ler("style.css");

/** Razão de contraste WCAG (sRGB hex → luminância relativa). */
function luminancia(hex: string): number {
  const n = hex.replace("#", "");
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  const lin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function razaoContraste(frente: string, fundo: string): number {
  const L1 = luminancia(frente);
  const L2 = luminancia(fundo);
  const claro = Math.max(L1, L2);
  const escuro = Math.min(L1, L2);
  return (claro + 0.05) / (escuro + 0.05);
}

const CONTRASTE_AA_NORMAL = 4.5;

describe("brasil-estados-ux-moderno.css (isolamento)", () => {
  it("é importado pelos módulos e não por style.css / main.ts", () => {
    expect(brasil).toContain('import "./brasil-estados-ux-moderno.css"');
    expect(retrato).toContain('import "./brasil-estados-ux-moderno.css"');
    expect(parecidos).toContain('import "./brasil-estados-ux-moderno.css"');
    expect(main).not.toContain("brasil-estados-ux-moderno");
    expect(style).not.toContain("brasil-estados-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre grade 64rem, tabular-nums, foco, escuro, 360px, motion e print", () => {
    expect(css).toContain(".br-cards-regioes.br-estados-ux");
    expect(css).toContain(".br-resumo.br-estados-ux");
    expect(css).toContain(".br-retrato.br-estados-ux");
    expect(css).toContain(".ep-secao");
    expect(css).toContain("minmax(min(100%, 11.5rem), 1fr)");
    expect(css).toContain("minmax(min(100%, 12.5rem), 1fr)");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 721px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/@media \(max-width: 360px\)[\s\S]*overflow-x:\s*clip/);
    expect(css).toMatch(/\.br-card-regiao:hover[\s\S]*\.br-card-regiao-nome/);
    expect(css).toMatch(
      /@media print[\s\S]*\.br-card-regiao-mais > summary[\s\S]*display:\s*none/,
    );
  });
});

describe("contraste AA dos tokens brasil-estados-ux", () => {
  const claro = {
    texto: "#1f2328",
    suave: "#57606a",
    fundo: "#ffffff",
    link: "#0969da",
  };
  const escuro = {
    texto: "#e2e8f0",
    suave: "#a3b1c2",
    fundo: "#0f172a",
    link: "#93c5fd",
  };

  it("texto, texto suave e links ≥ 4,5:1 em claro e escuro", () => {
    for (const [nome, frente, fundo] of [
      ["claro-texto", claro.texto, claro.fundo],
      ["claro-suave", claro.suave, claro.fundo],
      ["claro-link", claro.link, claro.fundo],
      ["escuro-texto", escuro.texto, escuro.fundo],
      ["escuro-suave", escuro.suave, escuro.fundo],
      ["escuro-link", escuro.link, escuro.fundo],
    ] as const) {
      const razao = razaoContraste(frente, fundo);
      expect(razao, nome).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
    }
  });
});
