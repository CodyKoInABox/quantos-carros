import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
  eModeloSemInformacao,
  eSemModeloInformado,
  lerComModeloDoHash,
  somarModelosDefinidos,
} from "./dados-mm";

describe("eSemModeloInformado", () => {
  it("reconhece o nome canônico (com trim e maiúsculas)", () => {
    expect(eSemModeloInformado(NOME_SEM_MODELO_INFORMADO)).toBe(true);
    expect(eSemModeloInformado("  sem modelo informado  ")).toBe(true);
    expect(eSemModeloInformado("SEM MODELO INFORMADO")).toBe(true);
  });

  it("rejeita modelos reais", () => {
    expect(eSemModeloInformado("Chiron")).toBe(false);
    expect(eSemModeloInformado("911")).toBe(false);
    expect(eSemModeloInformado("")).toBe(false);
  });
});

describe("eModeloSemInformacao", () => {
  it("aceita slug canônico ou nome", () => {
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
  });

  it("mantém modelo real", () => {
    expect(eModeloSemInformacao({ nome: "Chiron", slug: "chiron" })).toBe(
      false,
    );
  });
});

describe("lerComModeloDoHash", () => {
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
