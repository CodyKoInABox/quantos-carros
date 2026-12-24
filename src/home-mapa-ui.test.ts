import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = () =>
  readFileSync(new URL("./home-mapa-ui.css", import.meta.url), "utf8");
const onboardingModulo = () =>
  readFileSync(new URL("./onboarding-mapa.ts", import.meta.url), "utf8");
const html = () =>
  readFileSync(new URL("../index.html", import.meta.url), "utf8");

describe("home-mapa-ui.css (modernização da Home)", () => {
  it("é importado pelo módulo do mapa (onboarding-mapa), não por main.ts", () => {
    expect(onboardingModulo()).toContain('import "./home-mapa-ui.css"');
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(main).not.toContain('import "./home-mapa-ui.css"');
  });

  it("oculta o resumo-mapa redundante no mapa", () => {
    expect(css()).toMatch(
      /body:not\(\.em-pagina\)\s+\.resumo-mapa\s*\{[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("compacta o onboarding em pílula com blur moderno", () => {
    const texto = css();
    expect(texto).toMatch(
      /body:not\(\.em-pagina\)\s+\.onboarding-mapa\s*\{[\s\S]*?border-radius:\s*999px/s,
    );
    expect(texto).toMatch(/backdrop-filter:\s*blur\(12px\)/);
    expect(texto).toMatch(/-webkit-backdrop-filter:\s*blur\(12px\)/);
  });

  it("posiciona a legenda no canto inferior direito no desktop", () => {
    expect(css()).toMatch(
      /@media \(min-width:\s*769px\)[\s\S]*?body:not\(\.em-pagina\)\s+\.legenda\s*\{[\s\S]*?right:\s*0\.75rem/s,
    );
  });

  it("oculta o rodapé institucional no mapa mobile", () => {
    expect(css()).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*?body:not\(\.em-pagina\)\s+\.rodape\s*\{[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("suaviza o segmented control da toolbar (sem azul pesado)", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.barra-mapa-flutuante\s+\.metrica--barra\s*\{[\s\S]*?border-radius:\s*999px/s,
    );
    expect(texto).toMatch(
      /\.metrica--barra\s+label:has\(input:checked\)\s*\{[\s\S]*?background:\s*var\(--cor-painel\)/s,
    );
    expect(texto).not.toMatch(
      /\.barra-mapa-flutuante\s+\.metrica--barra\s+label:has\(input:checked\)\s*\{[\s\S]*?background:\s*var\(--cor-acento\)/s,
    );
  });

  it("select da barra mantém chevron SVG (sem background shorthand)", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.controle--barra select\s*\{[\s\S]*?background-image:\s*var\(--ds-select-seta\)/s,
    );
    expect(texto).toMatch(
      /\.controle--barra select\s*\{[\s\S]*?padding:[^;]*1\.65rem/s,
    );
    // Shorthand `background:` apagaria a seta do design-system.
    expect(texto).not.toMatch(
      /\.controle--barra select\s*\{[^}]*\bbackground:\s*color-mix/s,
    );
  });

  it("dá largura extra ao #tipo para 'Todos os veículos' sem subir a barra", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.controle--barra-tipo select#tipo\s*\{[\s\S]*?max-width:\s*min\(14\.5rem/s,
    );
    // Não encolhe no flex da barra (evita clip do rótulo longo).
    expect(texto).toMatch(/\.controle--barra-tipo\s*\{[\s\S]*?flex:\s*none/s);
  });

  it("em ≤360px o #tipo cabe 'Todos os veículos' acima dos 132px do mobile-ux", () => {
    const texto = css();
    expect(texto).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.controle--barra-tipo select#tipo\s*\{[\s\S]*?max-width:\s*min\(9\.25rem/s,
    );
    expect(texto).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.controle--barra-tipo select#tipo\s*\{[\s\S]*?min-width:\s*9rem/s,
    );
    // Sem overflow horizontal forçado nem altura extra na barra.
    expect(texto).not.toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.controle--barra-tipo select#tipo\s*\{[^}]*\bheight:\s*/s,
    );
    expect(texto).not.toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.mapa-shell-filtros\s*\{[^}]*overflow-x:\s*visible/s,
    );
  });

  it("index.html separa tipo (aria) e métrica (legend) na barra", () => {
    const markup = html();
    expect(markup).toContain('id="tipo"');
    expect(markup).toContain('aria-label="Tipo de veículo"');
    expect(markup).toContain("controle--barra-tipo");
    expect(markup).toMatch(
      /<fieldset class="controle metrica metrica--barra">\s*<legend class="sr-only">Métrica<\/legend>/s,
    );
    expect(markup).toContain('name="metrica" value="total"');
    expect(markup).toContain("Por 1.000");
    expect(markup).toMatch(/% da\s+frota/);
  });

  it("mantém a métrica oculta na barra em ≤600px (fica nos Filtros)", () => {
    expect(css()).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.metrica--barra\s*\{[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("respeita prefers-reduced-motion e @media print", () => {
    const texto = css();
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.onboarding-mapa/s,
    );
    expect(texto).toMatch(/@media print[\s\S]*?\.onboarding-mapa/s);
  });
});

describe("barra inferior mobile sem aba Buscar duplicada", () => {
  it("index.html tem exatamente 5 abas de navegação", () => {
    const markup = html();
    expect(markup).toContain('data-nav-mobile="mapa"');
    expect(markup).toContain('data-nav-mobile="pesquisa"');
    expect(markup).toContain('data-nav-mobile="ranking"');
    expect(markup).toContain('data-nav-mobile="exclusivos"');
    expect(markup).toContain('data-nav-mobile="favoritos"');
    expect(markup).not.toContain('data-nav-mobile="buscar"');
    expect(markup).not.toContain("nav-mobile-inferior-buscar");
    // Busca global permanece no cabeçalho.
    expect(markup).toContain("data-busca-global");
    expect(markup).toContain('id="busca-global-botao"');
  });
});
