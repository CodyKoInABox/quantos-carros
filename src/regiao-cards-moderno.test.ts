/**
 * CSS dedicado + markup da hierarquia visual de `#/regiao/:slug`
 * (KPIs, lista de estados na coluna 64rem, atalhos secundários recolhidos).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  botaoEstadoAleatorioRegiao,
  botaoSortearDueloEstadosRegiao,
  type AgregadoLugar,
} from "./regiao-estado";
import { ordenarTipos, type Tipo } from "./selecao";
import { htmlKpisTerritorio } from "./territorio-ux";

const tiposKpi = ordenarTipos([
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "CAMINHAO", rotulo: "Caminhão" },
] as Tipo[]);

const frotaColunasKpi = ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"];

function agregadoKpi(
  parcial: Partial<AgregadoLugar> & { colunas: number[] },
): AgregadoLugar {
  return {
    total: parcial.total ?? parcial.colunas[0] ?? 0,
    populacao: parcial.populacao ?? 1000,
    municipios: parcial.municipios ?? 10,
    lista: parcial.lista ?? [],
    colunas: parcial.colunas,
  };
}

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("regiao-cards-moderno.css");
const pagina = ler("pagina-regiao-estado.ts");
const territorio = ler("territorio-ux.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("regiao-cards-moderno.css (isolamento)", () => {
  it("é importado só pela página de região/estado e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./regiao-cards-moderno.css"');
    expect(main).not.toContain("regiao-cards-moderno");
    expect(style).not.toContain("regiao-cards-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(pagina).not.toContain('import "./style.css"');
  });

  it("cobre KPIs, estados, details, escuro, 360px, 64rem, print e motion", () => {
    expect(css).toContain(".lug-pagina-regiao");
    expect(css).toContain(".lug-rc");
    expect(css).toContain(".lug-rc-estados");
    expect(css).toContain(".mun-kpi-valor");
    expect(css).toContain(".mun-kpi-contexto");
    expect(css).toContain(".mun-kpi--participacao");
    expect(css).toContain(".mun-kpi--frota");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("font-feature-settings");
    expect(css).toContain(".rc-mais");
    expect(css).toContain(".lug-estados-mais");
    expect(css).toContain(".lug-estados-mais-corpo");
    expect(css).toContain(".rp-secao");
    expect(css).toContain(":focus-visible");
    expect(css).toContain(":focus:not(:focus-visible)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 64rem)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("print-color-adjust: exact");
    expect(css).toContain("overflow-x: clip");
    expect(css).toMatch(/max-width:\s*min\(64rem,\s*100%\)/);
  });

  it("hierarquia nome → frota → per capita e links evidentes", () => {
    expect(css).toContain('data-rotulo="Por 1.000 hab."');
    expect(css).toContain("td.num:nth-of-type(1)");
    expect(css).toContain("--rc-link");
    expect(css).toMatch(
      /\.lug-tabela-estados tbody th a[\s\S]*?text-decoration:\s*underline/,
    );
    expect(css).toMatch(/td\.num:nth-of-type\(1\)[\s\S]*?font-weight:\s*700/);
    expect(css).toMatch(
      /data-rotulo="Por 1\.000 hab\."[\s\S]*?font-weight:\s*650/,
    );
  });
});

describe("markup região: KPIs com hierarquia", () => {
  it("htmlKpisTerritorio marca frota, participação e contexto nacional", () => {
    const html = htmlKpisTerritorio(
      agregadoKpi({
        colunas: [200, 50, 120, 30],
        total: 200,
        populacao: 500,
        municipios: 100,
      }),
      agregadoKpi({
        colunas: [1000, 600, 300, 100],
        total: 1000,
        populacao: 5000,
        municipios: 5570,
      }),
      frotaColunasKpi,
      tiposKpi,
    );
    expect(html).toContain('class="mun-kpi mun-kpi--frota"');
    expect(html).toContain('class="mun-kpi mun-kpi--taxa"');
    expect(html).toContain('class="mun-kpi mun-kpi--participacao"');
    expect(html).toContain('class="mun-kpi mun-kpi--tipo"');
    expect(html).toContain('class="mun-kpi-valor"');
    expect(html).toContain('class="mun-kpi-contexto"');
    expect(html).toContain("da frota nacional");
    expect(html).toContain("Participação no Brasil");
    expect(html).toContain("20,0%");
    expect(territorio).toContain("mun-kpi--participacao");
  });
});

describe("markup região: estados + atalhos recolhidos", () => {
  it("página marca lug-pagina-regiao / lug-rc e recolhe atalhos secundários", () => {
    expect(pagina).toContain(
      'container.classList.toggle("lug-pagina-regiao", lugar.tipo === "regiao")',
    );
    expect(pagina).toContain(
      'container.classList.toggle("lug-rc", lugar.tipo === "regiao")',
    );
    expect(pagina).toContain("lug-estados lug-rc-estados");
    expect(pagina).toContain("htmlAtalhosSecundariosEstadosRegiao");
    expect(pagina).toContain('class="lug-estados-mais rc-mais"');
    expect(pagina).toContain("Mais atalhos");
    expect(pagina).toContain("lug-estados-mais-corpo");
    expect(pagina).toContain('data-rotulo="Por 1.000 hab."');
    // Primários continuam visíveis; aleatório/duelo só via helper recolhido.
    const idxSecao = pagina.indexOf("function secaoEstadosRegiao");
    const bloco = pagina.slice(idxSecao, idxSecao + 900);
    expect(bloco).toContain("seletorOrdemEstadosRegiao");
    expect(bloco).toContain("linkAtalhoCompararEstados");
    expect(bloco).toContain("htmlAtalhosSecundariosEstadosRegiao");
    expect(bloco).not.toContain("botaoEstadoAleatorioRegiao(c.lugar.ufs) +");
  });

  it("botões secundários ainda existem (dentro do details)", () => {
    const aleatorio = botaoEstadoAleatorioRegiao(["SP", "RJ", "MG"]);
    const duelo = botaoSortearDueloEstadosRegiao(["SP", "RJ", "MG"]);
    expect(aleatorio).toContain("data-lug-est-aleatorio");
    expect(aleatorio).toContain("rp-ux-controle");
    expect(duelo).toContain("data-lug-est-duelo");
    expect(duelo).toContain("rp-ux-controle");
  });
});

describe("contraste AA dos tokens tipográficos (região cards)", () => {
  it("texto, suave e link passam AA no claro e no escuro", () => {
    expect(razaoContraste("#1f2328", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#57606a", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#0969da", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#e2e8f0", "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#a3b1c2", "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#93c5fd", "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});
