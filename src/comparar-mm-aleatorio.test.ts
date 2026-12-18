import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  FROTA_MINIMA_RELEVANTE,
  TOP_N_RELEVANTE,
  botaoSortearComparacao,
  hashCompararAleatorio,
  listarElegiveisCompararMM,
  mesmoConjuntoComparar,
  poolRelevanteComparar,
  sortearComparacaoMM,
  sortearItensComparar,
  temItensParaSortearComparacao,
  type ItemCompararAleatorio,
} from "./comparar-mm-aleatorio";

function marca(
  id: number,
  slug: string,
  total: number,
  grupo: Marca["grupo"] = "veiculo",
): Marca {
  return {
    id,
    nome: slug,
    slug,
    grupo,
    total,
    arquivo: -1,
  };
}

function modelo(
  id: number,
  marcaId: number,
  slug: string,
  total: number,
  grupo: Modelo["grupo"] = "veiculo",
  nome = slug,
): Modelo {
  return { id, marca: marcaId, nome, slug, grupo, total };
}

function indiceFake(
  marcas: Marca[],
  modelos: Modelo[] = [],
): Pick<IndiceMM, "marcas" | "modelos"> {
  return { marcas, modelos };
}

function itens(
  lista: readonly { chave: string; total: number; nome?: string }[],
): ItemCompararAleatorio[] {
  return lista.map((i) => ({
    chave: i.chave,
    total: i.total,
    nome: i.nome ?? i.chave,
  }));
}

/** RNG cíclico determinístico a partir de uma sequência em [0, 1). */
function rngSeq(vals: number[]): () => number {
  let i = 0;
  return () => {
    const v = vals[i % vals.length]!;
    i += 1;
    return v;
  };
}

describe("listarElegiveisCompararMM", () => {
  it("lista marcas sem grupo sem_informacao", () => {
    const idx = indiceFake([
      marca(0, "vw", 100),
      marca(1, "fiat", 50),
      marca(2, "x", 1, "sem_informacao"),
    ]);
    expect(
      listarElegiveisCompararMM(idx, "marcas").map((m) => m.chave),
    ).toEqual(["vw", "fiat"]);
  });

  it('exclui sempre "Sem modelo informado" e sem_informacao nos modelos', () => {
    const marcas = [marca(0, "vw", 100), marca(1, "fiat", 50)];
    const modelos = [
      modelo(0, 0, "gol", 80),
      modelo(
        1,
        0,
        SLUG_SEM_MODELO_INFORMADO,
        20,
        "veiculo",
        NOME_SEM_MODELO_INFORMADO,
      ),
      modelo(2, 1, "uno", 40),
      modelo(3, 1, "lixo", 1, "sem_informacao"),
    ];
    const idx = indiceFake(marcas, modelos);
    expect(
      listarElegiveisCompararMM(idx, "modelos").map((m) => m.chave),
    ).toEqual(["vw/gol", "fiat/uno"]);
  });
});

describe("poolRelevanteComparar", () => {
  it("prefere top N ∪ frota ≥ 1000 e faz fallback se o preferido for curto", () => {
    const muitos = itens([
      ...Array.from({ length: TOP_N_RELEVANTE + 5 }, (_, i) => ({
        chave: `top-${i}`,
        total: 50_000 - i,
      })),
      { chave: "medio", total: FROTA_MINIMA_RELEVANTE },
      { chave: "raro", total: 1 },
    ]);
    const pool = poolRelevanteComparar(muitos, 2);
    expect(pool.some((p) => p.chave === "raro")).toBe(false);
    expect(pool.some((p) => p.chave === "medio")).toBe(true);
    expect(pool.length).toBeGreaterThanOrEqual(TOP_N_RELEVANTE);

    const pequenos = itens([
      { chave: "a", total: 3 },
      { chave: "b", total: 2 },
      { chave: "c", total: 1 },
    ]);
    // Todos cabem no top N → pool preferido; lista inteira se preferido < qtd
    expect(poolRelevanteComparar(pequenos, 2).map((p) => p.chave)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(
      poolRelevanteComparar(itens([{ chave: "só", total: 1 }]), 2),
    ).toEqual(itens([{ chave: "só", total: 1 }]));
  });
});

describe("sortearItensComparar", () => {
  it("sorteia itens distintos na quantidade pedida", () => {
    const lista = itens([
      { chave: "a", total: 5000 },
      { chave: "b", total: 4000 },
      { chave: "c", total: 3000 },
      { chave: "d", total: 2000 },
    ]);
    const s = sortearItensComparar(lista, {
      quantidade: 2,
      rng: rngSeq([0, 0]),
    });
    expect(s).toHaveLength(2);
    expect(new Set(s!.map((x) => x.chave)).size).toBe(2);
  });

  it("retorna null com lista menor que a quantidade", () => {
    expect(
      sortearItensComparar(itens([{ chave: "a", total: 10 }]), {
        quantidade: 2,
      }),
    ).toBeNull();
    expect(sortearItensComparar([], { quantidade: 2 })).toBeNull();
  });

  it("evita repetir exatamente o conjunto já selecionado quando há opções", () => {
    const lista = itens([
      { chave: "a", total: 5000 },
      { chave: "b", total: 4000 },
      { chave: "c", total: 3000 },
    ]);
    for (let i = 0; i < 30; i++) {
      const s = sortearItensComparar(lista, {
        quantidade: 2,
        excluirConjunto: ["a", "b"],
        rng: () => Math.random(),
      });
      expect(s).toHaveLength(2);
      expect(
        mesmoConjuntoComparar(
          s!.map((x) => x.chave),
          ["a", "b"],
        ),
      ).toBe(false);
    }
  });

  it("aceita o único conjunto possível quando a lista tem exatamente a quantidade", () => {
    const lista = itens([
      { chave: "a", total: 10 },
      { chave: "b", total: 5 },
    ]);
    const s = sortearItensComparar(lista, {
      quantidade: 2,
      excluirConjunto: ["b", "a"],
      rng: () => 0,
    });
    expect(
      mesmoConjuntoComparar(
        s!.map((x) => x.chave),
        ["a", "b"],
      ),
    ).toBe(true);
  });

  it("é determinístico com rng customizado e clampeia fora de [0, 1)", () => {
    const lista = itens([
      { chave: "a", total: 5000 },
      { chave: "b", total: 4000 },
      { chave: "c", total: 3000 },
    ]);
    expect(
      sortearItensComparar(lista, { quantidade: 2, rng: () => 0 })!.map(
        (x) => x.chave,
      ),
    ).toEqual(["a", "b"]);
    expect(
      sortearItensComparar(lista, { quantidade: 2, rng: () => 0.999 })!.map(
        (x) => x.chave,
      ),
    ).toEqual(["c", "b"]);
    expect(
      sortearItensComparar(lista, { quantidade: 1, rng: () => -1 })![0]!.chave,
    ).toBe("a");
    expect(
      sortearItensComparar(lista, { quantidade: 1, rng: () => 2 })![0]!.chave,
    ).toBe("c");
  });

  it("usa fallback do pool relevante em listas pequenas (todos < 1000)", () => {
    const lista = itens([
      { chave: "x", total: 3 },
      { chave: "y", total: 2 },
      { chave: "z", total: 1 },
    ]);
    const s = sortearItensComparar(lista, {
      quantidade: 2,
      rng: () => 0,
    });
    expect(s).toHaveLength(2);
    expect(s!.every((i) => i.total < FROTA_MINIMA_RELEVANTE)).toBe(true);
  });
});

describe("hashCompararAleatorio / sortearComparacaoMM", () => {
  it("gera hash de marcas e modelos", () => {
    expect(
      hashCompararAleatorio("marcas", [{ chave: "vw" }, { chave: "fiat" }]),
    ).toBe("#/comparar/marcas?itens=vw,fiat");
    expect(
      hashCompararAleatorio("modelos", [
        { chave: "vw/gol" },
        { chave: "fiat/uno" },
      ]),
    ).toBe("#/comparar/modelos?itens=vw/gol,fiat/uno");
  });

  it("preserva ?com_modelo=1 só em marcas", () => {
    expect(
      hashCompararAleatorio("marcas", [{ chave: "vw" }, { chave: "fiat" }], {
        comModelo: true,
      }),
    ).toBe("#/comparar/marcas?itens=vw,fiat&com_modelo=1");
    expect(
      hashCompararAleatorio(
        "modelos",
        [{ chave: "vw/gol" }, { chave: "fiat/uno" }],
        { comModelo: true },
      ),
    ).toBe("#/comparar/modelos?itens=vw/gol,fiat/uno");
  });

  it("sortearComparacaoMM monta hash com comModelo e ignora Sem modelo informado", () => {
    const idx = indiceFake(
      [marca(0, "vw", 5000), marca(1, "fiat", 4000), marca(2, "ford", 3000)],
      [
        modelo(0, 0, "gol", 2000),
        modelo(
          1,
          0,
          SLUG_SEM_MODELO_INFORMADO,
          9000,
          "veiculo",
          NOME_SEM_MODELO_INFORMADO,
        ),
        modelo(2, 1, "uno", 1500),
        modelo(3, 2, "ka", 1200),
      ],
    );
    const marcas = sortearComparacaoMM(idx, "marcas", {
      rng: () => 0,
      comModelo: true,
    });
    expect(marcas?.hash).toBe("#/comparar/marcas?itens=vw,fiat&com_modelo=1");

    const modelos = sortearComparacaoMM(idx, "modelos", {
      rng: () => 0,
      excluirConjunto: ["vw/gol", "fiat/uno"],
    });
    expect(modelos).not.toBeNull();
    expect(
      modelos!.itens.every(
        (i) => !i.chave.endsWith("/" + SLUG_SEM_MODELO_INFORMADO),
      ),
    ).toBe(true);
    expect(modelos!.hash.startsWith("#/comparar/modelos?itens=")).toBe(true);
    expect(modelos!.hash).not.toContain("com_modelo");
  });
});

describe("temItensParaSortearComparacao / botaoSortearComparacao", () => {
  it("só libera o atalho com elegíveis suficientes", () => {
    expect(temItensParaSortearComparacao(0)).toBe(false);
    expect(temItensParaSortearComparacao(1)).toBe(false);
    expect(temItensParaSortearComparacao(2)).toBe(true);
    expect(temItensParaSortearComparacao(Number.NaN)).toBe(false);
  });

  it("omite o botão com menos de 2 e monta HTML com 2+", () => {
    expect(
      botaoSortearComparacao("marcas", 1, "data-mm-sortear-comparacao"),
    ).toBe("");
    const html = botaoSortearComparacao(
      "marcas",
      2,
      "data-mm-sortear-comparacao",
    );
    expect(html).toContain('type="button"');
    expect(html).toContain("copiar-link");
    expect(html).toContain("data-mm-sortear-comparacao");
    expect(html).toContain("Sortear comparação");
    expect(html).toContain("Sortear 2 marcas");
    expect(
      botaoSortearComparacao("modelos", 5, "data-mm-sortear-comparacao"),
    ).toContain("Sortear 2 modelos");
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoSortearComparacao("marcas", 5, "onclick=alert(1)")).toBe("");
    expect(botaoSortearComparacao("marcas", 5, "data-ok data-outro")).toBe("");
    expect(botaoSortearComparacao("marcas", 5, "")).toBe("");
  });
});
