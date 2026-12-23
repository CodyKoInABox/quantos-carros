import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = () => readFileSync(join(raiz, "src/style.css"), "utf8");
const fonte = (arquivo: string) =>
  readFileSync(join(raiz, "src", arquivo), "utf8");

/** Bloco de páginas internas (≤768px), antes de @media print. */
function blocoPaginasMobile(texto: string): string {
  const marcador =
    "Páginas internas (#/brasil, rankings, comparar, destaques, mm, exclusivos,";
  const inicio = texto.indexOf(marcador);
  expect(inicio).toBeGreaterThan(-1);
  const media = texto.indexOf("@media (max-width: 768px)", inicio);
  expect(media).toBeGreaterThan(-1);
  const impressao = texto.indexOf("@media print {", media);
  expect(impressao).toBeGreaterThan(media);
  return texto.slice(media, impressao);
}

describe("CSS responsivo das páginas internas", () => {
  it("define overhaul mobile/tablet em ≤768px sem tocar o shell do mapa", () => {
    const bloco = blocoPaginasMobile(css());
    expect(bloco).toMatch(/body\.em-pagina/);
    expect(bloco).toMatch(/overflow-x:\s*clip/);
    expect(bloco).toMatch(/\.tabela-rolagem/);
    expect(bloco).toMatch(/min-height:\s*44px/);
    expect(bloco).toMatch(/font-size:\s*16px/);
    expect(bloco).toMatch(/grid-template-columns:\s*repeat\(2,/);
    expect(bloco).toMatch(/\.pagina-filtros-mais/);
    expect(bloco).toMatch(/\.cmp-fichas/);
    expect(bloco).toMatch(/\.ev-svg/);
    // Gaveta do mapa permanece no breakpoint ≤600px.
    expect(bloco).not.toMatch(/filtros-mapa-painel/);
    expect(bloco).not.toMatch(/barra-mapa-mobile/);
  });

  it("empilha filtros em 1 coluna em ≤480px", () => {
    const texto = css();
    const inicio = texto.indexOf("@media (max-width: 480px)");
    expect(inicio).toBeGreaterThan(-1);
    const trecho = texto.slice(inicio, texto.indexOf("@media print {", inicio));
    expect(trecho).toMatch(
      /\.ranking-mun-controles[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(trecho).toMatch(/\.pagina-filtros-mais-corpo/);
  });

  it("no desktop, .pagina-filtros-mais vira contents (filtros inline)", () => {
    const texto = css();
    expect(texto).toMatch(
      /@media \(min-width: 769px\) \{\s*\.pagina-filtros-mais \{\s*display:\s*contents;/,
    );
    expect(texto).toMatch(
      /\.pagina-filtros-mais-toggle:checked\s*~\s*\.pagina-filtros-mais-corpo/,
    );
  });

  it("tabela-rolagem rola no próprio container com touch e max-width", () => {
    const texto = css();
    const inicio = texto.indexOf(".tabela-rolagem {");
    expect(inicio).toBeGreaterThan(-1);
    // Próxima regra de .tabela { — evita cortar no meio do background.
    const fim = texto.indexOf("\n.tabela {", inicio);
    expect(fim).toBeGreaterThan(inicio);
    const bloco = texto.slice(inicio, fim);
    expect(bloco).toMatch(/max-width:\s*100%/);
    expect(bloco).toMatch(/overflow-x:\s*auto/);
    expect(bloco).toMatch(/-webkit-overflow-scrolling:\s*touch/);
  });
});

describe("Builders HTML: wrappers e filtros colapsáveis", () => {
  const paginas = [
    "pagina-brasil.ts",
    "pagina-ranking.ts",
    "pagina-ranking-estados.ts",
    "pagina-ranking-municipios.ts",
    "pagina-comparar.ts",
    "pagina-comparar-estados.ts",
    "pagina-comparar-regioes.ts",
    "pagina-comparar-mm.ts",
    "pagina-destaques.ts",
    "pagina-regiao-estado.ts",
    "pagina-mm.ts",
    "pagina-pesquisa.ts",
    "pagina-exclusivos.ts",
    "pagina-favoritos.ts",
    "pagina-sobre.ts",
    "municipio.ts",
  ];

  it("páginas internas existem e usam tabela-rolagem quando há <table>", () => {
    for (const arquivo of paginas) {
      const t = fonte(arquivo);
      expect(t.length).toBeGreaterThan(100);
      if (!t.includes("<table")) continue;
      expect(t, arquivo).toContain("tabela-rolagem");
      // Toda abertura de table deve ter wrapper nas ~160 chars anteriores.
      for (const m of t.matchAll(/<table\b/g)) {
        const pre = t.slice(Math.max(0, m.index! - 160), m.index!);
        expect(pre, `${arquivo} table@${m.index}`).toContain("tabela-rolagem");
      }
    }
  });

  it("ranking de municípios e exclusivos colapsam filtros secundários", () => {
    const rm = fonte("pagina-ranking-municipios.ts");
    expect(rm).toContain('class="pagina-filtros-mais"');
    expect(rm).toContain('for="rm-mais-filtros">Mais filtros</label>');
    expect(rm).toContain('id="rm-porte"');
    expect(rm).toContain('"rm-busca"');
    expect(rm).toContain("htmlCampoBuscaRanking");
    expect(rm).toContain("htmlChipsGrandeRegiao");
    // Busca fica fora do bloco colapsável (filtro principal).
    const busca = rm.indexOf('"rm-busca"');
    const mais = rm.indexOf("pagina-filtros-mais");
    expect(busca).toBeGreaterThan(-1);
    expect(mais).toBeGreaterThan(busca);

    const exc = fonte("pagina-exclusivos.ts");
    expect(exc).toContain('id="exc-filtros-toggle"');
    expect(exc).toContain("exc-filtros-painel");
    expect(exc).toContain('id="exc-com-modelo"');
    expect(exc).toContain("comModelo");
    expect(exc).toContain("painelAberto");
    // Busca fica na toolbar; filtros secundários no painel sob demanda.
    const buscaExc = exc.indexOf('id="exc-busca"');
    const painelExc = exc.indexOf("exc-filtros-painel");
    expect(buscaExc).toBeGreaterThan(-1);
    expect(painelExc).toBeGreaterThan(buscaExc);
  });

  it("preserva ?com_modelo=1 e separação carros/motos em exclusivos", () => {
    const exc = fonte("pagina-exclusivos.ts");
    expect(exc).toContain("comModelo");
    expect(exc).toContain("abas-exclusivos");
    expect(fonte("exclusivos.ts")).toContain('p.set("com_modelo", "1")');
  });
});

describe("Bundle: CSS mobile não dispara regressão grosseira no dist", () => {
  it("após build, index-*.js permanece em faixa razoável", () => {
    const assets = join(raiz, "dist", "assets");
    let entries: string[];
    try {
      entries = readdirSync(assets);
    } catch {
      // Build ainda não rodou neste ambiente — invariante coberta no CI.
      return;
    }
    const principais = entries.filter((n) => /^index-.*\.js$/.test(n));
    for (const nome of principais) {
      const bytes = statSync(join(assets, nome)).size;
      // Chunk inicial costuma ficar bem abaixo de 500 KiB gzipped/raw JS.
      expect(bytes, nome).toBeLessThan(900_000);
    }
  });
});
