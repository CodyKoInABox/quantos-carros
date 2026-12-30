/**
 * CSS de foco acessível moderno: skip-link em pílula + anéis :focus-visible.
 * Arquivo isolado — não edita style.css / main.ts / rodape-moderno.css.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/foco-acessivel-moderno.css");
const tema = ler("src/tema.ts");
const styleCss = ler("src/style.css");
const main = ler("src/main.ts");
const rodapeModerno = ler("src/rodape-moderno.css");

describe("foco-acessivel-moderno.css (isolamento)", () => {
  it("é importado por tema.ts e não por style.css / main.ts / rodape-moderno.css", () => {
    expect(tema).toContain('import "./foco-acessivel-moderno.css"');
    expect(
      tema.indexOf('import "./foco-acessivel-moderno.css"'),
    ).toBeGreaterThan(tema.indexOf('import "./dark-mode-polish.css"'));
    expect(styleCss).not.toContain("foco-acessivel-moderno");
    expect(main).not.toContain('import "./foco-acessivel-moderno.css"');
    expect(rodapeModerno).not.toContain("foco-acessivel-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });
});

describe("skip-link em pílula moderna", () => {
  it("usa seletor a.pular-conteudo com border-radius de pílula e clip-path", () => {
    expect(css).toMatch(/a\.pular-conteudo\s*\{[^}]*border-radius:\s*999px/s);
    expect(css).toMatch(
      /a\.pular-conteudo\s*\{[^}]*clip-path:\s*inset\(50%\)/s,
    );
    expect(css).toMatch(/a\.pular-conteudo\s*\{[^}]*z-index:\s*1300/s);
    expect(css).not.toMatch(/a\.pular-conteudo\s*\{[^}]*display:\s*none/s);
  });

  it("só revela com :focus-visible (sem :focus solto) e alvo ≥44px", () => {
    expect(css).toMatch(
      /a\.pular-conteudo:focus-visible\s*\{[^}]*clip-path:\s*none/s,
    );
    expect(css).toMatch(
      /a\.pular-conteudo:focus-visible\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(css).toMatch(
      /a\.pular-conteudo:focus-visible\s*\{[^}]*border-radius:\s*999px/s,
    );
    expect(css).toMatch(
      /a\.pular-conteudo:focus-visible\s*\{[^}]*outline:\s*3px\s+solid/s,
    );
    expect(css).toMatch(
      /a\.pular-conteudo:focus-visible\s*\{[^}]*text-decoration:\s*none/s,
    );
    expect(css).toContain("a.pular-conteudo:focus:not(:focus-visible)");
    // Sem regra que revele o skip-link só com :focus (mouse).
    expect(css).not.toMatch(/a\.pular-conteudo:focus\s*,/);
    expect(css).not.toMatch(/a\.pular-conteudo:focus\s*\{/);
  });

  it("tem tokens e reforço de contraste no modo escuro", () => {
    expect(css).toContain("--fam-anel");
    expect(css).toContain("--fam-anel-halo");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(
      /\[data-tema="escuro"\]\s*a\.pular-conteudo:focus-visible/,
    );
  });
});

describe("anéis :focus-visible consistentes", () => {
  it("cobre links, botões, selects, inputs e summary só com :focus-visible", () => {
    expect(css).toContain(
      ":where(a, button, input, select, textarea, summary):focus-visible",
    );
    expect(css).toContain(
      ":where(a, button, input, select, textarea, summary):focus:not(:focus-visible)",
    );
    expect(css).toContain(
      ':where(input[type="checkbox"], input[type="radio"]):focus-visible',
    );
    expect(css).toMatch(
      /:where\(a, button, input, select, textarea, summary\):focus-visible\s*\{[^}]*outline:\s*2px\s+solid/s,
    );
    expect(css).toMatch(
      /:where\(a, button, input, select, textarea, summary\):focus-visible\s*\{[^}]*outline-offset:\s*var\(--fam-offset/s,
    );
  });

  it("harmoniza chips e abas com outline-offset adequado", () => {
    for (const seletor of [
      ".mun-nav-pill",
      ".lug-pilula",
      ".preset-chip",
      ".rf-chip",
      ".aba-ranking",
      ".pq-chip-filtro",
    ]) {
      expect(css).toContain(seletor);
    }
    expect(css).toContain("outline-offset: var(--fam-offset-denso)");
  });

  it("landmarks usam :focus-visible e mode escuro reforça a cor do anel", () => {
    expect(css).toContain("#conteudo-principal:focus:not(:focus-visible)");
    expect(css).toContain("#conteudo-principal:focus-visible");
    expect(css).toContain("#mapa-area:focus-visible");
    expect(css).toContain("#pagina-municipio:focus-visible");
    expect(css).toMatch(
      /\[data-tema="escuro"\][\s\S]*#conteudo-principal:focus-visible/,
    );
  });

  it("tabindex=-1 com foco programático não mostra outline no mouse", () => {
    expect(css).toContain('[tabindex="-1"]:focus:not(:focus-visible)');
  });

  it("sub-rota temática força content-visibility: visible no scroll", () => {
    expect(css).toContain("[data-subrota-tema-scroll]");
    expect(css).toMatch(
      /\[data-subrota-tema-scroll\][\s\S]*?content-visibility:\s*visible\s*!important/,
    );
    expect(css).toContain("[data-subrota-tema-scroll] .secao");
    expect(css).toContain("[data-subrota-tema-scroll] .esqueleto");
    expect(css).toMatch(
      /\[data-subrota-tema-scroll\]\s*\.lug-todos-municipios\s*\.lug-tabela-municipios\s*tbody\s*tr/,
    );
  });

  it("sub-rota temática cancela scroll-behavior smooth no salto de entrada", () => {
    // html[data-subrota-tema-scroll] vence o smooth de style.css enquanto
    // o auto-scroll temático roda — senão behavior:"auto" anima o salto.
    expect(css).toMatch(
      /html\[data-subrota-tema-scroll\][\s\S]*?scroll-behavior:\s*auto\s*!important/,
    );
    expect(css).toMatch(
      /\[data-subrota-tema-scroll\]\s*\{[^}]*scroll-behavior:\s*auto\s*!important/s,
    );
  });
});

describe("constraints de viewport, motion e impressão", () => {
  it("evita overflow horizontal em 360px no skip-link focado", () => {
    expect(css).toMatch(
      /@media\s*\(max-width:\s*360px\)\s*\{[\s\S]*?a\.pular-conteudo:focus-visible[\s\S]*?max-width:\s*calc\(100vw\s*-\s*1rem\)/s,
    );
  });

  it("respeita prefers-reduced-motion e oculta skip-link em @media print", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*a\.pular-conteudo\s*\{[^}]*transition:\s*none/s,
    );
    expect(css).toMatch(
      /@media print\s*\{[^}]*a\.pular-conteudo[\s\S]*?#qc-anuncio-rota[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("suporta forced-colors no skip-link e controles nativos", () => {
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(
      /@media \(forced-colors:\s*active\)[\s\S]*?a\.pular-conteudo:focus-visible[\s\S]*?outline:\s*3px\s+solid\s+Highlight/s,
    );
  });
});
