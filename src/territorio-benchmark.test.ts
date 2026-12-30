import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  calcularBenchmarkMotorizacaoEstado,
  calcularBenchmarkMotorizacaoRegiao,
  htmlBenchmarkTerritorio,
  taxaMotorizacaoSegura,
} from "./territorio-benchmark";

function dadosFake(
  municipios: Municipios,
  frotaPorCodigo: Record<string, number[]>,
  ufs: Record<string, string> = {
    SP: "São Paulo",
    RJ: "Rio de Janeiro",
    BA: "Bahia",
  },
): Dados {
  const frota: Frota = {
    mes: "2026-01",
    colunas: ["TOTAL", "AUTOMOVEL"],
    municipios: frotaPorCodigo,
  };
  const meta = {
    mes_referencia: "2026-01",
    ufs,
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
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    ],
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

/** SP alta motorização, RJ média, BA baixa — médias agregadas reais. */
function dadosBench(): Dados {
  return dadosFake(
    {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
      "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 1000 },
      "2927408": { nome: "Salvador", uf: "BA", populacao: 1000 },
    },
    {
      "3550308": [900, 700],
      "3509502": [300, 200],
      "3304557": [500, 300],
      "2927408": [200, 100],
    },
  );
}

describe("taxaMotorizacaoSegura", () => {
  it("protege divisão por zero e valores inválidos", () => {
    expect(taxaMotorizacaoSegura(100, 0)).toBeNull();
    expect(taxaMotorizacaoSegura(100, -1)).toBeNull();
    expect(taxaMotorizacaoSegura(Number.NaN, 1000)).toBeNull();
    expect(taxaMotorizacaoSegura(100, Number.NaN)).toBeNull();
    expect(taxaMotorizacaoSegura(100, 1000)).toBeCloseTo(100, 10);
  });
});

describe("calcularBenchmarkMotorizacaoEstado", () => {
  const dados = dadosBench();

  it("média do estado = soma frota / soma pop (não média das taxas)", () => {
    // SP: (900+300)/(1000+500)*1000 = 800
    const bench = calcularBenchmarkMotorizacaoEstado(dados, "SP");
    expect(bench).not.toBeNull();
    expect(bench!.lugar.taxa).toBeCloseTo(800, 10);
    expect(bench!.lugar.veiculos).toBe(1200);
    expect(bench!.lugar.populacao).toBe(1500);
  });

  it("média nacional agregada e texto relativo", () => {
    // BR: (900+300+500+200)/(1000+500+1000+1000)*1000 = 1900/3500*1000 ≈ 542,86
    const bench = calcularBenchmarkMotorizacaoEstado(dados, "SP");
    expect(bench!.brasil.taxa).toBeCloseTo((1900 / 3500) * 1000, 10);
    expect(bench!.vsBrasil).not.toBeNull();
    expect(bench!.vsBrasil!.pct).toBeGreaterThan(0);
    expect(bench!.vsBrasil!.texto).toMatch(/acima da média de Brasil/);
  });

  it("posição entre UFs por motorização", () => {
    const sp = calcularBenchmarkMotorizacaoEstado(dados, "SP");
    const ba = calcularBenchmarkMotorizacaoEstado(dados, "BA");
    expect(sp!.posicao).toEqual({ posicao: 1, de: 3 });
    expect(ba!.posicao).toEqual({ posicao: 3, de: 3 });
    expect(sp!.hrefPosicao).toBe("#/ranking/estados?indicador=por-mil");
  });

  it("UF inexistente → null", () => {
    expect(calcularBenchmarkMotorizacaoEstado(dados, "XX")).toBeNull();
  });

  it("população zero → taxa null e sem vsBrasil", () => {
    const vazio = dadosFake(
      { "3550308": { nome: "São Paulo", uf: "SP", populacao: 0 } },
      { "3550308": [100, 50] },
      { SP: "São Paulo" },
    );
    const bench = calcularBenchmarkMotorizacaoEstado(vazio, "SP");
    expect(bench!.lugar.taxa).toBeNull();
    expect(bench!.vsBrasil).toBeNull();
    expect(bench!.posicao).toBeNull();
  });
});

describe("calcularBenchmarkMotorizacaoRegiao", () => {
  it("agrega UFs da região e posiciona entre as 5", () => {
    const municipios = JSON.parse(
      readFileSync(
        new URL("../public/data/municipios.json", import.meta.url),
        "utf8",
      ),
    ) as Municipios;
    const meta = JSON.parse(
      readFileSync(
        new URL("../public/data/meta.json", import.meta.url),
        "utf8",
      ),
    ) as Meta;
    const frota = JSON.parse(
      readFileSync(
        new URL(
          `../public/data/frota/${meta.mes_referencia}.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    ) as Frota;
    const dados: Dados = {
      meta,
      municipios,
      frota,
      topo: {
        type: "Topology",
        objects: {
          municipios: { type: "GeometryCollection", geometries: [] },
        },
        arcs: [],
      },
    };

    const sudeste = calcularBenchmarkMotorizacaoRegiao(dados, "sudeste");
    expect(sudeste).not.toBeNull();
    expect(sudeste!.escopo).toBe("regiao");
    expect(sudeste!.lugar.populacao).toBeGreaterThan(0);
    expect(sudeste!.lugar.taxa).not.toBeNull();
    expect(sudeste!.brasil.taxa).not.toBeNull();
    expect(sudeste!.posicao).not.toBeNull();
    expect(sudeste!.posicao!.de).toBe(5);
    expect(sudeste!.posicao!.posicao).toBeGreaterThanOrEqual(1);
    expect(sudeste!.posicao!.posicao).toBeLessThanOrEqual(5);
    expect(sudeste!.hrefPosicao).toBe("#/brasil");
    expect(sudeste!.vsBrasil).not.toBeNull();
  });

  it("slug inválido → null", () => {
    expect(
      calcularBenchmarkMotorizacaoRegiao(dadosBench(), "atlantida"),
    ).toBeNull();
  });
});

describe("htmlBenchmarkTerritorio", () => {
  it("omite HTML sem benchmark", () => {
    expect(htmlBenchmarkTerritorio(null)).toBe("");
  });

  it("renderiza card compacto com barras, relativo e posição", () => {
    const bench = calcularBenchmarkMotorizacaoEstado(dadosBench(), "SP");
    const html = htmlBenchmarkTerritorio(bench);
    expect(html).toContain('class="lug-bench lug-ux-moderno"');
    expect(html).toContain("Motorização frente ao Brasil");
    expect(html).toContain("acima da média nacional");
    expect(html).toContain("lug-bench-barras");
    expect(html).toContain("lug-bench-barra-lugar");
    expect(html).toContain("lug-bench-barra-br");
    expect(html).toContain("1º de 3 estados");
    expect(html).toContain("#/ranking/estados?indicador=por-mil");
    expect(html).toContain("São Paulo (SP)");
    expect(html).toContain("Média Brasil");
  });

  it("módulo importa territorio-ux-moderno.css", () => {
    const mod = readFileSync(
      new URL("./territorio-benchmark.ts", import.meta.url),
      "utf8",
    );
    expect(mod).toContain('import "./territorio-ux-moderno.css"');
    expect(mod).not.toContain('import "./style.css"');
  });

  it("abaixo da média usa −N% e texto nacional", () => {
    const bench = calcularBenchmarkMotorizacaoEstado(dadosBench(), "BA");
    const html = htmlBenchmarkTerritorio(bench);
    expect(html).toContain("abaixo da média nacional");
    expect(html).toMatch(/−\d+% abaixo da média nacional/);
  });
});
