/**
 * CSS/HTML de hierarquia dos cartões em `#/destaques`: isolamento,
 * tabular-nums, divulgação progressiva, 360/1440, dark e print.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MAX_ACOES_VISIVEIS_DESTAQUES,
  ROTULO_MAIS_ACOES_DESTAQUES,
  htmlAcoesCartaoDestaques,
  linkAcaoFicha,
  linkAcaoVerNoMapa,
} from "./destaques-acoes";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import { filtrarCartoesPorTema } from "./destaques-temas";
import {
  filtrarModelosInformados,
  idsExclusivosSeparados,
  linkExplorarNaPesquisa,
  temaDoCartao,
} from "./destaques-ux";

const css = readFileSync(
  new URL("./destaques-cards-moderno.css", import.meta.url),
  "utf8",
);
const pagina = readFileSync(
  new URL("./pagina-destaques.ts", import.meta.url),
  "utf8",
);
const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");

describe("destaques-cards-moderno.css (isolamento)", () => {
  it("é importado por pagina-destaques e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./destaques-cards-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(style).not.toContain("destaques-cards-moderno");
    expect(main).not.toContain("destaques-cards-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre hierarquia do número, grade 360/1440, dark, motion e print", () => {
    expect(css).toContain(".dst-cartao");
    expect(css).toContain(".dst-numero");
    expect(css).toContain(".dst-destaque");
    expect(css).toContain(".dst-subtitulo");
    expect(css).toContain(".dst-badge");
    expect(css).toContain(".dst-acoes-mais");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("container-type: inline-size");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1200px)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.dst-acoes/);
    expect(css).toMatch(/@media print[\s\S]*?display:\s*none/);
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain(":focus-visible");
  });

  it("prioriza a ação principal e mantém «Mais» discreto", () => {
    expect(css).toContain(".dst-acao-rapida:first-of-type");
    expect(css).toContain(".dst-acoes-mais > summary");
    expect(css).toMatch(/\.dst-cartao-titulo[\s\S]*?var\(--dst-card-suave\)/);
    expect(css).toMatch(/\.dst-numero[\s\S]*?var\(--dst-card-texto\)/);
  });
});

describe("pagina-destaques: divulgação progressiva nos cartões", () => {
  it("usa htmlAcoesCartaoDestaques em vez de lista plana com df-acoes-sep", () => {
    expect(pagina).toContain("htmlAcoesCartaoDestaques");
    expect(pagina).toContain("acoesCartaoMunicipioDestaques");
    expect(pagina).not.toContain("df-acoes-sep");
  });

  it("recolhe a 3ª+ ação sob details «Mais»", () => {
    const links = [
      linkAcaoVerNoMapa("3550308"),
      linkAcaoFicha("3550308", "São Paulo"),
      linkExplorarNaPesquisa("maior-frota", { regiao: null, uf: null }),
    ];
    const html = htmlAcoesCartaoDestaques(links);
    expect(html).toContain('class="dst-acoes"');
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("Ficha");
    expect(html).toContain("dst-acoes-mais");
    expect(html).toContain(`<summary>${ROTULO_MAIS_ACOES_DESTAQUES}</summary>`);
    expect(html).toContain("Explorar na Pesquisa");
    expect(MAX_ACOES_VISIVEIS_DESTAQUES).toBe(2);
  });
});

describe("regras de produto preservadas nos cartões", () => {
  it("mantém carros e motos exclusivos em temas distintos", () => {
    const { carros, motos } = idsExclusivosSeparados();
    expect(carros).not.toBe(motos);
    expect(temaDoCartao(carros)).toBe("carros-exclusivos");
    expect(temaDoCartao(motos)).toBe("motos-exclusivas");
    expect(filtrarCartoesPorTema("carros-exclusivos").map((c) => c.id)).toEqual(
      [carros],
    );
    expect(filtrarCartoesPorTema("motos-exclusivas").map((c) => c.id)).toEqual([
      motos,
    ]);
  });

  it("nunca inclui Sem modelo informado em destaques nacionais", () => {
    const misturado = [
      {
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: SLUG_SEM_MODELO_INFORMADO,
        total: 999,
      },
      { nome: "Onix", slug: "onix", total: 10 },
    ];
    expect(filtrarModelosInformados(misturado)).toEqual([
      { nome: "Onix", slug: "onix", total: 10 },
    ]);
    expect(pagina).toContain("filtrarModelosInformados");
    expect(pagina).toContain("lerComModeloDoHash");
  });
});
