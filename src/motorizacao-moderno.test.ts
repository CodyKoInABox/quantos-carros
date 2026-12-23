/**
 * CSS moderno do benchmark de motorização + contraste AA das barras.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CONTRASTE_AA_GRANDE,
  CONTRASTE_AA_NORMAL,
  razaoContraste,
} from "./contraste";
import {
  calcularBenchmarkMotorizacao,
  larguraBarraBenchmark,
  textoRelativoMedia,
} from "./municipio-contexto";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import { formatarPorMil } from "./format";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./motorizacao-moderno.css");
const modulo = ler("./municipio-contexto.ts");
const main = ler("./main.ts");
const style = ler("./style.css");

function dadosFake(
  municipios: Municipios,
  frotaPorCodigo: Record<string, number[]>,
  colunas: string[] = ["TOTAL"],
): Dados {
  const frota: Frota = {
    mes: "2026-01",
    colunas,
    municipios: frotaPorCodigo,
  };
  const meta = {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo", RJ: "Rio de Janeiro" },
    populacao: { ano: 2024, fonte: "", url: "" },
    senatran: {
      fonte: "",
      pagina: "",
      arquivo: "",
      url: "",
      modificado_em: null,
      total_nacional: null,
      municipio_nao_informado: { por_uf: {}, total: 0 },
    },
    malha: { fonte: "", url: "" },
    nomes: { fonte: "", url: "" },
    tipos: [{ coluna: "TOTAL", rotulo: "Total" }],
  } as Meta;
  return {
    meta,
    municipios,
    frota,
    topo: {
      type: "Topology",
      objects: { municipios: { type: "GeometryCollection", geometries: [] } },
      arcs: [],
    },
  };
}

describe("motorizacao-moderno.css", () => {
  it("é importado por municipio-contexto e não edita style.css/main.ts", () => {
    expect(modulo).toContain('import "./motorizacao-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(main).not.toContain("motorizacao-moderno");
    expect(style).not.toContain("motorizacao-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("barra comparativa com tabular-nums, hierarquia e respiro", () => {
    expect(css).toContain(".mun-ctx-benchmark");
    expect(css).toContain(".mun-ctx-barras");
    expect(css).toContain(".mun-ctx-barra-municipio");
    expect(css).toContain(".lug-bench");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("--mz-gap");
    expect(css).toContain("--mz-trilha-altura-destaque");
    expect(css).toContain("--mz-mun");
    expect(css).toContain("--mz-uf");
    expect(css).toContain("--mz-br");
  });

  it("cobre claro/escuro, mobile 360, print e reduced-motion", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1280px)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("print-color-adjust: exact");
  });
});

describe("contraste AA das barras de motorização", () => {
  /** Tokens explícitos do CSS moderno (claro). */
  const claro = {
    trilha: "#eaeef2",
    mun: "#0969da",
    uf: "#2171b5",
    br: "#656d76",
    texto: "#1f2328",
    suave: "#57606a",
    fundo: "#ffffff",
  };
  /** Tokens explícitos do CSS moderno (escuro). */
  const escuro = {
    trilha: "#334155",
    mun: "#93c5fd",
    uf: "#60a5fa",
    br: "#a3b1c2",
    texto: "#e2e8f0",
    suave: "#a3b1c2",
    fundo: "#0f172a",
  };

  it("barras ≥ 3:1 na trilha (não-texto) em claro e escuro", () => {
    for (const [nome, bar] of [
      ["claro-mun", claro.mun],
      ["claro-uf", claro.uf],
      ["claro-br", claro.br],
    ] as const) {
      const r = razaoContraste(bar, claro.trilha);
      expect(r, nome).not.toBeNull();
      expect(r!, nome).toBeGreaterThanOrEqual(CONTRASTE_AA_GRANDE);
    }
    for (const [nome, bar] of [
      ["escuro-mun", escuro.mun],
      ["escuro-uf", escuro.uf],
      ["escuro-br", escuro.br],
    ] as const) {
      const r = razaoContraste(bar, escuro.trilha);
      expect(r, nome).not.toBeNull();
      expect(r!, nome).toBeGreaterThanOrEqual(CONTRASTE_AA_GRANDE);
    }
  });

  it("texto e texto suave ≥ 4,5:1 no fundo em claro e escuro", () => {
    expect(razaoContraste(claro.texto, claro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.suave, claro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.suave, escuro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("motorização — extremos de cálculo e formatação", () => {
  it("população nula → taxa null, relativos null e barra 0%", () => {
    const dados = dadosFake(
      {
        "3509502": { nome: "Campinas", uf: "SP", populacao: 0 },
        "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 500 },
      },
      {
        "3509502": [800],
        "3550308": [400],
        "3304557": [100],
      },
    );
    const bench = calcularBenchmarkMotorizacao(dados, "3509502");
    expect(bench).not.toBeNull();
    expect(bench!.municipio.taxa).toBeNull();
    expect(bench!.municipio.populacao).toBe(0);
    expect(bench!.vsUf).toBeNull();
    expect(bench!.vsBrasil).toBeNull();
    expect(larguraBarraBenchmark(bench!.municipio.taxa, 500)).toBe(0);
  });

  it("muito acima da média: texto +N% e barra no máximo relativo", () => {
    const dados = dadosFake(
      {
        "3509502": { nome: "Campinas", uf: "SP", populacao: 100 },
        "3550308": { nome: "São Paulo", uf: "SP", populacao: 10_000 },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 10_000 },
      },
      {
        // Campinas: 900/100*1000 = 9000; SP agregado baixo
        "3509502": [900],
        "3550308": [500],
        "3304557": [500],
      },
    );
    const bench = calcularBenchmarkMotorizacao(dados, "3509502");
    expect(bench!.municipio.taxa).toBeCloseTo(9000, 5);
    expect(bench!.vsUf!.pct).toBeGreaterThan(100);
    expect(bench!.vsUf!.texto).toMatch(/^\+[\d.]+% acima da média de SP$/);
    expect(bench!.vsBrasil!.pct).toBeGreaterThan(100);
    const max = Math.max(
      bench!.municipio.taxa!,
      bench!.uf.taxa!,
      bench!.brasil.taxa!,
    );
    expect(larguraBarraBenchmark(bench!.municipio.taxa, max)).toBe(100);
    expect(formatarPorMil(bench!.municipio.taxa!)).toBe("9.000");
  });

  it("muito abaixo da média: texto −N% e barra estreita", () => {
    const dados = dadosFake(
      {
        "3509502": { nome: "Campinas", uf: "SP", populacao: 10_000 },
        "3550308": { nome: "São Paulo", uf: "SP", populacao: 100 },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 100 },
      },
      {
        "3509502": [10],
        "3550308": [800],
        "3304557": [800],
      },
    );
    const bench = calcularBenchmarkMotorizacao(dados, "3509502");
    expect(bench!.municipio.taxa).toBeCloseTo(1, 5);
    expect(bench!.vsUf!.pct).toBeLessThan(-50);
    expect(bench!.vsUf!.texto).toMatch(/^−\d+% abaixo da média de SP$/);
    expect(bench!.vsBrasil!.pct).toBeLessThan(-50);
    const max = Math.max(
      bench!.municipio.taxa!,
      bench!.uf.taxa!,
      bench!.brasil.taxa!,
    );
    const w = larguraBarraBenchmark(bench!.municipio.taxa, max);
    expect(w).toBeGreaterThan(0);
    expect(w).toBeLessThan(5);
    expect(formatarPorMil(bench!.municipio.taxa!)).toBe("1");
  });

  it("textoRelativoMedia e larguraBarraBenchmark em extremos numéricos", () => {
    expect(textoRelativoMedia(500, 100, "Brasil")!.texto).toBe(
      "+400% acima da média de Brasil",
    );
    expect(textoRelativoMedia(1, 100, "SP")!.texto).toBe(
      "−99% abaixo da média de SP",
    );
    expect(larguraBarraBenchmark(Number.POSITIVE_INFINITY, 100)).toBe(0);
    expect(larguraBarraBenchmark(-10, 100)).toBe(0);
    expect(larguraBarraBenchmark(250, 100)).toBe(100);
    expect(larguraBarraBenchmark(0, 100)).toBe(0);
  });
});
