import { describe, expect, it } from "vitest";
import {
  CHAVE_RECENTES,
  MAX_RECENTES,
  SUGESTOES_RAPIDAS,
  adicionarRecente,
  limparRecentes,
  lerRecentes,
  type ItemRecente,
} from "./recentes-busca";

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

const sp: ItemRecente = {
  tipo: "cidade",
  nome: "São Paulo",
  detalhe: "SP",
  href: "#/municipio/3550308-sao-paulo",
};

const byd: ItemRecente = {
  tipo: "marca",
  nome: "BYD",
  detalhe: "marca",
  href: "#/marca/byd",
};

const gol: ItemRecente = {
  tipo: "modelo",
  nome: "Volkswagen Gol",
  detalhe: "modelo",
  href: "#/modelo/volkswagen/gol",
};

describe("lerRecentes", () => {
  it("devolve lista vazia sem chave", () => {
    expect(lerRecentes(armazem())).toEqual([]);
  });

  it("lê itens válidos", () => {
    const a = armazem({ [CHAVE_RECENTES]: JSON.stringify([sp, byd]) });
    expect(lerRecentes(a)).toEqual([sp, byd]);
  });

  it("recupera de JSON corrompido", () => {
    expect(lerRecentes(armazem({ [CHAVE_RECENTES]: "{não é json" }))).toEqual(
      [],
    );
    expect(lerRecentes(armazem({ [CHAVE_RECENTES]: '"texto"' }))).toEqual([]);
    expect(lerRecentes(armazem({ [CHAVE_RECENTES]: "null" }))).toEqual([]);
  });

  it("ignora entradas inválidas e deduplica por href", () => {
    const a = armazem({
      [CHAVE_RECENTES]: JSON.stringify([
        sp,
        { tipo: "cidade", nome: "", detalhe: "SP", href: "#/x" },
        { tipo: "xyz", nome: "X", detalhe: "", href: "#/y" },
        { ...sp, nome: "SP duplicado" },
        byd,
        null,
        42,
      ]),
    });
    expect(lerRecentes(a)).toEqual([sp, byd]);
  });

  it("não quebra com armazenamento indisponível", () => {
    expect(lerRecentes(null)).toEqual([]);
    expect(lerRecentes(quebrado)).toEqual([]);
  });
});

describe("adicionarRecente", () => {
  it("adiciona no topo", () => {
    const a = armazem();
    expect(adicionarRecente(sp, a)).toEqual([sp]);
    expect(adicionarRecente(byd, a)).toEqual([byd, sp]);
    expect(JSON.parse(a.dados[CHAVE_RECENTES]!)).toEqual([byd, sp]);
  });

  it("deduplica e move para o topo", () => {
    const a = armazem();
    adicionarRecente(sp, a);
    adicionarRecente(byd, a);
    adicionarRecente(gol, a);
    expect(adicionarRecente(sp, a)).toEqual([sp, gol, byd]);
  });

  it(`mantém no máximo ${MAX_RECENTES} itens`, () => {
    const a = armazem();
    for (let i = 0; i < MAX_RECENTES + 3; i++) {
      adicionarRecente(
        {
          tipo: "marca",
          nome: `M${i}`,
          detalhe: "marca",
          href: `#/marca/m${i}`,
        },
        a,
      );
    }
    const lista = lerRecentes(a);
    expect(lista).toHaveLength(MAX_RECENTES);
    expect(lista[0]?.href).toBe(`#/marca/m${MAX_RECENTES + 2}`);
    expect(lista.at(-1)?.href).toBe("#/marca/m3");
  });

  it("funciona sem armazenamento (só devolve a lista em memória)", () => {
    expect(adicionarRecente(sp, null)).toEqual([sp]);
    expect(adicionarRecente(byd, quebrado)).toEqual([byd]);
  });
});

describe("limparRecentes", () => {
  it("apaga a chave", () => {
    const a = armazem({ [CHAVE_RECENTES]: JSON.stringify([sp]) });
    limparRecentes(a);
    expect(a.dados[CHAVE_RECENTES]).toBeUndefined();
    expect(lerRecentes(a)).toEqual([]);
  });

  it("não quebra se o armazenamento falhar", () => {
    expect(() => limparRecentes(null)).not.toThrow();
    expect(() => limparRecentes(quebrado)).not.toThrow();
  });
});

describe("SUGESTOES_RAPIDAS", () => {
  it("tem 4 ou 5 atalhos reais com hrefs de rota", () => {
    expect(SUGESTOES_RAPIDAS.length).toBeGreaterThanOrEqual(4);
    expect(SUGESTOES_RAPIDAS.length).toBeLessThanOrEqual(5);
    expect(SUGESTOES_RAPIDAS.map((s) => s.href)).toEqual([
      "#/municipio/3550308-sao-paulo",
      "#/estado/MG",
      "#/modelo/volkswagen/gol",
      "#/marca/byd",
      "#/destaques",
    ]);
  });
});
