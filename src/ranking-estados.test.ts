import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import type { MetaDim, NacionalDim } from "./dados-dim";
import type { MapaDim } from "./dim-mapa";
import type { NacionalHistorico } from "./historico";
import { hashCompararEstados } from "./comparar-mm-rotas";
import { BOM_UTF8 } from "./csv";
import {
  campoCsv,
  csvRankingEstados,
  nomeArquivoCsvEstados,
} from "./ranking-csv";
import {
  ESTADO_PADRAO,
  ORDENS_RANKING_ESTADOS,
  PRESETS_RANKING_ESTADOS,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
  aoMudarIndicador,
  aoMudarTipo,
  aplicarPresetRankingEstados,
  atalhoCompararTopEstadosRanking,
  botaoSortearDueloEstados,
  criterioOrientacaoEstados,
  dieselPctPorUf,
  dieselPorUf,
  flexPctPorUf,
  flexPorUf,
  gasolinaPctPorUf,
  gasolinaPorUf,
  direcaoPadraoColunaRankingEstados,
  ehColunaOrdemRankingEstados,
  ehRotaRankingEstados,
  eletricosPorUf,
  filtrarLinhasRankingEstados,
  hashRankingEstados,
  sincronizarUrlRankingEstados,
  hrefRankingEstadosTipoVeiculo,
  idadeMediaPorUf,
  indicadoresParaTipo,
  indicadoresParaTipoEstados,
  infoIndicador,
  infoIndicadorEstados,
  lerEstadoRankingEstados,
  montarRankingEstados,
  presetRankingEstadosAtivo,
  proximaOrdemRankingEstados,
  reconciliarTipoIndicador,
  resolverTipoColuna,
  resumirLinhasEstados,
  rotuloCompararTopEstadosRanking,
  slugBuscaRankingEstados,
  sortearDueloEstados,
  temUfsParaDueloEstados,
  textoContagemRankingEstados,
  textoOrientacaoEstados,
  ufsDistintasRankingEstados,
} from "./ranking-estados";
import {
  PRESETS_RANKING_MUNICIPIOS,
  abasRanking,
  hashRankingMunicipios,
  lerEstadoRankingMunicipios,
} from "./ranking-municipios";
import type {
  ColunaOrdemRankingEstados,
  EstadoRankingEstados,
  LinhaRankingEstado,
} from "./ranking-estados";
import {
  agregarLugar,
  coluna,
  crescimentoSerie,
  porMil,
  regiaoPorSlug,
} from "./regiao-estado";
import { lerRota } from "./rotas";
import { slugTipo } from "./selecao";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const municipios = ler<Municipios>("municipios.json");
const frota = ler<Frota>("frota/2026-10.json");
const nacional = ler<NacionalHistorico>("historico/nacional.json");
const combustivelMapa = ler<MapaDim>("dim/mapa/combustivel.json");
const dimMeta = ler<MetaDim>("dim/meta.json");
const nacionalDim = ler<NacionalDim>("dim/nacional.json");
const categorias = dimMeta.dimensoes.combustivel!.categorias!.map(
  (c) => c.slug,
);

const dados = { meta, municipios, frota } as unknown as Dados;
const extras = {
  nacional,
  combustivel: { mapa: combustivelMapa, categorias },
  idade: { meta: dimMeta, nacional: nacionalDim },
};
const estado = (
  p: Partial<EstadoRankingEstados> = {},
): EstadoRankingEstados => ({ ...ESTADO_PADRAO, ...p });

describe("PRESETS_RANKING_ESTADOS", () => {
  it("reexporta os 6 presets de municípios sem duplicar", () => {
    expect(PRESETS_RANKING_ESTADOS).toBe(PRESETS_RANKING_MUNICIPIOS);
    expect(PRESETS_RANKING_ESTADOS).toHaveLength(6);
    const ids = PRESETS_RANKING_ESTADOS.map((p) => p.id);
    expect(ids).toEqual([
      "frota-total",
      "carros-por-mil",
      "motos-pct",
      "caminhoes-pct",
      "crescimento",
      "eletricos",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PRESETS_RANKING_ESTADOS) {
      expect(p.rotulo.trim().length).toBeGreaterThan(0);
      expect(p.ordem).toEqual({ coluna: "valor", crescente: false });
      expect(p).toHaveProperty("indicador");
      expect(p).toHaveProperty("tipo");
    }
  });
});

describe("presetRankingEstadosAtivo", () => {
  it("reconhece cada preset", () => {
    for (const p of PRESETS_RANKING_ESTADOS) {
      expect(
        presetRankingEstadosAtivo(
          estado({
            indicador: p.indicador,
            tipo: p.tipo,
            ordem: p.ordem.crescente ? "asc" : "desc",
          }),
        ),
        p.id,
      ).toBe(p.id);
    }
    expect(presetRankingEstadosAtivo(estado())).toBe("frota-total");
  });

  it("ordem asc não casa com nenhum preset", () => {
    for (const p of PRESETS_RANKING_ESTADOS) {
      expect(
        presetRankingEstadosAtivo(
          estado({
            indicador: p.indicador,
            tipo: p.tipo,
            ordem: "asc",
          }),
        ),
        p.id,
      ).toBeNull();
    }
  });

  it("região mantém o preset ativo", () => {
    expect(
      presetRankingEstadosAtivo(
        estado({ indicador: "motos-pct", regiao: "nordeste" }),
      ),
    ).toBe("motos-pct");
    expect(
      presetRankingEstadosAtivo(
        estado({ indicador: "crescimento", regiao: "sul" }),
      ),
    ).toBe("crescimento");
    expect(
      presetRankingEstadosAtivo(
        estado({
          indicador: "tipo-pct",
          tipo: "CAMINHAO",
          regiao: "centro-oeste",
        }),
      ),
    ).toBe("caminhoes-pct");
  });

  it("combinações customizadas voltam null", () => {
    expect(
      presetRankingEstadosAtivo(estado({ indicador: "por-mil" })),
    ).toBeNull();
    expect(
      presetRankingEstadosAtivo(estado({ tipo: "ONIBUS", indicador: "total" })),
    ).toBeNull();
    expect(
      presetRankingEstadosAtivo(
        estado({ tipo: "CAMINHONETE", indicador: "tipo-pct" }),
      ),
    ).toBeNull();
    expect(
      presetRankingEstadosAtivo(estado({ ordenarPor: "populacao" })),
    ).toBeNull();
  });
});

describe("aplicarPresetRankingEstados", () => {
  it("preserva região e aplica indicador/tipo/ordem", () => {
    const base = estado({
      regiao: "sul",
      indicador: "total",
      tipo: "TOTAL",
      ordem: "desc",
    });
    const carros = PRESETS_RANKING_ESTADOS.find(
      (p) => p.id === "carros-por-mil",
    )!;
    const aplicado = aplicarPresetRankingEstados(base, carros);
    expect(aplicado).toEqual({
      ...base,
      indicador: "automoveis-por-mil",
      tipo: "TOTAL",
      ordem: "desc",
    });
    expect(aplicado.regiao).toBe("sul");
    expect(lerEstadoRankingEstados(hashRankingEstados(aplicado))).toEqual(
      aplicado,
    );

    const comRegiao = estado({
      regiao: "nordeste",
      indicador: "por-mil",
      ordem: "asc",
    });
    const caminhoes = PRESETS_RANKING_ESTADOS.find(
      (p) => p.id === "caminhoes-pct",
    )!;
    const comCaminhoes = aplicarPresetRankingEstados(comRegiao, caminhoes);
    expect(comCaminhoes).toEqual({
      ...comRegiao,
      indicador: "tipo-pct",
      tipo: "CAMINHAO",
      ordem: "desc",
      ordenarPor: "valor",
    });
    expect(comCaminhoes.regiao).toBe("nordeste");
    expect(lerEstadoRankingEstados(hashRankingEstados(comCaminhoes))).toEqual(
      comCaminhoes,
    );

    const outraColuna = estado({ ordenarPor: "populacao", ordem: "asc" });
    const reset = aplicarPresetRankingEstados(outraColuna, carros);
    expect(reset.ordenarPor).toBe("valor");
    expect(reset.ordem).toBe("desc");
  });

  it("hash de cada preset é válido e ida-e-volta", () => {
    for (const p of PRESETS_RANKING_ESTADOS) {
      const e = aplicarPresetRankingEstados(estado({ regiao: "norte" }), p);
      const h = hashRankingEstados(e);
      expect(h.startsWith("#/ranking/estados")).toBe(true);
      expect(lerEstadoRankingEstados(h)).toEqual(e);
      expect(presetRankingEstadosAtivo(e)).toBe(p.id);
    }
  });
});

describe("indicadores", () => {
  it("total de veículos em ordem decrescente, com os 27 estados", () => {
    const r = montarRankingEstados(dados, estado());
    expect(r.linhas.length + r.semValor.length).toBe(27);
    expect(r.linhas.length).toBe(27);
    expect(r.linhas[0]!.uf).toBe("SP");
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    expect(r.linhas[0]!.pctBrasil!).toBeGreaterThan(10);
  });

  it("por 1.000 habitantes usa a população agregada da UF", () => {
    for (const ind of [
      "por-mil",
      "automoveis-por-mil",
      "motocicletas-por-mil",
    ] as const) {
      const r = montarRankingEstados(
        dados,
        estado({ indicador: ind, regiao: "sul" }),
      );
      expect(r.linhas.length).toBe(3);
      expect(r.linhas.every((l) => l.valor! > 0)).toBe(true);
      for (let i = 1; i < r.linhas.length; i++)
        expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
          r.linhas[i]!.valor!,
        );
    }
  });

  it("crescimento 2013 → 2026 bate com series[uf].TOTAL da série nacional", () => {
    const r = montarRankingEstados(
      dados,
      estado({ indicador: "crescimento" }),
      extras,
    );
    expect(r.linhas.length).toBe(27);
    expect(r.semValor.length).toBe(0);
    const sp = r.linhas.find((l) => l.uf === "SP")!;
    const esperado = crescimentoSerie(nacional.series.SP!.TOTAL)!;
    expect(sp.valor!).toBeCloseTo(esperado, 9);
  });

  it("elétricos e híbridos agregam as categorias por UF", () => {
    for (const s of SLUGS_ELETRICOS) expect(categorias).toContain(s);
    const m = eletricosPorUf(dados, combustivelMapa, categorias);
    expect(m.size).toBe(27);
    expect(m.get("SP")!).toBeGreaterThan(0);
    expect(m.get("SP")!).toBeLessThan(100);
    const r = montarRankingEstados(
      dados,
      estado({ indicador: "eletricos" }),
      extras,
    );
    expect(r.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(true);
    expect(r.linhas.find((l) => l.uf === "SP")!.valor!).toBeCloseTo(
      m.get("SP")!,
      9,
    );
  });

  it("% de motocicletas na frota agrega MOTOCICLETA / TOTAL por UF", () => {
    const r = montarRankingEstados(dados, estado({ indicador: "motos-pct" }));
    expect(r.linhas.length).toBe(27);
    expect(r.semValor.length).toBe(0);
    expect(r.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(true);
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    const sp = r.linhas.find((l) => l.uf === "SP")!;
    expect(sp.valor!).toBeGreaterThan(0);
    expect(sp.valor!).toBeLessThan(100);
  });

  it("% de motos com TOTAL zero fica sem valor", () => {
    const muns: Municipios = {
      "1200013": { nome: "A", uf: "AC", populacao: 10_000 },
      "3500001": { nome: "B", uf: "SP", populacao: 100_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
      municipios: {
        "1200013": [0, 0, 0],
        "3500001": [2000, 1000, 400],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const r = montarRankingEstados(mini, estado({ indicador: "motos-pct" }));
    expect(r.semValor.map((l) => l.uf)).toContain("AC");
    const sp = r.linhas.find((l) => l.uf === "SP")!;
    expect(sp.valor!).toBeCloseTo(20, 9);
  });

  it("eletricos-pct: mesma agregação por UF, ordenado e hash estável", () => {
    const m = eletricosPorUf(dados, combustivelMapa, categorias);
    const r = montarRankingEstados(
      dados,
      estado({ indicador: "eletricos-pct" }),
      extras,
    );
    expect(r.linhas).toHaveLength(27);
    expect(r.semValor).toHaveLength(0);
    expect(r.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(true);
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    expect(r.linhas.find((l) => l.uf === "SP")!.valor!).toBeCloseTo(
      m.get("SP")!,
      9,
    );
    expect(
      lerEstadoRankingEstados("#/ranking/estados?indicador=eletricos-pct")
        .indicador,
    ).toBe("eletricos-pct");
    expect(hashRankingEstados(estado({ indicador: "eletricos-pct" }))).toBe(
      "#/ranking/estados?indicador=eletricos-pct",
    );
    expect(
      textoOrientacaoEstados(estado({ indicador: "eletricos-pct" })),
    ).toContain("maior % de elétricos e híbridos");
  });

  it("crescimento e elétricos exigem os arquivos extras", () => {
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "crescimento" })),
    ).toThrow();
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "eletricos" })),
    ).toThrow();
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "eletricos-pct" })),
    ).toThrow();
  });

  it("idade-media: mesma fórmula por UF, frota mais nova primeiro e hash estável", () => {
    const m = idadeMediaPorUf(nacionalDim, dimMeta);
    expect(m.size).toBe(27);
    expect(m.get("AP")!).toBeLessThan(m.get("RS")!);
    const r = montarRankingEstados(
      dados,
      estado({ indicador: "idade-media", ordem: "asc" }),
      extras,
    );
    expect(r.linhas).toHaveLength(27);
    expect(r.semValor).toHaveLength(0);
    for (let i = 1; i < r.linhas.length; i++) {
      expect(r.linhas[i - 1]!.valor!).toBeLessThanOrEqual(r.linhas[i]!.valor!);
    }
    expect(r.linhas[0]!.uf).toBe("AP");
    expect(r.linhas.find((l) => l.uf === "SP")!.valor!).toBeCloseTo(
      m.get("SP")!,
      9,
    );
    const antigo = montarRankingEstados(
      dados,
      estado({ indicador: "idade-media", ordem: "desc" }),
      extras,
    );
    expect(antigo.linhas[0]!.uf).toBe("RS");
    expect(
      lerEstadoRankingEstados("#/ranking/estados?indicador=idade-media"),
    ).toMatchObject({
      indicador: "idade-media",
      ordem: "asc",
      ordenarPor: "valor",
    });
    expect(
      hashRankingEstados(estado({ indicador: "idade-media", ordem: "asc" })),
    ).toBe("#/ranking/estados?indicador=idade-media");
    expect(
      hashRankingEstados(estado({ indicador: "idade-media", ordem: "desc" })),
    ).toBe("#/ranking/estados?indicador=idade-media&ord=valor-desc");
    expect(infoIndicador("idade-media").formato).toBe("anos");
    expect(infoIndicador("idade-media").extra).toBe("idade");
    expect(
      textoOrientacaoEstados(
        estado({ indicador: "idade-media", ordem: "asc" }),
      ),
    ).toContain("frota mais nova");
    expect(
      textoOrientacaoEstados(
        estado({ indicador: "idade-media", ordem: "desc" }),
      ),
    ).toContain("frota mais antiga");
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "idade-media" })),
    ).toThrow(/Dimensões nacionais/);
  });

  it("diesel-pct: slug diesel no mapa de combustível, valor-desc/asc e hash estável", () => {
    expect(SLUGS_DIESEL).toEqual(["diesel"]);
    expect(categorias).toContain("diesel");
    const mNacional = dieselPctPorUf(nacionalDim, categorias);
    const m = dieselPorUf(dados, combustivelMapa, categorias);
    expect(m.size).toBe(27);
    expect(m.get("MT")!).toBeGreaterThan(m.get("RJ")!);
    // Agregação municipal bate com o nacional por UF.
    expect(m.get("MT")!).toBeCloseTo(mNacional.get("MT")!, 6);
    expect(m.get("RJ")!).toBeCloseTo(mNacional.get("RJ")!, 6);

    const desc = montarRankingEstados(
      dados,
      estado({ indicador: "diesel-pct" }),
      extras,
    );
    expect(desc.linhas).toHaveLength(27);
    expect(desc.semValor).toHaveLength(0);
    expect(desc.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(
      true,
    );
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        desc.linhas[i]!.valor!,
      );
    }
    expect(desc.linhas[0]!.uf).toBe("MT");
    expect(desc.linhas.find((l) => l.uf === "MT")!.valor!).toBeCloseTo(
      m.get("MT")!,
      9,
    );

    const asc = montarRankingEstados(
      dados,
      estado({ indicador: "diesel-pct", ordem: "asc" }),
      extras,
    );
    expect(asc.linhas[0]!.uf).toBe("RJ");
    for (let i = 1; i < asc.linhas.length; i++) {
      expect(asc.linhas[i - 1]!.valor!).toBeLessThanOrEqual(
        asc.linhas[i]!.valor!,
      );
    }

    expect(
      lerEstadoRankingEstados("#/ranking/estados?indicador=diesel-pct"),
    ).toMatchObject({
      indicador: "diesel-pct",
      ordem: "desc",
      ordenarPor: "valor",
    });
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?indicador=diesel-pct&ord=valor-asc",
      ),
    ).toMatchObject({
      indicador: "diesel-pct",
      ordem: "asc",
      ordenarPor: "valor",
    });
    expect(hashRankingEstados(estado({ indicador: "diesel-pct" }))).toBe(
      "#/ranking/estados?indicador=diesel-pct",
    );
    expect(
      hashRankingEstados(estado({ indicador: "diesel-pct", ordem: "asc" })),
    ).toBe("#/ranking/estados?indicador=diesel-pct&ord=valor-asc");
    expect(infoIndicador("diesel-pct").formato).toBe("pct");
    expect(infoIndicador("diesel-pct").extra).toBe("combustivel");
    expect(infoIndicador("diesel-pct").coluna).toBe("% de diesel");
    expect(
      textoOrientacaoEstados(estado({ indicador: "diesel-pct" })),
    ).toContain("maior proporção de veículos a diesel");
    expect(
      textoOrientacaoEstados(estado({ indicador: "diesel-pct", ordem: "asc" })),
    ).toContain("menor proporção de veículos a diesel");
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "diesel-pct" })),
    ).toThrow(/Combustível/);
  });

  it("flex-pct: slug alcool-gasolina no mapa de combustível, valor-desc/asc e hash estável", () => {
    expect(SLUGS_FLEX).toEqual(["alcool-gasolina"]);
    expect(categorias).toContain("alcool-gasolina");
    const mNacional = flexPctPorUf(nacionalDim, categorias);
    const m = flexPorUf(dados, combustivelMapa, categorias);
    expect(m.size).toBe(27);
    expect(m.get("DF")!).toBeGreaterThan(m.get("SP")!);
    // Agregação municipal bate com o nacional por UF.
    expect(m.get("DF")!).toBeCloseTo(mNacional.get("DF")!, 6);
    expect(m.get("SP")!).toBeCloseTo(mNacional.get("SP")!, 6);
    expect(m.get("DF")!).toBeCloseTo(55.05, 1);

    const desc = montarRankingEstados(
      dados,
      estado({ indicador: "flex-pct" }),
      extras,
    );
    expect(desc.linhas).toHaveLength(27);
    expect(desc.semValor).toHaveLength(0);
    expect(desc.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(
      true,
    );
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        desc.linhas[i]!.valor!,
      );
    }
    expect(desc.linhas[0]!.uf).toBe("DF");
    expect(desc.linhas.find((l) => l.uf === "DF")!.valor!).toBeCloseTo(
      m.get("DF")!,
      9,
    );

    const asc = montarRankingEstados(
      dados,
      estado({ indicador: "flex-pct", ordem: "asc" }),
      extras,
    );
    expect(asc.linhas[0]!.uf).toBe(desc.linhas[desc.linhas.length - 1]!.uf);
    for (let i = 1; i < asc.linhas.length; i++) {
      expect(asc.linhas[i - 1]!.valor!).toBeLessThanOrEqual(
        asc.linhas[i]!.valor!,
      );
    }

    expect(
      lerEstadoRankingEstados("#/ranking/estados?indicador=flex-pct"),
    ).toMatchObject({
      indicador: "flex-pct",
      ordem: "desc",
      ordenarPor: "valor",
    });
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?indicador=flex-pct&ord=valor-asc",
      ),
    ).toMatchObject({
      indicador: "flex-pct",
      ordem: "asc",
      ordenarPor: "valor",
    });
    expect(hashRankingEstados(estado({ indicador: "flex-pct" }))).toBe(
      "#/ranking/estados?indicador=flex-pct",
    );
    expect(
      hashRankingEstados(estado({ indicador: "flex-pct", ordem: "asc" })),
    ).toBe("#/ranking/estados?indicador=flex-pct&ord=valor-asc");
    expect(infoIndicador("flex-pct").formato).toBe("pct");
    expect(infoIndicador("flex-pct").extra).toBe("combustivel");
    expect(infoIndicador("flex-pct").coluna).toBe("% de flex");
    expect(textoOrientacaoEstados(estado({ indicador: "flex-pct" }))).toContain(
      "maior proporção de veículos flex",
    );
    expect(
      textoOrientacaoEstados(estado({ indicador: "flex-pct", ordem: "asc" })),
    ).toContain("menor proporção de veículos flex");
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "flex-pct" })),
    ).toThrow(/Combustível/);
  });

  it("gasolina-pct: slug gasolina no mapa de combustível, valor-desc/asc e hash estável", () => {
    expect(SLUGS_GASOLINA).toEqual(["gasolina"]);
    expect(categorias).toContain("gasolina");
    const mNacional = gasolinaPctPorUf(nacionalDim, categorias);
    const m = gasolinaPorUf(dados, combustivelMapa, categorias);
    expect(m.size).toBe(27);
    expect(m.get("PI")!).toBeGreaterThan(m.get("SP")!);
    // Agregação municipal bate com o nacional por UF.
    expect(m.get("PI")!).toBeCloseTo(mNacional.get("PI")!, 6);
    expect(m.get("SP")!).toBeCloseTo(mNacional.get("SP")!, 6);
    expect(m.get("PI")!).toBeCloseTo(46.84, 1);

    const desc = montarRankingEstados(
      dados,
      estado({ indicador: "gasolina-pct" }),
      extras,
    );
    expect(desc.linhas).toHaveLength(27);
    expect(desc.semValor).toHaveLength(0);
    expect(desc.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(
      true,
    );
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        desc.linhas[i]!.valor!,
      );
    }
    expect(desc.linhas[0]!.uf).toBe("PI");
    expect(desc.linhas.find((l) => l.uf === "PI")!.valor!).toBeCloseTo(
      m.get("PI")!,
      9,
    );

    const asc = montarRankingEstados(
      dados,
      estado({ indicador: "gasolina-pct", ordem: "asc" }),
      extras,
    );
    expect(asc.linhas[0]!.uf).toBe(desc.linhas[desc.linhas.length - 1]!.uf);
    for (let i = 1; i < asc.linhas.length; i++) {
      expect(asc.linhas[i - 1]!.valor!).toBeLessThanOrEqual(
        asc.linhas[i]!.valor!,
      );
    }

    expect(
      lerEstadoRankingEstados("#/ranking/estados?indicador=gasolina-pct"),
    ).toMatchObject({
      indicador: "gasolina-pct",
      ordem: "desc",
      ordenarPor: "valor",
    });
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?indicador=gasolina-pct&ord=valor-asc",
      ),
    ).toMatchObject({
      indicador: "gasolina-pct",
      ordem: "asc",
      ordenarPor: "valor",
    });
    expect(hashRankingEstados(estado({ indicador: "gasolina-pct" }))).toBe(
      "#/ranking/estados?indicador=gasolina-pct",
    );
    expect(
      hashRankingEstados(estado({ indicador: "gasolina-pct", ordem: "asc" })),
    ).toBe("#/ranking/estados?indicador=gasolina-pct&ord=valor-asc");
    expect(infoIndicador("gasolina-pct").formato).toBe("pct");
    expect(infoIndicador("gasolina-pct").extra).toBe("combustivel");
    expect(infoIndicador("gasolina-pct").coluna).toBe("% de gasolina");
    expect(
      textoOrientacaoEstados(estado({ indicador: "gasolina-pct" })),
    ).toContain("maior proporção de veículos a gasolina");
    expect(
      textoOrientacaoEstados(
        estado({ indicador: "gasolina-pct", ordem: "asc" }),
      ),
    ).toContain("menor proporção de veículos a gasolina");
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "gasolina-pct" })),
    ).toThrow(/Combustível/);
  });
});

describe("filtros e ordem", () => {
  it("filtra por região", () => {
    const nordeste = regiaoPorSlug("nordeste")!;
    const r = montarRankingEstados(dados, estado({ regiao: "nordeste" }));
    expect(r.linhas.length).toBe(nordeste.ufs.length);
    expect(r.linhas.every((l) => nordeste.ufs.includes(l.uf))).toBe(true);
    expect(r.linhas.every((l) => l.regiaoSlug === "nordeste")).toBe(true);
  });

  it("ordem crescente inverte o ranking", () => {
    const desc = montarRankingEstados(dados, estado({ regiao: "sul" }));
    const asc = montarRankingEstados(
      dados,
      estado({ regiao: "sul", ordem: "asc" }),
    );
    expect(asc.linhas.map((l) => l.uf)).toEqual(
      [...desc.linhas].reverse().map((l) => l.uf),
    );
    const c = montarRankingEstados(
      dados,
      estado({ indicador: "crescimento", ordem: "asc" }),
      extras,
    );
    expect(c.linhas[0]!.valor!).toBeLessThanOrEqual(c.linhas[1]!.valor!);
  });
});

describe("CSV", () => {
  it("escapa campos e começa com BOM UTF-8", () => {
    expect(campoCsv("a;b")).toBe('"a;b"');
    const e = estado({ regiao: "sul", indicador: "por-mil" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e, [], "2026-10");
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas.length).toBe(r.linhas.length + 1);
    expect(linhas[0]).toBe(
      "Posicao;UF;Estado;Regiao;Municipios;Populacao;Frota;Participacao_Pct;Por_1000_Hab;Mes_Referencia",
    );
    expect(nomeArquivoCsvEstados(e, "2026-10")).toBe(
      "quantos-carros-ranking-estados-2026-10-por-mil-sul.csv",
    );
    expect(nomeArquivoCsvEstados(estado({ ordem: "asc" }), "2026-10")).toBe(
      "quantos-carros-ranking-estados-2026-10-menores.csv",
    );
  });

  it("no indicador total não repete a coluna de veículos", () => {
    const e = estado();
    const csv = csvRankingEstados(
      montarRankingEstados(dados, e),
      e,
      [],
      "2026-10",
    );
    expect(csv.slice(1).split("\r\n")[0]).toBe(
      "Posicao;UF;Estado;Regiao;Municipios;Populacao;Frota;Participacao_Pct;Mes_Referencia",
    );
  });

  it("CSV de motos-pct usa 2 casas e vírgula decimal", () => {
    const e = estado({ indicador: "motos-pct", regiao: "norte" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e, [], "2026-10");
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toContain("Pct_de_motos");
    const cols = linhas[1]!.split(";");
    expect(cols[cols.length - 2]).toMatch(/^\d+,\d{2}$/);
    expect(nomeArquivoCsvEstados(e, "2026-10")).toBe(
      "quantos-carros-ranking-estados-2026-10-motos-pct-norte.csv",
    );
  });
});

describe("estado na URL", () => {
  it("ida e volta", () => {
    const casos: EstadoRankingEstados[] = [
      estado(),
      estado({
        indicador: "crescimento",
        regiao: "nordeste",
        ordem: "asc",
      }),
      estado({ indicador: "eletricos", regiao: "centro-oeste" }),
      estado({ indicador: "motocicletas-por-mil", ordem: "asc" }),
      estado({ indicador: "motos-pct", regiao: "norte", ordem: "asc" }),
    ];
    for (const c of casos) {
      const h = hashRankingEstados(c);
      expect(lerEstadoRankingEstados(h)).toEqual(c);
      expect(lerRota(h)).toEqual({ pagina: "ranking-estados" });
      expect(lerEstadoRankingEstados(h)).toEqual(c);
    }
    expect(hashRankingEstados(estado())).toBe("#/ranking/estados");
    expect(
      hashRankingEstados(
        estado({
          indicador: "crescimento",
          regiao: "nordeste",
          ordem: "asc",
        }),
      ),
    ).toBe(
      "#/ranking/estados?indicador=crescimento&regiao=nordeste&ord=valor-asc",
    );
  });

  it("aceita o plural e ignora valores inválidos", () => {
    expect(ehRotaRankingEstados("#/rankings/estados")).toBe(true);
    expect(lerRota("#/rankings/estados?regiao=SUL")).toEqual({
      pagina: "ranking-estados",
    });
    expect(lerEstadoRankingEstados("#/rankings/estados?regiao=SUL")).toEqual(
      estado({ regiao: "sul" }),
    );
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?indicador=x&regiao=xyz&ordem=zz",
      ),
    ).toEqual(estado());
  });

  it("ord= canônico; legado ordenar=/ordem= ainda é lido", () => {
    // Legado: ainda lê `?ordem=` / `?ordenar=`.
    expect(lerEstadoRankingEstados("#/ranking/estados?ordem=asc")).toEqual(
      estado({ ordem: "asc", ordenarPor: "valor" }),
    );
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ordenar=populacao"),
    ).toEqual(estado({ ordenarPor: "populacao", ordem: "desc" }));
    expect(lerEstadoRankingEstados("#/ranking/estados?ordenar=estado")).toEqual(
      estado({ ordenarPor: "estado", ordem: "asc" }),
    );
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ordenar=pctBrasil&ordem=asc"),
    ).toEqual(estado({ ordenarPor: "pctBrasil", ordem: "asc" }));
    // Escrita canônica: `?ord=`.
    expect(
      hashRankingEstados(estado({ ordenarPor: "populacao", ordem: "desc" })),
    ).toBe("#/ranking/estados?ord=populacao");
    expect(
      hashRankingEstados(estado({ ordenarPor: "estado", ordem: "asc" })),
    ).toBe("#/ranking/estados?ord=estado");
    expect(
      hashRankingEstados(estado({ ordenarPor: "estado", ordem: "desc" })),
    ).toBe("#/ranking/estados?ord=estado-desc");
    expect(hashRankingEstados(estado({ ordem: "asc" }))).toBe(
      "#/ranking/estados?ord=valor-asc",
    );
    for (const c of [
      estado({ ordenarPor: "municipios", ordem: "asc" }),
      estado({ ordenarPor: "pctBrasil", ordem: "desc", regiao: "sul" }),
      estado({ ordenarPor: "estado", ordem: "desc" }),
    ]) {
      expect(lerEstadoRankingEstados(hashRankingEstados(c))).toEqual(c);
    }
  });
});

describe("abas do ranking", () => {
  it("inclui Estados com aria-current na aba ativa", () => {
    const html = abasRanking("estados", null);
    expect(html).toContain('href="#/ranking/estados"');
    expect(html).toContain("Estados");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Cidades");
    expect(html).toContain("Marcas");
    expect(html).toContain("Modelos");
    expect(html).not.toContain("Resumo");
    expect(abasRanking("municipios", null)).toContain(
      'href="#/ranking/estados"',
    );
  });

  it("orientação Agora: … reflete critério no HTML das abas", () => {
    const eletricos = abasRanking(
      "estados",
      null,
      criterioOrientacaoEstados(estado({ indicador: "eletricos" })),
    );
    expect(eletricos).toContain(
      "Agora: Estados com maior % de elétricos e híbridos.",
    );
    const menos = abasRanking(
      "estados",
      null,
      criterioOrientacaoEstados(estado({ ordem: "asc" })),
    );
    expect(menos).toContain("Agora: Estados com menos veículos.");
  });
});

describe("textoOrientacaoEstados (Agora: …)", () => {
  it("padrão: estados com mais veículos", () => {
    expect(textoOrientacaoEstados(estado())).toBe(
      "Agora: Estados com mais veículos. Troque de aba para Cidades, Marcas ou Modelos.",
    );
  });

  it("ord=valor-asc: estados com menos veículos", () => {
    expect(textoOrientacaoEstados(estado({ ordem: "asc" }))).toBe(
      "Agora: Estados com menos veículos. Troque de aba para Cidades, Marcas ou Modelos.",
    );
    expect(criterioOrientacaoEstados(estado({ ordem: "asc" })).asc).toBe(true);
  });

  it("indicador=eletricos e por-mil", () => {
    expect(textoOrientacaoEstados(estado({ indicador: "eletricos" }))).toBe(
      "Agora: Estados com maior % de elétricos e híbridos. Troque de aba para Cidades, Marcas ou Modelos.",
    );
    expect(textoOrientacaoEstados(estado({ indicador: "por-mil" }))).toBe(
      "Agora: Estados com mais veículos por 1.000 hab. Troque de aba para Cidades, Marcas ou Modelos.",
    );
  });

  it("motos-pct, crescimento, tipo e região", () => {
    expect(
      textoOrientacaoEstados(estado({ indicador: "motos-pct" })),
    ).toContain("maior % de motos");
    expect(
      textoOrientacaoEstados(
        estado({ indicador: "crescimento", ordem: "asc" }),
      ),
    ).toContain("menor crescimento da frota");
    expect(textoOrientacaoEstados(estado({ tipo: "CAMINHAO" }))).toContain(
      "mais caminhões",
    );
    expect(textoOrientacaoEstados(estado({ regiao: "sul" }))).toContain(
      "Estados do Sul com mais veículos",
    );
  });

  it("ordenar por estado não altera mais/menos do indicador", () => {
    expect(
      criterioOrientacaoEstados(estado({ ordenarPor: "estado", ordem: "asc" }))
        .asc,
    ).toBe(false);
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
    expect(resolverTipoColuna("xyz-invalido")).toBe("TOTAL");
    expect(resolverTipoColuna("caminhao", tipos)).toBe("CAMINHAO");
  });

  it("hrefRankingEstadosTipoVeiculo: Brasil, região e round-trip", () => {
    expect(hrefRankingEstadosTipoVeiculo("CAMINHAO")).toBe(
      "#/ranking/estados?tipo=caminhao",
    );
    expect(hrefRankingEstadosTipoVeiculo("CAMINHAO", "sul")).toBe(
      "#/ranking/estados?tipo=caminhao&regiao=sul",
    );
    expect(hrefRankingEstadosTipoVeiculo("MOTOCICLETA", "nordeste")).toBe(
      "#/ranking/estados?tipo=motocicleta&regiao=nordeste",
    );

    const br = lerEstadoRankingEstados(
      hrefRankingEstadosTipoVeiculo("CAMINHAO"),
    );
    expect(br).toEqual(
      estado({
        indicador: "total",
        tipo: "CAMINHAO",
        regiao: null,
        ordem: "desc",
      }),
    );
    const reg = lerEstadoRankingEstados(
      hrefRankingEstadosTipoVeiculo("UTILITARIO", "centro-oeste"),
    );
    expect(reg).toEqual(
      estado({
        indicador: "total",
        tipo: "UTILITARIO",
        regiao: "centro-oeste",
        ordem: "desc",
      }),
    );
    expect(hrefRankingEstadosTipoVeiculo("CAMINHAO")).toBe(
      hashRankingEstados(estado({ tipo: "CAMINHAO" })),
    );
    expect(hrefRankingEstadosTipoVeiculo("CAMINHAO", "sul")).toBe(
      hashRankingEstados(estado({ tipo: "CAMINHAO", regiao: "sul" })),
    );
  });

  it("parse/serialização de &tipo= na URL canônica", () => {
    expect(lerEstadoRankingEstados("#/ranking/estados?tipo=caminhao")).toEqual(
      estado({ tipo: "CAMINHAO" }),
    );
    expect(hashRankingEstados(estado({ tipo: "CAMINHAO" }))).toBe(
      "#/ranking/estados?tipo=caminhao",
    );
    expect(
      hashRankingEstados(estado({ tipo: "CAMINHONETE", indicador: "por-mil" })),
    ).toBe("#/ranking/estados?tipo=caminhonete&indicador=por-mil");
    expect(
      hashRankingEstados(
        estado({ tipo: "ONIBUS", indicador: "tipo-pct", ordem: "asc" }),
      ),
    ).toBe("#/ranking/estados?tipo=onibus&indicador=tipo-pct&ord=valor-asc");
    // TOTAL omitido na URL.
    expect(hashRankingEstados(estado({ tipo: "TOTAL" }))).toBe(
      "#/ranking/estados",
    );
    // Inválido → TOTAL.
    expect(lerEstadoRankingEstados("#/ranking/estados?tipo=foguete")).toEqual(
      estado(),
    );
    // tipo-pct sem tipo → total.
    expect(
      lerEstadoRankingEstados("#/ranking/estados?indicador=tipo-pct"),
    ).toEqual(estado({ indicador: "total" }));
    // Indicador fixo + tipo → tipo volta a TOTAL (indicador prevalece).
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?tipo=caminhao&indicador=crescimento",
      ),
    ).toEqual(estado({ indicador: "crescimento" }));
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?tipo=onibus&indicador=eletricos",
      ),
    ).toEqual(estado({ indicador: "eletricos" }));
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?tipo=caminhonete&indicador=motos-pct",
      ),
    ).toEqual(estado({ indicador: "motos-pct" }));
    // Ida e volta com tipo.
    for (const c of [
      estado({ tipo: "CAMINHAO", indicador: "total" }),
      estado({ tipo: "CAMINHONETE", indicador: "por-mil", regiao: "sul" }),
      estado({ tipo: "UTILITARIO", indicador: "tipo-pct", ordem: "asc" }),
      estado({
        tipo: "CAMINHAO TRATOR",
        indicador: "por-mil",
        regiao: "nordeste",
      }),
    ]) {
      const h = hashRankingEstados(c);
      expect(lerEstadoRankingEstados(h)).toEqual(c);
      expect(lerRota(h)).toEqual({ pagina: "ranking-estados" });
      expect(lerEstadoRankingEstados(h)).toEqual(c);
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
    expect(indicadoresParaTipoEstados("TOTAL").map((i) => i.chave)).toContain(
      "idade-media",
    );
    expect(indicadoresParaTipoEstados("TOTAL").map((i) => i.chave)).toContain(
      "diesel-pct",
    );
    expect(indicadoresParaTipoEstados("TOTAL").map((i) => i.chave)).toContain(
      "flex-pct",
    );
    expect(indicadoresParaTipoEstados("TOTAL").map((i) => i.chave)).toContain(
      "gasolina-pct",
    );
    // base (11, incl. diesel-pct + flex-pct + gasolina-pct) + idade-media
    expect(indicadoresParaTipoEstados("TOTAL")).toHaveLength(12);
    expect(
      indicadoresParaTipoEstados("CAMINHAO", tipos).map((i) => i.chave),
    ).toEqual(["total", "por-mil", "tipo-pct"]);
    expect(indicadoresParaTipo("CAMINHAO", tipos).map((i) => i.chave)).toEqual([
      "total",
      "por-mil",
      "tipo-pct",
    ]);
    const info = infoIndicadorEstados(
      { tipo: "CAMINHAO", indicador: "por-mil" },
      tipos,
    );
    expect(info.rotulo).toMatch(/Caminhão/);
    expect(info.rotulo).toMatch(/1\.000/);
    expect(
      infoIndicadorEstados({ tipo: "ONIBUS", indicador: "tipo-pct" }, tipos)
        .coluna,
    ).toMatch(/Ônibus|Onibus/i);
  });

  it("idade-media não vaza para o ranking de municípios", () => {
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=idade-media")
        .indicador,
    ).toBe("total");
    expect(
      hashRankingMunicipios(
        lerEstadoRankingMunicipios(
          "#/ranking/municipios?indicador=idade-media",
        ),
      ),
    ).toBe("#/ranking/municipios");
    expect(
      hashRankingMunicipios(
        lerEstadoRankingMunicipios(
          "#/ranking/municipios?indicador=idade-media&uf=SP",
        ),
      ),
    ).toBe("#/ranking/municipios?uf=sp");
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "idade-media"),
    ).toBe(false);
    const cidades = abasRanking("estados", null);
    expect(cidades).toContain('href="#/ranking/municipios"');
    expect(cidades).not.toContain("idade-media");
  });

  it("diesel-pct existe no ranking de municípios (mesmo indicador dos estados)", () => {
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=diesel-pct")
        .indicador,
    ).toBe("diesel-pct");
    expect(
      hashRankingMunicipios(
        lerEstadoRankingMunicipios("#/ranking/municipios?indicador=diesel-pct"),
      ),
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "diesel-pct"),
    ).toBe(true);
    expect(
      indicadoresParaTipoEstados("TOTAL").filter(
        (i) => i.chave === "diesel-pct",
      ).length,
    ).toBe(1);
  });

  it("flex-pct existe no ranking de municípios (mesmo indicador dos estados)", () => {
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=flex-pct")
        .indicador,
    ).toBe("flex-pct");
    expect(
      hashRankingMunicipios(
        lerEstadoRankingMunicipios("#/ranking/municipios?indicador=flex-pct"),
      ),
    ).toBe("#/ranking/municipios?indicador=flex-pct");
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "flex-pct"),
    ).toBe(true);
    expect(
      indicadoresParaTipoEstados("TOTAL").filter((i) => i.chave === "flex-pct")
        .length,
    ).toBe(1);
  });

  it("gasolina-pct existe no ranking de municípios (mesmo indicador dos estados)", () => {
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?indicador=gasolina-pct")
        .indicador,
    ).toBe("gasolina-pct");
    expect(
      hashRankingMunicipios(
        lerEstadoRankingMunicipios(
          "#/ranking/municipios?indicador=gasolina-pct",
        ),
      ),
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(
      indicadoresParaTipo("TOTAL").some((i) => i.chave === "gasolina-pct"),
    ).toBe(true);
    expect(
      indicadoresParaTipoEstados("TOTAL").filter(
        (i) => i.chave === "gasolina-pct",
      ).length,
    ).toBe(1);
  });

  it("total / por-mil / % da frota para CAMINHAO e CAMINHONETE", () => {
    for (const tipo of ["CAMINHAO", "CAMINHONETE"] as const) {
      const rTotal = montarRankingEstados(
        dados,
        estado({ tipo, indicador: "total" }),
      );
      expect(rTotal.linhas.length).toBe(27);
      for (const l of rTotal.linhas) {
        const a = agregarLugar(dados, [l.uf]);
        expect(l.valor).toBe(coluna(dados.frota, a, tipo));
      }
      for (let i = 1; i < rTotal.linhas.length; i++)
        expect(rTotal.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
          rTotal.linhas[i]!.valor!,
        );

      const rMil = montarRankingEstados(
        dados,
        estado({ tipo, indicador: "por-mil", regiao: "sul" }),
      );
      expect(rMil.linhas.length).toBe(3);
      for (const l of rMil.linhas) {
        const a = agregarLugar(dados, [l.uf]);
        expect(l.valor!).toBeCloseTo(
          porMil(coluna(dados.frota, a, tipo), a.populacao)!,
          9,
        );
      }

      const rPct = montarRankingEstados(
        dados,
        estado({ tipo, indicador: "tipo-pct" }),
      );
      expect(rPct.linhas.length).toBe(27);
      for (const l of rPct.linhas) {
        const a = agregarLugar(dados, [l.uf]);
        expect(l.valor!).toBeCloseTo(
          (coluna(dados.frota, a, tipo) / a.total) * 100,
          9,
        );
        expect(l.valor!).toBeGreaterThanOrEqual(0);
        expect(l.valor!).toBeLessThanOrEqual(100);
      }
    }
  });

  it("ordem asc e filtro por região com tipo", () => {
    const desc = montarRankingEstados(
      dados,
      estado({ tipo: "CAMINHAO", indicador: "total", regiao: "sul" }),
    );
    const asc = montarRankingEstados(
      dados,
      estado({
        tipo: "CAMINHAO",
        indicador: "total",
        regiao: "sul",
        ordem: "asc",
      }),
    );
    expect(asc.linhas.map((l) => l.uf)).toEqual(
      [...desc.linhas].reverse().map((l) => l.uf),
    );

    const nordeste = regiaoPorSlug("nordeste")!;
    const rReg = montarRankingEstados(
      dados,
      estado({
        tipo: "CAMINHONETE",
        indicador: "tipo-pct",
        regiao: "nordeste",
      }),
    );
    expect(rReg.linhas.length).toBe(nordeste.ufs.length);
    expect(rReg.linhas.every((l) => nordeste.ufs.includes(l.uf))).toBe(true);
    expect(rReg.linhas.some((l) => l.uf === "SP")).toBe(false);
  });

  it("CSV e nome do arquivo incluem o tipo específico", () => {
    const e = estado({ tipo: "CAMINHAO", indicador: "total", regiao: "sul" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e, tipos, "2026-10");
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "Posicao;UF;Estado;Regiao;Municipios;Populacao;Caminhao;Participacao_Pct;Mes_Referencia",
    );
    expect(linhas[1]!.startsWith("1;")).toBe(true);
    expect(nomeArquivoCsvEstados(e, "2026-10")).toBe(
      "quantos-carros-ranking-estados-2026-10-caminhao-sul.csv",
    );

    const eMil = estado({
      tipo: "CAMINHONETE",
      indicador: "por-mil",
    });
    const csvMil = csvRankingEstados(
      montarRankingEstados(dados, eMil),
      eMil,
      tipos,
      "2026-10",
    );
    expect(csvMil.slice(1).split("\r\n")[0]).toContain("Por_1000_Hab");
    expect(csvMil.slice(1).split("\r\n")[0]).toContain("Frota");
    expect(nomeArquivoCsvEstados(eMil, "2026-10")).toBe(
      "quantos-carros-ranking-estados-2026-10-por-mil-caminhonete.csv",
    );

    const ePct = estado({ tipo: "ONIBUS", indicador: "tipo-pct" });
    expect(nomeArquivoCsvEstados(ePct, "2026-10")).toBe(
      "quantos-carros-ranking-estados-2026-10-tipo-pct-onibus.csv",
    );
    expect(slugTipo("CAMINHAO TRATOR")).toBe("caminhao-trator");
    expect(
      nomeArquivoCsvEstados(
        estado({ tipo: "CAMINHAO TRATOR", indicador: "total", ordem: "asc" }),
        "2026-10",
      ),
    ).toBe(
      "quantos-carros-ranking-estados-2026-10-caminhao-trator-menores.csv",
    );
  });

  it("com tipo TOTAL, indicadores e URLs antigas continuam iguais", () => {
    expect(hashRankingEstados(estado())).toBe("#/ranking/estados");
    expect(
      hashRankingEstados(
        estado({
          indicador: "crescimento",
          regiao: "nordeste",
          ordem: "asc",
        }),
      ),
    ).toBe(
      "#/ranking/estados?indicador=crescimento&regiao=nordeste&ord=valor-asc",
    );
    const r = montarRankingEstados(dados, estado());
    expect(r.linhas[0]!.uf).toBe("SP");
    expect(r.linhas.length).toBe(27);
  });
});

describe("resumirLinhasEstados", () => {
  const linhaSintetica = (
    parcial: Partial<LinhaRankingEstado> & Pick<LinhaRankingEstado, "uf">,
  ): LinhaRankingEstado => ({
    nome: parcial.uf,
    regiaoSlug: "",
    regiao: "",
    populacao: 0,
    municipios: 0,
    total: 0,
    pctBrasil: null,
    valor: 0,
    posicao: 0,
    ...parcial,
  });

  it("lista vazia zera totais e deixa taxas nulas", () => {
    const r = resumirLinhasEstados([], dados, "TOTAL");
    expect(r).toEqual({
      estados: 0,
      populacao: 0,
      frotaTotal: 0,
      frotaTipo: 0,
      porMil: null,
      pctFrota: null,
      pctFrotaBrasil: null,
    });
  });

  it("todas as 27 UFs: soma frota/população e pctFrotaBrasil null", () => {
    const rMontado = montarRankingEstados(dados, estado());
    const r = resumirLinhasEstados(rMontado.linhas, dados, "TOTAL");
    expect(r.estados).toBe(27);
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

  it("recorte por região: taxa agregada real e % da frota do Brasil", () => {
    const rMontado = montarRankingEstados(
      dados,
      estado({ regiao: "nordeste" }),
    );
    const r = resumirLinhasEstados(rMontado.linhas, dados, "TOTAL");
    expect(r.estados).toBe(regiaoPorSlug("nordeste")!.ufs.length);
    expect(r.estados).toBeLessThan(27);
    expect(r.pctFrota).toBeNull();
    expect(r.pctFrotaBrasil).not.toBeNull();
    const brasil = agregarLugar(dados, null);
    expect(r.pctFrotaBrasil!).toBeCloseTo(
      (r.frotaTotal / brasil.total) * 100,
      9,
    );
    expect(r.porMil).toBeCloseTo((r.frotaTipo / r.populacao) * 1000, 9);
  });

  it("MOTOCICLETA e CAMINHAO: frotaTipo, pctFrota e porMil do tipo", () => {
    for (const tipo of ["MOTOCICLETA", "CAMINHAO"] as const) {
      const rMontado = montarRankingEstados(
        dados,
        estado({ regiao: "sul", tipo, indicador: "total" }),
      );
      const r = resumirLinhasEstados(rMontado.linhas, dados, tipo);
      const agregado = agregarLugar(
        dados,
        rMontado.linhas.map((l) => l.uf),
      );
      const frotaTipo = coluna(dados.frota, agregado, tipo);
      let frotaTotal = 0;
      let pop = 0;
      for (const l of rMontado.linhas) {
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

  it("taxa agregada real ≠ média simples das taxas individuais", () => {
    const linhas: LinhaRankingEstado[] = [
      linhaSintetica({ uf: "SP", populacao: 1_000_000, total: 100_000 }),
      linhaSintetica({ uf: "RR", populacao: 1_000, total: 500 }),
    ];
    const r = resumirLinhasEstados(linhas, dados, "TOTAL");
    const agregada = ((100_000 + 500) / (1_000_000 + 1_000)) * 1000;
    const mediaSimples = (100 + 500) / 2;
    expect(r.porMil).toBeCloseTo(agregada, 9);
    expect(r.porMil).not.toBeCloseTo(mediaSimples, 1);
  });

  it("pctFrotaBrasil null com 27 UFs e calculado quando filtrado", () => {
    const todas = montarRankingEstados(dados, estado());
    expect(
      resumirLinhasEstados(todas.linhas, dados, "TOTAL").pctFrotaBrasil,
    ).toBeNull();
    const sul = montarRankingEstados(dados, estado({ regiao: "sul" }));
    const rSul = resumirLinhasEstados(sul.linhas, dados, "TOTAL");
    expect(rSul.estados).toBe(3);
    expect(rSul.pctFrotaBrasil).not.toBeNull();
    const brasil = agregarLugar(dados, null);
    expect(rSul.pctFrotaBrasil!).toBeCloseTo(
      (rSul.frotaTotal / brasil.total) * 100,
      9,
    );
  });
});

const ufs = (r: { linhas: LinhaRankingEstado[] }) => r.linhas.map((l) => l.uf);

describe("ehColunaOrdemRankingEstados / direcaoPadrao / proximaOrdem", () => {
  it("reconhece colunas válidas", () => {
    expect(ehColunaOrdemRankingEstados("valor")).toBe(true);
    expect(ehColunaOrdemRankingEstados("estado")).toBe(true);
    expect(ehColunaOrdemRankingEstados("pctBrasil")).toBe(true);
    expect(ehColunaOrdemRankingEstados("populacao")).toBe(true);
    expect(ehColunaOrdemRankingEstados("municipios")).toBe(true);
    expect(ehColunaOrdemRankingEstados("regiao")).toBe(false);
    expect(ehColunaOrdemRankingEstados("xyz")).toBe(false);
    expect(ORDENS_RANKING_ESTADOS.map((o) => o.valor)).toEqual([
      "valor",
      "pctBrasil",
      "populacao",
      "municipios",
      "estado",
    ]);
  });

  it("direção inicial: numérico desc, Estado A–Z", () => {
    expect(direcaoPadraoColunaRankingEstados("valor")).toBe("desc");
    expect(direcaoPadraoColunaRankingEstados("valor", "idade-media")).toBe(
      "asc",
    );
    expect(direcaoPadraoColunaRankingEstados("pctBrasil")).toBe("desc");
    expect(direcaoPadraoColunaRankingEstados("populacao")).toBe("desc");
    expect(direcaoPadraoColunaRankingEstados("municipios")).toBe("desc");
    expect(direcaoPadraoColunaRankingEstados("estado")).toBe("asc");
  });

  it("1º clique numérico: desc; novo clique inverte", () => {
    const a = proximaOrdemRankingEstados(ESTADO_PADRAO, "populacao");
    expect(a).toEqual({ ordenarPor: "populacao", ordem: "desc" });
    expect(proximaOrdemRankingEstados(a, "populacao")).toEqual({
      ordenarPor: "populacao",
      ordem: "asc",
    });
  });

  it("1º clique em Estado: A–Z; novo clique inverte", () => {
    const a = proximaOrdemRankingEstados(ESTADO_PADRAO, "estado");
    expect(a).toEqual({ ordenarPor: "estado", ordem: "asc" });
    expect(proximaOrdemRankingEstados(a, "estado")).toEqual({
      ordenarPor: "estado",
      ordem: "desc",
    });
  });

  it("trocar de coluna reinicia a direção padrão", () => {
    const estadoAsc = { ordenarPor: "estado" as const, ordem: "asc" as const };
    expect(proximaOrdemRankingEstados(estadoAsc, "valor")).toEqual({
      ordenarPor: "valor",
      ordem: "desc",
    });
  });
});

describe("ordenar por coluna (todas as colunas, asc/desc, desempate, CSV)", () => {
  it("valor desc (padrão) e asc", () => {
    const desc = montarRankingEstados(dados, estado());
    const asc = montarRankingEstados(dados, estado({ ordem: "asc" }));
    expect(ufs(asc)).toEqual([...ufs(desc)].reverse());
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        desc.linhas[i]!.valor!,
      );
    }
  });

  it("Estado A–Z e Z–A", () => {
    const az = montarRankingEstados(
      dados,
      estado({ ordenarPor: "estado", ordem: "asc" }),
    );
    const za = montarRankingEstados(
      dados,
      estado({ ordenarPor: "estado", ordem: "desc" }),
    );
    const nomesAz = az.linhas.map((l) => l.nome);
    const ordenados = [...nomesAz].sort((a, b) => a.localeCompare(b, "pt-BR"));
    expect(nomesAz).toEqual(ordenados);
    expect(za.linhas.map((l) => l.nome)).toEqual([...ordenados].reverse());
  });

  it("% do Brasil desc e asc", () => {
    const desc = montarRankingEstados(
      dados,
      estado({ ordenarPor: "pctBrasil", ordem: "desc" }),
    );
    const asc = montarRankingEstados(
      dados,
      estado({ ordenarPor: "pctBrasil", ordem: "asc" }),
    );
    expect(ufs(asc)).toEqual([...ufs(desc)].reverse());
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.pctBrasil!).toBeGreaterThanOrEqual(
        desc.linhas[i]!.pctBrasil!,
      );
    }
  });

  it("População desc e asc", () => {
    const desc = montarRankingEstados(
      dados,
      estado({ ordenarPor: "populacao", ordem: "desc" }),
    );
    const asc = montarRankingEstados(
      dados,
      estado({ ordenarPor: "populacao", ordem: "asc" }),
    );
    expect(ufs(asc)).toEqual([...ufs(desc)].reverse());
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.populacao).toBeGreaterThanOrEqual(
        desc.linhas[i]!.populacao,
      );
    }
  });

  it("Municípios desc e asc", () => {
    const desc = montarRankingEstados(
      dados,
      estado({ ordenarPor: "municipios", ordem: "desc" }),
    );
    const asc = montarRankingEstados(
      dados,
      estado({ ordenarPor: "municipios", ordem: "asc" }),
    );
    expect(ufs(asc)).toEqual([...ufs(desc)].reverse());
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.municipios).toBeGreaterThanOrEqual(
        desc.linhas[i]!.municipios,
      );
    }
  });

  it("desempate determinístico por nome A–Z (empate em municípios)", () => {
    const r = montarRankingEstados(
      dados,
      estado({ ordenarPor: "municipios", ordem: "desc", regiao: "sul" }),
    );
    // Sul: PR, RS, SC — se dois empatam em municípios, nome decide.
    for (let i = 1; i < r.linhas.length; i++) {
      const a = r.linhas[i - 1]!;
      const b = r.linhas[i]!;
      if (a.municipios === b.municipios) {
        expect(a.nome.localeCompare(b.nome, "pt-BR")).toBeLessThanOrEqual(0);
      }
    }
  });

  it("não altera a lista original ao reordenar (montar devolve cópia ordenada)", () => {
    const a = montarRankingEstados(dados, estado({ regiao: "sul" }));
    const ufsAntes = ufs(a);
    const b = montarRankingEstados(
      dados,
      estado({ regiao: "sul", ordenarPor: "estado", ordem: "desc" }),
    );
    expect(ufs(a)).toEqual(ufsAntes);
    expect(ufs(b)).not.toEqual(ufsAntes);
  });

  it("CSV acompanha a ordem ativa (Estado A–Z)", () => {
    const e = estado({ ordenarPor: "estado", ordem: "asc", regiao: "sul" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    const nomes = linhas.slice(1).map((l) => l.split(";")[2]!);
    expect(nomes).toEqual(
      [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")),
    );
    expect(nomes).toEqual(r.linhas.map((l) => l.nome));
    expect(nomeArquivoCsvEstados(e)).toBe(
      "quantos-carros-ranking-estados-sul-estado.csv",
    );
  });

  it("CSV e nome do arquivo com População asc", () => {
    const e = estado({ ordenarPor: "populacao", ordem: "asc" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[1]!.startsWith("1;")).toBe(true);
    expect(linhas[1]!.split(";")[1]).toBe(r.linhas[0]!.uf);
    expect(nomeArquivoCsvEstados(e)).toBe(
      "quantos-carros-ranking-estados-populacao-menores.csv",
    );
  });

  it("cobre todas as colunas ordenáveis em ambas as direções", () => {
    const cols: ColunaOrdemRankingEstados[] = [
      "estado",
      "valor",
      "pctBrasil",
      "populacao",
      "municipios",
    ];
    for (const ordenarPor of cols) {
      for (const ordem of ["desc", "asc"] as const) {
        const r = montarRankingEstados(
          dados,
          estado({ ordenarPor, ordem, regiao: "sul" }),
        );
        expect(r.linhas.length).toBe(3);
        expect(new Set(ufs(r)).size).toBe(3);
      }
    }
  });
});

describe("filtrarLinhasRankingEstados / textoContagemRankingEstados", () => {
  const ranking = montarRankingEstados(dados, estado());

  it("numera posicao 1..N após ordenar", () => {
    expect(ranking.linhas.length).toBe(27);
    ranking.linhas.forEach((l, i) => expect(l.posicao).toBe(i + 1));
  });

  it("busca sem acento e preserva a posição real no ranking", () => {
    const sc = ranking.linhas.find((l) => l.uf === "SC")!;
    expect(sc.nome).toMatch(/Santa Catarina/i);
    expect(sc.posicao).toBeGreaterThan(1);

    const filtradas = filtrarLinhasRankingEstados(
      ranking.linhas,
      "santa catarina",
    );
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0]!.uf).toBe("SC");
    expect(filtradas[0]!.posicao).toBe(sc.posicao);

    const comAcento = filtrarLinhasRankingEstados(ranking.linhas, "São Paulo");
    const semAcento = filtrarLinhasRankingEstados(ranking.linhas, "sao paulo");
    expect(comAcento.map((l) => l.uf)).toEqual(semAcento.map((l) => l.uf));
    expect(semAcento).toHaveLength(1);
    expect(semAcento[0]!.uf).toBe("SP");
    expect(semAcento[0]!.posicao).toBe(1);
  });

  it("filtra por UF (maiúsculas ou minúsculas)", () => {
    expect(
      filtrarLinhasRankingEstados(ranking.linhas, "SC").map((l) => l.uf),
    ).toEqual(["SC"]);
    expect(
      filtrarLinhasRankingEstados(ranking.linhas, "pr").map((l) => l.uf),
    ).toEqual(["PR"]);
  });

  it("aceita múltiplos termos (ex.: rio grande sul)", () => {
    const rs = filtrarLinhasRankingEstados(ranking.linhas, "rio grande sul");
    expect(rs.map((l) => l.uf)).toEqual(["RS"]);
    expect(
      filtrarLinhasRankingEstados(ranking.linhas, "rio grande norte").map(
        (l) => l.uf,
      ),
    ).toEqual(["RN"]);
    expect(
      filtrarLinhasRankingEstados(ranking.linhas, "santa catarina sc"),
    ).toHaveLength(1);
  });

  it("consulta vazia / sem match devolve cópia ou lista vazia", () => {
    const todas = filtrarLinhasRankingEstados(ranking.linhas, "  ");
    expect(todas).toEqual(ranking.linhas);
    expect(todas).not.toBe(ranking.linhas);

    expect(filtrarLinhasRankingEstados(ranking.linhas, "xyzzy-estado")).toEqual(
      [],
    );
    expect(textoContagemRankingEstados(0, ranking.linhas.length, true)).toBe(
      "Nenhum estado corresponde a este filtro",
    );
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemRankingEstados(27, 27, false)).toBe("27 estados");
    expect(textoContagemRankingEstados(1, 1, false)).toBe("1 estado");
    expect(textoContagemRankingEstados(2, 27, true)).toBe(
      "Mostrando 2 de 27 estados",
    );
    expect(textoContagemRankingEstados(1, 1, true)).toBe(
      "Mostrando 1 de 1 estado",
    );
  });

  it("sincroniza filtro + ordenação + CSV com posição real", () => {
    const filtradas = filtrarLinhasRankingEstados(ranking.linhas, "santa");
    expect(filtradas.map((l) => l.uf).sort()).toEqual(["SC"]);
    const e = estado();
    const csv = csvRankingEstados({ linhas: filtradas, semValor: [] }, e);
    const linha = csv.slice(1).trimEnd().split("\r\n")[1]!;
    expect(linha.startsWith(String(filtradas[0]!.posicao) + ";")).toBe(true);
    expect(linha.split(";")[1]).toBe("SC");

    const porNome = montarRankingEstados(
      dados,
      estado({ ordenarPor: "estado", ordem: "asc" }),
    );
    const filtradasNome = filtrarLinhasRankingEstados(porNome.linhas, "rio");
    expect(filtradasNome.map((l) => l.nome)).toEqual(
      [...filtradasNome.map((l) => l.nome)].sort((a, b) =>
        a.localeCompare(b, "pt-BR"),
      ),
    );
    for (const l of filtradasNome) {
      expect(l.posicao).toBe(
        porNome.linhas.find((x) => x.uf === l.uf)!.posicao,
      );
    }
  });

  it("não muta a lista original", () => {
    const orig = ranking.linhas.map((l) => l.uf);
    filtrarLinhasRankingEstados(ranking.linhas, "SC");
    expect(ranking.linhas.map((l) => l.uf)).toEqual(orig);
  });
});

describe("busca textual na URL (#/ranking/estados ?q=)", () => {
  it("lê ?q= isolado, com trim e combinado com outros params", () => {
    expect(lerEstadoRankingEstados("#/ranking/estados").q).toBe("");
    expect(lerEstadoRankingEstados("#/ranking/estados?q=sul").q).toBe("sul");
    expect(lerEstadoRankingEstados("#/ranking/estados?q=%20parana%20").q).toBe(
      "parana",
    );
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?regiao=sul&indicador=por-mil&q=parana",
      ).q,
    ).toBe("parana");
    expect(
      lerEstadoRankingEstados("#/ranking/estados?q=parana&tipo=caminhao").q,
    ).toBe("parana");
    expect(lerEstadoRankingEstados("#/ranking/municipios?q=sul").q).toBe("");
    expect(lerEstadoRankingEstados("#/ranking/estados?q=").q).toBe("");
    expect(lerEstadoRankingEstados("#/ranking/estados?q=+++").q).toBe("");
  });

  it("hash omite ?q= vazio e preserva demais params", () => {
    expect(hashRankingEstados(estado())).toBe("#/ranking/estados");
    expect(hashRankingEstados(estado({ q: "   " }))).toBe("#/ranking/estados");
    expect(hashRankingEstados(estado({ q: "sul" }))).toBe(
      "#/ranking/estados?q=sul",
    );
    expect(
      hashRankingEstados(
        estado({ regiao: "sul", indicador: "por-mil", q: "parana" }),
      ),
    ).toBe("#/ranking/estados?indicador=por-mil&regiao=sul&q=parana");
    expect(hashRankingEstados(estado({ q: "rio grande" }))).toBe(
      "#/ranking/estados?q=rio%20grande",
    );
  });

  it("ida e volta: lerEstado + hash com ?q=", () => {
    for (const q of ["", "sul", "rio grande"] as const) {
      for (const parcial of [
        {},
        { regiao: "sul" as const },
        { indicador: "por-mil" as const, tipo: "CAMINHAO" as const },
      ]) {
        const e = estado({ ...parcial, q });
        const hash = hashRankingEstados(e);
        expect(lerEstadoRankingEstados(hash)).toEqual(e);
        expect(lerRota(hash)).toEqual({ pagina: "ranking-estados" });
        expect(lerEstadoRankingEstados(hash)).toEqual(e);
      }
    }
  });

  it("presets preservam ?q=", () => {
    const base = estado({ regiao: "sul", q: "parana" });
    const aplicado = aplicarPresetRankingEstados(
      base,
      PRESETS_RANKING_ESTADOS[0]!,
    );
    expect(aplicado.q).toBe("parana");
    expect(hashRankingEstados(aplicado)).toContain("q=parana");
    expect(hashRankingEstados(aplicado)).toContain("regiao=sul");
  });

  it("carregamento inicial: ?q= filtra e preserva posição real", () => {
    const ranking = montarRankingEstados(dados, estado(), {});
    const q = lerEstadoRankingEstados("#/ranking/estados?q=santa").q;
    expect(q).toBe("santa");
    const filtradas = filtrarLinhasRankingEstados(ranking.linhas, q);
    expect(filtradas.length).toBeGreaterThan(0);
    for (const l of filtradas) {
      expect(l.posicao).toBe(
        ranking.linhas.find((x) => x.uf === l.uf)!.posicao,
      );
    }
    expect(
      filtrarLinhasRankingEstados(
        ranking.linhas,
        lerEstadoRankingEstados("#/ranking/estados").q,
      ),
    ).toHaveLength(ranking.linhas.length);
  });

  it("sincronizarUrlRankingEstados usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlRankingEstados(
      estado({ regiao: "sul", q: "parana" }),
      { hashAtual: "#/ranking/estados", replaceState },
    );
    expect(hash).toBe("#/ranking/estados?regiao=sul&q=parana");
    expect(calls).toEqual(["#/ranking/estados?regiao=sul&q=parana"]);

    calls.length = 0;
    sincronizarUrlRankingEstados(estado({ regiao: "sul", q: "parana" }), {
      hashAtual: "#/ranking/estados?regiao=sul&q=parana",
      replaceState,
    });
    expect(calls).toEqual([]);

    sincronizarUrlRankingEstados(estado({ regiao: "sul", q: "" }), {
      hashAtual: "#/ranking/estados?regiao=sul&q=parana",
      replaceState,
    });
    expect(calls).toEqual(["#/ranking/estados?regiao=sul"]);
  });
});

describe("atalhoCompararTopEstadosRanking", () => {
  const base = (
    parcial: Partial<LinhaRankingEstado> & { uf: string },
  ): LinhaRankingEstado => ({
    nome: parcial.nome ?? parcial.uf,
    regiaoSlug: parcial.regiaoSlug ?? "sul",
    regiao: parcial.regiao ?? "Sul",
    populacao: parcial.populacao ?? 1000,
    municipios: parcial.municipios ?? 10,
    total: parcial.total ?? 100,
    pctBrasil: parcial.pctBrasil ?? 1,
    valor: parcial.valor ?? 100,
    posicao: parcial.posicao ?? 1,
    ...parcial,
  });

  it("null / oculto com menos de 2 estados", () => {
    expect(atalhoCompararTopEstadosRanking([])).toBeNull();
    expect(atalhoCompararTopEstadosRanking([base({ uf: "SP" })])).toBeNull();
    expect(rotuloCompararTopEstadosRanking(2)).toBe("Comparar top 2 estados");
    expect(rotuloCompararTopEstadosRanking(3)).toBe("Comparar top 3 estados");
  });

  it("2 estados: Comparar top 2 estados", () => {
    expect(
      atalhoCompararTopEstadosRanking([base({ uf: "SP" }), base({ uf: "RJ" })]),
    ).toEqual({
      href: "#/comparar/estados?itens=SP,RJ",
      rotulo: "Comparar top 2 estados",
    });
  });

  it("3+: Comparar top 3 estados e só os 3 primeiros", () => {
    expect(
      atalhoCompararTopEstadosRanking([
        base({ uf: "SP" }),
        base({ uf: "RJ" }),
        base({ uf: "MG" }),
        base({ uf: "BA" }),
      ]),
    ).toEqual({
      href: "#/comparar/estados?itens=SP,RJ,MG",
      rotulo: "Comparar top 3 estados",
    });
  });

  it("acompanha filtro ?q= e ordenação aria-sort", () => {
    const ranking = montarRankingEstados(dados, estado());
    const uma = filtrarLinhasRankingEstados(ranking.linhas, "santa catarina");
    expect(uma.length).toBe(1);
    expect(atalhoCompararTopEstadosRanking(uma)).toBeNull();

    const sul = montarRankingEstados(dados, estado({ regiao: "sul" }));
    expect(sul.linhas.length).toBe(3);
    expect(atalhoCompararTopEstadosRanking(sul.linhas)).toEqual({
      href: `#/comparar/estados?itens=${sul.linhas[0]!.uf},${sul.linhas[1]!.uf},${sul.linhas[2]!.uf}`,
      rotulo: "Comparar top 3 estados",
    });

    const porNome = montarRankingEstados(
      dados,
      estado({ ordenarPor: "estado", ordem: "asc" }),
    );
    const cmpNome = atalhoCompararTopEstadosRanking(porNome.linhas);
    const porValor = montarRankingEstados(
      dados,
      estado({ ordenarPor: "valor", ordem: "desc" }),
    );
    const cmpValor = atalhoCompararTopEstadosRanking(porValor.linhas);
    expect(cmpNome!.href).not.toBe(cmpValor!.href);
    expect(cmpNome!.rotulo).toBe("Comparar top 3 estados");

    expect(atalhoCompararTopEstadosRanking(sul.linhas.slice(0, 2))).toEqual({
      href: `#/comparar/estados?itens=${sul.linhas[0]!.uf},${sul.linhas[1]!.uf}`,
      rotulo: "Comparar top 2 estados",
    });
  });
});

describe("sortearDueloEstados / botaoSortearDueloEstados", () => {
  const base = (
    parcial: Partial<LinhaRankingEstado> & { uf: string },
  ): LinhaRankingEstado => ({
    nome: parcial.nome ?? parcial.uf,
    regiaoSlug: parcial.regiaoSlug ?? "sul",
    regiao: parcial.regiao ?? "Sul",
    populacao: parcial.populacao ?? 1000,
    municipios: parcial.municipios ?? 10,
    total: parcial.total ?? 100,
    pctBrasil: parcial.pctBrasil ?? 1,
    valor: parcial.valor ?? 100,
    posicao: parcial.posicao ?? 1,
    ...parcial,
  });

  it("null / botão oculto com 0 ou 1 UF", () => {
    expect(sortearDueloEstados([])).toBeNull();
    expect(sortearDueloEstados([base({ uf: "SP" })])).toBeNull();
    expect(botaoSortearDueloEstados([])).toBe("");
    expect(botaoSortearDueloEstados([base({ uf: "SP" })])).toBe("");
    expect(temUfsParaDueloEstados(0)).toBe(false);
    expect(temUfsParaDueloEstados(1)).toBe(false);
    expect(temUfsParaDueloEstados(2)).toBe(true);
  });

  it("2 UFs sempre distintas e rota válida de #/comparar/estados", () => {
    const linhas = [base({ uf: "SP" }), base({ uf: "RJ" }), base({ uf: "MG" })];
    const hash = sortearDueloEstados(linhas, () => 0);
    expect(hash).toBe(hashCompararEstados(["SP", "RJ"]));
    expect(hash).toMatch(/^#\/comparar\/estados\?itens=[A-Z]{2},[A-Z]{2}$/);

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloEstados(linhas)!;
      expect(h.startsWith("#/comparar/estados?itens=")).toBe(true);
      const ufs = h.split("itens=")[1]!.split(",");
      expect(ufs).toHaveLength(2);
      expect(ufs[0]).not.toBe(ufs[1]);
      expect(["SP", "RJ", "MG"]).toContain(ufs[0]!);
      expect(["SP", "RJ", "MG"]).toContain(ufs[1]!);
      expect(h).toBe(hashCompararEstados(ufs));
    }

    // rng constante: 1ª e 2ª chamada usam o mesmo valor.
    expect(sortearDueloEstados(linhas, () => 0.9999)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstados(linhas, () => 1)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstados(linhas, () => -0.5)).toBe(
      hashCompararEstados(["SP", "RJ"]),
    );
    // Sequência: 1ª → MG (índice 2), 2ª → SP (índice 0 no resto).
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloEstados(linhas, () => seq[k++] ?? 0)).toBe(
      hashCompararEstados(["MG", "SP"]),
    );
  });

  it("deduplica UFs e normaliza maiúsculas / espaços", () => {
    expect(
      ufsDistintasRankingEstados([
        base({ uf: " sp " }),
        base({ uf: "SP" }),
        base({ uf: "rj" }),
        base({ uf: "" }),
      ]),
    ).toEqual(["SP", "RJ"]);
    expect(
      sortearDueloEstados(
        [base({ uf: "sp" }), base({ uf: "SP" }), base({ uf: "rj" })],
        () => 0,
      ),
    ).toBe(hashCompararEstados(["SP", "RJ"]));
  });

  it("respeita o recorte filtrado (ex.: só Sul)", () => {
    const sul = montarRankingEstados(dados, estado({ regiao: "sul" }));
    expect(sul.linhas.length).toBe(3);
    const ufsSul = new Set(sul.linhas.map((l) => l.uf));
    expect(ufsSul).toEqual(new Set(["PR", "RS", "SC"]));

    for (let n = 0; n < 30; n++) {
      const h = sortearDueloEstados(sul.linhas)!;
      const ufs = h.split("itens=")[1]!.split(",");
      expect(ufs).toHaveLength(2);
      expect(ufs[0]).not.toBe(ufs[1]);
      expect(ufsSul.has(ufs[0]!)).toBe(true);
      expect(ufsSul.has(ufs[1]!)).toBe(true);
      expect(ufsSul.has("SP")).toBe(false);
    }

    const uma = filtrarLinhasRankingEstados(sul.linhas, "santa catarina");
    expect(uma).toHaveLength(1);
    expect(sortearDueloEstados(uma)).toBeNull();
    expect(botaoSortearDueloEstados(uma)).toBe("");
  });

  it("botão HTML com classe, data-re-sortear-duelo e data-sortear-duelo", () => {
    const html = botaoSortearDueloEstados([
      base({ uf: "SP" }),
      base({ uf: "RJ" }),
    ]);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-re-sortear-duelo");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Sortear duelo entre dois estados"');
  });

  it("página liga o clique e coloca o botão ao lado de Estado aleatório", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-estados.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoSortearDueloEstados");
    expect(pagina).toContain("sortearDueloEstados");
    expect(pagina).toContain('"[data-re-sortear-duelo]"');
    expect(pagina).toContain("window.location.hash = hash");
    const idxAleatorio = pagina.indexOf("botaoEstadoAleatorio");
    const idxDuelo = pagina.indexOf("botaoSortearDueloEstados(linhas)");
    expect(idxAleatorio).toBeGreaterThan(-1);
    expect(idxDuelo).toBeGreaterThan(idxAleatorio);
  });
});

describe("slugBuscaRankingEstados", () => {
  it("slug seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaRankingEstados("")).toBe("");
    expect(slugBuscaRankingEstados("   ")).toBe("");
    expect(slugBuscaRankingEstados("sul")).toBe("sul");
    expect(slugBuscaRankingEstados("São Paulo")).toBe("sao-paulo");
    expect(slugBuscaRankingEstados("Santa Catarina!")).toBe("santa-catarina");
    const longo = "a".repeat(80);
    expect(slugBuscaRankingEstados(longo).length).toBeLessThanOrEqual(40);
  });
});

describe("nomeArquivoCsvEstados com busca ?q=", () => {
  it("inclui slug da busca e combina com região/tipo; vazio não altera", () => {
    expect(nomeArquivoCsvEstados(estado())).toBe(
      "quantos-carros-ranking-estados.csv",
    );
    expect(nomeArquivoCsvEstados(estado({ q: "" }))).toBe(
      "quantos-carros-ranking-estados.csv",
    );
    expect(nomeArquivoCsvEstados(estado({ q: "   " }))).toBe(
      "quantos-carros-ranking-estados.csv",
    );
    expect(nomeArquivoCsvEstados(estado({ q: "sul" }))).toBe(
      "quantos-carros-ranking-estados-sul.csv",
    );
    expect(nomeArquivoCsvEstados(estado({ q: "  São Paulo  " }))).toBe(
      "quantos-carros-ranking-estados-sao-paulo.csv",
    );
    expect(
      nomeArquivoCsvEstados(
        estado({ regiao: "sul", indicador: "por-mil", q: "paraná" }),
      ),
    ).toBe("quantos-carros-ranking-estados-por-mil-sul-parana.csv");
    expect(
      nomeArquivoCsvEstados(
        estado({
          tipo: "AUTOMOVEL",
          indicador: "tipo-pct",
          regiao: "sudeste",
          q: "São Paulo!",
        }),
      ),
    ).toBe(
      "quantos-carros-ranking-estados-tipo-pct-automovel-sudeste-sao-paulo.csv",
    );
  });
});

describe("Baixar CSV com filtro zerado (#/ranking/estados)", () => {
  it("0 estados: desabilita [data-re-csv] e passa consultaLocal ao nome", () => {
    const ranking = montarRankingEstados(dados, estado());
    expect(filtrarLinhasRankingEstados(ranking.linhas, "xyzzy-estado")).toEqual(
      [],
    );
    const pagina = readFileSync(
      new URL("./pagina-ranking-estados.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('"[data-re-csv]"');
    expect(pagina).toContain("csvBtn.disabled = filtradas.length === 0");
    expect(pagina).toContain("q: consultaLocal");
    expect(pagina).toContain("botaoExportarCsvRanking");
    expect(pagina).toContain("csvBtn.disabled = filtradas.length === 0");
    expect(pagina).toContain("nomeArquivoCsvEstados(e, mes)");
  });
});

describe("ordenação na URL (#/ranking/estados ?ord=)", () => {
  it("lê ?ord= válido, inválido e combinado com ?q=", () => {
    expect(lerEstadoRankingEstados("#/ranking/estados").ordenarPor).toBe(
      "valor",
    );
    expect(lerEstadoRankingEstados("#/ranking/estados").ordem).toBe("desc");
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ord=populacao"),
    ).toMatchObject({ ordenarPor: "populacao", ordem: "desc" });
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ord=populacao-asc"),
    ).toMatchObject({ ordenarPor: "populacao", ordem: "asc" });
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ord=estado"),
    ).toMatchObject({ ordenarPor: "estado", ordem: "asc" });
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ord=estado-desc"),
    ).toMatchObject({ ordenarPor: "estado", ordem: "desc" });
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ord=pctBrasil"),
    ).toMatchObject({ ordenarPor: "pctBrasil", ordem: "desc" });
    expect(lerEstadoRankingEstados("#/ranking/estados?ord=xyz")).toEqual(
      estado(),
    );
    expect(lerEstadoRankingEstados("#/ranking/estados?ord=")).toEqual(estado());
    expect(
      lerEstadoRankingEstados("#/ranking/estados?q=sul&ord=populacao"),
    ).toMatchObject({ ordenarPor: "populacao", ordem: "desc", q: "sul" });
    expect(
      lerEstadoRankingEstados("#/ranking/estados?ord=populacao&q=sul"),
    ).toMatchObject({ ordenarPor: "populacao", q: "sul" });
    // ?ord= tem prioridade sobre legado ordenar=/ordem=.
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?ord=municipios&ordenar=estado&ordem=asc",
      ),
    ).toMatchObject({ ordenarPor: "municipios", ordem: "desc" });
  });

  it("hash omite ?ord= no padrão e preserva ?q=", () => {
    expect(hashRankingEstados(estado())).toBe("#/ranking/estados");
    expect(
      hashRankingEstados(estado({ ordenarPor: "populacao", ordem: "desc" })),
    ).toBe("#/ranking/estados?ord=populacao");
    expect(
      hashRankingEstados(
        estado({ ordenarPor: "populacao", ordem: "desc", q: "sul" }),
      ),
    ).toBe("#/ranking/estados?ord=populacao&q=sul");
    expect(
      hashRankingEstados(
        estado({
          ordenarPor: "estado",
          ordem: "desc",
          regiao: "sul",
          q: "parana",
        }),
      ),
    ).toBe("#/ranking/estados?regiao=sul&ord=estado-desc&q=parana");
    expect(hashRankingEstados(estado({ ordem: "asc", q: "sul" }))).toBe(
      "#/ranking/estados?ord=valor-asc&q=sul",
    );
  });

  it("ida e volta: lerEstado + hash com ?ord= e ?q=", () => {
    for (const c of [
      estado({ ordenarPor: "valor", ordem: "desc" }),
      estado({ ordenarPor: "valor", ordem: "asc" }),
      estado({ ordenarPor: "populacao", ordem: "desc" }),
      estado({ ordenarPor: "estado", ordem: "asc" }),
      estado({ ordenarPor: "estado", ordem: "desc", q: "sul" }),
      estado({ ordenarPor: "pctBrasil", ordem: "asc", regiao: "sul" }),
      estado({ ordenarPor: "municipios", ordem: "asc", q: "rio" }),
    ]) {
      const hash = hashRankingEstados(c);
      expect(lerEstadoRankingEstados(hash)).toEqual(c);
      expect(hash).not.toContain("ordenar=");
      if (c.ordenarPor === "valor" && c.ordem === "desc") {
        expect(hash).not.toContain("ord=");
      } else {
        expect(hash).toContain("ord=");
      }
    }
  });

  it("carregamento inicial: ?ord= aplica ordenação na tabela", () => {
    const ord = lerEstadoRankingEstados("#/ranking/estados?ord=estado");
    expect(ord).toMatchObject({ ordenarPor: "estado", ordem: "asc" });
    const r = montarRankingEstados(dados, ord);
    expect(r.linhas.map((l) => l.nome)).toEqual(
      [...r.linhas]
        .map((l) => l.nome)
        .sort((a, b) => a.localeCompare(b, "pt-BR")),
    );
    const invalido = montarRankingEstados(
      dados,
      lerEstadoRankingEstados("#/ranking/estados?ord=xyz"),
    );
    expect(invalido.linhas[0]!.uf).toBe("SP");
  });

  it("sincronizarUrlRankingEstados atualiza ?ord= e preserva ?q=", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlRankingEstados(
      estado({ q: "sul", ordenarPor: "populacao", ordem: "desc" }),
      { hashAtual: "#/ranking/estados?q=sul", replaceState },
    );
    expect(hash).toBe("#/ranking/estados?ord=populacao&q=sul");
    expect(calls).toEqual(["#/ranking/estados?ord=populacao&q=sul"]);

    calls.length = 0;
    sincronizarUrlRankingEstados(
      estado({ q: "sul", ordenarPor: "populacao", ordem: "desc" }),
      { hashAtual: "#/ranking/estados?ord=populacao&q=sul", replaceState },
    );
    expect(calls).toEqual([]);

    sincronizarUrlRankingEstados(estado({ q: "sul" }), {
      hashAtual: "#/ranking/estados?ord=populacao&q=sul",
      replaceState,
    });
    expect(calls).toEqual(["#/ranking/estados?q=sul"]);

    calls.length = 0;
    sincronizarUrlRankingEstados(
      estado({ q: "parana", ordenarPor: "populacao", ordem: "desc" }),
      { hashAtual: "#/ranking/estados?ord=populacao&q=sul", replaceState },
    );
    expect(calls).toEqual(["#/ranking/estados?ord=populacao&q=parana"]);
  });

  it("página sincroniza ordenação via replaceState (aria-sort)", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-estados.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("aplicarOrdem");
    expect(pagina).toContain("sincronizarUrlRankingEstados");
    expect(pagina).toContain("proximaOrdemRankingEstados");
    expect(pagina).toContain("data-re-ordem");
  });
});

describe("CSS territorial moderno (isolamento)", () => {
  it("ranking-estados importa ranking-territorio-moderno.css e não style.css", () => {
    const mod = readFileSync(
      new URL("./ranking-estados.ts", import.meta.url),
      "utf8",
    );
    expect(mod).toContain('import "./ranking-territorio-moderno.css"');
    expect(mod).toContain('import "./ranking-estados-ux-moderno.css"');
    expect(mod).not.toContain('import "./style.css"');
    expect(mod).not.toContain('import "./main.ts"');
  });
});

describe("estrutura do cartão mobile (#/ranking/estados)", () => {
  it("linha expõe % do Brasil, População e Mapa com data-rotulo para o cartão", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-estados.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain(
      'class="tabela tabela-cartoes rm-tabela re-tabela"',
    );
    expect(pagina).toContain('data-rotulo="% do Brasil"');
    expect(pagina).toContain('data-rotulo="População"');
    expect(pagina).toContain('data-rotulo="Municípios"');
    expect(pagina).toContain('class="mapa-celula" data-rotulo="Mapa"');
    expect(pagina).toContain(">Mapa</a>");
    expect(pagina).toContain("htmlCelulaValorComBarra");
  });
});
