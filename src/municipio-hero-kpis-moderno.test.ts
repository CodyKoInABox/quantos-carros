/**
 * CSS isolado + hierarquia do hero / KPIs / ações rápidas em `#/municipio`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import {
  htmlAcoesRapidasMunicipio,
  htmlKpisMunicipio,
  htmlMaisAcoesMunicipio,
} from "./municipio";
import { ordenarTipos } from "./selecao";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./municipio-hero-kpis-moderno.css");
const modulo = ler("./municipio.ts");
const main = ler("./main.ts");
const style = ler("./style.css");

const dados = {
  meta: {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo" },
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
    "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
  },
  frota: {
    mes: "2026-01",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [500, 300, 150],
      "3509502": [200, 80, 100],
    },
  },
} as unknown as Dados;

const tipos = ordenarTipos(dados.meta.tipos);

describe("municipio-hero-kpis-moderno.css (isolamento)", () => {
  it("é importado por municipio.ts e não edita style.css/main.ts", () => {
    expect(modulo).toContain('import "./municipio-hero-kpis-moderno.css"');
    expect(modulo).toContain('import "./municipio-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(main).not.toContain("municipio-hero-kpis-moderno");
    expect(style).not.toContain("municipio-hero-kpis-moderno");
    expect(style).not.toContain("mun-hero-kpis-moderno");
    expect(style).not.toContain("--mhk-");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("escopo, tokens, tabular-nums e contraste claro/escuro", () => {
    expect(css).toContain(".mun-hero.mun-hero-kpis-moderno");
    expect(css).toContain("#pagina-municipio .mun-hero.mun-hero-kpis-moderno");
    expect(css).toContain("--mhk-anel");
    expect(css).toContain("--mhk-titulo");
    expect(css).toContain("--mhk-kpi-bg");
    expect(css).toContain("--mhk-kpi-destaque");
    expect(css).toContain("--mhk-kpi-gap");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("lining-nums");
    expect(css).toMatch(/font-feature-settings:\s*"tnum"\s+1/);
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain(".mun-acao-secundaria");
    expect(css).toContain(".municipio-titulo");
    expect(css).toContain(".mun-kpis");
    expect(css).toContain(".mun-acoes-rapidas");
  });

  it("hierarquia dos KPIs principais na coluna 64rem", () => {
    expect(css).toContain("max-width: 64rem");
    expect(css).toContain("--mhk-kpi-gap");
    expect(css).toMatch(
      /\.mun-kpis\s*>\s*div:nth-child\(-n\s*\+\s*2\)[\s\S]*?--mhk-kpi-destaque/,
    );
    expect(css).toMatch(
      /\.mun-kpis\s+dd[\s\S]*?font-variant-numeric:\s*tabular-nums\s+lining-nums/,
    );
    expect(css).toContain("border-bottom:");
  });

  it("mobile 360/768: ações compactas (não stretch 50%), overflow e desktop 1440", () => {
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("@media (min-width: 1400px)");
    expect(css).toContain("overflow-x: clip");
    // Override do stretch 50% do mobile-polish / style.css
    expect(css).toMatch(
      /\.mun-acoes-rapidas\s*>\s*\.mun-acao[\s\S]*?flex:\s*0\s+1\s+auto/,
    );
    expect(css).toMatch(
      /\.mun-acoes-rapidas\s*>\s*\.mun-mais-wrap[\s\S]*?width:\s*auto/,
    );
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--mhk-anel)");
  });

  it("orientação Explorar: 64rem, escuro, 360px e print escondem atalhos", () => {
    expect(css).toContain(".mun-orientacao");
    expect(css).toContain(".mun-descoberta");
    expect(css).toContain(".mun-descoberta-atalho");
    expect(css).toContain(".mun-descoberta-rotulo");
    expect(css).toContain("max-width: min(64rem, 100%)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*?\.mun-orientacao[\s\S]*?overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-descoberta[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("reduced-motion e print ocultam controles interativos", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-acoes-rapidas[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-mais-wrap[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-nav-secoes[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("não toca divulgação progressiva de tipos/grupos (PR #754)", () => {
    expect(css).not.toContain("mun-tabela-tipos");
    expect(css).not.toContain("Ver mais");
    expect(css).not.toContain("mun-tipos-mais");
    expect(css).not.toContain("composicao");
    expect(css).not.toContain("mun-comp");
  });
});

describe("markup do hero / KPIs / ações", () => {
  it("cabeçalho marca mun-hero-kpis-moderno", () => {
    expect(modulo).toContain(
      'class="municipio-cabecalho mun-hero mun-hero-kpis-moderno"',
    );
  });

  it("orientação (breadcrumb + Explorar) vem antes do topo; nav fora do header", () => {
    const fn = modulo.indexOf("function secaoCabecalho(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = modulo.slice(fn, fn + 1800);
    expect(bloco).toContain("htmlOrientacaoMunicipio");
    const orIdx = bloco.indexOf("htmlOrientacaoMunicipio");
    const idIdx = bloco.indexOf("mun-hero-identidade");
    const acoesIdx = bloco.indexOf("htmlAcoesRapidasMunicipio");
    const fechaHeader = bloco.indexOf("`</header>`");
    const navSecoes = bloco.indexOf("htmlNavSecoesMunicipio()");
    expect(orIdx).toBeGreaterThan(-1);
    expect(orIdx).toBeLessThan(idIdx);
    expect(acoesIdx).toBeGreaterThan(idIdx);
    expect(fechaHeader).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(fechaHeader);
  });

  it("KPIs mantêm frota, por mil, posição e tipo com estrutura tabular", () => {
    const html = htmlKpisMunicipio(dados, "3550308", tipos);
    expect(html).toContain('class="resumo mun-kpis"');
    expect(html).toContain("Frota total");
    expect(html).toContain("Veículos/1.000 hab.");
    expect(html).toContain("Posição Brasil / UF");
    expect(html).toContain("Principal tipo");
    expect(html).toContain('class="mun-kpi-posicoes"');
    expect(html).toContain('class="mun-kpi-pos-valor"');
  });

  it("Comparar e Mais ações são secundárias; Favoritar e mapa permanecem primárias", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    try {
      const html = htmlAcoesRapidasMunicipio("3550308", "São Paulo", "SP");
      expect(html).toContain("mun-acao-primaria");
      expect(html).toContain("Favoritar");
      expect(html).toContain("mun-acao-destaque");
      expect(html).toContain("Ver no mapa");
      expect(html).toContain('class="mun-acao mun-acao-secundaria"');
      expect(html).toContain(">Comparar</a>");
      expect(html).toContain("mun-acao-secundaria mun-mais-trigger");
      expect(html).toContain("Mais ações");
      expect(html.indexOf("Favoritar")).toBeLessThan(html.indexOf("Comparar"));
      expect(html.indexOf("Ver no mapa")).toBeLessThan(
        html.indexOf("Mais ações"),
      );

      const menu = htmlMaisAcoesMunicipio("3550308");
      expect(menu).toContain("Copiar resumo");
      expect(menu).toContain("Baixar CSV");
      expect(menu).toContain("data-copiar-link");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
