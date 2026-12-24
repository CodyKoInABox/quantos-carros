import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CLASSE_BREADCRUMB,
  LARGURA_MOBILE_ESTREITA_PX,
  aplicarClasseEmPagina,
  rotaEmPagina,
} from "./layout-pagina";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("rotaEmPagina", () => {
  it("é falso só no mapa", () => {
    expect(rotaEmPagina({ pagina: "mapa" })).toBe(false);
    expect(rotaEmPagina({ pagina: "ranking" })).toBe(true);
    expect(rotaEmPagina({ pagina: "brasil" })).toBe(true);
    expect(rotaEmPagina({ pagina: "sobre" })).toBe(true);
    expect(rotaEmPagina({ pagina: "municipio" })).toBe(true);
  });
});

describe("breadcrumbs / cabeçalho em mobile estreito", () => {
  it("expõe a classe e a largura de referência (360px)", () => {
    expect(CLASSE_BREADCRUMB).toBe("mun-breadcrumb");
    expect(LARGURA_MOBILE_ESTREITA_PX).toBe(360);
  });

  it("CSS evita overflow horizontal e mantém links clicáveis (≥44px)", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    expect(css).toMatch(
      /\.mun-breadcrumb\s*\{[^}]*max-width:\s*100%[^}]*overflow-x:\s*clip/s,
    );
    expect(css).toMatch(/\.mun-breadcrumb a\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toMatch(
      /\.mun-breadcrumb a\s*\{[^}]*text-overflow:\s*ellipsis/s,
    );
    expect(css).toMatch(
      new RegExp(
        `@media \\(max-width: ${LARGURA_MOBILE_ESTREITA_PX}px\\) \\{[\\s\\S]*?\\.mun-breadcrumb`,
      ),
    );
    expect(css).toMatch(
      new RegExp(
        `@media \\(max-width: ${LARGURA_MOBILE_ESTREITA_PX}px\\) \\{[\\s\\S]*?\\.municipio-titulo \\{[\\s\\S]*?overflow-wrap:\\s*anywhere`,
      ),
    );
  });
});

describe("aplicarClasseEmPagina", () => {
  it("liga e desliga body.em-pagina", () => {
    const classes = new Set<string>();
    const body = {
      classList: {
        toggle: (token: string, force?: boolean) => {
          if (force === undefined) {
            if (classes.has(token)) {
              classes.delete(token);
              return false;
            }
            classes.add(token);
            return true;
          }
          if (force) classes.add(token);
          else classes.delete(token);
          return force;
        },
      },
    };
    aplicarClasseEmPagina(body, true);
    expect(classes.has("em-pagina")).toBe(true);
    aplicarClasseEmPagina(body, false);
    expect(classes.has("em-pagina")).toBe(false);
  });
});

describe("layout-chrome-moderno.css", () => {
  it("é importado por layout-pagina.ts e reforça ritmo / 360px / a11y", () => {
    const fonte = readFileSync(join(raiz, "src/layout-pagina.ts"), "utf8");
    const css = readFileSync(
      join(raiz, "src/layout-chrome-moderno.css"),
      "utf8",
    );
    expect(fonte).toContain('import "./layout-chrome-moderno.css"');
    expect(fonte).toContain('import "./tipografia-interna-moderno.css"');
    expect(readFileSync(join(raiz, "src/style.css"), "utf8")).not.toContain(
      "layout-chrome-moderno",
    );
    expect(readFileSync(join(raiz, "src/main.ts"), "utf8")).not.toContain(
      "layout-chrome-moderno",
    );
    expect(css).toContain("body.em-pagina .pagina");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(
      `@media (max-width: ${LARGURA_MOBILE_ESTREITA_PX}px)`,
    );
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
  });
});

describe("layout CSS (rodapé vs página)", () => {
  it("libera altura do body em modo página e protege o rodapé", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");

    expect(css).toMatch(
      /body\.em-pagina\s*,\s*body:has\(#pagina-municipio:not\(\[hidden\]\)\)\s*\{[^}]*height:\s*auto/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s*,\s*body:has\(#pagina-municipio:not\(\[hidden\]\)\)\s*\{[^}]*min-height:\s*100%/s,
    );
    expect(css).toMatch(
      /body\.em-pagina\s+#conteudo-principal\s*,\s*body:has\(#pagina-municipio:not\(\[hidden\]\)\)\s+#conteudo-principal\s*\{[^}]*min-height:\s*auto/s,
    );
    expect(css).toMatch(/\.rodape\s*\{[^}]*flex-shrink:\s*0/s);
    expect(css).toMatch(/\.rodape\s*\{[^}]*background:\s*var\(--cor-fundo\)/s);
  });
});

describe("layout CSS (Restrições em largura inteira)", () => {
  it("estica a subseção sozinha de .pagina-colunas em telas largas", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    expect(css).toMatch(
      /@media \(min-width: 900px\) \{\s*\.pagina-colunas > \.subsecao:only-child \{\s*grid-column: 1 \/ -1;/,
    );
  });
});

describe("layout CSS (impressão sem estouro horizontal)", () => {
  it("empilha Marcas e modelos e deixa o texto das tabelas quebrar em papel estreito", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const inicio = css.indexOf("@media print {");
    expect(inicio).toBeGreaterThan(-1);
    const impressao = css.slice(inicio);
    expect(impressao).toMatch(
      /\.lug-mm-colunas:has\(> div \+ div\) \{\s*grid-template-columns: minmax\(0, 1fr\);/,
    );
    expect(impressao).toMatch(
      /@media \(max-width: 1000px\) \{\s*\.tabela th,\s*\.tabela td \{\s*white-space: normal;\s*\}\s*\.tabela \.barra-celula,\s*\.tabela \.rm-valor-celula,\s*\.tabela \.rm-barra-inline \{\s*min-width: 0;/,
    );
    expect(impressao).toMatch(
      /\.rm-barra-inline \{\s*display: none !important;/,
    );
  });
});

describe("layout CSS (impressão dos comparadores territoriais)", () => {
  it("deixa o nome do lugar na Composição da frota quebrar em vez de cortar com reticências", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const inicio = css.indexOf("@media print {");
    expect(inicio).toBeGreaterThan(-1);
    const impressao = css.slice(inicio);
    expect(impressao).toMatch(
      /\.composicao-cmp-rotulo {\s*overflow: visible;\s*text-overflow: clip;\s*white-space: normal;/,
    );
    // Fora da impressão, o rótulo continua em uma linha com reticências.
    const tela = css.slice(0, inicio);
    expect(tela).toMatch(
      /\.composicao-cmp-rotulo {\s*[^}]*text-overflow: ellipsis;\s*white-space: nowrap;/,
    );
  });
});

describe("layout CSS (impressão sem navegação nem separadores órfãos)", () => {
  const ler = () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const inicio = css.indexOf("@media print {");
    expect(inicio).toBeGreaterThan(-1);
    return { tela: css.slice(0, inicio), impressao: css.slice(inicio) };
  };

  it("oculta a linha 'Voltar ao mapa', as abas e as barras só de ações", () => {
    const { impressao } = ler();
    expect(impressao).toMatch(
      /\.cmp-voltar,\s*p:has\(> a\[data-voltar\]:first-child\),\s*\.abas-ranking,\s*\.lug-pilulas,\s*\.lug-pilulas-faixa,\s*\.lug-mais-acoes,\s*\.lug-mais-acoes-menu,\s*\.lug-painel-sumario::before,\s*\.ev-cabecalho-acoes,\s*\.exc-vizinhas-acoes,\s*\.mun-ctx-atalhos-interativos,\s*\.mun-rk-acoes,\s*\.pp-comparar,\s*\.pp-botao-top2,\s*\[data-exc-sorteios\],\s*\.rodape \.sep-acao,\s*\.pq-recentes,\s*\.pq-comparar-acoes,\s*\.pq-comparar-bloco \.pq-cidade-busca,\s*\.dim-explorar-celula,\s*a\.dim-explorar \{\s*display: none !important;\s*\}/,
    );
  });

  it("mantém só o texto informativo e a data no subtítulo com ações", () => {
    const { impressao } = ler();
    expect(impressao).toMatch(
      /\.municipio-sub:has\(> \.sub-info\) \{\s*font-size: 0;\s*\}/,
    );
    expect(impressao).toMatch(
      /\.municipio-sub:has\(> \.sub-info\) > \.sub-info,\s*\.municipio-sub:has\(> \.sub-info\) > \.sub-data \{\s*font-size: 1rem;\s*\}/,
    );
    expect(impressao).toMatch(
      /\.municipio-sub:has\(> \.sub-info\) > \.sub-data::before \{\s*content: "· ";\s*\}/,
    );
  });

  it("não muda nada fora da impressão", () => {
    const { tela } = ler();
    expect(tela).not.toMatch(/\.sub-info|\.sub-data|\.sep-acao/);
  });

  it("marca o texto informativo, a data e o separador do rodapé no HTML", () => {
    const lerFonte = (arquivo: string) =>
      readFileSync(join(raiz, "src", arquivo), "utf8");
    for (const arquivo of [
      "territorio-ux.ts",
      "pagina-regiao-estado.ts",
      "pagina-destaques.ts",
      "pagina-exclusivos.ts",
    ]) {
      const fonte = lerFonte(arquivo);
      expect(fonte, arquivo).toContain('<span class="sub-info">');
      expect(fonte, arquivo).toContain('<span class="sep-acao"> · </span>');
      expect(fonte, arquivo).toContain('<span class="sub-data">Dados de ');
    }
    expect(lerFonte("main.ts")).toContain("atalhos-rodape-area");
    expect(lerFonte("main.ts")).toContain("data-atalhos-ajuda");
    expect(lerFonte("main.ts")).toContain('aria-label="Atalhos de teclado"');
  });
});
