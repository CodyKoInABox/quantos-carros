import { describe, expect, it } from "vitest";
import {
  CHAVE_PESQUISA_RECENTES,
  MAX_PESQUISA_RECENTES,
  adicionarPesquisaRecente,
  limparPesquisaRecentes,
  lerPesquisaRecentes,
  type ItemPesquisaRecente,
} from "./pesquisa-recentes";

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

const sp: ItemPesquisaRecente = {
  rotulo: "Elétrico · São Paulo (SP)",
  href: "#/pesquisa?local=uf%3Asp&combustivel=eletrico",
};

const rj: ItemPesquisaRecente = {
  rotulo: "Vermelha · Rio de Janeiro (RJ)",
  href: "#/pesquisa?local=uf%3Arj&cor=vermelha",
};

describe("lerPesquisaRecentes", () => {
  it("devolve lista vazia sem chave", () => {
    expect(lerPesquisaRecentes(armazem())).toEqual([]);
  });

  it("lê itens válidos", () => {
    const a = armazem({
      [CHAVE_PESQUISA_RECENTES]: JSON.stringify([sp, rj]),
    });
    expect(lerPesquisaRecentes(a)).toEqual([sp, rj]);
  });

  it("recupera de JSON corrompido e ignora inválidos", () => {
    expect(
      lerPesquisaRecentes(armazem({ [CHAVE_PESQUISA_RECENTES]: "{x" })),
    ).toEqual([]);
    const a = armazem({
      [CHAVE_PESQUISA_RECENTES]: JSON.stringify([
        sp,
        { rotulo: "", href: "#/pesquisa?x=1" },
        { rotulo: "X", href: "#/marca/x" },
        { ...sp, rotulo: "duplicado" },
        null,
      ]),
    });
    expect(lerPesquisaRecentes(a)).toEqual([sp]);
  });

  it("não quebra com armazenamento indisponível", () => {
    expect(lerPesquisaRecentes(null)).toEqual([]);
    expect(lerPesquisaRecentes(quebrado)).toEqual([]);
  });
});

describe("adicionarPesquisaRecente", () => {
  it("adiciona no topo e deduplica por href", () => {
    const a = armazem();
    expect(adicionarPesquisaRecente(sp, a)).toEqual([sp]);
    expect(adicionarPesquisaRecente(rj, a)).toEqual([rj, sp]);
    expect(adicionarPesquisaRecente(sp, a)).toEqual([sp, rj]);
  });

  it("ignora página vazia sem query", () => {
    const a = armazem();
    expect(
      adicionarPesquisaRecente({ rotulo: "Pesquisa", href: "#/pesquisa" }, a),
    ).toEqual([]);
  });

  it(`mantém no máximo ${MAX_PESQUISA_RECENTES} itens`, () => {
    const a = armazem();
    for (let i = 0; i < MAX_PESQUISA_RECENTES + 3; i++) {
      adicionarPesquisaRecente(
        { rotulo: `C${i}`, href: `#/pesquisa?cor=c${i}` },
        a,
      );
    }
    const lista = lerPesquisaRecentes(a);
    expect(lista).toHaveLength(MAX_PESQUISA_RECENTES);
    expect(lista[0]?.href).toBe(`#/pesquisa?cor=c${MAX_PESQUISA_RECENTES + 2}`);
  });

  it("funciona sem armazenamento", () => {
    expect(adicionarPesquisaRecente(sp, null)).toEqual([sp]);
    expect(adicionarPesquisaRecente(rj, quebrado)).toEqual([rj]);
  });
});

describe("limparPesquisaRecentes", () => {
  it("apaga a chave", () => {
    const a = armazem({ [CHAVE_PESQUISA_RECENTES]: JSON.stringify([sp]) });
    limparPesquisaRecentes(a);
    expect(a.dados[CHAVE_PESQUISA_RECENTES]).toBeUndefined();
  });

  it("não quebra se o armazenamento falhar", () => {
    expect(() => limparPesquisaRecentes(null)).not.toThrow();
    expect(() => limparPesquisaRecentes(quebrado)).not.toThrow();
  });
});
