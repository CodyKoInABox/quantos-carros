/**
 * Testes do gerador de páginas SEO estáticas (scripts/gerar-seo-estatico.mjs).
 */
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  existsSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  HASH_EXCLUSIVOS_CARROS,
  HASH_EXCLUSIVOS_MOTOS,
  ID_JSONLD_BREADCRUMB,
  MARCAS_CARROS_EXCLUSIVOS,
  MARCAS_LUXO_TODOS_ESTADOS,
  MARCAS_MARCA_ESTADO,
  MARCAS_MARCA_REGIAO,
  MARCAS_MOTOS_EXCLUSIVAS,
  MODELOS_ICONICOS_CIDADE,
  MODELOS_ICONICOS_ESTADO,
  NOME_SEM_MODELO_INFORMADO,
  POP_MINIMA_RANKING_POR_MIL,
  REGIOES,
  SLUG_SEM_MODELO_INFORMADO,
  SLUGS_UF,
  MIN_VEICULOS_ANO_FAB_RANKING_CIDADES,
  MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES,
  MIN_VEICULOS_PROPORCAO_FLEX_CIDADES,
  MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES,
  TOP_CIDADES,
  TOP_CIDADES_EXCLUSIVOS,
  TOP_CIDADES_POR_MARCA,
  TOP_RANKINGS_ESPECIFICOS,
  TOP_CIDADES_POR_MODELO,
  TOP_CIDADES_POR_MODELO_ICONICO,
  TOP_CIDADES_POR_MODELO_LUXO,
  TOP_ESTADOS_POR_MODELO,
  TOP_ESTADOS_POR_MODELO_ICONICO,
  TOP_ESTADOS_POR_MODELO_LUXO,
  TOP_MODELOS_CIDADE_POR_LUXO,
  TOP_MODELOS_CIDADE_VOLUME,
  TOP_MODELOS_ESTADO_POR_LUXO,
  TOP_MODELOS_ESTADO_VOLUME,
  URL_BASE,
  agregarCidadesDoBlocoMarca,
  agregarEstadosDaMarca,
  agregarMarcasDaRegiao,
  agregarMarcasDoArquivoUf,
  agregarModelosDaRegiao,
  agregarModelosDoArquivoUf,
  hrefMarcaNaRegiao,
  hrefMarcaNoEstado,
  hrefModelo,
  hrefModeloNoEstado,
  locativoEstado,
  locativoUf,
  preposicaoEmUf,
  atribuirSlugsCidades,
  breadcrumbInicio,
  cssPagina,
  desfazerDelta,
  ehMarcaCarroExclusivo,
  ehMarcaMotoExclusiva,
  ehMarcaOrientadaMotos,
  ehSlugUf,
  eModeloSemInformacao,
  escapeHtml,
  formatarAnoMedioFabricacao,
  formatarIdadeMediaAnos,
  formatarNumero,
  formatarParticipacao,
  formatarPorMil,
  frotaMarcaNaRegiao,
  gerarSeoEstatico,
  hashExclusivosCarrosCidade,
  hashExclusivosCarrosRegiao,
  hashExclusivosCarrosUf,
  hashExclusivosMotosCidade,
  hashExclusivosMotosRegiao,
  hashExclusivosMotosUf,
  hashPesquisaMarcaRegiao,
  hashPesquisaModeloCidade,
  hashPesquisaModeloEstado,
  incluirTodosEstadosDaMarca,
  lastmodDeMeta,
  linksMarcaCidadeDeExclusivos,
  linksMarcaCidadeDeExclusivosNoMunicipio,
  linksMarcaEstadoDeExclusivos,
  linksBrasilTematicos,
  linksDiretoriosSeoTopoFunil,
  linksPaginasSeoAltaIntencao,
  linksRankingsEspecificos,
  secoesRankingsEspecificos,
  linksDeSecoesExtra,
  linksRodapeSemDuplicarSecao,
  linksTemasIrmaosTerritorio,
  indicesMarcosAnuaisHistorico,
  itensAnoFabricacao,
  itensDimDensa,
  lerSequenciasAnos,
  resumoIdadeMediaAnoFabricacao,
  marcosHistorico,
  PAGINAS_BRASIL_TEMATICAS,
  qtdSlugDim,
  somaSlugsDim,
  somarSeriesHistoricoUfs,
  variacaoHistorico,
  listarExclusivosNaCidade,
  listarExclusivosNaRegiao,
  listarExclusivosNoEstado,
  listarExclusivosNoMunicipio,
  listarMunicipiosComFrota,
  regiaoDaUf,
  montarBreadcrumbList,
  montarH1MarcaEstado,
  montarH1MarcaRegiao,
  montarH1ModeloCidade,
  montarH1ModeloEstado,
  montarHtmlPagina,
  rotuloKpiPrimeiroColocado,
  montarSitemap,
  montarTituloMarcaEstado,
  montarTituloMarcaRegiao,
  montarTituloModeloCidade,
  montarTituloModeloEstado,
  porMil,
  rotuloMes,
  secaoExclusivosCidade,
  selecionarCidades,
  selecionarMarcas,
  topEstadosPorAutomoveis,
  topEstadosPorMaiorFrotaTotal,
  topEstadosPorMenorFrotaTotal,
  topEstadosPorAutomoveisPorHabitante,
  topEstadosPorVeiculosPorHabitante,
  topMunicipiosPorVeiculosPorHabitante,
  topEstadosPorCaminhoes,
  topEstadosPorCaminhonetes,
  topEstadosPorOnibus,
  topEstadosPorVeiculosEletricos,
  topEstadosPorProporcaoDiesel,
  topEstadosPorProporcaoFlex,
  topEstadosPorProporcaoGasolina,
  topMunicipiosPorProporcaoDiesel,
  topMunicipiosPorProporcaoFlex,
  topMunicipiosPorProporcaoGasolina,
  topEstadosPorCrescimentoFrota,
  topMunicipiosPorCrescimentoFrota,
  crescimentoSerie as crescimentoSerieSeo,
  crescimentoSerieMunicipal,
  decodificarDiferencasHistorico,
  formatarCrescimentoPct,
  rotuloEletricosHibridos,
  SLUGS_ELETRICOS as SLUGS_ELETRICOS_SEO,
  SLUGS_DIESEL as SLUGS_DIESEL_SEO,
  SLUGS_FLEX as SLUGS_FLEX_SEO,
  SLUGS_GASOLINA as SLUGS_GASOLINA_SEO,
  topEstadosPorMotocicletas,
  topEstadosPorMotocicletasPorHabitante,
  topEstadosPorProporcaoCarros,
  topEstadosPorProporcaoMotos,
  topEstadosPorProporcaoCaminhoes,
  topEstadosPorProporcaoCaminhonetes,
  topEstadosPorProporcaoOnibus,
  topMarcasPorRegistros,
  topMunicipiosPorAutomoveis,
  topMunicipiosPorMaiorFrotaTotal,
  topMunicipiosPorMenorFrotaTotal,
  topMunicipiosPorAutomoveisPorHabitante,
  topMunicipiosPorCaminhoes,
  topMunicipiosPorCaminhonetes,
  topMunicipiosPorOnibus,
  topMunicipiosPorVeiculosEletricos,
  topMunicipiosPorMotocicletas,
  topMunicipiosPorMotocicletasPorHabitante,
  topMunicipiosPorProporcaoCarros,
  topMunicipiosPorProporcaoMotos,
  topMunicipiosPorProporcaoCaminhoes,
  topMunicipiosPorProporcaoCaminhonetes,
  topMunicipiosPorProporcaoOnibus,
  selecionarMarcasExclusivas,
  selecionarMarcasParaMarcaCidade,
  selecionarMarcasParaMarcaEstado,
  selecionarMarcasParaMarcaRegiao,
  selecionarModelos,
  selecionarModelosParaCidade,
  selecionarModelosParaEstado,
  selecionarParesModeloCidade,
  selecionarParesModeloEstado,
  slugNome,
  topCidadesDaMarca,
  topCidadesDoModelo,
  topCidadesDoModeloNaUf,
  topCidadesExclusivos,
  topEstadosDaMarca,
  topEstadosDoModelo,
  topModelosCarrosExclusivos,
  topModelosDaMarca,
  topModelosMotosExclusivas,
  topModelosNacionais,
} from "../scripts/gerar-seo-estatico.mjs";

/** Número do KPI rotulado "Total de veículos" (nunca o 1º colocado). */
function numeroTotalVeiculos(html: string): string {
  const m = html.match(
    /<p class="numero" aria-label="Total de veículos">[\s\S]*?<span class="numero-valor">([^<]+)<\/span>/,
  );
  expect(m).not.toBeNull();
  return m![1]!.trim();
}

/** Confirma legenda visível do KPI principal (não só aria-label). */
function temLegendaTotalVeiculos(html: string): boolean {
  return html.includes('<span class="numero-rotulo">Total de veículos</span>');
}

/**
 * Extrai aria-label e legenda visível do KPI `.numero`.
 * Em rankings cujo `total` é o 1º colocado, o rótulo não é "Total de veículos".
 */
function kpiNumeroPrincipal(html: string): {
  ariaLabel: string;
  rotulo: string;
  valor: string;
} {
  const m = html.match(
    /<p class="numero" aria-label="([^"]*)"><span class="numero-rotulo">([^<]*)<\/span><span class="numero-valor">([^<]+)<\/span>/,
  );
  expect(m).not.toBeNull();
  return {
    ariaLabel: m![1]!,
    rotulo: m![2]!,
    valor: m![3]!.trim(),
  };
}

/**
 * Métrica do 1º colocado na tabela (coluna Quantidade): `%` ou `+…%` /
 * `−…%` de crescimento, antes do separador ` · `.
 */
function metricaPrimeiraLinhaTabela(html: string): string {
  const celula = html.match(
    /<tbody>\s*<tr>\s*<td>[\s\S]*?<\/td>\s*<td>([^<]+)</,
  );
  expect(celula).not.toBeNull();
  const m = celula![1]!.trim().match(/^((?:\+|−)?\d[\d.,]*%|< 0,01%)/);
  expect(m).not.toBeNull();
  return m![1]!;
}

/** Confirma que o KPI de ranking não usa o rótulo genérico enganoso. */
function assertKpiRankingPrimeiroColocado(html: string): {
  ariaLabel: string;
  rotulo: string;
  valor: string;
} {
  const kpi = kpiNumeroPrincipal(html);
  expect(kpi.ariaLabel).toBe(kpi.rotulo);
  expect(kpi.rotulo).toMatch(/^1º colocado:/);
  expect(kpi.rotulo).not.toBe("Total de veículos");
  expect(kpi.ariaLabel).not.toBe("Total de veículos");
  expect(html).not.toContain(
    '<span class="numero-rotulo">Total de veículos</span>',
  );
  return kpi;
}

/** Valor do KPI de líder (rótulo explícito, distinto de "Total de veículos"). */
function numeroKpiLider(html: string): string | null {
  const m = html.match(/class="kpi-lider-valor"[^>]*>([^<]+)</);
  return m ? m[1]!.trim() : null;
}

/** Extrai e valida o bloco BreadcrumbList JSON-LD de uma página estática. */
function lerBreadcrumbList(html: string) {
  const re = new RegExp(
    `<script type="application/ld\\+json" id="${ID_JSONLD_BREADCRUMB}">([\\s\\S]*?)</script>`,
  );
  const m = html.match(re);
  expect(m).not.toBeNull();
  const ld = JSON.parse(m![1]!);
  expect(ld["@context"]).toBe("https://schema.org");
  expect(ld["@type"]).toBe("BreadcrumbList");
  expect(Array.isArray(ld.itemListElement)).toBe(true);
  expect(ld.itemListElement.length).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < ld.itemListElement.length; i++) {
    const item = ld.itemListElement[i];
    expect(item["@type"]).toBe("ListItem");
    expect(item.position).toBe(i + 1);
    expect(typeof item.name).toBe("string");
    expect(item.name.length).toBeGreaterThan(0);
    expect(String(item.item)).toMatch(/^https:\/\//);
  }
  const ultimo = ld.itemListElement[ld.itemListElement.length - 1];
  return { ld, ultimo };
}

describe("slugNome", () => {
  it("normaliza acentos e espaços", () => {
    expect(slugNome("São Paulo")).toBe("sao-paulo");
    expect(slugNome("Minas Gerais")).toBe("minas-gerais");
    expect(slugNome("Alta Floresta D'Oeste")).toBe("alta-floresta-d-oeste");
  });

  it("remove hífens extras nas bordas", () => {
    expect(slugNome("  Rio de Janeiro  ")).toBe("rio-de-janeiro");
    expect(slugNome("---")).toBe("");
  });
});

describe("escapeHtml", () => {
  it("escapa caracteres perigosos contra XSS", () => {
    expect(escapeHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
    expect(escapeHtml("a & b")).toBe("a &amp; b");
    expect(escapeHtml("o's")).toBe("o&#39;s");
  });

  it("não inventa conteúdo a partir de null/undefined", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
  });
});

describe("formatarNumero / rotuloMes / lastmod / participação", () => {
  it("formata inteiros em pt-BR", () => {
    expect(formatarNumero(133826988)).toBe("133.826.988");
    expect(formatarNumero(1731)).toBe("1.731");
  });

  it("formata participação percentual em pt-BR", () => {
    expect(formatarParticipacao(27.61)).toBe("27,61");
    expect(formatarParticipacao(9.89)).toBe("9,89");
    expect(formatarParticipacao(0)).toBe("0,0");
  });

  it("formata idade média e ano médio em pt-BR", () => {
    expect(formatarIdadeMediaAnos(12.23)).toBe("12,2 anos");
    expect(formatarIdadeMediaAnos(20.6)).toBe("20,6 anos");
    expect(formatarAnoMedioFabricacao(2013.77)).toBe("2013,8");
    expect(formatarIdadeMediaAnos(Number.NaN)).toBe("—");
    expect(formatarAnoMedioFabricacao(Number.NaN)).toBe("—");
  });

  it("resumoIdadeMediaAnoFabricacao ignora ano 0 e bate com idadeMediaAnos", () => {
    const seq = [0, 1, 10, 2010, 2, 2, 2]; // 0→10; 2010→2; 2011→2
    const r = resumoIdadeMediaAnoFabricacao(seq, 2026);
    expect(r).not.toBeNull();
    expect(r!.comAno).toBe(4);
    expect(r!.anoMedio).toBeCloseTo((2010 * 2 + 2011 * 2) / 4, 9);
    expect(r!.idade).toBeCloseTo(2026 - r!.anoMedio, 9);
    expect(resumoIdadeMediaAnoFabricacao([0, 1, 5], 2026)).toBeNull();
  });

  it("frações positivas < 0,01% viram < 0,01 (sem % no helper)", () => {
    // Contagem > 0 com participação minúscula (ex.: Ferrari em SP na auditoria v19)
    expect(formatarParticipacao(0.0001)).toBe("< 0,01");
    expect(formatarParticipacao(0.004)).toBe("< 0,01");
    expect(formatarParticipacao(0.008)).toBe("< 0,01");
    expect(formatarParticipacao(0.00999)).toBe("< 0,01");
    // Helper não inclui "%" — callers fazem `${formatarParticipacao(pct)}%`
    expect(formatarParticipacao(0.004)).not.toContain("%");
    expect(`${formatarParticipacao(0.004)}%`).toBe("< 0,01%");
    expect(`${formatarParticipacao(0.004)}%`).not.toBe("< 0,01%%");
    expect(`(${formatarParticipacao(0.004)}%)`).not.toBe("(0,00%)");
  });

  it("zero real e limiar 0,01% mantêm formatação numérica", () => {
    expect(formatarParticipacao(0)).toBe("0,0");
    expect(`${formatarParticipacao(0)}%`).toBe("0,0%");
    expect(formatarParticipacao(0.01)).toBe("0,01");
    expect(`${formatarParticipacao(0.01)}%`).toBe("0,01%");
  });

  it("converte competência YYYY-MM", () => {
    expect(rotuloMes("2026-10")).toBe("outubro de 2026");
    expect(rotuloMes("2024-01")).toBe("janeiro de 2024");
  });

  it("extrai lastmod de meta.senatran.modificado_em", () => {
    expect(
      lastmodDeMeta({
        senatran: { modificado_em: "2026-11-23T15:22:00+00:00" },
      }),
    ).toBe("2026-11-23");
  });
});

describe("desfazerDelta / agregarCidadesDoBlocoMarca", () => {
  it("desfaz delta-encoding de índices", () => {
    expect(desfazerDelta([3, 1, 4])).toEqual([3, 4, 8]);
    expect(desfazerDelta([])).toEqual([]);
  });

  it("agrega quantidades e modelos por posição geográfica", () => {
    const bloco = {
      modelos: [10, 20],
      cidades: [
        [
          [5, 2],
          [3, 7],
        ],
        [
          [5, 10],
          [1, 4],
        ],
      ],
    };
    const porPos = agregarCidadesDoBlocoMarca(bloco);
    expect(porPos.get(5)?.qtd).toBe(4); // 3+1
    expect(porPos.get(7)?.qtd).toBe(7);
    expect(porPos.get(15)?.qtd).toBe(4);
    expect(porPos.get(5)?.modelos.get(10)).toBe(3);
    expect(porPos.get(5)?.modelos.get(20)).toBe(1);

    const top = topCidadesDaMarca(porPos, {
      geoCodigos: Array.from({ length: 20 }, (_, i) => `c${i}`),
      municipios: {
        c7: { nome: "Alpha", uf: "SP" },
        c5: { nome: "Beta", uf: "RJ" },
        c15: { nome: "Gama", uf: "MG" },
      },
      nomesModelos: { 10: "Modelo A", 20: "Modelo B" },
      topN: 2,
    });
    expect(top).toHaveLength(2);
    expect(top[0]!.nome).toBe("Alpha");
    expect(top[0]!.qtd).toBe(7);
    expect(top[0]!.posicaoRanking).toBe(1);
    expect(top[0]!.modelos[0]!.nome).toBe("Modelo A");
  });
});

describe("selecionarMarcasParaMarcaCidade", () => {
  it("só inclui marcas curadas presentes no índice", () => {
    const indiceMarcas = {
      nome: ["Honda", "Ferrari", "Mini"],
      slug: ["honda", "ferrari", "mini"],
      grupo: [0, 0, 0],
      total: [1000, 20, 5],
      arquivo: [-1, -1, -1],
    };
    const sel = selecionarMarcasParaMarcaCidade(indiceMarcas, {
      curadas: ["ferrari", "porsche", "honda"],
    });
    expect(sel.map((m: { slug: string }) => m.slug)).toEqual([
      "ferrari",
      "honda",
    ]);
  });
});

describe("Marca × Região (helpers)", () => {
  it("selecionarMarcasParaMarcaRegiao só inclui curadas com total > 0", () => {
    const indiceMarcas = {
      nome: ["Volkswagen", "Ferrari", "Ducati", "Mini"],
      slug: ["volkswagen", "ferrari", "ducati", "mini"],
      grupo: [0, 0, 0, 0],
      total: [1000, 20, 50, 5],
      arquivo: [-1, -1, -1, -1],
    };
    const sel = selecionarMarcasParaMarcaRegiao(indiceMarcas, {
      curadas: ["ferrari", "ducati", "volkswagen", "porsche"],
    });
    expect(sel.map((m: { slug: string }) => m.slug)).toEqual([
      "ferrari",
      "ducati",
      "volkswagen",
    ]);
  });

  it("catálogo Marca × Região une estado + motos/volume sem misturar listas", () => {
    for (const slug of MARCAS_MARCA_ESTADO) {
      expect(MARCAS_MARCA_REGIAO).toContain(slug);
    }
    for (const slug of ["ducati", "harley-davidson", "yamaha", "tesla"]) {
      expect(MARCAS_MARCA_REGIAO).toContain(slug);
    }
    expect(MARCAS_MARCA_REGIAO.length).toBeGreaterThanOrEqual(25);
    expect(MARCAS_MARCA_REGIAO.length).toBeLessThanOrEqual(35);
    expect(ehMarcaOrientadaMotos("ducati")).toBe(true);
    expect(ehMarcaOrientadaMotos("yamaha")).toBe(true);
    expect(ehMarcaOrientadaMotos("ferrari")).toBe(false);
    expect(ehMarcaOrientadaMotos("toyota")).toBe(false);
  });

  it("títulos naturais pt-BR para buscas por região", () => {
    expect(montarH1MarcaRegiao("Ferrari", "ferrari", "Sul")).toBe(
      "Quantas Ferrari existem no Sul?",
    );
    expect(montarTituloMarcaRegiao("Ferrari", "ferrari", "Sul")).toBe(
      "Quantas Ferrari existem no Sul? — Quantos Carros",
    );
    expect(montarH1MarcaRegiao("Porsche", "porsche", "Sudeste")).toBe(
      "Quantas Porsche existem no Sudeste?",
    );
    expect(montarH1MarcaRegiao("Toyota", "toyota", "Centro-Oeste")).toBe(
      "Quantos carros Toyota tem no Centro-Oeste?",
    );
    expect(montarH1MarcaRegiao("Honda", "honda", "Nordeste")).toBe(
      "Quantos carros Honda tem no Nordeste?",
    );
    expect(montarH1MarcaRegiao("Ducati", "ducati", "Nordeste")).toBe(
      "Quantas motos Ducati tem no Nordeste?",
    );
  });

  it("hashPesquisaMarcaRegiao monta CTA da SPA", () => {
    expect(hashPesquisaMarcaRegiao("ferrari", "sul")).toBe(
      "#/pesquisa?local=regiao:sul&marca=ferrari",
    );
    expect(hashPesquisaMarcaRegiao("toyota", "centro-oeste")).toBe(
      "#/pesquisa?local=regiao:centro-oeste&marca=toyota",
    );
    expect(hashPesquisaMarcaRegiao("ferrari", "")).toBe("#/marca/ferrari");
  });

  it("frotaMarcaNaRegiao agrega UFs e omite Sem modelo informado", () => {
    const porUf = new Map([
      [
        "PR",
        {
          qtd: 10,
          modelos: new Map([
            [1, 7],
            [2, 3],
          ]),
          cidades: new Map([
            ["c1", 6],
            ["c2", 4],
          ]),
        },
      ],
      [
        "SC",
        {
          qtd: 5,
          modelos: new Map([[1, 5]]),
          cidades: new Map([["c3", 5]]),
        },
      ],
      [
        "RS",
        {
          qtd: 0,
          modelos: new Map(),
          cidades: new Map(),
        },
      ],
    ]);
    const regiao = REGIOES.find((r) => r.slug === "sul")!;
    const frota = frotaMarcaNaRegiao(porUf, regiao, {
      nomesUf: { PR: "Paraná", SC: "Santa Catarina", RS: "Rio Grande do Sul" },
      nomesModelos: {
        1: "458",
        2: NOME_SEM_MODELO_INFORMADO,
      },
      municipios: {
        c1: { nome: "Curitiba", uf: "PR" },
        c2: { nome: "Londrina", uf: "PR" },
        c3: { nome: "Florianópolis", uf: "SC" },
      },
    });
    expect(frota).not.toBeNull();
    expect(frota!.qtd).toBe(15);
    expect(frota!.estados.map((e: { uf: string }) => e.uf)).toEqual([
      "PR",
      "SC",
    ]);
    expect(frota!.modelos.map((m: { nome: string }) => m.nome)).toEqual([
      "458",
    ]);
    expect(
      frota!.modelos.every(
        (m: { nome: string }) => m.nome !== NOME_SEM_MODELO_INFORMADO,
      ),
    ).toBe(true);
    expect(frota!.cidades[0]!.nome).toBe("Curitiba");
  });
});

describe("Marca × Estado (helpers)", () => {
  it("selecionarMarcasParaMarcaEstado só inclui curadas com total > 0", () => {
    const indiceMarcas = {
      nome: ["Volkswagen", "Ferrari", "Mini"],
      slug: ["volkswagen", "ferrari", "mini"],
      grupo: [0, 0, 0],
      total: [1000, 20, 5],
      arquivo: [-1, -1, -1],
    };
    const sel = selecionarMarcasParaMarcaEstado(indiceMarcas, {
      curadas: ["ferrari", "volkswagen", "porsche"],
    });
    expect(sel.map((m: { slug: string }) => m.slug)).toEqual([
      "ferrari",
      "volkswagen",
    ]);
  });

  it("catálogo Marca × Estado cobre luxo e volume listados", () => {
    for (const slug of [
      "ferrari",
      "porsche",
      "volkswagen",
      "chevrolet",
      "byd",
      "bmw",
    ]) {
      expect(MARCAS_MARCA_ESTADO).toContain(slug);
    }
    for (const slug of MARCAS_LUXO_TODOS_ESTADOS) {
      expect(MARCAS_MARCA_ESTADO).toContain(slug);
      expect(incluirTodosEstadosDaMarca(slug)).toBe(true);
    }
    expect(incluirTodosEstadosDaMarca("volkswagen")).toBe(false);
  });

  it("títulos naturais sem truncar (luxo vs frota)", () => {
    expect(
      montarTituloMarcaEstado("Ferrari", "ferrari", "São Paulo", "SP"),
    ).toBe("Quantas Ferrari existem em São Paulo (SP)? — Quantos Carros");
    expect(montarH1MarcaEstado("Ferrari", "ferrari", "São Paulo", "SP")).toBe(
      "Quantas Ferrari existem em São Paulo (SP)?",
    );
    expect(
      montarTituloMarcaEstado("Volkswagen", "volkswagen", "Minas Gerais", "MG"),
    ).toBe("Frota Volkswagen em Minas Gerais (MG) — Quantos Carros");
    expect(
      montarH1MarcaEstado("Volkswagen", "volkswagen", "Minas Gerais", "MG"),
    ).toBe("Frota Volkswagen em Minas Gerais (MG)");
  });

  it("agrega por UF e omite Sem modelo informado nos destaques", () => {
    const porPos = new Map([
      [
        0,
        {
          qtd: 10,
          modelos: new Map([
            [1, 7],
            [2, 3],
          ]),
        },
      ],
      [1, { qtd: 5, modelos: new Map([[1, 5]]) }],
      [2, { qtd: 2, modelos: new Map([[2, 2]]) }],
    ]);
    const geoCodigos = ["c0", "c1", "c2"];
    const municipios = {
      c0: { nome: "Alpha", uf: "SP" },
      c1: { nome: "Beta", uf: "SP" },
      c2: { nome: "Gama", uf: "MG" },
    };
    const porUf = agregarEstadosDaMarca(porPos, { geoCodigos, municipios });
    expect(porUf.get("SP")?.qtd).toBe(15);
    expect(porUf.get("MG")?.qtd).toBe(2);

    const top = topEstadosDaMarca(porUf, {
      nomesUf: { SP: "São Paulo", MG: "Minas Gerais" },
      nomesModelos: {
        1: "458",
        2: NOME_SEM_MODELO_INFORMADO,
      },
      municipios,
      topN: 10,
      todosEstados: true,
    });
    expect(top).toHaveLength(2);
    expect(top[0]!.uf).toBe("SP");
    expect(top[0]!.nome).toBe("São Paulo");
    expect(top[0]!.qtd).toBe(15);
    expect(top[0]!.modelos.map((m: { nome: string }) => m.nome)).toEqual([
      "458",
    ]);
    expect(
      top[0]!.modelos.every(
        (m: { nome: string }) => m.nome !== NOME_SEM_MODELO_INFORMADO,
      ),
    ).toBe(true);
    expect(top[0]!.cidades[0]!.nome).toBe("Alpha");
    expect(top[1]!.uf).toBe("MG");
  });

  it("respeita teto TOP_ESTADOS quando todosEstados=false", () => {
    const porUf = new Map(
      ["SP", "MG", "RJ", "PR", "SC"].map((uf, i) => [
        uf,
        {
          qtd: 100 - i,
          modelos: new Map([[1, 100 - i]]),
          cidades: new Map([[`c${i}`, 100 - i]]),
        },
      ]),
    );
    const top = topEstadosDaMarca(porUf, {
      nomesUf: {
        SP: "São Paulo",
        MG: "Minas Gerais",
        RJ: "Rio de Janeiro",
        PR: "Paraná",
        SC: "Santa Catarina",
      },
      nomesModelos: { 1: "Gol" },
      municipios: {
        c0: { nome: "A", uf: "SP" },
        c1: { nome: "B", uf: "MG" },
        c2: { nome: "C", uf: "RJ" },
        c3: { nome: "D", uf: "PR" },
        c4: { nome: "E", uf: "SC" },
      },
      topN: 3,
      todosEstados: false,
    });
    expect(top).toHaveLength(3);
    expect(top.map((e: { uf: string }) => e.uf)).toEqual(["SP", "MG", "RJ"]);
  });
});

describe("eModeloSemInformacao / topModelos / exclusivos", () => {
  it('detecta "Sem modelo informado" canônico e composto', () => {
    expect(
      eModeloSemInformacao({
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: "sem-modelo-informado",
      }),
    ).toBe(true);
    expect(
      eModeloSemInformacao({
        nome: "Bugatti Sem modelo informado",
        slug: "bugatti-sem-modelo-informado",
      }),
    ).toBe(true);
    expect(eModeloSemInformacao({ nome: "458", slug: "458" })).toBe(false);
    expect(eModeloSemInformacao({ nome: "Gol", slug: "" })).toBe(true);
  });

  it("catálogos de carros e motos exclusivos não se intersectam", () => {
    const carros = new Set(MARCAS_CARROS_EXCLUSIVOS);
    const motos = new Set(MARCAS_MOTOS_EXCLUSIVAS);
    for (const slug of motos) {
      expect(carros.has(slug)).toBe(false);
    }
    expect(HASH_EXCLUSIVOS_CARROS).toBe("#/exclusivos");
    expect(HASH_EXCLUSIVOS_MOTOS).toBe("#/exclusivos?cat=motos-exclusivas");
    expect(hashExclusivosCarrosUf("SP")).toBe("#/exclusivos?uf=sp");
    expect(hashExclusivosMotosUf("sc")).toBe(
      "#/exclusivos?cat=motos-exclusivas&uf=sc",
    );
    expect(hashExclusivosCarrosCidade("3550308")).toBe(
      "#/exclusivos?cidade=3550308",
    );
    expect(hashExclusivosMotosCidade("3550308")).toBe(
      "#/exclusivos?cat=motos-exclusivas&cidade=3550308",
    );
    expect(hashExclusivosCarrosRegiao("Sul")).toBe("#/exclusivos?regiao=sul");
    expect(hashExclusivosMotosRegiao("nordeste")).toBe(
      "#/exclusivos?cat=motos-exclusivas&regiao=nordeste",
    );
    expect(hashExclusivosCarrosRegiao("")).toBe(HASH_EXCLUSIVOS_CARROS);
    expect(hashExclusivosMotosRegiao("")).toBe(HASH_EXCLUSIVOS_MOTOS);
    expect(regiaoDaUf("SP")?.slug).toBe("sudeste");
    expect(regiaoDaUf("sc")?.slug).toBe("sul");
    expect(regiaoDaUf("XX")).toBeNull();
    expect(hashExclusivosCarrosCidade("abc")).toBe(HASH_EXCLUSIVOS_CARROS);
    expect(hashExclusivosMotosCidade("")).toBe(HASH_EXCLUSIVOS_MOTOS);
    expect(SLUGS_UF).toHaveLength(27);
    expect(ehSlugUf("sp")).toBe(true);
    expect(ehSlugUf("SP")).toBe(true);
    expect(ehSlugUf("sao-paulo")).toBe(false);
    expect(ehSlugUf("curitiba")).toBe(false);
    expect(TOP_CIDADES_EXCLUSIVOS).toBe(50);
    expect(ehMarcaCarroExclusivo("ferrari")).toBe(true);
    expect(ehMarcaCarroExclusivo("ducati")).toBe(false);
    expect(ehMarcaMotoExclusiva("ducati")).toBe(true);
    expect(ehMarcaMotoExclusiva("ferrari")).toBe(false);
    expect(ehMarcaCarroExclusivo("")).toBe(false);
    expect(ehMarcaMotoExclusiva(undefined)).toBe(false);
  });

  it("selecionarMarcasExclusivas só devolve slugs curados com total > 0", () => {
    const indiceMarcas = {
      nome: ["Ferrari", "Ducati", "Honda"],
      slug: ["ferrari", "ducati", "honda"],
      total: [100, 50, 999],
    };
    const carros = selecionarMarcasExclusivas(
      indiceMarcas,
      MARCAS_CARROS_EXCLUSIVOS,
    );
    const motos = selecionarMarcasExclusivas(
      indiceMarcas,
      MARCAS_MOTOS_EXCLUSIVAS,
    );
    expect(carros.map((m: { slug: string }) => m.slug)).toEqual(["ferrari"]);
    expect(motos.map((m: { slug: string }) => m.slug)).toEqual(["ducati"]);
    expect(carros.some((m: { slug: string }) => m.slug === "ducati")).toBe(
      false,
    );
    expect(motos.some((m: { slug: string }) => m.slug === "ferrari")).toBe(
      false,
    );
  });

  it('topModelosDaMarca e topModelosNacionais omitem "Sem modelo informado"', () => {
    const indice = {
      marcas: {
        nome: ["Ferrari", "Fiat"],
        slug: ["ferrari", "fiat"],
        total: [100, 200],
      },
      modelos: {
        marca: [0, 0, 1],
        nome: [NOME_SEM_MODELO_INFORMADO, "458", "Uno"],
        slug: ["sem-modelo-informado", "458", "uno"],
        total: [80, 20, 200],
      },
    };
    const top = topModelosDaMarca(indice, 0, 5);
    expect(top.map((m: { slug: string }) => m.slug)).toEqual(["458"]);
    expect(
      top.every((m: { nome: string }) => m.nome !== NOME_SEM_MODELO_INFORMADO),
    ).toBe(true);
    const nac = topModelosNacionais(indice, 10);
    expect(nac.map((m: { slug: string }) => m.slug)).toEqual(["uno", "458"]);
    expect(
      nac.some((m: { nome: string }) => m.nome === NOME_SEM_MODELO_INFORMADO),
    ).toBe(false);
  });

  it("topModelosCarrosExclusivos só carros exclusivos e sem genéricos", () => {
    const indice = {
      marcas: {
        nome: ["Ferrari", "Ducati", "Fiat", "Porsche"],
        slug: ["ferrari", "ducati", "fiat", "porsche"],
        total: [100, 500, 2000, 300],
      },
      modelos: {
        marca: [0, 0, 1, 2, 3, 3],
        nome: [
          NOME_SEM_MODELO_INFORMADO,
          "458",
          "Monster",
          "Uno",
          "Cayenne",
          "911",
        ],
        slug: [
          "sem-modelo-informado",
          "458",
          "monster",
          "uno",
          "cayenne",
          "911",
        ],
        total: [80, 20, 400, 2000, 150, 90],
      },
    };
    const top = topModelosCarrosExclusivos(indice, 10);
    expect(top.map((m: { slug: string }) => m.slug)).toEqual([
      "cayenne",
      "911",
      "458",
    ]);
    expect(
      top.every((m: { marcaSlug: string }) =>
        (MARCAS_CARROS_EXCLUSIVOS as readonly string[]).includes(m.marcaSlug),
      ),
    ).toBe(true);
    expect(
      top.some((m: { marcaSlug: string }) =>
        (MARCAS_MOTOS_EXCLUSIVAS as readonly string[]).includes(m.marcaSlug),
      ),
    ).toBe(false);
    expect(
      top.some((m: { nome: string }) => m.nome === NOME_SEM_MODELO_INFORMADO),
    ).toBe(false);
    expect(top.every((m: { slug: string }) => m.slug !== "")).toBe(true);
  });

  it("topModelosMotosExclusivas só motos exclusivas e sem genéricos", () => {
    const indice = {
      marcas: {
        nome: ["Ferrari", "Ducati", "Fiat", "Harley-Davidson", "Triumph"],
        slug: ["ferrari", "ducati", "fiat", "harley-davidson", "triumph"],
        total: [100, 500, 2000, 800, 900],
      },
      modelos: {
        marca: [0, 1, 1, 2, 3, 4, 4],
        nome: [
          "458",
          NOME_SEM_MODELO_INFORMADO,
          "Monster",
          "Uno",
          "XL883N",
          "Tiger",
          "Scrambler",
        ],
        slug: [
          "458",
          "sem-modelo-informado",
          "monster",
          "uno",
          "xl883n",
          "tiger",
          "scrambler",
        ],
        total: [20, 300, 200, 2000, 150, 400, 90],
      },
    };
    const top = topModelosMotosExclusivas(indice, 10);
    expect(top.map((m: { slug: string }) => m.slug)).toEqual([
      "tiger",
      "monster",
      "xl883n",
      "scrambler",
    ]);
    expect(
      top.every((m: { marcaSlug: string }) =>
        (MARCAS_MOTOS_EXCLUSIVAS as readonly string[]).includes(m.marcaSlug),
      ),
    ).toBe(true);
    expect(
      top.some((m: { marcaSlug: string }) =>
        (MARCAS_CARROS_EXCLUSIVOS as readonly string[]).includes(m.marcaSlug),
      ),
    ).toBe(false);
    expect(
      top.some((m: { nome: string }) => m.nome === NOME_SEM_MODELO_INFORMADO),
    ).toBe(false);
    expect(top.every((m: { slug: string }) => m.slug !== "")).toBe(true);
  });

  it("selecionarModelos une top nacional com icônicas e exclui genéricos", () => {
    const indice = {
      marcas: {
        nome: ["Fiat", "Ferrari", "Honda"],
        slug: ["fiat", "ferrari", "honda"],
        total: [1000, 50, 5000],
      },
      modelos: {
        marca: [0, 0, 1, 1, 2, 2],
        nome: ["Uno", NOME_SEM_MODELO_INFORMADO, "458", "488", "CG", "Biz"],
        slug: ["uno", "sem-modelo-informado", "458", "488", "cg", "biz"],
        total: [900, 100, 20, 10, 4000, 3000],
      },
    };
    const sel = selecionarModelos(indice, {
      topN: 2,
      iconicas: ["ferrari"],
      topPorIconica: 1,
      topPorLuxo: 2,
      luxo: ["ferrari"],
    });
    const slugs = sel.map((m: { slug: string }) => m.slug);
    expect(slugs).toContain("cg");
    expect(slugs).toContain("biz");
    expect(slugs).toContain("458");
    expect(slugs).toContain("488");
    expect(slugs).not.toContain("sem-modelo-informado");
    expect(slugs).not.toContain("uno"); // fora do top 2 nacional
  });

  it("porMil / formatarPorMil e topEstadosDoModelo", () => {
    expect(porMil(1000, 2000)).toBeCloseTo(500, 5);
    expect(porMil(10, 0)).toBeNull();
    expect(formatarPorMil(500)).toBe("500");
    expect(formatarPorMil(null)).toBeNull();
    const top = topEstadosDoModelo(
      new Map([
        ["SP", 100],
        ["RJ", 50],
        ["AC", 0],
      ]),
      { nomesUf: { SP: "São Paulo", RJ: "Rio de Janeiro" }, limite: 2 },
    );
    expect(top).toEqual([
      { uf: "SP", nome: "São Paulo", total: 100 },
      { uf: "RJ", nome: "Rio de Janeiro", total: 50 },
    ]);
  });
});

describe("Modelo × Estado (helpers)", () => {
  it("catálogo icônico cobre buscas naturais sem Sem modelo informado", () => {
    expect(MODELOS_ICONICOS_ESTADO).toContain("porsche/911");
    expect(MODELOS_ICONICOS_ESTADO).toContain("ferrari/488");
    expect(MODELOS_ICONICOS_ESTADO).toContain("fiat/strada");
    expect(MODELOS_ICONICOS_ESTADO).toContain("honda/cg");
    expect(MODELOS_ICONICOS_ESTADO).toContain("ducati/monster");
    expect(
      MODELOS_ICONICOS_ESTADO.every(
        (k) => !k.includes(SLUG_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    expect(TOP_MODELOS_ESTADO_VOLUME).toBeGreaterThanOrEqual(20);
    expect(TOP_MODELOS_ESTADO_POR_LUXO).toBeGreaterThanOrEqual(1);
    expect(TOP_ESTADOS_POR_MODELO).toBeGreaterThanOrEqual(2);
    expect(TOP_ESTADOS_POR_MODELO_LUXO).toBeGreaterThanOrEqual(4);
    expect(TOP_ESTADOS_POR_MODELO_ICONICO).toBeGreaterThanOrEqual(4);
  });

  it("selecionarModelosParaEstado une icônicos + luxo + volume e omite genéricos", () => {
    const modelosSel = [
      {
        id: 1,
        nome: "CG",
        slug: "cg",
        total: 1000,
        marcaId: 0,
        marcaSlug: "honda",
        marcaNome: "Honda",
        marcaTotal: 2000,
      },
      {
        id: 2,
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: "sem-modelo-informado",
        total: 9999,
        marcaId: 0,
        marcaSlug: "honda",
        marcaNome: "Honda",
        marcaTotal: 2000,
      },
      {
        id: 3,
        nome: "911",
        slug: "911",
        total: 80,
        marcaId: 1,
        marcaSlug: "porsche",
        marcaNome: "Porsche",
        marcaTotal: 200,
      },
      {
        id: 4,
        nome: "488",
        slug: "488",
        total: 40,
        marcaId: 2,
        marcaSlug: "ferrari",
        marcaNome: "Ferrari",
        marcaTotal: 100,
      },
      {
        id: 5,
        nome: "Gol",
        slug: "gol",
        total: 900,
        marcaId: 3,
        marcaSlug: "volkswagen",
        marcaNome: "Volkswagen",
        marcaTotal: 1500,
      },
      {
        id: 6,
        nome: "Cayenne",
        slug: "cayenne",
        total: 120,
        marcaId: 1,
        marcaSlug: "porsche",
        marcaNome: "Porsche",
        marcaTotal: 200,
      },
    ];
    const sel = selecionarModelosParaEstado(modelosSel, {
      topVolume: 2,
      topPorLuxo: 1,
    });
    const chaves = sel.map((m) => `${m.marcaSlug}/${m.slug}`);
    expect(chaves).toContain("honda/cg");
    expect(chaves).toContain("porsche/911");
    expect(chaves).toContain("ferrari/488");
    expect(chaves).toContain("volkswagen/gol");
    expect(chaves).toContain("porsche/cayenne"); // top luxo por marca
    expect(chaves).not.toContain("honda/sem-modelo-informado");
    expect(
      sel.every(
        (m) => !eModeloSemInformacao(m) && m.slug !== "sem-modelo-informado",
      ),
    ).toBe(true);
  });

  it("selecionarParesModeloEstado só emite UFs com qtd > 0", () => {
    const modelos = [
      {
        id: 1,
        nome: "CG",
        slug: "cg",
        total: 100,
        marcaId: 0,
        marcaSlug: "honda",
        marcaNome: "Honda",
        marcaTotal: 200,
      },
      {
        id: 2,
        nome: "911",
        slug: "911",
        total: 50,
        marcaId: 1,
        marcaSlug: "porsche",
        marcaNome: "Porsche",
        marcaTotal: 80,
      },
    ];
    const qtd = new Map([
      [
        1,
        new Map([
          ["SP", 40],
          ["BA", 30],
          ["MG", 20],
          ["AC", 0],
        ]),
      ],
      [
        2,
        new Map([
          ["SP", 25],
          ["RJ", 10],
        ]),
      ],
    ]);
    const pares = selecionarParesModeloEstado(modelos, qtd, {
      nomesUf: {
        SP: "São Paulo",
        BA: "Bahia",
        MG: "Minas Gerais",
        RJ: "Rio de Janeiro",
      },
      topPorModelo: 2,
      topPorLuxo: 5,
      topPorIconico: 4,
      iconicos: ["honda/cg", "porsche/911"],
    });
    expect(pares.every((p) => p.total > 0)).toBe(true);
    expect(pares.some((p) => p.uf === "AC")).toBe(false);
    expect(
      pares.filter((p) => p.modelo.slug === "cg").map((p) => p.uf),
    ).toEqual(["SP", "BA", "MG"]); // icônico volume → top 4, AC=0 omitido
    expect(
      pares.filter((p) => p.modelo.slug === "911").map((p) => p.uf),
    ).toEqual(["SP", "RJ"]);
  });

  it("topCidadesDoModeloNaUf filtra UF e ordena por quantidade", () => {
    const porPos = new Map([
      [0, { qtd: 10, modelos: new Map([[7, 10]]) }],
      [1, { qtd: 3, modelos: new Map([[7, 3]]) }],
      [2, { qtd: 8, modelos: new Map([[7, 8]]) }],
      [3, { qtd: 5, modelos: new Map([[9, 5]]) }],
    ]);
    const top = topCidadesDoModeloNaUf(porPos, 7, "SP", {
      geoCodigos: ["3550308", "3304557", "3509502", "3550308"],
      municipios: {
        "3550308": { nome: "São Paulo", uf: "SP" },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ" },
        "3509502": { nome: "Campinas", uf: "SP" },
      },
      limite: 5,
    });
    expect(top.map((c) => c.nome)).toEqual(["São Paulo", "Campinas"]);
    expect(top[0]!.qtd).toBe(10);
    expect(top.every((c) => c.uf === "SP")).toBe(true);
  });

  it("títulos e hash de pesquisa Modelo × Estado", () => {
    expect(
      montarH1ModeloEstado("Porsche", "911", "porsche", "São Paulo", "SP"),
    ).toBe("Quantas Porsche 911 existem em São Paulo (SP)?");
    expect(
      montarTituloModeloEstado("Porsche", "911", "porsche", "São Paulo", "SP"),
    ).toBe("Quantas Porsche 911 existem em São Paulo (SP)? — Quantos Carros");
    expect(
      montarH1ModeloEstado("Fiat", "Strada", "fiat", "Minas Gerais", "MG"),
    ).toBe("Quantos Fiat Strada tem em Minas Gerais (MG)?");
    expect(montarH1ModeloEstado("Honda", "CG", "honda", "Bahia", "BA")).toBe(
      "Quantos Honda CG tem em Bahia (BA)?",
    );
    expect(
      montarH1ModeloEstado("Ducati", "Monster", "ducati", "São Paulo", "SP"),
    ).toBe("Quantas Ducati Monster tem em São Paulo (SP)?");
    expect(hashPesquisaModeloEstado("porsche", "SP")).toBe(
      "#/pesquisa?local=uf:sp&marca=porsche",
    );
    expect(hashPesquisaModeloEstado("ferrari", "rj")).toBe(
      "#/pesquisa?local=uf:rj&marca=ferrari",
    );
    expect(hashPesquisaModeloEstado("fiat", "")).toBe("#/marca/fiat");
  });

  it("monta página Modelo × Estado com profundidade 4, JSON-LD e QUANTIDADE à direita", () => {
    const html = montarHtmlPagina({
      profundidade: 4,
      titulo: montarTituloModeloEstado(
        "Porsche",
        "911",
        "porsche",
        "São Paulo",
        "SP",
      ),
      descricao: "Há 4.291 unidades do Porsche 911 em São Paulo.",
      canonical: `${URL_BASE}/modelo/porsche/911/sp/`,
      h1: montarH1ModeloEstado("Porsche", "911", "porsche", "São Paulo", "SP"),
      lead: "Frota oficial.",
      total: 4291,
      competenciaRotulo: "novembro de 2025",
      fonteNome: "SENATRAN",
      fonteUrl: "https://example.test",
      ctas: [
        {
          href: "../../../../#/modelo/porsche/911",
          rotulo: "Abrir painel do Porsche 911 →",
        },
        {
          href: `../../../../${hashPesquisaModeloEstado("porsche", "SP")}`,
          rotulo: "Pesquisar Porsche em São Paulo →",
        },
      ],
      destaquesTitulo: "Cidades com mais Porsche 911 em São Paulo",
      destaques: [{ rotulo: "São Paulo", total: 2000 }],
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Porsche", url: `${URL_BASE}/marca/porsche/` },
        { nome: "911", url: `${URL_BASE}/modelo/porsche/911/` },
        { nome: "São Paulo", url: `${URL_BASE}/modelo/porsche/911/sp/` },
      ],
      faq: [
        {
          pergunta: "Quantas Porsche 911 existem em São Paulo?",
          resposta: "Há 4.291 unidades.",
        },
      ],
      datasetNome: "Frota Porsche 911 em SP",
      datasetDescricao: "Há 4.291 unidades.",
      temporalCoverage: "2025-11",
      links: [
        { href: "../", rotulo: "Porsche 911 no Brasil" },
        { href: "../../../../brasil/", rotulo: "Brasil" },
      ],
    });
    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/modelo/porsche/911/sp/"',
    );
    expect(html).toContain('property="og:title"');
    expect(html).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(html).toContain(".destaques th:last-child{text-align:right}");
    expect(html).toContain("<th>Quantidade</th>");
    expect(html).toContain('href="../../../../#/modelo/porsche/911"');
    expect(html).toContain(
      'href="../../../../#/pesquisa?local=uf:sp&amp;marca=porsche"',
    );
    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const ld = JSON.parse(m![1]!);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
    ).toBe(true);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
    ).toBe(true);
    const { ultimo } = lerBreadcrumbList(html);
    expect(ultimo.item).toBe(`${URL_BASE}/modelo/porsche/911/sp/`);
  });
});

describe("Modelo × Cidade (helpers)", () => {
  it("catálogo icônico cobre buscas naturais sem Sem modelo informado", () => {
    expect(MODELOS_ICONICOS_CIDADE).toContain("porsche/911");
    expect(MODELOS_ICONICOS_CIDADE).toContain("ferrari/488");
    expect(MODELOS_ICONICOS_CIDADE).toContain("fiat/strada");
    expect(MODELOS_ICONICOS_CIDADE).toContain("honda/cg");
    expect(MODELOS_ICONICOS_CIDADE).toEqual([...MODELOS_ICONICOS_ESTADO]);
    expect(
      MODELOS_ICONICOS_CIDADE.every(
        (k) => !k.includes(SLUG_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    expect(TOP_MODELOS_CIDADE_VOLUME).toBeGreaterThanOrEqual(20);
    expect(TOP_MODELOS_CIDADE_POR_LUXO).toBeGreaterThanOrEqual(1);
    expect(TOP_CIDADES_POR_MODELO).toBeGreaterThanOrEqual(2);
    expect(TOP_CIDADES_POR_MODELO_LUXO).toBeGreaterThanOrEqual(4);
    expect(TOP_CIDADES_POR_MODELO_ICONICO).toBeGreaterThanOrEqual(4);
  });

  it("selecionarModelosParaCidade omite Sem modelo informado", () => {
    const modelosSel = [
      {
        id: 1,
        nome: "911",
        slug: "911",
        total: 80,
        marcaId: 1,
        marcaSlug: "porsche",
        marcaNome: "Porsche",
        marcaTotal: 200,
      },
      {
        id: 2,
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: "sem-modelo-informado",
        total: 9999,
        marcaId: 1,
        marcaSlug: "porsche",
        marcaNome: "Porsche",
        marcaTotal: 200,
      },
      {
        id: 3,
        nome: "Strada",
        slug: "strada",
        total: 500,
        marcaId: 2,
        marcaSlug: "fiat",
        marcaNome: "Fiat",
        marcaTotal: 1000,
      },
    ];
    const sel = selecionarModelosParaCidade(modelosSel, {
      topVolume: 5,
      topPorLuxo: 2,
    });
    expect(sel.map((m) => `${m.marcaSlug}/${m.slug}`)).toContain("porsche/911");
    expect(sel.map((m) => `${m.marcaSlug}/${m.slug}`)).toContain("fiat/strada");
    expect(
      sel.every(
        (m) => !eModeloSemInformacao(m) && m.slug !== "sem-modelo-informado",
      ),
    ).toBe(true);
  });

  it("topCidadesDoModelo ordena por quantidade e selecionarParesModeloCidade evita UF", () => {
    const porPos = new Map([
      [0, { qtd: 10, modelos: new Map([[7, 10]]) }],
      [1, { qtd: 3, modelos: new Map([[7, 3]]) }],
      [2, { qtd: 8, modelos: new Map([[7, 8]]) }],
    ]);
    const top = topCidadesDoModelo(porPos, 7, {
      geoCodigos: ["3550308", "3304557", "4106902"],
      municipios: {
        "3550308": { nome: "São Paulo", uf: "SP" },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ" },
        "4106902": { nome: "Curitiba", uf: "PR" },
      },
      limite: 5,
    });
    expect(top.map((c) => c.nome)).toEqual([
      "São Paulo",
      "Curitiba",
      "Rio de Janeiro",
    ]);

    const modelos = [
      {
        id: 7,
        nome: "911",
        slug: "911",
        total: 50,
        marcaId: 1,
        marcaSlug: "porsche",
        marcaNome: "Porsche",
        marcaTotal: 80,
      },
    ];
    const slugPorCodigo = new Map([
      ["3550308", "sao-paulo"],
      ["3304557", "sp"], // colisão proposital com UF — deve ser ignorada
      ["4106902", "curitiba"],
    ]);
    const pares = selecionarParesModeloCidade(
      modelos,
      new Map([["porsche", porPos]]),
      {
        geoCodigos: ["3550308", "3304557", "4106902"],
        municipios: {
          "3550308": { nome: "São Paulo", uf: "SP" },
          "3304557": { nome: "Rio de Janeiro", uf: "RJ" },
          "4106902": { nome: "Curitiba", uf: "PR" },
        },
        slugPorCodigo,
        topPorModelo: 5,
        topPorLuxo: 5,
        topPorIconico: 5,
        iconicos: ["porsche/911"],
      },
    );
    expect(pares.every((p) => p.total > 0)).toBe(true);
    expect(pares.every((p) => !ehSlugUf(p.slug))).toBe(true);
    expect(pares.map((p) => p.slug)).toEqual(["sao-paulo", "curitiba"]);
    expect(pares.some((p) => p.slug === "sp")).toBe(false);
  });

  it("títulos e hash de pesquisa Modelo × Cidade", () => {
    expect(
      montarH1ModeloCidade("Porsche", "911", "porsche", "São Paulo", "SP"),
    ).toBe("Quantas Porsche 911 existem em São Paulo (SP)?");
    expect(
      montarTituloModeloCidade("Porsche", "911", "porsche", "São Paulo", "SP"),
    ).toBe("Quantas Porsche 911 existem em São Paulo (SP)? — Quantos Carros");
    expect(
      montarH1ModeloCidade("Ferrari", "488", "ferrari", "Curitiba", "PR"),
    ).toBe("Quantas Ferrari 488 existem em Curitiba (PR)?");
    expect(
      montarH1ModeloCidade("Fiat", "Strada", "fiat", "Belo Horizonte", "MG"),
    ).toBe("Quantos Fiat Strada tem em Belo Horizonte (MG)?");
    expect(
      montarH1ModeloCidade("Honda", "CG", "honda", "Rio de Janeiro", "RJ"),
    ).toBe("Quantos Honda CG tem em Rio de Janeiro (RJ)?");
    expect(hashPesquisaModeloCidade("porsche", "3550308")).toBe(
      "#/pesquisa?local=municipio:3550308&marca=porsche",
    );
    expect(hashPesquisaModeloCidade("ferrari", "4106902")).toBe(
      "#/pesquisa?local=municipio:4106902&marca=ferrari",
    );
    expect(hashPesquisaModeloCidade("fiat", "")).toBe("#/marca/fiat");
  });

  it("monta página Modelo × Cidade com profundidade 4, JSON-LD e QUANTIDADE à direita", () => {
    const html = montarHtmlPagina({
      profundidade: 4,
      titulo: montarTituloModeloCidade(
        "Porsche",
        "911",
        "porsche",
        "São Paulo",
        "SP",
      ),
      descricao: "Há 2.100 unidades do Porsche 911 em São Paulo.",
      canonical: `${URL_BASE}/modelo/porsche/911/sao-paulo/`,
      h1: montarH1ModeloCidade("Porsche", "911", "porsche", "São Paulo", "SP"),
      lead: "Frota oficial.",
      total: 2100,
      competenciaRotulo: "novembro de 2025",
      fonteNome: "SENATRAN",
      fonteUrl: "https://example.test",
      ctas: [
        {
          href: "../../../../#/municipio/3550308/modelos",
          rotulo: "Abrir painel de São Paulo →",
        },
        {
          href: "../../../../#/modelo/porsche/911",
          rotulo: "Abrir painel do Porsche 911 →",
        },
        {
          href: `../../../../${hashPesquisaModeloCidade("porsche", "3550308")}`,
          rotulo: "Pesquisar Porsche em São Paulo →",
        },
      ],
      destaquesTitulo: "Contexto do Porsche 911",
      destaques: [{ rotulo: "Porsche em São Paulo", total: 5000 }],
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Porsche", url: `${URL_BASE}/marca/porsche/` },
        { nome: "911", url: `${URL_BASE}/modelo/porsche/911/` },
        {
          nome: "São Paulo",
          url: `${URL_BASE}/modelo/porsche/911/sao-paulo/`,
        },
      ],
      faq: [
        {
          pergunta: "Quantas Porsche 911 existem em São Paulo?",
          resposta: "Há 2.100 unidades.",
        },
      ],
      datasetNome: "Frota Porsche 911 em São Paulo",
      datasetDescricao: "Há 2.100 unidades.",
      temporalCoverage: "2025-11",
      links: [
        { href: "../", rotulo: "Porsche 911 no Brasil" },
        { href: "../../../../brasil/", rotulo: "Brasil" },
      ],
    });
    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/modelo/porsche/911/sao-paulo/"',
    );
    expect(html).toContain('property="og:title"');
    expect(html).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(html).toContain(".destaques th:last-child{text-align:right}");
    expect(html).toContain("<th>Quantidade</th>");
    expect(html).toContain('href="../../../../#/municipio/3550308/modelos"');
    expect(html).toContain('href="../../../../#/modelo/porsche/911"');
    expect(html).toContain(
      'href="../../../../#/pesquisa?local=municipio:3550308&amp;marca=porsche"',
    );
    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const ld = JSON.parse(m![1]!);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
    ).toBe(true);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
    ).toBe(true);
    const { ultimo } = lerBreadcrumbList(html);
    expect(ultimo.item).toBe(`${URL_BASE}/modelo/porsche/911/sao-paulo/`);
  });
});

describe("constantes SEO / links alta intenção", () => {
  it("REGIOES cobre as 5 regiões IBGE sem UF duplicada", () => {
    expect(REGIOES).toHaveLength(5);
    expect(REGIOES.map((r) => r.slug).sort()).toEqual([
      "centro-oeste",
      "nordeste",
      "norte",
      "sudeste",
      "sul",
    ]);
    const ufs = REGIOES.flatMap((r) => [...r.ufs]);
    expect(new Set(ufs).size).toBe(ufs.length);
    expect(ufs).toHaveLength(27);
  });

  it("linksPaginasSeoAltaIntencao respeita profundidade", () => {
    expect(linksPaginasSeoAltaIntencao(1)[0]!.href).toBe(
      "../exclusivos/carros/",
    );
    expect(linksPaginasSeoAltaIntencao(2)[2]!.href).toBe("../../rankings/");
    expect(linksPaginasSeoAltaIntencao(3)[3]!.href).toBe("../../../comparar/");
    expect(linksPaginasSeoAltaIntencao(4)[0]!.href).toBe(
      "../../../../exclusivos/carros/",
    );
  });

  it("linksDiretoriosSeoTopoFunil aponta para marcas, modelos e pesquisa", () => {
    expect(linksDiretoriosSeoTopoFunil(1)).toEqual([
      { href: "../marcas/", rotulo: "Diretório de marcas" },
      { href: "../modelos/", rotulo: "Diretório de modelos" },
      { href: "../pesquisa/", rotulo: "Pesquisar frota" },
    ]);
    expect(linksDiretoriosSeoTopoFunil(2)[1]!.href).toBe("../../modelos/");
  });

  it("TOP_CIDADES cobre 1000 municípios no build padrão", () => {
    expect(TOP_CIDADES).toBe(1000);
  });

  it("TOP_CIDADES_EXCLUSIVOS limita páginas por município a 50", () => {
    expect(TOP_CIDADES_EXCLUSIVOS).toBe(50);
  });

  it("TOP_CIDADES_POR_MARCA amplia cobertura Marca × Cidade", () => {
    expect(TOP_CIDADES_POR_MARCA).toBe(25);
    expect(TOP_CIDADES_POR_MARCA).toBeGreaterThan(20);
  });

  it("linksMarcaCidadeDeExclusivos só usa marcas do catálogo e slugs reais", () => {
    const topPorSlug = new Map([
      [
        "ferrari",
        [
          {
            codigo: "3550308",
            nome: "São Paulo",
            uf: "SP",
            qtd: 478,
          },
          { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ", qtd: 0 },
        ],
      ],
      ["ducati", [{ codigo: "3550308", nome: "São Paulo", uf: "SP", qtd: 12 }]],
    ]);
    const slugPorCodigo = new Map([
      ["3550308", "sao-paulo"],
      ["3304557", "rio-de-janeiro"],
    ]);
    const carros = linksMarcaCidadeDeExclusivos({
      marcas: [{ slug: "ferrari", nome: "Ferrari" }],
      topPorSlug,
      slugPorCodigo,
    });
    expect(carros).toEqual([
      {
        href: "../../marca/ferrari/sao-paulo/",
        rotulo: "Ferrari em São Paulo (SP)",
      },
    ]);
    expect(carros.some((l) => l.href.includes("/ducati/"))).toBe(false);

    const motos = linksMarcaCidadeDeExclusivos({
      marcas: [{ slug: "ducati", nome: "Ducati" }],
      topPorSlug,
      slugPorCodigo,
    });
    expect(motos).toEqual([
      {
        href: "../../marca/ducati/sao-paulo/",
        rotulo: "Ducati em São Paulo (SP)",
      },
    ]);
    expect(motos.some((l) => l.href.includes("/ferrari/"))).toBe(false);
  });
});

describe("atribuirSlugsCidades", () => {
  it("desambigua nomes repetidos com sufixo UF", () => {
    const slugs = atribuirSlugsCidades([
      { codigo: "1", nome: "Bom Jesus", uf: "PI", total: 100 },
      { codigo: "2", nome: "Bom Jesus", uf: "RN", total: 50 },
      { codigo: "3", nome: "Bom Jesus", uf: "PB", total: 200 },
    ]);
    const porCod = Object.fromEntries(
      slugs.map((c: { codigo: string; slug: string }) => [c.codigo, c.slug]),
    );
    expect(porCod["3"]).toBe("bom-jesus");
    expect(porCod["1"]).toBe("bom-jesus-pi");
    expect(porCod["2"]).toBe("bom-jesus-rn");
  });
});

describe("selecionarCidades / selecionarMarcas", () => {
  it("inclui capitais mesmo fora do top N", () => {
    const municipios = {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
      "1200401": { nome: "Rio Branco", uf: "AC", populacao: 1 },
      "9999999": { nome: "Gigante", uf: "SP", populacao: 1 },
    };
    const frotaPorCodigo = new Map([
      ["3550308", 100],
      ["1200401", 10],
      ["9999999", 1_000_000],
    ]);
    const sel = selecionarCidades({
      municipios,
      frotaPorCodigo,
      topN: 1,
    });
    const codigos = new Set(sel.map((c: { codigo: string }) => c.codigo));
    expect(codigos.has("9999999")).toBe(true);
    expect(codigos.has("3550308")).toBe(true);
    expect(codigos.has("1200401")).toBe(true);
  });

  it("inclui codigosExtra além do top N e capitais", () => {
    const municipios = {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
      "4305439": { nome: "Chuí", uf: "RS", populacao: 6409 },
      "9999999": { nome: "Gigante", uf: "SP", populacao: 1 },
    };
    const frotaPorCodigo = new Map([
      ["3550308", 100],
      ["4305439", 50],
      ["9999999", 1_000_000],
    ]);
    const sel = selecionarCidades({
      municipios,
      frotaPorCodigo,
      topN: 1,
      codigosExtra: ["4305439"],
    });
    const codigos = new Set(sel.map((c: { codigo: string }) => c.codigo));
    expect(codigos.has("9999999")).toBe(true);
    expect(codigos.has("4305439")).toBe(true);
  });

  it("une top N com marcas icônicas presentes", () => {
    const indiceMarcas = {
      nome: ["Honda", "Mini", "Ferrari"],
      slug: ["honda", "mini", "ferrari"],
      grupo: [0, 0, 0],
      total: [1000, 5, 20],
      arquivo: [-1, -1, -1],
    };
    const sel = selecionarMarcas(indiceMarcas, {
      topN: 1,
      iconicas: ["ferrari", "porsche"],
    });
    const slugs = sel.map((m: { slug: string }) => m.slug);
    expect(slugs).toContain("honda");
    expect(slugs).toContain("ferrari");
    expect(slugs).not.toContain("porsche");
    expect(slugs).not.toContain("mini");
  });
});

describe("rankings específicos (helpers)", () => {
  const colunas = [
    "TOTAL",
    "AUTOMOVEL",
    "MOTOCICLETA",
    "CAMINHAO",
    "CAMINHONETE",
    "ONIBUS",
  ];
  const municipios = {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
    "4305439": { nome: "Chuí", uf: "RS", populacao: 6_409 },
    "1100015": { nome: "Alta Floresta D'Oeste", uf: "RO", populacao: 500 },
  };
  const frotaMunicipios = {
    "3550308": [1000, 800, 150, 40, 300, 120],
    "3304557": [500, 400, 200, 80, 90, 50],
    "4305439": [100, 90, 5, 0, 0, 0],
    "1100015": [20, 15, 3, 12, 8, 2],
  };

  it("listarMunicipiosComFrota e tops por autos/motos/caminhões/caminhonetes/ônibus/por habitante", () => {
    const lista = listarMunicipiosComFrota({
      municipios,
      frotaMunicipios,
      colunas,
    });
    expect(lista).toHaveLength(4);
    const autos = topMunicipiosPorAutomoveis(lista, 2);
    expect(autos.map((c) => c.codigo)).toEqual(["3550308", "3304557"]);
    const motos = topMunicipiosPorMotocicletas(lista, 2);
    expect(motos[0]!.codigo).toBe("3304557");
    const caminhoes = topMunicipiosPorCaminhoes(lista, 2);
    expect(caminhoes.map((c) => c.codigo)).toEqual(["3304557", "3550308"]);
    expect(caminhoes[0]!.caminhoes).toBe(80);
    expect(caminhoes.map((c) => c.codigo)).not.toContain("4305439");
    const caminhonetes = topMunicipiosPorCaminhonetes(lista, 2);
    expect(caminhonetes.map((c) => c.codigo)).toEqual(["3550308", "3304557"]);
    expect(caminhonetes[0]!.caminhonetes).toBe(300);
    expect(caminhonetes.map((c) => c.codigo)).not.toContain("4305439");
    const onibus = topMunicipiosPorOnibus(lista, 2);
    expect(onibus.map((c) => c.codigo)).toEqual(["3550308", "3304557"]);
    expect(onibus[0]!.onibus).toBe(120);
    expect(onibus.map((c) => c.codigo)).not.toContain("4305439");
    const porHab = topMunicipiosPorAutomoveisPorHabitante(
      lista,
      10,
      POP_MINIMA_RANKING_POR_MIL,
    );
    expect(porHab.every((c) => c.populacao >= POP_MINIMA_RANKING_POR_MIL)).toBe(
      true,
    );
    expect(porHab.map((c) => c.codigo)).not.toContain("1100015");
    expect(porHab[0]!.codigo).toBe("4305439");
    expect(porHab[0]!.taxa).toBeCloseTo(porMil(90, 6409)!, 5);
    const motosPorHab = topMunicipiosPorMotocicletasPorHabitante(
      lista,
      10,
      POP_MINIMA_RANKING_POR_MIL,
    );
    expect(
      motosPorHab.every((c) => c.populacao >= POP_MINIMA_RANKING_POR_MIL),
    ).toBe(true);
    expect(motosPorHab.map((c) => c.codigo)).not.toContain("1100015");
    expect(motosPorHab[0]!.codigo).toBe("4305439");
    expect(motosPorHab[0]!.taxa).toBeCloseTo(porMil(5, 6409)!, 5);
  });

  it("topEstadosPorAutomoveis ordena pelos autos do vetor", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 100],
          total: 200,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 80],
          total: 300,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorAutomoveis(porUf, 1);
    expect(top.map((e) => e.uf)).toEqual(["SP", "RJ"]);
    expect(top[0]!.automoveis).toBe(100);
  });

  it("topEstadosPorMaiorFrotaTotal ordena TOTAL decrescente (ranking padrão)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 700],
          total: 1000,
          populacao: 12_000_000,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 500],
          total: 800,
          populacao: 6_000_000,
        },
      ],
      [
        "MG",
        {
          uf: "MG",
          nome: "Alfa Empate",
          vetor: [0, 400],
          total: 800,
          populacao: 5_000_000,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0],
          total: 0,
          populacao: 900_000,
        },
      ],
    ]);
    const top = topEstadosPorMaiorFrotaTotal(porUf, 1);
    // Acre (total 0) fora; SP (1000) → empate 800: Alfa antes de Rio.
    expect(top.map((e) => e.uf)).toEqual(["SP", "MG", "RJ"]);
    expect(top).toHaveLength(3);
    expect(top[0]!.total).toBe(1000);
    expect(top[0]!.automoveis).toBe(700);
    expect(top[0]!.populacao).toBe(12_000_000);

    // Desempate estável: mesmo total → nome A–Z, depois UF.
    const empate = topEstadosPorMaiorFrotaTotal(
      new Map([
        [
          "ZZ",
          { uf: "ZZ", nome: "Beta", vetor: [0, 1], total: 5, populacao: 1 },
        ],
        [
          "AA",
          { uf: "AA", nome: "Alfa", vetor: [0, 1], total: 5, populacao: 1 },
        ],
        [
          "BB",
          { uf: "BB", nome: "Alfa", vetor: [0, 1], total: 5, populacao: 1 },
        ],
      ]),
      1,
    );
    expect(empate.map((e) => e.uf)).toEqual(["AA", "BB", "ZZ"]);
  });

  it("topEstadosPorMenorFrotaTotal ordena TOTAL crescente (ord=valor-asc)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 700],
          total: 1000,
          populacao: 12_000_000,
        },
      ],
      [
        "RR",
        {
          uf: "RR",
          nome: "Roraima",
          vetor: [0, 20],
          total: 50,
          populacao: 600_000,
        },
      ],
      [
        "AP",
        {
          uf: "AP",
          nome: "Amapá",
          vetor: [0, 15],
          total: 40,
          populacao: 800_000,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0],
          total: 0,
          populacao: 900_000,
        },
      ],
    ]);
    const top = topEstadosPorMenorFrotaTotal(porUf, 1);
    // Acre (total 0) fora; Amapá antes de Roraima; SP por último.
    expect(top.map((e) => e.uf)).toEqual(["AP", "RR", "SP"]);
    expect(top).toHaveLength(3);
    expect(top[0]!.total).toBe(40);
    expect(top[0]!.automoveis).toBe(15);
    expect(top[0]!.populacao).toBe(800_000);

    // Desempate estável: mesmo total → nome A–Z, depois UF.
    const empate = topEstadosPorMenorFrotaTotal(
      new Map([
        [
          "ZZ",
          { uf: "ZZ", nome: "Beta", vetor: [0, 1], total: 5, populacao: 1 },
        ],
        [
          "AA",
          { uf: "AA", nome: "Alfa", vetor: [0, 1], total: 5, populacao: 1 },
        ],
        [
          "BB",
          { uf: "BB", nome: "Alfa", vetor: [0, 1], total: 5, populacao: 1 },
        ],
      ]),
      1,
    );
    expect(empate.map((e) => e.uf)).toEqual(["AA", "BB", "ZZ"]);
  });

  it("topEstadosPorMotocicletas ordena pelas motos do vetor", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 50, 200],
          total: 300,
          populacao: 1,
        },
      ],
      [
        "MG",
        {
          uf: "MG",
          nome: "Minas Gerais",
          vetor: [0, 40, 250],
          total: 400,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 30, 0],
          total: 100,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorMotocicletas(porUf, 2);
    expect(top.map((e) => e.uf)).toEqual(["MG", "SP"]);
    expect(top[0]!.motocicletas).toBe(250);
    expect(top).toHaveLength(2);
  });

  it("topEstadosPorCaminhoes ordena pelos caminhões do vetor", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 50, 200, 120],
          total: 300,
          populacao: 1,
        },
      ],
      [
        "PR",
        {
          uf: "PR",
          nome: "Paraná",
          vetor: [0, 40, 100, 180],
          total: 400,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 30, 80, 0],
          total: 100,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorCaminhoes(porUf, 3);
    expect(top.map((e) => e.uf)).toEqual(["PR", "SP"]);
    expect(top[0]!.caminhoes).toBe(180);
    expect(top).toHaveLength(2);
  });

  it("topEstadosPorCaminhonetes ordena pelas caminhonetes do vetor", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 50, 200, 120, 500],
          total: 300,
          populacao: 1,
        },
      ],
      [
        "MG",
        {
          uf: "MG",
          nome: "Minas Gerais",
          vetor: [0, 40, 100, 80, 700],
          total: 400,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 30, 80, 0, 0],
          total: 100,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorCaminhonetes(porUf, 4);
    expect(top.map((e) => e.uf)).toEqual(["MG", "SP"]);
    expect(top[0]!.caminhonetes).toBe(700);
    expect(top).toHaveLength(2);
  });

  it("topEstadosPorOnibus ordena pelos ônibus do vetor", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 50, 200, 120, 500, 90],
          total: 300,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 40, 100, 80, 200, 150],
          total: 400,
          populacao: 1,
        },
      ],
      [
        "MG",
        {
          uf: "MG",
          nome: "Minas Gerais",
          vetor: [0, 30, 80, 0, 0, 0],
          total: 100,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorOnibus(porUf, 5);
    expect(top.map((e) => e.uf)).toEqual(["RJ", "SP"]);
    expect(top[0]!.onibus).toBe(150);
    expect(top).toHaveLength(2);
  });

  it("rotuloEletricosHibridos singulariza quando n === 1", () => {
    expect(rotuloEletricosHibridos(1)).toBe("elétrico ou híbrido");
    expect(rotuloEletricosHibridos(0)).toBe("elétricos e híbridos");
    expect(rotuloEletricosHibridos(2)).toBe("elétricos e híbridos");
    expect(rotuloEletricosHibridos(42)).toBe("elétricos e híbridos");
  });

  it("topEstadosPorCrescimentoFrota usa crescimentoSerie e ordena por % desc", () => {
    expect(crescimentoSerieSeo([100, 150])).toBeCloseTo(50);
    expect(crescimentoSerieSeo([null, 100, 200])).toBeCloseTo(100);
    expect(crescimentoSerieSeo([0, 10])).toBeNull();
    expect(formatarCrescimentoPct(124.83)).toBe("+124,83%");
    expect(formatarCrescimentoPct(-3.2)).toBe("−3,20%");
    expect(formatarCrescimentoPct(0)).toBe("0,0%");
    const meses = ["2013-12", "2020-12", "2026-10"];
    const series = {
      PA: { TOTAL: [100, 150, 225] }, // +125%
      SP: { TOTAL: [1000, 1100, 1200] }, // +20%
      RJ: { TOTAL: [500, 600, 700] }, // +40%
      BR: { TOTAL: [9999, 9999, 9999] }, // ignorado
      norte: { TOTAL: [1, 2, 3] }, // ignorado
    };
    const top = topEstadosPorCrescimentoFrota(series, meses, {
      PA: "Pará",
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
    });
    expect(top.map((e) => e.uf)).toEqual(["PA", "RJ", "SP"]);
    expect(top[0]!.crescimentoPct).toBeCloseTo(125);
    expect(top[0]!.frotaInicial).toBe(100);
    expect(top[0]!.frotaAtual).toBe(225);
    expect(top[0]!.mesInicial).toBe("2013-12");
    expect(top[0]!.mesAtual).toBe("2026-10");
    expect(top[0]!.rotuloInicial).toBe("dezembro de 2013");
    expect(top).toHaveLength(3);
  });

  it("topMunicipiosPorCrescimentoFrota espelha crescimentoPorCodigo e ordena por % desc", () => {
    expect(decodificarDiferencasHistorico([100, 50, null, 25])).toEqual([
      100,
      150,
      null,
      175,
    ]);
    expect(crescimentoSerieMunicipal([100, 150, 200])).toBeCloseTo(100);
    expect(crescimentoSerieMunicipal([null, 100, 200])).toBeNull();
    expect(crescimentoSerieMunicipal([0, 10])).toBeNull();
    const meses = ["2013-12", "2020-12", "2026-10"];
    const historicoTipo = {
      meses,
      municipios: [1504752, 3550308, 5101837, 3304557],
      // deltas: primeiro = valor; demais = diferença. 5101837 começa null.
      v: [
        [14, 86, 4458], // 14 → 100 → 4558 = +32457,14%
        [1000, 100, 100], // 1000 → 1100 → 1200 = +20%
        [null, null, 50], // série sem base válida
        [500, 100, 200], // 500 → 600 → 800 = +60%
      ],
    };
    const top = topMunicipiosPorCrescimentoFrota(
      historicoTipo,
      meses,
      {
        "1504752": { nome: "Mojuí dos Campos", uf: "PA" },
        "3550308": { nome: "São Paulo", uf: "SP" },
        "5101837": { nome: "Boa Esperança do Norte", uf: "MT" },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ" },
      },
      50,
    );
    expect(top.map((c) => c.codigo)).toEqual(["1504752", "3304557", "3550308"]);
    expect(top[0]!.crescimentoPct).toBeCloseTo(((4558 - 14) / 14) * 100);
    expect(top[0]!.frotaInicial).toBe(14);
    expect(top[0]!.frotaAtual).toBe(4558);
    expect(top[0]!.mesInicial).toBe("2013-12");
    expect(top[0]!.mesAtual).toBe("2026-10");
    expect(top[0]!.rotuloInicial).toBe("dezembro de 2013");
    expect(top[0]!.nome).toBe("Mojuí dos Campos");
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorVeiculosEletricos soma SLUGS_ELETRICOS e ordena por % da frota", () => {
    expect(SLUGS_ELETRICOS_SEO).toEqual([
      "gasolina-eletrico",
      "eletrico-fonte-externa",
      "gasolina-alcool-eletrico",
      "hibrido-plug-in",
      "hibrido",
      "eletrico",
      "eletrico-fonte-interna",
      "etanol-eletrico",
      "hibrido-gas-natural-veicular",
    ]);
    // Índices alinhados aos slugs acima + extras (incl. diesel-eletrico fora do grupo).
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "gasolina-eletrico",
      "eletrico-fonte-externa",
      "gasolina-alcool-eletrico",
      "hibrido-plug-in",
      "hibrido",
      "eletrico",
      "eletrico-fonte-interna",
      "diesel-eletrico",
      "etanol-eletrico",
      "hibrido-gas-natural-veicular",
    ];
    const ufsDim = {
      SP: {
        // 450 elétricos em frota grande → % baixa; diesel-eletrico=999 fora
        combustivel: [
          1000, 2000, 3000, 10, 20, 30, 40, 50, 60, 70, 999, 80, 90,
        ],
      },
      DF: {
        // 90 elétricos em frota pequena → % alta (como eletricosPorUf)
        combustivel: [100, 100, 100, 10, 10, 10, 10, 10, 10, 10, 0, 10, 10],
      },
      RJ: {
        combustivel: [500, 600, 700, 5, 5, 5, 5, 5, 5, 5, 100, 5, 5],
      },
      MG: {
        combustivel: [100, 100, 100, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0],
      },
    };
    const top = topEstadosPorVeiculosEletricos(ufsDim, cats, {
      SP: "São Paulo",
      DF: "Distrito Federal",
      RJ: "Rio de Janeiro",
      MG: "Minas Gerais",
    });
    // Ordenação por % (não quantidade absoluta): DF > SP > RJ.
    expect(top.map((e) => e.uf)).toEqual(["DF", "SP", "RJ"]);
    expect(top[0]!.eletrificados).toBe(90);
    expect(top[0]!.eletrificados).toBeLessThan(top[1]!.eletrificados);
    expect(top[0]!.totalCombustivel).toBe(100 + 100 + 100 + 90);
    expect(top[0]!.participacaoPct).toBeCloseTo(
      (90 / top[0]!.totalCombustivel) * 100,
      10,
    );
    expect(top[1]!.eletrificados).toBe(450);
    expect(top[1]!.participacaoPct).toBeLessThan(top[0]!.participacaoPct);
    expect(top[2]!.eletrificados).toBe(45);
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorProporcaoDiesel usa só slug diesel e ordena por % da frota", () => {
    expect(SLUGS_DIESEL_SEO).toEqual(["diesel"]);
    // diesel no índice 2; misturas diesel-* presentes mas fora do numerador.
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "diesel-eletrico",
      "diesel-gas-natural-veicular",
      "diesel-gas-natural-combustivel",
      "eletrico",
    ];
    const ufsDim = {
      SP: {
        // 100 diesel em frota grande → % baixa; misturas 999+ fora
        combustivel: [1000, 2000, 100, 999, 50, 25, 10],
      },
      MT: {
        // 200 diesel em frota menor → % alta
        combustivel: [200, 200, 200, 0, 0, 0, 5],
      },
      RJ: {
        combustivel: [500, 500, 50, 100, 10, 5, 5],
      },
      MG: {
        // total combustível 0 → excluído
        combustivel: [0, 0, 0, 0, 0, 0, 0],
      },
    };
    const top = topEstadosPorProporcaoDiesel(ufsDim, cats, {
      SP: "São Paulo",
      MT: "Mato Grosso",
      RJ: "Rio de Janeiro",
      MG: "Minas Gerais",
    });
    expect(top.map((e) => e.uf)).toEqual(["MT", "RJ", "SP"]);
    expect(top[0]!.diesel).toBe(200);
    expect(top[0]!.totalCombustivel).toBe(200 + 200 + 200 + 5);
    expect(top[0]!.participacaoPct).toBeCloseTo(
      (200 / top[0]!.totalCombustivel) * 100,
      10,
    );
    // Misturas não entram no numerador de SP.
    expect(top[2]!.diesel).toBe(100);
    expect(top[2]!.totalCombustivel).toBe(
      1000 + 2000 + 100 + 999 + 50 + 25 + 10,
    );
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorProporcaoFlex usa só slug alcool-gasolina e ordena por % da frota", () => {
    expect(SLUGS_FLEX_SEO).toEqual(["alcool-gasolina"]);
    // alcool-gasolina no índice 0; misturas flex-* presentes mas fora do numerador.
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "gasolina-alcool-gas-natural",
      "gasolina-alcool-eletrico",
      "alcool-gas-natural-veicular",
      "eletrico",
    ];
    const ufsDim = {
      SP: {
        // 100 flex em frota grande → % baixa; misturas 999+ fora
        combustivel: [100, 2000, 1000, 999, 50, 25, 10],
      },
      DF: {
        // 200 flex em frota menor → % alta
        combustivel: [200, 100, 50, 0, 0, 0, 5],
      },
      RJ: {
        combustivel: [50, 500, 500, 100, 10, 5, 5],
      },
      MG: {
        // total combustível 0 → excluído
        combustivel: [0, 0, 0, 0, 0, 0, 0],
      },
    };
    const top = topEstadosPorProporcaoFlex(ufsDim, cats, {
      SP: "São Paulo",
      DF: "Distrito Federal",
      RJ: "Rio de Janeiro",
      MG: "Minas Gerais",
    });
    expect(top.map((e) => e.uf)).toEqual(["DF", "RJ", "SP"]);
    expect(top[0]!.flex).toBe(200);
    expect(top[0]!.totalCombustivel).toBe(200 + 100 + 50 + 5);
    expect(top[0]!.participacaoPct).toBeCloseTo(
      (200 / top[0]!.totalCombustivel) * 100,
      10,
    );
    // Misturas não entram no numerador de SP.
    expect(top[2]!.flex).toBe(100);
    expect(top[2]!.totalCombustivel).toBe(
      100 + 2000 + 1000 + 999 + 50 + 25 + 10,
    );
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorProporcaoGasolina usa só slug gasolina e ordena por % da frota", () => {
    expect(SLUGS_GASOLINA_SEO).toEqual(["gasolina"]);
    // gasolina no índice 1; flex e misturas presentes mas fora do numerador.
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "gasolina-alcool-gas-natural",
      "gasolina-gas-natural-veicular",
      "gasolina-eletrico",
      "gasolina-alcool-eletrico",
      "eletrico",
    ];
    const ufsDim = {
      SP: {
        // 100 gasolina em frota grande → % baixa; misturas 999+ fora
        combustivel: [2000, 100, 1000, 999, 50, 25, 10, 10],
      },
      PI: {
        // 200 gasolina em frota menor → % alta
        combustivel: [50, 200, 50, 0, 0, 0, 0, 5],
      },
      RJ: {
        combustivel: [500, 50, 500, 100, 10, 5, 5, 5],
      },
      MG: {
        // total combustível 0 → excluído
        combustivel: [0, 0, 0, 0, 0, 0, 0, 0],
      },
    };
    const top = topEstadosPorProporcaoGasolina(ufsDim, cats, {
      SP: "São Paulo",
      PI: "Piauí",
      RJ: "Rio de Janeiro",
      MG: "Minas Gerais",
    });
    expect(top.map((e) => e.uf)).toEqual(["PI", "RJ", "SP"]);
    expect(top[0]!.gasolina).toBe(200);
    expect(top[0]!.totalCombustivel).toBe(50 + 200 + 50 + 5);
    expect(top[0]!.participacaoPct).toBeCloseTo(
      (200 / top[0]!.totalCombustivel) * 100,
      10,
    );
    // Flex e misturas não entram no numerador de SP.
    expect(top[2]!.gasolina).toBe(100);
    expect(top[2]!.totalCombustivel).toBe(
      2000 + 100 + 1000 + 999 + 50 + 25 + 10 + 10,
    );
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
    expect(top).toHaveLength(3);
  });

  it("topMunicipiosPorProporcaoDiesel usa só slug diesel, corta frota < 10.000 e ordena por %", () => {
    expect(SLUGS_DIESEL_SEO).toEqual(["diesel"]);
    expect(MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES).toBe(10_000);
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "diesel-eletrico",
      "diesel-gas-natural-veicular",
      "diesel-gas-natural-combustivel",
      "eletrico",
    ];
    // Totais: A=12.000 (≥10k, % alta), B=20.000 (≥10k, % média),
    // C=9.999 (<10k apesar de % altíssima), D=15.000 (≥10k, % baixa com misturas).
    const mapa = {
      municipios: ["1001", "1002", "1003", "1004"],
      v: [
        [2000, 2000, 8000, 0, 0, 0, 0], // 8000/12000 = 66,67%
        [5000, 5000, 5000, 2000, 1500, 1500, 0], // 5000/20000 = 25%
        [100, 100, 9799, 0, 0, 0, 0], // 9799/9999 ≈ 98% mas frota < 10k
        [4000, 4000, 1000, 3000, 1500, 1400, 100], // 1000/15000 ≈ 6,67%; misturas fora
      ],
    };
    const top = topMunicipiosPorProporcaoDiesel(
      mapa,
      cats,
      {
        "1001": { nome: "Alfa", uf: "MT" },
        "1002": { nome: "Beta", uf: "RS" },
        "1003": { nome: "Gama", uf: "PA" },
        "1004": { nome: "Delta", uf: "SP" },
      },
      50,
    );
    expect(top.map((c) => c.codigo)).toEqual(["1001", "1002", "1004"]);
    expect(top).toHaveLength(3);
    expect(top[0]!.nome).toBe("Alfa");
    expect(top[0]!.diesel).toBe(8000);
    expect(top[0]!.totalCombustivel).toBe(12_000);
    expect(top[0]!.participacaoPct).toBeCloseTo((8000 / 12_000) * 100, 10);
    // Misturas não entram no numerador de Delta.
    expect(top[2]!.diesel).toBe(1000);
    expect(top[2]!.totalCombustivel).toBe(15_000);
    expect(top.every((c) => c.totalCombustivel >= 10_000)).toBe(true);
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
  });

  it("topMunicipiosPorProporcaoFlex usa só slug alcool-gasolina, corta frota < 10.000 e ordena por %", () => {
    expect(SLUGS_FLEX_SEO).toEqual(["alcool-gasolina"]);
    expect(MIN_VEICULOS_PROPORCAO_FLEX_CIDADES).toBe(10_000);
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "gasolina-alcool-gas-natural",
      "gasolina-alcool-eletrico",
      "eletrico",
    ];
    // Totais: A=12.000 (≥10k, % alta), B=20.000 (≥10k, % média),
    // C=9.999 (<10k apesar de % altíssima), D=15.000 (≥10k, % baixa com misturas).
    const mapa = {
      municipios: ["2001", "2002", "2003", "2004"],
      v: [
        [8000, 2000, 2000, 0, 0, 0], // 8000/12000 = 66,67%
        [5000, 5000, 5000, 2000, 1500, 1500], // 5000/20000 = 25%
        [9799, 100, 100, 0, 0, 0], // 9799/9999 ≈ 98% mas frota < 10k
        [1000, 4000, 4000, 3000, 1500, 1500], // 1000/15000 ≈ 6,67%; misturas fora
      ],
    };
    const top = topMunicipiosPorProporcaoFlex(
      mapa,
      cats,
      {
        "2001": { nome: "Alfa", uf: "MG" },
        "2002": { nome: "Beta", uf: "MA" },
        "2003": { nome: "Gama", uf: "ES" },
        "2004": { nome: "Delta", uf: "SP" },
      },
      50,
    );
    expect(top.map((c) => c.codigo)).toEqual(["2001", "2002", "2004"]);
    expect(top).toHaveLength(3);
    expect(top[0]!.nome).toBe("Alfa");
    expect(top[0]!.flex).toBe(8000);
    expect(top[0]!.totalCombustivel).toBe(12_000);
    expect(top[0]!.participacaoPct).toBeCloseTo((8000 / 12_000) * 100, 10);
    // Misturas não entram no numerador de Delta.
    expect(top[2]!.flex).toBe(1000);
    expect(top[2]!.totalCombustivel).toBe(15_000);
    expect(top.every((c) => c.totalCombustivel >= 10_000)).toBe(true);
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
  });

  it("topMunicipiosPorProporcaoGasolina usa só slug gasolina, corta frota < 10.000 e ordena por %", () => {
    expect(SLUGS_GASOLINA_SEO).toEqual(["gasolina"]);
    expect(MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES).toBe(10_000);
    // gasolina no índice 1; flex e misturas presentes mas fora do numerador.
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "gasolina-alcool-gas-natural",
      "gasolina-gas-natural-veicular",
      "gasolina-eletrico",
      "gasolina-alcool-eletrico",
      "eletrico",
    ];
    // Totais: A=12.000 (≥10k, % alta), B=20.000 (≥10k, % média),
    // C=9.999 (<10k apesar de % altíssima), D=15.000 (≥10k, % baixa com misturas).
    const mapa = {
      municipios: ["3001", "3002", "3003", "3004"],
      v: [
        [2000, 8000, 2000, 0, 0, 0, 0, 0], // 8000/12000 = 66,67%
        [5000, 5000, 5000, 2000, 1500, 1000, 500, 0], // 5000/20000 = 25%
        [100, 9799, 100, 0, 0, 0, 0, 0], // 9799/9999 ≈ 98% mas frota < 10k
        [4000, 1000, 4000, 3000, 1500, 1000, 400, 100], // 1000/15000 ≈ 6,67%; misturas fora
      ],
    };
    const top = topMunicipiosPorProporcaoGasolina(
      mapa,
      cats,
      {
        "3001": { nome: "Alfa", uf: "MA" },
        "3002": { nome: "Beta", uf: "PI" },
        "3003": { nome: "Gama", uf: "BA" },
        "3004": { nome: "Delta", uf: "SP" },
      },
      50,
    );
    expect(top.map((c) => c.codigo)).toEqual(["3001", "3002", "3004"]);
    expect(top).toHaveLength(3);
    expect(top[0]!.nome).toBe("Alfa");
    expect(top[0]!.gasolina).toBe(8000);
    expect(top[0]!.totalCombustivel).toBe(12_000);
    expect(top[0]!.participacaoPct).toBeCloseTo((8000 / 12_000) * 100, 10);
    // Flex e misturas não entram no numerador de Delta.
    expect(top[2]!.gasolina).toBe(1000);
    expect(top[2]!.totalCombustivel).toBe(15_000);
    expect(top.every((c) => c.totalCombustivel >= 10_000)).toBe(true);
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
  });

  it("topMunicipiosPorVeiculosEletricos soma SLUGS_ELETRICOS e ordena por % da frota", () => {
    const cats = [
      "alcool-gasolina",
      "gasolina",
      "diesel",
      "gasolina-eletrico",
      "eletrico-fonte-externa",
      "gasolina-alcool-eletrico",
      "hibrido-plug-in",
      "hibrido",
      "eletrico",
      "eletrico-fonte-interna",
      "diesel-eletrico",
      "etanol-eletrico",
      "hibrido-gas-natural-veicular",
    ];
    const mapa = {
      municipios: [3550308, 2605459, 3304557, 3106200],
      v: [
        // São Paulo: 450 elétricos, frota grande → % baixa
        [1000, 2000, 3000, 10, 20, 30, 40, 50, 60, 70, 999, 80, 90],
        // Fernando de Noronha: 90 elétricos, frota pequena → % alta
        [100, 100, 100, 10, 10, 10, 10, 10, 10, 10, 0, 10, 10],
        // RJ: 45
        [500, 600, 700, 5, 5, 5, 5, 5, 5, 5, 100, 5, 5],
        // BH: 0 elétricos → excluído
        [100, 100, 100, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0],
      ],
    };
    const top = topMunicipiosPorVeiculosEletricos(
      mapa,
      cats,
      {
        "3550308": { nome: "São Paulo", uf: "SP" },
        "2605459": { nome: "Fernando de Noronha", uf: "PE" },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ" },
        "3106200": { nome: "Belo Horizonte", uf: "MG" },
      },
      50,
    );
    // Ordenação por % (não quantidade): Fernando de Noronha > São Paulo > RJ.
    expect(top.map((c) => c.codigo)).toEqual(["2605459", "3550308", "3304557"]);
    expect(top[0]!.nome).toBe("Fernando de Noronha");
    expect(top[0]!.uf).toBe("PE");
    expect(top[0]!.eletrificados).toBe(90);
    expect(top[0]!.eletrificados).toBeLessThan(top[1]!.eletrificados);
    expect(top[0]!.totalCombustivel).toBe(100 + 100 + 100 + 90);
    expect(top[0]!.participacaoPct).toBeCloseTo(
      (90 / top[0]!.totalCombustivel) * 100,
      10,
    );
    expect(top[1]!.nome).toBe("São Paulo");
    expect(top[1]!.eletrificados).toBe(450);
    expect(top[2]!.eletrificados).toBe(45);
    expect(top[0]!.participacaoPct).toBeGreaterThanOrEqual(
      top[1]!.participacaoPct,
    );
    expect(top[1]!.participacaoPct).toBeGreaterThanOrEqual(
      top[2]!.participacaoPct,
    );
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorAutomoveisPorHabitante ordena pela taxa real", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 200],
          total: 400,
          populacao: 1000,
        },
      ],
      [
        "DF",
        {
          uf: "DF",
          nome: "Distrito Federal",
          vetor: [0, 150],
          total: 200,
          populacao: 500,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 80],
          total: 100,
          populacao: 0,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0],
          total: 10,
          populacao: 100,
        },
      ],
    ]);
    const top = topEstadosPorAutomoveisPorHabitante(porUf, 1);
    expect(top.map((e) => e.uf)).toEqual(["DF", "SP"]);
    expect(top[0]!.taxa).toBeCloseTo(300, 5);
    expect(top[1]!.taxa).toBeCloseTo(200, 5);
    expect(top[0]!.automoveis).toBe(150);
    expect(top[0]!.populacao).toBe(500);
    expect(top).toHaveLength(2);
  });

  it("topEstadosPorVeiculosPorHabitante usa TOTAL/população (por-mil)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          total: 400,
          populacao: 1000,
        },
      ],
      [
        "DF",
        {
          uf: "DF",
          nome: "Distrito Federal",
          total: 200,
          populacao: 500,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          total: 100,
          populacao: 0,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          total: 0,
          populacao: 100,
        },
      ],
    ]);
    const top = topEstadosPorVeiculosPorHabitante(porUf);
    // DF 400/1.000, SP 400/1.000 — desempate por frota total (SP 400 > DF 200).
    expect(top.map((e) => e.uf)).toEqual(["SP", "DF"]);
    expect(top[0]!.taxa).toBeCloseTo(400, 5);
    expect(top[1]!.taxa).toBeCloseTo(400, 5);
    expect(top[0]!.total).toBe(400);
    expect(top[0]!.populacao).toBe(1000);
    expect(top[0]!.regiao).toBe("Sudeste");
    expect(top[1]!.regiao).toBe("Centro-Oeste");
    expect(top).toHaveLength(2);
  });

  it("topMunicipiosPorVeiculosPorHabitante usa TOTAL/população (por-mil)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        total: 400,
        populacao: 1000,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        total: 200,
        populacao: 500,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        // Mesma taxa 400/1.000; nome A–Z antes de São Paulo.
        codigo: "4205407",
        nome: "Florianópolis",
        uf: "SC",
        total: 200,
        populacao: 500,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1100015",
        nome: "Sem população",
        uf: "RO",
        total: 100,
        populacao: 0,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1100023",
        nome: "Sem frota",
        uf: "RO",
        total: 0,
        populacao: 100,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        // Município pequeno (abaixo do piso de carros/motos por habitante)
        // entra no ranking de frota total por habitante — espelha a SPA.
        codigo: "4305439",
        nome: "Chuí",
        uf: "RS",
        total: 50,
        populacao: 100,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorVeiculosPorHabitante(lista, 10);
    // Chuí 500/1.000; depois empate 400 — Florianópolis, Rio, São Paulo (nome).
    expect(top.map((c) => c.codigo)).toEqual([
      "4305439",
      "4205407",
      "3304557",
      "3550308",
    ]);
    expect(top[0]!.taxa).toBeCloseTo(500, 5);
    expect(top[1]!.taxa).toBeCloseTo(400, 5);
    expect(top[2]!.taxa).toBeCloseTo(400, 5);
    expect(top[3]!.taxa).toBeCloseTo(400, 5);
    expect(top.every((c) => c.populacao > 0 && c.total > 0)).toBe(true);
    expect(top).toHaveLength(4);
  });

  it("topEstadosPorMotocicletasPorHabitante ordena pela taxa real", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 0, 200],
          total: 400,
          populacao: 1000,
        },
      ],
      [
        "DF",
        {
          uf: "DF",
          nome: "Distrito Federal",
          vetor: [0, 0, 150],
          total: 200,
          populacao: 500,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 0, 80],
          total: 100,
          populacao: 0,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0, 0],
          total: 10,
          populacao: 100,
        },
      ],
    ]);
    const top = topEstadosPorMotocicletasPorHabitante(porUf, 2);
    expect(top.map((e) => e.uf)).toEqual(["DF", "SP"]);
    expect(top[0]!.taxa).toBeCloseTo(300, 5);
    expect(top[1]!.taxa).toBeCloseTo(200, 5);
    expect(top[0]!.motocicletas).toBe(150);
    expect(top[0]!.populacao).toBe(500);
    expect(top).toHaveLength(2);
  });

  it("topEstadosPorProporcaoCarros usa AUTOMOVEL/TOTAL (tipo-pct)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 0, 700],
          total: 1000,
          populacao: 1,
        },
      ],
      [
        "DF",
        {
          uf: "DF",
          nome: "Distrito Federal",
          vetor: [0, 0, 640],
          total: 800,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 0, 0],
          total: 100,
          populacao: 1,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0, 50],
          total: 0,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorProporcaoCarros(porUf, 2);
    // DF 80%, SP 70%, RJ 0% — AC (total 0) fica de fora, como na SPA.
    expect(top.map((e) => e.uf)).toEqual(["DF", "SP", "RJ"]);
    expect(top[0]!.participacaoPct).toBeCloseTo(80, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(70, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.automoveis).toBe(640);
    expect(top[0]!.total).toBe(800);
    expect(top[0]!.regiao).toBe("Centro-Oeste");
    expect(top[1]!.regiao).toBe("Sudeste");
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorProporcaoMotos usa MOTOCICLETA/TOTAL (motos-pct)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 0, 200],
          total: 1000,
          populacao: 1,
        },
      ],
      [
        "MA",
        {
          uf: "MA",
          nome: "Maranhão",
          vetor: [0, 0, 400],
          total: 800,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 0, 0],
          total: 100,
          populacao: 1,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0, 50],
          total: 0,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorProporcaoMotos(porUf, 2);
    // MA 50%, SP 20%, RJ 0% — AC (total 0) fica de fora, como na SPA.
    expect(top.map((e) => e.uf)).toEqual(["MA", "SP", "RJ"]);
    expect(top[0]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.motocicletas).toBe(400);
    expect(top[0]!.total).toBe(800);
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorProporcaoCaminhoes usa CAMINHAO/TOTAL (tipo-pct)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 0, 200],
          total: 1000,
          populacao: 1,
        },
      ],
      [
        "MT",
        {
          uf: "MT",
          nome: "Mato Grosso",
          vetor: [0, 0, 400],
          total: 800,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 0, 0],
          total: 100,
          populacao: 1,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0, 50],
          total: 0,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorProporcaoCaminhoes(porUf, 2);
    // MT 50%, SP 20%, RJ 0% — AC (total 0) fica de fora, como na SPA.
    expect(top.map((e) => e.uf)).toEqual(["MT", "SP", "RJ"]);
    expect(top[0]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.caminhoes).toBe(400);
    expect(top[0]!.total).toBe(800);
    expect(top[0]!.regiao).toBe("Centro-Oeste");
    expect(top[1]!.regiao).toBe("Sudeste");
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorProporcaoCaminhonetes usa CAMINHONETE/TOTAL (tipo-pct)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 0, 200],
          total: 1000,
          populacao: 1,
        },
      ],
      [
        "MT",
        {
          uf: "MT",
          nome: "Mato Grosso",
          vetor: [0, 0, 400],
          total: 800,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 0, 0],
          total: 100,
          populacao: 1,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0, 50],
          total: 0,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorProporcaoCaminhonetes(porUf, 2);
    // MT 50%, SP 20%, RJ 0% — AC (total 0) fica de fora, como na SPA.
    expect(top.map((e) => e.uf)).toEqual(["MT", "SP", "RJ"]);
    expect(top[0]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.caminhonetes).toBe(400);
    expect(top[0]!.total).toBe(800);
    expect(top[0]!.regiao).toBe("Centro-Oeste");
    expect(top[1]!.regiao).toBe("Sudeste");
    expect(top).toHaveLength(3);
  });

  it("topEstadosPorProporcaoOnibus usa ONIBUS/TOTAL (tipo-pct)", () => {
    const porUf = new Map([
      [
        "SP",
        {
          uf: "SP",
          nome: "São Paulo",
          vetor: [0, 0, 200],
          total: 1000,
          populacao: 1,
        },
      ],
      [
        "DF",
        {
          uf: "DF",
          nome: "Distrito Federal",
          vetor: [0, 0, 400],
          total: 800,
          populacao: 1,
        },
      ],
      [
        "RJ",
        {
          uf: "RJ",
          nome: "Rio de Janeiro",
          vetor: [0, 0, 0],
          total: 100,
          populacao: 1,
        },
      ],
      [
        "AC",
        {
          uf: "AC",
          nome: "Acre",
          vetor: [0, 0, 50],
          total: 0,
          populacao: 1,
        },
      ],
    ]);
    const top = topEstadosPorProporcaoOnibus(porUf, 2);
    // DF 50%, SP 20%, RJ 0% — AC (total 0) fica de fora, como na SPA.
    expect(top.map((e) => e.uf)).toEqual(["DF", "SP", "RJ"]);
    expect(top[0]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.onibus).toBe(400);
    expect(top[0]!.total).toBe(800);
    expect(top[0]!.regiao).toBe("Centro-Oeste");
    expect(top[1]!.regiao).toBe("Sudeste");
    expect(top).toHaveLength(3);
  });

  it("topMunicipiosPorProporcaoCarros usa AUTOMOVEL/TOTAL (tipo-pct)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 1,
        total: 1000,
        automoveis: 700,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "5300108",
        nome: "Brasília",
        uf: "DF",
        populacao: 1,
        total: 800,
        automoveis: 640,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        populacao: 1,
        total: 500,
        automoveis: 250,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1200013",
        nome: "Acrelândia",
        uf: "AC",
        populacao: 1,
        total: 0,
        automoveis: 10,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "3106200",
        nome: "Belo Horizonte",
        uf: "MG",
        populacao: 1,
        total: 400,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorProporcaoCarros(lista, 10);
    // Brasília 80%, SP 70%, RJ 50%, BH 0% — Acrelândia (total 0) fora.
    expect(top.map((c) => c.codigo)).toEqual([
      "5300108",
      "3550308",
      "3304557",
      "3106200",
    ]);
    expect(top[0]!.participacaoPct).toBeCloseTo(80, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(70, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[3]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.automoveis).toBe(640);
    expect(top[0]!.total).toBe(800);
    expect(top).toHaveLength(4);

    // Desempate estável: mesmo % → nome A–Z, depois código IBGE.
    const empate = topMunicipiosPorProporcaoCarros(
      [
        {
          codigo: "2",
          nome: "Beta",
          uf: "SP",
          populacao: 1,
          total: 100,
          automoveis: 50,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "1",
          nome: "Alfa",
          uf: "RJ",
          populacao: 1,
          total: 100,
          automoveis: 50,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "3",
          nome: "Alfa",
          uf: "MG",
          populacao: 1,
          total: 100,
          automoveis: 50,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
      ],
      10,
    );
    expect(empate.map((c) => c.codigo)).toEqual(["1", "3", "2"]);
  });

  it("topMunicipiosPorProporcaoMotos usa MOTOCICLETA/TOTAL (motos-pct)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 1,
        total: 1000,
        automoveis: 0,
        motocicletas: 200,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "2105302",
        nome: "Imperatriz",
        uf: "MA",
        populacao: 1,
        total: 400,
        automoveis: 0,
        motocicletas: 300,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1302603",
        nome: "Manaus",
        uf: "AM",
        populacao: 1,
        total: 500,
        automoveis: 0,
        motocicletas: 250,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1200013",
        nome: "Acrelândia",
        uf: "AC",
        populacao: 1,
        total: 0,
        automoveis: 0,
        motocicletas: 10,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        populacao: 1,
        total: 800,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorProporcaoMotos(lista, 10);
    // Imperatriz 75%, Manaus 50%, SP 20%, RJ 0% — Acrelândia (total 0) fora.
    expect(top.map((c) => c.codigo)).toEqual([
      "2105302",
      "1302603",
      "3550308",
      "3304557",
    ]);
    expect(top[0]!.participacaoPct).toBeCloseTo(75, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[3]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.motocicletas).toBe(300);
    expect(top[0]!.total).toBe(400);
    expect(top).toHaveLength(4);

    // Desempate estável: mesmo % → nome A–Z, depois código IBGE.
    const empate = topMunicipiosPorProporcaoMotos(
      [
        {
          codigo: "2",
          nome: "Beta",
          uf: "SP",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 50,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "1",
          nome: "Alfa",
          uf: "RJ",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 50,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "3",
          nome: "Alfa",
          uf: "MG",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 50,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
      ],
      10,
    );
    expect(empate.map((c) => c.codigo)).toEqual(["1", "3", "2"]);
  });

  it("topMunicipiosPorProporcaoCaminhoes usa CAMINHAO/TOTAL (tipo-pct)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 1,
        total: 1000,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 50,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "5103403",
        nome: "Cuiabá",
        uf: "MT",
        populacao: 1,
        total: 400,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 120,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "5002704",
        nome: "Campo Grande",
        uf: "MS",
        populacao: 1,
        total: 500,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 100,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1200013",
        nome: "Acrelândia",
        uf: "AC",
        populacao: 1,
        total: 0,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 10,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        populacao: 1,
        total: 800,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorProporcaoCaminhoes(lista, 10);
    // Cuiabá 30%, Campo Grande 20%, SP 5%, RJ 0% — Acrelândia (total 0) fora.
    expect(top.map((c) => c.codigo)).toEqual([
      "5103403",
      "5002704",
      "3550308",
      "3304557",
    ]);
    expect(top[0]!.participacaoPct).toBeCloseTo(30, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(5, 9);
    expect(top[3]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.caminhoes).toBe(120);
    expect(top[0]!.total).toBe(400);
    expect(top).toHaveLength(4);

    // Desempate estável: mesmo % → nome A–Z, depois código IBGE.
    const empate = topMunicipiosPorProporcaoCaminhoes(
      [
        {
          codigo: "2",
          nome: "Beta",
          uf: "SP",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 50,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "1",
          nome: "Alfa",
          uf: "RJ",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 50,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "3",
          nome: "Alfa",
          uf: "MG",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 50,
          caminhonetes: 0,
          onibus: 0,
        },
      ],
      10,
    );
    expect(empate.map((c) => c.codigo)).toEqual(["1", "3", "2"]);
  });

  it("topMunicipiosPorProporcaoCaminhonetes usa CAMINHONETE/TOTAL (tipo-pct)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 1,
        total: 1000,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 200,
        onibus: 0,
      },
      {
        codigo: "5103403",
        nome: "Cuiabá",
        uf: "MT",
        populacao: 1,
        total: 400,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 200,
        onibus: 0,
      },
      {
        codigo: "5002704",
        nome: "Campo Grande",
        uf: "MS",
        populacao: 1,
        total: 500,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 150,
        onibus: 0,
      },
      {
        codigo: "1200013",
        nome: "Acrelândia",
        uf: "AC",
        populacao: 1,
        total: 0,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 10,
        onibus: 0,
      },
      {
        codigo: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        populacao: 1,
        total: 800,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorProporcaoCaminhonetes(lista, 10);
    // Cuiabá 50%, Campo Grande 30%, SP 20%, RJ 0% — Acrelândia (total 0) fora.
    expect(top.map((c) => c.codigo)).toEqual([
      "5103403",
      "5002704",
      "3550308",
      "3304557",
    ]);
    expect(top[0]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(30, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[3]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.caminhonetes).toBe(200);
    expect(top[0]!.total).toBe(400);
    expect(top).toHaveLength(4);

    // Desempate estável: mesmo % → nome A–Z, depois código IBGE.
    const empate = topMunicipiosPorProporcaoCaminhonetes(
      [
        {
          codigo: "2",
          nome: "Beta",
          uf: "SP",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 50,
          onibus: 0,
        },
        {
          codigo: "1",
          nome: "Alfa",
          uf: "RJ",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 50,
          onibus: 0,
        },
        {
          codigo: "3",
          nome: "Alfa",
          uf: "MG",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 50,
          onibus: 0,
        },
      ],
      10,
    );
    expect(empate.map((c) => c.codigo)).toEqual(["1", "3", "2"]);
  });

  it("topMunicipiosPorProporcaoOnibus usa ONIBUS/TOTAL (tipo-pct)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 1,
        total: 1000,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 200,
      },
      {
        codigo: "5103403",
        nome: "Cuiabá",
        uf: "MT",
        populacao: 1,
        total: 400,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 200,
      },
      {
        codigo: "5002704",
        nome: "Campo Grande",
        uf: "MS",
        populacao: 1,
        total: 500,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 150,
      },
      {
        codigo: "1200013",
        nome: "Acrelândia",
        uf: "AC",
        populacao: 1,
        total: 0,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 10,
      },
      {
        codigo: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        populacao: 1,
        total: 800,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorProporcaoOnibus(lista, 10);
    // Cuiabá 50%, Campo Grande 30%, SP 20%, RJ 0% — Acrelândia (total 0) fora.
    expect(top.map((c) => c.codigo)).toEqual([
      "5103403",
      "5002704",
      "3550308",
      "3304557",
    ]);
    expect(top[0]!.participacaoPct).toBeCloseTo(50, 9);
    expect(top[1]!.participacaoPct).toBeCloseTo(30, 9);
    expect(top[2]!.participacaoPct).toBeCloseTo(20, 9);
    expect(top[3]!.participacaoPct).toBeCloseTo(0, 9);
    expect(top[0]!.onibus).toBe(200);
    expect(top[0]!.total).toBe(400);
    expect(top).toHaveLength(4);

    // Desempate estável: mesmo % → nome A–Z, depois código IBGE.
    const empate = topMunicipiosPorProporcaoOnibus(
      [
        {
          codigo: "2",
          nome: "Beta",
          uf: "SP",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 50,
        },
        {
          codigo: "1",
          nome: "Alfa",
          uf: "RJ",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 50,
        },
        {
          codigo: "3",
          nome: "Alfa",
          uf: "MG",
          populacao: 1,
          total: 100,
          automoveis: 0,
          motocicletas: 0,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 50,
        },
      ],
      10,
    );
    expect(empate.map((c) => c.codigo)).toEqual(["1", "3", "2"]);
  });

  it("topMunicipiosPorMaiorFrotaTotal ordena TOTAL decrescente (ranking padrão)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 12_000_000,
        total: 1000,
        automoveis: 700,
        motocicletas: 100,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        populacao: 6_000_000,
        total: 800,
        automoveis: 500,
        motocicletas: 150,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1200013",
        nome: "Acrelândia",
        uf: "AC",
        populacao: 15_000,
        total: 50,
        automoveis: 20,
        motocicletas: 10,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "4300002",
        nome: "Alfa Empate",
        uf: "RS",
        populacao: 900,
        total: 800,
        automoveis: 400,
        motocicletas: 200,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1100015",
        nome: "Sem Frota",
        uf: "RO",
        populacao: 100,
        total: 0,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorMaiorFrotaTotal(lista, 10);
    // SP (1000) → empate 800: Alfa antes de Rio → Acrelândia; Sem Frota fora.
    expect(top.map((c) => c.codigo)).toEqual([
      "3550308",
      "4300002",
      "3304557",
      "1200013",
    ]);
    expect(top[0]!.total).toBe(1000);
    expect(top[0]!.automoveis).toBe(700);
    expect(top).toHaveLength(4);

    const empate = topMunicipiosPorMaiorFrotaTotal(
      [
        {
          codigo: "2",
          nome: "Beta",
          uf: "SP",
          populacao: 1,
          total: 50,
          automoveis: 1,
          motocicletas: 1,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "1",
          nome: "Alfa",
          uf: "RJ",
          populacao: 1,
          total: 50,
          automoveis: 1,
          motocicletas: 1,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "3",
          nome: "Alfa",
          uf: "MG",
          populacao: 1,
          total: 50,
          automoveis: 1,
          motocicletas: 1,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
      ],
      10,
    );
    // Mesmo total → nome A–Z, depois código IBGE.
    expect(empate.map((c) => c.codigo)).toEqual(["1", "3", "2"]);
  });

  it("topMunicipiosPorMenorFrotaTotal ordena TOTAL crescente (ord=valor-asc)", () => {
    const lista = [
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 12_000_000,
        total: 1000,
        automoveis: 700,
        motocicletas: 100,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1200013",
        nome: "Acrelândia",
        uf: "AC",
        populacao: 15_000,
        total: 50,
        automoveis: 20,
        motocicletas: 10,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "4300001",
        nome: "Beta Pequena",
        uf: "RS",
        populacao: 1_000,
        total: 10,
        automoveis: 5,
        motocicletas: 2,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "4300002",
        nome: "Alfa Pequena",
        uf: "RS",
        populacao: 900,
        total: 10,
        automoveis: 4,
        motocicletas: 3,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
      {
        codigo: "1100015",
        nome: "Sem Frota",
        uf: "RO",
        populacao: 100,
        total: 0,
        automoveis: 0,
        motocicletas: 0,
        caminhoes: 0,
        caminhonetes: 0,
        onibus: 0,
      },
    ];
    const top = topMunicipiosPorMenorFrotaTotal(lista, 10);
    // Empate em 10 → Alfa antes de Beta; Sem Frota (total 0) fora.
    expect(top.map((c) => c.codigo)).toEqual([
      "4300002",
      "4300001",
      "1200013",
      "3550308",
    ]);
    expect(top[0]!.total).toBe(10);
    expect(top[0]!.automoveis).toBe(4);
    expect(top[0]!.motocicletas).toBe(3);
    expect(top[0]!.populacao).toBe(900);
    expect(top).toHaveLength(4);

    // Desempate estável: mesmo total → nome A–Z, depois código IBGE.
    const empate = topMunicipiosPorMenorFrotaTotal(
      [
        {
          codigo: "2",
          nome: "Beta",
          uf: "SP",
          populacao: 1,
          total: 5,
          automoveis: 1,
          motocicletas: 1,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "1",
          nome: "Alfa",
          uf: "RJ",
          populacao: 1,
          total: 5,
          automoveis: 1,
          motocicletas: 1,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
        {
          codigo: "3",
          nome: "Alfa",
          uf: "MG",
          populacao: 1,
          total: 5,
          automoveis: 1,
          motocicletas: 1,
          caminhoes: 0,
          caminhonetes: 0,
          onibus: 0,
        },
      ],
      10,
    );
    expect(empate.map((c) => c.codigo)).toEqual(["1", "3", "2"]);
  });

  it("topMarcasPorRegistros exclui Sem modelo informado", () => {
    const indiceMarcas = {
      nome: ["Honda", NOME_SEM_MODELO_INFORMADO, "Fiat"],
      slug: ["honda", SLUG_SEM_MODELO_INFORMADO, "fiat"],
      grupo: [0, 0, 0],
      total: [1000, 999, 500],
      arquivo: [-1, -1, -1],
    };
    const top = topMarcasPorRegistros(indiceMarcas, 10);
    expect(top.map((m) => m.slug)).toEqual(["honda", "fiat"]);
    expect(top.every((m) => !eModeloSemInformacao(m))).toBe(true);
  });

  it("agregarMarcasDoArquivoUf soma por marca, omite Sem modelo e respeita delta", () => {
    const indice = {
      marcas: {
        nome: ["Honda", "Volkswagen"],
        slug: ["honda", "volkswagen"],
      },
      modelos: {
        marca: [0, 0, 1, 1],
        nome: ["CG", NOME_SEM_MODELO_INFORMADO, "Gol", "Fox"],
        slug: ["cg", SLUG_SEM_MODELO_INFORMADO, "gol", "fox"],
      },
    };
    // deltas: 0 → id0, +1 → id1, +1 → id2, +1 → id3
    const cru = { uf: "SP", m: [0, 1, 1, 1], q: [100, 50, 200, 30] };
    const agg = agregarMarcasDoArquivoUf(cru, indice);
    expect(agg.uf).toBe("SP");
    // Honda: só CG (100); Sem modelo (50) omitido. VW: Gol+Fox = 230
    expect(agg.total).toBe(330);
    expect(agg.marcas.map((m) => m.slug)).toEqual(["volkswagen", "honda"]);
    expect(agg.marcas[0]!.total).toBe(230);
    expect(agg.marcas[1]!.total).toBe(100);
    expect(
      agg.marcas.every(
        (m) => !String(m.nome).includes(NOME_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    const top1 = agregarMarcasDoArquivoUf(cru, indice, { limite: 1 });
    expect(top1.marcas).toHaveLength(1);
    expect(top1.marcas[0]!.slug).toBe("volkswagen");
  });

  it("hrefMarcaNoEstado prefere /marca/<slug>/<uf>/ e cai para nacional", () => {
    const paginas = new Set(["volkswagen/sp"]);
    const nacionais = new Set(["volkswagen", "honda"]);
    expect(
      hrefMarcaNoEstado("volkswagen", "sp", {
        paginasMarcaEstado: paginas,
        slugsMarcaNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../marca/volkswagen/sp/");
    expect(
      hrefMarcaNoEstado("honda", "sp", {
        paginasMarcaEstado: paginas,
        slugsMarcaNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../marca/honda/");
    expect(
      hrefMarcaNoEstado("marca-fantasma", "sp", {
        paginasMarcaEstado: paginas,
        slugsMarcaNacional: nacionais,
      }),
    ).toBeUndefined();
  });

  it("agregarMarcasDaRegiao soma UFs, omite Sem modelo e ordena por total", () => {
    const sp = {
      uf: "SP",
      total: 300,
      marcas: [
        { id: 1, nome: "Volkswagen", slug: "volkswagen", total: 200 },
        { id: 0, nome: "Honda", slug: "honda", total: 100 },
      ],
    };
    const rj = {
      uf: "RJ",
      total: 150,
      marcas: [
        { id: 1, nome: "Volkswagen", slug: "volkswagen", total: 80 },
        { id: 2, nome: "Fiat", slug: "fiat", total: 70 },
        {
          id: 99,
          nome: NOME_SEM_MODELO_INFORMADO,
          slug: SLUG_SEM_MODELO_INFORMADO,
          total: 999,
        },
      ],
    };
    const agg = agregarMarcasDaRegiao([sp, rj]);
    expect(agg.total).toBe(450);
    expect(agg.marcas.map((m) => m.slug)).toEqual([
      "volkswagen",
      "honda",
      "fiat",
    ]);
    expect(agg.marcas[0]!.total).toBe(280);
    expect(agg.marcas[1]!.total).toBe(100);
    expect(agg.marcas[2]!.total).toBe(70);
    expect(
      agg.marcas.every(
        (m) => !String(m.nome).includes(NOME_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    const top2 = agregarMarcasDaRegiao([sp, rj], { limite: 2 });
    expect(top2.marcas).toHaveLength(2);
    expect(top2.marcas.map((m) => m.slug)).toEqual(["volkswagen", "honda"]);
  });

  it("hrefMarcaNaRegiao prefere /marca/<slug>/regiao/<regiao>/ e cai para nacional", () => {
    const paginas = new Set(["volkswagen/sudeste"]);
    const nacionais = new Set(["volkswagen", "honda"]);
    expect(
      hrefMarcaNaRegiao("volkswagen", "sudeste", {
        paginasMarcaRegiao: paginas,
        slugsMarcaNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../marca/volkswagen/regiao/sudeste/");
    expect(
      hrefMarcaNaRegiao("honda", "sudeste", {
        paginasMarcaRegiao: paginas,
        slugsMarcaNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../marca/honda/");
    expect(
      hrefMarcaNaRegiao("marca-fantasma", "sudeste", {
        paginasMarcaRegiao: paginas,
        slugsMarcaNacional: nacionais,
      }),
    ).toBeUndefined();
  });

  it("preposicaoEmUf / locativoUf / locativoEstado usam em|no|na corretos", () => {
    expect(preposicaoEmUf("SP")).toBe("em");
    expect(preposicaoEmUf("RJ")).toBe("no");
    expect(preposicaoEmUf("BA")).toBe("na");
    expect(preposicaoEmUf("pb")).toBe("na");
    expect(preposicaoEmUf("PR")).toBe("no");
    expect(preposicaoEmUf("MG")).toBe("em");
    expect(locativoUf("SP")).toBe("em SP");
    expect(locativoUf("RJ")).toBe("no RJ");
    expect(locativoUf("BA")).toBe("na BA");
    expect(locativoUf("")).toBe("no Brasil");
    expect(locativoEstado("São Paulo", "SP")).toBe("em São Paulo");
    expect(locativoEstado("Rio de Janeiro", "RJ")).toBe("no Rio de Janeiro");
    expect(locativoEstado("Bahia", "BA")).toBe("na Bahia");
  });

  it("agregarModelosDoArquivoUf lista modelos, omite Sem modelo e respeita delta", () => {
    const indice = {
      marcas: {
        nome: ["Honda", "Volkswagen"],
        slug: ["honda", "volkswagen"],
      },
      modelos: {
        marca: [0, 0, 1, 1],
        nome: ["CG", NOME_SEM_MODELO_INFORMADO, "Gol", "Fox"],
        slug: ["cg", SLUG_SEM_MODELO_INFORMADO, "gol", "fox"],
      },
    };
    // deltas: 0 → id0, +1 → id1, +1 → id2, +1 → id3
    const cru = { uf: "SP", m: [0, 1, 1, 1], q: [100, 50, 200, 30] };
    const agg = agregarModelosDoArquivoUf(cru, indice);
    expect(agg.uf).toBe("SP");
    // Sem modelo (50) omitido; Gol 200, CG 100, Fox 30
    expect(agg.total).toBe(330);
    expect(agg.modelos.map((m) => m.slug)).toEqual(["gol", "cg", "fox"]);
    expect(agg.modelos[0]!.marcaSlug).toBe("volkswagen");
    expect(agg.modelos[0]!.total).toBe(200);
    expect(
      agg.modelos.every(
        (m) => !String(m.nome).includes(NOME_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    const top1 = agregarModelosDoArquivoUf(cru, indice, { limite: 1 });
    expect(top1.modelos).toHaveLength(1);
    expect(top1.modelos[0]!.slug).toBe("gol");
  });

  it("hrefModeloNoEstado prefere modelo×UF, nacional e fallback #/modelo", () => {
    const paginas = new Set(["volkswagen/gol/sp"]);
    const nacionais = new Set(["volkswagen/gol", "honda/cg"]);
    expect(
      hrefModeloNoEstado("volkswagen", "gol", "sp", {
        paginasModeloEstado: paginas,
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../modelo/volkswagen/gol/sp/");
    expect(
      hrefModeloNoEstado("honda", "cg", "sp", {
        paginasModeloEstado: paginas,
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../modelo/honda/cg/");
    expect(
      hrefModeloNoEstado("fiat", "uno", "sp", {
        paginasModeloEstado: paginas,
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../#/modelo/fiat/uno");
    expect(
      hrefModeloNoEstado("fiat", "", "sp", {
        paginasModeloEstado: paginas,
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../#/marca/fiat");
    expect(hrefModeloNoEstado("", "gol", "sp")).toBeUndefined();
  });

  it("agregarModelosDaRegiao soma UFs, omite Sem modelo e ordena por total", () => {
    const sp = {
      uf: "SP",
      total: 330,
      modelos: [
        {
          id: 2,
          nome: "Gol",
          slug: "gol",
          marcaId: 1,
          marcaNome: "Volkswagen",
          marcaSlug: "volkswagen",
          total: 200,
        },
        {
          id: 0,
          nome: "CG",
          slug: "cg",
          marcaId: 0,
          marcaNome: "Honda",
          marcaSlug: "honda",
          total: 100,
        },
        {
          id: 3,
          nome: "Fox",
          slug: "fox",
          marcaId: 1,
          marcaNome: "Volkswagen",
          marcaSlug: "volkswagen",
          total: 30,
        },
      ],
    };
    const rj = {
      uf: "RJ",
      total: 180,
      modelos: [
        {
          id: 2,
          nome: "Gol",
          slug: "gol",
          marcaId: 1,
          marcaNome: "Volkswagen",
          marcaSlug: "volkswagen",
          total: 80,
        },
        {
          id: 4,
          nome: "Uno",
          slug: "uno",
          marcaId: 2,
          marcaNome: "Fiat",
          marcaSlug: "fiat",
          total: 70,
        },
        {
          id: 99,
          nome: NOME_SEM_MODELO_INFORMADO,
          slug: SLUG_SEM_MODELO_INFORMADO,
          marcaId: 0,
          marcaNome: "Honda",
          marcaSlug: "honda",
          total: 999,
        },
      ],
    };
    const agg = agregarModelosDaRegiao([sp, rj]);
    expect(agg.total).toBe(510);
    expect(agg.modelos.map((m) => m.slug)).toEqual(["gol", "cg", "uno", "fox"]);
    expect(agg.modelos[0]!.total).toBe(280);
    expect(agg.modelos[0]!.marcaSlug).toBe("volkswagen");
    expect(agg.modelos[1]!.total).toBe(100);
    expect(agg.modelos[2]!.total).toBe(70);
    expect(agg.modelos[3]!.total).toBe(30);
    expect(
      agg.modelos.every(
        (m) => !String(m.nome).includes(NOME_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    const top2 = agregarModelosDaRegiao([sp, rj], { limite: 2 });
    expect(top2.modelos).toHaveLength(2);
    expect(top2.modelos.map((m) => m.slug)).toEqual(["gol", "cg"]);
  });

  it("hrefModelo prefere /modelo/<marca>/<modelo>/ e cai para #/modelo", () => {
    const nacionais = new Set(["volkswagen/gol", "honda/cg"]);
    expect(
      hrefModelo("volkswagen", "gol", {
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../modelo/volkswagen/gol/");
    expect(
      hrefModelo("honda", "cg", {
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../modelo/honda/cg/");
    expect(
      hrefModelo("fiat", "uno", {
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../#/modelo/fiat/uno");
    expect(
      hrefModelo("fiat", "", {
        chavesModeloNacional: nacionais,
        profundidade: 3,
      }),
    ).toBe("../../../#/marca/fiat");
    expect(hrefModelo("", "gol")).toBeUndefined();
  });

  it("linksRankingsEspecificos cobre as URLs com profundidade relativa", () => {
    expect(TOP_RANKINGS_ESPECIFICOS).toBe(50);
    expect(MIN_VEICULOS_ANO_FAB_RANKING_CIDADES).toBe(10_000);
    expect(MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES).toBe(10_000);
    expect(MIN_VEICULOS_PROPORCAO_FLEX_CIDADES).toBe(10_000);
    expect(MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES).toBe(10_000);
    const hub = linksRankingsEspecificos(1);
    expect(hub).toHaveLength(56);
    expect(hub.map((l) => l.href)).toEqual([
      "cidades-mais-carros/",
      "cidades-maior-frota/",
      "cidades-carros-exclusivos/",
      "cidades-motos-exclusivas/",
      "cidades-menos-carros/",
      "carros-por-habitante/",
      "estados-mais-carros/",
      "estados-maior-frota/",
      "estados-carros-exclusivos/",
      "estados-menos-carros/",
      "estados-carros-por-habitante/",
      "estados-proporcao-carros/",
      "cidades-proporcao-carros/",
      "estados-veiculos-por-habitante/",
      "cidades-veiculos-por-habitante/",
      "cidades-mais-motos/",
      "motos-por-habitante/",
      "estados-mais-motos/",
      "estados-motos-exclusivas/",
      "estados-motos-por-habitante/",
      "estados-proporcao-motos/",
      "cidades-proporcao-motos/",
      "cidades-mais-caminhoes/",
      "estados-mais-caminhoes/",
      "estados-proporcao-caminhoes/",
      "cidades-proporcao-caminhoes/",
      "cidades-mais-caminhonetes/",
      "estados-mais-caminhonetes/",
      "estados-proporcao-caminhonetes/",
      "cidades-proporcao-caminhonetes/",
      "cidades-mais-onibus/",
      "estados-mais-onibus/",
      "estados-proporcao-onibus/",
      "cidades-proporcao-onibus/",
      "cidades-veiculos-eletricos/",
      "estados-veiculos-eletricos/",
      "estados-proporcao-eletricos/",
      "cidades-proporcao-eletricos/",
      "estados-proporcao-diesel/",
      "estados-proporcao-flex/",
      "estados-proporcao-gasolina/",
      "cidades-proporcao-gasolina/",
      "cidades-proporcao-flex/",
      "cidades-proporcao-diesel/",
      "cidades-crescimento-frota/",
      "estados-crescimento-frota/",
      "estados-frota-mais-nova/",
      "estados-frota-mais-antiga/",
      "cidades-frota-mais-nova/",
      "cidades-frota-mais-antiga/",
      "marcas-mais-registradas/",
      "marcas-carros-exclusivos/",
      "marcas-motos-exclusivas/",
      "modelos-mais-registrados/",
      "modelos-carros-exclusivos/",
      "modelos-motos-exclusivas/",
    ]);
    const sub = linksRankingsEspecificos(2);
    expect(sub.every((l) => l.href.startsWith("../"))).toBe(true);
  });

  it("secoesRankingsEspecificos agrupa todos os rankings sem misturar exclusivos", () => {
    const secoes = secoesRankingsEspecificos(1);
    expect(secoes.map((s) => s.titulo)).toEqual([
      "Carros e frota por habitante",
      "Motos, caminhões e outros tipos",
      "Elétricos, híbridos e crescimento",
      "Idade da frota",
      "Carros exclusivos",
      "Motos exclusivas",
      "Marcas e modelos",
    ]);
    expect(secoes.every((s) => s.titulo !== "Rankings específicos")).toBe(true);

    const idxCarros = secoes.findIndex((s) => s.titulo === "Carros exclusivos");
    const idxMotos = secoes.findIndex((s) => s.titulo === "Motos exclusivas");
    expect(idxCarros).toBeGreaterThanOrEqual(0);
    expect(idxMotos).toBeGreaterThanOrEqual(0);
    expect(idxCarros).not.toBe(idxMotos);

    const carrosExc = secoes[idxCarros]!;
    const motosExc = secoes[idxMotos]!;
    expect(carrosExc.links.map((l) => l.href)).toEqual([
      "cidades-carros-exclusivos/",
      "estados-carros-exclusivos/",
      "marcas-carros-exclusivos/",
      "modelos-carros-exclusivos/",
    ]);
    expect(motosExc.links.map((l) => l.href)).toEqual([
      "cidades-motos-exclusivas/",
      "estados-motos-exclusivas/",
      "marcas-motos-exclusivas/",
      "modelos-motos-exclusivas/",
    ]);
    expect(
      carrosExc.links.every(
        (l) => l.href.includes("carros") && !l.href.includes("motos"),
      ),
    ).toBe(true);
    expect(
      motosExc.links.every(
        (l) => l.href.includes("motos") && !l.href.includes("carros"),
      ),
    ).toBe(true);

    const linksSecoes = linksDeSecoesExtra(secoes);
    const todos = linksRankingsEspecificos(1);
    expect(linksSecoes).toHaveLength(todos.length);
    expect(new Set(linksSecoes.map((l) => l.href)).size).toBe(todos.length);
    expect(new Set(linksSecoes.map((l) => l.href))).toEqual(
      new Set(todos.map((l) => l.href)),
    );

    const sub = secoesRankingsEspecificos(2);
    expect(linksDeSecoesExtra(sub).every((l) => l.href.startsWith("../"))).toBe(
      true,
    );
  });

  it("linksBrasilTematicos cobre as 5 URLs por modo relativo", () => {
    expect(PAGINAS_BRASIL_TEMATICAS).toHaveLength(5);
    expect(linksBrasilTematicos("hub").map((l) => l.href)).toEqual([
      "combustivel/",
      "cores/",
      "ano-fabricacao/",
      "tipos-de-veiculos/",
      "historico/",
    ]);
    expect(linksBrasilTematicos("irmao").map((l) => l.href)).toEqual([
      "../combustivel/",
      "../cores/",
      "../ano-fabricacao/",
      "../tipos-de-veiculos/",
      "../historico/",
    ]);
    expect(linksBrasilTematicos("raiz").map((l) => l.href)).toEqual([
      "../brasil/combustivel/",
      "../brasil/cores/",
      "../brasil/ano-fabricacao/",
      "../brasil/tipos-de-veiculos/",
      "../brasil/historico/",
    ]);
  });

  it("linksTemasIrmaosTerritorio omite o tema atual e usa locativo", () => {
    const irmaos = linksTemasIrmaosTerritorio("combustivel", "em São Paulo");
    expect(irmaos.map((l) => l.href)).toEqual([
      "../marcas/",
      "../modelos/",
      "../cores/",
      "../ano-fabricacao/",
      "../tipos-de-veiculos/",
      "../historico/",
    ]);
    expect(irmaos.every((l) => l.rotulo.includes("em São Paulo"))).toBe(true);
    expect(irmaos.some((l) => l.href.includes("combustivel"))).toBe(false);
  });

  it("linksDeSecoesExtra coleta só nav.links (ignora destaques)", () => {
    expect(
      linksDeSecoesExtra([
        { titulo: "A", links: [{ href: "../", rotulo: "X" }] },
        {
          titulo: "B",
          destaques: [{ rotulo: "Y", total: 1, href: "y/" }],
        },
        {
          titulo: "C",
          links: [
            { href: "a/", rotulo: "A" },
            { href: "b/", rotulo: "B" },
          ],
        },
      ]).map((l) => l.href),
    ).toEqual(["../", "a/", "b/"]);
    expect(linksDeSecoesExtra(null)).toEqual([]);
    expect(linksDeSecoesExtra(undefined)).toEqual([]);
  });

  it("linksRodapeSemDuplicarSecao remove só hrefs já listados na seção", () => {
    const secao = [
      { href: "../", rotulo: "Frota" },
      { href: "../cores/", rotulo: "Cores" },
      { href: "../../../brasil/", rotulo: "Brasil" },
    ];
    const rodape = linksRodapeSemDuplicarSecao(
      [
        { href: "../", rotulo: "SP" },
        { href: "../cores/", rotulo: "Cores" },
        { href: "../../../brasil/", rotulo: "Brasil" },
        {
          href: "../../../#/estado/sp",
          rotulo: "Abrir painel interativo",
        },
        { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
        {
          href: "../../../#/estado/sp",
          rotulo: "duplicata interna",
        },
      ],
      secao,
    );
    expect(rodape.map((l) => l.href)).toEqual([
      "../../../#/estado/sp",
      "../../../pesquisa/",
    ]);
  });

  it("marcosHistorico / variacaoHistorico usam só recortes reais", () => {
    const meses = ["2013-12", "2014-06", "2014-12", "2015-03"];
    const serie = [100, 110, 120, 130];
    expect(indicesMarcosAnuaisHistorico(meses)).toEqual([0, 2, 3]);
    expect(marcosHistorico(meses, serie)).toEqual([
      { mes: "2013-12", rotulo: "dezembro de 2013", total: 100 },
      { mes: "2014-12", rotulo: "dezembro de 2014", total: 120 },
      { mes: "2015-03", rotulo: "março de 2015", total: 130 },
    ]);
    // Não inventa mês ausente nem usa null
    expect(marcosHistorico(meses, [100, null, 120, 130])).toEqual([
      { mes: "2013-12", rotulo: "dezembro de 2013", total: 100 },
      { mes: "2014-12", rotulo: "dezembro de 2014", total: 120 },
      { mes: "2015-03", rotulo: "março de 2015", total: 130 },
    ]);
    expect(variacaoHistorico(100, 130)).toEqual({
      absoluta: 30,
      percentual: 30,
    });
    expect(variacaoHistorico(0, 10)).toBeNull();
    expect(variacaoHistorico(null, 10)).toBeNull();
  });

  it("somarSeriesHistoricoUfs soma mês a mês sem interpolar", () => {
    const series = {
      SP: { TOTAL: [100, 110, 120] },
      RJ: { TOTAL: [50, 55, 60] },
      MG: { TOTAL: [30, 40, 45] },
    };
    expect(somarSeriesHistoricoUfs(series, ["SP", "RJ", "MG"], 3)).toEqual([
      180, 205, 225,
    ]);
    expect(somarSeriesHistoricoUfs(series, ["sp", "rj"], 3)).toEqual([
      150, 165, 180,
    ]);
    expect(() => somarSeriesHistoricoUfs(series, ["SP"], 2)).toThrow(
      /incompleta/i,
    );
    expect(() =>
      somarSeriesHistoricoUfs(
        { SP: { TOTAL: [1, null as unknown as number, 3] } },
        ["SP"],
        3,
      ),
    ).toThrow(/ausente/i);
  });

  it("lerSequenciasAnos / itensAnoFabricacao / itensDimDensa usam só dados oficiais", () => {
    const mapa = lerSequenciasAnos([0, 1, 10, 2024, 2, 100, 50]);
    expect(mapa.get(0)).toBe(10);
    expect(mapa.get(2024)).toBe(100);
    expect(mapa.get(2025)).toBe(50);
    const anos = itensAnoFabricacao([0, 1, 10, 2024, 2, 100, 50]);
    expect(anos.map((a) => a.rotulo)).toEqual([
      "2025",
      "2024",
      "Sem ano informado",
    ]);
    expect(anos[0]!.total).toBe(50);
    const densos = itensDimDensa(
      [5, 0, 20],
      [
        { slug: "a", rotulo: "A" },
        { slug: "b", rotulo: "B" },
        { slug: "c", rotulo: "C" },
      ],
    );
    expect(densos.map((d) => d.slug)).toEqual(["c", "a"]);
    expect(qtdSlugDim(densos, "c")).toBe(20);
    expect(somaSlugsDim(densos, ["a", "c", "x"])).toBe(25);
  });
});

describe("montarBreadcrumbList / exclusivos na cidade", () => {
  it("montarBreadcrumbList numera posições com URLs absolutas", () => {
    const ld = montarBreadcrumbList([
      breadcrumbInicio(),
      { nome: "Brasil", url: `${URL_BASE}/brasil/` },
      { nome: "São Paulo", url: `${URL_BASE}/cidade/sao-paulo/` },
    ]);
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement).toHaveLength(3);
    expect(ld.itemListElement[0]).toMatchObject({
      "@type": "ListItem",
      position: 1,
      name: "Início",
      item: `${URL_BASE}/`,
    });
    expect(ld.itemListElement[2]!.item).toBe(`${URL_BASE}/cidade/sao-paulo/`);
  });

  it("listarExclusivosNaCidade ignora Sem modelo informado e só usa dados reais", () => {
    const porPos = new Map([
      [
        5,
        {
          qtd: 10,
          modelos: new Map([
            [1, 7],
            [2, 3],
          ]),
        },
      ],
    ]);
    const itens = listarExclusivosNaCidade({
      marcas: [{ slug: "ferrari", nome: "Ferrari" }],
      porPosPorSlug: new Map([["ferrari", porPos]]),
      posicaoGeo: 5,
      nomesModelos: {
        1: "458",
        2: NOME_SEM_MODELO_INFORMADO,
      },
    });
    expect(itens.map((i) => i.rotulo)).toEqual(["Ferrari 458"]);
    expect(itens[0]!.total).toBe(7);
    expect(
      itens.every((i) => !i.rotulo.includes(NOME_SEM_MODELO_INFORMADO)),
    ).toBe(true);
  });

  it("listarExclusivosNoEstado agrega por UF e omite Sem modelo informado", () => {
    const porUfFerrari = new Map([
      [
        "SP",
        {
          qtd: 40,
          modelos: new Map([
            [1, 30],
            [2, 10],
          ]),
          cidades: new Map(),
        },
      ],
      [
        "RJ",
        {
          qtd: 5,
          modelos: new Map([[1, 5]]),
          cidades: new Map(),
        },
      ],
    ]);
    const porUfDucati = new Map([
      [
        "SP",
        {
          qtd: 12,
          modelos: new Map([[3, 12]]),
          cidades: new Map(),
        },
      ],
    ]);
    const carros = listarExclusivosNoEstado({
      marcas: [
        { slug: "ferrari", nome: "Ferrari" },
        { slug: "porsche", nome: "Porsche" },
      ],
      porUfPorSlug: new Map([
        ["ferrari", porUfFerrari],
        ["ducati", porUfDucati],
      ]),
      uf: "sp",
      nomesModelos: {
        1: "458",
        2: NOME_SEM_MODELO_INFORMADO,
        3: "Monster",
      },
    });
    expect(carros.total).toBe(40);
    expect(carros.marcas.map((m) => m.slug)).toEqual(["ferrari"]);
    expect(carros.modelos.map((m) => m.rotulo)).toEqual(["Ferrari 458"]);
    expect(
      carros.modelos.every(
        (m) => !m.rotulo.includes(NOME_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    // Ducati no mapa não entra: catálogo passado só tinha carros
    expect(carros.marcas.some((m) => m.slug === "ducati")).toBe(false);
  });

  it("listarExclusivosNaRegiao soma UFs e omite Sem modelo informado", () => {
    const porUfFerrari = new Map([
      [
        "SP",
        {
          qtd: 40,
          modelos: new Map([
            [1, 30],
            [2, 10],
          ]),
          cidades: new Map(),
        },
      ],
      [
        "RJ",
        {
          qtd: 5,
          modelos: new Map([[1, 5]]),
          cidades: new Map(),
        },
      ],
      [
        "MG",
        {
          qtd: 8,
          modelos: new Map([[1, 8]]),
          cidades: new Map(),
        },
      ],
    ]);
    const porUfDucati = new Map([
      [
        "SP",
        {
          qtd: 12,
          modelos: new Map([[3, 12]]),
          cidades: new Map(),
        },
      ],
    ]);
    const carros = listarExclusivosNaRegiao({
      marcas: [
        { slug: "ferrari", nome: "Ferrari" },
        { slug: "porsche", nome: "Porsche" },
      ],
      porUfPorSlug: new Map([
        ["ferrari", porUfFerrari],
        ["ducati", porUfDucati],
      ]),
      ufs: ["SP", "RJ", "MG", "ES"],
      nomesModelos: {
        1: "458",
        2: NOME_SEM_MODELO_INFORMADO,
        3: "Monster",
      },
    });
    expect(carros.total).toBe(53);
    expect(carros.marcas.map((m) => m.slug)).toEqual(["ferrari"]);
    expect(carros.marcas[0]!.total).toBe(53);
    expect(carros.modelos.map((m) => m.rotulo)).toEqual(["Ferrari 458"]);
    expect(carros.modelos[0]!.total).toBe(43);
    expect(
      carros.modelos.every(
        (m) => !m.rotulo.includes(NOME_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    expect(carros.marcas.some((m) => m.slug === "ducati")).toBe(false);

    const motos = listarExclusivosNaRegiao({
      marcas: [{ slug: "ducati", nome: "Ducati" }],
      porUfPorSlug: new Map([
        ["ferrari", porUfFerrari],
        ["ducati", porUfDucati],
      ]),
      ufs: ["sp", "rj"],
      nomesModelos: {
        1: "458",
        3: "Monster",
      },
    });
    expect(motos.total).toBe(12);
    expect(motos.marcas.map((m) => m.slug)).toEqual(["ducati"]);
    expect(motos.modelos.map((m) => m.rotulo)).toEqual(["Ducati Monster"]);
  });

  it("linksMarcaEstadoDeExclusivos só aponta páginas que existem no build", () => {
    const links = linksMarcaEstadoDeExclusivos({
      marcas: [
        { slug: "ferrari", nome: "Ferrari", total: 40 },
        { slug: "ducati", nome: "Ducati", total: 12 },
        { slug: "porsche", nome: "Porsche", total: 8 },
      ],
      uf: "SP",
      nomeEstado: "São Paulo",
      paginasExistentes: new Set(["ferrari/sp", "porsche/rj"]),
      prefixo: "../../../",
    });
    expect(links).toEqual([
      {
        href: "../../../marca/ferrari/sp/",
        rotulo: "Ferrari em São Paulo",
      },
    ]);
  });

  it("listarExclusivosNoMunicipio agrega por cidade e omite Sem modelo informado", () => {
    const porPosFerrari = new Map([
      [
        5,
        {
          qtd: 40,
          modelos: new Map([
            [1, 30],
            [2, 10],
          ]),
        },
      ],
    ]);
    const porPosDucati = new Map([
      [
        5,
        {
          qtd: 12,
          modelos: new Map([[3, 12]]),
        },
      ],
    ]);
    const carros = listarExclusivosNoMunicipio({
      marcas: [
        { slug: "ferrari", nome: "Ferrari" },
        { slug: "porsche", nome: "Porsche" },
      ],
      porPosPorSlug: new Map([
        ["ferrari", porPosFerrari],
        ["ducati", porPosDucati],
      ]),
      posicaoGeo: 5,
      nomesModelos: {
        1: "458",
        2: NOME_SEM_MODELO_INFORMADO,
        3: "Monster",
      },
    });
    expect(carros.total).toBe(40);
    expect(carros.marcas.map((m) => m.slug)).toEqual(["ferrari"]);
    expect(carros.modelos.map((m) => m.rotulo)).toEqual(["Ferrari 458"]);
    expect(
      carros.modelos.every(
        (m) => !m.rotulo.includes(NOME_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    expect(carros.marcas.some((m) => m.slug === "ducati")).toBe(false);
  });

  it("topCidadesExclusivos ranqueia por qtd e ignora slug de UF", () => {
    const geoCodigos = ["3550308", "4106902", "3304557"];
    const municipios = {
      "3550308": { nome: "São Paulo", uf: "SP" },
      "4106902": { nome: "Curitiba", uf: "PR" },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ" },
    };
    const slugPorCodigo = new Map([
      ["3550308", "sao-paulo"],
      ["4106902", "curitiba"],
      ["3304557", "rj"], // colisão forçada com UF — deve ser filtrada
    ]);
    const porPos = new Map([
      [0, { qtd: 100, modelos: new Map([[1, 100]]) }],
      [1, { qtd: 50, modelos: new Map([[1, 50]]) }],
      [2, { qtd: 200, modelos: new Map([[1, 200]]) }],
    ]);
    const top = topCidadesExclusivos({
      marcas: [{ slug: "ferrari", nome: "Ferrari" }],
      porPosPorSlug: new Map([["ferrari", porPos]]),
      geoCodigos,
      municipios,
      slugPorCodigo,
      codigosComPaginaCidade: new Set(["3550308", "4106902", "3304557"]),
      topN: 50,
    });
    expect(top.map((c) => c.slug)).toEqual(["sao-paulo", "curitiba"]);
    expect(top.every((c) => !ehSlugUf(c.slug))).toBe(true);
    expect(top[0]!.qtd).toBe(100);
  });

  it("linksMarcaCidadeDeExclusivosNoMunicipio só aponta páginas existentes", () => {
    const links = linksMarcaCidadeDeExclusivosNoMunicipio({
      marcas: [
        { slug: "ferrari", nome: "Ferrari" },
        { slug: "ducati", nome: "Ducati" },
        { slug: "porsche", nome: "Porsche" },
      ],
      slugCidade: "sao-paulo",
      nomeCidade: "São Paulo",
      paginasExistentes: new Set(["ferrari/sao-paulo", "porsche/curitiba"]),
      prefixo: "../../../",
    });
    expect(links).toEqual([
      {
        href: "../../../marca/ferrari/sao-paulo/",
        rotulo: "Ferrari em São Paulo",
      },
    ]);
    expect(
      linksMarcaCidadeDeExclusivosNoMunicipio({
        marcas: [{ slug: "ferrari", nome: "Ferrari" }],
        slugCidade: "sp",
        nomeCidade: "São Paulo",
        paginasExistentes: new Set(["ferrari/sp"]),
      }),
    ).toEqual([]);
  });

  it("secaoExclusivosCidade separa carros e motos sem misturar", () => {
    const secao = secaoExclusivosCidade({
      nomeCidade: "São Paulo",
      carros: [{ rotulo: "Ferrari 458", total: 32 }],
      motos: [{ rotulo: "Ducati Monster", total: 10 }],
    });
    expect(secao).not.toBeNull();
    expect(secao!.titulo).toBe("Veículos exclusivos em São Paulo");
    expect(secao!.subsecoes).toHaveLength(2);
    expect(secao!.subsecoes[0]!.titulo).toBe("Carros exclusivos");
    expect(secao!.subsecoes[1]!.titulo).toBe("Motos exclusivas");
    expect(
      secaoExclusivosCidade({ nomeCidade: "X", carros: [], motos: [] }),
    ).toBeNull();
  });
});

describe("cssPagina", () => {
  it("alinha o cabeçalho QUANTIDADE (th:last-child) à direita como os números", () => {
    const css = cssPagina();
    expect(css).toContain(".destaques th:last-child{text-align:right}");
    expect(css).toContain(
      ".destaques td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}",
    );
    expect(css).toContain(".numero-rotulo{");
    expect(css).toContain(".numero-valor{");
    expect(css).toContain(".kpi-lider{");
    expect(css).toContain(".kpi-lider-rotulo{");
    expect(css).toContain(".kpi-lider-valor{");
  });

  it("a.cta no modo escuro usa fundo mais escuro para contraste WCAG AA ≥ 4,5:1", () => {
    const css = cssPagina();
    // Links mantêm --accent claro (#3b82f6) no dark; o botão .cta usa --cta-bg
    // (#2563eb + #fff ≈ 5,17:1; o antigo var(--accent)/#3b82f6 + #fff ≈ 3,68:1 falhava AA).
    // --cta-bg evita a cascata quebrada em que .cta{background:#2563eb} vinha ANTES
    // da regra base .cta{background:var(--accent)} (mesma especificidade → base vencia).
    expect(css).toContain("--cta-bg:#1d4ed8");
    expect(css).toContain(
      "@media(prefers-color-scheme:dark){:root{--bg:#0b1220;--fg:#e2e8f0;--muted:#94a3b8;--card:#111827;--line:#1f2937;--accent:#3b82f6;--accent-fg:#fff;--cta-bg:#2563eb;--num:#93c5fd}}",
    );
    expect(css).toContain(
      ".cta{display:inline-block;background:var(--cta-bg);",
    );
    expect(css).not.toContain(".cta{background:var(--accent)");
    expect(css).not.toContain(".cta{background:#3b82f6");
    const idxCtaBgDark = css.indexOf("--cta-bg:#2563eb");
    const idxCtaRule = css.indexOf(
      ".cta{display:inline-block;background:var(--cta-bg)",
    );
    expect(idxCtaBgDark).toBeGreaterThan(-1);
    expect(idxCtaRule).toBeGreaterThan(-1);
    // Variável escura definida no :root dark; a regra .cta consome var(--cta-bg) depois.
    expect(idxCtaRule).toBeGreaterThan(idxCtaBgDark);
  });
});

describe("rotuloKpiPrimeiroColocado", () => {
  it("monta rótulo conciso com UF e métrica", () => {
    expect(rotuloKpiPrimeiroColocado("Afuá", "PA", "frota total")).toBe(
      "1º colocado: Afuá (PA) — frota total",
    );
    expect(rotuloKpiPrimeiroColocado("Maranhão", "MA", "frota total")).toBe(
      "1º colocado: Maranhão (MA) — frota total",
    );
    expect(rotuloKpiPrimeiroColocado("Volkswagen", null, "frota")).toBe(
      "1º colocado: Volkswagen — frota",
    );
  });
});

describe("montarHtmlPagina", () => {
  it("KPI Total de veículos usa o total do recorte; líder tem rótulo próprio", () => {
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo: "Marcas em SP — Quantos Carros",
      descricao: "Ranking de marcas em SP.",
      canonical: `${URL_BASE}/estado/sp/marcas/`,
      h1: "Marcas mais registradas em São Paulo (SP)",
      lead: "Frota oficial.",
      total: 36_271_895,
      kpiLider: {
        rotulo: "Volkswagen — líder no estado",
        total: 7_032_236,
      },
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctaHref: "../../../#/estado/sp/marcas",
      destaquesTitulo: "Principais marcas em São Paulo",
      destaques: [
        { rotulo: "Volkswagen", total: 7_032_236 },
        { rotulo: "Fiat", total: 5_000_000 },
      ],
      links: [{ href: "../", rotulo: "São Paulo" }],
      faq: [
        {
          pergunta: "Quais marcas têm mais carros em SP?",
          resposta: "Volkswagen lidera.",
        },
      ],
      datasetNome: "Marcas em SP",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    expect(numeroTotalVeiculos(html)).toBe(formatarNumero(36_271_895));
    expect(numeroTotalVeiculos(html)).not.toBe(formatarNumero(7_032_236));
    expect(html).toContain('aria-label="Total de veículos"');
    expect(temLegendaTotalVeiculos(html)).toBe(true);
    expect(html).toContain("Volkswagen — líder no estado");
    expect(numeroKpiLider(html)).toBe(formatarNumero(7_032_236));
    expect(html).toContain('class="kpi-lider-valor"');
    expect(html).not.toMatch(/class="numero-valor">7\.032\.236</);
    // Rodapé: frase natural para o leitor (auditoria Playwright v32).
    expect(html).toContain("Dados agregados oficiais da SENATRAN e do IBGE.");
    expect(html).not.toContain("sem inventar cruzamentos");
    expect(html).not.toContain("Números agregados —");
  });

  it("aceita rotuloNumero customizado no KPI .numero (aria-label = legenda)", () => {
    const rotulo = rotuloKpiPrimeiroColocado("Afuá", "PA", "frota total");
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: "Cidades com menos carros — Quantos Carros",
      descricao: "Ranking de menor frota.",
      canonical: `${URL_BASE}/rankings/cidades-menos-carros/`,
      h1: "Cidades com menos carros",
      lead: "Menores frotas.",
      total: 14,
      rotuloNumero: rotulo,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctaHref: "../../#/ranking/municipios",
      destaquesTitulo: "Top",
      destaques: [{ rotulo: "Afuá (PA)", total: 14 }],
      links: [{ href: "../", rotulo: "Rankings" }],
      faq: [
        {
          pergunta: "Qual cidade tem a menor frota?",
          resposta: "Afuá lidera com 14 veículos.",
        },
      ],
      datasetNome: "Menor frota",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    const kpi = kpiNumeroPrincipal(html);
    expect(kpi.rotulo).toBe(rotulo);
    expect(kpi.ariaLabel).toBe(rotulo);
    expect(kpi.ariaLabel).toBe(kpi.rotulo);
    expect(kpi.valor).toBe("14");
    expect(kpi.rotulo).not.toBe("Total de veículos");
    expect(html).not.toContain(
      '<span class="numero-rotulo">Total de veículos</span>',
    );
    expect(html).toContain(`aria-label="${escapeHtml(rotulo)}"`);
  });

  it("aceita valorNumeroTexto no KPI .numero-valor (em vez de formatarNumero(total))", () => {
    const rotulo = rotuloKpiPrimeiroColocado("Maranhão", "MA", "% de motos");
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: "Estados com maior proporção de motos — Quantos Carros",
      descricao: "Ranking por % de motos.",
      canonical: `${URL_BASE}/rankings/estados-proporcao-motos/`,
      h1: "Estados com maior proporção de motos",
      lead: "Participação de motocicletas.",
      total: 2_526_486,
      valorNumeroTexto: "49,11%",
      rotuloNumero: rotulo,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctaHref: "../../#/ranking/estados",
      destaquesTitulo: "Top",
      destaques: [
        {
          rotulo: "1. Maranhão (MA)",
          total: 2_526_486,
          quantidade: "49,11% · frota",
        },
      ],
      links: [{ href: "../", rotulo: "Rankings" }],
      faq: [
        {
          pergunta: "Qual estado tem maior proporção de motos?",
          resposta: "Maranhão lidera com 49,11%.",
        },
      ],
      datasetNome: "Proporção de motos",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    const kpi = kpiNumeroPrincipal(html);
    expect(kpi.valor).toBe("49,11%");
    expect(kpi.valor).toContain("%");
    expect(kpi.valor).not.toBe(formatarNumero(2_526_486));
    expect(kpi.rotulo).toBe(rotulo);
    expect(html).toContain('class="numero-valor">49,11%</span>');
  });

  it("inclui canonical, JSON-LD Dataset+FAQ+BreadcrumbList e CTA sem redirect", () => {
    const canonical = `${URL_BASE}/marca/ferrari/`;
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: "Quantas Ferrari existem no Brasil? – Quantos Carros",
      descricao: "Há 1.731 veículos da marca Ferrari no Brasil.",
      canonical,
      h1: "Quantas Ferrari existem no Brasil?",
      lead: "Frota oficial.",
      total: 1731,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctaHref: "../../#/marca/ferrari",
      destaquesTitulo: "Modelos",
      destaques: [{ rotulo: "458", total: 157 }],
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Ferrari", url: canonical },
      ],
      links: [{ href: "../../brasil/", rotulo: "Brasil" }],
      faq: [
        {
          pergunta: "Quantas Ferrari tem no Brasil?",
          resposta: "Há 1.731 veículos.",
        },
        {
          pergunta: "Fonte?",
          resposta: "SENATRAN.",
        },
      ],
      datasetNome: "Frota Ferrari",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/"',
    );
    expect(html).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(html).toContain("<h1>Quantas Ferrari existem no Brasil?</h1>");
    expect(html).toContain("1.731");
    expect(html).toContain("Abrir painel interativo completo →");
    expect(html).toContain('href="../../#/marca/ferrari"');
    expect(html).not.toMatch(/http-equiv=["']refresh/i);
    expect(html).not.toContain("location.replace");
    expect(html).not.toContain("window.location");

    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    expect(dados["@context"]).toBe("https://schema.org");
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("Dataset");
    expect(tipos).toContain("FAQPage");
    expect(tipos).toContain("ItemList");
    const dataset = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "Dataset",
    );
    expect(dataset.temporalCoverage).toBe("2026-10");
    expect(dataset.url).toBe(`${URL_BASE}/marca/ferrari/`);
    const itemList = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "ItemList",
    );
    expect(itemList.numberOfItems).toBe(1);
    expect(itemList.itemListElement[0].name).toBe("458");

    const { ultimo } = lerBreadcrumbList(html);
    expect(ultimo.item).toBe(canonical);
    expect(ultimo.name).toBe("Ferrari");
  });

  it("escapa HTML perigoso nos campos da página", () => {
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo: "<img src=x onerror=alert(1)>",
      descricao: '"><script>evil()</script>',
      canonical: `${URL_BASE}/brasil/`,
      h1: "<svg/onload=alert(1)>",
      lead: "ok",
      total: 1,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://example.com/?a=1&b=2",
      ctaHref: "../#/brasil",
      destaquesTitulo: "X",
      destaques: [{ rotulo: "<b>y</b>", total: 2 }],
      links: [],
      faq: [{ pergunta: "P?", resposta: "R<script>" }],
      datasetNome: "D",
      datasetDescricao: "D",
      temporalCoverage: "2026-10",
    });
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<svg/onload");
    expect(html).not.toContain("<b>y</b>");
    expect(html).toContain("&lt;img src=x");
    expect(html).toContain("&lt;b&gt;y&lt;/b&gt;");
  });

  it("monta página Marca × Estado com profundidade 3, secoesExtra e JSON-LD", () => {
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo: "Quantas Ferrari existem em São Paulo (SP)? — Quantos Carros",
      descricao: "Há 838 veículos Ferrari em São Paulo (SP).",
      canonical: `${URL_BASE}/marca/ferrari/sp/`,
      h1: "Quantas Ferrari existem em São Paulo (SP)?",
      lead: "Frota oficial.",
      total: 838,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctas: [
        {
          href: "../../../#/marca/ferrari",
          rotulo: "Abrir painel da marca Ferrari →",
        },
      ],
      destaquesTitulo: "Modelos",
      destaques: [{ rotulo: "458", total: 32 }],
      secoesExtra: [
        {
          titulo: "Cidades com mais Ferrari em São Paulo",
          links: [{ href: "../sao-paulo/", rotulo: "São Paulo (478)" }],
        },
      ],
      links: [
        { href: "../", rotulo: "Ferrari no Brasil" },
        { href: "../../../estado/sp/", rotulo: "Frota total em São Paulo" },
      ],
      faq: [
        {
          pergunta: "Quantas Ferrari tem em São Paulo?",
          resposta: "Há 838 veículos.",
        },
      ],
      datasetNome: "Frota Ferrari em São Paulo/SP",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/sp/"',
    );
    expect(html).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(html).toContain(".destaques th:last-child{text-align:right}");
    expect(html).toContain(
      "<h1>Quantas Ferrari existem em São Paulo (SP)?</h1>",
    );
    expect(html).toContain("838");
    expect(html).toContain("Cidades com mais Ferrari em São Paulo");
    expect(html).toContain('href="../sao-paulo/"');
    expect(html).toContain('href="../../../estado/sp/"');
    expect(html).not.toMatch(/\bNaN\b/);
    expect(html).not.toContain("undefined");

    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("Dataset");
    expect(tipos).toContain("FAQPage");
  });

  it("monta página Marca × Região com profundidade 4, CTAs e JSON-LD", () => {
    const html = montarHtmlPagina({
      profundidade: 4,
      titulo: "Quantas Ferrari existem no Sul? — Quantos Carros",
      descricao: "Há 120 veículos Ferrari no Sul.",
      canonical: `${URL_BASE}/marca/ferrari/regiao/sul/`,
      h1: "Quantas Ferrari existem no Sul?",
      lead: "Frota oficial.",
      total: 120,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctas: [
        {
          href: `../../../../${hashPesquisaMarcaRegiao("ferrari", "sul")}`,
          rotulo: "Pesquisar Ferrari no Sul →",
        },
        {
          href: "../../../../#/marca/ferrari",
          rotulo: "Abrir painel da marca Ferrari →",
        },
      ],
      destaquesTitulo: "Estados do Sul (Ferrari)",
      destaques: [
        { rotulo: "Paraná (PR)", total: 50 },
        { rotulo: "Santa Catarina (SC)", total: 40 },
      ],
      secoesExtra: [
        {
          titulo: "Estados do Sul com Ferrari",
          links: [{ href: "../../pr/", rotulo: "Paraná (PR) — 50" }],
        },
      ],
      links: [
        { href: "../../", rotulo: "Ferrari no Brasil" },
        { href: "../../../../regiao/sul/", rotulo: "Frota total no Sul" },
      ],
      faq: [
        {
          pergunta: "Quantas Ferrari tem no Sul?",
          resposta: "Há 120 veículos.",
        },
      ],
      datasetNome: "Frota Ferrari na região Sul",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Ferrari", url: `${URL_BASE}/marca/ferrari/` },
        { nome: "Sul", url: `${URL_BASE}/marca/ferrari/regiao/sul/` },
      ],
    });

    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/regiao/sul/"',
    );
    expect(html).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(html).toContain(".destaques th:last-child{text-align:right}");
    expect(html).toContain("<th>Quantidade</th>");
    expect(html).toContain("<h1>Quantas Ferrari existem no Sul?</h1>");
    expect(html).toContain("120");
    expect(html).toContain(
      'href="../../../../#/pesquisa?local=regiao:sul&amp;marca=ferrari"',
    );
    expect(html).toContain('href="../../../../#/marca/ferrari"');
    expect(html).toContain('href="../../../../regiao/sul/"');
    expect(html).toContain('href="../../pr/"');
    expect(html).not.toMatch(/\bNaN\b/);
    expect(html).not.toContain("undefined");
    expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);

    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("Dataset");
    expect(tipos).toContain("FAQPage");
    const { ultimo } = lerBreadcrumbList(html);
    expect(ultimo.item).toBe(`${URL_BASE}/marca/ferrari/regiao/sul/`);
  });

  it("monta página Marca × Cidade com profundidade 3, CTAs e JSON-LD", () => {
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo: "Quantas Ferrari existem em São Paulo (SP)? – Quantos Carros",
      descricao: "Há 478 veículos Ferrari em São Paulo.",
      canonical: `${URL_BASE}/marca/ferrari/sao-paulo/`,
      h1: "Quantas Ferrari existem em São Paulo (SP)?",
      lead: "Frota oficial.",
      total: 478,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctas: [
        {
          href: "../../../#/municipio/3550308/marcas",
          rotulo: "Abrir painel de São Paulo →",
        },
        {
          href: "../../../#/marca/ferrari",
          rotulo: "Abrir painel da marca Ferrari →",
        },
      ],
      destaquesTitulo: "Modelos",
      destaques: [{ rotulo: "458", total: 32 }],
      secaoExtra: {
        titulo: "Não deve aparecer vazio",
        links: [],
      },
      links: [
        { href: "../", rotulo: "Ferrari no Brasil" },
        {
          href: "../../../cidade/sao-paulo/",
          rotulo: "Frota total em São Paulo",
        },
      ],
      faq: [
        {
          pergunta: "Quantas Ferrari tem em São Paulo?",
          resposta: "Há 478 veículos.",
        },
      ],
      datasetNome: "Frota Ferrari em São Paulo",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    expect(html).toContain('href="../../../"');
    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/sao-paulo/"',
    );
    expect(html).toContain(
      "<h1>Quantas Ferrari existem em São Paulo (SP)?</h1>",
    );
    expect(html).toContain("478");
    expect(html).toContain('href="../../../#/municipio/3550308/marcas"');
    expect(html).toContain('href="../../../#/marca/ferrari"');
    expect(html).toContain('href="../"');
    expect(html).toContain('href="../../../cidade/sao-paulo/"');
    expect(html).not.toContain("Não deve aparecer vazio");
    expect(html).not.toMatch(/http-equiv=["']refresh/i);

    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("Dataset");
    expect(tipos).toContain("FAQPage");
    const faq = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "FAQPage",
    );
    expect(faq.mainEntity[0].name).toBe("Quantas Ferrari tem em São Paulo?");
  });
});

describe("montarSitemap", () => {
  it("gera XML válido com loc, lastmod e changefreq monthly", () => {
    const xml = montarSitemap(
      [
        { loc: `${URL_BASE}/`, priority: "1.0" },
        { loc: `${URL_BASE}/brasil/`, priority: "0.9" },
      ],
      "2026-11-23",
    );
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain(
      'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    );
    expect(xml).toContain(`<loc>${URL_BASE}/</loc>`);
    expect(xml).toContain(`<loc>${URL_BASE}/brasil/</loc>`);
    expect(xml).toContain("<lastmod>2026-11-23</lastmod>");
    expect(xml).toContain("<changefreq>monthly</changefreq>");
  });
});

describe("gerarSeoEstatico (integração leve)", () => {
  /** Saída compartilhada: uma única geração das páginas SEO para todos os its. */
  let dirDist: string;
  let stats: ReturnType<typeof gerarSeoEstatico>;

  beforeAll(() => {
    dirDist = mkdtempSync(join(tmpdir(), "qc-seo-"));
    stats = gerarSeoEstatico({
      dirDist,
      topCidades: 30,
      topMarcas: 20,
      topCidadesPorMarca: TOP_CIDADES_POR_MARCA,
      topEstadosPorMarca: 15,
      topModelos: 40,
      topModelosPorIconica: 2,
      topModelosPorLuxo: 8,
    });
  }, 60_000);

  afterAll(() => {
    rmSync(dirDist, { recursive: true, force: true });
  });

  it("cobertura de páginas (stats) dentro do orçamento SEO", () => {
    expect(stats.brasil).toBe(1);
    expect(stats.brasilTematicas).toBe(5);
    expect(stats.estados).toBe(27);
    expect(stats.estadoCombustivel).toBe(27);
    expect(stats.estadoCores).toBe(27);
    expect(stats.estadoAnoFabricacao).toBe(27);
    expect(stats.estadoTipos).toBe(27);
    expect(stats.estadoHistorico).toBe(27);
    expect(stats.estadoMarcas).toBe(27);
    expect(stats.estadoModelos).toBe(27);
    expect(stats.regioes).toBe(5);
    expect(stats.regiaoMarcas).toBe(5);
    expect(stats.regiaoModelos).toBe(5);
    expect(stats.regiaoCombustivel).toBe(5);
    expect(stats.regiaoCores).toBe(5);
    expect(stats.regiaoAnoFabricacao).toBe(5);
    expect(stats.regiaoTipos).toBe(5);
    expect(stats.regiaoHistorico).toBe(5);
    expect(stats.cidades).toBeGreaterThanOrEqual(27);
    expect(stats.marcas).toBeGreaterThanOrEqual(20);
    expect(stats.modelos).toBeGreaterThanOrEqual(40);
    expect(stats.modelos).toBeLessThanOrEqual(40 + 30 * 5);
    // Modelo × Estado: orçamento controlado ~150–220
    expect(stats.modeloEstados).toBeGreaterThanOrEqual(150);
    expect(stats.modeloEstados).toBeLessThanOrEqual(220);
    // Modelo × Cidade: orçamento controlado ~150–220 (slug ≠ UF)
    expect(stats.modeloCidades).toBeGreaterThanOrEqual(150);
    expect(stats.modeloCidades).toBeLessThanOrEqual(220);
    // Cobertura Marca × Cidade com teto ampliado (25 cidades/marca)
    expect(stats.marcaCidades).toBeGreaterThanOrEqual(
      TOP_CIDADES_POR_MARCA * 10,
    );
    expect(stats.marcaCidades).toBeLessThanOrEqual(35 * TOP_CIDADES_POR_MARCA);
    expect(stats.marcaEstados).toBeGreaterThanOrEqual(150);
    expect(stats.marcaEstados).toBeLessThanOrEqual(450);
    // Marca × Região: ~100–150 páginas (marcas curadas × 5 regiões com frota > 0)
    expect(stats.marcaRegioes).toBeGreaterThanOrEqual(100);
    expect(stats.marcaRegioes).toBeLessThanOrEqual(150);
  });

  it("páginas geradas não usam jargão interno «sem inventar cruzamentos»", () => {
    const comJargao: string[] = [];
    const visitar = (dir: string) => {
      for (const nome of readdirSync(dir)) {
        const caminho = join(dir, nome);
        if (statSync(caminho).isDirectory()) {
          visitar(caminho);
          continue;
        }
        if (!nome.endsWith(".html")) continue;
        const html = readFileSync(caminho, "utf8");
        if (html.includes("sem inventar cruzamentos")) {
          comJargao.push(caminho.slice(dirDist.length + 1));
        }
      }
    };
    visitar(dirDist);
    expect(comJargao).toEqual([]);
  });

  it("páginas geradas não vazam jargão interno de FAQ/notas (cruzamentos, meses, porte)", () => {
    const proibidos = [
      "sem cruzamentos artificiais",
      "sem inventar meses intermediários",
      "sem inventar filtros de porte",
    ] as const;
    const comJargao: { caminho: string; termo: string }[] = [];
    const visitar = (dir: string) => {
      for (const nome of readdirSync(dir)) {
        const caminho = join(dir, nome);
        if (statSync(caminho).isDirectory()) {
          visitar(caminho);
          continue;
        }
        if (!nome.endsWith(".html")) continue;
        const html = readFileSync(caminho, "utf8");
        for (const termo of proibidos) {
          if (html.includes(termo)) {
            comJargao.push({
              caminho: caminho.slice(dirDist.length + 1),
              termo,
            });
          }
        }
      }
    };
    visitar(dirDist);
    expect(comJargao).toEqual([]);
  });

  it("grava brasil, estado, cidade, marca, marca×cidade, marca×estado, marca×região, modelo×estado, modelo×cidade e sitemap com números reais", () => {
    const brasil = readFileSync(join(dirDist, "brasil/index.html"), "utf8");
    expect(brasil).toContain("Quantos carros tem no Brasil?");
    expect(brasil).toContain("Dados agregados oficiais da SENATRAN e do IBGE.");
    expect(brasil).not.toContain("sem inventar cruzamentos");
    expect(brasil).toMatch(/\d{1,3}(\.\d{3})+/); // número formatado
    expect(brasil).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/brasil/"',
    );
    expect(brasil).toContain("../#/brasil");
    expect(brasil).toContain("../regiao/nordeste/");
    expect(brasil).toContain("../regiao/sul/");
    expect(brasil).toContain("../regiao/norte/");
    expect(brasil).toContain("../regiao/sudeste/");
    expect(brasil).toContain("../regiao/centro-oeste/");
    expect(brasil).toContain("Regiões do Brasil");
    expect(brasil).toContain("Estados do Brasil");
    expect(brasil).toContain("Principais municípios");
    expect(brasil).toContain("Exclusivos, rankings e comparativos");
    // 27 UFs com link real /estado/<uf>/
    const ufsBrasil = [
      "ac",
      "al",
      "ap",
      "am",
      "ba",
      "ce",
      "df",
      "es",
      "go",
      "ma",
      "mt",
      "ms",
      "mg",
      "pa",
      "pb",
      "pr",
      "pe",
      "pi",
      "rj",
      "rn",
      "rs",
      "ro",
      "rr",
      "sc",
      "sp",
      "se",
      "to",
    ];
    expect(ufsBrasil).toHaveLength(27);
    for (const uf of ufsBrasil) {
      expect(brasil).toContain(`../estado/${uf}/`);
      expect(existsSync(join(dirDist, `estado/${uf}/index.html`))).toBe(true);
    }
    expect(brasil).toContain("../cidade/sao-paulo/");
    expect(brasil).toContain("../exclusivos/carros/");
    expect(brasil).toContain("../exclusivos/motos/");
    expect(brasil).toContain("../rankings/");
    expect(brasil).toContain("../comparar/");
    expect(brasil).toContain("Marcas, modelos e pesquisa");
    expect(brasil).toContain("../marcas/");
    expect(brasil).toContain("../modelos/");
    expect(brasil).toContain("../pesquisa/");
    expect(brasil).toContain("Distribuição da frota nacional");
    expect(brasil).toContain("combustivel/");
    expect(brasil).toContain("cores/");
    expect(brasil).toContain("ano-fabricacao/");
    expect(brasil).toContain("tipos-de-veiculos/");
    expect(brasil).toContain("historico/");
    expect(brasil).toContain("../#/brasil/historico");
    // Link discreto "Mapa do site" no rodapé — uma única vez
    expect(brasil).toContain('href="../mapa-do-site/"');
    expect(brasil).toContain(">Mapa do site</a>");
    expect([...brasil.matchAll(/href="\.\.\/mapa-do-site\/"/g)]).toHaveLength(
      1,
    );
    expect([...brasil.matchAll(/>Mapa do site<\/a>/g)]).toHaveLength(1);
    expect(brasil).not.toMatch(/http-equiv=["']refresh/i);
    expect(brasil).not.toMatch(/\bNaN\b/);
    expect(brasil).not.toContain("undefined");

    // ——— Regiões ———
    for (const slug of [
      "norte",
      "nordeste",
      "centro-oeste",
      "sudeste",
      "sul",
    ]) {
      const pathReg = join(dirDist, `regiao/${slug}/index.html`);
      expect(existsSync(pathReg)).toBe(true);
      const htmlReg = readFileSync(pathReg, "utf8");
      expect(htmlReg).toContain(`../../#/regiao/${slug}`);
      expect(htmlReg).toContain('href="marcas/"');
      expect(htmlReg).toContain('href="modelos/"');
      expect(htmlReg).toContain('href="combustivel/"');
      expect(htmlReg).toContain('href="cores/"');
      expect(htmlReg).toContain('href="ano-fabricacao/"');
      expect(htmlReg).toContain('href="tipos-de-veiculos/"');
      expect(htmlReg).toContain('href="historico/"');
      expect(htmlReg).toContain("Evolução histórica da frota");
      expect(htmlReg).not.toContain(`href="../../#/regiao/${slug}/historico"`);
      expect(
        existsSync(join(dirDist, `regiao/${slug}/historico/index.html`)),
      ).toBe(true);
      expect(htmlReg).toContain(
        `rel="canonical" href="https://codykoinabox.github.io/quantos-carros/regiao/${slug}/"`,
      );
      expect(htmlReg).toMatch(/\d{1,3}(\.\d{3})+/);
      expect(htmlReg).not.toMatch(/\bNaN\b/);
      expect(htmlReg).not.toContain("undefined");
      expect(htmlReg).not.toContain(NOME_SEM_MODELO_INFORMADO);
      const mReg = htmlReg.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mReg).not.toBeNull();
      const ldReg = JSON.parse(mReg![1]!);
      expect(
        ldReg["@graph"].some(
          (n: { "@type": string }) => n["@type"] === "Dataset",
        ),
      ).toBe(true);
      expect(
        ldReg["@graph"].some(
          (n: { "@type": string }) => n["@type"] === "FAQPage",
        ),
      ).toBe(true);
    }
    const nordeste = readFileSync(
      join(dirDist, "regiao/nordeste/index.html"),
      "utf8",
    );
    expect(nordeste).toContain("Quantos carros tem no Nordeste?");
    expect(nordeste).toContain("../../estado/ba/");
    expect(nordeste).toContain("Automóveis");
    expect(nordeste).toContain("Motocicletas");
    expect(nordeste).toContain("../../exclusivos/carros/regiao/nordeste/");
    expect(nordeste).toContain("../../exclusivos/motos/regiao/nordeste/");
    expect(nordeste).toContain("Carros exclusivos no Nordeste");
    expect(nordeste).toContain("Motos exclusivas no Nordeste");
    // Cross-links Marca × Região (volume + exclusivos separados)
    expect(nordeste).toContain("Marcas em destaque no Nordeste");
    expect(nordeste).toContain("../../marca/honda/regiao/nordeste/");
    expect(nordeste).toContain("Carros exclusivos por marca no Nordeste");
    expect(nordeste).toContain("../../marca/ferrari/regiao/nordeste/");
    expect(nordeste).toContain("Motos exclusivas por marca no Nordeste");
    expect(nordeste).toContain("../../marca/ducati/regiao/nordeste/");
    const hrefsMarcaRegNordeste = [
      ...nordeste.matchAll(
        /href="(\.\.\/\.\.\/marca\/[^"]+\/regiao\/nordeste\/)"/g,
      ),
    ].map((m) => m[1]!);
    expect(hrefsMarcaRegNordeste.length).toBeGreaterThan(0);
    for (const href of hrefsMarcaRegNordeste) {
      const rel = href.replace("../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }

    const sp = readFileSync(join(dirDist, "estado/sp/index.html"), "utf8");
    expect(sp).toContain("São Paulo");
    expect(sp).toContain("../../#/estado/sp");

    expect(existsSync(join(dirDist, "cidade/sao-paulo/index.html"))).toBe(true);
    const cidade = readFileSync(
      join(dirDist, "cidade/sao-paulo/index.html"),
      "utf8",
    );
    expect(cidade).toContain("3550308");
    expect(cidade).toContain("../../#/municipio/3550308");

    // Interlinking SEO: temas e exclusivos da UF (sem .json / "Painel #/")
    expect(cidade).toContain('href="../../estado/sp/"');
    expect(cidade).toContain('href="../../estado/sp/historico/"');
    expect(cidade).toContain(">Evolução da frota em São Paulo</a>");
    expect(cidade).toContain('href="../../estado/sp/combustivel/"');
    expect(cidade).toContain(">Frota por combustível</a>");
    expect(cidade).toContain('href="../../estado/sp/cores/"');
    expect(cidade).toContain(">Frota por cor</a>");
    expect(cidade).toContain('href="../../exclusivos/carros/sp/"');
    expect(cidade).toContain(">Carros exclusivos em São Paulo (SP)</a>");
    expect(cidade).toContain('href="../../exclusivos/motos/sp/"');
    expect(cidade).toContain(">Motos exclusivas em São Paulo (SP)</a>");
    expect(cidade).not.toContain("Painel #/");
    expect(cidade).not.toContain(".json");
    expect(existsSync(join(dirDist, "estado/sp/historico/index.html"))).toBe(
      true,
    );
    expect(existsSync(join(dirDist, "estado/sp/combustivel/index.html"))).toBe(
      true,
    );
    expect(existsSync(join(dirDist, "estado/sp/cores/index.html"))).toBe(true);
    expect(existsSync(join(dirDist, "exclusivos/carros/sp/index.html"))).toBe(
      true,
    );
    expect(existsSync(join(dirDist, "exclusivos/motos/sp/index.html"))).toBe(
      true,
    );
    // Rodapé (links relacionados) sem hrefs duplicados
    {
      const navsCid = [
        ...cidade.matchAll(
          /<nav class="links" aria-label="Links relacionados">([\s\S]*?)<\/nav>/g,
        ),
      ];
      expect(navsCid.length).toBeGreaterThanOrEqual(1);
      const rodapeCid = navsCid[navsCid.length - 1]![1]!;
      const hrefsRodapeCid = [...rodapeCid.matchAll(/href="([^"]+)"/g)].map(
        (m) => m[1]!,
      );
      expect(new Set(hrefsRodapeCid).size).toBe(hrefsRodapeCid.length);
      for (const href of [
        "../../estado/sp/historico/",
        "../../estado/sp/combustivel/",
        "../../estado/sp/cores/",
        "../../exclusivos/carros/sp/",
        "../../exclusivos/motos/sp/",
      ]) {
        expect(hrefsRodapeCid.filter((h) => h === href)).toHaveLength(1);
      }
    }

    // Exclusivos na cidade: carros ≠ motos, sem "Sem modelo informado"
    expect(cidade).toContain("Veículos exclusivos em São Paulo");
    expect(cidade).toContain("<h3>Carros exclusivos</h3>");
    expect(cidade).toContain("<h3>Motos exclusivas</h3>");
    expect(cidade).toContain("Ferrari");
    expect(cidade).toContain("Ducati");
    expect(cidade).not.toContain(NOME_SEM_MODELO_INFORMADO);
    // Páginas estáticas de exclusivos por cidade (mesmo slug de /cidade/)
    expect(cidade).toContain('href="../../exclusivos/carros/sao-paulo/"');
    expect(cidade).toContain(">Carros exclusivos em São Paulo</a>");
    expect(cidade).toContain('href="../../exclusivos/motos/sao-paulo/"');
    expect(cidade).toContain(">Motos exclusivas em São Paulo</a>");
    expect(
      existsSync(join(dirDist, "exclusivos/carros/sao-paulo/index.html")),
    ).toBe(true);
    expect(
      existsSync(join(dirDist, "exclusivos/motos/sao-paulo/index.html")),
    ).toBe(true);
    // Seções estritamente separadas (títulos distintos; sem total misturado)
    const idxCarrosExc = cidade.indexOf("<h3>Carros exclusivos</h3>");
    const idxMotosExc = cidade.indexOf("<h3>Motos exclusivas</h3>");
    expect(idxCarrosExc).toBeGreaterThan(0);
    expect(idxMotosExc).toBeGreaterThan(idxCarrosExc);

    // Links cruzados só para páginas Marca × Cidade realmente geradas
    expect(cidade).toContain("Marcas em São Paulo");
    expect(cidade).toContain('href="../../marca/ferrari/sao-paulo/"');
    expect(cidade).toContain('href="../../marca/porsche/sao-paulo/"');
    expect(
      existsSync(join(dirDist, "marca/ferrari/sao-paulo/index.html")),
    ).toBe(true);
    expect(
      existsSync(join(dirDist, "marca/porsche/sao-paulo/index.html")),
    ).toBe(true);
    const hrefsMarcaCid = [
      ...cidade.matchAll(/href="(\.\.\/\.\.\/marca\/[^"]+\/sao-paulo\/)"/g),
    ].map((m) => m[1]!);
    expect(hrefsMarcaCid.length).toBeGreaterThan(0);
    for (const href of hrefsMarcaCid) {
      const rel = href.replace("../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }

    // Outras /cidade/<slug>/: mesmos interlinks de UF (historico/combustivel/cores/exclusivos)
    for (const amostra of [
      { slug: "curitiba", uf: "pr", nomeUf: "Paraná" },
      { slug: "rio-de-janeiro", uf: "rj", nomeUf: "Rio de Janeiro" },
      { slug: "belo-horizonte", uf: "mg", nomeUf: "Minas Gerais" },
    ]) {
      const pathCid = join(dirDist, `cidade/${amostra.slug}/index.html`);
      if (!existsSync(pathCid)) continue;
      const htmlCid = readFileSync(pathCid, "utf8");
      expect(htmlCid).toContain(`href="../../estado/${amostra.uf}/historico/"`);
      expect(htmlCid).toContain(`>Evolução da frota em ${amostra.nomeUf}</a>`);
      expect(htmlCid).toContain(
        `href="../../estado/${amostra.uf}/combustivel/"`,
      );
      expect(htmlCid).toContain(`href="../../estado/${amostra.uf}/cores/"`);
      expect(htmlCid).toContain(
        `href="../../exclusivos/carros/${amostra.uf}/"`,
      );
      expect(htmlCid).toContain(`href="../../exclusivos/motos/${amostra.uf}/"`);
      expect(htmlCid).toContain(
        `>Carros exclusivos em ${amostra.nomeUf} (${amostra.uf.toUpperCase()})</a>`,
      );
      expect(htmlCid).toContain(
        `>Motos exclusivas em ${amostra.nomeUf} (${amostra.uf.toUpperCase()})</a>`,
      );
      expect(htmlCid).not.toContain("Painel #/");
      expect(htmlCid).not.toContain(".json");
      for (const rel of [
        `estado/${amostra.uf}/historico`,
        `estado/${amostra.uf}/combustivel`,
        `estado/${amostra.uf}/cores`,
        `exclusivos/carros/${amostra.uf}`,
        `exclusivos/motos/${amostra.uf}`,
      ]) {
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
      const navs = [
        ...htmlCid.matchAll(
          /<nav class="links" aria-label="Links relacionados">([\s\S]*?)<\/nav>/g,
        ),
      ];
      const rodape = navs[navs.length - 1]![1]!;
      const hrefs = [...rodape.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!);
      expect(new Set(hrefs).size).toBe(hrefs.length);
    }

    expect(existsSync(join(dirDist, "marca/ferrari/index.html"))).toBe(true);
    const ferrari = readFileSync(
      join(dirDist, "marca/ferrari/index.html"),
      "utf8",
    );
    expect(ferrari).toContain("Ferrari");
    expect(ferrari).toContain("../../#/marca/ferrari");
    expect(ferrari).not.toMatch(/\bNaN\b/);
    expect(ferrari).not.toContain("undefined");
    expect(ferrari).not.toContain(NOME_SEM_MODELO_INFORMADO);
    // total real do índice (não inventado)
    const indice = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/mm/indice.json"), "utf8"),
    );
    const i = indice.marcas.slug.indexOf("ferrari");
    const totalFerrari = indice.marcas.total[i] as number;
    expect(ferrari).toContain(formatarNumero(totalFerrari));
    const modelos = topModelosDaMarca(indice, i, 3);
    for (const m of modelos) {
      expect(ferrari).toContain(escapeHtml(m.nome));
    }
    // FAQ naturais com números verdadeiros (buscas tipo "quantas ferraris no brasil")
    const mFaqFerrari = ferrari.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mFaqFerrari).not.toBeNull();
    const ldFerrari = JSON.parse(mFaqFerrari![1]!);
    const faqFerrari = ldFerrari["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "FAQPage",
    );
    expect(faqFerrari).toBeTruthy();
    type FaqQ = { name: string; acceptedAnswer: { text: string } };
    const perguntasFerrari = (faqFerrari.mainEntity as FaqQ[]).map(
      (q) => q.name,
    );
    const respostasFerrari = (faqFerrari.mainEntity as FaqQ[]).map(
      (q) => q.acceptedAnswer.text,
    );
    expect(perguntasFerrari).toContain(
      "Quantos veículos da Ferrari existem no Brasil?",
    );
    expect(perguntasFerrari).toContain("Qual estado tem mais Ferrari?");
    expect(perguntasFerrari).toContain("Qual cidade tem mais Ferrari?");
    for (const texto of [...perguntasFerrari, ...respostasFerrari]) {
      expect(texto).not.toMatch(/\bNaN\b/);
      expect(texto).not.toContain("undefined");
      expect(texto).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(texto.length).toBeGreaterThan(0);
    }
    expect(
      respostasFerrari.some((t) => t.includes(formatarNumero(totalFerrari))),
    ).toBe(true);

    // Cross-links para TODAS as páginas geradas: Marca × Cidade, Estado, Região e Modelos
    expect(ferrari).toContain("Cidades com mais Ferrari");
    expect(ferrari).toContain("./sao-paulo/");
    expect(ferrari).toContain("São Paulo (SP)");
    expect(ferrari).toContain("Estados com mais Ferrari");
    expect(ferrari).toContain("./sp/");
    expect(ferrari).toContain("Regiões com Ferrari");
    expect(ferrari).toContain("./regiao/sul/");
    expect(ferrari).toContain("./regiao/sudeste/");
    expect(ferrari).toContain("Modelos Ferrari (páginas)");
    expect(ferrari).toContain("../../modelo/ferrari/");
    const hrefsRelFerrari = [
      ...ferrari.matchAll(/href="(\.\/[^"]+\/)"/g),
      ...ferrari.matchAll(/href="(\.\.\/\.\.\/modelo\/ferrari\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    expect(hrefsRelFerrari.length).toBeGreaterThan(0);
    for (const href of hrefsRelFerrari) {
      const rel = href.startsWith("./")
        ? join("marca/ferrari", href.slice(2))
        : href.replace("../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }
    // Todos os modelos Ferrari gerados neste build aparecem na página da marca
    const modelosFerrariGerados = readdirSync(
      join(dirDist, "modelo/ferrari"),
    ).filter((d) =>
      existsSync(join(dirDist, "modelo/ferrari", d, "index.html")),
    );
    expect(modelosFerrariGerados.length).toBeGreaterThan(0);
    for (const slugMod of modelosFerrariGerados) {
      expect(ferrari).toContain(`../../modelo/ferrari/${slugMod}/`);
    }

    // ——— Modelos ———
    expect(existsSync(join(dirDist, "modelo/volkswagen/gol/index.html"))).toBe(
      true,
    );
    const gol = readFileSync(
      join(dirDist, "modelo/volkswagen/gol/index.html"),
      "utf8",
    );
    expect(gol).toContain("Quantos Volkswagen Gol existem no Brasil?");
    expect(gol).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/modelo/volkswagen/gol/"',
    );
    expect(gol).toContain('href="../../../#/modelo/volkswagen/gol"');
    expect(gol).toContain('href="../../../marca/volkswagen/"');
    expect(gol).not.toMatch(/\bNaN\b/);
    expect(gol).not.toContain("undefined");
    expect(gol).not.toContain(NOME_SEM_MODELO_INFORMADO);
    // Links internos para estados: preferir Modelo × Estado quando existir
    expect(gol).toContain("Estados com Volkswagen Gol");
    expect(gol).toContain("./sp/");
    expect(
      existsSync(join(dirDist, "modelo/volkswagen/gol/sp/index.html")),
    ).toBe(true);
    const hrefsEstadoGol = [
      ...gol.matchAll(
        /href="(\.\/[a-z]{2}\/|\.\.\/\.\.\/\.\.\/estado\/[a-z]{2}\/)"/g,
      ),
    ].map((m) => m[1]!);
    expect(hrefsEstadoGol.length).toBeGreaterThan(0);
    for (const href of hrefsEstadoGol) {
      if (href.startsWith("./")) {
        expect(
          existsSync(
            join(dirDist, "modelo/volkswagen/gol", href, "index.html"),
          ),
        ).toBe(true);
      } else {
        const rel = href.replace("../../../", "");
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }
    // VW não é catálogo de exclusivos → sem seção dedicada de exclusivos
    expect(gol).not.toContain("<h2>Carros exclusivos</h2>");
    expect(gol).not.toContain("<h2>Motos exclusivas</h2>");
    const iGol = indice.modelos.slug.findIndex(
      (s: string, idx: number) =>
        s === "gol" &&
        indice.marcas.slug[indice.modelos.marca[idx]] === "volkswagen",
    );
    expect(iGol).toBeGreaterThanOrEqual(0);
    expect(gol).toContain(formatarNumero(indice.modelos.total[iGol] as number));
    const mGol = gol.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mGol).not.toBeNull();
    const ldGol = JSON.parse(mGol![1]!);
    expect(
      ldGol["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldGol["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    expect(existsSync(join(dirDist, "modelo/ferrari/488/index.html"))).toBe(
      true,
    );
    const f488 = readFileSync(
      join(dirDist, "modelo/ferrari/488/index.html"),
      "utf8",
    );
    expect(f488).toContain("Quantos Ferrari 488 existem no Brasil?");
    expect(f488).toContain("../../../#/modelo/ferrari/488");
    expect(f488).toContain('href="../../../marca/ferrari/"');
    // Catálogo de exclusivos: Ferrari → só carros (seção dedicada; nav geral pode ter ambos)
    expect(f488).toContain("<h2>Carros exclusivos</h2>");
    expect(f488).toContain('href="../../../exclusivos/carros/"');
    expect(f488).not.toContain("<h2>Motos exclusivas</h2>");
    expect(f488).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(f488).not.toMatch(/\bNaN\b/);
    expect(f488).not.toContain("undefined");
    // Estados com unidades do 488 → Modelo × Estado ou /estado/
    expect(f488).toContain("./sp/");
    const hrefsEstado488 = [
      ...f488.matchAll(
        /href="(\.\/[a-z]{2}\/|\.\.\/\.\.\/\.\.\/estado\/[a-z]{2}\/)"/g,
      ),
    ].map((m) => m[1]!);
    for (const href of hrefsEstado488) {
      if (href.startsWith("./")) {
        expect(
          existsSync(join(dirDist, "modelo/ferrari/488", href, "index.html")),
        ).toBe(true);
      } else {
        const rel = href.replace("../../../", "");
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }
    // Cidades com página Modelo × Cidade (slug ≠ UF de 2 letras)
    expect(f488).toMatch(/href="\.\/[a-z0-9-]{3,}\/"/);
    const hrefsCid488 = [...f488.matchAll(/href="(\.\/[a-z0-9-]{3,}\/)"/g)].map(
      (m) => m[1]!,
    );
    expect(hrefsCid488.length).toBeGreaterThan(0);
    for (const href of hrefsCid488) {
      const seg = href.slice(2, -1);
      expect(ehSlugUf(seg)).toBe(false);
      expect(
        existsSync(join(dirDist, "modelo/ferrari/488", seg, "index.html")),
      ).toBe(true);
    }

    // ——— Modelo × Estado ———
    expect(existsSync(join(dirDist, "modelo/porsche/911/sp/index.html"))).toBe(
      true,
    );
    const me911Sp = readFileSync(
      join(dirDist, "modelo/porsche/911/sp/index.html"),
      "utf8",
    );
    expect(me911Sp).toContain("Quantas Porsche 911 existem em São Paulo (SP)?");
    expect(me911Sp).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/modelo/porsche/911/sp/"',
    );
    expect(me911Sp).toContain('property="og:title"');
    expect(me911Sp).toContain('property="og:description"');
    expect(me911Sp).toContain('property="og:url"');
    expect(me911Sp).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(me911Sp).toContain(".destaques th:last-child{text-align:right}");
    expect(me911Sp).toContain("<th>Quantidade</th>");
    expect(me911Sp).toContain('href="../../../../#/modelo/porsche/911"');
    expect(me911Sp).toContain(
      'href="../../../../#/pesquisa?local=uf:sp&amp;marca=porsche"',
    );
    expect(me911Sp).toContain('href="../"');
    expect(me911Sp).toContain("../../../../cidade/");
    expect(me911Sp).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(me911Sp).not.toMatch(/\bNaN\b/);
    expect(me911Sp).not.toContain("undefined");
    expect(me911Sp).not.toMatch(/http-equiv=["']refresh/i);
    const me911Ld = me911Sp.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(me911Ld).not.toBeNull();
    const ld911 = JSON.parse(me911Ld![1]!);
    expect(
      ld911["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ld911["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    const { ultimo: ultimo911 } = lerBreadcrumbList(me911Sp);
    expect(ultimo911.item).toBe(`${URL_BASE}/modelo/porsche/911/sp/`);
    // Links internos estáticos existem
    const hrefs911 = [
      ...me911Sp.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
    ].map((m) => m[1]!);
    expect(hrefs911.length).toBeGreaterThan(0);
    for (const href of hrefs911) {
      if (href.includes("/#/")) continue;
      let rel = href;
      if (rel.startsWith("../../../../")) rel = rel.slice(12);
      else if (rel.startsWith("../"))
        rel = `modelo/porsche/911/${rel.slice(3)}`;
      rel = rel.replace(/\/$/, "");
      if (!rel) continue;
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }
    // Catálogo de exclusivos: Porsche → só carros
    expect(me911Sp).toContain("<h2>Carros exclusivos</h2>");
    expect(me911Sp).not.toContain("<h2>Motos exclusivas</h2>");

    expect(existsSync(join(dirDist, "modelo/ferrari/488/rj/index.html"))).toBe(
      true,
    );
    const me488Rj = readFileSync(
      join(dirDist, "modelo/ferrari/488/rj/index.html"),
      "utf8",
    );
    expect(me488Rj).toContain(
      "Quantas Ferrari 488 existem em Rio de Janeiro (RJ)?",
    );
    expect(me488Rj).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(me488Rj).toContain("<h2>Carros exclusivos</h2>");
    expect(me488Rj).not.toContain("<h2>Motos exclusivas</h2>");

    expect(existsSync(join(dirDist, "modelo/fiat/strada/mg/index.html"))).toBe(
      true,
    );
    const meStradaMg = readFileSync(
      join(dirDist, "modelo/fiat/strada/mg/index.html"),
      "utf8",
    );
    expect(meStradaMg).toContain(
      "Quantos Fiat Strada tem em Minas Gerais (MG)?",
    );
    expect(meStradaMg).toContain(
      'href="../../../../#/pesquisa?local=uf:mg&amp;marca=fiat"',
    );
    expect(meStradaMg).not.toContain(NOME_SEM_MODELO_INFORMADO);

    expect(existsSync(join(dirDist, "modelo/honda/cg/ba/index.html"))).toBe(
      true,
    );
    const meCgBa = readFileSync(
      join(dirDist, "modelo/honda/cg/ba/index.html"),
      "utf8",
    );
    expect(meCgBa).toContain("Quantos Honda CG tem em Bahia (BA)?");
    expect(meCgBa).toContain(
      'href="../../../../#/pesquisa?local=uf:ba&amp;marca=honda"',
    );
    expect(meCgBa).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(meCgBa).not.toContain("<h2>Motos exclusivas</h2>");
    expect(meCgBa).not.toContain("<h2>Carros exclusivos</h2>");

    // Nenhuma página Modelo × Estado com genérico RENAVAM
    const listarModeloEstado = (dir: string, base = ""): string[] => {
      const out: string[] = [];
      if (!existsSync(dir)) return out;
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const rel = base ? `${base}/${ent.name}` : ent.name;
        if (ent.isDirectory()) {
          out.push(...listarModeloEstado(join(dir, ent.name), rel));
        } else if (
          ent.name === "index.html" &&
          /^[^/]+\/[^/]+\/[a-z]{2}$/.test(base)
        ) {
          out.push(base);
        }
      }
      return out;
    };
    const pagesMe = listarModeloEstado(join(dirDist, "modelo"));
    expect(pagesMe.length).toBe(stats.modeloEstados);
    for (const rel of pagesMe) {
      expect(rel).not.toContain("sem-modelo-informado");
      const htmlMe = readFileSync(
        join(dirDist, "modelo", rel, "index.html"),
        "utf8",
      );
      expect(htmlMe).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(htmlMe).not.toMatch(/\bNaN\b/);
      expect(htmlMe).not.toContain("undefined");
    }

    // ——— Modelo × Cidade ———
    expect(
      existsSync(join(dirDist, "modelo/porsche/911/sao-paulo/index.html")),
    ).toBe(true);
    const mc911Sp = readFileSync(
      join(dirDist, "modelo/porsche/911/sao-paulo/index.html"),
      "utf8",
    );
    expect(mc911Sp).toContain("Quantas Porsche 911 existem em São Paulo (SP)?");
    expect(mc911Sp).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/modelo/porsche/911/sao-paulo/"',
    );
    expect(mc911Sp).toContain('property="og:title"');
    expect(mc911Sp).toContain('property="og:description"');
    expect(mc911Sp).toContain('property="og:url"');
    expect(mc911Sp).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(mc911Sp).toContain(".destaques th:last-child{text-align:right}");
    expect(mc911Sp).toContain("<th>Quantidade</th>");
    expect(mc911Sp).toContain('href="../../../../#/municipio/3550308/modelos"');
    expect(mc911Sp).toContain('href="../../../../#/modelo/porsche/911"');
    expect(mc911Sp).toContain(
      'href="../../../../#/pesquisa?local=municipio:3550308&amp;marca=porsche"',
    );
    expect(mc911Sp).toContain('href="../"');
    expect(mc911Sp).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(mc911Sp).not.toMatch(/\bNaN\b/);
    expect(mc911Sp).not.toContain("undefined");
    expect(mc911Sp).not.toMatch(/http-equiv=["']refresh/i);
    const mc911Ld = mc911Sp.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mc911Ld).not.toBeNull();
    const ldMc911 = JSON.parse(mc911Ld![1]!);
    expect(
      ldMc911["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldMc911["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    const { ultimo: ultimoMc911 } = lerBreadcrumbList(mc911Sp);
    expect(ultimoMc911.item).toBe(`${URL_BASE}/modelo/porsche/911/sao-paulo/`);
    // Links internos estáticos existem
    const hrefsMc911 = [
      ...mc911Sp.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
    ].map((m) => m[1]!);
    expect(hrefsMc911.length).toBeGreaterThan(0);
    for (const href of hrefsMc911) {
      if (href.includes("/#/")) continue;
      let rel = href;
      if (rel.startsWith("../../../../")) rel = rel.slice(12);
      else if (rel.startsWith("../../")) rel = `modelo/porsche/${rel.slice(6)}`;
      else if (rel.startsWith("../"))
        rel = `modelo/porsche/911/${rel.slice(3)}`;
      rel = rel.replace(/\/$/, "");
      if (!rel) continue;
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }
    expect(mc911Sp).toContain("<h2>Carros exclusivos</h2>");
    expect(mc911Sp).not.toContain("<h2>Motos exclusivas</h2>");

    // Cross-link no modelo nacional → cidade
    const p911 = readFileSync(
      join(dirDist, "modelo/porsche/911/index.html"),
      "utf8",
    );
    expect(p911).toContain("./sao-paulo/");
    expect(p911).toContain("Cidades com Porsche 911");

    // Cross-link no Modelo × Estado → cidade (quando existir)
    expect(me911Sp).toMatch(/href="\.\.\/sao-paulo\/"/);

    expect(
      existsSync(join(dirDist, "modelo/ferrari/488/sao-paulo/index.html")) ||
        existsSync(
          join(dirDist, "modelo/ferrari/488/rio-de-janeiro/index.html"),
        ) ||
        existsSync(join(dirDist, "modelo/ferrari/488/curitiba/index.html")),
    ).toBe(true);

    // Nenhuma página Modelo × Cidade com genérico / slug UF / NaN
    const listarModeloCidade = (dir: string, base = ""): string[] => {
      const out: string[] = [];
      if (!existsSync(dir)) return out;
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const rel = base ? `${base}/${ent.name}` : ent.name;
        if (ent.isDirectory()) {
          out.push(...listarModeloCidade(join(dir, ent.name), rel));
        } else if (
          ent.name === "index.html" &&
          /^[^/]+\/[^/]+\/[^/]+$/.test(base) &&
          !/^[^/]+\/[^/]+\/[a-z]{2}$/.test(base)
        ) {
          out.push(base);
        }
      }
      return out;
    };
    const pagesMcMod = listarModeloCidade(join(dirDist, "modelo"));
    expect(pagesMcMod.length).toBe(stats.modeloCidades);
    for (const rel of pagesMcMod) {
      const seg = rel.split("/")[2]!;
      expect(ehSlugUf(seg)).toBe(false);
      expect(rel).not.toContain("sem-modelo-informado");
      const htmlMc = readFileSync(
        join(dirDist, "modelo", rel, "index.html"),
        "utf8",
      );
      expect(htmlMc).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(htmlMc).not.toMatch(/\bNaN\b/);
      expect(htmlMc).not.toContain("undefined");
    }

    const mcPath = join(dirDist, "marca/ferrari/sao-paulo/index.html");
    expect(existsSync(mcPath)).toBe(true);
    const mc = readFileSync(mcPath, "utf8");
    expect(mc).toContain("Quantas Ferrari existem em São Paulo (SP)?");
    expect(mc).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/sao-paulo/"',
    );
    expect(mc).toContain("Quantas Ferrari tem em São Paulo?");
    expect(mc).toContain('href="../../../#/municipio/3550308/marcas"');
    expect(mc).toContain('href="../../../#/marca/ferrari"');
    expect(mc).toContain('href="../"');
    expect(mc).toContain('href="../../../cidade/sao-paulo/"');
    expect(mc).toContain("478"); // total real Ferrari em SP (cidade)
    // Cross-links para Modelo × Cidade da marca/cidade
    expect(mc).toContain("Modelos Ferrari em São Paulo (páginas)");
    expect(mc).toMatch(
      /href="\.\.\/\.\.\/\.\.\/modelo\/ferrari\/[^"]+\/sao-paulo\/"/,
    );
    const hrefsMcModelo = [
      ...mc.matchAll(
        /href="(\.\.\/\.\.\/\.\.\/modelo\/ferrari\/[^"]+\/sao-paulo\/)"/g,
      ),
    ].map((m) => m[1]!);
    expect(hrefsMcModelo.length).toBeGreaterThan(0);
    for (const href of hrefsMcModelo) {
      const rel = href.replace("../../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }
    expect(mc).not.toMatch(/http-equiv=["']refresh/i);

    const mJson = mc.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mJson).not.toBeNull();
    const ld = JSON.parse(mJson![1]!);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
    ).toBe(true);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
    ).toBe(true);

    // Marca × Estado: Ferrari em SP / Porsche em SC / Volkswagen em MG
    const meFerrariSp = join(dirDist, "marca/ferrari/sp/index.html");
    expect(existsSync(meFerrariSp)).toBe(true);
    const meSp = readFileSync(meFerrariSp, "utf8");
    expect(meSp).toContain("Quantas Ferrari existem em São Paulo (SP)?");
    expect(meSp).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/sp/"',
    );
    expect(meSp).toContain('property="og:title"');
    expect(meSp).toContain('property="og:description"');
    expect(meSp).toContain('property="og:url"');
    expect(meSp).toContain("838"); // total real Ferrari no estado SP
    expect(meSp).toContain('href="../../../#/marca/ferrari"');
    expect(meSp).toContain('href="../../../#/estado/sp/marcas"');
    expect(meSp).toContain('href="../../../estado/sp/"');
    expect(meSp).toContain('href="../"');
    // Cross-links para Modelo × Estado da marca/UF
    expect(meSp).toContain("Modelos Ferrari em São Paulo (páginas)");
    expect(meSp).toMatch(
      /href="\.\.\/\.\.\/\.\.\/modelo\/ferrari\/[^"]+\/sp\/"/,
    );
    expect(meSp).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(meSp).not.toMatch(/\bNaN\b/);
    expect(meSp).not.toContain("undefined");
    expect(meSp).not.toMatch(/http-equiv=["']refresh/i);
    const hrefsMeSpModelo = [
      ...meSp.matchAll(
        /href="(\.\.\/\.\.\/\.\.\/modelo\/ferrari\/[^"]+\/sp\/)"/g,
      ),
    ].map((m) => m[1]!);
    expect(hrefsMeSpModelo.length).toBeGreaterThan(0);
    for (const href of hrefsMeSpModelo) {
      const rel = href.replace("../../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }
    const meSpLd = meSp.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(meSpLd).not.toBeNull();
    const ldMeSp = JSON.parse(meSpLd![1]!);
    expect(
      ldMeSp["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldMeSp["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    expect(existsSync(join(dirDist, "marca/porsche/sc/index.html"))).toBe(true);
    const mePorscheSc = readFileSync(
      join(dirDist, "marca/porsche/sc/index.html"),
      "utf8",
    );
    expect(mePorscheSc).toContain(
      "Quantas Porsche existem em Santa Catarina (SC)?",
    );
    expect(mePorscheSc).not.toContain(NOME_SEM_MODELO_INFORMADO);

    expect(existsSync(join(dirDist, "marca/volkswagen/mg/index.html"))).toBe(
      true,
    );
    const meVwMg = readFileSync(
      join(dirDist, "marca/volkswagen/mg/index.html"),
      "utf8",
    );
    expect(meVwMg).toContain("Frota Volkswagen em Minas Gerais (MG)");
    expect(meVwMg).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/volkswagen/mg/"',
    );
    expect(meVwMg).toContain(
      "Quantos carros da Volkswagen tem em Minas Gerais?",
    );
    expect(meVwMg).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(meVwMg).not.toMatch(/\bNaN\b/);
    expect(meVwMg).not.toContain("undefined");

    // Marca × Região: Ferrari no Sul / Porsche no Sudeste / Toyota no Centro-Oeste / Ducati no Nordeste
    const mrFerrariSul = join(dirDist, "marca/ferrari/regiao/sul/index.html");
    expect(existsSync(mrFerrariSul)).toBe(true);
    const mrSul = readFileSync(mrFerrariSul, "utf8");
    expect(mrSul).toContain("Quantas Ferrari existem no Sul?");
    expect(mrSul).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/regiao/sul/"',
    );
    expect(mrSul).toContain('property="og:title"');
    expect(mrSul).toContain('property="og:description"');
    expect(mrSul).toContain('property="og:url"');
    expect(mrSul).toContain(
      '<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">',
    );
    expect(mrSul).toContain(".destaques th:last-child{text-align:right}");
    expect(mrSul).toContain("<th>Quantidade</th>");
    expect(mrSul).toContain(
      'href="../../../../#/pesquisa?local=regiao:sul&amp;marca=ferrari"',
    );
    expect(mrSul).toContain('href="../../../../#/marca/ferrari"');
    expect(mrSul).toContain('href="../../../../regiao/sul/"');
    expect(mrSul).toContain('href="../../"');
    expect(mrSul).toContain("Estados do Sul com Ferrari");
    expect(mrSul).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(mrSul).not.toMatch(/\bNaN\b/);
    expect(mrSul).not.toContain("undefined");
    expect(mrSul).not.toMatch(/http-equiv=["']refresh/i);
    const mrSulLd = mrSul.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mrSulLd).not.toBeNull();
    const ldMrSul = JSON.parse(mrSulLd![1]!);
    expect(
      ldMrSul["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldMrSul["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    const { ultimo: ultimoMrSul } = lerBreadcrumbList(mrSul);
    expect(ultimoMrSul.item).toBe(`${URL_BASE}/marca/ferrari/regiao/sul/`);
    // Links internos estáticos da página Marca × Região existem
    const hrefsMrSul = [
      ...mrSul.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
    ].map((m) => m[1]!);
    expect(hrefsMrSul.length).toBeGreaterThan(0);
    for (const href of hrefsMrSul) {
      if (href.includes("/#/")) continue;
      let rel = href;
      if (rel.startsWith("../../../../")) rel = rel.slice(12);
      else if (rel.startsWith("../../")) rel = `marca/ferrari/${rel.slice(6)}`;
      else if (rel.startsWith("../"))
        rel = `marca/ferrari/regiao/${rel.slice(3)}`;
      rel = rel.replace(/\/$/, "");
      if (!rel) continue;
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }

    expect(
      existsSync(join(dirDist, "marca/porsche/regiao/sudeste/index.html")),
    ).toBe(true);
    const mrPorscheSe = readFileSync(
      join(dirDist, "marca/porsche/regiao/sudeste/index.html"),
      "utf8",
    );
    expect(mrPorscheSe).toContain("Quantas Porsche existem no Sudeste?");
    expect(mrPorscheSe).not.toContain(NOME_SEM_MODELO_INFORMADO);

    expect(
      existsSync(join(dirDist, "marca/toyota/regiao/centro-oeste/index.html")),
    ).toBe(true);
    const mrToyotaCo = readFileSync(
      join(dirDist, "marca/toyota/regiao/centro-oeste/index.html"),
      "utf8",
    );
    expect(mrToyotaCo).toContain("Quantos carros Toyota tem no Centro-Oeste?");
    expect(mrToyotaCo).toContain(
      'href="../../../../#/pesquisa?local=regiao:centro-oeste&amp;marca=toyota"',
    );
    expect(mrToyotaCo).not.toContain(NOME_SEM_MODELO_INFORMADO);

    expect(
      existsSync(join(dirDist, "marca/ducati/regiao/nordeste/index.html")),
    ).toBe(true);
    const mrDucatiNe = readFileSync(
      join(dirDist, "marca/ducati/regiao/nordeste/index.html"),
      "utf8",
    );
    expect(mrDucatiNe).toContain("Quantas motos Ducati tem no Nordeste?");
    expect(mrDucatiNe).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(mrDucatiNe).not.toMatch(/\bNaN\b/);

    // Cross-links em /estado/sp/: Marca×Estado, municípios, região, marcas, combustível, cores, ano-fabricacao, tipos e exclusivos
    expect(sp).toContain("../../marca/ferrari/sp/");
    expect(sp).toMatch(/Marcas em destaque/);
    expect(sp).toContain("Principais municípios em São Paulo");
    expect(sp).toContain("../../cidade/sao-paulo/");
    expect(sp).toContain("../../regiao/sudeste/");
    expect(sp).toContain('href="marcas/"');
    expect(sp).toContain(">Marcas mais registradas</a>");
    expect(sp).toContain('href="combustivel/"');
    expect(sp).toContain(">Frota por combustível</a>");
    expect(sp).toContain('href="cores/"');
    expect(sp).toContain(">Frota por cor</a>");
    expect(sp).toContain('href="ano-fabricacao/"');
    expect(sp).toContain(">Frota por ano de fabricação</a>");
    expect(sp).toContain('href="tipos-de-veiculos/"');
    expect(sp).toContain(">Frota por tipo de veículo</a>");
    expect(sp).toContain('href="historico/"');
    expect(sp).toContain(">Evolução histórica da frota</a>");
    expect(sp).toContain("../../exclusivos/carros/sp/");
    expect(sp).toContain("../../exclusivos/motos/sp/");
    expect(sp).toContain(">Carros exclusivos</a>");
    expect(sp).toContain(">Motos exclusivas</a>");
    expect(sp).not.toMatch(/\bNaN\b/);
    expect(sp).not.toContain("undefined");
    expect(sp).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(existsSync(join(dirDist, "estado/sp/marcas/index.html"))).toBe(true);
    expect(existsSync(join(dirDist, "estado/sp/modelos/index.html"))).toBe(
      true,
    );
    expect(existsSync(join(dirDist, "estado/sp/combustivel/index.html"))).toBe(
      true,
    );
    expect(existsSync(join(dirDist, "estado/sp/cores/index.html"))).toBe(true);
    expect(
      existsSync(join(dirDist, "estado/sp/ano-fabricacao/index.html")),
    ).toBe(true);
    expect(
      existsSync(join(dirDist, "estado/sp/tipos-de-veiculos/index.html")),
    ).toBe(true);
    expect(existsSync(join(dirDist, "estado/sp/historico/index.html"))).toBe(
      true,
    );
    // Todos os alvos internos estáticos existem no output gerado
    const hrefsEstadoSp = [
      ...sp.matchAll(/href="(\.\.\/\.\.\/[^"#][^"]*)"/g),
    ].map((m) => m[1]!);
    expect(hrefsEstadoSp.length).toBeGreaterThan(0);
    for (const href of hrefsEstadoSp) {
      const rel = href.replace(/^\.\.\/\.\.\//, "").replace(/\/$/, "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }

    const sc = readFileSync(join(dirDist, "estado/sc/index.html"), "utf8");
    expect(sc).toContain("Santa Catarina");
    expect(sc).toContain("../../regiao/sul/");
    expect(sc).toContain("../../exclusivos/carros/sc/");
    expect(sc).toContain("../../exclusivos/motos/sc/");
    expect(sc).toContain(">Carros exclusivos</a>");
    expect(sc).toContain(">Motos exclusivas</a>");
    expect(sc).toContain("Principais municípios em Santa Catarina");
    const hrefsEstadoSc = [
      ...sc.matchAll(/href="(\.\.\/\.\.\/[^"#][^"]*)"/g),
    ].map((m) => m[1]!);
    for (const href of hrefsEstadoSc) {
      const rel = href.replace(/^\.\.\/\.\.\//, "").replace(/\/$/, "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }

    // BYD × Brasília (busca real típica)
    expect(existsSync(join(dirDist, "marca/byd/brasilia/index.html"))).toBe(
      true,
    );
    const byd = readFileSync(
      join(dirDist, "marca/byd/brasilia/index.html"),
      "utf8",
    );
    expect(byd).toContain("Quantas BYD existem em Brasília (DF)?");
    expect(byd).toContain("Quantas BYD tem em Brasília?");

    // Lamborghini vem de outras-N.json — ainda assim gera páginas
    expect(existsSync(join(dirDist, "marca/lamborghini/index.html"))).toBe(
      true,
    );
    const lambo = readFileSync(
      join(dirDist, "marca/lamborghini/index.html"),
      "utf8",
    );
    expect(lambo).toContain("Cidades com mais Lamborghini");

    const sitemap = readFileSync(join(dirDist, "sitemap.xml"), "utf8");
    expect(sitemap).toContain(`${URL_BASE}/brasil/`);
    expect(sitemap).toContain(`${URL_BASE}/brasil/combustivel/`);
    expect(sitemap).toContain(`${URL_BASE}/brasil/cores/`);
    expect(sitemap).toContain(`${URL_BASE}/brasil/ano-fabricacao/`);
    expect(sitemap).toContain(`${URL_BASE}/brasil/tipos-de-veiculos/`);
    expect(sitemap).toContain(`${URL_BASE}/brasil/historico/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/combustivel/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/rj/combustivel/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/pr/combustivel/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/cores/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/rj/cores/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/pr/cores/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/ano-fabricacao/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/rj/ano-fabricacao/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/pr/ano-fabricacao/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/tipos-de-veiculos/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/rj/tipos-de-veiculos/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/pr/tipos-de-veiculos/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/historico/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/rj/historico/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/pr/historico/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/marcas/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/rj/marcas/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/pr/marcas/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/modelos/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/rj/modelos/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/pr/modelos/`);
    for (const uf of ufsBrasil) {
      expect(sitemap).toContain(`${URL_BASE}/estado/${uf}/combustivel/`);
      expect(sitemap).toContain(`${URL_BASE}/estado/${uf}/cores/`);
      expect(sitemap).toContain(`${URL_BASE}/estado/${uf}/ano-fabricacao/`);
      expect(sitemap).toContain(`${URL_BASE}/estado/${uf}/tipos-de-veiculos/`);
      expect(sitemap).toContain(`${URL_BASE}/estado/${uf}/historico/`);
      expect(sitemap).toContain(`${URL_BASE}/estado/${uf}/marcas/`);
      expect(sitemap).toContain(`${URL_BASE}/estado/${uf}/modelos/`);
    }
    expect(sitemap).toContain(`${URL_BASE}/cidade/sao-paulo/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ferrari/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ferrari/sao-paulo/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ferrari/sp/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ferrari/regiao/sul/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/porsche/regiao/sudeste/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/toyota/regiao/centro-oeste/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ducati/regiao/nordeste/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/porsche/sc/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/volkswagen/mg/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/byd/brasilia/`);
    expect(sitemap).toContain(`${URL_BASE}/regiao/nordeste/`);
    expect(sitemap).toContain(`${URL_BASE}/regiao/sul/`);
    expect(sitemap).toContain(`${URL_BASE}/regiao/centro-oeste/`);
    for (const r of REGIOES) {
      expect(sitemap).toContain(`${URL_BASE}/regiao/${r.slug}/marcas/`);
      expect(sitemap).toContain(`${URL_BASE}/regiao/${r.slug}/modelos/`);
      expect(sitemap).toContain(`${URL_BASE}/regiao/${r.slug}/combustivel/`);
      expect(sitemap).toContain(`${URL_BASE}/regiao/${r.slug}/cores/`);
      expect(sitemap).toContain(`${URL_BASE}/regiao/${r.slug}/ano-fabricacao/`);
      expect(sitemap).toContain(
        `${URL_BASE}/regiao/${r.slug}/tipos-de-veiculos/`,
      );
      expect(sitemap).toContain(`${URL_BASE}/regiao/${r.slug}/historico/`);
    }
    expect(sitemap).toContain(`${URL_BASE}/modelo/volkswagen/gol/`);
    expect(sitemap).toContain(`${URL_BASE}/modelo/ferrari/488/`);
    expect(sitemap).toContain(`${URL_BASE}/modelo/porsche/911/sp/`);
    expect(sitemap).toContain(`${URL_BASE}/modelo/ferrari/488/rj/`);
    expect(sitemap).toContain(`${URL_BASE}/modelo/fiat/strada/mg/`);
    expect(sitemap).toContain(`${URL_BASE}/modelo/honda/cg/ba/`);
    expect(sitemap).toContain(`${URL_BASE}/modelo/porsche/911/sao-paulo/`);
    expect(sitemap).toContain(`${URL_BASE}/exclusivos/carros/`);
    expect(sitemap).toContain(`${URL_BASE}/exclusivos/motos/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-mais-carros/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-maior-frota/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-carros-exclusivos/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-motos-exclusivas/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-menos-carros/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/carros-por-habitante/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-mais-carros/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-maior-frota/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-carros-exclusivos/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-menos-carros/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-carros-por-habitante/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-proporcao-carros/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-proporcao-carros/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-veiculos-por-habitante/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-veiculos-por-habitante/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-mais-motos/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/motos-por-habitante/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-mais-motos/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-motos-exclusivas/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-motos-por-habitante/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-proporcao-motos/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-proporcao-motos/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-mais-caminhoes/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-mais-caminhoes/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-proporcao-caminhoes/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-proporcao-caminhoes/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-proporcao-caminhonetes/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-proporcao-caminhonetes/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-mais-caminhonetes/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-mais-caminhonetes/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-mais-onibus/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-mais-onibus/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-proporcao-onibus/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-proporcao-onibus/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-veiculos-eletricos/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-veiculos-eletricos/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-proporcao-eletricos/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-proporcao-eletricos/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-proporcao-diesel/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-proporcao-flex/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-proporcao-gasolina/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-proporcao-gasolina/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-proporcao-flex/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-proporcao-diesel/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-crescimento-frota/`,
    );
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-crescimento-frota/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/estados-frota-mais-nova/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/estados-frota-mais-antiga/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/cidades-frota-mais-nova/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/cidades-frota-mais-antiga/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/marcas-mais-registradas/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/marcas-carros-exclusivos/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/marcas-motos-exclusivas/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/modelos-mais-registrados/`);
    expect(sitemap).toContain(
      `${URL_BASE}/rankings/modelos-carros-exclusivos/`,
    );
    expect(sitemap).toContain(`${URL_BASE}/rankings/modelos-motos-exclusivas/`);
    expect(sitemap).toContain(`${URL_BASE}/comparar/`);
    expect(sitemap).toContain(`${URL_BASE}/marcas/`);
    expect(sitemap).toContain(`${URL_BASE}/modelos/`);
    expect(sitemap).toContain(`${URL_BASE}/pesquisa/`);
    expect(sitemap).toContain(`${URL_BASE}/mapa-do-site/`);
    expect(sitemap).toContain("<changefreq>monthly</changefreq>");
    expect(sitemap).toContain(`<lastmod>${stats.lastmod}</lastmod>`);
    // sem duplicatas de loc
    const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(new Set(locs).size).toBe(locs.length);
    const locsMarcaEstado = locs.filter((loc) =>
      /\/marca\/[^/]+\/[a-z]{2}\/$/.test(loc ?? ""),
    );
    expect(locsMarcaEstado.length).toBe(stats.marcaEstados);
    const locsMarcaRegiao = locs.filter((loc) =>
      /\/marca\/[^/]+\/regiao\/[^/]+\/$/.test(loc ?? ""),
    );
    expect(locsMarcaRegiao.length).toBe(stats.marcaRegioes);
    expect(
      locs.filter((l) => /\/quantos-carros\/regiao\/[^/]+\/$/.test(l ?? ""))
        .length,
    ).toBe(5);
    expect(
      locs.filter((l) =>
        /\/quantos-carros\/regiao\/[^/]+\/marcas\/$/.test(l ?? ""),
      ).length,
    ).toBe(5);
    expect(
      locs.filter((l) =>
        /\/quantos-carros\/regiao\/[^/]+\/modelos\/$/.test(l ?? ""),
      ).length,
    ).toBe(5);
    expect(
      locs.filter((l) =>
        /\/quantos-carros\/regiao\/[^/]+\/combustivel\/$/.test(l ?? ""),
      ).length,
    ).toBe(5);
    expect(
      locs.filter((l) =>
        /\/quantos-carros\/regiao\/[^/]+\/cores\/$/.test(l ?? ""),
      ).length,
    ).toBe(5);
    expect(
      locs.filter((l) =>
        /\/quantos-carros\/regiao\/[^/]+\/ano-fabricacao\/$/.test(l ?? ""),
      ).length,
    ).toBe(5);
    expect(
      locs.filter((l) =>
        /\/quantos-carros\/regiao\/[^/]+\/tipos-de-veiculos\/$/.test(l ?? ""),
      ).length,
    ).toBe(5);
    expect(
      locs.filter((l) =>
        /\/quantos-carros\/regiao\/[^/]+\/historico\/$/.test(l ?? ""),
      ).length,
    ).toBe(5);
    expect(stats.regiaoMarcas).toBe(5);
    expect(stats.regiaoModelos).toBe(5);
    expect(stats.regiaoCombustivel).toBe(5);
    expect(stats.regiaoCores).toBe(5);
    expect(stats.regiaoAnoFabricacao).toBe(5);
    expect(stats.regiaoTipos).toBe(5);
    expect(stats.regiaoHistorico).toBe(5);
    expect(
      locs.filter((l) => l?.includes("/exclusivos/carros/regiao/")).length,
    ).toBe(5);
    expect(
      locs.filter((l) => l?.includes("/exclusivos/motos/regiao/")).length,
    ).toBe(5);
    expect(locs.filter((l) => l?.includes("/modelo/")).length).toBe(
      stats.modelos + stats.modeloEstados + stats.modeloCidades,
    );
    const locsModeloEstado = locs.filter((loc) =>
      /\/modelo\/[^/]+\/[^/]+\/[a-z]{2}\/$/.test(loc ?? ""),
    );
    expect(locsModeloEstado.length).toBe(stats.modeloEstados);
    expect(
      locs.filter((l) => /\/marca\/[^/]+\/[^/]+\/$/.test(l ?? "")).length,
    ).toBe(stats.marcaCidades + stats.marcaEstados);
    // sitemap 100% sincronizado com todos os index.html gerados
    const listarIndexRel = (dir: string, base = ""): string[] => {
      const out: string[] = [];
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const rel = base ? `${base}/${ent.name}` : ent.name;
        if (ent.isDirectory()) {
          out.push(...listarIndexRel(join(dir, ent.name), rel));
        } else if (ent.name === "index.html") {
          out.push(`${URL_BASE}/${base ? `${base}/` : ""}`);
        }
      }
      return out;
    };
    const urlsHtml = listarIndexRel(dirDist);
    const locsPaginas = locs.filter((l) => l !== `${URL_BASE}/`);
    expect(new Set(urlsHtml)).toEqual(new Set(locsPaginas));

    // ——— Alta intenção: hubs + 10 regiões + 54 UFs + top cidades (≤50) ———
    expect(stats.exclusivosCarrosRegiao).toBe(5);
    expect(stats.exclusivosMotosRegiao).toBe(5);
    expect(stats.exclusivosCarrosUf).toBe(27);
    expect(stats.exclusivosMotosUf).toBe(27);
    expect(stats.exclusivosCarrosCid).toBeGreaterThan(0);
    expect(stats.exclusivosCarrosCid).toBeLessThanOrEqual(
      TOP_CIDADES_EXCLUSIVOS,
    );
    expect(stats.exclusivosMotosCid).toBeGreaterThan(0);
    expect(stats.exclusivosMotosCid).toBeLessThanOrEqual(
      TOP_CIDADES_EXCLUSIVOS,
    );
    expect(stats.exclusivosCarros).toBe(1 + 5 + 27 + stats.exclusivosCarrosCid);
    expect(stats.exclusivosMotos).toBe(1 + 5 + 27 + stats.exclusivosMotosCid);
    expect(stats.rankings).toBe(57);
    expect(stats.comparar).toBe(1);
    expect(stats.hubMarcas).toBe(1);
    expect(stats.hubModelos).toBe(1);
    expect(stats.hubPesquisa).toBe(1);
    expect(stats.mapaDoSite).toBe(1);

    const excCarros = readFileSync(
      join(dirDist, "exclusivos/carros/index.html"),
      "utf8",
    );
    expect(excCarros).toContain(
      "Carros exclusivos e raros no Brasil — Frota SENATRAN | Quantos Carros",
    );
    expect(excCarros).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/carros/"',
    );
    expect(excCarros).toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_CARROS}"`,
    );
    expect(excCarros).not.toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_MOTOS}"`,
    );
    expect(excCarros).toContain("Ferrari");
    expect(excCarros).toContain("Carros exclusivos por região");
    expect(excCarros).toContain("Carros exclusivos por estado");
    expect(excCarros).toContain("Principais cidades com carros exclusivos");
    expect(excCarros).toContain("Rankings de carros exclusivos");
    expect(excCarros).toContain(
      'href="../../rankings/marcas-carros-exclusivos/"',
    );
    expect(excCarros).toContain(
      'href="../../rankings/modelos-carros-exclusivos/"',
    );
    expect(excCarros).toContain(
      'href="../../rankings/cidades-carros-exclusivos/"',
    );
    expect(excCarros).toContain(
      'href="../../rankings/estados-carros-exclusivos/"',
    );
    expect(excCarros).toContain("Carros exclusivos por marca e cidade");
    expect(excCarros).toContain("../../brasil/historico/");
    expect(excCarros).toContain(">Evolução histórica no Brasil</a>");
    expect(excCarros).toContain('href="../motos/"');
    expect(excCarros).not.toContain("Painel #/");
    expect(excCarros).not.toContain("public/data/");
    expect(excCarros).not.toContain(".json");
    for (const r of REGIOES) {
      expect(excCarros).toContain(`href="./regiao/${r.slug}/"`);
      expect(
        existsSync(
          join(dirDist, `exclusivos/carros/regiao/${r.slug}/index.html`),
        ),
      ).toBe(true);
      expect(sitemap).toContain(
        `${URL_BASE}/exclusivos/carros/regiao/${r.slug}/`,
      );
    }
    expect(excCarros).toContain('href="./sao-paulo/"');
    expect(excCarros).toContain('href="../../marca/ferrari/sao-paulo/"');
    expect(excCarros).toContain('href="../../marca/porsche/sao-paulo/"');
    expect(excCarros).not.toContain('href="../../marca/ducati/');
    expect(excCarros).not.toContain('href="../../marca/harley-davidson/');
    expect(excCarros).not.toMatch(/<td>Ducati<\/td>/);
    expect(excCarros).not.toMatch(/<td>Harley-Davidson<\/td>/);
    expect(excCarros).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(brasil).toContain("../exclusivos/carros/");
    for (const uf of ufsBrasil) {
      expect(excCarros).toContain(`href="./${uf}/"`);
      expect(
        existsSync(join(dirDist, `exclusivos/carros/${uf}/index.html`)),
      ).toBe(true);
      expect(sitemap).toContain(`${URL_BASE}/exclusivos/carros/${uf}/`);
    }
    // Links do hub para páginas de cidade existem e não colidem com UF
    const blocoCidCarros = excCarros.match(
      /<h2>Principais cidades com carros exclusivos<\/h2>\s*<nav class="links"[^>]*>([\s\S]*?)<\/nav>/,
    );
    expect(blocoCidCarros).not.toBeNull();
    const slugsCidCarros = [
      ...blocoCidCarros![1]!.matchAll(/href="\.\/([^"]+)\/"/g),
    ].map((m) => m[1]!);
    expect(slugsCidCarros.length).toBe(stats.exclusivosCarrosCid);
    expect(slugsCidCarros).toContain("sao-paulo");
    for (const slug of slugsCidCarros) {
      expect(ehSlugUf(slug)).toBe(false);
      expect(ufsBrasil.includes(slug)).toBe(false);
      expect(
        existsSync(join(dirDist, `exclusivos/carros/${slug}/index.html`)),
      ).toBe(true);
      expect(sitemap).toContain(`${URL_BASE}/exclusivos/carros/${slug}/`);
    }
    const hrefsMcCarros = [
      ...excCarros.matchAll(/href="(\.\.\/\.\.\/marca\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    expect(hrefsMcCarros.length).toBeGreaterThan(0);
    for (const href of hrefsMcCarros) {
      const rel = href.replace("../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      const slugMarca = rel.split("/")[1]!;
      expect(MARCAS_MOTOS_EXCLUSIVAS.includes(slugMarca as never)).toBe(false);
      expect(MARCAS_CARROS_EXCLUSIVOS.includes(slugMarca as never)).toBe(true);
    }

    const mCarros = excCarros.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mCarros).not.toBeNull();
    const ldCarros = JSON.parse(mCarros![1]!);
    expect(
      ldCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    const excMotos = readFileSync(
      join(dirDist, "exclusivos/motos/index.html"),
      "utf8",
    );
    expect(excMotos).toContain(
      "Motos exclusivas e raras no Brasil — Frota SENATRAN | Quantos Carros",
    );
    expect(excMotos).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/motos/"',
    );
    expect(excMotos).toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_MOTOS}"`,
    );
    expect(excMotos).toContain("Ducati");
    expect(excMotos).toContain("Harley-Davidson");
    expect(excMotos).toContain("Motos exclusivas por região");
    expect(excMotos).toContain("Motos exclusivas por estado");
    expect(excMotos).toContain("Principais cidades com motos exclusivas");
    expect(excMotos).toContain("Rankings de motos exclusivas");
    expect(excMotos).toContain(
      'href="../../rankings/marcas-motos-exclusivas/"',
    );
    expect(excMotos).toContain(
      'href="../../rankings/modelos-motos-exclusivas/"',
    );
    expect(excMotos).toContain(
      'href="../../rankings/cidades-motos-exclusivas/"',
    );
    expect(excMotos).toContain(
      'href="../../rankings/estados-motos-exclusivas/"',
    );
    expect(excMotos).toContain("Motos exclusivas por marca e cidade");
    expect(excMotos).toContain("../../brasil/historico/");
    expect(excMotos).toContain(">Evolução histórica no Brasil</a>");
    expect(excMotos).toContain('href="../carros/"');
    expect(excMotos).not.toContain("Painel #/");
    expect(excMotos).not.toContain("public/data/");
    expect(excMotos).not.toContain(".json");
    for (const r of REGIOES) {
      expect(excMotos).toContain(`href="./regiao/${r.slug}/"`);
      expect(
        existsSync(
          join(dirDist, `exclusivos/motos/regiao/${r.slug}/index.html`),
        ),
      ).toBe(true);
      expect(sitemap).toContain(
        `${URL_BASE}/exclusivos/motos/regiao/${r.slug}/`,
      );
    }
    expect(excMotos).toContain('href="./sao-paulo/"');
    expect(excMotos).toContain('href="../../marca/ducati/sao-paulo/"');
    expect(excMotos).toContain('href="../../marca/harley-davidson/sao-paulo/"');
    expect(excMotos).not.toContain('href="../../marca/ferrari/');
    expect(excMotos).not.toContain('href="../../marca/porsche/');
    expect(excMotos).not.toContain('href="../../marca/lamborghini/');
    expect(excMotos).not.toMatch(/<td>Ferrari<\/td>/);
    expect(excMotos).not.toMatch(/<td>Lamborghini<\/td>/);
    expect(excMotos).not.toMatch(/<td>Porsche<\/td>/);
    expect(excMotos).not.toContain(NOME_SEM_MODELO_INFORMADO);
    for (const uf of ufsBrasil) {
      expect(excMotos).toContain(`href="./${uf}/"`);
      expect(
        existsSync(join(dirDist, `exclusivos/motos/${uf}/index.html`)),
      ).toBe(true);
      expect(sitemap).toContain(`${URL_BASE}/exclusivos/motos/${uf}/`);
    }
    const hrefsMcMotos = [
      ...excMotos.matchAll(/href="(\.\.\/\.\.\/marca\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    expect(hrefsMcMotos.length).toBeGreaterThan(0);
    for (const href of hrefsMcMotos) {
      const rel = href.replace("../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      const slugMarca = rel.split("/")[1]!;
      expect(MARCAS_CARROS_EXCLUSIVOS.includes(slugMarca as never)).toBe(false);
      expect(MARCAS_MOTOS_EXCLUSIVAS.includes(slugMarca as never)).toBe(true);
    }

    // Totais reais do índice (carros ≠ motos)
    const iFerrari = indice.marcas.slug.indexOf("ferrari");
    const iDucati = indice.marcas.slug.indexOf("ducati");
    expect(excCarros).toContain(
      formatarNumero(indice.marcas.total[iFerrari] as number),
    );
    expect(excMotos).toContain(
      formatarNumero(indice.marcas.total[iDucati] as number),
    );

    // ——— 54 páginas /exclusivos/{carros|motos}/<uf>/ ———
    const excCarrosSp = readFileSync(
      join(dirDist, "exclusivos/carros/sp/index.html"),
      "utf8",
    );
    expect(excCarrosSp).toContain(
      "Carros exclusivos em São Paulo (SP): frota por marca – Quantos Carros",
    );
    expect(excCarrosSp).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/carros/sp/"',
    );
    expect(excCarrosSp).toContain(
      `class="cta" href="../../../${hashExclusivosCarrosUf("sp")}"`,
    );
    expect(excCarrosSp).toContain('href="../../../#/estado/sp/exclusivos"');
    expect(excCarrosSp).toContain('href="../"');
    expect(excCarrosSp).toContain('href="../../../estado/sp/"');
    expect(excCarrosSp).toContain('href="../regiao/sudeste/"');
    expect(excCarrosSp).toContain('href="../../../exclusivos/motos/sp/"');
    expect(excCarrosSp).toContain("Ferrari");
    expect(excCarrosSp).not.toMatch(/<td>Ducati<\/td>/);
    expect(excCarrosSp).not.toMatch(/<td>Harley-Davidson<\/td>/);
    expect(excCarrosSp).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(excCarrosSp).not.toMatch(/\bNaN\b/);
    expect(excCarrosSp).not.toContain("undefined");
    expect(excCarrosSp).toContain('href="../../../marca/ferrari/sp/"');
    const hrefsMeCarrosSp = [
      ...excCarrosSp.matchAll(/href="(\.\.\/\.\.\/\.\.\/marca\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    for (const href of hrefsMeCarrosSp) {
      const rel = href.replace("../../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      const slugMarca = rel.split("/")[1]!;
      expect(ehMarcaCarroExclusivo(slugMarca)).toBe(true);
      expect(ehMarcaMotoExclusiva(slugMarca)).toBe(false);
    }
    const mCarrosSp = excCarrosSp.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mCarrosSp).not.toBeNull();
    const ldCarrosSp = JSON.parse(mCarrosSp![1]!);
    expect(
      ldCarrosSp["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldCarrosSp["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    const excMotosSc = readFileSync(
      join(dirDist, "exclusivos/motos/sc/index.html"),
      "utf8",
    );
    expect(excMotosSc).toContain(
      "Motos exclusivas em Santa Catarina (SC): frota por marca – Quantos Carros",
    );
    expect(excMotosSc).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/motos/sc/"',
    );
    expect(excMotosSc).toContain(
      `class="cta" href="../../../${escapeHtml(hashExclusivosMotosUf("sc"))}"`,
    );
    expect(excMotosSc).toContain('href="../../../#/estado/sc/exclusivos"');
    expect(excMotosSc).toContain('href="../"');
    expect(excMotosSc).toContain('href="../../../estado/sc/"');
    expect(excMotosSc).toContain('href="../regiao/sul/"');
    expect(excMotosSc).toContain('href="../../../exclusivos/carros/sc/"');
    expect(excMotosSc).not.toMatch(/<td>Ferrari<\/td>/);
    expect(excMotosSc).not.toMatch(/<td>Porsche<\/td>/);
    expect(excMotosSc).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(excMotosSc).not.toMatch(/\bNaN\b/);
    expect(excMotosSc).not.toContain("undefined");
    const hrefsMeMotosSc = [
      ...excMotosSc.matchAll(/href="(\.\.\/\.\.\/\.\.\/marca\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    for (const href of hrefsMeMotosSc) {
      const rel = href.replace("../../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      const slugMarca = rel.split("/")[1]!;
      expect(ehMarcaMotoExclusiva(slugMarca)).toBe(true);
      expect(ehMarcaCarroExclusivo(slugMarca)).toBe(false);
    }

    for (const uf of ufsBrasil) {
      for (const tipo of ["carros", "motos"] as const) {
        const htmlUf = readFileSync(
          join(dirDist, `exclusivos/${tipo}/${uf}/index.html`),
          "utf8",
        );
        expect(htmlUf).not.toMatch(/\bNaN\b/);
        expect(htmlUf).not.toContain("undefined");
        expect(htmlUf).not.toContain(NOME_SEM_MODELO_INFORMADO);
        expect(htmlUf).toContain(
          `rel="canonical" href="${URL_BASE}/exclusivos/${tipo}/${uf}/"`,
        );
        expect(htmlUf).toContain(`href="../../../estado/${uf}/"`);
        expect(htmlUf).toContain('href="../"');
        const { ultimo } = lerBreadcrumbList(htmlUf);
        expect(ultimo.item).toBe(`${URL_BASE}/exclusivos/${tipo}/${uf}/`);
        // Links internos estáticos (sem hash / sem home `../`) devem existir
        const hrefsEst = [
          ...htmlUf.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
        ].map((m) => m[1]!);
        for (const href of hrefsEst) {
          if (href.includes("/#/")) continue;
          let rel = href;
          if (rel.startsWith("../../../")) rel = rel.slice(9);
          else if (rel.startsWith("../../")) rel = rel.slice(6);
          else if (rel.startsWith("../")) {
            rel =
              tipo === "carros"
                ? `exclusivos/carros/${rel.slice(3)}`
                : `exclusivos/motos/${rel.slice(3)}`;
          }
          rel = rel.replace(/\/$/, "");
          if (!rel) continue;
          expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
        }
        const regUf = regiaoDaUf(uf);
        expect(regUf).not.toBeNull();
        expect(htmlUf).toContain(`href="../regiao/${regUf!.slug}/"`);
        expect(htmlUf).toContain(`href="../../../#/estado/${uf}/exclusivos"`);
        if (tipo === "carros") {
          expect(htmlUf).not.toMatch(/<td>Ducati<\/td>/);
          expect(htmlUf).not.toMatch(/<td>Harley-Davidson<\/td>/);
          expect(htmlUf).toContain(
            `class="cta" href="../../../${escapeHtml(hashExclusivosCarrosUf(uf))}"`,
          );
        } else {
          expect(htmlUf).not.toMatch(/<td>Ferrari<\/td>/);
          expect(htmlUf).not.toMatch(/<td>Lamborghini<\/td>/);
          expect(htmlUf).not.toMatch(/<td>Porsche<\/td>/);
          expect(htmlUf).toContain(
            `class="cta" href="../../../${escapeHtml(hashExclusivosMotosUf(uf))}"`,
          );
        }
      }
    }

    // ——— 10 páginas /exclusivos/{carros|motos}/regiao/<regiao>/ ———
    for (const regiao of REGIOES) {
      for (const tipo of ["carros", "motos"] as const) {
        const pathRegExc = join(
          dirDist,
          `exclusivos/${tipo}/regiao/${regiao.slug}/index.html`,
        );
        expect(existsSync(pathRegExc)).toBe(true);
        const htmlRegExc = readFileSync(pathRegExc, "utf8");
        expect(htmlRegExc).not.toMatch(/\bNaN\b/);
        expect(htmlRegExc).not.toContain("undefined");
        expect(htmlRegExc).not.toContain(NOME_SEM_MODELO_INFORMADO);
        expect(htmlRegExc).toContain('rel="icon"');
        expect(htmlRegExc).toContain(
          `rel="canonical" href="${URL_BASE}/exclusivos/${tipo}/regiao/${regiao.slug}/"`,
        );
        expect(htmlRegExc).toContain(`../../../../regiao/${regiao.slug}/`);
        expect(htmlRegExc).toContain("th>Quantidade</th>");
        expect(htmlRegExc).toMatch(
          /\.destaques th:last-child\{text-align:right\}/,
        );
        const { ultimo } = lerBreadcrumbList(htmlRegExc);
        expect(ultimo.item).toBe(
          `${URL_BASE}/exclusivos/${tipo}/regiao/${regiao.slug}/`,
        );
        const mLd = htmlRegExc.match(
          /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
        );
        expect(mLd).not.toBeNull();
        const ld = JSON.parse(mLd![1]!);
        expect(
          ld["@graph"].some(
            (n: { "@type": string }) => n["@type"] === "Dataset",
          ),
        ).toBe(true);
        expect(
          ld["@graph"].some(
            (n: { "@type": string }) => n["@type"] === "FAQPage",
          ),
        ).toBe(true);
        // Links internos estáticos (profundidade 4)
        const hrefsReg = [
          ...htmlRegExc.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
        ].map((m) => m[1]!);
        for (const href of hrefsReg) {
          if (href.includes("/#/") || href.includes("#/")) continue;
          let rel = href;
          if (rel.startsWith("../../../../")) rel = rel.slice(12);
          else if (rel.startsWith("../../../")) rel = rel.slice(9);
          else if (rel.startsWith("../../")) {
            rel =
              tipo === "carros"
                ? `exclusivos/carros/${rel.slice(6)}`
                : `exclusivos/motos/${rel.slice(6)}`;
          } else if (rel.startsWith("../")) {
            rel =
              tipo === "carros"
                ? `exclusivos/carros/regiao/${rel.slice(3)}`
                : `exclusivos/motos/regiao/${rel.slice(3)}`;
          }
          rel = rel.replace(/\/$/, "");
          if (!rel) continue;
          expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
        }
        expect(htmlRegExc).toContain(
          `href="../../../../#/regiao/${regiao.slug}/exclusivos"`,
        );
        if (tipo === "carros") {
          expect(htmlRegExc).toContain(`Carros exclusivos no ${regiao.nome}`);
          expect(htmlRegExc).toContain(
            `class="cta" href="../../../../${escapeHtml(hashExclusivosCarrosRegiao(regiao.slug))}"`,
          );
          expect(htmlRegExc).toContain(
            `href="../../../../exclusivos/motos/regiao/${regiao.slug}/"`,
          );
          expect(htmlRegExc).not.toMatch(/<td>Ducati<\/td>/);
          expect(htmlRegExc).not.toMatch(/<td>Harley-Davidson<\/td>/);
        } else {
          expect(htmlRegExc).toContain(`Motos exclusivas no ${regiao.nome}`);
          expect(htmlRegExc).toContain(
            `class="cta" href="../../../../${escapeHtml(hashExclusivosMotosRegiao(regiao.slug))}"`,
          );
          expect(htmlRegExc).toContain(
            `href="../../../../exclusivos/carros/regiao/${regiao.slug}/"`,
          );
          expect(htmlRegExc).not.toMatch(/<td>Ferrari<\/td>/);
          expect(htmlRegExc).not.toMatch(/<td>Lamborghini<\/td>/);
          expect(htmlRegExc).not.toMatch(/<td>Porsche<\/td>/);
        }
      }
    }

    const excCarrosSul = readFileSync(
      join(dirDist, "exclusivos/carros/regiao/sul/index.html"),
      "utf8",
    );
    expect(excCarrosSul).toContain(
      "Carros exclusivos no Sul: frota por marca – Quantos Carros",
    );
    expect(excCarrosSul).toContain("Estados com carros exclusivos no Sul");
    expect(excCarrosSul).toContain('href="../../sc/"');
    expect(excCarrosSul).toContain('href="../../pr/"');
    expect(excCarrosSul).toContain('href="../../rs/"');
    expect(excCarrosSul).toContain("Ferrari");
    expect(excCarrosSul).toContain(
      `class="cta" href="../../../../${hashExclusivosCarrosRegiao("sul")}"`,
    );
    expect(excCarrosSul).toContain(
      'href="../../../../#/regiao/sul/exclusivos"',
    );

    const excMotosNordeste = readFileSync(
      join(dirDist, "exclusivos/motos/regiao/nordeste/index.html"),
      "utf8",
    );
    expect(excMotosNordeste).toContain(
      "Motos exclusivas no Nordeste: frota por marca – Quantos Carros",
    );
    expect(excMotosNordeste).toContain(
      "Estados com motos exclusivas no Nordeste",
    );
    expect(excMotosNordeste).toContain(
      `class="cta" href="../../../../${escapeHtml(hashExclusivosMotosRegiao("nordeste"))}"`,
    );
    expect(excMotosNordeste).toContain(
      'href="../../../../#/regiao/nordeste/exclusivos"',
    );
    expect(excMotosNordeste).not.toMatch(/<td>Ferrari<\/td>/);

    // ——— Top 50 /exclusivos/{carros|motos}/<slug-cidade>/ ———
    const excCarrosSpCid = readFileSync(
      join(dirDist, "exclusivos/carros/sao-paulo/index.html"),
      "utf8",
    );
    expect(excCarrosSpCid).toContain(
      "Carros exclusivos em São Paulo: frota por marca – Quantos Carros",
    );
    expect(excCarrosSpCid).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/carros/sao-paulo/"',
    );
    expect(excCarrosSpCid).toContain(
      `class="cta" href="../../../${hashExclusivosCarrosCidade("3550308")}"`,
    );
    expect(excCarrosSpCid).toContain(
      'href="../../../#/municipio/3550308/exclusivos"',
    );
    expect(excCarrosSpCid).toContain('href="../"');
    expect(excCarrosSpCid).toContain('href="../sp/"');
    expect(excCarrosSpCid).toContain('href="../../../cidade/sao-paulo/"');
    expect(excCarrosSpCid).toContain("Ferrari");
    expect(excCarrosSpCid).not.toMatch(/<td>Ducati<\/td>/);
    expect(excCarrosSpCid).not.toMatch(/<td>Harley-Davidson<\/td>/);
    expect(excCarrosSpCid).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(excCarrosSpCid).not.toMatch(/\bNaN\b/);
    expect(excCarrosSpCid).not.toContain("undefined");
    expect(excCarrosSpCid).toContain('rel="icon"');
    // UF SP linka para a página da cidade
    expect(excCarrosSp).toContain('href="../sao-paulo/"');
    expect(excCarrosSp).toContain("Cidades com carros exclusivos em São Paulo");

    const hrefsMcCarrosSpCid = [
      ...excCarrosSpCid.matchAll(/href="(\.\.\/\.\.\/\.\.\/marca\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    for (const href of hrefsMcCarrosSpCid) {
      const rel = href.replace("../../../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      const partes = rel.split("/");
      expect(partes[2]).toBe("sao-paulo");
      expect(ehMarcaCarroExclusivo(partes[1]!)).toBe(true);
      expect(ehMarcaMotoExclusiva(partes[1]!)).toBe(false);
    }
    const mCarrosSpCid = excCarrosSpCid.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mCarrosSpCid).not.toBeNull();
    const ldCarrosSpCid = JSON.parse(mCarrosSpCid![1]!);
    expect(
      ldCarrosSpCid["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldCarrosSpCid["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    const excMotosSpCid = readFileSync(
      join(dirDist, "exclusivos/motos/sao-paulo/index.html"),
      "utf8",
    );
    expect(excMotosSpCid).toContain(
      "Motos exclusivas em São Paulo: frota por marca – Quantos Carros",
    );
    expect(excMotosSpCid).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/motos/sao-paulo/"',
    );
    expect(excMotosSpCid).toContain(
      `class="cta" href="../../../${escapeHtml(hashExclusivosMotosCidade("3550308"))}"`,
    );
    expect(excMotosSpCid).toContain(
      'href="../../../#/municipio/3550308/exclusivos"',
    );
    expect(excMotosSpCid).toContain('href="../"');
    expect(excMotosSpCid).toContain('href="../sp/"');
    expect(excMotosSpCid).toContain('href="../../../cidade/sao-paulo/"');
    expect(excMotosSpCid).not.toMatch(/<td>Ferrari<\/td>/);
    expect(excMotosSpCid).not.toMatch(/<td>Porsche<\/td>/);
    expect(excMotosSpCid).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(excMotosSpCid).not.toMatch(/\bNaN\b/);
    expect(excMotosSpCid).not.toContain("undefined");
    expect(excMotosSpCid).toContain('rel="icon"');

    // Separação estrita + zero colisão com slugs de UF em todas as páginas cidade
    for (const tipo of ["carros", "motos"] as const) {
      const dirTipo = join(dirDist, `exclusivos/${tipo}`);
      const entradas = readdirSync(dirTipo, { withFileTypes: true }).filter(
        (e) => e.isDirectory(),
      );
      expect(entradas.some((e) => e.name === "regiao")).toBe(true);
      const slugsCid = entradas
        .map((e) => e.name)
        .filter((nome) => !ufsBrasil.includes(nome) && nome !== "regiao");
      const nEsperado =
        tipo === "carros"
          ? stats.exclusivosCarrosCid
          : stats.exclusivosMotosCid;
      expect(slugsCid.length).toBe(nEsperado);
      expect(slugsCid).toContain("sao-paulo");
      for (const slug of slugsCid) {
        expect(ehSlugUf(slug)).toBe(false);
        expect(ufsBrasil.includes(slug)).toBe(false);
        const htmlCid = readFileSync(join(dirTipo, slug, "index.html"), "utf8");
        expect(htmlCid).not.toMatch(/\bNaN\b/);
        expect(htmlCid).not.toContain("undefined");
        expect(htmlCid).not.toContain(NOME_SEM_MODELO_INFORMADO);
        expect(htmlCid).toContain(
          `rel="canonical" href="${URL_BASE}/exclusivos/${tipo}/${slug}/"`,
        );
        expect(htmlCid).toContain('href="../"');
        expect(htmlCid).toContain(`href="../../../cidade/${slug}/"`);
        expect(existsSync(join(dirDist, `cidade/${slug}/index.html`))).toBe(
          true,
        );
        const { ultimo } = lerBreadcrumbList(htmlCid);
        expect(ultimo.item).toBe(`${URL_BASE}/exclusivos/${tipo}/${slug}/`);
        // Links internos estáticos devem existir
        const hrefsCid = [
          ...htmlCid.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
        ].map((m) => m[1]!);
        for (const href of hrefsCid) {
          if (href.includes("/#/")) continue;
          let rel = href;
          if (rel.startsWith("../../../")) rel = rel.slice(9);
          else if (rel.startsWith("../../")) rel = rel.slice(6);
          else if (rel.startsWith("../")) {
            rel = `exclusivos/${tipo}/${rel.slice(3)}`;
          }
          rel = rel.replace(/\/$/, "");
          if (!rel) continue;
          expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
        }
        expect(htmlCid).toMatch(
          /class="cta" href="\.\.\/\.\.\/\.\.\/#\/municipio\/\d{7}\/exclusivos"/,
        );
        if (tipo === "carros") {
          expect(htmlCid).not.toMatch(/<td>Ducati<\/td>/);
          expect(htmlCid).not.toMatch(/<td>Harley-Davidson<\/td>/);
          expect(htmlCid).toMatch(
            /class="cta" href="\.\.\/\.\.\/\.\.\/#\/exclusivos\?cidade=\d{7}"/,
          );
        } else {
          expect(htmlCid).not.toMatch(/<td>Ferrari<\/td>/);
          expect(htmlCid).not.toMatch(/<td>Lamborghini<\/td>/);
          expect(htmlCid).not.toMatch(/<td>Porsche<\/td>/);
          expect(htmlCid).toMatch(
            /class="cta" href="\.\.\/\.\.\/\.\.\/#\/exclusivos\?cat=motos-exclusivas&amp;cidade=\d{7}"/,
          );
        }
      }
    }

    const rankings = readFileSync(join(dirDist, "rankings/index.html"), "utf8");
    expect(rankings).toContain(
      "Ranking de cidades e estados com mais carros no Brasil — SENATRAN | Quantos Carros",
    );
    expect(rankings).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/rankings/"',
    );
    expect(rankings).toContain("../#/ranking");
    expect(rankings).toContain("../cidade/sao-paulo/");
    expect(rankings).toContain("../estado/sp/");
    expect(rankings).toContain("São Paulo");
    expect(rankings).toContain("../marcas/");
    expect(rankings).toContain("../modelos/");
    expect(rankings).toContain("../pesquisa/");
    expect(rankings).toContain("cidades-mais-carros/");
    expect(rankings).toContain("cidades-maior-frota/");
    expect(rankings).toContain("cidades-carros-exclusivos/");
    expect(rankings).toContain("cidades-motos-exclusivas/");
    expect(rankings).toContain("cidades-menos-carros/");
    expect(rankings).toContain("carros-por-habitante/");
    expect(rankings).toContain("estados-mais-carros/");
    expect(rankings).toContain("estados-maior-frota/");
    expect(rankings).toContain("estados-carros-exclusivos/");
    expect(rankings).toContain("estados-menos-carros/");
    expect(rankings).toContain("estados-carros-por-habitante/");
    expect(rankings).toContain("estados-proporcao-carros/");
    expect(rankings).toContain("cidades-proporcao-carros/");
    expect(rankings).toContain("estados-veiculos-por-habitante/");
    expect(rankings).toContain("cidades-veiculos-por-habitante/");
    expect(rankings).toContain("cidades-mais-motos/");
    expect(rankings).toContain("motos-por-habitante/");
    expect(rankings).toContain("estados-mais-motos/");
    expect(rankings).toContain("estados-motos-exclusivas/");
    expect(rankings).toContain("estados-motos-por-habitante/");
    expect(rankings).toContain("estados-proporcao-motos/");
    expect(rankings).toContain("cidades-proporcao-motos/");
    expect(rankings).toContain("cidades-mais-caminhoes/");
    expect(rankings).toContain("estados-mais-caminhoes/");
    expect(rankings).toContain("estados-proporcao-caminhoes/");
    expect(rankings).toContain("cidades-proporcao-caminhoes/");
    expect(rankings).toContain("cidades-mais-caminhonetes/");
    expect(rankings).toContain("estados-mais-caminhonetes/");
    expect(rankings).toContain("estados-proporcao-caminhonetes/");
    expect(rankings).toContain("cidades-proporcao-caminhonetes/");
    expect(rankings).toContain("cidades-mais-onibus/");
    expect(rankings).toContain("estados-mais-onibus/");
    expect(rankings).toContain("estados-proporcao-onibus/");
    expect(rankings).toContain("cidades-proporcao-onibus/");
    expect(rankings).toContain("cidades-veiculos-eletricos/");
    expect(rankings).toContain("estados-veiculos-eletricos/");
    expect(rankings).toContain("estados-proporcao-eletricos/");
    expect(rankings).toContain("cidades-proporcao-eletricos/");
    expect(rankings).toContain("estados-proporcao-diesel/");
    expect(rankings).toContain("estados-proporcao-flex/");
    expect(rankings).toContain("estados-proporcao-gasolina/");
    expect(rankings).toContain("cidades-proporcao-gasolina/");
    expect(rankings).toContain("cidades-proporcao-flex/");
    expect(rankings).toContain("cidades-proporcao-diesel/");
    expect(rankings).toContain("cidades-crescimento-frota/");
    expect(rankings).toContain("estados-crescimento-frota/");
    expect(rankings).toContain("estados-frota-mais-nova/");
    expect(rankings).toContain("estados-frota-mais-antiga/");
    expect(rankings).toContain("cidades-frota-mais-nova/");
    expect(rankings).toContain("cidades-frota-mais-antiga/");
    expect(rankings).toContain("marcas-mais-registradas/");
    expect(rankings).toContain("marcas-carros-exclusivos/");
    expect(rankings).toContain("marcas-motos-exclusivas/");
    expect(rankings).toContain("modelos-mais-registrados/");
    expect(rankings).toContain("modelos-carros-exclusivos/");
    expect(rankings).toContain("modelos-motos-exclusivas/");
    // Hub em seções temáticas (não o bloco único "Rankings específicos").
    expect(rankings).not.toContain("<h2>Rankings específicos</h2>");
    expect(rankings).toContain("<h2>Carros e frota por habitante</h2>");
    expect(rankings).toContain("<h2>Motos, caminhões e outros tipos</h2>");
    expect(rankings).toContain("<h2>Elétricos, híbridos e crescimento</h2>");
    expect(rankings).toContain("<h2>Idade da frota</h2>");
    expect(rankings).toContain("<h2>Carros exclusivos</h2>");
    expect(rankings).toContain("<h2>Motos exclusivas</h2>");
    expect(rankings).toContain("<h2>Marcas e modelos</h2>");
    expect(rankings).toContain("<h2>Top cidades por frota</h2>");
    expect(rankings).toContain("<h2>Top estados por frota</h2>");
    expect(rankings).not.toContain("<h2>Top estados e páginas estáticas</h2>");
    {
      const idxFrotaHab = rankings.indexOf(
        "<h2>Carros e frota por habitante</h2>",
      );
      const idxMotosTipos = rankings.indexOf(
        "<h2>Motos, caminhões e outros tipos</h2>",
      );
      const idxEletricos = rankings.indexOf(
        "<h2>Elétricos, híbridos e crescimento</h2>",
      );
      expect(idxFrotaHab).toBeGreaterThan(0);
      expect(idxMotosTipos).toBeGreaterThan(idxFrotaHab);
      expect(idxEletricos).toBeGreaterThan(idxMotosTipos);
      const blocoFrotaHab = rankings.slice(idxFrotaHab, idxMotosTipos);
      expect(blocoFrotaHab).toContain("cidades-mais-carros/");
      expect(blocoFrotaHab).toContain("cidades-maior-frota/");
      expect(blocoFrotaHab).toContain("estados-maior-frota/");
      expect(blocoFrotaHab).toContain("cidades-menos-carros/");
      expect(blocoFrotaHab).toContain("estados-proporcao-carros/");
      expect(blocoFrotaHab).toContain("cidades-proporcao-carros/");
      expect(blocoFrotaHab).toContain("cidades-veiculos-por-habitante/");
      const blocoMotosTipos = rankings.slice(idxMotosTipos, idxEletricos);
      expect(blocoMotosTipos).toContain("estados-proporcao-caminhoes/");
      expect(blocoMotosTipos).toContain("estados-proporcao-caminhonetes/");
      expect(blocoMotosTipos).toContain("cidades-proporcao-caminhonetes/");
      expect(blocoMotosTipos).toContain("estados-mais-caminhonetes/");
      expect(blocoMotosTipos).toContain("estados-proporcao-onibus/");
      expect(blocoMotosTipos).toContain("cidades-proporcao-onibus/");
      expect(blocoMotosTipos).toContain("estados-mais-onibus/");
      const idxIdade = rankings.indexOf("<h2>Idade da frota</h2>");
      const blocoEletricos = rankings.slice(idxEletricos, idxIdade);
      expect(blocoEletricos).toContain("estados-proporcao-eletricos/");
      expect(blocoEletricos).toContain("estados-proporcao-diesel/");
      expect(blocoEletricos).toContain("estados-proporcao-flex/");
      expect(blocoEletricos).toContain("estados-proporcao-gasolina/");
      expect(blocoEletricos).toContain("cidades-proporcao-gasolina/");
      expect(blocoEletricos).toContain("cidades-proporcao-flex/");
      expect(blocoEletricos).toContain("cidades-proporcao-diesel/");
      expect(blocoEletricos).toContain("cidades-crescimento-frota/");
      // Diesel municipal logo após o ranking estadual correspondente.
      expect(
        blocoEletricos.indexOf("cidades-proporcao-diesel/"),
      ).toBeGreaterThan(blocoEletricos.indexOf("estados-proporcao-diesel/"));
      // Flex estadual na mesma seção temática de diesel/elétricos.
      expect(blocoEletricos.indexOf("estados-proporcao-flex/")).toBeGreaterThan(
        blocoEletricos.indexOf("estados-proporcao-diesel/"),
      );
      // Gasolina estadual na mesma seção temática de flex/diesel.
      expect(
        blocoEletricos.indexOf("estados-proporcao-gasolina/"),
      ).toBeGreaterThan(blocoEletricos.indexOf("estados-proporcao-flex/"));
      // Gasolina municipal logo após o ranking estadual correspondente.
      expect(
        blocoEletricos.indexOf("cidades-proporcao-gasolina/"),
      ).toBeGreaterThan(blocoEletricos.indexOf("estados-proporcao-gasolina/"));
      // Flex municipal logo após o ranking estadual correspondente.
      expect(blocoEletricos.indexOf("cidades-proporcao-flex/")).toBeGreaterThan(
        blocoEletricos.indexOf("estados-proporcao-flex/"),
      );
      const idxCarrosExc = rankings.indexOf("<h2>Carros exclusivos</h2>");
      const idxMotosExc = rankings.indexOf("<h2>Motos exclusivas</h2>");
      expect(idxCarrosExc).toBeGreaterThan(0);
      expect(idxMotosExc).toBeGreaterThan(idxCarrosExc);
      const blocoCarrosExc = rankings.slice(idxCarrosExc, idxMotosExc);
      expect(blocoCarrosExc).toContain("cidades-carros-exclusivos/");
      expect(blocoCarrosExc).toContain("estados-carros-exclusivos/");
      expect(blocoCarrosExc).toContain("marcas-carros-exclusivos/");
      expect(blocoCarrosExc).toContain("modelos-carros-exclusivos/");
      expect(blocoCarrosExc).not.toContain("motos-exclusivas");
      expect(blocoCarrosExc).not.toContain("motos-exclusivos");
      const idxMarcasModelos = rankings.indexOf("<h2>Marcas e modelos</h2>");
      const blocoMotosExc = rankings.slice(idxMotosExc, idxMarcasModelos);
      expect(blocoMotosExc).toContain("cidades-motos-exclusivas/");
      expect(blocoMotosExc).toContain("estados-motos-exclusivas/");
      expect(blocoMotosExc).toContain("marcas-motos-exclusivas/");
      expect(blocoMotosExc).toContain("modelos-motos-exclusivas/");
      expect(blocoMotosExc).not.toContain("carros-exclusivos");
      // Cada ranking estático sob /rankings/<slug>/ aparece exatamente 1× no hub.
      const hrefsRankHub = [...rankings.matchAll(/href="([a-z0-9-]+\/)"/g)].map(
        (m) => m[1]!,
      );
      const slugsEsperados = linksRankingsEspecificos(1).map((l) => l.href);
      expect(
        new Set(hrefsRankHub.filter((h) => slugsEsperados.includes(h))),
      ).toEqual(new Set(slugsEsperados));
      for (const slugHref of slugsEsperados) {
        const ocorrencias = hrefsRankHub.filter((h) => h === slugHref).length;
        expect(ocorrencias).toBe(1);
      }
      // Top cidades só em "Top cidades por frota" — nenhum /cidade/<slug>/
      // duplicado entre destaques, seções e rodapé (auditoria Playwright v37).
      const hrefsCidadeHub = [
        ...rankings.matchAll(/href="(\.\.\/cidade\/[a-z0-9-]+\/)"/g),
      ].map((m) => m[1]!);
      expect(hrefsCidadeHub.length).toBeGreaterThan(0);
      expect(new Set(hrefsCidadeHub).size).toBe(hrefsCidadeHub.length);
      const idxTopEstados = rankings.indexOf("<h2>Top estados por frota</h2>");
      expect(idxTopEstados).toBeGreaterThan(0);
      const blocoTopEstados = rankings.slice(idxTopEstados);
      expect(blocoTopEstados).toContain("../estado/sp/");
      expect(blocoTopEstados).not.toMatch(/href="\.\.\/cidade\//);
    }
    expect(rankings).toContain("../#/ranking/municipios");
    expect(rankings).toContain("../#/ranking/estados");
    expect(rankings).toContain("../#/ranking?tipo=marcas");
    expect(rankings).toContain("../brasil/historico/");
    expect(rankings).toContain(">Evolução histórica no Brasil</a>");
    expect(rankings).toContain("<th>Quantidade</th>");
    expect(rankings).toContain(".destaques th:last-child{text-align:right}");
    expect(rankings).not.toMatch(/\bNaN\b/);
    expect(rankings).not.toContain("undefined");
    expect(rankings).not.toContain("Painel #/");
    expect(rankings).not.toContain("public/data/");
    expect(rankings).not.toContain(NOME_SEM_MODELO_INFORMADO);
    const mRank = rankings.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mRank).not.toBeNull();
    const ldRank = JSON.parse(mRank![1]!);
    expect(
      ldRank["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldRank["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);

    const assertPaginaRankingEspecifico = (
      relDir: string,
      tituloParcial: string,
      ctaHash: string,
    ) => {
      const html = readFileSync(join(dirDist, relDir, "index.html"), "utf8");
      expect(html).toContain(tituloParcial);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      const ctaHref = `../../${ctaHash}`.replace(/&/g, "&amp;");
      expect(html).toContain(`class="cta" href="${ctaHref}"`);
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toContain('href="../"');
      expect(html).toContain('href="../../brasil/"');
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);
      const { ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      // Links internos estáticos devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../")) rel = rel.slice(6);
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? "rankings" : `rankings/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
      return html;
    };

    const rankCidAutos = assertPaginaRankingEspecifico(
      "rankings/cidades-mais-carros",
      "Cidades com mais carros no Brasil — SENATRAN | Quantos Carros",
      "#/ranking/municipios",
    );
    expect(rankCidAutos).toContain("../../cidade/sao-paulo/");
    expect(rankCidAutos).toContain("São Paulo");
    expect(rankCidAutos).toContain("../cidades-maior-frota/");
    expect(rankCidAutos).toContain("../cidades-veiculos-por-habitante/");
    expect(rankCidAutos).toContain("../carros-por-habitante/");
    expect(rankCidAutos).toContain("../cidades-carros-exclusivos/");
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidAutos);
      expect(kpi.rotulo).toMatch(/1º colocado: São Paulo \(SP\) — automóveis/);
    }

    const rankCidMaiorFrota = assertPaginaRankingEspecifico(
      "rankings/cidades-maior-frota",
      "Cidades com maior frota de veículos no Brasil — SENATRAN | Quantos Carros",
      "#/ranking/municipios",
    );
    expect(rankCidMaiorFrota).toContain("../../cidade/sao-paulo/");
    expect(rankCidMaiorFrota).toContain("São Paulo");
    expect(rankCidMaiorFrota).toMatch(/1\.\s*São Paulo\s*\(SP\)/);
    expect(rankCidMaiorFrota).toContain("../estados-maior-frota/");
    expect(rankCidMaiorFrota).toContain("../cidades-mais-carros/");
    expect(rankCidMaiorFrota).toContain("../cidades-veiculos-por-habitante/");
    expect(rankCidMaiorFrota).toContain("../cidades-menos-carros/");
    expect(rankCidMaiorFrota).toContain("../carros-por-habitante/");
    expect(rankCidMaiorFrota).toContain("../");
    expect(rankCidMaiorFrota).toContain("../../exclusivos/carros/");
    expect(rankCidMaiorFrota).toContain("../../exclusivos/motos/");
    expect(rankCidMaiorFrota).toContain("frota total");
    expect(rankCidMaiorFrota).toMatch(/maior frota de veículos/i);
    expect(rankCidMaiorFrota).toMatch(
      /\d[\d.]* frota · .+ autos · .+\/1\.000 · .+ hab\./,
    );
    expect(rankCidMaiorFrota).not.toMatch(/\bTOTAL\b/);
    expect(rankCidMaiorFrota).not.toContain("public/data/");
    expect(rankCidMaiorFrota).not.toContain(".json");
    expect(rankCidMaiorFrota).toContain(
      'class="cta" href="../../#/ranking/municipios"',
    );
    expect(rankCidMaiorFrota).toContain(
      "Abrir ranking interativo de maior frota total por município",
    );
    expect(rankCidMaiorFrota).not.toMatch(/>[^<]*#\/ranking\/[^<]*</);
    const metaDescCidMaiorFrota = rankCidMaiorFrota.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidMaiorFrota).not.toBeNull();
    expect(metaDescCidMaiorFrota![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidMaiorFrota![1]!).toContain("São Paulo");
    expect(metaDescCidMaiorFrota![1]!).toMatch(/maior frota/i);
    const mLdCidMaiorFrota = rankCidMaiorFrota.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidMaiorFrota).not.toBeNull();
    const ldCidMaiorFrota = JSON.parse(mLdCidMaiorFrota![1]!);
    expect(
      ldCidMaiorFrota["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidMaiorFrota["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      // BreadcrumbList fica em script dedicado (assertPaginaRankingEspecifico).
      const { ultimo } = lerBreadcrumbList(rankCidMaiorFrota);
      expect(ultimo.item).toBe(`${URL_BASE}/rankings/cidades-maior-frota/`);
    }
    const hrefsCidMaiorFrota = [
      ...rankCidMaiorFrota.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidMaiorFrota).toHaveLength(TOP_RANKINGS_ESPECIFICOS);
    // Ordenação: frota total decrescente na coluna de quantidade.
    {
      const tbody = rankCidMaiorFrota.match(/<tbody>[\s\S]*?<\/tbody>/);
      expect(tbody).not.toBeNull();
      const totais = [...tbody![0]!.matchAll(/<td>([\d.]+) frota ·/g)].map(
        (m) => Number(m[1]!.replace(/\./g, "")),
      );
      expect(totais.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      for (let i = 1; i < totais.length; i++) {
        expect(totais[i - 1]!).toBeGreaterThanOrEqual(totais[i]!);
      }
      expect(totais[0]!).toBeGreaterThan(1_000_000);
    }
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidMaiorFrota);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: São Paulo \(SP\) — frota total$/,
      );
      expect(Number(kpi.valor.replace(/\./g, ""))).toBeGreaterThan(1_000_000);
    }

    const rankCidCarrosExclusivos = assertPaginaRankingEspecifico(
      "rankings/cidades-carros-exclusivos",
      "Cidades com mais carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/exclusivos",
    );
    expect(rankCidCarrosExclusivos).toContain("São Paulo");
    expect(rankCidCarrosExclusivos).toMatch(/1\.\s*São Paulo\s*\(SP\)/);
    expect(rankCidCarrosExclusivos).toContain(
      "../../exclusivos/carros/sao-paulo/",
    );
    expect(rankCidCarrosExclusivos).toContain("../../exclusivos/carros/");
    expect(rankCidCarrosExclusivos).toContain("../estados-carros-exclusivos/");
    expect(rankCidCarrosExclusivos).toContain("../marcas-carros-exclusivos/");
    expect(rankCidCarrosExclusivos).toContain("../modelos-carros-exclusivos/");
    expect(rankCidCarrosExclusivos).toContain("../cidades-mais-carros/");
    expect(rankCidCarrosExclusivos).toContain("../cidades-motos-exclusivas/");
    expect(rankCidCarrosExclusivos).toContain("../../exclusivos/motos/");
    expect(rankCidCarrosExclusivos).toContain("carros exclusivos");
    expect(rankCidCarrosExclusivos).toContain("de luxo");
    expect(rankCidCarrosExclusivos).toContain("superesportivos");
    expect(rankCidCarrosExclusivos).toContain("só de carros");
    expect(rankCidCarrosExclusivos).not.toMatch(/<td>Ducati<\/td>/);
    expect(rankCidCarrosExclusivos).not.toMatch(/<td>Harley-Davidson<\/td>/);
    expect(rankCidCarrosExclusivos).not.toMatch(/<td>MV Agusta<\/td>/);
    expect(rankCidCarrosExclusivos).not.toMatch(/<td>Triumph<\/td>/);
    expect(rankCidCarrosExclusivos).not.toMatch(/<td>Indian<\/td>/);
    expect(rankCidCarrosExclusivos).not.toContain("cat=motos-exclusivas");
    expect(rankCidCarrosExclusivos).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(rankCidCarrosExclusivos).not.toContain("sem-modelo-informado");
    expect(rankCidCarrosExclusivos).not.toContain("public/data/");
    expect(rankCidCarrosExclusivos).not.toContain(".json");
    expect(rankCidCarrosExclusivos).not.toContain(
      "sem cruzamentos artificiais",
    );
    expect(rankCidCarrosExclusivos).not.toContain("da mesma planilha");
    expect(rankCidCarrosExclusivos).not.toContain("sem inventar");
    expect(rankCidCarrosExclusivos).toContain(
      'class="cta" href="../../#/exclusivos"',
    );
    expect(rankCidCarrosExclusivos).toContain(
      "Abrir painel de carros exclusivos",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidCarrosExclusivos);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: São Paulo \(SP\) — carros exclusivos$/,
      );
    }
    const metaDescCidCarrosExc = rankCidCarrosExclusivos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidCarrosExc).not.toBeNull();
    expect(metaDescCidCarrosExc![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidCarrosExc![1]!).toContain("São Paulo");
    const mLdCidCarrosExc = rankCidCarrosExclusivos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidCarrosExc).not.toBeNull();
    const ldCidCarrosExc = JSON.parse(mLdCidCarrosExc![1]!);
    expect(
      ldCidCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldCidCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankCidCarrosExclusivos);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-carros-exclusivos/`,
      );
    }
    // Mesmas cidades do hub `/exclusivos/carros/` (páginas geradas).
    const hrefsCidCarrosExc = [
      ...rankCidCarrosExclusivos.matchAll(
        /href="\.\.\/\.\.\/exclusivos\/carros\/([^"]+)\/"/g,
      ),
    ]
      .map((m) => m[1]!)
      .filter((slug) => slug && !ehSlugUf(slug));
    expect(hrefsCidCarrosExc.length).toBe(stats.exclusivosCarrosCid);
    expect(hrefsCidCarrosExc).toContain("sao-paulo");
    for (const slug of hrefsCidCarrosExc) {
      expect(
        existsSync(join(dirDist, `exclusivos/carros/${slug}/index.html`)),
      ).toBe(true);
    }
    // Totais da tabela batem com as páginas de cidade exclusivas.
    {
      const tbody = rankCidCarrosExclusivos.match(/<tbody>[\s\S]*?<\/tbody>/);
      expect(tbody).not.toBeNull();
      const linhas = [
        ...tbody![0]!.matchAll(
          /href="\.\.\/\.\.\/exclusivos\/carros\/([^"]+)\/"[\s\S]*?<td>([\d.]+)<\/td>/g,
        ),
      ];
      expect(linhas.length).toBe(stats.exclusivosCarrosCid);
      for (const [, slug, qtdFmt] of linhas) {
        const htmlCid = readFileSync(
          join(dirDist, `exclusivos/carros/${slug}/index.html`),
          "utf8",
        );
        const kpiCid = kpiNumeroPrincipal(htmlCid);
        expect(kpiCid.valor).toBe(qtdFmt!);
      }
    }

    const rankCidMotosExclusivas = assertPaginaRankingEspecifico(
      "rankings/cidades-motos-exclusivas",
      "Cidades com mais motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros",
      HASH_EXCLUSIVOS_MOTOS,
    );
    expect(rankCidMotosExclusivas).toContain("São Paulo");
    expect(rankCidMotosExclusivas).toMatch(/1\.\s*São Paulo\s*\(SP\)/);
    expect(rankCidMotosExclusivas).toContain(
      "../../exclusivos/motos/sao-paulo/",
    );
    expect(rankCidMotosExclusivas).toContain("../../exclusivos/motos/");
    expect(rankCidMotosExclusivas).toContain("../marcas-motos-exclusivas/");
    expect(rankCidMotosExclusivas).toContain("../modelos-motos-exclusivas/");
    expect(rankCidMotosExclusivas).toContain("../estados-motos-exclusivas/");
    expect(rankCidMotosExclusivas).toContain("../cidades-mais-motos/");
    expect(rankCidMotosExclusivas).toContain("../cidades-carros-exclusivos/");
    expect(rankCidMotosExclusivas).toContain("../../exclusivos/carros/");
    expect(rankCidMotosExclusivas).toContain("motos exclusivas");
    expect(rankCidMotosExclusivas).toContain("de luxo");
    expect(rankCidMotosExclusivas).toContain("Ducati");
    expect(rankCidMotosExclusivas).toContain("Harley-Davidson");
    expect(rankCidMotosExclusivas).toContain("só de motos");
    expect(rankCidMotosExclusivas).not.toMatch(/<td>Ferrari<\/td>/);
    expect(rankCidMotosExclusivas).not.toMatch(/<td>Porsche<\/td>/);
    expect(rankCidMotosExclusivas).not.toMatch(/<td>Lamborghini<\/td>/);
    expect(rankCidMotosExclusivas).not.toMatch(/<td>McLaren<\/td>/);
    expect(rankCidMotosExclusivas).not.toMatch(/<td>Bentley<\/td>/);
    // Painel de carros (`#/exclusivos` sem ?cat=) não deve aparecer.
    expect(rankCidMotosExclusivas).not.toMatch(
      /href="\.\.\/\.\.\/#\/exclusivos"/,
    );
    expect(rankCidMotosExclusivas).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(rankCidMotosExclusivas).not.toContain("sem-modelo-informado");
    expect(rankCidMotosExclusivas).not.toContain("public/data/");
    expect(rankCidMotosExclusivas).not.toContain(".json");
    expect(rankCidMotosExclusivas).not.toContain("sem cruzamentos artificiais");
    expect(rankCidMotosExclusivas).not.toContain("da mesma planilha");
    expect(rankCidMotosExclusivas).not.toContain("sem inventar");
    expect(rankCidMotosExclusivas).toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_MOTOS.replace(/&/g, "&amp;")}"`,
    );
    expect(rankCidMotosExclusivas).toContain(
      "Abrir painel de motos exclusivas",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidMotosExclusivas);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: São Paulo \(SP\) — motos exclusivas$/,
      );
    }
    const metaDescCidMotosExc = rankCidMotosExclusivas.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidMotosExc).not.toBeNull();
    expect(metaDescCidMotosExc![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidMotosExc![1]!).toContain("São Paulo");
    const mLdCidMotosExc = rankCidMotosExclusivas.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidMotosExc).not.toBeNull();
    const ldCidMotosExc = JSON.parse(mLdCidMotosExc![1]!);
    expect(
      ldCidMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldCidMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankCidMotosExclusivas);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-motos-exclusivas/`,
      );
    }
    // Mesmas cidades do hub `/exclusivos/motos/` (páginas geradas).
    const hrefsCidMotosExc = [
      ...rankCidMotosExclusivas.matchAll(
        /href="\.\.\/\.\.\/exclusivos\/motos\/([^"]+)\/"/g,
      ),
    ]
      .map((m) => m[1]!)
      .filter((slug) => slug && !ehSlugUf(slug));
    expect(hrefsCidMotosExc.length).toBe(stats.exclusivosMotosCid);
    expect(hrefsCidMotosExc).toContain("sao-paulo");
    for (const slug of hrefsCidMotosExc) {
      expect(
        existsSync(join(dirDist, `exclusivos/motos/${slug}/index.html`)),
      ).toBe(true);
    }
    // Totais da tabela batem com as páginas de cidade exclusivas.
    {
      const tbody = rankCidMotosExclusivas.match(/<tbody>[\s\S]*?<\/tbody>/);
      expect(tbody).not.toBeNull();
      const linhas = [
        ...tbody![0]!.matchAll(
          /href="\.\.\/\.\.\/exclusivos\/motos\/([^"]+)\/"[\s\S]*?<td>([\d.]+)<\/td>/g,
        ),
      ];
      expect(linhas.length).toBe(stats.exclusivosMotosCid);
      for (const [, slug, qtdFmt] of linhas) {
        const htmlCid = readFileSync(
          join(dirDist, `exclusivos/motos/${slug}/index.html`),
          "utf8",
        );
        const kpiCid = kpiNumeroPrincipal(htmlCid);
        expect(kpiCid.valor).toBe(qtdFmt!);
      }
    }

    const rankCidMenosCarros = assertPaginaRankingEspecifico(
      "rankings/cidades-menos-carros",
      "Cidades com menos carros do Brasil — menores frotas registradas | Quantos Carros",
      "#/ranking/municipios?ord=valor-asc",
    );
    expect(rankCidMenosCarros).toContain("../cidades-maior-frota/");
    expect(rankCidMenosCarros).toContain("../cidades-mais-carros/");
    expect(rankCidMenosCarros).toContain("../carros-por-habitante/");
    expect(rankCidMenosCarros).toContain("../estados-menos-carros/");
    expect(rankCidMenosCarros).toContain("../estados-mais-carros/");
    expect(rankCidMenosCarros).toContain("../");
    expect(rankCidMenosCarros).toContain("../../exclusivos/carros/");
    expect(rankCidMenosCarros).toContain("../../exclusivos/motos/");
    expect(rankCidMenosCarros).toMatch(/ord=valor-asc/);
    expect(rankCidMenosCarros).not.toMatch(/\bTOTAL\b/);
    expect(rankCidMenosCarros).toContain("frota total");
    expect(rankCidMenosCarros).toMatch(
      /\d[\d.]* frota · .+ autos · .+ motos · .+ hab\./,
    );
    expect(rankCidMenosCarros).not.toContain("public/data/");
    expect(rankCidMenosCarros).not.toContain(".json");
    expect(rankCidMenosCarros).toContain(
      'class="cta" href="../../#/ranking/municipios?ord=valor-asc"',
    );
    expect(rankCidMenosCarros).toContain(
      "Abrir ranking interativo de menor frota total por município",
    );
    const metaDescCidMenosCarros = rankCidMenosCarros.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidMenosCarros).not.toBeNull();
    expect(metaDescCidMenosCarros![1]!.length).toBeLessThanOrEqual(155);
    const mLdCidMenosCarros = rankCidMenosCarros.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidMenosCarros).not.toBeNull();
    const ldCidMenosCarros = JSON.parse(mLdCidMenosCarros![1]!);
    expect(
      ldCidMenosCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidMenosCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 50 linhas: página estática `/cidade/` ou fallback SPA `#/municipio/<cod>`.
    const hrefsCidMenosCarros = [
      ...rankCidMenosCarros.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidMenosCarros).toHaveLength(TOP_RANKINGS_ESPECIFICOS);
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidMenosCarros);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — frota total$/,
      );
      // Número do 1º (menor frota) não pode parecer "total de veículos do Brasil".
      expect(Number(kpi.valor.replace(/\./g, ""))).toBeLessThan(1_000);
    }

    const rankPorHab = assertPaginaRankingEspecifico(
      "rankings/carros-por-habitante",
      "Cidades com mais carros por habitante no Brasil — SENATRAN | Quantos Carros",
      "#/ranking/municipios",
    );
    expect(rankPorHab).toMatch(/por 1\.000 habitantes/i);
    expect(rankPorHab).toContain("../../cidade/");
    expect(rankPorHab).toContain("../estados-carros-por-habitante/");
    expect(rankPorHab).toContain("../estados-motos-por-habitante/");
    expect(rankPorHab).toContain("../cidades-veiculos-por-habitante/");
    expect(rankPorHab).toContain("../estados-veiculos-por-habitante/");
    expect(rankPorHab).toContain("../motos-por-habitante/");

    const rankEstados = assertPaginaRankingEspecifico(
      "rankings/estados-mais-carros",
      "Estados com mais carros no Brasil — SENATRAN | Quantos Carros",
      "#/ranking/estados",
    );
    expect(rankEstados).toContain("../../estado/sp/");
    expect(rankEstados).toContain("../../estado/rj/");
    expect(rankEstados).toContain("../../estado/mg/");
    expect(rankEstados).toContain("../estados-maior-frota/");
    expect(rankEstados).toContain("../estados-proporcao-carros/");
    expect(rankEstados).toContain("../estados-menos-carros/");
    expect(rankEstados).toContain("../cidades-menos-carros/");
    expect(rankEstados).toContain("../estados-carros-exclusivos/");
    expect(rankEstados).toMatch(/maior frota/i);

    const rankEstadosMaiorFrota = assertPaginaRankingEspecifico(
      "rankings/estados-maior-frota",
      "Estados com maior frota de veículos do Brasil — SENATRAN | Quantos Carros",
      "#/ranking/estados",
    );
    expect(rankEstadosMaiorFrota).toContain("../../estado/sp/");
    expect(rankEstadosMaiorFrota).toContain("../../estado/rj/");
    expect(rankEstadosMaiorFrota).toContain("../../estado/mg/");
    expect(rankEstadosMaiorFrota).toContain("../../estado/df/");
    expect(rankEstadosMaiorFrota).toContain("São Paulo");
    expect(rankEstadosMaiorFrota).toMatch(/1\.\s*São Paulo\s*\(SP\)/);
    expect(rankEstadosMaiorFrota).toContain("../cidades-maior-frota/");
    expect(rankEstadosMaiorFrota).toContain("../estados-mais-carros/");
    expect(rankEstadosMaiorFrota).toContain(
      "../estados-veiculos-por-habitante/",
    );
    expect(rankEstadosMaiorFrota).toContain("../estados-menos-carros/");
    expect(rankEstadosMaiorFrota).toContain("../");
    expect(rankEstadosMaiorFrota).toContain("../../exclusivos/carros/");
    expect(rankEstadosMaiorFrota).toContain("../../exclusivos/motos/");
    expect(rankEstadosMaiorFrota).toContain("frota total");
    expect(rankEstadosMaiorFrota).toMatch(/maior frota de veículos/i);
    expect(rankEstadosMaiorFrota).toMatch(
      /quantos veículos tem em cada estado/i,
    );
    expect(rankEstadosMaiorFrota).toMatch(
      /\d[\d.]* frota · .+ autos · .+\/1\.000 · .+ hab\./,
    );
    expect(rankEstadosMaiorFrota).not.toMatch(/\bTOTAL\b/);
    expect(rankEstadosMaiorFrota).not.toContain("public/data/");
    expect(rankEstadosMaiorFrota).not.toContain(".json");
    expect(rankEstadosMaiorFrota).toContain(
      'class="cta" href="../../#/ranking/estados"',
    );
    expect(rankEstadosMaiorFrota).toContain(
      "Abrir ranking interativo de maior frota total por estado",
    );
    expect(rankEstadosMaiorFrota).not.toMatch(/>[^<]*#\/ranking\/[^<]*</);
    const metaDescEstadosMaiorFrota = rankEstadosMaiorFrota.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosMaiorFrota).not.toBeNull();
    expect(metaDescEstadosMaiorFrota![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosMaiorFrota![1]!).toContain("São Paulo");
    expect(metaDescEstadosMaiorFrota![1]!).toMatch(/maior frota/i);
    const mLdEstadosMaiorFrota = rankEstadosMaiorFrota.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosMaiorFrota).not.toBeNull();
    const ldEstadosMaiorFrota = JSON.parse(mLdEstadosMaiorFrota![1]!);
    expect(
      ldEstadosMaiorFrota["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosMaiorFrota["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosMaiorFrota);
      expect(ultimo.item).toBe(`${URL_BASE}/rankings/estados-maior-frota/`);
    }
    // 27 UFs (26 estados + DF) na tabela, ordenadas por frota total decrescente.
    expect([
      ...rankEstadosMaiorFrota.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);
    {
      const tbody = rankEstadosMaiorFrota.match(/<tbody>[\s\S]*?<\/tbody>/);
      expect(tbody).not.toBeNull();
      const totais = [...tbody![0]!.matchAll(/<td>([\d.]+) frota ·/g)].map(
        (m) => Number(m[1]!.replace(/\./g, "")),
      );
      expect(totais.length).toBe(27);
      for (let i = 1; i < totais.length; i++) {
        expect(totais[i - 1]!).toBeGreaterThanOrEqual(totais[i]!);
      }
      expect(totais[0]!).toBeGreaterThan(10_000_000);
    }
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosMaiorFrota);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: São Paulo \(SP\) — frota total$/,
      );
      expect(Number(kpi.valor.replace(/\./g, ""))).toBeGreaterThan(10_000_000);
    }

    const rankEstadosCarrosExclusivos = assertPaginaRankingEspecifico(
      "rankings/estados-carros-exclusivos",
      "Estados com mais carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/exclusivos",
    );
    expect(rankEstadosCarrosExclusivos).toContain("São Paulo");
    expect(rankEstadosCarrosExclusivos).toMatch(/1\.\s*São Paulo\s*\(SP\)/);
    expect(rankEstadosCarrosExclusivos).toContain(
      "../../exclusivos/carros/sp/",
    );
    expect(rankEstadosCarrosExclusivos).toContain("../../exclusivos/carros/");
    expect(rankEstadosCarrosExclusivos).toContain(
      "../cidades-carros-exclusivos/",
    );
    expect(rankEstadosCarrosExclusivos).toContain(
      "../marcas-carros-exclusivos/",
    );
    expect(rankEstadosCarrosExclusivos).toContain(
      "../modelos-carros-exclusivos/",
    );
    expect(rankEstadosCarrosExclusivos).toContain("../estados-mais-carros/");
    expect(rankEstadosCarrosExclusivos).toContain(
      "../estados-motos-exclusivas/",
    );
    expect(rankEstadosCarrosExclusivos).toContain(
      "../cidades-motos-exclusivas/",
    );
    expect(rankEstadosCarrosExclusivos).toContain("../../exclusivos/motos/");
    expect(rankEstadosCarrosExclusivos).toContain("carros exclusivos");
    expect(rankEstadosCarrosExclusivos).toContain("de luxo");
    expect(rankEstadosCarrosExclusivos).toContain("superesportivos");
    expect(rankEstadosCarrosExclusivos).toContain("só de carros");
    expect(rankEstadosCarrosExclusivos).not.toMatch(/<td>Ducati<\/td>/);
    expect(rankEstadosCarrosExclusivos).not.toMatch(
      /<td>Harley-Davidson<\/td>/,
    );
    expect(rankEstadosCarrosExclusivos).not.toMatch(/<td>MV Agusta<\/td>/);
    expect(rankEstadosCarrosExclusivos).not.toMatch(/<td>Triumph<\/td>/);
    expect(rankEstadosCarrosExclusivos).not.toMatch(/<td>Indian<\/td>/);
    expect(rankEstadosCarrosExclusivos).not.toContain("cat=motos-exclusivas");
    expect(rankEstadosCarrosExclusivos).not.toContain(
      NOME_SEM_MODELO_INFORMADO,
    );
    expect(rankEstadosCarrosExclusivos).not.toContain("sem-modelo-informado");
    expect(rankEstadosCarrosExclusivos).not.toContain("public/data/");
    expect(rankEstadosCarrosExclusivos).not.toContain(".json");
    expect(rankEstadosCarrosExclusivos).not.toContain(
      "sem cruzamentos artificiais",
    );
    expect(rankEstadosCarrosExclusivos).not.toContain("da mesma planilha");
    expect(rankEstadosCarrosExclusivos).not.toContain("sem inventar");
    expect(rankEstadosCarrosExclusivos).toContain(
      'class="cta" href="../../#/exclusivos"',
    );
    expect(rankEstadosCarrosExclusivos).toContain(
      "Abrir painel de carros exclusivos",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosCarrosExclusivos);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: São Paulo \(SP\) — carros exclusivos$/,
      );
    }
    const metaDescEstadosCarrosExc = rankEstadosCarrosExclusivos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosCarrosExc).not.toBeNull();
    expect(metaDescEstadosCarrosExc![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosCarrosExc![1]!).toContain("São Paulo");
    const mLdEstadosCarrosExc = rankEstadosCarrosExclusivos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosCarrosExc).not.toBeNull();
    const ldEstadosCarrosExc = JSON.parse(mLdEstadosCarrosExc![1]!);
    expect(
      ldEstadosCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldEstadosCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosCarrosExclusivos);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-carros-exclusivos/`,
      );
    }
    // Todos os 27 UFs, em ordem decrescente, ligados a `/exclusivos/carros/<uf>/`.
    const hrefsEstadosCarrosExc = [
      ...rankEstadosCarrosExclusivos.matchAll(
        /href="\.\.\/\.\.\/exclusivos\/carros\/([a-z]{2})\/"/g,
      ),
    ].map((m) => m[1]!);
    expect(hrefsEstadosCarrosExc).toHaveLength(27);
    expect(new Set(hrefsEstadosCarrosExc).size).toBe(27);
    expect(hrefsEstadosCarrosExc).toContain("sp");
    expect(hrefsEstadosCarrosExc).toContain("df");
    for (const uf of hrefsEstadosCarrosExc) {
      expect(
        existsSync(join(dirDist, `exclusivos/carros/${uf}/index.html`)),
      ).toBe(true);
    }
    // Totais da tabela batem 100% com as páginas `/exclusivos/carros/<uf>/`.
    {
      const tbody = rankEstadosCarrosExclusivos.match(
        /<tbody>[\s\S]*?<\/tbody>/,
      );
      expect(tbody).not.toBeNull();
      const linhas = [
        ...tbody![0]!.matchAll(
          /href="\.\.\/\.\.\/exclusivos\/carros\/([a-z]{2})\/"[\s\S]*?<td>([\d.]+)<\/td>/g,
        ),
      ];
      expect(linhas).toHaveLength(27);
      let qtdAnterior = Number.POSITIVE_INFINITY;
      for (const [, uf, qtdFmt] of linhas) {
        const qtd = Number(String(qtdFmt).replace(/\./g, ""));
        expect(qtd).toBeLessThanOrEqual(qtdAnterior);
        qtdAnterior = qtd;
        const htmlUf = readFileSync(
          join(dirDist, `exclusivos/carros/${uf}/index.html`),
          "utf8",
        );
        const kpiUf = kpiNumeroPrincipal(htmlUf);
        expect(kpiUf.valor).toBe(qtdFmt!);
      }
    }

    const rankEstadosMenosCarros = assertPaginaRankingEspecifico(
      "rankings/estados-menos-carros",
      "Estados com menos carros do Brasil — menor frota por UF | Quantos Carros",
      "#/ranking/estados?ord=valor-asc",
    );
    expect(rankEstadosMenosCarros).toContain("../estados-mais-carros/");
    expect(rankEstadosMenosCarros).toContain("../cidades-menos-carros/");
    expect(rankEstadosMenosCarros).toContain("../cidades-mais-carros/");
    expect(rankEstadosMenosCarros).toContain("../");
    expect(rankEstadosMenosCarros).toContain("../../exclusivos/carros/");
    expect(rankEstadosMenosCarros).toContain("../../exclusivos/motos/");
    expect(rankEstadosMenosCarros).toMatch(/ord=valor-asc/);
    expect(rankEstadosMenosCarros).not.toMatch(/\bTOTAL\b/);
    expect(rankEstadosMenosCarros).toContain("frota total");
    expect(rankEstadosMenosCarros).toMatch(
      /\d[\d.]* frota · .+ autos · .+% do Brasil/,
    );
    expect(rankEstadosMenosCarros).not.toContain("public/data/");
    expect(rankEstadosMenosCarros).not.toContain(".json");
    // Texto visível sem jargão interno (hrefs do CTA podem ter a âncora SPA).
    expect(rankEstadosMenosCarros).not.toMatch(/>[^<]*#\/ranking[^<]*</);
    expect(rankEstadosMenosCarros).toContain(
      'class="cta" href="../../#/ranking/estados?ord=valor-asc"',
    );
    expect(rankEstadosMenosCarros).toContain(
      "Abrir ranking interativo de menor frota total por estado",
    );
    expect(rankEstadosMenosCarros).toContain("Estados com menos carros");
    expect(rankEstadosMenosCarros).toContain("menor frota");
    // 27 UFs em ordem crescente: 1º = menor frota (Amapá).
    expect(rankEstadosMenosCarros).toMatch(/1\. Amapá \(AP\)/);
    expect(rankEstadosMenosCarros).toContain("../../estado/ap/");
    expect(rankEstadosMenosCarros).toContain("../../estado/rr/");
    expect(rankEstadosMenosCarros).toContain("../../estado/df/");
    const hrefsEstadosMenos = [
      ...rankEstadosMenosCarros.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\/"/g,
      ),
    ];
    expect(hrefsEstadosMenos).toHaveLength(27);
    // Ordem crescente: 27 linhas Item/Quantidade com frota crescente.
    const linhasFrota = [
      ...rankEstadosMenosCarros.matchAll(
        /<tr><td>(?:\d+\. [^<]+ \([A-Z]{2}\)|<a href="[^"]+">\d+\. [^<]+ \([A-Z]{2}\)<\/a>)<\/td><td>(\d[\d.]*) frota ·/g,
      ),
    ];
    expect(linhasFrota).toHaveLength(27);
    const frotas = linhasFrota.map((m) => Number(m[1]!.replace(/\./g, "")));
    for (let i = 1; i < frotas.length; i++) {
      expect(frotas[i]!).toBeGreaterThanOrEqual(frotas[i - 1]!);
    }
    const metaDescEstMenos = rankEstadosMenosCarros.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstMenos).not.toBeNull();
    expect(metaDescEstMenos![1]!.length).toBeLessThanOrEqual(155);
    const mLdEstMenos = rankEstadosMenosCarros.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstMenos).not.toBeNull();
    const ldEstMenos = JSON.parse(mLdEstMenos![1]!);
    expect(
      ldEstMenos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstMenos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosMenosCarros);
      expect(kpi.rotulo).toMatch(/^1º colocado: Amapá \(AP\) — menor frota$/);
      // Número do 1º (menor frota estadual) não pode parecer frota do Brasil.
      expect(Number(kpi.valor.replace(/\./g, ""))).toBeLessThan(1_000_000);
      expect(kpi.rotulo).not.toBe("Total de veículos");
    }

    const rankEstadosPorHab = assertPaginaRankingEspecifico(
      "rankings/estados-carros-por-habitante",
      "Estados com mais carros por habitante no Brasil — Ranking SENATRAN + IBGE | Quantos Carros",
      "#/ranking/estados?indicador=automoveis-por-mil",
    );
    expect(rankEstadosPorHab).toContain("../../estado/sp/");
    expect(rankEstadosPorHab).toContain("../../estado/df/");
    expect(rankEstadosPorHab).toContain("../../estado/sc/");
    expect(rankEstadosPorHab).toContain("../../exclusivos/carros/");
    expect(rankEstadosPorHab).toContain("../../exclusivos/motos/");
    expect(rankEstadosPorHab).toContain("../carros-por-habitante/");
    expect(rankEstadosPorHab).toContain("../estados-mais-carros/");
    expect(rankEstadosPorHab).toContain("../estados-motos-por-habitante/");
    expect(rankEstadosPorHab).toMatch(/por 1\.000 habitantes/i);
    expect(rankEstadosPorHab).toMatch(/\/ 1\.000 · .+ autos · .+ hab\./);
    expect(rankEstadosPorHab).not.toContain("public/data/");
    expect(rankEstadosPorHab).not.toContain(".json");
    expect(rankEstadosPorHab).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=automoveis-por-mil"',
    );
    const mLdEstadosPorHab = rankEstadosPorHab.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosPorHab).not.toBeNull();
    const ldEstadosPorHab = JSON.parse(mLdEstadosPorHab![1]!);
    expect(
      ldEstadosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosPorHab.matchAll(/href="\.\.\/\.\.\/estado\/[a-z]{2}\//g),
    ]).toHaveLength(27);

    const rankEstadosVeiculosPorHab = assertPaginaRankingEspecifico(
      "rankings/estados-veiculos-por-habitante",
      "Estados com mais veículos por habitante no Brasil — taxa de motorização | Quantos Carros",
      "#/ranking/estados?indicador=por-mil",
    );
    expect(rankEstadosVeiculosPorHab).toContain("../../estado/sp/");
    expect(rankEstadosVeiculosPorHab).toContain("../../estado/df/");
    expect(rankEstadosVeiculosPorHab).toContain("../../estado/sc/");
    expect(rankEstadosVeiculosPorHab).toContain("../../exclusivos/carros/");
    expect(rankEstadosVeiculosPorHab).toContain("../../exclusivos/motos/");
    expect(rankEstadosVeiculosPorHab).toContain(
      "../estados-carros-por-habitante/",
    );
    expect(rankEstadosVeiculosPorHab).toContain(
      "../estados-motos-por-habitante/",
    );
    expect(rankEstadosVeiculosPorHab).toContain(
      "../cidades-veiculos-por-habitante/",
    );
    expect(rankEstadosVeiculosPorHab).toContain("../carros-por-habitante/");
    expect(rankEstadosVeiculosPorHab).toContain("../motos-por-habitante/");
    expect(rankEstadosVeiculosPorHab).toContain("../estados-maior-frota/");
    expect(rankEstadosVeiculosPorHab).toContain("../estados-mais-carros/");
    expect(rankEstadosVeiculosPorHab).toContain("../");
    expect(rankEstadosVeiculosPorHab).toMatch(/por 1\.000 habitantes/i);
    expect(rankEstadosVeiculosPorHab).toMatch(/taxa de motorização/i);
    expect(rankEstadosVeiculosPorHab).toMatch(/indicador=por-mil/);
    expect(rankEstadosVeiculosPorHab).toMatch(
      /\/ 1\.000 · .+ frota · .+ hab\./,
    );
    expect(rankEstadosVeiculosPorHab).toMatch(
      /— (Norte|Nordeste|Sudeste|Sul|Centro-Oeste)/,
    );
    expect(rankEstadosVeiculosPorHab).toContain("estados-carros-por-habitante");
    expect(rankEstadosVeiculosPorHab).not.toContain("public/data/");
    expect(rankEstadosVeiculosPorHab).not.toContain(".json");
    expect(rankEstadosVeiculosPorHab).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=por-mil"',
    );
    expect(rankEstadosVeiculosPorHab).toContain(
      "Abrir ranking interativo de veículos por habitante por estado",
    );
    const metaDescEstadosVeiculosPorHab = rankEstadosVeiculosPorHab.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosVeiculosPorHab).not.toBeNull();
    expect(metaDescEstadosVeiculosPorHab![1]!.length).toBeLessThanOrEqual(155);
    const mLdEstadosVeiculosPorHab = rankEstadosVeiculosPorHab.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosVeiculosPorHab).not.toBeNull();
    const ldEstadosVeiculosPorHab = JSON.parse(mLdEstadosVeiculosPorHab![1]!);
    expect(
      ldEstadosVeiculosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosVeiculosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosVeiculosPorHab.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankCidadesVeiculosPorHab = assertPaginaRankingEspecifico(
      "rankings/cidades-veiculos-por-habitante",
      "Cidades com mais veículos por habitante no Brasil — taxa de motorização | Quantos Carros",
      "#/ranking/municipios?indicador=por-mil",
    );
    expect(rankCidadesVeiculosPorHab).toContain("../../exclusivos/carros/");
    expect(rankCidadesVeiculosPorHab).toContain("../../exclusivos/motos/");
    expect(rankCidadesVeiculosPorHab).toContain("../cidades-maior-frota/");
    expect(rankCidadesVeiculosPorHab).toContain(
      "../estados-veiculos-por-habitante/",
    );
    expect(rankCidadesVeiculosPorHab).toContain("../carros-por-habitante/");
    expect(rankCidadesVeiculosPorHab).toContain("../motos-por-habitante/");
    expect(rankCidadesVeiculosPorHab).toContain("../");
    expect(rankCidadesVeiculosPorHab).toMatch(/por 1\.000 habitantes/i);
    expect(rankCidadesVeiculosPorHab).toMatch(/taxa de motorização/i);
    expect(rankCidadesVeiculosPorHab).toMatch(
      /cidades com mais veículos por habitante/i,
    );
    expect(rankCidadesVeiculosPorHab).toMatch(/indicador=por-mil/);
    expect(rankCidadesVeiculosPorHab).toMatch(
      /\/ 1\.000 · .+ frota · .+ hab\./,
    );
    expect(rankCidadesVeiculosPorHab).not.toContain("public/data/");
    expect(rankCidadesVeiculosPorHab).not.toContain(".json");
    expect(rankCidadesVeiculosPorHab).not.toContain(
      "topMunicipiosPorVeiculosPorHabitante",
    );
    expect(rankCidadesVeiculosPorHab).not.toMatch(/\bTOTAL\b/);
    expect(rankCidadesVeiculosPorHab).not.toMatch(/\bAUTOMOVEL\b/);
    expect(rankCidadesVeiculosPorHab).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=por-mil"',
    );
    expect(rankCidadesVeiculosPorHab).toContain(
      "Abrir ranking interativo de veículos por habitante por município",
    );
    expect(rankCidadesVeiculosPorHab).not.toMatch(/>[^<]*#\/ranking\/[^<]*</);
    const kpiCidadesVeiculosPorHab = assertKpiRankingPrimeiroColocado(
      rankCidadesVeiculosPorHab,
    );
    expect(kpiCidadesVeiculosPorHab.rotulo).toMatch(
      /^1º colocado: .+ \([A-Z]{2}\) — veículos \/ 1\.000 hab\.$/,
    );
    expect(kpiCidadesVeiculosPorHab.rotulo).not.toBe("Total de veículos");
    const metaDescCidadesVeiculosPorHab = rankCidadesVeiculosPorHab.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesVeiculosPorHab).not.toBeNull();
    expect(metaDescCidadesVeiculosPorHab![1]!.length).toBeLessThanOrEqual(155);
    const mLdCidadesVeiculosPorHab = rankCidadesVeiculosPorHab.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesVeiculosPorHab).not.toBeNull();
    const ldCidadesVeiculosPorHab = JSON.parse(mLdCidadesVeiculosPorHab![1]!);
    expect(
      ldCidadesVeiculosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesVeiculosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 50 linhas: página estática `/cidade/` ou fallback SPA `#/municipio/<cod>`.
    const hrefsCidadesVeiculosPorHab = [
      ...rankCidadesVeiculosPorHab.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidadesVeiculosPorHab).toHaveLength(TOP_RANKINGS_ESPECIFICOS);
    // Tabela em ordem decrescente de veículos / 1.000 hab.
    {
      const taxas = [
        ...rankCidadesVeiculosPorHab.matchAll(
          /(\d[\d.,]*) \/ 1\.000 · [\d.]+ frota/g,
        ),
      ].map((m) => Number(m[1]!.replace(/\./g, "").replace(",", ".")));
      expect(taxas.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      for (let i = 1; i < taxas.length; i += 1) {
        expect(taxas[i - 1]!).toBeGreaterThanOrEqual(taxas[i]!);
      }
    }

    const rankMotos = assertPaginaRankingEspecifico(
      "rankings/cidades-mais-motos",
      "Cidades com mais motos no Brasil — SENATRAN | Quantos Carros",
      "#/ranking/municipios",
    );
    expect(rankMotos).toContain("../../cidade/sao-paulo/");
    expect(rankMotos).toContain("../../exclusivos/motos/");
    expect(rankMotos).toContain("../../exclusivos/carros/");
    expect(rankMotos).toContain("../motos-por-habitante/");

    const rankMotosPorHab = assertPaginaRankingEspecifico(
      "rankings/motos-por-habitante",
      "Cidades com mais motos por habitante no Brasil — SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(rankMotosPorHab).toMatch(/por 1\.000 habitantes/i);
    expect(rankMotosPorHab).toContain("../../cidade/");
    expect(rankMotosPorHab).toContain("../../estado/");
    expect(rankMotosPorHab).toContain("../../exclusivos/motos/");
    expect(rankMotosPorHab).toContain("../../exclusivos/carros/");
    expect(rankMotosPorHab).toContain("../cidades-mais-motos/");
    expect(rankMotosPorHab).toContain("../carros-por-habitante/");
    expect(rankMotosPorHab).toContain("../estados-motos-por-habitante/");
    expect(rankMotosPorHab).toContain("../cidades-veiculos-por-habitante/");
    expect(rankMotosPorHab).toContain("../estados-veiculos-por-habitante/");
    expect(rankMotosPorHab).toMatch(/mínimo de .+ habitantes/i);
    expect(rankMotosPorHab).not.toContain("public/data/");
    expect(rankMotosPorHab).not.toContain(".json");
    expect(rankMotosPorHab).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=motocicletas-por-mil"',
    );
    const mLdMotosPorHab = rankMotosPorHab.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdMotosPorHab).not.toBeNull();
    const ldMotosPorHab = JSON.parse(mLdMotosPorHab![1]!);
    expect(
      ldMotosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldMotosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect([
      ...rankMotosPorHab.matchAll(/href="\.\.\/\.\.\/cidade\/[^"]+\//g),
    ]).toHaveLength(TOP_RANKINGS_ESPECIFICOS);
    expect(
      [...rankMotosPorHab.matchAll(/href="\.\.\/\.\.\/estado\/[a-z]{2}\//g)]
        .length,
    ).toBeGreaterThan(0);

    const rankCaminhoes = assertPaginaRankingEspecifico(
      "rankings/cidades-mais-caminhoes",
      "Cidades com mais caminhões no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?tipo=caminhao",
    );
    expect(rankCaminhoes).toContain("../../cidade/sao-paulo/");
    expect(rankCaminhoes).toContain("../../exclusivos/carros/");
    expect(rankCaminhoes).toContain("../../exclusivos/motos/");
    expect(rankCaminhoes).toContain("../cidades-mais-motos/");
    expect(rankCaminhoes).toContain("../estados-mais-carros/");
    expect(rankCaminhoes).toContain("../estados-mais-caminhoes/");
    expect(rankCaminhoes).toContain("../cidades-mais-caminhonetes/");
    expect(rankCaminhoes).toContain("../estados-mais-caminhonetes/");
    expect(rankCaminhoes).toContain("../cidades-mais-onibus/");
    expect(rankCaminhoes).toContain("../estados-mais-onibus/");
    expect(rankCaminhoes).not.toContain("public/data/");
    expect(rankCaminhoes).not.toContain(".json");
    expect(rankCaminhoes).toContain(
      'class="cta" href="../../#/ranking/municipios?tipo=caminhao"',
    );
    const mLdCaminhoes = rankCaminhoes.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCaminhoes).not.toBeNull();
    const ldCaminhoes = JSON.parse(mLdCaminhoes![1]!);
    expect(
      ldCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // BreadcrumbList fica em script dedicado (assertPaginaRankingEspecifico)
    // Top 50 municípios (TOP_RANKINGS_ESPECIFICOS) linkados a /cidade/<slug>/
    expect([
      ...rankCaminhoes.matchAll(/href="\.\.\/\.\.\/cidade\/[^"]+\//g),
    ]).toHaveLength(TOP_RANKINGS_ESPECIFICOS);

    const rankCaminhonetes = assertPaginaRankingEspecifico(
      "rankings/cidades-mais-caminhonetes",
      "Cidades com mais caminhonetes no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?tipo=caminhonete",
    );
    expect(rankCaminhonetes).toContain("../../cidade/sao-paulo/");
    expect(rankCaminhonetes).toContain("../../exclusivos/carros/");
    expect(rankCaminhonetes).toContain("../../exclusivos/motos/");
    expect(rankCaminhonetes).toContain("../cidades-mais-caminhoes/");
    expect(rankCaminhonetes).toContain("../cidades-mais-carros/");
    expect(rankCaminhonetes).toContain("../estados-mais-caminhoes/");
    expect(rankCaminhonetes).toContain("../estados-mais-caminhonetes/");
    expect(rankCaminhonetes).toContain("../cidades-proporcao-caminhonetes/");
    expect(rankCaminhonetes).toContain("../estados-proporcao-caminhonetes/");
    expect(rankCaminhonetes).toContain("../cidades-mais-onibus/");
    expect(rankCaminhonetes).toContain("../estados-mais-onibus/");
    expect(rankCaminhonetes).not.toContain("public/data/");
    expect(rankCaminhonetes).not.toContain(".json");
    expect(rankCaminhonetes).toContain(
      'class="cta" href="../../#/ranking/municipios?tipo=caminhonete"',
    );
    const metaDescCaminhonetes = rankCaminhonetes.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCaminhonetes).not.toBeNull();
    expect(metaDescCaminhonetes![1]!.length).toBeLessThanOrEqual(155);
    const mLdCaminhonetes = rankCaminhonetes.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCaminhonetes).not.toBeNull();
    const ldCaminhonetes = JSON.parse(mLdCaminhonetes![1]!);
    expect(
      ldCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect([
      ...rankCaminhonetes.matchAll(/href="\.\.\/\.\.\/cidade\/[^"]+\//g),
    ]).toHaveLength(TOP_RANKINGS_ESPECIFICOS);

    const rankOnibus = assertPaginaRankingEspecifico(
      "rankings/cidades-mais-onibus",
      "Cidades com mais ônibus no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?tipo=onibus",
    );
    expect(rankOnibus).toContain("../../cidade/sao-paulo/");
    expect(rankOnibus).toContain("../../exclusivos/carros/");
    expect(rankOnibus).toContain("../../exclusivos/motos/");
    expect(rankOnibus).toContain("../cidades-mais-caminhoes/");
    expect(rankOnibus).toContain("../cidades-mais-caminhonetes/");
    expect(rankOnibus).toContain("../cidades-mais-carros/");
    expect(rankOnibus).toContain("../estados-mais-caminhoes/");
    expect(rankOnibus).toContain("../estados-mais-onibus/");
    expect(rankOnibus).toContain("../cidades-proporcao-onibus/");
    expect(rankOnibus).toContain("../estados-proporcao-onibus/");
    expect(rankOnibus).not.toContain("public/data/");
    expect(rankOnibus).not.toContain(".json");
    expect(rankOnibus).toContain(
      'class="cta" href="../../#/ranking/municipios?tipo=onibus"',
    );
    const metaDescOnibus = rankOnibus.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescOnibus).not.toBeNull();
    expect(metaDescOnibus![1]!.length).toBeLessThanOrEqual(155);
    const mLdOnibus = rankOnibus.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdOnibus).not.toBeNull();
    const ldOnibus = JSON.parse(mLdOnibus![1]!);
    expect(
      ldOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect([
      ...rankOnibus.matchAll(/href="\.\.\/\.\.\/cidade\/[^"]+\//g),
    ]).toHaveLength(TOP_RANKINGS_ESPECIFICOS);

    const rankCidadesEletricos = assertPaginaRankingEspecifico(
      "rankings/cidades-veiculos-eletricos",
      "Cidades com maior participação de elétricos e híbridos na frota — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=eletricos",
    );
    // #1 por % da frota (não São Paulo por contagem absoluta).
    expect(rankCidadesEletricos).toContain("Fernando de Noronha");
    expect(rankCidadesEletricos).toMatch(/1\.\s*Fernando de Noronha\s*\(PE\)/);
    expect(rankCidadesEletricos).toMatch(
      /\d[\d.,]*% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/,
    );
    expect(rankCidadesEletricos).toContain("1 elétrico ou híbrido");
    expect(rankCidadesEletricos).not.toMatch(
      /(?<![\d.])1 elétricos e híbridos\b/,
    );
    expect(rankCidadesEletricos).toContain("participação (%)");
    expect(rankCidadesEletricos).toContain("../../exclusivos/carros/");
    expect(rankCidadesEletricos).toContain("../../exclusivos/motos/");
    expect(rankCidadesEletricos).toContain("../../brasil/combustivel/");
    expect(rankCidadesEletricos).toContain("../estados-veiculos-eletricos/");
    expect(rankCidadesEletricos).toContain("../cidades-proporcao-eletricos/");
    expect(rankCidadesEletricos).toContain("../cidades-mais-onibus/");
    expect(rankCidadesEletricos).toContain("../estados-mais-onibus/");
    expect(rankCidadesEletricos).toContain("../cidades-mais-carros/");
    expect(rankCidadesEletricos).not.toContain("public/data/");
    expect(rankCidadesEletricos).not.toContain(".json");
    expect(rankCidadesEletricos).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankCidadesEletricos).not.toContain(
      "planilha oficial de combustíveis",
    );
    expect(rankCidadesEletricos).not.toContain("total da planilha");
    expect(rankCidadesEletricos).not.toContain("d_combustivel");
    expect(rankCidadesEletricos).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=eletricos"',
    );
    expect(rankCidadesEletricos).toContain(
      "Abrir ranking interativo de elétricos por município",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesEletricos);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Fernando de Noronha \(PE\) — % elétricos e híbridos$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(metricaPrimeiraLinhaTabela(rankCidadesEletricos));
      expect(kpi.valor).not.toBe(formatarNumero(166_276)); // SP absoluto
    }
    // Tabela em ordem decrescente de % (padrão "X% · N elétrico(s)").
    {
      const pcts = [
        ...rankCidadesEletricos.matchAll(
          /(\d[\d.,]+|< 0,01)% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/g,
        ),
      ].map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      expect(pcts.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
    }
    const metaDescCidadesEletricos = rankCidadesEletricos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesEletricos).not.toBeNull();
    expect(metaDescCidadesEletricos![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidadesEletricos![1]!).toContain("Fernando de Noronha");
    const mLdCidadesEletricos = rankCidadesEletricos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesEletricos).not.toBeNull();
    const ldCidadesEletricos = JSON.parse(mLdCidadesEletricos![1]!);
    expect(
      ldCidadesEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 50 linhas: página estática `/cidade/` ou fallback SPA combustível.
    const hrefsCidadesEletricos = [
      ...rankCidadesEletricos.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+\/combustivel)"/g,
      ),
    ];
    expect(hrefsCidadesEletricos).toHaveLength(TOP_RANKINGS_ESPECIFICOS);

    const rankEstadosCaminhoes = assertPaginaRankingEspecifico(
      "rankings/estados-mais-caminhoes",
      "Estados com mais caminhões no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=caminhao",
    );
    expect(rankEstadosCaminhoes).toContain("../../estado/sp/");
    expect(rankEstadosCaminhoes).toContain("../../estado/mg/");
    expect(rankEstadosCaminhoes).toContain("../../estado/pr/");
    expect(rankEstadosCaminhoes).toContain("../../exclusivos/carros/");
    expect(rankEstadosCaminhoes).toContain("../../exclusivos/motos/");
    expect(rankEstadosCaminhoes).toContain("../cidades-mais-caminhoes/");
    expect(rankEstadosCaminhoes).toContain("../cidades-mais-caminhonetes/");
    expect(rankEstadosCaminhoes).toContain("../estados-mais-caminhonetes/");
    expect(rankEstadosCaminhoes).toContain("../cidades-mais-onibus/");
    expect(rankEstadosCaminhoes).toContain("../estados-mais-onibus/");
    expect(rankEstadosCaminhoes).toContain("../estados-mais-motos/");
    expect(rankEstadosCaminhoes).toContain("../estados-mais-carros/");
    expect(rankEstadosCaminhoes).toContain("../estados-proporcao-caminhoes/");
    expect(rankEstadosCaminhoes).toContain("../estados-proporcao-diesel/");
    expect(rankEstadosCaminhoes).not.toContain("public/data/");
    expect(rankEstadosCaminhoes).not.toContain(".json");
    expect(rankEstadosCaminhoes).toMatch(/\(\d[\d.,]*%\)/);
    expect(rankEstadosCaminhoes).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=caminhao"',
    );
    const metaDescEstadosCaminhoes = rankEstadosCaminhoes.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosCaminhoes).not.toBeNull();
    expect(metaDescEstadosCaminhoes![1]!.length).toBeLessThanOrEqual(155);
    const mLdEstadosCaminhoes = rankEstadosCaminhoes.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosCaminhoes).not.toBeNull();
    const ldEstadosCaminhoes = JSON.parse(mLdEstadosCaminhoes![1]!);
    expect(
      ldEstadosCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosCaminhoes.matchAll(/href="\.\.\/\.\.\/estado\/[a-z]{2}\//g),
    ]).toHaveLength(27);

    const rankEstadosProporcaoCaminhoes = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-caminhoes",
      "Estados com maior proporção de caminhões na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=caminhao&indicador=tipo-pct",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoCaminhoes).toContain("../../estado/mt/");
    expect(rankEstadosProporcaoCaminhoes).toContain("../../estado/df/");
    expect(rankEstadosProporcaoCaminhoes).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoCaminhoes).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "../estados-mais-caminhoes/",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "../cidades-mais-caminhoes/",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "../estados-proporcao-carros/",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "../estados-proporcao-motos/",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "../estados-proporcao-caminhonetes/",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "../estados-proporcao-onibus/",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "../estados-proporcao-diesel/",
    );
    expect(rankEstadosProporcaoCaminhoes).toContain("../");
    expect(rankEstadosProporcaoCaminhoes).not.toMatch(/\bCAMINHAO\b/);
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "proporção de caminhões na frota total",
    );
    expect(rankEstadosProporcaoCaminhoes).toMatch(/tipo-pct/);
    expect(rankEstadosProporcaoCaminhoes).toMatch(
      /\d[\d.,]*% · .+ caminhões · .+ frota/,
    );
    expect(rankEstadosProporcaoCaminhoes).toMatch(
      /— (Norte|Nordeste|Sudeste|Sul|Centro-Oeste)/,
    );
    expect(rankEstadosProporcaoCaminhoes).not.toContain("public/data/");
    expect(rankEstadosProporcaoCaminhoes).not.toContain(".json");
    expect(rankEstadosProporcaoCaminhoes).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=caminhao&amp;indicador=tipo-pct"',
    );
    expect(rankEstadosProporcaoCaminhoes).toContain(
      "Abrir ranking interativo de proporção de caminhões por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankEstadosProporcaoCaminhoes,
      );
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de caminhões$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoCaminhoes),
      );
    }
    const metaDescEstadosProporcaoCaminhoes =
      rankEstadosProporcaoCaminhoes.match(
        /<meta name="description" content="([^"]*)"/,
      );
    expect(metaDescEstadosProporcaoCaminhoes).not.toBeNull();
    expect(metaDescEstadosProporcaoCaminhoes![1]!.length).toBeLessThanOrEqual(
      155,
    );
    const mLdEstadosProporcaoCaminhoes = rankEstadosProporcaoCaminhoes.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoCaminhoes).not.toBeNull();
    const ldEstadosProporcaoCaminhoes = JSON.parse(
      mLdEstadosProporcaoCaminhoes![1]!,
    );
    expect(
      ldEstadosProporcaoCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosProporcaoCaminhoes.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankCidadesProporcaoCaminhoes = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-caminhoes",
      "Cidades com maior proporção de caminhões na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
    );
    expect(rankCidadesProporcaoCaminhoes).toContain(
      "../estados-proporcao-caminhoes/",
    );
    expect(rankCidadesProporcaoCaminhoes).toContain(
      "../cidades-mais-caminhoes/",
    );
    expect(rankCidadesProporcaoCaminhoes).toContain(
      "../cidades-proporcao-motos/",
    );
    expect(rankCidadesProporcaoCaminhoes).toContain(
      "../cidades-proporcao-diesel/",
    );
    expect(rankCidadesProporcaoCaminhoes).toContain("../");
    expect(rankCidadesProporcaoCaminhoes).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoCaminhoes).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoCaminhoes).not.toMatch(/\bCAMINHAO\b/);
    expect(rankCidadesProporcaoCaminhoes).toContain(
      "proporção de caminhões na frota total",
    );
    expect(rankCidadesProporcaoCaminhoes).toMatch(/tipo-pct/);
    expect(rankCidadesProporcaoCaminhoes).toMatch(
      /\d[\d.,]*% · .+ caminhões · .+ frota/,
    );
    expect(rankCidadesProporcaoCaminhoes).not.toContain("public/data/");
    expect(rankCidadesProporcaoCaminhoes).not.toContain(".json");
    expect(rankCidadesProporcaoCaminhoes).toContain(
      'class="cta" href="../../#/ranking/municipios?tipo=caminhao&amp;indicador=tipo-pct"',
    );
    expect(rankCidadesProporcaoCaminhoes).toContain(
      "Abrir ranking interativo de proporção de caminhões por município",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankCidadesProporcaoCaminhoes,
      );
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de caminhões$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoCaminhoes),
      );
    }
    const metaDescCidadesProporcaoCaminhoes =
      rankCidadesProporcaoCaminhoes.match(
        /<meta name="description" content="([^"]*)"/,
      );
    expect(metaDescCidadesProporcaoCaminhoes).not.toBeNull();
    expect(metaDescCidadesProporcaoCaminhoes![1]!.length).toBeLessThanOrEqual(
      155,
    );
    const mLdCidadesProporcaoCaminhoes = rankCidadesProporcaoCaminhoes.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoCaminhoes).not.toBeNull();
    const ldCidadesProporcaoCaminhoes = JSON.parse(
      mLdCidadesProporcaoCaminhoes![1]!,
    );
    expect(
      ldCidadesProporcaoCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoCaminhoes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 50 linhas: página estática `/cidade/` ou fallback SPA `#/municipio/<cod>`.
    const hrefsCidadesProporcaoCaminhoes = [
      ...rankCidadesProporcaoCaminhoes.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoCaminhoes).toHaveLength(
      TOP_RANKINGS_ESPECIFICOS,
    );

    const rankEstadosCaminhonetes = assertPaginaRankingEspecifico(
      "rankings/estados-mais-caminhonetes",
      "Estados com mais caminhonetes no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=caminhonete",
    );
    expect(rankEstadosCaminhonetes).toContain("../../estado/sp/");
    expect(rankEstadosCaminhonetes).toContain("../../estado/mg/");
    expect(rankEstadosCaminhonetes).toContain("../../estado/pr/");
    expect(rankEstadosCaminhonetes).toContain("../../exclusivos/carros/");
    expect(rankEstadosCaminhonetes).toContain("../../exclusivos/motos/");
    expect(rankEstadosCaminhonetes).toContain("../cidades-mais-caminhonetes/");
    expect(rankEstadosCaminhonetes).toContain(
      "../estados-proporcao-caminhonetes/",
    );
    expect(rankEstadosCaminhonetes).toContain("../estados-mais-caminhoes/");
    expect(rankEstadosCaminhonetes).toContain("../cidades-mais-caminhoes/");
    expect(rankEstadosCaminhonetes).toContain("../cidades-mais-onibus/");
    expect(rankEstadosCaminhonetes).toContain("../estados-mais-onibus/");
    expect(rankEstadosCaminhonetes).toContain("../estados-mais-motos/");
    expect(rankEstadosCaminhonetes).toContain("../estados-mais-carros/");
    expect(rankEstadosCaminhonetes).not.toContain("public/data/");
    expect(rankEstadosCaminhonetes).not.toContain(".json");
    expect(rankEstadosCaminhonetes).toMatch(/\(\d[\d.,]*%\)/);
    expect(rankEstadosCaminhonetes).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=caminhonete"',
    );
    const metaDescEstadosCaminhonetes = rankEstadosCaminhonetes.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosCaminhonetes).not.toBeNull();
    expect(metaDescEstadosCaminhonetes![1]!.length).toBeLessThanOrEqual(155);
    const mLdEstadosCaminhonetes = rankEstadosCaminhonetes.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosCaminhonetes).not.toBeNull();
    const ldEstadosCaminhonetes = JSON.parse(mLdEstadosCaminhonetes![1]!);
    expect(
      ldEstadosCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosCaminhonetes.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankEstadosProporcaoCaminhonetes = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-caminhonetes",
      "Estados com maior proporção de caminhonetes na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoCaminhonetes).toContain("../../estado/mt/");
    expect(rankEstadosProporcaoCaminhonetes).toContain("../../estado/df/");
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../../exclusivos/carros/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../../exclusivos/motos/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../cidades-proporcao-caminhonetes/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../estados-mais-caminhonetes/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../cidades-mais-caminhonetes/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../estados-proporcao-caminhoes/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../estados-proporcao-carros/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../estados-proporcao-motos/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "../estados-proporcao-onibus/",
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain("../");
    expect(rankEstadosProporcaoCaminhonetes).not.toMatch(/\bCAMINHONETE\b/);
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "proporção de caminhonetes na frota total",
    );
    expect(rankEstadosProporcaoCaminhonetes).toMatch(/tipo-pct/);
    expect(rankEstadosProporcaoCaminhonetes).toMatch(
      /\d[\d.,]*% · .+ caminhonetes · .+ frota/,
    );
    expect(rankEstadosProporcaoCaminhonetes).toMatch(
      /— (Norte|Nordeste|Sudeste|Sul|Centro-Oeste)/,
    );
    expect(rankEstadosProporcaoCaminhonetes).not.toContain("public/data/");
    expect(rankEstadosProporcaoCaminhonetes).not.toContain(".json");
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=caminhonete&amp;indicador=tipo-pct"',
    );
    expect(rankEstadosProporcaoCaminhonetes).toContain(
      "Abrir ranking interativo de proporção de caminhonetes por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankEstadosProporcaoCaminhonetes,
      );
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de caminhonetes$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoCaminhonetes),
      );
    }
    const metaDescEstadosProporcaoCaminhonetes =
      rankEstadosProporcaoCaminhonetes.match(
        /<meta name="description" content="([^"]*)"/,
      );
    expect(metaDescEstadosProporcaoCaminhonetes).not.toBeNull();
    expect(
      metaDescEstadosProporcaoCaminhonetes![1]!.length,
    ).toBeLessThanOrEqual(155);
    expect(metaDescEstadosProporcaoCaminhonetes![1]!).toMatch(
      /proporção de caminhonetes na frota/i,
    );
    const mLdEstadosProporcaoCaminhonetes =
      rankEstadosProporcaoCaminhonetes.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
    expect(mLdEstadosProporcaoCaminhonetes).not.toBeNull();
    const ldEstadosProporcaoCaminhonetes = JSON.parse(
      mLdEstadosProporcaoCaminhonetes![1]!,
    );
    expect(
      ldEstadosProporcaoCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosProporcaoCaminhonetes);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-proporcao-caminhonetes/`,
      );
    }
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosProporcaoCaminhonetes.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankCidadesProporcaoCaminhonetes = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-caminhonetes",
      "Cidades com maior proporção de caminhonetes na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "../estados-proporcao-caminhonetes/",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "../cidades-mais-caminhonetes/",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "../estados-mais-caminhonetes/",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "../cidades-proporcao-caminhoes/",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "../cidades-proporcao-motos/",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain("../");
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "../../exclusivos/carros/",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "../../exclusivos/motos/",
    );
    expect(rankCidadesProporcaoCaminhonetes).not.toMatch(/\bCAMINHONETE\b/);
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "proporção de caminhonetes na frota total",
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "Cidades com maior proporção de caminhonetes na frota",
    );
    expect(rankCidadesProporcaoCaminhonetes).toMatch(/tipo-pct/);
    expect(rankCidadesProporcaoCaminhonetes).toMatch(
      /\d[\d.,]*% · .+ caminhonetes · .+ frota/,
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "prefers-color-scheme: dark",
    );
    expect(rankCidadesProporcaoCaminhonetes).not.toContain("public/data/");
    expect(rankCidadesProporcaoCaminhonetes).not.toContain(".json");
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      'class="cta" href="../../#/ranking/municipios?tipo=caminhonete&amp;indicador=tipo-pct"',
    );
    expect(rankCidadesProporcaoCaminhonetes).toContain(
      "Abrir ranking interativo de proporção de caminhonetes por município",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankCidadesProporcaoCaminhonetes,
      );
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de caminhonetes$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoCaminhonetes),
      );
    }
    const metaDescCidadesProporcaoCaminhonetes =
      rankCidadesProporcaoCaminhonetes.match(
        /<meta name="description" content="([^"]*)"/,
      );
    expect(metaDescCidadesProporcaoCaminhonetes).not.toBeNull();
    expect(
      metaDescCidadesProporcaoCaminhonetes![1]!.length,
    ).toBeLessThanOrEqual(155);
    expect(metaDescCidadesProporcaoCaminhonetes![1]!).toMatch(
      /proporção de caminhonetes na frota/i,
    );
    const mLdCidadesProporcaoCaminhonetes =
      rankCidadesProporcaoCaminhonetes.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
    expect(mLdCidadesProporcaoCaminhonetes).not.toBeNull();
    const ldCidadesProporcaoCaminhonetes = JSON.parse(
      mLdCidadesProporcaoCaminhonetes![1]!,
    );
    expect(
      ldCidadesProporcaoCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoCaminhonetes["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesProporcaoCaminhonetes);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-proporcao-caminhonetes/`,
      );
    }
    // 50 linhas: página estática `/cidade/` ou fallback SPA `#/municipio/<cod>`.
    const hrefsCidadesProporcaoCaminhonetes = [
      ...rankCidadesProporcaoCaminhonetes.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoCaminhonetes).toHaveLength(
      TOP_RANKINGS_ESPECIFICOS,
    );

    const rankEstadosProporcaoOnibus = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-onibus",
      "Estados com maior proporção de ônibus na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
    );
    expect(rankEstadosProporcaoOnibus).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoOnibus).toContain("../../estado/df/");
    expect(rankEstadosProporcaoOnibus).toContain("../../estado/rj/");
    expect(rankEstadosProporcaoOnibus).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoOnibus).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoOnibus).toContain(
      "../cidades-proporcao-onibus/",
    );
    expect(rankEstadosProporcaoOnibus).toContain("../estados-mais-onibus/");
    expect(rankEstadosProporcaoOnibus).toContain("../cidades-mais-onibus/");
    expect(rankEstadosProporcaoOnibus).toContain(
      "../estados-proporcao-caminhoes/",
    );
    expect(rankEstadosProporcaoOnibus).toContain(
      "../estados-proporcao-caminhonetes/",
    );
    expect(rankEstadosProporcaoOnibus).toContain(
      "../estados-proporcao-carros/",
    );
    expect(rankEstadosProporcaoOnibus).toContain("../estados-proporcao-motos/");
    expect(rankEstadosProporcaoOnibus).toContain("../");
    expect(rankEstadosProporcaoOnibus).not.toMatch(/\bONIBUS\b/);
    expect(rankEstadosProporcaoOnibus).toContain(
      "proporção de ônibus na frota total",
    );
    expect(rankEstadosProporcaoOnibus).toMatch(/tipo-pct/);
    expect(rankEstadosProporcaoOnibus).toMatch(
      /\d[\d.,]*% · .+ ônibus · .+ frota/,
    );
    expect(rankEstadosProporcaoOnibus).toMatch(
      /— (Norte|Nordeste|Sudeste|Sul|Centro-Oeste)/,
    );
    expect(rankEstadosProporcaoOnibus).not.toContain("public/data/");
    expect(rankEstadosProporcaoOnibus).not.toContain(".json");
    expect(rankEstadosProporcaoOnibus).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=onibus&amp;indicador=tipo-pct"',
    );
    expect(rankEstadosProporcaoOnibus).toContain(
      "Abrir ranking interativo de proporção de ônibus por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosProporcaoOnibus);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de ônibus$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoOnibus),
      );
    }
    const metaDescEstadosProporcaoOnibus = rankEstadosProporcaoOnibus.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosProporcaoOnibus).not.toBeNull();
    expect(metaDescEstadosProporcaoOnibus![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosProporcaoOnibus![1]!).toMatch(
      /proporção de ônibus na frota/i,
    );
    const mLdEstadosProporcaoOnibus = rankEstadosProporcaoOnibus.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoOnibus).not.toBeNull();
    const ldEstadosProporcaoOnibus = JSON.parse(mLdEstadosProporcaoOnibus![1]!);
    expect(
      ldEstadosProporcaoOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosProporcaoOnibus);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-proporcao-onibus/`,
      );
    }
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosProporcaoOnibus.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankCidadesProporcaoOnibus = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-onibus",
      "Cidades com maior proporção de ônibus na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
    );
    expect(rankCidadesProporcaoOnibus).toContain(
      "../estados-proporcao-onibus/",
    );
    expect(rankCidadesProporcaoOnibus).toContain("../cidades-mais-onibus/");
    expect(rankCidadesProporcaoOnibus).toContain("../estados-mais-onibus/");
    expect(rankCidadesProporcaoOnibus).toContain(
      "../cidades-proporcao-caminhoes/",
    );
    expect(rankCidadesProporcaoOnibus).toContain("../cidades-proporcao-motos/");
    expect(rankCidadesProporcaoOnibus).toContain("../");
    expect(rankCidadesProporcaoOnibus).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoOnibus).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoOnibus).not.toMatch(/\bONIBUS\b/);
    expect(rankCidadesProporcaoOnibus).toContain(
      "proporção de ônibus na frota total",
    );
    expect(rankCidadesProporcaoOnibus).toContain(
      "Cidades com maior proporção de ônibus na frota",
    );
    expect(rankCidadesProporcaoOnibus).toMatch(/tipo-pct/);
    expect(rankCidadesProporcaoOnibus).toMatch(
      /\d[\d.,]*% · .+ ônibus · .+ frota/,
    );
    expect(rankCidadesProporcaoOnibus).toContain("prefers-color-scheme: dark");
    expect(rankCidadesProporcaoOnibus).not.toContain("public/data/");
    expect(rankCidadesProporcaoOnibus).not.toContain(".json");
    expect(rankCidadesProporcaoOnibus).toContain(
      'class="cta" href="../../#/ranking/municipios?tipo=onibus&amp;indicador=tipo-pct"',
    );
    expect(rankCidadesProporcaoOnibus).toContain(
      "Abrir ranking interativo de proporção de ônibus por município",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesProporcaoOnibus);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de ônibus$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoOnibus),
      );
    }
    const metaDescCidadesProporcaoOnibus = rankCidadesProporcaoOnibus.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesProporcaoOnibus).not.toBeNull();
    expect(metaDescCidadesProporcaoOnibus![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidadesProporcaoOnibus![1]!).toMatch(
      /proporção de ônibus na frota/i,
    );
    const mLdCidadesProporcaoOnibus = rankCidadesProporcaoOnibus.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoOnibus).not.toBeNull();
    const ldCidadesProporcaoOnibus = JSON.parse(mLdCidadesProporcaoOnibus![1]!);
    expect(
      ldCidadesProporcaoOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesProporcaoOnibus);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-proporcao-onibus/`,
      );
    }
    // 50 linhas: página estática `/cidade/` ou fallback SPA `#/municipio/<cod>`.
    const hrefsCidadesProporcaoOnibus = [
      ...rankCidadesProporcaoOnibus.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoOnibus).toHaveLength(TOP_RANKINGS_ESPECIFICOS);

    const rankEstadosOnibus = assertPaginaRankingEspecifico(
      "rankings/estados-mais-onibus",
      "Estados com mais ônibus no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=onibus",
    );
    expect(rankEstadosOnibus).toContain("../../estado/sp/");
    expect(rankEstadosOnibus).toContain("../../estado/mg/");
    expect(rankEstadosOnibus).toContain("../../estado/rj/");
    expect(rankEstadosOnibus).toContain("../../exclusivos/carros/");
    expect(rankEstadosOnibus).toContain("../../exclusivos/motos/");
    expect(rankEstadosOnibus).toContain("../cidades-mais-onibus/");
    expect(rankEstadosOnibus).toContain("../estados-proporcao-onibus/");
    expect(rankEstadosOnibus).toContain("../estados-mais-caminhoes/");
    expect(rankEstadosOnibus).toContain("../cidades-mais-caminhoes/");
    expect(rankEstadosOnibus).toContain("../estados-mais-caminhonetes/");
    expect(rankEstadosOnibus).toContain("../cidades-mais-caminhonetes/");
    expect(rankEstadosOnibus).toContain("../estados-mais-motos/");
    expect(rankEstadosOnibus).toContain("../estados-mais-carros/");
    expect(rankEstadosOnibus).not.toContain("public/data/");
    expect(rankEstadosOnibus).not.toContain(".json");
    expect(rankEstadosOnibus).toMatch(/\(\d[\d.,]*%\)/);
    expect(rankEstadosOnibus).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=onibus"',
    );
    const metaDescEstadosOnibus = rankEstadosOnibus.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosOnibus).not.toBeNull();
    expect(metaDescEstadosOnibus![1]!.length).toBeLessThanOrEqual(155);
    const mLdEstadosOnibus = rankEstadosOnibus.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosOnibus).not.toBeNull();
    const ldEstadosOnibus = JSON.parse(mLdEstadosOnibus![1]!);
    expect(
      ldEstadosOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosOnibus["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosOnibus.matchAll(/href="\.\.\/\.\.\/estado\/[a-z]{2}\//g),
    ]).toHaveLength(27);

    const rankEstadosEletricos = assertPaginaRankingEspecifico(
      "rankings/estados-veiculos-eletricos",
      "Estados com maior participação de elétricos e híbridos na frota — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=eletricos",
    );
    // #1 por % da frota (Distrito Federal), não São Paulo por contagem absoluta.
    expect(rankEstadosEletricos).toMatch(/1\.\s*Distrito Federal\s*\(DF\)/);
    expect(rankEstadosEletricos).toContain("../../estado/df/");
    expect(rankEstadosEletricos).toContain("../../estado/sp/");
    expect(rankEstadosEletricos).toContain("../../estado/mg/");
    expect(rankEstadosEletricos).toMatch(
      /\d[\d.,]*% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/,
    );
    expect(rankEstadosEletricos).not.toMatch(/\b1 elétricos e híbridos\b/);
    expect(rankEstadosEletricos).toContain("participação (%)");
    expect(rankEstadosEletricos).toContain("../../exclusivos/carros/");
    expect(rankEstadosEletricos).toContain("../../exclusivos/motos/");
    expect(rankEstadosEletricos).toContain("../../brasil/combustivel/");
    expect(rankEstadosEletricos).toContain("../estados-proporcao-eletricos/");
    expect(rankEstadosEletricos).toContain("../cidades-veiculos-eletricos/");
    expect(rankEstadosEletricos).toContain("../estados-mais-onibus/");
    expect(rankEstadosEletricos).toContain("../estados-mais-caminhoes/");
    expect(rankEstadosEletricos).toContain("../estados-mais-caminhonetes/");
    expect(rankEstadosEletricos).toContain("../estados-mais-motos/");
    expect(rankEstadosEletricos).toContain("../estados-mais-carros/");
    expect(rankEstadosEletricos).not.toContain("public/data/");
    expect(rankEstadosEletricos).not.toContain(".json");
    expect(rankEstadosEletricos).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankEstadosEletricos).not.toContain(
      "planilha oficial de combustíveis",
    );
    expect(rankEstadosEletricos).not.toContain("total da planilha");
    expect(rankEstadosEletricos).not.toContain("d_combustivel");
    expect(rankEstadosEletricos).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=eletricos"',
    );
    expect(rankEstadosEletricos).toContain(
      "Abrir ranking interativo de elétricos por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosEletricos);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Distrito Federal \(DF\) — % elétricos e híbridos$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(metricaPrimeiraLinhaTabela(rankEstadosEletricos));
      expect(kpi.valor).not.toBe(formatarNumero(379_880)); // SP absoluto
      expect(kpi.valor).not.toBe(formatarNumero(88_600)); // DF contagem absoluta
      // Primeiro estado na tabela é DF (href df/ antes de sp/ na lista).
      const hrefsUf = [
        ...rankEstadosEletricos.matchAll(
          /href="\.\.\/\.\.\/estado\/([a-z]{2})\//g,
        ),
      ].map((m) => m[1]!);
      expect(hrefsUf[0]).toBe("df");
      expect(hrefsUf).not.toContain("br");
    }
    // Tabela em ordem decrescente de % da frota.
    {
      const pcts = [
        ...rankEstadosEletricos.matchAll(
          /(\d[\d.,]+|< 0,01)% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/g,
        ),
      ].map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      expect(pcts.length).toBe(27);
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
    }
    const metaDescEstadosEletricos = rankEstadosEletricos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosEletricos).not.toBeNull();
    expect(metaDescEstadosEletricos![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosEletricos![1]!).toContain("Distrito Federal");
    const mLdEstadosEletricos = rankEstadosEletricos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosEletricos).not.toBeNull();
    const ldEstadosEletricos = JSON.parse(mLdEstadosEletricos![1]!);
    expect(
      ldEstadosEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosEletricos.matchAll(/href="\.\.\/\.\.\/estado\/[a-z]{2}\//g),
    ]).toHaveLength(27);

    const rankEstadosProporcaoEletricos = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-eletricos",
      "Estados com maior proporção de veículos elétricos e híbridos no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=eletricos",
    );
    expect(rankEstadosProporcaoEletricos).toMatch(
      /1\.\s*Distrito Federal\s*\(DF\)/,
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../../estado/df/combustivel/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../../estado/sp/combustivel/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../../estado/mg/combustivel/",
    );
    expect(rankEstadosProporcaoEletricos).toMatch(
      /\d[\d.,]*% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/,
    );
    expect(rankEstadosProporcaoEletricos).not.toMatch(
      /\b1 elétricos e híbridos\b/,
    );
    expect(rankEstadosProporcaoEletricos).toContain("proporção");
    expect(rankEstadosProporcaoEletricos).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoEletricos).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoEletricos).toContain(
      "../../brasil/combustivel/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../estados-veiculos-eletricos/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../cidades-proporcao-eletricos/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../cidades-veiculos-eletricos/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../estados-proporcao-diesel/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../estados-proporcao-flex/",
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "../estados-proporcao-gasolina/",
    );
    expect(rankEstadosProporcaoEletricos).not.toContain("public/data/");
    expect(rankEstadosProporcaoEletricos).not.toContain(".json");
    expect(rankEstadosProporcaoEletricos).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankEstadosProporcaoEletricos).not.toContain(
      "planilha oficial de combustíveis",
    );
    expect(rankEstadosProporcaoEletricos).not.toContain("total da planilha");
    expect(rankEstadosProporcaoEletricos).not.toContain("d_combustivel");
    expect(rankEstadosProporcaoEletricos).not.toContain("sem inventar");
    expect(rankEstadosProporcaoEletricos).not.toContain(
      "sem cruzar outras planilhas",
    );
    expect(rankEstadosProporcaoEletricos).not.toContain("frota TOTAL");
    expect(rankEstadosProporcaoEletricos).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=eletricos"',
    );
    expect(rankEstadosProporcaoEletricos).toContain(
      "Abrir ranking interativo de proporção de elétricos por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankEstadosProporcaoEletricos,
      );
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Distrito Federal \(DF\) — % elétricos e híbridos$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoEletricos),
      );
      const hrefsUf = [
        ...rankEstadosProporcaoEletricos.matchAll(
          /href="\.\.\/\.\.\/estado\/([a-z]{2})\/combustivel\//g,
        ),
      ].map((m) => m[1]!);
      expect(hrefsUf).toHaveLength(27);
      expect(hrefsUf[0]).toBe("df");
      expect(hrefsUf).not.toContain("br");
    }
    // Tabela em ordem decrescente de % da frota.
    {
      const pcts = [
        ...rankEstadosProporcaoEletricos.matchAll(
          /(\d[\d.,]+|< 0,01)% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/g,
        ),
      ].map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      expect(pcts.length).toBe(27);
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
    }
    const metaDescEstadosProporcaoEletricos =
      rankEstadosProporcaoEletricos.match(
        /<meta name="description" content="([^"]*)"/,
      );
    expect(metaDescEstadosProporcaoEletricos).not.toBeNull();
    expect(metaDescEstadosProporcaoEletricos![1]!.length).toBeLessThanOrEqual(
      155,
    );
    expect(metaDescEstadosProporcaoEletricos![1]!).toContain(
      "Distrito Federal",
    );
    const mLdEstadosProporcaoEletricos = rankEstadosProporcaoEletricos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoEletricos).not.toBeNull();
    const ldEstadosProporcaoEletricos = JSON.parse(
      mLdEstadosProporcaoEletricos![1]!,
    );
    expect(
      ldEstadosProporcaoEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosProporcaoEletricos);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-proporcao-eletricos/`,
      );
    }

    const rankEstadosProporcaoDiesel = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-diesel",
      "Estados com maior proporção de veículos a diesel no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=diesel-pct",
    );
    expect(rankEstadosProporcaoDiesel).toMatch(/1\.\s*Mato Grosso\s*\(MT\)/);
    expect(rankEstadosProporcaoDiesel).toContain("../../estado/mt/");
    expect(rankEstadosProporcaoDiesel).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoDiesel).toContain("../../estado/rj/");
    expect(rankEstadosProporcaoDiesel).toContain("../../estado/df/");
    expect(rankEstadosProporcaoDiesel).toMatch(
      /\d[\d.,]*% · [\d.]+ a diesel · [\d.]+ frota/,
    );
    expect(rankEstadosProporcaoDiesel).toContain("proporção");
    expect(rankEstadosProporcaoDiesel).toContain("veículos a diesel");
    expect(rankEstadosProporcaoDiesel).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoDiesel).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoDiesel).toContain("../../brasil/combustivel/");
    expect(rankEstadosProporcaoDiesel).toContain(
      "../cidades-proporcao-diesel/",
    );
    expect(rankEstadosProporcaoDiesel).toContain(
      "../estados-proporcao-eletricos/",
    );
    expect(rankEstadosProporcaoDiesel).toContain("../estados-proporcao-flex/");
    expect(rankEstadosProporcaoDiesel).toContain(
      "../estados-proporcao-gasolina/",
    );
    expect(rankEstadosProporcaoDiesel).toContain("../cidades-proporcao-flex/");
    expect(rankEstadosProporcaoDiesel).toContain(
      "../cidades-proporcao-gasolina/",
    );
    expect(rankEstadosProporcaoDiesel).toContain(
      "../estados-proporcao-caminhoes/",
    );
    expect(rankEstadosProporcaoDiesel).toContain("../estados-mais-caminhoes/");
    expect(rankEstadosProporcaoDiesel).not.toContain("public/data/");
    expect(rankEstadosProporcaoDiesel).not.toContain(".json");
    expect(rankEstadosProporcaoDiesel).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankEstadosProporcaoDiesel).toContain("slug diesel");
    expect(rankEstadosProporcaoDiesel).toContain("DIESEL");
    expect(rankEstadosProporcaoDiesel).toContain("diesel/elétrico");
    expect(rankEstadosProporcaoDiesel).not.toContain("d_combustivel");
    expect(rankEstadosProporcaoDiesel).not.toContain("sem inventar");
    expect(rankEstadosProporcaoDiesel).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=diesel-pct"',
    );
    expect(rankEstadosProporcaoDiesel).toContain(
      "Abrir ranking interativo de proporção de diesel por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosProporcaoDiesel);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Mato Grosso \(MT\) — % a diesel$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoDiesel),
      );
      const hrefsUf = [
        ...rankEstadosProporcaoDiesel.matchAll(
          /href="\.\.\/\.\.\/estado\/([a-z]{2})\//g,
        ),
      ].map((m) => m[1]!);
      expect(hrefsUf).toHaveLength(27);
      expect(hrefsUf[0]).toBe("mt");
      expect(hrefsUf).not.toContain("br");
      expect(new Set(hrefsUf).size).toBe(27);
    }
    // Tabela em ordem decrescente de % diesel.
    {
      const pcts = [
        ...rankEstadosProporcaoDiesel.matchAll(
          /(\d[\d.,]+|< 0,01)% · [\d.]+ a diesel ·/g,
        ),
      ].map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      expect(pcts.length).toBe(27);
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
    }
    const metaDescEstadosProporcaoDiesel = rankEstadosProporcaoDiesel.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosProporcaoDiesel).not.toBeNull();
    expect(metaDescEstadosProporcaoDiesel![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosProporcaoDiesel![1]!).toContain("Mato Grosso");
    expect(metaDescEstadosProporcaoDiesel![1]!).toMatch(/diesel/i);
    const mLdEstadosProporcaoDiesel = rankEstadosProporcaoDiesel.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoDiesel).not.toBeNull();
    const ldEstadosProporcaoDiesel = JSON.parse(mLdEstadosProporcaoDiesel![1]!);
    expect(
      ldEstadosProporcaoDiesel["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoDiesel["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoDiesel["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "BreadcrumbList",
      ),
    ).toBe(false); // BreadcrumbList fica em script dedicado
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosProporcaoDiesel);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-proporcao-diesel/`,
      );
    }

    const rankEstadosProporcaoFlex = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-flex",
      "Estados com maior proporção de carros flex no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=flex-pct",
    );
    expect(rankEstadosProporcaoFlex).toMatch(/1\.\s*Distrito Federal\s*\(DF\)/);
    expect(rankEstadosProporcaoFlex).toContain("../../estado/df/");
    expect(rankEstadosProporcaoFlex).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoFlex).toContain("../../estado/rj/");
    expect(rankEstadosProporcaoFlex).toContain("../../estado/am/");
    expect(rankEstadosProporcaoFlex).toMatch(
      /\d[\d.,]*% · [\d.]+ flex · [\d.]+ frota/,
    );
    expect(rankEstadosProporcaoFlex).toContain("proporção");
    expect(rankEstadosProporcaoFlex).toContain(
      "maior proporção de carros flex",
    );
    expect(rankEstadosProporcaoFlex).toContain("mais veículos flex");
    expect(rankEstadosProporcaoFlex).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoFlex).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoFlex).toContain("../../brasil/combustivel/");
    expect(rankEstadosProporcaoFlex).toContain("../estados-proporcao-diesel/");
    expect(rankEstadosProporcaoFlex).toContain(
      "../estados-proporcao-gasolina/",
    );
    expect(rankEstadosProporcaoFlex).toContain(
      "../estados-proporcao-eletricos/",
    );
    expect(rankEstadosProporcaoFlex).toContain("../cidades-proporcao-flex/");
    expect(rankEstadosProporcaoFlex).toContain("../cidades-proporcao-diesel/");
    expect(rankEstadosProporcaoFlex).toContain(
      "../cidades-proporcao-gasolina/",
    );
    expect(rankEstadosProporcaoFlex).toContain(
      "../cidades-proporcao-eletricos/",
    );
    expect(rankEstadosProporcaoFlex).not.toContain("public/data/");
    expect(rankEstadosProporcaoFlex).not.toContain(".json");
    expect(rankEstadosProporcaoFlex).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankEstadosProporcaoFlex).toContain("slug alcool-gasolina");
    expect(rankEstadosProporcaoFlex).toContain("ALCOOL/GASOLINA");
    expect(rankEstadosProporcaoFlex).toContain("Álcool / Gasolina (flex)");
    expect(rankEstadosProporcaoFlex).toContain("flex + GNV");
    expect(rankEstadosProporcaoFlex).toContain("híbrido flex");
    expect(rankEstadosProporcaoFlex).not.toContain("d_combustivel");
    expect(rankEstadosProporcaoFlex).not.toContain("sem inventar");
    expect(rankEstadosProporcaoFlex).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=flex-pct"',
    );
    expect(rankEstadosProporcaoFlex).toContain(
      "Abrir ranking interativo de proporção de flex por estado",
    );
    expect(rankEstadosProporcaoFlex).toContain("prefers-color-scheme: dark");
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosProporcaoFlex);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Distrito Federal \(DF\) — % flex$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoFlex),
      );
      const hrefsUf = [
        ...rankEstadosProporcaoFlex.matchAll(
          /href="\.\.\/\.\.\/estado\/([a-z]{2})\//g,
        ),
      ].map((m) => m[1]!);
      expect(hrefsUf).toHaveLength(27);
      expect(hrefsUf[0]).toBe("df");
      expect(hrefsUf).not.toContain("br");
      expect(new Set(hrefsUf).size).toBe(27);
    }
    // Tabela em ordem decrescente de % flex.
    {
      const pcts = [
        ...rankEstadosProporcaoFlex.matchAll(
          /(\d[\d.,]+|< 0,01)% · [\d.]+ flex ·/g,
        ),
      ].map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      expect(pcts.length).toBe(27);
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
    }
    const metaDescEstadosProporcaoFlex = rankEstadosProporcaoFlex.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosProporcaoFlex).not.toBeNull();
    expect(metaDescEstadosProporcaoFlex![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosProporcaoFlex![1]!).toContain("Distrito Federal");
    expect(metaDescEstadosProporcaoFlex![1]!).toMatch(/flex/i);
    expect(metaDescEstadosProporcaoFlex![1]!).toContain(
      "maior proporção de carros flex",
    );
    const mLdEstadosProporcaoFlex = rankEstadosProporcaoFlex.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoFlex).not.toBeNull();
    const ldEstadosProporcaoFlex = JSON.parse(mLdEstadosProporcaoFlex![1]!);
    expect(
      ldEstadosProporcaoFlex["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoFlex["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoFlex["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "BreadcrumbList",
      ),
    ).toBe(false); // BreadcrumbList fica em script dedicado
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosProporcaoFlex);
      expect(ultimo.item).toBe(`${URL_BASE}/rankings/estados-proporcao-flex/`);
    }

    const rankEstadosProporcaoGasolina = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-gasolina",
      "Estados com maior proporção de veículos a gasolina no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=gasolina-pct",
    );
    expect(rankEstadosProporcaoGasolina).toMatch(/1\.\s*Piauí\s*\(PI\)/);
    expect(rankEstadosProporcaoGasolina).toContain("../../estado/pi/");
    expect(rankEstadosProporcaoGasolina).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoGasolina).toContain("../../estado/rj/");
    expect(rankEstadosProporcaoGasolina).toContain("../../estado/df/");
    expect(rankEstadosProporcaoGasolina).toMatch(
      /\d[\d.,]*% · [\d.]+ a gasolina · [\d.]+ frota/,
    );
    expect(rankEstadosProporcaoGasolina).toContain("proporção");
    expect(rankEstadosProporcaoGasolina).toContain(
      "maior proporção de veículos a gasolina",
    );
    expect(rankEstadosProporcaoGasolina).toContain("mais veículos a gasolina");
    expect(rankEstadosProporcaoGasolina).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoGasolina).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoGasolina).toContain("../../brasil/combustivel/");
    expect(rankEstadosProporcaoGasolina).toContain(
      "../estados-proporcao-diesel/",
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "../estados-proporcao-flex/",
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "../estados-proporcao-eletricos/",
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "../cidades-proporcao-gasolina/",
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "../cidades-proporcao-flex/",
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "../cidades-proporcao-diesel/",
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "../cidades-proporcao-eletricos/",
    );
    expect(rankEstadosProporcaoGasolina).not.toContain("public/data/");
    expect(rankEstadosProporcaoGasolina).not.toContain(".json");
    expect(rankEstadosProporcaoGasolina).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankEstadosProporcaoGasolina).toContain("slug gasolina");
    expect(rankEstadosProporcaoGasolina).toContain("GASOLINA");
    expect(rankEstadosProporcaoGasolina).toContain("alcool-gasolina");
    expect(rankEstadosProporcaoGasolina).toContain("flex");
    expect(rankEstadosProporcaoGasolina).not.toContain("d_combustivel");
    expect(rankEstadosProporcaoGasolina).not.toContain("sem inventar");
    expect(rankEstadosProporcaoGasolina).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=gasolina-pct"',
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "Abrir ranking interativo de proporção de gasolina por estado",
    );
    expect(rankEstadosProporcaoGasolina).toContain(
      "prefers-color-scheme: dark",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankEstadosProporcaoGasolina,
      );
      expect(kpi.rotulo).toMatch(/^1º colocado: Piauí \(PI\) — % a gasolina$/);
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoGasolina),
      );
      const hrefsUf = [
        ...rankEstadosProporcaoGasolina.matchAll(
          /href="\.\.\/\.\.\/estado\/([a-z]{2})\//g,
        ),
      ].map((m) => m[1]!);
      expect(hrefsUf).toHaveLength(27);
      expect(hrefsUf[0]).toBe("pi");
      expect(hrefsUf).not.toContain("br");
      expect(new Set(hrefsUf).size).toBe(27);
    }
    // Tabela em ordem decrescente de % gasolina.
    {
      const pcts = [
        ...rankEstadosProporcaoGasolina.matchAll(
          /(\d[\d.,]+|< 0,01)% · [\d.]+ a gasolina ·/g,
        ),
      ].map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      expect(pcts.length).toBe(27);
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
    }
    const metaDescEstadosProporcaoGasolina = rankEstadosProporcaoGasolina.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosProporcaoGasolina).not.toBeNull();
    expect(metaDescEstadosProporcaoGasolina![1]!.length).toBeLessThanOrEqual(
      155,
    );
    expect(metaDescEstadosProporcaoGasolina![1]!).toContain("Piauí");
    expect(metaDescEstadosProporcaoGasolina![1]!).toMatch(/gasolina/i);
    expect(metaDescEstadosProporcaoGasolina![1]!).toContain(
      "maior proporção de veículos a gasolina",
    );
    const mLdEstadosProporcaoGasolina = rankEstadosProporcaoGasolina.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoGasolina).not.toBeNull();
    const ldEstadosProporcaoGasolina = JSON.parse(
      mLdEstadosProporcaoGasolina![1]!,
    );
    expect(
      ldEstadosProporcaoGasolina["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoGasolina["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoGasolina["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "BreadcrumbList",
      ),
    ).toBe(false); // BreadcrumbList fica em script dedicado
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosProporcaoGasolina);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-proporcao-gasolina/`,
      );
    }

    const rankCidadesProporcaoDiesel = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-diesel",
      "Cidades com maior proporção de veículos a diesel no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=diesel-pct",
    );
    expect(rankCidadesProporcaoDiesel).toMatch(
      /1\.\s*Três Cachoeiras\s*\(RS\)/,
    );
    expect(rankCidadesProporcaoDiesel).toContain("Três Cachoeiras");
    expect(rankCidadesProporcaoDiesel).toMatch(
      /\d[\d.,]*% · [\d.]+ a diesel · [\d.]+ frota/,
    );
    expect(rankCidadesProporcaoDiesel).toContain("proporção");
    expect(rankCidadesProporcaoDiesel).toContain("veículos a diesel");
    expect(rankCidadesProporcaoDiesel).toContain(
      "cidades com mais carros a diesel",
    );
    expect(rankCidadesProporcaoDiesel).toContain("pelo menos 10.000 veículos");
    expect(rankCidadesProporcaoDiesel).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoDiesel).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoDiesel).toContain("../../brasil/combustivel/");
    expect(rankCidadesProporcaoDiesel).toContain(
      "../estados-proporcao-diesel/",
    );
    expect(rankCidadesProporcaoDiesel).toContain(
      "../cidades-proporcao-eletricos/",
    );
    expect(rankCidadesProporcaoDiesel).toContain(
      "../cidades-proporcao-caminhoes/",
    );
    expect(rankCidadesProporcaoDiesel).not.toContain("public/data/");
    expect(rankCidadesProporcaoDiesel).not.toContain(".json");
    expect(rankCidadesProporcaoDiesel).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankCidadesProporcaoDiesel).toContain("slug diesel");
    expect(rankCidadesProporcaoDiesel).toContain("DIESEL");
    expect(rankCidadesProporcaoDiesel).toContain("diesel/elétrico");
    expect(rankCidadesProporcaoDiesel).not.toContain("d_combustivel");
    expect(rankCidadesProporcaoDiesel).not.toContain("sem inventar");
    expect(rankCidadesProporcaoDiesel).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=diesel-pct"',
    );
    expect(rankCidadesProporcaoDiesel).toContain(
      "Abrir ranking interativo de proporção de diesel por município",
    );
    expect(rankCidadesProporcaoDiesel).toContain("prefers-color-scheme: dark");
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesProporcaoDiesel);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Três Cachoeiras \(RS\) — % a diesel$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoDiesel),
      );
    }
    // Top 50 em ordem decrescente de % diesel; frota mínima respeitada.
    {
      const linhas = [
        ...rankCidadesProporcaoDiesel.matchAll(
          /(\d[\d.,]+|< 0,01)% · ([\d.]+) a diesel · ([\d.]+) frota/g,
        ),
      ];
      expect(linhas.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      const pcts = linhas.map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      const frotas = linhas.map((m) => Number(m[3]!.replace(/\./g, "")));
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
      for (const n of frotas) {
        expect(n).toBeGreaterThanOrEqual(MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES);
      }
    }
    const hrefsCidadesProporcaoDiesel = [
      ...rankCidadesProporcaoDiesel.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+(?:\/combustivel)?)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoDiesel).toHaveLength(TOP_RANKINGS_ESPECIFICOS);
    const metaDescCidadesProporcaoDiesel = rankCidadesProporcaoDiesel.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesProporcaoDiesel).not.toBeNull();
    expect(metaDescCidadesProporcaoDiesel![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidadesProporcaoDiesel![1]!).toContain("Três Cachoeiras");
    expect(metaDescCidadesProporcaoDiesel![1]!).toMatch(/diesel/i);
    expect(metaDescCidadesProporcaoDiesel![1]!).toMatch(/proporção/i);
    const mLdCidadesProporcaoDiesel = rankCidadesProporcaoDiesel.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoDiesel).not.toBeNull();
    const ldCidadesProporcaoDiesel = JSON.parse(mLdCidadesProporcaoDiesel![1]!);
    expect(
      ldCidadesProporcaoDiesel["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoDiesel["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoDiesel["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "BreadcrumbList",
      ),
    ).toBe(false); // BreadcrumbList fica em script dedicado
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesProporcaoDiesel);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-proporcao-diesel/`,
      );
    }
    expect(rankCidadesProporcaoDiesel).toContain("../cidades-proporcao-flex/");
    expect(rankCidadesProporcaoDiesel).toContain(
      "../cidades-proporcao-gasolina/",
    );

    const rankCidadesProporcaoGasolina = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-gasolina",
      "Cidades com maior proporção de veículos a gasolina no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=gasolina-pct",
    );
    expect(rankCidadesProporcaoGasolina).toMatch(/1\.\s*Codó\s*\(MA\)/);
    expect(rankCidadesProporcaoGasolina).toContain("Codó");
    expect(rankCidadesProporcaoGasolina).toMatch(
      /\d[\d.,]*% · [\d.]+ a gasolina · [\d.]+ frota/,
    );
    expect(rankCidadesProporcaoGasolina).toContain("proporção");
    expect(rankCidadesProporcaoGasolina).toContain(
      "maior proporção de veículos a gasolina",
    );
    expect(rankCidadesProporcaoGasolina).toContain("mais veículos a gasolina");
    expect(rankCidadesProporcaoGasolina).toContain(
      "pelo menos 10.000 veículos",
    );
    expect(rankCidadesProporcaoGasolina).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoGasolina).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoGasolina).toContain("../../brasil/combustivel/");
    expect(rankCidadesProporcaoGasolina).toContain(
      "../estados-proporcao-gasolina/",
    );
    expect(rankCidadesProporcaoGasolina).toContain(
      "../cidades-proporcao-flex/",
    );
    expect(rankCidadesProporcaoGasolina).toContain(
      "../cidades-proporcao-diesel/",
    );
    expect(rankCidadesProporcaoGasolina).toContain(
      "../cidades-proporcao-eletricos/",
    );
    expect(rankCidadesProporcaoGasolina).not.toContain("public/data/");
    expect(rankCidadesProporcaoGasolina).not.toContain(".json");
    expect(rankCidadesProporcaoGasolina).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankCidadesProporcaoGasolina).toContain("slug gasolina");
    expect(rankCidadesProporcaoGasolina).toContain("GASOLINA");
    expect(rankCidadesProporcaoGasolina).toContain("alcool-gasolina");
    expect(rankCidadesProporcaoGasolina).toContain("flex");
    expect(rankCidadesProporcaoGasolina).not.toContain("d_combustivel");
    expect(rankCidadesProporcaoGasolina).not.toContain("sem inventar");
    expect(rankCidadesProporcaoGasolina).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=gasolina-pct"',
    );
    expect(rankCidadesProporcaoGasolina).toContain(
      "Abrir ranking interativo de proporção de gasolina por município",
    );
    expect(rankCidadesProporcaoGasolina).toContain(
      "prefers-color-scheme: dark",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankCidadesProporcaoGasolina,
      );
      expect(kpi.rotulo).toMatch(/^1º colocado: Codó \(MA\) — % a gasolina$/);
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoGasolina),
      );
    }
    // Top 50 em ordem decrescente de % gasolina; frota mínima respeitada.
    {
      const linhas = [
        ...rankCidadesProporcaoGasolina.matchAll(
          /(\d[\d.,]+|< 0,01)% · ([\d.]+) a gasolina · ([\d.]+) frota/g,
        ),
      ];
      expect(linhas.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      const pcts = linhas.map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      const frotas = linhas.map((m) => Number(m[3]!.replace(/\./g, "")));
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
      for (const n of frotas) {
        expect(n).toBeGreaterThanOrEqual(
          MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES,
        );
      }
    }
    const hrefsCidadesProporcaoGasolina = [
      ...rankCidadesProporcaoGasolina.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+(?:\/combustivel)?)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoGasolina).toHaveLength(
      TOP_RANKINGS_ESPECIFICOS,
    );
    expect(rankCidadesProporcaoGasolina).toContain("../../cidade/");
    const metaDescCidadesProporcaoGasolina = rankCidadesProporcaoGasolina.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesProporcaoGasolina).not.toBeNull();
    expect(metaDescCidadesProporcaoGasolina![1]!.length).toBeLessThanOrEqual(
      155,
    );
    expect(metaDescCidadesProporcaoGasolina![1]!).toContain("Codó");
    expect(metaDescCidadesProporcaoGasolina![1]!).toMatch(/gasolina/i);
    expect(metaDescCidadesProporcaoGasolina![1]!).toContain(
      "maior proporção de veículos a gasolina",
    );
    const mLdCidadesProporcaoGasolina = rankCidadesProporcaoGasolina.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoGasolina).not.toBeNull();
    const ldCidadesProporcaoGasolina = JSON.parse(
      mLdCidadesProporcaoGasolina![1]!,
    );
    expect(
      ldCidadesProporcaoGasolina["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoGasolina["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoGasolina["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "BreadcrumbList",
      ),
    ).toBe(false); // BreadcrumbList fica em script dedicado
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesProporcaoGasolina);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-proporcao-gasolina/`,
      );
    }

    const rankCidadesProporcaoFlex = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-flex",
      "Cidades com maior proporção de carros flex no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(rankCidadesProporcaoFlex).toMatch(/1\.\s*Belo Horizonte\s*\(MG\)/);
    expect(rankCidadesProporcaoFlex).toContain("Belo Horizonte");
    expect(rankCidadesProporcaoFlex).toMatch(
      /\d[\d.,]*% · [\d.]+ flex · [\d.]+ frota/,
    );
    expect(rankCidadesProporcaoFlex).toContain("proporção");
    expect(rankCidadesProporcaoFlex).toContain(
      "maior proporção de carros flex",
    );
    expect(rankCidadesProporcaoFlex).toContain("mais veículos flex");
    expect(rankCidadesProporcaoFlex).toContain("pelo menos 10.000 veículos");
    expect(rankCidadesProporcaoFlex).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoFlex).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoFlex).toContain("../../brasil/combustivel/");
    expect(rankCidadesProporcaoFlex).toContain("../estados-proporcao-flex/");
    expect(rankCidadesProporcaoFlex).toContain(
      "../estados-proporcao-gasolina/",
    );
    expect(rankCidadesProporcaoFlex).toContain(
      "../cidades-proporcao-gasolina/",
    );
    expect(rankCidadesProporcaoFlex).toContain("../cidades-proporcao-diesel/");
    expect(rankCidadesProporcaoFlex).toContain(
      "../cidades-proporcao-eletricos/",
    );
    expect(rankCidadesProporcaoFlex).not.toContain("public/data/");
    expect(rankCidadesProporcaoFlex).not.toContain(".json");
    expect(rankCidadesProporcaoFlex).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankCidadesProporcaoFlex).toContain("slug alcool-gasolina");
    expect(rankCidadesProporcaoFlex).toContain("ALCOOL/GASOLINA");
    expect(rankCidadesProporcaoFlex).toContain("Álcool / Gasolina (flex)");
    expect(rankCidadesProporcaoFlex).toContain("flex + GNV");
    expect(rankCidadesProporcaoFlex).toContain("híbrido flex");
    expect(rankCidadesProporcaoFlex).not.toContain("d_combustivel");
    expect(rankCidadesProporcaoFlex).not.toContain("sem inventar");
    expect(rankCidadesProporcaoFlex).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=flex-pct"',
    );
    expect(rankCidadesProporcaoFlex).toContain(
      "Abrir ranking interativo de proporção de flex por município",
    );
    expect(rankCidadesProporcaoFlex).toContain("prefers-color-scheme: dark");
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesProporcaoFlex);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Belo Horizonte \(MG\) — % flex$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoFlex),
      );
    }
    // Top 50 em ordem decrescente de % flex; frota mínima respeitada.
    {
      const linhas = [
        ...rankCidadesProporcaoFlex.matchAll(
          /(\d[\d.,]+|< 0,01)% · ([\d.]+) flex · ([\d.]+) frota/g,
        ),
      ];
      expect(linhas.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      const pcts = linhas.map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      const frotas = linhas.map((m) => Number(m[3]!.replace(/\./g, "")));
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
      for (const n of frotas) {
        expect(n).toBeGreaterThanOrEqual(MIN_VEICULOS_PROPORCAO_FLEX_CIDADES);
      }
    }
    const hrefsCidadesProporcaoFlex = [
      ...rankCidadesProporcaoFlex.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+(?:\/combustivel)?)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoFlex).toHaveLength(TOP_RANKINGS_ESPECIFICOS);
    expect(rankCidadesProporcaoFlex).toContain("../../cidade/");
    const metaDescCidadesProporcaoFlex = rankCidadesProporcaoFlex.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesProporcaoFlex).not.toBeNull();
    expect(metaDescCidadesProporcaoFlex![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidadesProporcaoFlex![1]!).toContain("Belo Horizonte");
    expect(metaDescCidadesProporcaoFlex![1]!).toMatch(/flex/i);
    expect(metaDescCidadesProporcaoFlex![1]!).toContain(
      "maior proporção de carros flex",
    );
    const mLdCidadesProporcaoFlex = rankCidadesProporcaoFlex.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoFlex).not.toBeNull();
    const ldCidadesProporcaoFlex = JSON.parse(mLdCidadesProporcaoFlex![1]!);
    expect(
      ldCidadesProporcaoFlex["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoFlex["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoFlex["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "BreadcrumbList",
      ),
    ).toBe(false); // BreadcrumbList fica em script dedicado
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesProporcaoFlex);
      expect(ultimo.item).toBe(`${URL_BASE}/rankings/cidades-proporcao-flex/`);
    }

    const rankCidadesProporcaoEletricos = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-eletricos",
      "Cidades com maior proporção de veículos elétricos e híbridos no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=eletricos",
    );
    // Mesma ordenação por % que cidades-veiculos-eletricos (dados SENATRAN).
    expect(rankCidadesProporcaoEletricos).toContain("Fernando de Noronha");
    expect(rankCidadesProporcaoEletricos).toMatch(
      /1\.\s*Fernando de Noronha\s*\(PE\)/,
    );
    expect(rankCidadesProporcaoEletricos).toMatch(
      /\d[\d.,]*% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/,
    );
    expect(rankCidadesProporcaoEletricos).toContain("1 elétrico ou híbrido");
    expect(rankCidadesProporcaoEletricos).not.toMatch(
      /(?<![\d.])1 elétricos e híbridos\b/,
    );
    expect(rankCidadesProporcaoEletricos).toContain("proporção");
    expect(rankCidadesProporcaoEletricos).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoEletricos).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoEletricos).toContain(
      "../../brasil/combustivel/",
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      "../estados-proporcao-eletricos/",
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      "../cidades-veiculos-eletricos/",
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      "../cidades-proporcao-flex/",
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      "../cidades-proporcao-diesel/",
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      "../cidades-proporcao-gasolina/",
    );
    expect(rankCidadesProporcaoEletricos).not.toContain("public/data/");
    expect(rankCidadesProporcaoEletricos).not.toContain(".json");
    expect(rankCidadesProporcaoEletricos).toContain(
      "dados oficiais de combustíveis da SENATRAN",
    );
    expect(rankCidadesProporcaoEletricos).not.toContain(
      "planilha oficial de combustíveis",
    );
    expect(rankCidadesProporcaoEletricos).not.toContain("total da planilha");
    expect(rankCidadesProporcaoEletricos).not.toContain("d_combustivel");
    expect(rankCidadesProporcaoEletricos).not.toContain("sem inventar");
    expect(rankCidadesProporcaoEletricos).not.toContain(
      "sem cruzar outras planilhas",
    );
    expect(rankCidadesProporcaoEletricos).not.toContain("frota TOTAL");
    expect(rankCidadesProporcaoEletricos).not.toContain(
      "sem cruzamentos artificiais",
    );
    expect(rankCidadesProporcaoEletricos).not.toContain("da mesma planilha");
    expect(rankCidadesProporcaoEletricos).toContain(
      "frota de combustível registrada maior que zero",
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      "Municípios muito pequenos ainda podem aparecer",
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=eletricos"',
    );
    expect(rankCidadesProporcaoEletricos).toContain(
      "Abrir ranking interativo de proporção de elétricos por município",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(
        rankCidadesProporcaoEletricos,
      );
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Fernando de Noronha \(PE\) — % elétricos e híbridos$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoEletricos),
      );
      expect(kpi.valor).not.toBe(formatarNumero(166_276)); // SP absoluto
    }
    // Tabela em ordem decrescente de % da frota.
    {
      const pcts = [
        ...rankCidadesProporcaoEletricos.matchAll(
          /(\d[\d.,]+|< 0,01)% · [\d.]+ (?:elétrico ou híbrido|elétricos e híbridos)/g,
        ),
      ].map((m) => {
        const raw = m[1]!;
        if (raw === "< 0,01") return 0;
        return Number(raw.replace(/\./g, "").replace(",", "."));
      });
      expect(pcts.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      for (let i = 1; i < pcts.length; i += 1) {
        expect(pcts[i - 1]!).toBeGreaterThanOrEqual(pcts[i]!);
      }
    }
    const metaDescCidadesProporcaoEletricos =
      rankCidadesProporcaoEletricos.match(
        /<meta name="description" content="([^"]*)"/,
      );
    expect(metaDescCidadesProporcaoEletricos).not.toBeNull();
    expect(metaDescCidadesProporcaoEletricos![1]!.length).toBeLessThanOrEqual(
      155,
    );
    expect(metaDescCidadesProporcaoEletricos![1]!).toContain(
      "Fernando de Noronha",
    );
    const mLdCidadesProporcaoEletricos = rankCidadesProporcaoEletricos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoEletricos).not.toBeNull();
    const ldCidadesProporcaoEletricos = JSON.parse(
      mLdCidadesProporcaoEletricos![1]!,
    );
    expect(
      ldCidadesProporcaoEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoEletricos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesProporcaoEletricos);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-proporcao-eletricos/`,
      );
    }
    // 50 linhas: página estática `/cidade/` ou fallback SPA combustível.
    const hrefsCidadesProporcaoEletricos = [
      ...rankCidadesProporcaoEletricos.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+\/combustivel)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoEletricos).toHaveLength(
      TOP_RANKINGS_ESPECIFICOS,
    );

    const rankCidadesCrescimento = assertPaginaRankingEspecifico(
      "rankings/cidades-crescimento-frota",
      "Cidades onde a frota de veículos mais cresceu no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=crescimento",
    );
    // Líder real (Mojuí dos Campos/PA) fica fora do top de frota → hash historico.
    expect(rankCidadesCrescimento).toContain(
      'href="../../#/municipio/1504752/historico"',
    );
    expect(rankCidadesCrescimento).toContain("../../brasil/historico/");
    expect(rankCidadesCrescimento).toContain("../estados-crescimento-frota/");
    expect(rankCidadesCrescimento).toContain("../cidades-mais-carros/");
    expect(rankCidadesCrescimento).toContain("../../exclusivos/carros/");
    expect(rankCidadesCrescimento).toContain("../../exclusivos/motos/");
    expect(rankCidadesCrescimento).not.toContain("public/data/");
    expect(rankCidadesCrescimento).not.toContain(".json");
    expect(rankCidadesCrescimento).toMatch(/\+\d[\d.,]*%/);
    expect(rankCidadesCrescimento).toContain("dezembro de 2013");
    expect(rankCidadesCrescimento).toContain("outubro de 2026");
    expect(rankCidadesCrescimento).toContain("Mojuí dos Campos");
    expect(rankCidadesCrescimento).toMatch(/1\.\s*Mojuí dos Campos\s*\(PA\)/);
    expect(rankCidadesCrescimento).toMatch(/2\.\s+/);
    expect(rankCidadesCrescimento).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=crescimento"',
    );
    expect(rankCidadesCrescimento).toContain(
      "Abrir ranking interativo de crescimento por município",
    );
    expect(rankCidadesCrescimento).toContain(
      "Municípios muito pequenos podem apresentar variações percentuais altas",
    );
    const metaDescCidadesCrescimento = rankCidadesCrescimento.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesCrescimento).not.toBeNull();
    expect(metaDescCidadesCrescimento![1]!.length).toBeLessThanOrEqual(155);
    const mLdCidadesCrescimento = rankCidadesCrescimento.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesCrescimento).not.toBeNull();
    const ldCidadesCrescimento = JSON.parse(mLdCidadesCrescimento![1]!);
    expect(
      ldCidadesCrescimento["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesCrescimento["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 50 linhas: página estática `/cidade/` ou fallback SPA `/historico`.
    const hrefsCidadesCrescimento = [
      ...rankCidadesCrescimento.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+\/historico)"/g,
      ),
    ];
    expect(hrefsCidadesCrescimento).toHaveLength(TOP_RANKINGS_ESPECIFICOS);
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesCrescimento);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Mojuí dos Campos \(PA\) — crescimento da frota$/,
      );
      expect(kpi.valor).toMatch(/^\+/);
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesCrescimento),
      );
      expect(kpi.valor).not.toBe(formatarNumero(4_558)); // frota atual
    }

    const rankEstadosCrescimento = assertPaginaRankingEspecifico(
      "rankings/estados-crescimento-frota",
      "Estados onde a frota de veículos mais cresceu no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=crescimento",
    );
    expect(rankEstadosCrescimento).toContain("../../estado/pa/");
    expect(rankEstadosCrescimento).toContain("../../estado/sp/");
    expect(rankEstadosCrescimento).toContain("../../estado/df/");
    expect(rankEstadosCrescimento).toContain("../../brasil/historico/");
    expect(rankEstadosCrescimento).toContain("../estados-mais-carros/");
    expect(rankEstadosCrescimento).toContain("../estados-veiculos-eletricos/");
    expect(rankEstadosCrescimento).toContain("../../exclusivos/carros/");
    expect(rankEstadosCrescimento).toContain("../../exclusivos/motos/");
    expect(rankEstadosCrescimento).not.toContain("public/data/");
    expect(rankEstadosCrescimento).not.toContain(".json");
    expect(rankEstadosCrescimento).toMatch(/\+\d[\d.,]*%/);
    expect(rankEstadosCrescimento).toContain("dezembro de 2013");
    expect(rankEstadosCrescimento).toContain("outubro de 2026");
    expect(rankEstadosCrescimento).toMatch(/1\.\s*Pará\s*\(PA\)/);
    expect(rankEstadosCrescimento).toMatch(/2\.\s+/);
    expect(rankEstadosCrescimento).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=crescimento"',
    );
    expect(rankEstadosCrescimento).toContain(
      "Abrir ranking interativo de crescimento por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosCrescimento);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Pará \(PA\) — crescimento da frota$/,
      );
      expect(kpi.valor).toMatch(/^\+/);
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosCrescimento),
      );
    }
    const metaDescEstadosCrescimento = rankEstadosCrescimento.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosCrescimento).not.toBeNull();
    expect(metaDescEstadosCrescimento![1]!.length).toBeLessThanOrEqual(155);
    const mLdEstadosCrescimento = rankEstadosCrescimento.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosCrescimento).not.toBeNull();
    const ldEstadosCrescimento = JSON.parse(mLdEstadosCrescimento![1]!);
    expect(
      ldEstadosCrescimento["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosCrescimento["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosCrescimento.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankEstadosFrotaMaisNova = assertPaginaRankingEspecifico(
      "rankings/estados-frota-mais-nova",
      "Estados com a frota de veículos mais nova do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/brasil/ano-fabricacao",
    );
    expect(rankEstadosFrotaMaisNova).toMatch(/1\.\s*Amapá\s*\(AP\)/);
    expect(rankEstadosFrotaMaisNova).toContain(
      "../../estado/ap/ano-fabricacao/",
    );
    expect(rankEstadosFrotaMaisNova).toContain(
      "../../estado/rs/ano-fabricacao/",
    );
    expect(rankEstadosFrotaMaisNova).toContain(
      "../../estado/sp/ano-fabricacao/",
    );
    expect(rankEstadosFrotaMaisNova).toMatch(
      /\d+,\d anos · ano médio \d{4},\d · [\d.]+ veículos/,
    );
    expect(rankEstadosFrotaMaisNova).toContain("../../brasil/ano-fabricacao/");
    expect(rankEstadosFrotaMaisNova).toContain("../estados-frota-mais-antiga/");
    expect(rankEstadosFrotaMaisNova).toContain("../cidades-frota-mais-nova/");
    expect(rankEstadosFrotaMaisNova).toContain("../cidades-frota-mais-antiga/");
    expect(rankEstadosFrotaMaisNova).toContain("../estados-crescimento-frota/");
    expect(rankEstadosFrotaMaisNova).toContain("../../exclusivos/carros/");
    expect(rankEstadosFrotaMaisNova).toContain("../../exclusivos/motos/");
    expect(rankEstadosFrotaMaisNova).not.toContain("public/data/");
    expect(rankEstadosFrotaMaisNova).not.toContain(".json");
    expect(rankEstadosFrotaMaisNova).not.toContain("f_ano_fab_mod");
    expect(rankEstadosFrotaMaisNova).not.toContain("sem cruzamentos");
    expect(rankEstadosFrotaMaisNova).not.toContain("planilha");
    expect(rankEstadosFrotaMaisNova).toContain(
      "dados oficiais de ano de fabricação da SENATRAN",
    );
    expect(rankEstadosFrotaMaisNova).toContain(
      'class="cta" href="../../#/brasil/ano-fabricacao"',
    );
    expect(rankEstadosFrotaMaisNova).toContain(
      "Abrir painel interativo de ano de fabricação no Brasil",
    );
    expect(rankEstadosFrotaMaisNova).toContain("frota mais nova");
    expect(rankEstadosFrotaMaisNova).toContain("mais antigos");
    expect(rankEstadosFrotaMaisNova).toContain("média nacional");
    expect(rankEstadosFrotaMaisNova).toContain("Rio Grande do Sul");
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosFrotaMaisNova);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Amapá \(AP\) — idade média da frota$/,
      );
      expect(kpi.valor).toMatch(/^\d+,\d anos$/);
      const celula = rankEstadosFrotaMaisNova.match(
        /<tbody>\s*<tr>\s*<td>[\s\S]*?<\/td>\s*<td>([^<]+)</,
      );
      expect(celula).not.toBeNull();
      const idadeCelula = celula![1]!.trim().match(/^(\d+,\d anos)/);
      expect(idadeCelula).not.toBeNull();
      expect(kpi.valor).toBe(idadeCelula![1]!);
      const hrefsUf = [
        ...rankEstadosFrotaMaisNova.matchAll(
          /href="\.\.\/\.\.\/estado\/([a-z]{2})\/ano-fabricacao\//g,
        ),
      ].map((m) => m[1]!);
      expect(hrefsUf).toHaveLength(27);
      expect(hrefsUf[0]).toBe("ap");
      expect(hrefsUf[hrefsUf.length - 1]).toBe("rs");
      expect(hrefsUf).not.toContain("br");
    }
    // Tabela em ordem crescente de idade média (frota mais nova → mais antiga).
    {
      const idades = [
        ...rankEstadosFrotaMaisNova.matchAll(
          /(\d+,\d) anos · ano médio \d{4},\d · [\d.]+ veículos/g,
        ),
      ].map((m) => Number(m[1]!.replace(",", ".")));
      expect(idades.length).toBe(27);
      for (let i = 1; i < idades.length; i += 1) {
        expect(idades[i - 1]!).toBeLessThanOrEqual(idades[i]!);
      }
    }
    const metaDescEstadosFrotaMaisNova = rankEstadosFrotaMaisNova.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosFrotaMaisNova).not.toBeNull();
    expect(metaDescEstadosFrotaMaisNova![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosFrotaMaisNova![1]!).toContain("Amapá");
    const mLdEstadosFrotaMaisNova = rankEstadosFrotaMaisNova.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosFrotaMaisNova).not.toBeNull();
    const ldEstadosFrotaMaisNova = JSON.parse(mLdEstadosFrotaMaisNova![1]!);
    expect(
      ldEstadosFrotaMaisNova["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosFrotaMaisNova["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldEstadosFrotaMaisNova["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosFrotaMaisNova);
      expect(ultimo.item).toBe(`${URL_BASE}/rankings/estados-frota-mais-nova/`);
    }

    const rankEstadosFrotaMaisAntiga = assertPaginaRankingEspecifico(
      "rankings/estados-frota-mais-antiga",
      "Estados com a frota de veículos mais antiga do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=idade-media&ord=valor-desc",
    );
    expect(rankEstadosFrotaMaisAntiga).toMatch(
      /1\.\s*Rio Grande do Sul\s*\(RS\)/,
    );
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "../../estado/rs/ano-fabricacao/",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "../../estado/ap/ano-fabricacao/",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "../../estado/sp/ano-fabricacao/",
    );
    expect(rankEstadosFrotaMaisAntiga).toMatch(
      /\d+,\d anos · ano médio \d{4},\d · [\d.]+ veículos/,
    );
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "../../brasil/ano-fabricacao/",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain("../estados-frota-mais-nova/");
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "../cidades-frota-mais-antiga/",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain("../cidades-frota-mais-nova/");
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "../estados-crescimento-frota/",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain("../../exclusivos/carros/");
    expect(rankEstadosFrotaMaisAntiga).toContain("../../exclusivos/motos/");
    expect(rankEstadosFrotaMaisAntiga).not.toContain("public/data/");
    expect(rankEstadosFrotaMaisAntiga).not.toContain(".json");
    expect(rankEstadosFrotaMaisAntiga).not.toContain("f_ano_fab_mod");
    expect(rankEstadosFrotaMaisAntiga).not.toContain("sem cruzamentos");
    expect(rankEstadosFrotaMaisAntiga).not.toContain("planilha");
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "dados oficiais de ano de fabricação da SENATRAN",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=idade-media&amp;ord=valor-desc"',
    );
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "Abrir ranking interativo de estados com a frota mais antiga",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain("frota mais antiga");
    expect(rankEstadosFrotaMaisAntiga).toContain("carros mais velhos");
    expect(rankEstadosFrotaMaisAntiga).toContain(
      "frota de veículos é mais antiga",
    );
    expect(rankEstadosFrotaMaisAntiga).toContain("média nacional");
    expect(rankEstadosFrotaMaisAntiga).toContain("Amapá");
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosFrotaMaisAntiga);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Rio Grande do Sul \(RS\) — idade média da frota$/,
      );
      expect(kpi.valor).toMatch(/^\d+,\d anos$/);
      const celula = rankEstadosFrotaMaisAntiga.match(
        /<tbody>\s*<tr>\s*<td>[\s\S]*?<\/td>\s*<td>([^<]+)</,
      );
      expect(celula).not.toBeNull();
      const idadeCelula = celula![1]!.trim().match(/^(\d+,\d anos)/);
      expect(idadeCelula).not.toBeNull();
      expect(kpi.valor).toBe(idadeCelula![1]!);
      const hrefsUf = [
        ...rankEstadosFrotaMaisAntiga.matchAll(
          /href="\.\.\/\.\.\/estado\/([a-z]{2})\/ano-fabricacao\//g,
        ),
      ].map((m) => m[1]!);
      expect(hrefsUf).toHaveLength(27);
      expect(hrefsUf[0]).toBe("rs");
      expect(hrefsUf[hrefsUf.length - 1]).toBe("ap");
      expect(hrefsUf).not.toContain("br");
    }
    // Tabela em ordem decrescente de idade média (frota mais antiga → mais nova).
    {
      const idades = [
        ...rankEstadosFrotaMaisAntiga.matchAll(
          /(\d+,\d) anos · ano médio \d{4},\d · [\d.]+ veículos/g,
        ),
      ].map((m) => Number(m[1]!.replace(",", ".")));
      expect(idades.length).toBe(27);
      for (let i = 1; i < idades.length; i += 1) {
        expect(idades[i - 1]!).toBeGreaterThanOrEqual(idades[i]!);
      }
    }
    const metaDescEstadosFrotaMaisAntiga = rankEstadosFrotaMaisAntiga.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosFrotaMaisAntiga).not.toBeNull();
    expect(metaDescEstadosFrotaMaisAntiga![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosFrotaMaisAntiga![1]!).toContain("Rio Grande do Sul");
    const mLdEstadosFrotaMaisAntiga = rankEstadosFrotaMaisAntiga.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosFrotaMaisAntiga).not.toBeNull();
    const ldEstadosFrotaMaisAntiga = JSON.parse(mLdEstadosFrotaMaisAntiga![1]!);
    expect(
      ldEstadosFrotaMaisAntiga["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosFrotaMaisAntiga["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldEstadosFrotaMaisAntiga["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosFrotaMaisAntiga);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-frota-mais-antiga/`,
      );
    }

    const rankCidadesFrotaMaisNova = assertPaginaRankingEspecifico(
      "rankings/cidades-frota-mais-nova",
      "Cidades com a frota de veículos mais nova do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/brasil/ano-fabricacao",
    );
    expect(rankCidadesFrotaMaisNova).toMatch(/1\.\s*Anapu\s*\(PA\)/);
    expect(rankCidadesFrotaMaisNova).toMatch(
      /\d+,\d anos · ano médio \d{4},\d · [\d.]+ veículos/,
    );
    expect(rankCidadesFrotaMaisNova).toContain("../../brasil/ano-fabricacao/");
    expect(rankCidadesFrotaMaisNova).toContain("../estados-frota-mais-nova/");
    expect(rankCidadesFrotaMaisNova).toContain("../estados-frota-mais-antiga/");
    expect(rankCidadesFrotaMaisNova).toContain("../cidades-frota-mais-antiga/");
    expect(rankCidadesFrotaMaisNova).toContain("../cidades-crescimento-frota/");
    expect(rankCidadesFrotaMaisNova).toContain("../../exclusivos/carros/");
    expect(rankCidadesFrotaMaisNova).toContain("../../exclusivos/motos/");
    expect(rankCidadesFrotaMaisNova).not.toContain("public/data/");
    expect(rankCidadesFrotaMaisNova).not.toContain(".json");
    expect(rankCidadesFrotaMaisNova).not.toContain("f_ano_fab_mod");
    expect(rankCidadesFrotaMaisNova).not.toContain("sem cruzamentos");
    expect(rankCidadesFrotaMaisNova).not.toContain("planilha");
    expect(rankCidadesFrotaMaisNova).not.toContain("sem inventar");
    expect(rankCidadesFrotaMaisNova).toContain(
      "dados oficiais de ano de fabricação da SENATRAN",
    );
    expect(rankCidadesFrotaMaisNova).toContain(
      formatarNumero(MIN_VEICULOS_ANO_FAB_RANKING_CIDADES),
    );
    expect(rankCidadesFrotaMaisNova).toContain(
      "pelo menos 10.000 veículos com ano de fabricação informado",
    );
    expect(rankCidadesFrotaMaisNova).toContain(
      'class="cta" href="../../#/brasil/ano-fabricacao"',
    );
    expect(rankCidadesFrotaMaisNova).toContain(
      "Abrir painel interativo de ano de fabricação no Brasil",
    );
    expect(rankCidadesFrotaMaisNova).toContain("frota mais nova");
    expect(rankCidadesFrotaMaisNova).toContain("idade média");
    expect(rankCidadesFrotaMaisNova).toContain(
      "municípios têm os carros mais novos",
    );
    expect(rankCidadesFrotaMaisNova).toContain(
      "idade média dos carros por cidade",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesFrotaMaisNova);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Anapu \(PA\) — idade média da frota$/,
      );
      expect(kpi.valor).toMatch(/^\d+,\d anos$/);
      const celula = rankCidadesFrotaMaisNova.match(
        /<tbody>\s*<tr>\s*<td>[\s\S]*?<\/td>\s*<td>([^<]+)</,
      );
      expect(celula).not.toBeNull();
      const idadeCelula = celula![1]!.trim().match(/^(\d+,\d anos)/);
      expect(idadeCelula).not.toBeNull();
      expect(kpi.valor).toBe(idadeCelula![1]!);
    }
    // Top 50 em ordem crescente de idade média; frota mínima respeitada.
    {
      const linhas = [
        ...rankCidadesFrotaMaisNova.matchAll(
          /(\d+,\d) anos · ano médio (\d{4},\d) · ([\d.]+) veículos/g,
        ),
      ];
      expect(linhas).toHaveLength(50);
      const idades = linhas.map((m) => Number(m[1]!.replace(",", ".")));
      for (let i = 1; i < idades.length; i += 1) {
        expect(idades[i - 1]!).toBeLessThanOrEqual(idades[i]!);
      }
      const frotas = linhas.map((m) =>
        Number(m[3]!.replace(/\./g, "").replace(",", ".")),
      );
      for (const n of frotas) {
        expect(n).toBeGreaterThanOrEqual(MIN_VEICULOS_ANO_FAB_RANKING_CIDADES);
      }
      // Cada linha aponta para /cidade/<slug>/ ou #/municipio/<cod>/ano-fabricacao
      const hrefsCid = [
        ...rankCidadesFrotaMaisNova.matchAll(
          /href="(\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+\/ano-fabricacao))"/g,
        ),
      ];
      expect(hrefsCid.length).toBeGreaterThanOrEqual(50);
    }
    const metaDescCidadesFrotaMaisNova = rankCidadesFrotaMaisNova.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesFrotaMaisNova).not.toBeNull();
    expect(metaDescCidadesFrotaMaisNova![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidadesFrotaMaisNova![1]!).toContain("Anapu");
    const mLdCidadesFrotaMaisNova = rankCidadesFrotaMaisNova.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesFrotaMaisNova).not.toBeNull();
    const ldCidadesFrotaMaisNova = JSON.parse(mLdCidadesFrotaMaisNova![1]!);
    expect(
      ldCidadesFrotaMaisNova["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesFrotaMaisNova["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldCidadesFrotaMaisNova["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const itemList = ldCidadesFrotaMaisNova["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ) as { numberOfItems?: number; itemListElement?: unknown[] };
      expect(itemList.numberOfItems).toBe(50);
      expect(itemList.itemListElement).toHaveLength(50);
    }
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesFrotaMaisNova);
      expect(ultimo.item).toBe(`${URL_BASE}/rankings/cidades-frota-mais-nova/`);
    }

    const rankCidadesFrotaMaisAntiga = assertPaginaRankingEspecifico(
      "rankings/cidades-frota-mais-antiga",
      "Cidades com a frota de veículos mais antiga do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/brasil/ano-fabricacao",
    );
    expect(rankCidadesFrotaMaisAntiga).toMatch(/1\.\s*Quaraí\s*\(RS\)/);
    expect(rankCidadesFrotaMaisAntiga).toMatch(
      /\d+,\d anos · ano médio \d{4},\d · [\d.]+ veículos/,
    );
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "../../brasil/ano-fabricacao/",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain("../cidades-frota-mais-nova/");
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "../estados-frota-mais-antiga/",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain("../estados-frota-mais-nova/");
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "../cidades-crescimento-frota/",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain("../../exclusivos/carros/");
    expect(rankCidadesFrotaMaisAntiga).toContain("../../exclusivos/motos/");
    expect(rankCidadesFrotaMaisAntiga).not.toContain("public/data/");
    expect(rankCidadesFrotaMaisAntiga).not.toContain(".json");
    expect(rankCidadesFrotaMaisAntiga).not.toContain("f_ano_fab_mod");
    expect(rankCidadesFrotaMaisAntiga).not.toContain("sem cruzamentos");
    expect(rankCidadesFrotaMaisAntiga).not.toContain("planilha");
    expect(rankCidadesFrotaMaisAntiga).not.toContain("sem inventar");
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "dados oficiais de ano de fabricação da SENATRAN",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain(
      formatarNumero(MIN_VEICULOS_ANO_FAB_RANKING_CIDADES),
    );
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "pelo menos 10.000 veículos com ano de fabricação informado",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain(
      'class="cta" href="../../#/brasil/ano-fabricacao"',
    );
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "Abrir painel interativo de ano de fabricação no Brasil",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain("frota mais antiga");
    expect(rankCidadesFrotaMaisAntiga).toContain("idade média");
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "municípios têm os carros mais velhos",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "Onde ficam os carros mais antigos",
    );
    expect(rankCidadesFrotaMaisAntiga).toContain(
      "idade média dos carros por cidade",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesFrotaMaisAntiga);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: Quaraí \(RS\) — idade média da frota$/,
      );
      expect(kpi.valor).toMatch(/^\d+,\d anos$/);
      const celula = rankCidadesFrotaMaisAntiga.match(
        /<tbody>\s*<tr>\s*<td>[\s\S]*?<\/td>\s*<td>([^<]+)</,
      );
      expect(celula).not.toBeNull();
      const idadeCelula = celula![1]!.trim().match(/^(\d+,\d anos)/);
      expect(idadeCelula).not.toBeNull();
      expect(kpi.valor).toBe(idadeCelula![1]!);
    }
    // Top 50 em ordem decrescente de idade média; frota mínima respeitada.
    {
      const linhas = [
        ...rankCidadesFrotaMaisAntiga.matchAll(
          /(\d+,\d) anos · ano médio (\d{4},\d) · ([\d.]+) veículos/g,
        ),
      ];
      expect(linhas).toHaveLength(50);
      const idades = linhas.map((m) => Number(m[1]!.replace(",", ".")));
      for (let i = 1; i < idades.length; i += 1) {
        expect(idades[i - 1]!).toBeGreaterThanOrEqual(idades[i]!);
      }
      const frotas = linhas.map((m) =>
        Number(m[3]!.replace(/\./g, "").replace(",", ".")),
      );
      for (const n of frotas) {
        expect(n).toBeGreaterThanOrEqual(MIN_VEICULOS_ANO_FAB_RANKING_CIDADES);
      }
      // Cada linha aponta para /cidade/<slug>/ ou #/municipio/<cod>/ano-fabricacao
      const hrefsCid = [
        ...rankCidadesFrotaMaisAntiga.matchAll(
          /href="(\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+\/ano-fabricacao))"/g,
        ),
      ];
      expect(hrefsCid.length).toBeGreaterThanOrEqual(50);
    }
    const metaDescCidadesFrotaMaisAntiga = rankCidadesFrotaMaisAntiga.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesFrotaMaisAntiga).not.toBeNull();
    expect(metaDescCidadesFrotaMaisAntiga![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidadesFrotaMaisAntiga![1]!).toContain("Quaraí");
    const mLdCidadesFrotaMaisAntiga = rankCidadesFrotaMaisAntiga.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesFrotaMaisAntiga).not.toBeNull();
    const ldCidadesFrotaMaisAntiga = JSON.parse(mLdCidadesFrotaMaisAntiga![1]!);
    expect(
      ldCidadesFrotaMaisAntiga["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesFrotaMaisAntiga["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldCidadesFrotaMaisAntiga["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const itemList = ldCidadesFrotaMaisAntiga["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ) as { numberOfItems?: number; itemListElement?: unknown[] };
      expect(itemList.numberOfItems).toBe(50);
      expect(itemList.itemListElement).toHaveLength(50);
    }
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesFrotaMaisAntiga);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-frota-mais-antiga/`,
      );
    }

    const rankEstadosMotos = assertPaginaRankingEspecifico(
      "rankings/estados-mais-motos",
      "Estados com mais motos no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=motocicleta",
    );
    expect(rankEstadosMotos).toContain("../../estado/sp/");
    expect(rankEstadosMotos).toContain("../../estado/mg/");
    expect(rankEstadosMotos).toContain("../../estado/ba/");
    expect(rankEstadosMotos).toContain("../../exclusivos/motos/");
    expect(rankEstadosMotos).toContain("../../exclusivos/carros/");
    expect(rankEstadosMotos).toContain("../cidades-mais-motos/");
    expect(rankEstadosMotos).toContain("../estados-mais-carros/");
    expect(rankEstadosMotos).toContain("../estados-motos-por-habitante/");
    expect(rankEstadosMotos).not.toContain("public/data/");
    expect(rankEstadosMotos).not.toContain(".json");
    expect(rankEstadosMotos).toMatch(/\(\d[\d.,]*%\)/);
    expect(rankEstadosMotos).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=motocicleta"',
    );
    const mLdEstadosMotos = rankEstadosMotos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosMotos).not.toBeNull();
    const ldEstadosMotos = JSON.parse(mLdEstadosMotos![1]!);
    expect(
      ldEstadosMotos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosMotos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosMotos.matchAll(/href="\.\.\/\.\.\/estado\/[a-z]{2}\//g),
    ]).toHaveLength(27);
    expect(rankEstadosMotos).toContain("../estados-motos-exclusivas/");

    const rankEstadosMotosExclusivas = assertPaginaRankingEspecifico(
      "rankings/estados-motos-exclusivas",
      "Estados com mais motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros",
      HASH_EXCLUSIVOS_MOTOS,
    );
    expect(rankEstadosMotosExclusivas).toContain("São Paulo");
    expect(rankEstadosMotosExclusivas).toMatch(/1\.\s*São Paulo\s*\(SP\)/);
    expect(rankEstadosMotosExclusivas).toContain("../../exclusivos/motos/sp/");
    expect(rankEstadosMotosExclusivas).toContain("../../exclusivos/motos/");
    expect(rankEstadosMotosExclusivas).toContain("../marcas-motos-exclusivas/");
    expect(rankEstadosMotosExclusivas).toContain(
      "../modelos-motos-exclusivas/",
    );
    expect(rankEstadosMotosExclusivas).toContain(
      "../cidades-motos-exclusivas/",
    );
    expect(rankEstadosMotosExclusivas).toContain("../estados-mais-motos/");
    expect(rankEstadosMotosExclusivas).toContain(
      "../estados-carros-exclusivos/",
    );
    expect(rankEstadosMotosExclusivas).toContain("../../exclusivos/carros/");
    expect(rankEstadosMotosExclusivas).toContain("motos exclusivas");
    expect(rankEstadosMotosExclusivas).toContain("de luxo");
    expect(rankEstadosMotosExclusivas).toContain("Ducati");
    expect(rankEstadosMotosExclusivas).toContain("Harley-Davidson");
    expect(rankEstadosMotosExclusivas).toContain("só de motos");
    expect(rankEstadosMotosExclusivas).not.toMatch(/<td>Ferrari<\/td>/);
    expect(rankEstadosMotosExclusivas).not.toMatch(/<td>Porsche<\/td>/);
    expect(rankEstadosMotosExclusivas).not.toMatch(/<td>Lamborghini<\/td>/);
    expect(rankEstadosMotosExclusivas).not.toMatch(/<td>McLaren<\/td>/);
    expect(rankEstadosMotosExclusivas).not.toMatch(/<td>Bentley<\/td>/);
    // Painel de carros (`#/exclusivos` sem ?cat=) não deve aparecer.
    expect(rankEstadosMotosExclusivas).not.toMatch(
      /href="\.\.\/\.\.\/#\/exclusivos"/,
    );
    expect(rankEstadosMotosExclusivas).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(rankEstadosMotosExclusivas).not.toContain("sem-modelo-informado");
    expect(rankEstadosMotosExclusivas).not.toContain("public/data/");
    expect(rankEstadosMotosExclusivas).not.toContain(".json");
    expect(rankEstadosMotosExclusivas).not.toContain(
      "sem cruzamentos artificiais",
    );
    expect(rankEstadosMotosExclusivas).not.toContain("da mesma planilha");
    expect(rankEstadosMotosExclusivas).not.toContain("sem inventar");
    expect(rankEstadosMotosExclusivas).toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_MOTOS.replace(/&/g, "&amp;")}"`,
    );
    expect(rankEstadosMotosExclusivas).toContain(
      "Abrir painel de motos exclusivas",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosMotosExclusivas);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: São Paulo \(SP\) — motos exclusivas$/,
      );
    }
    const metaDescEstadosMotosExc = rankEstadosMotosExclusivas.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosMotosExc).not.toBeNull();
    expect(metaDescEstadosMotosExc![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosMotosExc![1]!).toContain("São Paulo");
    const mLdEstadosMotosExc = rankEstadosMotosExclusivas.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosMotosExc).not.toBeNull();
    const ldEstadosMotosExc = JSON.parse(mLdEstadosMotosExc![1]!);
    expect(
      ldEstadosMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldEstadosMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosMotosExclusivas);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-motos-exclusivas/`,
      );
    }
    // Todos os 27 UFs, em ordem decrescente, ligados a `/exclusivos/motos/<uf>/`.
    const hrefsEstadosMotosExc = [
      ...rankEstadosMotosExclusivas.matchAll(
        /href="\.\.\/\.\.\/exclusivos\/motos\/([a-z]{2})\/"/g,
      ),
    ].map((m) => m[1]!);
    expect(hrefsEstadosMotosExc).toHaveLength(27);
    expect(new Set(hrefsEstadosMotosExc).size).toBe(27);
    expect(hrefsEstadosMotosExc).toContain("sp");
    expect(hrefsEstadosMotosExc).toContain("df");
    for (const uf of hrefsEstadosMotosExc) {
      expect(
        existsSync(join(dirDist, `exclusivos/motos/${uf}/index.html`)),
      ).toBe(true);
    }
    // Totais da tabela batem 100% com as páginas `/exclusivos/motos/<uf>/`.
    {
      const tbody = rankEstadosMotosExclusivas.match(
        /<tbody>[\s\S]*?<\/tbody>/,
      );
      expect(tbody).not.toBeNull();
      const linhas = [
        ...tbody![0]!.matchAll(
          /href="\.\.\/\.\.\/exclusivos\/motos\/([a-z]{2})\/"[\s\S]*?<td>([\d.]+)<\/td>/g,
        ),
      ];
      expect(linhas).toHaveLength(27);
      let qtdAnterior = Number.POSITIVE_INFINITY;
      for (const [, uf, qtdFmt] of linhas) {
        const qtd = Number(String(qtdFmt).replace(/\./g, ""));
        expect(qtd).toBeLessThanOrEqual(qtdAnterior);
        qtdAnterior = qtd;
        const htmlUf = readFileSync(
          join(dirDist, `exclusivos/motos/${uf}/index.html`),
          "utf8",
        );
        const kpiUf = kpiNumeroPrincipal(htmlUf);
        expect(kpiUf.valor).toBe(qtdFmt!);
      }
    }

    const rankEstadosMotosPorHab = assertPaginaRankingEspecifico(
      "rankings/estados-motos-por-habitante",
      "Estados com mais motos por habitante no Brasil — Ranking SENATRAN + IBGE | Quantos Carros",
      "#/ranking/estados?indicador=motocicletas-por-mil",
    );
    expect(rankEstadosMotosPorHab).toContain("../../estado/sp/");
    expect(rankEstadosMotosPorHab).toContain("../../estado/df/");
    expect(rankEstadosMotosPorHab).toContain("../../estado/sc/");
    expect(rankEstadosMotosPorHab).toContain("../../exclusivos/motos/");
    expect(rankEstadosMotosPorHab).toContain("../../exclusivos/carros/");
    expect(rankEstadosMotosPorHab).toContain("../motos-por-habitante/");
    expect(rankEstadosMotosPorHab).toContain("../estados-mais-motos/");
    expect(rankEstadosMotosPorHab).toContain(
      "../estados-carros-por-habitante/",
    );
    expect(rankEstadosMotosPorHab).toMatch(/por 1\.000 habitantes/i);
    expect(rankEstadosMotosPorHab).toMatch(/\/ 1\.000 · .+ motos · .+ hab\./);
    expect(rankEstadosMotosPorHab).not.toContain("public/data/");
    expect(rankEstadosMotosPorHab).not.toContain(".json");
    expect(rankEstadosMotosPorHab).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=motocicletas-por-mil"',
    );
    const mLdEstadosMotosPorHab = rankEstadosMotosPorHab.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosMotosPorHab).not.toBeNull();
    const ldEstadosMotosPorHab = JSON.parse(mLdEstadosMotosPorHab![1]!);
    expect(
      ldEstadosMotosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosMotosPorHab["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosMotosPorHab.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankEstadosProporcaoCarros = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-carros",
      "Estados com maior proporção de carros na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?tipo=automovel&indicador=tipo-pct",
    );
    expect(rankEstadosProporcaoCarros).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoCarros).toContain("../../estado/df/");
    expect(rankEstadosProporcaoCarros).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoCarros).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoCarros).toContain("../estados-mais-carros/");
    expect(rankEstadosProporcaoCarros).toContain(
      "../estados-carros-por-habitante/",
    );
    expect(rankEstadosProporcaoCarros).toContain("../cidades-mais-carros/");
    expect(rankEstadosProporcaoCarros).toContain(
      "../cidades-proporcao-carros/",
    );
    expect(rankEstadosProporcaoCarros).toContain("../estados-proporcao-motos/");
    expect(rankEstadosProporcaoCarros).toContain("../");
    expect(rankEstadosProporcaoCarros).not.toMatch(/\bAUTOMOVEL\b/);
    expect(rankEstadosProporcaoCarros).toContain(
      "proporção de automóveis na frota total",
    );
    expect(rankEstadosProporcaoCarros).toMatch(/tipo-pct/);
    expect(rankEstadosProporcaoCarros).toMatch(
      /\d[\d.,]*% · .+ carros · .+ frota/,
    );
    expect(rankEstadosProporcaoCarros).toMatch(
      /— (Norte|Nordeste|Sudeste|Sul|Centro-Oeste)/,
    );
    expect(rankEstadosProporcaoCarros).not.toContain("public/data/");
    expect(rankEstadosProporcaoCarros).not.toContain(".json");
    expect(rankEstadosProporcaoCarros).toContain(
      'class="cta" href="../../#/ranking/estados?tipo=automovel&amp;indicador=tipo-pct"',
    );
    expect(rankEstadosProporcaoCarros).toContain(
      "Abrir ranking interativo de proporção de carros por estado",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosProporcaoCarros);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de carros$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoCarros),
      );
    }
    const metaDescEstadosProporcaoCarros = rankEstadosProporcaoCarros.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosProporcaoCarros).not.toBeNull();
    expect(metaDescEstadosProporcaoCarros![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescEstadosProporcaoCarros![1]!).toMatch(
      /proporção de carros na frota/i,
    );
    const mLdEstadosProporcaoCarros = rankEstadosProporcaoCarros.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoCarros).not.toBeNull();
    const ldEstadosProporcaoCarros = JSON.parse(mLdEstadosProporcaoCarros![1]!);
    expect(
      ldEstadosProporcaoCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankEstadosProporcaoCarros);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/estados-proporcao-carros/`,
      );
    }
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosProporcaoCarros.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);

    const rankCidadesProporcaoCarros = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-carros",
      "Cidades com maior proporção de carros na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
    );
    expect(rankCidadesProporcaoCarros).toContain(
      "../estados-proporcao-carros/",
    );
    expect(rankCidadesProporcaoCarros).toContain("../cidades-mais-carros/");
    expect(rankCidadesProporcaoCarros).toContain("../carros-por-habitante/");
    expect(rankCidadesProporcaoCarros).toContain("../cidades-proporcao-motos/");
    expect(rankCidadesProporcaoCarros).toContain("../");
    expect(rankCidadesProporcaoCarros).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoCarros).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoCarros).not.toMatch(/\bAUTOMOVEL\b/);
    expect(rankCidadesProporcaoCarros).toContain(
      "proporção de automóveis na frota total",
    );
    expect(rankCidadesProporcaoCarros).toContain(
      "Cidades com maior proporção de carros na frota",
    );
    expect(rankCidadesProporcaoCarros).toMatch(/tipo-pct/);
    expect(rankCidadesProporcaoCarros).toMatch(
      /\d[\d.,]*% · .+ carros · .+ frota/,
    );
    expect(rankCidadesProporcaoCarros).toContain("prefers-color-scheme: dark");
    expect(rankCidadesProporcaoCarros).not.toContain("public/data/");
    expect(rankCidadesProporcaoCarros).not.toContain(".json");
    expect(rankCidadesProporcaoCarros).toContain(
      'class="cta" href="../../#/ranking/municipios?tipo=automovel&amp;indicador=tipo-pct"',
    );
    expect(rankCidadesProporcaoCarros).toContain(
      "Abrir ranking interativo de proporção de carros por município",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesProporcaoCarros);
      expect(kpi.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — % de carros$/,
      );
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoCarros),
      );
    }
    const metaDescCidadesProporcaoCarros = rankCidadesProporcaoCarros.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesProporcaoCarros).not.toBeNull();
    expect(metaDescCidadesProporcaoCarros![1]!.length).toBeLessThanOrEqual(155);
    expect(metaDescCidadesProporcaoCarros![1]!).toMatch(
      /proporção de carros na frota/i,
    );
    const mLdCidadesProporcaoCarros = rankCidadesProporcaoCarros.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoCarros).not.toBeNull();
    const ldCidadesProporcaoCarros = JSON.parse(mLdCidadesProporcaoCarros![1]!);
    expect(
      ldCidadesProporcaoCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    {
      const { ultimo } = lerBreadcrumbList(rankCidadesProporcaoCarros);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/cidades-proporcao-carros/`,
      );
    }
    // 50 linhas: página estática `/cidade/` ou fallback SPA `#/municipio/<cod>`.
    const hrefsCidadesProporcaoCarros = [
      ...rankCidadesProporcaoCarros.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoCarros).toHaveLength(TOP_RANKINGS_ESPECIFICOS);

    const rankEstadosProporcaoMotos = assertPaginaRankingEspecifico(
      "rankings/estados-proporcao-motos",
      "Estados com maior proporção de motos na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/estados?indicador=motos-pct",
    );
    expect(rankEstadosProporcaoMotos).toContain("../../estado/sp/");
    expect(rankEstadosProporcaoMotos).toContain("../../estado/ma/");
    expect(rankEstadosProporcaoMotos).toContain("../../estado/df/");
    expect(rankEstadosProporcaoMotos).toContain("../../exclusivos/motos/");
    expect(rankEstadosProporcaoMotos).toContain("../../exclusivos/carros/");
    expect(rankEstadosProporcaoMotos).toContain("../estados-mais-motos/");
    expect(rankEstadosProporcaoMotos).toContain(
      "../estados-motos-por-habitante/",
    );
    expect(rankEstadosProporcaoMotos).toContain("../cidades-mais-motos/");
    expect(rankEstadosProporcaoMotos).toContain("../estados-proporcao-carros/");
    expect(rankEstadosProporcaoMotos).toContain("../");
    expect(rankEstadosProporcaoMotos).not.toMatch(/\bMOTOCICLETA\b/);
    expect(rankEstadosProporcaoMotos).toContain(
      "proporção de motocicletas na frota total",
    );
    expect(rankEstadosProporcaoMotos).toMatch(/motos-pct/);
    expect(rankEstadosProporcaoMotos).toMatch(
      /\d[\d.,]*% · .+ motos · .+ frota/,
    );
    expect(rankEstadosProporcaoMotos).not.toContain("public/data/");
    expect(rankEstadosProporcaoMotos).not.toContain(".json");
    expect(rankEstadosProporcaoMotos).toContain(
      'class="cta" href="../../#/ranking/estados?indicador=motos-pct"',
    );
    expect(rankEstadosProporcaoMotos).toContain(
      "Abrir ranking interativo de proporção de motos por estado",
    );
    const metaDescEstadosProporcaoMotos = rankEstadosProporcaoMotos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescEstadosProporcaoMotos).not.toBeNull();
    expect(metaDescEstadosProporcaoMotos![1]!.length).toBeLessThanOrEqual(155);
    const mLdEstadosProporcaoMotos = rankEstadosProporcaoMotos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdEstadosProporcaoMotos).not.toBeNull();
    const ldEstadosProporcaoMotos = JSON.parse(mLdEstadosProporcaoMotos![1]!);
    expect(
      ldEstadosProporcaoMotos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldEstadosProporcaoMotos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 27 UFs (26 estados + DF) na tabela
    expect([
      ...rankEstadosProporcaoMotos.matchAll(
        /href="\.\.\/\.\.\/estado\/[a-z]{2}\//g,
      ),
    ]).toHaveLength(27);
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankEstadosProporcaoMotos);
      expect(kpi.rotulo).toMatch(/^1º colocado: Maranhão \(MA\) — % de motos$/);
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankEstadosProporcaoMotos),
      );
      expect(kpi.valor).not.toBe(formatarNumero(2_526_486)); // MA frota total
    }

    const rankCidadesProporcaoMotos = assertPaginaRankingEspecifico(
      "rankings/cidades-proporcao-motos",
      "Cidades com maior proporção de motos na frota do Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking/municipios?indicador=motos-pct",
    );
    expect(rankCidadesProporcaoMotos).toContain("../estados-proporcao-motos/");
    expect(rankCidadesProporcaoMotos).toContain("../cidades-mais-motos/");
    expect(rankCidadesProporcaoMotos).toContain("../motos-por-habitante/");
    expect(rankCidadesProporcaoMotos).toContain("../");
    expect(rankCidadesProporcaoMotos).toContain("../../exclusivos/motos/");
    expect(rankCidadesProporcaoMotos).toContain("../../exclusivos/carros/");
    expect(rankCidadesProporcaoMotos).not.toMatch(/\bMOTOCICLETA\b/);
    expect(rankCidadesProporcaoMotos).toContain(
      "proporção de motocicletas na frota total",
    );
    expect(rankCidadesProporcaoMotos).toMatch(/motos-pct/);
    expect(rankCidadesProporcaoMotos).toMatch(
      /\d[\d.,]*% · .+ motos · .+ frota/,
    );
    expect(rankCidadesProporcaoMotos).not.toContain("public/data/");
    expect(rankCidadesProporcaoMotos).not.toContain(".json");
    expect(rankCidadesProporcaoMotos).toContain(
      'class="cta" href="../../#/ranking/municipios?indicador=motos-pct"',
    );
    expect(rankCidadesProporcaoMotos).toContain(
      "Abrir ranking interativo de proporção de motos por município",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankCidadesProporcaoMotos);
      expect(kpi.rotulo).toMatch(/^1º colocado: .+ \([A-Z]{2}\) — % de motos$/);
      expect(kpi.valor).toContain("%");
      expect(kpi.valor).toBe(
        metricaPrimeiraLinhaTabela(rankCidadesProporcaoMotos),
      );
    }
    const metaDescCidadesProporcaoMotos = rankCidadesProporcaoMotos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescCidadesProporcaoMotos).not.toBeNull();
    expect(metaDescCidadesProporcaoMotos![1]!.length).toBeLessThanOrEqual(155);
    const mLdCidadesProporcaoMotos = rankCidadesProporcaoMotos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdCidadesProporcaoMotos).not.toBeNull();
    const ldCidadesProporcaoMotos = JSON.parse(mLdCidadesProporcaoMotos![1]!);
    expect(
      ldCidadesProporcaoMotos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldCidadesProporcaoMotos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    // 50 linhas: página estática `/cidade/` ou fallback SPA `#/municipio/<cod>`.
    const hrefsCidadesProporcaoMotos = [
      ...rankCidadesProporcaoMotos.matchAll(
        /href="\.\.\/\.\.\/(?:cidade\/[^"]+\/|#\/municipio\/\d+)"/g,
      ),
    ];
    expect(hrefsCidadesProporcaoMotos).toHaveLength(TOP_RANKINGS_ESPECIFICOS);

    const rankMarcas = assertPaginaRankingEspecifico(
      "rankings/marcas-mais-registradas",
      "Marcas de veículos com mais registros no Brasil — SENATRAN | Quantos Carros",
      "#/ranking?tipo=marcas",
    );
    expect(rankMarcas).toContain("../../marca/");
    expect(rankMarcas).toContain("../marcas-carros-exclusivos/");
    expect(rankMarcas).toContain("../marcas-motos-exclusivas/");
    expect(rankMarcas).not.toContain("sem-modelo-informado");
    const idxCarrosRank = rankMarcas.indexOf("<h2>Carros exclusivos</h2>");
    const idxMotosRank = rankMarcas.indexOf("<h2>Motos exclusivas</h2>");
    if (idxCarrosRank > 0 && idxMotosRank > 0) {
      expect(idxMotosRank).toBeGreaterThan(idxCarrosRank);
      const blocoCarros = rankMarcas.slice(idxCarrosRank, idxMotosRank);
      expect(blocoCarros).not.toMatch(/<td>Ducati<\/td>/);
      expect(blocoCarros).not.toMatch(/<td>Harley-Davidson<\/td>/);
      const blocoMotos = rankMarcas.slice(idxMotosRank);
      expect(blocoMotos).not.toMatch(/<td>Ferrari<\/td>/);
      expect(blocoMotos).not.toMatch(/<td>Porsche<\/td>/);
    }

    const rankMarcasCarrosExclusivos = assertPaginaRankingEspecifico(
      "rankings/marcas-carros-exclusivos",
      "Marcas de carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking?tipo=marcas&exclusivas=carros",
    );
    expect(rankMarcasCarrosExclusivos).toContain("../../marca/");
    expect(rankMarcasCarrosExclusivos).toContain("../../marca/porsche/");
    expect(rankMarcasCarrosExclusivos).toContain("../../marca/ferrari/");
    expect(rankMarcasCarrosExclusivos).toContain("Porsche");
    expect(rankMarcasCarrosExclusivos).toContain("Ferrari");
    expect(rankMarcasCarrosExclusivos).toContain("% dos carros exclusivos");
    expect(rankMarcasCarrosExclusivos).toContain("modelo mais registrado:");
    expect(rankMarcasCarrosExclusivos).toContain(
      "../modelos-carros-exclusivos/",
    );
    expect(rankMarcasCarrosExclusivos).toContain(
      "../cidades-carros-exclusivos/",
    );
    expect(rankMarcasCarrosExclusivos).toContain(
      "../estados-carros-exclusivos/",
    );
    expect(rankMarcasCarrosExclusivos).toContain("../marcas-mais-registradas/");
    expect(rankMarcasCarrosExclusivos).toContain("../marcas-motos-exclusivas/");
    expect(rankMarcasCarrosExclusivos).toContain("../../exclusivos/carros/");
    expect(rankMarcasCarrosExclusivos).toContain("../../exclusivos/motos/");
    expect(rankMarcasCarrosExclusivos).toContain("carros exclusivos");
    expect(rankMarcasCarrosExclusivos).toContain("de luxo");
    expect(rankMarcasCarrosExclusivos).toContain("só de carros");
    expect(rankMarcasCarrosExclusivos).not.toMatch(/<td>\d+\.\s*Ducati<\/td>/);
    expect(rankMarcasCarrosExclusivos).not.toMatch(
      /<td>\d+\.\s*Harley-Davidson<\/td>/,
    );
    expect(rankMarcasCarrosExclusivos).not.toMatch(
      /<td>\d+\.\s*MV Agusta<\/td>/,
    );
    expect(rankMarcasCarrosExclusivos).not.toMatch(/<td>\d+\.\s*Triumph<\/td>/);
    expect(rankMarcasCarrosExclusivos).not.toMatch(/<td>\d+\.\s*Indian<\/td>/);
    expect(rankMarcasCarrosExclusivos).not.toContain("cat=motos-exclusivas");
    expect(rankMarcasCarrosExclusivos).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(rankMarcasCarrosExclusivos).not.toContain("sem-modelo-informado");
    expect(rankMarcasCarrosExclusivos).not.toContain("public/data/");
    expect(rankMarcasCarrosExclusivos).not.toContain(".json");
    expect(rankMarcasCarrosExclusivos).toContain(
      'class="cta" href="../../#/ranking?tipo=marcas&amp;exclusivas=carros"',
    );
    expect(rankMarcasCarrosExclusivos).toContain(
      "Abrir ranking interativo de marcas de carros exclusivos",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankMarcasCarrosExclusivos);
      expect(kpi.rotulo).toMatch(/^1º colocado: .+ — carros exclusivos$/);
    }
    const metaDescMarcasCarrosExc = rankMarcasCarrosExclusivos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescMarcasCarrosExc).not.toBeNull();
    expect(metaDescMarcasCarrosExc![1]!.length).toBeLessThanOrEqual(155);
    const mLdMarcasCarrosExc = rankMarcasCarrosExclusivos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdMarcasCarrosExc).not.toBeNull();
    const ldMarcasCarrosExc = JSON.parse(mLdMarcasCarrosExc![1]!);
    expect(
      ldMarcasCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldMarcasCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldMarcasCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const itemList = ldMarcasCarrosExc["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ) as {
        numberOfItems: number;
        itemListElement: { position: number; name: string; url?: string }[];
      };
      expect(itemList.numberOfItems).toBe(itemList.itemListElement.length);
      expect(itemList.itemListElement.length).toBeGreaterThan(5);
      expect(itemList.itemListElement[0]!.position).toBe(1);
      expect(itemList.itemListElement[0]!.name).toMatch(/Porsche/);
      expect(
        itemList.itemListElement.some((it) => /Ferrari/.test(it.name)),
      ).toBe(true);
      expect(
        itemList.itemListElement.every(
          (it) =>
            !/Ducati|Harley-Davidson|Triumph|MV Agusta|Indian/.test(it.name),
        ),
      ).toBe(true);
      // Ordem decrescente no HTML da tabela principal (estático ou SPA).
      const nums = [
        ...rankMarcasCarrosExclusivos.matchAll(
          /<tr><td><a href="\.\.\/\.\.\/(?:marca\/[^"]+\/|#\/marca\/[^"]+)">\d+\.\s*[^<]+<\/a><\/td><td>([\d.]+)/g,
        ),
      ].map((m) => Number(m[1]!.replace(/\./g, "")));
      expect(nums.length).toBe(itemList.itemListElement.length);
      for (let i = 1; i < nums.length; i++) {
        expect(nums[i - 1]!).toBeGreaterThanOrEqual(nums[i]!);
      }
      expect(rankMarcasCarrosExclusivos).toMatch(
        /href="\.\.\/\.\.\/marca\/porsche\/"/,
      );
      expect(rankMarcasCarrosExclusivos).toMatch(
        /href="\.\.\/\.\.\/marca\/ferrari\/"/,
      );
    }
    {
      const { ultimo } = lerBreadcrumbList(rankMarcasCarrosExclusivos);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/marcas-carros-exclusivos/`,
      );
    }

    const rankMarcasMotosExclusivas = assertPaginaRankingEspecifico(
      "rankings/marcas-motos-exclusivas",
      "Marcas de motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking?tipo=marcas&exclusivas=motos",
    );
    expect(rankMarcasMotosExclusivas).toContain("../../marca/");
    expect(rankMarcasMotosExclusivas).toContain("../../marca/triumph/");
    expect(rankMarcasMotosExclusivas).toContain("../../marca/harley-davidson/");
    expect(rankMarcasMotosExclusivas).toContain("../../marca/ducati/");
    expect(rankMarcasMotosExclusivas).toContain("Triumph");
    expect(rankMarcasMotosExclusivas).toContain("Harley-Davidson");
    expect(rankMarcasMotosExclusivas).toContain("Ducati");
    expect(rankMarcasMotosExclusivas).toContain("% das motos exclusivas");
    expect(rankMarcasMotosExclusivas).toContain("modelo mais registrado:");
    expect(rankMarcasMotosExclusivas).toContain("../modelos-motos-exclusivas/");
    expect(rankMarcasMotosExclusivas).toContain("../cidades-motos-exclusivas/");
    expect(rankMarcasMotosExclusivas).toContain("../estados-motos-exclusivas/");
    expect(rankMarcasMotosExclusivas).toContain("../marcas-mais-registradas/");
    expect(rankMarcasMotosExclusivas).toContain("../marcas-carros-exclusivos/");
    expect(rankMarcasMotosExclusivas).toContain(
      "../modelos-carros-exclusivos/",
    );
    expect(rankMarcasMotosExclusivas).toContain("../../exclusivos/motos/");
    expect(rankMarcasMotosExclusivas).toContain("../../exclusivos/carros/");
    expect(rankMarcasMotosExclusivas).toContain("motos exclusivas");
    expect(rankMarcasMotosExclusivas).toContain("de luxo");
    expect(rankMarcasMotosExclusivas).toContain("só de motos");
    expect(rankMarcasMotosExclusivas).not.toMatch(/<td>\d+\.\s*Ferrari<\/td>/);
    expect(rankMarcasMotosExclusivas).not.toMatch(/<td>\d+\.\s*Porsche<\/td>/);
    expect(rankMarcasMotosExclusivas).not.toMatch(
      /<td>\d+\.\s*Lamborghini<\/td>/,
    );
    expect(rankMarcasMotosExclusivas).not.toMatch(/<td>\d+\.\s*McLaren<\/td>/);
    expect(rankMarcasMotosExclusivas).not.toMatch(/<td>\d+\.\s*Bentley<\/td>/);
    expect(rankMarcasMotosExclusivas).not.toContain("exclusivas=carros");
    expect(rankMarcasMotosExclusivas).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(rankMarcasMotosExclusivas).not.toContain("sem-modelo-informado");
    expect(rankMarcasMotosExclusivas).not.toContain("public/data/");
    expect(rankMarcasMotosExclusivas).not.toContain(".json");
    expect(rankMarcasMotosExclusivas).toContain(
      'class="cta" href="../../#/ranking?tipo=marcas&amp;exclusivas=motos"',
    );
    expect(rankMarcasMotosExclusivas).toContain(
      "Abrir ranking interativo de marcas de motos exclusivas",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankMarcasMotosExclusivas);
      expect(kpi.rotulo).toMatch(/^1º colocado: .+ — motos exclusivas$/);
    }
    const metaDescMarcasMotosExc = rankMarcasMotosExclusivas.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescMarcasMotosExc).not.toBeNull();
    expect(metaDescMarcasMotosExc![1]!.length).toBeLessThanOrEqual(155);
    const mLdMarcasMotosExc = rankMarcasMotosExclusivas.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdMarcasMotosExc).not.toBeNull();
    const ldMarcasMotosExc = JSON.parse(mLdMarcasMotosExc![1]!);
    expect(
      ldMarcasMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldMarcasMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldMarcasMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const itemList = ldMarcasMotosExc["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ) as {
        numberOfItems: number;
        itemListElement: { position: number; name: string; url?: string }[];
      };
      expect(itemList.numberOfItems).toBe(itemList.itemListElement.length);
      expect(itemList.itemListElement.length).toBe(
        MARCAS_MOTOS_EXCLUSIVAS.length,
      );
      expect(itemList.itemListElement[0]!.position).toBe(1);
      expect(itemList.itemListElement[0]!.name).toMatch(/Triumph/);
      expect(
        itemList.itemListElement.some((it) => /Harley-Davidson/.test(it.name)),
      ).toBe(true);
      expect(
        itemList.itemListElement.some((it) => /Ducati/.test(it.name)),
      ).toBe(true);
      expect(
        itemList.itemListElement.every(
          (it) => !/Ferrari|Porsche|Lamborghini|McLaren|Bentley/.test(it.name),
        ),
      ).toBe(true);
      // Ordem decrescente no HTML da tabela principal (estático ou SPA).
      const nums = [
        ...rankMarcasMotosExclusivas.matchAll(
          /<tr><td><a href="\.\.\/\.\.\/(?:marca\/[^"]+\/|#\/marca\/[^"]+)">\d+\.\s*[^<]+<\/a><\/td><td>([\d.]+)/g,
        ),
      ].map((m) => Number(m[1]!.replace(/\./g, "")));
      expect(nums.length).toBe(itemList.itemListElement.length);
      for (let i = 1; i < nums.length; i++) {
        expect(nums[i - 1]!).toBeGreaterThanOrEqual(nums[i]!);
      }
      expect(rankMarcasMotosExclusivas).toMatch(
        /href="\.\.\/\.\.\/marca\/triumph\/"/,
      );
      expect(rankMarcasMotosExclusivas).toMatch(
        /href="\.\.\/\.\.\/marca\/harley-davidson\/"/,
      );
      expect(rankMarcasMotosExclusivas).toMatch(
        /href="\.\.\/\.\.\/marca\/ducati\/"/,
      );
    }
    {
      const { ultimo } = lerBreadcrumbList(rankMarcasMotosExclusivas);
      expect(ultimo.item).toBe(`${URL_BASE}/rankings/marcas-motos-exclusivas/`);
    }

    const rankModelos = assertPaginaRankingEspecifico(
      "rankings/modelos-mais-registrados",
      "Modelos de veículos mais registrados no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking?tipo=modelos&com_modelo=1",
    );
    expect(rankModelos).not.toContain("sem-modelo-informado");
    expect(rankModelos).not.toContain("public/data/");
    expect(rankModelos).not.toContain(".json");
    expect(rankModelos).toContain("../../modelo/");
    expect(rankModelos).toContain("../../modelos/");
    expect(rankModelos).toContain("../marcas-mais-registradas/");
    expect(rankModelos).toContain("../modelos-carros-exclusivos/");
    expect(rankModelos).toContain("../modelos-motos-exclusivas/");
    expect(rankModelos).toContain(
      'class="cta" href="../../#/ranking?tipo=modelos&amp;com_modelo=1"',
    );
    const mLdModelos = rankModelos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdModelos).not.toBeNull();
    const ldModelos = JSON.parse(mLdModelos![1]!);
    expect(
      ldModelos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldModelos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    const idxCarrosMod = rankModelos.indexOf(
      "<h2>Carros exclusivos neste ranking</h2>",
    );
    const idxMotosMod = rankModelos.indexOf(
      "<h2>Motos exclusivas neste ranking</h2>",
    );
    if (idxCarrosMod > 0 && idxMotosMod > 0) {
      expect(idxMotosMod).toBeGreaterThan(idxCarrosMod);
      const blocoCarrosMod = rankModelos.slice(idxCarrosMod, idxMotosMod);
      expect(blocoCarrosMod).not.toMatch(/<td>Ducati<\/td>/);
      expect(blocoCarrosMod).not.toMatch(/Harley-Davidson/);
      const blocoMotosMod = rankModelos.slice(idxMotosMod);
      expect(blocoMotosMod).not.toMatch(/<td>Ferrari<\/td>/);
      expect(blocoMotosMod).not.toMatch(/Porsche/);
    }

    const rankModelosCarrosExclusivos = assertPaginaRankingEspecifico(
      "rankings/modelos-carros-exclusivos",
      "Modelos de carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking?tipo=modelos&exclusivas=carros&com_modelo=1",
    );
    expect(rankModelosCarrosExclusivos).toContain("../../modelo/");
    expect(rankModelosCarrosExclusivos).toContain("../../marca/");
    expect(rankModelosCarrosExclusivos).toContain("Porsche");
    expect(rankModelosCarrosExclusivos).toContain("Cayenne");
    expect(rankModelosCarrosExclusivos).toContain("% dos carros exclusivos");
    expect(rankModelosCarrosExclusivos).toContain("% da marca");
    expect(rankModelosCarrosExclusivos).toContain(
      "../marcas-carros-exclusivos/",
    );
    expect(rankModelosCarrosExclusivos).toContain(
      "../cidades-carros-exclusivos/",
    );
    expect(rankModelosCarrosExclusivos).toContain(
      "../estados-carros-exclusivos/",
    );
    expect(rankModelosCarrosExclusivos).toContain(
      "../modelos-mais-registrados/",
    );
    expect(rankModelosCarrosExclusivos).toContain(
      "../modelos-motos-exclusivas/",
    );
    expect(rankModelosCarrosExclusivos).toContain("../../exclusivos/carros/");
    expect(rankModelosCarrosExclusivos).toContain("../../exclusivos/motos/");
    expect(rankModelosCarrosExclusivos).toContain("carros exclusivos");
    expect(rankModelosCarrosExclusivos).toContain("de luxo");
    expect(rankModelosCarrosExclusivos).toContain("só de carros");
    expect(rankModelosCarrosExclusivos).not.toMatch(/<td>\d+\.\s*Ducati\s/i);
    expect(rankModelosCarrosExclusivos).not.toMatch(
      /<td>\d+\.\s*Harley-Davidson\s/i,
    );
    expect(rankModelosCarrosExclusivos).not.toMatch(/<td>\d+\.\s*Triumph\s/i);
    expect(rankModelosCarrosExclusivos).not.toMatch(/<td>\d+\.\s*MV Agusta\s/i);
    expect(rankModelosCarrosExclusivos).not.toMatch(/<td>\d+\.\s*Indian\s/i);
    expect(rankModelosCarrosExclusivos).not.toContain("cat=motos-exclusivas");
    expect(rankModelosCarrosExclusivos).not.toContain(
      NOME_SEM_MODELO_INFORMADO,
    );
    expect(rankModelosCarrosExclusivos).not.toContain("sem-modelo-informado");
    expect(rankModelosCarrosExclusivos).not.toContain("public/data/");
    expect(rankModelosCarrosExclusivos).not.toContain(".json");
    expect(rankModelosCarrosExclusivos).toContain(
      'class="cta" href="../../#/ranking?tipo=modelos&amp;exclusivas=carros&amp;com_modelo=1"',
    );
    expect(rankModelosCarrosExclusivos).toContain(
      "Abrir ranking interativo de modelos de carros exclusivos",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankModelosCarrosExclusivos);
      expect(kpi.rotulo).toMatch(/^1º colocado: .+ — carros exclusivos$/);
    }
    const metaDescModelosCarrosExc = rankModelosCarrosExclusivos.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescModelosCarrosExc).not.toBeNull();
    expect(metaDescModelosCarrosExc![1]!.length).toBeLessThanOrEqual(155);
    const mLdModelosCarrosExc = rankModelosCarrosExclusivos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdModelosCarrosExc).not.toBeNull();
    const ldModelosCarrosExc = JSON.parse(mLdModelosCarrosExc![1]!);
    expect(
      ldModelosCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldModelosCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldModelosCarrosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const itemList = ldModelosCarrosExc["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ) as {
        numberOfItems: number;
        itemListElement: { position: number; name: string; url?: string }[];
      };
      expect(itemList.numberOfItems).toBe(TOP_RANKINGS_ESPECIFICOS);
      expect(itemList.itemListElement.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      expect(itemList.itemListElement[0]!.position).toBe(1);
      expect(itemList.itemListElement[0]!.name).toMatch(/Porsche.*Cayenne/i);
      expect(
        itemList.itemListElement.every(
          (it) =>
            !/Ducati|Harley-Davidson|Triumph|MV Agusta|Indian/.test(it.name),
        ),
      ).toBe(true);
      expect(
        itemList.itemListElement.every(
          (it) => !new RegExp(NOME_SEM_MODELO_INFORMADO, "i").test(it.name),
        ),
      ).toBe(true);
      // Ordem decrescente no HTML da tabela principal.
      const nums = [
        ...rankModelosCarrosExclusivos.matchAll(
          /<tr><td><a href="\.\.\/\.\.\/(?:modelo\/[^"]+\/|#\/modelo\/[^"]+)">\d+\.\s*[^<]+<\/a><\/td><td>([\d.]+)/g,
        ),
      ].map((m) => Number(m[1]!.replace(/\./g, "")));
      expect(nums.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      for (let i = 1; i < nums.length; i++) {
        expect(nums[i - 1]!).toBeGreaterThanOrEqual(nums[i]!);
      }
      // Links de modelo e de marca (seção "Marcas neste ranking").
      expect(rankModelosCarrosExclusivos).toMatch(
        /href="\.\.\/\.\.\/(?:modelo\/porsche\/|#\/modelo\/porsche\/)/,
      );
      expect(rankModelosCarrosExclusivos).toMatch(
        /href="\.\.\/\.\.\/marca\/porsche\/"/,
      );
      expect(rankModelosCarrosExclusivos).toContain(
        "<h2>Marcas neste ranking</h2>",
      );
    }
    {
      const { ultimo } = lerBreadcrumbList(rankModelosCarrosExclusivos);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/modelos-carros-exclusivos/`,
      );
    }

    const rankModelosMotosExclusivas = assertPaginaRankingEspecifico(
      "rankings/modelos-motos-exclusivas",
      "Modelos de motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros",
      "#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1",
    );
    expect(rankModelosMotosExclusivas).toContain("../../modelo/");
    expect(rankModelosMotosExclusivas).toContain("../../marca/");
    expect(rankModelosMotosExclusivas).toContain("Triumph");
    expect(rankModelosMotosExclusivas).toContain("Tiger");
    expect(rankModelosMotosExclusivas).toContain("Harley-Davidson");
    expect(rankModelosMotosExclusivas).toContain("Ducati");
    expect(rankModelosMotosExclusivas).toContain("% das motos exclusivas");
    expect(rankModelosMotosExclusivas).toContain("% da marca");
    expect(rankModelosMotosExclusivas).toContain("../marcas-motos-exclusivas/");
    expect(rankModelosMotosExclusivas).toContain(
      "../cidades-motos-exclusivas/",
    );
    expect(rankModelosMotosExclusivas).toContain(
      "../estados-motos-exclusivas/",
    );
    expect(rankModelosMotosExclusivas).toContain(
      "../modelos-mais-registrados/",
    );
    expect(rankModelosMotosExclusivas).toContain(
      "../modelos-carros-exclusivos/",
    );
    expect(rankModelosMotosExclusivas).toContain("../../exclusivos/motos/");
    expect(rankModelosMotosExclusivas).toContain("../../exclusivos/carros/");
    expect(rankModelosMotosExclusivas).toContain("motos exclusivas");
    expect(rankModelosMotosExclusivas).toContain("de luxo");
    expect(rankModelosMotosExclusivas).toContain("só de motos");
    expect(rankModelosMotosExclusivas).not.toMatch(/<td>\d+\.\s*Ferrari\s/i);
    expect(rankModelosMotosExclusivas).not.toMatch(/<td>\d+\.\s*Porsche\s/i);
    expect(rankModelosMotosExclusivas).not.toMatch(
      /<td>\d+\.\s*Lamborghini\s/i,
    );
    expect(rankModelosMotosExclusivas).not.toMatch(/<td>\d+\.\s*McLaren\s/i);
    expect(rankModelosMotosExclusivas).not.toMatch(/<td>\d+\.\s*Bentley\s/i);
    expect(rankModelosMotosExclusivas).not.toContain("exclusivas=carros");
    expect(rankModelosMotosExclusivas).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(rankModelosMotosExclusivas).not.toContain("sem-modelo-informado");
    expect(rankModelosMotosExclusivas).not.toContain("public/data/");
    expect(rankModelosMotosExclusivas).not.toContain(".json");
    expect(rankModelosMotosExclusivas).toContain(
      'class="cta" href="../../#/ranking?tipo=modelos&amp;exclusivas=motos&amp;com_modelo=1"',
    );
    expect(rankModelosMotosExclusivas).toContain(
      "Abrir ranking interativo de modelos de motos exclusivas",
    );
    {
      const kpi = assertKpiRankingPrimeiroColocado(rankModelosMotosExclusivas);
      expect(kpi.rotulo).toMatch(/^1º colocado: .+ — motos exclusivas$/);
    }
    const metaDescModelosMotosExc = rankModelosMotosExclusivas.match(
      /<meta name="description" content="([^"]*)"/,
    );
    expect(metaDescModelosMotosExc).not.toBeNull();
    expect(metaDescModelosMotosExc![1]!.length).toBeLessThanOrEqual(155);
    const mLdModelosMotosExc = rankModelosMotosExclusivas.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mLdModelosMotosExc).not.toBeNull();
    const ldModelosMotosExc = JSON.parse(mLdModelosMotosExc![1]!);
    expect(
      ldModelosMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ),
    ).toBe(true);
    expect(
      ldModelosMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);
    expect(
      ldModelosMotosExc["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    {
      const itemList = ldModelosMotosExc["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "ItemList",
      ) as {
        numberOfItems: number;
        itemListElement: { position: number; name: string; url?: string }[];
      };
      expect(itemList.numberOfItems).toBe(TOP_RANKINGS_ESPECIFICOS);
      expect(itemList.itemListElement.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      expect(itemList.itemListElement[0]!.position).toBe(1);
      expect(itemList.itemListElement[0]!.name).toMatch(/Triumph.*Tiger/i);
      expect(
        itemList.itemListElement.every(
          (it) => !/Ferrari|Porsche|Lamborghini|McLaren|Bentley/.test(it.name),
        ),
      ).toBe(true);
      expect(
        itemList.itemListElement.every(
          (it) => !new RegExp(NOME_SEM_MODELO_INFORMADO, "i").test(it.name),
        ),
      ).toBe(true);
      // Ordem decrescente no HTML da tabela principal.
      const nums = [
        ...rankModelosMotosExclusivas.matchAll(
          /<tr><td><a href="\.\.\/\.\.\/(?:modelo\/[^"]+\/|#\/modelo\/[^"]+)">\d+\.\s*[^<]+<\/a><\/td><td>([\d.]+)/g,
        ),
      ].map((m) => Number(m[1]!.replace(/\./g, "")));
      expect(nums.length).toBe(TOP_RANKINGS_ESPECIFICOS);
      for (let i = 1; i < nums.length; i++) {
        expect(nums[i - 1]!).toBeGreaterThanOrEqual(nums[i]!);
      }
      // Links de modelo e de marca (seção "Marcas neste ranking").
      expect(rankModelosMotosExclusivas).toMatch(
        /href="\.\.\/\.\.\/(?:modelo\/triumph\/|#\/modelo\/triumph\/)/,
      );
      expect(rankModelosMotosExclusivas).toMatch(
        /href="\.\.\/\.\.\/marca\/triumph\/"/,
      );
      expect(rankModelosMotosExclusivas).toContain(
        "<h2>Marcas neste ranking</h2>",
      );
    }
    {
      const { ultimo } = lerBreadcrumbList(rankModelosMotosExclusivas);
      expect(ultimo.item).toBe(
        `${URL_BASE}/rankings/modelos-motos-exclusivas/`,
      );
    }

    // ——— Regressão: KPI de /rankings/<slug>/ não usa "Total de veículos" para o 1º ———
    {
      const kpiHub = assertKpiRankingPrimeiroColocado(rankings);
      expect(kpiHub.rotulo).toMatch(
        /^1º colocado: .+ \([A-Z]{2}\) — frota total$/,
      );
      assertKpiRankingPrimeiroColocado(rankModelos);
      assertKpiRankingPrimeiroColocado(rankModelosCarrosExclusivos);
      assertKpiRankingPrimeiroColocado(rankModelosMotosExclusivas);
      const slugsRankings = linksRankingsEspecificos(1).map((l) =>
        l.href.replace(/\/$/, ""),
      );
      expect(slugsRankings.length).toBe(56);
      for (const slug of slugsRankings) {
        const htmlRank = readFileSync(
          join(dirDist, `rankings/${slug}/index.html`),
          "utf8",
        );
        assertKpiRankingPrimeiroColocado(htmlRank);
      }
      // Territoriais continuam com o rótulo genérico fiel à frota do recorte.
      expect(temLegendaTotalVeiculos(brasil)).toBe(true);
      expect(temLegendaTotalVeiculos(sp)).toBe(true);
      const kpiBrasil = kpiNumeroPrincipal(brasil);
      expect(kpiBrasil.ariaLabel).toBe(kpiBrasil.rotulo);
      expect(kpiBrasil.rotulo).toBe("Total de veículos");
    }

    const comparar = readFileSync(join(dirDist, "comparar/index.html"), "utf8");
    expect(comparar).toContain(
      "Comparar frota de veículos entre cidades e modelos no Brasil — Quantos Carros",
    );
    expect(comparar).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/comparar/"',
    );
    expect(comparar).toContain("../#/comparar");
    expect(comparar).toContain("#/comparar?cidades=");
    expect(comparar).toContain("3550308");
    expect(comparar).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(comparar).toContain("../marcas/");
    expect(comparar).toContain("../modelos/");
    expect(comparar).toContain("../pesquisa/");
    expect(comparar).toContain("../brasil/historico/");
    expect(comparar).toContain(">Evolução histórica no Brasil</a>");
    expect(comparar).toContain("../exclusivos/carros/");
    expect(comparar).toContain("../exclusivos/motos/");
    expect(comparar).not.toContain("Painel #/");
    expect(comparar).not.toContain("public/data/");
    const mCmp = comparar.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mCmp).not.toBeNull();
    const ldCmp = JSON.parse(mCmp![1]!);
    expect(
      ldCmp["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);

    // ——— Hubs topo de funil: /marcas/ /modelos/ /pesquisa/ ———
    const hubMarcas = readFileSync(join(dirDist, "marcas/index.html"), "utf8");
    expect(hubMarcas).toContain(
      "Marcas de veículos registrados no Brasil — SENATRAN | Quantos Carros",
    );
    expect(hubMarcas).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marcas/"',
    );
    expect(hubMarcas).toContain('rel="icon" type="image/svg+xml"');
    expect(hubMarcas).toContain('property="og:title"');
    expect(hubMarcas).toContain('name="description"');
    expect(hubMarcas).toContain('class="cta" href="../#/ranking?tipo=marcas"');
    expect(hubMarcas).toContain("Marcas populares");
    expect(hubMarcas).toContain("Marcas por estado");
    expect(hubMarcas).toContain("Carros exclusivos");
    expect(hubMarcas).toContain("Motos exclusivas");
    expect(hubMarcas).toContain("<th>Quantidade</th>");
    expect(hubMarcas).toContain(".destaques th:last-child{text-align:right}");
    expect(hubMarcas).toContain("../marca/ferrari/");
    expect(hubMarcas).toContain("../marca/ducati/");
    expect(hubMarcas).toContain("../exclusivos/carros/");
    expect(hubMarcas).toContain("../exclusivos/motos/");
    for (const uf of ufsBrasil) {
      expect(hubMarcas).toContain(`../estado/${uf}/marcas/`);
    }
    expect(hubMarcas).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(hubMarcas).not.toMatch(/\bNaN\b/);
    expect(hubMarcas).not.toContain("undefined");
    // Carros exclusivos ≠ motos exclusivas (seções e tabelas)
    const idxCarrosHub = hubMarcas.indexOf("<h2>Carros exclusivos</h2>");
    const idxMotosHub = hubMarcas.indexOf("<h2>Motos exclusivas</h2>");
    expect(idxCarrosHub).toBeGreaterThan(0);
    expect(idxMotosHub).toBeGreaterThan(idxCarrosHub);
    const blocoCarrosHub = hubMarcas.slice(idxCarrosHub, idxMotosHub);
    expect(blocoCarrosHub).toMatch(/<td>Ferrari<\/td>/);
    expect(blocoCarrosHub).not.toMatch(/<td>Ducati<\/td>/);
    expect(blocoCarrosHub).not.toMatch(/<td>Harley-Davidson<\/td>/);
    const blocoMotosHub = hubMarcas.slice(idxMotosHub);
    expect(blocoMotosHub).toMatch(/<td>Ducati<\/td>/);
    expect(blocoMotosHub).not.toMatch(/<td>Ferrari<\/td>/);
    expect(blocoMotosHub).not.toMatch(/<td>Porsche<\/td>/);
    const hrefsMarcaHub = [
      ...hubMarcas.matchAll(/href="(\.\.\/marca\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    expect(hrefsMarcaHub.length).toBeGreaterThan(10);
    for (const href of hrefsMarcaHub) {
      const rel = href.replace("../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }
    const mHubMarcas = hubMarcas.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mHubMarcas).not.toBeNull();
    const ldHubMarcas = JSON.parse(mHubMarcas![1]!);
    expect(
      ldHubMarcas["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldHubMarcas["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    const hubModelos = readFileSync(
      join(dirDist, "modelos/index.html"),
      "utf8",
    );
    expect(hubModelos).toContain(
      "Modelos de veículos registrados no Brasil — SENATRAN | Quantos Carros",
    );
    expect(hubModelos).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/modelos/"',
    );
    expect(hubModelos).toContain('rel="icon" type="image/svg+xml"');
    expect(hubModelos).toContain('property="og:title"');
    expect(hubModelos).toContain('class="cta" href="../#/pesquisa"');
    expect(hubModelos).toContain("<th>Quantidade</th>");
    expect(hubModelos).toContain(".destaques th:last-child{text-align:right}");
    expect(hubModelos).toContain("../modelo/volkswagen/gol/");
    expect(hubModelos).toContain("Modelos por estado");
    for (const uf of ufsBrasil) {
      expect(hubModelos).toContain(`../estado/${uf}/modelos/`);
    }
    expect(hubModelos).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(hubModelos).not.toContain("sem-modelo-informado");
    expect(hubModelos).not.toMatch(/\bNaN\b/);
    expect(hubModelos).not.toContain("undefined");
    const hrefsModeloHub = [
      ...hubModelos.matchAll(/href="(\.\.\/modelo\/[^"]+\/)"/g),
    ].map((m) => m[1]!);
    expect(hrefsModeloHub.length).toBe(stats.modelos);
    for (const href of hrefsModeloHub) {
      const rel = href.replace("../", "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      expect(rel).not.toContain("sem-modelo-informado");
    }
    const mHubModelos = hubModelos.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mHubModelos).not.toBeNull();
    const ldHubModelos = JSON.parse(mHubModelos![1]!);
    expect(
      ldHubModelos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldHubModelos["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    const hubPesquisa = readFileSync(
      join(dirDist, "pesquisa/index.html"),
      "utf8",
    );
    expect(hubPesquisa).toContain(
      "Pesquisar quantos carros existem por marca e cidade no Brasil — Quantos Carros",
    );
    expect(hubPesquisa).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/pesquisa/"',
    );
    expect(hubPesquisa).toContain('rel="icon" type="image/svg+xml"');
    expect(hubPesquisa).toContain('property="og:title"');
    expect(hubPesquisa).toContain('name="description"');
    expect(hubPesquisa).toContain("../#/pesquisa");
    expect(hubPesquisa).toContain("#/pesquisa?q=");
    expect(hubPesquisa).toContain("../cidade/sao-paulo/");
    expect(hubPesquisa).toContain("../exclusivos/carros/");
    expect(hubPesquisa).toContain("../exclusivos/motos/");
    expect(hubPesquisa).toContain("../marcas/");
    expect(hubPesquisa).toContain("../modelos/");
    expect(hubPesquisa).toContain("Distribuição da frota nacional");
    expect(hubPesquisa).toContain('href="../brasil/combustivel/"');
    expect(hubPesquisa).toContain('href="../brasil/cores/"');
    expect(hubPesquisa).toContain('href="../brasil/ano-fabricacao/"');
    expect(hubPesquisa).toContain('href="../brasil/tipos-de-veiculos/"');
    // Exemplos naturais → páginas estáticas de histórico + mapa do site
    expect(hubPesquisa).toContain('href="../brasil/historico/"');
    expect(hubPesquisa).toContain(">Evolução da frota no Brasil</a>");
    expect(hubPesquisa).toContain('href="../estado/sp/historico/"');
    expect(hubPesquisa).toContain(">Evolução da frota em São Paulo</a>");
    expect(hubPesquisa).toContain('href="../mapa-do-site/"');
    expect(hubPesquisa).toContain(">Mapa do site</a>");
    expect([
      ...hubPesquisa.matchAll(/href="\.\.\/brasil\/historico\/"/g),
    ]).toHaveLength(1);
    expect([
      ...hubPesquisa.matchAll(/href="\.\.\/estado\/sp\/historico\/"/g),
    ]).toHaveLength(1);
    expect([
      ...hubPesquisa.matchAll(/href="\.\.\/mapa-do-site\/"/g),
    ]).toHaveLength(1);
    // Diretórios marcas/modelos: 1× (bloco de navegação; não repetidos no rodapé)
    expect([...hubPesquisa.matchAll(/href="\.\.\/marcas\/"/g)]).toHaveLength(1);
    expect([...hubPesquisa.matchAll(/href="\.\.\/modelos\/"/g)]).toHaveLength(
      1,
    );
    // Regressão Playwright v19: sem `../`, `brasil/…` resolvia para
    // `/pesquisa/brasil/…` (404).
    expect(hubPesquisa).not.toContain('href="brasil/');
    expect(hubPesquisa).toContain("<th>Quantidade</th>");
    expect(hubPesquisa).toContain(".destaques th:last-child{text-align:right}");
    expect(hubPesquisa).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(hubPesquisa).not.toMatch(/\bNaN\b/);
    expect(hubPesquisa).not.toContain("undefined");
    const hrefsEstaticosPesq = [
      ...hubPesquisa.matchAll(
        /href="(\.\.\/(?:cidade|marca|exclusivos|brasil|estado|marcas|modelos|mapa-do-site)\/[^"]*)"/g,
      ),
    ].map((m) => m[1]!);
    expect(hrefsEstaticosPesq.length).toBeGreaterThan(9);
    for (const href of hrefsEstaticosPesq) {
      const rel = href.replace(/^\.\.\//, "").replace(/\/$/, "");
      expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
    }
    for (const slug of [
      "combustivel",
      "cores",
      "ano-fabricacao",
      "tipos-de-veiculos",
      "historico",
    ]) {
      expect(existsSync(join(dirDist, `brasil/${slug}/index.html`))).toBe(true);
    }
    expect(existsSync(join(dirDist, "estado/sp/historico/index.html"))).toBe(
      true,
    );
    expect(existsSync(join(dirDist, "mapa-do-site/index.html"))).toBe(true);
    // Nenhum link relativo interno em pesquisa/ resolve para arquivo inexistente
    const hrefsRelativosPesq = [...hubPesquisa.matchAll(/href="([^"]+)"/g)].map(
      (m) => m[1]!,
    );
    expect(hrefsRelativosPesq.length).toBeGreaterThan(10);
    for (const href of hrefsRelativosPesq) {
      if (
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("/") ||
        href.startsWith("#") ||
        href.includes("/#/")
      ) {
        continue;
      }
      const resolved = new URL(href, "https://example.test/pesquisa/").pathname;
      const rel = resolved.replace(/^\//, "").replace(/\/$/, "");
      if (!rel) continue;
      expect(
        existsSync(join(dirDist, rel, "index.html")) ||
          existsSync(join(dirDist, rel)),
      ).toBe(true);
    }
    const mHubPesq = hubPesquisa.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mHubPesq).not.toBeNull();
    const ldHubPesq = JSON.parse(mHubPesq![1]!);
    expect(
      ldHubPesq["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldHubPesq["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    // ——— Hub /mapa-do-site/ (índice enxuto SEO) ———
    expect(existsSync(join(dirDist, "mapa-do-site/index.html"))).toBe(true);
    const hubMapaDoSite = readFileSync(
      join(dirDist, "mapa-do-site/index.html"),
      "utf8",
    );
    expect(hubMapaDoSite).toContain("<h1>Mapa do site</h1>");
    expect(hubMapaDoSite).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/mapa-do-site/"',
    );
    expect(hubMapaDoSite).toContain('name="description"');
    expect(hubMapaDoSite).toContain('property="og:locale" content="pt_BR"');
    expect(hubMapaDoSite).toContain("Brasil e temas nacionais");
    expect(hubMapaDoSite).toContain('href="../brasil/"');
    expect(hubMapaDoSite).toContain('href="../brasil/historico/"');
    expect(hubMapaDoSite).toContain('href="../brasil/cores/"');
    expect(hubMapaDoSite).toContain('href="../brasil/combustivel/"');
    expect(hubMapaDoSite).toContain('href="../brasil/ano-fabricacao/"');
    expect(hubMapaDoSite).toContain('href="../brasil/tipos-de-veiculos/"');
    expect(hubMapaDoSite).toContain('href="../rankings/"');
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-carros-exclusivos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-carros-exclusivos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/marcas-carros-exclusivos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/modelos-carros-exclusivos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/modelos-motos-exclusivas/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/marcas-motos-exclusivas/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-motos-exclusivas/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-motos-exclusivas/"',
    );
    expect(hubMapaDoSite).toContain('href="../rankings/cidades-menos-carros/"');
    expect(hubMapaDoSite).toContain('href="../rankings/estados-menos-carros/"');
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-carros-por-habitante/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-carros/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-carros/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-veiculos-por-habitante/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-veiculos-por-habitante/"',
    );
    expect(hubMapaDoSite).toContain('href="../rankings/estados-mais-motos/"');
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-motos-por-habitante/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-motos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-motos/"',
    );
    expect(hubMapaDoSite).toContain('href="../rankings/motos-por-habitante/"');
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-mais-caminhoes/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-mais-caminhoes/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-caminhoes/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-caminhoes/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-mais-caminhonetes/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-mais-caminhonetes/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-caminhonetes/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-caminhonetes/"',
    );
    expect(hubMapaDoSite).toContain('href="../rankings/cidades-mais-onibus/"');
    expect(hubMapaDoSite).toContain('href="../rankings/estados-mais-onibus/"');
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-onibus/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-onibus/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-veiculos-eletricos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-veiculos-eletricos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-eletricos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-eletricos/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-diesel/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-flex/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-proporcao-gasolina/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-gasolina/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-flex/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-proporcao-diesel/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-crescimento-frota/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-crescimento-frota/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-frota-mais-nova/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/estados-frota-mais-antiga/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-frota-mais-nova/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/cidades-frota-mais-antiga/"',
    );
    expect(hubMapaDoSite).toContain(
      'href="../rankings/modelos-mais-registrados/"',
    );
    expect(hubMapaDoSite).toContain('href="../comparar/"');
    // Diretórios principais (fora no #1000): marcas, modelos, pesquisa — 1× cada
    expect(hubMapaDoSite).toContain(">Marcas, modelos e pesquisa</h2>");
    expect(hubMapaDoSite).toContain('href="../marcas/"');
    expect(hubMapaDoSite).toContain('href="../modelos/"');
    expect(hubMapaDoSite).toContain('href="../pesquisa/"');
    expect(hubMapaDoSite).toContain(">Diretório de marcas</a>");
    expect(hubMapaDoSite).toContain(">Diretório de modelos</a>");
    expect(hubMapaDoSite).toContain(">Pesquisar frota</a>");
    expect([...hubMapaDoSite.matchAll(/href="\.\.\/marcas\/"/g)]).toHaveLength(
      1,
    );
    expect([...hubMapaDoSite.matchAll(/href="\.\.\/modelos\/"/g)]).toHaveLength(
      1,
    );
    expect([
      ...hubMapaDoSite.matchAll(/href="\.\.\/pesquisa\/"/g),
    ]).toHaveLength(1);
    // Separação estrita Carros × Motos
    expect(hubMapaDoSite).toContain(">Exclusivos</h2>");
    expect(hubMapaDoSite).toContain('href="../exclusivos/carros/"');
    expect(hubMapaDoSite).toContain('href="../exclusivos/motos/"');
    expect(hubMapaDoSite).toContain(">Carros exclusivos</a>");
    expect(hubMapaDoSite).toContain(">Motos exclusivas</a>");
    expect(hubMapaDoSite).not.toMatch(
      /exclusivos\/carros\/[^"]*motos|exclusivos\/motos\/[^"]*carros/,
    );
    // 5 regiões + histórico
    expect(hubMapaDoSite).toContain(">Regiões</h2>");
    for (const r of REGIOES) {
      expect(hubMapaDoSite).toContain(`href="../regiao/${r.slug}/"`);
      expect(hubMapaDoSite).toContain(`href="../regiao/${r.slug}/historico/"`);
    }
    // 27 estados + link rápido de histórico (URLs distintas)
    expect(hubMapaDoSite).toContain(">Estados</h2>");
    for (const uf of ufsBrasil) {
      expect(hubMapaDoSite).toContain(`href="../estado/${uf}/"`);
      expect(hubMapaDoSite).toContain(`href="../estado/${uf}/historico/"`);
    }
    expect(hubMapaDoSite).toContain("Acesso ao mapa interativo");
    expect(hubMapaDoSite).toContain('href="../"');
    expect(hubMapaDoSite).toContain(">Abrir mapa interativo</a>");
    // `../` aparece no brand (Quantos Carros) + seção do mapa interativo
    expect([...hubMapaDoSite.matchAll(/href="\.\.\/"/g)]).toHaveLength(2);
    expect(hubMapaDoSite).not.toContain('class="cta"');
    expect([
      ...hubMapaDoSite.matchAll(
        /<nav class="links"[^>]*>[\s\S]*?href="\.\.\/"/g,
      ),
    ]).toHaveLength(1);
    // BreadcrumbList JSON-LD: Início › Mapa do site
    const { ld: ldBcMapa, ultimo: ultimoBcMapa } =
      lerBreadcrumbList(hubMapaDoSite);
    expect(
      ldBcMapa.itemListElement.map((i: { name: string }) => i.name),
    ).toEqual(["Início", "Mapa do site"]);
    expect(ultimoBcMapa.item).toBe(`${URL_BASE}/mapa-do-site/`);
    // Zero NaN / undefined / caminhos internos / Painel #/
    expect(hubMapaDoSite).not.toMatch(/\bNaN\b/);
    expect(hubMapaDoSite).not.toContain("undefined");
    expect(hubMapaDoSite).not.toContain("public/data/");
    expect(hubMapaDoSite).not.toContain(".json");
    expect(hubMapaDoSite).not.toContain("Painel #/");
    // Zero hrefs duplicados entre seções e rodapé
    {
      const navsMapa = [
        ...hubMapaDoSite.matchAll(
          /<nav class="links" aria-label="Links relacionados">([\s\S]*?)<\/nav>/g,
        ),
      ].map((m) => [...m[1]!.matchAll(/href="([^"]+)"/g)].map((h) => h[1]!));
      expect(navsMapa.length).toBeGreaterThanOrEqual(5);
      const vistosMapa = new Set<string>();
      for (const hrefs of navsMapa) {
        expect(new Set(hrefs).size).toBe(hrefs.length);
        for (const href of hrefs) {
          expect(vistosMapa.has(href)).toBe(false);
          vistosMapa.add(href);
        }
      }
      // Sem inflar com milhares de cidades
      expect(hubMapaDoSite).not.toContain("../cidade/");
      expect(vistosMapa.size).toBeLessThan(129);
    }
    // Zero links relativos quebrados
    {
      const hrefsRelMapa = [...hubMapaDoSite.matchAll(/href="([^"]+)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefsRelMapa.length).toBeGreaterThan(40);
      for (const href of hrefsRelMapa) {
        if (
          href.startsWith("http://") ||
          href.startsWith("https://") ||
          href.startsWith("/") ||
          href.startsWith("#") ||
          href.includes("/#/")
        ) {
          continue;
        }
        const resolved = new URL(href, "https://example.test/mapa-do-site/")
          .pathname;
        const rel = resolved.replace(/^\//, "").replace(/\/$/, "");
        if (!rel) {
          // `../` → raiz do site (index SPA em dist/)
          expect(
            existsSync(join(dirDist, "index.html")) ||
              existsSync(join(dirDist)),
          ).toBe(true);
          continue;
        }
        expect(
          existsSync(join(dirDist, rel, "index.html")) ||
            existsSync(join(dirDist, rel)),
        ).toBe(true);
      }
    }
    // Rodapé de /brasil/ aponta para o mapa do site (já assertado acima)
    expect(existsSync(join(dirDist, "mapa-do-site/index.html"))).toBe(true);

    // ——— Páginas temáticas /brasil/{combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico}/ ———
    const assertPaginaBrasilTematica = (
      slug: string,
      tituloParcial: string,
    ) => {
      const relDir = `brasil/${slug}`;
      const html = readFileSync(join(dirDist, `${relDir}/index.html`), "utf8");
      expect(html).toContain(tituloParcial);
      expect(html).toContain(
        `rel="canonical" href="https://codykoinabox.github.io/quantos-carros/${relDir}/"`,
      );
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toContain(`class="cta" href="../../#/brasil/${slug}"`);
      expect(html).toContain(`href="../../#/brasil/${slug}"`);
      if (slug === "historico") {
        expect(html).toContain("Ver evolução interativa");
      } else {
        expect(html).toContain("Abrir painel interativo");
      }
      expect(html).not.toContain("Painel #/");
      expect(html).not.toMatch(
        /class="cta" href="\.\.\/\.\.\/#\/brasil"(?!\/)/,
      );
      expect(html).toContain("../"); // volta para /brasil/
      expect(html).toContain('href="../"');
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+/);
      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);
      const { ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      // Links cruzados para as outras temáticas nacionais
      for (const outro of PAGINAS_BRASIL_TEMATICAS) {
        if (outro.slug === slug) continue;
        expect(html).toContain(`../${outro.slug}/`);
      }
      // Links internos estáticos (exceto hash SPA) devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../")) rel = rel.slice(6);
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? "brasil" : `brasil/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
      return html;
    };

    const htmlCombustivel = assertPaginaBrasilTematica(
      "combustivel",
      "Quantos carros elétricos, híbridos, flex e a gasolina existem no Brasil",
    );
    expect(htmlCombustivel).toMatch(
      /Álcool \/ Gasolina \(flex\)|Gasolina|Diesel|Elétrico/i,
    );
    expect(htmlCombustivel).toContain("flex");
    expect(htmlCombustivel).toContain("Frota por combustível nos estados");
    expect(htmlCombustivel).toContain("Frota por combustível nas regiões");
    expect(htmlCombustivel).toContain("Rankings relacionados");
    expect(htmlCombustivel).toContain(
      "../../rankings/estados-proporcao-eletricos/",
    );
    expect(htmlCombustivel).toContain(
      "../../rankings/cidades-proporcao-eletricos/",
    );
    expect(htmlCombustivel).toContain(
      "../../rankings/estados-proporcao-diesel/",
    );
    expect(htmlCombustivel).toContain("../../rankings/estados-proporcao-flex/");
    expect(htmlCombustivel).toContain(
      "../../rankings/estados-proporcao-gasolina/",
    );
    expect(htmlCombustivel).toContain(
      "../../rankings/cidades-proporcao-gasolina/",
    );
    expect(htmlCombustivel).toContain("../../rankings/cidades-proporcao-flex/");
    expect(htmlCombustivel).toContain(
      "../../rankings/cidades-proporcao-diesel/",
    );
    expect(htmlCombustivel).toContain(
      "../../rankings/estados-veiculos-eletricos/",
    );
    expect(htmlCombustivel).toContain(
      "../../rankings/cidades-veiculos-eletricos/",
    );
    for (const r of REGIOES) {
      expect(htmlCombustivel).toContain(`../../regiao/${r.slug}/combustivel/`);
    }
    for (const uf of ufsBrasil) {
      expect(htmlCombustivel).toContain(`../../estado/${uf}/combustivel/`);
    }

    // ——— Regressão v19: "Total de veículos" = frota real do recorte (≠ 1º colocado) ———
    const totalBrasilFmt = numeroTotalVeiculos(brasil);
    const totalSpFmt = numeroTotalVeiculos(sp);
    expect(totalBrasilFmt).toMatch(/^\d{1,3}(\.\d{3})+$/);
    expect(totalSpFmt).toMatch(/^\d{1,3}(\.\d{3})+$/);
    expect(totalSpFmt).not.toBe(totalBrasilFmt);

    const assertTotalFrotaNaoEhLider = (
      relDir: string,
      totalEsperado: string,
    ) => {
      const html = readFileSync(join(dirDist, `${relDir}/index.html`), "utf8");
      const total = numeroTotalVeiculos(html);
      expect(total).toBe(totalEsperado);
      expect(temLegendaTotalVeiculos(html)).toBe(true);
      const lider = numeroKpiLider(html);
      expect(lider).not.toBeNull();
      expect(lider).not.toBe(total);
      expect(html).toMatch(/líder n[ao] (Brasil|estado|região)/);
      expect(html).not.toMatch(
        new RegExp(`class="numero-valor">${lider!.replace(/\./g, "\\.")}<`),
      );
      return html;
    };

    assertTotalFrotaNaoEhLider("brasil/combustivel", totalBrasilFmt);
    assertTotalFrotaNaoEhLider("estado/sp/marcas", totalSpFmt);
    assertTotalFrotaNaoEhLider("estado/sp/modelos", totalSpFmt);
    assertTotalFrotaNaoEhLider("estado/sp/combustivel", totalSpFmt);

    const familiasEstadoTematicas = [
      "marcas",
      "modelos",
      "combustivel",
      "cores",
      "ano-fabricacao",
      "tipos-de-veiculos",
    ] as const;
    for (const slug of PAGINAS_BRASIL_TEMATICAS.map((p) => p.slug)) {
      // Histórico usa a série temporal (KPI = último recorte; sem "líder").
      if (slug === "historico") continue;
      assertTotalFrotaNaoEhLider(`brasil/${slug}`, totalBrasilFmt);
    }
    for (const uf of ufsBrasil) {
      const totalUfFmt = numeroTotalVeiculos(
        readFileSync(join(dirDist, `estado/${uf}/index.html`), "utf8"),
      );
      for (const fam of familiasEstadoTematicas) {
        assertTotalFrotaNaoEhLider(`estado/${uf}/${fam}`, totalUfFmt);
      }
    }
    const familiasRegiaoTematicas = [
      "marcas",
      "modelos",
      "combustivel",
      "cores",
      "ano-fabricacao",
      "tipos-de-veiculos",
    ] as const;
    for (const r of REGIOES) {
      const totalRegFmt = numeroTotalVeiculos(
        readFileSync(join(dirDist, `regiao/${r.slug}/index.html`), "utf8"),
      );
      for (const fam of familiasRegiaoTematicas) {
        assertTotalFrotaNaoEhLider(`regiao/${r.slug}/${fam}`, totalRegFmt);
      }
    }

    // ——— CTAs temáticos → sub-rotas SPA (#/brasil|estado|regiao/<tema>) ———
    const assertCtaTematico = (
      relDir: string,
      ctaHash: string,
      painelHubHash?: string,
    ) => {
      const html = readFileSync(join(dirDist, `${relDir}/index.html`), "utf8");
      expect(html).toContain(`class="cta" href="${ctaHash}"`);
      if (painelHubHash) {
        expect(html).toContain(`href="${painelHubHash}"`);
      }
    };
    for (const slug of PAGINAS_BRASIL_TEMATICAS.map((p) => p.slug)) {
      assertCtaTematico(
        `brasil/${slug}`,
        `../../#/brasil/${slug}`,
        `../../#/brasil/${slug}`,
      );
    }
    for (const uf of ufsBrasil) {
      for (const fam of familiasEstadoTematicas) {
        assertCtaTematico(
          `estado/${uf}/${fam}`,
          `../../../#/estado/${uf}/${fam}`,
          `../../../#/estado/${uf}`,
        );
      }
    }
    for (const r of REGIOES) {
      for (const fam of familiasRegiaoTematicas) {
        assertCtaTematico(
          `regiao/${r.slug}/${fam}`,
          `../../../#/regiao/${r.slug}/${fam}`,
          `../../../#/regiao/${r.slug}`,
        );
      }
    }

    // ——— Páginas /estado/<uf>/combustivel/ (27 UFs; d_combustivel) ———
    const nomesUfCombustivel: Record<string, string> = {
      ac: "Acre",
      al: "Alagoas",
      ap: "Amapá",
      am: "Amazonas",
      ba: "Bahia",
      ce: "Ceará",
      df: "Distrito Federal",
      es: "Espírito Santo",
      go: "Goiás",
      ma: "Maranhão",
      mt: "Mato Grosso",
      ms: "Mato Grosso do Sul",
      mg: "Minas Gerais",
      pa: "Pará",
      pb: "Paraíba",
      pr: "Paraná",
      pe: "Pernambuco",
      pi: "Piauí",
      rj: "Rio de Janeiro",
      rn: "Rio Grande do Norte",
      rs: "Rio Grande do Sul",
      ro: "Rondônia",
      rr: "Roraima",
      sc: "Santa Catarina",
      sp: "São Paulo",
      se: "Sergipe",
      to: "Tocantins",
    };
    expect(Object.keys(nomesUfCombustivel)).toHaveLength(27);
    for (const uf of ufsBrasil) {
      const relDir = `estado/${uf}/combustivel`;
      const pathComb = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathComb)).toBe(true);
      const html = readFileSync(pathComb, "utf8");
      const nomeUf = nomesUfCombustivel[uf]!;
      const ufUpper = uf.toUpperCase();
      expect(html).toContain(
        `Quantos carros elétricos, híbridos, flex e a gasolina existem em ${nomeUf} (${ufUpper})`,
      );
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d/); // quantidade + %
      expect(html).toMatch(
        /Álcool \/ Gasolina \(flex\)|Gasolina|Diesel|Elétrico/i,
      );
      expect(html).toContain("../../../brasil/combustivel/");
      expect(html).toContain('href="../"');
      expect(html).toContain(
        `class="cta" href="../../../#/estado/${uf}/combustivel"`,
      );
      expect(html).toContain("Abrir painel interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/estado/${uf}"`);
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", nomeUf, "Combustível"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(`${URL_BASE}/estado/${uf}/`);

      // Hub do estado aponta para esta página
      const hubEstado = readFileSync(
        join(dirDist, `estado/${uf}/index.html`),
        "utf8",
      );
      expect(hubEstado).toContain('href="combustivel/"');

      // Links internos estáticos (exceto hash SPA) devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `estado/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? `estado/${uf}` : `estado/${uf}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    const htmlCores = assertPaginaBrasilTematica(
      "cores",
      "Qual a cor de carro mais comum no Brasil",
    );
    expect(htmlCores).toContain("Branca");
    expect(htmlCores).toContain("Frota por cor nos estados");
    expect(htmlCores).toContain("Frota por cor nas regiões");
    expect(htmlCores).toContain("dados oficiais de cores da SENATRAN");
    expect(htmlCores).not.toContain("planilha oficial");
    // CSS embutido: contraste do CTA no modo escuro (auditoria Playwright v32).
    expect(htmlCores).toContain("--cta-bg:#2563eb");
    expect(htmlCores).toContain("background:var(--cta-bg)");
    for (const r of REGIOES) {
      expect(htmlCores).toContain(`../../regiao/${r.slug}/cores/`);
    }
    for (const uf of ufsBrasil) {
      expect(htmlCores).toContain(`../../estado/${uf}/cores/`);
    }

    // ——— Páginas /estado/<uf>/cores/ (27 UFs; c_cor) ———
    const nomesUfCores: Record<string, string> = {
      ac: "Acre",
      al: "Alagoas",
      ap: "Amapá",
      am: "Amazonas",
      ba: "Bahia",
      ce: "Ceará",
      df: "Distrito Federal",
      es: "Espírito Santo",
      go: "Goiás",
      ma: "Maranhão",
      mt: "Mato Grosso",
      ms: "Mato Grosso do Sul",
      mg: "Minas Gerais",
      pa: "Pará",
      pb: "Paraíba",
      pr: "Paraná",
      pe: "Pernambuco",
      pi: "Piauí",
      rj: "Rio de Janeiro",
      rn: "Rio Grande do Norte",
      rs: "Rio Grande do Sul",
      ro: "Rondônia",
      rr: "Roraima",
      sc: "Santa Catarina",
      sp: "São Paulo",
      se: "Sergipe",
      to: "Tocantins",
    };
    expect(Object.keys(nomesUfCores)).toHaveLength(27);
    for (const uf of ufsBrasil) {
      const relDir = `estado/${uf}/cores`;
      const pathCores = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathCores)).toBe(true);
      const html = readFileSync(pathCores, "utf8");
      const nomeUf = nomesUfCores[uf]!;
      const ufUpper = uf.toUpperCase();
      expect(html).toContain(
        `Qual a cor de carro mais comum em ${nomeUf} (${ufUpper})`,
      );
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d/); // quantidade + %
      expect(html).toMatch(/Branca|Preta|Prata|Vermelha|Cinza/i);
      expect(html).toContain("../../../brasil/cores/");
      expect(html).toContain('href="../"');
      expect(html).toContain(
        `class="cta" href="../../../#/estado/${uf}/cores"`,
      );
      expect(html).toContain("Abrir painel interativo");
      expect(html).toContain("dados oficiais de cores da SENATRAN");
      expect(html).not.toContain("planilha oficial");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/estado/${uf}"`);
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", nomeUf, "Cores"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(`${URL_BASE}/estado/${uf}/`);

      // Hub do estado aponta para esta página
      const hubEstado = readFileSync(
        join(dirDist, `estado/${uf}/index.html`),
        "utf8",
      );
      expect(hubEstado).toContain('href="cores/"');

      // Links internos estáticos (exceto hash SPA) devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `estado/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? `estado/${uf}` : `estado/${uf}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    const htmlAnos = assertPaginaBrasilTematica(
      "ano-fabricacao",
      "Qual a idade da frota de veículos no Brasil (por ano de fabricação)",
    );
    expect(htmlAnos).toMatch(/20\d{2}/);
    expect(htmlAnos).toContain("Frota por ano de fabricação nos estados");
    expect(htmlAnos).toContain("Frota por ano de fabricação nas regiões");
    expect(htmlAnos).toContain(
      "dados oficiais de ano de fabricação da SENATRAN",
    );
    expect(htmlAnos).not.toContain("planilha oficial");
    expect(htmlAnos).toContain("Rankings relacionados");
    expect(htmlAnos).toContain("../../rankings/estados-frota-mais-nova/");
    expect(htmlAnos).toContain("../../rankings/estados-frota-mais-antiga/");
    expect(htmlAnos).toContain("../../rankings/cidades-frota-mais-nova/");
    expect(htmlAnos).toContain("../../rankings/cidades-frota-mais-antiga/");
    for (const r of REGIOES) {
      expect(htmlAnos).toContain(`../../regiao/${r.slug}/ano-fabricacao/`);
    }
    for (const uf of ufsBrasil) {
      expect(htmlAnos).toContain(`../../estado/${uf}/ano-fabricacao/`);
    }

    // ——— Páginas /estado/<uf>/ano-fabricacao/ (27 UFs; f_ano_fab_mod) ———
    const nomesUfAnoFabricacao: Record<string, string> = {
      ac: "Acre",
      al: "Alagoas",
      ap: "Amapá",
      am: "Amazonas",
      ba: "Bahia",
      ce: "Ceará",
      df: "Distrito Federal",
      es: "Espírito Santo",
      go: "Goiás",
      ma: "Maranhão",
      mt: "Mato Grosso",
      ms: "Mato Grosso do Sul",
      mg: "Minas Gerais",
      pa: "Pará",
      pb: "Paraíba",
      pr: "Paraná",
      pe: "Pernambuco",
      pi: "Piauí",
      rj: "Rio de Janeiro",
      rn: "Rio Grande do Norte",
      rs: "Rio Grande do Sul",
      ro: "Rondônia",
      rr: "Roraima",
      sc: "Santa Catarina",
      sp: "São Paulo",
      se: "Sergipe",
      to: "Tocantins",
    };
    expect(Object.keys(nomesUfAnoFabricacao)).toHaveLength(27);
    for (const uf of ufsBrasil) {
      const relDir = `estado/${uf}/ano-fabricacao`;
      const pathAnos = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathAnos)).toBe(true);
      const html = readFileSync(pathAnos, "utf8");
      const nomeUf = nomesUfAnoFabricacao[uf]!;
      const ufUpper = uf.toUpperCase();
      expect(html).toContain(
        `Qual a idade da frota de veículos em ${nomeUf} (${ufUpper})`,
      );
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d/); // quantidade + %
      expect(html).toMatch(/20\d{2}/);
      expect(html).toContain("../../../brasil/ano-fabricacao/");
      expect(html).toContain('href="../"');
      expect(html).toContain(
        `class="cta" href="../../../#/estado/${uf}/ano-fabricacao"`,
      );
      expect(html).toContain("Abrir painel interativo");
      expect(html).toContain("dados oficiais de ano de fabricação da SENATRAN");
      expect(html).not.toContain("planilha oficial");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/estado/${uf}"`);
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", nomeUf, "Ano de fabricação"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(`${URL_BASE}/estado/${uf}/`);

      // Hub do estado aponta para esta página
      const hubEstado = readFileSync(
        join(dirDist, `estado/${uf}/index.html`),
        "utf8",
      );
      expect(hubEstado).toContain('href="ano-fabricacao/"');

      // Links internos estáticos (exceto hash SPA) devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `estado/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? `estado/${uf}` : `estado/${uf}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    const htmlTipos = assertPaginaBrasilTematica(
      "tipos-de-veiculos",
      "Frota do Brasil por tipo de veículo (automóveis, motos, caminhões e mais)",
    );
    expect(htmlTipos).toContain("Automóvel");
    expect(htmlTipos).toContain("Motocicleta");
    expect(htmlTipos).toContain("Caminhão");
    expect(htmlTipos).toContain("Frota por tipo de veículo nos estados");
    expect(htmlTipos).toContain("Frota por tipo de veículo nas regiões");
    for (const r of REGIOES) {
      expect(htmlTipos).toContain(`../../regiao/${r.slug}/tipos-de-veiculos/`);
    }
    for (const uf of ufsBrasil) {
      expect(htmlTipos).toContain(`../../estado/${uf}/tipos-de-veiculos/`);
    }

    // ——— /brasil/historico/ (série oficial SENATRAN; CTA → #/brasil/historico) ———
    const historicoNacional = JSON.parse(
      readFileSync(
        join(process.cwd(), "public/data/historico/nacional.json"),
        "utf8",
      ),
    ) as { meses: string[]; series: { BR: { TOTAL: number[] } } };
    const mesesHist = historicoNacional.meses;
    const serieBr = historicoNacional.series.BR.TOTAL;
    const marcosEsp = marcosHistorico(mesesHist, serieBr);
    expect(marcosEsp.length).toBeGreaterThanOrEqual(2);
    const varEsp = variacaoHistorico(
      marcosEsp[0]!.total,
      marcosEsp[marcosEsp.length - 1]!.total,
    );
    expect(varEsp).not.toBeNull();
    const htmlHistorico = assertPaginaBrasilTematica(
      "historico",
      "Evolução da frota de veículos no Brasil",
    );
    expect(htmlHistorico).toMatch(/hist[oó]rico de carros no Brasil/i);
    expect(htmlHistorico).toMatch(/crescimento da frota/i);
    expect(htmlHistorico).toContain(
      'class="cta" href="../../#/brasil/historico"',
    );
    expect(htmlHistorico).toContain("Ver evolução interativa");
    expect(htmlHistorico).not.toContain("Painel #/");
    expect(htmlHistorico).not.toContain("public/data/");
    expect(htmlHistorico).not.toContain(".json");
    expect(htmlHistorico).toContain(formatarNumero(marcosEsp[0]!.total));
    expect(htmlHistorico).toContain(
      formatarNumero(marcosEsp[marcosEsp.length - 1]!.total),
    );
    expect(htmlHistorico).toContain(formatarNumero(Math.abs(varEsp!.absoluta)));
    expect(htmlHistorico).toContain(marcosEsp[0]!.rotulo);
    expect(htmlHistorico).toContain(marcosEsp[marcosEsp.length - 1]!.rotulo);
    expect(htmlHistorico).toContain(
      "Evolução anual da frota (marcos oficiais SENATRAN)",
    );
    expect(htmlHistorico).toContain("Histórico da frota nas regiões");
    for (const r of REGIOES) {
      expect(htmlHistorico).toContain(`../../regiao/${r.slug}/historico/`);
    }
    expect(htmlHistorico).not.toMatch(/\bNaN\b/);
    expect(htmlHistorico).not.toContain("undefined");
    // Hub /brasil/ e sitemap já cobertos acima; reforço local do path gerado
    expect(existsSync(join(dirDist, "brasil/historico/index.html"))).toBe(true);
    expect(readFileSync(join(dirDist, "sitemap.xml"), "utf8")).toContain(
      `${URL_BASE}/brasil/historico/`,
    );

    /** Hrefs de todos os `nav.links` (seções + rodapé), na ordem. */
    const hrefsNavsPagina = (html: string): string[][] =>
      [
        ...html.matchAll(
          /<nav class="links" aria-label="Links relacionados">([\s\S]*?)<\/nav>/g,
        ),
      ].map((m) => [...m[1]!.matchAll(/href="([^"]+)"/g)].map((h) => h[1]!));

    /**
     * Auditoria v22: nenhum href se repete entre blocos de navegação e o
     * rodapé (nem dentro do mesmo nav). Destinos permanecem acessíveis 1×.
     */
    const assertNavsSemHrefDuplicado = (relDir: string, html: string) => {
      const navs = hrefsNavsPagina(html);
      expect(navs.length, `${relDir} deve ter ao menos um nav`).toBeGreaterThan(
        0,
      );
      const vistos = new Set<string>();
      for (let i = 0; i < navs.length; i++) {
        const hrefs = navs[i]!;
        expect(
          new Set(hrefs).size,
          `${relDir} nav[${i}] com href interno duplicado`,
        ).toBe(hrefs.length);
        for (const href of hrefs) {
          expect(
            vistos.has(href),
            `${relDir}: href ${href} repetido entre navs/rodapé`,
          ).toBe(false);
          vistos.add(href);
        }
      }
      const rotuloEvolucao = [
        ...html.matchAll(/>Ver evolução interativa<\/a>/g),
      ];
      expect(
        rotuloEvolucao.length,
        `${relDir}: "Ver evolução interativa" no máx. 1×`,
      ).toBeLessThanOrEqual(1);
      expect(html).not.toContain("Painel #/");
      expect(html).not.toContain("public/data/");
      expect(html).not.toContain(".json");
    };

    // ——— Auditoria v21: rodapé /brasil/* sem repetir "Outras distribuições nacionais" ———
    for (const slug of PAGINAS_BRASIL_TEMATICAS.map((p) => p.slug)) {
      const htmlBr = readFileSync(
        join(dirDist, `brasil/${slug}/index.html`),
        "utf8",
      );
      const idxOutras = htmlBr.indexOf("Outras distribuições nacionais");
      expect(idxOutras).toBeGreaterThanOrEqual(0);
      const aposOutras = htmlBr.slice(idxOutras);
      const navs = [
        ...aposOutras.matchAll(
          /<nav class="links" aria-label="Links relacionados">([\s\S]*?)<\/nav>/g,
        ),
      ];
      expect(navs.length).toBeGreaterThanOrEqual(2);
      const secaoOutras = navs[0]![1]!;
      const rodape = navs[navs.length - 1]![1]!;
      const hrefsSecao = [...secaoOutras.matchAll(/href="([^"]+)"/g)].map(
        (m) => m[1]!,
      );
      const hrefsRodape = [...rodape.matchAll(/href="([^"]+)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefsSecao) {
        expect(
          hrefsRodape,
          `rodapé de /brasil/${slug}/ não deve repetir ${href}`,
        ).not.toContain(href);
      }
      expect(rodape).not.toContain("Painel #/");
      expect(htmlBr).not.toContain(".json");
    }

    // ——— Auditoria v22: famílias com links duplicados entre seções e rodapé ———
    {
      const brasilHub = readFileSync(
        join(dirDist, "brasil/index.html"),
        "utf8",
      );
      assertNavsSemHrefDuplicado("brasil", brasilHub);
      // Destinos importantes seguem acessíveis 1× (temáticos + exclusivos × motos)
      expect(brasilHub).toContain('href="combustivel/"');
      expect(brasilHub).toContain('href="../exclusivos/carros/"');
      expect(brasilHub).toContain('href="../exclusivos/motos/"');
      expect(brasilHub).toContain('href="../mapa-do-site/"');
      expect([
        ...brasilHub.matchAll(/href="\.\.\/mapa-do-site\/"/g),
      ]).toHaveLength(1);
      assertNavsSemHrefDuplicado("mapa-do-site", hubMapaDoSite);
      expect(hubMapaDoSite).toContain('href="../marcas/"');
      expect(hubMapaDoSite).toContain('href="../modelos/"');
      expect(hubMapaDoSite).toContain('href="../pesquisa/"');
      // /pesquisa/: sem duplicação entre blocos de navegação e rodapé
      assertNavsSemHrefDuplicado("pesquisa", hubPesquisa);
      expect(hubPesquisa).toContain('href="../marcas/"');
      expect(hubPesquisa).toContain('href="../modelos/"');
      expect(hubPesquisa).toContain('href="../brasil/historico/"');
      expect(hubPesquisa).toContain('href="../estado/sp/historico/"');
      expect(hubPesquisa).toContain('href="../mapa-do-site/"');
      expect(hubPesquisa).toContain('href="../exclusivos/carros/"');
      expect(hubPesquisa).toContain('href="../exclusivos/motos/"');
      expect([...hubPesquisa.matchAll(/href="\.\.\/marcas\/"/g)]).toHaveLength(
        1,
      );
      expect([...hubPesquisa.matchAll(/href="\.\.\/modelos\/"/g)]).toHaveLength(
        1,
      );

      for (const slug of PAGINAS_BRASIL_TEMATICAS.map((p) => p.slug)) {
        const htmlBr = readFileSync(
          join(dirDist, `brasil/${slug}/index.html`),
          "utf8",
        );
        assertNavsSemHrefDuplicado(`brasil/${slug}`, htmlBr);
        for (const r of REGIOES) {
          expect(htmlBr).toContain(`../../regiao/${r.slug}/${slug}/`);
        }
      }

      for (const uf of ufsBrasil) {
        const htmlUfHist = readFileSync(
          join(dirDist, `estado/${uf}/historico/index.html`),
          "utf8",
        );
        assertNavsSemHrefDuplicado(`estado/${uf}/historico`, htmlUfHist);
        expect(htmlUfHist).toContain("Ver evolução interativa");
      }
      for (const r of REGIOES) {
        const htmlRegHist = readFileSync(
          join(dirDist, `regiao/${r.slug}/historico/index.html`),
          "utf8",
        );
        assertNavsSemHrefDuplicado(`regiao/${r.slug}/historico`, htmlRegHist);
        expect(htmlRegHist).toContain("Ver evolução interativa");
      }

      for (const r of REGIOES) {
        const htmlReg = readFileSync(
          join(dirDist, `regiao/${r.slug}/index.html`),
          "utf8",
        );
        assertNavsSemHrefDuplicado(`regiao/${r.slug}`, htmlReg);
        expect(htmlReg).toContain(`../../exclusivos/carros/regiao/${r.slug}/`);
        expect(htmlReg).toContain(`../../exclusivos/motos/regiao/${r.slug}/`);

        const htmlRegMarcas = readFileSync(
          join(dirDist, `regiao/${r.slug}/marcas/index.html`),
          "utf8",
        );
        assertNavsSemHrefDuplicado(`regiao/${r.slug}/marcas`, htmlRegMarcas);
        expect(htmlRegMarcas).toContain(
          `../../../exclusivos/carros/regiao/${r.slug}/`,
        );
        expect(htmlRegMarcas).toContain(
          `../../../exclusivos/motos/regiao/${r.slug}/`,
        );
      }

      for (const uf of ufsBrasil) {
        const htmlUfMarcas = readFileSync(
          join(dirDist, `estado/${uf}/marcas/index.html`),
          "utf8",
        );
        assertNavsSemHrefDuplicado(`estado/${uf}/marcas`, htmlUfMarcas);
        expect(htmlUfMarcas).toContain(`../../../exclusivos/carros/${uf}/`);
        expect(htmlUfMarcas).toContain(`../../../exclusivos/motos/${uf}/`);
      }

      for (const sub of [
        "cidades-mais-carros",
        "cidades-maior-frota",
        "cidades-carros-exclusivos",
        "cidades-motos-exclusivas",
        "cidades-menos-carros",
        "carros-por-habitante",
        "estados-mais-carros",
        "estados-maior-frota",
        "estados-carros-exclusivos",
        "estados-menos-carros",
        "estados-carros-por-habitante",
        "estados-proporcao-carros",
        "cidades-proporcao-carros",
        "estados-veiculos-por-habitante",
        "cidades-veiculos-por-habitante",
        "cidades-mais-motos",
        "motos-por-habitante",
        "estados-mais-motos",
        "estados-motos-exclusivas",
        "estados-motos-por-habitante",
        "estados-proporcao-motos",
        "cidades-proporcao-motos",
        "cidades-mais-caminhoes",
        "estados-mais-caminhoes",
        "estados-proporcao-caminhoes",
        "cidades-proporcao-caminhoes",
        "cidades-mais-caminhonetes",
        "estados-mais-caminhonetes",
        "estados-proporcao-caminhonetes",
        "cidades-proporcao-caminhonetes",
        "cidades-mais-onibus",
        "estados-mais-onibus",
        "estados-proporcao-onibus",
        "cidades-proporcao-onibus",
        "cidades-veiculos-eletricos",
        "estados-veiculos-eletricos",
        "estados-proporcao-eletricos",
        "cidades-proporcao-eletricos",
        "estados-proporcao-diesel",
        "estados-proporcao-flex",
        "estados-proporcao-gasolina",
        "cidades-proporcao-gasolina",
        "cidades-proporcao-flex",
        "cidades-proporcao-diesel",
        "cidades-crescimento-frota",
        "estados-crescimento-frota",
        "estados-frota-mais-nova",
        "estados-frota-mais-antiga",
        "cidades-frota-mais-nova",
        "cidades-frota-mais-antiga",
        "marcas-mais-registradas",
        "marcas-carros-exclusivos",
        "marcas-motos-exclusivas",
        "modelos-mais-registrados",
        "modelos-carros-exclusivos",
        "modelos-motos-exclusivas",
      ] as const) {
        const htmlRank = readFileSync(
          join(dirDist, `rankings/${sub}/index.html`),
          "utf8",
        );
        assertNavsSemHrefDuplicado(`rankings/${sub}`, htmlRank);
        expect(htmlRank).toContain('href="../"');
        expect(htmlRank).toContain('href="../../brasil/"');
        expect(htmlRank).toContain("Hub de rankings");
        expect(htmlRank).toContain('href="../../exclusivos/carros/"');
        expect(htmlRank).toContain('href="../../exclusivos/motos/"');
      }
    }

    // ——— Auditoria: rodapé estado/região sem repetir "Outras distribuições" ———
    const temasTerritorio = [
      "combustivel",
      "cores",
      "ano-fabricacao",
      "tipos-de-veiculos",
      "historico",
      "marcas",
      "modelos",
    ] as const;
    const assertRodapeSemDuplicarOutras = (
      relDir: string,
      tituloOutras: string,
    ) => {
      const html = readFileSync(join(dirDist, `${relDir}/index.html`), "utf8");
      const idxOutras = html.indexOf(tituloOutras);
      expect(
        idxOutras,
        `${relDir} deve ter ${tituloOutras}`,
      ).toBeGreaterThanOrEqual(0);
      const aposOutras = html.slice(idxOutras);
      const navs = [
        ...aposOutras.matchAll(
          /<nav class="links" aria-label="Links relacionados">([\s\S]*?)<\/nav>/g,
        ),
      ];
      expect(navs.length).toBeGreaterThanOrEqual(2);
      const secaoOutras = navs[0]![1]!;
      const rodape = navs[navs.length - 1]![1]!;
      const hrefsSecao = [...secaoOutras.matchAll(/href="([^"]+)"/g)].map(
        (m) => m[1]!,
      );
      const hrefsRodape = [...rodape.matchAll(/href="([^"]+)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefsSecao) {
        expect(
          hrefsRodape,
          `rodapé de /${relDir}/ não deve repetir ${href}`,
        ).not.toContain(href);
      }
      expect(html).not.toContain("Painel #/");
      expect(html).not.toContain("public/data/");
      expect(html).not.toContain(".json");
    };
    for (const tema of temasTerritorio) {
      assertRodapeSemDuplicarOutras(
        `estado/sp/${tema}`,
        "Outras distribuições no estado",
      );
      assertRodapeSemDuplicarOutras(
        `regiao/sudeste/${tema}`,
        "Outras distribuições na região",
      );
      const htmlEstado = readFileSync(
        join(dirDist, `estado/sp/${tema}/index.html`),
        "utf8",
      );
      const htmlRegiao = readFileSync(
        join(dirDist, `regiao/sudeste/${tema}/index.html`),
        "utf8",
      );
      if (tema === "historico") {
        expect(htmlEstado).toContain("../combustivel/");
        expect(htmlRegiao).toContain("../combustivel/");
        expect(htmlEstado).toContain("../../../brasil/historico/");
        expect(htmlRegiao).toContain("../../../brasil/historico/");
      } else {
        expect(htmlEstado).toContain("../historico/");
        expect(htmlRegiao).toContain("../historico/");
      }
    }

    // ——— Páginas /estado/<uf>/historico/ (27 UFs; série oficial SENATRAN) ———
    const nomesUfHistorico: Record<string, string> = {
      ac: "Acre",
      al: "Alagoas",
      ap: "Amapá",
      am: "Amazonas",
      ba: "Bahia",
      ce: "Ceará",
      df: "Distrito Federal",
      es: "Espírito Santo",
      go: "Goiás",
      ma: "Maranhão",
      mt: "Mato Grosso",
      ms: "Mato Grosso do Sul",
      mg: "Minas Gerais",
      pa: "Pará",
      pb: "Paraíba",
      pr: "Paraná",
      pe: "Pernambuco",
      pi: "Piauí",
      rj: "Rio de Janeiro",
      rn: "Rio Grande do Norte",
      rs: "Rio Grande do Sul",
      ro: "Rondônia",
      rr: "Roraima",
      sc: "Santa Catarina",
      sp: "São Paulo",
      se: "Sergipe",
      to: "Tocantins",
    };
    expect(Object.keys(nomesUfHistorico)).toHaveLength(27);
    const historicoNacUfs = historicoNacional as {
      meses: string[];
      series: Record<string, { TOTAL: number[] }>;
    };
    const sitemapHistorico = readFileSync(join(dirDist, "sitemap.xml"), "utf8");
    for (const uf of ufsBrasil) {
      const relDir = `estado/${uf}/historico`;
      const pathHist = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathHist)).toBe(true);
      const html = readFileSync(pathHist, "utf8");
      const nomeUf = nomesUfHistorico[uf]!;
      const ufUpper = uf.toUpperCase();
      const locativo = locativoEstado(nomeUf, ufUpper);
      const serieUf = historicoNacUfs.series[ufUpper]!.TOTAL;
      const marcosUf = marcosHistorico(historicoNacUfs.meses, serieUf);
      expect(marcosUf.length).toBeGreaterThanOrEqual(2);
      const varUf = variacaoHistorico(
        marcosUf[0]!.total,
        marcosUf[marcosUf.length - 1]!.total,
      );
      expect(varUf).not.toBeNull();

      expect(html).toContain(`Evolução da frota de veículos ${locativo}`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toMatch(
        new RegExp(`hist[oó]rico de carros ${locativo}`, "i"),
      );
      expect(html).toMatch(/crescimento da frota/i);
      expect(html).toContain(
        `class="cta" href="../../../#/estado/${uf}/historico"`,
      );
      expect(html).toContain("Ver evolução interativa");
      expect(html).not.toContain("Painel #/");
      expect(html).not.toContain("public/data/");
      expect(html).not.toContain(".json");
      expect(html).toContain(formatarNumero(marcosUf[0]!.total));
      expect(html).toContain(
        formatarNumero(marcosUf[marcosUf.length - 1]!.total),
      );
      expect(html).toContain(formatarNumero(Math.abs(varUf!.absoluta)));
      expect(html).toContain(marcosUf[0]!.rotulo);
      expect(html).toContain(marcosUf[marcosUf.length - 1]!.rotulo);
      expect(html).toContain(
        "Evolução anual da frota (marcos oficiais SENATRAN)",
      );
      expect(html).toContain("../../../brasil/historico/");
      expect(html).toContain('href="../"');
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      const mLdHist = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLdHist).not.toBeNull();
      const ldHist = JSON.parse(mLdHist![1]!);
      expect(
        ldHist["@graph"].some(
          (n: { "@type": string }) => n["@type"] === "Dataset",
        ),
      ).toBe(true);
      expect(
        ldHist["@graph"].some(
          (n: { "@type": string }) => n["@type"] === "FAQPage",
        ),
      ).toBe(true);

      const { ld: ldBcHist, ultimo: ultimoBcHist } = lerBreadcrumbList(html);
      expect(ultimoBcHist.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(
        ldBcHist.itemListElement.map((c: { name: string }) => c.name),
      ).toEqual(["Início", "Brasil", nomeUf, "Histórico"]);
      expect(ldBcHist.itemListElement[2]!.item).toBe(
        `${URL_BASE}/estado/${uf}/`,
      );

      const hubEstadoHist = readFileSync(
        join(dirDist, `estado/${uf}/index.html`),
        "utf8",
      );
      expect(hubEstadoHist).toContain('href="historico/"');
      expect(hubEstadoHist).toContain(">Evolução histórica da frota</a>");

      expect(sitemapHistorico).toContain(`${URL_BASE}/${relDir}/`);

      // Arquivo de deltas municipais da UF existe (fonte municipal da série)
      expect(
        existsSync(
          join(process.cwd(), `public/data/historico/uf/${ufUpper}.json`),
        ),
      ).toBe(true);

      const hrefsHist = [
        ...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
      ].map((m) => m[1]!);
      for (const href of hrefsHist) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `estado/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? `estado/${uf}` : `estado/${uf}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /regiao/<slug>/historico/ (5 regiões; soma das UFs) ———
    {
      const historicoNacReg = historicoNacional as {
        meses: string[];
        series: Record<string, { TOTAL: number[] }>;
      };
      const sitemapRegHist = readFileSync(join(dirDist, "sitemap.xml"), "utf8");
      for (const regiao of REGIOES) {
        const relDir = `regiao/${regiao.slug}/historico`;
        const pathHist = join(dirDist, `${relDir}/index.html`);
        expect(existsSync(pathHist)).toBe(true);
        const html = readFileSync(pathHist, "utf8");
        const serieReg = somarSeriesHistoricoUfs(
          historicoNacReg.series,
          [...regiao.ufs],
          historicoNacReg.meses.length,
        );
        // Confere com a série pré-agregada oficial da região (quando existir)
        const serieOficial = historicoNacReg.series[regiao.slug]?.TOTAL;
        if (Array.isArray(serieOficial)) {
          expect(serieReg).toEqual(serieOficial);
        }
        const marcosReg = marcosHistorico(historicoNacReg.meses, serieReg);
        expect(marcosReg.length).toBeGreaterThanOrEqual(2);
        const varReg = variacaoHistorico(
          marcosReg[0]!.total,
          marcosReg[marcosReg.length - 1]!.total,
        );
        expect(varReg).not.toBeNull();

        expect(html).toContain(
          `Evolução da frota de veículos no ${regiao.nome}`,
        );
        expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
        expect(html).toContain('rel="icon" type="image/svg+xml"');
        expect(html).toContain('property="og:title"');
        expect(html).toContain('name="description"');
        expect(html).toMatch(
          new RegExp(`hist[oó]rico de carros no ${regiao.nome}`, "i"),
        );
        expect(html).toMatch(
          new RegExp(`crescimento da frota no ${regiao.nome}`, "i"),
        );
        expect(html).toMatch(
          new RegExp(`evolução da frota.*${regiao.nome}`, "i"),
        );
        expect(html).toContain(
          `class="cta" href="../../../#/regiao/${regiao.slug}/historico"`,
        );
        expect(html).toContain("Ver evolução interativa");
        expect(html).not.toContain("Painel #/");
        expect(html).not.toContain("public/data/");
        expect(html).not.toContain(".json");
        expect(html).toContain(formatarNumero(marcosReg[0]!.total));
        expect(html).toContain(
          formatarNumero(marcosReg[marcosReg.length - 1]!.total),
        );
        expect(html).toContain(formatarNumero(Math.abs(varReg!.absoluta)));
        expect(html).toContain(marcosReg[0]!.rotulo);
        expect(html).toContain(marcosReg[marcosReg.length - 1]!.rotulo);
        expect(html).toContain(
          "Evolução anual da frota (marcos oficiais SENATRAN)",
        );
        expect(html).toContain("../../../brasil/historico/");
        expect(html).toContain('href="../"');
        for (const ufUpper of regiao.ufs) {
          expect(html).toContain(
            `../../../estado/${ufUpper.toLowerCase()}/historico/`,
          );
          expect(
            existsSync(
              join(process.cwd(), `public/data/historico/uf/${ufUpper}.json`),
            ),
          ).toBe(true);
        }
        expect(html).not.toMatch(/\bNaN\b/);
        expect(html).not.toContain("undefined");

        const mLdRegHist = html.match(
          /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
        );
        expect(mLdRegHist).not.toBeNull();
        const ldRegHist = JSON.parse(mLdRegHist![1]!);
        expect(
          ldRegHist["@graph"].some(
            (n: { "@type": string }) => n["@type"] === "Dataset",
          ),
        ).toBe(true);
        expect(
          ldRegHist["@graph"].some(
            (n: { "@type": string }) => n["@type"] === "FAQPage",
          ),
        ).toBe(true);

        const { ld: ldBcRegHist, ultimo: ultimoBcRegHist } =
          lerBreadcrumbList(html);
        expect(ultimoBcRegHist.item).toBe(`${URL_BASE}/${relDir}/`);
        expect(
          ldBcRegHist.itemListElement.map((c: { name: string }) => c.name),
        ).toEqual(["Início", "Brasil", regiao.nome, "Histórico"]);
        expect(ldBcRegHist.itemListElement[2]!.item).toBe(
          `${URL_BASE}/regiao/${regiao.slug}/`,
        );

        const hubRegHist = readFileSync(
          join(dirDist, `regiao/${regiao.slug}/index.html`),
          "utf8",
        );
        expect(hubRegHist).toContain('href="historico/"');
        expect(hubRegHist).toContain(">Evolução histórica da frota</a>");

        expect(sitemapRegHist).toContain(`${URL_BASE}/${relDir}/`);

        const hrefsRegHist = [
          ...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g),
        ].map((m) => m[1]!);
        for (const href of hrefsRegHist) {
          if (href.includes("/#/")) continue;
          let rel = href;
          if (rel.startsWith("../../../")) rel = rel.slice(9);
          else if (rel.startsWith("../../")) rel = `regiao/${rel.slice(6)}`;
          else if (rel.startsWith("../")) {
            rel =
              rel === "../"
                ? `regiao/${regiao.slug}`
                : `regiao/${regiao.slug}/${rel.slice(3)}`;
          }
          rel = rel.replace(/\/$/, "");
          if (!rel) continue;
          expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
        }
      }
    }

    // ——— Páginas /estado/<uf>/tipos-de-veiculos/ (27 UFs; frota por tipo) ———
    const nomesUfTipos: Record<string, string> = {
      ac: "Acre",
      al: "Alagoas",
      ap: "Amapá",
      am: "Amazonas",
      ba: "Bahia",
      ce: "Ceará",
      df: "Distrito Federal",
      es: "Espírito Santo",
      go: "Goiás",
      ma: "Maranhão",
      mt: "Mato Grosso",
      ms: "Mato Grosso do Sul",
      mg: "Minas Gerais",
      pa: "Pará",
      pb: "Paraíba",
      pr: "Paraná",
      pe: "Pernambuco",
      pi: "Piauí",
      rj: "Rio de Janeiro",
      rn: "Rio Grande do Norte",
      rs: "Rio Grande do Sul",
      ro: "Rondônia",
      rr: "Roraima",
      sc: "Santa Catarina",
      sp: "São Paulo",
      se: "Sergipe",
      to: "Tocantins",
    };
    expect(Object.keys(nomesUfTipos)).toHaveLength(27);
    for (const uf of ufsBrasil) {
      const relDir = `estado/${uf}/tipos-de-veiculos`;
      const pathTipos = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathTipos)).toBe(true);
      const html = readFileSync(pathTipos, "utf8");
      const nomeUf = nomesUfTipos[uf]!;
      const ufUpper = uf.toUpperCase();
      expect(html).toContain(
        `Quantos carros, motos e caminhões existem em ${nomeUf} (${ufUpper})`,
      );
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d/); // quantidade + %
      expect(html).toContain("Automóvel");
      expect(html).toContain("Motocicleta");
      expect(html).toContain("Caminhão");
      expect(html).toContain("../../../brasil/tipos-de-veiculos/");
      expect(html).toContain('href="../"');
      expect(html).toContain(
        `class="cta" href="../../../#/estado/${uf}/tipos-de-veiculos"`,
      );
      expect(html).toContain("Abrir painel interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/estado/${uf}"`);
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", nomeUf, "Tipos de veículos"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(`${URL_BASE}/estado/${uf}/`);

      // Hub do estado aponta para esta página
      const hubEstado = readFileSync(
        join(dirDist, `estado/${uf}/index.html`),
        "utf8",
      );
      expect(hubEstado).toContain('href="tipos-de-veiculos/"');

      // Links internos estáticos (exceto hash SPA) devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `estado/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? `estado/${uf}` : `estado/${uf}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /estado/<uf>/marcas/ (27 UFs; mm/uf + indice.json) ———
    const nomesUfMarcas: Record<string, string> = {
      ac: "Acre",
      al: "Alagoas",
      ap: "Amapá",
      am: "Amazonas",
      ba: "Bahia",
      ce: "Ceará",
      df: "Distrito Federal",
      es: "Espírito Santo",
      go: "Goiás",
      ma: "Maranhão",
      mt: "Mato Grosso",
      ms: "Mato Grosso do Sul",
      mg: "Minas Gerais",
      pa: "Pará",
      pb: "Paraíba",
      pr: "Paraná",
      pe: "Pernambuco",
      pi: "Piauí",
      rj: "Rio de Janeiro",
      rn: "Rio Grande do Norte",
      rs: "Rio Grande do Sul",
      ro: "Rondônia",
      rr: "Roraima",
      sc: "Santa Catarina",
      sp: "São Paulo",
      se: "Sergipe",
      to: "Tocantins",
    };
    expect(Object.keys(nomesUfMarcas)).toHaveLength(27);
    for (const uf of ufsBrasil) {
      const relDir = `estado/${uf}/marcas`;
      const pathMarcas = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathMarcas)).toBe(true);
      const html = readFileSync(pathMarcas, "utf8");
      const nomeUf = nomesUfMarcas[uf]!;
      const ufUpper = uf.toUpperCase();
      expect(html).toContain(
        `Marcas de carros e veículos mais registradas em ${nomeUf} (${ufUpper})`,
      );
      expect(html).toContain(
        `Quais marcas têm mais carros no ${nomeUf} (${ufUpper})?`,
      );
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d/); // quantidade + %
      expect(html).toContain("../../../marcas/");
      expect(html).toContain("../../../rankings/marcas-mais-registradas/");
      expect(html).toContain('href="../"');
      expect(html).toContain(
        `class="cta" href="../../../#/estado/${uf}/marcas"`,
      );
      expect(html).toContain("Abrir painel interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/estado/${uf}"`);
      expect(html).not.toContain(`#/ranking/${uf}?tipo=marcas`);
      expect(html).toContain(`../../../exclusivos/carros/${uf}/`);
      expect(html).toContain(`../../../exclusivos/motos/${uf}/`);
      expect(html).toContain(">Carros exclusivos</a>");
      expect(html).toContain(">Motos exclusivas</a>");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      // Carros exclusivos ≠ Motos exclusivas quando ambas existem
      const idxCarros = html.indexOf("<h2>Carros exclusivos</h2>");
      const idxMotos = html.indexOf("<h2>Motos exclusivas</h2>");
      if (idxCarros >= 0 && idxMotos >= 0) {
        expect(idxCarros).not.toBe(idxMotos);
      }

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", nomeUf, "Marcas"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(`${URL_BASE}/estado/${uf}/`);

      // Hub do estado aponta para esta página
      const hubEstado = readFileSync(
        join(dirDist, `estado/${uf}/index.html`),
        "utf8",
      );
      expect(hubEstado).toContain('href="marcas/"');
      expect(hubEstado).toContain('href="modelos/"');

      // Links internos estáticos (exceto hash SPA) devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `estado/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? `estado/${uf}` : `estado/${uf}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /regiao/<slug>/marcas/ (5 regiões; mm/uf agregados) ———
    expect(REGIOES).toHaveLength(5);
    for (const regiao of REGIOES) {
      const relDir = `regiao/${regiao.slug}/marcas`;
      const pathMarcas = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathMarcas)).toBe(true);
      const html = readFileSync(pathMarcas, "utf8");
      expect(html).toContain(
        `Marcas de carros e veículos mais registradas no ${regiao.nome}`,
      );
      expect(html).toContain(`Quais marcas têm mais carros no ${regiao.nome}?`);
      expect(html).toContain(`Quais estados formam a região ${regiao.nome}?`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d|< 0,01%/);
      expect(html).toContain("../../../marcas/");
      expect(html).toContain("../../../rankings/marcas-mais-registradas/");
      expect(html).toContain('href="../"');
      expect(html).toContain(
        `class="cta" href="../../../#/regiao/${regiao.slug}/marcas"`,
      );
      expect(html).toContain("Explorar no mapa interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/regiao/${regiao.slug}"`);
      expect(html).toContain(
        `../../../exclusivos/carros/regiao/${regiao.slug}/`,
      );
      expect(html).toContain(
        `../../../exclusivos/motos/regiao/${regiao.slug}/`,
      );
      expect(html).toContain(">Carros exclusivos</a>");
      expect(html).toContain(">Motos exclusivas</a>");
      expect(html).toContain("líder na região");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toContain("sem-modelo-informado");
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      for (const ufUpper of regiao.ufs) {
        const uf = ufUpper.toLowerCase();
        expect(html).toContain(`../../../estado/${uf}/marcas/`);
      }

      const idxCarros = html.indexOf("<h2>Carros exclusivos</h2>");
      const idxMotos = html.indexOf("<h2>Motos exclusivas</h2>");
      if (idxCarros >= 0 && idxMotos >= 0) {
        expect(idxCarros).not.toBe(idxMotos);
      }

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", regiao.nome, "Marcas mais registradas"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(
        `${URL_BASE}/regiao/${regiao.slug}/`,
      );

      const hubRegiao = readFileSync(
        join(dirDist, `regiao/${regiao.slug}/index.html`),
        "utf8",
      );
      expect(hubRegiao).toContain('href="marcas/"');
      expect(hubRegiao).toContain('href="modelos/"');
      expect(hubRegiao).toContain('href="combustivel/"');
      expect(hubRegiao).toContain('href="cores/"');
      expect(html).toContain('href="../modelos/"');

      const totalHub = numeroTotalVeiculos(hubRegiao);
      expect(numeroTotalVeiculos(html)).toBe(totalHub);
      const lider = numeroKpiLider(html);
      expect(lider).not.toBeNull();
      expect(lider).not.toBe(totalHub);

      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `regiao/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel =
            rel === "../"
              ? `regiao/${regiao.slug}`
              : `regiao/${regiao.slug}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /regiao/<slug>/modelos/ (5 regiões; mm/uf agregados) ———
    for (const regiao of REGIOES) {
      const relDir = `regiao/${regiao.slug}/modelos`;
      const pathModelos = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathModelos)).toBe(true);
      const html = readFileSync(pathModelos, "utf8");
      expect(html).toContain(
        `Modelos de carros e veículos mais registrados no ${regiao.nome}`,
      );
      expect(html).toContain(`Quais os carros mais comuns no ${regiao.nome}?`);
      expect(html).toContain(
        `Quais os modelos mais registrados no ${regiao.nome}?`,
      );
      expect(html).toContain(`Quais estados formam a região ${regiao.nome}?`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d|< 0,01%/);
      expect(html).toContain("../../../modelos/");
      expect(html).toContain('href="../"');
      expect(html).toContain('href="../marcas/"');
      expect(html).toContain(
        `class="cta" href="../../../#/regiao/${regiao.slug}/modelos"`,
      );
      expect(html).toContain("Explorar no mapa interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/regiao/${regiao.slug}"`);
      expect(html).toContain(
        `../../../exclusivos/carros/regiao/${regiao.slug}/`,
      );
      expect(html).toContain(
        `../../../exclusivos/motos/regiao/${regiao.slug}/`,
      );
      expect(html).toContain("líder na região");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toContain("sem-modelo-informado");
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      for (const ufUpper of regiao.ufs) {
        const uf = ufUpper.toLowerCase();
        expect(html).toContain(`../../../estado/${uf}/modelos/`);
      }

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", regiao.nome, "Modelos mais registrados"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(
        `${URL_BASE}/regiao/${regiao.slug}/`,
      );

      const hubRegiao = readFileSync(
        join(dirDist, `regiao/${regiao.slug}/index.html`),
        "utf8",
      );
      expect(hubRegiao).toContain('href="modelos/"');
      const hubMarcasReg = readFileSync(
        join(dirDist, `regiao/${regiao.slug}/marcas/index.html`),
        "utf8",
      );
      expect(hubMarcasReg).toContain('href="../modelos/"');

      const totalHub = numeroTotalVeiculos(hubRegiao);
      expect(numeroTotalVeiculos(html)).toBe(totalHub);
      const lider = numeroKpiLider(html);
      expect(lider).not.toBeNull();
      expect(lider).not.toBe(totalHub);

      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `regiao/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel =
            rel === "../"
              ? `regiao/${regiao.slug}`
              : `regiao/${regiao.slug}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }

      // Destaques: href estático existente ou fallback #/modelo|#/marca
      const hrefsDestaque = [
        ...html.matchAll(/<td><a href="([^"]+)">[^<]+<\/a><\/td><td>\d/g),
      ].map((m) => m[1]!);
      expect(hrefsDestaque.length).toBeGreaterThan(0);
      for (const href of hrefsDestaque) {
        if (href.includes("/#/modelo/") || href.includes("/#/marca/")) {
          continue;
        }
        expect(href).toMatch(/^(?:\.\.\/)+modelo\//);
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        rel = rel.replace(/\/$/, "");
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /regiao/<slug>/combustivel/ (5 regiões; d_combustivel / dim/uf) ———
    for (const regiao of REGIOES) {
      const relDir = `regiao/${regiao.slug}/combustivel`;
      const pathComb = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathComb)).toBe(true);
      const html = readFileSync(pathComb, "utf8");
      expect(html).toContain(
        `Quantos carros elétricos, híbridos, flex e a gasolina existem no ${regiao.nome}`,
      );
      expect(html).toContain(
        `Qual o combustível mais comum nos veículos do ${regiao.nome}?`,
      );
      expect(html).toContain(`Quantos carros elétricos há no ${regiao.nome}?`);
      expect(html).toContain(`Quais estados formam a região ${regiao.nome}?`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d|&lt; 0,01%/);
      // Percentuais positivos minúsculos (HTML escapa "<")
      expect(html).toContain("&lt; 0,01%");
      expect(html).toMatch(
        /Álcool \/ Gasolina \(flex\)|Gasolina|Diesel|Elétrico/i,
      );
      expect(html).toContain("../../../brasil/combustivel/");
      expect(html).toContain('href="../"');
      expect(html).toContain('href="../marcas/"');
      expect(html).toContain('href="../modelos/"');
      expect(html).toContain('href="../cores/"');
      expect(html).toContain('href="../ano-fabricacao/"');
      expect(html).toContain('href="../tipos-de-veiculos/"');
      expect(html).toContain(
        `class="cta" href="../../../#/regiao/${regiao.slug}/combustivel"`,
      );
      expect(html).toContain("Explorar no mapa interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/regiao/${regiao.slug}"`);
      expect(html).toContain("líder na região");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      for (const ufUpper of regiao.ufs) {
        const uf = ufUpper.toLowerCase();
        expect(html).toContain(`../../../estado/${uf}/combustivel/`);
      }

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);
      const faqNode = ld["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ) as { mainEntity: { name: string }[] };
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(
            `Qual o combustível mais comum nos veículos do ${regiao.nome}?`,
          ),
        ),
      ).toBe(true);
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(`Quantos carros elétricos há no ${regiao.nome}?`),
        ),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", regiao.nome, "Combustível"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(
        `${URL_BASE}/regiao/${regiao.slug}/`,
      );

      const hubRegiao = readFileSync(
        join(dirDist, `regiao/${regiao.slug}/index.html`),
        "utf8",
      );
      expect(hubRegiao).toContain('href="combustivel/"');
      expect(hubRegiao).toContain('href="cores/"');
      expect(hubRegiao).toContain('href="ano-fabricacao/"');
      expect(hubRegiao).toContain('href="tipos-de-veiculos/"');

      // KPI "Total de veículos" = frota oficial do hub da região (≠ soma d_combustivel;
      // ≠ 1º colocado). Percentuais da tabela seguem a soma da dimensão.
      const totalKpi = numeroTotalVeiculos(html);
      const lider = numeroKpiLider(html);
      expect(temLegendaTotalVeiculos(html)).toBe(true);
      expect(totalKpi).toMatch(/^\d{1,3}(\.\d{3})+$/);
      expect(lider).not.toBeNull();
      expect(lider).not.toBe(totalKpi);
      expect(html).not.toMatch(
        new RegExp(`class="numero-valor">${lider!.replace(/\./g, "\\.")}<`),
      );
      const totalHub = numeroTotalVeiculos(hubRegiao);
      expect(totalKpi).toBe(totalHub);

      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `regiao/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel =
            rel === "../"
              ? `regiao/${regiao.slug}`
              : `regiao/${regiao.slug}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /regiao/<slug>/cores/ (5 regiões; c_cor / dim/uf) ———
    for (const regiao of REGIOES) {
      const relDir = `regiao/${regiao.slug}/cores`;
      const pathCores = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathCores)).toBe(true);
      const html = readFileSync(pathCores, "utf8");
      expect(html).toContain(
        `Qual a cor de carro mais comum no ${regiao.nome}`,
      );
      expect(html).toContain(
        `Qual a cor de carro mais comum no ${regiao.nome}?`,
      );
      expect(html).toContain(`Quantos veículos brancos há no ${regiao.nome}?`);
      expect(html).toContain("registros oficiais de cores da SENATRAN");
      expect(html).not.toContain("planilha oficial");
      expect(html).toContain(`Quais estados formam a região ${regiao.nome}?`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d|&lt; 0,01%/);
      // Percentuais positivos minúsculos (HTML escapa "<")
      expect(html).toContain("&lt; 0,01%");
      expect(html).toMatch(/Branca|Preta|Prata|Cinza/i);
      expect(html).toContain("../../../brasil/cores/");
      expect(html).toContain('href="../"');
      expect(html).toContain('href="../marcas/"');
      expect(html).toContain('href="../modelos/"');
      expect(html).toContain('href="../combustivel/"');
      expect(html).toContain('href="../ano-fabricacao/"');
      expect(html).toContain('href="../tipos-de-veiculos/"');
      expect(html).toContain(
        `class="cta" href="../../../#/regiao/${regiao.slug}/cores"`,
      );
      expect(html).toContain("Explorar no mapa interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/regiao/${regiao.slug}"`);
      expect(html).toContain("líder na região");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      for (const ufUpper of regiao.ufs) {
        const uf = ufUpper.toLowerCase();
        expect(html).toContain(`../../../estado/${uf}/cores/`);
      }

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);
      const faqNode = ld["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ) as { mainEntity: { name: string }[] };
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(`Qual a cor de carro mais comum no ${regiao.nome}?`),
        ),
      ).toBe(true);
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(`Quantos veículos brancos há no ${regiao.nome}?`),
        ),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", regiao.nome, "Cores"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(
        `${URL_BASE}/regiao/${regiao.slug}/`,
      );

      const hubRegiao = readFileSync(
        join(dirDist, `regiao/${regiao.slug}/index.html`),
        "utf8",
      );
      expect(hubRegiao).toContain('href="cores/"');
      expect(hubRegiao).toContain('href="ano-fabricacao/"');
      expect(hubRegiao).toContain('href="tipos-de-veiculos/"');

      // KPI "Total de veículos" = frota oficial do hub da região (≠ soma c_cor;
      // ≠ 1º colocado). Percentuais da tabela seguem a soma da dimensão.
      const totalKpi = numeroTotalVeiculos(html);
      const lider = numeroKpiLider(html);
      expect(temLegendaTotalVeiculos(html)).toBe(true);
      expect(totalKpi).toMatch(/^\d{1,3}(\.\d{3})+$/);
      expect(lider).not.toBeNull();
      expect(lider).not.toBe(totalKpi);
      expect(html).not.toMatch(
        new RegExp(`class="numero-valor">${lider!.replace(/\./g, "\\.")}<`),
      );
      const totalHub = numeroTotalVeiculos(hubRegiao);
      expect(totalKpi).toBe(totalHub);

      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `regiao/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel =
            rel === "../"
              ? `regiao/${regiao.slug}`
              : `regiao/${regiao.slug}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /regiao/<slug>/ano-fabricacao/ (5 regiões; f_ano_fab_mod / dim/uf) ———
    for (const regiao of REGIOES) {
      const relDir = `regiao/${regiao.slug}/ano-fabricacao`;
      const pathAnos = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathAnos)).toBe(true);
      const html = readFileSync(pathAnos, "utf8");
      expect(html).toContain(
        `Qual a idade da frota de veículos no ${regiao.nome} (por ano de fabricação)`,
      );
      expect(html).toContain(
        `Qual o ano de fabricação mais comum na frota do ${regiao.nome}?`,
      );
      expect(html).toContain(
        `Qual a idade da frota de veículos no ${regiao.nome}?`,
      );
      expect(html).toContain(`Quais estados formam a região ${regiao.nome}?`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d|&lt; 0,01%/);
      // Percentuais positivos minúsculos (HTML escapa "<")
      expect(html).toContain("&lt; 0,01%");
      expect(html).toMatch(/20\d{2}/);
      expect(html).toContain("../../../brasil/ano-fabricacao/");
      expect(html).toContain('href="../"');
      expect(html).toContain('href="../marcas/"');
      expect(html).toContain('href="../modelos/"');
      expect(html).toContain('href="../combustivel/"');
      expect(html).toContain('href="../cores/"');
      expect(html).toContain('href="../tipos-de-veiculos/"');
      expect(html).toContain(
        `class="cta" href="../../../#/regiao/${regiao.slug}/ano-fabricacao"`,
      );
      expect(html).toContain("Explorar no mapa interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/regiao/${regiao.slug}"`);
      expect(html).toContain("líder na região");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      for (const ufUpper of regiao.ufs) {
        const uf = ufUpper.toLowerCase();
        expect(html).toContain(`../../../estado/${uf}/ano-fabricacao/`);
      }

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);
      const faqNode = ld["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ) as { mainEntity: { name: string }[] };
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(
            `Qual o ano de fabricação mais comum na frota do ${regiao.nome}?`,
          ),
        ),
      ).toBe(true);
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(
            `Qual a idade da frota de veículos no ${regiao.nome}?`,
          ),
        ),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", regiao.nome, "Ano de fabricação"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(
        `${URL_BASE}/regiao/${regiao.slug}/`,
      );

      const hubRegiao = readFileSync(
        join(dirDist, `regiao/${regiao.slug}/index.html`),
        "utf8",
      );
      expect(hubRegiao).toContain('href="ano-fabricacao/"');
      expect(hubRegiao).toContain('href="tipos-de-veiculos/"');

      // KPI "Total de veículos" = frota oficial do hub da região (≠ soma dos anos;
      // ≠ 1º colocado). Percentuais da tabela seguem a soma da dimensão.
      const totalKpi = numeroTotalVeiculos(html);
      const lider = numeroKpiLider(html);
      expect(temLegendaTotalVeiculos(html)).toBe(true);
      expect(totalKpi).toMatch(/^\d{1,3}(\.\d{3})+$/);
      expect(lider).not.toBeNull();
      expect(lider).not.toBe(totalKpi);
      expect(html).not.toMatch(
        new RegExp(`class="numero-valor">${lider!.replace(/\./g, "\\.")}<`),
      );
      const totalHub = numeroTotalVeiculos(hubRegiao);
      expect(totalKpi).toBe(totalHub);

      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `regiao/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel =
            rel === "../"
              ? `regiao/${regiao.slug}`
              : `regiao/${regiao.slug}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /regiao/<slug>/tipos-de-veiculos/ (5 regiões; frota por tipo) ———
    for (const regiao of REGIOES) {
      const relDir = `regiao/${regiao.slug}/tipos-de-veiculos`;
      const pathTipos = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathTipos)).toBe(true);
      const html = readFileSync(pathTipos, "utf8");
      expect(html).toContain(
        `Quantos carros, motos e caminhões existem no ${regiao.nome}`,
      );
      expect(html).toContain(
        `Quantos automóveis e motocicletas há no ${regiao.nome}?`,
      );
      expect(html).toContain(
        `Qual o tipo de veículo mais comum na frota do ${regiao.nome}?`,
      );
      expect(html).toContain(`Quais estados formam a região ${regiao.nome}?`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d|&lt; 0,01%/);
      // Percentuais positivos minúsculos (HTML escapa "<")
      expect(html).toContain("&lt; 0,01%");
      expect(html).toContain("Automóvel");
      expect(html).toContain("Motocicleta");
      expect(html).toContain("Caminhão");
      expect(html).toContain("../../../brasil/tipos-de-veiculos/");
      expect(html).toContain('href="../"');
      expect(html).toContain('href="../marcas/"');
      expect(html).toContain('href="../modelos/"');
      expect(html).toContain('href="../combustivel/"');
      expect(html).toContain('href="../cores/"');
      expect(html).toContain('href="../ano-fabricacao/"');
      expect(html).toContain(
        `class="cta" href="../../../#/regiao/${regiao.slug}/tipos-de-veiculos"`,
      );
      expect(html).toContain("Explorar no mapa interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/regiao/${regiao.slug}"`);
      expect(html).toContain("líder na região");
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      for (const ufUpper of regiao.ufs) {
        const uf = ufUpper.toLowerCase();
        expect(html).toContain(`../../../estado/${uf}/tipos-de-veiculos/`);
      }

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);
      const faqNode = ld["@graph"].find(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ) as { mainEntity: { name: string }[] };
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(
            `Quantos automóveis e motocicletas há no ${regiao.nome}?`,
          ),
        ),
      ).toBe(true);
      expect(
        faqNode.mainEntity.some((q) =>
          q.name.includes(
            `Qual o tipo de veículo mais comum na frota do ${regiao.nome}?`,
          ),
        ),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", regiao.nome, "Tipos de veículos"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(
        `${URL_BASE}/regiao/${regiao.slug}/`,
      );

      const hubRegiao = readFileSync(
        join(dirDist, `regiao/${regiao.slug}/index.html`),
        "utf8",
      );
      expect(hubRegiao).toContain('href="tipos-de-veiculos/"');

      // KPI "Total de veículos" = frota oficial do hub da região (≠ 1º colocado)
      const totalKpi = numeroTotalVeiculos(html);
      const lider = numeroKpiLider(html);
      expect(temLegendaTotalVeiculos(html)).toBe(true);
      expect(totalKpi).toMatch(/^\d{1,3}(\.\d{3})+$/);
      expect(lider).not.toBeNull();
      expect(lider).not.toBe(totalKpi);
      expect(html).not.toMatch(
        new RegExp(`class="numero-valor">${lider!.replace(/\./g, "\\.")}<`),
      );
      // Total da página de tipos = total do hub da região (mesma frota SENATRAN)
      const totalHub = numeroTotalVeiculos(hubRegiao);
      expect(totalKpi).toBe(totalHub);

      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `regiao/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel =
            rel === "../"
              ? `regiao/${regiao.slug}`
              : `regiao/${regiao.slug}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Páginas /estado/<uf>/modelos/ (27 UFs; mm/uf + indice.json) ———
    const nomesUfModelos: Record<string, string> = { ...nomesUfMarcas };
    expect(Object.keys(nomesUfModelos)).toHaveLength(27);
    for (const uf of ufsBrasil) {
      const relDir = `estado/${uf}/modelos`;
      const pathModelos = join(dirDist, `${relDir}/index.html`);
      expect(existsSync(pathModelos)).toBe(true);
      const html = readFileSync(pathModelos, "utf8");
      const nomeUf = nomesUfModelos[uf]!;
      const ufUpper = uf.toUpperCase();
      const emEstado = locativoEstado(nomeUf, ufUpper);
      const emUf = locativoUf(ufUpper);
      expect(html).toContain(
        `Modelos de carros e veículos mais registrados em ${nomeUf} (${ufUpper})`,
      );
      expect(html).toContain(`Quais os carros mais comuns ${emEstado}?`);
      expect(html).toContain(`Quais os modelos mais registrados ${emUf}?`);
      expect(html).toContain(`rel="canonical" href="${URL_BASE}/${relDir}/"`);
      expect(html).toContain('rel="icon" type="image/svg+xml"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain("<th>Quantidade</th>");
      expect(html).toContain(".destaques th:last-child{text-align:right}");
      expect(html).toMatch(/\d{1,3}(\.\d{3})+\s*\(\d/); // quantidade + %
      expect(html).toContain("../../../modelos/");
      expect(html).toContain('href="../"');
      expect(html).toContain('href="../marcas/"');
      expect(html).toContain(
        `class="cta" href="../../../#/estado/${uf}/modelos"`,
      );
      expect(html).toContain("Abrir painel interativo");
      expect(html).not.toContain("Painel #/");
      expect(html).toContain(`href="../../../#/estado/${uf}"`);
      expect(html).not.toContain(`#/ranking/${uf}?tipo=modelos`);
      expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(html).not.toContain("sem-modelo-informado");
      expect(html).not.toMatch(/\bNaN\b/);
      expect(html).not.toContain("undefined");

      const mLd = html.match(
        /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
      );
      expect(mLd).not.toBeNull();
      const ld = JSON.parse(mLd![1]!);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
      ).toBe(true);
      expect(
        ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
      ).toBe(true);

      const { ld: ldBc, ultimo } = lerBreadcrumbList(html);
      expect(ultimo.item).toBe(`${URL_BASE}/${relDir}/`);
      expect(ldBc.itemListElement.map((c: { name: string }) => c.name)).toEqual(
        ["Início", "Brasil", nomeUf, "Modelos mais registrados"],
      );
      expect(ldBc.itemListElement[2]!.item).toBe(`${URL_BASE}/estado/${uf}/`);

      // Hub do estado e página de marcas apontam para modelos/
      const hubEstado = readFileSync(
        join(dirDist, `estado/${uf}/index.html`),
        "utf8",
      );
      expect(hubEstado).toContain('href="modelos/"');
      const hubMarcasUf = readFileSync(
        join(dirDist, `estado/${uf}/marcas/index.html`),
        "utf8",
      );
      expect(hubMarcasUf).toContain('href="../modelos/"');

      // Links internos estáticos (exceto hash SPA) devem existir
      const hrefs = [...html.matchAll(/href="((?:\.\.\/)+[^"#.][^"]*)"/g)].map(
        (m) => m[1]!,
      );
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        if (href.includes("/#/")) continue;
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        else if (rel.startsWith("../../")) rel = `estado/${rel.slice(6)}`;
        else if (rel.startsWith("../")) {
          rel = rel === "../" ? `estado/${uf}` : `estado/${uf}/${rel.slice(3)}`;
        }
        rel = rel.replace(/\/$/, "");
        if (!rel) continue;
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }

      // Destaques: href estático existente ou fallback #/modelo|#/marca
      const hrefsDestaque = [
        ...html.matchAll(/<td><a href="([^"]+)">[^<]+<\/a><\/td><td>\d/g),
      ].map((m) => m[1]!);
      expect(hrefsDestaque.length).toBeGreaterThan(0);
      for (const href of hrefsDestaque) {
        if (href.includes("/#/modelo/") || href.includes("/#/marca/")) {
          continue;
        }
        expect(href).toMatch(/^(?:\.\.\/)+modelo\//);
        let rel = href;
        if (rel.startsWith("../../../")) rel = rel.slice(9);
        rel = rel.replace(/\/$/, "");
        expect(existsSync(join(dirDist, rel, "index.html"))).toBe(true);
      }
    }

    // ——— Auditoria v21: copy/SEO sem caminhos internos nem rótulos "Painel #/" ———
    {
      const coletarHtml = (dir: string): string[] => {
        const out: string[] = [];
        for (const nome of readdirSync(dir)) {
          const full = join(dir, nome);
          if (statSync(full).isDirectory()) {
            out.push(...coletarHtml(full));
          } else if (nome === "index.html") {
            out.push(full);
          }
        }
        return out;
      };
      const paginas = coletarHtml(dirDist);
      expect(paginas.length).toBeGreaterThan(100);
      for (const arq of paginas) {
        const html = readFileSync(arq, "utf8");
        expect(html, arq).not.toContain("public/data/");
        expect(html, arq).not.toContain("Painel #/");
        // MIME application/ld+json não contém o literal ".json"; caminhos *.json sim.
        expect(html, arq).not.toContain(".json");
      }
    }

    // ——— Texto visível de /rankings/: sem rotas hash, funções JS nem nomes de planilha ———
    {
      const textoVisivelHtml = (html: string): string =>
        html
          .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();

      const coletarRankingsHtml = (dir: string): string[] => {
        const out: string[] = [];
        for (const nome of readdirSync(dir)) {
          const full = join(dir, nome);
          if (statSync(full).isDirectory()) {
            out.push(...coletarRankingsHtml(full));
          } else if (nome === "index.html") {
            out.push(full);
          }
        }
        return out;
      };

      const dirRankings = join(dirDist, "rankings");
      expect(existsSync(dirRankings)).toBe(true);
      const paginasRankings = coletarRankingsHtml(dirRankings);
      expect(paginasRankings.length).toBeGreaterThan(10);

      const proibidos = [
        "#/",
        "crescimentoPorCodigo",
        "d_combustivel",
        "SLUGS_ELETRICOS",
        "SLUGS_DIESEL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "MOTONETA",
        "CAMINHAO TRATOR",
        "CAMINHAO",
        "CAMINHONETE",
        "ONIBUS",
        "coluna TOTAL",
        "÷ TOTAL",
        "apenas AUTOMOVEL",
        // Auditoria Playwright v30/v31: jargão interno restante em leads/descrições.
        "frota TOTAL",
        "Sem cruzar outras planilhas",
        "total da planilha",
        "planilha oficial",
        "sem cruzamentos artificiais",
        "sem inventar meses intermediários",
        "sem inventar filtros de porte",
      ] as const;

      for (const arq of paginasRankings) {
        const html = readFileSync(arq, "utf8");
        const texto = textoVisivelHtml(html);
        for (const termo of proibidos) {
          expect(texto, `${arq} texto visível contém ${termo}`).not.toContain(
            termo,
          );
        }
        // Caminhos crus de /rankings/ no texto visível (hrefs já foram removidos).
        expect(
          texto,
          `${arq} texto visível contém caminho /rankings/…`,
        ).not.toMatch(/\/rankings\/[a-z0-9-]+\//);
        // "1.371 elétricos…" não conta: lookbehind evita dígito/ponto do milhar.
        expect(texto, `${arq} plural fixo com quantidade 1`).not.toMatch(
          /(?<![\d.])1 elétricos e híbridos\b/,
        );
      }

      // Numeração de posição no ranking de crescimento (mesmo padrão `1. Nome`).
      const htmlCrescCid = readFileSync(
        join(dirRankings, "cidades-crescimento-frota/index.html"),
        "utf8",
      );
      expect(textoVisivelHtml(htmlCrescCid)).toMatch(
        /1\.\s*Mojuí dos Campos\s*\(PA\)/,
      );
      const htmlCrescEst = readFileSync(
        join(dirRankings, "estados-crescimento-frota/index.html"),
        "utf8",
      );
      expect(textoVisivelHtml(htmlCrescEst)).toMatch(/1\.\s*Pará\s*\(PA\)/);
      const htmlFrotaNova = readFileSync(
        join(dirRankings, "estados-frota-mais-nova/index.html"),
        "utf8",
      );
      expect(textoVisivelHtml(htmlFrotaNova)).toMatch(/1\.\s*Amapá\s*\(AP\)/);
      const htmlFrotaAntiga = readFileSync(
        join(dirRankings, "estados-frota-mais-antiga/index.html"),
        "utf8",
      );
      expect(textoVisivelHtml(htmlFrotaAntiga)).toMatch(
        /1\.\s*Rio Grande do Sul\s*\(RS\)/,
      );
      const htmlFrotaNovaCid = readFileSync(
        join(dirRankings, "cidades-frota-mais-nova/index.html"),
        "utf8",
      );
      expect(textoVisivelHtml(htmlFrotaNovaCid)).toMatch(
        /1\.\s*Anapu\s*\(PA\)/,
      );
      const htmlFrotaAntigaCid = readFileSync(
        join(dirRankings, "cidades-frota-mais-antiga/index.html"),
        "utf8",
      );
      expect(textoVisivelHtml(htmlFrotaAntigaCid)).toMatch(
        /1\.\s*Quaraí\s*\(RS\)/,
      );
    }

    // BreadcrumbList JSON-LD em cada categoria de página estática
    const paginasBreadcrumb: { html: string; canonical: string }[] = [
      { html: brasil, canonical: `${URL_BASE}/brasil/` },
      {
        html: htmlCombustivel,
        canonical: `${URL_BASE}/brasil/combustivel/`,
      },
      { html: htmlCores, canonical: `${URL_BASE}/brasil/cores/` },
      {
        html: htmlAnos,
        canonical: `${URL_BASE}/brasil/ano-fabricacao/`,
      },
      {
        html: htmlTipos,
        canonical: `${URL_BASE}/brasil/tipos-de-veiculos/`,
      },
      { html: nordeste, canonical: `${URL_BASE}/regiao/nordeste/` },
      {
        html: readFileSync(
          join(dirDist, "regiao/sudeste/marcas/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sudeste/marcas/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sul/marcas/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sul/marcas/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sudeste/modelos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sudeste/modelos/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sul/modelos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sul/modelos/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sudeste/combustivel/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sudeste/combustivel/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sul/combustivel/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sul/combustivel/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sudeste/cores/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sudeste/cores/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sul/cores/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sul/cores/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sudeste/ano-fabricacao/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sudeste/ano-fabricacao/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sul/ano-fabricacao/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sul/ano-fabricacao/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sudeste/tipos-de-veiculos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sudeste/tipos-de-veiculos/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sul/tipos-de-veiculos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sul/tipos-de-veiculos/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sudeste/historico/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sudeste/historico/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/sul/historico/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/sul/historico/`,
      },
      {
        html: readFileSync(
          join(dirDist, "regiao/nordeste/historico/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/regiao/nordeste/historico/`,
      },
      { html: sp, canonical: `${URL_BASE}/estado/sp/` },
      {
        html: readFileSync(
          join(dirDist, "estado/sp/combustivel/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/sp/combustivel/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/pr/combustivel/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/pr/combustivel/`,
      },
      {
        html: readFileSync(join(dirDist, "estado/sp/cores/index.html"), "utf8"),
        canonical: `${URL_BASE}/estado/sp/cores/`,
      },
      {
        html: readFileSync(join(dirDist, "estado/pr/cores/index.html"), "utf8"),
        canonical: `${URL_BASE}/estado/pr/cores/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/sp/ano-fabricacao/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/sp/ano-fabricacao/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/pr/ano-fabricacao/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/pr/ano-fabricacao/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/sp/tipos-de-veiculos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/sp/tipos-de-veiculos/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/sp/historico/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/sp/historico/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/pr/historico/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/pr/historico/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/sp/marcas/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/sp/marcas/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/pr/marcas/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/pr/marcas/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/sp/modelos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/sp/modelos/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/pr/modelos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/pr/modelos/`,
      },
      {
        html: readFileSync(
          join(dirDist, "estado/pr/tipos-de-veiculos/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/estado/pr/tipos-de-veiculos/`,
      },
      { html: cidade, canonical: `${URL_BASE}/cidade/sao-paulo/` },
      { html: ferrari, canonical: `${URL_BASE}/marca/ferrari/` },
      {
        html: readFileSync(
          join(dirDist, "marca/ferrari/sp/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/marca/ferrari/sp/`,
      },
      {
        html: readFileSync(
          join(dirDist, "marca/ferrari/sao-paulo/index.html"),
          "utf8",
        ),
        canonical: `${URL_BASE}/marca/ferrari/sao-paulo/`,
      },
      {
        html: mrSul,
        canonical: `${URL_BASE}/marca/ferrari/regiao/sul/`,
      },
      { html: gol, canonical: `${URL_BASE}/modelo/volkswagen/gol/` },
      {
        html: me911Sp,
        canonical: `${URL_BASE}/modelo/porsche/911/sp/`,
      },
      {
        html: mc911Sp,
        canonical: `${URL_BASE}/modelo/porsche/911/sao-paulo/`,
      },
      { html: excCarros, canonical: `${URL_BASE}/exclusivos/carros/` },
      { html: excMotos, canonical: `${URL_BASE}/exclusivos/motos/` },
      {
        html: excCarrosSp,
        canonical: `${URL_BASE}/exclusivos/carros/sp/`,
      },
      {
        html: excMotosSc,
        canonical: `${URL_BASE}/exclusivos/motos/sc/`,
      },
      {
        html: excCarrosSpCid,
        canonical: `${URL_BASE}/exclusivos/carros/sao-paulo/`,
      },
      {
        html: excMotosSpCid,
        canonical: `${URL_BASE}/exclusivos/motos/sao-paulo/`,
      },
      { html: rankings, canonical: `${URL_BASE}/rankings/` },
      {
        html: rankCidAutos,
        canonical: `${URL_BASE}/rankings/cidades-mais-carros/`,
      },
      {
        html: rankCidMaiorFrota,
        canonical: `${URL_BASE}/rankings/cidades-maior-frota/`,
      },
      {
        html: rankCidCarrosExclusivos,
        canonical: `${URL_BASE}/rankings/cidades-carros-exclusivos/`,
      },
      {
        html: rankCidMotosExclusivas,
        canonical: `${URL_BASE}/rankings/cidades-motos-exclusivas/`,
      },
      {
        html: rankCidMenosCarros,
        canonical: `${URL_BASE}/rankings/cidades-menos-carros/`,
      },
      {
        html: rankPorHab,
        canonical: `${URL_BASE}/rankings/carros-por-habitante/`,
      },
      {
        html: rankEstados,
        canonical: `${URL_BASE}/rankings/estados-mais-carros/`,
      },
      {
        html: rankEstadosMaiorFrota,
        canonical: `${URL_BASE}/rankings/estados-maior-frota/`,
      },
      {
        html: rankEstadosCarrosExclusivos,
        canonical: `${URL_BASE}/rankings/estados-carros-exclusivos/`,
      },
      {
        html: rankEstadosMenosCarros,
        canonical: `${URL_BASE}/rankings/estados-menos-carros/`,
      },
      {
        html: rankEstadosPorHab,
        canonical: `${URL_BASE}/rankings/estados-carros-por-habitante/`,
      },
      {
        html: rankEstadosVeiculosPorHab,
        canonical: `${URL_BASE}/rankings/estados-veiculos-por-habitante/`,
      },
      {
        html: rankCidadesVeiculosPorHab,
        canonical: `${URL_BASE}/rankings/cidades-veiculos-por-habitante/`,
      },
      {
        html: rankMotos,
        canonical: `${URL_BASE}/rankings/cidades-mais-motos/`,
      },
      {
        html: rankMotosPorHab,
        canonical: `${URL_BASE}/rankings/motos-por-habitante/`,
      },
      {
        html: rankEstadosMotos,
        canonical: `${URL_BASE}/rankings/estados-mais-motos/`,
      },
      {
        html: rankEstadosMotosExclusivas,
        canonical: `${URL_BASE}/rankings/estados-motos-exclusivas/`,
      },
      {
        html: rankEstadosMotosPorHab,
        canonical: `${URL_BASE}/rankings/estados-motos-por-habitante/`,
      },
      {
        html: rankEstadosProporcaoCarros,
        canonical: `${URL_BASE}/rankings/estados-proporcao-carros/`,
      },
      {
        html: rankCidadesProporcaoCarros,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-carros/`,
      },
      {
        html: rankEstadosProporcaoMotos,
        canonical: `${URL_BASE}/rankings/estados-proporcao-motos/`,
      },
      {
        html: rankCidadesProporcaoMotos,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-motos/`,
      },
      {
        html: rankCaminhoes,
        canonical: `${URL_BASE}/rankings/cidades-mais-caminhoes/`,
      },
      {
        html: rankEstadosCaminhoes,
        canonical: `${URL_BASE}/rankings/estados-mais-caminhoes/`,
      },
      {
        html: rankEstadosProporcaoCaminhoes,
        canonical: `${URL_BASE}/rankings/estados-proporcao-caminhoes/`,
      },
      {
        html: rankCidadesProporcaoCaminhoes,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-caminhoes/`,
      },
      {
        html: rankCaminhonetes,
        canonical: `${URL_BASE}/rankings/cidades-mais-caminhonetes/`,
      },
      {
        html: rankEstadosCaminhonetes,
        canonical: `${URL_BASE}/rankings/estados-mais-caminhonetes/`,
      },
      {
        html: rankEstadosProporcaoCaminhonetes,
        canonical: `${URL_BASE}/rankings/estados-proporcao-caminhonetes/`,
      },
      {
        html: rankCidadesProporcaoCaminhonetes,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-caminhonetes/`,
      },
      {
        html: rankOnibus,
        canonical: `${URL_BASE}/rankings/cidades-mais-onibus/`,
      },
      {
        html: rankEstadosProporcaoOnibus,
        canonical: `${URL_BASE}/rankings/estados-proporcao-onibus/`,
      },
      {
        html: rankCidadesProporcaoOnibus,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-onibus/`,
      },
      {
        html: rankEstadosOnibus,
        canonical: `${URL_BASE}/rankings/estados-mais-onibus/`,
      },
      {
        html: rankCidadesEletricos,
        canonical: `${URL_BASE}/rankings/cidades-veiculos-eletricos/`,
      },
      {
        html: rankEstadosEletricos,
        canonical: `${URL_BASE}/rankings/estados-veiculos-eletricos/`,
      },
      {
        html: rankEstadosProporcaoEletricos,
        canonical: `${URL_BASE}/rankings/estados-proporcao-eletricos/`,
      },
      {
        html: rankCidadesProporcaoEletricos,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-eletricos/`,
      },
      {
        html: rankEstadosProporcaoDiesel,
        canonical: `${URL_BASE}/rankings/estados-proporcao-diesel/`,
      },
      {
        html: rankEstadosProporcaoFlex,
        canonical: `${URL_BASE}/rankings/estados-proporcao-flex/`,
      },
      {
        html: rankEstadosProporcaoGasolina,
        canonical: `${URL_BASE}/rankings/estados-proporcao-gasolina/`,
      },
      {
        html: rankCidadesProporcaoGasolina,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-gasolina/`,
      },
      {
        html: rankCidadesProporcaoFlex,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-flex/`,
      },
      {
        html: rankCidadesProporcaoDiesel,
        canonical: `${URL_BASE}/rankings/cidades-proporcao-diesel/`,
      },
      {
        html: rankCidadesCrescimento,
        canonical: `${URL_BASE}/rankings/cidades-crescimento-frota/`,
      },
      {
        html: rankEstadosCrescimento,
        canonical: `${URL_BASE}/rankings/estados-crescimento-frota/`,
      },
      {
        html: rankEstadosFrotaMaisNova,
        canonical: `${URL_BASE}/rankings/estados-frota-mais-nova/`,
      },
      {
        html: rankEstadosFrotaMaisAntiga,
        canonical: `${URL_BASE}/rankings/estados-frota-mais-antiga/`,
      },
      {
        html: rankCidadesFrotaMaisNova,
        canonical: `${URL_BASE}/rankings/cidades-frota-mais-nova/`,
      },
      {
        html: rankCidadesFrotaMaisAntiga,
        canonical: `${URL_BASE}/rankings/cidades-frota-mais-antiga/`,
      },
      {
        html: rankMarcas,
        canonical: `${URL_BASE}/rankings/marcas-mais-registradas/`,
      },
      {
        html: rankMarcasCarrosExclusivos,
        canonical: `${URL_BASE}/rankings/marcas-carros-exclusivos/`,
      },
      {
        html: rankMarcasMotosExclusivas,
        canonical: `${URL_BASE}/rankings/marcas-motos-exclusivas/`,
      },
      {
        html: rankModelos,
        canonical: `${URL_BASE}/rankings/modelos-mais-registrados/`,
      },
      {
        html: rankModelosCarrosExclusivos,
        canonical: `${URL_BASE}/rankings/modelos-carros-exclusivos/`,
      },
      {
        html: rankModelosMotosExclusivas,
        canonical: `${URL_BASE}/rankings/modelos-motos-exclusivas/`,
      },
      { html: comparar, canonical: `${URL_BASE}/comparar/` },
      { html: hubMarcas, canonical: `${URL_BASE}/marcas/` },
      { html: hubModelos, canonical: `${URL_BASE}/modelos/` },
      { html: hubPesquisa, canonical: `${URL_BASE}/pesquisa/` },
      { html: hubMapaDoSite, canonical: `${URL_BASE}/mapa-do-site/` },
    ];
    for (const p of paginasBreadcrumb) {
      const { ultimo } = lerBreadcrumbList(p.html);
      expect(ultimo.item).toBe(p.canonical);
      expect(p.html).toContain(`rel="canonical" href="${p.canonical}"`);
    }
  }, 60_000);
});
