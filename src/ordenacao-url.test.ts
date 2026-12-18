import { describe, expect, it } from "vitest";
import {
  PARAM_ORD,
  aplicarOrdEmParams,
  ehDirecaoOrdUrl,
  formatarOrdUrl,
  lerOrdDoHash,
  mesmaOrdUrl,
  parseOrdUrl,
  type EstadoOrdUrl,
} from "./ordenacao-url";

const COLS = ["total", "porMil", "populacao", "nome"] as const;
type Col = (typeof COLS)[number];

const PADRAO: EstadoOrdUrl<Col> = { coluna: "total", direcao: "desc" };

const dirPadrao = (c: Col): "asc" | "desc" => (c === "nome" ? "asc" : "desc");

describe("ehDirecaoOrdUrl", () => {
  it("aceita asc/desc e rejeita o resto", () => {
    expect(ehDirecaoOrdUrl("asc")).toBe(true);
    expect(ehDirecaoOrdUrl("desc")).toBe(true);
    expect(ehDirecaoOrdUrl("ASC")).toBe(false);
    expect(ehDirecaoOrdUrl("")).toBe(false);
    expect(ehDirecaoOrdUrl("up")).toBe(false);
  });
});

describe("parseOrdUrl", () => {
  it("vazio / null / whitespace → padrão", () => {
    expect(parseOrdUrl(null, COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
    expect(parseOrdUrl(undefined, COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
    expect(parseOrdUrl("", COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
    expect(parseOrdUrl("  ", COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
  });

  it("coluna sozinha usa direção padrão da coluna", () => {
    expect(parseOrdUrl("porMil", COLS, PADRAO, dirPadrao)).toEqual({
      coluna: "porMil",
      direcao: "desc",
    });
    expect(parseOrdUrl("nome", COLS, PADRAO, dirPadrao)).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    expect(parseOrdUrl("total", COLS, PADRAO, dirPadrao)).toEqual({
      coluna: "total",
      direcao: "desc",
    });
  });

  it("aceita coluna-asc e coluna-desc (case-insensitive na direção)", () => {
    expect(parseOrdUrl("porMil-asc", COLS, PADRAO, dirPadrao)).toEqual({
      coluna: "porMil",
      direcao: "asc",
    });
    expect(parseOrdUrl("nome-desc", COLS, PADRAO, dirPadrao)).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
    expect(parseOrdUrl("populacao-DESC", COLS, PADRAO, dirPadrao)).toEqual({
      coluna: "populacao",
      direcao: "desc",
    });
  });

  it("coluna inválida ou desconhecida → fallback ao padrão", () => {
    expect(parseOrdUrl("xyz", COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
    expect(parseOrdUrl("xyz-desc", COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
    expect(parseOrdUrl("total-up", COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
    expect(parseOrdUrl("-desc", COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
  });

  it("sem direcaoPadrao customizada assume desc", () => {
    expect(parseOrdUrl("nome", COLS, PADRAO)).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
  });
});

describe("formatarOrdUrl", () => {
  it("omite quando idêntico ao padrão", () => {
    expect(formatarOrdUrl(PADRAO, PADRAO, dirPadrao)).toBeNull();
    expect(
      formatarOrdUrl({ coluna: "total", direcao: "desc" }, PADRAO, dirPadrao),
    ).toBeNull();
  });

  it("só a coluna quando a direção é a padrão da coluna", () => {
    expect(
      formatarOrdUrl({ coluna: "porMil", direcao: "desc" }, PADRAO, dirPadrao),
    ).toBe("porMil");
    expect(
      formatarOrdUrl({ coluna: "nome", direcao: "asc" }, PADRAO, dirPadrao),
    ).toBe("nome");
  });

  it("coluna-direção quando a direção difere da padrão da coluna", () => {
    expect(
      formatarOrdUrl({ coluna: "porMil", direcao: "asc" }, PADRAO, dirPadrao),
    ).toBe("porMil-asc");
    expect(
      formatarOrdUrl({ coluna: "nome", direcao: "desc" }, PADRAO, dirPadrao),
    ).toBe("nome-desc");
    expect(
      formatarOrdUrl({ coluna: "total", direcao: "asc" }, PADRAO, dirPadrao),
    ).toBe("total-asc");
  });
});

describe("mesmaOrdUrl / ida e volta", () => {
  it("mesmaOrdUrl compara coluna e direção", () => {
    expect(
      mesmaOrdUrl(
        { coluna: "total", direcao: "desc" },
        { coluna: "total", direcao: "desc" },
      ),
    ).toBe(true);
    expect(
      mesmaOrdUrl(
        { coluna: "total", direcao: "desc" },
        { coluna: "total", direcao: "asc" },
      ),
    ).toBe(false);
  });

  it("formatar → parse preserva o estado (exceto padrão omitido)", () => {
    const casos: EstadoOrdUrl<Col>[] = [
      { coluna: "porMil", direcao: "desc" },
      { coluna: "nome", direcao: "asc" },
      { coluna: "porMil", direcao: "asc" },
      { coluna: "nome", direcao: "desc" },
      { coluna: "total", direcao: "asc" },
    ];
    for (const e of casos) {
      const raw = formatarOrdUrl(e, PADRAO, dirPadrao);
      expect(raw).not.toBeNull();
      expect(parseOrdUrl(raw, COLS, PADRAO, dirPadrao)).toEqual(e);
    }
    expect(formatarOrdUrl(PADRAO, PADRAO, dirPadrao)).toBeNull();
    expect(parseOrdUrl(null, COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
  });
});

describe("lerOrdDoHash", () => {
  it("lê ?ord= do hash e ignora outros params", () => {
    expect(
      lerOrdDoHash("#/brasil?ord=porMil&q=sul", COLS, PADRAO, dirPadrao),
    ).toEqual({ coluna: "porMil", direcao: "desc" });
    expect(
      lerOrdDoHash("#/estado/SP?q=campinas&ord=nome", COLS, PADRAO, dirPadrao),
    ).toEqual({ coluna: "nome", direcao: "asc" });
    expect(lerOrdDoHash("#/brasil", COLS, PADRAO, dirPadrao)).toEqual(PADRAO);
    expect(lerOrdDoHash("#/brasil?ord=xyz", COLS, PADRAO, dirPadrao)).toEqual(
      PADRAO,
    );
  });

  it("aceita nome de parâmetro customizado (ex.: ord_cidades)", () => {
    expect(
      lerOrdDoHash(
        "#/exclusivos?ord_cidades=nome&ord=porMil&q=ferrari",
        COLS,
        PADRAO,
        dirPadrao,
        "ord_cidades",
      ),
    ).toEqual({ coluna: "nome", direcao: "asc" });
    expect(
      lerOrdDoHash(
        "#/exclusivos?ord_cidades=xyz",
        COLS,
        PADRAO,
        dirPadrao,
        "ord_cidades",
      ),
    ).toEqual(PADRAO);
  });
});

describe("aplicarOrdEmParams (preserva ?q= e demais)", () => {
  it("define, remove e preserva (undefined)", () => {
    const p = new URLSearchParams("q=sul&com_modelo=1");
    aplicarOrdEmParams(p, "porMil");
    expect(p.get(PARAM_ORD)).toBe("porMil");
    expect(p.get("q")).toBe("sul");
    expect(p.get("com_modelo")).toBe("1");

    aplicarOrdEmParams(p, null);
    expect(p.has(PARAM_ORD)).toBe(false);
    expect(p.get("q")).toBe("sul");

    p.set(PARAM_ORD, "nome");
    aplicarOrdEmParams(p, undefined);
    expect(p.get(PARAM_ORD)).toBe("nome");
    expect(p.get("q")).toBe("sul");
  });

  it("aceita nome de parâmetro customizado sem tocar em ?ord=", () => {
    const p = new URLSearchParams("q=ferrari&ord=total");
    aplicarOrdEmParams(p, "nome", "ord_cidades");
    expect(p.get("ord_cidades")).toBe("nome");
    expect(p.get(PARAM_ORD)).toBe("total");
    expect(p.get("q")).toBe("ferrari");
    aplicarOrdEmParams(p, null, "ord_cidades");
    expect(p.has("ord_cidades")).toBe(false);
    expect(p.get(PARAM_ORD)).toBe("total");
  });

  it("fluxo típico: atualizar ord mantém q; atualizar q mantém ord", () => {
    const p = new URLSearchParams();
    p.set("q", "nordeste");
    const ord = formatarOrdUrl(
      { coluna: "populacao", direcao: "desc" },
      PADRAO,
      dirPadrao,
    );
    aplicarOrdEmParams(p, ord);
    expect(p.toString().replace(/\+/g, "%20")).toContain("q=nordeste");
    expect(p.get(PARAM_ORD)).toBe("populacao");

    // Simula edição de ?q= preservando ord (como hashBrasil / hashMunicipiosLugar).
    p.set("q", "sul");
    expect(p.get(PARAM_ORD)).toBe("populacao");
    expect(p.get("q")).toBe("sul");

    // Voltar ao padrão de ordenação remove só ord.
    aplicarOrdEmParams(p, formatarOrdUrl(PADRAO, PADRAO, dirPadrao));
    expect(p.has(PARAM_ORD)).toBe(false);
    expect(p.get("q")).toBe("sul");
  });
});
