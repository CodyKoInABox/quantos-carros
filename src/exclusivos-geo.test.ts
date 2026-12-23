import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { hashComparar } from "./comparar";
import { hashCompararEstados } from "./comparar-mm-rotas";
import { BOM_UTF8 } from "./csv";
import type { Dados } from "./dados";
import { ESTADO_EXCLUSIVOS_PADRAO, type EstadoExclusivos } from "./exclusivos";
import {
  agregarExclusivosPorLocal,
  botaoCidadeAleatoriaExclusivos,
  botaoEstadoAleatorioExclusivos,
  botaoSortearDueloCidadesExclusivos,
  botaoSortearDueloEstadosExclusivos,
  codigosDistintosCidadesExclusivos,
  csvEstadosExclusivos,
  csvExclusivosGeoCidades,
  direcaoInicialOrdemCidadesExclusivos,
  ehColunaOrdemCidadesExclusivos,
  atalhoCompararTopCidadesExclusivos,
  filtrarCidadesExclusivos,
  htmlNomeMunicipioExclusivos,
  linkCompararRegioesExclusivos,
  linkCompararTopCidadesExclusivos,
  linkCompararTopEstadosExclusivos,
  nomeArquivoCsvExclusivosGeo,
  nomeCsvEstadosExclusivos,
  ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
  ordenarLinhasCidadesExclusivos,
  POP_MINIMA_EXCLUSIVOS_PER_CAPITA,
  proximaOrdemCidadesExclusivos,
  somarAnosMarcas,
  somarPosicoesMarcas,
  sortearCidadeExclusivos,
  sortearDueloCidadesExclusivos,
  sortearDueloEstadosExclusivos,
  sortearEstadoExclusivos,
  temCidadesParaAleatoriaExclusivos,
  temCidadesParaDueloExclusivos,
  temEstadosParaAleatoriaExclusivos,
  temEstadosParaDueloExclusivos,
  textoContagemCidadesExclusivos,
  ufsDistintasEstadosExclusivos,
  type CidadeExclusivosGeo,
  type EstadoExclusivosGeo,
  type RegiaoExclusivosGeo,
} from "./exclusivos-geo";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";
import type { ArquivoMarca, Histograma, ModeloDaMarca } from "./mm";
import { hashEstado, hashMunicipio } from "./rotas";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RO: "Rondônia",
      RJ: "Rio de Janeiro",
      PR: "Paraná",
    },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 100_000 },
    "1100015": { nome: "Alta Floresta", uf: "RO", populacao: 5_000 },
    "3500105": { nome: "Adamantina", uf: "SP", populacao: 25_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 80_000 },
    // Sul sem veículos no recorte — deve sumir de `regioes`.
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 50_000 },
  },
  frota: {
    colunas: ["TOTAL"],
    municipios: {
      "3550308": [500],
      "1100015": [50],
      "3500105": [100],
      "3304557": [400],
      "4106902": [200],
    },
  },
} as unknown as Dados;

function marca(
  id: number,
  cidadesPorModelo: [number, number][][],
): ArquivoMarca {
  return {
    marca: id,
    modelos: cidadesPorModelo.map((cidades, i) => ({
      modelo: id * 10 + i,
      cidades,
      anos: null,
      semAno: 0,
      importados: 0,
      versoes: [],
    })),
  };
}

describe("somarPosicoesMarcas", () => {
  it("soma marcas com municípios em comum e exclusivos", () => {
    const a = marca(1, [
      [
        [0, 2],
        [2, 5],
      ],
      [[2, 1]],
    ]);
    const b = marca(2, [
      [
        [1, 3],
        [2, 4],
      ],
    ]);
    expect([...somarPosicoesMarcas([a, b])]).toEqual([
      [0, 2],
      [2, 10],
      [1, 3],
    ]);
  });

  it("retorna mapa vazio sem marcas", () => {
    expect([...somarPosicoesMarcas([])]).toEqual([]);
  });
});

function modeloAnos(
  parcial: Partial<ModeloDaMarca> & Pick<ModeloDaMarca, "modelo">,
): ModeloDaMarca {
  return {
    cidades: [],
    anos: null,
    semAno: 0,
    importados: 0,
    versoes: [],
    ...parcial,
  };
}

function marcaAnos(id: number, modelos: ModeloDaMarca[]): ArquivoMarca {
  return { marca: id, modelos };
}

describe("somarAnosMarcas", () => {
  it("soma histogramas com inícios diferentes e semAno", () => {
    const a = marcaAnos(1, [
      modeloAnos({
        modelo: 10,
        anos: { inicio: 2001, qtd: [1, 2] } satisfies Histograma,
        semAno: 3,
      }),
      modeloAnos({
        modelo: 11,
        anos: null,
        semAno: 1,
      }),
    ]);
    const b = marcaAnos(2, [
      modeloAnos({
        modelo: 20,
        anos: { inicio: 2004, qtd: [5] } satisfies Histograma,
        semAno: 2,
      }),
    ]);
    expect(somarAnosMarcas([a, b])).toEqual({
      anos: { inicio: 2001, qtd: [1, 2, 0, 5] },
      semAno: 6,
    });
  });

  it("devolve anos null quando só há modelos sem histograma", () => {
    const a = marcaAnos(1, [
      modeloAnos({ modelo: 10, anos: null, semAno: 4 }),
      modeloAnos({ modelo: 11, anos: null, semAno: 0 }),
    ]);
    expect(somarAnosMarcas([a])).toEqual({ anos: null, semAno: 4 });
  });

  it("lista vazia", () => {
    expect(somarAnosMarcas([])).toEqual({ anos: null, semAno: 0 });
  });
});

describe("agregarExclusivosPorLocal", () => {
  // geo.codigos ordenados: 1100015(0), 3304557(1), 3500105(2), 3550308(3)
  const porPosicao = new Map([
    [0, 4], // Alta Floresta RO — pop 5k (abaixo do mínimo per capita)
    [1, 20], // Rio de Janeiro RJ — pop 80k
    [2, 10], // Adamantina SP — pop 25k
    [3, 30], // São Paulo SP — pop 100k
  ]);

  it("sem limite devolve todas as cidades e estados", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao);
    expect(r.cidadesPorTotal).toHaveLength(4);
    expect(r.cidadesPor100Mil).toHaveLength(3);
    expect(r.estados).toHaveLength(3);
    expect(r.estadosPor100Mil).toHaveLength(3);
    expect(r.regioes).toHaveLength(2);
  });

  it("ordena cidades por total e calcula por 100 mil", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao, 10);
    expect(r.total).toBe(64);
    expect(r.cidadesComRegistro).toBe(4);
    expect(r.cidadesPorTotal.map((c) => c.codigo)).toEqual([
      "3550308",
      "3304557",
      "3500105",
      "1100015",
    ]);
    expect(r.cidadesPorTotal[0]).toMatchObject({
      nome: "São Paulo",
      uf: "SP",
      total: 30,
      pct: 30 / 64,
    });
    expect(r.cidadesPorTotal[0]!.por100Mil).toBeCloseTo(30);
  });

  it("ordena por 100 mil hab. respeitando população mínima", () => {
    expect(POP_MINIMA_EXCLUSIVOS_PER_CAPITA).toBe(20_000);
    const r = agregarExclusivosPorLocal(dados, porPosicao, 10);
    // Alta Floresta (5k) fica de fora; Adamantina 40/100k, RJ 25, SP 30
    expect(r.cidadesPor100Mil.map((c) => c.codigo)).toEqual([
      "3500105",
      "3550308",
      "3304557",
    ]);
    expect(r.cidadesPor100Mil[0]!.por100Mil).toBeCloseTo(40);
  });

  it("agrega estados com população, por 100 mil e percentuais", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao, 10);
    expect(r.estados).toEqual([
      {
        uf: "SP",
        nome: "São Paulo",
        populacao: 125_000,
        total: 40,
        por100Mil: 32,
        pct: 40 / 64,
      },
      {
        uf: "RJ",
        nome: "Rio de Janeiro",
        populacao: 80_000,
        total: 20,
        por100Mil: 25,
        pct: 20 / 64,
      },
      {
        uf: "RO",
        nome: "Rondônia",
        populacao: 5_000,
        total: 4,
        por100Mil: 80,
        pct: 4 / 64,
      },
    ]);
  });

  it("ordena estados por 100 mil hab. (menor estado lidera per capita)", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao, 10);
    // SP lidera em total (40); RO lidera per capita (80/100 mil)
    expect(r.estados.map((e) => e.uf)).toEqual(["SP", "RJ", "RO"]);
    expect(r.estadosPor100Mil.map((e) => e.uf)).toEqual(["RO", "SP", "RJ"]);
    expect(r.estadosPor100Mil[0]).toMatchObject({
      uf: "RO",
      total: 4,
      por100Mil: 80,
    });
    expect(r.estados[0]).toMatchObject({ uf: "SP", total: 40, por100Mil: 32 });
  });

  it("respeita o limite", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao, 2);
    expect(r.cidadesPorTotal).toHaveLength(2);
    expect(r.estados).toHaveLength(2);
    expect(r.estadosPor100Mil).toHaveLength(2);
    expect(r.estadosPor100Mil.map((e) => e.uf)).toEqual(["RO", "SP"]);
    // Regiões não são fatiadas pelo limite (bloco compacto completo).
    expect(r.regioes).toHaveLength(2);
  });

  it("agrega regiões com slug, população, por 100 mil e percentuais", () => {
    const r = agregarExclusivosPorLocal(dados, porPosicao);
    // Sudeste = RJ(20)+SP(10+30)=60; Norte = RO(4); Sul (Curitiba) omitida
    expect(r.regioes).toEqual([
      {
        nome: "Sudeste",
        slug: "sudeste",
        total: 60,
        populacao: 205_000,
        por100Mil: (60 / 205_000) * 100_000,
        pct: 60 / 64,
      },
      {
        nome: "Norte",
        slug: "norte",
        total: 4,
        populacao: 5_000,
        por100Mil: 80,
        pct: 4 / 64,
      },
    ]);
    expect(r.regioes.map((x) => x.nome)).not.toContain("Sul");
  });

  it("desempata regiões pelo nome quando o total empatar", () => {
    // Norte (pos 0) e Sudeste via RJ (pos 1) com o mesmo total
    const empate = new Map([
      [0, 10],
      [1, 10],
    ]);
    const r = agregarExclusivosPorLocal(dados, empate);
    expect(r.regioes.map((x) => x.nome)).toEqual(["Norte", "Sudeste"]);
  });

  it("caso vazio", () => {
    const r = agregarExclusivosPorLocal(dados, new Map(), 10);
    expect(r).toEqual({
      total: 0,
      cidadesPorTotal: [],
      cidadesPor100Mil: [],
      estados: [],
      estadosPor100Mil: [],
      regioes: [],
      cidadesComRegistro: 0,
    });
  });
});

describe("ordenarLinhasCidadesExclusivos / proximaOrdemCidadesExclusivos", () => {
  const cidade = (
    parcial: Partial<CidadeExclusivosGeo> & Pick<CidadeExclusivosGeo, "codigo">,
  ): CidadeExclusivosGeo => ({
    nome: parcial.nome ?? "Cidade",
    uf: parcial.uf ?? "SP",
    populacao: 100_000,
    total: 40,
    por100Mil: 40,
    pct: 0.4,
    ...parcial,
  });

  const base = (): CidadeExclusivosGeo[] => [
    cidade({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      total: 100,
      por100Mil: 50,
      pct: 0.5,
      populacao: 200_000,
    }),
    cidade({
      codigo: "3304557",
      nome: "Rio de Janeiro",
      uf: "RJ",
      total: 50,
      por100Mil: 80,
      pct: 0.25,
      populacao: 62_500,
    }),
    cidade({
      codigo: "3500105",
      nome: "Adamantina",
      uf: "SP",
      total: 50,
      por100Mil: 20,
      pct: 0.25,
      populacao: 250_000,
    }),
  ];

  const codigos = (lista: readonly CidadeExclusivosGeo[]) =>
    lista.map((c) => c.codigo);

  it("qtd desc (padrão) e asc; todas as colunas", () => {
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(base(), ORDEM_CIDADES_EXCLUSIVOS_PADRAO),
      ),
    ).toEqual(["3550308", "3500105", "3304557"]);
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(base(), {
          coluna: "qtd",
          crescente: true,
        }),
      ),
    ).toEqual(["3500105", "3304557", "3550308"]);
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(base(), {
          coluna: "por100mil",
          crescente: false,
        }),
      ),
    ).toEqual(["3304557", "3550308", "3500105"]);
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(base(), {
          coluna: "pct",
          crescente: false,
        }),
      ),
    ).toEqual(["3550308", "3500105", "3304557"]);
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(base(), {
          coluna: "nome",
          crescente: true,
        }),
      ),
    ).toEqual(["3500105", "3304557", "3550308"]);
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(base(), {
          coluna: "uf",
          crescente: true,
        }),
      ),
    ).toEqual(["3304557", "3550308", "3500105"]);
  });

  it("não muta a lista e desempata por qtd desc / nome pt-BR", () => {
    const lista = base();
    const copia = codigos(lista);
    ordenarLinhasCidadesExclusivos(lista, {
      coluna: "qtd",
      crescente: false,
    });
    expect(codigos(lista)).toEqual(copia);
    // Adamantina e Rio empatam em 50: nome A–Z → Adamantina antes de Rio
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(base(), {
          coluna: "qtd",
          crescente: false,
        }),
      ),
    ).toEqual(["3550308", "3500105", "3304557"]);
  });

  it("cidades sem população / abaixo do mínimo ficam no fim em asc e desc", () => {
    const comSemTaxa: CidadeExclusivosGeo[] = [
      ...base(),
      cidade({
        codigo: "1100015",
        nome: "Alta Floresta",
        uf: "RO",
        total: 200,
        populacao: 0,
        por100Mil: 0,
        pct: 0.1,
      }),
      cidade({
        codigo: "9999999",
        nome: "Pequena",
        uf: "SP",
        total: 90,
        populacao: 5_000,
        por100Mil: 1_800,
        pct: 0.05,
      }),
    ];
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(comSemTaxa, {
          coluna: "por100mil",
          crescente: false,
        }),
      ),
    ).toEqual(["3304557", "3550308", "3500105", "1100015", "9999999"]);
    expect(
      codigos(
        ordenarLinhasCidadesExclusivos(comSemTaxa, {
          coluna: "por100mil",
          crescente: true,
        }),
      ),
    ).toEqual(["3500105", "3550308", "3304557", "1100015", "9999999"]);
  });

  it("proximaOrdem e CSV na ordem ativa", () => {
    const a = proximaOrdemCidadesExclusivos(
      ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
      "nome",
    );
    expect(a).toEqual({ coluna: "nome", crescente: true });
    expect(proximaOrdemCidadesExclusivos(a, "nome")).toEqual({
      coluna: "nome",
      crescente: false,
    });
    expect(proximaOrdemCidadesExclusivos(a, "por100mil")).toEqual({
      coluna: "por100mil",
      crescente: false,
    });
    expect(ehColunaOrdemCidadesExclusivos("qtd")).toBe(true);
    expect(ehColunaOrdemCidadesExclusivos("xyz")).toBe(false);
    expect(direcaoInicialOrdemCidadesExclusivos("uf")).toBe(true);

    const ordenados = ordenarLinhasCidadesExclusivos(base(), {
      coluna: "nome",
      crescente: true,
    });
    const csv = csvExclusivosGeoCidades(ordenados, "2026-01");
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n").slice(1);
    expect(linhas.map((l) => l.split(";")[0])).toEqual([
      "3500105",
      "3304557",
      "3550308",
    ]);
    expect(
      nomeArquivoCsvExclusivosGeo(ESTADO_EXCLUSIVOS_PADRAO, "qtd", "2026-01"),
    ).toBe("quantos-carros-exclusivos-geo-total-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(ESTADO_EXCLUSIVOS_PADRAO, "nome", "2026-01"),
    ).toBe("quantos-carros-exclusivos-geo-nome-2026-01.csv");
  });
});

describe("csvExclusivosGeoCidades", () => {
  const cidade = (
    parcial: Partial<CidadeExclusivosGeo> & Pick<CidadeExclusivosGeo, "codigo">,
  ): CidadeExclusivosGeo => ({
    nome: "São Paulo",
    uf: "SP",
    populacao: 100_000,
    total: 30,
    por100Mil: 30,
    pct: 0.3,
    ...parcial,
  });

  it("inclui BOM, cabeçalho e valores por 100 mil hab.", () => {
    const csv = csvExclusivosGeoCidades(
      [cidade({ codigo: "3550308", por100Mil: 30.5 })],
      "2026-01",
    );
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "codigo_ibge;municipio;uf;populacao;veiculos;por_100mil_hab;mes",
    );
    expect(linhas[1]).toBe("3550308;São Paulo;SP;100000;30;30,50;2026-01");
  });

  it("escapa separador e aspas no município", () => {
    const csv = csvExclusivosGeoCidades(
      [
        cidade({
          codigo: "9999999",
          nome: 'Foo; "Bar"',
          uf: "RJ",
          populacao: 1,
          total: 2,
          por100Mil: 200_000,
        }),
      ],
      "2026-02",
    );
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(linhas[1]).toBe('9999999;"Foo; ""Bar""";RJ;1;2;200000,00;2026-02');
  });

  it("lista vazia gera só cabeçalho", () => {
    const csv = csvExclusivosGeoCidades([], "2026-01");
    expect(csv).toBe(
      BOM_UTF8 +
        "codigo_ibge;municipio;uf;populacao;veiculos;por_100mil_hab;mes\r\n",
    );
  });
});

describe("nomeArquivoCsvExclusivosGeo", () => {
  const estado = (
    parcial: Partial<EstadoExclusivos> = {},
  ): EstadoExclusivos => ({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    ...parcial,
  });

  it("nomeia sem filtros extras", () => {
    expect(nomeArquivoCsvExclusivosGeo(estado(), "total", "2026-01")).toBe(
      "quantos-carros-exclusivos-geo-total-2026-01.csv",
    );
    expect(nomeArquivoCsvExclusivosGeo(estado(), "por100mil", "2026-01")).toBe(
      "quantos-carros-exclusivos-geo-por100mil-2026-01.csv",
    );
  });

  it("inclui categoria, país e raridades", () => {
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({ categoria: "superesportivos" }),
        "total",
        "2026-01",
      ),
    ).toBe("quantos-carros-exclusivos-geo-total-superesportivos-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({ pais: "italia" }),
        "total",
        "2026-01",
      ),
    ).toBe("quantos-carros-exclusivos-geo-total-italia-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({ raras: true }),
        "por100mil",
        "2026-01",
      ),
    ).toBe("quantos-carros-exclusivos-geo-por100mil-raras-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({
          categoria: "alto-luxo",
          pais: "reino-unido",
          raras: true,
        }),
        "por100mil",
        "2026-03",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-por100mil-alto-luxo-reino-unido-raras-2026-03.csv",
    );
  });

  it("inclui slug da busca (omitida/vazia = retrocompatível)", () => {
    expect(nomeArquivoCsvExclusivosGeo(estado(), "total", "2026-01", "")).toBe(
      "quantos-carros-exclusivos-geo-total-2026-01.csv",
    );
    expect(
      nomeArquivoCsvExclusivosGeo(estado(), "total", "2026-01", "   "),
    ).toBe("quantos-carros-exclusivos-geo-total-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(estado(), "total", "2026-01", "  São José  "),
    ).toBe("quantos-carros-exclusivos-geo-total-sao-jose-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({ categoria: "motos-exclusivas", pais: "italia" }),
        "por100mil",
        "2026-02",
        "Curitiba",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-por100mil-motos-exclusivas-italia-curitiba-2026-02.csv",
    );
  });
});

describe("csvEstadosExclusivos", () => {
  const estado = (
    parcial: Partial<EstadoExclusivosGeo> & Pick<EstadoExclusivosGeo, "uf">,
  ): EstadoExclusivosGeo => ({
    nome: "São Paulo",
    populacao: 125_000,
    total: 40,
    por100Mil: 32,
    pct: 0.625,
    ...parcial,
  });

  it("inclui BOM, cabeçalho e % do recorte", () => {
    const csv = csvEstadosExclusivos([
      estado({ uf: "SP", pct: 40 / 64 }),
      estado({
        uf: "RJ",
        nome: "Rio de Janeiro",
        populacao: 80_000,
        total: 20,
        por100Mil: 25,
        pct: 20 / 64,
      }),
    ]);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "Posição;UF;Estado;Veículos;População;Por 100 mil hab.;% do recorte",
    );
    expect(linhas[1]).toBe("1;SP;São Paulo;40;125000;32,00;62,50");
    expect(linhas[2]).toBe("2;RJ;Rio de Janeiro;20;80000;25,00;31,25");
  });

  it("escapa separador e aspas no nome do estado", () => {
    const csv = csvEstadosExclusivos([
      estado({
        uf: "XX",
        nome: 'Foo; "Bar"',
        populacao: 1,
        total: 2,
        por100Mil: 200_000,
        pct: 1,
      }),
    ]);
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(linhas[1]).toBe('1;XX;"Foo; ""Bar""";2;1;200000,00;100,00');
  });

  it("lista vazia gera só cabeçalho", () => {
    const csv = csvEstadosExclusivos([]);
    expect(csv).toBe(
      BOM_UTF8 +
        "Posição;UF;Estado;Veículos;População;Por 100 mil hab.;% do recorte\r\n",
    );
  });
});

describe("nomeCsvEstadosExclusivos", () => {
  const estado = (
    parcial: Partial<EstadoExclusivos> = {},
  ): EstadoExclusivos => ({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    ...parcial,
  });

  it("nomeia sem filtros extras", () => {
    expect(nomeCsvEstadosExclusivos(estado(), "total", "2026-01")).toBe(
      "quantos-carros-exclusivos-geo-estados-total-2026-01.csv",
    );
    expect(nomeCsvEstadosExclusivos(estado(), "por100mil", "2026-01")).toBe(
      "quantos-carros-exclusivos-geo-estados-por100mil-2026-01.csv",
    );
  });

  it("inclui categoria, país e raridades", () => {
    expect(
      nomeCsvEstadosExclusivos(
        estado({ categoria: "superesportivos" }),
        "total",
        "2026-01",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-estados-total-superesportivos-2026-01.csv",
    );
    expect(
      nomeCsvEstadosExclusivos(
        estado({
          categoria: "alto-luxo",
          pais: "reino-unido",
          raras: true,
        }),
        "por100mil",
        "2026-03",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-estados-por100mil-alto-luxo-reino-unido-raras-2026-03.csv",
    );
  });
});

describe("filtrarCidadesExclusivos / textoContagemCidadesExclusivos", () => {
  const cidade = (
    parcial: Pick<CidadeExclusivosGeo, "nome" | "uf"> &
      Partial<CidadeExclusivosGeo>,
  ): CidadeExclusivosGeo => ({
    codigo: parcial.codigo ?? "0000000",
    nome: parcial.nome,
    uf: parcial.uf,
    populacao: parcial.populacao ?? 100_000,
    total: parcial.total ?? 10,
    por100Mil: parcial.por100Mil ?? 10,
    pct: parcial.pct ?? 0.1,
  });

  const carros: CidadeExclusivosGeo[] = [
    cidade({
      codigo: "4106902",
      nome: "Curitiba",
      uf: "PR",
      total: 90,
      por100Mil: 9,
      pct: 0.18,
    }),
    cidade({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      total: 100,
      por100Mil: 10,
      pct: 0.2,
    }),
    cidade({
      codigo: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      total: 50,
      por100Mil: 12,
      pct: 0.1,
    }),
    cidade({
      codigo: "4209102",
      nome: "Joinville",
      uf: "SC",
      total: 70,
      por100Mil: 8,
      pct: 0.14,
    }),
    cidade({
      codigo: "4314902",
      nome: "Porto Alegre",
      uf: "RS",
      total: 60,
      por100Mil: 7,
      pct: 0.12,
    }),
  ];

  /** Lista separada de motos — nunca deve vazar no filtro de carros. */
  const motos: CidadeExclusivosGeo[] = [
    cidade({
      codigo: "2304400",
      nome: "Fortaleza",
      uf: "CE",
      total: 200,
      por100Mil: 20,
      pct: 0.4,
    }),
    cidade({
      codigo: "2611606",
      nome: "Recife",
      uf: "PE",
      total: 80,
      por100Mil: 15,
      pct: 0.16,
    }),
  ];

  const nomes = (lista: readonly CidadeExclusivosGeo[]) =>
    lista.map((l) => l.nome);

  it("texto vazio devolve cópia rasa de todas as cidades", () => {
    const out = filtrarCidadesExclusivos(carros, "  ");
    expect(nomes(out)).toEqual(nomes(carros));
    expect(out).not.toBe(carros);
  });

  it("filtra por nome sem acento e sem maiúsculas", () => {
    expect(nomes(filtrarCidadesExclusivos(carros, "SAO PAULO"))).toEqual([
      "São Paulo",
    ]);
    expect(nomes(filtrarCidadesExclusivos(carros, "florianopolis"))).toEqual([
      "Florianópolis",
    ]);
    expect(nomes(filtrarCidadesExclusivos(carros, "Curítiba"))).toEqual([
      "Curitiba",
    ]);
  });

  it("filtra só pela UF", () => {
    expect(nomes(filtrarCidadesExclusivos(carros, "SC"))).toEqual([
      "Florianópolis",
      "Joinville",
    ]);
    expect(nomes(filtrarCidadesExclusivos(carros, "pr"))).toEqual(["Curitiba"]);
  });

  it("aceita combinação cidade + UF e termos múltiplos", () => {
    expect(nomes(filtrarCidadesExclusivos(carros, "Curitiba PR"))).toEqual([
      "Curitiba",
    ]);
    expect(nomes(filtrarCidadesExclusivos(carros, "joinville sc"))).toEqual([
      "Joinville",
    ]);
    expect(filtrarCidadesExclusivos(carros, "Curitiba SC")).toEqual([]);
  });

  it("resultado vazio quando nada casa", () => {
    expect(filtrarCidadesExclusivos(carros, "xyzzy")).toEqual([]);
    expect(textoContagemCidadesExclusivos(0, carros.length, true)).toBe(
      "Nenhuma cidade corresponde a este filtro",
    );
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemCidadesExclusivos(5, 5, false)).toBe("5 no total");
    expect(textoContagemCidadesExclusivos(2, 5, true)).toBe(
      "Mostrando 2 de 5 cidades",
    );
    expect(textoContagemCidadesExclusivos(1, 1, true)).toBe(
      "Mostrando 1 de 1 cidade",
    );
  });

  it("sincroniza filtro + ordenação + CSV na ordem ativa", () => {
    const filtradas = filtrarCidadesExclusivos(carros, "SC");
    const ordenadas = ordenarLinhasCidadesExclusivos(filtradas, {
      coluna: "qtd",
      crescente: false,
    });
    expect(nomes(ordenadas)).toEqual(["Joinville", "Florianópolis"]);
    const csv = csvExclusivosGeoCidades(ordenadas, "2026-01");
    const rows = csv.slice(1).trimEnd().split("\r\n");
    expect(rows[0]).toBe(
      "codigo_ibge;municipio;uf;populacao;veiculos;por_100mil_hab;mes",
    );
    expect(rows[1]).toBe("4209102;Joinville;SC;100000;70;8,00;2026-01");
    expect(rows[2]).toBe("4205407;Florianópolis;SC;100000;50;12,00;2026-01");
    expect(rows).toHaveLength(3);

    const porNome = ordenarLinhasCidadesExclusivos(filtradas, {
      coluna: "nome",
      crescente: true,
    });
    expect(nomes(porNome)).toEqual(["Florianópolis", "Joinville"]);
    const csvNome = csvExclusivosGeoCidades(porNome, "2026-01");
    expect(csvNome.slice(1).trimEnd().split("\r\n")[1]).toBe(
      "4205407;Florianópolis;SC;100000;50;12,00;2026-01",
    );
  });

  it("não muta a lista original", () => {
    const orig = nomes(carros);
    filtrarCidadesExclusivos(carros, "SC");
    expect(nomes(carros)).toEqual(orig);
  });

  it("não mistura Carros exclusivos com Motos exclusivas", () => {
    const soCarros = filtrarCidadesExclusivos(carros, "Fortaleza");
    expect(soCarros).toEqual([]);
    const soMotos = filtrarCidadesExclusivos(motos, "São Paulo");
    expect(soMotos).toEqual([]);
    expect(nomes(filtrarCidadesExclusivos(motos, "fortaleza"))).toEqual([
      "Fortaleza",
    ]);
    expect(nomes(filtrarCidadesExclusivos(carros, "sao paulo"))).toEqual([
      "São Paulo",
    ]);
    // Listas independentes: filtrar uma não altera a outra.
    expect(nomes(carros)).not.toContain("Fortaleza");
    expect(nomes(motos)).not.toContain("São Paulo");
  });
});

describe("linkCompararTopCidadesExclusivos", () => {
  const c = (codigo: string) => ({ codigo });

  it("retorna null com 0 ou 1 cidade", () => {
    expect(linkCompararTopCidadesExclusivos([])).toBeNull();
    expect(linkCompararTopCidadesExclusivos([c("3550308")])).toBeNull();
  });

  it("compara as 2 primeiras quando há exatamente 2", () => {
    expect(linkCompararTopCidadesExclusivos([c("3550308"), c("3304557")])).toBe(
      "#/comparar?cidades=3550308,3304557",
    );
  });

  it("limita a 3 cidades", () => {
    expect(
      linkCompararTopCidadesExclusivos([
        c("3550308"),
        c("3304557"),
        c("3500105"),
        c("1100015"),
      ]),
    ).toBe("#/comparar?cidades=3550308,3304557,3500105");
  });

  it("atalhoCompararTopCidadesExclusivos devolve href + rótulo com 'cidades'", () => {
    expect(atalhoCompararTopCidadesExclusivos([])).toBeNull();
    expect(
      atalhoCompararTopCidadesExclusivos([c("3550308"), c("3304557")]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557",
      rotulo: "Comparar top 2 cidades",
    });
    expect(
      atalhoCompararTopCidadesExclusivos([
        c("3550308"),
        c("3304557"),
        c("3500105"),
        c("1100015"),
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557,3500105",
      rotulo: "Comparar top 3 cidades",
    });
  });
});

describe("sortearCidadeExclusivos / botaoCidadeAleatoriaExclusivos", () => {
  const carros = [
    { codigo: "3550308", nome: "São Paulo", uf: "SP" },
    { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" },
    { codigo: "4106902", nome: "Curitiba", uf: "PR" },
    { codigo: "4205407", nome: "Florianópolis", uf: "SC" },
    { codigo: "4209102", nome: "Joinville", uf: "SC" },
  ];
  const motos = [
    { codigo: "2304400", nome: "Fortaleza", uf: "CE" },
    { codigo: "2611606", nome: "Recife", uf: "PE" },
  ];

  it("null / botão oculto com 0 cidades", () => {
    expect(sortearCidadeExclusivos([])).toBeNull();
    expect(botaoCidadeAleatoriaExclusivos([])).toBe("");
    expect(temCidadesParaAleatoriaExclusivos(0)).toBe(false);
    expect(temCidadesParaAleatoriaExclusivos(1)).toBe(true);
  });

  it("1 cidade: botão visível e rota #/municipio/<ibge>", () => {
    const uma = [{ codigo: "3550308" }];
    expect(sortearCidadeExclusivos(uma, () => 0)).toBe(
      hashMunicipio("3550308"),
    );
    expect(sortearCidadeExclusivos(uma, () => 0)).toBe("#/municipio/3550308");
    const html = botaoCidadeAleatoriaExclusivos(uma);
    expect(html).toContain("copiar-link");
    expect(html).toContain("exc-ctrl-geo-acao");
    expect(html).toContain("data-exc-cid-aleatoria");
    expect(html).toContain("Cidade aleatória");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Cidade aleatória deste recorte"');
  });

  it("respeita o recorte filtrado atual e separa Carros vs. Motos", () => {
    const filtradas = filtrarCidadesExclusivos(carros, "SC");
    expect(filtradas.map((x) => x.codigo).sort()).toEqual([
      "4205407",
      "4209102",
    ]);
    for (let n = 0; n < 30; n++) {
      const hash = sortearCidadeExclusivos(filtradas)!;
      expect(hash.startsWith("#/municipio/")).toBe(true);
      const codigo = hash.slice("#/municipio/".length);
      expect(["4205407", "4209102"]).toContain(codigo);
      expect(hash).toBe(hashMunicipio(codigo));
    }
    expect(sortearCidadeExclusivos(filtradas, () => 0)).toBe(
      hashMunicipio(filtradas[0]!.codigo),
    );
    expect(
      sortearCidadeExclusivos(filtrarCidadesExclusivos(carros, "xyzzy")),
    ).toBeNull();
    expect(
      botaoCidadeAleatoriaExclusivos(filtrarCidadesExclusivos(carros, "xyzzy")),
    ).toBe("");

    // Aba Carros nunca sorteia cidade só de Motos e vice-versa.
    for (let n = 0; n < 20; n++) {
      const hCarro = sortearCidadeExclusivos(carros)!;
      expect(hCarro).not.toBe("#/municipio/2304400");
      expect(hCarro).not.toBe("#/municipio/2611606");
      const hMoto = sortearCidadeExclusivos(motos)!;
      expect(["#/municipio/2304400", "#/municipio/2611606"]).toContain(hMoto);
      expect(hMoto).not.toBe("#/municipio/3550308");
    }
  });

  it("deduplica códigos e ignora vazios", () => {
    expect(
      codigosDistintosCidadesExclusivos([
        { codigo: " 3550308 " },
        { codigo: "3550308" },
        { codigo: "" },
        { codigo: "4106902" },
      ]),
    ).toEqual(["3550308", "4106902"]);
  });
});

describe("sortearDueloCidadesExclusivos / botaoSortearDueloCidadesExclusivos", () => {
  const carros = [
    { codigo: "3550308", nome: "São Paulo", uf: "SP" },
    { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" },
    { codigo: "4106902", nome: "Curitiba", uf: "PR" },
    { codigo: "4205407", nome: "Florianópolis", uf: "SC" },
    { codigo: "4209102", nome: "Joinville", uf: "SC" },
  ];
  const motos = [
    { codigo: "2304400", nome: "Fortaleza", uf: "CE" },
    { codigo: "2611606", nome: "Recife", uf: "PE" },
  ];

  it("null / botão oculto com 0 ou 1 cidade", () => {
    expect(sortearDueloCidadesExclusivos([])).toBeNull();
    expect(sortearDueloCidadesExclusivos([{ codigo: "3550308" }])).toBeNull();
    expect(botaoSortearDueloCidadesExclusivos([])).toBe("");
    expect(botaoSortearDueloCidadesExclusivos([{ codigo: "3550308" }])).toBe(
      "",
    );
    expect(temCidadesParaDueloExclusivos(0)).toBe(false);
    expect(temCidadesParaDueloExclusivos(1)).toBe(false);
    expect(temCidadesParaDueloExclusivos(2)).toBe(true);
    // Duplicatas não contam como 2 elegíveis.
    expect(
      sortearDueloCidadesExclusivos([
        { codigo: "3550308" },
        { codigo: "3550308" },
      ]),
    ).toBeNull();
  });

  it("2 códigos IBGE sempre distintos e rota válida de #/comparar", () => {
    const linhas = [
      { codigo: "3550308" },
      { codigo: "3304557" },
      { codigo: "4106902" },
    ];
    const hash = sortearDueloCidadesExclusivos(linhas, () => 0);
    expect(hash).toBe(hashComparar(["3550308", "3304557"]));
    expect(hash).toMatch(/^#\/comparar\?cidades=\d+,\d+$/);

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloCidadesExclusivos(linhas)!;
      expect(h.startsWith("#/comparar?cidades=")).toBe(true);
      const codigos = h.split("cidades=")[1]!.split(",");
      expect(codigos).toHaveLength(2);
      expect(codigos[0]).not.toBe(codigos[1]);
      expect(["3550308", "3304557", "4106902"]).toContain(codigos[0]!);
      expect(["3550308", "3304557", "4106902"]).toContain(codigos[1]!);
      expect(h).toBe(hashComparar(codigos));
    }

    expect(sortearDueloCidadesExclusivos(linhas, () => 0.9999)).toBe(
      hashComparar(["4106902", "3304557"]),
    );
    expect(sortearDueloCidadesExclusivos(linhas, () => 1)).toBe(
      hashComparar(["4106902", "3304557"]),
    );
    expect(sortearDueloCidadesExclusivos(linhas, () => -0.5)).toBe(
      hashComparar(["3550308", "3304557"]),
    );
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloCidadesExclusivos(linhas, () => seq[k++] ?? 0)).toBe(
      hashComparar(["4106902", "3550308"]),
    );
  });

  it("respeita o recorte filtrado atual e separa Carros vs. Motos", () => {
    const filtradas = filtrarCidadesExclusivos(carros, "SC");
    expect(filtradas).toHaveLength(2);
    const set = new Set(filtradas.map((x) => x.codigo));

    for (let n = 0; n < 30; n++) {
      const h = sortearDueloCidadesExclusivos(filtradas)!;
      const codigos = h.split("cidades=")[1]!.split(",");
      expect(codigos).toHaveLength(2);
      expect(codigos[0]).not.toBe(codigos[1]);
      expect(set.has(codigos[0]!)).toBe(true);
      expect(set.has(codigos[1]!)).toBe(true);
      expect(set.has("4106902")).toBe(false);
    }

    const uma = filtrarCidadesExclusivos(carros, "curitiba");
    expect(uma).toHaveLength(1);
    expect(sortearDueloCidadesExclusivos(uma)).toBeNull();
    expect(botaoSortearDueloCidadesExclusivos(uma)).toBe("");

    // Duelo de carros nunca inclui códigos só de motos.
    const setCarros = new Set(carros.map((c) => c.codigo));
    const setMotos = new Set(motos.map((c) => c.codigo));
    for (let n = 0; n < 25; n++) {
      const hCarro = sortearDueloCidadesExclusivos(carros)!;
      for (const cod of hCarro.split("cidades=")[1]!.split(",")) {
        expect(setCarros.has(cod)).toBe(true);
        expect(setMotos.has(cod)).toBe(false);
      }
      const hMoto = sortearDueloCidadesExclusivos(motos)!;
      for (const cod of hMoto.split("cidades=")[1]!.split(",")) {
        expect(setMotos.has(cod)).toBe(true);
        expect(setCarros.has(cod)).toBe(false);
      }
    }
  });

  it("botão HTML com classe, data-exc-cid-duelo e data-sortear-duelo", () => {
    const html = botaoSortearDueloCidadesExclusivos([
      { codigo: "3550308" },
      { codigo: "3304557" },
    ]);
    expect(html).toContain("copiar-link");
    expect(html).toContain("exc-ctrl-geo-acao");
    expect(html).toContain("data-exc-cid-duelo");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Sortear duelo entre dois municípios"');
  });

  it("página liga o clique e coloca os botões ao lado de Comparar top", () => {
    const pagina = readFileSync(
      new URL("./pagina-exclusivos.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoCidadeAleatoriaExclusivos");
    expect(pagina).toContain("botaoSortearDueloCidadesExclusivos");
    expect(pagina).toContain("sortearCidadeExclusivos");
    expect(pagina).toContain("sortearDueloCidadesExclusivos");
    expect(pagina).toContain('"[data-exc-cid-aleatoria]"');
    expect(pagina).toContain('"[data-exc-cid-duelo]"');
    expect(pagina).toContain("window.location.hash = hash");
    const idxCmp = pagina.indexOf(
      "atalhoCompararTopCidadesExclusivos(todasCidades)",
    );
    const idxAleatoria = pagina.indexOf(
      "botaoCidadeAleatoriaExclusivos(todasCidades)",
    );
    const idxDuelo = pagina.indexOf(
      "botaoSortearDueloCidadesExclusivos(todasCidades)",
    );
    expect(idxCmp).toBeGreaterThan(-1);
    expect(idxAleatoria).toBeGreaterThan(idxCmp);
    expect(idxDuelo).toBeGreaterThan(idxAleatoria);
  });
});

describe("linkCompararTopEstadosExclusivos", () => {
  const e = (uf: string) => ({ uf });

  it("retorna null com 0 ou 1 estado", () => {
    expect(linkCompararTopEstadosExclusivos([])).toBeNull();
    expect(linkCompararTopEstadosExclusivos([e("SP")])).toBeNull();
  });

  it("compara as 2 primeiras quando há exatamente 2", () => {
    expect(linkCompararTopEstadosExclusivos([e("SP"), e("RJ")])).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
  });

  it("limita a 3 estados", () => {
    expect(
      linkCompararTopEstadosExclusivos([e("SP"), e("RJ"), e("MG"), e("PR")]),
    ).toBe("#/comparar/estados?itens=SP,RJ,MG");
  });
});

describe("sortearEstadoExclusivos / botaoEstadoAleatorioExclusivos", () => {
  const carros = [{ uf: "SP" }, { uf: "RJ" }, { uf: "MG" }, { uf: "PR" }];
  const motos = [{ uf: "CE" }, { uf: "PE" }];

  it("null / botão oculto com 0 estados", () => {
    expect(sortearEstadoExclusivos([])).toBeNull();
    expect(botaoEstadoAleatorioExclusivos([])).toBe("");
    expect(temEstadosParaAleatoriaExclusivos(0)).toBe(false);
    expect(temEstadosParaAleatoriaExclusivos(1)).toBe(true);
  });

  it("1 estado: botão visível e rota #/estado/<UF>", () => {
    const uma = [{ uf: "sp" }];
    expect(sortearEstadoExclusivos(uma, () => 0)).toBe(hashEstado("SP"));
    expect(sortearEstadoExclusivos(uma, () => 0)).toBe("#/estado/SP");
    const html = botaoEstadoAleatorioExclusivos(uma);
    expect(html).toContain("copiar-link");
    expect(html).toContain("exc-ctrl-geo-acao");
    expect(html).toContain("data-exc-est-aleatoria");
    expect(html).toContain("Estado aleatório");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Estado aleatório deste recorte"');
  });

  it("respeita agg.estados da aba ativa e separa Carros vs. Motos", () => {
    for (let n = 0; n < 30; n++) {
      const hash = sortearEstadoExclusivos(carros)!;
      expect(hash.startsWith("#/estado/")).toBe(true);
      const uf = hash.slice("#/estado/".length);
      expect(["SP", "RJ", "MG", "PR"]).toContain(uf);
      expect(hash).toBe(hashEstado(uf));
    }
    expect(sortearEstadoExclusivos(carros, () => 0)).toBe(hashEstado("SP"));

    // Aba Carros nunca sorteia UF só de Motos e vice-versa.
    for (let n = 0; n < 20; n++) {
      const hCarro = sortearEstadoExclusivos(carros)!;
      expect(hCarro).not.toBe("#/estado/CE");
      expect(hCarro).not.toBe("#/estado/PE");
      const hMoto = sortearEstadoExclusivos(motos)!;
      expect(["#/estado/CE", "#/estado/PE"]).toContain(hMoto);
      expect(hMoto).not.toBe("#/estado/SP");
    }
  });

  it("deduplica UFs e ignora vazias", () => {
    expect(
      ufsDistintasEstadosExclusivos([
        { uf: " sp " },
        { uf: "SP" },
        { uf: "" },
        { uf: "rj" },
      ]),
    ).toEqual(["SP", "RJ"]);
  });
});

describe("sortearDueloEstadosExclusivos / botaoSortearDueloEstadosExclusivos", () => {
  const carros = [{ uf: "SP" }, { uf: "RJ" }, { uf: "MG" }, { uf: "PR" }];
  const motos = [{ uf: "CE" }, { uf: "PE" }];

  it("null / botão oculto com 0 ou 1 estado", () => {
    expect(sortearDueloEstadosExclusivos([])).toBeNull();
    expect(sortearDueloEstadosExclusivos([{ uf: "SP" }])).toBeNull();
    expect(botaoSortearDueloEstadosExclusivos([])).toBe("");
    expect(botaoSortearDueloEstadosExclusivos([{ uf: "SP" }])).toBe("");
    expect(temEstadosParaDueloExclusivos(0)).toBe(false);
    expect(temEstadosParaDueloExclusivos(1)).toBe(false);
    expect(temEstadosParaDueloExclusivos(2)).toBe(true);
    // Duplicatas não contam como 2 elegíveis.
    expect(
      sortearDueloEstadosExclusivos([{ uf: "SP" }, { uf: "sp" }]),
    ).toBeNull();
  });

  it("2 UFs sempre distintas e rota válida de #/comparar/estados", () => {
    const linhas = [{ uf: "SP" }, { uf: "RJ" }, { uf: "MG" }];
    const hash = sortearDueloEstadosExclusivos(linhas, () => 0);
    expect(hash).toBe(hashCompararEstados(["SP", "RJ"]));
    expect(hash).toMatch(/^#\/comparar\/estados\?itens=[A-Z]{2},[A-Z]{2}$/);

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloEstadosExclusivos(linhas)!;
      expect(h.startsWith("#/comparar/estados?itens=")).toBe(true);
      const ufs = h.split("itens=")[1]!.split(",");
      expect(ufs).toHaveLength(2);
      expect(ufs[0]).not.toBe(ufs[1]);
      expect(["SP", "RJ", "MG"]).toContain(ufs[0]!);
      expect(["SP", "RJ", "MG"]).toContain(ufs[1]!);
      expect(h).toBe(hashCompararEstados(ufs));
    }

    expect(sortearDueloEstadosExclusivos(linhas, () => 0.9999)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosExclusivos(linhas, () => 1)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosExclusivos(linhas, () => -0.5)).toBe(
      hashCompararEstados(["SP", "RJ"]),
    );
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloEstadosExclusivos(linhas, () => seq[k++] ?? 0)).toBe(
      hashCompararEstados(["MG", "SP"]),
    );
  });

  it("respeita agg.estados da aba ativa e separa Carros vs. Motos", () => {
    const setCarros = new Set(carros.map((c) => c.uf));
    const setMotos = new Set(motos.map((c) => c.uf));

    for (let n = 0; n < 25; n++) {
      const hCarro = sortearDueloEstadosExclusivos(carros)!;
      for (const uf of hCarro.split("itens=")[1]!.split(",")) {
        expect(setCarros.has(uf)).toBe(true);
        expect(setMotos.has(uf)).toBe(false);
      }
      const hMoto = sortearDueloEstadosExclusivos(motos)!;
      for (const uf of hMoto.split("itens=")[1]!.split(",")) {
        expect(setMotos.has(uf)).toBe(true);
        expect(setCarros.has(uf)).toBe(false);
      }
    }

    expect(sortearDueloEstadosExclusivos([{ uf: "SP" }])).toBeNull();
    expect(botaoSortearDueloEstadosExclusivos([{ uf: "SP" }])).toBe("");
  });

  it("botão HTML com classe, data-exc-est-duelo e data-sortear-duelo", () => {
    const html = botaoSortearDueloEstadosExclusivos([
      { uf: "SP" },
      { uf: "RJ" },
    ]);
    expect(html).toContain("copiar-link");
    expect(html).toContain("exc-ctrl-geo-acao");
    expect(html).toContain("data-exc-est-duelo");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Sortear duelo entre dois estados"');
  });

  it("página liga o clique e coloca os botões ao lado de Comparar top", () => {
    const pagina = readFileSync(
      new URL("./pagina-exclusivos.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoEstadoAleatorioExclusivos");
    expect(pagina).toContain("botaoSortearDueloEstadosExclusivos");
    expect(pagina).toContain("sortearEstadoExclusivos");
    expect(pagina).toContain("sortearDueloEstadosExclusivos");
    expect(pagina).toContain('"[data-exc-est-aleatoria]"');
    expect(pagina).toContain('"[data-exc-est-duelo]"');
    expect(pagina).toContain("sortearEstadoExclusivos(agg.estados)");
    expect(pagina).toContain("sortearDueloEstadosExclusivos(agg.estados)");
    const idxCmp = pagina.indexOf(
      "linkCompararTopEstadosExclusivos(todosEstados)",
    );
    const idxAleatoria = pagina.indexOf(
      "botaoEstadoAleatorioExclusivos(todosEstados)",
    );
    const idxDuelo = pagina.indexOf(
      "botaoSortearDueloEstadosExclusivos(todosEstados)",
    );
    expect(idxCmp).toBeGreaterThan(-1);
    expect(idxAleatoria).toBeGreaterThan(idxCmp);
    expect(idxDuelo).toBeGreaterThan(idxAleatoria);
  });
});

describe("linkCompararRegioesExclusivos", () => {
  const r = (slug: string): RegiaoExclusivosGeo => ({
    nome: slug,
    slug,
    total: 1,
    populacao: 1,
    por100Mil: 1,
    pct: 1,
  });

  it("retorna null com 0 ou 1 região", () => {
    expect(linkCompararRegioesExclusivos([])).toBeNull();
    expect(linkCompararRegioesExclusivos([r("sudeste")])).toBeNull();
  });

  it("compara as 2 primeiras quando há exatamente 2", () => {
    expect(linkCompararRegioesExclusivos([r("sudeste"), r("norte")])).toBe(
      "#/comparar/regioes?itens=sudeste,norte",
    );
  });

  it("limita a 3 regiões", () => {
    expect(
      linkCompararRegioesExclusivos([
        r("sudeste"),
        r("sul"),
        r("nordeste"),
        r("norte"),
      ]),
    ).toBe("#/comparar/regioes?itens=sudeste,sul,nordeste");
  });
});

describe("estrela de favoritar na tabela de cidades (#/exclusivos)", () => {
  const SP = { codigo: "3550308", nome: "São Paulo", uf: "SP" };
  const RJ = { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" };

  function armazem(inicial: Record<string, string> = {}) {
    const store = { ...inicial };
    return {
      getItem: (k: string) => (k in store ? store[k]! : null),
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
    };
  }

  it("renderiza estrela favorita vs. não (aria-pressed e label contextual)", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = htmlNomeMunicipioExclusivos(SP, { armazem: store });
    const hRj = htmlNomeMunicipioExclusivos(RJ, { armazem: store });

    expect(hSp).toContain('data-favorito="3550308"');
    expect(hSp).toContain('data-favorito-nome="São Paulo"');
    expect(hSp).toContain('data-favorito-uf="SP"');
    expect(hSp).toContain('aria-label="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toContain('title="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toMatch(
      /data-favorito="3550308"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-favorito="3550308"/,
    );
    expect(hSp).toContain("favorito-icone-cheia");
    expect(hSp).toContain('class="sr-only"');
    expect(hSp).toContain("btn-favorito");
    expect(hSp).toContain("São Paulo");
    expect(hSp).toContain(`href="#/municipio/`);
    expect(hSp).not.toContain("busca-uf");

    expect(hRj).toContain('data-favorito="3304557"');
    expect(hRj).toContain('data-favorito-nome="Rio de Janeiro"');
    expect(hRj).toContain('data-favorito-uf="RJ"');
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toContain('title="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toMatch(
      /data-favorito="3304557"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-favorito="3304557"/,
    );
    expect(hRj).toContain("favorito-icone");
    expect(hRj).not.toContain("favorito-icone-cheia");
    expect(hRj).not.toContain("busca-uf");
  });

  it("página usa htmlNomeMunicipioExclusivos na tabela de cidades", () => {
    const pagina = readFileSync(
      new URL("./pagina-exclusivos.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("htmlNomeMunicipioExclusivos");
    expect(pagina).toContain("exc-tabela-cidades");
    const modulo = readFileSync(
      new URL("./exclusivos-geo.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("soIcone: true");
    expect(modulo).toContain("botaoFavorito");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".exc-tabela-cidades tbody th .btn-favorito");
  });

  it("alterna favorito no clique e atualiza aria-pressed/label", () => {
    const store = armazem();
    const attrs = new Map<string, string>([
      ["data-favorito", SP.codigo],
      ["data-favorito-nome", SP.nome],
      ["data-favorito-uf", SP.uf],
      ["aria-pressed", "false"],
      ["aria-label", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
      ["title", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
    ]);
    const span = { textContent: "Favoritar" };
    let iconeHtml = "vazia";
    const botao = {
      getAttribute: (n: string) => attrs.get(n) ?? null,
      setAttribute: (n: string, v: string) => {
        attrs.set(n, v);
      },
      querySelector: (sel: string) => {
        if (sel === "span") return span;
        if (sel === ".favorito-icone") {
          return {
            get className() {
              return iconeHtml === "cheia"
                ? "favorito-icone favorito-icone-cheia"
                : "favorito-icone";
            },
            set outerHTML(html: string) {
              iconeHtml = html.includes("favorito-icone-cheia")
                ? "cheia"
                : "vazia";
            },
          };
        }
        return null;
      },
      insertAdjacentHTML() {
        /* no-op */
      },
      closest(sel: string) {
        return sel === "[data-favorito]" ? botao : null;
      },
    };
    const ouvintes = new Set<EventListener>();
    const raiz = {
      addEventListener(_t: string, fn: EventListener) {
        ouvintes.add(fn);
      },
      removeEventListener(_t: string, fn: EventListener) {
        ouvintes.delete(fn);
      },
      querySelectorAll(sel: string) {
        return sel === "[data-favorito]" ? [botao] : [];
      },
    } as unknown as ParentNode;
    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);

    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(true);
    expect(botao.getAttribute("aria-pressed")).toBe("true");
    expect(botao.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(botao.getAttribute("title")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(span.textContent).toBe("Favorita");
    expect(iconeHtml).toBe("cheia");
    expect(aoMudar).toHaveBeenCalledTimes(1);

    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(false);
    expect(botao.getAttribute("aria-pressed")).toBe("false");
    expect(botao.getAttribute("aria-label")).toBe("Favoritar São Paulo (SP)");
    expect(aoMudar).toHaveBeenCalledTimes(2);

    limpar();
  });
});
