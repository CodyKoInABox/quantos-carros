import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { aplicarClasseEmPagina, rotaEmPagina } from "./layout-pagina";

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
      /@media \(max-width: 1000px\) \{\s*\.tabela th,\s*\.tabela td \{\s*white-space: normal;\s*\}\s*\.tabela \.barra-celula \{\s*min-width: 0;/,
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
