/**
 * CSS/HTML moderno de temas, navegação temática e ações em `#/destaques`:
 * isolamento, a11y, divulgação progressiva e regras de produto
 * (carros × motos, Sem modelo informado).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  CLASSE_ACAO_DESTAQUE,
  MAX_ACOES_VISIVEIS_DESTAQUES,
  ROTULO_MAIS_ACOES_DESTAQUES,
  acoesCartaoModelosDestaques,
  acoesCartaoMunicipioDestaques,
  htmlAcoesCartaoDestaques,
  linkAcaoFicha,
  linkAcaoVerNoMapa,
  modelosInformadosParaAcao,
  separarExclusivosParaAcao,
} from "./destaques-acoes";
import {
  ROTULOS_TEMA_DESTAQUES,
  TEMAS_DESTAQUES,
  filtrarCartoesPorTema,
  htmlContagemTemaDestaques,
  htmlFaixaTemasDestaques,
  temaEnxutoDoCartao,
} from "./destaques-temas";
import {
  badgeTemaCartao,
  filtrarModelosInformados,
  idsExclusivosSeparados,
  linkExplorarNaPesquisa,
  temaDoCartao,
} from "./destaques-ux";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("destaques-temas-moderno.css");
const temasMod = ler("destaques-temas.ts");
const acoesMod = ler("destaques-acoes.ts");
const uxMod = ler("destaques-ux.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("destaques-temas-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não toca style.css / main.ts", () => {
    expect(temasMod).toContain('import "./destaques-temas-moderno.css"');
    expect(acoesMod).toContain('import "./destaques-temas-moderno.css"');
    expect(uxMod).toContain('import "./destaques-temas-moderno.css"');
    expect(temasMod).not.toContain('import "./style.css"');
    expect(acoesMod).not.toContain('import "./style.css"');
    expect(uxMod).not.toContain('import "./style.css"');
    expect(main).not.toContain("destaques-temas-moderno");
    expect(style).not.toContain("destaques-temas-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre pílulas/ações: tabular-nums, foco, dark, 360px, motion e print", () => {
    expect(css).toContain(".dst-temas");
    expect(css).toContain(".dst-filtros-temas");
    expect(css).toContain(".mun-nav-pill");
    expect(css).toContain(".dst-tema-contagem");
    expect(css).toContain(".dst-acoes");
    expect(css).toContain(".dst-acoes-mais");
    expect(css).toContain(".dst-acao-rapida");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.dst-temas/);
    expect(css).toMatch(/@media print[\s\S]*?\.dst-acoes/);
    expect(css).toMatch(/@media print[\s\S]*?display:\s*none/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
  });

  it("pílulas: wrap limpo, ativo além da cor e cascade .df-ui", () => {
    expect(css).toMatch(/\.mun-nav-secoes-rolagem[\s\S]*?flex-wrap:\s*wrap/);
    expect(css).toContain("mask-image: none");
    expect(css).toMatch(
      /\.mun-nav-pill\[aria-pressed="true"\]::after[\s\S]*?border-block-end:/,
    );
    expect(css).toContain(".df-ui .dst-temas");
    expect(css).toContain(".df-ui .dst-filtros-temas");
    expect(css).toContain("@media (min-width: 900px)");
  });

  it("tokens claro/escuro mantêm contraste AA no texto sobre fundo", () => {
    // Pares alinhados a PARES_CONTRASTE_AA / tokens do CSS.
    expect(razaoContraste("#1f2328", "#ffffff")!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#57606a", "#ffffff")!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#e6edf3", "#0d1117")!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#8b949e", "#0d1117")!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("htmlFaixaTemasDestaques (render + a11y)", () => {
  it("renderiza pílulas na ordem canônica com aria-pressed e contagens", () => {
    const chips = TEMAS_DESTAQUES.map((id, i) => ({
      id,
      rotulo: ROTULOS_TEMA_DESTAQUES[id],
      ativo: id === "todos",
      contagem: i === 0 ? 100 : i,
    }));
    const html = htmlFaixaTemasDestaques(chips);
    expect(html).toContain('aria-label="Filtrar por tema"');
    expect(html).toContain("dst-temas");
    expect(html).toContain("dst-filtros-temas");
    expect(html).toContain('data-dst-tema="todos"');
    expect(html).toContain('data-dst-tema="carros-exclusivos"');
    expect(html).toContain('data-dst-tema="motos-exclusivas"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("dst-tema-contagem");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html.indexOf('data-dst-tema="carros-exclusivos"')).toBeLessThan(
      html.indexOf('data-dst-tema="motos-exclusivas"'),
    );
  });

  it("htmlContagemTemaDestaques usa tabular-nums via classe e formatação pt-BR", () => {
    expect(htmlContagemTemaDestaques(13)).toBe(
      '<span class="dst-tema-contagem">(13)</span>',
    );
    expect(htmlContagemTemaDestaques(1234)).toContain("1.234");
    expect(htmlContagemTemaDestaques(-2)).toContain("(0)");
  });
});

describe("htmlAcoesCartaoDestaques (divulgação progressiva)", () => {
  it("mostra até maxVisiveis e esconde o restante em details", () => {
    const links = [
      linkAcaoVerNoMapa("3550308"),
      linkAcaoFicha("3550308", "São Paulo"),
      linkExplorarNaPesquisa("maior-frota", { regiao: null, uf: null }),
    ];
    const html = htmlAcoesCartaoDestaques(links);
    expect(html).toContain('class="dst-acoes"');
    expect(html).toContain('aria-label="Ações do destaque"');
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("Ficha");
    expect(html).toContain("dst-acoes-mais");
    expect(html).toContain(`<summary>${ROTULO_MAIS_ACOES_DESTAQUES}</summary>`);
    expect(html).toContain("Explorar na Pesquisa");
    expect(html).toContain("dst-acoes-mais-lista");
    expect(MAX_ACOES_VISIVEIS_DESTAQUES).toBe(2);
  });

  it("âncoras de ação carregam classe tátil e data-dst-acao", () => {
    const ficha = linkAcaoFicha("3550308", "São Paulo");
    expect(ficha).toContain(CLASSE_ACAO_DESTAQUE);
    expect(ficha).toContain('data-dst-acao="ficha"');
    const mapa = linkAcaoVerNoMapa("3550308");
    expect(mapa).toContain('data-dst-acao="ver-no-mapa"');
    const explorar = linkExplorarNaPesquisa("diesel", {
      regiao: null,
      uf: null,
    });
    expect(explorar).toContain('data-dst-acao="explorar-na-pesquisa"');
    expect(explorar).toContain(CLASSE_ACAO_DESTAQUE);
  });

  it("omite barra vazia e respeita maxVisiveis customizado", () => {
    expect(htmlAcoesCartaoDestaques([])).toBe("");
    expect(htmlAcoesCartaoDestaques(["", "  "])).toBe("");
    const soUma = htmlAcoesCartaoDestaques(
      [linkAcaoFicha("3550308"), linkAcaoVerNoMapa("3550308")],
      { maxVisiveis: 3 },
    );
    expect(soUma).not.toContain("dst-acoes-mais");
    expect(soUma).toContain("Ficha");
    expect(soUma).toContain("Ver no mapa");
  });
});

describe("regras de produto (temas × ações)", () => {
  it("mantém carros e motos estritamente separados nas pílulas e cartões", () => {
    const { carros, motos } = idsExclusivosSeparados();
    expect(carros).not.toBe(motos);
    expect(temaDoCartao(carros)).toBe("carros-exclusivos");
    expect(temaDoCartao(motos)).toBe("motos-exclusivas");
    expect(temaEnxutoDoCartao(carros, "marcas")).toBe("carros-exclusivos");
    expect(temaEnxutoDoCartao(motos, "marcas")).toBe("motos-exclusivas");
    expect(filtrarCartoesPorTema("carros-exclusivos").map((c) => c.id)).toEqual(
      [carros],
    );
    expect(filtrarCartoesPorTema("motos-exclusivas").map((c) => c.id)).toEqual([
      motos,
    ]);
    expect(badgeTemaCartao(carros)).toContain(
      'data-dst-tema-badge="carros-exclusivos"',
    );
    expect(badgeTemaCartao(motos)).toContain(
      'data-dst-tema-badge="motos-exclusivas"',
    );
    expect(badgeTemaCartao(carros)).not.toContain("Motos");
    expect(badgeTemaCartao(motos)).not.toContain("Carros");
  });

  it("exclui Sem modelo informado das ações e filtros de modelo", () => {
    const gol = {
      marcaSlug: "volkswagen",
      modeloSlug: "gol",
      nome: "Volkswagen Gol",
    };
    const sem = {
      marcaSlug: "fiat",
      modeloSlug: SLUG_SEM_MODELO_INFORMADO,
      nome: `Fiat ${NOME_SEM_MODELO_INFORMADO}`,
    };
    const uno = {
      marcaSlug: "fiat",
      modeloSlug: "uno",
      nome: "Fiat Uno",
    };
    expect(
      modelosInformadosParaAcao([gol, sem, uno]).map((m) => m.modeloSlug),
    ).toEqual(["gol", "uno"]);
    expect(
      filtrarModelosInformados([
        { nome: NOME_SEM_MODELO_INFORMADO, slug: SLUG_SEM_MODELO_INFORMADO },
        { nome: "Onix", slug: "onix" },
      ]),
    ).toEqual([{ nome: "Onix", slug: "onix" }]);

    const ferrari = {
      marcaSlug: "ferrari",
      modeloSlug: "488",
      nome: "Ferrari 488",
      grupo: "carros" as const,
    };
    const ducati = {
      marcaSlug: "ducati",
      modeloSlug: "panigale",
      nome: "Ducati Panigale",
      grupo: "motos" as const,
    };
    const { carros, motos } = separarExclusivosParaAcao(
      [ferrari, sem],
      [ducati, { ...ferrari, grupo: "motos" }],
    );
    expect(carros.map((c) => c.modeloSlug)).toEqual(["488"]);
    expect(motos.map((m) => m.modeloSlug)).toEqual(["panigale"]);

    const acoes = acoesCartaoModelosDestaques([gol, sem, uno]);
    for (const a of acoes) {
      expect(a).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(a).not.toContain(NOME_SEM_MODELO_INFORMADO);
    }
    expect(
      acoesCartaoMunicipioDestaques({ codigo: "3550308", nome: "SP" }),
    ).toHaveLength(2);
  });
});
