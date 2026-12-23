/**
 * CSS isolado municipio-mm-moderno: blocos de marcas/modelos do município,
 * enriquecimento MM e UX de modelos da marca — renderização, a11y e
 * isolamento de style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CONTRASTE_AA_GRANDE,
  CONTRASTE_AA_NORMAL,
  razaoContraste,
} from "./contraste";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  htmlCelulaParticipacaoMarca,
  htmlControlesBuscaModelosMarca,
  parDueloTopModelosMarca,
} from "./marca-modelos-ux";
import {
  htmlResumoConcentracaoMm,
  resumoConcentracaoMm,
} from "./mm-enriquecido";
import {
  TOP_MARCAS_MUN,
  TOP_MODELOS_MUN,
  htmlNotaMmMunRecolhida,
  secaoMarcasModelosPlaceholder,
  topsMmMunicipio,
} from "./municipio-mm";
import type { Marca, Modelo } from "./mm";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("municipio-mm-moderno.css");
const munMm = ler("municipio-mm.ts");
const enriquecido = ler("mm-enriquecido.ts");
const modelosUx = ler("marca-modelos-ux.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("municipio-mm-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não toca style.css / main.ts", () => {
    expect(munMm).toContain('import "./municipio-mm-moderno.css"');
    expect(enriquecido).toContain('import "./municipio-mm-moderno.css"');
    expect(modelosUx).toContain('import "./municipio-mm-moderno.css"');
    expect(munMm).not.toContain('import "./style.css"');
    expect(enriquecido).not.toContain('import "./style.css"');
    expect(modelosUx).not.toContain('import "./style.css"');
    expect(style).not.toContain("municipio-mm-moderno");
    expect(main).not.toContain("municipio-mm-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre escopo, tabular-nums, foco, 360px, escuro, motion e print", () => {
    expect(css).toContain(".mm-cidade-moderno");
    expect(css).toContain("[data-mun-mm-marcas]");
    expect(css).toContain("[data-mun-mm-modelos]");
    expect(css).toContain("[data-mm-modelos-secao]");
    expect(css).toContain(".mm-concentracao");
    expect(css).toContain(".lista-completa");
    expect(css).toContain(".mun-mm-nota-recolhida");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("--mmm-barra");
    expect(css).toContain("--mmm-trilha");
  });

  it("esconde controles secundários na impressão", () => {
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toContain(".mun-mm-controles");
    expect(print).toContain(".mm-modelos-busca-controles");
    expect(print).toContain(".rm-csv");
    expect(print).toContain(".br-ordenar");
    expect(print).toContain(".mm-duelo-top");
    expect(print).toContain("display: none !important");
  });
});

describe("contraste AA dos tokens MM moderno", () => {
  const claro = {
    texto: "#1f2328",
    suave: "#57606a",
    barra: "#c2410c",
    trilha: "#eaeef2",
    fundo: "#ffffff",
  };
  const escuro = {
    texto: "#e2e8f0",
    suave: "#94a3b8",
    barra: "#fb923c",
    trilha: "#334155",
    fundo: "#0f172a",
  };

  it("texto × fundo ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste(claro.texto, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.suave, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.suave, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });

  it("barra × trilha ≥ 3:1 (gráfico) no claro e no escuro", () => {
    expect(razaoContraste(claro.barra, claro.trilha)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
    expect(razaoContraste(escuro.barra, escuro.trilha)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
  });
});

describe("renderização — placeholder e divulgação progressiva", () => {
  it("placeholder marca mm-cidade-moderno", () => {
    const html = secaoMarcasModelosPlaceholder("3550308");
    expect(html).toContain('class="mm-cidade mm-cidade-moderno"');
    expect(html).toContain('data-mm-codigo="3550308"');
    expect(html).toContain('aria-busy="true"');
  });

  it("htmlNotaMmMunRecolhida escapa o resumo e embute o corpo", () => {
    const html = htmlNotaMmMunRecolhida(
      "Sobre <script>alert(1)</script>",
      "Clique para ordenar.",
    );
    expect(html).toContain('class="mun-mm-nota-recolhida"');
    expect(html).toContain("<summary>");
    expect(html).toContain("mun-mm-nota-corpo");
    expect(html).toContain("Clique para ordenar.");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("municipio-mm usa nota recolhida após a lista completa", () => {
    expect(munMm).toContain("htmlNotaMmMunRecolhida");
    expect(munMm).toContain("mun-mm-nota-recolhida");
    expect(munMm).toContain("Sobre a ordenação e o CSV");
    expect(munMm).toContain('data-lista="marcas"');
    expect(munMm).toContain('data-lista="modelos"');
    const marcas = munMm.indexOf("function secaoMarcas(");
    const modelos = munMm.indexOf("function secaoModelos(");
    expect(marcas).toBeGreaterThan(-1);
    expect(modelos).toBeGreaterThan(-1);
    const blocoMarcas = munMm.slice(marcas, modelos);
    expect(blocoMarcas.indexOf("lista-completa")).toBeLessThan(
      blocoMarcas.indexOf("htmlNotaMmMunRecolhida"),
    );
  });
});

describe("topsMmMunicipio + ?com_modelo=1 (divulgação progressiva)", () => {
  const marca = (id: number, slug: string, total = 1000): Marca =>
    ({
      id,
      nome: slug,
      slug,
      grupo: "veiculo",
      total,
      arquivo: -1,
    }) as Marca;

  const modelo = (
    id: number,
    marcaId: number,
    slug: string,
    total = 100,
    nome = slug,
  ): Modelo =>
    ({
      id,
      marca: marcaId,
      nome,
      slug,
      grupo: "veiculo",
      total,
    }) as Modelo;

  const indice = {
    marcas: [marca(0, "fiat"), marca(1, "toyota")],
    modelos: [
      modelo(0, 0, "uno"),
      modelo(1, 0, SLUG_SEM_MODELO_INFORMADO, 200, NOME_SEM_MODELO_INFORMADO),
      modelo(2, 1, "corolla"),
    ],
  };

  const somados = [
    { modelo: 0, qtd: 50, idade: 10 },
    { modelo: 1, qtd: 100, idade: null },
    { modelo: 2, qtd: 40, idade: 8 },
  ];

  it("comModelo omite Sem modelo informado e limita o top", () => {
    const tops = topsMmMunicipio(indice, somados, { comModelo: true });
    expect(tops.todosModelos.every((m) => m.id !== 1)).toBe(true);
    expect(tops.nModelos).toBe(2);
    expect(tops.modelos.length).toBeLessThanOrEqual(TOP_MODELOS_MUN);
    expect(tops.marcas.length).toBeLessThanOrEqual(TOP_MARCAS_MUN);
    expect(tops.totalModelos).toBe(90);
  });

  it("sem comModelo ainda inclui Sem modelo informado", () => {
    const tops = topsMmMunicipio(indice, somados);
    expect(tops.todosModelos.some((m) => m.id === 1)).toBe(true);
    expect(tops.totalModelos).toBe(190);
  });
});

describe("mm-enriquecido + marca-modelos-ux (HTML escaneável)", () => {
  it("resumo de concentração usa classes do CSS moderno", () => {
    const conc = resumoConcentracaoMm(
      [
        { codigo: "3550308", nome: "São Paulo", uf: "SP", qtd: 80 },
        { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ", qtd: 20 },
      ],
      100,
    );
    const html = htmlResumoConcentracaoMm(conc, { rotuloAlvo: "marca" });
    expect(html).toContain('class="mm-concentracao"');
    expect(html).toContain("mm-concentracao-titulo");
    expect(html).toContain("mm-concentracao-resumo");
    expect(html).toContain("data-mm-concentracao");
  });

  it("célula de participação e busca de modelos ficam com barras/tabular", () => {
    const cel = htmlCelulaParticipacaoMarca("25,0%", 25, 100);
    expect(cel).toContain("rm-barra-inline");
    expect(cel).toContain('style="width:25.0%"');
    expect(cel).toContain("rm-valor-num");

    const busca = htmlControlesBuscaModelosMarca(9);
    expect(busca).toContain("mm-modelos-busca-controles");
    expect(busca).toContain('type="search"');
    expect(css).toMatch(
      /\.mm-modelos-busca-controles[\s\S]*?min-height:\s*44px/,
    );
  });

  it("duelo ignora Sem modelo informado", () => {
    const par = parDueloTopModelosMarca([
      {
        id: SLUG_SEM_MODELO_INFORMADO,
        nome: NOME_SEM_MODELO_INFORMADO,
        qtd: 900,
      },
      { id: "gol", nome: "Gol", qtd: 500 },
      { id: "fox", nome: "Fox", qtd: 300 },
    ]);
    expect(par?.a.id).toBe("gol");
    expect(par?.b.id).toBe("fox");
  });
});
