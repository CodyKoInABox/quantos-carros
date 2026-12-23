import { describe, expect, it } from "vitest";

import {
  criarSupressaoMovimento,
  diffFoco,
  diffForaFoco,
  diffValores,
  duracaoEnquadramento,
  idsForaFoco,
} from "./mapa-estado";

describe("diffFoco", () => {
  it("não faz nada quando o município de foco não muda", () => {
    expect(diffFoco(null, null)).toEqual({ limpar: null, setar: null });
    expect(diffFoco("3550308", "3550308")).toEqual({
      limpar: null,
      setar: null,
    });
  });

  it("limpa o anterior e seta o novo (idempotente por chamada)", () => {
    expect(diffFoco(null, "3550308")).toEqual({
      limpar: null,
      setar: "3550308",
    });
    expect(diffFoco("3550308", "3509502")).toEqual({
      limpar: "3550308",
      setar: "3509502",
    });
    expect(diffFoco("3509502", null)).toEqual({
      limpar: "3509502",
      setar: null,
    });
  });
});

describe("idsForaFoco", () => {
  const todos = ["1", "2", "3", "4"];

  it("sem recorte (null) não esmaece ninguém", () => {
    expect([...idsForaFoco(todos, null)]).toEqual([]);
  });

  it("esmaece só os que ficam de fora do recorte", () => {
    expect([...idsForaFoco(todos, new Set(["2", "4"]))].sort()).toEqual([
      "1",
      "3",
    ]);
  });

  it("recorte vazio esmaece todos", () => {
    expect([...idsForaFoco(todos, new Set())].sort()).toEqual([
      "1",
      "2",
      "3",
      "4",
    ]);
  });
});

describe("diffForaFoco", () => {
  it("só adiciona e remove o que realmente mudou", () => {
    const anterior = new Set(["1", "2", "3"]);
    const novo = new Set(["2", "3", "4"]);
    const d = diffForaFoco(anterior, novo);
    expect(d.adicionar.sort()).toEqual(["4"]);
    expect(d.remover.sort()).toEqual(["1"]);
  });

  it("zerar o filtro remove todos os foraFoco anteriores", () => {
    const d = diffForaFoco(new Set(["1", "2"]), new Set());
    expect(d.adicionar).toEqual([]);
    expect(d.remover.sort()).toEqual(["1", "2"]);
  });

  it("mesmo conjunto → zero chamadas", () => {
    const s = new Set(["1", "2"]);
    expect(diffForaFoco(s, new Set(["1", "2"]))).toEqual({
      adicionar: [],
      remover: [],
    });
  });
});

describe("diffValores", () => {
  it("só seta quando o valor mudou e limpa os que saíram", () => {
    const anterior = new Map([
      ["1", 10],
      ["2", 20],
      ["3", 30],
    ]);
    const novo = new Map([
      ["1", 10],
      ["2", 25],
      ["4", 40],
    ]);
    const d = diffValores(anterior, novo);
    expect(d.setar).toEqual([
      ["2", 25],
      ["4", 40],
    ]);
    expect(d.limpar).toEqual(["3"]);
  });

  it("mapa idêntico → zero atualizações (troca de indicador sem mudança numérica)", () => {
    const m = new Map([
      ["1", 1],
      ["2", 2],
    ]);
    expect(diffValores(m, new Map(m))).toEqual({ setar: [], limpar: [] });
  });

  it("troca completa limpa o anterior e seta o novo", () => {
    const d = diffValores(new Map([["a", 1]]), new Map([["b", 2]]));
    expect(d.limpar).toEqual(["a"]);
    expect(d.setar).toEqual([["b", 2]]);
  });
});

describe("criarSupressaoMovimento", () => {
  it("ativa no primeiro movestart/zoomstart e só libera após o último end", () => {
    const m = criarSupressaoMovimento();
    expect(m.ativo()).toBe(false);
    expect(m.iniciar()).toBe(true); // movestart
    expect(m.ativo()).toBe(true);
    expect(m.iniciar()).toBe(false); // zoomstart aninhado
    expect(m.ativo()).toBe(true);
    expect(m.terminar()).toBe(false); // zoomend
    expect(m.ativo()).toBe(true);
    expect(m.terminar()).toBe(true); // moveend
    expect(m.ativo()).toBe(false);
  });

  it("terminar sem iniciar não fica negativo", () => {
    const m = criarSupressaoMovimento();
    expect(m.terminar()).toBe(false);
    expect(m.ativo()).toBe(false);
  });
});

describe("duracaoEnquadramento", () => {
  it("zera quando não anima ou prefers-reduced-motion", () => {
    expect(duracaoEnquadramento(true, false)).toBe(600);
    expect(duracaoEnquadramento(true, false, 400)).toBe(400);
    expect(duracaoEnquadramento(false, false)).toBe(0);
    expect(duracaoEnquadramento(true, true)).toBe(0);
    expect(duracaoEnquadramento(false, true)).toBe(0);
  });
});
