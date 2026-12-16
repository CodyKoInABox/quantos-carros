import { describe, expect, it } from "vitest";
import { filtrarOrdenar } from "./lista";

const linhas = [
  { busca: "Volkswagen Gol", ordem: { qtd: 10, nome: "Gol" }, html: "" },
  { busca: "Fiat Uno", ordem: { qtd: 30, nome: "Uno" }, html: "" },
  { busca: "Citroën C3", ordem: { qtd: 20, nome: "C3" }, html: "" },
];

describe("filtrarOrdenar", () => {
  it("ordena por número decrescente", () => {
    expect(
      filtrarOrdenar(linhas, "", "qtd", false).map((l) => l.ordem.nome),
    ).toEqual(["Uno", "C3", "Gol"]);
  });
  it("ordena por texto crescente", () => {
    expect(
      filtrarOrdenar(linhas, "", "nome", true).map((l) => l.ordem.nome),
    ).toEqual(["C3", "Gol", "Uno"]);
  });
  it("busca sem acento nem caixa", () => {
    expect(
      filtrarOrdenar(linhas, "citroen", "qtd", false).map((l) => l.ordem.nome),
    ).toEqual(["C3"]);
  });
  it("não altera a lista original", () => {
    filtrarOrdenar(linhas, "", "qtd", false);
    expect(linhas[0]!.ordem.nome).toBe("Gol");
  });
});
