/**
 * Limpeza visual de `#/exclusivos`: KPIs, comparativos recolhidos e CSS isolado.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LIMIAR_RARIDADE,
  montarExclusivos,
  type ExclusivosMontados,
  type MarcaExclusiva,
} from "./exclusivos";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";
import {
  htmlBarraSecundariaExclusivos,
  htmlComparativosRecolhidosExclusivos,
  htmlFaixaResumoExclusivos,
} from "./pagina-exclusivos";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "", hash: "#/exclusivos" },
};

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const indice: IndiceMM = decodificarIndice(
  ler<Parameters<typeof decodificarIndice>[0]>("mm/indice.json"),
);

const pagina = readFileSync(
  new URL("./pagina-exclusivos.ts", import.meta.url),
  "utf8",
);
const painel = readFileSync(
  new URL("./exclusivos-painel.ts", import.meta.url),
  "utf8",
);
const filtros = readFileSync(
  new URL("./exclusivos-filtros.ts", import.meta.url),
  "utf8",
);
const detalhe = readFileSync(
  new URL("./exclusivos-detalhe.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./exclusivos-moderno.css", import.meta.url),
  "utf8",
);

function marcaStub(
  parcial: Partial<MarcaExclusiva> &
    Pick<MarcaExclusiva, "slug" | "nome" | "total">,
): MarcaExclusiva {
  return {
    slug: parcial.slug,
    nome: parcial.nome,
    total: parcial.total,
    categoria: parcial.categoria ?? "superesportivos",
    origem: parcial.origem ?? "Itália · superesportivos",
    raridade: parcial.raridade ?? parcial.total < LIMIAR_RARIDADE,
    qtdModelos: parcial.qtdModelos ?? 1,
    topModelos: parcial.topModelos ?? [],
  };
}

function montadoStub(
  parcial: Partial<ExclusivosMontados> & {
    resumo: ExclusivosMontados["resumo"];
  },
): ExclusivosMontados {
  return {
    categoria: parcial.categoria ?? "todas",
    grupos: parcial.grupos ?? [],
    marcas: parcial.marcas ?? [],
    resumo: parcial.resumo,
    comparativos: parcial.comparativos ?? [],
  };
}

describe("CSS dedicado de #/exclusivos (moderno)", () => {
  it("módulos de exclusivos importam exclusivos-moderno.css e não editam style.css", () => {
    expect(pagina).toContain('import "./exclusivos-moderno.css"');
    expect(painel).toContain('import "./exclusivos-moderno.css"');
    expect(filtros).toContain('import "./exclusivos-moderno.css"');
    expect(detalhe).toContain('import "./exclusivos-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(painel).not.toContain('import "./style.css"');
    expect(filtros).not.toContain('import "./style.css"');
    expect(detalhe).not.toContain('import "./style.css"');
    expect(css).toContain(".exc-kpi-link");
    expect(css).toContain(".exc-migalhas a");
    expect(css).toContain(".exc-barra-secundaria");
    expect(css).toContain(".exc-tabela-marcas");
    expect(css).toContain(".exc-cartao-modelo");
    expect(css).toContain(".exc-toolbar-busca");
    expect(css).toContain("#exc-busca");
    expect(css).toContain('data-rotulo="País"');
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/64rem/);
  });

  it("seletor Carros|Motos tem ativo além da cor e alvos ≥44px", () => {
    expect(css).toContain(".exc-tipo-seg");
    expect(css).toContain(".exc-tipo-seg-item");
    expect(css).toMatch(
      /\.exc-tipo-seg[\s\S]*\.exc-tipo-seg-item[\s\S]*min-height:\s*44px/,
    );
    expect(css).toMatch(
      /\.exc-tipo-seg-item\.aba-ativa[\s\S]*font-weight:\s*700/,
    );
    expect(css).toMatch(
      /\.exc-tipo-seg-item\.aba-ativa[\s\S]*box-shadow:[\s\S]*inset/,
    );
    expect(css).toMatch(/\[aria-current="page"\][\s\S]*font-weight:\s*700/);
    expect(css).toMatch(
      /@media \(forced-colors: active\)[\s\S]*\.exc-tipo-seg-item\.aba-ativa[\s\S]*outline:\s*2px solid CanvasText/,
    );
  });

  it("quebra o subtítulo no mobile sem sep-acao órfão", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*\.exc-cabecalho-sub[\s\S]*flex-direction:\s*column/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*\.exc-cabecalho-sub \.sep-acao[\s\S]*display:\s*none/,
    );
  });

  it("360px preserva #exc-busca e .exc-cabecalho-sub sem clipping", () => {
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*#exc-busca[\s\S]*max-width:\s*100%/,
    );
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.exc-cabecalho-sub[\s\S]*overflow-wrap:\s*anywhere/,
    );
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.exc-cabecalho-sub[\s\S]*overflow:\s*visible/,
    );
  });

  it("print oculta controles interativos e reduced-motion zera transições", () => {
    expect(css).toMatch(
      /@media print[\s\S]*#exc-busca[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-det-nav[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-chips-ativos[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.exc-cartao-modelo[\s\S]*transition:\s*none/,
    );
  });

  it("placeholder de busca cabe em 360px; aria separa carros/motos", () => {
    expect(pagina).toContain('"Buscar marca ou modelo…"');
    expect(pagina).not.toContain("Buscar carro exclusivo (marca ou modelo)");
    expect(pagina).not.toContain("Buscar moto exclusiva (marca ou modelo)");
    expect(pagina).toContain("Buscar marca ou modelo em Motos exclusivas");
    expect(pagina).toContain("Buscar marca ou modelo em Carros exclusivos");
  });

  it("bloco dinâmico usa faixa + barra secundária (sem seção solta de comparativos)", () => {
    const fn = pagina.indexOf("function blocoDinamico(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 900);
    expect(bloco).toContain("htmlFaixaResumoExclusivos");
    expect(bloco).toContain("htmlBarraSecundariaExclusivos");
    expect(bloco).not.toContain("atalhoComparar(m");
    expect(bloco).not.toContain("chipsComparativos(m)");
    expect(bloco).not.toContain("secaoComposicao(m)");
  });
});

describe("htmlFaixaResumoExclusivos", () => {
  it("raridades: só o número no valor; exemplos curtos no subtítulo", () => {
    const m = montarExclusivos(indice, "todas");
    const html = htmlFaixaResumoExclusivos(m);
    const nRaros = m.resumo.raridades.length;
    expect(nRaros).toBeGreaterThan(0);
    expect(html).toContain(`Raridades (&lt; ${LIMIAR_RARIDADE})`);
    expect(html).toContain(
      `<span class="exc-kpi-valor">${nRaros.toLocaleString("pt-BR")}</span>`,
    );
    // Não embute nomes no slot numérico (regressão do "14 (De Tomaso…)").
    expect(html).not.toMatch(/exc-kpi-valor">\d[\d.]*\s*\(/);
    expect(html).toContain(`marcas com menos de ${LIMIAR_RARIDADE} unidades`);
    const exemplos = m.resumo.raridades.slice(0, 2).map((x) => x.nome);
    for (const nome of exemplos) {
      expect(html).toContain(nome);
    }
    // No máximo 2 exemplos no subtítulo.
    if (m.resumo.raridades[2]) {
      const subMatch = html.match(
        new RegExp(`marcas com menos de ${LIMIAR_RARIDADE} unidades · ([^<]+)`),
      );
      expect(subMatch?.[1]).toBeTruthy();
      expect(subMatch![1]!).not.toContain(m.resumo.raridades[2]!.nome);
    }
  });

  it("marca líder usa exc-kpi-link (sem azul sublinhado cru)", () => {
    const m = montarExclusivos(indice, "todas");
    const html = htmlFaixaResumoExclusivos(m);
    expect(m.resumo.lider).toBeTruthy();
    expect(html).toContain('class="exc-kpi-link"');
    expect(html).toContain(`>${m.resumo.lider!.nome}</a>`);
    expect(html).toContain(`#/marca/${m.resumo.lider!.slug}`);
  });

  it("zero raridades: valor 0 limpo e subtítulo explicativo", () => {
    const lider = marcaStub({ slug: "porsche", nome: "Porsche", total: 100 });
    const html = htmlFaixaResumoExclusivos(
      montadoStub({
        marcas: [lider],
        resumo: {
          totalVeiculos: 100,
          totalMarcas: 1,
          raridades: [],
          lider,
        },
      }),
    );
    expect(html).toContain('<span class="exc-kpi-valor">0</span>');
    expect(html).toContain(
      `nenhuma marca com menos de ${LIMIAR_RARIDADE} unidades`,
    );
    expect(html).not.toContain("Nenhuma neste recorte");
  });

  it("não mistura carros e motos nos subtítulos de marcas", () => {
    const carros = htmlFaixaResumoExclusivos(montarExclusivos(indice, "todas"));
    const motos = htmlFaixaResumoExclusivos(
      montarExclusivos(indice, "motos-exclusivas"),
    );
    expect(carros).toContain("nas quatro categorias de carros");
    expect(carros).not.toContain("de motos exclusivas");
    expect(motos).toContain("de motos exclusivas");
    expect(motos).not.toContain("nas quatro categorias de carros");
  });
});

describe("htmlComparativosRecolhidosExclusivos / barra secundária", () => {
  it("recolhe Comparar top e chips num único details fechado", () => {
    const m = montarExclusivos(indice, "todas");
    const html = htmlComparativosRecolhidosExclusivos(m);
    expect(html).toContain(
      'class="exc-bloco-recolhivel exc-comparativos-wrap"',
    );
    expect(html).toContain(">Comparativos prontos</summary>");
    expect(html).not.toMatch(/<details[^>]*\sopen[\s>]/);
    expect(html).toMatch(/Comparar top [23]/);
    expect(m.comparativos.length).toBeGreaterThan(0);
    for (const c of m.comparativos) {
      expect(html).toContain(c.titulo);
      expect(html).toContain(`href="${c.href}"`);
    }
    expect(html).not.toContain("<h3>Comparativos prontos</h3>");
    expect(html).not.toContain('<section class="secao exc-secao">');
  });

  it("barra secundária junta composição e comparativos sem misturar tipos", () => {
    const carros = montarExclusivos(indice, "todas");
    const motos = montarExclusivos(indice, "motos-exclusivas");
    const htmlCarros = htmlBarraSecundariaExclusivos(carros);
    const htmlMotos = htmlBarraSecundariaExclusivos(motos);
    expect(htmlCarros).toContain('class="exc-barra-secundaria"');
    expect(htmlCarros).toContain("exc-comp-wrap");
    expect(htmlCarros).toContain("exc-comparativos-wrap");
    expect(htmlMotos).toContain('class="exc-barra-secundaria"');
    // Comparativos de carros não aparecem na aba de motos.
    for (const c of carros.comparativos) {
      expect(htmlMotos).not.toContain(c.titulo);
    }
    for (const c of motos.comparativos) {
      expect(htmlCarros).not.toContain(c.titulo);
    }
  });

  it("sem marcas suficientes: omite o bloco de comparativos", () => {
    const html = htmlComparativosRecolhidosExclusivos(
      montadoStub({
        marcas: [marcaStub({ slug: "a", nome: "A", total: 1 })],
        resumo: {
          totalVeiculos: 1,
          totalMarcas: 1,
          raridades: [],
          lider: null,
        },
        comparativos: [],
      }),
    );
    expect(html).toBe("");
  });
});

describe("migalhas e hierarquia acima da dobra", () => {
  it("navegação usa exc-migalhas e abas separam carros/motos", () => {
    expect(pagina).toContain('class="lug-migalhas exc-migalhas"');
    expect(pagina).toContain("Carros exclusivos");
    expect(pagina).toContain("Motos exclusivas");
    expect(pagina).toContain("abas-exclusivos");
  });
});
