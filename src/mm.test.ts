import { describe, expect, it } from "vitest";
import {
  agruparAnos,
  decodificarLugar,
  desfazerDelta,
  destaquesLocais,
  pedacoDoMunicipio,
  razaoParticipacao,
  resumirAnos,
  somarHistogramas,
  somarPorMarca,
  textoRazao,
} from "./mm";

describe("decodificação", () => {
  it("desfaz delta", () => {
    expect(desfazerDelta([3, 1, 4])).toEqual([3, 4, 8]);
    expect(desfazerDelta([])).toEqual([]);
  });

  it("acha o pedaço pelo primeiro código", () => {
    const inicios = ["3500105", "3520000", "3540000"];
    expect(pedacoDoMunicipio(inicios, "3500105")).toBe(0);
    expect(pedacoDoMunicipio(inicios, "3519999")).toBe(0);
    expect(pedacoDoMunicipio(inicios, "3520000")).toBe(1);
    expect(pedacoDoMunicipio(inicios, "3599999")).toBe(2);
  });

  it("lê idades esparsas só para modelos com o mínimo", () => {
    const l = decodificarLugar(
      { m: [0, 2, 1], q: [50, 3, 12], i: [85, -1], a: [2020, 1, 2], s: 4 },
      10,
    );
    expect(l.modelos).toEqual([
      { modelo: 0, qtd: 50, idade: 8.5 },
      { modelo: 2, qtd: 3, idade: null },
      { modelo: 3, qtd: 12, idade: null },
    ]);
    expect(l.anos).toEqual({ inicio: 2020, qtd: [1, 2] });
    expect(l.semAno).toBe(4);
  });
});

describe("contas", () => {
  it("soma por marca", () => {
    const indice = {
      modelos: [{ marca: 0 }, { marca: 1 }, { marca: 0 }],
    } as never;
    const r = somarPorMarca(
      [
        { modelo: 0, qtd: 2 },
        { modelo: 1, qtd: 5 },
        { modelo: 2, qtd: 3 },
      ],
      indice,
    );
    expect([...r]).toEqual([
      [0, 5],
      [1, 5],
    ]);
  });

  it("resume anos", () => {
    // 2000: 1, 2010: 0..., 2024: 3 → idade média (26 + 3*2)/4 = 8
    const qtd = new Array(25).fill(0);
    qtd[0] = 1;
    qtd[24] = 3;
    const r = resumirAnos({ inicio: 2000, qtd }, 2026);
    expect(r.total).toBe(4);
    expect(r.idadeMedia).toBeCloseTo(8);
    expect(r.idadeMediana).toBe(2);
    expect(r.ate5).toBeCloseTo(0.75);
    expect(r.mais20).toBeCloseTo(0.25);
    expect(r.anoMaisComum).toBe(2024);
    expect(resumirAnos(null, 2026).idadeMedia).toBeNull();
  });

  it("soma e agrupa histogramas", () => {
    const h = somarHistogramas([
      { inicio: 2001, qtd: [1, 1] },
      null,
      { inicio: 2004, qtd: [5] },
    ])!;
    expect(h).toEqual({ inicio: 2001, qtd: [1, 1, 0, 5] });
    expect(agruparAnos(h, 5)).toEqual([{ de: 2000, ate: 2004, qtd: 7 }]);
    expect(agruparAnos({ inicio: 2004, qtd: [1, 2] }, 5)).toEqual([
      { de: 2000, ate: 2004, qtd: 1 },
      { de: 2005, ate: 2009, qtd: 2 },
    ]);
  });

  it("compara participações", () => {
    expect(razaoParticipacao(4, 100, 2, 100)).toBe(2);
    expect(razaoParticipacao(1, 100, 0, 100)).toBeNull();
    expect(textoRazao(2)).toBe("2× mais comum");
    expect(textoRazao(0.4)).toBe("2,5× menos comum");
    expect(textoRazao(1.05)).toBe("parecido");
    expect(textoRazao(0)).toBe("nenhum aqui");
    expect(textoRazao(null)).toBe("–");
  });

  it("destaca modelos bem mais comuns, com mínimo", () => {
    const ref = (m: number) => [100, 100, 100][m]!;
    const d = destaquesLocais(
      [
        { modelo: 0, qtd: 30 },
        { modelo: 1, qtd: 5 },
        { modelo: 2, qtd: 11 },
      ],
      100,
      ref,
      1000,
      10,
    );
    expect(d.map((x) => x.modelo)).toEqual([0]);
    expect(d[0]!.razao).toBeCloseTo(3);
  });
});
