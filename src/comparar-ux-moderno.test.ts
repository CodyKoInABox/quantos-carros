/**
 * Polimento UX de perfil / escalonamento / atalhos de ranking em `#/comparar`:
 * CSS isolado, divulgação progressiva, a11y e regras de mobile/print/tema.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  SUMARIO_PERFIL_MAIS,
  htmlPerfilComparacaoLugares,
} from "./comparar-perfil";
import { htmlAtalhoEscalonamento } from "./comparar-escalonamento";
import {
  ATALHOS_RANKING_POPULARES,
  MAX_CHIPS_RANKING_POPULARES,
  SUMARIO_RANKING_MAIS,
  htmlChipsRankingEstadosPopulares,
  htmlChipsRankingPopulares,
  htmlPlacarComparacao,
  calcularPlacarTerritorial,
} from "./comparar-ranking-ux";
import type { DimensoesMunicipio, MetaDim } from "./dim";

const ler = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

const metaMinima = {
  mes: "2024-12",
  dimensoes: {
    combustivel: { categorias: [] },
    cor: { categorias: [] },
    potencia: { categorias: [] },
    especie: { categorias: [] },
    eixos: { categorias: [] },
    restricao: { categorias: [] },
  },
} as unknown as MetaDim;

const envolver = (primeira: string, linhas: string) =>
  `<table><thead><tr><th scope="col">${primeira}</th></tr></thead>` +
  `<tbody>${linhas}</tbody></table>`;

describe("comparar-ux-moderno.css (isolamento)", () => {
  const css = ler("comparar-ux-moderno.css");
  const perfil = ler("comparar-perfil.ts");
  const escalonamento = ler("comparar-escalonamento.ts");
  const ranking = ler("comparar-ranking-ux.ts");
  const style = ler("style.css");
  const main = ler("main.ts");

  it("é importado pelos três módulos e não por style.css / main.ts", () => {
    expect(perfil).toContain('import "./comparar-ux-moderno.css"');
    expect(escalonamento).toContain('import "./comparar-ux-moderno.css"');
    expect(ranking).toContain('import "./comparar-ux-moderno.css"');
    expect(style).not.toContain("comparar-ux-moderno");
    expect(main).not.toContain("comparar-ux-moderno");
  });

  it("cobre perfil, placar, escalonamento, ranking e foco visível", () => {
    expect(css).toContain(".cmp-perfil-secao");
    expect(css).toContain(".cmp-perfil-mais");
    expect(css).toContain(".cmp-ux-placar");
    expect(css).toContain(".cmp-ux-escalonar");
    expect(css).toContain(".cmp-ux-rank-atalhos");
    expect(css).toContain(".rm-populares-mais");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain(".rm-barra-inline");
  });

  it("tem contraste no tema escuro, motion reduzido, 360px e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.rm-populares\.cmp-ux-rank-atalhos[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*a\.cmp-escalonar\.cmp-ux-escalonar[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-perfil-secao \.rm-csv[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("divulgação progressiva do perfil comparativo", () => {
  it("mantém combustível/cor abertos e recolhe dimensões secundárias", () => {
    const dims: (DimensoesMunicipio | null)[] = [null, null];
    const html = htmlPerfilComparacaoLugares(
      metaMinima,
      ["A", "B"],
      dims,
      envolver,
    );
    expect(html).toContain('class="secao cmp-perfil-secao"');
    expect(html).toContain('<th scope="col">Combustível</th>');
    expect(html).toContain('<th scope="col">Cor</th>');
    expect(html).toContain(`<details class="cmp-perfil-mais">`);
    expect(html).toContain(`<summary>${SUMARIO_PERFIL_MAIS}</summary>`);
    expect(html).toContain('class="cmp-perfil-mais-corpo"');
    // Tabelas secundárias existem no DOM (ainda parseáveis / imprimíveis).
    for (const t of ["Potência", "Espécie", "Eixos", "Restrições"]) {
      expect(html).toContain(`<th scope="col">${t}</th>`);
    }
    // Details fechado por padrão (sem atributo open).
    expect(html).not.toMatch(/<details class="cmp-perfil-mais"[^>]*\sopen/);
  });
});

describe("atalhos de ranking com divulgação progressiva", () => {
  it("mostra no máximo MAX chips e o restante sob details", () => {
    expect(ATALHOS_RANKING_POPULARES.length).toBeGreaterThan(
      MAX_CHIPS_RANKING_POPULARES,
    );
    const html = htmlChipsRankingPopulares({ uf: null, regiao: null }, null);
    expect(html).toContain("cmp-ux-rank-atalhos");
    expect(html).toContain(`<summary>${SUMARIO_RANKING_MAIS}</summary>`);
    expect(html).toContain("rm-populares-mais-lista");
    const foraDoDetails = html.slice(0, html.indexOf("<details"));
    const nPrimarios = (foraDoDetails.match(/class="preset-chip/g) ?? [])
      .length;
    expect(nPrimarios).toBe(MAX_CHIPS_RANKING_POPULARES);
    const extras = html.slice(html.indexOf("rm-populares-mais-lista"));
    const nExtras = (extras.match(/class="preset-chip/g) ?? []).length;
    expect(nExtras).toBe(
      ATALHOS_RANKING_POPULARES.length - MAX_CHIPS_RANKING_POPULARES,
    );
    // Carros e motos continuam nos atalhos (não misturados em duelos de modelo).
    expect(html).toContain("Mais carros / 1.000 hab.");
    expect(html).toContain("Mais motocicletas");
  });

  it("estados usam a mesma faixa progressiva", () => {
    const html = htmlChipsRankingEstadosPopulares("sul", "eletricos");
    expect(html).toContain("cmp-ux-rank-atalhos");
    expect(html).toContain("Mais rankings");
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("#/ranking/estados");
  });
});

describe("renderização a11y dos blocos polidos", () => {
  it("placar expõe aria-label e classe de escopo", () => {
    const linhas = calcularPlacarTerritorial(
      { nome: "A", total: 10, porMil: 2, automoveis: 5, motocicletas: 1 },
      { nome: "B", total: 8, porMil: 2, automoveis: 4, motocicletas: 2 },
    );
    const html = htmlPlacarComparacao(
      "A",
      "B",
      linhas,
      "data-cmp-inverter-ordem-mun",
      "#/pesquisa",
    );
    expect(html).toContain('aria-label="Placar da comparação"');
    expect(html).toContain("cmp-ux-placar");
    expect(html).toContain("cmp-hierarquia");
    expect(html).toContain("cmp-placar-barra");
  });

  it("escalonamento inclui classe moderna e escapa conteúdo", () => {
    const html = htmlAtalhoEscalonamento({
      href: "#/comparar/estados?itens=SP,RJ",
      rotulo: "SP × RJ <teste>",
    });
    expect(html).toContain("cmp-ux-escalonar");
    expect(html).toContain("&lt;teste&gt;");
    expect(html).not.toContain("<teste>");
  });
});
