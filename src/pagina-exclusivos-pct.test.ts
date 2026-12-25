/**
 * Participações percentuais em `#/exclusivos`: composição (0–100) e
 * separação carros/motos intacta.
 */
import { describe, expect, it } from "vitest";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  tipoExclusivoDaCategoria,
} from "./exclusivos";
import { formatarPctComp } from "./pagina-exclusivos";

describe("formatarPctComp (composição exclusivos)", () => {
  it("1 casa: zero real, limiar < 0,1% e valores normais", () => {
    expect(formatarPctComp(0)).toBe("0,0%");
    expect(formatarPctComp(-0)).toBe("0,0%");
    expect(formatarPctComp(0.004)).toBe("< 0,1%");
    expect(formatarPctComp(0.04)).toBe("< 0,1%");
    expect(formatarPctComp(0.1)).toBe("0,1%");
    expect(formatarPctComp(12.34)).toBe("12,3%");
  });

  it("não duplica o símbolo %", () => {
    expect(formatarPctComp(0.004)).toBe("< 0,1%");
    expect(formatarPctComp(0.004)).not.toContain("%%");
    expect(formatarPctComp(12.34)).not.toContain("%%");
  });
});

describe("separação carros/motos (exclusivos)", () => {
  it("categorias de carro e moto permanecem em abas distintas", () => {
    expect(tipoExclusivoDaCategoria("superesportivos")).toBe("carros");
    expect(tipoExclusivoDaCategoria("alto-luxo")).toBe("carros");
    expect(tipoExclusivoDaCategoria("motos-exclusivas")).toBe("motos");
    expect(tipoExclusivoDaCategoria(ESTADO_EXCLUSIVOS_PADRAO.categoria)).toBe(
      "carros",
    );
  });
});
