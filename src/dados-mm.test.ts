import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  PARAM_COM_MODELO,
  QUERY_COM_MODELO,
  ROTULO_IGNORAR_SEM_MODELO,
  SLUG_SEM_MODELO_INFORMADO,
  SUFIXO_COM_MODELO_ATIVO,
  VALOR_COM_MODELO,
  aplicarComModeloEmParams,
  comModeloNoHash,
  eModeloSemInformacao,
  eModeloSemInformacaoPorChave,
  eNomeSemModeloInformado,
  eSemModeloInformado,
  lerComModeloDoHash,
  serializarComModelo,
  somarModelosDefinidos,
} from "./dados-mm";

describe("eSemModeloInformado", () => {
  it("reconhece o nome canônico (com trim e maiúsculas)", () => {
    expect(eSemModeloInformado(NOME_SEM_MODELO_INFORMADO)).toBe(true);
    expect(eSemModeloInformado("  sem modelo informado  ")).toBe(true);
    expect(eSemModeloInformado("SEM MODELO INFORMADO")).toBe(true);
  });

  it("rejeita modelos reais e compostos", () => {
    expect(eSemModeloInformado("Chiron")).toBe(false);
    expect(eSemModeloInformado("911")).toBe(false);
    expect(eSemModeloInformado("")).toBe(false);
    expect(eSemModeloInformado("Bugatti Sem modelo informado")).toBe(false);
  });
});

describe("eNomeSemModeloInformado", () => {
  it("aceita canônico e composto (caixa/espaços)", () => {
    expect(eNomeSemModeloInformado(NOME_SEM_MODELO_INFORMADO)).toBe(true);
    expect(eNomeSemModeloInformado("  SEM MODELO INFORMADO  ")).toBe(true);
    expect(eNomeSemModeloInformado("Bugatti Sem modelo informado")).toBe(true);
    expect(eNomeSemModeloInformado("  fiat SEM MODELO INFORMADO ")).toBe(true);
  });

  it("rejeita modelos reais e strings vazias", () => {
    expect(eNomeSemModeloInformado("Chiron")).toBe(false);
    expect(eNomeSemModeloInformado("Sem modelo")).toBe(false);
    expect(eNomeSemModeloInformado("")).toBe(false);
    expect(eNomeSemModeloInformado("   ")).toBe(false);
  });
});

describe("eModeloSemInformacao", () => {
  it("aceita slug canônico, nome canônico ou composto", () => {
    expect(
      eModeloSemInformacao({
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: SLUG_SEM_MODELO_INFORMADO,
      }),
    ).toBe(true);
    expect(
      eModeloSemInformacao({
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: "outro",
      }),
    ).toBe(true);
    expect(
      eModeloSemInformacao({
        nome: "Chiron",
        slug: SLUG_SEM_MODELO_INFORMADO,
      }),
    ).toBe(true);
    expect(
      eModeloSemInformacao({
        nome: "Bugatti Sem modelo informado",
        slug: "chiron",
      }),
    ).toBe(true);
  });

  it("mantém modelo real", () => {
    expect(eModeloSemInformacao({ nome: "Chiron", slug: "chiron" })).toBe(
      false,
    );
  });
});

describe("eModeloSemInformacaoPorChave", () => {
  it("detecta slug vazio, canônico e nome composto", () => {
    expect(eModeloSemInformacaoPorChave("bugatti/")).toBe(true);
    expect(
      eModeloSemInformacaoPorChave("bugatti/" + SLUG_SEM_MODELO_INFORMADO),
    ).toBe(true);
    expect(
      eModeloSemInformacaoPorChave(
        "bugatti/outro",
        "Bugatti Sem modelo informado",
      ),
    ).toBe(true);
    expect(
      eModeloSemInformacaoPorChave(
        SLUG_SEM_MODELO_INFORMADO,
        NOME_SEM_MODELO_INFORMADO,
      ),
    ).toBe(true);
  });

  it("mantém chave de modelo real", () => {
    expect(eModeloSemInformacaoPorChave("bugatti/chiron", "Chiron")).toBe(
      false,
    );
  });
});

describe("lerComModeloDoHash / serializarComModelo", () => {
  it("lê ?com_modelo=1 e ignora outros valores", () => {
    expect(lerComModeloDoHash("#/marca/bugatti?com_modelo=1")).toBe(true);
    expect(lerComModeloDoHash("#/ranking?tipo=modelos&com_modelo=1")).toBe(
      true,
    );
    expect(lerComModeloDoHash("#/exclusivos?com_modelo=1&cat=alto-luxo")).toBe(
      true,
    );
    expect(lerComModeloDoHash("#/marca/bugatti")).toBe(false);
    expect(lerComModeloDoHash("#/marca/bugatti?com_modelo=0")).toBe(false);
    expect(lerComModeloDoHash("#/marca/bugatti?com_modelo=")).toBe(false);
  });

  it("serializa só a forma canônica com_modelo=1", () => {
    expect(PARAM_COM_MODELO).toBe("com_modelo");
    expect(VALOR_COM_MODELO).toBe("1");
    expect(QUERY_COM_MODELO).toBe("com_modelo=1");
    expect(serializarComModelo(true)).toBe("com_modelo=1");
    expect(serializarComModelo(false)).toBe("");
    expect(ROTULO_IGNORAR_SEM_MODELO).toContain(NOME_SEM_MODELO_INFORMADO);
    expect(SUFIXO_COM_MODELO_ATIVO).toContain(NOME_SEM_MODELO_INFORMADO);
  });

  it("aplicarComModeloEmParams liga e desliga sem poluir", () => {
    const p = new URLSearchParams("q=fiat&com_modelo=0");
    aplicarComModeloEmParams(p, true);
    expect(p.get(PARAM_COM_MODELO)).toBe("1");
    expect(p.get("q")).toBe("fiat");
    aplicarComModeloEmParams(p, false);
    expect(p.has(PARAM_COM_MODELO)).toBe(false);
    expect(p.toString()).toBe("q=fiat");
  });

  it("comModeloNoHash acrescenta, preserva e remove o param", () => {
    expect(comModeloNoHash("#/marca/bugatti", true)).toBe(
      "#/marca/bugatti?com_modelo=1",
    );
    expect(comModeloNoHash("#/marca/bugatti?q=sp", true)).toBe(
      "#/marca/bugatti?q=sp&com_modelo=1",
    );
    expect(comModeloNoHash("#/marca/bugatti?com_modelo=0&q=sp", true)).toBe(
      "#/marca/bugatti?q=sp&com_modelo=1",
    );
    expect(comModeloNoHash("#/marca/bugatti?com_modelo=1&q=sp", false)).toBe(
      "#/marca/bugatti?q=sp",
    );
    expect(comModeloNoHash("#/marca/bugatti?com_modelo=1", false)).toBe(
      "#/marca/bugatti",
    );
    // Não reencoda barras/vírgulas de `#/comparar/modelos?itens=…`.
    expect(
      comModeloNoHash("#/comparar/modelos?itens=fiat/uno,volkswagen/gol", true),
    ).toBe("#/comparar/modelos?itens=fiat/uno,volkswagen/gol&com_modelo=1");
  });
});

describe("somarModelosDefinidos", () => {
  it("caso Bugatti: 1 Chiron + 50 Sem modelo informado → total 1", () => {
    const r = somarModelosDefinidos([
      {
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: SLUG_SEM_MODELO_INFORMADO,
        total: 50,
      },
      { nome: "Chiron", slug: "chiron", total: 1 },
    ]);
    expect(r).toEqual({ total: 1, ignorados: 50, qtdIgnorados: 1 });
  });

  it("só genéricos → total 0", () => {
    expect(
      somarModelosDefinidos([
        {
          nome: NOME_SEM_MODELO_INFORMADO,
          slug: SLUG_SEM_MODELO_INFORMADO,
          total: 12,
        },
      ]),
    ).toEqual({ total: 0, ignorados: 12, qtdIgnorados: 1 });
  });

  it("sem genéricos preserva a soma", () => {
    expect(
      somarModelosDefinidos([
        { nome: "911", slug: "911", total: 10 },
        { nome: "Cayman", slug: "cayman", total: 3 },
      ]),
    ).toEqual({ total: 13, ignorados: 0, qtdIgnorados: 0 });
  });
});
