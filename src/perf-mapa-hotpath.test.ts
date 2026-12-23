/**
 * Microbenchmarks dos hot paths do mapa (números reais, não inventados).
 * Rodados com o restante da suíte; tempos variam por máquina — o importante
 * é a ordem de grandeza e a regressão relativa entre abordagens.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Municipios } from "./dados";
import {
  codigosDoFoco,
  criarIndiceCodigosPorUf,
  pertenceAoFoco,
} from "./foco-mapa";
import { diffValores } from "./mapa-estado";
import {
  chaveBaseCamada,
  obterPinturaIndicador,
  resetCacheIndicadorParaTestes,
} from "./mapa-indicador-cache";

const municipios = JSON.parse(
  readFileSync(
    new URL("../public/data/municipios.json", import.meta.url),
    "utf8",
  ),
) as Municipios;

function cronometrar(fn: () => void, voltas: number): number {
  const t0 = performance.now();
  for (let i = 0; i < voltas; i++) fn();
  return performance.now() - t0;
}

describe("perf hot paths do mapa (5.570 municípios)", () => {
  it("índice por UF acelera codigosDoFoco vs filter em Object.keys", () => {
    expect(Object.keys(municipios).length).toBeGreaterThan(5000);
    const porUf = criarIndiceCodigosPorUf(municipios);
    const foco = { tipo: "uf" as const, uf: "SP" };

    const msFiltro = cronometrar(() => {
      void Object.keys(municipios).filter((c) =>
        pertenceAoFoco(c, foco, municipios),
      );
    }, 40);
    const msIndice = cronometrar(() => {
      void codigosDoFoco(foco, municipios, porUf);
    }, 40);

    const a = Object.keys(municipios)
      .filter((c) => pertenceAoFoco(c, foco, municipios))
      .sort();
    const b = codigosDoFoco(foco, municipios, porUf).sort();
    expect(b).toEqual(a);
    // Índice deve ser claramente mais rápido (margem larga para CI lento).
    expect(msIndice).toBeLessThan(msFiltro);
    // Números reais desta máquina (para o relatório do PR).
    console.log(
      `[perf] codigosDoFoco 40×: filtro=${msFiltro.toFixed(2)}ms índice=${msIndice.toFixed(2)}ms`,
    );
  });

  it("diffValores e cache de pintura: hit evita recomputar 5.570 entradas", () => {
    resetCacheIndicadorParaTestes();
    const base = new Map<string, number>();
    for (const [c, m] of Object.entries(municipios)) {
      base.set(c, m.populacao % 10_000);
    }
    const frota = new Map(base);
    const chave = {
      base: chaveBaseCamada({ tipo: "TOTAL" }),
      metrica: "total" as const,
      classes: 7,
    };

    const msMiss = cronometrar(() => {
      resetCacheIndicadorParaTestes();
      void obterPinturaIndicador(chave, base, municipios, frota);
    }, 8);
    const pintura = obterPinturaIndicador(chave, base, municipios, frota);
    const msHit = cronometrar(() => {
      void obterPinturaIndicador(chave, base, municipios, frota);
    }, 8);

    const outro = new Map(base);
    outro.set("3550308", (outro.get("3550308") ?? 0) + 1);
    const msDiff = cronometrar(() => {
      void diffValores(pintura.valores, outro);
    }, 20);

    expect(msHit).toBeLessThan(msMiss);
    console.log(
      `[perf] pintura 8×: miss=${msMiss.toFixed(2)}ms hit=${msHit.toFixed(2)}ms; diffValores 20×=${msDiff.toFixed(2)}ms`,
    );
  });
});
