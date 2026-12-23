import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import {
  calcularRetratoBrasil,
  htmlRetratoBrasil,
  textoEquilibrioFrota,
  textoHabitantesPorVeiculo,
} from "./brasil-retrato";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";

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

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./brasil-retrato-moderno.css");
const modulo = ler("./brasil-retrato.ts");
const style = ler("./style.css");
const main = ler("./main.ts");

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
  it("renderiza título, 4 cards, KPIs e links para #/estado/:uf", () => {
    const html = htmlRetratoBrasil(calcularRetratoBrasil(dadosBase));
    expect(html).toContain("Retrato em números");
    expect(html).toContain('id="br-retrato-titulo"');
    expect(html).toContain("br-retrato-moderno");
    expect(html).toContain("br-estados-ux");
    expect(html).toContain("br-retrato-grade");
    expect(html).toContain("br-retrato-numero");
    expect(html).toContain("1 veículo para cada 1,5 habitantes");
    expect(html).toContain("br-retrato-mais");
    expect(html).toContain("Ver leitura");
    expect(html).toContain("Ver estado");
    expect(html).toContain("br-retrato-parte--carros");
    expect(html).toContain("br-retrato-parte--motos");
    expect(html).toContain("Automóveis");
    expect(html).toContain("Motos/motonetas");
    expect(html).toContain('href="#/estado/SP"');
    expect(html).toContain('href="#/estado/SC"');
    expect(html).toContain("br-retrato-link");
    expect(html).toContain('aria-labelledby="br-retrato-titulo"');
    expect(html).toContain('aria-label="Insights do panorama nacional"');
    expect(html).toContain(
      'aria-label="Participação de automóveis e de motos na frota"',
    );
    expect(
      (html.match(/br-retrato-card/g) ?? []).length,
    ).toBeGreaterThanOrEqual(4);
    // Frota SENATRAN só — nunca modelos / "Sem modelo informado".
    expect(html).not.toContain("Sem modelo informado");
  });

  it("separa carros e motos em faixas distintas no equilíbrio", () => {
    const html = htmlRetratoBrasil(calcularRetratoBrasil(dadosBase));
    const carrosIdx = html.indexOf("br-retrato-parte--carros");
    const motosIdx = html.indexOf("br-retrato-parte--motos");
    expect(carrosIdx).toBeGreaterThan(-1);
    expect(motosIdx).toBeGreaterThan(carrosIdx);
    const trechoCarros = html.slice(carrosIdx, motosIdx);
    expect(trechoCarros).toContain("Automóveis");
    expect(trechoCarros).not.toContain("Motos/motonetas");
    const trechoMotos = html.slice(motosIdx, motosIdx + 220);
    expect(trechoMotos).toContain("Motos/motonetas");
    expect(trechoMotos).not.toContain("Automóveis");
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
    expect(html).toContain("br-retrato-moderno");
    expect(html.match(/>–</g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).not.toContain("br-retrato-link");
    expect(html).not.toContain("br-retrato-equilibrio");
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

describe("CSS dedicado do Retrato do Brasil (moderno)", () => {
  it("brasil-retrato importa CSS isolado e não edita style.css/main.ts", () => {
    expect(modulo).toContain('import "./brasil-retrato-moderno.css"');
    expect(modulo).toContain('import "./brasil-estados-ux-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(main).not.toContain("brasil-retrato-moderno");
    expect(main).not.toContain("brasil-estados-ux-moderno");
    expect(style).not.toContain("brasil-retrato-moderno");
    expect(style).not.toContain("brasil-estados-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("define hierarquia, tabular-nums e respiro visual", () => {
    expect(css).toContain(".br-retrato-moderno");
    expect(css).toContain(".br-retrato-numero");
    expect(css).toContain(".br-retrato-equilibrio");
    expect(css).toContain(".br-retrato-parte--carros");
    expect(css).toContain(".br-retrato-parte--motos");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("--brt-gap");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("min-height: 44px");
  });

  it("cobre modo escuro, mobile 360px, print e reduced-motion", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 720px)");
    expect(css).toContain("@media (max-width: 900px)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    // Print: sem alvos interativos sobrando (links enxutos).
    expect(css).toMatch(
      /@media print[\s\S]*\.br-retrato-link[\s\S]*min-height:\s*0/,
    );
  });
});

describe("contraste AA do Retrato do Brasil", () => {
  const claro = {
    texto: "#1f2328",
    suave: "#57606a",
    fundo: "#ffffff",
    link: "#0969da",
  };
  const escuro = {
    texto: "#e2e8f0",
    suave: "#a3b1c2",
    fundo: "#0f172a",
    link: "#93c5fd",
  };

  it("texto, texto suave e links ≥ 4,5:1 em claro e escuro", () => {
    for (const [nome, frente, fundo] of [
      ["claro-texto", claro.texto, claro.fundo],
      ["claro-suave", claro.suave, claro.fundo],
      ["claro-link", claro.link, claro.fundo],
      ["escuro-texto", escuro.texto, escuro.fundo],
      ["escuro-suave", escuro.suave, escuro.fundo],
      ["escuro-link", escuro.link, escuro.fundo],
    ] as const) {
      const r = razaoContraste(frente, fundo);
      expect(r, nome).not.toBeNull();
      expect(r!, nome).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
    }
  });
});
