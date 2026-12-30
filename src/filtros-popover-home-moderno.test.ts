/**
 * CSS isolado do popover/sheet `"Filtros"` na Home — superfície, seções,
 * alvos de toque, posicionamento e isolamento de style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (arquivo: string) => readFileSync(join(dir, arquivo), "utf8");

const css = ler("filtros-popover-home-moderno.css");
const filtrosModulo = ler("filtros-mapa-mobile.ts");
const main = ler("main.ts");
const style = ler("style.css");
const rodape = ler("rodape-moderno.css");
const painelMun = ler("painel-municipio-home-moderno.css");
const homeMapa = ler("home-mapa-ui.css");

const IMPORT_CSS = 'import "./filtros-popover-home-moderno.css"';

describe("filtros-popover-home-moderno.css (isolamento)", () => {
  it("é importado pelo módulo de filtros e não por style/main/rodape/painel", () => {
    expect(filtrosModulo).toContain(IMPORT_CSS);
    expect(main).not.toContain("filtros-popover-home-moderno");
    expect(style).not.toContain("filtros-popover-home-moderno");
    expect(rodape).not.toContain("filtros-popover-home-moderno");
    expect(painelMun).not.toContain("filtros-popover-home-moderno");
    expect(homeMapa).not.toContain("filtros-popover-home-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("entra depois de mapa-mobile-*-moderno (vence no cascade)", () => {
    const iModerno = filtrosModulo.indexOf(
      'import "./mapa-mobile-moderno.css"',
    );
    const iUx = filtrosModulo.indexOf('import "./mapa-mobile-ux-moderno.css"');
    const iPopover = filtrosModulo.indexOf(IMPORT_CSS);
    expect(iModerno).toBeGreaterThan(-1);
    expect(iUx).toBeGreaterThan(iModerno);
    expect(iPopover).toBeGreaterThan(iUx);
  });

  it("não define regras de rodapé nem do painel de município", () => {
    expect(css).not.toContain("#rodape");
    expect(css).not.toMatch(/(?:^|[^\w-])\.rodape\b/m);
    expect(css).not.toContain(".mapa-palco .info");
    expect(css).not.toContain(".info.info--sheet");
    expect(css).not.toContain(".info-fechar");
    expect(css).not.toContain("--pmh-");
  });
});

describe("filtros-popover-home-moderno.css (visual)", () => {
  it("superfície moderna com tokens, borda e elevação suave", () => {
    expect(css).toContain("dialog.filtros-mapa-painel");
    expect(css).toMatch(/--fph-borda|--fph-sombra|--fph-raio/);
    expect(css).toContain("--fph-sombra");
    expect(css).toMatch(
      /dialog\.filtros-mapa-painel\s*\{[\s\S]*?overflow-x:\s*clip/s,
    );
    expect(css).toContain(".filtros-mapa-painel-cabecalho");
    expect(css).toContain(".filtros-mapa-fechar");
  });

  it("seções agrupadas com rótulos discretos via aria-label", () => {
    expect(css).toContain(".controles-principais");
    expect(css).toContain(".controles-refinar");
    expect(css).toContain(".controles-acoes");
    expect(css).toContain("content: attr(aria-label)");
    expect(css).toMatch(/text-transform:\s*uppercase/);
    expect(css).toContain(".presets-mapa");
    expect(css).toContain(".mapa-zoom-regiao");
  });

  it("alvos de toque ≥36–40px, :focus-visible nítido e select confortável", () => {
    expect(css).toContain("--fph-alvo: 2.5rem");
    expect(css).toContain("--fph-alvo-min: 2.25rem");
    expect(css).toContain(":focus-visible");
    expect(css).toMatch(
      /\.filtros-mapa-fechar\s*\{[\s\S]*?min-height:\s*var\(--fph-alvo\)/s,
    );
    expect(css).toMatch(
      /\.controles select\s*\{[\s\S]*?min-height:\s*var\(--fph-alvo\)/s,
    );
    expect(css).toMatch(
      /\.acoes-mapa (?:a|button)\s*\{[\s\S]*?min-height:\s*var\(--fph-alvo\)/s,
    );
    expect(css).toContain("outline: 2px solid var(--fph-anel)");
  });

  it("posicionamento seguro em 360px, ~700px e 1440px", () => {
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toContain("@media (min-width: 601px)");
    expect(css).toContain("@media (min-width: 601px) and (max-width: 900px)");
    expect(css).toContain("@media (min-width: 1440px)");
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?max-width:\s*calc\(100vw - 2rem\)/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*900px\)[\s\S]*?max-width:\s*calc\(100vw - 1\.5rem\)/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?--altura-nav-mobile/s,
    );
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?overflow-x:\s*clip/s,
    );
  });

  it("modo escuro, prefers-reduced-motion e @media print ocultam controles", () => {
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?dialog\.filtros-mapa-painel/,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.filtros-mapa-abrir[\s\S]*?display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?dialog\.filtros-mapa-painel[\s\S]*?display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.filtros-mapa-fechar[\s\S]*?display:\s*none/s,
    );
  });

  it("escopo Home: body:not(.em-pagina) e textos sem corte (overflow-wrap)", () => {
    expect(css).toContain("body:not(.em-pagina)");
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toContain("white-space: normal");
  });

  it('desktop: "Marca ou modelo" ganha largura para o placeholder completo', () => {
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?\.controle\.filtro-veiculo\s*\{[\s\S]*?flex:\s*1\s+1\s+240px/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?\.filtro-veiculo\s*\.busca\s*\{[\s\S]*?min-width:\s*min\(240px,\s*100%\)/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?\.filtro-veiculo\s*\.busca\s*\{[\s\S]*?max-width:\s*none/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?\.controle\.mais-filtros\s*\{[\s\S]*?flex:\s*0\s+1\s+auto/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.filtro-veiculo\s*\.busca\s*\{[\s\S]*?min-width:\s*0/s,
    );
  });
});

describe("filtros-popover-home-moderno.css (pt-BR / estrutura HTML)", () => {
  it("HTML da Home mantém rótulos em pt-BR nas seções do painel", () => {
    const html = readFileSync(join(dir, "..", "index.html"), "utf8");
    expect(html).toContain('id="filtros-mapa-painel"');
    expect(html).toContain('class="filtros-mapa-painel"');
    expect(html).toContain("Filtros do mapa");
    expect(html).toContain('aria-label="Área e período"');
    expect(html).toContain('aria-label="Filtrar frota"');
    expect(html).toContain('aria-label="Ações do mapa"');
    expect(html).toContain("Fechar filtros");
    expect(html).toContain(">Filtros</span>");
  });
});
