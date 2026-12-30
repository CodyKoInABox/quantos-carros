/**
 * CSS tipográfico das páginas internas (breadcrumbs, títulos, ritmo).
 * Arquivo isolado — não edita style.css / main.ts / rodape-interno-moderno.css.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  CLASSE_BREADCRUMB,
  CLASSE_TRILHA,
  LARGURA_DESKTOP_EDITORIAL_PX,
  LARGURA_MOBILE_ESTREITA_PX,
} from "./layout-pagina";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/tipografia-interna-moderno.css");
const layoutTs = ler("src/layout-pagina.ts");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");

describe("tipografia-interna-moderno.css (isolamento)", () => {
  it("é importado por layout-pagina.ts e não por style.css / main.ts", () => {
    expect(layoutTs).toContain('import "./tipografia-interna-moderno.css"');
    expect(
      layoutTs.indexOf('import "./tipografia-interna-moderno.css"'),
    ).toBeGreaterThan(layoutTs.indexOf('import "./layout-chrome-moderno.css"'));
    expect(styleCss).not.toContain("tipografia-interna-moderno");
    expect(mainTs).not.toContain("tipografia-interna-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
    expect(layoutTs).not.toContain("rodape-interno-moderno");
    expect(styleCss).not.toContain("rodape-interno-moderno");
  });

  it("não altera a Home nem o cabeçalho 601–835px", () => {
    expect(css).toContain("body.em-pagina");
    expect(css).not.toMatch(/body:not\(\.em-pagina\)/);
    // Sem regras de chrome do header (só tipografia de páginas internas).
    expect(css).not.toMatch(/(^|[^\w-])\.cabecalho(\s|[,:{]|$)/m);
    expect(css).not.toContain("cabecalho-marca");
    expect(css).not.toContain("busca-global-botao");
    expect(css).not.toMatch(/@media\s*\(\s*min-width:\s*601px/);
    expect(css).not.toMatch(/max-width:\s*835px/);
  });
});

describe("tipografia-interna-moderno.css (breadcrumbs / trilha)", () => {
  it("cobre migalhas reais e aliases estruturais com › e foco nítido", () => {
    expect(CLASSE_BREADCRUMB).toBe("mun-breadcrumb");
    expect(CLASSE_TRILHA).toBe("trilha");
    expect(css).toContain(`.${CLASSE_BREADCRUMB}`);
    expect(css).toContain(".lug-migalhas");
    expect(css).toContain(".exc-migalhas");
    expect(css).toContain(".pq-breadcrumb");
    expect(css).toContain(".breadcrumb");
    expect(css).toContain(`.${CLASSE_TRILHA}`);
    expect(css).toContain(".trilha-nav");
    expect(css).toContain('nav[aria-label="Navegação estrutural"]');
    expect(css).toContain('nav[aria-label="Você está em"]');
    expect(css).toMatch(/content:\s*"›"\s*\/\s*""/);
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("text-decoration: underline");
    expect(css).toContain("--ti-link");
    expect(css).toContain("@media (forced-colors: active)");
  });
});

describe("tipografia-interna-moderno.css (títulos e ritmo)", () => {
  it("aplica hierarquia h1>h2>h3, balance, tracking e medida min(65ch, 100%)", () => {
    expect(css).toContain("text-wrap: balance");
    expect(css).toContain("text-wrap: pretty");
    expect(css).toContain("--ti-tracking-h1");
    expect(css).toContain("--ti-tracking-h2");
    expect(css).toContain("--ti-tracking-h3");
    expect(css).toContain("--ti-peso-h1");
    expect(css).toContain("--ti-peso-h2");
    expect(css).toContain("--ti-peso-h3");
    expect(css).toContain("letter-spacing");
    expect(css).toContain("max-width: min(65ch, 100%)");
    expect(css).toContain("--ti-medida");
    expect(css).toContain("--ti-espaco-apos-sub");
    expect(css).toContain(".municipio-titulo");
    expect(css).toContain(".municipio-sub");
    expect(css).toContain(".pagina-intro");
    expect(css).toContain(".texto-apoio");
    expect(css).toContain(".secao > h2");
    expect(css).toContain(".secao > h3");
    expect(LARGURA_DESKTOP_EDITORIAL_PX).toBe(1440);
    expect(css).toContain(
      `@media (min-width: ${LARGURA_DESKTOP_EDITORIAL_PX}px)`,
    );
  });

  it("reserva ritmo vertical entre seções sem tocar o hero da Home", () => {
    expect(css).toContain("body.em-pagina .pagina > .secao");
    expect(css).toContain("body.em-pagina #pagina-municipio > .mun-bloco");
    expect(css).toContain("--ti-espaco-secao");
    expect(css).toContain(".mun-hero + .secao");
    expect(css).not.toContain("#mapa");
    expect(css).not.toContain(".controles-principais");
  });
});

describe("tipografia-interna-moderno.css (360px, escuro, motion, print)", () => {
  it("protege overflow em 360px e cobre tema escuro / motion / print", () => {
    expect(LARGURA_MOBILE_ESTREITA_PX).toBe(360);
    expect(css).toContain(
      `@media (max-width: ${LARGURA_MOBILE_ESTREITA_PX}px)`,
    );
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.municipio-titulo[\s\S]*?text-wrap:\s*balance/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-breadcrumb a[\s\S]*?min-height:\s*0/,
    );
  });
});

describe("contraste AA dos tokens tipográficos internos", () => {
  const claro = {
    texto: "#1f2328",
    suave: "#57606a",
    fundo: "#ffffff",
  };
  const escuro = {
    texto: "#f8fafc",
    suave: "#cbd5e1",
    fundo: "#0f172a",
  };

  it("texto e apoio ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste(claro.texto, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.suave, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.suave, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});
