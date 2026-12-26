/**
 * CSS moderno compartilhado de `#/destaques` e `#/favoritos`:
 * intro dos painéis legível no mobile (sem line-clamp).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  new URL("./destaques-favoritos-moderno.css", import.meta.url),
  "utf8",
);
const paginaDestaques = readFileSync(
  new URL("./pagina-destaques.ts", import.meta.url),
  "utf8",
);

describe("destaques-favoritos-moderno.css", () => {
  it("é importado por pagina-destaques", () => {
    expect(paginaDestaques).toContain(
      'import "./destaques-favoritos-moderno.css"',
    );
  });

  it("p.dst-intro do painel não aplica -webkit-line-clamp no mobile", () => {
    const bloco = css.match(/\.df-ui \.df-painel \.dst-intro\s*\{[^}]*\}/);
    expect(bloco).toBeTruthy();
    expect(bloco![0]).toContain("font-size: 0.84rem");
    expect(bloco![0]).toContain("line-height: 1.3");
    expect(bloco![0]).not.toMatch(/-webkit-line-clamp/);
    expect(bloco![0]).not.toMatch(/display:\s*-webkit-box/);
    expect(bloco![0]).not.toMatch(/-webkit-box-orient/);
    expect(css).not.toMatch(
      /\.df-(?:ui\s+\.df-)?painel\s+\.?dst-intro[^{]*\{[^}]*-webkit-line-clamp/,
    );
  });

  it("quebra o meta do hero no mobile sem sep-acao órfão", () => {
    expect(paginaDestaques).toContain(
      '<p class="municipio-sub mun-hero-meta">',
    );
    expect(paginaDestaques).toContain('<span class="sep-acao"> · </span>');
    expect(css).toMatch(
      /@media \(max-width: 600px\)[\s\S]*\.df-ui \.municipio-sub\.mun-hero-meta[\s\S]*flex-direction:\s*column/,
    );
    expect(css).toMatch(
      /@media \(max-width: 600px\)[\s\S]*\.df-ui \.municipio-sub\.mun-hero-meta \.sep-acao[\s\S]*display:\s*none/,
    );
  });
});
