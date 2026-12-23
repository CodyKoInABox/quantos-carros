import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

describe("design-system.css", () => {
  const css = ler("./design-system.css");
  const main = ler("./main.ts");
  const html = ler("../index.html");

  it("é importado em main.ts após style.css", () => {
    const iStyle = main.indexOf('import "./style.css"');
    const iDs = main.indexOf('import "./design-system.css"');
    expect(iStyle).toBeGreaterThanOrEqual(0);
    expect(iDs).toBeGreaterThan(iStyle);
  });

  it("cabeçalho sem subtítulo redundante nem mês de referência", () => {
    expect(html).not.toContain('class="subtitulo"');
    expect(html).not.toContain("Veículos registrados por município</p>");
    expect(html).not.toContain('id="mes-referencia"');
    expect(html).not.toContain('class="nav-pesquisa"');
    expect(css).toMatch(/\.cabecalho \.subtitulo/);
    expect(css).toMatch(/\.cabecalho \.mes/);
  });

  it("neutraliza o destaque permanente de Pesquisa no nav", () => {
    expect(css).toMatch(
      /\.nav-topo a\.nav-pesquisa(?::visited)?[^{]*\{[^}]*color:\s*var\(--cor-texto-suave\)/,
    );
    expect(css).toMatch(
      /\.nav-topo a(?:\.nav-pesquisa)?\[aria-current="page"\]/,
    );
  });

  it("zera links azul/roxo cru com tokens --cor-link", () => {
    expect(css).toMatch(/a:visited\s*\{[^}]*color:\s*var\(--cor-link\)/s);
    expect(css).toMatch(/\.lug-migalhas a/);
    expect(css).toMatch(/\.rodape a/);
    expect(css).toMatch(/a\[data-voltar\]/);
  });

  it("botões <a> primários mantêm texto branco sobre --cor-acento", () => {
    expect(css).toMatch(/--cor-texto-sobre-primaria:\s*#ffffff/);
    expect(css).toMatch(
      /a\.mun-acao-destaque:visited[\s\S]*?color:\s*var\(--cor-texto-sobre-primaria/,
    );
    expect(css).toMatch(
      /a\.mun-acao-destaque\[data-voltar\]:visited[\s\S]*?color:\s*var\(--cor-texto-sobre-primaria/,
    );
    expect(css).toMatch(
      /a\.onboarding-mapa-acao--primaria:visited[\s\S]*?color:\s*var\(--cor-texto-sobre-primaria/,
    );
    expect(css).toMatch(
      /a\.mun-acao-destaque:focus-visible[\s\S]*?color:\s*var\(--cor-texto-sobre-primaria/,
    );
  });

  it("define superfícies modernas claro/escuro e tabular-nums", () => {
    expect(css).toMatch(/--cor-fundo:\s*#f8fafc;/);
    expect(css).toMatch(/--cor-texto:\s*#0f172a;/);
    expect(css).toMatch(/--cor-texto-suave:\s*#475569;/);
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?--cor-fundo:\s*#0b1120;/);
    expect(css).toMatch(/font-variant-numeric:\s*tabular-nums/);
    expect(css).toMatch(/-webkit-font-smoothing:\s*antialiased/);
    expect(css).toMatch(/letter-spacing:\s*-0\.02em/);
  });

  it("estiliza selects com appearance none e seta SVG", () => {
    expect(css).toMatch(/appearance:\s*none/);
    expect(css).toMatch(/--ds-select-seta:/);
    expect(css).toMatch(/--ds-controle-raio:\s*10px/);
  });

  it("moderniza a pílula Ctrl+K do cabeçalho", () => {
    expect(css).toMatch(/\.busca-global-botao\s*\{/);
    expect(css).toMatch(/\.busca-global-botao-atalho\s*\{/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/@media print/);
  });
});
