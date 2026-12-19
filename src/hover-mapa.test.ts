import { describe, expect, it } from "vitest";

import {
  agruparPorQuadro,
  criarDestaqueDeduplicado,
  posicaoDica,
} from "./hover-mapa";

describe("criarDestaqueDeduplicado", () => {
  it("só aplica quando o município apontado muda", () => {
    const chamadas: [string | null, string | null][] = [];
    const destacar = criarDestaqueDeduplicado((c, a) => chamadas.push([c, a]));
    expect(destacar("3550308")).toBe(true);
    expect(destacar("3550308")).toBe(false);
    expect(destacar("3550308")).toBe(false);
    expect(destacar("3509502")).toBe(true);
    expect(chamadas).toEqual([
      ["3550308", null],
      ["3509502", "3550308"],
    ]);
  });

  it("limpar (null) só aplica se havia destaque e pode voltar ao mesmo município", () => {
    const chamadas: [string | null, string | null][] = [];
    const destacar = criarDestaqueDeduplicado((c, a) => chamadas.push([c, a]));
    expect(destacar(null)).toBe(false);
    destacar("3550308");
    expect(destacar(null)).toBe(true);
    expect(destacar(null)).toBe(false);
    expect(destacar("3550308")).toBe(true);
    expect(chamadas).toEqual([
      ["3550308", null],
      [null, "3550308"],
      ["3550308", null],
    ]);
  });
});

describe("posicaoDica", () => {
  it("fica abaixo e à direita do cursor quando cabe", () => {
    expect(posicaoDica(100, 50, 200, 100, 1000, 600)).toEqual({
      esquerda: 112,
      topo: 62,
    });
  });

  it("vira para a esquerda perto da borda direita", () => {
    expect(posicaoDica(900, 50, 200, 100, 1000, 600)).toEqual({
      esquerda: 688,
      topo: 62,
    });
  });

  it("vira para cima perto da borda inferior", () => {
    expect(posicaoDica(100, 550, 200, 100, 1000, 600)).toEqual({
      esquerda: 112,
      topo: 438,
    });
  });

  it("nunca fica com coordenadas negativas", () => {
    expect(posicaoDica(5, 5, 200, 100, 150, 80)).toEqual({
      esquerda: 0,
      topo: 0,
    });
  });
});

describe("agruparPorQuadro", () => {
  function agendadorManual() {
    let proximo = 1;
    const fila = new Map<number, () => void>();
    return {
      agendar: (cb: () => void) => {
        const id = proximo++;
        fila.set(id, cb);
        return id;
      },
      cancelar: (id: number) => {
        fila.delete(id);
      },
      rodarQuadro: () => {
        const cbs = [...fila.values()];
        fila.clear();
        for (const cb of cbs) cb();
      },
      tamanho: () => fila.size,
    };
  }

  it("junta várias chamadas no mesmo quadro e usa os argumentos da última", () => {
    const a = agendadorManual();
    const vistas: [string | null, number][] = [];
    const f = agruparPorQuadro(
      (c: string | null, x: number) => vistas.push([c, x]),
      a.agendar,
      a.cancelar,
    );
    f("1", 10);
    f("2", 20);
    f("3", 30);
    expect(a.tamanho()).toBe(1);
    expect(vistas).toEqual([]);
    a.rodarQuadro();
    expect(vistas).toEqual([["3", 30]]);
    f("4", 40);
    a.rodarQuadro();
    expect(vistas).toEqual([
      ["3", 30],
      ["4", 40],
    ]);
  });

  it("cancelar descarta a chamada pendente (mouseleave antes do quadro)", () => {
    const a = agendadorManual();
    const vistas: string[] = [];
    const f = agruparPorQuadro(
      (c: string) => vistas.push(c),
      a.agendar,
      a.cancelar,
    );
    f("1");
    f.cancelar();
    a.rodarQuadro();
    expect(vistas).toEqual([]);
    // Depois de cancelar, volta a aceitar chamadas normalmente.
    f("2");
    a.rodarQuadro();
    expect(vistas).toEqual(["2"]);
  });
});
