import { describe, expect, it } from "vitest";
import {
  FORMAT_VAZIO,
  formatarCompacto,
  formatarContagem,
  formatarDecimal,
  formatarInteiro,
  formatarPercentual,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import { mesCurto } from "./mes-formato";

const semNbsp = (s: string) => s.replace(/\u00a0/g, " ");

describe("format helpers — bordas extras", () => {
  it("nenhum formatador numérico vaza NaN/∞/-0 como texto", () => {
    const formatadores = [
      formatarInteiro,
      formatarDecimal,
      formatarCompacto,
      formatarPorMil,
      formatarPercentual,
      formatarVariacaoPct,
      (v: number | null | undefined) => formatarContagem(v, "item", "itens"),
    ];
    const entradas = [NaN, Infinity, -Infinity, null, undefined, -0];

    for (const fmt of formatadores) {
      for (const v of entradas) {
        const s = fmt(v);
        expect(s).not.toBe("NaN");
        expect(s).not.toBe("Infinity");
        expect(s).not.toBe("-Infinity");
        expect(s).not.toBe("-0");
        expect(s).not.toMatch(/^-0(,0+)?%?$/);
        if (Object.is(v, -0)) {
          // -0 é finito: cai no caminho numérico limpo (0), não no placeholder.
          expect(s).not.toBe(FORMAT_VAZIO);
          expect(s.includes("-0")).toBe(false);
          expect(s).toMatch(/0/);
        } else if (v === null || v === undefined || !Number.isFinite(v)) {
          expect(s).toBe(FORMAT_VAZIO);
        }
      }
    }
  });

  it("compacto com nbsp tipográfico do Intl", () => {
    expect(semNbsp(formatarCompacto(1_200_000))).toMatch(/1,2\s*mi/);
  });
});

describe("mesCurto (competência curta)", () => {
  it("formata AAAA-MM e preserva inválidos", () => {
    expect(mesCurto("2026-10")).toBe("out/2026");
    expect(mesCurto("2026-01")).toBe("jan/2026");
    expect(mesCurto("2026-13")).toBe("2026-13");
    expect(mesCurto("lixo")).toBe("lixo");
  });
});
