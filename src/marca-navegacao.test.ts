/**
 * Navegação / orientação das fichas `#/marca/:slug` e `#/modelo/...`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ARIA_ATALHOS_MARCA,
  ARIA_ATALHOS_MODELO,
  ARIA_BREADCRUMB_MARCA,
  CLASSE_MARCA_ATALHOS,
  CLASSE_MARCA_BC,
  CLASSE_MARCA_NAV,
  HASH_CATALOGO_MARCAS,
  HASH_COMPARAR_MODELOS,
  HASH_INICIO,
  atalhosContextoMarca,
  hashCatalogoMarcas,
  htmlAtalhosMarcaNav,
  htmlBreadcrumbMarca,
  htmlBreadcrumbModelo,
  htmlNavegacaoMarca,
  htmlNavegacaoModelo,
} from "./marca-navegacao";
import { HASH_EXCLUSIVOS, HASH_PESQUISA } from "./rotas";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("marca-navegacao.css");
const modulo = ler("marca-navegacao.ts");
const pagina = ler("pagina-mm.ts");

describe("marca-navegacao (isolamento)", () => {
  it("módulo dedicado + CSS importado; pagina-mm integra sem tocar style.css", () => {
    expect(modulo).toContain('import "./marca-navegacao.css"');
    expect(pagina).toContain('from "./marca-navegacao"');
    expect(pagina).toContain("htmlNavegacaoMarca");
    expect(pagina).toContain("htmlNavegacaoModelo");
    expect(pagina).not.toContain('import "./style.css"');
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).toContain(".marca-navegacao");
    expect(css).toContain("64rem");
  });

  it("CSS cobre claro/escuro, 360px, focus-visible, motion e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.marca-navegacao-atalhos[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toContain('content: "›" / ""');
  });
});

describe("breadcrumb da marca", () => {
  it("Início › Marcas › [Nome] com aria-label e aria-current", () => {
    const html = htmlBreadcrumbMarca({
      slug: "volkswagen",
      nome: "Volkswagen",
    });
    expect(html).toContain(`class="${CLASSE_MARCA_BC}"`);
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_MARCA}"`);
    expect(html).toContain(`href="${HASH_INICIO}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain(`href="${HASH_CATALOGO_MARCAS}"`);
    expect(html).toContain(">Marcas</a>");
    expect(html).toContain('href="#/marca/volkswagen"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">Volkswagen</a>");
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Marcas"));
    expect(html.indexOf("Marcas")).toBeLessThan(html.indexOf("Volkswagen"));
    // Sem rota fantasma #/marcas
    expect(html).not.toContain('href="#/marcas"');
    expect(hashCatalogoMarcas()).toBe(HASH_CATALOGO_MARCAS);
  });

  it("escapa HTML perigoso no nome da marca", () => {
    const html = htmlBreadcrumbMarca({
      slug: "x",
      nome: `<img src=x onerror=alert(1)> & "Fiat"`,
    });
    // Tags viram texto escapado — não há nó <img> real.
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain("&amp;");
    expect(html).toContain("&quot;Fiat&quot;");
  });
});

describe("breadcrumb do modelo", () => {
  it("Início › Marcas › Marca › Modelo com aria-current no modelo", () => {
    const html = htmlBreadcrumbModelo({
      marcaSlug: "fiat",
      nomeMarca: "Fiat",
      modeloSlug: "uno",
      nomeModelo: "Uno",
    });
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_MARCA}"`);
    expect(html).toContain('href="#/marca/fiat"');
    expect(html).toContain(">Fiat</a>");
    expect(html).toContain('href="#/modelo/fiat/uno"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">Uno</a>");
    // aria-current só no último
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html.indexOf("Fiat")).toBeLessThan(html.indexOf("Uno"));
  });

  it("escapa nomes de marca e modelo", () => {
    const html = htmlBreadcrumbModelo({
      marcaSlug: "a",
      nomeMarca: "<Marca>",
      modeloSlug: "b",
      nomeModelo: `Modelo & 'X'`,
    });
    expect(html).toContain("&lt;Marca&gt;");
    expect(html).toContain("Modelo &amp; &#39;X&#39;");
    expect(html).not.toContain("<Marca>");
  });
});

describe("atalhos contextuais", () => {
  it("lista enxuta com destinos úteis", () => {
    const atalhos = atalhosContextoMarca();
    expect(atalhos.map((a) => a.rotulo)).toEqual([
      "Todas as marcas",
      "Comparar modelos",
      "Ver exclusivos",
      "Pesquisar outra marca",
    ]);
    expect(atalhos[0]!.href).toBe(HASH_CATALOGO_MARCAS);
    expect(atalhos[1]!.href).toBe(HASH_COMPARAR_MODELOS);
    expect(atalhos[2]!.href).toBe(HASH_EXCLUSIVOS);
    expect(atalhos[3]!.href).toBe(HASH_PESQUISA);
  });

  it("barra com aria-label e links escapados", () => {
    const html = htmlAtalhosMarcaNav(ARIA_ATALHOS_MARCA);
    expect(html).toContain(`class="${CLASSE_MARCA_ATALHOS}"`);
    expect(html).toContain(`aria-label="${ARIA_ATALHOS_MARCA}"`);
    expect(html).toContain("Todas as marcas");
    expect(html).toContain("Comparar modelos");
    expect(html).toContain("Ver exclusivos");
    expect(html).toContain("Pesquisar outra marca");
    expect(html).toContain(`href="${HASH_CATALOGO_MARCAS}"`);
    expect(html).toContain(`href="${HASH_EXCLUSIVOS}"`);
    expect(html).toContain(`href="${HASH_PESQUISA}"`);
    expect(html).toContain('class="marca-navegacao-atalho"');
  });

  it("modelo usa aria-label próprio nos atalhos", () => {
    const html = htmlNavegacaoModelo({
      marcaSlug: "bmw",
      nomeMarca: "BMW",
      modeloSlug: "x1",
      nomeModelo: "X1",
    });
    expect(html).toContain(`class="${CLASSE_MARCA_NAV}"`);
    expect(html).toContain(`aria-label="${ARIA_ATALHOS_MODELO}"`);
    expect(html).toContain(">BMW</a>");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">X1</a>");
  });
});

describe("bloco completo e integração", () => {
  it("htmlNavegacaoMarca junta breadcrumb + atalhos", () => {
    const html = htmlNavegacaoMarca({ slug: "tesla", nome: "Tesla" });
    expect(html.startsWith(`<div class="${CLASSE_MARCA_NAV}">`)).toBe(true);
    expect(html).toContain("Você está em");
    expect(html).toContain(ARIA_ATALHOS_MARCA);
    expect(html).toContain(">Tesla</a>");
    expect(html).toContain("Todas as marcas");
  });

  it("pagina-mm troca a migalha antiga pela navegação dedicada", () => {
    expect(pagina).toContain("htmlNavegacaoMarca({");
    expect(pagina).toContain("htmlNavegacaoModelo({");
    // Migalha antiga “Marcas e modelos · …” sai do voltar com veículo.
    const voltarIdx = pagina.indexOf("function voltar(");
    expect(voltarIdx).toBeGreaterThan(-1);
    const trecho = pagina.slice(voltarIdx, voltarIdx + 900);
    expect(trecho).toContain("htmlNavegacaoMarca");
    expect(trecho).toContain("htmlNavegacaoModelo");
    expect(trecho).not.toContain("Marcas e modelos");
  });
});
