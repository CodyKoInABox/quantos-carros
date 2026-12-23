import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import {
  calcularRetratoBrasil,
  htmlRetratoBrasil,
  textoEquilibrioFrota,
  textoHabitantesPorVeiculo,
} from "./brasil-retrato";

const dadosBase = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      PR: "Paraná",
      SC: "Santa Catarina",
      BA: "Bahia",
      AM: "Amazonas",
    },
    populacao: { ano: 2026 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
      { coluna: "MOTONETA", rotulo: "Motoneta" },
    ],
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 400 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 100 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 600 },
    "1302603": { nome: "Manaus", uf: "AM", populacao: 700 },
  },
  frota: {
    mes: "2026-10",
    // TOTAL, AUTOMOVEL, MOTOCICLETA, MOTONETA
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "MOTONETA"],
    municipios: {
      "3550308": [800, 500, 200, 20],
      "3509502": [300, 200, 50, 10],
      "3304557": [400, 250, 60, 5],
      "4106902": [500, 300, 100, 15],
      "4205407": [150, 80, 40, 5],
      "2927408": [300, 100, 150, 20],
      "1302603": [200, 60, 120, 10],
    },
  },
} as unknown as Dados;

describe("calcularRetratoBrasil", () => {
  it("calcula habitantes por veículo a partir da população e frota reais", () => {
    const r = calcularRetratoBrasil(dadosBase);
    // pop 4100 / frota 2650 ≈ 1,547 → 1,5
    expect(r.habitantesPorVeiculo).toBeCloseTo(4100 / 2650, 6);
    expect(textoHabitantesPorVeiculo(r.habitantesPorVeiculo)).toBe(
      "1 veículo para cada 1,5 habitantes",
    );
  });

  it("calcula percentuais de automóveis e motos/motonetas", () => {
    const r = calcularRetratoBrasil(dadosBase);
    // autos 1490; motos 720+85=805; total 2650
    expect(r.pctAutomoveis).toBeCloseTo((1490 / 2650) * 100, 6);
    expect(r.pctMotos).toBeCloseTo((805 / 2650) * 100, 6);
    const texto = textoEquilibrioFrota(r.pctAutomoveis, r.pctMotos);
    expect(texto).toMatch(
      /^Automóveis somam .+ da frota e motos\/motonetas .+$/,
    );
    expect(texto).toContain("%");
  });

  it("escolhe o estado com maior frota e a participação nacional", () => {
    const r = calcularRetratoBrasil(dadosBase);
    expect(r.maiorFrota?.uf).toBe("SP");
    expect(r.maiorFrota?.nome).toBe("São Paulo");
    expect(r.maiorFrota?.total).toBe(1100);
    expect(r.maiorFrota?.pct).toBeCloseTo((1100 / 2650) * 100, 6);
  });

  it("escolhe o estado com maior motorização (veículos por 1.000 hab.)", () => {
    const r = calcularRetratoBrasil(dadosBase);
    // SC: 150/100*1000 = 1500; PR: 500/400*1000 = 1250; SP: 1100/1500*1000 ≈ 733
    expect(r.maiorMotorizacao?.uf).toBe("SC");
    expect(r.maiorMotorizacao?.porMil).toBeCloseTo(1500, 6);
  });

  it("trata frota zero com segurança", () => {
    const dados: Dados = {
      ...dadosBase,
      frota: {
        ...dadosBase.frota,
        municipios: {
          "3550308": [0, 0, 0, 0],
          "3509502": [0, 0, 0, 0],
          "3304557": [0, 0, 0, 0],
          "4106902": [0, 0, 0, 0],
          "4205407": [0, 0, 0, 0],
          "2927408": [0, 0, 0, 0],
          "1302603": [0, 0, 0, 0],
        },
      },
    };
    const r = calcularRetratoBrasil(dados);
    expect(r.habitantesPorVeiculo).toBeNull();
    expect(r.pctAutomoveis).toBeNull();
    expect(r.pctMotos).toBeNull();
    expect(r.maiorFrota).toBeNull();
    expect(r.maiorMotorizacao).toBeNull();
  });

  it("trata população zero: sem habitantes/veículo nem motorização", () => {
    const dados: Dados = {
      ...dadosBase,
      municipios: {
        "3550308": { nome: "São Paulo", uf: "SP", populacao: 0 },
        "3509502": { nome: "Campinas", uf: "SP", populacao: 0 },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 0 },
        "4106902": { nome: "Curitiba", uf: "PR", populacao: 0 },
        "4205407": { nome: "Florianópolis", uf: "SC", populacao: 0 },
        "2927408": { nome: "Salvador", uf: "BA", populacao: 0 },
        "1302603": { nome: "Manaus", uf: "AM", populacao: 0 },
      },
    };
    const r = calcularRetratoBrasil(dados);
    expect(r.habitantesPorVeiculo).toBeNull();
    expect(r.pctAutomoveis).not.toBeNull();
    expect(r.maiorFrota?.uf).toBe("SP");
    expect(r.maiorMotorizacao).toBeNull();
  });

  it("trata municípios vazios", () => {
    const dados: Dados = {
      ...dadosBase,
      municipios: {},
      frota: { ...dadosBase.frota, municipios: {} },
    };
    const r = calcularRetratoBrasil(dados);
    expect(r.habitantesPorVeiculo).toBeNull();
    expect(r.pctAutomoveis).toBeNull();
    expect(r.pctMotos).toBeNull();
    expect(r.maiorFrota).toBeNull();
    expect(r.maiorMotorizacao).toBeNull();
  });

  it("soma MOTONETA junto com MOTOCICLETA no equilíbrio", () => {
    const soMotos: Dados = {
      ...dadosBase,
      frota: {
        ...dadosBase.frota,
        municipios: {
          "3550308": [100, 0, 60, 40],
          "3509502": [0, 0, 0, 0],
          "3304557": [0, 0, 0, 0],
          "4106902": [0, 0, 0, 0],
          "4205407": [0, 0, 0, 0],
          "2927408": [0, 0, 0, 0],
          "1302603": [0, 0, 0, 0],
        },
      },
    };
    const r = calcularRetratoBrasil(soMotos);
    expect(r.pctAutomoveis).toBe(0);
    expect(r.pctMotos).toBe(100);
  });
});

describe("htmlRetratoBrasil", () => {
  it("renderiza título, 4 cards e links para #/estado/:uf", () => {
    const html = htmlRetratoBrasil(calcularRetratoBrasil(dadosBase));
    expect(html).toContain("Retrato em números");
    expect(html).toContain('id="br-retrato-titulo"');
    expect(html).toContain("br-retrato-grade");
    expect(html).toContain("1 veículo para cada 1,5 habitantes");
    expect(html).toContain("Automóveis somam");
    expect(html).toContain("motos/motonetas");
    expect(html).toContain('href="#/estado/SP"');
    expect(html).toContain('href="#/estado/SC"');
    expect(html).toContain("br-retrato-link");
    expect(
      (html.match(/br-retrato-card/g) ?? []).length,
    ).toBeGreaterThanOrEqual(4);
  });

  it("mostra – quando não há dados", () => {
    const html = htmlRetratoBrasil({
      habitantesPorVeiculo: null,
      pctAutomoveis: null,
      pctMotos: null,
      maiorFrota: null,
      maiorMotorizacao: null,
    });
    expect(html).toContain("Retrato em números");
    expect(html.match(/>–</g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).not.toContain("br-retrato-link");
  });
});

describe("textoHabitantesPorVeiculo", () => {
  it("rejeita valores inválidos", () => {
    expect(textoHabitantesPorVeiculo(null)).toBeNull();
    expect(textoHabitantesPorVeiculo(0)).toBeNull();
    expect(textoHabitantesPorVeiculo(-1)).toBeNull();
    expect(textoHabitantesPorVeiculo(Number.NaN)).toBeNull();
  });
});
