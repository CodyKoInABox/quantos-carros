/**
 * Rodapé das páginas internas (`body.em-pagina`): CSS isolado.
 * Garante polimento nas rotas fora da Home e que o rodapé compacto
 * da Home (`body:not(.em-pagina)` em rodape-moderno.css / PR #783)
 * permanece intacto.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

describe("rodape-interno-moderno.css (import isolado)", () => {
  it("é importado por rodape.ts e não por style.css / main.ts", () => {
    const rodapeTs = ler("rodape.ts");
    expect(rodapeTs).toContain('import "./rodape-interno-moderno.css"');
    expect(rodapeTs.indexOf('import "./rodape-moderno.css"')).toBeLessThan(
      rodapeTs.indexOf('import "./rodape-interno-moderno.css"'),
    );
    expect(ler("style.css")).not.toContain("rodape-interno-moderno");
    expect(ler("main.ts")).not.toContain("rodape-interno-moderno");
    const css = ler("rodape-interno-moderno.css");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
    expect(css).not.toMatch(/@import\s+["'].*rodape-moderno\.css/);
  });

  it("só estiliza body.em-pagina — nunca sobrescreve a Home", () => {
    const css = ler("rodape-interno-moderno.css");
    expect(css).toContain("body.em-pagina .rodape.rodape-moderno");
    expect(css).not.toContain("rota-mapa");
    // Removem-se comentários: o texto de cabeçalho cita a Home, mas
    // nenhum seletor real pode usar body:not(.em-pagina).
    const semComentarios = css
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/\/\/[^\n]*/g, " ");
    expect(semComentarios).not.toMatch(/body:not\(\.em-pagina\)/);
    const seletoresRodape = semComentarios.match(
      /(?:^|[}\s,])([^{}@/\n]*\.rodape\.rodape-moderno[^{]*)\{/g,
    );
    expect(seletoresRodape?.length).toBeGreaterThan(3);
    for (const sel of seletoresRodape ?? []) {
      expect(sel).toMatch(/body\.em-pagina/);
    }
  });

  it("dá respiro, borda, separação e folga mobile 58px + safe-area", () => {
    const css = ler("rodape-interno-moderno.css");
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s*\{[^}]*border-top:\s*1px\s+solid\s+var\(--cor-borda\)/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s*\{[^}]*gap:\s*0\.7rem/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-resumo\s*\{[^}]*gap:\s*0\.55rem\s+1\.15rem/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-nav\s*\{[^}]*gap:\s*0\.45rem\s+1rem/s,
    );
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("overflow-wrap: break-word");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(/@media \(max-width:\s*600px\)/);
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?body\.em-pagina\s+\.rodape\.rodape-moderno\s*\{[\s\S]*?var\(--altura-nav-mobile,\s*58px\)[\s\S]*?safe-area-inset-bottom/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.rodape-resumo\s*\{[^}]*flex-direction:\s*column/s,
    );
    expect(css).toMatch(/@media \(max-width:\s*360px\)/);
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.rodape-sep\s*\{\s*display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.rodape-nav[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.atalhos-rodape[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("prefers-reduced-motion");
  });

  it("oculta .rodape-mapa-site na Home e estiliza em body.em-pagina", () => {
    const css = ler("rodape-interno-moderno.css");
    // Home: regra base — não infla o rodapé compacto de 1 linha.
    expect(css).toMatch(/\.rodape-mapa-site\s*\{\s*display:\s*none\s*;/);
    // Internas: flex centralizado, wrap, alvos confortáveis, focus-visible.
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-mapa-site\s*\{[^}]*display:\s*flex/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-mapa-site\s*\{[^}]*justify-content:\s*center/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-mapa-site\s*\{[^}]*flex-wrap:\s*wrap/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-mapa-site\s+a\s*\{[^}]*min-height:\s*2\.25rem/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-mapa-site\s+a:focus-visible/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.rodape-mapa-site\s+a\s*\{[^}]*min-height:\s*2\.5rem/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.rodape-mapa-site[\s\S]*display:\s*none\s*!important/,
    );
    // Tema escuro: contraste AA nos links do mapa do site.
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*\.rodape-mapa-site[\s\S]*var\(--cor-link\)/,
    );
  });

  it("alinha linhas do rodapé à coluna de 64rem (igual .pagina / cabecalho)", () => {
    const css = ler("rodape-interno-moderno.css");
    const blocoRodape = css.match(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s*\{([^}]*)\}/,
    );
    expect(blocoRodape).not.toBeNull();
    // Full-bleed: borda/fundo 100%; sem padding-inline no pai (evita
    // duplicar o clamp das linhas).
    expect(blocoRodape![1]).toMatch(/max-width:\s*none/);
    expect(blocoRodape![1]).toMatch(/padding-inline:\s*0/);
    expect(blocoRodape![1]).not.toMatch(/max-width:\s*100%/);
    expect(blocoRodape![1]).not.toMatch(/max-width:\s*72rem/);
    expect(blocoRodape![1]).not.toMatch(/max-width:\s*min\(64rem/);

    // #rodape vence o max-width 64rem de layout-chrome (importado depois).
    const blocoId = css.match(
      /body\.em-pagina\s+#rodape\.rodape\.rodape-moderno\s*\{([^}]*)\}/,
    );
    expect(blocoId).not.toBeNull();
    expect(blocoId![1]).toMatch(/max-width:\s*none/);
    expect(blocoId![1]).toMatch(/padding-inline:\s*0/);
    expect(blocoId![1]).toMatch(/margin-inline:\s*0/);

    const blocoLinhas = css.match(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-linha\s*,\s*body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-mapa-site\s*\{([^}]*)\}/,
    );
    expect(blocoLinhas).not.toBeNull();
    expect(blocoLinhas![1]).toMatch(/max-width:\s*min\(64rem,\s*100%\)/);
    expect(blocoLinhas![1]).toMatch(/margin-inline:\s*auto/);
    expect(blocoLinhas![1]).toMatch(
      /padding-inline:\s*clamp\(1rem,\s*3vw,\s*2rem\)/,
    );
    expect(blocoLinhas![1]).toMatch(/box-sizing:\s*border-box/);
    // Não reintroduz a coluna larga de 72rem das linhas base.
    expect(blocoLinhas![1]).not.toMatch(/72rem/);

    // O bloco display:flex do mapa do site não pode resetar a coluna.
    const blocoMapa = css.match(
      /body\.em-pagina\s+\.rodape\.rodape-moderno\s+\.rodape-mapa-site\s*\{[^}]*display:\s*flex[^}]*\}/s,
    );
    expect(blocoMapa).not.toBeNull();
    expect(blocoMapa![0]).toMatch(/max-width:\s*min\(64rem,\s*100%\)/);
    expect(blocoMapa![0]).toMatch(/margin-inline:\s*auto/);
    expect(blocoMapa![0]).toMatch(
      /padding-inline:\s*clamp\(1rem,\s*3vw,\s*2rem\)/,
    );
    expect(blocoMapa![0]).not.toMatch(/max-width:\s*100%/);
    expect(blocoMapa![0]).not.toMatch(/margin:\s*0/);

    // Em ≤360px o padding das linhas aperta (0.7rem), sem padding no pai.
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.rodape-linha[\s\S]*?padding-inline:\s*0\.7rem/,
    );
  });
});

describe("Home compacta permanece intacta (rodape-moderno.css / PR #783)", () => {
  it("mantém linha única ~32–40px, column-gap 0.9rem e gap do resumo", () => {
    const css = ler("rodape-moderno.css");
    const bloco601 = css.match(
      /@media \(min-width:\s*601px\)\s*\{([\s\S]*?)\n\}/,
    );
    expect(bloco601).not.toBeNull();
    const desktop = bloco601![1];

    const footer = desktop.match(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s*\{([^}]*)\}/,
    );
    expect(footer).not.toBeNull();
    expect(footer![1]).toMatch(/min-height:\s*2rem/);
    expect(footer![1]).toMatch(/padding-block:\s*0\.2rem/);
    expect(footer![1]).toMatch(/column-gap:\s*0\.9rem/);

    const resumo = desktop.match(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-resumo\s*\{([^}]*)\}/,
    );
    expect(resumo).not.toBeNull();
    expect(resumo![1]).toMatch(/flex-wrap:\s*nowrap/);
    expect(resumo![1]).toMatch(/gap:\s*0\.5rem\s+1rem/);
    expect(resumo![1]).not.toMatch(/width:\s*100%/);

    // O CSS interno não deve aparecer em rodape-moderno.css.
    expect(css).not.toContain("rodape-interno");
  });

  it("não esconde fontes/legal da Home via seletor interno", () => {
    const interno = ler("rodape-interno-moderno.css");
    // Fora de @media print, fontes e legal devem permanecer visíveis.
    const tela = interno.split("@media print")[0] ?? interno;
    expect(tela).not.toMatch(
      /body\.em-pagina[\s\S]*?\.rodape-fontes\s*\{[^}]*display:\s*none/s,
    );
    expect(tela).not.toMatch(
      /body\.em-pagina[\s\S]*?\.rodape-legal\s*\{[^}]*display:\s*none/s,
    );
  });
});
