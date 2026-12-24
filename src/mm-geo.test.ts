import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { BOM_UTF8 } from "./csv";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";
import { hashCompararEstados, hashCompararMM } from "./comparar-mm-rotas";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  agregarRegioesDeUfs,
  agrupar,
  atalhoCompararTopCidadesMM,
  botaoCidadeAleatoriaMM,
  botaoEstadoAleatorioMM,
  botaoModeloAleatorioMM,
  botaoSortearDueloCidadesMM,
  botaoSortearDueloEstadosMM,
  botaoSortearDueloModelosMM,
  cidadesDoRanking,
  cidadesElegiveisSorteioMM,
  csvCidadesMM,
  csvRegioesMM,
  direcaoPadraoColunaCidadesMM,
  direcaoPadraoColunaGeoMM,
  direcaoPadraoColunaModelosMM,
  ehColunaOrdemCidadesMM,
  ehColunaOrdemGeoMM,
  ehColunaOrdemModelosMM,
  ehRotaMmCidades,
  ehRotaMmMarca,
  ehRotaMmModelo,
  filtrarCidadesMM,
  formatarOrdMmCidades,
  formatarOrdMmModelos,
  gruposComRegistroGeoMM,
  hashMmCidades,
  htmlComGeoMais,
  htmlFiltroRapidoBuscaCidadesMM,
  htmlNomeMunicipioMm,
  htmlSorteiosModelosMarcaMM,
  lerBuscaMmCidades,
  LIMITE_GEO_VISIVEL,
  MIN_ITENS_FILTRO_RAPIDO_CIDADES_MM,
  partirGeoVisivel,
  lerOrdMmCidades,
  lerOrdMmModelos,
  linkCompararTopCidadesMM,
  linkCompararTopEstadosMM,
  linkCompararTopModelos,
  linkCompararTopRegioesMM,
  linhaCidadeMM,
  linhaGeoDeGrupo,
  linhaGeoDeRegiao,
  modelosElegiveisSorteioMM,
  montarGeografia,
  nomeArquivoCsvCidadesMM,
  nomeArquivoCsvRegioesMM,
  slugBuscaMmCidades,
  ORDEM_CIDADES_MM_PADRAO,
  ORDEM_GEO_MM_PADRAO,
  ORDEM_MODELOS_MM_PADRAO,
  ORDENS_GRUPOS_MM,
  ordemCidadesMMDeAria,
  ordemGruposDeGeoMM,
  ordemModelosMMDeAria,
  ordenarCidadesMM,
  ordenarGruposMM,
  ordenarGruposPorGeoMM,
  ordenarLinhasGeoMM,
  ordenarLinhasModelosMM,
  ordenarRegioesMM,
  ordenarRegioesPorGeoMM,
  pathMmCidades,
  porRegiao,
  porUf,
  proximaOrdemCidadesMM,
  proximaOrdemGeoMM,
  proximaOrdemModelosMM,
  rotuloCompararTopCidadesMM,
  rotuloCompararTopEstadosMM,
  rotuloCompararTopModelos,
  rotuloCompararTopRegioesMM,
  rotuloGeoMais,
  sincronizarUrlMmCidades,
  somarCidades,
  sortearCidadeMM,
  sortearDueloCidadesMM,
  sortearDueloEstadosMM,
  sortearDueloModelosMM,
  sortearEstadoMM,
  sortearModeloMM,
  temEstadosParaAleatoriaMM,
  temEstadosParaDueloMM,
  temFiltroRapidoCidadesMM,
  temModelosParaAleatoriaMM,
  temModelosParaDueloMM,
  temOrdMmCidadesValido,
  textoContagemCidadesMM,
  ufsDistintasEstadosMM,
  valorBarraGeoMM,
  valorBarraGrupoMM,
  valorBarraRegiaoMM,
} from "./mm-geo";
import type {
  Grupo,
  LinhaCidadeMM,
  LinhaGeoMM,
  LinhaModeloMarcaMM,
  RegiaoMM,
} from "./mm-geo";
import { hashEstado, hashModelo, lerRota } from "./rotas";

const dados = {
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "1100015": { nome: "Alta Floresta", uf: "RO", populacao: 100 },
    "3500105": { nome: "Adamantina", uf: "SP", populacao: 200 },
  },
  frota: {
    colunas: ["TOTAL", "AUTOMOVEL"],
    municipios: {
      "3550308": [500, 1],
      "1100015": [50, 1],
      "3500105": [100, 1],
    },
  },
} as never;

function g(
  chave: string,
  qtd: number,
  frota: number,
  populacao: number,
): Grupo {
  return { chave, qtd, frota, populacao, comVeiculo: qtd > 0 ? 1 : 0 };
}

const nomes: Record<string, string> = {
  SP: "São Paulo",
  RJ: "Rio de Janeiro",
  MG: "Minas Gerais",
  AC: "Acre",
  RR: "Roraima",
};

const ctx = {
  shareBr: 0.1,
  nome: (k: string) => nomes[k] ?? k,
};

describe("mm-geo", () => {
  const geo = montarGeografia(dados);

  it("ordena os municípios por código (posição dos arquivos de marca)", () => {
    expect(geo.codigos).toEqual(["1100015", "3500105", "3550308"]);
    expect(geo.frota).toEqual([50, 100, 500]);
  });

  it("soma listas de cidades", () => {
    expect([
      ...somarCidades([
        [
          [0, 1],
          [2, 5],
        ],
        [[2, 3]],
      ]),
    ]).toEqual([
      [0, 1],
      [2, 8],
    ]);
  });

  it("agrupa por UF e região com a frota de todos os municípios", () => {
    const por = new Map([[2, 10]]);
    const ufs = agrupar(geo, por, porUf(geo));
    expect(ufs).toEqual([
      { chave: "SP", qtd: 10, frota: 600, populacao: 1200, comVeiculo: 1 },
      { chave: "RO", qtd: 0, frota: 50, populacao: 100, comVeiculo: 0 },
    ]);
    expect(agrupar(geo, por, porRegiao(geo)).map((g) => g.chave)).toEqual([
      "Sudeste",
      "Norte",
    ]);
  });

  it("calcula por mil e participação das cidades", () => {
    const [c] = cidadesDoRanking(geo, new Map([[1, 20]]));
    expect(c).toMatchObject({
      codigo: "3500105",
      qtd: 20,
      porMil: 100,
      participacao: 0.2,
    });
  });
});

describe("ordenarGruposMM", () => {
  const lista = [
    g("SP", 100, 1000, 10_000), // pct 0.10, porMil 10, vs 1.0
    g("RJ", 80, 500, 4_000), // pct 0.16, porMil 20, vs 1.6
    g("MG", 100, 2000, 20_000), // pct 0.05, porMil 5, vs 0.5
    g("AC", 50, 0, 1_000), // sem frota
    g("RR", 40, 200, 0), // sem população
  ];

  it("lista as 5 ordens disponíveis", () => {
    expect(ORDENS_GRUPOS_MM.map((o) => o.valor)).toEqual([
      "qtd",
      "pct-frota",
      "por-mil",
      "vs-brasil",
      "nome",
    ]);
  });

  it("qtd: maior quantidade primeiro; empate por chave", () => {
    expect(ordenarGruposMM(lista, "qtd", ctx).map((x) => x.chave)).toEqual([
      "MG",
      "SP",
      "RJ",
      "AC",
      "RR",
    ]);
  });

  it("pct-frota: maior qtd/frota; sem frota no fim", () => {
    // RR 0.20, RJ 0.16, SP 0.10, MG 0.05, AC sem frota
    expect(
      ordenarGruposMM(lista, "pct-frota", ctx).map((x) => x.chave),
    ).toEqual(["RR", "RJ", "SP", "MG", "AC"]);
  });

  it("por-mil: maior (qtd/pop)*1000; sem população no fim", () => {
    // AC 50, RJ 20, SP 10, MG 5, RR sem população
    expect(ordenarGruposMM(lista, "por-mil", ctx).map((x) => x.chave)).toEqual([
      "AC",
      "RJ",
      "SP",
      "MG",
      "RR",
    ]);
  });

  it("vs-brasil: maior razão vs shareBr; nulos no fim", () => {
    // RR 2.0, RJ 1.6, SP 1.0, MG 0.5, AC sem frota
    expect(
      ordenarGruposMM(lista, "vs-brasil", ctx).map((x) => x.chave),
    ).toEqual(["RR", "RJ", "SP", "MG", "AC"]);
  });

  it("vs-brasil com shareBr 0: todos nulos, desempate por qtd", () => {
    expect(
      ordenarGruposMM(lista, "vs-brasil", { ...ctx, shareBr: 0 }).map(
        (x) => x.chave,
      ),
    ).toEqual(["MG", "SP", "RJ", "AC", "RR"]);
  });

  it("nome: A–Z em pt-BR; empate por qtd", () => {
    const empate = [g("SP", 10, 1, 1), g("RJ", 20, 1, 1), g("MG", 30, 1, 1)];
    expect(ordenarGruposMM(empate, "nome", ctx).map((x) => x.chave)).toEqual([
      "MG",
      "RJ",
      "SP",
    ]);
  });

  it("não muta a lista original", () => {
    const orig = lista.map((x) => x.chave);
    ordenarGruposMM(lista, "nome", ctx);
    expect(lista.map((x) => x.chave)).toEqual(orig);
  });
});

describe("valorBarraGrupoMM", () => {
  const sp = g("SP", 100, 1000, 10_000);
  const semFrota = g("AC", 50, 0, 1_000);
  const shareBr = 0.1;

  it("qtd e nome usam a quantidade", () => {
    expect(valorBarraGrupoMM(sp, "qtd", shareBr)).toBe(100);
    expect(valorBarraGrupoMM(sp, "nome", shareBr)).toBe(100);
  });

  it("pct-frota, por-mil e vs-brasil usam a métrica", () => {
    expect(valorBarraGrupoMM(sp, "pct-frota", shareBr)).toBeCloseTo(0.1);
    expect(valorBarraGrupoMM(sp, "por-mil", shareBr)).toBeCloseTo(10);
    expect(valorBarraGrupoMM(sp, "vs-brasil", shareBr)).toBeCloseTo(1);
  });

  it("métrica sem base vira 0 na barra", () => {
    expect(valorBarraGrupoMM(semFrota, "pct-frota", shareBr)).toBe(0);
    expect(valorBarraGrupoMM(semFrota, "vs-brasil", shareBr)).toBe(0);
    expect(valorBarraGrupoMM(g("RR", 1, 10, 0), "por-mil", shareBr)).toBe(0);
  });
});

describe("linkCompararTopModelos", () => {
  it("null com 0 ou 1 modelo", () => {
    expect(linkCompararTopModelos("volkswagen", [])).toBeNull();
    expect(linkCompararTopModelos("volkswagen", [{ slug: "gol" }])).toBeNull();
  });

  it("2 modelos", () => {
    expect(
      linkCompararTopModelos("volkswagen", [
        { slug: "gol" },
        { slug: "fusca" },
      ]),
    ).toBe("#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca");
    expect(rotuloCompararTopModelos(2)).toBe("Comparar 2 modelos");
  });

  it("3 ou mais: só os 3 primeiros", () => {
    expect(
      linkCompararTopModelos("volkswagen", [
        { slug: "gol" },
        { slug: "fusca" },
        { slug: "fox" },
        { slug: "polo" },
      ]),
    ).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca,volkswagen/fox",
    );
    expect(rotuloCompararTopModelos(4)).toBe("Comparar top 3 modelos");
  });
});

describe("linkCompararTopEstadosMM", () => {
  const lista = [
    g("SP", 100, 1000, 10_000), // pct 0.10, porMil 10, vs 1.0
    g("RJ", 80, 500, 4_000), // pct 0.16, porMil 20, vs 1.6
    g("MG", 100, 2000, 20_000), // pct 0.05, porMil 5, vs 0.5
    g("AC", 50, 0, 1_000), // sem frota
    g("RR", 40, 200, 0), // sem população
  ];
  const alvoTotal = 100;
  const frotaBr = 1000; // shareBr = 0.1

  it("null com menos de 2 estados", () => {
    expect(linkCompararTopEstadosMM([], "qtd", alvoTotal, frotaBr)).toBeNull();
    expect(
      linkCompararTopEstadosMM([g("SP", 1, 1, 1)], "qtd", alvoTotal, frotaBr),
    ).toBeNull();
  });

  it("2 estados: n = 2", () => {
    const r = linkCompararTopEstadosMM(
      [g("SP", 10, 1, 1), g("RJ", 5, 1, 1)],
      "qtd",
      alvoTotal,
      frotaBr,
    );
    expect(r).toEqual({
      href: "#/comparar/estados?itens=SP,RJ",
      n: 2,
    });
    expect(rotuloCompararTopEstadosMM(2)).toBe("Comparar top 2 estados");
  });

  it("3+: n = 3; hash muda conforme a ordenação", () => {
    const qtd = linkCompararTopEstadosMM(lista, "qtd", alvoTotal, frotaBr);
    expect(qtd).toEqual({
      href: "#/comparar/estados?itens=MG,SP,RJ",
      n: 3,
    });

    const porMil = linkCompararTopEstadosMM(
      lista,
      "por-mil",
      alvoTotal,
      frotaBr,
    );
    expect(porMil).toEqual({
      href: "#/comparar/estados?itens=AC,RJ,SP",
      n: 3,
    });

    const razao = linkCompararTopEstadosMM(
      lista,
      "vs-brasil",
      alvoTotal,
      frotaBr,
    );
    expect(razao).toEqual({
      href: "#/comparar/estados?itens=RR,RJ,SP",
      n: 3,
    });

    const pctFrota = linkCompararTopEstadosMM(
      lista,
      "pct-frota",
      alvoTotal,
      frotaBr,
    );
    expect(pctFrota).toEqual({
      href: "#/comparar/estados?itens=RR,RJ,SP",
      n: 3,
    });

    expect(qtd!.href).not.toBe(porMil!.href);
    expect(qtd!.href).not.toBe(razao!.href);
    expect(rotuloCompararTopEstadosMM(5)).toBe("Comparar top 3 estados");
  });
});

describe("linkCompararTopCidadesMM", () => {
  it("null com 0 ou 1 cidade", () => {
    expect(linkCompararTopCidadesMM([])).toBeNull();
    expect(linkCompararTopCidadesMM([{ codigo: "3550308" }])).toBeNull();
  });

  it("2 cidades: n = 2", () => {
    expect(
      linkCompararTopCidadesMM([{ codigo: "3550308" }, { codigo: "3304557" }]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557",
      n: 2,
    });
    expect(rotuloCompararTopCidadesMM(2)).toBe("Comparar top 2 cidades");
  });

  it("3+: só os 3 primeiros códigos", () => {
    expect(
      linkCompararTopCidadesMM([
        { codigo: "3550308" },
        { codigo: "3304557" },
        { codigo: "2304400" },
        { codigo: "4106902" },
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557,2304400",
      n: 3,
    });
    expect(rotuloCompararTopCidadesMM(4)).toBe("Comparar top 3 cidades");
  });
});

describe("atalhoCompararTopCidadesMM", () => {
  const linhas: LinhaCidadeMM[] = [
    {
      id: "4106902",
      nome: "Curitiba",
      uf: "PR",
      qtd: 90,
      porMil: 9,
      pct: 0.18,
    },
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10,
      pct: 0.2,
    },
    {
      id: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      qtd: 50,
      porMil: 12,
      pct: 0.1,
    },
    {
      id: "4209102",
      nome: "Joinville",
      uf: "SC",
      qtd: 70,
      porMil: 8,
      pct: 0.14,
    },
    {
      id: "4314902",
      nome: "Porto Alegre",
      uf: "RS",
      qtd: 60,
      porMil: 7,
      pct: 0.12,
    },
  ];

  it("null / oculto com 0 ou 1 linha", () => {
    expect(atalhoCompararTopCidadesMM([])).toBeNull();
    expect(atalhoCompararTopCidadesMM([{ id: "3550308" }])).toBeNull();
    expect(atalhoCompararTopCidadesMM([{ codigo: "3550308" }])).toBeNull();
  });

  it("2 cidades: rótulo Comparar top 2 cidades", () => {
    expect(
      atalhoCompararTopCidadesMM([{ id: "3550308" }, { codigo: "3304557" }]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557",
      rotulo: "Comparar top 2 cidades",
    });
  });

  it("3+: rótulo Comparar top 3 cidades e só os 3 primeiros", () => {
    expect(
      atalhoCompararTopCidadesMM([
        { id: "3550308" },
        { id: "3304557" },
        { id: "2304400" },
        { id: "4106902" },
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557,2304400",
      rotulo: "Comparar top 3 cidades",
    });
  });

  it("atualiza conforme filtro e ordenação ativos", () => {
    const filtradas = filtrarCidadesMM(linhas, "SC");
    const porQtd = ordenarCidadesMM(filtradas, {
      coluna: "qtd",
      direcao: "desc",
    });
    expect(atalhoCompararTopCidadesMM(porQtd)).toEqual({
      href: "#/comparar?cidades=4209102,4205407",
      rotulo: "Comparar top 2 cidades",
    });

    const porNome = ordenarCidadesMM(filtradas, {
      coluna: "nome",
      direcao: "asc",
    });
    expect(atalhoCompararTopCidadesMM(porNome)).toEqual({
      href: "#/comparar?cidades=4205407,4209102",
      rotulo: "Comparar top 2 cidades",
    });

    const top3 = ordenarCidadesMM(linhas, { coluna: "qtd", direcao: "desc" });
    expect(atalhoCompararTopCidadesMM(top3)).toEqual({
      href: "#/comparar?cidades=3550308,4106902,4209102",
      rotulo: "Comparar top 3 cidades",
    });

    expect(
      atalhoCompararTopCidadesMM(filtrarCidadesMM(linhas, "xyzzy")),
    ).toBeNull();
  });

  it("lista já sob ?com_modelo=1: atalho usa a ordem recebida e CSV preserva o sufixo", () => {
    // Recorte típico de marca com com_modelo=1 (totais sem "Sem modelo informado").
    const comModelo: LinhaCidadeMM[] = [
      {
        id: "3550308",
        nome: "São Paulo",
        uf: "SP",
        qtd: 80,
        porMil: 8,
        pct: 0.16,
      },
      {
        id: "4106902",
        nome: "Curitiba",
        uf: "PR",
        qtd: 70,
        porMil: 7,
        pct: 0.14,
      },
      {
        id: "3304557",
        nome: "Rio de Janeiro",
        uf: "RJ",
        qtd: 60,
        porMil: 6,
        pct: 0.12,
      },
    ];
    const ordenadas = ordenarCidadesMM(comModelo, {
      coluna: "qtd",
      direcao: "desc",
    });
    expect(atalhoCompararTopCidadesMM(ordenadas)).toEqual({
      href: "#/comparar?cidades=3550308,4106902,3304557",
      rotulo: "Comparar top 3 cidades",
    });
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "marca",
        marcaSlug: "volkswagen",
        comModelo: true,
      }),
    ).toBe("quantos-carros-marca-volkswagen-cidades-com-modelo.csv");
  });
});

describe("sortearCidadeMM / botaoCidadeAleatoriaMM", () => {
  const linhas: LinhaCidadeMM[] = [
    {
      id: "4106902",
      nome: "Curitiba",
      uf: "PR",
      qtd: 90,
      porMil: 9,
      pct: 0.18,
    },
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10,
      pct: 0.2,
    },
    {
      id: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      qtd: 50,
      porMil: 12,
      pct: 0.1,
    },
    {
      id: "4209102",
      nome: "Joinville",
      uf: "SC",
      qtd: 70,
      porMil: 8,
      pct: 0.14,
    },
    {
      id: "4314902",
      nome: "Porto Alegre",
      uf: "RS",
      qtd: 60,
      porMil: 7,
      pct: 0.12,
    },
  ];

  it("null / botão oculto com 0 municípios", () => {
    expect(sortearCidadeMM([])).toBeNull();
    expect(botaoCidadeAleatoriaMM([])).toBe("");
  });

  it("1 município: hash #/municipio/<ibge> e botão visível", () => {
    const uma = [{ id: "3550308", nome: "São Paulo" }];
    expect(sortearCidadeMM(uma, () => 0)).toBe("#/municipio/3550308-sao-paulo");
    expect(sortearCidadeMM(uma)).toMatch(/^#\/municipio\/3550308/);
    const btn = botaoCidadeAleatoriaMM(uma);
    expect(btn).toContain("Cidade aleatória");
    expect(btn).toContain("data-mm-cid-aleatoria");
    expect(btn).toContain('class="copiar-link"');
    expect(btn).toContain("deste recorte");
  });

  it("aceita codigo (CidadeNoRanking) e ignora duplicatas / código vazio", () => {
    expect(
      cidadesElegiveisSorteioMM([
        { id: "3550308", nome: "São Paulo" },
        { codigo: "3550308", nome: "São Paulo" },
        { id: "  ", nome: "Vazio" },
        { codigo: "", nome: "Sem código" },
      ]),
    ).toEqual([{ codigo: "3550308", nome: "São Paulo" }]);
    expect(
      sortearCidadeMM([
        { codigo: "3550308", nome: "São Paulo" },
        { codigo: "3550308", nome: "São Paulo" },
      ]),
    ).toMatch(/^#\/municipio\/3550308/);
  });

  it("respeita o recorte filtrado atual (busca / UF / ordem)", () => {
    const filtradas = filtrarCidadesMM(linhas, "SC");
    expect(filtradas.map((l) => l.id)).toEqual(["4205407", "4209102"]);
    for (let n = 0; n < 20; n++) {
      const hash = sortearCidadeMM(filtradas);
      expect(hash).toMatch(/^#\/municipio\/(4205407|4209102)/);
    }
    const hashFiltro = sortearCidadeMM(filtradas, () => 0);
    expect(hashFiltro).toBe("#/municipio/4205407-florianopolis");
    expect(botaoCidadeAleatoriaMM(filtradas)).toContain(
      "data-mm-cid-aleatoria",
    );

    const uma = filtrarCidadesMM(linhas, "curitiba");
    expect(uma).toHaveLength(1);
    expect(sortearCidadeMM(uma, () => 0)).toBe("#/municipio/4106902-curitiba");
    expect(botaoCidadeAleatoriaMM(filtrarCidadesMM(linhas, "xyzzy"))).toBe("");
  });

  it("rng clampeado escolhe extremos de forma determinística", () => {
    const lista = [
      { id: "3550308", nome: "São Paulo" },
      { id: "3304557", nome: "Rio de Janeiro" },
      { id: "2304400", nome: "Fortaleza" },
    ];
    expect(sortearCidadeMM(lista, () => 0)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
    expect(sortearCidadeMM(lista, () => 0.9999)).toBe(
      "#/municipio/2304400-fortaleza",
    );
    expect(sortearCidadeMM(lista, () => 1)).toBe(
      "#/municipio/2304400-fortaleza",
    );
    expect(sortearCidadeMM(lista, () => -0.5)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
  });
});

describe("sortearDueloCidadesMM / botaoSortearDueloCidadesMM", () => {
  const linhas: LinhaCidadeMM[] = [
    {
      id: "4106902",
      nome: "Curitiba",
      uf: "PR",
      qtd: 90,
      porMil: 9,
      pct: 0.18,
    },
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10,
      pct: 0.2,
    },
    {
      id: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      qtd: 50,
      porMil: 12,
      pct: 0.1,
    },
    {
      id: "4209102",
      nome: "Joinville",
      uf: "SC",
      qtd: 70,
      porMil: 8,
      pct: 0.14,
    },
    {
      id: "4314902",
      nome: "Porto Alegre",
      uf: "RS",
      qtd: 60,
      porMil: 7,
      pct: 0.12,
    },
  ];

  it("null / botão oculto com 0 ou 1 município", () => {
    expect(sortearDueloCidadesMM([])).toBeNull();
    expect(botaoSortearDueloCidadesMM([])).toBe("");
    expect(
      sortearDueloCidadesMM([{ id: "3550308", nome: "São Paulo" }]),
    ).toBeNull();
    expect(
      botaoSortearDueloCidadesMM([{ id: "3550308", nome: "São Paulo" }]),
    ).toBe("");
    // Duplicatas não contam como 2 elegíveis.
    expect(
      sortearDueloCidadesMM([{ id: "3550308" }, { codigo: "3550308" }]),
    ).toBeNull();
  });

  it("2 códigos IBGE sempre distintos e rota #/comparar?cidades=…", () => {
    const lista = [
      { id: "3550308", nome: "São Paulo" },
      { id: "3304557", nome: "Rio de Janeiro" },
      { id: "2304400", nome: "Fortaleza" },
    ];
    const hash = sortearDueloCidadesMM(lista, () => 0);
    expect(hash).toBe("#/comparar?cidades=3550308,3304557");
    const [a, b] = (hash!.split("cidades=")[1] ?? "").split(",");
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a).not.toBe(b);

    for (let n = 0; n < 30; n++) {
      const h = sortearDueloCidadesMM(lista);
      expect(h).toMatch(/^#\/comparar\?cidades=\d{7},\d{7}$/);
      const partes = (h!.split("cidades=")[1] ?? "").split(",");
      expect(partes[0]).not.toBe(partes[1]);
      expect(lista.map((l) => l.id)).toContain(partes[0]);
      expect(lista.map((l) => l.id)).toContain(partes[1]);
    }
  });

  it("respeita o recorte filtrado atual (busca / UF)", () => {
    const filtradas = filtrarCidadesMM(linhas, "SC");
    expect(filtradas.length).toBe(2);
    for (let n = 0; n < 20; n++) {
      const h = sortearDueloCidadesMM(filtradas);
      expect(h).toMatch(/^#\/comparar\?cidades=\d{7},\d{7}$/);
      const [c1, c2] = (h!.split("cidades=")[1] ?? "").split(",");
      expect(c1).not.toBe(c2);
      for (const c of [c1!, c2!]) {
        expect(["4205407", "4209102"]).toContain(c);
      }
    }

    // Filtro estreito: 1 cidade → duelo oculto; Cidade aleatória continua.
    const uma = filtrarCidadesMM(linhas, "florian");
    expect(uma).toHaveLength(1);
    expect(sortearDueloCidadesMM(uma)).toBeNull();
    expect(botaoSortearDueloCidadesMM(uma)).toBe("");
    expect(botaoCidadeAleatoriaMM(uma)).toContain("data-mm-cid-aleatoria");
  });

  it("botão Sortear duelo com data-mm-cid-duelo e classe copiar-link", () => {
    const btn = botaoSortearDueloCidadesMM([
      { id: "3550308" },
      { id: "3304557" },
    ]);
    expect(btn).toBe(
      `<button type="button" class="copiar-link" data-mm-cid-duelo ` +
        `data-sortear-duelo title="Sortear dois municípios distintos deste recorte para comparar" ` +
        `aria-label="Sortear duelo entre duas cidades">Sortear duelo</button>`,
    );
  });

  it("página liga Cidade aleatória e Sortear duelo ao lado de Comparar top", () => {
    const pagina = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoCidadeAleatoriaMM");
    expect(pagina).toContain("botaoSortearDueloCidadesMM");
    expect(pagina).toContain("sortearCidadeMM");
    expect(pagina).toContain("sortearDueloCidadesMM");
    expect(pagina).toContain("data-mm-cid-aleatoria");
    expect(pagina).toContain("data-mm-cid-duelo");
    expect(pagina).toContain("atalhoCompararTopCidadesMM");
  });
});

describe("sortearEstadoMM / botaoEstadoAleatorioMM", () => {
  const marca = [g("SP", 100, 1000, 10_000), g("RJ", 80, 500, 4_000)];
  const modelo = [g("PR", 50, 200, 2_000), g("SC", 40, 150, 1_500)];

  it("null / botão oculto com 0 estados", () => {
    expect(sortearEstadoMM([])).toBeNull();
    expect(botaoEstadoAleatorioMM([])).toBe("");
    expect(temEstadosParaAleatoriaMM(0)).toBe(false);
    expect(temEstadosParaAleatoriaMM(1)).toBe(true);
  });

  it("1 estado: botão visível e rota #/estado/<UF>", () => {
    const uma = [{ uf: "sp" }];
    expect(sortearEstadoMM(uma, () => 0)).toBe(hashEstado("SP"));
    expect(sortearEstadoMM(uma, () => 0)).toBe("#/estado/SP");
    const html = botaoEstadoAleatorioMM(uma);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-mm-est-aleatoria");
    expect(html).toContain("Estado aleatório");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Estado aleatório deste recorte"');
  });

  it("aceita chave (Grupo) e uf; deduplica e ignora vazias", () => {
    expect(
      ufsDistintasEstadosMM([
        { chave: " sp " },
        { uf: "SP" },
        { chave: "" },
        { uf: "rj" },
      ]),
    ).toEqual(["SP", "RJ"]);
    expect(sortearEstadoMM([{ chave: "mg" }], () => 0)).toBe("#/estado/MG");
  });

  it("sorteia só UFs da lista (marca vs. modelo) e navega com hashEstado", () => {
    for (let n = 0; n < 30; n++) {
      const hash = sortearEstadoMM(marca)!;
      expect(hash.startsWith("#/estado/")).toBe(true);
      const uf = hash.slice("#/estado/".length);
      expect(["SP", "RJ"]).toContain(uf);
      expect(hash).toBe(hashEstado(uf));
    }
    expect(sortearEstadoMM(marca, () => 0)).toBe(hashEstado("SP"));

    for (let n = 0; n < 20; n++) {
      const hMarca = sortearEstadoMM(marca)!;
      expect(hMarca).not.toBe("#/estado/PR");
      expect(hMarca).not.toBe("#/estado/SC");
      const hModelo = sortearEstadoMM(modelo)!;
      expect(["#/estado/PR", "#/estado/SC"]).toContain(hModelo);
      expect(hModelo).not.toBe("#/estado/SP");
    }
  });

  it("rng clampeado escolhe extremos de forma determinística", () => {
    const lista = [{ chave: "SP" }, { chave: "RJ" }, { chave: "MG" }];
    expect(sortearEstadoMM(lista, () => 0)).toBe(hashEstado("SP"));
    expect(sortearEstadoMM(lista, () => 0.9999)).toBe(hashEstado("MG"));
    expect(sortearEstadoMM(lista, () => 1)).toBe(hashEstado("MG"));
    expect(sortearEstadoMM(lista, () => -0.5)).toBe(hashEstado("SP"));
  });
});

describe("sortearDueloEstadosMM / botaoSortearDueloEstadosMM", () => {
  const marca = [
    g("SP", 100, 1000, 10_000),
    g("RJ", 80, 500, 4_000),
    g("MG", 60, 400, 3_000),
  ];
  const modelo = [g("PR", 50, 200, 2_000), g("SC", 40, 150, 1_500)];

  it("null / botão oculto com 0 ou 1 estado", () => {
    expect(sortearDueloEstadosMM([])).toBeNull();
    expect(sortearDueloEstadosMM([{ chave: "SP" }])).toBeNull();
    expect(botaoSortearDueloEstadosMM([])).toBe("");
    expect(botaoSortearDueloEstadosMM([{ uf: "SP" }])).toBe("");
    expect(temEstadosParaDueloMM(0)).toBe(false);
    expect(temEstadosParaDueloMM(1)).toBe(false);
    expect(temEstadosParaDueloMM(2)).toBe(true);
    // Duplicatas não contam como 2 elegíveis.
    expect(sortearDueloEstadosMM([{ chave: "SP" }, { uf: "sp" }])).toBeNull();
  });

  it("2 UFs sempre distintas e rota #/comparar/estados?itens=…", () => {
    const linhas = [{ chave: "SP" }, { chave: "RJ" }, { chave: "MG" }];
    const hash = sortearDueloEstadosMM(linhas, () => 0);
    expect(hash).toBe(hashCompararEstados(["SP", "RJ"]));
    expect(hash).toMatch(/^#\/comparar\/estados\?itens=[A-Z]{2},[A-Z]{2}$/);

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloEstadosMM(linhas)!;
      expect(h.startsWith("#/comparar/estados?itens=")).toBe(true);
      const ufs = h.split("itens=")[1]!.split(",");
      expect(ufs).toHaveLength(2);
      expect(ufs[0]).not.toBe(ufs[1]);
      expect(["SP", "RJ", "MG"]).toContain(ufs[0]!);
      expect(["SP", "RJ", "MG"]).toContain(ufs[1]!);
      expect(h).toBe(hashCompararEstados(ufs));
    }

    expect(sortearDueloEstadosMM(linhas, () => 0.9999)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosMM(linhas, () => 1)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosMM(linhas, () => -0.5)).toBe(
      hashCompararEstados(["SP", "RJ"]),
    );
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloEstadosMM(linhas, () => seq[k++] ?? 0)).toBe(
      hashCompararEstados(["MG", "SP"]),
    );
  });

  it("respeita a lista da página (marca vs. modelo) e oculta duelo com < 2", () => {
    const setMarca = new Set(marca.map((c) => c.chave));
    const setModelo = new Set(modelo.map((c) => c.chave));

    for (let n = 0; n < 25; n++) {
      const hMarca = sortearDueloEstadosMM(marca)!;
      for (const uf of hMarca.split("itens=")[1]!.split(",")) {
        expect(setMarca.has(uf)).toBe(true);
        expect(setModelo.has(uf)).toBe(false);
      }
      const hModelo = sortearDueloEstadosMM(modelo)!;
      for (const uf of hModelo.split("itens=")[1]!.split(",")) {
        expect(setModelo.has(uf)).toBe(true);
        expect(setMarca.has(uf)).toBe(false);
      }
    }

    expect(sortearDueloEstadosMM([{ chave: "SP" }])).toBeNull();
    expect(botaoSortearDueloEstadosMM([{ chave: "SP" }])).toBe("");
    expect(botaoEstadoAleatorioMM([{ chave: "SP" }])).toContain(
      "data-mm-est-aleatoria",
    );
  });

  it("botão Sortear duelo com data-mm-est-duelo e classe copiar-link", () => {
    const html = botaoSortearDueloEstadosMM([{ chave: "SP" }, { chave: "RJ" }]);
    expect(html).toBe(
      `<button type="button" class="copiar-link" data-mm-est-duelo ` +
        `data-sortear-duelo title="Sortear dois estados distintos deste recorte para comparar" ` +
        `aria-label="Sortear duelo entre dois estados">Sortear duelo</button>`,
    );
  });

  it("página liga Estado aleatório e Sortear duelo na barra de estados (marca e modelo)", () => {
    const pagina = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoEstadoAleatorioMM");
    expect(pagina).toContain("botaoSortearDueloEstadosMM");
    expect(pagina).toContain("sortearEstadoMM");
    expect(pagina).toContain("sortearDueloEstadosMM");
    expect(pagina).toContain("data-mm-est-aleatoria");
    expect(pagina).toContain("data-mm-est-duelo");
    expect(pagina).toContain('"[data-mm-est-aleatoria]"');
    expect(pagina).toContain('"[data-mm-est-duelo]"');
    expect(pagina).toContain("sortearEstadoMM(c.ufs)");
    expect(pagina).toContain("sortearDueloEstadosMM(c.ufs)");
    expect(pagina).toContain("secaoGeografia(c, comModelo)");
    expect(pagina).toContain("secaoGeografia(c)");
    const idxCmp = pagina.indexOf("data-mm-uf-comparar");
    const idxAleatoria = pagina.indexOf("botaoEstadoAleatorioMM(c.ufs)");
    const idxDuelo = pagina.indexOf("botaoSortearDueloEstadosMM(c.ufs)");
    expect(idxCmp).toBeGreaterThan(-1);
    expect(idxAleatoria).toBeGreaterThan(-1);
    expect(idxDuelo).toBeGreaterThan(idxAleatoria);
  });
});

describe("sortearModeloMM / botaoModeloAleatorioMM", () => {
  const marca = "volkswagen";
  const linha = (id: string, nome: string) => ({ id, nome });

  it("exclui Sem modelo informado mesmo com lista no estilo ?com_modelo=0", () => {
    const comSem = [
      linha(SLUG_SEM_MODELO_INFORMADO, NOME_SEM_MODELO_INFORMADO),
      linha("gol", "Gol"),
      linha("fox", "Fox"),
    ];
    const elegiveis = modelosElegiveisSorteioMM(comSem);
    expect(elegiveis).toHaveLength(2);
    expect(elegiveis.every((m) => m.slug !== SLUG_SEM_MODELO_INFORMADO)).toBe(
      true,
    );

    for (let n = 0; n < 25; n++) {
      const um = sortearModeloMM(marca, comSem)!;
      expect(um).toMatch(/^#\/modelo\/volkswagen\/(gol|fox)$/);
      expect(um).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(um).toBe(hashModelo(marca, um.slice(`#/modelo/${marca}/`.length)));

      const duelo = sortearDueloModelosMM(marca, comSem)!;
      expect(duelo).toMatch(/^#\/comparar\/modelos\?itens=/);
      expect(duelo).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      for (const chave of duelo.split("itens=")[1]!.split(",")) {
        expect(chave.split("/")[1]).not.toBe(SLUG_SEM_MODELO_INFORMADO);
      }
    }

    const soGenerico = [
      linha(SLUG_SEM_MODELO_INFORMADO, NOME_SEM_MODELO_INFORMADO),
    ];
    expect(sortearModeloMM(marca, soGenerico)).toBeNull();
    expect(sortearDueloModelosMM(marca, soGenerico)).toBeNull();
    expect(botaoModeloAleatorioMM(soGenerico)).toBe("");
    expect(botaoSortearDueloModelosMM(soGenerico)).toBe("");
    expect(htmlSorteiosModelosMarcaMM(soGenerico)).toBe("");
  });

  it("null / botão oculto com 0 modelos válidos; 1 modelo: só aleatório", () => {
    expect(sortearModeloMM(marca, [])).toBeNull();
    expect(botaoModeloAleatorioMM([])).toBe("");
    expect(temModelosParaAleatoriaMM(0)).toBe(false);
    expect(temModelosParaAleatoriaMM(1)).toBe(true);
    expect(temModelosParaDueloMM(0)).toBe(false);
    expect(temModelosParaDueloMM(1)).toBe(false);
    expect(temModelosParaDueloMM(2)).toBe(true);

    const um = [linha("gol", "Gol")];
    expect(sortearModeloMM(marca, um, () => 0)).toBe("#/modelo/volkswagen/gol");
    expect(sortearModeloMM(marca, um, () => 0)).toBe(hashModelo(marca, "gol"));
    expect(sortearDueloModelosMM(marca, um)).toBeNull();
    expect(botaoModeloAleatorioMM(um)).toContain("Modelo aleatório");
    expect(botaoModeloAleatorioMM(um)).toContain("data-mm-mod-aleatorio");
    expect(botaoModeloAleatorioMM(um)).toContain('class="copiar-link"');
    expect(botaoSortearDueloModelosMM(um)).toBe("");
    expect(htmlSorteiosModelosMarcaMM(um)).toContain("Modelo aleatório");
    expect(htmlSorteiosModelosMarcaMM(um)).not.toContain("Sortear duelo");
  });

  it("≥2 modelos: ambos os botões e navegação via hashModelo / hashCompararMM", () => {
    const linhas = [
      linha("gol", "Gol"),
      linha("fox", "Fox"),
      linha("voyage", "Voyage"),
    ];
    const html = htmlSorteiosModelosMarcaMM(linhas);
    expect(html).toContain("Modelo aleatório");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain("data-mm-mod-aleatorio");
    expect(html).toContain("data-mm-mod-duelo");
    expect(html).toContain("data-sortear-duelo");

    expect(sortearModeloMM(marca, linhas, () => 0)).toBe(
      hashModelo(marca, "gol"),
    );
    expect(sortearModeloMM(marca, linhas, () => 0.9999)).toBe(
      hashModelo(marca, "voyage"),
    );
    expect(sortearModeloMM(marca, linhas, () => 1)).toBe(
      hashModelo(marca, "voyage"),
    );
    expect(sortearModeloMM(marca, linhas, () => -0.5)).toBe(
      hashModelo(marca, "gol"),
    );

    expect(sortearDueloModelosMM(marca, linhas, () => 0)).toBe(
      hashCompararMM("modelos", ["volkswagen/gol", "volkswagen/fox"]),
    );
    expect(sortearDueloModelosMM(marca, linhas, () => 0)).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,volkswagen/fox",
    );

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloModelosMM(marca, linhas)!;
      const par = h.split("itens=")[1]!.split(",");
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
      expect(h).toBe(hashCompararMM("modelos", par));
      expect(h).not.toContain("com_modelo");
    }
  });

  it("respeita o filtro ativo: sorteia só entre o recorte filtrado", () => {
    const todas = [
      linha("gol", "Gol"),
      linha("fox", "Fox"),
      linha("polo", "Polo"),
      linha(SLUG_SEM_MODELO_INFORMADO, NOME_SEM_MODELO_INFORMADO),
    ];
    // Busca por "ol" → Gol e Polo (Sem modelo / Fox ficam de fora).
    const porOl = todas.filter((l) => /ol/i.test(l.nome));
    expect(modelosElegiveisSorteioMM(porOl).map((m) => m.slug)).toEqual([
      "gol",
      "polo",
    ]);

    for (let n = 0; n < 20; n++) {
      const um = sortearModeloMM(marca, porOl)!;
      expect(["#/modelo/volkswagen/gol", "#/modelo/volkswagen/polo"]).toContain(
        um,
      );
      expect(um).not.toBe("#/modelo/volkswagen/fox");
    }

    expect(sortearDueloModelosMM(marca, porOl, () => 0)).toBe(
      hashCompararMM("modelos", ["volkswagen/gol", "volkswagen/polo"]),
    );

    // Filtro deixa 1 válido → duelo some, aleatório permanece.
    const soGol = todas.filter((l) => l.id === "gol");
    expect(botaoModeloAleatorioMM(soGol)).toContain("data-mm-mod-aleatorio");
    expect(botaoSortearDueloModelosMM(soGol)).toBe("");
    expect(htmlSorteiosModelosMarcaMM(soGol)).not.toContain("Sortear duelo");

    // Filtro sem elegíveis → ambos ocultos.
    const soSem = todas.filter((l) => l.id === SLUG_SEM_MODELO_INFORMADO);
    expect(htmlSorteiosModelosMarcaMM(soSem)).toBe("");
  });

  it("botão Sortear duelo com data-mm-mod-duelo, copiar-link e aria", () => {
    const html = botaoSortearDueloModelosMM([
      linha("gol", "Gol"),
      linha("fox", "Fox"),
    ]);
    expect(html).toBe(
      `<button type="button" class="copiar-link" data-mm-mod-duelo ` +
        `data-sortear-duelo title="Sortear dois modelos distintos deste recorte para comparar" ` +
        `aria-label="Sortear duelo entre dois modelos">Sortear duelo</button>`,
    );
  });

  it("página liga Modelo aleatório e Sortear duelo na seção Modelos da marca", () => {
    const pagina = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("htmlSorteiosModelosMarcaMM");
    expect(pagina).toContain("sortearModeloMM");
    expect(pagina).toContain("sortearDueloModelosMM");
    expect(pagina).toContain("data-mm-mod-aleatorio");
    expect(pagina).toContain("data-mm-mod-duelo");
    expect(pagina).toContain("data-mm-modelos-sorteios");
    expect(pagina).toContain('"[data-mm-mod-aleatorio]"');
    expect(pagina).toContain('"[data-mm-mod-duelo]"');
    expect(pagina).toContain("data-mm-modelos-secao");
    expect(pagina).toContain("pintarSorteios");
    expect(pagina).toContain("linhasSorteio");
    const idxCmp = pagina.indexOf("data-mm-modelos-comparar");
    const idxSorteios = pagina.indexOf("data-mm-modelos-sorteios");
    expect(idxCmp).toBeGreaterThan(-1);
    expect(idxSorteios).toBeGreaterThan(idxCmp);
  });
});

describe("agregarRegioesDeUfs", () => {
  const ufs = [
    g("SP", 60, 600, 12_000), // Sudeste
    g("RJ", 40, 400, 8_000), // Sudeste
    g("PR", 20, 200, 4_000), // Sul
    g("BA", 10, 100, 2_000), // Nordeste
    g("AM", 0, 50, 1_000), // Norte zerada na marca
    g("GO", 0, 80, 1_500), // Centro-Oeste zerada na marca
  ];
  const totalAlvo = 130; // 60+40+20+10

  it("sempre devolve as 5 regiões, com percentuais e por 100 mil", () => {
    const r = agregarRegioesDeUfs(ufs, totalAlvo);
    expect(r).toHaveLength(5);
    expect(r.map((x) => x.nome)).toEqual([
      "Sudeste",
      "Sul",
      "Nordeste",
      "Centro-Oeste",
      "Norte",
    ]);
    expect(r[0]).toEqual({
      nome: "Sudeste",
      slug: "sudeste",
      total: 100,
      populacao: 20_000,
      frota: 1_000,
      por100Mil: (100 / 20_000) * 100_000,
      pct: 100 / 130,
      ufsComRegistro: 2,
    });
    expect(r[1]).toMatchObject({
      nome: "Sul",
      slug: "sul",
      total: 20,
      populacao: 4_000,
      frota: 200,
      por100Mil: 500,
      pct: 20 / 130,
      ufsComRegistro: 1,
    });
    expect(r[2]).toMatchObject({
      nome: "Nordeste",
      total: 10,
      por100Mil: 500,
      pct: 10 / 130,
      ufsComRegistro: 1,
    });
  });

  it("mantém regiões zeradas com população/frota dos estados", () => {
    const r = agregarRegioesDeUfs(ufs, totalAlvo);
    const norte = r.find((x) => x.slug === "norte")!;
    const co = r.find((x) => x.slug === "centro-oeste")!;
    expect(norte).toMatchObject({
      total: 0,
      populacao: 1_000,
      frota: 50,
      por100Mil: 0,
      pct: 0,
      ufsComRegistro: 0,
    });
    expect(co).toMatchObject({
      total: 0,
      populacao: 1_500,
      frota: 80,
      por100Mil: 0,
      pct: 0,
      ufsComRegistro: 0,
    });
  });

  it("com totalAlvo 0, percentuais ficam 0 e ordem é por nome no empate", () => {
    const soZeros = [
      g("SP", 0, 10, 100),
      g("PR", 0, 10, 100),
      g("BA", 0, 10, 100),
      g("AM", 0, 10, 100),
      g("GO", 0, 10, 100),
    ];
    const r = agregarRegioesDeUfs(soZeros, 0);
    expect(
      r.every((x) => x.total === 0 && x.pct === 0 && x.por100Mil === 0),
    ).toBe(true);
    expect(r.map((x) => x.nome)).toEqual([
      "Centro-Oeste",
      "Nordeste",
      "Norte",
      "Sudeste",
      "Sul",
    ]);
  });

  it("ignora UF desconhecida e não cria região extra", () => {
    const r = agregarRegioesDeUfs([g("SP", 5, 10, 100), g("XX", 99, 1, 1)], 5);
    expect(r).toHaveLength(5);
    expect(r.find((x) => x.slug === "sudeste")!.total).toBe(5);
    expect(r.reduce((a, x) => a + x.total, 0)).toBe(5);
  });
});

describe("ordenarRegioesMM / valorBarraRegiaoMM", () => {
  const regioes: RegiaoMM[] = [
    {
      nome: "Sudeste",
      slug: "sudeste",
      total: 100,
      populacao: 10_000,
      frota: 1_000,
      por100Mil: 1_000,
      pct: 0.5,
      ufsComRegistro: 4,
    },
    {
      nome: "Sul",
      slug: "sul",
      total: 80,
      populacao: 4_000,
      frota: 400,
      por100Mil: 2_000,
      pct: 0.4,
      ufsComRegistro: 3,
    },
    {
      nome: "Norte",
      slug: "norte",
      total: 20,
      populacao: 2_000,
      frota: 100,
      por100Mil: 1_000,
      pct: 0.1,
      ufsComRegistro: 2,
    },
  ];
  const shareBr = 0.1;

  it("ordena por quantidade e por 1.000 hab.", () => {
    expect(
      ordenarRegioesMM(regioes, "qtd", shareBr).map((r) => r.slug),
    ).toEqual(["sudeste", "sul", "norte"]);
    expect(
      ordenarRegioesMM(regioes, "por-mil", shareBr).map((r) => r.slug),
    ).toEqual(["sul", "sudeste", "norte"]);
  });

  it("barra acompanha a métrica ativa", () => {
    expect(valorBarraRegiaoMM(regioes[0]!, "qtd", shareBr)).toBe(100);
    expect(valorBarraRegiaoMM(regioes[1]!, "por-mil", shareBr)).toBe(20);
  });
});

describe("linkCompararTopRegioesMM", () => {
  const regioes: RegiaoMM[] = [
    {
      nome: "Sudeste",
      slug: "sudeste",
      total: 100,
      populacao: 1,
      frota: 1,
      por100Mil: 1,
      pct: 0.5,
      ufsComRegistro: 4,
    },
    {
      nome: "Sul",
      slug: "sul",
      total: 50,
      populacao: 1,
      frota: 1,
      por100Mil: 1,
      pct: 0.25,
      ufsComRegistro: 3,
    },
    {
      nome: "Nordeste",
      slug: "nordeste",
      total: 30,
      populacao: 1,
      frota: 1,
      por100Mil: 1,
      pct: 0.15,
      ufsComRegistro: 2,
    },
    {
      nome: "Norte",
      slug: "norte",
      total: 0,
      populacao: 1,
      frota: 1,
      por100Mil: 0,
      pct: 0,
      ufsComRegistro: 0,
    },
    {
      nome: "Centro-Oeste",
      slug: "centro-oeste",
      total: 20,
      populacao: 1,
      frota: 1,
      por100Mil: 1,
      pct: 0.1,
      ufsComRegistro: 1,
    },
  ];

  it("null com menos de 2 regiões com frota > 0", () => {
    expect(linkCompararTopRegioesMM([])).toBeNull();
    expect(
      linkCompararTopRegioesMM([
        { ...regioes[0]!, total: 0 },
        { ...regioes[1]!, total: 0 },
      ]),
    ).toBeNull();
    expect(
      linkCompararTopRegioesMM([{ ...regioes[0]! }, { ...regioes[3]! }]),
    ).toBeNull();
  });

  it("compara top 2 ou 3, ignorando zeradas", () => {
    expect(
      linkCompararTopRegioesMM([regioes[0]!, regioes[1]!, regioes[3]!], "qtd"),
    ).toEqual({
      href: "#/comparar/regioes?itens=sudeste,sul",
      n: 2,
    });
    expect(linkCompararTopRegioesMM(regioes, "qtd")).toEqual({
      href: "#/comparar/regioes?itens=sudeste,sul,nordeste",
      n: 3,
    });
    expect(rotuloCompararTopRegioesMM(2)).toBe("Comparar top 2 regiões");
    expect(rotuloCompararTopRegioesMM(3)).toBe("Comparar top 3 regiões");
  });
});

describe("ordenarLinhasGeoMM / proximaOrdemGeoMM", () => {
  const linhas: LinhaGeoMM[] = [
    { id: "SP", nome: "São Paulo", total: 100, pct: 0.5, por100k: 800 },
    { id: "RJ", nome: "Rio de Janeiro", total: 80, pct: 0.4, por100k: 1200 },
    { id: "MG", nome: "Minas Gerais", total: 100, pct: 0.5, por100k: 400 },
    { id: "AC", nome: "Acre", total: 20, pct: 0.1, por100k: 2000 },
  ];

  const ids = (ordem: Parameters<typeof ordenarLinhasGeoMM>[1]) =>
    ordenarLinhasGeoMM(linhas, ordem).map((l) => l.id);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemGeoMM("total")).toBe(true);
    expect(ehColunaOrdemGeoMM("qtd")).toBe(false);
    expect(direcaoPadraoColunaGeoMM("nome")).toBe("asc");
    expect(direcaoPadraoColunaGeoMM("total")).toBe("desc");
    expect(direcaoPadraoColunaGeoMM("pct")).toBe("desc");
    expect(direcaoPadraoColunaGeoMM("por100k")).toBe("desc");
    expect(ORDEM_GEO_MM_PADRAO).toEqual({ coluna: "total", direcao: "desc" });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemGeoMM(ORDEM_GEO_MM_PADRAO, "por100k");
    expect(a).toEqual({ coluna: "por100k", direcao: "desc" });
    expect(proximaOrdemGeoMM(a, "por100k")).toEqual({
      coluna: "por100k",
      direcao: "asc",
    });
    expect(proximaOrdemGeoMM(a, "nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    const n = proximaOrdemGeoMM(ORDEM_GEO_MM_PADRAO, "nome");
    expect(n).toEqual({ coluna: "nome", direcao: "asc" });
    expect(proximaOrdemGeoMM(n, "nome")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
  });

  it("total desc/asc com desempate por id", () => {
    // SP e MG empatam em 100 → desempate id A–Z: MG, SP
    expect(ids({ coluna: "total", direcao: "desc" })).toEqual([
      "MG",
      "SP",
      "RJ",
      "AC",
    ]);
    expect(ids({ coluna: "total", direcao: "asc" })).toEqual([
      "AC",
      "RJ",
      "MG",
      "SP",
    ]);
  });

  it("pct desc/asc (mesmo empate total→id)", () => {
    expect(ids({ coluna: "pct", direcao: "desc" })).toEqual([
      "MG",
      "SP",
      "RJ",
      "AC",
    ]);
    expect(ids({ coluna: "pct", direcao: "asc" })).toEqual([
      "AC",
      "RJ",
      "MG",
      "SP",
    ]);
  });

  it("por100k desc/asc", () => {
    expect(ids({ coluna: "por100k", direcao: "desc" })).toEqual([
      "AC",
      "RJ",
      "SP",
      "MG",
    ]);
    expect(ids({ coluna: "por100k", direcao: "asc" })).toEqual([
      "MG",
      "SP",
      "RJ",
      "AC",
    ]);
  });

  it("nome A–Z / Z–A; empate por total desc", () => {
    expect(ids({ coluna: "nome", direcao: "asc" })).toEqual([
      "AC",
      "MG",
      "RJ",
      "SP",
    ]);
    expect(ids({ coluna: "nome", direcao: "desc" })).toEqual([
      "SP",
      "RJ",
      "MG",
      "AC",
    ]);
    const empate: LinhaGeoMM[] = [
      { id: "b", nome: "X", total: 1, pct: 0, por100k: 0 },
      { id: "a", nome: "X", total: 9, pct: 0, por100k: 0 },
    ];
    expect(
      ordenarLinhasGeoMM(empate, { coluna: "nome", direcao: "asc" }).map(
        (l) => l.id,
      ),
    ).toEqual(["a", "b"]);
  });

  it("não muta a lista original", () => {
    const orig = linhas.map((l) => l.id);
    ordenarLinhasGeoMM(linhas, { coluna: "por100k", direcao: "asc" });
    expect(linhas.map((l) => l.id)).toEqual(orig);
  });

  it("adapters de Grupo e RegiaoMM + barras + mapa do seletor", () => {
    const grupo = g("SP", 50, 1000, 10_000);
    expect(linhaGeoDeGrupo(grupo, "São Paulo (SP)", 200)).toEqual({
      id: "SP",
      nome: "São Paulo (SP)",
      total: 50,
      pct: 0.25,
      por100k: 500,
    });
    const reg: RegiaoMM = {
      nome: "Sul",
      slug: "sul",
      total: 20,
      populacao: 4_000,
      frota: 200,
      por100Mil: 500,
      pct: 0.2,
      ufsComRegistro: 1,
    };
    expect(linhaGeoDeRegiao(reg)).toEqual({
      id: "sul",
      nome: "Sul",
      total: 20,
      pct: 0.2,
      por100k: 500,
    });
    const linha = linhaGeoDeGrupo(grupo, "SP", 50);
    expect(valorBarraGeoMM(linha, "nome")).toBe(50);
    expect(valorBarraGeoMM(linha, "total")).toBe(50);
    expect(valorBarraGeoMM(linha, "pct")).toBe(1);
    expect(valorBarraGeoMM(linha, "por100k")).toBe(500);
    expect(ordemGruposDeGeoMM({ coluna: "nome", direcao: "asc" })).toBe("nome");
    expect(ordemGruposDeGeoMM({ coluna: "por100k", direcao: "desc" })).toBe(
      "por-mil",
    );
    expect(ordemGruposDeGeoMM({ coluna: "pct", direcao: "desc" })).toBe("qtd");
  });

  it("ordenarGruposPorGeoMM e ordenarRegioesPorGeoMM", () => {
    const ufs = [
      g("SP", 100, 1000, 10_000),
      g("RJ", 80, 500, 4_000),
      g("AC", 50, 100, 1_000),
    ];
    expect(
      ordenarGruposPorGeoMM(
        ufs,
        { coluna: "por100k", direcao: "desc" },
        230,
        (k) => nomes[k] ?? k,
      ).map((x) => x.chave),
    ).toEqual(["AC", "RJ", "SP"]);
    const regs = agregarRegioesDeUfs(ufs, 230);
    expect(
      ordenarRegioesPorGeoMM(regs, { coluna: "nome", direcao: "asc" }).map(
        (r) => r.slug,
      ),
    ).toEqual(["centro-oeste", "nordeste", "norte", "sudeste", "sul"]);
  });
});

describe("ordenarLinhasModelosMM / proximaOrdemModelosMM", () => {
  const linhas: LinhaModeloMarcaMM[] = [
    { id: "gol", nome: "Gol", qtd: 100, pct: 0.5, idade: 12, ano: 2010 },
    { id: "fox", nome: "Fox", qtd: 80, pct: 0.4, idade: 8, ano: 2015 },
    { id: "golf", nome: "Golf", qtd: 100, pct: 0.5, idade: 15, ano: 2008 },
    { id: "up", nome: "Up", qtd: 20, pct: 0.1, idade: null, ano: null },
  ];

  const ids = (ordem: Parameters<typeof ordenarLinhasModelosMM>[1]) =>
    ordenarLinhasModelosMM(linhas, ordem).map((l) => l.id);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemModelosMM("qtd")).toBe(true);
    expect(ehColunaOrdemModelosMM("idade")).toBe(true);
    expect(ehColunaOrdemModelosMM("ano")).toBe(true);
    expect(ehColunaOrdemModelosMM("total")).toBe(false);
    expect(direcaoPadraoColunaModelosMM("nome")).toBe("asc");
    expect(direcaoPadraoColunaModelosMM("qtd")).toBe("desc");
    expect(direcaoPadraoColunaModelosMM("pct")).toBe("desc");
    expect(direcaoPadraoColunaModelosMM("idade")).toBe("desc");
    expect(direcaoPadraoColunaModelosMM("ano")).toBe("desc");
    expect(ORDEM_MODELOS_MM_PADRAO).toEqual({ coluna: "qtd", direcao: "desc" });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemModelosMM(ORDEM_MODELOS_MM_PADRAO, "idade");
    expect(a).toEqual({ coluna: "idade", direcao: "desc" });
    expect(proximaOrdemModelosMM(a, "idade")).toEqual({
      coluna: "idade",
      direcao: "asc",
    });
    expect(proximaOrdemModelosMM(a, "nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    const n = proximaOrdemModelosMM(ORDEM_MODELOS_MM_PADRAO, "nome");
    expect(n).toEqual({ coluna: "nome", direcao: "asc" });
    expect(proximaOrdemModelosMM(n, "nome")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
  });

  it("qtd desc/asc com desempate por id", () => {
    // gol e golf empatam em 100 → desempate id A–Z: gol, golf
    expect(ids({ coluna: "qtd", direcao: "desc" })).toEqual([
      "gol",
      "golf",
      "fox",
      "up",
    ]);
    expect(ids({ coluna: "qtd", direcao: "asc" })).toEqual([
      "up",
      "fox",
      "gol",
      "golf",
    ]);
  });

  it("pct desc/asc (mesmo empate qtd→id)", () => {
    expect(ids({ coluna: "pct", direcao: "desc" })).toEqual([
      "gol",
      "golf",
      "fox",
      "up",
    ]);
    expect(ids({ coluna: "pct", direcao: "asc" })).toEqual([
      "up",
      "fox",
      "gol",
      "golf",
    ]);
  });

  it("idade desc/asc; nulls no fim", () => {
    expect(ids({ coluna: "idade", direcao: "desc" })).toEqual([
      "golf",
      "gol",
      "fox",
      "up",
    ]);
    expect(ids({ coluna: "idade", direcao: "asc" })).toEqual([
      "fox",
      "gol",
      "golf",
      "up",
    ]);
  });

  it("ano desc/asc; nulls no fim", () => {
    expect(ids({ coluna: "ano", direcao: "desc" })).toEqual([
      "fox",
      "gol",
      "golf",
      "up",
    ]);
    expect(ids({ coluna: "ano", direcao: "asc" })).toEqual([
      "golf",
      "gol",
      "fox",
      "up",
    ]);
  });

  it("nome A–Z / Z–A; empate por qtd desc", () => {
    expect(ids({ coluna: "nome", direcao: "asc" })).toEqual([
      "fox",
      "gol",
      "golf",
      "up",
    ]);
    expect(ids({ coluna: "nome", direcao: "desc" })).toEqual([
      "up",
      "golf",
      "gol",
      "fox",
    ]);
    const empate: LinhaModeloMarcaMM[] = [
      { id: "b", nome: "X", qtd: 1, pct: 0, idade: 1, ano: 2000 },
      { id: "a", nome: "X", qtd: 9, pct: 0, idade: 1, ano: 2000 },
    ];
    expect(
      ordenarLinhasModelosMM(empate, { coluna: "nome", direcao: "asc" }).map(
        (l) => l.id,
      ),
    ).toEqual(["a", "b"]);
  });

  it("dois nulls empatam por qtd desc / id", () => {
    const comNull: LinhaModeloMarcaMM[] = [
      { id: "z", nome: "Z", qtd: 5, pct: 0.2, idade: null, ano: null },
      { id: "a", nome: "A", qtd: 9, pct: 0.3, idade: null, ano: null },
      { id: "m", nome: "M", qtd: 3, pct: 0.1, idade: 10, ano: 2010 },
    ];
    expect(
      ordenarLinhasModelosMM(comNull, {
        coluna: "idade",
        direcao: "desc",
      }).map((l) => l.id),
    ).toEqual(["m", "a", "z"]);
    expect(
      ordenarLinhasModelosMM(comNull, {
        coluna: "ano",
        direcao: "asc",
      }).map((l) => l.id),
    ).toEqual(["m", "a", "z"]);
  });

  it("não muta a lista original", () => {
    const orig = linhas.map((l) => l.id);
    ordenarLinhasModelosMM(linhas, { coluna: "idade", direcao: "asc" });
    expect(linhas.map((l) => l.id)).toEqual(orig);
  });

  it("ordemModelosMMDeAria interpreta DOM / CSV", () => {
    expect(ordemModelosMMDeAria("idade", "ascending")).toEqual({
      coluna: "idade",
      direcao: "asc",
    });
    expect(ordemModelosMMDeAria("ano", "descending")).toEqual({
      coluna: "ano",
      direcao: "desc",
    });
    expect(ordemModelosMMDeAria("nome", "none")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    expect(ordemModelosMMDeAria("xyz", "descending")).toEqual(
      ORDEM_MODELOS_MM_PADRAO,
    );
  });

  it("CSV na ordem ativa (nomes na sequência ordenada)", () => {
    const ordenadas = ordenarLinhasModelosMM(linhas, {
      coluna: "ano",
      direcao: "desc",
    });
    expect(ordenadas.map((l) => l.nome)).toEqual(["Fox", "Gol", "Golf", "Up"]);
    const csvLinhas = ordenadas.map(
      (l) => `Principais modelos;${l.nome};${l.qtd}`,
    );
    expect(csvLinhas[0]).toBe("Principais modelos;Fox;80");
    expect(csvLinhas[3]).toBe("Principais modelos;Up;20");
  });
});

describe("ordenarCidadesMM / proximaOrdemCidadesMM", () => {
  const linhas: LinhaCidadeMM[] = [
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10,
      pct: 0.2,
    },
    {
      id: "3304557",
      nome: "Rio de Janeiro",
      uf: "RJ",
      qtd: 80,
      porMil: 8,
      pct: 0.16,
    },
    {
      id: "2304400",
      nome: "Fortaleza",
      uf: "CE",
      qtd: 100,
      porMil: 20,
      pct: 0.25,
    },
    {
      id: "1100015",
      nome: "Alta Floresta D'Oeste",
      uf: "RO",
      qtd: 40,
      porMil: null,
      pct: 0.5,
    },
  ];

  const ids = (ordem: Parameters<typeof ordenarCidadesMM>[1]) =>
    ordenarCidadesMM(linhas, ordem).map((l) => l.id);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemCidadesMM("qtd")).toBe(true);
    expect(ehColunaOrdemCidadesMM("porMil")).toBe(true);
    expect(ehColunaOrdemCidadesMM("pct")).toBe(true);
    expect(ehColunaOrdemCidadesMM("uf")).toBe(true);
    expect(ehColunaOrdemCidadesMM("total")).toBe(false);
    expect(direcaoPadraoColunaCidadesMM("nome")).toBe("asc");
    expect(direcaoPadraoColunaCidadesMM("uf")).toBe("asc");
    expect(direcaoPadraoColunaCidadesMM("qtd")).toBe("desc");
    expect(direcaoPadraoColunaCidadesMM("porMil")).toBe("desc");
    expect(direcaoPadraoColunaCidadesMM("pct")).toBe("desc");
    expect(ORDEM_CIDADES_MM_PADRAO).toEqual({ coluna: "qtd", direcao: "desc" });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemCidadesMM(ORDEM_CIDADES_MM_PADRAO, "porMil");
    expect(a).toEqual({ coluna: "porMil", direcao: "desc" });
    expect(proximaOrdemCidadesMM(a, "porMil")).toEqual({
      coluna: "porMil",
      direcao: "asc",
    });
    expect(proximaOrdemCidadesMM(a, "nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    const n = proximaOrdemCidadesMM(ORDEM_CIDADES_MM_PADRAO, "uf");
    expect(n).toEqual({ coluna: "uf", direcao: "asc" });
    expect(proximaOrdemCidadesMM(n, "uf")).toEqual({
      coluna: "uf",
      direcao: "desc",
    });
  });

  it("qtd desc/asc com desempate por nome", () => {
    // SP e Fortaleza empatam em 100 → desempate nome A–Z: Fortaleza, São Paulo
    expect(ids({ coluna: "qtd", direcao: "desc" })).toEqual([
      "2304400",
      "3550308",
      "3304557",
      "1100015",
    ]);
    expect(ids({ coluna: "qtd", direcao: "asc" })).toEqual([
      "1100015",
      "3304557",
      "2304400",
      "3550308",
    ]);
  });

  it("pct desc/asc", () => {
    expect(ids({ coluna: "pct", direcao: "desc" })).toEqual([
      "1100015",
      "2304400",
      "3550308",
      "3304557",
    ]);
    expect(ids({ coluna: "pct", direcao: "asc" })).toEqual([
      "3304557",
      "3550308",
      "2304400",
      "1100015",
    ]);
  });

  it("porMil desc/asc; sem população (null) no fim em ambas as direções", () => {
    expect(ids({ coluna: "porMil", direcao: "desc" })).toEqual([
      "2304400",
      "3550308",
      "3304557",
      "1100015",
    ]);
    expect(ids({ coluna: "porMil", direcao: "asc" })).toEqual([
      "3304557",
      "3550308",
      "2304400",
      "1100015",
    ]);
  });

  it("nome A–Z / Z–A; empate por qtd desc", () => {
    expect(ids({ coluna: "nome", direcao: "asc" })).toEqual([
      "1100015",
      "2304400",
      "3304557",
      "3550308",
    ]);
    expect(ids({ coluna: "nome", direcao: "desc" })).toEqual([
      "3550308",
      "3304557",
      "2304400",
      "1100015",
    ]);
    const empate: LinhaCidadeMM[] = [
      { id: "b", nome: "X", uf: "SP", qtd: 1, porMil: 1, pct: 0 },
      { id: "a", nome: "X", uf: "RJ", qtd: 9, porMil: 1, pct: 0 },
    ];
    expect(
      ordenarCidadesMM(empate, { coluna: "nome", direcao: "asc" }).map(
        (l) => l.id,
      ),
    ).toEqual(["a", "b"]);
  });

  it("uf A–Z / Z–A com desempate determinístico", () => {
    expect(ids({ coluna: "uf", direcao: "asc" })).toEqual([
      "2304400",
      "3304557",
      "1100015",
      "3550308",
    ]);
    expect(ids({ coluna: "uf", direcao: "desc" })).toEqual([
      "3550308",
      "1100015",
      "3304557",
      "2304400",
    ]);
  });

  it("dois nulls empatam por qtd desc / nome", () => {
    const comNull: LinhaCidadeMM[] = [
      { id: "z", nome: "Z", uf: "ZZ", qtd: 5, porMil: null, pct: 0.2 },
      { id: "a", nome: "A", uf: "AA", qtd: 9, porMil: null, pct: 0.3 },
      { id: "m", nome: "M", uf: "MM", qtd: 3, porMil: 10, pct: 0.1 },
    ];
    expect(
      ordenarCidadesMM(comNull, {
        coluna: "porMil",
        direcao: "desc",
      }).map((l) => l.id),
    ).toEqual(["m", "a", "z"]);
    expect(
      ordenarCidadesMM(comNull, {
        coluna: "porMil",
        direcao: "asc",
      }).map((l) => l.id),
    ).toEqual(["m", "a", "z"]);
  });

  it("não muta a lista original", () => {
    const orig = linhas.map((l) => l.id);
    ordenarCidadesMM(linhas, { coluna: "porMil", direcao: "asc" });
    expect(linhas.map((l) => l.id)).toEqual(orig);
  });

  it("linhaCidadeMM marca porMil null sem população", () => {
    expect(
      linhaCidadeMM(
        {
          codigo: "1",
          nome: "X",
          uf: "SP",
          qtd: 10,
          porMil: 0,
          participacao: 0.1,
        },
        0,
      ).porMil,
    ).toBeNull();
    expect(
      linhaCidadeMM(
        {
          codigo: "1",
          nome: "X",
          uf: "SP",
          qtd: 10,
          porMil: 5,
          participacao: 0.1,
        },
        2000,
      ).porMil,
    ).toBe(5);
  });

  it("ordemCidadesMMDeAria interpreta DOM / CSV", () => {
    expect(ordemCidadesMMDeAria("porMil", "ascending")).toEqual({
      coluna: "porMil",
      direcao: "asc",
    });
    expect(ordemCidadesMMDeAria("uf", "descending")).toEqual({
      coluna: "uf",
      direcao: "desc",
    });
    expect(ordemCidadesMMDeAria("nome", "none")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    expect(ordemCidadesMMDeAria("xyz", "descending")).toEqual(
      ORDEM_CIDADES_MM_PADRAO,
    );
  });

  it("CSV na ordem ativa (municípios na sequência ordenada)", () => {
    const ordenadas = ordenarCidadesMM(linhas, {
      coluna: "porMil",
      direcao: "desc",
    });
    expect(ordenadas.map((l) => l.nome)).toEqual([
      "Fortaleza",
      "São Paulo",
      "Rio de Janeiro",
      "Alta Floresta D'Oeste",
    ]);
    const csv = csvCidadesMM(ordenadas);
    const csvLinhas = csv.slice(1).trimEnd().split("\r\n");
    expect(csvLinhas[0]).toBe(
      "Município;UF;Veículos;Por 1.000 hab.;% da frota",
    );
    expect(csvLinhas[1]).toBe("Fortaleza;CE;100;20,0;25,0");
    expect(csvLinhas[4]).toBe("Alta Floresta D'Oeste;RO;40;;50,0");
  });
});

describe("filtrarCidadesMM / textoContagemCidadesMM", () => {
  const linhas: LinhaCidadeMM[] = [
    {
      id: "4106902",
      nome: "Curitiba",
      uf: "PR",
      qtd: 90,
      porMil: 9,
      pct: 0.18,
    },
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10,
      pct: 0.2,
    },
    {
      id: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      qtd: 50,
      porMil: 12,
      pct: 0.1,
    },
    {
      id: "4209102",
      nome: "Joinville",
      uf: "SC",
      qtd: 70,
      porMil: 8,
      pct: 0.14,
    },
    {
      id: "4314902",
      nome: "Porto Alegre",
      uf: "RS",
      qtd: 60,
      porMil: 7,
      pct: 0.12,
    },
  ];

  const nomes = (lista: readonly LinhaCidadeMM[]) => lista.map((l) => l.nome);

  it("texto vazio devolve cópia rasa de todas as cidades", () => {
    const out = filtrarCidadesMM(linhas, "  ");
    expect(nomes(out)).toEqual(nomes(linhas));
    expect(out).not.toBe(linhas);
  });

  it("filtra por nome sem acento e sem maiúsculas", () => {
    expect(nomes(filtrarCidadesMM(linhas, "SAO PAULO"))).toEqual(["São Paulo"]);
    expect(nomes(filtrarCidadesMM(linhas, "florianopolis"))).toEqual([
      "Florianópolis",
    ]);
    expect(nomes(filtrarCidadesMM(linhas, "Curítiba"))).toEqual(["Curitiba"]);
  });

  it("filtra só pela UF", () => {
    expect(nomes(filtrarCidadesMM(linhas, "SC"))).toEqual([
      "Florianópolis",
      "Joinville",
    ]);
    expect(nomes(filtrarCidadesMM(linhas, "pr"))).toEqual(["Curitiba"]);
  });

  it("aceita combinação cidade + UF (com ou sem vírgula)", () => {
    expect(nomes(filtrarCidadesMM(linhas, "Curitiba PR"))).toEqual([
      "Curitiba",
    ]);
    expect(nomes(filtrarCidadesMM(linhas, "Curitiba, PR"))).toEqual([
      "Curitiba",
    ]);
    expect(nomes(filtrarCidadesMM(linhas, "joinville sc"))).toEqual([
      "Joinville",
    ]);
    expect(filtrarCidadesMM(linhas, "Curitiba SC")).toEqual([]);
    expect(filtrarCidadesMM(linhas, "Curitiba, SP")).toEqual([]);
  });

  it("resultado vazio quando nada casa", () => {
    expect(filtrarCidadesMM(linhas, "xyzzy")).toEqual([]);
    expect(textoContagemCidadesMM(0, linhas.length, true)).toBe(
      "Nenhuma cidade corresponde a este filtro",
    );
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemCidadesMM(5, 5, false)).toBe("5 no total");
    expect(textoContagemCidadesMM(2, 5, true)).toBe("Mostrando 2 de 5 cidades");
    expect(textoContagemCidadesMM(1, 1, true)).toBe("Mostrando 1 de 1 cidade");
  });

  it("filtro rápido de busca só com mais de 8 cidades", () => {
    expect(MIN_ITENS_FILTRO_RAPIDO_CIDADES_MM).toBe(9);
    expect(temFiltroRapidoCidadesMM(8)).toBe(false);
    expect(temFiltroRapidoCidadesMM(9)).toBe(true);
    expect(htmlFiltroRapidoBuscaCidadesMM(8)).toBe("");
    const html = htmlFiltroRapidoBuscaCidadesMM(9);
    expect(html).toContain('type="search"');
    expect(html).toContain("mm-cidades-busca");
    expect(html).toContain("data-mm-cidades-limpar");
    expect(html).toContain("Buscar cidade ou UF (ex.: Curitiba, SP)...");
    expect(html).toContain(" hidden>");
    const comValor = htmlFiltroRapidoBuscaCidadesMM(12, {
      valor: "sp",
    });
    expect(comValor).toContain('value="sp"');
    expect(comValor).not.toContain(" hidden>");
  });

  it("sincroniza filtro + ordenação + CSV na ordem ativa", () => {
    const filtradas = filtrarCidadesMM(linhas, "SC");
    const ordenadas = ordenarCidadesMM(filtradas, {
      coluna: "qtd",
      direcao: "desc",
    });
    expect(nomes(ordenadas)).toEqual(["Joinville", "Florianópolis"]);
    const csv = csvCidadesMM(ordenadas);
    const rows = csv.slice(1).trimEnd().split("\r\n");
    expect(rows[0]).toBe("Município;UF;Veículos;Por 1.000 hab.;% da frota");
    expect(rows[1]).toBe("Joinville;SC;70;8,0;14,0");
    expect(rows[2]).toBe("Florianópolis;SC;50;12,0;10,0");
    expect(rows).toHaveLength(3);

    const porNome = ordenarCidadesMM(filtradas, {
      coluna: "nome",
      direcao: "asc",
    });
    expect(nomes(porNome)).toEqual(["Florianópolis", "Joinville"]);
    const csvNome = csvCidadesMM(porNome);
    expect(csvNome.slice(1).trimEnd().split("\r\n")[1]).toBe(
      "Florianópolis;SC;50;12,0;10,0",
    );
  });

  it("não muta a lista original", () => {
    const orig = nomes(linhas);
    filtrarCidadesMM(linhas, "SC");
    expect(nomes(linhas)).toEqual(orig);
  });

  it("slugBuscaMmCidades: seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaMmCidades("")).toBe("");
    expect(slugBuscaMmCidades("   ")).toBe("");
    expect(slugBuscaMmCidades("campinas")).toBe("campinas");
    expect(slugBuscaMmCidades("São José")).toBe("sao-jose");
    expect(slugBuscaMmCidades("Santa Catarina!")).toBe("santa-catarina");
    const longo = "a".repeat(80);
    expect(slugBuscaMmCidades(longo).length).toBeLessThanOrEqual(40);
  });

  it("0 cidades no filtro: desabilita Baixar CSV e reabilita ao limpar", () => {
    expect(filtrarCidadesMM(linhas, "xyzzy-cidade")).toEqual([]);
    const pagina = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("[data-mm-cidades-csv]");
    expect(pagina).toContain("csvCidades.disabled = atuais.length === 0");
    expect(pagina).toContain('busca: busca?.value ?? ""');
    expect(pagina).toContain("data-mm-cidades-csv disabled");
  });
});

describe("busca textual na URL (#/marca e #/modelo ?q=)", () => {
  const linhas: LinhaCidadeMM[] = [
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10,
      pct: 0.2,
    },
    {
      id: "4106902",
      nome: "Curitiba",
      uf: "PR",
      qtd: 80,
      porMil: 8,
      pct: 0.16,
    },
    {
      id: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      qtd: 50,
      porMil: 5,
      pct: 0.1,
    },
  ];

  it("lê ?q= isolado, com trim e combinado com outros params", () => {
    expect(lerBuscaMmCidades("#/marca/volkswagen")).toBe("");
    expect(lerBuscaMmCidades("#/marca/volkswagen?q=sp")).toBe("sp");
    expect(lerBuscaMmCidades("#/marca/volkswagen?q=%20sao%20paulo%20")).toBe(
      "sao paulo",
    );
    expect(lerBuscaMmCidades("#/marca/bugatti?com_modelo=1&q=sp")).toBe("sp");
    expect(lerBuscaMmCidades("#/modelo/chevrolet/onix?q=curitiba")).toBe(
      "curitiba",
    );
    expect(lerBuscaMmCidades("#/modelo/chevrolet/onix?q=%20curitiba%20")).toBe(
      "curitiba",
    );
    expect(lerBuscaMmCidades("#/brasil?q=nordeste")).toBe("");
    expect(lerBuscaMmCidades("#/exclusivos?q=ferrari")).toBe("");
    expect(lerBuscaMmCidades("#/marca/volkswagen?q=")).toBe("");
    expect(lerBuscaMmCidades("#/modelo/vw/gol?q=+++")).toBe("");
    expect(ehRotaMmCidades("#/marca/volkswagen?q=x")).toBe(true);
    expect(ehRotaMmCidades("#/modelo/chevrolet/onix?q=x")).toBe(true);
  });

  it("hash omite ?q= vazio e preserva demais params", () => {
    expect(hashMmCidades({ tipo: "marca", marca: "volkswagen" })).toBe(
      "#/marca/volkswagen",
    );
    expect(hashMmCidades({ tipo: "marca", marca: "volkswagen" }, "   ")).toBe(
      "#/marca/volkswagen",
    );
    expect(hashMmCidades({ tipo: "marca", marca: "volkswagen" }, "sp")).toBe(
      "#/marca/volkswagen?q=sp",
    );
    expect(
      hashMmCidades({ tipo: "marca", marca: "volkswagen" }, "sao jose"),
    ).toBe("#/marca/volkswagen?q=sao%20jose");
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "bugatti" },
        "sp",
        "#/marca/bugatti?com_modelo=1",
      ),
    ).toBe("#/marca/bugatti?com_modelo=1&q=sp");
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "bugatti" },
        "",
        "#/marca/bugatti?com_modelo=1&q=sp",
      ),
    ).toBe("#/marca/bugatti?com_modelo=1");
    expect(
      hashMmCidades(
        { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
        "curitiba",
      ),
    ).toBe("#/modelo/chevrolet/onix?q=curitiba");
    expect(
      hashMmCidades(
        { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
        "curitiba",
        "#/modelo/chevrolet/onix?com_modelo=1",
      ),
    ).toBe("#/modelo/chevrolet/onix?com_modelo=1&q=curitiba");
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "volkswagen" },
        "x",
        "#/marca/fiat?com_modelo=1",
      ),
    ).toBe("#/marca/volkswagen?q=x");
    expect(pathMmCidades({ tipo: "marca", marca: "mercedes-benz" })).toBe(
      "#/marca/mercedes-benz",
    );
    expect(
      pathMmCidades({
        tipo: "modelo",
        marca: "mercedes-benz",
        modelo: "classe-a",
      }),
    ).toBe("#/modelo/mercedes-benz/classe-a");
  });

  it("ida e volta: lerBusca + hash com ?q=", () => {
    for (const q of ["", "sp", "sao paulo"] as const) {
      const hash = hashMmCidades({ tipo: "marca", marca: "volkswagen" }, q);
      expect(lerBuscaMmCidades(hash)).toBe(q.trim());
      expect(lerRota(hash)).toEqual({
        pagina: "marca",
        marca: "volkswagen",
      });
    }
    for (const q of ["", "curitiba", "porto alegre"] as const) {
      const hash = hashMmCidades(
        { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
        q,
      );
      expect(lerBuscaMmCidades(hash)).toBe(q.trim());
      expect(lerRota(hash)).toEqual({
        pagina: "modelo",
        marca: "chevrolet",
        modelo: "onix",
      });
    }
  });

  it("carregamento inicial: ?q= filtra a lista completa de cidades", () => {
    const qSp = lerBuscaMmCidades("#/marca/volkswagen?q=sp");
    expect(qSp).toBe("sp");
    expect(filtrarCidadesMM(linhas, qSp).map((c) => c.nome)).toEqual([
      "São Paulo",
    ]);
    expect(
      filtrarCidadesMM(linhas, lerBuscaMmCidades("#/marca/volkswagen")),
    ).toHaveLength(linhas.length);

    const qCuritiba = lerBuscaMmCidades("#/modelo/chevrolet/onix?q=curitiba");
    expect(qCuritiba).toBe("curitiba");
    expect(filtrarCidadesMM(linhas, qCuritiba).map((c) => c.nome)).toEqual([
      "Curitiba",
    ]);
    const filtradas = filtrarCidadesMM(linhas, qSp);
    expect(atalhoCompararTopCidadesMM(filtradas)).toBeNull();
    expect(textoContagemCidadesMM(filtradas.length, linhas.length, true)).toBe(
      "Mostrando 1 de 3 cidades",
    );
  });

  it("sincronizarUrlMmCidades usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hashMarca = sincronizarUrlMmCidades(
      { tipo: "marca", marca: "volkswagen" },
      "sp",
      { hashAtual: "#/marca/volkswagen", replaceState },
    );
    expect(hashMarca).toBe("#/marca/volkswagen?q=sp");
    expect(calls).toEqual(["#/marca/volkswagen?q=sp"]);

    calls.length = 0;
    sincronizarUrlMmCidades({ tipo: "marca", marca: "volkswagen" }, "sp", {
      hashAtual: "#/marca/volkswagen?q=sp",
      replaceState,
    });
    expect(calls).toEqual([]);

    sincronizarUrlMmCidades({ tipo: "marca", marca: "bugatti" }, "", {
      hashAtual: "#/marca/bugatti?com_modelo=1&q=sp",
      replaceState,
    });
    expect(calls).toEqual(["#/marca/bugatti?com_modelo=1"]);

    calls.length = 0;
    const hashModelo = sincronizarUrlMmCidades(
      { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
      "curitiba",
      { hashAtual: "#/modelo/chevrolet/onix", replaceState },
    );
    expect(hashModelo).toBe("#/modelo/chevrolet/onix?q=curitiba");
    expect(calls).toEqual(["#/modelo/chevrolet/onix?q=curitiba"]);

    sincronizarUrlMmCidades(
      { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
      "",
      {
        hashAtual: "#/modelo/chevrolet/onix?com_modelo=1&q=curitiba",
        replaceState,
      },
    );
    expect(calls).toEqual([
      "#/modelo/chevrolet/onix?q=curitiba",
      "#/modelo/chevrolet/onix?com_modelo=1",
    ]);
  });
});

describe("ordenação na URL (#/marca ?ord= modelos / #/modelo ?ord= cidades)", () => {
  const linhasCidades: LinhaCidadeMM[] = [
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10,
      pct: 0.2,
    },
    {
      id: "4106902",
      nome: "Curitiba",
      uf: "PR",
      qtd: 80,
      porMil: 8,
      pct: 0.16,
    },
    {
      id: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      qtd: 50,
      porMil: 5,
      pct: 0.1,
    },
  ];

  const linhasModelos: LinhaModeloMarcaMM[] = [
    { id: "gol", nome: "Gol", qtd: 100, pct: 0.4, idade: 12, ano: 2012 },
    { id: "fox", nome: "Fox", qtd: 80, pct: 0.32, idade: 10, ano: 2014 },
    { id: "up", nome: "Up", qtd: 50, pct: 0.2, idade: 8, ano: 2016 },
  ];

  it("lê ?ord= válido, inválido e combinado com ?q= / ?com_modelo=1", () => {
    expect(ehRotaMmMarca("#/marca/volkswagen?ord=nome")).toBe(true);
    expect(ehRotaMmModelo("#/modelo/chevrolet/onix?ord=porMil")).toBe(true);
    expect(ehRotaMmMarca("#/modelo/chevrolet/onix")).toBe(false);
    expect(ehRotaMmModelo("#/marca/volkswagen")).toBe(false);

    // Marca: tabela de modelos.
    expect(lerOrdMmModelos("#/marca/volkswagen")).toEqual(
      ORDEM_MODELOS_MM_PADRAO,
    );
    expect(lerOrdMmModelos("#/marca/volkswagen?ord=nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    expect(lerOrdMmModelos("#/marca/volkswagen?ord=nome-desc")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
    expect(lerOrdMmModelos("#/marca/volkswagen?ord=idade")).toEqual({
      coluna: "idade",
      direcao: "desc",
    });
    expect(lerOrdMmModelos("#/marca/volkswagen?ord=idade-asc")).toEqual({
      coluna: "idade",
      direcao: "asc",
    });
    expect(lerOrdMmModelos("#/marca/volkswagen?ord=xyz")).toEqual(
      ORDEM_MODELOS_MM_PADRAO,
    );
    expect(lerOrdMmModelos("#/marca/volkswagen?ord=")).toEqual(
      ORDEM_MODELOS_MM_PADRAO,
    );
    expect(
      lerOrdMmModelos("#/marca/bugatti?com_modelo=1&q=sp&ord=pct"),
    ).toEqual({ coluna: "pct", direcao: "desc" });
    // Fora de #/marca → padrão (mesmo com ord de cidades).
    expect(lerOrdMmModelos("#/modelo/chevrolet/onix?ord=nome")).toEqual(
      ORDEM_MODELOS_MM_PADRAO,
    );
    expect(lerOrdMmModelos("#/brasil?ord=nome")).toEqual(
      ORDEM_MODELOS_MM_PADRAO,
    );

    // Modelo: lista de cidades.
    expect(lerOrdMmCidades("#/modelo/chevrolet/onix")).toEqual(
      ORDEM_CIDADES_MM_PADRAO,
    );
    expect(lerOrdMmCidades("#/modelo/chevrolet/onix?ord=porMil")).toEqual({
      coluna: "porMil",
      direcao: "desc",
    });
    expect(lerOrdMmCidades("#/modelo/chevrolet/onix?ord=porMil-asc")).toEqual({
      coluna: "porMil",
      direcao: "asc",
    });
    expect(lerOrdMmCidades("#/modelo/chevrolet/onix?ord=nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    expect(lerOrdMmCidades("#/modelo/chevrolet/onix?ord=uf-desc")).toEqual({
      coluna: "uf",
      direcao: "desc",
    });
    expect(lerOrdMmCidades("#/modelo/chevrolet/onix?ord=xyz")).toEqual(
      ORDEM_CIDADES_MM_PADRAO,
    );
    expect(
      lerOrdMmCidades("#/modelo/chevrolet/onix?q=curitiba&ord=pct"),
    ).toEqual({ coluna: "pct", direcao: "desc" });
    // Fora de #/modelo → padrão (mesmo com ord de modelos).
    expect(lerOrdMmCidades("#/marca/volkswagen?ord=porMil")).toEqual(
      ORDEM_CIDADES_MM_PADRAO,
    );
  });

  it("temOrdMmCidadesValido só em #/modelo com coluna reconhecida", () => {
    expect(temOrdMmCidadesValido("#/modelo/chevrolet/onix?ord=porMil")).toBe(
      true,
    );
    expect(temOrdMmCidadesValido("#/modelo/chevrolet/onix?ord=nome-desc")).toBe(
      true,
    );
    expect(temOrdMmCidadesValido("#/modelo/chevrolet/onix?ord=qtd")).toBe(true);
    expect(temOrdMmCidadesValido("#/modelo/chevrolet/onix")).toBe(false);
    expect(temOrdMmCidadesValido("#/modelo/chevrolet/onix?ord=")).toBe(false);
    expect(temOrdMmCidadesValido("#/modelo/chevrolet/onix?ord=xyz")).toBe(
      false,
    );
    expect(temOrdMmCidadesValido("#/modelo/chevrolet/onix?q=sp")).toBe(false);
    expect(temOrdMmCidadesValido("#/marca/volkswagen?ord=nome")).toBe(false);
  });

  it("hash omite ?ord= no padrão e preserva ?q= / ?com_modelo=1", () => {
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "volkswagen" },
        "",
        "#/marca/volkswagen",
        formatarOrdMmModelos(ORDEM_MODELOS_MM_PADRAO),
      ),
    ).toBe("#/marca/volkswagen");
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "volkswagen" },
        "",
        "#/marca/volkswagen",
        formatarOrdMmModelos({ coluna: "nome", direcao: "asc" }),
      ),
    ).toBe("#/marca/volkswagen?ord=nome");
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "volkswagen" },
        "sp",
        "#/marca/volkswagen",
        formatarOrdMmModelos({ coluna: "idade", direcao: "asc" }),
      ),
    ).toBe("#/marca/volkswagen?q=sp&ord=idade-asc");
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "bugatti" },
        "sp",
        "#/marca/bugatti?com_modelo=1",
        formatarOrdMmModelos({ coluna: "pct", direcao: "desc" }),
      ),
    ).toBe("#/marca/bugatti?com_modelo=1&q=sp&ord=pct");
    // Sem ord no 4º arg: editar ?q= preserva ?ord=.
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "volkswagen" },
        "sp",
        "#/marca/volkswagen?ord=nome",
      ),
    ).toBe("#/marca/volkswagen?ord=nome&q=sp");
    expect(
      hashMmCidades(
        { tipo: "marca", marca: "volkswagen" },
        "sp",
        "#/marca/volkswagen?ord=nome&q=sp",
        formatarOrdMmModelos(ORDEM_MODELOS_MM_PADRAO),
      ),
    ).toBe("#/marca/volkswagen?q=sp");

    expect(
      hashMmCidades(
        { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
        "curitiba",
        "#/modelo/chevrolet/onix",
        formatarOrdMmCidades({ coluna: "porMil", direcao: "desc" }),
      ),
    ).toBe("#/modelo/chevrolet/onix?q=curitiba&ord=porMil");
    expect(
      hashMmCidades(
        { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
        "curitiba",
        "#/modelo/chevrolet/onix?q=curitiba&ord=nome",
        formatarOrdMmCidades(ORDEM_CIDADES_MM_PADRAO),
      ),
    ).toBe("#/modelo/chevrolet/onix?q=curitiba");
    expect(
      hashMmCidades(
        { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
        "porto",
        "#/modelo/chevrolet/onix?ord=uf",
      ),
    ).toBe("#/modelo/chevrolet/onix?ord=uf&q=porto");
  });

  it("ida e volta: lerOrd + hash com ?ord= e ?q=", () => {
    const casosModelos: Parameters<typeof formatarOrdMmModelos>[0][] = [
      { coluna: "nome", direcao: "asc" },
      { coluna: "idade", direcao: "asc" },
      { coluna: "ano", direcao: "desc" },
      { coluna: "pct", direcao: "asc" },
    ];
    for (const e of casosModelos) {
      const raw = formatarOrdMmModelos(e);
      expect(raw).not.toBeNull();
      const hash = hashMmCidades(
        { tipo: "marca", marca: "volkswagen" },
        "sp",
        "",
        raw,
      );
      expect(lerOrdMmModelos(hash)).toEqual(e);
      expect(lerBuscaMmCidades(hash)).toBe("sp");
      expect(lerRota(hash)).toEqual({
        pagina: "marca",
        marca: "volkswagen",
      });
    }
    expect(formatarOrdMmModelos(ORDEM_MODELOS_MM_PADRAO)).toBeNull();

    const casosCidades: Parameters<typeof formatarOrdMmCidades>[0][] = [
      { coluna: "nome", direcao: "asc" },
      { coluna: "uf", direcao: "desc" },
      { coluna: "porMil", direcao: "desc" },
      { coluna: "pct", direcao: "asc" },
      { coluna: "qtd", direcao: "asc" },
    ];
    for (const e of casosCidades) {
      const raw = formatarOrdMmCidades(e);
      expect(raw).not.toBeNull();
      const hash = hashMmCidades(
        { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
        "curitiba",
        "",
        raw,
      );
      expect(lerOrdMmCidades(hash)).toEqual(e);
      expect(lerBuscaMmCidades(hash)).toBe("curitiba");
      expect(lerRota(hash)).toEqual({
        pagina: "modelo",
        marca: "chevrolet",
        modelo: "onix",
      });
    }
    expect(formatarOrdMmCidades(ORDEM_CIDADES_MM_PADRAO)).toBeNull();
  });

  it("carregamento inicial: ?ord= ordena modelos (marca) e cidades (modelo)", () => {
    const ordModelos = lerOrdMmModelos("#/marca/volkswagen?ord=nome");
    expect(ordModelos).toEqual({ coluna: "nome", direcao: "asc" });
    expect(
      ordenarLinhasModelosMM(linhasModelos, ordModelos).map((l) => l.nome),
    ).toEqual(["Fox", "Gol", "Up"]);

    const ordIdade = lerOrdMmModelos("#/marca/volkswagen?ord=idade-asc");
    expect(
      ordenarLinhasModelosMM(linhasModelos, ordIdade).map((l) => l.id),
    ).toEqual(["up", "fox", "gol"]);

    expect(
      ordenarLinhasModelosMM(
        linhasModelos,
        lerOrdMmModelos("#/marca/volkswagen?ord=xyz"),
      ).map((l) => l.id)[0],
    ).toBe("gol");

    const ordCidades = lerOrdMmCidades("#/modelo/chevrolet/onix?ord=nome");
    expect(ordCidades).toEqual({ coluna: "nome", direcao: "asc" });
    expect(
      ordenarCidadesMM(linhasCidades, ordCidades).map((c) => c.nome),
    ).toEqual(["Curitiba", "Florianópolis", "São Paulo"]);

    const ordPorMil = lerOrdMmCidades("#/modelo/chevrolet/onix?ord=porMil");
    expect(
      ordenarCidadesMM(linhasCidades, ordPorMil).map((c) => c.nome),
    ).toEqual(["São Paulo", "Curitiba", "Florianópolis"]);
  });

  it("sincronizarUrlMmCidades atualiza ?ord= e preserva ?q= / ?com_modelo=1", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };

    const hashMarca = sincronizarUrlMmCidades(
      { tipo: "marca", marca: "volkswagen" },
      "sp",
      {
        hashAtual: "#/marca/volkswagen?q=sp",
        replaceState,
        ord: formatarOrdMmModelos({ coluna: "nome", direcao: "asc" }),
      },
    );
    expect(hashMarca).toBe("#/marca/volkswagen?q=sp&ord=nome");
    expect(calls).toEqual(["#/marca/volkswagen?q=sp&ord=nome"]);

    calls.length = 0;
    sincronizarUrlMmCidades({ tipo: "marca", marca: "volkswagen" }, "sp", {
      hashAtual: "#/marca/volkswagen?q=sp&ord=nome",
      replaceState,
      ord: formatarOrdMmModelos({ coluna: "nome", direcao: "asc" }),
    });
    expect(calls).toEqual([]);

    sincronizarUrlMmCidades({ tipo: "marca", marca: "volkswagen" }, "sp", {
      hashAtual: "#/marca/volkswagen?q=sp&ord=nome",
      replaceState,
      ord: formatarOrdMmModelos(ORDEM_MODELOS_MM_PADRAO),
    });
    expect(calls).toEqual(["#/marca/volkswagen?q=sp"]);

    calls.length = 0;
    // Sem deps.ord: editar ?q= preserva ?ord=.
    sincronizarUrlMmCidades({ tipo: "marca", marca: "bugatti" }, "rj", {
      hashAtual: "#/marca/bugatti?com_modelo=1&ord=idade",
      replaceState,
    });
    expect(calls).toEqual(["#/marca/bugatti?com_modelo=1&ord=idade&q=rj"]);

    calls.length = 0;
    const hashModelo = sincronizarUrlMmCidades(
      { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
      "curitiba",
      {
        hashAtual: "#/modelo/chevrolet/onix?q=curitiba",
        replaceState,
        ord: formatarOrdMmCidades({ coluna: "porMil", direcao: "desc" }),
      },
    );
    expect(hashModelo).toBe("#/modelo/chevrolet/onix?q=curitiba&ord=porMil");
    expect(calls).toEqual(["#/modelo/chevrolet/onix?q=curitiba&ord=porMil"]);

    calls.length = 0;
    sincronizarUrlMmCidades(
      { tipo: "modelo", marca: "chevrolet", modelo: "onix" },
      "porto",
      {
        hashAtual: "#/modelo/chevrolet/onix?ord=nome",
        replaceState,
      },
    );
    expect(calls).toEqual(["#/modelo/chevrolet/onix?ord=nome&q=porto"]);
  });

  it("página lê ?ord= no carregamento, sincroniza ao ordenar e autoabre cidades", () => {
    const pagina = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("lerOrdMmModelos");
    expect(pagina).toContain("formatarOrdMmModelos");
    expect(pagina).toContain("lerOrdMmCidades");
    expect(pagina).toContain("formatarOrdMmCidades");
    expect(pagina).toContain("temOrdMmCidadesValido");
    expect(pagina).toContain("ord: formatarOrdMmModelos(ordem)");
    expect(pagina).toContain("ord: formatarOrdMmCidades(ordem)");
    expect(pagina).toContain("temOrdMmCidadesValido(hash)");
    expect(pagina).toContain("secaoModelosDaMarca(c, comModelo, ordemModelos)");
  });
});

describe("csvCidadesMM / nomeArquivoCsvCidadesMM", () => {
  const linhas: LinhaCidadeMM[] = [
    {
      id: "3550308",
      nome: "São Paulo",
      uf: "SP",
      qtd: 100,
      porMil: 10.5,
      pct: 0.2,
    },
    {
      id: "3304557",
      nome: 'Rio; "Cidade"',
      uf: "RJ",
      qtd: 80,
      porMil: null,
      pct: 0.16,
    },
  ];

  const linhasDe = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

  it("gera CSV com BOM, cabeçalhos e formatação numérica pt-BR", () => {
    const csv = csvCidadesMM(linhas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const rows = linhasDe(csv);
    expect(rows[0]).toBe("Município;UF;Veículos;Por 1.000 hab.;% da frota");
    expect(rows[1]).toBe("São Paulo;SP;100;10,5;20,0");
    expect(rows[2]).toBe('"Rio; ""Cidade""";RJ;80;;16,0');
    expect(rows).toHaveLength(3);
  });

  it("nomeia arquivos de marca e modelo de forma limpa", () => {
    expect(
      nomeArquivoCsvCidadesMM({ tipo: "marca", marcaSlug: "volkswagen" }),
    ).toBe("quantos-carros-marca-volkswagen-cidades.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "marca",
        marcaSlug: "Volkswagen!",
        comModelo: true,
      }),
    ).toBe("quantos-carros-marca-volkswagen-cidades-com-modelo.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "modelo",
        marcaSlug: "fiat",
        modeloSlug: "uno",
      }),
    ).toBe("quantos-carros-modelo-fiat-uno-cidades.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "modelo",
        marcaSlug: "Mercedes-Benz",
        modeloSlug: "Classe A",
        comModelo: true,
      }),
    ).toBe(
      "quantos-carros-modelo-mercedes-benz-classe-a-cidades-com-modelo.csv",
    );
  });

  it("inclui slug da busca ?q= e combina com com_modelo", () => {
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "marca",
        marcaSlug: "volkswagen",
        busca: "",
      }),
    ).toBe("quantos-carros-marca-volkswagen-cidades.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "marca",
        marcaSlug: "volkswagen",
        busca: "   ",
      }),
    ).toBe("quantos-carros-marca-volkswagen-cidades.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "marca",
        marcaSlug: "volkswagen",
        busca: "  São José  ",
      }),
    ).toBe("quantos-carros-marca-volkswagen-cidades-sao-jose.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "marca",
        marcaSlug: "volkswagen",
        comModelo: true,
        busca: "Campinas!",
      }),
    ).toBe("quantos-carros-marca-volkswagen-cidades-com-modelo-campinas.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "modelo",
        marcaSlug: "fiat",
        modeloSlug: "uno",
        busca: "curitiba",
      }),
    ).toBe("quantos-carros-modelo-fiat-uno-cidades-curitiba.csv");
    expect(
      nomeArquivoCsvCidadesMM({
        tipo: "modelo",
        marcaSlug: "fiat",
        modeloSlug: "uno",
        comModelo: true,
        busca: "Florianópolis",
      }),
    ).toBe(
      "quantos-carros-modelo-fiat-uno-cidades-com-modelo-florianopolis.csv",
    );
  });
});

describe("csvRegioesMM / nomeArquivoCsvRegioesMM", () => {
  const regioes: RegiaoMM[] = [
    {
      nome: "Sudeste",
      slug: "sudeste",
      total: 100,
      populacao: 20_000,
      frota: 1_000,
      por100Mil: 500,
      pct: 100 / 130,
      ufsComRegistro: 2,
    },
    {
      nome: "Sul",
      slug: "sul",
      total: 20,
      populacao: 4_000,
      frota: 200,
      por100Mil: 500,
      pct: 20 / 130,
      ufsComRegistro: 1,
    },
    {
      nome: "Nordeste",
      slug: "nordeste",
      total: 10,
      populacao: 2_000,
      frota: 100,
      por100Mil: 500,
      pct: 10 / 130,
      ufsComRegistro: 1,
    },
  ];

  const linhasDe = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

  it("gera CSV com BOM, cabeçalhos e formatação numérica pt-BR", () => {
    const csv = csvRegioesMM(regioes);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = linhasDe(csv);
    expect(linhas[0]).toBe(
      "Região;Veículos;% do total;Por 100 mil hab.;UFs com registro",
    );
    expect(linhas[1]).toBe("Sudeste;100;76,9;500,00;2");
    expect(linhas[2]).toBe("Sul;20;15,4;500,00;1");
    expect(linhas[3]).toBe("Nordeste;10;7,7;500,00;1");
    expect(linhas).toHaveLength(4);
  });

  it("escapa células com ; e preserva ordem recebida", () => {
    const csv = csvRegioesMM([
      {
        ...regioes[1]!,
        nome: 'Sul; "Sul"',
      },
      regioes[0]!,
    ]);
    const linhas = linhasDe(csv);
    expect(linhas[1]).toBe('"Sul; ""Sul""";20;15,4;500,00;1');
    expect(linhas[2]).toBe("Sudeste;100;76,9;500,00;2");
  });

  it("nomeia arquivos de marca e modelo de forma limpa", () => {
    expect(
      nomeArquivoCsvRegioesMM({ tipo: "marca", marcaSlug: "volkswagen" }),
    ).toBe("quantos-carros-marca-volkswagen-regioes.csv");
    expect(
      nomeArquivoCsvRegioesMM({
        tipo: "marca",
        marcaSlug: "Volkswagen!",
        comModelo: true,
      }),
    ).toBe("quantos-carros-marca-volkswagen-regioes-com-modelo.csv");
    expect(
      nomeArquivoCsvRegioesMM({
        tipo: "modelo",
        marcaSlug: "fiat",
        modeloSlug: "uno",
      }),
    ).toBe("quantos-carros-modelo-fiat-uno-regioes.csv");
    expect(
      nomeArquivoCsvRegioesMM({
        tipo: "modelo",
        marcaSlug: "Mercedes-Benz",
        modeloSlug: "Classe A",
      }),
    ).toBe("quantos-carros-modelo-mercedes-benz-classe-a-regioes.csv");
  });
});

describe("estrela de favoritar nas tabelas (#/marca e #/modelo)", () => {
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
    const hSp = htmlNomeMunicipioMm(SP, { armazem: store, posicao: 1 });
    const hRj = htmlNomeMunicipioMm(RJ, {
      armazem: store,
      posicao: 2,
      mostrarUf: true,
    });
    const hLista = htmlNomeMunicipioMm(SP, { armazem: store });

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
    expect(hSp).toMatch(/^1\. /);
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
    expect(hRj).toContain('class="busca-uf">RJ</span>');
    expect(hRj).toMatch(/^2\. /);

    // Lista completa: sem posição nem UF na célula (UF vai em coluna própria).
    expect(hLista).toContain('data-favorito="3550308"');
    expect(hLista).toContain("btn-favorito");
    expect(hLista).not.toMatch(/^\d+\. /);
    expect(hLista).not.toContain("busca-uf");
  });

  it("página usa htmlNomeMunicipioMm nas tabelas de municípios", () => {
    const pagina = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("htmlNomeMunicipioMm");
    expect(pagina).toContain("mm-tabela-municipios");
    const modulo = readFileSync(
      new URL("./mm-geo.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("soIcone: true");
    expect(modulo).toContain("botaoFavorito");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".mm-tabela-municipios tbody th .btn-favorito");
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

describe("divulgação progressiva geográfica (mm-detalhe-moderno)", () => {
  it("parte a cauda longa a partir do limite compartilhado", () => {
    expect(LIMITE_GEO_VISIVEL).toBe(8);
    const itens = Array.from({ length: 11 }, (_, i) => i);
    expect(partirGeoVisivel(itens)).toEqual({
      visiveis: [0, 1, 2, 3, 4, 5, 6, 7],
      resto: [8, 9, 10],
    });
    expect(partirGeoVisivel([1, 2, 3])).toEqual({
      visiveis: [1, 2, 3],
      resto: [],
    });
  });

  it("htmlComGeoMais só envolve quando há resto", () => {
    expect(htmlComGeoMais("<p>a</p>", null, "Ver mais 3 estados")).toBe(
      "<p>a</p>",
    );
    const com = htmlComGeoMais("<p>a</p>", "<p>b</p>", "Ver mais 3 estados");
    expect(com).toContain('class="mm-geo-mais"');
    expect(com).toContain("mm-geo-mais-contagem");
    expect(com).toContain("Ver mais 3 estados");
    expect(com).toContain('class="mm-geo-mais-corpo"');
    expect(com).toContain("<p>b</p>");
  });

  it("rotuloGeoMais flexiona singular/plural", () => {
    expect(rotuloGeoMais(0, "estados")).toBe("");
    expect(rotuloGeoMais(1, "estados")).toBe("Ver mais 1 estado");
    expect(rotuloGeoMais(19, "estados")).toBe("Ver mais 19 estados");
    expect(rotuloGeoMais(1, "regiões")).toBe("Ver mais 1 região");
    expect(rotuloGeoMais(2, "regiões")).toBe("Ver mais 2 regiões");
    expect(rotuloGeoMais(1, "cidades")).toBe("Ver mais 1 cidade");
    expect(rotuloGeoMais(5, "cidades")).toBe("Ver mais 5 cidades");
  });

  it("gruposComRegistroGeoMM descarta qtd/total zero", () => {
    expect(
      gruposComRegistroGeoMM([
        { chave: "SP", qtd: 10 },
        { chave: "RJ", qtd: 0 },
        { chave: "MG", total: 3 },
        { chave: "AC", total: 0 },
      ]),
    ).toEqual([
      { chave: "SP", qtd: 10 },
      { chave: "MG", total: 3 },
    ]);
  });

  it("mm-geo importa mm-detalhe-moderno.css e não edita style.css", () => {
    const fonte = readFileSync(new URL("./mm-geo.ts", import.meta.url), "utf8");
    const css = readFileSync(
      new URL("./mm-detalhe-moderno.css", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./mm-detalhe-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
    expect(css).toContain(".mm-geo-mais");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain(":focus-visible");
  });
});
