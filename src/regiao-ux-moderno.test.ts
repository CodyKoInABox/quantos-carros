/**
 * CSS dedicado regiao-ux-moderno + markup de cartões / a11y / contraste
 * na coluna centralizada de 64rem.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  htmlCartaoOutroEstadoRegiao,
  htmlMetasSecundariasEstadoRegiao,
  botaoEstadoAleatorioRegiao,
  botaoSortearDueloEstadosRegiao,
} from "./regiao-estado";
import {
  htmlCartaoRegiaoParecida,
  htmlListaRegioesParecidas,
  htmlMetasSecundariasRegiao,
} from "./regioes-parecidas";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("regiao-ux-moderno.css");
const regioes = ler("regioes-parecidas.ts");
const estado = ler("regiao-estado.ts");
const base = ler("regiao-estado-base.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("regiao-ux-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não toca style.css / main.ts", () => {
    expect(regioes).toContain('import "./regiao-ux-moderno.css"');
    expect(estado).toContain('import "./regiao-ux-moderno.css"');
    expect(base).toContain('import "./regiao-ux-moderno.css"');
    expect(regioes).toContain('import "./parecidas-moderno.css"');
    expect(main).not.toContain("regiao-ux-moderno");
    expect(style).not.toContain("regiao-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre tabular-nums, foco, 360px, 64rem, escuro, print e reduced-motion", () => {
    expect(css).toContain("tabular-nums");
    expect(css).toContain("font-feature-settings");
    expect(css).toContain(".rp-item");
    expect(css).toContain(".rp-mais");
    expect(css).toContain(".rp-metas");
    expect(css).toContain(".rp-ux-controle");
    expect(css).toContain(".lug-outros-estados");
    expect(css).toContain(".lug-resumo-texto");
    expect(css).toContain(":focus-visible");
    expect(css).toContain(":focus:not(:focus-visible)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 64rem)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("print-color-adjust: exact");
    expect(css).toContain("overflow-x: clip");
    expect(css).toMatch(/max-width:\s*min\(64rem,\s*100%\)/);
  });

  it("grade equilibrada e links evidentes (nome → frota)", () => {
    expect(css).toContain("--rx-link");
    expect(css).toMatch(
      /grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(min\(100%,\s*16\.5rem\),\s*1fr\)\)/,
    );
    expect(css).toMatch(/\.pp-nome[\s\S]*?text-decoration:\s*underline/);
    expect(css).toMatch(/\.rp-metrica strong[\s\S]*?font-weight:\s*750/);
  });
});

describe("contraste AA dos tokens tipográficos", () => {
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

describe("markup regiões parecidas (renderização + a11y)", () => {
  it("htmlMetasSecundariasRegiao usa details e escapa HTML", () => {
    expect(htmlMetasSecundariasRegiao([])).toBe("");
    const html = htmlMetasSecundariasRegiao([
      { rotulo: "População <x>", valor: "1 & 2" },
    ]);
    expect(html).toContain('class="pp-mais rp-mais"');
    expect(html).toContain("<summary>Mais números</summary>");
    expect(html).toContain('class="pp-metas rp-metas"');
    expect(html).toContain("População &lt;x&gt;");
    expect(html).toContain("1 &amp; 2");
  });

  it("htmlCartaoRegiaoParecida destaca frota e esconde metas sob demanda", () => {
    const html = htmlCartaoRegiaoParecida(
      { slug: "sul", nome: "Sul" },
      "25 mi",
      {
        metasSecundarias: [
          { rotulo: "População", valor: "30 mi" },
          { rotulo: "Municípios", valor: "1.191" },
        ],
      },
    );
    expect(html).toContain('class="pp-item rp-item rp-ux"');
    expect(html).toContain('href="#/regiao/sul"');
    expect(html).toContain("Frota total <strong>25 mi</strong>");
    expect(html).toContain("<summary>Mais números</summary>");
    expect(html).toContain("População");
    expect(html).toContain("30 mi");
    expect(html).toContain("1.191");
  });

  it("htmlListaRegioesParecidas propaga metas e lista vazia some", () => {
    expect(htmlListaRegioesParecidas([])).toBe("");
    const html = htmlListaRegioesParecidas([
      {
        slug: "norte",
        nome: "Norte",
        frotaFormatada: "5 mi",
        metasSecundarias: [{ rotulo: "População", valor: "18 mi" }],
      },
    ]);
    expect(html).toContain('class="pp-lista"');
    expect(html).toContain("rp-mais");
    expect(html).toContain("18 mi");
  });
});

describe("markup outros estados / controles (região)", () => {
  it("htmlCartaoOutroEstadoRegiao: frota visível, metas sob demanda, links reais", () => {
    const html = htmlCartaoOutroEstadoRegiao(
      {
        uf: "PR",
        nome: "Paraná",
        hash: "#/estado/PR",
        hashComparar: "#/comparar/estados?itens=SC,PR",
      },
      "5.432.100",
      [
        { rotulo: "População", valor: "11.000.000" },
        { rotulo: "Veículos/1.000 hab.", valor: "493,8" },
      ],
    );
    expect(html).toContain('class="pp-item rp-ux"');
    expect(html).toContain('href="#/estado/PR"');
    expect(html).toContain('href="#/comparar/estados?itens=SC,PR"');
    expect(html).toContain("Frota total <strong>5.432.100</strong>");
    expect(html).toContain("<summary>Mais números</summary>");
    expect(html).toContain("População");
    expect(html).toContain("493,8");
    expect(html).toContain("Veículos/1.000 hab.");
    expect(html).not.toContain('<dl class="pp-metas">');
  });

  it("htmlMetasSecundariasEstadoRegiao vazio não rende nada", () => {
    expect(htmlMetasSecundariasEstadoRegiao([])).toBe("");
  });

  it("botões secundários carregam rp-ux-controle (ocultos em print)", () => {
    const aleatorio = botaoEstadoAleatorioRegiao(["SP", "RJ"]);
    const duelo = botaoSortearDueloEstadosRegiao(["SP", "RJ"]);
    expect(aleatorio).toContain("rp-ux-controle");
    expect(aleatorio).toContain('aria-label="Estado aleatório desta região"');
    expect(duelo).toContain("rp-ux-controle");
    expect(duelo).toContain('aria-label="Sortear duelo entre dois estados"');
  });
});

describe("página de região/estado usa os helpers modernos", () => {
  const pagina = ler("pagina-regiao-estado.ts");

  it("cartões e metas secundárias passam por helpers dedicados", () => {
    expect(pagina).toContain("htmlCartaoOutroEstadoRegiao");
    expect(pagina).toContain("htmlListaRegioesParecidas");
    expect(pagina).toContain("metasSecundarias");
    expect(pagina).toContain("População");
    expect(pagina).toContain("Veículos/1.000 hab.");
  });
});
