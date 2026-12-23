import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodificarIndice } from "./mm";
import {
  HASH_DUELO_MODELOS,
  htmlAcoesRapidasCatalogoMM,
  htmlChipsFiltroCatalogoMM,
  htmlKpisCatalogoMM,
  kpisCatalogoMM,
} from "./ranking-mm-ux";
import { textoContagemRankingMM } from "./ranking-mm";

const indice = decodificarIndice(
  JSON.parse(
    readFileSync(
      new URL("../public/data/mm/indice.json", import.meta.url),
      "utf8",
    ),
  ),
);

describe("kpisCatalogoMM", () => {
  it("conta marcas, modelos e frota do índice (grupo veiculo)", () => {
    const k = kpisCatalogoMM(indice);
    expect(k.comModelo).toBe(false);
    expect(k.marcas).toBeGreaterThan(100);
    expect(k.modelos).toBeGreaterThan(1000);
    expect(k.frota).toBe(indice.fonte.total_municipios);
    expect(k.frotaIgnorada).toBe(0);
    expect(k.marcas).toBe(
      indice.marcas.filter((m) => m.grupo === "veiculo").length,
    );
  });

  it("respeita ?com_modelo=1 e nunca conta Sem modelo informado", () => {
    const off = kpisCatalogoMM(indice, { comModelo: false });
    const on = kpisCatalogoMM(indice, { comModelo: true });
    expect(on.comModelo).toBe(true);
    expect(on.modelos).toBeLessThan(off.modelos);
    expect(on.frota).toBeLessThan(off.frota);
    expect(on.frotaIgnorada).toBeGreaterThan(0);
    expect(on.marcas).toBe(off.marcas);
    const html = htmlKpisCatalogoMM(on);
    expect(html).toContain("Marcas");
    expect(html).toContain("Modelos");
    expect(html).toContain("Frota classificada");
    expect(html).toContain("Sem modelo informado");
    expect(html).toContain(on.marcas.toLocaleString("pt-BR"));
  });
});

describe("ações e filtros do catálogo", () => {
  it("atalhos apontam para exclusivos, duelo e pesquisa", () => {
    const html = htmlAcoesRapidasCatalogoMM();
    expect(html).toContain("#/exclusivos");
    expect(html).toContain(HASH_DUELO_MODELOS);
    expect(html).toContain("#/pesquisa");
    expect(html).toContain("Duelo de Modelos");
    expect(html).toContain("Exclusivos");
    expect(HASH_DUELO_MODELOS).toBe("#/comparar/modelos");
  });

  it("chips de filtro e contagem ao vivo", () => {
    const chips = htmlChipsFiltroCatalogoMM([
      { href: "#/ranking", rotulo: "Visão geral", ativo: true },
      { href: "#/ranking?tipo=marcas", rotulo: "Marcas" },
      { href: "#/ranking?tipo=modelos", rotulo: "Modelos" },
    ]);
    expect(chips).toContain('aria-current="true"');
    expect(chips).toContain("Visão geral");
    expect(chips).toContain("#/ranking?tipo=modelos");

    expect(textoContagemRankingMM(3, 10, true, "marcas")).toBe(
      "Mostrando 3 de 10 marcas",
    );
    expect(textoContagemRankingMM(0, 10, true, "modelos")).toMatch(
      /Nenhum modelo corresponde/,
    );
    expect(textoContagemRankingMM(10, 10, false, "marcas")).toBe("10 marcas");
  });

  it("vista do ranking liga limpar filtro e contagem", () => {
    const vista = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    expect(vista).toContain("textoContagemRankingMM");
    expect(vista).toContain("data-rmm-limpar");
    expect(vista).toContain("Limpar filtro");
    expect(vista).toContain("htmlChipsFiltroCatalogoMM");
    expect(vista).toContain("HASH_DUELO_MODELOS");
    expect(vista).toContain("Explorar o catálogo");
  });
});
