import { describe, expect, it } from "vitest";
import { catalogoPadraoParser } from "./pesquisa-parser";
import {
  gerarSugestoesPesquisa,
  rotuloFiltrosParser,
} from "./pesquisa-sugestoes";

describe("gerarSugestoesPesquisa", () => {
  const cat = {
    ...catalogoPadraoParser(),
    municipios: new Map([
      ["4106902", ["curitiba", "curitiba pr"]],
      ["3550308", ["sao paulo", "sao paulo sp"]],
    ]),
  };

  const ctx = {
    tipos: [
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
    ufs: { SP: "São Paulo", PR: "Paraná", RJ: "Rio de Janeiro" },
    municipios: {
      "4106902": { nome: "Curitiba", uf: "PR" },
      "3550308": { nome: "São Paulo", uf: "SP" },
    },
    rotulosDim: {
      cor: { vermelha: "Vermelha", preta: "Preta" },
      combustivel: { eletrico: "Elétrico" },
    },
  };

  it("gera prévia Aplicar com filtros reconhecidos", () => {
    const s = gerarSugestoesPesquisa("vermelhos Curitiba", cat, ctx);
    expect(s.length).toBeGreaterThan(0);
    expect(s[0]!.tipo).toBe("aplicar");
    expect(s[0]!.rotulo).toMatch(/^Aplicar:/);
    expect(s[0]!.rotulo).toContain("Vermelha");
    expect(s[0]!.rotulo).toContain("Curitiba");
    expect(s[0]!.filtros.cor).toBe("vermelha");
    expect(s[0]!.filtros.local).toEqual({
      tipo: "municipio",
      valor: "4106902",
    });
  });

  it("sugere autocompletar cidade pelo prefixo", () => {
    const s = gerarSugestoesPesquisa("curi", cat, ctx);
    const cidade = s.find((x) => x.id === "mun:4106902");
    expect(cidade).toBeDefined();
    expect(cidade!.rotulo).toContain("Curitiba");
    expect(cidade!.filtros.local).toEqual({
      tipo: "municipio",
      valor: "4106902",
    });
  });

  it("sugere UF, região e marca", () => {
    const uf = gerarSugestoesPesquisa("parana", cat, ctx);
    expect(
      uf.some(
        (x) => x.filtros.local?.tipo === "uf" && x.filtros.local.valor === "PR",
      ),
    ).toBe(true);
    expect(
      gerarSugestoesPesquisa("sudes", cat, ctx).some(
        (x) => x.id === "reg:sudeste",
      ),
    ).toBe(true);
    expect(
      gerarSugestoesPesquisa("pors", cat, ctx).some(
        (x) => x.id === "marca:porsche",
      ),
    ).toBe(true);
  });

  it("sugere modelo Civic com marca honda", () => {
    // Prefixo incompleto → autocompletar modelo (não só "Aplicar").
    const s = gerarSugestoesPesquisa("civi", cat, ctx);
    const modelo = s.find((x) => x.id === "modelo:honda/civic");
    expect(modelo).toBeDefined();
    expect(modelo!.filtros.marca).toBe("honda");
    expect(modelo!.filtros.modelo).toBe("civic");
    expect(modelo!.rotulo).toMatch(/Civic/i);
  });

  it("prévia Aplicar inclui marca+modelo", () => {
    const s = gerarSugestoesPesquisa("Civic no Brasil", cat, ctx);
    expect(s[0]!.tipo).toBe("aplicar");
    expect(s[0]!.filtros.marca).toBe("honda");
    expect(s[0]!.filtros.modelo).toBe("civic");
    expect(s[0]!.rotulo).toMatch(/Honda Civic/i);
  });

  it("limita a no máximo 8 sugestões", () => {
    const s = gerarSugestoesPesquisa("a", cat, ctx, 8);
    expect(s.length).toBeLessThanOrEqual(8);
  });

  it("nunca sugere Sem modelo informado", () => {
    const marcas = new Map(cat.marcas);
    marcas.set("sem-modelo-informado", ["sem modelo informado"]);
    const comLixo = { ...cat, marcas };
    const s = gerarSugestoesPesquisa("sem modelo", comLixo, ctx);
    expect(s.every((x) => !/sem modelo informado/i.test(x.rotulo))).toBe(true);
    expect(s.every((x) => x.id !== "marca:sem-modelo-informado")).toBe(true);
  });

  it("rotuloFiltrosParser monta prévia legível", () => {
    expect(
      rotuloFiltrosParser(
        {
          resto: [],
          tipo: "AUTOMOVEL",
          cor: "vermelha",
          local: { tipo: "municipio", valor: "4106902" },
        },
        ctx,
      ),
    ).toBe("Automóvel · Cor: Vermelha · Curitiba (PR)");
  });
});
