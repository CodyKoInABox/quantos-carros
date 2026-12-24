/**
 * CSS de botões/chips moderno: estados hover/active/disabled/aria-pressed.
 * Arquivo isolado — não edita style.css / main.ts / rodape-moderno.css /
 * CSS de header ou home.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/botoes-chips-moderno.css");
const tema = ler("src/tema.ts");
const styleCss = ler("src/style.css");
const main = ler("src/main.ts");
const rodapeModerno = ler("src/rodape-moderno.css");
const navTopoModerno = ler("src/nav-topo-moderno.css");
const homeMapa = ler("src/home-mapa-ui.css");

describe("botoes-chips-moderno.css (isolamento)", () => {
  it("é importado por tema.ts depois do foco acessível e não por style/main/chrome", () => {
    expect(tema).toContain('import "./botoes-chips-moderno.css"');
    expect(tema.indexOf('import "./botoes-chips-moderno.css"')).toBeGreaterThan(
      tema.indexOf('import "./foco-acessivel-moderno.css"'),
    );
    expect(styleCss).not.toContain("botoes-chips-moderno");
    expect(main).not.toContain('import "./botoes-chips-moderno.css"');
    expect(rodapeModerno).not.toContain("botoes-chips-moderno");
    expect(navTopoModerno).not.toContain("botoes-chips-moderno");
    expect(homeMapa).not.toContain("botoes-chips-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("não redefine alturas/larguras/paddings que quebram chrome compacto", () => {
    expect(css).not.toMatch(
      /(?:^|[^\w-])(?:min-height|height|min-width|width|padding(?:-(?:top|bottom|left|right|block|inline))?)\s*:/m,
    );
    expect(css).toContain("touch-action: manipulation");
    expect(css).toContain(".mapa-zoom-btn");
    expect(css).toContain(".nav-mobile-inferior");
    expect(css).toContain(".rodape");
  });
});

describe("estados harmonizados (claro / escuro)", () => {
  it("define tokens locais e variantes no tema escuro", () => {
    expect(css).toContain("--bcm-transicao");
    expect(css).toContain("--bcm-hover-fundo");
    expect(css).toContain("--bcm-ativo-fundo");
    expect(css).toContain("--bcm-pressionado-fundo");
    expect(css).toContain("--bcm-primario-hover");
    expect(css).toContain("--bcm-disabled-opacidade");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(/\[data-tema="escuro"\][\s\S]*--bcm-pressionado-fundo/);
  });

  it("cobre botões primários, secundários, .btn* e chips/pílulas", () => {
    for (const seletor of [
      "button",
      ".btn-imprimir",
      ".btn-favorito",
      ".mun-acao",
      ".mun-acao-destaque",
      ".botao-mais",
      ".preset-chip",
      ".rf-chip",
      ".mun-nav-pill",
      ".fav-filtro",
      ".exc-raridade-chip",
      ".pq-chip-filtro",
    ]) {
      expect(css).toContain(seletor);
    }
  });

  it("harmoniza :hover, :active, :disabled e [aria-pressed=true]", () => {
    expect(css).toContain(":hover:not(:disabled)");
    expect(css).toContain(":active:not(:disabled)");
    expect(css).toContain(":disabled");
    expect(css).toContain('[aria-disabled="true"]');
    expect(css).toContain('[aria-pressed="true"]');
    expect(css).toContain("cursor: not-allowed");
    expect(css).toContain("opacity: var(--bcm-disabled-opacidade)");
    expect(css).toMatch(
      /\.mun-acao-destaque[\s\S]*:hover:not\(:disabled\)[\s\S]*--bcm-primario-hover/,
    );
    expect(css).toMatch(
      /\[aria-pressed="true"\][\s\S]*--bcm-pressionado-fundo/,
    );
  });
});

describe("constraints de viewport, motion e impressão", () => {
  it("evita overflow horizontal em 360px sem alterar dimensões base", () => {
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media\s*\(max-width:\s*360px\)\s*\{[\s\S]*?max-width:\s*100%/s,
    );
    expect(css).toMatch(
      /@media\s*\(max-width:\s*360px\)\s*\{[\s\S]*?box-sizing:\s*border-box/s,
    );
  });

  it("respeita prefers-reduced-motion e mantém @media print intacto", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*transition:\s*none\s*!important/,
    );
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.btn-imprimir[\s\S]*transition:\s*none\s*!important/,
    );
  });

  it("suporta forced-colors nos controles pressionados", () => {
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(
      /@media \(forced-colors:\s*active\)[\s\S]*\[aria-pressed="true"\][\s\S]*Highlight/,
    );
  });
});
