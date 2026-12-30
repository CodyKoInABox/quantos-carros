/**
 * Estado padrão do filtro Ignorar "Sem modelo informado" em `#/marca/:slug`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  comModeloMarcaNoHash,
  lerComModeloMarcaDoHash,
  NOME_SEM_MODELO_INFORMADO,
  somarModelosDefinidos,
} from "./dados-mm";
import { htmlVazioModelosMarca } from "./filtro-modelo";
import { notaVeiculosSemAnoInformado } from "./pagina-mm";
import { hashMarca } from "./rotas";

const pagina = readFileSync(new URL("./pagina-mm.ts", import.meta.url), "utf8");

describe("página de marca — padrão Ignorar Sem modelo informado", () => {
  it("sem parâmetro ou ?com_modelo=1 ignora; ?com_modelo=0 mostra todos", () => {
    expect(lerComModeloMarcaDoHash("#/marca/ferrari")).toBe(true);
    expect(lerComModeloMarcaDoHash("#/marca/ferrari?com_modelo=1")).toBe(true);
    expect(lerComModeloMarcaDoHash("#/marca/ferrari?com_modelo=0")).toBe(false);
  });

  it("hashMarca e alternância do checkbox sincronizam a URL", () => {
    expect(hashMarca("ferrari")).toBe("#/marca/ferrari");
    expect(hashMarca("ferrari", { comModelo: true })).toBe(
      "#/marca/ferrari?com_modelo=1",
    );
    expect(hashMarca("ferrari", { comModelo: false })).toBe(
      "#/marca/ferrari?com_modelo=0",
    );
    const aposDesmarcar = comModeloMarcaNoHash(
      "#/marca/ferrari?q=sp&ord=pct",
      false,
    );
    expect(aposDesmarcar).toBe("#/marca/ferrari?q=sp&ord=pct&com_modelo=0");
    expect(lerComModeloMarcaDoHash(aposDesmarcar)).toBe(false);
    const aposMarcar = comModeloMarcaNoHash(aposDesmarcar, true);
    expect(aposMarcar).toBe("#/marca/ferrari?q=sp&ord=pct&com_modelo=1");
    expect(lerComModeloMarcaDoHash(aposMarcar)).toBe(true);
  });

  it("marca só com Sem modelo informado: vazio amigável com 1 clique", () => {
    const soma = somarModelosDefinidos([
      {
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: "sem-modelo-informado",
        total: 12,
      },
    ]);
    expect(soma).toEqual({ total: 0, ignorados: 12, qtdIgnorados: 1 });
    const html = htmlVazioModelosMarca({
      comModelo: true,
      qtdIgnorados: soma.qtdIgnorados,
    });
    expect(html).toContain("data-mm-mostrar-sem-modelo");
    expect(html).toContain(NOME_SEM_MODELO_INFORMADO);
  });

  it("pagina-mm usa o leitor/escritor da marca e preserva total oficial nos KPIs", () => {
    expect(pagina).toContain("lerComModeloMarcaDoHash");
    expect(pagina).toContain("comModeloMarcaNoHash");
    expect(pagina).toContain("htmlVazioModelosMarca");
    expect(pagina).toContain("data-mm-mostrar-sem-modelo");
    expect(pagina).toContain("totalOficial");
    expect(pagina).toContain("total: totalOficial");
    expect(pagina).not.toContain("lerComModeloDoHash");
  });
});

describe("notaVeiculosSemAnoInformado (concordância singular/plural)", () => {
  it("usa singular com 1 veículo", () => {
    expect(notaVeiculosSemAnoInformado(1)).toBe("1 veículo sem ano informado.");
  });

  it("usa plural com mais de um veículo", () => {
    expect(notaVeiculosSemAnoInformado(12)).toBe(
      "12 veículos sem ano informado.",
    );
  });

  it("fonte usa o helper e não a abreviatura veículo(s)", () => {
    expect(pagina).toContain("notaVeiculosSemAnoInformado");
    expect(pagina).not.toContain("veículo(s)");
  });
});
