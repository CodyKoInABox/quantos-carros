import { describe, expect, it } from "vitest";
import {
  consultaCasaComNomeMarca,
  formasTokenMarca,
  limparPrefixosConsultaMarca,
  tokensConsultaMarca,
} from "./marcas-busca";
import {
  ESTADO_MM_PADRAO,
  filtrarLinhasRankingMM,
  montarRankingMM,
  type ItemRankingMM,
  type LinhaRankingMM,
} from "./ranking-mm";

const marcas: ItemRankingMM[] = [
  { id: 0, nome: "Ferrari", chave: "ferrari", qtd: 80 },
  { id: 1, nome: "Porsche", chave: "porsche", qtd: 400 },
  { id: 2, nome: "BMW", chave: "bmw", qtd: 5000 },
  { id: 3, nome: "Lamborghini", chave: "lamborghini", qtd: 40 },
  { id: 4, nome: "Volkswagen", chave: "volkswagen", qtd: 9000 },
  { id: 5, nome: "Fiat", chave: "fiat", qtd: 8000 },
  { id: 6, nome: "Ducati", chave: "ducati", qtd: 120 },
];

function linhasMarcas(): LinhaRankingMM[] {
  return montarRankingMM(
    marcas,
    { ...ESTADO_MM_PADRAO, tipo: "marcas" },
    null,
    "marcas",
  ).linhas;
}

describe("limparPrefixosConsultaMarca / formasTokenMarca", () => {
  it("remove prefixos naturais em português", () => {
    expect(limparPrefixosConsultaMarca("quantas ferraris")).toBe("ferraris");
    expect(limparPrefixosConsultaMarca("Quantos BMWs")).toBe("bmws");
    expect(limparPrefixosConsultaMarca("carros da volkswagen")).toBe(
      "volkswagen",
    );
    expect(limparPrefixosConsultaMarca("carros do Fiat")).toBe("fiat");
    expect(limparPrefixosConsultaMarca("motos da Ducati")).toBe("ducati");
    expect(limparPrefixosConsultaMarca("marca Porsche")).toBe("porsche");
    expect(limparPrefixosConsultaMarca("  ")).toBe("");
  });

  it("singulariza plurais naturais de marcas", () => {
    expect(formasTokenMarca("ferraris")).toContain("ferrari");
    expect(formasTokenMarca("porsches")).toContain("porsche");
    expect(formasTokenMarca("bmws")).toContain("bmw");
    expect(formasTokenMarca("lamborghinis")).toContain("lamborghini");
    expect(formasTokenMarca("ferrari")).toEqual(["ferrari"]);
  });

  it("descarta tokens de ruído após o prefixo", () => {
    expect(tokensConsultaMarca("quantas ferraris")).toEqual(["ferraris"]);
    expect(tokensConsultaMarca("carros da volkswagen")).toEqual(["volkswagen"]);
  });
});

describe("consultaCasaComNomeMarca / filtrarLinhasRankingMM (naturais)", () => {
  it("casa plurais com o nome singular da marca", () => {
    expect(consultaCasaComNomeMarca("ferraris", "Ferrari")).toBe(true);
    expect(consultaCasaComNomeMarca("porsches", "Porsche")).toBe(true);
    expect(consultaCasaComNomeMarca("bmws", "BMW")).toBe(true);
    expect(consultaCasaComNomeMarca("lamborghinis", "Lamborghini")).toBe(true);
    expect(consultaCasaComNomeMarca("ferraris", "Fiat")).toBe(false);
  });

  it("casa frases com prefixos naturais", () => {
    expect(consultaCasaComNomeMarca("quantas ferraris", "Ferrari")).toBe(true);
    expect(consultaCasaComNomeMarca("carros da volkswagen", "Volkswagen")).toBe(
      true,
    );
    expect(consultaCasaComNomeMarca("motos da ducati", "Ducati")).toBe(true);
  });

  it("filtrarLinhasRankingMM encontra marcas por plural/prefixo e preserva pos", () => {
    const base = linhasMarcas();
    const ferrari = base.find((l) => l.chave === "ferrari")!;
    const porPlural = filtrarLinhasRankingMM(base, "ferraris");
    expect(porPlural.map((l) => l.chave)).toEqual(["ferrari"]);
    expect(porPlural[0]!.pos).toBe(ferrari.pos);

    expect(
      filtrarLinhasRankingMM(base, "quantas ferraris").map((l) => l.chave),
    ).toEqual(["ferrari"]);
    expect(
      filtrarLinhasRankingMM(base, "carros da volkswagen").map((l) => l.chave),
    ).toEqual(["volkswagen"]);
    expect(
      filtrarLinhasRankingMM(base, "porsches").map((l) => l.chave),
    ).toEqual(["porsche"]);
    expect(filtrarLinhasRankingMM(base, "bmws").map((l) => l.chave)).toEqual([
      "bmw",
    ]);
    expect(
      filtrarLinhasRankingMM(base, "lamborghinis").map((l) => l.chave),
    ).toEqual(["lamborghini"]);
  });

  it("consulta vazia devolve cópia; match literal antigo continua válido", () => {
    const base = linhasMarcas();
    const todas = filtrarLinhasRankingMM(base, "  ");
    expect(todas).toEqual(base);
    expect(todas).not.toBe(base);
    expect(
      filtrarLinhasRankingMM(base, "xyzzy-marca").map((l) => l.chave),
    ).toEqual([]);
    expect(filtrarLinhasRankingMM(base, "Fiat").map((l) => l.chave)).toEqual([
      "fiat",
    ]);
    expect(
      filtrarLinhasRankingMM(base, "VOLKSWAGEN").map((l) => l.chave),
    ).toEqual(["volkswagen"]);
  });
});
