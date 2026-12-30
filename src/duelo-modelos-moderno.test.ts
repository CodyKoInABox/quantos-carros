/**
 * Polimento visual do Duelo de Modelos (`#/comparar/modelos`):
 * CSS isolado + marcação `.duelo-modelos-moderno` na página.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  calcularPlacarMM,
  htmlPlacarComparacao,
  validarParDueloModelo,
} from "./comparar-ranking-ux";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
  eModeloSemInformacao,
} from "./dados-mm";
import {
  DUELOS_POPULARES,
  HASH_DUELO,
  chaveEhSemModeloInformado,
  htmlSugestoesDueloVazio,
} from "./duelo-sugestoes";
import {
  CLASSE_DUELO_MODELOS_MODERNO,
  marcarDueloModelosModerno,
} from "./pagina-comparar-mm";

const ler = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

const css = ler("duelo-modelos-moderno.css");
const pagina = ler("pagina-comparar-mm.ts");
const style = ler("style.css");
const main = ler("main.ts");
const marcaDetalhe = ler("marca-modelo-detalhe-moderno.css");

describe("duelo-modelos-moderno.css (isolamento)", () => {
  it("é importado pela página do duelo e não por style.css / main.ts", () => {
    expect(pagina).toContain('import "./duelo-modelos-moderno.css"');
    expect(pagina).toContain("marcarDueloModelosModerno");
    expect(pagina).toContain("CLASSE_DUELO_MODELOS_MODERNO");
    expect(pagina).not.toContain('import "./style.css"');
    expect(main).not.toContain("duelo-modelos-moderno");
    expect(style).not.toContain("duelo-modelos-moderno");
    expect(style).not.toContain("duelo-modelos-moderno");
    expect(style).not.toContain("--dm-");
    expect(marcaDetalhe).not.toContain("duelo-modelos-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
    expect(css).not.toMatch(/@import\s+["'].*marca-modelo-detalhe/);
  });

  it("cobre seletor, placar, cartões, ranking UF, tabular-nums e líder", () => {
    expect(css).toContain(".duelo-modelos-moderno");
    expect(css).toContain("--dm-raio");
    expect(css).toContain("--dm-lider");
    expect(css).toContain(".cmp-seletor");
    expect(css).toContain(".cmp-ficha");
    expect(css).toContain(".cmp-inverter-selecao");
    expect(css).toContain(".cmp-busca");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(".cmp-placar");
    expect(css).toContain(".cmp-placar-lider");
    expect(css).toContain(".cmp-placar-barra");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".cmp-diff-abs");
    expect(css).toContain(".cmp-diff-rel");
    expect(css).toContain('[data-placar-id="ufs-presentes"]');
    expect(css).toContain('[data-placar-id="ufs-lideradas"]');
    expect(css).toContain('[data-placar-id="uf-lider"]');
    expect(css).toContain(".cmp-mm-cartoes");
    expect(css).toContain(".cmp-mm-cartao");
    expect(css).toContain(".cmp-mm-top");
    expect(css).toContain(".cmp-mm-top-val");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("container-type: inline-size");
    expect(css).toContain("64rem");
    expect(css).toMatch(/max-width:\s*min\(64rem,\s*100%\)/);
  });

  it("tem tema escuro, motion, 360px, 64rem, 1440 e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 64rem)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("@media (min-width: 1440px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.duelo-modelos-moderno[\s\S]*overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media \(max-width: 600px\)[\s\S]*\.cmp-fichas[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(css).toMatch(
      /@media \(max-width: 600px\)[\s\S]*\.cmp-mm-cartoes[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(css).toMatch(
      /\.cmp-placar-diff[\s\S]*\.cmp-diff-abs[\s\S]*font-weight:\s*750/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.duelo-modelos-moderno \.cmp-seletor[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.duelo-modelos-moderno \.cmp-duelo-acoes[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
  });
});

describe("marcarDueloModelosModerno", () => {
  it("exporta a classe e liga/desliga no container", () => {
    expect(CLASSE_DUELO_MODELOS_MODERNO).toBe("duelo-modelos-moderno");
    const classes = new Set<string>();
    const el = {
      classList: {
        toggle: (c: string, on?: boolean) => {
          if (on) classes.add(c);
          else classes.delete(c);
        },
        contains: (c: string) => classes.has(c),
      },
    };
    marcarDueloModelosModerno(el as unknown as Element, true);
    expect(el.classList.contains(CLASSE_DUELO_MODELOS_MODERNO)).toBe(true);
    marcarDueloModelosModerno(el as unknown as Element, false);
    expect(el.classList.contains(CLASSE_DUELO_MODELOS_MODERNO)).toBe(false);
    marcarDueloModelosModerno(null, true);
  });

  it("página aplica o marcador só no Duelo (aba modelos)", () => {
    expect(pagina).toContain(
      "marcarDueloModelosModerno(container, paginaDuelo)",
    );
    expect(pagina).toContain('const paginaDuelo = aba === "modelos"');
  });
});

describe("regras de produto do Duelo de Modelos", () => {
  it("hash canônico e exclusão de Sem modelo informado", () => {
    expect(HASH_DUELO).toBe("#/comparar/modelos");
    expect(NOME_SEM_MODELO_INFORMADO).toBe("Sem modelo informado");
    expect(chaveEhSemModeloInformado(SLUG_SEM_MODELO_INFORMADO)).toBe(true);
    expect(chaveEhSemModeloInformado("fiat/" + SLUG_SEM_MODELO_INFORMADO)).toBe(
      true,
    );
    expect(
      eModeloSemInformacao({
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: SLUG_SEM_MODELO_INFORMADO,
      }),
    ).toBe(true);
    for (const par of DUELOS_POPULARES) {
      expect(par.itens[0]).not.toContain("sem-modelo");
      expect(par.itens[1]).not.toContain("sem-modelo");
      expect(par.grupo === "carros" || par.grupo === "motos").toBe(true);
    }
    const html = htmlSugestoesDueloVazio(() => true);
    expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(html).not.toContain(SLUG_SEM_MODELO_INFORMADO);
    expect(html).toContain("dsg-moderno");
    expect(html).toContain("Volkswagen Gol × Fiat Uno");
    expect(html).toContain("Honda CG × Yamaha Factor");
  });

  it("placar MM inclui métricas de UF com líder e barras", () => {
    const linhas = calcularPlacarMM(
      {
        nome: "Gol",
        total: 1000,
        municipios: 200,
        ufLider: "SP",
        ufLiderNome: "São Paulo",
        ufLiderQtd: 400,
        ufsPresentes: 27,
        ufsLideradas: 18,
      },
      {
        nome: "Uno",
        total: 800,
        municipios: 180,
        ufLider: "MG",
        ufLiderNome: "Minas Gerais",
        ufLiderQtd: 220,
        ufsPresentes: 25,
        ufsLideradas: 9,
      },
    );
    expect(linhas.map((l) => l.id)).toEqual([
      "frota",
      "cidades",
      "ufs-presentes",
      "ufs-lideradas",
      "uf-lider",
    ]);
    const html = htmlPlacarComparacao(
      "Volkswagen Gol",
      "Fiat Uno",
      linhas,
      "data-mm-inverter-ordem",
      "#/pesquisa",
    );
    expect(html).toContain('data-placar-id="ufs-presentes"');
    expect(html).toContain('data-placar-id="ufs-lideradas"');
    expect(html).toContain('data-placar-id="uf-lider"');
    expect(html).toContain("cmp-placar-lider");
    expect(html).toContain("cmp-placar-barra");
    expect(html).toContain("São Paulo (SP)");
  });

  it("validarParDueloModelo rejeita Sem modelo e mistura carro/moto", () => {
    const existe = () => true;
    expect(
      validarParDueloModelo(["volkswagen/gol", "fiat/uno"], "carros", existe),
    ).toBe(true);
    expect(
      validarParDueloModelo(
        ["fiat/" + SLUG_SEM_MODELO_INFORMADO, "fiat/uno"],
        "carros",
        existe,
      ),
    ).toBe(false);
    expect(
      validarParDueloModelo(["volkswagen/gol", "fiat/uno"], "motos", existe),
    ).toBe(false);
  });
});
