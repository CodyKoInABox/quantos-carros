import { describe, expect, it } from "vitest";
import { formatarInteiro } from "./format";

describe("formatarInteiro", () => {
  it("usa ponto como separador de milhar", () => {
    expect(formatarInteiro(1234567)).toBe("1.234.567");
  });

  it("mantém números pequenos sem separador", () => {
    expect(formatarInteiro(729)).toBe("729");
  });

  it("formata zero", () => {
    expect(formatarInteiro(0)).toBe("0");
  });
});
