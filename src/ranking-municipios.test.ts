import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import type { MapaDim } from "./dim-mapa";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";
import type { TipoHistorico } from "./historico";
import { BOM_UTF8 } from "./csv";
import { campoCsv, csvRankingMunicipios, nomeArquivoCsv } from "./ranking-csv";
import {
  ESTADO_PADRAO,
  FAIXAS_POPULACAO,
  FAIXAS_PORTE,
  ORDEM_MUNICIPIOS_PADRAO,
  ORDENS_RANKING_MUNICIPIOS,
  POP_PRESET_RANKING,
  PRESETS_RANKING_MUNICIPIOS,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
  aoMudarIndicador,
  aoMudarTipo,
  aplicarPresetRankingMunicipios,
  criterioOrientacaoMunicipios,
  crescimentoPorCodigo,
  dieselPorCodigo,
  flexPorCodigo,
  gasolinaPorCodigo,
  direcaoInicialOrdemMunicipios,
  ehColunaOrdemMunicipios,
  ehRotaRankingMunicipios,
  eletricosPorCodigo,
  atalhoCompararTopMunicipiosRanking,
  botaoCidadeAleatoriaRanking,
  botaoSortearDueloMunicipiosRanking,
  filtrarLinhasRanking,
  textoContagemRankingMunicipios,
  textoOrientacaoMunicipios,
  hashRankingMunicipios,
  hashTipoRankingMunicipios,
  htmlNomeMunicipioRanking,
  sincronizarUrlRankingMunicipios,
  hrefRankingTipoVeiculo,
  indicadoresParaTipo,
  infoIndicador,
  infoIndicadorEstado,
  lerEstadoRankingMunicipios,
  montarRankingMunicipios,
  municipioNoPorte,
  municipiosElegiveisSorteioRanking,
  normalizarOrdemMunicipios,
  ordenarLinhasRankingMunicipios,
  porteDaPopulacao,
  presetRankingMunicipiosAtivo,
  proximaOrdemMunicipios,
  reconciliarRegiaoUf,
  reconciliarTipoIndicador,
  regiaoEfetiva,
  resolverTipoColuna,
  resumirLinhasRanking,
  rotuloCompararTopMunicipiosRanking,
  rotuloEscopo,
  serializarOrdemMunicipios,
  serializarOrdemMunicipiosLegado,
  slugBuscaRankingMunicipios,
  sortearDueloMunicipiosRanking,
  sortearMunicipioRanking,
  thTipoRankingMunicipios,
  tituloLinkTipoRanking,
} from "./ranking-municipios";
import type {
  EstadoOrdemMunicipios,
  EstadoRankingMunicipios,
  LinhaRankingMunicipio,
  PorteMunicipio,
} from "./ranking-municipios";
import { regiaoPorSlug } from "./regiao-estado";
import { lerRota } from "./rotas";
import { slugTipo } from "./selecao";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const municipios = ler<Municipios>("municipios.json");
const frota = ler<Frota>("frota/2026-10.json");
const historico = ler<TipoHistorico>("historico/tipo/total.json");
const combustivelMapa = ler<MapaDim>("dim/mapa/combustivel.json");
const dimMeta = ler<{
  dimensoes: { combustivel: { categorias: { slug: string }[] } };
}>("dim/meta.json");
const categorias = dimMeta.dimensoes.combustivel.categorias.map((c) => c.slug);

const dados = { meta, municipios, frota } as unknown as Dados;
const extras = {
  historico,
  combustivel: { mapa: combustivelMapa, categorias },
};
const estado = (
  p: Partial<Omit<EstadoRankingMunicipios, "ordem">> & {
    ordem?: EstadoOrdemMunicipios | "asc" | "desc";
  } = {},
): EstadoRankingMunicipios => {
  const { ordem, ...rest } = p;
  return {
    ...ESTADO_PADRAO,
    ...rest,
    ...(ordem !== undefined ? { ordem: normalizarOrdemMunicipios(ordem) } : {}),
  };
};
const col = (nome: string) => frota.colunas.indexOf(nome);
const ordemAsc: EstadoOrdemMunicipios = {
  coluna: "valor",
  crescente: true,
};

describe("textoOrientacaoMunicipios (Agora: …)", () => {
  it("padrão: cidades com mais veículos", () => {
    expect(textoOrientacaoMunicipios(estado())).toBe(
      "Agora: Cidades com mais veículos. Troque de aba para Estados, Marcas ou Modelos.",
    );
  });

  it("ord=valor-asc: cidades com menos veículos", () => {
    expect(textoOrientacaoMunicipios(estado({ ordem: ordemAsc }))).toBe(
      "Agora: Cidades com menos veículos. Troque de aba para Estados, Marcas ou Modelos.",
    );
    expect(criterioOrientacaoMunicipios(estado({ ordem: ordemAsc })).asc).toBe(
      true,
    );
  });

  it("indicador=eletricos: maior % de elétricos e híbridos", () => {
    expect(textoOrientacaoMunicipios(estado({ indicador: "eletricos" }))).toBe(
      "Agora: Cidades com maior % de elétricos e híbridos. Troque de aba para Estados, Marcas ou Modelos.",
    );
  });

  it("indicador=motos-pct: maior % de motos", () => {
    expect(textoOrientacaoMunicipios(estado({ indicador: "motos-pct" }))).toBe(
      "Agora: Cidades com maior % de motos. Troque de aba para Estados, Marcas ou Modelos.",
    );
  });

  it("indicador=eletricos-pct: maior % de elétricos e híbridos", () => {
    expect(
      textoOrientacaoMunicipios(estado({ indicador: "eletricos-pct" })),
    ).toBe(
      "Agora: Cidades com maior % de elétricos e híbridos. Troque de aba para Estados, Marcas ou Modelos.",
    );
  });

  it("indicador=diesel-pct: maior proporção de veículos a diesel", () => {
    expect(textoOrientacaoMunicipios(estado({ indicador: "diesel-pct" }))).toBe(
      "Agora: Cidades com maior proporção de veículos a diesel. Troque de aba para Estados, Marcas ou Modelos.",
    );
  });

  it("indicador=flex-pct: maior proporção de veículos flex", () => {
    expect(textoOrientacaoMunicipios(estado({ indicador: "flex-pct" }))).toBe(
      "Agora: Cidades com maior proporção de veículos flex. Troque de aba para Estados, Marcas ou Modelos.",
    );
  });

  it("indicador=gasolina-pct: maior proporção de veículos a gasolina", () => {
    expect(
      textoOrientacaoMunicipios(estado({ indicador: "gasolina-pct" })),
    ).toBe(
      "Agora: Cidades com maior proporção de veículos a gasolina. Troque de aba para Estados, Marcas ou Modelos.",
    );
  });

  it("indicador=por-mil e automoveis/motocicletas-por-mil", () => {
    expect(textoOrientacaoMunicipios(estado({ indicador: "por-mil" }))).toBe(
      "Agora: Cidades com mais veículos por 1.000 hab. Troque de aba para Estados, Marcas ou Modelos.",
    );
    expect(
      textoOrientacaoMunicipios(estado({ indicador: "automoveis-por-mil" })),
    ).toContain("mais automóveis por 1.000 hab.");
    expect(
      textoOrientacaoMunicipios(
        estado({ indicador: "motocicletas-por-mil", ordem: ordemAsc }),
      ),
    ).toContain("menos motocicletas por 1.000 hab.");
  });

  it("crescimento, tipo-pct e tipo de veículo", () => {
    expect(
      textoOrientacaoMunicipios(estado({ indicador: "crescimento" })),
    ).toContain("maior crescimento da frota");
    expect(
      textoOrientacaoMunicipios(
        estado({ indicador: "tipo-pct", tipo: "CAMINHAO" }),
      ),
    ).toContain("maior % de caminhões");
    expect(
      textoOrientacaoMunicipios(estado({ tipo: "MOTOCICLETA" })),
    ).toContain("mais motos");
  });

  it("recorte conciso: UF, região e porte", () => {
    expect(textoOrientacaoMunicipios(estado({ uf: "SP" }))).toContain(
      "Cidades em SP com mais veículos",
    );
    expect(textoOrientacaoMunicipios(estado({ regiao: "sudeste" }))).toContain(
      "Cidades do Sudeste com mais veículos",
    );
    expect(
      textoOrientacaoMunicipios(estado({ porte: "acima-500k" })),
    ).toContain("Metrópoles com mais veículos");
  });

  it("ordenar por município não altera mais/menos do indicador", () => {
    expect(
      criterioOrientacaoMunicipios(
        estado({ ordem: { coluna: "municipio", crescente: true } }),
      ).asc,
    ).toBe(false);
    expect(
      textoOrientacaoMunicipios(
        estado({ ordem: { coluna: "municipio", crescente: true } }),
      ),
    ).toContain("mais veículos");
  });
});

describe("PRESETS_RANKING_MUNICIPIOS", () => {
  it("tem 6 presets com ids únicos, rótulos e pop canônico", () => {
    expect(PRESETS_RANKING_MUNICIPIOS).toHaveLength(6);
    expect(POP_PRESET_RANKING).toBe(10_000);
    expect(FAIXAS_POPULACAO.some((f) => f.minimo === POP_PRESET_RANKING)).toBe(
      true,
    );
    const ids = PRESETS_RANKING_MUNICIPIOS.map((p) => p.id);
    expect(ids).toEqual([
      "frota-total",
      "carros-por-mil",
      "motos-pct",
      "caminhoes-pct",
      "crescimento",
      "eletricos",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PRESETS_RANKING_MUNICIPIOS) {
      expect(p.rotulo.trim().length).toBeGreaterThan(0);
      expect(p.ordem).toEqual(ORDEM_MUNICIPIOS_PADRAO);
    }
    expect(PRESETS_RANKING_MUNICIPIOS[0]).toMatchObject({
      id: "frota-total",
      rotulo: "Maior frota",
      indicador: "total",
      tipo: "TOTAL",
      pop: 0,
    });
    expect(PRESETS_RANKING_MUNICIPIOS[1]).toMatchObject({
      id: "carros-por-mil",
      indicador: "automoveis-por-mil",
      tipo: "TOTAL",
      pop: POP_PRESET_RANKING,
    });
    expect(PRESETS_RANKING_MUNICIPIOS[2]).toMatchObject({
      id: "motos-pct",
      indicador: "motos-pct",
      tipo: "TOTAL",
      pop: POP_PRESET_RANKING,
    });
    expect(PRESETS_RANKING_MUNICIPIOS[3]).toMatchObject({
      id: "caminhoes-pct",
      indicador: "tipo-pct",
      tipo: "CAMINHAO",
      pop: POP_PRESET_RANKING,
    });
    expect(PRESETS_RANKING_MUNICIPIOS[4]).toMatchObject({
      id: "crescimento",
      indicador: "crescimento",
      tipo: "TOTAL",
      pop: POP_PRESET_RANKING,
    });
    expect(PRESETS_RANKING_MUNICIPIOS[5]).toMatchObject({
      id: "eletricos",
      indicador: "eletricos",
      tipo: "TOTAL",
      pop: POP_PRESET_RANKING,
    });
  });
});

describe("presetRankingMunicipiosAtivo", () => {
  it("reconhece cada preset", () => {
    for (const p of PRESETS_RANKING_MUNICIPIOS) {
      expect(
        presetRankingMunicipiosAtivo(
          estado({
            indicador: p.indicador,
            tipo: p.tipo,
            ordem: p.ordem,
            pop: p.pop,
          }),
        ),
        p.id,
      ).toBe(p.id);
    }
    expect(presetRankingMunicipiosAtivo(estado())).toBe("frota-total");
  });

  it("ordem asc não casa com nenhum preset", () => {
    for (const p of PRESETS_RANKING_MUNICIPIOS) {
      expect(
        presetRankingMunicipiosAtivo(
          estado({
            indicador: p.indicador,
            tipo: p.tipo,
            ordem: "asc",
            pop: p.pop,
          }),
        ),
        p.id,
      ).toBeNull();
    }
  });

  it("recorte geográfico (uf/região) mantém o preset ativo", () => {
    expect(
      presetRankingMunicipiosAtivo(
        estado({ indicador: "motos-pct", uf: "CE", pop: 10_000 }),
      ),
    ).toBe("motos-pct");
    expect(
      presetRankingMunicipiosAtivo(
        estado({
          indicador: "crescimento",
          regiao: "nordeste",
          pop: POP_PRESET_RANKING,
        }),
      ),
    ).toBe("crescimento");
    expect(
      presetRankingMunicipiosAtivo(
        estado({
          indicador: "tipo-pct",
          tipo: "CAMINHAO",
          uf: "PR",
          porte: "100k-500k",
          pop: 0,
        }),
      ),
    ).toBe("caminhoes-pct");
  });

  it("combinações customizadas voltam null", () => {
    expect(
      presetRankingMunicipiosAtivo(estado({ indicador: "por-mil" })),
    ).toBeNull();
    expect(
      presetRankingMunicipiosAtivo(
        estado({ tipo: "ONIBUS", indicador: "total" }),
      ),
    ).toBeNull();
    expect(
      presetRankingMunicipiosAtivo(
        estado({ tipo: "CAMINHONETE", indicador: "tipo-pct" }),
      ),
    ).toBeNull();
  });
});

describe("aplicarPresetRankingMunicipios", () => {
  it("preserva região, UF e porte; aplica pop só sem porte", () => {
    const base = estado({
      regiao: "sul",
      uf: null,
      porte: "",
      indicador: "total",
      pop: 0,
    });
    const carros = PRESETS_RANKING_MUNICIPIOS.find(
      (p) => p.id === "carros-por-mil",
    )!;
    const aplicado = aplicarPresetRankingMunicipios(base, carros);
    expect(aplicado).toEqual({
      ...base,
      indicador: "automoveis-por-mil",
      tipo: "TOTAL",
      ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
      pop: POP_PRESET_RANKING,
    });
    expect(lerEstadoRankingMunicipios(hashRankingMunicipios(aplicado))).toEqual(
      aplicado,
    );

    const comUf = estado({
      uf: "SP",
      regiao: null,
      porte: "20k-100k",
      pop: 50_000,
      indicador: "por-mil",
    });
    const caminhoes = PRESETS_RANKING_MUNICIPIOS.find(
      (p) => p.id === "caminhoes-pct",
    )!;
    const comPorte = aplicarPresetRankingMunicipios(comUf, caminhoes);
    expect(comPorte).toEqual({
      ...comUf,
      indicador: "tipo-pct",
      tipo: "CAMINHAO",
      ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
      pop: 0,
    });
    expect(lerEstadoRankingMunicipios(hashRankingMunicipios(comPorte))).toEqual(
      comPorte,
    );
  });

  it("hash de cada preset é válido e ida-e-volta", () => {
    for (const p of PRESETS_RANKING_MUNICIPIOS) {
      const e = aplicarPresetRankingMunicipios(estado({ uf: "BA" }), p);
      const h = hashRankingMunicipios(e);
      expect(h.startsWith("#/ranking/municipios")).toBe(true);
      expect(lerEstadoRankingMunicipios(h)).toEqual(e);
      expect(presetRankingMunicipiosAtivo(e)).toBe(p.id);
    }
  });
});

describe("indicadores", () => {
  it("total de veículos em ordem decrescente, com os 5.571 municípios", () => {
    const r = montarRankingMunicipios(dados, estado());
    expect(r.linhas.length + r.semValor.length).toBe(5571);
    expect(r.linhas[0]!.codigo).toBe("3550308");
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    const sp = r.linhas[0]!;
    expect(sp.valor).toBe(frota.municipios["3550308"]![col("TOTAL")]);
  });

  it("por 1.000 habitantes usa a população do município", () => {
    for (const [ind, coluna] of [
      ["por-mil", "TOTAL"],
      ["automoveis-por-mil", "AUTOMOVEL"],
      ["motocicletas-por-mil", "MOTOCICLETA"],
    ] as const) {
      const r = montarRankingMunicipios(
        dados,
        estado({ indicador: ind, uf: "AC" }),
      );
      for (const l of r.linhas) {
        const esperado =
          (frota.municipios[l.codigo]![col(coluna)]! /
            municipios[l.codigo]!.populacao) *
          1000;
        expect(l.valor!).toBeCloseTo(esperado, 9);
      }
    }
  });

  it("crescimento 2013 → 2026 bate com a série decodificada e deixa Boa Esperança do Norte de fora", () => {
    const m = crescimentoPorCodigo(historico);
    expect(m.get("5101837")).toBeNull();
    const r = montarRankingMunicipios(
      dados,
      estado({ indicador: "crescimento" }),
      extras,
    );
    expect(r.semValor.map((l) => l.codigo)).toEqual(["5101837"]);
    expect(r.linhas.length).toBe(5570);
    expect(r.linhas.some((l) => l.codigo === "5101837")).toBe(false);
    // São Paulo: soma acumulada das diferenças.
    const i = historico.municipios.indexOf(3550308);
    let soma = 0;
    const serie = historico.v[i]!.map((d) => (soma += d ?? 0));
    const esperado = ((serie[serie.length - 1]! - serie[0]!) / serie[0]!) * 100;
    expect(m.get("3550308")!).toBeCloseTo(esperado, 9);
  });

  it("elétricos e híbridos somam as categorias certas do arquivo de combustível", () => {
    for (const s of SLUGS_ELETRICOS) expect(categorias).toContain(s);
    const idx = SLUGS_ELETRICOS.map((s) => categorias.indexOf(s));
    const m = eletricosPorCodigo(combustivelMapa, categorias);
    const k = combustivelMapa.municipios.indexOf(3550308);
    const linha = combustivelMapa.v[k]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const eletr = idx.reduce((a, j) => a + linha[j]!, 0);
    expect(m.get("3550308")!).toBeCloseTo((eletr / total) * 100, 9);
    const r = montarRankingMunicipios(
      dados,
      estado({ indicador: "eletricos" }),
      extras,
    );
    expect(r.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(true);
  });

  it("% de motocicletas na frota usa MOTOCICLETA / TOTAL", () => {
    const r = montarRankingMunicipios(
      dados,
      estado({ indicador: "motos-pct", uf: "AC" }),
    );
    expect(r.linhas.length).toBeGreaterThan(0);
    for (const l of r.linhas) {
      const total = frota.municipios[l.codigo]![col("TOTAL")]!;
      const motos = frota.municipios[l.codigo]![col("MOTOCICLETA")]!;
      expect(l.valor!).toBeCloseTo((motos / total) * 100, 9);
      expect(l.valor!).toBeGreaterThanOrEqual(0);
      expect(l.valor!).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
  });

  it("% de motos exclui município com TOTAL zero", () => {
    const muns: Municipios = {
      "1200013": { nome: "A", uf: "AC", populacao: 10_000 },
      "1200054": { nome: "B", uf: "AC", populacao: 20_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
      municipios: {
        "1200013": [0, 0, 0],
        "1200054": [1000, 400, 250],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const r = montarRankingMunicipios(
      mini,
      estado({ indicador: "motos-pct", uf: "AC" }),
    );
    expect(r.semValor.map((l) => l.codigo)).toEqual(["1200013"]);
    expect(r.linhas).toHaveLength(1);
    expect(r.linhas[0]!.codigo).toBe("1200054");
    expect(r.linhas[0]!.valor!).toBeCloseTo(25, 9);
  });

  it("eletricos-pct: % = elétricos e híbridos / total combustível, ordenado e sem frota zero", () => {
    const idx = SLUGS_ELETRICOS.map((s) => categorias.indexOf(s));
    const r = montarRankingMunicipios(
      dados,
      estado({ indicador: "eletricos-pct", uf: "AC" }),
      extras,
    );
    expect(r.linhas.length).toBeGreaterThan(0);
    for (const l of r.linhas) {
      const k = combustivelMapa.municipios.indexOf(Number(l.codigo));
      expect(k).toBeGreaterThanOrEqual(0);
      const linha = combustivelMapa.v[k]!;
      const total = linha.reduce((a, b) => a + b, 0);
      const eletr = idx.reduce((a, j) => a + (linha[j] ?? 0), 0);
      expect(total).toBeGreaterThan(0);
      expect(l.valor!).toBeCloseTo((eletr / total) * 100, 9);
      expect(l.valor!).toBeGreaterThanOrEqual(0);
      expect(l.valor!).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    expect(infoIndicador("eletricos-pct").formato).toBe("pct");
    expect(infoIndicador("eletricos-pct").extra).toBe("combustivel");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=eletricos-pct")
        .indicador,
    ).toBe("eletricos-pct");
    expect(hashRankingMunicipios(estado({ indicador: "eletricos-pct" }))).toBe(
      "#/ranking/municipios?indicador=eletricos-pct",
    );
    expect(reconciliarTipoIndicador("CAMINHAO", "eletricos-pct")).toEqual({
      tipo: "TOTAL",
      indicador: "eletricos-pct",
    });
  });

  it("diesel-pct: % = diesel / total combustível, ordenado e sem frota zero", () => {
    expect(SLUGS_DIESEL).toEqual(["diesel"]);
    for (const s of SLUGS_DIESEL) expect(categorias).toContain(s);
    const idx = SLUGS_DIESEL.map((s) => categorias.indexOf(s));
    const m = dieselPorCodigo(combustivelMapa, categorias);
    const kSp = combustivelMapa.municipios.indexOf(3550308);
    const linhaSp = combustivelMapa.v[kSp]!;
    const totalSp = linhaSp.reduce((a, b) => a + b, 0);
    const dieselSp = idx.reduce((a, j) => a + (linhaSp[j] ?? 0), 0);
    expect(m.get("3550308")!).toBeCloseTo((dieselSp / totalSp) * 100, 9);

    const r = montarRankingMunicipios(
      dados,
      estado({ indicador: "diesel-pct", uf: "AC" }),
      extras,
    );
    expect(r.linhas.length).toBeGreaterThan(0);
    for (const l of r.linhas) {
      const k = combustivelMapa.municipios.indexOf(Number(l.codigo));
      expect(k).toBeGreaterThanOrEqual(0);
      const linha = combustivelMapa.v[k]!;
      const total = linha.reduce((a, b) => a + b, 0);
      const diesel = idx.reduce((a, j) => a + (linha[j] ?? 0), 0);
      expect(total).toBeGreaterThan(0);
      expect(l.valor!).toBeCloseTo((diesel / total) * 100, 9);
      expect(l.valor!).toBeGreaterThanOrEqual(0);
      expect(l.valor!).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    expect(infoIndicador("diesel-pct").formato).toBe("pct");
    expect(infoIndicador("diesel-pct").extra).toBe("combustivel");
    expect(infoIndicador("diesel-pct").coluna).toBe("% de diesel");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=diesel-pct")
        .indicador,
    ).toBe("diesel-pct");
    expect(hashRankingMunicipios(estado({ indicador: "diesel-pct" }))).toBe(
      "#/ranking/municipios?indicador=diesel-pct",
    );
    expect(reconciliarTipoIndicador("CAMINHAO", "diesel-pct")).toEqual({
      tipo: "TOTAL",
      indicador: "diesel-pct",
    });
    expect(
      textoOrientacaoMunicipios(estado({ indicador: "diesel-pct" })),
    ).toContain("maior proporção de veículos a diesel");
  });

  it("flex-pct: % = alcool-gasolina / total combustível, ordenado e sem frota zero", () => {
    expect(SLUGS_FLEX).toEqual(["alcool-gasolina"]);
    for (const s of SLUGS_FLEX) expect(categorias).toContain(s);
    const idx = SLUGS_FLEX.map((s) => categorias.indexOf(s));
    const m = flexPorCodigo(combustivelMapa, categorias);
    const kSp = combustivelMapa.municipios.indexOf(3550308);
    const linhaSp = combustivelMapa.v[kSp]!;
    const totalSp = linhaSp.reduce((a, b) => a + b, 0);
    const flexSp = idx.reduce((a, j) => a + (linhaSp[j] ?? 0), 0);
    expect(m.get("3550308")!).toBeCloseTo((flexSp / totalSp) * 100, 9);

    const r = montarRankingMunicipios(
      dados,
      estado({ indicador: "flex-pct", uf: "AC" }),
      extras,
    );
    expect(r.linhas.length).toBeGreaterThan(0);
    for (const l of r.linhas) {
      const k = combustivelMapa.municipios.indexOf(Number(l.codigo));
      expect(k).toBeGreaterThanOrEqual(0);
      const linha = combustivelMapa.v[k]!;
      const total = linha.reduce((a, b) => a + b, 0);
      const flex = idx.reduce((a, j) => a + (linha[j] ?? 0), 0);
      expect(total).toBeGreaterThan(0);
      expect(l.valor!).toBeCloseTo((flex / total) * 100, 9);
      expect(l.valor!).toBeGreaterThanOrEqual(0);
      expect(l.valor!).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    expect(infoIndicador("flex-pct").formato).toBe("pct");
    expect(infoIndicador("flex-pct").extra).toBe("combustivel");
    expect(infoIndicador("flex-pct").coluna).toBe("% de flex");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=flex-pct")
        .indicador,
    ).toBe("flex-pct");
    expect(hashRankingMunicipios(estado({ indicador: "flex-pct" }))).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(reconciliarTipoIndicador("CAMINHAO", "flex-pct")).toEqual({
      tipo: "TOTAL",
      indicador: "flex-pct",
    });
    expect(
      textoOrientacaoMunicipios(estado({ indicador: "flex-pct" })),
    ).toContain("maior proporção de veículos flex");
  });

  it("gasolina-pct: % = gasolina / total combustível, ordenado e sem frota zero", () => {
    expect(SLUGS_GASOLINA).toEqual(["gasolina"]);
    for (const s of SLUGS_GASOLINA) expect(categorias).toContain(s);
    const idx = SLUGS_GASOLINA.map((s) => categorias.indexOf(s));
    const m = gasolinaPorCodigo(combustivelMapa, categorias);
    const kSp = combustivelMapa.municipios.indexOf(3550308);
    const linhaSp = combustivelMapa.v[kSp]!;
    const totalSp = linhaSp.reduce((a, b) => a + b, 0);
    const gasolinaSp = idx.reduce((a, j) => a + (linhaSp[j] ?? 0), 0);
    expect(m.get("3550308")!).toBeCloseTo((gasolinaSp / totalSp) * 100, 9);

    const r = montarRankingMunicipios(
      dados,
      estado({ indicador: "gasolina-pct", uf: "AC" }),
      extras,
    );
    expect(r.linhas.length).toBeGreaterThan(0);
    for (const l of r.linhas) {
      const k = combustivelMapa.municipios.indexOf(Number(l.codigo));
      expect(k).toBeGreaterThanOrEqual(0);
      const linha = combustivelMapa.v[k]!;
      const total = linha.reduce((a, b) => a + b, 0);
      const gasolina = idx.reduce((a, j) => a + (linha[j] ?? 0), 0);
      expect(total).toBeGreaterThan(0);
      expect(l.valor!).toBeCloseTo((gasolina / total) * 100, 9);
      expect(l.valor!).toBeGreaterThanOrEqual(0);
      expect(l.valor!).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    expect(infoIndicador("gasolina-pct").formato).toBe("pct");
    expect(infoIndicador("gasolina-pct").extra).toBe("combustivel");
    expect(infoIndicador("gasolina-pct").coluna).toBe("% de gasolina");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=gasolina-pct")
        .indicador,
    ).toBe("gasolina-pct");
    expect(hashRankingMunicipios(estado({ indicador: "gasolina-pct" }))).toBe(
      "#/ranking/municipios?indicador=gasolina-pct",
    );
    expect(reconciliarTipoIndicador("CAMINHAO", "gasolina-pct")).toEqual({
      tipo: "TOTAL",
      indicador: "gasolina-pct",
    });
    expect(
      textoOrientacaoMunicipios(estado({ indicador: "gasolina-pct" })),
    ).toContain("maior proporção de veículos a gasolina");
  });

  it("crescimento e elétricos exigem os arquivos extras", () => {
    expect(() =>
      montarRankingMunicipios(dados, estado({ indicador: "crescimento" })),
    ).toThrow();
    expect(() =>
      montarRankingMunicipios(dados, estado({ indicador: "eletricos" })),
    ).toThrow();
    expect(() =>
      montarRankingMunicipios(dados, estado({ indicador: "eletricos-pct" })),
    ).toThrow();
    expect(() =>
      montarRankingMunicipios(dados, estado({ indicador: "diesel-pct" })),
    ).toThrow(/Combustível/);
    expect(() =>
      montarRankingMunicipios(dados, estado({ indicador: "flex-pct" })),
    ).toThrow(/Combustível/);
    expect(() =>
      montarRankingMunicipios(dados, estado({ indicador: "gasolina-pct" })),
    ).toThrow(/Combustível/);
  });
});

describe("filtros e ordem", () => {
  it("filtra por UF", () => {
    const r = montarRankingMunicipios(dados, estado({ uf: "CE" }));
    expect(r.linhas.length).toBe(
      Object.values(municipios).filter((m) => m.uf === "CE").length,
    );
    expect(r.linhas.every((l) => l.uf === "CE")).toBe(true);
  });

  it("filtra por região (UFs do Nordeste)", () => {
    const nordeste = regiaoPorSlug("nordeste")!;
    const r = montarRankingMunicipios(dados, estado({ regiao: "nordeste" }));
    const esperados = Object.values(municipios).filter((m) =>
      nordeste.ufs.includes(m.uf),
    ).length;
    expect(r.linhas.length + r.semValor.length).toBe(esperados);
    expect(r.linhas.every((l) => nordeste.ufs.includes(l.uf))).toBe(true);
    expect(r.linhas.some((l) => l.uf === "SP")).toBe(false);
    expect(r.linhas.some((l) => l.uf === "BA")).toBe(true);
  });

  it("UF prevalece sobre região no ranking", () => {
    const r = montarRankingMunicipios(
      dados,
      estado({ regiao: "nordeste", uf: "CE" }),
    );
    expect(r.linhas.every((l) => l.uf === "CE")).toBe(true);
    expect(r.linhas.length).toBe(
      Object.values(municipios).filter((m) => m.uf === "CE").length,
    );
  });

  it("filtra por faixa populacional", () => {
    for (const pop of [10_000, 50_000, 100_000, 500_000]) {
      const r = montarRankingMunicipios(
        dados,
        estado({ pop, indicador: "por-mil" }),
      );
      expect(r.linhas.every((l) => l.populacao >= pop)).toBe(true);
      expect(r.linhas.length).toBe(
        Object.values(municipios).filter((m) => m.populacao >= pop).length,
      );
    }
    const grande = montarRankingMunicipios(
      dados,
      estado({ pop: 500_000, uf: "SP" }),
    );
    expect(grande.linhas.length).toBeGreaterThan(0);
  });

  it("filtra por porte (faixa populacional sem sobreposição)", () => {
    const portes: Exclude<PorteMunicipio, "">[] = [
      "ate-20k",
      "20k-100k",
      "100k-500k",
      "acima-500k",
    ];
    for (const porte of portes) {
      const r = montarRankingMunicipios(
        dados,
        estado({ porte, indicador: "por-mil" }),
      );
      expect(
        r.linhas.every((l) => porteDaPopulacao(l.populacao) === porte),
      ).toBe(true);
      expect(r.linhas.length).toBe(
        Object.values(municipios).filter(
          (m) => porteDaPopulacao(m.populacao) === porte,
        ).length,
      );
    }
    const grandes = montarRankingMunicipios(
      dados,
      estado({ porte: "acima-500k", indicador: "por-mil" }),
    );
    expect(grandes.linhas.length).toBeGreaterThan(0);
    expect(grandes.linhas.every((l) => l.populacao >= 500_000)).toBe(true);

    // Combinação UF + porte sem cidade grande → ranking vazio (estado amigável).
    const vazio = montarRankingMunicipios(
      dados,
      estado({ porte: "acima-500k", uf: "AC" }),
    );
    expect(vazio.linhas).toEqual([]);
    expect(vazio.semValor).toEqual([]);
  });

  it("limites de porte com população sintética (inclui pop 0 / ausente)", () => {
    const muns: Municipios = {
      "1000001": { nome: "SemPop", uf: "AC", populacao: 0 },
      "1000002": { nome: "Limite19k", uf: "AC", populacao: 19_999 },
      "1000003": { nome: "Limite20k", uf: "AC", populacao: 20_000 },
      "1000004": { nome: "Limite99k", uf: "AC", populacao: 99_999 },
      "1000005": { nome: "Limite100k", uf: "AC", populacao: 100_000 },
      "1000006": { nome: "Limite499k", uf: "AC", populacao: 499_999 },
      "1000007": { nome: "Limite500k", uf: "AC", populacao: 500_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: ["TOTAL"],
      municipios: Object.fromEntries(Object.keys(muns).map((c) => [c, [1000]])),
    };
    const mini = { meta, municipios: muns, frota: f } as unknown as Dados;
    const nomes = (porte: PorteMunicipio) =>
      montarRankingMunicipios(mini, estado({ porte })).linhas.map(
        (l) => l.nome,
      );
    expect(nomes("ate-20k")).toEqual(["Limite19k"]);
    expect(nomes("20k-100k").sort()).toEqual(["Limite20k", "Limite99k"]);
    expect(nomes("100k-500k").sort()).toEqual(["Limite100k", "Limite499k"]);
    expect(nomes("acima-500k")).toEqual(["Limite500k"]);
    // SemPop (pop 0) não entra em faixa numérica, mas aparece em "todos".
    expect(nomes("").sort()).toContain("SemPop");
    expect(nomes("ate-20k")).not.toContain("SemPop");
  });

  it("porte e população mínima combinam (interseção)", () => {
    const r = montarRankingMunicipios(
      dados,
      estado({ porte: "100k-500k", pop: 100_000, indicador: "motos-pct" }),
    );
    expect(
      r.linhas.every((l) => l.populacao >= 100_000 && l.populacao < 500_000),
    ).toBe(true);
  });

  it("ordem crescente inverte o ranking", () => {
    const desc = montarRankingMunicipios(dados, estado({ uf: "RR" }));
    const asc = montarRankingMunicipios(
      dados,
      estado({ uf: "RR", ordem: "asc" }),
    );
    expect(asc.linhas.map((l) => l.codigo)).toEqual(
      [...desc.linhas].reverse().map((l) => l.codigo),
    );
    const c = montarRankingMunicipios(
      dados,
      estado({ indicador: "crescimento", ordem: "asc" }),
      extras,
    );
    expect(c.linhas[0]!.valor!).toBeLessThanOrEqual(c.linhas[1]!.valor!);
    expect(c.semValor.map((l) => l.codigo)).toEqual(["5101837"]);
  });
});

describe("CSV", () => {
  it("escapa campos com separador, aspas e quebras de linha", () => {
    expect(campoCsv("São Paulo")).toBe("São Paulo");
    expect(campoCsv("a;b")).toBe('"a;b"');
    expect(campoCsv('diz "oi"')).toBe('"diz ""oi"""');
    expect(campoCsv("x\ny")).toBe(`"x\ny"`);
    expect(campoCsv(12)).toBe("12");
  });

  it("começa com BOM UTF-8 e traz todas as linhas filtradas", () => {
    const e = estado({ uf: "AC", indicador: "por-mil" });
    const r = montarRankingMunicipios(dados, e);
    const csv = csvRankingMunicipios(r, e, [], "2026-10");
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas.length).toBe(r.linhas.length + 1);
    expect(linhas[0]).toBe(
      "Posicao;Codigo_IBGE;Municipio;UF;Populacao;Frota;Por_1000_Hab;Mes_Referencia",
    );
    expect(linhas[1]!.startsWith("1;")).toBe(true);
    expect(linhas[1]).toContain(";");
    // Decimal com vírgula, sem ponto (coluna Por_1000_Hab).
    const cols = linhas[1]!.split(";");
    expect(cols[cols.length - 2]).toMatch(/^\d+,\d$/);
    expect(nomeArquivoCsv(e, "2026-10")).toBe(
      "quantos-carros-ranking-municipios-2026-10-por-mil-ac.csv",
    );
    expect(
      nomeArquivoCsv(estado({ pop: 100_000, ordem: "asc" }), "2026-10"),
    ).toBe("quantos-carros-ranking-municipios-2026-10-pop-100000-menores.csv");
    expect(
      nomeArquivoCsv(
        estado({ indicador: "por-mil", porte: "acima-500k" }),
        "2026-10",
      ),
    ).toBe(
      "quantos-carros-ranking-municipios-2026-10-por-mil-porte-acima-500k.csv",
    );
    expect(
      nomeArquivoCsv(
        estado({
          indicador: "motos-pct",
          uf: "SP",
          porte: "100k-500k",
          ordem: "asc",
        }),
        "2026-10",
      ),
    ).toBe(
      "quantos-carros-ranking-municipios-2026-10-motos-pct-sp-porte-100k-500k-menores.csv",
    );
  });

  it("CSV exportado com porte só traz as linhas da faixa", () => {
    const e = estado({ indicador: "por-mil", porte: "acima-500k" });
    const r = montarRankingMunicipios(dados, e);
    const csv = csvRankingMunicipios(r, e);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas.length).toBe(r.linhas.length + 1);
    expect(r.linhas.every((l) => l.populacao >= 500_000)).toBe(true);
  });

  it("CSV e nome do arquivo incluem a região", () => {
    const e = estado({ indicador: "total", regiao: "nordeste" });
    const r = montarRankingMunicipios(dados, e);
    const csv = csvRankingMunicipios(r, e);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas.length).toBe(r.linhas.length + 1);
    expect(nomeArquivoCsv(e)).toBe(
      "quantos-carros-ranking-municipios-nordeste.csv",
    );
    expect(
      nomeArquivoCsv(estado({ indicador: "crescimento", regiao: "sul" })),
    ).toBe("quantos-carros-ranking-municipios-crescimento-sul.csv");
    // UF na URL canônica: o nome usa a UF, não a região.
    expect(nomeArquivoCsv(estado({ regiao: "nordeste", uf: "BA" }))).toBe(
      "quantos-carros-ranking-municipios-ba.csv",
    );
  });

  it("no indicador total não repete a coluna de veículos", () => {
    const e = estado();
    const csv = csvRankingMunicipios(montarRankingMunicipios(dados, e), e);
    expect(csv.slice(1).split("\r\n")[0]).toBe(
      "Posicao;Codigo_IBGE;Municipio;UF;Populacao;Frota;Mes_Referencia",
    );
  });

  it("CSV de motos-pct usa 2 casas e vírgula decimal", () => {
    const e = estado({ uf: "RR", indicador: "motos-pct" });
    const r = montarRankingMunicipios(dados, e);
    const csv = csvRankingMunicipios(r, e);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toContain("Pct_de_motos");
    const cols = linhas[1]!.split(";");
    expect(cols[cols.length - 2]).toMatch(/^\d+,\d{2}$/);
    expect(nomeArquivoCsv(e)).toBe(
      "quantos-carros-ranking-municipios-motos-pct-rr.csv",
    );
  });
});

describe("porteDaPopulacao", () => {
  it("limites exatos das 4 faixas e pop inválida", () => {
    expect(porteDaPopulacao(0)).toBeNull();
    expect(porteDaPopulacao(-1)).toBeNull();
    expect(porteDaPopulacao(Number.NaN)).toBeNull();
    expect(porteDaPopulacao(1)).toBe("ate-20k");
    expect(porteDaPopulacao(19_999)).toBe("ate-20k");
    expect(porteDaPopulacao(20_000)).toBe("20k-100k");
    expect(porteDaPopulacao(99_999)).toBe("20k-100k");
    expect(porteDaPopulacao(100_000)).toBe("100k-500k");
    expect(porteDaPopulacao(499_999)).toBe("100k-500k");
    expect(porteDaPopulacao(500_000)).toBe("acima-500k");
    expect(porteDaPopulacao(12_000_000)).toBe("acima-500k");
  });

  it("municipioNoPorte: todos aceita qualquer pop; faixas exigem match", () => {
    expect(municipioNoPorte(0, "")).toBe(true);
    expect(municipioNoPorte(15_000, "")).toBe(true);
    expect(municipioNoPorte(0, "ate-20k")).toBe(false);
    expect(municipioNoPorte(19_999, "ate-20k")).toBe(true);
    expect(municipioNoPorte(20_000, "ate-20k")).toBe(false);
    expect(municipioNoPorte(20_000, "20k-100k")).toBe(true);
    expect(FAIXAS_PORTE.map((f) => f.slug)).toEqual([
      "",
      "ate-20k",
      "20k-100k",
      "100k-500k",
      "acima-500k",
    ]);
    expect(FAIXAS_PORTE.map((f) => f.rotulo)).toEqual([
      "Todos os portes",
      "Até 20 mil hab.",
      "20 mil a 100 mil hab.",
      "100 mil a 500 mil hab.",
      "Acima de 500 mil hab.",
    ]);
  });
});

describe("estado na URL", () => {
  it("ida e volta", () => {
    const casos: EstadoRankingMunicipios[] = [
      estado(),
      estado({ indicador: "crescimento", uf: "MT", pop: 50_000, ordem: "asc" }),
      estado({ indicador: "eletricos", pop: 500_000 }),
      estado({ indicador: "motocicletas-por-mil", uf: "RS", ordem: "asc" }),
      estado({ indicador: "motos-pct", uf: "AM", pop: 50_000 }),
      estado({ indicador: "crescimento", regiao: "nordeste" }),
      estado({ indicador: "por-mil", regiao: "centro-oeste", pop: 50_000 }),
      estado({ indicador: "por-mil", porte: "acima-500k" }),
      estado({
        indicador: "motos-pct",
        uf: "SP",
        porte: "100k-500k",
        ordem: "asc",
      }),
      estado({
        indicador: "crescimento",
        regiao: "sudeste",
        porte: "20k-100k",
      }),
    ];
    for (const c of casos) {
      const h = hashRankingMunicipios(c);
      expect(lerEstadoRankingMunicipios(h)).toEqual(c);
      expect(lerRota(h)).toEqual({ pagina: "ranking-municipios" });
      expect(lerEstadoRankingMunicipios(h)).toEqual(c);
    }
    expect(hashRankingMunicipios(estado())).toBe("#/ranking/municipios");
    expect(
      hashRankingMunicipios(
        estado({
          indicador: "eletricos",
          uf: "SP",
          pop: 100_000,
          ordem: "asc",
        }),
      ),
    ).toBe(
      "#/ranking/municipios?indicador=eletricos&uf=sp&pop=100000&ord=valor-asc",
    );
    expect(
      hashRankingMunicipios(
        estado({ indicador: "crescimento", regiao: "nordeste" }),
      ),
    ).toBe("#/ranking/municipios?indicador=crescimento&regiao=nordeste");
    expect(
      hashRankingMunicipios(
        estado({ indicador: "por-mil", porte: "acima-500k" }),
      ),
    ).toBe("#/ranking/municipios?indicador=por-mil&porte=acima-500k");
    expect(
      hashRankingMunicipios(
        estado({
          indicador: "motos-pct",
          uf: "RJ",
          porte: "100k-500k",
          ordem: "asc",
        }),
      ),
    ).toBe(
      "#/ranking/municipios?indicador=motos-pct&uf=rj&porte=100k-500k&ord=valor-asc",
    );
    expect(
      hashRankingMunicipios(
        estado({ ordem: { coluna: "municipio", crescente: true } }),
      ),
    ).toBe("#/ranking/municipios?ord=municipio");
    expect(
      hashRankingMunicipios(
        estado({ ordem: { coluna: "populacao", crescente: true } }),
      ),
    ).toBe("#/ranking/municipios?ord=populacao-asc");
    // Legado `?ordem=` + `?dir=` ainda é lido.
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ordem=uf&dir=desc"),
    ).toEqual(estado({ ordem: { coluna: "uf", crescente: false } }));
  });

  it("UF prevalece e omite região redundante na URL", () => {
    expect(reconciliarRegiaoUf("nordeste", "CE")).toEqual({
      uf: "CE",
      regiao: null,
    });
    expect(reconciliarRegiaoUf("sul", null)).toEqual({
      uf: null,
      regiao: "sul",
    });
    expect(
      hashRankingMunicipios(estado({ regiao: "nordeste", uf: "CE" })),
    ).toBe("#/ranking/municipios?uf=ce");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?regiao=nordeste&uf=ce"),
    ).toEqual(estado({ uf: "CE" }));
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?regiao=sul&uf=ce"),
    ).toEqual(estado({ uf: "CE" }));
    expect(regiaoEfetiva(estado({ uf: "CE" }))).toBe("nordeste");
    expect(regiaoEfetiva(estado({ regiao: "sul" }))).toBe("sul");
    expect(rotuloEscopo(estado({ regiao: "nordeste" }), meta.ufs)).toBe(
      "Nordeste",
    );
    expect(rotuloEscopo(estado({ uf: "CE" }), meta.ufs)).toBe("Ceará");
  });

  it("aceita o plural e ignora valores inválidos", () => {
    expect(ehRotaRankingMunicipios("#/rankings/municipios")).toBe(true);
    expect(lerRota("#/rankings/municipios?uf=ce")).toEqual({
      pagina: "ranking-municipios",
    });
    expect(lerEstadoRankingMunicipios("#/rankings/municipios?uf=ce")).toEqual(
      estado({ uf: "CE" }),
    );
    expect(lerRota("#/ranking/municipios?regiao=NORDESTE")).toEqual({
      pagina: "ranking-municipios",
    });
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?regiao=NORDESTE"),
    ).toEqual(estado({ regiao: "nordeste" }));
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?indicador=x&uf=abc&pop=123&ordem=zz&regiao=xyz",
      ),
    ).toEqual(estado());
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?uf=xx",
        Object.keys(meta.ufs),
      ),
    ).toEqual(estado());
    // porte inválido → todos os portes; porte válido sozinho ou com outros filtros.
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?porte=gigante"),
    ).toEqual(estado());
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?indicador=por-mil&porte=acima-500k&uf=sp",
      ),
    ).toEqual(estado({ indicador: "por-mil", porte: "acima-500k", uf: "SP" }));
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?porte=100k-500k&regiao=sudeste&ordem=asc",
      ),
    ).toEqual(
      estado({ porte: "100k-500k", regiao: "sudeste", ordem: ordemAsc }),
    );
  });

  it("mantém as rotas antigas de marcas e modelos", () => {
    expect(lerRota("#/ranking")).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/ranking/sp")).toEqual({ pagina: "ranking", uf: "sp" });
    expect(lerRota("#/rankings")).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/ranking/municipiosx")).toEqual({ pagina: "mapa" });
  });
});

describe("filtrarLinhasRanking", () => {
  const ranking = montarRankingMunicipios(
    dados,
    estado({ indicador: "crescimento", regiao: "nordeste" }),
    extras,
  );

  it("busca sem acento e preserva a posição real no ranking", () => {
    const campina = ranking.linhas.find((l) => l.codigo === "2504009")!;
    expect(campina.nome).toMatch(/Campina Grande/i);
    expect(campina.posicao).toBeGreaterThan(1);

    const filtradas = filtrarLinhasRanking(ranking.linhas, {
      consulta: "campina",
    });
    expect(filtradas.some((l) => l.codigo === "2504009")).toBe(true);
    const achada = filtradas.find((l) => l.codigo === "2504009")!;
    expect(achada.posicao).toBe(campina.posicao);
    // Não renumerar: a primeira linha filtrada não vira #1 se não era.
    expect(filtradas[0]!.posicao).toBe(
      ranking.linhas.find((l) => l.codigo === filtradas[0]!.codigo)!.posicao,
    );

    const comAcento = filtrarLinhasRanking(ranking.linhas, {
      consulta: "São Luís",
    });
    const semAcento = filtrarLinhasRanking(ranking.linhas, {
      consulta: "sao luis",
    });
    expect(comAcento.map((l) => l.codigo)).toEqual(
      semAcento.map((l) => l.codigo),
    );
    expect(semAcento.length).toBeGreaterThan(0);
  });

  it("aceita nome + UF (ex.: campina pb, sao paulo)", () => {
    const nordeste = filtrarLinhasRanking(ranking.linhas, {
      consulta: "campina pb",
    });
    expect(nordeste.map((l) => l.codigo)).toContain("2504009");
    expect(nordeste.every((l) => l.uf === "PB")).toBe(true);

    const brasil = montarRankingMunicipios(dados, estado());
    const sp = filtrarLinhasRanking(brasil.linhas, { consulta: "sao paulo" });
    expect(sp.some((l) => l.codigo === "3550308")).toBe(true);
    expect(sp.find((l) => l.codigo === "3550308")!.posicao).toBe(1);
  });

  it("filtra só favoritas sem alterar posicao", () => {
    const favs = new Set(["2504009", "2611606"]); // Campina Grande, Recife
    const filtradas = filtrarLinhasRanking(ranking.linhas, {
      somenteFavoritas: true,
      favoritas: favs,
    });
    expect(filtradas.map((l) => l.codigo).sort()).toEqual(
      [...favs]
        .filter((c) => ranking.linhas.some((l) => l.codigo === c))
        .sort(),
    );
    for (const l of filtradas) {
      expect(l.posicao).toBe(
        ranking.linhas.find((x) => x.codigo === l.codigo)!.posicao,
      );
    }
  });

  it("combina busca e favoritas", () => {
    const favs = new Set(["2504009", "2611606", "2304400"]); // CG, Recife, Fortaleza
    const filtradas = filtrarLinhasRanking(ranking.linhas, {
      consulta: "campina",
      somenteFavoritas: true,
      favoritas: favs,
    });
    expect(filtradas.map((l) => l.codigo)).toEqual(["2504009"]);
    expect(filtradas[0]!.posicao).toBe(
      ranking.linhas.find((l) => l.codigo === "2504009")!.posicao,
    );
  });

  it("consulta vazia / sem match devolve cópia ou lista vazia", () => {
    const todas = filtrarLinhasRanking(ranking.linhas, { consulta: "  " });
    expect(todas).toEqual(ranking.linhas);
    expect(todas).not.toBe(ranking.linhas);

    const vazias = filtrarLinhasRanking(ranking.linhas, {
      consulta: "xyzzy-cidade-inexistente",
    });
    expect(vazias).toEqual([]);

    const favVazio = filtrarLinhasRanking(ranking.linhas, {
      somenteFavoritas: true,
      favoritas: new Set(),
    });
    expect(favVazio).toEqual([]);
  });

  it("CSV exportado com filtro mantém a posição real", () => {
    const filtradas = filtrarLinhasRanking(ranking.linhas, {
      consulta: "campina grande",
    });
    const e = estado({ indicador: "crescimento", regiao: "nordeste" });
    const csv = csvRankingMunicipios({ linhas: filtradas, semValor: [] }, e);
    const linha = csv.slice(1).trimEnd().split("\r\n")[1]!;
    expect(linha.startsWith(String(filtradas[0]!.posicao) + ";")).toBe(true);
  });

  it("aceita município + UF com termos não contíguos (ex.: sao jose sc)", () => {
    const brasil = montarRankingMunicipios(dados, estado());
    const sj = filtrarLinhasRanking(brasil.linhas, {
      consulta: "sao jose sc",
    });
    expect(sj.length).toBeGreaterThan(0);
    expect(sj.every((l) => l.uf === "SC")).toBe(true);
    expect(sj.every((l) => /jos[eé]/i.test(l.nome))).toBe(true);
    for (const l of sj) {
      expect(l.posicao).toBe(
        brasil.linhas.find((x) => x.codigo === l.codigo)!.posicao,
      );
    }
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemRankingMunicipios(50, 5570, 5570, false)).toBe(
      "Mostrando 50 de 5.570 municípios",
    );
    expect(textoContagemRankingMunicipios(1, 1, 1, false)).toBe(
      "Mostrando 1 de 1 município",
    );
    expect(textoContagemRankingMunicipios(2, 2, 5570, true)).toBe(
      "Mostrando 2 de 5.570 municípios",
    );
    expect(textoContagemRankingMunicipios(0, 0, 5570, true)).toBe(
      "Nenhum município corresponde a este filtro",
    );
  });
});

describe("busca textual na URL (#/ranking/municipios ?q=)", () => {
  it("lê ?q= isolado, com trim e combinado com outros params", () => {
    expect(lerEstadoRankingMunicipios("#/ranking/municipios").q).toBe("");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?q=curitiba").q,
    ).toBe("curitiba");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?q=%20sao%20paulo%20").q,
    ).toBe("sao paulo");
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?uf=pr&indicador=por-mil&q=curitiba",
      ).q,
    ).toBe("curitiba");
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?q=curitiba&regiao=sul")
        .q,
    ).toBe("curitiba");
    expect(lerEstadoRankingMunicipios("#/ranking/estados?q=sul").q).toBe("");
    expect(lerEstadoRankingMunicipios("#/ranking/municipios?q=").q).toBe("");
    expect(lerEstadoRankingMunicipios("#/ranking/municipios?q=+++").q).toBe("");
  });

  it("hash omite ?q= vazio e preserva demais params", () => {
    expect(hashRankingMunicipios(estado())).toBe("#/ranking/municipios");
    expect(hashRankingMunicipios(estado({ q: "   " }))).toBe(
      "#/ranking/municipios",
    );
    expect(hashRankingMunicipios(estado({ q: "curitiba" }))).toBe(
      "#/ranking/municipios?q=curitiba",
    );
    expect(
      hashRankingMunicipios(
        estado({ uf: "PR", indicador: "por-mil", q: "curitiba" }),
      ),
    ).toBe("#/ranking/municipios?indicador=por-mil&uf=pr&q=curitiba");
    expect(
      hashRankingMunicipios(estado({ regiao: "sul", q: "porto alegre" })),
    ).toBe("#/ranking/municipios?regiao=sul&q=porto%20alegre");
  });

  it("ida e volta: lerEstado + hash com ?q=", () => {
    for (const q of ["", "curitiba", "sao paulo"] as const) {
      for (const parcial of [
        {},
        { uf: "PR" as const },
        { regiao: "sul" as const, indicador: "por-mil" as const },
      ]) {
        const e = estado({ ...parcial, q });
        const hash = hashRankingMunicipios(e);
        expect(lerEstadoRankingMunicipios(hash)).toEqual(e);
        expect(lerRota(hash)).toEqual({ pagina: "ranking-municipios" });
        expect(lerEstadoRankingMunicipios(hash)).toEqual(e);
      }
    }
  });

  it("presets preservam ?q=", () => {
    const base = estado({ uf: "PR", q: "curitiba" });
    const aplicado = aplicarPresetRankingMunicipios(
      base,
      PRESETS_RANKING_MUNICIPIOS[0]!,
    );
    expect(aplicado.q).toBe("curitiba");
    expect(hashRankingMunicipios(aplicado)).toContain("q=curitiba");
    expect(hashRankingMunicipios(aplicado)).toContain("uf=pr");
  });

  it("carregamento inicial: ?q= filtra e preserva posição real", () => {
    const ranking = montarRankingMunicipios(dados, estado(), {});
    const q = lerEstadoRankingMunicipios("#/ranking/municipios?q=curitiba").q;
    expect(q).toBe("curitiba");
    const filtradas = filtrarLinhasRanking(ranking.linhas, { consulta: q });
    expect(filtradas.length).toBeGreaterThan(0);
    expect(filtradas.every((l) => /curitiba/i.test(l.nome))).toBe(true);
    for (const l of filtradas) {
      expect(l.posicao).toBe(
        ranking.linhas.find((x) => x.codigo === l.codigo)!.posicao,
      );
    }
    expect(
      filtrarLinhasRanking(ranking.linhas, {
        consulta: lerEstadoRankingMunicipios("#/ranking/municipios").q,
      }),
    ).toHaveLength(ranking.linhas.length);
  });

  it("sincronizarUrlRankingMunicipios usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlRankingMunicipios(
      estado({ uf: "PR", q: "curitiba" }),
      { hashAtual: "#/ranking/municipios", replaceState },
    );
    expect(hash).toBe("#/ranking/municipios?uf=pr&q=curitiba");
    expect(calls).toEqual(["#/ranking/municipios?uf=pr&q=curitiba"]);

    calls.length = 0;
    sincronizarUrlRankingMunicipios(estado({ uf: "PR", q: "curitiba" }), {
      hashAtual: "#/ranking/municipios?uf=pr&q=curitiba",
      replaceState,
    });
    expect(calls).toEqual([]);

    sincronizarUrlRankingMunicipios(estado({ uf: "PR", q: "" }), {
      hashAtual: "#/ranking/municipios?uf=pr&q=curitiba",
      replaceState,
    });
    expect(calls).toEqual(["#/ranking/municipios?uf=pr"]);
  });

  it("normaliza indicador inválido (idade-media / desconhecido) via replaceState", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };

    // idade-media só existe no ranking de estados — cai em frota total.
    const lidoIdade = lerEstadoRankingMunicipios(
      "#/ranking/municipios?indicador=idade-media",
    );
    expect(lidoIdade.indicador).toBe("total");
    expect(
      sincronizarUrlRankingMunicipios(lidoIdade, {
        hashAtual: "#/ranking/municipios?indicador=idade-media",
        replaceState,
      }),
    ).toBe("#/ranking/municipios");
    expect(calls).toEqual(["#/ranking/municipios"]);

    // Preserva filtros válidos (uf) ao dropar o indicador inválido.
    calls.length = 0;
    const lidoUf = lerEstadoRankingMunicipios(
      "#/ranking/municipios?indicador=idade-media&uf=SP",
    );
    expect(lidoUf).toMatchObject({ indicador: "total", uf: "SP" });
    expect(
      sincronizarUrlRankingMunicipios(lidoUf, {
        hashAtual: "#/ranking/municipios?indicador=idade-media&uf=SP",
        replaceState,
      }),
    ).toBe("#/ranking/municipios?uf=sp");
    expect(calls).toEqual(["#/ranking/municipios?uf=sp"]);

    // Valor desconhecido também some da URL canônica.
    calls.length = 0;
    const lidoXyz = lerEstadoRankingMunicipios(
      "#/ranking/municipios?indicador=xyz&regiao=sul&q=curitiba",
    );
    expect(lidoXyz.indicador).toBe("total");
    expect(
      sincronizarUrlRankingMunicipios(lidoXyz, {
        hashAtual: "#/ranking/municipios?indicador=xyz&regiao=sul&q=curitiba",
        replaceState,
      }),
    ).toBe("#/ranking/municipios?regiao=sul&q=curitiba");
    expect(calls).toEqual(["#/ranking/municipios?regiao=sul&q=curitiba"]);
  });

  it("página normaliza URL canônica no mount (replaceState)", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toMatch(/sincronizarUrlRankingMunicipios\(\s*e\s*\)/);
  });
});

describe("tipo de veículo (SENATRAN)", () => {
  const tipos = meta.tipos;

  it("resolve slug → coluna e ignora inválidos", () => {
    expect(resolverTipoColuna(null)).toBe("TOTAL");
    expect(resolverTipoColuna("total")).toBe("TOTAL");
    expect(resolverTipoColuna("caminhao")).toBe("CAMINHAO");
    expect(resolverTipoColuna("caminhao-trator")).toBe("CAMINHAO TRATOR");
    expect(resolverTipoColuna("caminhonete")).toBe("CAMINHONETE");
    expect(resolverTipoColuna("onibus")).toBe("ONIBUS");
    expect(resolverTipoColuna("micro-onibus")).toBe("MICRO-ONIBUS");
    expect(resolverTipoColuna("trator-rodas")).toBe("TRATOR RODAS");
    expect(resolverTipoColuna("xyz-invalido")).toBe("TOTAL");
    expect(resolverTipoColuna("CAMINHAO")).toBe("CAMINHAO");
    expect(resolverTipoColuna("caminhao", tipos)).toBe("CAMINHAO");
  });

  it("parse/serialização de &tipo= na URL canônica", () => {
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?tipo=caminhao"),
    ).toEqual(estado({ tipo: "CAMINHAO" }));
    expect(hashRankingMunicipios(estado({ tipo: "CAMINHAO" }))).toBe(
      "#/ranking/municipios?tipo=caminhao",
    );
    expect(
      hashRankingMunicipios(
        estado({ tipo: "CAMINHONETE", indicador: "por-mil" }),
      ),
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=por-mil");
    expect(
      hashRankingMunicipios(
        estado({ tipo: "ONIBUS", indicador: "tipo-pct", ordem: "asc" }),
      ),
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct&ord=valor-asc");
    // TOTAL omitido na URL.
    expect(hashRankingMunicipios(estado({ tipo: "TOTAL" }))).toBe(
      "#/ranking/municipios",
    );
    // Inválido → TOTAL.
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?tipo=foguete"),
    ).toEqual(estado());
    // tipo-pct sem tipo → total.
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=tipo-pct"),
    ).toEqual(estado({ indicador: "total" }));
    // Indicador fixo + tipo → tipo volta a TOTAL (indicador prevalece).
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?tipo=caminhao&indicador=crescimento",
      ),
    ).toEqual(estado({ indicador: "crescimento" }));
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?tipo=onibus&indicador=eletricos",
      ),
    ).toEqual(estado({ indicador: "eletricos" }));
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?tipo=caminhonete&indicador=motos-pct",
      ),
    ).toEqual(estado({ indicador: "motos-pct" }));
    // Ida e volta com tipo.
    for (const c of [
      estado({ tipo: "CAMINHAO", indicador: "total" }),
      estado({ tipo: "CAMINHONETE", indicador: "por-mil", porte: "100k-500k" }),
      estado({ tipo: "UTILITARIO", indicador: "tipo-pct", uf: "SP" }),
      estado({ tipo: "CAMINHAO TRATOR", indicador: "por-mil", regiao: "sul" }),
    ]) {
      const h = hashRankingMunicipios(c);
      expect(lerEstadoRankingMunicipios(h)).toEqual(c);
      expect(lerRota(h)).toEqual({ pagina: "ranking-municipios" });
      expect(lerEstadoRankingMunicipios(h)).toEqual(c);
    }
  });

  it("reconciliar / aoMudarTipo / aoMudarIndicador sem estados impossíveis", () => {
    expect(reconciliarTipoIndicador("CAMINHAO", "crescimento")).toEqual({
      tipo: "TOTAL",
      indicador: "crescimento",
    });
    expect(reconciliarTipoIndicador("TOTAL", "tipo-pct")).toEqual({
      tipo: "TOTAL",
      indicador: "total",
    });
    expect(reconciliarTipoIndicador("ONIBUS", "tipo-pct")).toEqual({
      tipo: "ONIBUS",
      indicador: "tipo-pct",
    });
    // UI: escolher tipo específico com indicador fixo → cai para total.
    expect(aoMudarTipo("CAMINHAO", "eletricos")).toEqual({
      tipo: "CAMINHAO",
      indicador: "total",
    });
    expect(aoMudarTipo("TOTAL", "tipo-pct")).toEqual({
      tipo: "TOTAL",
      indicador: "total",
    });
    expect(aoMudarTipo("CAMINHONETE", "por-mil")).toEqual({
      tipo: "CAMINHONETE",
      indicador: "por-mil",
    });
    // UI: escolher indicador fixo → zera tipo.
    expect(aoMudarIndicador("crescimento", "CAMINHAO")).toEqual({
      tipo: "TOTAL",
      indicador: "crescimento",
    });
    expect(aoMudarIndicador("tipo-pct", "CAMINHAO")).toEqual({
      tipo: "CAMINHAO",
      indicador: "tipo-pct",
    });
  });

  it("rótulos dinâmicos e indicadores disponíveis por tipo", () => {
    expect(indicadoresParaTipo("TOTAL")).toHaveLength(11);
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "eletricos-pct"),
    ).toBe(true);
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "diesel-pct"),
    ).toBe(true);
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "flex-pct"),
    ).toBe(true);
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "gasolina-pct"),
    ).toBe(true);
    expect(indicadoresParaTipo("CAMINHAO", tipos).map((i) => i.chave)).toEqual([
      "total",
      "por-mil",
      "tipo-pct",
    ]);
    const info = infoIndicadorEstado(
      { tipo: "CAMINHAO", indicador: "por-mil" },
      tipos,
    );
    expect(info.rotulo).toMatch(/Caminhão/);
    expect(info.rotulo).toMatch(/1\.000/);
    expect(
      infoIndicadorEstado({ tipo: "ONIBUS", indicador: "tipo-pct" }, tipos)
        .coluna,
    ).toMatch(/Ônibus|Onibus/i);
  });

  it("total / por-mil / % da frota para CAMINHAO e CAMINHONETE", () => {
    for (const tipo of ["CAMINHAO", "CAMINHONETE"] as const) {
      const rTotal = montarRankingMunicipios(
        dados,
        estado({ tipo, indicador: "total", uf: "AC" }),
      );
      expect(rTotal.linhas.length).toBeGreaterThan(0);
      for (const l of rTotal.linhas) {
        expect(l.valor).toBe(frota.municipios[l.codigo]![col(tipo)]);
        expect(l.uf).toBe("AC");
      }
      for (let i = 1; i < rTotal.linhas.length; i++)
        expect(rTotal.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
          rTotal.linhas[i]!.valor!,
        );

      const rMil = montarRankingMunicipios(
        dados,
        estado({ tipo, indicador: "por-mil", uf: "AC" }),
      );
      for (const l of rMil.linhas) {
        const esperado =
          (frota.municipios[l.codigo]![col(tipo)]! /
            municipios[l.codigo]!.populacao) *
          1000;
        expect(l.valor!).toBeCloseTo(esperado, 9);
      }

      const rPct = montarRankingMunicipios(
        dados,
        estado({ tipo, indicador: "tipo-pct", uf: "AC" }),
      );
      for (const l of rPct.linhas) {
        const total = frota.municipios[l.codigo]![col("TOTAL")]!;
        const v = frota.municipios[l.codigo]![col(tipo)]!;
        expect(l.valor!).toBeCloseTo((v / total) * 100, 9);
        expect(l.valor!).toBeGreaterThanOrEqual(0);
        expect(l.valor!).toBeLessThanOrEqual(100);
      }
    }
  });

  it("ordem asc e filtros combinados (região, uf, porte) com tipo", () => {
    const desc = montarRankingMunicipios(
      dados,
      estado({ tipo: "CAMINHAO", indicador: "total", uf: "RR" }),
    );
    const asc = montarRankingMunicipios(
      dados,
      estado({
        tipo: "CAMINHAO",
        indicador: "total",
        uf: "RR",
        ordem: "asc",
      }),
    );
    expect(asc.linhas.map((l) => l.codigo)).toEqual(
      [...desc.linhas].reverse().map((l) => l.codigo),
    );

    const nordeste = regiaoPorSlug("nordeste")!;
    const rReg = montarRankingMunicipios(
      dados,
      estado({
        tipo: "ONIBUS",
        indicador: "por-mil",
        regiao: "nordeste",
        porte: "100k-500k",
      }),
    );
    expect(
      rReg.linhas.every(
        (l) =>
          nordeste.ufs.includes(l.uf) &&
          l.populacao >= 100_000 &&
          l.populacao < 500_000,
      ),
    ).toBe(true);
    expect(rReg.linhas.some((l) => l.uf === "SP")).toBe(false);

    const rUf = montarRankingMunicipios(
      dados,
      estado({
        tipo: "UTILITARIO",
        indicador: "tipo-pct",
        uf: "CE",
        porte: "20k-100k",
      }),
    );
    expect(rUf.linhas.every((l) => l.uf === "CE")).toBe(true);
    expect(
      rUf.linhas.every((l) => porteDaPopulacao(l.populacao) === "20k-100k"),
    ).toBe(true);
  });

  it("CSV e nome do arquivo incluem o tipo específico", () => {
    const e = estado({
      tipo: "CAMINHAO",
      indicador: "total",
      uf: "AC",
    });
    const r = montarRankingMunicipios(dados, e);
    const csv = csvRankingMunicipios(r, e, tipos, "2026-10");
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "Posicao;Codigo_IBGE;Municipio;UF;Populacao;Caminhao;Mes_Referencia",
    );
    expect(linhas[1]!.startsWith("1;")).toBe(true);
    expect(nomeArquivoCsv(e, "2026-10")).toBe(
      "quantos-carros-ranking-municipios-2026-10-caminhao-ac.csv",
    );

    const eMil = estado({
      tipo: "CAMINHONETE",
      indicador: "por-mil",
      porte: "100k-500k",
    });
    const csvMil = csvRankingMunicipios(
      montarRankingMunicipios(dados, eMil),
      eMil,
      tipos,
      "2026-10",
    );
    expect(csvMil.slice(1).split("\r\n")[0]).toContain("Por_1000_Hab");
    expect(csvMil.slice(1).split("\r\n")[0]).toContain("Frota");
    expect(nomeArquivoCsv(eMil, "2026-10")).toBe(
      "quantos-carros-ranking-municipios-2026-10-por-mil-caminhonete-porte-100k-500k.csv",
    );

    const ePct = estado({ tipo: "ONIBUS", indicador: "tipo-pct" });
    expect(nomeArquivoCsv(ePct, "2026-10")).toBe(
      "quantos-carros-ranking-municipios-2026-10-tipo-pct-onibus.csv",
    );
    expect(slugTipo("CAMINHAO TRATOR")).toBe("caminhao-trator");
    expect(
      nomeArquivoCsv(
        estado({ tipo: "CAMINHAO TRATOR", indicador: "total", ordem: "asc" }),
        "2026-10",
      ),
    ).toBe(
      "quantos-carros-ranking-municipios-2026-10-caminhao-trator-menores.csv",
    );
  });

  it("com tipo TOTAL, indicadores e URLs antigas continuam iguais", () => {
    expect(hashRankingMunicipios(estado())).toBe("#/ranking/municipios");
    expect(
      hashRankingMunicipios(
        estado({
          indicador: "eletricos",
          uf: "SP",
          pop: 100_000,
          ordem: "asc",
        }),
      ),
    ).toBe(
      "#/ranking/municipios?indicador=eletricos&uf=sp&pop=100000&ord=valor-asc",
    );
    const r = montarRankingMunicipios(dados, estado());
    expect(r.linhas[0]!.codigo).toBe("3550308");
    expect(r.linhas[0]!.valor).toBe(frota.municipios["3550308"]![col("TOTAL")]);
  });

  it("hrefRankingTipoVeiculo: Brasil, região, UF e round-trip", () => {
    expect(hrefRankingTipoVeiculo("CAMINHAO")).toBe(
      "#/ranking/municipios?tipo=caminhao",
    );
    expect(hrefRankingTipoVeiculo("CAMINHAO", { regiao: "sul" })).toBe(
      "#/ranking/municipios?tipo=caminhao&regiao=sul",
    );
    expect(hrefRankingTipoVeiculo("CAMINHAO", { uf: "PR" })).toBe(
      "#/ranking/municipios?tipo=caminhao&uf=pr",
    );
    // Município: escopo pela UF.
    expect(hrefRankingTipoVeiculo("MOTOCICLETA", { uf: "SP" })).toBe(
      "#/ranking/municipios?tipo=motocicleta&uf=sp",
    );
    // UF limpa região (URL canônica).
    expect(hrefRankingTipoVeiculo("ONIBUS", { regiao: "sul", uf: "PR" })).toBe(
      "#/ranking/municipios?tipo=onibus&uf=pr",
    );

    const br = lerEstadoRankingMunicipios(hrefRankingTipoVeiculo("CAMINHAO"));
    expect(br).toMatchObject({
      indicador: "total",
      tipo: "CAMINHAO",
      regiao: null,
      uf: null,
      pop: 0,
      porte: "",
      ordem: ORDEM_MUNICIPIOS_PADRAO,
    });
    const reg = lerEstadoRankingMunicipios(
      hrefRankingTipoVeiculo("CAMINHAO", { regiao: "nordeste" }),
    );
    expect(reg).toMatchObject({
      tipo: "CAMINHAO",
      regiao: "nordeste",
      uf: null,
      pop: 0,
    });
    const uf = lerEstadoRankingMunicipios(
      hrefRankingTipoVeiculo("UTILITARIO", { uf: "ce", regiao: "nordeste" }),
    );
    expect(uf).toMatchObject({
      tipo: "UTILITARIO",
      uf: "CE",
      regiao: null,
      pop: 0,
    });
  });

  it("links de tipo → ranking (Brasil, Região, Estado e Município)", () => {
    expect(hashTipoRankingMunicipios("CAMINHAO", { nivel: "brasil" })).toBe(
      hrefRankingTipoVeiculo("CAMINHAO"),
    );
    expect(
      hashTipoRankingMunicipios("CAMINHAO", {
        nivel: "regiao",
        slug: "sul",
        nome: "Sul",
      }),
    ).toBe(hrefRankingTipoVeiculo("CAMINHAO", { regiao: "sul" }));
    expect(
      hashTipoRankingMunicipios("CAMINHAO", {
        nivel: "estado",
        uf: "PR",
        nome: "Paraná",
      }),
    ).toBe(hrefRankingTipoVeiculo("CAMINHAO", { uf: "PR" }));
    // Município: mesmo escopo de estado (situar a cidade na UF).
    expect(
      hashTipoRankingMunicipios("MOTOCICLETA", {
        nivel: "estado",
        uf: "sp",
        nome: "São Paulo",
      }),
    ).toBe(hrefRankingTipoVeiculo("MOTOCICLETA", { uf: "sp" }));

    expect(tituloLinkTipoRanking("Caminhão", { nivel: "brasil" })).toBe(
      "Ver ranking de municípios por Caminhão no Brasil",
    );
    expect(
      tituloLinkTipoRanking("Caminhão", {
        nivel: "regiao",
        slug: "sul",
        nome: "Sul",
      }),
    ).toBe("Ver ranking de municípios por Caminhão na Região Sul");
    expect(
      tituloLinkTipoRanking("Caminhão", {
        nivel: "estado",
        uf: "PR",
        nome: "Paraná",
      }),
    ).toBe("Ver ranking de municípios por Caminhão no Paraná");

    const thBr = thTipoRankingMunicipios("CAMINHAO", "Caminhão", {
      nivel: "brasil",
    });
    expect(thBr).toContain('<th scope="row">');
    expect(thBr).toContain('class="tabela-posicao-link"');
    expect(thBr).toContain('href="#/ranking/municipios?tipo=caminhao"');
    expect(thBr).toContain(
      'title="Ver ranking de municípios por Caminhão no Brasil"',
    );
    expect(thBr).toContain(">Caminhão</a></th>");
    expect(thBr).not.toContain("Total");

    const thPr = thTipoRankingMunicipios("CAMINHAO", "Caminhão", {
      nivel: "estado",
      uf: "PR",
      nome: "Paraná",
    });
    expect(thPr).toContain(
      'title="Ver ranking de municípios por Caminhão no Paraná"',
    );
    expect(thPr).toContain(
      'href="#/ranking/municipios?tipo=caminhao&amp;uf=pr"',
    );
    expect(thPr).toContain('class="tabela-posicao-link"');
  });
});

describe("resumirLinhasRanking", () => {
  const linha = (
    codigo: string,
    parcial: Partial<LinhaRankingMunicipio> = {},
  ): LinhaRankingMunicipio => {
    const m = municipios[codigo]!;
    return {
      codigo,
      nome: m.nome,
      uf: m.uf,
      populacao: m.populacao,
      total: frota.municipios[codigo]![col("TOTAL")]!,
      valor: frota.municipios[codigo]![col("TOTAL")]!,
      posicao: 1,
      ...parcial,
    };
  };

  it("lista vazia zera totais e deixa taxas nulas", () => {
    const r = resumirLinhasRanking([], dados, "TOTAL");
    expect(r).toEqual({
      municipios: 0,
      populacao: 0,
      frotaTotal: 0,
      frotaTipo: 0,
      porMil: null,
      pctFrota: null,
      pctFrotaBrasil: null,
    });
  });

  it("Brasil inteiro: soma frota/população e não reporta % do Brasil", () => {
    const rMontado = montarRankingMunicipios(dados, estado());
    const r = resumirLinhasRanking(rMontado.linhas, dados, "TOTAL");
    expect(r.municipios).toBe(rMontado.linhas.length);
    expect(r.municipios).toBe(Object.keys(municipios).length);
    let pop = 0;
    let frotaTotal = 0;
    for (const l of rMontado.linhas) {
      if (l.populacao > 0) pop += l.populacao;
      frotaTotal += l.total;
    }
    expect(r.populacao).toBe(pop);
    expect(r.frotaTotal).toBe(frotaTotal);
    expect(r.frotaTipo).toBe(frotaTotal);
    expect(r.porMil).toBeCloseTo((frotaTotal / pop) * 1000, 9);
    expect(r.pctFrota).toBeNull();
    expect(r.pctFrotaBrasil).toBeNull();
  });

  it("recorte por UF e porte: taxa agregada real e % da frota do Brasil", () => {
    const rMontado = montarRankingMunicipios(
      dados,
      estado({ uf: "PR", porte: "100k-500k" }),
    );
    const r = resumirLinhasRanking(rMontado.linhas, dados, "TOTAL");
    expect(r.municipios).toBe(rMontado.linhas.length);
    expect(r.municipios).toBeGreaterThan(0);
    expect(r.municipios).toBeLessThan(Object.keys(municipios).length);
    expect(r.pctFrota).toBeNull();
    expect(r.pctFrotaBrasil).not.toBeNull();
    let totalBrasil = 0;
    for (const codigo of Object.keys(municipios))
      totalBrasil += frota.municipios[codigo]![col("TOTAL")]!;
    expect(r.pctFrotaBrasil!).toBeCloseTo(
      (r.frotaTotal / totalBrasil) * 100,
      9,
    );
    expect(r.porMil).toBeCloseTo((r.frotaTipo / r.populacao) * 1000, 9);
  });

  it("MOTOCICLETA e CAMINHAO: frotaTipo, pctFrota e porMil do tipo", () => {
    for (const tipo of ["MOTOCICLETA", "CAMINHAO"] as const) {
      const rMontado = montarRankingMunicipios(
        dados,
        estado({ uf: "PR", tipo, indicador: "total" }),
      );
      const r = resumirLinhasRanking(rMontado.linhas, dados, tipo);
      let frotaTipo = 0;
      let frotaTotal = 0;
      let pop = 0;
      for (const l of rMontado.linhas) {
        frotaTipo += frota.municipios[l.codigo]![col(tipo)]!;
        frotaTotal += l.total;
        if (l.populacao > 0) pop += l.populacao;
      }
      expect(r.frotaTipo).toBe(frotaTipo);
      expect(r.frotaTotal).toBe(frotaTotal);
      expect(r.pctFrota).toBeCloseTo((frotaTipo / frotaTotal) * 100, 9);
      expect(r.porMil).toBeCloseTo((frotaTipo / pop) * 1000, 9);
      expect(r.pctFrotaBrasil).not.toBeNull();
    }
  });

  it("população zero → porMil null (soma só valores positivos)", () => {
    const r = resumirLinhasRanking(
      [
        linha("3550308", { populacao: 0 }),
        {
          codigo: "9999999",
          nome: "Fantasma",
          uf: "XX",
          populacao: -10,
          total: 100,
          valor: 100,
          posicao: 2,
        },
      ],
      dados,
      "TOTAL",
    );
    expect(r.populacao).toBe(0);
    expect(r.frotaTotal).toBe(
      frota.municipios["3550308"]![col("TOTAL")]! + 100,
    );
    expect(r.porMil).toBeNull();
  });

  it("taxa agregada real ≠ média simples das taxas individuais", () => {
    // Cidade grande com taxa baixa + cidade pequena com taxa alta.
    const a = linha("3550308"); // São Paulo
    const b = linha("4106902"); // Curitiba (ou outro do PR)
    // Monta duas linhas sintéticas com pops bem diferentes.
    const linhas: LinhaRankingMunicipio[] = [
      { ...a, populacao: 1_000_000, total: 100_000, valor: 100 },
      { ...b, populacao: 1_000, total: 500, valor: 500 },
    ];
    const r = resumirLinhasRanking(linhas, dados, "TOTAL");
    const agregada = ((100_000 + 500) / (1_000_000 + 1_000)) * 1000;
    const mediaSimples = (100 + 500) / 2; // taxas individuais 100 e 500
    expect(r.porMil).toBeCloseTo(agregada, 9);
    expect(r.porMil).not.toBeCloseTo(mediaSimples, 1);
  });
});

describe("ordenarLinhasRankingMunicipios / proximaOrdemMunicipios", () => {
  const base = (): LinhaRankingMunicipio[] => [
    {
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      populacao: 11_000_000,
      total: 9000,
      valor: 90,
      posicao: 0,
    },
    {
      codigo: "3304557",
      nome: "Rio de Janeiro",
      uf: "RJ",
      populacao: 6_000_000,
      total: 5000,
      valor: 50,
      posicao: 0,
    },
    {
      codigo: "2304400",
      nome: "Fortaleza",
      uf: "CE",
      populacao: 2_500_000,
      total: 3000,
      valor: 80,
      posicao: 0,
    },
    {
      codigo: "4106902",
      nome: "Curitiba",
      uf: "PR",
      populacao: 1_800_000,
      total: 4000,
      valor: null,
      posicao: 0,
    },
  ];

  const codigos = (ordem: EstadoOrdemMunicipios | "asc" | "desc") =>
    ordenarLinhasRankingMunicipios(base(), ordem).map((l) => l.codigo);

  it("lista todas as colunas ordenáveis com direção padrão", () => {
    expect(ORDENS_RANKING_MUNICIPIOS.map((o) => o.valor)).toEqual([
      "valor",
      "total",
      "populacao",
      "municipio",
      "uf",
    ]);
    expect(ehColunaOrdemMunicipios("valor")).toBe(true);
    expect(ehColunaOrdemMunicipios("xyz")).toBe(false);
    expect(direcaoInicialOrdemMunicipios("municipio")).toBe(true);
    expect(direcaoInicialOrdemMunicipios("valor")).toBe(false);
    expect(ORDEM_MUNICIPIOS_PADRAO).toEqual({
      coluna: "valor",
      crescente: false,
    });
  });

  it("ordena cada coluna em asc e desc", () => {
    expect(codigos(ORDEM_MUNICIPIOS_PADRAO)).toEqual([
      "3550308",
      "2304400",
      "3304557",
      "4106902",
    ]);
    expect(codigos({ coluna: "valor", crescente: true })).toEqual([
      "3304557",
      "2304400",
      "3550308",
      "4106902",
    ]);
    // totais: SP 9000, Rio 5000, Curitiba 4000, Fortaleza 3000
    expect(codigos({ coluna: "total", crescente: false })).toEqual([
      "3550308",
      "3304557",
      "4106902",
      "2304400",
    ]);
    expect(codigos({ coluna: "total", crescente: true })).toEqual([
      "2304400",
      "4106902",
      "3304557",
      "3550308",
    ]);
    expect(codigos({ coluna: "populacao", crescente: false })).toEqual([
      "3550308",
      "3304557",
      "2304400",
      "4106902",
    ]);
    expect(codigos({ coluna: "municipio", crescente: true })).toEqual([
      "4106902",
      "2304400",
      "3304557",
      "3550308",
    ]);
    expect(codigos({ coluna: "municipio", crescente: false })).toEqual([
      "3550308",
      "3304557",
      "2304400",
      "4106902",
    ]);
    expect(codigos({ coluna: "uf", crescente: true })).toEqual([
      "2304400",
      "4106902",
      "3304557",
      "3550308",
    ]);
    expect(codigos({ coluna: "uf", crescente: false })).toEqual([
      "3550308",
      "3304557",
      "4106902",
      "2304400",
    ]);
  });

  it("nulos do indicador ficam no fim em qualquer direção", () => {
    const desc = ordenarLinhasRankingMunicipios(base(), {
      coluna: "valor",
      crescente: false,
    });
    const asc = ordenarLinhasRankingMunicipios(base(), {
      coluna: "valor",
      crescente: true,
    });
    expect(desc[desc.length - 1]!.codigo).toBe("4106902");
    expect(asc[asc.length - 1]!.codigo).toBe("4106902");
    expect(desc[desc.length - 1]!.valor).toBeNull();
  });

  it("desempate determinístico: valor desc, nome A–Z, código", () => {
    const empate: LinhaRankingMunicipio[] = [
      {
        codigo: "2",
        nome: "Beta",
        uf: "SP",
        populacao: 100,
        total: 50,
        valor: 10,
        posicao: 0,
      },
      {
        codigo: "1",
        nome: "Alfa",
        uf: "SP",
        populacao: 100,
        total: 50,
        valor: 10,
        posicao: 0,
      },
      {
        codigo: "3",
        nome: "Alfa",
        uf: "RJ",
        populacao: 200,
        total: 50,
        valor: 20,
        posicao: 0,
      },
    ];
    expect(
      ordenarLinhasRankingMunicipios(empate, {
        coluna: "total",
        crescente: false,
      }).map((l) => l.codigo),
    ).toEqual(["3", "1", "2"]);
  });

  it("não muta a lista original", () => {
    const lista = base();
    const copia = lista.map((l) => ({ ...l }));
    ordenarLinhasRankingMunicipios(lista, {
      coluna: "municipio",
      crescente: true,
    });
    expect(lista).toEqual(copia);
  });

  it("proximaOrdem: 1º clique padrão; novo clique inverte; troca reinicia", () => {
    const a = proximaOrdemMunicipios(ORDEM_MUNICIPIOS_PADRAO, "populacao");
    expect(a).toEqual({ coluna: "populacao", crescente: false });
    expect(proximaOrdemMunicipios(a, "populacao")).toEqual({
      coluna: "populacao",
      crescente: true,
    });
    const m = proximaOrdemMunicipios(ORDEM_MUNICIPIOS_PADRAO, "municipio");
    expect(m).toEqual({ coluna: "municipio", crescente: true });
    expect(proximaOrdemMunicipios(m, "municipio")).toEqual({
      coluna: "municipio",
      crescente: false,
    });
    expect(proximaOrdemMunicipios(m, "uf")).toEqual({
      coluna: "uf",
      crescente: true,
    });
  });

  it("normalizar / serializar: ?ord= canônico; legado ordem/dir ainda parseado", () => {
    expect(normalizarOrdemMunicipios("asc")).toEqual(ordemAsc);
    expect(normalizarOrdemMunicipios("desc")).toEqual(ORDEM_MUNICIPIOS_PADRAO);
    expect(normalizarOrdemMunicipios("municipio")).toEqual({
      coluna: "municipio",
      crescente: true,
    });
    expect(serializarOrdemMunicipios(ORDEM_MUNICIPIOS_PADRAO)).toBeNull();
    expect(serializarOrdemMunicipios(ordemAsc)).toBe("valor-asc");
    expect(
      serializarOrdemMunicipios({ coluna: "municipio", crescente: true }),
    ).toBe("municipio");
    expect(
      serializarOrdemMunicipios({ coluna: "populacao", crescente: true }),
    ).toBe("populacao-asc");
    expect(serializarOrdemMunicipiosLegado(ORDEM_MUNICIPIOS_PADRAO)).toEqual(
      {},
    );
    expect(serializarOrdemMunicipiosLegado(ordemAsc)).toEqual({
      ordem: "asc",
    });
  });

  it("CSV acompanha a ordem ativa da coluna", () => {
    const e = estado({
      uf: "RR",
      ordem: { coluna: "municipio", crescente: true },
    });
    const r = montarRankingMunicipios(dados, e);
    const csv = csvRankingMunicipios(r, e);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas.length).toBe(r.linhas.length + 1);
    for (let i = 1; i < r.linhas.length; i++) {
      expect(
        r.linhas[i - 1]!.nome.localeCompare(r.linhas[i]!.nome, "pt-BR"),
      ).toBeLessThanOrEqual(0);
    }
    expect(linhas[1]!).toContain(r.linhas[0]!.nome);
    expect(nomeArquivoCsv(e)).toBe(
      "quantos-carros-ranking-municipios-rr-municipio-asc.csv",
    );
    expect(
      nomeArquivoCsv(
        estado({ ordem: { coluna: "populacao", crescente: false } }),
      ),
    ).toBe("quantos-carros-ranking-municipios-populacao-desc.csv");
  });

  it("montarRankingMunicipios aplica a coluna escolhida", () => {
    const porNome = montarRankingMunicipios(
      dados,
      estado({ uf: "AC", ordem: { coluna: "municipio", crescente: true } }),
    );
    for (let i = 1; i < porNome.linhas.length; i++) {
      expect(
        porNome.linhas[i - 1]!.nome.localeCompare(
          porNome.linhas[i]!.nome,
          "pt-BR",
        ),
      ).toBeLessThanOrEqual(0);
    }
    expect(porNome.linhas[0]!.posicao).toBe(1);
    const porPop = montarRankingMunicipios(
      dados,
      estado({ uf: "AC", ordem: { coluna: "populacao", crescente: false } }),
    );
    for (let i = 1; i < porPop.linhas.length; i++) {
      expect(porPop.linhas[i - 1]!.populacao).toBeGreaterThanOrEqual(
        porPop.linhas[i]!.populacao,
      );
    }
  });
});

describe("atalhoCompararTopMunicipiosRanking", () => {
  const base = (
    parcial: Partial<LinhaRankingMunicipio> & { codigo: string },
  ): LinhaRankingMunicipio => ({
    nome: parcial.nome ?? parcial.codigo,
    uf: parcial.uf ?? "SP",
    populacao: parcial.populacao ?? 1000,
    total: parcial.total ?? 100,
    valor: parcial.valor ?? 100,
    posicao: parcial.posicao ?? 1,
    ...parcial,
  });

  it("null / oculto com menos de 2 linhas", () => {
    expect(atalhoCompararTopMunicipiosRanking([])).toBeNull();
    expect(
      atalhoCompararTopMunicipiosRanking([base({ codigo: "3550308" })]),
    ).toBeNull();
    expect(rotuloCompararTopMunicipiosRanking(2)).toBe(
      "Comparar top 2 cidades",
    );
    expect(rotuloCompararTopMunicipiosRanking(3)).toBe(
      "Comparar top 3 cidades",
    );
  });

  it("2 cidades: Comparar top 2 cidades", () => {
    expect(
      atalhoCompararTopMunicipiosRanking([
        base({ codigo: "3550308" }),
        base({ codigo: "3304557" }),
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557",
      rotulo: "Comparar top 2 cidades",
    });
  });

  it("3+: Comparar top 3 cidades e só os 3 primeiros", () => {
    expect(
      atalhoCompararTopMunicipiosRanking([
        base({ codigo: "3550308" }),
        base({ codigo: "3304557" }),
        base({ codigo: "2304400" }),
        base({ codigo: "4106902" }),
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557,2304400",
      rotulo: "Comparar top 3 cidades",
    });
  });

  it("acompanha filtro ?q= e ordenação aria-sort", () => {
    const ranking = montarRankingMunicipios(
      dados,
      estado({ uf: "SC", ordem: { coluna: "valor", crescente: false } }),
    );
    // Filtro estreito: 1 cidade → link oculto.
    const uma = filtrarLinhasRanking(ranking.linhas, { consulta: "florian" });
    expect(uma.length).toBe(1);
    expect(atalhoCompararTopMunicipiosRanking(uma)).toBeNull();

    const porNome = ordenarLinhasRankingMunicipios(ranking.linhas, {
      coluna: "municipio",
      crescente: true,
    });
    const cmpNome = atalhoCompararTopMunicipiosRanking(porNome);
    expect(cmpNome).not.toBeNull();
    expect(cmpNome!.rotulo).toBe("Comparar top 3 cidades");
    expect(cmpNome!.href).toBe(
      `#/comparar?cidades=${porNome[0]!.codigo},${porNome[1]!.codigo},${porNome[2]!.codigo}`,
    );

    const porValor = ordenarLinhasRankingMunicipios(ranking.linhas, {
      coluna: "valor",
      crescente: false,
    });
    const cmpValor = atalhoCompararTopMunicipiosRanking(porValor);
    expect(cmpValor!.href).toBe(
      `#/comparar?cidades=${porValor[0]!.codigo},${porValor[1]!.codigo},${porValor[2]!.codigo}`,
    );
    expect(cmpValor!.href).not.toBe(cmpNome!.href);

    // Recorte com exatamente 2: rótulo top 2.
    const duas = porValor.slice(0, 2);
    expect(atalhoCompararTopMunicipiosRanking(duas)).toEqual({
      href: `#/comparar?cidades=${duas[0]!.codigo},${duas[1]!.codigo}`,
      rotulo: "Comparar top 2 cidades",
    });
  });
});

describe("sortearMunicipioRanking / botaoCidadeAleatoriaRanking", () => {
  const base = (
    parcial: Partial<LinhaRankingMunicipio> & { codigo: string },
  ): LinhaRankingMunicipio => ({
    nome: parcial.nome ?? parcial.codigo,
    uf: parcial.uf ?? "SP",
    populacao: parcial.populacao ?? 1000,
    total: parcial.total ?? 100,
    valor: parcial.valor ?? 100,
    posicao: parcial.posicao ?? 1,
    ...parcial,
  });

  it("null / botão oculto com 0 municípios", () => {
    expect(sortearMunicipioRanking([])).toBeNull();
    expect(botaoCidadeAleatoriaRanking([])).toBe("");
  });

  it("1 município: hash #/municipio/<ibge> e botão visível", () => {
    const uma = [base({ codigo: "3550308", nome: "São Paulo" })];
    expect(sortearMunicipioRanking(uma, () => 0)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
    expect(sortearMunicipioRanking(uma)).toMatch(/^#\/municipio\/3550308/);
    const btn = botaoCidadeAleatoriaRanking(uma);
    expect(btn).toContain("Cidade aleatória");
    expect(btn).toContain("data-rm-cidade-aleatoria");
    expect(btn).toContain('class="copiar-link"');
    expect(btn).toContain("deste recorte");
  });

  it("duplicatas e código vazio não contam como elegíveis extras", () => {
    expect(
      municipiosElegiveisSorteioRanking([
        base({ codigo: "3550308", nome: "São Paulo" }),
        base({ codigo: "3550308", nome: "São Paulo" }),
        base({ codigo: "  ", nome: "Vazio" }),
        base({ codigo: "", nome: "Sem código" }),
      ]),
    ).toEqual([{ codigo: "3550308", nome: "São Paulo" }]);
    expect(
      sortearMunicipioRanking([
        base({ codigo: "3550308" }),
        base({ codigo: "3550308" }),
      ]),
    ).toMatch(/^#\/municipio\/3550308/);
  });

  it("respeita o recorte filtrado atual (UF / busca)", () => {
    const ranking = montarRankingMunicipios(dados, estado({ uf: "AC" }));
    expect(ranking.linhas.length).toBeGreaterThan(1);
    for (let n = 0; n < 30; n++) {
      const hash = sortearMunicipioRanking(ranking.linhas);
      expect(hash).toMatch(/^#\/municipio\/\d{7}/);
      const codigo = hash!.match(/^#\/municipio\/(\d{7})/)![1]!;
      expect(ranking.linhas.some((l) => l.codigo === codigo)).toBe(true);
      expect(municipios[codigo]!.uf).toBe("AC");
    }

    const filtradas = filtrarLinhasRanking(ranking.linhas, {
      consulta: "rio branco",
    });
    expect(filtradas.length).toBeGreaterThan(0);
    const hashFiltro = sortearMunicipioRanking(filtradas, () => 0);
    expect(hashFiltro).toMatch(/^#\/municipio\/1200401/);
    expect(botaoCidadeAleatoriaRanking(filtradas)).toContain(
      "data-rm-cidade-aleatoria",
    );
  });

  it("rng clampeado escolhe extremos de forma determinística", () => {
    const lista = [
      base({ codigo: "3550308", nome: "São Paulo" }),
      base({ codigo: "3304557", nome: "Rio de Janeiro" }),
      base({ codigo: "2304400", nome: "Fortaleza" }),
    ];
    expect(sortearMunicipioRanking(lista, () => 0)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
    expect(sortearMunicipioRanking(lista, () => 0.9999)).toBe(
      "#/municipio/2304400-fortaleza",
    );
    expect(sortearMunicipioRanking(lista, () => 1)).toBe(
      "#/municipio/2304400-fortaleza",
    );
    expect(sortearMunicipioRanking(lista, () => -0.5)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
  });
});

describe("sortearDueloMunicipiosRanking / botaoSortearDueloMunicipiosRanking", () => {
  const base = (
    parcial: Partial<LinhaRankingMunicipio> & { codigo: string },
  ): LinhaRankingMunicipio => ({
    nome: parcial.nome ?? parcial.codigo,
    uf: parcial.uf ?? "SP",
    populacao: parcial.populacao ?? 1000,
    total: parcial.total ?? 100,
    valor: parcial.valor ?? 100,
    posicao: parcial.posicao ?? 1,
    ...parcial,
  });

  it("null / botão oculto com 0 ou 1 município", () => {
    expect(sortearDueloMunicipiosRanking([])).toBeNull();
    expect(botaoSortearDueloMunicipiosRanking([])).toBe("");
    expect(
      sortearDueloMunicipiosRanking([
        base({ codigo: "3550308", nome: "São Paulo" }),
      ]),
    ).toBeNull();
    expect(
      botaoSortearDueloMunicipiosRanking([
        base({ codigo: "3550308", nome: "São Paulo" }),
      ]),
    ).toBe("");
    // Duplicatas não contam como 2 elegíveis.
    expect(
      sortearDueloMunicipiosRanking([
        base({ codigo: "3550308" }),
        base({ codigo: "3550308" }),
      ]),
    ).toBeNull();
  });

  it("2 códigos IBGE sempre distintos e rota #/comparar?cidades=…", () => {
    const lista = [
      base({ codigo: "3550308", nome: "São Paulo" }),
      base({ codigo: "3304557", nome: "Rio de Janeiro" }),
      base({ codigo: "2304400", nome: "Fortaleza" }),
    ];
    const hash = sortearDueloMunicipiosRanking(lista, () => 0);
    expect(hash).toBe("#/comparar?cidades=3550308,3304557");
    const [a, b] = (hash!.split("cidades=")[1] ?? "").split(",");
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a).not.toBe(b);

    for (let n = 0; n < 30; n++) {
      const h = sortearDueloMunicipiosRanking(lista);
      expect(h).toMatch(/^#\/comparar\?cidades=\d{7},\d{7}$/);
      const partes = (h!.split("cidades=")[1] ?? "").split(",");
      expect(partes[0]).not.toBe(partes[1]);
      expect(lista.map((l) => l.codigo)).toContain(partes[0]);
      expect(lista.map((l) => l.codigo)).toContain(partes[1]);
    }
  });

  it("respeita o recorte filtrado atual (região / busca / piso)", () => {
    const ranking = montarRankingMunicipios(
      dados,
      estado({ uf: "SC", pop: 50_000 }),
    );
    expect(ranking.linhas.length).toBeGreaterThanOrEqual(2);
    for (let n = 0; n < 20; n++) {
      const h = sortearDueloMunicipiosRanking(ranking.linhas);
      expect(h).toMatch(/^#\/comparar\?cidades=\d{7},\d{7}$/);
      const [c1, c2] = (h!.split("cidades=")[1] ?? "").split(",");
      expect(c1).not.toBe(c2);
      for (const c of [c1!, c2!]) {
        expect(ranking.linhas.some((l) => l.codigo === c)).toBe(true);
        expect(municipios[c]!.uf).toBe("SC");
        expect(municipios[c]!.populacao).toBeGreaterThanOrEqual(50_000);
      }
    }

    // Filtro estreito: 1 cidade → duelo oculto.
    const uma = filtrarLinhasRanking(ranking.linhas, { consulta: "florian" });
    expect(uma.length).toBe(1);
    expect(sortearDueloMunicipiosRanking(uma)).toBeNull();
    expect(botaoSortearDueloMunicipiosRanking(uma)).toBe("");
    // Cidade aleatória continua disponível com 1.
    expect(botaoCidadeAleatoriaRanking(uma)).toContain(
      "data-rm-cidade-aleatoria",
    );
  });

  it("botão Sortear duelo com data-rm-sortear-duelo e classe copiar-link", () => {
    const btn = botaoSortearDueloMunicipiosRanking([
      base({ codigo: "3550308" }),
      base({ codigo: "3304557" }),
    ]);
    expect(btn).toBe(
      `<button type="button" class="copiar-link" data-rm-sortear-duelo ` +
        `data-sortear-duelo title="Sortear dois municípios distintos deste recorte para comparar" ` +
        `aria-label="Sortear duelo entre duas cidades">Sortear duelo</button>`,
    );
  });

  it("página liga Cidade aleatória e Sortear duelo ao lado de Comparar top", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoCidadeAleatoriaRanking");
    expect(pagina).toContain("botaoSortearDueloMunicipiosRanking");
    expect(pagina).toContain("sortearMunicipioRanking");
    expect(pagina).toContain("sortearDueloMunicipiosRanking");
    expect(pagina).toContain("data-rm-cidade-aleatoria");
    expect(pagina).toContain("data-rm-sortear-duelo");
    expect(pagina).toContain("atalhoCompararTopMunicipiosRanking");
    expect(pagina).not.toContain('from "./atalhos"');
  });
});

describe("slugBuscaRankingMunicipios", () => {
  it("slug seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaRankingMunicipios("")).toBe("");
    expect(slugBuscaRankingMunicipios("   ")).toBe("");
    expect(slugBuscaRankingMunicipios("campinas")).toBe("campinas");
    expect(slugBuscaRankingMunicipios("São José!")).toBe("sao-jose");
    expect(slugBuscaRankingMunicipios("  Porto Alegre  ")).toBe("porto-alegre");
    const longo = "a".repeat(80);
    expect(slugBuscaRankingMunicipios(longo).length).toBeLessThanOrEqual(40);
  });
});

describe("nomeArquivoCsv com busca ?q=", () => {
  it("inclui slug da busca e combina com UF/região/porte; vazio não altera", () => {
    expect(nomeArquivoCsv(estado())).toBe(
      "quantos-carros-ranking-municipios.csv",
    );
    expect(nomeArquivoCsv(estado({ q: "" }))).toBe(
      "quantos-carros-ranking-municipios.csv",
    );
    expect(nomeArquivoCsv(estado({ q: "   " }))).toBe(
      "quantos-carros-ranking-municipios.csv",
    );
    expect(nomeArquivoCsv(estado({ uf: "AC", q: "Rio Branco" }))).toBe(
      "quantos-carros-ranking-municipios-ac-rio-branco.csv",
    );
    expect(nomeArquivoCsv(estado({ q: "  São José  ", regiao: "sul" }))).toBe(
      "quantos-carros-ranking-municipios-sul-sao-jose.csv",
    );
    expect(
      nomeArquivoCsv(
        estado({
          indicador: "por-mil",
          uf: "SP",
          porte: "acima-500k",
          q: "Campinas!",
        }),
      ),
    ).toBe(
      "quantos-carros-ranking-municipios-por-mil-sp-porte-acima-500k-campinas.csv",
    );
    expect(
      nomeArquivoCsv(
        estado({
          indicador: "motos-pct",
          regiao: "nordeste",
          uf: "BA",
          porte: "100k-500k",
          ordem: "asc",
          q: "Salvador",
        }),
      ),
    ).toBe(
      "quantos-carros-ranking-municipios-motos-pct-ba-porte-100k-500k-menores-salvador.csv",
    );
  });
});

describe("Baixar CSV com filtro zerado (#/ranking/municipios)", () => {
  it("0 municípios: desabilita [data-rm-csv] e passa consultaLocal ao nome", () => {
    const ranking = montarRankingMunicipios(dados, estado({ uf: "AC" }));
    expect(
      filtrarLinhasRanking(ranking.linhas, {
        consulta: "xyzzy-cidade-inexistente",
      }),
    ).toEqual([]);
    const pagina = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('"[data-rm-csv]"');
    expect(pagina).toContain("csvBtn.disabled = filtradas.length === 0");
    expect(pagina).toContain("q: consultaLocal");
    expect(pagina).toContain("botaoExportarCsvRanking");
    expect(pagina).toContain("csvBtn.disabled = filtradas.length === 0");
    expect(pagina).toContain("nomeArquivoCsv(e, mes)");
  });
});

describe("ordenação na URL (#/ranking/municipios ?ord=)", () => {
  it("lê ?ord= válido, inválido e combinado com ?q=", () => {
    expect(lerEstadoRankingMunicipios("#/ranking/municipios").ordem).toEqual(
      ORDEM_MUNICIPIOS_PADRAO,
    );
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ord=municipio"),
    ).toMatchObject({
      ordem: { coluna: "municipio", crescente: true },
    });
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ord=municipio-desc"),
    ).toMatchObject({
      ordem: { coluna: "municipio", crescente: false },
    });
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ord=populacao"),
    ).toMatchObject({
      ordem: { coluna: "populacao", crescente: false },
    });
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ord=populacao-asc"),
    ).toMatchObject({
      ordem: { coluna: "populacao", crescente: true },
    });
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ord=valor-asc"),
    ).toMatchObject({
      ordem: { coluna: "valor", crescente: true },
    });
    expect(lerEstadoRankingMunicipios("#/ranking/municipios?ord=xyz")).toEqual(
      estado(),
    );
    expect(lerEstadoRankingMunicipios("#/ranking/municipios?ord=")).toEqual(
      estado(),
    );
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?q=curitiba&ord=municipio",
      ),
    ).toMatchObject({
      ordem: { coluna: "municipio", crescente: true },
      q: "curitiba",
    });
    // ?ord= tem prioridade sobre legado ordem=/dir=.
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?ord=populacao&ordem=municipio&dir=asc",
      ),
    ).toMatchObject({
      ordem: { coluna: "populacao", crescente: false },
    });
    // Legado ainda funciona sem ?ord=.
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ordem=asc"),
    ).toMatchObject({
      ordem: { coluna: "valor", crescente: true },
    });
  });

  it("hash omite ?ord= no padrão e preserva ?q= / filtros", () => {
    expect(hashRankingMunicipios(estado())).toBe("#/ranking/municipios");
    expect(
      hashRankingMunicipios(
        estado({ ordem: { coluna: "municipio", crescente: true } }),
      ),
    ).toBe("#/ranking/municipios?ord=municipio");
    expect(
      hashRankingMunicipios(
        estado({
          ordem: { coluna: "municipio", crescente: true },
          q: "porto",
          uf: "PR",
        }),
      ),
    ).toBe("#/ranking/municipios?uf=pr&ord=municipio&q=porto");
    expect(
      hashRankingMunicipios(
        estado({
          ordem: { coluna: "populacao", crescente: true },
          regiao: "sul",
          q: "porto",
        }),
      ),
    ).toBe("#/ranking/municipios?regiao=sul&ord=populacao-asc&q=porto");
    expect(
      hashRankingMunicipios(
        estado({ ordem: { coluna: "valor", crescente: true }, q: "sp" }),
      ),
    ).toBe("#/ranking/municipios?ord=valor-asc&q=sp");
  });

  it("ida e volta: lerEstado + hash com ?ord= e ?q=", () => {
    for (const c of [
      estado(),
      estado({ ordem: { coluna: "valor", crescente: true } }),
      estado({ ordem: { coluna: "municipio", crescente: true } }),
      estado({ ordem: { coluna: "municipio", crescente: false }, q: "a" }),
      estado({
        ordem: { coluna: "populacao", crescente: true },
        uf: "SP",
      }),
      estado({
        ordem: { coluna: "uf", crescente: false },
        porte: "100k-500k" as const,
        q: "rio",
      }),
    ]) {
      const hash = hashRankingMunicipios(c);
      expect(lerEstadoRankingMunicipios(hash)).toEqual(c);
      expect(hash).not.toMatch(/(?:^|[?&])ordem=/);
      expect(hash).not.toContain("dir=");
    }
  });

  it("carregamento inicial: ?ord= ordena municípios", () => {
    const e = lerEstadoRankingMunicipios(
      "#/ranking/municipios?uf=sp&ord=municipio",
    );
    expect(e.ordem).toEqual({ coluna: "municipio", crescente: true });
    const r = montarRankingMunicipios(dados, e);
    expect(r.linhas.length).toBeGreaterThan(1);
    for (let i = 1; i < r.linhas.length; i++) {
      expect(
        r.linhas[i - 1]!.nome.localeCompare(r.linhas[i]!.nome, "pt-BR"),
      ).toBeLessThanOrEqual(0);
    }
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?ord=xyz").ordem,
    ).toEqual(ORDEM_MUNICIPIOS_PADRAO);
  });

  it("sincronizarUrlRankingMunicipios atualiza ?ord= e preserva ?q=", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlRankingMunicipios(
      estado({
        q: "curitiba",
        uf: "PR",
        ordem: { coluna: "municipio", crescente: true },
      }),
      { hashAtual: "#/ranking/municipios?uf=pr&q=curitiba", replaceState },
    );
    expect(hash).toBe("#/ranking/municipios?uf=pr&ord=municipio&q=curitiba");
    expect(calls).toEqual([
      "#/ranking/municipios?uf=pr&ord=municipio&q=curitiba",
    ]);

    calls.length = 0;
    sincronizarUrlRankingMunicipios(
      estado({
        q: "curitiba",
        uf: "PR",
        ordem: { coluna: "municipio", crescente: true },
      }),
      {
        hashAtual: "#/ranking/municipios?uf=pr&ord=municipio&q=curitiba",
        replaceState,
      },
    );
    expect(calls).toEqual([]);

    sincronizarUrlRankingMunicipios(estado({ q: "curitiba", uf: "PR" }), {
      hashAtual: "#/ranking/municipios?uf=pr&ord=municipio&q=curitiba",
      replaceState,
    });
    expect(calls).toEqual(["#/ranking/municipios?uf=pr&q=curitiba"]);
  });

  it("página sincroniza ordenação via replaceState (aria-sort)", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("aplicarOrdem");
    expect(pagina).toContain("sincronizarUrlRankingMunicipios");
    expect(pagina).toContain("proximaOrdemMunicipios");
    expect(pagina).toContain('data-ordem="');
  });
});

describe("estrela de favoritar na tabela (#/ranking/municipios)", () => {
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
    const hSp = htmlNomeMunicipioRanking(SP, 1, store);
    const hRj = htmlNomeMunicipioRanking(RJ, 2, store);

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
    expect(hSp).toContain('class="rmm-mun"');
    expect(hSp).toContain('class="rmm-mun-nome"');
    expect(hSp).toContain('class="rm-pos rm-pos-podio-1"');
    expect(hSp).toContain("#1");
    expect(hRj).toContain('class="rmm-mun"');
    expect(hRj).toContain('class="rm-pos rm-pos-podio-2"');
    expect(hRj).toContain("#2");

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
  });

  it("página usa htmlNomeMunicipioRanking na célula do município", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("htmlNomeMunicipioRanking");
    const ranking = readFileSync(
      new URL("./ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    expect(ranking).toContain("soIcone: true");
    expect(ranking).toContain("botaoFavorito");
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
