/**
 * CSS moderno do tooltip `.dica` e do card/bottom-sheet `#info` na Home.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(dir, "mapa-card-moderno.css"), "utf8");
const cartaoModulo = readFileSync(join(dir, "cartao-mapa-mobile.ts"), "utf8");
const main = readFileSync(join(dir, "main.ts"), "utf8");
const style = readFileSync(join(dir, "style.css"), "utf8");

describe("mapa-card-moderno.css", () => {
  it("é importado pelo módulo do cartão/bottom-sheet, não por main/style", () => {
    expect(cartaoModulo).toContain('import "./mapa-card-moderno.css"');
    expect(main).not.toContain('import "./mapa-card-moderno.css"');
    expect(style).not.toContain("mapa-card-moderno");
  });

  it("polimento do tooltip .dica: superfície, tabular-nums e nome em destaque", () => {
    expect(css).toContain(".mapa-palco .dica");
    expect(css).toContain(".mapa-palco .dica strong");
    expect(css).toContain(".mapa-palco .dica-acao");
    expect(css).toMatch(
      /\.mapa-palco \.dica\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.dica strong\s*\{[\s\S]*?font-weight:\s*700/s,
    );
    expect(css).toMatch(/border:\s*1px solid var\(--mapa-card-borda\)/);
  });

  it("card/painel e ações Abrir ficha + Comparar", () => {
    expect(css).toContain(".mapa-palco .info");
    expect(css).toContain(".mapa-palco .info-nome");
    expect(css).toContain(".mapa-palco .info-principal-valor");
    expect(css).toContain(".mapa-palco .info-link-ficha");
    expect(css).toContain(".mapa-palco .info-link-comparar");
    expect(css).toMatch(
      /\.mapa-palco \.info-acoes\s*\{[\s\S]*?grid-template-columns:\s*1fr 1fr/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.info-principal-valor\s*\{[\s\S]*?tabular-nums/s,
    );
  });

  it("bottom sheet mobile: alça, safe-area/nav e folga dos zoom controls", () => {
    expect(css).toContain(".mapa-palco .info.info--sheet");
    expect(css).toContain(".mapa-palco .info-alca");
    expect(css).toContain(".mapa-palco .info-alca-traco");
    expect(css).toContain("--altura-nav-mobile");
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toMatch(/@media \(max-width:\s*768px\),\s*\(hover:\s*none\)/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media \(min-width:\s*769px\) and \(hover:\s*hover\)[\s\S]*?max-width:\s*min\(24rem,\s*calc\(100% - 5\.5rem\)\)/s,
    );
  });

  it("modo escuro, prefers-reduced-motion e @media print", () => {
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-palco \.dica/);
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?\.mapa-palco \.info\.info--sheet/,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.mapa-palco \.dica/s,
    );
    expect(css).toMatch(/@media print[\s\S]*?\.mapa-palco \.dica/);
    expect(css).toMatch(/@media print[\s\S]*?\.mapa-palco \.info/);
  });
});

describe("htmlCartaoMapaMobile (ações modernas)", () => {
  it("cartão exporta Abrir ficha como CTA; Comparar sob Mais opções", () => {
    expect(cartaoModulo).toContain(">Abrir ficha</a>");
    expect(cartaoModulo).toContain('class="info-link info-link-comparar"');
    expect(cartaoModulo).toContain('class="info-mais"');
    expect(cartaoModulo).not.toContain("Ver ficha completa →");
    const iFicha = cartaoModulo.indexOf("info-link-ficha");
    const iMais = cartaoModulo.indexOf('class="info-mais"');
    const iComparar = cartaoModulo.indexOf("info-link-comparar");
    expect(iFicha).toBeGreaterThan(-1);
    expect(iMais).toBeGreaterThan(iFicha);
    expect(iComparar).toBeGreaterThan(iMais);
  });
});
