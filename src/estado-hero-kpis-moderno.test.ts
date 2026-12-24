/**
 * CSS isolado + hierarquia do hero / KPIs / dimensões em `#/estado/:uf`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import {
  htmlAcoesRapidasEstado,
  htmlKpisTerritorio,
  htmlMaisAcoesLugar,
} from "./territorio-ux";
import { agregarLugar } from "./regiao-estado";
import { ordenarTipos } from "./selecao";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./estado-hero-kpis-moderno.css");
const pagina = ler("./pagina-regiao-estado.ts");
const territorio = ler("./territorio-ux.ts");
const main = ler("./main.ts");
const style = ler("./style.css");
const munLista = ler("./municipios-estado.ts");
const munListaCss = ler("./municipios-estado-lista-moderno.css");

const dados = {
  meta: {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo", RJ: "Rio de Janeiro" },
    populacao: { ano: 2024 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
    senatran: { url: "", modificado_em: null },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
  },
  frota: {
    mes: "2026-01",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [500, 300, 150],
      "3304557": [400, 220, 120],
    },
  },
} as unknown as Dados;

const tipos = ordenarTipos(dados.meta.tipos);

describe("estado-hero-kpis-moderno.css (isolamento)", () => {
  it("é importado por pagina-regiao-estado.ts e não edita style.css/main.ts", () => {
    expect(pagina).toContain('import "./estado-hero-kpis-moderno.css"');
    expect(pagina).toContain('import "./estado-regiao-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(main).not.toContain("estado-hero-kpis-moderno");
    expect(style).not.toContain("estado-hero-kpis-moderno");
    expect(style).not.toContain("lug-hero-kpis-moderno");
    expect(style).not.toContain("--ehk-");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("escopo, tokens, tabular-nums e contraste claro/escuro", () => {
    expect(css).toContain(".lug-hero.lug-hero-kpis-moderno");
    expect(css).toContain("--ehk-anel");
    expect(css).toContain("--ehk-titulo");
    expect(css).toContain("--ehk-kpi-bg");
    expect(css).toContain("--ehk-kpi-gap");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain(".lug-hero-uf");
    expect(css).toContain(".lug-hero-regiao");
    expect(css).toContain(".mun-kpi-valor");
    expect(css).toContain(".mun-kpi-contexto");
    expect(css).toContain(".mun-kpi--frota");
    expect(css).toContain(".mun-kpi--taxa");
    expect(css).toContain(".mun-kpi--participacao");
    expect(css).toContain(".lug-perfil");
    expect(css).toContain(".subsecao");
    expect(css).toContain(".mun-acao-secundaria");
    expect(css).toContain("64rem");
    expect(css).toMatch(/\.mun-kpis[\s\S]*?repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
    expect(css).toMatch(/\.mun-kpis\s*>\s*div[\s\S]*?min-height:\s*4\.75rem/);
  });

  it("mobile 360/768: ações compactas (não stretch 50%), overflow e desktop 1440", () => {
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("@media (min-width: 1400px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toMatch(
      /\.mun-acoes-rapidas\s*>\s*\.mun-acao[\s\S]*?flex:\s*0\s+1\s+auto/,
    );
    expect(css).toMatch(
      /\.mun-acoes-rapidas\s*>\s*\.lug-mais-acoes[\s\S]*?width:\s*auto/,
    );
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--ehk-anel)");
    expect(css).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*\.mun-kpis[\s\S]*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    );
  });

  it("reduced-motion e print ocultam controles interativos", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-acoes-rapidas[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.lug-mais-acoes[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-nav-secoes[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("preserva lista compacta de municípios (PR #757)", () => {
    expect(css).not.toContain("lug-mun-comparar-capital");
    expect(css).not.toContain("lug-mun-mais");
    expect(css).not.toContain("Mostrar mais municípios");
    expect(munLista).toContain("rotuloBotaoMaisMunicipios");
    expect(munListaCss).toContain(".lug-mun-comparar-capital");
    expect(munLista).toContain(
      'import "./municipios-estado-lista-moderno.css"',
    );
  });
});

describe("markup do hero / KPIs / ações (estado)", () => {
  it("cabeçalho marca lug-hero-kpis-moderno e hierarquia UF/região", () => {
    const fn = pagina.indexOf("function secaoHeroLugar(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 2200);
    expect(bloco).toContain(
      'class="municipio-cabecalho mun-hero lug-hero lug-hero-kpis-moderno"',
    );
    expect(bloco).toContain('class="lug-hero-uf"');
    expect(bloco).toContain('class="lug-hero-regiao"');
    expect(bloco).toContain("regiaoDaUf");
    expect(bloco).toContain("htmlKpisTerritorio");
  });

  it("nav de seções renderiza como irmão de municipio-cabecalho", () => {
    const fn = pagina.indexOf("function secaoHeroLugar(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 2400);
    const fechaHeader = bloco.indexOf("`</header>`");
    const navSecoes = bloco.indexOf("htmlNavSecoesTerritorio");
    expect(fechaHeader).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(fechaHeader);
  });

  it("KPIs mantêm frota, por mil, participação e tipo com estrutura tabular", () => {
    const local = agregarLugar(dados, ["SP"]);
    const brasil = agregarLugar(dados, null);
    const html = htmlKpisTerritorio(local, brasil, dados.frota.colunas, tipos);
    expect(html).toContain('class="resumo mun-kpis"');
    expect(html).toContain("Frota total");
    expect(html).toContain("Veículos por 1.000 hab.");
    expect(html).toContain("Participação no Brasil");
    expect(html).toContain("Tipo predominante");
    expect(html).toContain("mun-kpi--frota");
    expect(html).toContain("mun-kpi--taxa");
    expect(html).toContain("mun-kpi--participacao");
    expect(html).toContain('class="mun-kpi-valor"');
    expect(html).toContain('class="mun-kpi-contexto"');
    expect(html).toContain("da frota nacional");
  });

  it("Mais ações é secundária; Ver no mapa permanece destaque", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    try {
      const html = htmlAcoesRapidasEstado("SP", "São Paulo");
      expect(html).toContain("mun-acao-destaque");
      expect(html).toContain("Ver no mapa");
      expect(html).toContain(">Rankings</a>");
      expect(html).toContain("mun-acao-secundaria lug-mais-acoes-btn");
      expect(html).toContain("Mais ações");
      expect(html.indexOf("Ver no mapa")).toBeLessThan(
        html.indexOf("Mais ações"),
      );

      const menu = htmlMaisAcoesLugar([
        '<a class="lug-mais-acoes-ctrl" href="#/pesquisa">Pesquisar</a>',
      ]);
      expect(menu).toContain("mun-acao-secundaria lug-mais-acoes-btn");
      expect(territorio).toContain(
        'class="mun-acao mun-acao-secundaria lug-mais-acoes-btn"',
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
