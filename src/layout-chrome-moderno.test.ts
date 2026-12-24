/**
 * CSS moderno do chrome de layout-base (páginas, rodapé, skip-link).
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CLASSE_BREADCRUMB,
  LARGURA_MOBILE_ESTREITA_PX,
  aplicarClasseEmPagina,
} from "./layout-pagina";
import {
  CLASSE_PULAR_CONTEUDO,
  HREF_PULAR_CONTEUDO,
  ROTULO_PULAR_CONTEUDO,
} from "./pular-conteudo";
import {
  CLASSE_RODAPE_DATA,
  CLASSE_RODAPE_MODERNO,
  htmlRodape,
  type OpcoesRodape,
} from "./rodape";
import { HASH_DESTAQUES, HASH_SOBRE } from "./rotas";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/layout-chrome-moderno.css");
const layoutTs = ler("src/layout-pagina.ts");
const rodapeTs = ler("src/rodape.ts");
const pularTs = ler("src/pular-conteudo.ts");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");

const OPCOES: OpcoesRodape = {
  senatranUrl: "https://www.gov.br/senatran/exemplo",
  mesReferenciaRotulo: "outubro de 2026",
  modificadoEm: "15/11/2026",
  populacaoAno: 2024,
  hashDestaques: HASH_DESTAQUES,
  hashSobre: HASH_SOBRE,
};

describe("layout-chrome-moderno.css (import isolado)", () => {
  it("é importado pelos três módulos e não por style.css / main.ts", () => {
    expect(layoutTs).toContain('import "./layout-chrome-moderno.css"');
    expect(rodapeTs).toContain('import "./layout-chrome-moderno.css"');
    expect(pularTs).toContain('import "./layout-chrome-moderno.css"');
    expect(styleCss).not.toContain("layout-chrome-moderno");
    expect(mainTs).not.toContain("layout-chrome-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre ritmo de página, skip-link, rodapé, foco, 360px, escuro, motion e print", () => {
    expect(css).toContain("body.em-pagina .pagina");
    expect(css).toContain("body.em-pagina #pagina-municipio");
    expect(css).toContain(".subsecao");
    expect(css).toContain(`.${CLASSE_BREADCRUMB}`);
    expect(css).toContain(".pular-conteudo");
    expect(css).toContain(".pular-conteudo:focus-visible");
    const tela = css.split("@media print")[0] ?? css;
    expect(tela).not.toMatch(/\.pular-conteudo\s*\{[^}]*display:\s*none/s);
    expect(css).toContain("clip-path: inset(50%)");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(".rodape.rodape-moderno");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(".rodape-data");
    expect(css).toContain(".rodape-competencia-mes");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain(
      `@media (max-width: ${LARGURA_MOBILE_ESTREITA_PX}px)`,
    );
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*\.pular-conteudo[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("print-color-adjust");
    expect(css).toContain("--lc-anel");
    expect(css).toContain("var(--cor-texto-suave");
    expect(css).toContain("var(--cor-link");
  });

  it("mantém alvos do rodapé compactos no desktop e 44px no touch/mobile", () => {
    expect(css).toMatch(
      /\.rodape\.rodape-moderno \.rodape-nav a,\s*\.rodape\.rodape-moderno \.atalhos-rodape\s*\{[^}]*min-height:\s*24px/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\),\s*\(hover:\s*none\)\s+and\s+\(pointer:\s*coarse\)[\s\S]*?\.rodape\.rodape-moderno \.rodape-nav a[\s\S]*?min-height:\s*44px/,
    );
    expect(css).toMatch(
      /\.rodape\.rodape-moderno \.rodape-nav a:focus-visible[\s\S]*?outline:\s*2px\s+solid\s+var\(--lc-anel\)/,
    );
  });

  it("centraliza páginas internas em 64rem e alinha o rodapé (Home full-bleed)", () => {
    const tela = css.split("@media print")[0] ?? css;
    expect(tela).toMatch(
      /body\.em-pagina \.pagina,\s*body\.em-pagina #pagina-municipio\s*\{[^}]*max-width:\s*min\(64rem,\s*100%\)/s,
    );
    expect(tela).toMatch(
      /body\.em-pagina \.pagina,\s*body\.em-pagina #pagina-municipio\s*\{[^}]*margin-inline:\s*auto/s,
    );
    expect(tela).toMatch(
      /body\.em-pagina \.pagina,\s*body\.em-pagina #pagina-municipio\s*\{[^}]*padding-inline:\s*clamp\(1rem,\s*3vw,\s*2rem\)/s,
    );
    expect(tela).toMatch(
      /body\.em-pagina \.pagina,\s*body\.em-pagina #pagina-municipio\s*\{[^}]*padding-block:\s*1\.5rem\s+3rem/s,
    );
    expect(tela).toMatch(
      /body\.em-pagina \.rodape\.rodape-moderno\s*\{[^}]*max-width:\s*min\(64rem,\s*100%\)/s,
    );
    expect(tela).toMatch(
      /body\.em-pagina \.rodape\.rodape-moderno\s*\{[^}]*margin-inline:\s*auto/s,
    );
    // Base do rodapé continua full-bleed; só body.em-pagina restringe a 64rem.
    expect(tela).toMatch(
      /(?:^|\n)\.rodape\.rodape-moderno\s*\{[^}]*max-width:\s*100%/m,
    );
    expect(tela).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?body\.em-pagina \.pagina[\s\S]*?padding-inline:\s*0\.75rem/,
    );
  });

  it("em @media print remove a coluna de 64rem e limpa padding/overflow", () => {
    expect(css).toMatch(
      /@media print[\s\S]*body\.em-pagina \.pagina[\s\S]*max-width:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*body\.em-pagina \.pagina[\s\S]*padding:\s*0\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*body\.em-pagina \.pagina[\s\S]*overflow:\s*visible\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.rodape\.rodape-moderno[\s\S]*max-width:\s*none\s*!important/,
    );
  });
});

describe("layout-pagina + chrome (renderização)", () => {
  it("liga body.em-pagina e expõe constantes de breadcrumb / 360px", () => {
    const classes = new Set<string>();
    const body = {
      classList: {
        toggle: (token: string, force?: boolean) => {
          if (force) classes.add(token);
          else classes.delete(token);
          return Boolean(force);
        },
      },
    };
    aplicarClasseEmPagina(body, true);
    expect(classes.has("em-pagina")).toBe(true);
    expect(CLASSE_BREADCRUMB).toBe("mun-breadcrumb");
    expect(LARGURA_MOBILE_ESTREITA_PX).toBe(360);
    expect(css).toMatch(
      new RegExp(
        `@media \\(max-width: ${LARGURA_MOBILE_ESTREITA_PX}px\\)[\\s\\S]*body\\.em-pagina \\.${CLASSE_BREADCRUMB}`,
      ),
    );
  });
});

describe("pular-conteudo + chrome (a11y)", () => {
  it("mantém contrato do skip-link no HTML e estilos focáveis", () => {
    const html = ler("index.html");
    expect(html).toContain(`class="${CLASSE_PULAR_CONTEUDO}"`);
    expect(html).toContain(`href="${HREF_PULAR_CONTEUDO}"`);
    expect(html).toContain(ROTULO_PULAR_CONTEUDO);
    expect(css).toMatch(
      /\.pular-conteudo:focus-visible\s*\{[^}]*clip-path:\s*none/s,
    );
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*z-index:\s*\d{3,}/s);
    expect(css).toContain("min-width: 44px");
  });
});

describe("rodapé + chrome (datas SENATRAN/IBGE)", () => {
  it("marca a data modificada com rodape-data e classe moderna", () => {
    const html = htmlRodape(OPCOES);
    expect(CLASSE_RODAPE_DATA).toBe("rodape-data");
    expect(html).toContain(`class="${CLASSE_RODAPE_DATA}"`);
    expect(html).toContain("15/11/2026");
    expect(html).toContain("outubro de 2026");
    expect(html).toContain("Dados: SENATRAN + IBGE");
    expect(CLASSE_RODAPE_MODERNO).toBe("rodape-moderno");
    expect(css).toMatch(
      /\.rodape\.rodape-moderno \.rodape-data[\s\S]*?font-variant-numeric:\s*tabular-nums/,
    );
  });

  it("omite rodape-data quando não há modificadoEm", () => {
    const html = htmlRodape({
      senatranUrl: OPCOES.senatranUrl,
      mesReferenciaRotulo: OPCOES.mesReferenciaRotulo,
      populacaoAno: 2024,
    });
    expect(html).not.toContain(CLASSE_RODAPE_DATA);
    expect(html).not.toContain("modificado em");
  });
});
