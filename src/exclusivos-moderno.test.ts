/**
 * Limpeza visual de `#/exclusivos`: KPIs, comparativos recolhidos e CSS isolado.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  LIMIAR_RARIDADE,
  montarExclusivos,
  type ExclusivosMontados,
  type MarcaExclusiva,
} from "./exclusivos";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";
import {
  ARIA_ESCOPO_EXCLUSIVOS,
  HASH_INICIO_EXCLUSIVOS,
  HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS,
  HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS,
  hashExclusivosBrasilPreservandoCategoria,
  htmlBarraSecundariaExclusivos,
  htmlComparativosRecolhidosExclusivos,
  htmlDescobertaExclusivos,
  htmlEscopoExclusivos,
  htmlFaixaResumoExclusivos,
  hrefTerritorioExclusivos,
  limparTerritorioExclusivosPreservandoCategoria,
  rotuloCategoriaExclusivos,
  rotuloTerritorioExclusivos,
  temRecorteTerritorialExclusivos,
  type CtxLugarExclusivos,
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
  it("navegação usa exc-escopo/exc-migalhas e abas separam carros/motos", () => {
    expect(pagina).toContain("htmlEscopoExclusivos");
    expect(pagina).toContain("htmlDescobertaExclusivos");
    expect(pagina).toContain("exc-escopo");
    expect(pagina).toContain("exc-descoberta");
    expect(pagina).toContain('class="lug-migalhas exc-migalhas');
    expect(pagina).toContain("Carros exclusivos");
    expect(pagina).toContain("Motos exclusivas");
    expect(pagina).toContain("abas-exclusivos");
    expect(pagina).toContain("data-exc-brasil");
    expect(pagina).toContain("limparTerritorioExclusivosPreservandoCategoria");
    expect(pagina).toContain("atalhosDescobertaExclusivos");
    expect(painel).toContain("htmlDescobertaExclusivo");
    expect(painel).toContain("tipo: d.tipo");
    expect(css).toContain(".exc-escopo");
    expect(css).toContain(".exc-descoberta");
    expect(css).toContain(".exc-descoberta-atalho");
    expect(css).toContain(".exc-escopo-brasil");
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-escopo-brasil[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-descoberta[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.exc-escopo[\s\S]*max-width:\s*100%/,
    );
    expect(css).toMatch(/\.exc-escopo--territorio[\s\S]*64rem/);
    expect(css).toMatch(/html\[data-tema="escuro"\][\s\S]*\.exc-escopo-brasil/);
    expect(css).toMatch(
      /html\[data-tema="escuro"\][\s\S]*\.exc-descoberta-atalho/,
    );
  });

  it("descoberta carros ≠ motos: só exclusivas do grupo ativo", () => {
    const carros = htmlDescobertaExclusivos("todas");
    expect(carros).toContain(
      'href="#/ranking?tipo=marcas&amp;exclusivas=carros"',
    );
    expect(carros).toContain(
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS.replace(/&/g, "&amp;"),
    );
    expect(carros).not.toContain("exclusivas=motos");
    const motos = htmlDescobertaExclusivos("motos-exclusivas");
    expect(motos).toContain(
      'href="#/ranking?tipo=marcas&amp;exclusivas=motos"',
    );
    expect(motos).toContain(
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS.replace(/&/g, "&amp;"),
    );
    expect(motos).not.toContain("exclusivas=carros");
  });
});

const ctxVazio: CtxLugarExclusivos = {
  nomeCidade: null,
  ufCidade: null,
  nomeRegiao: null,
};

const ctxCuritiba: CtxLugarExclusivos = {
  nomeCidade: "Curitiba",
  ufCidade: "PR",
  nomeRegiao: null,
};

const ctxSul: CtxLugarExclusivos = {
  nomeCidade: null,
  ufCidade: null,
  nomeRegiao: "Sul",
};

const nomesUf = { SP: "São Paulo", PR: "Paraná" };

describe("escopo e descoberta de #/exclusivos", () => {
  it("Brasil (carros e motos): trilha Início › categoria, sem faixa territorial", () => {
    for (const cat of ["todas", "motos-exclusivas"] as const) {
      const estado = { ...ESTADO_EXCLUSIVOS_PADRAO, categoria: cat };
      expect(temRecorteTerritorialExclusivos(estado)).toBe(false);
      expect(rotuloTerritorioExclusivos(estado, ctxVazio)).toBeNull();
      expect(hrefTerritorioExclusivos(estado)).toBeNull();
      const html = htmlEscopoExclusivos(estado, ctxVazio);
      expect(html).toContain(`aria-label="${ARIA_ESCOPO_EXCLUSIVOS}"`);
      expect(html).toContain(`href="${HASH_INICIO_EXCLUSIVOS}"`);
      expect(html).toContain(">Início<");
      expect(html).toContain(rotuloCategoriaExclusivos(cat));
      expect(html).toContain('aria-current="page"');
      expect(html).not.toContain("exc-escopo--territorio");
      expect(html).not.toContain("data-exc-brasil");
      expect(html).not.toContain("Brasil inteiro");
      if (cat === "motos-exclusivas") {
        expect(html).toContain("Motos exclusivas");
        expect(html).not.toContain("Carros exclusivos");
      } else {
        expect(html).toContain("Carros exclusivos");
        expect(html).not.toContain("Motos exclusivas");
      }
    }
  });

  it("Cidade (carros e motos): rótulo, link município e Brasil preservando categoria", () => {
    for (const cat of ["todas", "motos-exclusivas"] as const) {
      const estado = {
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: cat,
        cidade: "4106902",
        busca: "ferrari",
      };
      expect(temRecorteTerritorialExclusivos(estado)).toBe(true);
      expect(rotuloTerritorioExclusivos(estado, ctxCuritiba)).toBe(
        "Curitiba (PR)",
      );
      expect(hrefTerritorioExclusivos(estado, ctxCuritiba)).toBe(
        "#/municipio/4106902-curitiba/exclusivos",
      );
      // Sem nome no ctx, ainda anexa /exclusivos (só o código IBGE).
      expect(hrefTerritorioExclusivos(estado, ctxVazio)).toBe(
        "#/municipio/4106902/exclusivos",
      );
      const html = htmlEscopoExclusivos(estado, ctxCuritiba, nomesUf);
      expect(html).toContain("exc-escopo--territorio");
      expect(html).toContain("Curitiba (PR)");
      expect(html).toContain('href="#/municipio/4106902-curitiba/exclusivos"');
      expect(html).not.toContain('href="#/municipio/4106902-curitiba"');
      expect(html).toContain("Abrir página");
      expect(html).toContain("data-exc-brasil");
      expect(html).toContain("Brasil inteiro");
      expect(html).toContain(
        `Vendo <strong>${rotuloCategoriaExclusivos(cat)}</strong>`,
      );
      const limpo = limparTerritorioExclusivosPreservandoCategoria(estado);
      expect(limpo.cidade).toBe("");
      expect(limpo.categoria).toBe(cat);
      expect(limpo.busca).toBe("ferrari");
      const hrefBr = hashExclusivosBrasilPreservandoCategoria(estado);
      expect(hrefBr).not.toContain("cidade=");
      if (cat === "motos-exclusivas") {
        expect(hrefBr).toContain("cat=motos-exclusivas");
        expect(html).toContain("Motos exclusivas");
        expect(html).not.toMatch(/Vendo <strong>Carros exclusivos<\/strong>/);
      } else {
        expect(hrefBr).not.toContain("cat=");
        expect(html).toContain("Carros exclusivos");
        expect(html).not.toMatch(/Vendo <strong>Motos exclusivas<\/strong>/);
      }
      expect(hrefBr).toContain("q=ferrari");
    }
  });

  it("Estado (carros e motos): São Paulo (SP) e link #/estado/SP/exclusivos", () => {
    for (const cat of ["todas", "motos-exclusivas"] as const) {
      const estado = {
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: cat,
        uf: "SP",
      };
      expect(rotuloTerritorioExclusivos(estado, ctxVazio, nomesUf)).toBe(
        "São Paulo (SP)",
      );
      expect(hrefTerritorioExclusivos(estado)).toBe("#/estado/SP/exclusivos");
      const html = htmlEscopoExclusivos(estado, ctxVazio, nomesUf);
      expect(html).toContain("São Paulo (SP)");
      expect(html).toContain('href="#/estado/SP/exclusivos"');
      expect(html).not.toContain('href="#/estado/SP"');
      expect(html).toContain(rotuloCategoriaExclusivos(cat));
      const hrefBr = hashExclusivosBrasilPreservandoCategoria(estado);
      expect(hrefBr).not.toContain("uf=");
      expect(hrefBr).toBe(
        cat === "motos-exclusivas"
          ? "#/exclusivos?cat=motos-exclusivas"
          : "#/exclusivos",
      );
    }
  });

  it("Região (carros e motos): Região Sul e link #/regiao/sul/exclusivos", () => {
    for (const cat of ["todas", "motos-exclusivas"] as const) {
      const estado = {
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: cat,
        regiao: "sul",
      };
      expect(rotuloTerritorioExclusivos(estado, ctxSul)).toBe("Região Sul");
      expect(hrefTerritorioExclusivos(estado)).toBe("#/regiao/sul/exclusivos");
      const html = htmlEscopoExclusivos(estado, ctxSul);
      expect(html).toContain("Região Sul");
      expect(html).toContain('href="#/regiao/sul/exclusivos"');
      expect(html).not.toContain('href="#/regiao/sul"');
      expect(html).toContain("data-exc-brasil");
      expect(html).toContain(rotuloCategoriaExclusivos(cat));
      if (cat === "motos-exclusivas") {
        expect(html).not.toMatch(/Vendo <strong>Carros exclusivos<\/strong>/);
      } else {
        expect(html).not.toMatch(/Vendo <strong>Motos exclusivas<\/strong>/);
      }
    }
  });

  it("listas geo de estados/regiões usam hash com tema exclusivos", () => {
    expect(pagina).toContain('hashEstado(e.uf, "exclusivos")');
    expect(pagina).toContain('hashRegiao(r.slug, "exclusivos")');
    expect(pagina).not.toMatch(/hashEstado\(e\.uf\)(?!\s*,)/);
    expect(pagina).not.toMatch(/hashRegiao\(r\.slug\)(?!\s*,)/);
    expect(painel).toContain('hashRegiao(r.slug, "exclusivos")');
    expect(detalhe).toContain('hashEstado(opts.ufLider.uf, "exclusivos")');
    expect(detalhe).toContain('hashEstado(lider.uf, "exclusivos")');
    expect(detalhe).toContain('hashRegiao(reg.slug, "exclusivos")');
  });
});
