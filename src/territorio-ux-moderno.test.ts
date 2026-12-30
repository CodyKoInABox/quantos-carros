/**
 * Polimento visual/a11y territorial: CSS dedicado, renderização,
 * divulgação progressiva e isolamento de style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CONTRASTE_AA_GRANDE,
  CONTRASTE_AA_NORMAL,
  razaoContraste,
} from "./contraste";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  calcularBenchmarkMotorizacaoEstado,
  htmlBenchmarkTerritorio,
} from "./territorio-benchmark";
import { renderizarComposicaoTerritorio } from "./territorio-composicao";
import { htmlNavPillsEstado, htmlNavPillsRegiao } from "./territorio-nav-pills";
import { htmlMaisAcoesLugar, htmlNavSecoesTerritorio } from "./territorio-ux";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("territorio-ux-moderno.css");
const bench = ler("territorio-benchmark.ts");
const composicao = ler("territorio-composicao.ts");
const pills = ler("territorio-nav-pills.ts");
const ux = ler("territorio-ux.ts");
const main = ler("main.ts");
const style = ler("style.css");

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

const dadosBench = () =>
  dadosFake(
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

const VALORES_COMP = {
  AUTOMOVEL: 564,
  MOTOCICLETA: 200,
  MOTONETA: 31,
  CAMINHONETE: 100,
  CAMINHAO: 55,
  REBOQUE: 50,
};

describe("territorio-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não toca style.css / main.ts", () => {
    expect(bench).toContain('import "./territorio-ux-moderno.css"');
    expect(composicao).toContain('import "./territorio-ux-moderno.css"');
    expect(pills).toContain('import "./territorio-ux-moderno.css"');
    expect(ux).toContain('import "./territorio-ux-moderno.css"');
    expect(bench).not.toContain('import "./style.css"');
    expect(composicao).not.toContain('import "./style.css"');
    expect(pills).not.toContain('import "./style.css"');
    expect(ux).not.toContain('import "./style.css"');
    expect(main).not.toContain("territorio-ux-moderno");
    expect(style).not.toContain("territorio-ux-moderno");
    expect(style).not.toContain("--lug-ux-anel");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre benchmark, composição, pills, mais ações, a11y e motion", () => {
    expect(css).toContain(".lug-bench.lug-ux-moderno");
    expect(css).toContain(".lug-comp.lug-ux-moderno");
    expect(css).toContain(".lug-nav-pills.lug-ux-moderno");
    expect(css).toContain(".lug-nav-secoes.lug-ux-moderno");
    expect(css).toContain(".lug-mais-acoes.lug-ux-moderno");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain(".mun-comp-mais");
    expect(css).toMatch(
      /@media print[\s\S]*\.lug-nav-pills\.lug-ux-moderno[\s\S]*display:\s*none !important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.lug-mais-acoes\.lug-ux-moderno[\s\S]*display:\s*none !important/s,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/s,
    );
  });
});

describe("renderização com marcador lug-ux-moderno", () => {
  it("benchmark usa classe moderna e preserva dados reais", () => {
    const calc = calcularBenchmarkMotorizacaoEstado(dadosBench(), "SP");
    expect(calc!.lugar.taxa).toBeCloseTo(800, 10);
    const html = htmlBenchmarkTerritorio(calc);
    expect(html).toContain('class="lug-bench lug-ux-moderno"');
    expect(html).toContain("lug-bench-barra-valor");
    expect(html).toContain("1º de 3 estados");
    expect(html).toContain("acima da média nacional");
  });

  it("composição usa legenda progressiva (principais + Ver mais)", () => {
    const html = renderizarComposicaoTerritorio(
      VALORES_COMP,
      1000,
      "estado",
      "SP",
    );
    expect(html).toContain(
      'class="composicao-frota mun-comp lug-comp lug-ux-moderno"',
    );
    expect(html).toContain("mun-comp-mais");
    expect(html).toContain("Ver mais");
    expect(html).toContain('data-mun-comp="automoveis"');
    expect(html).toContain('data-mun-comp="motos"');
    expect(html).toMatch(/mun-comp-item/g);
    expect(html.match(/mun-comp-item/g)?.length).toBe(5);
  });

  it("pills de região/estado e seções carregam lug-ux-moderno + a11y", () => {
    const regiao = htmlNavPillsRegiao("sudeste");
    expect(regiao).toContain(
      'class="lug-pilulas lug-nav-pills lug-ux-moderno"',
    );
    expect(regiao).toContain('aria-current="page"');
    expect(regiao).toContain("Sudeste");

    const estado = htmlNavPillsEstado("SP", {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
    });
    expect(estado).toContain("lug-ux-moderno");
    expect(estado).toContain('aria-current="page"');

    const secoes = htmlNavSecoesTerritorio("estado");
    expect(secoes).toContain(
      'class="mun-nav-secoes lug-nav-secoes lug-ux-moderno"',
    );
    expect(secoes).toContain('aria-pressed="false"');
    expect(secoes).not.toMatch(/href\s*=\s*["']#lug-/);
  });

  it("Mais ações empacota overflow com marcador moderno", () => {
    const html = htmlMaisAcoesLugar(['<a href="#/x">Item</a>']);
    expect(html).toContain('class="lug-mais-acoes lug-ux-moderno"');
    expect(html).toContain("Mais ações");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("data-lug-mais-acoes");
  });
});

describe("contraste AA das barras do benchmark territorial", () => {
  const claro = {
    lugar: "#0969da",
    br: "#656d76",
    trilha: "#eaeef2",
    texto: "#1f2328",
    suave: "#57606a",
    fundo: "#ffffff",
  };
  const escuro = {
    lugar: "#93c5fd",
    br: "#a3b1c2",
    trilha: "#334155",
    texto: "#e2e8f0",
    suave: "#c5d0dc",
    fundo: "#0f172a",
  };

  it("barras e tipografia passam AA no claro", () => {
    expect(razaoContraste(claro.lugar, claro.trilha)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
    expect(razaoContraste(claro.br, claro.trilha)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
    expect(razaoContraste(claro.texto, claro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.suave, claro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });

  it("barras e tipografia passam AA no escuro", () => {
    expect(razaoContraste(escuro.lugar, escuro.trilha)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
    expect(razaoContraste(escuro.br, escuro.trilha)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.suave, escuro.fundo)!).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});
