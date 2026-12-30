import { describe, expect, it } from "vitest";
import {
  nomeArquivoCartao,
  periodoCurto,
  slug,
  textoFonteCompetencia,
} from "./png-texto";

describe("periodoCurto / slug / nomeArquivoCartao", () => {
  it("abreviado o mês longo e preserva faixas já curtas", () => {
    expect(periodoCurto("outubro de 2026")).toBe("out/2026");
    expect(periodoCurto("dez/2013 → out/2026")).toBe("dez/2013 → out/2026");
  });

  it("gera slug e nome de arquivo limpos", () => {
    expect(slug("São José do Vale do Rio Preto")).toBe(
      "sao-jose-do-vale-do-rio-preto",
    );
    expect(nomeArquivoCartao("São Paulo", "SP")).toBe(
      "quantos-carros-sao-paulo-sp.png",
    );
  });
});

describe("textoFonteCompetencia", () => {
  it('formata "Fonte: SENATRAN • outubro de 2026"', () => {
    expect(textoFonteCompetencia("outubro de 2026")).toBe(
      "Fonte: SENATRAN • outubro de 2026",
    );
    expect(textoFonteCompetencia("2026-10")).toBe(
      "Fonte: SENATRAN • outubro de 2026",
    );
    expect(textoFonteCompetencia("out/2026")).toBe(
      "Fonte: SENATRAN • out/2026",
    );
  });

  it("devolve só a fonte quando o mês está vazio", () => {
    expect(textoFonteCompetencia("")).toBe("Fonte: SENATRAN");
    expect(textoFonteCompetencia("   ")).toBe("Fonte: SENATRAN");
  });
});
