import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { MetaDim } from "./dim";
import { PERIODO_ATUAL } from "./linha-tempo";
import { DIMENSOES_MAPA } from "./selecao";
import type { Selecao } from "./selecao";
import {
  MES_CRESCIMENTO_PRESET,
  PRESETS_MAPA,
  SLUG_ELETRICO_PRESET,
  presetAtivo,
  presetPorId,
} from "./presets-mapa";

const ler = <T>(p: string) =>
  JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")) as T;

const metaFrota = ler<{ tipos: { coluna: string }[] }>(
  "../public/data/meta.json",
);
const metaDim = ler<MetaDim>("../public/data/dim/meta.json");
const metaHist = ler<{ meses: string[] }>("../public/data/historico/meta.json");

const colunas = new Set(metaFrota.tipos.map((t) => t.coluna));

describe("PRESETS_MAPA", () => {
  it("tem 8 presets com ids únicos e rótulos", () => {
    expect(PRESETS_MAPA.length).toBe(8);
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
          dimensao: { dim: "combustivel", valor: "diesel" },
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
