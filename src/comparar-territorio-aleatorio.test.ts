import { describe, expect, it } from "vitest";
import {
  botaoInverterOrdem,
  botaoSortearComparacao,
  botaoTodasRegioesComparar,
  candidatosMunicipiosComparar,
  hashCompararTodasRegioes,
  mesmaDupla,
  sortearComparacaoEstados,
  sortearComparacaoMunicipios,
  sortearComparacaoRegioes,
  temItensParaInverterOrdem,
  temItensParaSortearComparacao,
  type MunicipioParaCompararAleatorio,
} from "./comparar-territorio-aleatorio";
import { hashComparar } from "./comparar";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";

function mun(
  codigo: string,
  populacao: number,
  frota: number,
): MunicipioParaCompararAleatorio {
  return { codigo, populacao, frota };
}

/** RNG cíclico a partir de uma sequência fixa (para testes determinísticos). */
function rngDe(valores: readonly number[]): () => number {
  let i = 0;
  return () => {
    const v = valores[i % valores.length]!;
    i += 1;
    return v;
  };
}

describe("mesmaDupla", () => {
  it("ignora a ordem e exige tamanho 2", () => {
    expect(mesmaDupla(["a", "b"], ["b", "a"])).toBe(true);
    expect(mesmaDupla(["a", "b"], ["a", "c"])).toBe(false);
    expect(mesmaDupla(["a"], ["a", "b"])).toBe(false);
    expect(mesmaDupla(["sp", "rj"], ["RJ", "SP"], (s) => s.toUpperCase())).toBe(
      true,
    );
  });
});

describe("candidatosMunicipiosComparar", () => {
  it("prioriza população ≥ 50 mil ou frota ≥ 20 mil quando há 2+", () => {
    const lista = [
      mun("1", 60_000, 1_000),
      mun("2", 1_000, 25_000),
      mun("3", 1_000, 1_000),
    ];
    expect(candidatosMunicipiosComparar(lista).map((m) => m.codigo)).toEqual([
      "1",
      "2",
    ]);
  });

  it("faz fallback para toda a lista com menos de 2 elegíveis", () => {
    const lista = [mun("1", 60_000, 1_000), mun("2", 1_000, 1_000)];
    expect(candidatosMunicipiosComparar(lista).map((m) => m.codigo)).toEqual([
      "1",
      "2",
    ]);
    const soPequenos = [mun("a", 100, 100), mun("b", 200, 200)];
    expect(
      candidatosMunicipiosComparar(soPequenos).map((m) => m.codigo),
    ).toEqual(["a", "b"]);
  });
});

describe("sortearComparacaoMunicipios", () => {
  const lista = [
    mun("1100015", 60_000, 30_000),
    mun("3550308", 100_000, 50_000),
    mun("3304557", 80_000, 40_000),
    mun("9999999", 100, 100),
  ];

  it("retorna null com menos de 2 municípios", () => {
    expect(sortearComparacaoMunicipios([])).toBeNull();
    expect(sortearComparacaoMunicipios([mun("1", 1, 1)])).toBeNull();
  });

  it("sorteia 2 códigos distintos e devolve o hash pronto", () => {
    const hash = sortearComparacaoMunicipios(lista, undefined, () => 0);
    expect(hash).toMatch(/^#\/comparar\?cidades=/);
    const m = hash!.match(/cidades=([^&]+)/);
    const codigos = m![1]!.split(",");
    expect(codigos).toHaveLength(2);
    expect(codigos[0]).not.toBe(codigos[1]);
    expect(hash).toBe(hashComparar(codigos));
  });

  it("só usa elegíveis quando há pelo menos 2", () => {
    for (let i = 0; i < 30; i++) {
      const hash = sortearComparacaoMunicipios(lista);
      expect(hash).not.toContain("9999999");
    }
  });

  it("evita a dupla atual quando há alternativas", () => {
    const atual = ["1100015", "3550308"];
    for (let i = 0; i < 40; i++) {
      const hash = sortearComparacaoMunicipios(lista, atual);
      expect(hash).not.toBe(hashComparar(atual));
      expect(hash).not.toBe(hashComparar([...atual].reverse()));
    }
  });

  it("repete a única dupla possível em listas pequenas", () => {
    const dois = [mun("a", 60_000, 30_000), mun("b", 80_000, 40_000)];
    expect(sortearComparacaoMunicipios(dois, ["a", "b"], () => 0)).toBe(
      hashComparar(["a", "b"]),
    );
  });

  it("é determinístico com rng customizado e clampeia >= 1", () => {
    const tres = [
      mun("a", 60_000, 1),
      mun("b", 60_000, 1),
      mun("c", 60_000, 1),
    ];
    expect(sortearComparacaoMunicipios(tres, undefined, rngDe([0, 0]))).toBe(
      hashComparar(["a", "b"]),
    );
    // rng >= 1 é clampeado para o último índice em cada escolha.
    expect(sortearComparacaoMunicipios(tres, undefined, () => 1)).toBe(
      hashComparar(["c", "b"]),
    );
  });

  it("faz fallback para lista pequena sem elegíveis suficientes", () => {
    const pequenos = [mun("x", 10, 10), mun("y", 20, 20), mun("z", 30, 30)];
    const hash = sortearComparacaoMunicipios(pequenos, undefined, () => 0);
    expect(hash).toBe(hashComparar(["x", "y"]));
  });
});

describe("sortearComparacaoEstados", () => {
  it("retorna null com menos de 2 UFs", () => {
    expect(sortearComparacaoEstados([])).toBeNull();
    expect(sortearComparacaoEstados(["SP"])).toBeNull();
  });

  it("sorteia 2 UFs distintas e devolve o hash pronto", () => {
    const hash = sortearComparacaoEstados(
      ["sp", "rj", "mg"],
      undefined,
      () => 0,
    );
    expect(hash).toBe(hashCompararEstados(["SP", "RJ"]));
  });

  it("aceita objetos { uf } e normaliza", () => {
    const hash = sortearComparacaoEstados(
      [{ uf: "sc" }, { uf: "pr" }, { uf: "rs" }],
      undefined,
      rngDe([0, 0]),
    );
    expect(hash).toBe(hashCompararEstados(["SC", "PR"]));
  });

  it("evita a dupla atual quando há alternativas", () => {
    const ufs = ["SP", "RJ", "MG", "BA"];
    const atual = ["SP", "RJ"];
    for (let i = 0; i < 40; i++) {
      const hash = sortearComparacaoEstados(ufs, atual);
      expect(hash).not.toBe(hashCompararEstados(atual));
      expect(hash).not.toBe(hashCompararEstados(["rj", "sp"]));
    }
  });

  it("repete a única dupla possível com só 2 estados", () => {
    expect(sortearComparacaoEstados(["SP", "RJ"], ["rj", "sp"], () => 0)).toBe(
      hashCompararEstados(["SP", "RJ"]),
    );
  });

  it("remove UFs duplicadas antes do sorteio", () => {
    expect(
      sortearComparacaoEstados(["sp", "SP", "rj"], undefined, () => 0),
    ).toBe(hashCompararEstados(["SP", "RJ"]));
  });
});

describe("sortearComparacaoRegioes", () => {
  const regioes = ["norte", "nordeste", "sudeste", "sul", "centro-oeste"];

  it("retorna null com menos de 2 regiões", () => {
    expect(sortearComparacaoRegioes([])).toBeNull();
    expect(sortearComparacaoRegioes(["sudeste"])).toBeNull();
  });

  it("sorteia 2 regiões distintas e devolve o hash pronto", () => {
    const hash = sortearComparacaoRegioes(regioes, undefined, () => 0);
    expect(hash).toBe(hashCompararRegioes(["norte", "nordeste"]));
  });

  it("aceita objetos { slug } e normaliza", () => {
    const hash = sortearComparacaoRegioes(
      [{ slug: "Sul" }, { slug: "sudeste" }, { slug: "NORDESTE" }],
      undefined,
      rngDe([0, 0]),
    );
    expect(hash).toBe(hashCompararRegioes(["sul", "sudeste"]));
  });

  it("evita a dupla atual quando há alternativas", () => {
    const atual = ["sudeste", "sul"];
    for (let i = 0; i < 40; i++) {
      const hash = sortearComparacaoRegioes(regioes, atual);
      expect(hash).not.toBe(hashCompararRegioes(atual));
      expect(hash).not.toBe(hashCompararRegioes(["sul", "sudeste"]));
    }
  });

  it("repete a única dupla possível com só 2 regiões", () => {
    expect(
      sortearComparacaoRegioes(["norte", "sul"], ["sul", "norte"], () => 0),
    ).toBe(hashCompararRegioes(["norte", "sul"]));
  });

  it("remove slugs duplicados antes do sorteio", () => {
    expect(
      sortearComparacaoRegioes(
        ["sudeste", "Sudeste", "nordeste"],
        undefined,
        () => 0,
      ),
    ).toBe(hashCompararRegioes(["sudeste", "nordeste"]));
  });
});

describe("hashCompararTodasRegioes / botaoTodasRegioesComparar", () => {
  it("monta o hash com todas as regiões únicas na ordem", () => {
    expect(
      hashCompararTodasRegioes([
        "norte",
        "nordeste",
        "sudeste",
        "sul",
        "centro-oeste",
      ]),
    ).toBe(
      hashCompararRegioes([
        "norte",
        "nordeste",
        "sudeste",
        "sul",
        "centro-oeste",
      ]),
    );
    expect(
      hashCompararTodasRegioes([
        { slug: "Sul" },
        { slug: "sul" },
        { slug: "norte" },
      ]),
    ).toBe(hashCompararRegioes(["sul", "norte"]));
    expect(hashCompararTodasRegioes(["sudeste"])).toBeNull();
    expect(hashCompararTodasRegioes([])).toBeNull();
  });

  it("omite o botão quando já estão todas selecionadas", () => {
    expect(botaoTodasRegioesComparar(5, 5, "data-cmp-todas-reg")).toBe("");
    expect(botaoTodasRegioesComparar(3, 1, "data-cmp-todas-reg")).toBe("");
    expect(botaoTodasRegioesComparar(0, 0, "data-cmp-todas-reg")).toBe("");
  });

  it("monta HTML discreto quando faltam regiões", () => {
    const html = botaoTodasRegioesComparar(2, 5, "data-cmp-todas-reg");
    expect(html).toContain('type="button"');
    expect(html).toContain("copiar-link");
    expect(html).toContain("data-cmp-todas-reg");
    expect(html).toContain("Todas as 5 regiões");
    expect(html).toContain(
      'title="Selecionar as 5 regiões do Brasil para comparar"',
    );
    expect(
      botaoTodasRegioesComparar(0, 5, "data-cmp-todas-reg", 'A <&">'),
    ).toContain("A &lt;&amp;&quot;&gt;");
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoTodasRegioesComparar(0, 5, "onclick=alert(1)")).toBe("");
    expect(botaoTodasRegioesComparar(0, 5, "")).toBe("");
  });
});

describe("temItensParaSortearComparacao / botaoSortearComparacao", () => {
  it("só libera o atalho com pelo menos 2 itens", () => {
    expect(temItensParaSortearComparacao(0)).toBe(false);
    expect(temItensParaSortearComparacao(1)).toBe(false);
    expect(temItensParaSortearComparacao(2)).toBe(true);
    expect(temItensParaSortearComparacao(Number.NaN)).toBe(false);
  });

  it("omite o botão com menos de 2 e monta HTML com 2+", () => {
    expect(botaoSortearComparacao(1, "data-cmp-sortear")).toBe("");
    const html = botaoSortearComparacao(
      2,
      "data-cmp-sortear-mun",
      "Sortear municípios",
      "Sortear duas cidades distintas",
    );
    expect(html).toContain('type="button"');
    expect(html).toContain("copiar-link");
    expect(html).toContain("data-cmp-sortear-mun");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear municípios");
    expect(html).toContain('title="Sortear duas cidades distintas"');
    expect(html).toContain('aria-label="Sortear duas cidades distintas"');
    expect(botaoSortearComparacao(5, "data-cmp-sortear", 'A <&">')).toContain(
      "A &lt;&amp;&quot;&gt;",
    );
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoSortearComparacao(5, "onclick=alert(1)")).toBe("");
    expect(botaoSortearComparacao(5, "data-ok data-outro")).toBe("");
    expect(botaoSortearComparacao(5, "")).toBe("");
  });
});

describe("temItensParaInverterOrdem / botaoInverterOrdem", () => {
  it("só libera Inverter ordem com 2+ itens", () => {
    expect(temItensParaInverterOrdem(0)).toBe(false);
    expect(temItensParaInverterOrdem(1)).toBe(false);
    expect(temItensParaInverterOrdem(2)).toBe(true);
    expect(temItensParaInverterOrdem(Number.NaN)).toBe(false);

    expect(botaoInverterOrdem(1, "data-cmp-inverter-ordem-mun")).toBe("");
    const html = botaoInverterOrdem(
      2,
      "data-cmp-inverter-ordem-mun",
      "cidades",
    );
    expect(html).toContain("copiar-link");
    expect(html).toContain("data-cmp-inverter-ordem-mun");
    expect(html).toContain("data-inverter-ordem");
    expect(html).toContain("Inverter ordem");
    expect(html).toContain("Inverter a ordem das cidades comparadas");
    expect(
      botaoInverterOrdem(3, "data-cmp-inverter-ordem-est", "estados"),
    ).toContain("Inverter a ordem dos estados comparados");
    expect(
      botaoInverterOrdem(3, "data-cmp-inverter-ordem-reg", "regioes"),
    ).toContain("Inverter a ordem das regiões comparadas");
    expect(botaoInverterOrdem(5, "onclick=x")).toBe("");
  });
});
