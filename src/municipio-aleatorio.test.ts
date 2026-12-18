import { describe, expect, it } from "vitest";
import { sortearMunicipioAleatorio } from "./municipio-aleatorio";

describe("sortearMunicipioAleatorio", () => {
  const lista = (
    codigos: readonly string[],
  ): readonly { codigo: string; nome: string }[] =>
    codigos.map((codigo) => ({ codigo, nome: codigo }));

  it("retorna null para lista vazia", () => {
    expect(sortearMunicipioAleatorio([])).toBeNull();
    expect(sortearMunicipioAleatorio([], "3550308")).toBeNull();
  });

  it("devolve o único município quando não há exclusão", () => {
    expect(sortearMunicipioAleatorio(lista(["3550308"]))?.codigo).toBe(
      "3550308",
    );
    expect(
      sortearMunicipioAleatorio(lista(["3550308"]), "1100015")?.codigo,
    ).toBe("3550308");
  });

  it("retorna null quando o único município é excluído", () => {
    expect(sortearMunicipioAleatorio(lista(["3550308"]), "3550308")).toBeNull();
  });

  it("exclui excluirCodigo entre várias opções", () => {
    const mun = lista(["1100015", "3550308", "3304557"]);
    for (let i = 0; i < 40; i++) {
      const sorteado = sortearMunicipioAleatorio(mun, "3550308");
      expect(sorteado?.codigo).not.toBe("3550308");
      expect(["1100015", "3304557"]).toContain(sorteado?.codigo);
    }
  });

  it("é determinístico com aleatorio customizado e clampeia >= 1", () => {
    const mun = lista(["a", "b", "c"]);
    expect(sortearMunicipioAleatorio(mun, undefined, () => 0)?.codigo).toBe(
      "a",
    );
    expect(sortearMunicipioAleatorio(mun, undefined, () => 0.5)?.codigo).toBe(
      "b",
    );
    expect(
      sortearMunicipioAleatorio(mun, undefined, () => 0.9999)?.codigo,
    ).toBe("c");
    expect(sortearMunicipioAleatorio(mun, undefined, () => 1)?.codigo).toBe(
      "c",
    );
    expect(sortearMunicipioAleatorio(mun, undefined, () => 2)?.codigo).toBe(
      "c",
    );
    expect(sortearMunicipioAleatorio(mun, undefined, () => -0.5)?.codigo).toBe(
      "a",
    );
  });
});
