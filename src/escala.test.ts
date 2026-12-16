import { describe, expect, it } from "vitest";
import {
  CORES_7,
  COR_SEM_DADOS,
  classeDe,
  coresParaClasses,
  expressaoCor,
  faixas,
  limitesQuantis,
} from "./escala";

describe("limitesQuantis", () => {
  it("divide os valores em classes de tamanho parecido", () => {
    const valores = Array.from({ length: 100 }, (_, i) => i + 1);
    const limites = limitesQuantis(valores, 4);
    expect(limites).toHaveLength(3);
    const contagem = [0, 0, 0, 0];
    for (const v of valores) contagem[classeDe(v, limites)]!++;
    for (const c of contagem) expect(c).toBeGreaterThanOrEqual(24);
  });

  it("devolve limites crescentes", () => {
    const valores = [5, 1, 900, 3, 20, 7, 10000, 50, 2, 8];
    const limites = limitesQuantis(valores, 7);
    for (let i = 1; i < limites.length; i++)
      expect(limites[i]!).toBeGreaterThan(limites[i - 1]!);
  });

  it("não repete limites quando há poucos valores distintos", () => {
    expect(limitesQuantis([1, 1, 1, 1], 7)).toEqual([]);
    const lim = limitesQuantis([1, 1, 2, 2], 7);
    expect(lim.length).toBeGreaterThan(0);
    expect(new Set(lim).size).toBe(lim.length);
  });

  it("lida com lista vazia", () => {
    expect(limitesQuantis([], 7)).toEqual([]);
  });
});

describe("classeDe", () => {
  it("usa o limite como início da classe seguinte", () => {
    expect(classeDe(9, [10, 20])).toBe(0);
    expect(classeDe(10, [10, 20])).toBe(1);
    expect(classeDe(25, [10, 20])).toBe(2);
  });
});

describe("coresParaClasses", () => {
  it("usa a paleta inteira para 7 classes", () => {
    expect(coresParaClasses(7)).toEqual(CORES_7);
  });

  it("mantém do mais claro ao mais escuro com menos classes", () => {
    const cores = coresParaClasses(3);
    expect(cores).toHaveLength(3);
    expect(cores[0]).toBe(CORES_7[0]);
    expect(cores[2]).toBe(CORES_7[6]);
  });
});

describe("faixas", () => {
  it("mostra o menor e o maior valor de cada classe", () => {
    const valores = [1, 5, 10, 20, 30];
    const f = faixas(valores, [10], ["#fff", "#000"]);
    expect(f).toEqual([
      { cor: "#fff", min: 1, max: 5 },
      { cor: "#000", min: 10, max: 30 },
    ]);
  });
});

describe("expressaoCor", () => {
  it("monta um step pelo feature-state, com cor para sem dados", () => {
    expect(expressaoCor("total", [10, 20], ["a", "b", "c"])).toEqual([
      "step",
      ["coalesce", ["feature-state", "total"], -1],
      COR_SEM_DADOS,
      0,
      "a",
      10,
      "b",
      20,
      "c",
    ]);
  });
});
