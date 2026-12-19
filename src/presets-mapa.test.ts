import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { MetaDim } from "./dim";
import { PERIODO_ATUAL } from "./linha-tempo";
import { DIMENSOES_MAPA, escreverSelecao, lerSelecao } from "./selecao";
import type { Selecao } from "./selecao";
import {
  MES_CRESCIMENTO_PRESET,
  GRUPOS_PRESETS_MAPA,
  contarPresetsPorGrupo,
  filtrarPresetsMapa,
  podeSortearPresetMapa,
  sortearPresetMapa,
  grupoDoPreset,
  rotuloGrupoPreset,
  textoBuscaPreset,
  type GrupoPresetMapa,
  type PresetMapa,
  PRESETS_MAPA,
  SLUG_ATE_20_PRESET,
  SLUG_1_EIXO_PRESET,
  SLUG_2_EIXOS_PRESET,
  SLUG_21_50_PRESET,
  SLUG_51_75_PRESET,
  SLUG_76_100_PRESET,
  SLUG_101_125_PRESET,
  SLUG_126_150_PRESET,
  SLUG_151_200_PRESET,
  SLUG_301_500_PRESET,
  SLUG_3_EIXOS_PRESET,
  SLUG_4_EIXOS_PRESET,
  SLUG_5_OU_MAIS_EIXOS_PRESET,
  SLUG_ACIMA_500_PRESET,
  SLUG_ADMINISTRATIVA_PRESET,
  SLUG_ALTA_POTENCIA_PRESET,
  SLUG_AMARELOS_PRESET,
  SLUG_ARRENDAMENTO_PRESET,
  SLUG_AZUIS_PRESET,
  SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET,
  SLUG_BEGES_PRESET,
  SLUG_BENEFICIO_TRIBUTARIO_PRESET,
  SLUG_BRANCOS_PRESET,
  SLUG_CARGA_PRESET,
  SLUG_CINZA_PRESET,
  SLUG_COLECAO_PRESET,
  SLUG_CORRIDA_PRESET,
  SLUG_DIESEL_PRESET,
  SLUG_DOURADOS_PRESET,
  SLUG_ELETRICO_PRESET,
  SLUG_ESPECIAIS_PRESET,
  SLUG_ETANOL_PRESET,
  SLUG_FANTASIA_PRESET,
  SLUG_FINANCIADOS_PRESET,
  SLUG_FLEX_GNV_PRESET,
  SLUG_FLEX_PRESET,
  SLUG_GASOLINA_PRESET,
  SLUG_GNV_PRESET,
  SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET,
  SLUG_GASOLINA_ELETRICO_PRESET,
  SLUG_GASOLINA_GNV_PRESET,
  SLUG_HIBRIDO_PLUG_IN_PRESET,
  SLUG_HIBRIDO_PRESET,
  SLUG_DIESEL_ELETRICO_PRESET,
  SLUG_ALCOOL_GNV_PRESET,
  SLUG_ELETRICO_FONTE_EXTERNA_PRESET,
  SLUG_ELETRICO_FONTE_INTERNA_PRESET,
  SLUG_GASOLINA_GAS_NATURAL_PRESET,
  SLUG_GAS_METANO_PRESET,
  SLUG_ALCOOL_GAS_NATURAL_PRESET,
  SLUG_CELULA_COMBUSTIVEL_PRESET,
  SLUG_ETANOL_ELETRICO_PRESET,
  SLUG_HIBRIDO_GNV_PRESET,
  SLUG_DIESEL_GAS_NATURAL_PRESET,
  SLUG_DIESEL_GNV_PRESET,
  SLUG_GASOGENIO_PRESET,
  SLUG_GNL_PRESET,
  SLUG_GRENA_PRESET,
  SLUG_JUDICIAL_PRESET,
  SLUG_LARANJAS_PRESET,
  SLUG_MARRONS_PRESET,
  SLUG_MISTOS_PRESET,
  SLUG_PASSAGEIRO_PRESET,
  SLUG_PENHOR_PRESET,
  SLUG_PRATA_PRESET,
  SLUG_PRETOS_PRESET,
  SLUG_RESERVA_DE_DOMINIO_PRESET,
  SLUG_ROSAS_PRESET,
  SLUG_ROXOS_PRESET,
  SLUG_ROUBO_FURTO_PRESET,
  SLUG_SEM_RESTRICAO_PRESET,
  SLUG_TRACAO_PRESET,
  SLUG_VERDES_PRESET,
  SLUG_VERMELHOS_PRESET,
  presetAtivo,
  presetPorId,
} from "./presets-mapa";

const ler = <T>(p: string) =>
  JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")) as T;

const metaFrota = ler<{ tipos: { coluna: string; rotulo: string }[] }>(
  "../public/data/meta.json",
);
const metaDim = ler<MetaDim>("../public/data/dim/meta.json");
const metaHist = ler<{ meses: string[] }>("../public/data/historico/meta.json");

const colunas = new Set(metaFrota.tipos.map((t) => t.coluna));

describe("PRESETS_MAPA", () => {
  it("tem 81 presets com ids únicos e rótulos", () => {
    expect(PRESETS_MAPA.length).toBe(81);
    const ids = PRESETS_MAPA.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([
      "frota-total",
      "carros-por-mil",
      "motos-pct",
      "caminhonetes-pct",
      "caminhoes-pct",
      "onibus-pct",
      "crescimento",
      "eletricos",
      "diesel",
      "alta-potencia",
      "acima-500",
      "301-500",
      "151-200",
      "126-150",
      "101-125",
      "76-100",
      "51-75",
      "21-50",
      "ate-20",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
      "financiados",
      "colecao",
      "roubo-furto",
      "sem-restricao",
      "judicial",
      "beneficio-tributario",
      "leasing",
      "administrativa",
      "reserva-de-dominio",
      "penhor",
      "baixa-alienacao-judicial",
      "brancos",
      "pretos",
      "prata",
      "vermelhos",
      "cinza",
      "azuis",
      "verdes",
      "amarelos",
      "marrons",
      "laranjas",
      "beges",
      "dourados",
      "roxos",
      "rosas",
      "grena",
      "fantasia",
      "carga",
      "mistos",
      "tracao",
      "especiais",
      "corrida",
      "passageiros",
      "eixos-5-ou-mais",
      "eixos-4",
      "eixos-3",
      "eixos-2",
      "eixos-1",
      "gasolina-eletrico",
      "gasolina-alcool-eletrico",
      "hibrido-plug-in",
      "gasolina-alcool-gas-natural",
      "gasolina-gas-natural-veicular",
      "hibrido",
      "diesel-eletrico",
      "alcool-gnv",
      "eletrico-fonte-externa",
      "eletrico-fonte-interna",
      "gasolina-gas-natural",
      "gas-metano",
      "alcool-gas-natural",
      "diesel-gnv",
      "gasogenio",
      "gnl",
      "diesel-gas-natural",
      "celula-combustivel",
      "etanol-eletrico",
      "hibrido-gnv",
    ]);
    for (const p of PRESETS_MAPA) {
      expect(p.rotulo.trim().length).toBeGreaterThan(0);
      expect(p.selecao.veiculo).toBeNull();
    }
  });

  it("referencia só tipos de veículo existentes em meta.json", () => {
    for (const p of PRESETS_MAPA) {
      if (p.selecao.dimensao) continue;
      expect(colunas.has(p.selecao.tipo), p.id).toBe(true);
    }
  });

  it("valida todos os slugs de dimensão contra dim/meta.json", () => {
    for (const p of PRESETS_MAPA) {
      const d = p.selecao.dimensao;
      if (!d) continue;
      expect(metaDim.mapa, p.id).toContain(d.dim);
      expect(DIMENSOES_MAPA, p.id).toContain(d.dim);
      const cats = metaDim.dimensoes[d.dim]?.categorias ?? [];
      expect(
        cats.some((c) => c.slug === d.valor),
        `${p.id}: ${d.dim}/${d.valor}`,
      ).toBe(true);
    }
  });

  it("usa métricas e chaves reais (total / por1000 / pct)", () => {
    const metricas = new Set(PRESETS_MAPA.map((p) => p.selecao.metrica));
    expect(metricas.has("total")).toBe(true);
    expect(metricas.has("por1000")).toBe(true);
    expect(metricas.has("pct")).toBe(true);

    expect(presetPorId("frota-total")?.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "total",
      veiculo: null,
      dimensao: null,
    });
    expect(presetPorId("carros-por-mil")?.selecao).toEqual({
      tipo: "AUTOMOVEL",
      metrica: "por1000",
      veiculo: null,
      dimensao: null,
    });
    expect(presetPorId("motos-pct")?.selecao).toEqual({
      tipo: "MOTOCICLETA",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    });
    expect(presetPorId("caminhonetes-pct")?.selecao).toEqual({
      tipo: "CAMINHONETE",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    });
    expect(presetPorId("caminhoes-pct")?.selecao).toEqual({
      tipo: "CAMINHAO",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    });
    expect(presetPorId("caminhoes-pct")?.periodo).toEqual(PERIODO_ATUAL);
    expect(presetPorId("caminhoes-pct")?.rotulo).toBe("Caminhões (% da frota)");
    expect(presetPorId("onibus-pct")?.selecao).toEqual({
      tipo: "ONIBUS",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    });
    expect(presetPorId("onibus-pct")?.periodo).toEqual(PERIODO_ATUAL);
    expect(presetPorId("onibus-pct")?.rotulo).toBe("Ônibus (% da frota)");
  });

  it("crescimento usa meses[0] da série histórica", () => {
    expect(metaHist.meses[0]).toBe("2013-12");
    expect(MES_CRESCIMENTO_PRESET).toBe(metaHist.meses[0]);
    const p = presetPorId("crescimento")!;
    expect(p.periodo).toEqual({
      modo: "crescimento",
      de: metaHist.meses[0],
    });
    expect(p.selecao.tipo).toBe("TOTAL");
    expect(p.selecao.metrica).toBe("total");
  });

  it("elétricos usa combustivel + slug existente em dim/meta.json", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ELETRICO_PRESET)).toBe(true);

    const p = presetPorId("eletricos")!;
    expect(p.selecao.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_ELETRICO_PRESET,
    });
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
  });

  it("diesel usa combustivel + slug real em dim/meta.json e dim/mapa", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_DIESEL_PRESET).toBe("diesel");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_DIESEL_PRESET)).toBe(true);

    const p = presetPorId("diesel")!;
    expect(p.rotulo).toBe("Diesel (% da frota)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_DIESEL_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);
  });

  it("alta potência usa potencia + slug 201-300 (faixa 200+ cv)", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_ALTA_POTENCIA_PRESET).toBe("201-300");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ALTA_POTENCIA_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_ALTA_POTENCIA_PRESET)!;
    expect(faixa.rotulo.toLowerCase()).toContain("201");

    const p = presetPorId("alta-potencia")!;
    expect(p.rotulo).toBe("Alta potência (200+ cv)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);
  });

  it("acima-500 usa potencia + slug acima-500", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_ACIMA_500_PRESET).toBe("acima-500");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ACIMA_500_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_ACIMA_500_PRESET)!;
    expect(faixa.rotulo).toBe("Acima de 500 cv");

    const p = presetPorId("acima-500")!;
    expect(p.id).toBe("acima-500");
    expect(p.rotulo).toBe("> 500 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("acima-500");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("acima-500")).toBe(ids.indexOf("alta-potencia") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_ACIMA_500_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_ACIMA_500_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "acima-500",
    );
  });

  it("301-500 usa potencia + slug 301-500", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_301_500_PRESET).toBe("301-500");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_301_500_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_301_500_PRESET)!;
    expect(faixa.rotulo).toBe("301 a 500 cv");

    const p = presetPorId("301-500")!;
    expect(p.id).toBe("301-500");
    expect(p.rotulo).toBe("301–500 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("301-500");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("301-500")).toBe(ids.indexOf("acima-500") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_301_500_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_301_500_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "301-500",
    );
  });

  it("151-200 usa potencia + slug 151-200", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_151_200_PRESET).toBe("151-200");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_151_200_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_151_200_PRESET)!;
    expect(faixa.rotulo).toBe("151 a 200 cv");

    const p = presetPorId("151-200")!;
    expect(p.id).toBe("151-200");
    expect(p.rotulo).toBe("151–200 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("151-200");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("151-200")).toBe(ids.indexOf("301-500") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_151_200_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_151_200_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "151-200",
    );
  });

  it("126-150 usa potencia + slug 126-150", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_126_150_PRESET).toBe("126-150");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_126_150_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_126_150_PRESET)!;
    expect(faixa.rotulo).toBe("126 a 150 cv");

    const p = presetPorId("126-150")!;
    expect(p.id).toBe("126-150");
    expect(p.rotulo).toBe("126–150 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("126-150");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("126-150")).toBe(ids.indexOf("151-200") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_126_150_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_126_150_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "126-150",
    );
  });

  it("101-125 usa potencia + slug 101-125", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_101_125_PRESET).toBe("101-125");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_101_125_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_101_125_PRESET)!;
    expect(faixa.rotulo).toBe("101 a 125 cv");

    const p = presetPorId("101-125")!;
    expect(p.id).toBe("101-125");
    expect(p.rotulo).toBe("101–125 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_101_125_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("101-125");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("101-125")).toBe(ids.indexOf("126-150") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_101_125_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_101_125_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "101-125",
    );
  });

  it("76-100 usa potencia + slug 76-100", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_76_100_PRESET).toBe("76-100");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_76_100_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_76_100_PRESET)!;
    expect(faixa.rotulo).toBe("76 a 100 cv");

    const p = presetPorId("76-100")!;
    expect(p.id).toBe("76-100");
    expect(p.rotulo).toBe("76–100 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_76_100_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("76-100");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("76-100")).toBe(ids.indexOf("101-125") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_76_100_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_76_100_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "76-100",
    );
  });

  it("51-75 usa potencia + slug 51-75", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_51_75_PRESET).toBe("51-75");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_51_75_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_51_75_PRESET)!;
    expect(faixa.rotulo).toBe("51 a 75 cv");

    const p = presetPorId("51-75")!;
    expect(p.id).toBe("51-75");
    expect(p.rotulo).toBe("51–75 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_51_75_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("51-75");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("51-75")).toBe(ids.indexOf("76-100") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_51_75_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_51_75_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "51-75",
    );
  });

  it("21-50 usa potencia + slug 21-50", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_21_50_PRESET).toBe("21-50");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_21_50_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_21_50_PRESET)!;
    expect(faixa.rotulo).toBe("21 a 50 cv");

    const p = presetPorId("21-50")!;
    expect(p.id).toBe("21-50");
    expect(p.rotulo).toBe("21–50 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_21_50_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("21-50");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("21-50")).toBe(ids.indexOf("51-75") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_21_50_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_21_50_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "21-50",
    );
  });

  it("ate-20 usa potencia + slug ate-20", () => {
    expect(DIMENSOES_MAPA).toContain("potencia");
    expect(metaDim.mapa).toContain("potencia");
    expect(SLUG_ATE_20_PRESET).toBe("ate-20");
    const cats = metaDim.dimensoes.potencia?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ATE_20_PRESET)).toBe(true);
    const faixa = cats.find((c) => c.slug === SLUG_ATE_20_PRESET)!;
    expect(faixa.rotulo).toBe("Até 20 cv");

    const p = presetPorId("ate-20")!;
    expect(p.id).toBe("ate-20");
    expect(p.rotulo).toBe("Até 20 cv (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_ATE_20_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("potencia");
    expect(p.selecao.dimensao?.valor).toBe("ate-20");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("ate-20")).toBe(ids.indexOf("21-50") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=potencia");
    expect(qs).toContain(`valor=${SLUG_ATE_20_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "potencia",
      valor: SLUG_ATE_20_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "ate-20",
    );
  });

  it("flex usa combustivel + slug alcool-gasolina (flex puro)", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_FLEX_PRESET).toBe("alcool-gasolina");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_FLEX_PRESET)).toBe(true);
    const flex = cats.find((c) => c.slug === SLUG_FLEX_PRESET)!;
    expect(flex.rotulo.toLowerCase()).toContain("flex");

    const p = presetPorId("flex")!;
    expect(p.rotulo).toBe("Flex (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_FLEX_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_FLEX_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_FLEX_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe("flex");
  });

  it("gasolina usa combustivel + slug gasolina (puro)", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GASOLINA_PRESET).toBe("gasolina");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GASOLINA_PRESET)).toBe(true);
    const gasolina = cats.find((c) => c.slug === SLUG_GASOLINA_PRESET)!;
    expect(gasolina.rotulo.toLowerCase()).toBe("gasolina");

    const p = presetPorId("gasolina")!;
    expect(p.rotulo).toBe("Gasolina (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_GASOLINA_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GASOLINA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GASOLINA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gasolina",
    );
  });

  it("etanol usa combustivel + slug alcool (puro)", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_ETANOL_PRESET).toBe("alcool");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ETANOL_PRESET)).toBe(true);
    const etanol = cats.find((c) => c.slug === SLUG_ETANOL_PRESET)!;
    expect(etanol.rotulo.toLowerCase()).toMatch(/álcool|alcool/);

    const p = presetPorId("etanol")!;
    expect(p.rotulo).toBe("Etanol (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_ETANOL_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_ETANOL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_ETANOL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "etanol",
    );
  });

  it("gnv usa combustivel + slug gas-natural-veicular", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GNV_PRESET).toBe("gas-natural-veicular");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GNV_PRESET)).toBe(true);
    const gnv = cats.find((c) => c.slug === SLUG_GNV_PRESET)!;
    expect(gnv.rotulo.toLowerCase()).toMatch(/gás natural|gas natural|gnv/);

    const p = presetPorId("gnv")!;
    expect(p.rotulo).toBe("GNV (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_GNV_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GNV_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GNV_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe("gnv");
  });

  it("financiados usa restricao + slug alienacao-fiduciaria", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_FINANCIADOS_PRESET).toBe("alienacao-fiduciaria");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_FINANCIADOS_PRESET)).toBe(true);
    const af = cats.find((c) => c.slug === SLUG_FINANCIADOS_PRESET)!;
    expect(af.rotulo.toLowerCase()).toContain("alienação");

    const p = presetPorId("financiados")!;
    expect(p.rotulo).toBe("Financiados (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_FINANCIADOS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_FINANCIADOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_FINANCIADOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "financiados",
    );
  });

  it("coleção usa especie + slug colecao (placa preta)", () => {
    expect(DIMENSOES_MAPA).toContain("especie");
    expect(metaDim.mapa).toContain("especie");
    expect(SLUG_COLECAO_PRESET).toBe("colecao");
    const cats = metaDim.dimensoes.especie?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_COLECAO_PRESET)).toBe(true);
    const colecao = cats.find((c) => c.slug === SLUG_COLECAO_PRESET)!;
    expect(colecao.rotulo.toLowerCase()).toContain("coleção");

    const p = presetPorId("colecao")!;
    expect(p.rotulo).toBe("Coleção (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_COLECAO_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=especie");
    expect(qs).toContain(`valor=${SLUG_COLECAO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "especie",
      valor: SLUG_COLECAO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "colecao",
    );
  });

  it("roubo/furto usa restricao + slug restricao-por-roubo-e-furto", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_ROUBO_FURTO_PRESET).toBe("restricao-por-roubo-e-furto");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ROUBO_FURTO_PRESET)).toBe(true);
    const rf = cats.find((c) => c.slug === SLUG_ROUBO_FURTO_PRESET)!;
    expect(rf.rotulo.toLowerCase()).toMatch(/roubo/);
    expect(rf.rotulo.toLowerCase()).toMatch(/furto/);

    const p = presetPorId("roubo-furto")!;
    expect(p.rotulo).toBe("Roubo/furto (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_ROUBO_FURTO_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_ROUBO_FURTO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_ROUBO_FURTO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "roubo-furto",
    );
  });

  it("sem restrição usa restricao + slug sem-restricao", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_SEM_RESTRICAO_PRESET).toBe("sem-restricao");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_SEM_RESTRICAO_PRESET)).toBe(true);
    const sr = cats.find((c) => c.slug === SLUG_SEM_RESTRICAO_PRESET)!;
    expect(sr.rotulo.toLowerCase()).toMatch(/sem/);
    expect(sr.rotulo.toLowerCase()).toMatch(/restri/);

    const p = presetPorId("sem-restricao")!;
    expect(p.rotulo).toBe("Sem restrição (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_SEM_RESTRICAO_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_SEM_RESTRICAO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_SEM_RESTRICAO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "sem-restricao",
    );
  });

  it("judicial usa restricao + slug restricao-judical (SENATRAN)", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_JUDICIAL_PRESET).toBe("restricao-judical");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_JUDICIAL_PRESET)).toBe(true);
    const j = cats.find((c) => c.slug === SLUG_JUDICIAL_PRESET)!;
    expect(j.rotulo.toLowerCase()).toMatch(/judicial/);

    const p = presetPorId("judicial")!;
    expect(p.rotulo).toBe("Judicial (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_JUDICIAL_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_JUDICIAL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_JUDICIAL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "judicial",
    );
  });

  it("benefício tributário usa restricao + slug restricao-beneficiario-tributario", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_BENEFICIO_TRIBUTARIO_PRESET).toBe(
      "restricao-beneficiario-tributario",
    );
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_BENEFICIO_TRIBUTARIO_PRESET)).toBe(
      true,
    );
    const bt = cats.find((c) => c.slug === SLUG_BENEFICIO_TRIBUTARIO_PRESET)!;
    expect(bt.rotulo.toLowerCase()).toMatch(/benefici/);
    expect(bt.rotulo.toLowerCase()).toMatch(/tribut/);

    const p = presetPorId("beneficio-tributario")!;
    expect(p.rotulo).toBe("Benefício tributário (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "restricao",
        valor: SLUG_BENEFICIO_TRIBUTARIO_PRESET,
      },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_BENEFICIO_TRIBUTARIO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_BENEFICIO_TRIBUTARIO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "beneficio-tributario",
    );
  });

  it("leasing usa restricao + slug arrendamento", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_ARRENDAMENTO_PRESET).toBe("arrendamento");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ARRENDAMENTO_PRESET)).toBe(true);
    const ar = cats.find((c) => c.slug === SLUG_ARRENDAMENTO_PRESET)!;
    expect(ar.rotulo).toBe("Arrendamento");

    const p = presetPorId("leasing")!;
    expect(p.rotulo).toBe("Leasing (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_ARRENDAMENTO_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_ARRENDAMENTO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_ARRENDAMENTO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "leasing",
    );
  });

  it("administrativa usa restricao + slug restricao-administrativa", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_ADMINISTRATIVA_PRESET).toBe("restricao-administrativa");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ADMINISTRATIVA_PRESET)).toBe(true);
    const adm = cats.find((c) => c.slug === SLUG_ADMINISTRATIVA_PRESET)!;
    expect(adm.rotulo).toBe("Restrição administrativa");

    const p = presetPorId("administrativa")!;
    expect(p.rotulo).toBe("Administrativa (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_ADMINISTRATIVA_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_ADMINISTRATIVA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_ADMINISTRATIVA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "administrativa",
    );
  });

  it("reserva-de-dominio usa restricao + slug reserva-de-dominio", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_RESERVA_DE_DOMINIO_PRESET).toBe("reserva-de-dominio");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_RESERVA_DE_DOMINIO_PRESET)).toBe(
      true,
    );
    const rd = cats.find((c) => c.slug === SLUG_RESERVA_DE_DOMINIO_PRESET)!;
    expect(rd.rotulo).toBe("Reserva de domínio");

    const p = presetPorId("reserva-de-dominio")!;
    expect(p.rotulo).toBe("Reserva de domínio (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_RESERVA_DE_DOMINIO_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_RESERVA_DE_DOMINIO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_RESERVA_DE_DOMINIO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "reserva-de-dominio",
    );
  });

  it("penhor usa restricao + slug penhor", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_PENHOR_PRESET).toBe("penhor");
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_PENHOR_PRESET)).toBe(true);
    const rd = cats.find((c) => c.slug === SLUG_PENHOR_PRESET)!;
    expect(rd.rotulo).toBe("Penhor");

    const p = presetPorId("penhor")!;
    expect(p.rotulo).toBe("Penhor (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_PENHOR_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_PENHOR_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_PENHOR_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "penhor",
    );
  });

  it("baixa-alienacao-judicial usa restricao + slug baixa-alienacao-por-ordem-judicial", () => {
    expect(DIMENSOES_MAPA).toContain("restricao");
    expect(metaDim.mapa).toContain("restricao");
    expect(SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET).toBe(
      "baixa-alienacao-por-ordem-judicial",
    );
    const cats = metaDim.dimensoes.restricao?.categorias ?? [];
    expect(
      cats.some((c) => c.slug === SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET),
    ).toBe(true);
    const baixa = cats.find(
      (c) => c.slug === SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET,
    )!;
    expect(baixa.rotulo).toBe("Baixa de alienação por ordem judicial");

    const p = presetPorId("baixa-alienacao-judicial")!;
    expect(p.rotulo).toBe("Baixa alienação judicial (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "restricao",
        valor: SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET,
      },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("baixa-alienacao-judicial")).toBe(
      ids.indexOf("penhor") + 1,
    );

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=restricao");
    expect(qs).toContain(`valor=${SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "restricao",
      valor: SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "baixa-alienacao-judicial",
    );
  });

  it("brancos usa cor + slug branca", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_BRANCOS_PRESET).toBe("branca");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_BRANCOS_PRESET)).toBe(true);
    const branca = cats.find((c) => c.slug === SLUG_BRANCOS_PRESET)!;
    expect(branca.rotulo).toBe("Branca");

    const p = presetPorId("brancos")!;
    expect(p.rotulo).toBe("Brancos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_BRANCOS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_BRANCOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_BRANCOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "brancos",
    );
  });

  it("pretos usa cor + slug preta", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_PRETOS_PRESET).toBe("preta");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_PRETOS_PRESET)).toBe(true);
    const preta = cats.find((c) => c.slug === SLUG_PRETOS_PRESET)!;
    expect(preta.rotulo).toBe("Preta");

    const p = presetPorId("pretos")!;
    expect(p.rotulo).toBe("Pretos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_PRETOS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_PRETOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_PRETOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "pretos",
    );
  });

  it("prata usa cor + slug prata", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_PRATA_PRESET).toBe("prata");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_PRATA_PRESET)).toBe(true);
    const prata = cats.find((c) => c.slug === SLUG_PRATA_PRESET)!;
    expect(prata.rotulo).toBe("Prata");

    const p = presetPorId("prata")!;
    expect(p.rotulo).toBe("Prata (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_PRATA_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_PRATA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_PRATA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "prata",
    );
  });

  it("vermelhos usa cor + slug vermelha", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_VERMELHOS_PRESET).toBe("vermelha");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_VERMELHOS_PRESET)).toBe(true);
    const vermelha = cats.find((c) => c.slug === SLUG_VERMELHOS_PRESET)!;
    expect(vermelha.rotulo).toBe("Vermelha");

    const p = presetPorId("vermelhos")!;
    expect(p.rotulo).toBe("Vermelhos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_VERMELHOS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_VERMELHOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_VERMELHOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "vermelhos",
    );
  });

  it("cinza usa cor + slug cinza", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_CINZA_PRESET).toBe("cinza");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_CINZA_PRESET)).toBe(true);
    const cinza = cats.find((c) => c.slug === SLUG_CINZA_PRESET)!;
    expect(cinza.rotulo).toBe("Cinza");

    const p = presetPorId("cinza")!;
    expect(p.rotulo).toBe("Cinza (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_CINZA_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_CINZA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_CINZA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "cinza",
    );
  });

  it("azuis usa cor + slug azul", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_AZUIS_PRESET).toBe("azul");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_AZUIS_PRESET)).toBe(true);
    const azul = cats.find((c) => c.slug === SLUG_AZUIS_PRESET)!;
    expect(azul.rotulo).toBe("Azul");

    const p = presetPorId("azuis")!;
    expect(p.rotulo).toBe("Azuis (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_AZUIS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_AZUIS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_AZUIS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "azuis",
    );
  });

  it("verdes usa cor + slug verde", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_VERDES_PRESET).toBe("verde");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_VERDES_PRESET)).toBe(true);
    const verde = cats.find((c) => c.slug === SLUG_VERDES_PRESET)!;
    expect(verde.rotulo).toBe("Verde");

    const p = presetPorId("verdes")!;
    expect(p.rotulo).toBe("Verdes (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_VERDES_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_VERDES_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_VERDES_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "verdes",
    );
  });

  it("amarelos usa cor + slug amarela", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_AMARELOS_PRESET).toBe("amarela");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_AMARELOS_PRESET)).toBe(true);
    const amarela = cats.find((c) => c.slug === SLUG_AMARELOS_PRESET)!;
    expect(amarela.rotulo).toBe("Amarela");

    const p = presetPorId("amarelos")!;
    expect(p.rotulo).toBe("Amarelos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_AMARELOS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_AMARELOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_AMARELOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "amarelos",
    );
  });

  it("marrons usa cor + slug marrom", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_MARRONS_PRESET).toBe("marrom");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_MARRONS_PRESET)).toBe(true);
    const marrom = cats.find((c) => c.slug === SLUG_MARRONS_PRESET)!;
    expect(marrom.rotulo).toBe("Marrom");

    const p = presetPorId("marrons")!;
    expect(p.id).toBe("marrons");
    expect(p.rotulo).toBe("Marrons (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_MARRONS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("marrom");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("marrons")).toBe(ids.indexOf("amarelos") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_MARRONS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_MARRONS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "marrons",
    );
  });

  it("laranjas usa cor + slug laranja", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_LARANJAS_PRESET).toBe("laranja");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_LARANJAS_PRESET)).toBe(true);
    const laranja = cats.find((c) => c.slug === SLUG_LARANJAS_PRESET)!;
    expect(laranja.rotulo).toBe("Laranja");

    const p = presetPorId("laranjas")!;
    expect(p.id).toBe("laranjas");
    expect(p.rotulo).toBe("Laranjas (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_LARANJAS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("laranja");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("laranjas")).toBe(ids.indexOf("marrons") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_LARANJAS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_LARANJAS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "laranjas",
    );
  });

  it("beges usa cor + slug bege", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_BEGES_PRESET).toBe("bege");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_BEGES_PRESET)).toBe(true);
    const bege = cats.find((c) => c.slug === SLUG_BEGES_PRESET)!;
    expect(bege.rotulo).toBe("Bege");

    const p = presetPorId("beges")!;
    expect(p.id).toBe("beges");
    expect(p.rotulo).toBe("Beges (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_BEGES_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("bege");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("beges")).toBe(ids.indexOf("laranjas") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_BEGES_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_BEGES_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "beges",
    );
  });

  it("dourados usa cor + slug dourada", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_DOURADOS_PRESET).toBe("dourada");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_DOURADOS_PRESET)).toBe(true);
    const dourada = cats.find((c) => c.slug === SLUG_DOURADOS_PRESET)!;
    expect(dourada.rotulo).toBe("Dourada");

    const p = presetPorId("dourados")!;
    expect(p.id).toBe("dourados");
    expect(p.rotulo).toBe("Dourados (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_DOURADOS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("dourada");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("dourados")).toBe(ids.indexOf("beges") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_DOURADOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_DOURADOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "dourados",
    );
  });

  it("roxos usa cor + slug roxa", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_ROXOS_PRESET).toBe("roxa");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ROXOS_PRESET)).toBe(true);
    const roxa = cats.find((c) => c.slug === SLUG_ROXOS_PRESET)!;
    expect(roxa.rotulo).toBe("Roxa");

    const p = presetPorId("roxos")!;
    expect(p.id).toBe("roxos");
    expect(p.rotulo).toBe("Roxos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_ROXOS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("roxa");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("roxos")).toBe(ids.indexOf("dourados") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_ROXOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_ROXOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "roxos",
    );
  });

  it("rosas usa cor + slug rosa", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_ROSAS_PRESET).toBe("rosa");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ROSAS_PRESET)).toBe(true);
    const rosa = cats.find((c) => c.slug === SLUG_ROSAS_PRESET)!;
    expect(rosa.rotulo).toBe("Rosa");

    const p = presetPorId("rosas")!;
    expect(p.id).toBe("rosas");
    expect(p.rotulo).toBe("Rosas (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_ROSAS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("rosa");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("rosas")).toBe(ids.indexOf("roxos") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_ROSAS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_ROSAS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "rosas",
    );
  });

  it("grena usa cor + slug grena", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_GRENA_PRESET).toBe("grena");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GRENA_PRESET)).toBe(true);
    const grena = cats.find((c) => c.slug === SLUG_GRENA_PRESET)!;
    expect(grena.rotulo).toBe("Grená");

    const p = presetPorId("grena")!;
    expect(p.id).toBe("grena");
    expect(p.rotulo).toBe("Grená (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_GRENA_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("grena");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("grena")).toBe(ids.indexOf("rosas") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_GRENA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_GRENA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "grena",
    );
  });

  it("fantasia usa cor + slug fantasia", () => {
    expect(DIMENSOES_MAPA).toContain("cor");
    expect(metaDim.mapa).toContain("cor");
    expect(SLUG_FANTASIA_PRESET).toBe("fantasia");
    const cats = metaDim.dimensoes.cor?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_FANTASIA_PRESET)).toBe(true);
    const fantasia = cats.find((c) => c.slug === SLUG_FANTASIA_PRESET)!;
    expect(fantasia.rotulo).toBe("Fantasia");

    const p = presetPorId("fantasia")!;
    expect(p.id).toBe("fantasia");
    expect(p.rotulo).toBe("Fantasia (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_FANTASIA_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("cor");
    expect(p.selecao.dimensao?.valor).toBe("fantasia");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);
    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("fantasia")).toBe(ids.indexOf("grena") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=cor");
    expect(qs).toContain(`valor=${SLUG_FANTASIA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "cor",
      valor: SLUG_FANTASIA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "fantasia",
    );
  });

  it("carga usa especie + slug carga", () => {
    expect(DIMENSOES_MAPA).toContain("especie");
    expect(metaDim.mapa).toContain("especie");
    expect(SLUG_CARGA_PRESET).toBe("carga");
    const cats = metaDim.dimensoes.especie?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_CARGA_PRESET)).toBe(true);
    const carga = cats.find((c) => c.slug === SLUG_CARGA_PRESET)!;
    expect(carga.rotulo).toBe("Carga");

    const p = presetPorId("carga")!;
    expect(p.rotulo).toBe("Carga (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_CARGA_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=especie");
    expect(qs).toContain(`valor=${SLUG_CARGA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "especie",
      valor: SLUG_CARGA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "carga",
    );
  });

  it("mistos usa especie + slug misto", () => {
    expect(DIMENSOES_MAPA).toContain("especie");
    expect(metaDim.mapa).toContain("especie");
    expect(SLUG_MISTOS_PRESET).toBe("misto");
    const cats = metaDim.dimensoes.especie?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_MISTOS_PRESET)).toBe(true);
    const misto = cats.find((c) => c.slug === SLUG_MISTOS_PRESET)!;
    expect(misto.rotulo).toBe("Misto");

    const p = presetPorId("mistos")!;
    expect(p.rotulo).toBe("Mistos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_MISTOS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=especie");
    expect(qs).toContain(`valor=${SLUG_MISTOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "especie",
      valor: SLUG_MISTOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "mistos",
    );
  });

  it("tracao usa especie + slug tracao", () => {
    expect(DIMENSOES_MAPA).toContain("especie");
    expect(metaDim.mapa).toContain("especie");
    expect(SLUG_TRACAO_PRESET).toBe("tracao");
    const cats = metaDim.dimensoes.especie?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_TRACAO_PRESET)).toBe(true);
    const tracao = cats.find((c) => c.slug === SLUG_TRACAO_PRESET)!;
    expect(tracao.rotulo).toBe("Tração");

    const p = presetPorId("tracao")!;
    expect(p.rotulo).toBe("Tração (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_TRACAO_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=especie");
    expect(qs).toContain(`valor=${SLUG_TRACAO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "especie",
      valor: SLUG_TRACAO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "tracao",
    );
  });

  it("especiais usa especie + slug especial", () => {
    expect(DIMENSOES_MAPA).toContain("especie");
    expect(metaDim.mapa).toContain("especie");
    expect(SLUG_ESPECIAIS_PRESET).toBe("especial");
    const cats = metaDim.dimensoes.especie?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ESPECIAIS_PRESET)).toBe(true);
    const especial = cats.find((c) => c.slug === SLUG_ESPECIAIS_PRESET)!;
    expect(especial.rotulo).toBe("Especial");

    const p = presetPorId("especiais")!;
    expect(p.rotulo).toBe("Especiais (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_ESPECIAIS_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=especie");
    expect(qs).toContain(`valor=${SLUG_ESPECIAIS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "especie",
      valor: SLUG_ESPECIAIS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "especiais",
    );
  });

  it("corrida usa especie + slug corrida", () => {
    expect(DIMENSOES_MAPA).toContain("especie");
    expect(metaDim.mapa).toContain("especie");
    expect(SLUG_CORRIDA_PRESET).toBe("corrida");
    const cats = metaDim.dimensoes.especie?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_CORRIDA_PRESET)).toBe(true);
    const corrida = cats.find((c) => c.slug === SLUG_CORRIDA_PRESET)!;
    expect(corrida.rotulo).toBe("Corrida");

    const p = presetPorId("corrida")!;
    expect(p.rotulo).toBe("Corrida (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_CORRIDA_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=especie");
    expect(qs).toContain(`valor=${SLUG_CORRIDA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "especie",
      valor: SLUG_CORRIDA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "corrida",
    );
  });

  it("passageiros usa especie + slug passageiro", () => {
    expect(DIMENSOES_MAPA).toContain("especie");
    expect(metaDim.mapa).toContain("especie");
    expect(SLUG_PASSAGEIRO_PRESET).toBe("passageiro");
    const cats = metaDim.dimensoes.especie?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_PASSAGEIRO_PRESET)).toBe(true);
    const passageiro = cats.find((c) => c.slug === SLUG_PASSAGEIRO_PRESET)!;
    expect(passageiro.rotulo).toBe("Passageiro");

    const p = presetPorId("passageiros")!;
    expect(p.rotulo).toBe("Passageiros (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_PASSAGEIRO_PRESET },
    });
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("passageiros")).toBe(ids.indexOf("corrida") + 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=especie");
    expect(qs).toContain(`valor=${SLUG_PASSAGEIRO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "especie",
      valor: SLUG_PASSAGEIRO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "passageiros",
    );
  });

  it("eixos-5-ou-mais usa eixos + slug 5-ou-mais", () => {
    expect(DIMENSOES_MAPA).toContain("eixos");
    expect(metaDim.mapa).toContain("eixos");
    expect(SLUG_5_OU_MAIS_EIXOS_PRESET).toBe("5-ou-mais");
    const cats = metaDim.dimensoes.eixos?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_5_OU_MAIS_EIXOS_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_5_OU_MAIS_EIXOS_PRESET)!;
    expect(cat.rotulo).toBe("5 ou mais eixos");

    const p = presetPorId("eixos-5-ou-mais")!;
    expect(p.id).toBe("eixos-5-ou-mais");
    expect(p.rotulo).toBe("5+ eixos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_5_OU_MAIS_EIXOS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("eixos");
    expect(p.selecao.dimensao?.valor).toBe("5-ou-mais");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("eixos-5-ou-mais")).toBe(ids.indexOf("passageiros") + 1);
    expect(ids.indexOf("eixos-5-ou-mais")).toBe(ids.length - 25);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=eixos");
    expect(qs).toContain(`valor=${SLUG_5_OU_MAIS_EIXOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "eixos",
      valor: SLUG_5_OU_MAIS_EIXOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "eixos-5-ou-mais",
    );
  });

  it("eixos-4 usa eixos + slug 4", () => {
    expect(DIMENSOES_MAPA).toContain("eixos");
    expect(metaDim.mapa).toContain("eixos");
    expect(SLUG_4_EIXOS_PRESET).toBe("4");
    const cats = metaDim.dimensoes.eixos?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_4_EIXOS_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_4_EIXOS_PRESET)!;
    expect(cat.rotulo).toBe("4 eixos");

    const p = presetPorId("eixos-4")!;
    expect(p.id).toBe("eixos-4");
    expect(p.rotulo).toBe("4 eixos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_4_EIXOS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("eixos");
    expect(p.selecao.dimensao?.valor).toBe("4");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("eixos-4")).toBe(ids.indexOf("eixos-5-ou-mais") + 1);
    expect(ids.indexOf("eixos-4")).toBe(ids.length - 24);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=eixos");
    expect(qs).toContain(`valor=${SLUG_4_EIXOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "eixos",
      valor: SLUG_4_EIXOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "eixos-4",
    );
  });

  it("eixos-3 usa eixos + slug 3", () => {
    expect(DIMENSOES_MAPA).toContain("eixos");
    expect(metaDim.mapa).toContain("eixos");
    expect(SLUG_3_EIXOS_PRESET).toBe("3");
    const cats = metaDim.dimensoes.eixos?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_3_EIXOS_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_3_EIXOS_PRESET)!;
    expect(cat.rotulo).toBe("3 eixos");

    const p = presetPorId("eixos-3")!;
    expect(p.id).toBe("eixos-3");
    expect(p.rotulo).toBe("3 eixos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_3_EIXOS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("eixos");
    expect(p.selecao.dimensao?.valor).toBe("3");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("eixos-3")).toBe(ids.indexOf("eixos-4") + 1);
    expect(ids.indexOf("eixos-3")).toBe(ids.length - 23);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=eixos");
    expect(qs).toContain(`valor=${SLUG_3_EIXOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "eixos",
      valor: SLUG_3_EIXOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "eixos-3",
    );
  });

  it("eixos-2 usa eixos + slug 2", () => {
    expect(DIMENSOES_MAPA).toContain("eixos");
    expect(metaDim.mapa).toContain("eixos");
    expect(SLUG_2_EIXOS_PRESET).toBe("2");
    const cats = metaDim.dimensoes.eixos?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_2_EIXOS_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_2_EIXOS_PRESET)!;
    expect(cat.rotulo).toBe("2 eixos");

    const p = presetPorId("eixos-2")!;
    expect(p.id).toBe("eixos-2");
    expect(p.rotulo).toBe("2 eixos (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_2_EIXOS_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("eixos");
    expect(p.selecao.dimensao?.valor).toBe("2");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("eixos-2")).toBe(ids.indexOf("eixos-3") + 1);
    expect(ids.indexOf("eixos-2")).toBe(ids.length - 22);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=eixos");
    expect(qs).toContain(`valor=${SLUG_2_EIXOS_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "eixos",
      valor: SLUG_2_EIXOS_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "eixos-2",
    );
  });

  it("eixos-1 usa eixos + slug 1", () => {
    expect(DIMENSOES_MAPA).toContain("eixos");
    expect(metaDim.mapa).toContain("eixos");
    expect(SLUG_1_EIXO_PRESET).toBe("1");
    const cats = metaDim.dimensoes.eixos?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_1_EIXO_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_1_EIXO_PRESET)!;
    expect(cat.rotulo).toBe("1 eixo");

    const p = presetPorId("eixos-1")!;
    expect(p.id).toBe("eixos-1");
    expect(p.rotulo).toBe("1 eixo (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_1_EIXO_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("eixos");
    expect(p.selecao.dimensao?.valor).toBe("1");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("eixos-1")).toBe(ids.indexOf("eixos-2") + 1);
    expect(ids.indexOf("eixos-1")).toBe(ids.length - 21);

    // Todas as faixas nomeadas de eixos (exceto "nao-informado") têm preset.
    const comPreset = new Set(
      PRESETS_MAPA.filter((x) => x.selecao.dimensao?.dim === "eixos").map(
        (x) => x.selecao.dimensao?.valor,
      ),
    );
    expect(
      cats
        .filter((c) => c.slug !== "nao-informado")
        .map((c) => c.slug)
        .sort(),
    ).toEqual([...comPreset].sort());

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=eixos");
    expect(qs).toContain(`valor=${SLUG_1_EIXO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "eixos",
      valor: SLUG_1_EIXO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "eixos-1",
    );
  });

  it("gasolina-eletrico usa combustivel + slug gasolina-eletrico", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GASOLINA_ELETRICO_PRESET).toBe("gasolina-eletrico");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GASOLINA_ELETRICO_PRESET)).toBe(
      true,
    );
    const cat = cats.find((c) => c.slug === SLUG_GASOLINA_ELETRICO_PRESET)!;
    expect(cat.rotulo).toBe("Gasolina / Elétrico (híbrido)");

    const p = presetPorId("gasolina-eletrico")!;
    expect(p.id).toBe("gasolina-eletrico");
    expect(p.rotulo).toBe("Híbrido gasolina/elétrico (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_GASOLINA_ELETRICO_PRESET },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gasolina-eletrico");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gasolina-eletrico")).toBe(ids.indexOf("eixos-1") + 1);
    expect(ids.indexOf("gasolina-eletrico")).toBe(ids.length - 20);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GASOLINA_ELETRICO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GASOLINA_ELETRICO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gasolina-eletrico",
    );
  });

  it("gasolina-alcool-eletrico usa combustivel + slug gasolina-alcool-eletrico", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET).toBe(
      "gasolina-alcool-eletrico",
    );
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(
      cats.some((c) => c.slug === SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET),
    ).toBe(true);
    const cat = cats.find(
      (c) => c.slug === SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET,
    )!;
    expect(cat.rotulo).toBe("Gasolina / Álcool / Elétrico (híbrido flex)");

    const p = presetPorId("gasolina-alcool-eletrico")!;
    expect(p.id).toBe("gasolina-alcool-eletrico");
    expect(p.rotulo).toBe("Híbrido flex (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gasolina-alcool-eletrico");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gasolina-alcool-eletrico")).toBe(
      ids.indexOf("gasolina-eletrico") + 1,
    );
    expect(ids.indexOf("gasolina-alcool-eletrico")).toBe(ids.length - 19);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gasolina-alcool-eletrico",
    );
  });

  it("hibrido-plug-in usa combustivel + slug hibrido-plug-in", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_HIBRIDO_PLUG_IN_PRESET).toBe("hibrido-plug-in");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_HIBRIDO_PLUG_IN_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_HIBRIDO_PLUG_IN_PRESET)!;
    expect(cat.rotulo).toBe("Híbrido plug-in");

    const p = presetPorId("hibrido-plug-in")!;
    expect(p.id).toBe("hibrido-plug-in");
    expect(p.rotulo).toBe("Híbrido plug-in (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_HIBRIDO_PLUG_IN_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("hibrido-plug-in");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("hibrido-plug-in")).toBe(
      ids.indexOf("gasolina-alcool-eletrico") + 1,
    );
    expect(ids.indexOf("hibrido-plug-in")).toBe(ids.length - 18);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_HIBRIDO_PLUG_IN_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_HIBRIDO_PLUG_IN_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "hibrido-plug-in",
    );
  });

  it("gasolina-alcool-gas-natural usa combustivel + slug gasolina-alcool-gas-natural", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_FLEX_GNV_PRESET).toBe("gasolina-alcool-gas-natural");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_FLEX_GNV_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_FLEX_GNV_PRESET)!;
    expect(cat.rotulo).toBe("Gasolina / Álcool / Gás natural (flex + GNV)");

    const p = presetPorId("gasolina-alcool-gas-natural")!;
    expect(p.id).toBe("gasolina-alcool-gas-natural");
    expect(p.rotulo).toBe("Flex + GNV (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_FLEX_GNV_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gasolina-alcool-gas-natural");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gasolina-alcool-gas-natural")).toBe(
      ids.indexOf("hibrido-plug-in") + 1,
    );
    expect(ids.indexOf("gasolina-alcool-gas-natural")).toBe(ids.length - 17);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_FLEX_GNV_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_FLEX_GNV_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gasolina-alcool-gas-natural",
    );
  });

  it("gasolina-gas-natural-veicular usa combustivel + slug gasolina-gas-natural-veicular", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GASOLINA_GNV_PRESET).toBe("gasolina-gas-natural-veicular");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GASOLINA_GNV_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_GASOLINA_GNV_PRESET)!;
    expect(cat.rotulo).toBe("Gasolina / Gás natural veicular (GNV)");

    const p = presetPorId("gasolina-gas-natural-veicular")!;
    expect(p.id).toBe("gasolina-gas-natural-veicular");
    expect(p.rotulo).toBe("Gasolina + GNV (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOLINA_GNV_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gasolina-gas-natural-veicular");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gasolina-gas-natural-veicular")).toBe(
      ids.indexOf("gasolina-alcool-gas-natural") + 1,
    );
    expect(ids.indexOf("gasolina-gas-natural-veicular")).toBe(ids.length - 16);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GASOLINA_GNV_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GASOLINA_GNV_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gasolina-gas-natural-veicular",
    );
  });

  it("hibrido usa combustivel + slug hibrido", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_HIBRIDO_PRESET).toBe("hibrido");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_HIBRIDO_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_HIBRIDO_PRESET)!;
    expect(cat.rotulo).toBe("Híbrido");

    const p = presetPorId("hibrido")!;
    expect(p.id).toBe("hibrido");
    expect(p.rotulo).toBe("Híbrido (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_HIBRIDO_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("hibrido");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("hibrido")).toBe(
      ids.indexOf("gasolina-gas-natural-veicular") + 1,
    );
    expect(ids.indexOf("hibrido")).toBe(ids.length - 15);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_HIBRIDO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_HIBRIDO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "hibrido",
    );
  });

  it("diesel-eletrico usa combustivel + slug diesel-eletrico", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_DIESEL_ELETRICO_PRESET).toBe("diesel-eletrico");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_DIESEL_ELETRICO_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_DIESEL_ELETRICO_PRESET)!;
    expect(cat.rotulo).toBe("Diesel / Elétrico (híbrido)");

    const p = presetPorId("diesel-eletrico")!;
    expect(p.id).toBe("diesel-eletrico");
    expect(p.rotulo).toBe("Híbrido diesel/elétrico (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_DIESEL_ELETRICO_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("diesel-eletrico");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("diesel-eletrico")).toBe(ids.indexOf("hibrido") + 1);
    expect(ids.indexOf("diesel-eletrico")).toBe(ids.length - 14);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_DIESEL_ELETRICO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_DIESEL_ELETRICO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "diesel-eletrico",
    );
  });

  it("alcool-gnv usa combustivel + slug alcool-gas-natural-veicular", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_ALCOOL_GNV_PRESET).toBe("alcool-gas-natural-veicular");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ALCOOL_GNV_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_ALCOOL_GNV_PRESET)!;
    expect(cat.rotulo).toBe("Álcool / Gás natural veicular (GNV)");

    const p = presetPorId("alcool-gnv")!;
    expect(p.id).toBe("alcool-gnv");
    expect(p.rotulo).toBe("Álcool + GNV (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ALCOOL_GNV_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("alcool-gas-natural-veicular");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("alcool-gnv")).toBe(ids.indexOf("diesel-eletrico") + 1);
    expect(ids.indexOf("alcool-gnv")).toBe(ids.length - 13);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_ALCOOL_GNV_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_ALCOOL_GNV_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "alcool-gnv",
    );
  });

  it("eletrico-fonte-externa usa combustivel + slug eletrico-fonte-externa", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_ELETRICO_FONTE_EXTERNA_PRESET).toBe("eletrico-fonte-externa");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(
      cats.some((c) => c.slug === SLUG_ELETRICO_FONTE_EXTERNA_PRESET),
    ).toBe(true);
    const cat = cats.find(
      (c) => c.slug === SLUG_ELETRICO_FONTE_EXTERNA_PRESET,
    )!;
    expect(cat.rotulo).toBe("Elétrico (fonte externa)");

    const p = presetPorId("eletrico-fonte-externa")!;
    expect(p.id).toBe("eletrico-fonte-externa");
    expect(p.rotulo).toBe("Elétrico fonte externa (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ELETRICO_FONTE_EXTERNA_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("eletrico-fonte-externa");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("eletrico-fonte-externa")).toBe(
      ids.indexOf("alcool-gnv") + 1,
    );
    expect(ids.indexOf("eletrico-fonte-externa")).toBe(ids.length - 12);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_ELETRICO_FONTE_EXTERNA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_ELETRICO_FONTE_EXTERNA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "eletrico-fonte-externa",
    );
  });

  it("eletrico-fonte-interna usa combustivel + slug eletrico-fonte-interna", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_ELETRICO_FONTE_INTERNA_PRESET).toBe("eletrico-fonte-interna");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(
      cats.some((c) => c.slug === SLUG_ELETRICO_FONTE_INTERNA_PRESET),
    ).toBe(true);
    const cat = cats.find(
      (c) => c.slug === SLUG_ELETRICO_FONTE_INTERNA_PRESET,
    )!;
    expect(cat.rotulo).toBe("Elétrico (fonte interna)");

    const p = presetPorId("eletrico-fonte-interna")!;
    expect(p.id).toBe("eletrico-fonte-interna");
    expect(p.rotulo).toBe("Elétrico fonte interna (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ELETRICO_FONTE_INTERNA_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("eletrico-fonte-interna");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("eletrico-fonte-interna")).toBe(
      ids.indexOf("eletrico-fonte-externa") + 1,
    );
    expect(ids.indexOf("eletrico-fonte-interna")).toBe(ids.length - 11);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_ELETRICO_FONTE_INTERNA_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_ELETRICO_FONTE_INTERNA_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "eletrico-fonte-interna",
    );
  });

  it("gasolina-gas-natural usa combustivel + slug gasol-gas-natural-combustivel", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GASOLINA_GAS_NATURAL_PRESET).toBe(
      "gasol-gas-natural-combustivel",
    );
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GASOLINA_GAS_NATURAL_PRESET)).toBe(
      true,
    );
    const cat = cats.find((c) => c.slug === SLUG_GASOLINA_GAS_NATURAL_PRESET)!;
    expect(cat.rotulo).toBe("Gasolina / Gás natural");

    const p = presetPorId("gasolina-gas-natural")!;
    expect(p.id).toBe("gasolina-gas-natural");
    expect(p.rotulo).toBe("Gasolina / gás natural (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOLINA_GAS_NATURAL_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gasol-gas-natural-combustivel");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gasolina-gas-natural")).toBe(
      ids.indexOf("eletrico-fonte-interna") + 1,
    );
    expect(ids.indexOf("gasolina-gas-natural")).toBe(ids.length - 10);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GASOLINA_GAS_NATURAL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GASOLINA_GAS_NATURAL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gasolina-gas-natural",
    );
  });

  it("gas-metano usa combustivel + slug gas-metano", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GAS_METANO_PRESET).toBe("gas-metano");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GAS_METANO_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_GAS_METANO_PRESET)!;
    expect(cat.rotulo).toBe("Gás metano");

    const p = presetPorId("gas-metano")!;
    expect(p.id).toBe("gas-metano");
    expect(p.rotulo).toBe("Gás metano (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GAS_METANO_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gas-metano");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gas-metano")).toBe(
      ids.indexOf("gasolina-gas-natural") + 1,
    );
    expect(ids.indexOf("gas-metano")).toBe(ids.length - 9);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GAS_METANO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GAS_METANO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gas-metano",
    );
  });

  it("alcool-gas-natural usa combustivel + slug alcool-gas-natural-combustivel", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_ALCOOL_GAS_NATURAL_PRESET).toBe(
      "alcool-gas-natural-combustivel",
    );
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ALCOOL_GAS_NATURAL_PRESET)).toBe(
      true,
    );
    const cat = cats.find((c) => c.slug === SLUG_ALCOOL_GAS_NATURAL_PRESET)!;
    expect(cat.rotulo).toBe("Álcool / Gás natural");
    // Distinta de "Álcool / Gás natural veicular (GNV)" (alcool-gas-natural-veicular).
    expect(
      cats.find((c) => c.slug === "alcool-gas-natural-veicular")?.rotulo,
    ).toBe("Álcool / Gás natural veicular (GNV)");

    const p = presetPorId("alcool-gas-natural")!;
    expect(p.id).toBe("alcool-gas-natural");
    expect(p.rotulo).toBe("Álcool / gás natural (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ALCOOL_GAS_NATURAL_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("alcool-gas-natural-combustivel");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("alcool-gas-natural")).toBe(
      ids.indexOf("gas-metano") + 1,
    );
    expect(ids.indexOf("alcool-gas-natural")).toBe(ids.length - 8);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_ALCOOL_GAS_NATURAL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_ALCOOL_GAS_NATURAL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "alcool-gas-natural",
    );
  });

  it("diesel-gnv usa combustivel + slug diesel-gas-natural-veicular", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_DIESEL_GNV_PRESET).toBe("diesel-gas-natural-veicular");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_DIESEL_GNV_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_DIESEL_GNV_PRESET)!;
    expect(cat.rotulo).toBe("Diesel / Gás natural veicular (GNV)");
    // Distinta de "Diesel / Gás natural" (diesel-gas-natural-combustivel).
    expect(
      cats.find((c) => c.slug === "diesel-gas-natural-combustivel")?.rotulo,
    ).toBe("Diesel / Gás natural");

    const p = presetPorId("diesel-gnv")!;
    expect(p.id).toBe("diesel-gnv");
    expect(p.rotulo).toBe("Diesel + GNV (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_DIESEL_GNV_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("diesel-gas-natural-veicular");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("diesel-gnv")).toBe(
      ids.indexOf("alcool-gas-natural") + 1,
    );
    expect(ids.indexOf("diesel-gnv")).toBe(ids.length - 7);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_DIESEL_GNV_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_DIESEL_GNV_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "diesel-gnv",
    );
  });

  it("gasogenio usa combustivel + slug gasogenio", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GASOGENIO_PRESET).toBe("gasogenio");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GASOGENIO_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_GASOGENIO_PRESET)!;
    expect(cat.rotulo).toBe("Gasogênio");
    // Distinta de "Diesel / Gás natural veicular (GNV)".
    expect(
      cats.find((c) => c.slug === "diesel-gas-natural-veicular")?.rotulo,
    ).toBe("Diesel / Gás natural veicular (GNV)");

    const p = presetPorId("gasogenio")!;
    expect(p.id).toBe("gasogenio");
    expect(p.rotulo).toBe("Gasogênio (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOGENIO_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gasogenio");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gasogenio")).toBe(ids.indexOf("diesel-gnv") + 1);
    expect(ids.indexOf("gasogenio")).toBe(ids.length - 6);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GASOGENIO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GASOGENIO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "gasogenio",
    );
  });

  it("gnl usa combustivel + slug gas-natural-liquefeito", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_GNL_PRESET).toBe("gas-natural-liquefeito");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_GNL_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_GNL_PRESET)!;
    expect(cat.rotulo).toBe("Gás natural liquefeito (GNL)");
    // Distinta de "Gasogênio".
    expect(cats.find((c) => c.slug === "gasogenio")?.rotulo).toBe("Gasogênio");

    const p = presetPorId("gnl")!;
    expect(p.id).toBe("gnl");
    expect(p.rotulo).toBe("GNL (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GNL_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("gas-natural-liquefeito");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("gnl")).toBe(ids.indexOf("gasogenio") + 1);
    expect(ids.indexOf("gnl")).toBe(ids.length - 5);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_GNL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_GNL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe("gnl");
  });

  it("diesel-gas-natural usa combustivel + slug diesel-gas-natural-combustivel", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_DIESEL_GAS_NATURAL_PRESET).toBe(
      "diesel-gas-natural-combustivel",
    );
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_DIESEL_GAS_NATURAL_PRESET)).toBe(
      true,
    );
    const cat = cats.find((c) => c.slug === SLUG_DIESEL_GAS_NATURAL_PRESET)!;
    expect(cat.rotulo).toBe("Diesel / Gás natural");
    // Distinta de "Gás natural liquefeito (GNL)".
    expect(cats.find((c) => c.slug === "gas-natural-liquefeito")?.rotulo).toBe(
      "Gás natural liquefeito (GNL)",
    );
    // Distinta de "Diesel / Gás natural veicular (GNV)" (diesel-gas-natural-veicular).
    expect(
      cats.find((c) => c.slug === "diesel-gas-natural-veicular")?.rotulo,
    ).toBe("Diesel / Gás natural veicular (GNV)");

    const p = presetPorId("diesel-gas-natural")!;
    expect(p.id).toBe("diesel-gas-natural");
    expect(p.rotulo).toBe("Diesel / gás natural (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_DIESEL_GAS_NATURAL_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("diesel-gas-natural-combustivel");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("diesel-gas-natural")).toBe(ids.indexOf("gnl") + 1);
    expect(ids.indexOf("diesel-gas-natural")).toBe(ids.length - 4);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_DIESEL_GAS_NATURAL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_DIESEL_GAS_NATURAL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "diesel-gas-natural",
    );
  });

  it("celula-combustivel usa combustivel + slug celula-combustivel", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_CELULA_COMBUSTIVEL_PRESET).toBe("celula-combustivel");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_CELULA_COMBUSTIVEL_PRESET)).toBe(
      true,
    );
    const cat = cats.find((c) => c.slug === SLUG_CELULA_COMBUSTIVEL_PRESET)!;
    expect(cat.rotulo).toBe("Célula de combustível");
    // Distinta de "Diesel / Gás natural" (diesel-gas-natural-combustivel).
    expect(
      cats.find((c) => c.slug === "diesel-gas-natural-combustivel")?.rotulo,
    ).toBe("Diesel / Gás natural");
    // Distinta de "Etanol / Elétrico (híbrido)".
    expect(cats.find((c) => c.slug === "etanol-eletrico")?.rotulo).toBe(
      "Etanol / Elétrico (híbrido)",
    );

    const p = presetPorId("celula-combustivel")!;
    expect(p.id).toBe("celula-combustivel");
    expect(p.rotulo).toBe("Célula de combustível (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_CELULA_COMBUSTIVEL_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("celula-combustivel");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("celula-combustivel")).toBe(
      ids.indexOf("diesel-gas-natural") + 1,
    );
    expect(ids.indexOf("celula-combustivel")).toBe(ids.length - 3);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_CELULA_COMBUSTIVEL_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_CELULA_COMBUSTIVEL_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "celula-combustivel",
    );
  });

  it("etanol-eletrico usa combustivel + slug etanol-eletrico", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_ETANOL_ELETRICO_PRESET).toBe("etanol-eletrico");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_ETANOL_ELETRICO_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_ETANOL_ELETRICO_PRESET)!;
    expect(cat.rotulo).toBe("Etanol / Elétrico (híbrido)");
    // Distinta de "Célula de combustível" (celula-combustivel).
    expect(cats.find((c) => c.slug === "celula-combustivel")?.rotulo).toBe(
      "Célula de combustível",
    );
    // Distinta de "Álcool" (alcool), usada pelo preset "etanol".
    expect(cats.find((c) => c.slug === SLUG_ETANOL_PRESET)?.slug).toBe(
      "alcool",
    );

    const p = presetPorId("etanol-eletrico")!;
    expect(p.id).toBe("etanol-eletrico");
    expect(p.rotulo).toBe("Etanol / elétrico (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ETANOL_ELETRICO_PRESET,
      },
    });

    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("etanol-eletrico");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("etanol-eletrico")).toBe(
      ids.indexOf("celula-combustivel") + 1,
    );
    expect(ids.indexOf("etanol-eletrico")).toBe(ids.length - 2);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_ETANOL_ELETRICO_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_ETANOL_ELETRICO_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "etanol-eletrico",
    );
  });

  it("hibrido-gnv usa combustivel + slug hibrido-gas-natural-veicular", () => {
    expect(DIMENSOES_MAPA).toContain("combustivel");
    expect(metaDim.mapa).toContain("combustivel");
    expect(SLUG_HIBRIDO_GNV_PRESET).toBe("hibrido-gas-natural-veicular");
    const cats = metaDim.dimensoes.combustivel?.categorias ?? [];
    expect(cats.some((c) => c.slug === SLUG_HIBRIDO_GNV_PRESET)).toBe(true);
    const cat = cats.find((c) => c.slug === SLUG_HIBRIDO_GNV_PRESET)!;
    expect(cat.rotulo).toBe("Híbrido / Gás natural veicular (GNV)");
    // Distinta de "Híbrido" (hibrido).
    expect(cats.find((c) => c.slug === SLUG_HIBRIDO_PRESET)?.rotulo).toBe(
      "Híbrido",
    );
    // Distinta de "Etanol / Elétrico (híbrido)" (etanol-eletrico).
    expect(cats.find((c) => c.slug === SLUG_ETANOL_ELETRICO_PRESET)?.slug).toBe(
      "etanol-eletrico",
    );

    const p = presetPorId("hibrido-gnv")!;
    expect(p.id).toBe("hibrido-gnv");
    expect(p.rotulo).toBe("Híbrido + GNV (%)");
    expect(p.selecao).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_HIBRIDO_GNV_PRESET,
      },
    });
    expect(p.selecao.dimensao?.dim).toBe("combustivel");
    expect(p.selecao.dimensao?.valor).toBe("hibrido-gas-natural-veicular");
    expect(p.selecao.metrica).toBe("pct");
    expect(p.periodo).toEqual(PERIODO_ATUAL);

    const ids = PRESETS_MAPA.map((x) => x.id);
    expect(ids.indexOf("hibrido-gnv")).toBe(ids.indexOf("etanol-eletrico") + 1);
    expect(ids.indexOf("hibrido-gnv")).toBe(ids.length - 1);

    const qs = escreverSelecao(p.selecao);
    expect(qs).toContain("dim=combustivel");
    expect(qs).toContain(`valor=${SLUG_HIBRIDO_GNV_PRESET}`);
    expect(qs).toContain("metrica=pct");
    const lida = lerSelecao(qs, metaFrota.tipos);
    expect(lida.dimensao).toEqual({
      dim: "combustivel",
      valor: SLUG_HIBRIDO_GNV_PRESET,
    });
    expect(lida.metrica).toBe("pct");
    expect(presetAtivo({ selecao: lida, periodo: PERIODO_ATUAL })).toBe(
      "hibrido-gnv",
    );
  });
});

describe("presetAtivo", () => {
  it("reconhece cada preset", () => {
    for (const p of PRESETS_MAPA) {
      expect(
        presetAtivo({ selecao: p.selecao, periodo: p.periodo }),
        p.id,
      ).toBe(p.id);
    }
  });

  it("trata dimensao/veiculo ausentes como null", () => {
    const parcial: Selecao = {
      tipo: "TOTAL",
      metrica: "total",
      veiculo: null,
    };
    expect(presetAtivo({ selecao: parcial, periodo: PERIODO_ATUAL })).toBe(
      "frota-total",
    );
  });

  it("reconhece caminhoes-pct e onibus-pct sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "CAMINHAO",
          metrica: "pct",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("caminhoes-pct");
    expect(
      presetAtivo({
        selecao: {
          tipo: "ONIBUS",
          metrica: "pct",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("onibus-pct");
    expect(presetPorId("caminhoes-pct")?.id).toBe("caminhoes-pct");
    expect(presetPorId("onibus-pct")?.id).toBe("onibus-pct");
    expect(presetPorId("caminhoes-pct")).not.toBe(presetPorId("onibus-pct"));
  });

  it("reconhece diesel e alta-potencia sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_DIESEL_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(presetPorId("diesel")?.id).toBe("diesel");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("diesel")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("diesel")).not.toBe(presetPorId("eletricos"));
  });

  it("reconhece flex e financiados sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_FLEX_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("flex");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "restricao", valor: SLUG_FINANCIADOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("financiados");
    expect(presetPorId("flex")?.id).toBe("flex");
    expect(presetPorId("financiados")?.id).toBe("financiados");
    expect(presetPorId("flex")).not.toBe(presetPorId("financiados"));
    expect(presetPorId("flex")).not.toBe(presetPorId("diesel"));
    expect(presetPorId("flex")).not.toBe(presetPorId("eletricos"));
  });

  it("reconhece gasolina e etanol sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_GASOLINA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_ETANOL_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol");
    expect(presetPorId("gasolina")?.id).toBe("gasolina");
    expect(presetPorId("etanol")?.id).toBe("etanol");
    expect(presetPorId("gasolina")).not.toBe(presetPorId("etanol"));
    expect(presetPorId("gasolina")).not.toBe(presetPorId("flex"));
    expect(presetPorId("gasolina")).not.toBe(presetPorId("diesel"));
    expect(presetPorId("etanol")).not.toBe(presetPorId("flex"));
    expect(presetPorId("etanol")).not.toBe(presetPorId("eletricos"));
  });

  it("reconhece colecao e roubo-furto sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: SLUG_COLECAO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("colecao");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "restricao", valor: SLUG_ROUBO_FURTO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("roubo-furto");
    expect(presetPorId("colecao")?.id).toBe("colecao");
    expect(presetPorId("roubo-furto")?.id).toBe("roubo-furto");
    expect(presetPorId("colecao")).not.toBe(presetPorId("roubo-furto"));
    expect(presetPorId("roubo-furto")).not.toBe(presetPorId("financiados"));
    expect(presetPorId("colecao")).not.toBe(presetPorId("alta-potencia"));
  });

  it("reconhece sem-restricao e judicial sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "restricao", valor: SLUG_SEM_RESTRICAO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("sem-restricao");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "restricao", valor: SLUG_JUDICIAL_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("judicial");
    expect(presetPorId("sem-restricao")?.id).toBe("sem-restricao");
    expect(presetPorId("judicial")?.id).toBe("judicial");
    expect(presetPorId("sem-restricao")).not.toBe(presetPorId("judicial"));
    expect(presetPorId("sem-restricao")).not.toBe(presetPorId("financiados"));
    expect(presetPorId("judicial")).not.toBe(presetPorId("roubo-furto"));
    expect(presetPorId("judicial")).not.toBe(presetPorId("financiados"));
  });

  it("reconhece beneficio-tributario sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "restricao",
            valor: SLUG_BENEFICIO_TRIBUTARIO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("beneficio-tributario");
    expect(presetPorId("beneficio-tributario")?.id).toBe(
      "beneficio-tributario",
    );
    expect(presetPorId("beneficio-tributario")).not.toBe(
      presetPorId("judicial"),
    );
    expect(presetPorId("beneficio-tributario")).not.toBe(
      presetPorId("financiados"),
    );
    expect(presetPorId("beneficio-tributario")).not.toBe(
      presetPorId("roubo-furto"),
    );
    expect(presetPorId("beneficio-tributario")).not.toBe(
      presetPorId("sem-restricao"),
    );
  });

  it("reconhece leasing sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "restricao", valor: SLUG_ARRENDAMENTO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("leasing");
    expect(presetPorId("leasing")?.id).toBe("leasing");
    expect(presetPorId("leasing")).not.toBe(presetPorId("financiados"));
    expect(presetPorId("leasing")).not.toBe(presetPorId("judicial"));
    expect(presetPorId("leasing")).not.toBe(presetPorId("roubo-furto"));
    expect(presetPorId("leasing")).not.toBe(presetPorId("sem-restricao"));
    expect(presetPorId("leasing")).not.toBe(
      presetPorId("beneficio-tributario"),
    );
  });

  it("reconhece administrativa sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "restricao", valor: SLUG_ADMINISTRATIVA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("administrativa");
    expect(presetPorId("administrativa")?.id).toBe("administrativa");
    expect(presetPorId("administrativa")).not.toBe(presetPorId("financiados"));
    expect(presetPorId("administrativa")).not.toBe(presetPorId("judicial"));
    expect(presetPorId("administrativa")).not.toBe(presetPorId("roubo-furto"));
    expect(presetPorId("administrativa")).not.toBe(
      presetPorId("sem-restricao"),
    );
    expect(presetPorId("administrativa")).not.toBe(
      presetPorId("beneficio-tributario"),
    );
    expect(presetPorId("administrativa")).not.toBe(presetPorId("leasing"));
  });

  it("reconhece reserva-de-dominio sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "restricao",
            valor: SLUG_RESERVA_DE_DOMINIO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("reserva-de-dominio");
    expect(presetPorId("reserva-de-dominio")?.id).toBe("reserva-de-dominio");
    expect(presetPorId("reserva-de-dominio")).not.toBe(
      presetPorId("financiados"),
    );
    expect(presetPorId("reserva-de-dominio")).not.toBe(presetPorId("judicial"));
    expect(presetPorId("reserva-de-dominio")).not.toBe(
      presetPorId("roubo-furto"),
    );
    expect(presetPorId("reserva-de-dominio")).not.toBe(
      presetPorId("sem-restricao"),
    );
    expect(presetPorId("reserva-de-dominio")).not.toBe(
      presetPorId("beneficio-tributario"),
    );
    expect(presetPorId("reserva-de-dominio")).not.toBe(presetPorId("leasing"));
    expect(presetPorId("reserva-de-dominio")).not.toBe(
      presetPorId("administrativa"),
    );
    expect(presetPorId("reserva-de-dominio")).not.toBe(presetPorId("penhor"));
  });

  it("reconhece penhor sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "restricao",
            valor: SLUG_PENHOR_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("penhor");
    expect(presetPorId("penhor")?.id).toBe("penhor");
    expect(presetPorId("penhor")).not.toBe(presetPorId("financiados"));
    expect(presetPorId("penhor")).not.toBe(presetPorId("judicial"));
    expect(presetPorId("penhor")).not.toBe(presetPorId("roubo-furto"));
    expect(presetPorId("penhor")).not.toBe(presetPorId("sem-restricao"));
    expect(presetPorId("penhor")).not.toBe(presetPorId("beneficio-tributario"));
    expect(presetPorId("penhor")).not.toBe(presetPorId("leasing"));
    expect(presetPorId("penhor")).not.toBe(presetPorId("administrativa"));
    expect(presetPorId("penhor")).not.toBe(presetPorId("reserva-de-dominio"));
    expect(presetPorId("penhor")).not.toBe(
      presetPorId("baixa-alienacao-judicial"),
    );
  });

  it("reconhece baixa-alienacao-judicial sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "restricao",
            valor: SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("baixa-alienacao-judicial");
    expect(presetPorId("baixa-alienacao-judicial")?.id).toBe(
      "baixa-alienacao-judicial",
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("financiados"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("judicial"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("roubo-furto"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("sem-restricao"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("beneficio-tributario"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("leasing"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("administrativa"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("reserva-de-dominio"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("penhor"),
    );
    expect(presetPorId("baixa-alienacao-judicial")).not.toBe(
      presetPorId("frota-total"),
    );
  });

  it("reconhece brancos e pretos sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_BRANCOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("brancos");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_PRETOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("pretos");
    expect(presetPorId("brancos")?.id).toBe("brancos");
    expect(presetPorId("pretos")?.id).toBe("pretos");
    expect(presetPorId("brancos")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("brancos")).not.toBe(presetPorId("colecao"));
    expect(presetPorId("pretos")).not.toBe(presetPorId("judicial"));
  });

  it("reconhece gnv e prata sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_GNV_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gnv");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_PRATA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("prata");
    expect(presetPorId("gnv")?.id).toBe("gnv");
    expect(presetPorId("prata")?.id).toBe("prata");
    expect(presetPorId("gnv")).not.toBe(presetPorId("prata"));
    expect(presetPorId("gnv")).not.toBe(presetPorId("etanol"));
    expect(presetPorId("gnv")).not.toBe(presetPorId("flex"));
    expect(presetPorId("prata")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("prata")).not.toBe(presetPorId("pretos"));
  });

  it("reconhece vermelhos sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_VERMELHOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("vermelhos");
    expect(presetPorId("vermelhos")?.id).toBe("vermelhos");
    expect(presetPorId("vermelhos")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("vermelhos")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("vermelhos")).not.toBe(presetPorId("prata"));
  });

  it("reconhece cinza sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_CINZA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("cinza");
    expect(presetPorId("cinza")?.id).toBe("cinza");
    expect(presetPorId("cinza")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("cinza")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("cinza")).not.toBe(presetPorId("prata"));
    expect(presetPorId("cinza")).not.toBe(presetPorId("vermelhos"));
  });

  it("reconhece azuis sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_AZUIS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("azuis");
    expect(presetPorId("azuis")?.id).toBe("azuis");
    expect(presetPorId("azuis")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("azuis")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("azuis")).not.toBe(presetPorId("prata"));
    expect(presetPorId("azuis")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("azuis")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("azuis")).not.toBe(presetPorId("verdes"));
  });

  it("reconhece verdes sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_VERDES_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("verdes");
    expect(presetPorId("verdes")?.id).toBe("verdes");
    expect(presetPorId("verdes")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("prata"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("beges"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("grena"));
    expect(presetPorId("verdes")).not.toBe(presetPorId("fantasia"));
  });

  it("reconhece amarelos sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_AMARELOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("amarelos");
    expect(presetPorId("amarelos")?.id).toBe("amarelos");
    expect(presetPorId("amarelos")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("prata"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("beges"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("grena"));
    expect(presetPorId("amarelos")).not.toBe(presetPorId("fantasia"));
  });

  it("reconhece marrons sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_MARRONS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("marrons");
    expect(presetPorId("marrons")?.id).toBe("marrons");
    expect(presetPorId("marrons")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("prata"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("beges"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("grena"));
    expect(presetPorId("marrons")).not.toBe(presetPorId("fantasia"));
    // Nenhum outro preset usa a cor marrom.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "marrons" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_MARRONS_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com marrons.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_AMARELOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("amarelos");
  });

  it("reconhece laranjas sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_LARANJAS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("laranjas");
    expect(presetPorId("laranjas")?.id).toBe("laranjas");
    expect(presetPorId("laranjas")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("prata"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("beges"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("grena"));
    expect(presetPorId("laranjas")).not.toBe(presetPorId("fantasia"));
    // Nenhum outro preset usa a cor laranja.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "laranjas" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_LARANJAS_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com laranjas.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_MARRONS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("marrons");
  });

  it("reconhece beges sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_BEGES_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("beges");
    expect(presetPorId("beges")?.id).toBe("beges");
    expect(presetPorId("beges")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("beges")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("beges")).not.toBe(presetPorId("prata"));
    expect(presetPorId("beges")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("beges")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("beges")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("beges")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("beges")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("beges")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("beges")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("beges")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("beges")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("beges")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("beges")).not.toBe(presetPorId("grena"));
    expect(presetPorId("beges")).not.toBe(presetPorId("fantasia"));
    // Nenhum outro preset usa a cor bege.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "beges" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_BEGES_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com beges.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_LARANJAS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("laranjas");
  });

  it("reconhece dourados sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_DOURADOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("dourados");
    expect(presetPorId("dourados")?.id).toBe("dourados");
    expect(presetPorId("dourados")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("prata"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("beges"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("grena"));
    expect(presetPorId("dourados")).not.toBe(presetPorId("fantasia"));
    // Nenhum outro preset usa a cor dourada.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "dourados" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_DOURADOS_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com dourados.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_BEGES_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("beges");
  });

  it("reconhece roxos sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_ROXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("roxos");
    expect(presetPorId("roxos")?.id).toBe("roxos");
    expect(presetPorId("roxos")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("prata"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("beges"));
    expect(presetPorId("roxos")).not.toBe(presetPorId("dourados"));
    // Nenhum outro preset usa a cor roxa.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "roxos" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_ROXOS_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com roxos.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_DOURADOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("dourados");
  });

  it("reconhece rosas sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_ROSAS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("rosas");
    expect(presetPorId("rosas")?.id).toBe("rosas");
    expect(presetPorId("rosas")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("prata"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("beges"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("grena"));
    expect(presetPorId("rosas")).not.toBe(presetPorId("fantasia"));
    // Nenhum outro preset usa a cor rosa.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "rosas" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_ROSAS_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com rosas.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_DOURADOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("dourados");
  });

  it("reconhece grena sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_GRENA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("grena");
    expect(presetPorId("grena")?.id).toBe("grena");
    expect(presetPorId("grena")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("grena")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("grena")).not.toBe(presetPorId("prata"));
    expect(presetPorId("grena")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("grena")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("grena")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("grena")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("grena")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("grena")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("grena")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("grena")).not.toBe(presetPorId("beges"));
    expect(presetPorId("grena")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("grena")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("grena")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("grena")).not.toBe(presetPorId("fantasia"));
    // Nenhum outro preset usa a cor grená.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "grena" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_GRENA_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com grena.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_ROSAS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("rosas");
  });

  it("reconhece fantasia sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_FANTASIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("fantasia");
    expect(presetPorId("fantasia")?.id).toBe("fantasia");
    expect(presetPorId("fantasia")).not.toBe(presetPorId("brancos"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("pretos"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("prata"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("beges"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("fantasia")).not.toBe(presetPorId("grena"));
    // Nenhum outro preset usa a cor fantasia.
    expect(
      PRESETS_MAPA.filter(
        (x) =>
          x.id !== "fantasia" &&
          x.selecao.dimensao?.dim === "cor" &&
          x.selecao.dimensao?.valor === SLUG_FANTASIA_PRESET,
      ),
    ).toEqual([]);
    // Outra cor: não casa com fantasia.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: SLUG_GRENA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("grena");
  });

  it("reconhece carga sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: SLUG_CARGA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("carga");
    expect(presetPorId("carga")?.id).toBe("carga");
    expect(presetPorId("carga")).not.toBe(presetPorId("colecao"));
    expect(presetPorId("carga")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("carga")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("carga")).not.toBe(presetPorId("azuis"));
    expect(presetPorId("carga")).not.toBe(presetPorId("verdes"));
    expect(presetPorId("carga")).not.toBe(presetPorId("amarelos"));
    expect(presetPorId("carga")).not.toBe(presetPorId("marrons"));
    expect(presetPorId("carga")).not.toBe(presetPorId("laranjas"));
    expect(presetPorId("carga")).not.toBe(presetPorId("beges"));
    expect(presetPorId("carga")).not.toBe(presetPorId("dourados"));
    expect(presetPorId("carga")).not.toBe(presetPorId("roxos"));
    expect(presetPorId("carga")).not.toBe(presetPorId("rosas"));
    expect(presetPorId("carga")).not.toBe(presetPorId("grena"));
    expect(presetPorId("carga")).not.toBe(presetPorId("fantasia"));
    expect(presetPorId("carga")).not.toBe(presetPorId("financiados"));
  });

  it("reconhece mistos sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: SLUG_MISTOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("mistos");
    expect(presetPorId("mistos")?.id).toBe("mistos");
    expect(presetPorId("mistos")).not.toBe(presetPorId("carga"));
    expect(presetPorId("mistos")).not.toBe(presetPorId("colecao"));
    expect(presetPorId("mistos")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("mistos")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("mistos")).not.toBe(presetPorId("financiados"));
  });

  it("reconhece tracao sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: SLUG_TRACAO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("tracao");
    expect(presetPorId("tracao")?.id).toBe("tracao");
    expect(presetPorId("tracao")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("tracao")).not.toBe(presetPorId("carga"));
    expect(presetPorId("tracao")).not.toBe(presetPorId("colecao"));
    expect(presetPorId("tracao")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("tracao")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("tracao")).not.toBe(presetPorId("financiados"));
  });

  it("reconhece especiais sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: SLUG_ESPECIAIS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("especiais");
    expect(presetPorId("especiais")?.id).toBe("especiais");
    expect(presetPorId("especiais")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("especiais")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("especiais")).not.toBe(presetPorId("carga"));
    expect(presetPorId("especiais")).not.toBe(presetPorId("colecao"));
    expect(presetPorId("especiais")).not.toBe(presetPorId("vermelhos"));
    expect(presetPorId("especiais")).not.toBe(presetPorId("cinza"));
    expect(presetPorId("especiais")).not.toBe(presetPorId("financiados"));
  });

  it("reconhece corrida sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: SLUG_CORRIDA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("corrida");
    expect(presetPorId("corrida")?.id).toBe("corrida");
    expect(presetPorId("corrida")).not.toBe(presetPorId("especiais"));
    expect(presetPorId("corrida")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("corrida")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("corrida")).not.toBe(presetPorId("carga"));
    expect(presetPorId("corrida")).not.toBe(presetPorId("colecao"));
    expect(presetPorId("especiais")).not.toBe(presetPorId("corrida"));
  });

  it("reconhece passageiros sem ambiguidade", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: SLUG_PASSAGEIRO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("passageiros");
    expect(presetPorId("passageiros")?.id).toBe("passageiros");
    expect(presetPorId("passageiros")).not.toBe(presetPorId("corrida"));
    expect(presetPorId("passageiros")).not.toBe(presetPorId("especiais"));
    expect(presetPorId("passageiros")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("passageiros")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("passageiros")).not.toBe(presetPorId("carga"));
    expect(presetPorId("passageiros")).not.toBe(presetPorId("colecao"));
    expect(presetPorId("passageiros")).not.toBe(presetPorId("frota-total"));
    expect(presetPorId("corrida")).not.toBe(presetPorId("passageiros"));
  });

  it("reconhece acima-500 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("acima-500")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("acima-500")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece 301-500 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("301-500")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("301-500")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("301-500")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("301-500")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "301-500" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece 151-200 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("151-200");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(presetPorId("151-200")?.id).toBe("151-200");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("151-200")).not.toBe(presetPorId("301-500"));
    expect(presetPorId("151-200")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("151-200")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("151-200")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("301-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("151-200")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("151-200")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "151-200" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece 126-150 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("126-150");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("151-200");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(presetPorId("126-150")?.id).toBe("126-150");
    expect(presetPorId("151-200")?.id).toBe("151-200");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("126-150")).not.toBe(presetPorId("151-200"));
    expect(presetPorId("126-150")).not.toBe(presetPorId("301-500"));
    expect(presetPorId("126-150")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("126-150")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("126-150")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("151-200")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("126-150")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("301-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("126-150")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("126-150")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "126-150" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece 101-125 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_101_125_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("101-125");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("151-200");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("126-150");
    expect(presetPorId("101-125")?.id).toBe("101-125");
    expect(presetPorId("126-150")?.id).toBe("126-150");
    expect(presetPorId("151-200")?.id).toBe("151-200");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("101-125")).not.toBe(presetPorId("126-150"));
    expect(presetPorId("101-125")).not.toBe(presetPorId("151-200"));
    expect(presetPorId("101-125")).not.toBe(presetPorId("301-500"));
    expect(presetPorId("101-125")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("101-125")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("101-125")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("126-150")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("101-125")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("151-200")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("101-125")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("301-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("101-125")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("101-125")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "101-125" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece 76-100 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_76_100_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("76-100");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_101_125_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("101-125");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("151-200");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("126-150");
    expect(presetPorId("76-100")?.id).toBe("76-100");
    expect(presetPorId("101-125")?.id).toBe("101-125");
    expect(presetPorId("126-150")?.id).toBe("126-150");
    expect(presetPorId("151-200")?.id).toBe("151-200");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("76-100")).not.toBe(presetPorId("101-125"));
    expect(presetPorId("76-100")).not.toBe(presetPorId("126-150"));
    expect(presetPorId("76-100")).not.toBe(presetPorId("151-200"));
    expect(presetPorId("76-100")).not.toBe(presetPorId("301-500"));
    expect(presetPorId("76-100")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("76-100")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("76-100")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("101-125")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("76-100")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("126-150")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("76-100")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("151-200")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("76-100")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("301-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("76-100")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("76-100")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "76-100" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece 51-75 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_51_75_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("51-75");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_76_100_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("76-100");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_101_125_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("101-125");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("151-200");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("126-150");
    expect(presetPorId("51-75")?.id).toBe("51-75");
    expect(presetPorId("76-100")?.id).toBe("76-100");
    expect(presetPorId("101-125")?.id).toBe("101-125");
    expect(presetPorId("126-150")?.id).toBe("126-150");
    expect(presetPorId("151-200")?.id).toBe("151-200");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("51-75")).not.toBe(presetPorId("76-100"));
    expect(presetPorId("51-75")).not.toBe(presetPorId("101-125"));
    expect(presetPorId("51-75")).not.toBe(presetPorId("126-150"));
    expect(presetPorId("51-75")).not.toBe(presetPorId("151-200"));
    expect(presetPorId("51-75")).not.toBe(presetPorId("301-500"));
    expect(presetPorId("51-75")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("51-75")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("51-75")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("76-100")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("51-75")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("101-125")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("51-75")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("126-150")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("51-75")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("151-200")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("51-75")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("301-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("51-75")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("51-75")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "51-75" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece 21-50 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_21_50_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("21-50");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_51_75_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("51-75");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_76_100_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("76-100");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_101_125_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("101-125");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("151-200");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("126-150");
    expect(presetPorId("21-50")?.id).toBe("21-50");
    expect(presetPorId("51-75")?.id).toBe("51-75");
    expect(presetPorId("76-100")?.id).toBe("76-100");
    expect(presetPorId("101-125")?.id).toBe("101-125");
    expect(presetPorId("126-150")?.id).toBe("126-150");
    expect(presetPorId("151-200")?.id).toBe("151-200");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("21-50")).not.toBe(presetPorId("51-75"));
    expect(presetPorId("21-50")).not.toBe(presetPorId("76-100"));
    expect(presetPorId("21-50")).not.toBe(presetPorId("101-125"));
    expect(presetPorId("21-50")).not.toBe(presetPorId("126-150"));
    expect(presetPorId("21-50")).not.toBe(presetPorId("151-200"));
    expect(presetPorId("21-50")).not.toBe(presetPorId("301-500"));
    expect(presetPorId("21-50")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("21-50")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("51-75")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("76-100")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("101-125")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("126-150")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("151-200")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("301-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("21-50")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "21-50" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece ate-20 sem ambiguidade com outros presets de potência", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ATE_20_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("ate-20");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_21_50_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("21-50");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_51_75_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("51-75");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_76_100_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("76-100");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_101_125_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("101-125");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("151-200");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("301-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("acima-500");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alta-potencia");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("126-150");
    expect(presetPorId("ate-20")?.id).toBe("ate-20");
    expect(presetPorId("21-50")?.id).toBe("21-50");
    expect(presetPorId("51-75")?.id).toBe("51-75");
    expect(presetPorId("76-100")?.id).toBe("76-100");
    expect(presetPorId("101-125")?.id).toBe("101-125");
    expect(presetPorId("126-150")?.id).toBe("126-150");
    expect(presetPorId("151-200")?.id).toBe("151-200");
    expect(presetPorId("301-500")?.id).toBe("301-500");
    expect(presetPorId("acima-500")?.id).toBe("acima-500");
    expect(presetPorId("alta-potencia")?.id).toBe("alta-potencia");
    expect(presetPorId("ate-20")).not.toBe(presetPorId("51-75"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("21-50"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("76-100"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("101-125"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("126-150"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("151-200"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("301-500"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("acima-500"));
    expect(presetPorId("ate-20")).not.toBe(presetPorId("alta-potencia"));
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("51-75")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("21-50")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("76-100")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("101-125")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("126-150")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("151-200")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("301-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("acima-500")?.selecao.dimensao?.valor,
    );
    expect(presetPorId("ate-20")?.selecao.dimensao?.valor).not.toBe(
      presetPorId("alta-potencia")?.selecao.dimensao?.valor,
    );
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "ate-20" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece eixos-5-ou-mais sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_5_OU_MAIS_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-5-ou-mais");
    expect(presetPorId("eixos-5-ou-mais")?.id).toBe("eixos-5-ou-mais");
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("corrida"));
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("carga"));
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("eixos-4"));
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("eixos-3"));
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("eixos-2"));
    expect(presetPorId("eixos-5-ou-mais")).not.toBe(presetPorId("eixos-1"));
    // Nenhum outro preset usa eixos 5 ou mais.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "eixos-5-ou-mais" &&
        x.selecao.dimensao?.dim === "eixos" &&
        x.selecao.dimensao?.valor === SLUG_5_OU_MAIS_EIXOS_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "5-ou-mais" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outra faixa de eixos com preset próprio: casa com eixos-4.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "4" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-4");
    // Outra faixa de eixos com preset próprio: casa com eixos-3.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "3" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-3");
    // Outra faixa de eixos com preset próprio: casa com eixos-2.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "2" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-2");
    // Outra faixa de eixos com preset próprio: casa com eixos-1.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "1" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-1");
    // Categoria de eixos sem preset ("Não informado"): não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "nao-informado" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece eixos-4 sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_4_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-4");
    expect(presetPorId("eixos-4")?.id).toBe("eixos-4");
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("eixos-5-ou-mais"));
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("corrida"));
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("carga"));
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("eixos-3"));
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("eixos-2"));
    expect(presetPorId("eixos-4")).not.toBe(presetPorId("eixos-1"));
    // Nenhum outro preset usa eixos 4.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "eixos-4" &&
        x.selecao.dimensao?.dim === "eixos" &&
        x.selecao.dimensao?.valor === SLUG_4_EIXOS_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "4" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outra faixa de eixos com preset próprio: casa com eixos-5-ou-mais.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_5_OU_MAIS_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-5-ou-mais");
    // Outra faixa de eixos com preset próprio: casa com eixos-3.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "3" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-3");
    // Outra faixa de eixos com preset próprio: casa com eixos-2.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "2" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-2");
    // Outra faixa de eixos com preset próprio: casa com eixos-1.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "1" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-1");
    // Categoria de eixos sem preset ("Não informado"): não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "nao-informado" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece eixos-3 sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_3_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-3");
    expect(presetPorId("eixos-3")?.id).toBe("eixos-3");
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("eixos-4"));
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("eixos-5-ou-mais"));
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("corrida"));
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("carga"));
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("eixos-2"));
    expect(presetPorId("eixos-3")).not.toBe(presetPorId("eixos-1"));
    // Nenhum outro preset usa eixos 3.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "eixos-3" &&
        x.selecao.dimensao?.dim === "eixos" &&
        x.selecao.dimensao?.valor === SLUG_3_EIXOS_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "3" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outras faixas de eixos com preset próprio: casam com eixos-4 e eixos-5-ou-mais.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_4_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-4");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_5_OU_MAIS_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-5-ou-mais");
    // Outra faixa de eixos com preset próprio: casa com eixos-2.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "2" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-2");
    // Outra faixa de eixos com preset próprio: casa com eixos-1.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "1" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-1");
    // Categoria de eixos sem preset ("Não informado"): não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "nao-informado" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece eixos-2 sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_2_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-2");
    expect(presetPorId("eixos-2")?.id).toBe("eixos-2");
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("eixos-3"));
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("eixos-4"));
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("eixos-5-ou-mais"));
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("corrida"));
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("carga"));
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("mistos"));
    expect(presetPorId("eixos-2")).not.toBe(presetPorId("eixos-1"));
    // Nenhum outro preset usa eixos 2.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "eixos-2" &&
        x.selecao.dimensao?.dim === "eixos" &&
        x.selecao.dimensao?.valor === SLUG_2_EIXOS_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "2" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outras faixas de eixos com preset próprio: casam com eixos-3, eixos-4 e eixos-5-ou-mais.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_3_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-3");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_4_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-4");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_5_OU_MAIS_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-5-ou-mais");
    // Outra faixa de eixos com preset próprio: casa com eixos-1.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "1" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-1");
    // Categoria de eixos sem preset ("Não informado"): não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "nao-informado" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe(null);
  });

  it("reconhece eixos-1 sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_1_EIXO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-1");
    expect(presetPorId("eixos-1")?.id).toBe("eixos-1");
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("eixos-2"));
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("eixos-3"));
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("eixos-4"));
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("eixos-5-ou-mais"));
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("corrida"));
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("carga"));
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("tracao"));
    expect(presetPorId("eixos-1")).not.toBe(presetPorId("mistos"));
    // Nenhum outro preset usa eixos 1.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "eixos-1" &&
        x.selecao.dimensao?.dim === "eixos" &&
        x.selecao.dimensao?.valor === SLUG_1_EIXO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "1" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outras faixas de eixos com preset próprio: casam com eixos-2, eixos-3, eixos-4 e eixos-5-ou-mais.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_2_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-2");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_3_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-3");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_4_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-4");
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: SLUG_5_OU_MAIS_EIXOS_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eixos-5-ou-mais");
    // Categoria de eixos sem preset ("Não informado"): não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "nao-informado" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("reconhece gasolina-eletrico sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_GASOLINA_ELETRICO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-eletrico");
    expect(presetPorId("gasolina-eletrico")?.id).toBe("gasolina-eletrico");
    for (const outro of [
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
      "eixos-1",
    ]) {
      expect(presetPorId("gasolina-eletrico")).not.toBe(presetPorId(outro));
    }
    // Nenhum outro preset usa combustivel gasolina-eletrico.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gasolina-eletrico" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_GASOLINA_ELETRICO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "gasolina-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "gasolina-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido flex tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "gasolina-alcool-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-alcool-eletrico");
    // Híbrido plug-in tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "hibrido-plug-in" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-plug-in");
    // Flex + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-alcool-gas-natural",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-alcool-gas-natural");
    // Gasolina + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural-veicular");
    // Híbrido tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido");
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
  });

  it("reconhece gasolina-alcool-eletrico sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-alcool-eletrico");
    expect(presetPorId("gasolina-alcool-eletrico")?.id).toBe(
      "gasolina-alcool-eletrico",
    );
    for (const outro of [
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("gasolina-alcool-eletrico")).not.toBe(
        presetPorId(outro),
      );
      expect(presetPorId(outro)).toBeDefined();
    }
    // O flex comum continua casando com o próprio preset, não com o híbrido flex.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_FLEX_PRESET },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("flex");
    // Nenhum outro preset usa combustivel gasolina-alcool-eletrico.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gasolina-alcool-eletrico" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "gasolina-alcool-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "gasolina-alcool-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido plug-in tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "hibrido-plug-in" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-plug-in");
    // Flex + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-alcool-gas-natural",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-alcool-gas-natural");
    // Gasolina + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural-veicular");
    // Híbrido tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido");
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
  });

  it("reconhece hibrido-plug-in sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_HIBRIDO_PLUG_IN_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-plug-in");
    expect(presetPorId("hibrido-plug-in")?.id).toBe("hibrido-plug-in");
    for (const outro of [
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("hibrido-plug-in")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel hibrido-plug-in.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "hibrido-plug-in" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_HIBRIDO_PLUG_IN_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "hibrido-plug-in" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "hibrido-plug-in" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido");
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
  });

  it("reconhece gasolina-alcool-gas-natural sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_FLEX_GNV_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-alcool-gas-natural");
    expect(presetPorId("gasolina-alcool-gas-natural")?.id).toBe(
      "gasolina-alcool-gas-natural",
    );
    for (const outro of [
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("gasolina-alcool-gas-natural")).not.toBe(
        presetPorId(outro),
      );
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel gasolina-alcool-gas-natural.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gasolina-alcool-gas-natural" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_FLEX_GNV_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-alcool-gas-natural",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-alcool-gas-natural",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido");
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
  });

  it("reconhece gasolina-gas-natural-veicular sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_GASOLINA_GNV_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural-veicular");
    expect(presetPorId("gasolina-gas-natural-veicular")?.id).toBe(
      "gasolina-gas-natural-veicular",
    );
    for (const outro of [
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("gasolina-gas-natural-veicular")).not.toBe(
        presetPorId(outro),
      );
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel gasolina-gas-natural-veicular.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gasolina-gas-natural-veicular" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_GASOLINA_GNV_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "hibrido" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido");
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
  });

  it("reconhece hibrido sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_HIBRIDO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido");
    expect(presetPorId("hibrido")?.id).toBe("hibrido");
    for (const outro of [
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("hibrido")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel hibrido.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "hibrido" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_HIBRIDO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece diesel-eletrico sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_DIESEL_ELETRICO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    expect(presetPorId("diesel-eletrico")?.id).toBe("diesel-eletrico");
    for (const outro of [
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("diesel-eletrico")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel diesel-eletrico.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "diesel-eletrico" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_DIESEL_ELETRICO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-eletrico",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-eletrico",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece alcool-gnv sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_ALCOOL_GNV_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    expect(presetPorId("alcool-gnv")?.id).toBe("alcool-gnv");
    for (const outro of [
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("alcool-gnv")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel alcool-gas-natural-veicular.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "alcool-gnv" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_ALCOOL_GNV_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece eletrico-fonte-externa sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_ELETRICO_FONTE_EXTERNA_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    expect(presetPorId("eletrico-fonte-externa")?.id).toBe(
      "eletrico-fonte-externa",
    );
    for (const outro of [
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("eletrico-fonte-externa")).not.toBe(
        presetPorId(outro),
      );
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel eletrico-fonte-externa.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "eletrico-fonte-externa" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_ELETRICO_FONTE_EXTERNA_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece eletrico-fonte-interna sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_ELETRICO_FONTE_INTERNA_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    expect(presetPorId("eletrico-fonte-interna")?.id).toBe(
      "eletrico-fonte-interna",
    );
    for (const outro of [
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("eletrico-fonte-interna")).not.toBe(
        presetPorId(outro),
      );
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel eletrico-fonte-interna.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "eletrico-fonte-interna" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_ELETRICO_FONTE_INTERNA_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece gasolina-gas-natural sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_GASOLINA_GAS_NATURAL_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    expect(presetPorId("gasolina-gas-natural")?.id).toBe(
      "gasolina-gas-natural",
    );
    for (const outro of [
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("gasolina-gas-natural")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel gasol-gas-natural-combustivel.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gasolina-gas-natural" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_GASOLINA_GAS_NATURAL_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece gas-metano sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_GAS_METANO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    expect(presetPorId("gas-metano")?.id).toBe("gas-metano");
    for (const outro of [
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("gas-metano")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel gas-metano.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gas-metano" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_GAS_METANO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece alcool-gas-natural sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_ALCOOL_GAS_NATURAL_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    expect(presetPorId("alcool-gas-natural")?.id).toBe("alcool-gas-natural");
    for (const outro of [
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("alcool-gas-natural")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel alcool-gas-natural-combustivel.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "alcool-gas-natural" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_ALCOOL_GAS_NATURAL_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece diesel-gnv sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_DIESEL_GNV_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    expect(presetPorId("diesel-gnv")?.id).toBe("diesel-gnv");
    for (const outro of [
      "alcool-gas-natural",
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("diesel-gnv")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel diesel-gas-natural-veicular.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "diesel-gnv" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_DIESEL_GNV_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GAS_NATURAL_PRESET, "alcool-gas-natural"],
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece gasogenio sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_GASOGENIO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasogenio");
    expect(presetPorId("gasogenio")?.id).toBe("gasogenio");
    for (const outro of [
      "diesel-gnv",
      "alcool-gas-natural",
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("gasogenio")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel gasogenio.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gasogenio" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_GASOGENIO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GAS_NATURAL_PRESET, "alcool-gas-natural"],
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // Gasogênio tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasogenio");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece gnl sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_GNL_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gnl");
    expect(presetPorId("gnl")?.id).toBe("gnl");
    for (const outro of [
      "gasogenio",
      "diesel-gnv",
      "alcool-gas-natural",
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("gnl")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel gas-natural-liquefeito.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "gnl" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_GNL_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-natural-liquefeito",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-natural-liquefeito",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GAS_NATURAL_PRESET, "alcool-gas-natural"],
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // GNL tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-natural-liquefeito",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gnl");
    // Gasogênio tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasogenio");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece diesel-gas-natural sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_DIESEL_GAS_NATURAL_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gas-natural");
    expect(presetPorId("diesel-gas-natural")?.id).toBe("diesel-gas-natural");
    for (const outro of [
      "gnl",
      "gasogenio",
      "diesel-gnv",
      "alcool-gas-natural",
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("diesel-gas-natural")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel diesel-gas-natural-combustivel.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "diesel-gas-natural" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_DIESEL_GAS_NATURAL_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GAS_NATURAL_PRESET, "alcool-gas-natural"],
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // GNL tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-natural-liquefeito",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gnl");
    // Gasogênio tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasogenio");
    // Diesel / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gas-natural");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece celula-combustivel sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_CELULA_COMBUSTIVEL_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("celula-combustivel");
    expect(presetPorId("celula-combustivel")?.id).toBe("celula-combustivel");
    for (const outro of [
      "diesel-gas-natural",
      "gnl",
      "gasogenio",
      "diesel-gnv",
      "alcool-gas-natural",
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("celula-combustivel")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel celula-combustivel.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "celula-combustivel" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_CELULA_COMBUSTIVEL_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "celula-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "celula-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GAS_NATURAL_PRESET, "alcool-gas-natural"],
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // GNL tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-natural-liquefeito",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gnl");
    // Gasogênio tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasogenio");
    // Diesel / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gas-natural");
    // Célula de combustível tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "celula-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("celula-combustivel");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "etanol-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece etanol-eletrico sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_ETANOL_ELETRICO_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    expect(presetPorId("etanol-eletrico")?.id).toBe("etanol-eletrico");
    for (const outro of [
      "celula-combustivel",
      "diesel-gas-natural",
      "gnl",
      "gasogenio",
      "diesel-gnv",
      "alcool-gas-natural",
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("etanol-eletrico")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel etanol-eletrico.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "etanol-eletrico" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_ETANOL_ELETRICO_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "etanol-eletrico",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "etanol-eletrico",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GAS_NATURAL_PRESET, "alcool-gas-natural"],
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // GNL tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-natural-liquefeito",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gnl");
    // Gasogênio tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasogenio");
    // Diesel / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gas-natural");
    // Célula de combustível tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "etanol-eletrico",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("reconhece hibrido-gnv sem ambiguidade com outros presets", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: SLUG_HIBRIDO_GNV_PRESET,
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
    expect(presetPorId("hibrido-gnv")?.id).toBe("hibrido-gnv");
    for (const outro of [
      "etanol-eletrico",
      "celula-combustivel",
      "diesel-gas-natural",
      "gnl",
      "gasogenio",
      "diesel-gnv",
      "alcool-gas-natural",
      "gas-metano",
      "gasolina-gas-natural",
      "eletrico-fonte-interna",
      "eletrico-fonte-externa",
      "alcool-gnv",
      "diesel-eletrico",
      "hibrido",
      "gasolina-gas-natural-veicular",
      "gasolina-alcool-gas-natural",
      "hibrido-plug-in",
      "gasolina-alcool-eletrico",
      "gasolina-eletrico",
      "eletricos",
      "diesel",
      "flex",
      "gasolina",
      "etanol",
      "gnv",
    ]) {
      expect(presetPorId("hibrido-gnv")).not.toBe(presetPorId(outro));
      expect(presetPorId(outro)).toBeDefined();
    }
    // Nenhum outro preset usa combustivel hibrido-gas-natural-veicular.
    const outros = PRESETS_MAPA.filter(
      (x) =>
        x.id !== "hibrido-gnv" &&
        x.selecao.dimensao?.dim === "combustivel" &&
        x.selecao.dimensao?.valor === SLUG_HIBRIDO_GNV_PRESET,
    );
    expect(outros).toEqual([]);
    // Mesma dimensão/categoria, mas métrica total: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Mesma dimensão/categoria, mas outro tipo de veículo: não casa.
    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
    // Outros combustíveis com preset próprio continuam casando com eles.
    for (const [slug, id] of [
      [SLUG_ALCOOL_GAS_NATURAL_PRESET, "alcool-gas-natural"],
      [SLUG_GASOLINA_GAS_NATURAL_PRESET, "gasolina-gas-natural"],
      [SLUG_ALCOOL_GNV_PRESET, "alcool-gnv"],
      [SLUG_DIESEL_ELETRICO_PRESET, "diesel-eletrico"],
      [SLUG_HIBRIDO_PRESET, "hibrido"],
      [SLUG_GASOLINA_GNV_PRESET, "gasolina-gas-natural-veicular"],
      [SLUG_FLEX_GNV_PRESET, "gasolina-alcool-gas-natural"],
      [SLUG_HIBRIDO_PLUG_IN_PRESET, "hibrido-plug-in"],
      [SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET, "gasolina-alcool-eletrico"],
      [SLUG_GASOLINA_ELETRICO_PRESET, "gasolina-eletrico"],
      [SLUG_ELETRICO_PRESET, "eletricos"],
      [SLUG_DIESEL_PRESET, "diesel"],
      [SLUG_FLEX_PRESET, "flex"],
      [SLUG_GASOLINA_PRESET, "gasolina"],
      [SLUG_ETANOL_PRESET, "etanol"],
      [SLUG_GNV_PRESET, "gnv"],
    ] as const) {
      expect(
        presetAtivo({
          selecao: {
            tipo: "TOTAL",
            metrica: "pct",
            veiculo: null,
            dimensao: { dim: "combustivel", valor: slug },
          },
          periodo: PERIODO_ATUAL,
        }),
      ).toBe(id);
    }
    // Híbrido diesel/elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "diesel-eletrico" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-eletrico");
    // Álcool + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gnv");
    // Elétrico (fonte externa) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-externa",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-externa");
    // Elétrico (fonte interna) tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "eletrico-fonte-interna",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("eletrico-fonte-interna");
    // Gasolina / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasol-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural");
    // Gás metano tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-metano",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gas-metano");
    // Álcool / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "alcool-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("alcool-gas-natural");
    // Diesel + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gnv");
    // GNL tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gas-natural-liquefeito",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gnl");
    // Gasogênio tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasogenio",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasogenio");
    // Diesel / gás natural tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "diesel-gas-natural-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("diesel-gas-natural");
    // Célula de combustível tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "celula-combustivel",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("celula-combustivel");
    // Etanol / elétrico tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "etanol-eletrico",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("etanol-eletrico");
    // Híbrido + GNV tem preset próprio.
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "hibrido-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido-gnv");
  });

  it("volta null para combinações customizadas", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "CAMINHAO",
          metrica: "total",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "ONIBUS",
          metrica: "por1000",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "total",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "MOTOCICLETA",
          metrica: "por1000",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: null,
        },
        periodo: { modo: "mes", mes: "2020-12" },
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "hibrido" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("hibrido");

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "potencia", valor: "nao-informada" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-alcool-gas-natural",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-alcool-gas-natural");

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "combustivel",
            valor: "gasolina-gas-natural-veicular",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBe("gasolina-gas-natural-veicular");

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "especie", valor: "sem-informacao" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "cor",
            valor: "sem-informacao",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: {
            dim: "restricao",
            valor: "nao-identificado",
          },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: "nao-identificado" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "eixos", valor: "nao-informado" },
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();

    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: { marca: "fiat", modelo: null },
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      }),
    ).toBeNull();
  });

  it("crescimento com outro mês base não casa", () => {
    expect(
      presetAtivo({
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: null,
        },
        periodo: { modo: "crescimento", de: "2015-12" },
      }),
    ).toBeNull();
  });
});

describe("grupos e filtro dos presets do mapa", () => {
  const GRUPOS: readonly GrupoPresetMapa[] = [
    "geral",
    "combustivel",
    "cor",
    "especie",
    "restricao",
    "potencia",
    "eixos",
  ];
  const ids = (lista: readonly PresetMapa[]) => lista.map((p) => p.id);

  it("GRUPOS_PRESETS_MAPA lista Todos + os 7 grupos com rótulos em português", () => {
    expect(GRUPOS_PRESETS_MAPA.map((g) => g.id)).toEqual(["todos", ...GRUPOS]);
    expect(GRUPOS_PRESETS_MAPA.map((g) => g.rotulo)).toEqual([
      "Todos",
      "Geral",
      "Combustível",
      "Cor",
      "Espécie",
      "Restrição",
      "Potência",
      "Eixos",
    ]);
  });

  it("os 81 presets têm grupo válido coerente com selecao.dimensao?.dim", () => {
    expect(PRESETS_MAPA).toHaveLength(81);
    for (const p of PRESETS_MAPA) {
      expect(GRUPOS, p.id).toContain(p.grupo);
      const esperado = p.selecao.dimensao?.dim ?? "geral";
      expect(p.grupo, p.id).toBe(esperado);
      expect(grupoDoPreset(p), p.id).toBe(p.grupo);
    }
  });

  it("presets sem dimensão SENATRAN ficam em geral", () => {
    const gerais = PRESETS_MAPA.filter((p) => !p.selecao.dimensao).map(
      (p) => p.id,
    );
    expect(gerais.length).toBeGreaterThan(0);
    for (const id of gerais) {
      expect(presetPorId(id)?.grupo, id).toBe("geral");
    }
    expect(presetPorId("frota-total")?.grupo).toBe("geral");
    expect(presetPorId("crescimento")?.grupo).toBe("geral");
  });

  it("contarPresetsPorGrupo() soma 81 e cada grupo tem presets", () => {
    const c = contarPresetsPorGrupo();
    expect(c.todos).toBe(81);
    expect(c.todos).toBe(PRESETS_MAPA.length);
    let soma = 0;
    for (const g of GRUPOS) {
      expect(c[g], g).toBeGreaterThan(0);
      expect(c[g], g).toBe(PRESETS_MAPA.filter((p) => p.grupo === g).length);
      soma += c[g];
    }
    expect(soma).toBe(c.todos);
    expect(c).toEqual({
      todos: 81,
      geral: 7,
      combustivel: 26,
      cor: 16,
      especie: 7,
      restricao: 10,
      potencia: 10,
      eixos: 5,
    });
  });

  it("contarPresetsPorGrupo aceita uma lista própria", () => {
    const sub = PRESETS_MAPA.filter((p) => p.grupo === "eixos");
    expect(contarPresetsPorGrupo(sub)).toEqual({
      todos: 5,
      geral: 0,
      combustivel: 0,
      cor: 0,
      especie: 0,
      restricao: 0,
      potencia: 0,
      eixos: 5,
    });
    expect(contarPresetsPorGrupo([]).todos).toBe(0);
  });

  it("rotuloGrupoPreset devolve o rótulo do grupo", () => {
    expect(rotuloGrupoPreset("todos")).toBe("Todos");
    expect(rotuloGrupoPreset("combustivel")).toBe("Combustível");
    expect(rotuloGrupoPreset("restricao")).toBe("Restrição");
  });

  describe("filtrarPresetsMapa", () => {
    it("sem opções, grupo todos ou busca vazia devolve todos os presets", () => {
      expect(filtrarPresetsMapa()).toEqual(PRESETS_MAPA);
      expect(filtrarPresetsMapa({ grupo: "todos" })).toEqual(PRESETS_MAPA);
      expect(filtrarPresetsMapa({ busca: "" })).toEqual(PRESETS_MAPA);
      expect(filtrarPresetsMapa({ busca: "   " })).toEqual(PRESETS_MAPA);
      expect(filtrarPresetsMapa({ grupo: "todos", busca: " " })).toEqual(
        PRESETS_MAPA,
      );
    });

    it("filtra por grupo mantendo a ordem original", () => {
      for (const g of GRUPOS) {
        const r = filtrarPresetsMapa({ grupo: g });
        expect(r.length, g).toBeGreaterThan(0);
        expect(r, g).toEqual(PRESETS_MAPA.filter((p) => p.grupo === g));
        expect(
          r.every((p) => p.grupo === g),
          g,
        ).toBe(true);
      }
      expect(ids(filtrarPresetsMapa({ grupo: "eixos" }))).toEqual([
        "eixos-5-ou-mais",
        "eixos-4",
        "eixos-3",
        "eixos-2",
        "eixos-1",
      ]);
    });

    it("busca ignora maiúsculas e acentos", () => {
      const comAcento = ids(filtrarPresetsMapa({ busca: "potência" }));
      expect(comAcento).toContain("alta-potencia");
      expect(ids(filtrarPresetsMapa({ busca: "POTENCIA" }))).toEqual(comAcento);
      expect(ids(filtrarPresetsMapa({ busca: "Potência" }))).toEqual(comAcento);

      expect(ids(filtrarPresetsMapa({ busca: "onibus" }))).toEqual([
        "onibus-pct",
      ]);
      expect(ids(filtrarPresetsMapa({ busca: "ÔNIBUS" }))).toEqual([
        "onibus-pct",
      ]);
      expect(ids(filtrarPresetsMapa({ busca: "colecao" }))).toEqual([
        "colecao",
      ]);
      expect(ids(filtrarPresetsMapa({ busca: "COLEÇÃO" }))).toEqual([
        "colecao",
      ]);
      expect(ids(filtrarPresetsMapa({ busca: "  grena  " }))).toEqual([
        "grena",
      ]);
    });

    it("busca acha pelo id, pelo rótulo do grupo e pelo valor da dimensão", () => {
      // id
      expect(ids(filtrarPresetsMapa({ busca: "carros-por-mil" }))).toEqual([
        "carros-por-mil",
      ]);
      // rótulo do grupo
      expect(filtrarPresetsMapa({ busca: "espécie" })).toEqual(
        filtrarPresetsMapa({ grupo: "especie" }),
      );
      expect(filtrarPresetsMapa({ busca: "RESTRICAO" })).toEqual(
        filtrarPresetsMapa({ grupo: "restricao" }),
      );
      // valor da dimensão (slug SENATRAN)
      expect(
        ids(filtrarPresetsMapa({ busca: "alienacao fiduciaria" })),
      ).toContain("financiados");
      expect(
        ids(filtrarPresetsMapa({ busca: "gas natural liquefeito" })),
      ).toEqual(["gnl"]);
    });

    it("busca com vários termos exige que todos casem", () => {
      expect(ids(filtrarPresetsMapa({ busca: "hibrido gnv" }))).toEqual([
        "hibrido-gnv",
      ]);
      expect(ids(filtrarPresetsMapa({ busca: "HÍBRIDO   Flex" }))).toEqual([
        "gasolina-alcool-eletrico",
      ]);
      expect(ids(filtrarPresetsMapa({ busca: "diesel eletrico" }))).toEqual([
        "diesel-eletrico",
      ]);
      // termos em qualquer ordem
      expect(ids(filtrarPresetsMapa({ busca: "gnv hibrido" }))).toEqual([
        "hibrido-gnv",
      ]);
      // um termo que não existe zera o resultado
      expect(filtrarPresetsMapa({ busca: "hibrido banana" })).toEqual([]);
    });

    it("combina grupo e busca", () => {
      const r = filtrarPresetsMapa({ grupo: "combustivel", busca: "gnv" });
      expect(r.length).toBeGreaterThan(0);
      expect(r.every((p) => p.grupo === "combustivel")).toBe(true);
      expect(ids(r)).toContain("gnv");
      expect(ids(r)).toContain("hibrido-gnv");

      // "eixos" casa pelo rótulo do grupo, mas o grupo cor não tem esses presets
      expect(filtrarPresetsMapa({ grupo: "cor", busca: "eixos" })).toEqual([]);
      expect(ids(filtrarPresetsMapa({ grupo: "eixos", busca: "4" }))).toContain(
        "eixos-4",
      );
      expect(
        filtrarPresetsMapa({ grupo: "geral", busca: "motos" }).map(
          (p) => p.grupo,
        ),
      ).toEqual(["geral"]);
    });

    it("busca sem resultados devolve lista vazia", () => {
      expect(filtrarPresetsMapa({ busca: "xyzzy" })).toEqual([]);
      expect(
        filtrarPresetsMapa({ grupo: "potencia", busca: "inexistente" }),
      ).toEqual([]);
    });

    it("aceita uma lista própria de presets", () => {
      const sub = PRESETS_MAPA.filter(
        (p) => p.grupo === "cor" || p.grupo === "eixos",
      );
      expect(filtrarPresetsMapa({ presets: sub })).toEqual(sub);
      expect(
        filtrarPresetsMapa({ presets: sub, grupo: "eixos" }).every(
          (p) => p.grupo === "eixos",
        ),
      ).toBe(true);
      expect(filtrarPresetsMapa({ presets: sub, busca: "prata" })).toEqual(
        sub.filter((p) => p.id === "prata"),
      );
    });
  });

  it("textoBuscaPreset junta rótulo, id, grupo e valor da dimensão normalizados", () => {
    const p = presetPorId("gnl");
    expect(p).toBeDefined();
    if (!p) return;
    const t = textoBuscaPreset(p);
    expect(t).toContain("gnl");
    expect(t).toContain("combustivel");
    expect(t).toContain("gas natural liquefeito");
    expect(t).toBe(t.toLowerCase());
  });
});

describe("sortearPresetMapa", () => {
  const ids = (ps: readonly PresetMapa[]) => ps.map((p) => p.id);

  it("devolve null com lista vazia", () => {
    expect(sortearPresetMapa({ presets: [] })).toBeNull();
    expect(sortearPresetMapa({ presets: [], atualId: "gnl" })).toBeNull();
  });

  it("sem opções, sorteia entre todos os presets", () => {
    expect(sortearPresetMapa({ aleatorio: () => 0 })).toBe(PRESETS_MAPA[0]);
    expect(sortearPresetMapa({ aleatorio: () => 0.999999 })).toBe(
      PRESETS_MAPA[PRESETS_MAPA.length - 1],
    );
    const p = sortearPresetMapa();
    expect(p).not.toBeNull();
    expect(PRESETS_MAPA).toContain(p);
  });

  it("é determinístico com aleatorio injetado", () => {
    const a = sortearPresetMapa({ aleatorio: () => 0.5 });
    const b = sortearPresetMapa({ aleatorio: () => 0.5 });
    expect(a).toBe(b);
    expect(a).toBe(PRESETS_MAPA[Math.floor(0.5 * PRESETS_MAPA.length)]);
  });

  it("nunca repete o preset ativo quando há mais de um", () => {
    for (const atual of PRESETS_MAPA) {
      for (const r of [0, 0.25, 0.5, 0.75, 0.999999]) {
        const p = sortearPresetMapa({ atualId: atual.id, aleatorio: () => r });
        expect(p).not.toBeNull();
        expect(p!.id).not.toBe(atual.id);
      }
    }
  });

  it("exclui o ativo mantendo a ordem dos demais candidatos", () => {
    const outros = PRESETS_MAPA.filter((p) => p.id !== PRESETS_MAPA[3]!.id);
    expect(
      sortearPresetMapa({ atualId: PRESETS_MAPA[3]!.id, aleatorio: () => 0 }),
    ).toBe(outros[0]);
    expect(
      sortearPresetMapa({
        atualId: PRESETS_MAPA[3]!.id,
        aleatorio: () => 0.999999,
      }),
    ).toBe(outros[outros.length - 1]);
  });

  it("com um único preset, devolve esse preset mesmo se for o ativo", () => {
    const um = [presetPorId("gnl")!];
    expect(sortearPresetMapa({ presets: um })).toBe(um[0]);
    expect(sortearPresetMapa({ presets: um, atualId: "gnl" })).toBe(um[0]);
    expect(
      sortearPresetMapa({ presets: um, atualId: "gnl", aleatorio: () => 0.9 }),
    ).toBe(um[0]);
  });

  it("ignora atualId que não está na lista (ou null)", () => {
    const sub = PRESETS_MAPA.filter((p) => p.grupo === "eixos");
    expect(sub.length).toBeGreaterThan(1);
    expect(
      sortearPresetMapa({
        presets: sub,
        atualId: "nao-existe",
        aleatorio: () => 0,
      }),
    ).toBe(sub[0]);
    expect(
      sortearPresetMapa({ presets: sub, atualId: null, aleatorio: () => 0 }),
    ).toBe(sub[0]);
  });

  it("respeita uma lista própria (ex.: presets filtrados)", () => {
    const cores = PRESETS_MAPA.filter((p) => p.grupo === "cor");
    for (const r of [0, 0.1, 0.37, 0.6, 0.88, 0.999]) {
      const p = sortearPresetMapa({ presets: cores, aleatorio: () => r });
      expect(ids(cores)).toContain(p!.id);
    }
  });

  it("clampeia valores de aleatorio fora de [0, 1) ou não finitos", () => {
    const ultimo = PRESETS_MAPA[PRESETS_MAPA.length - 1];
    expect(sortearPresetMapa({ aleatorio: () => 1 })).toBe(ultimo);
    expect(sortearPresetMapa({ aleatorio: () => 5 })).toBe(ultimo);
    expect(sortearPresetMapa({ aleatorio: () => -1 })).toBe(PRESETS_MAPA[0]);
    expect(sortearPresetMapa({ aleatorio: () => Number.NaN })).toBe(
      PRESETS_MAPA[0],
    );
    expect(sortearPresetMapa({ aleatorio: () => Infinity })).toBe(
      PRESETS_MAPA[0],
    );
  });

  it("com dois presets, alterna sempre para o outro", () => {
    const dois = [presetPorId("gnl")!, presetPorId("prata")!];
    for (const r of [0, 0.5, 0.999]) {
      expect(
        sortearPresetMapa({
          presets: dois,
          atualId: "gnl",
          aleatorio: () => r,
        })!.id,
      ).toBe("prata");
      expect(
        sortearPresetMapa({
          presets: dois,
          atualId: "prata",
          aleatorio: () => r,
        })!.id,
      ).toBe("gnl");
    }
  });
});

describe("podeSortearPresetMapa", () => {
  it("false com lista vazia", () => {
    expect(podeSortearPresetMapa([])).toBe(false);
    expect(podeSortearPresetMapa([], "gnl")).toBe(false);
  });

  it("com um preset, false só se ele já for o ativo", () => {
    const um = [presetPorId("gnl")!];
    expect(podeSortearPresetMapa(um, "gnl")).toBe(false);
    expect(podeSortearPresetMapa(um, "prata")).toBe(true);
    expect(podeSortearPresetMapa(um, null)).toBe(true);
  });

  it("true com dois ou mais presets, mesmo que um seja o ativo", () => {
    expect(podeSortearPresetMapa(PRESETS_MAPA, PRESETS_MAPA[0]!.id)).toBe(true);
    const dois = [presetPorId("gnl")!, presetPorId("prata")!];
    expect(podeSortearPresetMapa(dois, "gnl")).toBe(true);
  });
});
