import { describe, expect, it } from "vitest";
import {
  CHAVE_PESQUISA_HISTORICO,
  MAX_PESQUISA_HISTORICO,
  adicionarPesquisaHistorico,
  limparPesquisaHistorico,
  lerPesquisaHistorico,
  removerPesquisaHistorico,
  type ItemPesquisaHistorico,
} from "./pesquisa-historico";

function armazem(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => (k in dados ? dados[k]! : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
    removeItem: (k: string) => {
      delete dados[k];
    },
  };
}

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("bloqueado");
  },
  removeItem: () => {
    throw new Error("bloqueado");
  },
};

const sp: ItemPesquisaHistorico = {
  rotulo: "Elétrico · São Paulo (SP)",
  href: "#/pesquisa?local=uf%3Asp&combustivel=eletrico",
};

const rj: ItemPesquisaHistorico = {
  rotulo: "Vermelha · Rio de Janeiro (RJ)",
  href: "#/pesquisa?local=uf%3Arj&cor=vermelha",
};

const curitiba: ItemPesquisaHistorico = {
  rotulo: "Carros pretos em Curitiba",
  href: "#/pesquisa?q=Carros%20pretos%20em%20Curitiba&local=mun%3A4106902&cor=preta",
};

describe("lerPesquisaHistorico", () => {
  it("devolve lista vazia sem chave", () => {
    expect(lerPesquisaHistorico(armazem())).toEqual([]);
  });

  it("lê itens válidos", () => {
    const a = armazem({
      [CHAVE_PESQUISA_HISTORICO]: JSON.stringify([sp, rj]),
    });
    expect(lerPesquisaHistorico(a)).toEqual([sp, rj]);
  });

  it("migra chave legada qc-pesquisa-recentes", () => {
    const a = armazem({
      "qc-pesquisa-recentes": JSON.stringify([sp, rj]),
    });
    expect(lerPesquisaHistorico(a)).toEqual([sp, rj]);
    expect(a.dados[CHAVE_PESQUISA_HISTORICO]).toBe(JSON.stringify([sp, rj]));
    expect(a.dados["qc-pesquisa-recentes"]).toBeUndefined();
  });

  it("recupera de JSON corrompido e ignora inválidos", () => {
    expect(
      lerPesquisaHistorico(armazem({ [CHAVE_PESQUISA_HISTORICO]: "{x" })),
    ).toEqual([]);
    const a = armazem({
      [CHAVE_PESQUISA_HISTORICO]: JSON.stringify([
        sp,
        { rotulo: "", href: "#/pesquisa?x=1" },
        { rotulo: "X", href: "#/marca/x" },
        { ...sp, rotulo: "duplicado" },
        null,
      ]),
    });
    expect(lerPesquisaHistorico(a)).toEqual([sp]);
  });

  it("não quebra com armazenamento indisponível", () => {
    expect(lerPesquisaHistorico(null)).toEqual([]);
    expect(lerPesquisaHistorico(quebrado)).toEqual([]);
  });
});

describe("adicionarPesquisaHistorico", () => {
  it("adiciona no topo e deduplica por href", () => {
    const a = armazem();
    expect(adicionarPesquisaHistorico(sp, a)).toEqual([sp]);
    expect(adicionarPesquisaHistorico(rj, a)).toEqual([rj, sp]);
    expect(adicionarPesquisaHistorico(sp, a)).toEqual([sp, rj]);
  });

  it("ignora página vazia sem query", () => {
    const a = armazem();
    expect(
      adicionarPesquisaHistorico({ rotulo: "Pesquisa", href: "#/pesquisa" }, a),
    ).toEqual([]);
  });

  it(`mantém no máximo ${MAX_PESQUISA_HISTORICO} itens`, () => {
    const a = armazem();
    for (let i = 0; i < MAX_PESQUISA_HISTORICO + 3; i++) {
      adicionarPesquisaHistorico(
        { rotulo: `C${i}`, href: `#/pesquisa?cor=c${i}` },
        a,
      );
    }
    const lista = lerPesquisaHistorico(a);
    expect(lista).toHaveLength(MAX_PESQUISA_HISTORICO);
    expect(lista[0]?.href).toBe(
      `#/pesquisa?cor=c${MAX_PESQUISA_HISTORICO + 2}`,
    );
  });

  it("funciona sem armazenamento", () => {
    expect(adicionarPesquisaHistorico(sp, null)).toEqual([sp]);
    expect(adicionarPesquisaHistorico(rj, quebrado)).toEqual([rj]);
  });
});

describe("removerPesquisaHistorico", () => {
  it("remove um item individual pelo href", () => {
    const a = armazem();
    adicionarPesquisaHistorico(sp, a);
    adicionarPesquisaHistorico(rj, a);
    adicionarPesquisaHistorico(curitiba, a);
    expect(removerPesquisaHistorico(rj.href, a)).toEqual([curitiba, sp]);
    expect(lerPesquisaHistorico(a)).toEqual([curitiba, sp]);
  });

  it("é no-op se o href não existir", () => {
    const a = armazem();
    adicionarPesquisaHistorico(sp, a);
    expect(removerPesquisaHistorico(rj.href, a)).toEqual([sp]);
  });

  it("não quebra se o armazenamento falhar", () => {
    expect(removerPesquisaHistorico(sp.href, null)).toEqual([]);
    expect(removerPesquisaHistorico(sp.href, quebrado)).toEqual([]);
  });
});

describe("limparPesquisaHistorico", () => {
  it("apaga a chave", () => {
    const a = armazem({ [CHAVE_PESQUISA_HISTORICO]: JSON.stringify([sp]) });
    limparPesquisaHistorico(a);
    expect(a.dados[CHAVE_PESQUISA_HISTORICO]).toBeUndefined();
  });

  it("também remove a chave legada", () => {
    const a = armazem({
      [CHAVE_PESQUISA_HISTORICO]: JSON.stringify([sp]),
      "qc-pesquisa-recentes": JSON.stringify([rj]),
    });
    limparPesquisaHistorico(a);
    expect(a.dados[CHAVE_PESQUISA_HISTORICO]).toBeUndefined();
    expect(a.dados["qc-pesquisa-recentes"]).toBeUndefined();
  });

  it("não quebra se o armazenamento falhar", () => {
    expect(() => limparPesquisaHistorico(null)).not.toThrow();
    expect(() => limparPesquisaHistorico(quebrado)).not.toThrow();
  });
});
