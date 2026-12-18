import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { atalhoCompararComCapital } from "./comparar-capital";
import type { Municipios } from "./dados";
import { CAPITAIS, REGIOES } from "./regiao-estado";

const municipios = JSON.parse(
  readFileSync(
    new URL("../public/data/municipios.json", import.meta.url),
    "utf8",
  ),
) as Municipios;

describe("CAPITAIS × municipios.json", () => {
  it("tem as 27 UFs com código IBGE real no dataset", () => {
    const ufs = REGIOES.flatMap((r) => r.ufs);
    expect(ufs).toHaveLength(27);
    expect(Object.keys(CAPITAIS)).toHaveLength(27);
    for (const uf of ufs) {
      const codigo = CAPITAIS[uf];
      expect(codigo, `capital de ${uf}`).toMatch(/^\d{7}$/);
      const capital = municipios[codigo!];
      expect(
        capital,
        `código ${codigo} (${uf}) em municipios.json`,
      ).toBeDefined();
      expect(capital!.uf).toBe(uf);
      expect(capital!.nome.length).toBeGreaterThan(0);
    }
  });
});

describe("atalhoCompararComCapital", () => {
  it("retorna null na própria capital (incl. Brasília/DF)", () => {
    for (const [uf, codigo] of Object.entries(CAPITAIS)) {
      expect(
        atalhoCompararComCapital(codigo, municipios),
        `capital ${uf} ${codigo}`,
      ).toBeNull();
    }
  });

  it("Blumenau → comparar com Florianópolis", () => {
    const r = atalhoCompararComCapital("4202404", municipios);
    expect(r).toEqual({
      codigo: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      hash: "#/comparar?cidades=4202404,4205407",
    });
  });

  it("Campinas → comparar com São Paulo", () => {
    const r = atalhoCompararComCapital("3509502", municipios);
    expect(r).toEqual({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      hash: "#/comparar?cidades=3509502,3550308",
    });
  });

  it("município do interior gera hash [atual, capital] da mesma UF", () => {
    const casos: [string, string, string][] = [
      ["3106200", "3118601", "Belo Horizonte"], // Contagem → BH (MG)
      ["3304557", "3303302", "Rio de Janeiro"], // Niterói → RJ
      ["4314902", "4305108", "Porto Alegre"], // Caxias do Sul → POA
    ];
    for (const [codigoCapital, codigoInterior, nomeCapital] of casos) {
      const interior = municipios[codigoInterior]!;
      const r = atalhoCompararComCapital(codigoInterior, municipios);
      expect(r).not.toBeNull();
      expect(r!.codigo).toBe(codigoCapital);
      expect(r!.nome).toBe(nomeCapital);
      expect(r!.uf).toBe(interior.uf);
      expect(r!.hash).toBe(
        `#/comparar?cidades=${codigoInterior},${codigoCapital}`,
      );
    }
  });

  it("código inexistente ou mapa incompleto → null", () => {
    expect(atalhoCompararComCapital("0000000", municipios)).toBeNull();
    expect(
      atalhoCompararComCapital("4202404", {
        "4202404": { nome: "Blumenau", uf: "SC", populacao: 1 },
      }),
    ).toBeNull();
  });
});
