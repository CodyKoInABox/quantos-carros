/**
 * CSS/HTML de estados vazios e “não encontrado” (página).
 * Isolamento: não edita `style.css` / `main.ts` / toasts / autocomplete.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  atalhosMapaERankings,
  htmlMarcaModeloNaoEncontrado,
  htmlMunicipioNaoEncontrado,
  htmlNenhumResultado,
  htmlPaginaNaoEncontrada,
  htmlTerritorioNaoEncontrado,
  renderizarEstadoVazio,
} from "./estado-vazio";
import { hashRanking, HASH_DESTAQUES } from "./rotas";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

const css = () =>
  readFileSync(new URL("./estado-vazio-moderno.css", import.meta.url), "utf8");
const helper = () =>
  readFileSync(new URL("./estado-vazio.ts", import.meta.url), "utf8");
const style = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = () => readFileSync(new URL("./main.ts", import.meta.url), "utf8");
const mun = () =>
  readFileSync(new URL("./municipio.ts", import.meta.url), "utf8");
const mm = () =>
  readFileSync(new URL("./pagina-mm.ts", import.meta.url), "utf8");
const regiao = () =>
  readFileSync(new URL("./pagina-regiao-estado.ts", import.meta.url), "utf8");
const ranking = () =>
  readFileSync(new URL("./pagina-ranking.ts", import.meta.url), "utf8");

describe("estado-vazio-moderno.css (isolamento)", () => {
  it("é importado só pelo helper e não por style.css/main.ts", () => {
    expect(helper()).toContain('import "./estado-vazio-moderno.css"');
    expect(style()).not.toContain("estado-vazio-moderno");
    expect(main()).not.toContain("estado-vazio-moderno");
    expect(main()).not.toContain("./estado-vazio");
    expect(css()).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("não toca arquivos proibidos de PRs paralelos", () => {
    expect(helper()).not.toContain("feedback-toast-moderno");
    expect(helper()).not.toContain("autocomplete-busca-moderno");
    expect(style()).not.toContain("ev-moderno");
  });

  it("cobre card de página, atalhos, claro/escuro, 360/1440, print", () => {
    const texto = css();
    expect(texto).toContain(".qc-estado-vazio.ev-moderno");
    expect(texto).toContain(".qc-estado-vazio--pagina");
    expect(texto).toContain(".qc-estado-vazio-titulo");
    expect(texto).toContain(".qc-estado-vazio-texto");
    expect(texto).toContain(".qc-estado-vazio-atalhos");
    expect(texto).toContain(".qc-estado-vazio-acao--primaria");
    expect(texto).toContain('data-tema="escuro"');
    expect(texto).toContain("@media (max-width: 360px)");
    expect(texto).toContain("@media (min-width: 1440px)");
    expect(texto).toContain("@media (prefers-reduced-motion: reduce)");
    expect(texto).toContain("@media print");
    expect(texto).toContain("@media (forced-colors: active)");
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toContain("overflow-x: clip");
    expect(texto).toMatch(/@media print[\s\S]*\.qc-estado-vazio-atalhos/);
    expect(texto).toMatch(/@media print[\s\S]*display:\s*none/);
  });
});

describe("páginas usam o helper", () => {
  it("município, marca/modelo, território e ranking importam presets", () => {
    expect(mun()).toContain('from "./estado-vazio"');
    expect(mun()).toContain("htmlMunicipioNaoEncontrado");
    expect(mm()).toContain("htmlMarcaModeloNaoEncontrado");
    expect(regiao()).toContain("htmlTerritorioNaoEncontrado");
    expect(ranking()).toContain("htmlTerritorioNaoEncontrado");
  });
});

describe("renderizarEstadoVazio (página)", () => {
  it("monta article centralizado com heading e vários atalhos", () => {
    const html = renderizarEstadoVazio({
      pagina: true,
      titulo: "Nenhum resultado",
      texto: "Tente outro filtro.",
      acoes: [
        { rotulo: "Limpar filtros", attrs: "data-limpar", primaria: true },
        { rotulo: "Voltar ao mapa", href: "#/" },
      ],
    });
    expect(html).toContain("<article");
    expect(html).toContain("qc-estado-vazio--pagina");
    expect(html).toContain("ev-moderno");
    expect(html).toContain('<h2 class="qc-estado-vazio-titulo"');
    expect(html).toContain("qc-estado-vazio-atalhos");
    expect(html).toContain("qc-estado-vazio-acao--primaria");
    expect(html).toContain("data-limpar");
    expect(html).toContain('href="#/"');
    expect(html).toContain('role="status"');
  });

  it("escapa HTML no título e no texto", () => {
    const html = renderizarEstadoVazio({
      titulo: "Erro <script>",
      texto: "x & y",
    });
    expect(html).toContain("Erro &lt;script&gt;");
    expect(html).toContain("x &amp; y");
    expect(html).not.toContain("<script>");
  });
});

describe("presets de não encontrado", () => {
  it("município inclui código, mapa, rankings e destaques", () => {
    const html = htmlMunicipioNaoEncontrado("9999999");
    expect(html).toContain("Município não encontrado");
    expect(html).toContain("9999999");
    expect(html).toContain("Voltar ao mapa");
    expect(html).toContain("Ver rankings");
    expect(html).toContain(hashRanking(null));
    expect(html).toContain("Explorar destaques");
    expect(html).toContain(HASH_DESTAQUES);
    expect(html).toContain("data-voltar");
    expect(html).toContain("qc-estado-vazio--404");
  });

  it("estado e região usam gênero correto", () => {
    const estado = htmlTerritorioNaoEncontrado("Estado", "XX");
    expect(estado).toContain("Estado não encontrado");
    expect(estado).toContain("XX");
    const regiaoHtml = htmlTerritorioNaoEncontrado("Região", "atlantida");
    expect(regiaoHtml).toContain("Região não encontrada");
    expect(regiaoHtml).toContain("atlantida");
  });

  it("marca e modelo apontam para rankings", () => {
    const marca = htmlMarcaModeloNaoEncontrado("Marca");
    expect(marca).toContain("Marca não encontrada");
    expect(marca).toContain("Ver rankings");
    expect(marca).toContain(hashRanking(null));
    const modelo = htmlMarcaModeloNaoEncontrado("Modelo");
    expect(modelo).toContain("Modelo não encontrado");
  });

  it("página 404 genérica e nenhum resultado", () => {
    const pagina = htmlPaginaNaoEncontrada();
    expect(pagina).toContain("Página não encontrada");
    expect(pagina).toContain("Voltar ao mapa");

    const vazio = htmlNenhumResultado({ consulta: "xyz <b>" });
    expect(vazio).toContain("Nenhum resultado para");
    expect(vazio).toContain("xyz &lt;b&gt;");
    expect(vazio).toContain("Limpar filtros");
    expect(vazio).toContain("data-limpar-filtros");
  });

  it("atalhosMapaERankings marca o mapa como primário", () => {
    const acoes = atalhosMapaERankings();
    expect(acoes[0]?.primaria).toBe(true);
    expect(acoes[0]?.rotulo).toMatch(/mapa/i);
    expect(acoes.some((a) => a.href === hashRanking(null))).toBe(true);
  });
});
