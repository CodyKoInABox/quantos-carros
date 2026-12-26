/**
 * CSS isolado mm-filtros-moderno: filtro ?com_modelo=1, ordenação de marcas
 * e busca de modelos — renderização, a11y e isolamento de style.css/main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  DICA_COM_MODELO,
  NOME_SEM_MODELO_INFORMADO,
  QUERY_COM_MODELO,
  comModeloNoHash,
  lerComModeloDoHash,
} from "./dados-mm";
import {
  htmlCheckboxComModelo,
  htmlDetalheComModelo,
  htmlNotaComModeloAtivo,
  htmlRotuloIgnorarSemModelo,
} from "./filtro-modelo";
import {
  htmlContagemModelosMarca,
  htmlControlesBuscaModelosMarca,
  parDueloTopModelosMarca,
} from "./marca-modelos-ux";
import {
  hashComOrdemMarcas,
  htmlSeletorOrdemMarcas,
  lerOrdemMarcasDoHash,
  ordenarLinhasMarcas,
} from "./marcas-ordenacao";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("mm-filtros-moderno.css");
const filtroMod = ler("filtro-modelo.ts");
const ordemMod = ler("marcas-ordenacao.ts");
const modelosMod = ler("marca-modelos-ux.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("mm-filtros-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não toca style.css / main.ts", () => {
    expect(filtroMod).toContain('import "./mm-filtros-moderno.css"');
    expect(ordemMod).toContain('import "./mm-filtros-moderno.css"');
    expect(modelosMod).toContain('import "./mm-filtros-moderno.css"');
    expect(style).not.toContain("mm-filtros-moderno");
    expect(main).not.toContain("mm-filtros-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre faixa, foco, tabular-nums, 360px, escuro, motion e print", () => {
    expect(css).toContain(".mm-filtros");
    expect(css).toContain(".mm-filtros-check");
    expect(css).toContain(".mm-filtros-ordem");
    expect(css).toContain(".mm-filtros-detalhe");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("@media (forced-colors: active)");
  });

  it("mantém checkbox + texto em row no mobile (não empilha)", () => {
    expect(css).toMatch(
      /\.filtro-com-modelo\.mm-filtros-check\s*\{[^}]*flex-direction:\s*row/s,
    );
    expect(css).toMatch(
      /\.filtro-com-modelo\.mm-filtros-check\s*\{[^}]*align-items:\s*center/s,
    );
    const mobile = css.slice(css.indexOf("@media (max-width: 360px)"));
    expect(mobile).toMatch(
      /\.filtro-com-modelo\.mm-filtros-check\s*\{[^}]*flex-direction:\s*row/s,
    );
    expect(mobile).toMatch(
      /\.filtro-com-modelo\.mm-filtros-check\s*\{[^}]*align-items:\s*center/s,
    );
  });

  it("esconde controles interativos na impressão", () => {
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toContain(".mm-filtros-ordem");
    expect(print).toContain(".mm-modelos-busca-controles.mm-filtros");
    expect(print).toContain('input[type="checkbox"]');
    expect(print).toContain("display: none !important");
  });
});

describe("contraste AA dos tokens usados nos filtros", () => {
  it("texto e suave ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste("#1f2328", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#57606a", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#e2e8f0", "#0b1120")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#94a3b8", "#0b1120")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("renderização — ?com_modelo=1", () => {
  it("checkbox traz classes mm-filtros e preserva lógica canônica", () => {
    const html = htmlCheckboxComModelo({
      id: "mm-com-modelo",
      checked: true,
      qtdIgnorados: 12,
      dataAttr: true,
    });
    expect(html).toContain("mm-filtros-check");
    expect(html).toContain("filtro-com-modelo");
    expect(html).toContain(" checked");
    expect(html).toContain("(12)");
    expect(html).toContain(htmlRotuloIgnorarSemModelo());
    expect(html).toContain(`title="${DICA_COM_MODELO}"`);
    expect(html).toContain(NOME_SEM_MODELO_INFORMADO.replace(/"/g, ""));
  });

  it("details faz divulgação progressiva com mm-filtros-detalhe", () => {
    const detalhe = htmlDetalheComModelo("12 ignorados");
    expect(detalhe).toContain("mm-filtros-detalhe");
    expect(detalhe).toContain("mm-filtros-nota");
    expect(detalhe).toContain("12 ignorados");
    expect(htmlNotaComModeloAtivo()).toContain("mm-filtros-nota");
  });

  it("hash ?com_modelo=1 continua canônico", () => {
    expect(QUERY_COM_MODELO).toBe("com_modelo=1");
    expect(lerComModeloDoHash(comModeloNoHash("#/marca/fiat", true))).toBe(
      true,
    );
    expect(
      lerComModeloDoHash(comModeloNoHash("#/marca/fiat?com_modelo=1", false)),
    ).toBe(false);
  });
});

describe("renderização — ordenação de marcas", () => {
  it("seletor compacto com mm-filtros-ordem e aria-label", () => {
    const html = htmlSeletorOrdemMarcas("modelos");
    expect(html).toContain("mm-filtros-ordem");
    expect(html).toContain('aria-label="Ordenar marcas"');
    expect(html).toContain('value="modelos" selected');
    expect(html).toContain("Maior frota");
  });

  it("ordena e preserva ?com_modelo=1 na URL", () => {
    const linhas = [
      { id: 0, nome: "Fiat", qtd: 100, nModelos: 5, chave: "fiat" },
      { id: 1, nome: "BMW", qtd: 40, nModelos: 9, chave: "bmw" },
    ];
    expect(ordenarLinhasMarcas(linhas, "modelos").map((l) => l.chave)).toEqual([
      "bmw",
      "fiat",
    ]);
    expect(
      hashComOrdemMarcas("#/ranking?tipo=marcas&com_modelo=1", "modelos"),
    ).toBe("#/ranking?tipo=marcas&com_modelo=1&ordem=modelos");
    expect(lerOrdemMarcasDoHash("#/ranking?tipo=marcas&ordem=nome")).toBe(
      "nome",
    );
  });
});

describe("renderização — busca de modelos e a11y", () => {
  it("controles agrupados com role=group e mm-filtros", () => {
    const html = htmlControlesBuscaModelosMarca(9, "gol");
    expect(html).toContain("mm-filtros");
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Filtrar modelos"');
    expect(html).toContain('id="mm-modelos-busca"');
    expect(html).toContain('value="gol"');
    expect(html).not.toContain(" hidden>");
  });

  it("contagem com tabular class e aria-live", () => {
    const html = htmlContagemModelosMarca(2, 9, true);
    expect(html).toContain("mm-filtros-contagem");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Mostrando 2 de 9 modelos");
  });

  it("duelo nunca sugere Sem modelo informado", () => {
    const par = parDueloTopModelosMarca([
      {
        id: "sem-modelo-informado",
        nome: NOME_SEM_MODELO_INFORMADO,
        qtd: 999,
      },
      { id: "gol", nome: "Gol", qtd: 100 },
      { id: "fox", nome: "Fox", qtd: 80 },
    ]);
    expect(par?.a.id).toBe("gol");
    expect(par?.b.id).toBe("fox");
  });
});
