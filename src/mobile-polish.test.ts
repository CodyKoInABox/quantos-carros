/**
 * Polimento mobile das páginas internas: CSS isolado importado pela barra.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = () =>
  readFileSync(new URL("./mobile-polish.css", import.meta.url), "utf8");
const navModulo = () =>
  readFileSync(new URL("./nav-mobile-inferior.ts", import.meta.url), "utf8");
const style = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = () => readFileSync(new URL("./main.ts", import.meta.url), "utf8");

describe("mobile-polish.css", () => {
  it("é importado por nav-mobile-inferior (chunk async) e não por style.css/main.ts", () => {
    expect(navModulo()).toMatch(
      /void\s+import\(\s*["']\.\/mobile-polish\.css["']\s*\)/,
    );
    expect(navModulo()).toContain('import "./nav-mobile-ui.css"');
    expect(style()).not.toContain("mobile-polish.css");
    expect(main()).not.toContain("mobile-polish.css");
  });

  it("mira ≤640px / 360px com overflow clip e folga da nav inferior", () => {
    const texto = css();
    expect(texto).toMatch(/@media \(max-width: 640px\)/);
    expect(texto).toMatch(/@media \(max-width: 360px\)/);
    expect(texto).toMatch(/overflow-x:\s*clip/);
    expect(texto).toMatch(
      /padding-bottom:\s*calc\(\s*1\.5rem \+ var\(--altura-nav-mobile/,
    );
    expect(texto).toMatch(/env\(safe-area-inset-bottom/);
  });

  it("reserva espaço no rodapé para .voltar-topo não cobrir o texto", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.rodape\s*\{[\s\S]*?3\.25rem \+ var\(--altura-nav-mobile/,
    );
    expect(texto).toMatch(/\.voltar-topo[\s\S]*?altura-nav-mobile/);
  });

  it("adapta KPIs e evita quebra no meio dos números", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.mun-kpis[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    );
    expect(texto).toMatch(/\.mun-kpis dd[\s\S]*overflow-wrap:\s*normal/);
    expect(texto).toMatch(/\.mun-kpis dd > \.sub/);
    expect(texto).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it("trilhos de abas/filtros rolam sem scrollbar e com alvo ≥40px", () => {
    const texto = css();
    expect(texto).toMatch(/\.mun-nav-secoes-rolagem[\s\S]*overflow-x:\s*auto/);
    expect(texto).toMatch(/\.br-cat-seletor[\s\S]*overflow-x:\s*auto/);
    expect(texto).toMatch(/\.rm-presets[\s\S]*:not\(\.cat-mm-filtro-chips\)/);
    expect(texto).toMatch(/\.lug-pilulas[\s\S]*overflow-x:\s*auto/);
    expect(texto).toMatch(/scrollbar-width:\s*none/);
    expect(texto).toMatch(/::-webkit-scrollbar[\s\S]*display:\s*none/);
    expect(texto).toMatch(/\.mun-nav-pill[\s\S]*min-height:\s*40px/);
    expect(texto).toMatch(/\.aba-ranking[\s\S]*min-height:\s*40px/);
  });

  it("chips curtos de ranking marcas e favoritos usam flex-wrap (sem corte oculto)", () => {
    const texto = css();
    expect(texto).toMatch(
      /\.rm-presets\.cat-mm-filtro-chips[\s\S]*flex-wrap:\s*wrap/,
    );
    expect(texto).toMatch(
      /\.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*flex-wrap:\s*wrap/,
    );
    expect(texto).toMatch(
      /\.fav-filtros-uf \.mun-nav-secoes-rolagem[\s\S]*flex-wrap:\s*wrap/,
    );
    expect(texto).toMatch(
      /\.rm-presets\.cat-mm-filtro-chips[\s\S]*overflow-x:\s*visible/,
    );
    expect(texto).toMatch(
      /\.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*overflow-x:\s*visible/,
    );
    // #/favoritos reusa #pagina-municipio — trilho nowrap não pode alcançar .fav-filtros.
    expect(texto).toMatch(
      /#pagina-municipio\s+\.mun-nav-secoes:not\(\.fav-filtros\)\s*>\s*\.mun-nav-secoes-rolagem/,
    );
    expect(texto).toContain(
      "#pagina-municipio .fav-filtros .mun-nav-secoes-rolagem",
    );
    expect(texto).toMatch(
      /#pagina-municipio \.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*flex-wrap:\s*wrap/,
    );
  });

  it("cabeçalhos de ação quebram sem esmagar botões", () => {
    const texto = css();
    expect(texto).toMatch(/\.mun-acoes-rapidas[\s\S]*flex-wrap:\s*wrap/);
    expect(texto).toMatch(/\.df-hero-acoes[\s\S]*flex-wrap:\s*wrap/);
    expect(texto).toMatch(/min-width:\s*min\(100%,\s*9\.5rem\)/);
    expect(texto).toMatch(/\.mun-acao[\s\S]*min-height:\s*44px/);
  });

  it("limpa impressão e usa tokens no tema escuro", () => {
    const texto = css();
    expect(texto).toMatch(/@media print/);
    expect(texto).toMatch(
      /@media print[\s\S]*padding-bottom:\s*0\s*!important/,
    );
    expect(texto).toMatch(/@media print[\s\S]*\.nav-mobile-inferior/);
    expect(texto).toMatch(/:root\[data-tema="escuro"\]/);
    expect(texto).toMatch(/var\(--ds-card-bg/);
  });
});
