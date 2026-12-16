import { describe, expect, it } from "vitest";
import { buscar, criarIndice, moverAtivo, normalizar } from "./busca";

const indice = criarIndice({
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
  "4314902": { nome: "Porto Alegre", uf: "RS", populacao: 1 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 1 },
  "1100015": { nome: "Alta Floresta D'Oeste", uf: "RO", populacao: 1 },
  "3168705": { nome: "Timóteo", uf: "MG", populacao: 1 },
  "3557105": { nome: "Votuporanga", uf: "SP", populacao: 1 },
  "3500000": { nome: "Paulo Afonso", uf: "BA", populacao: 1 },
});

describe("normalizar", () => {
  it("remove acentos e maiúsculas", () => {
    expect(normalizar("São Paulo")).toBe("sao paulo");
    expect(normalizar("TIMÓTEO")).toBe("timoteo");
  });

  it("trata apóstrofos, hífens e espaços", () => {
    expect(normalizar("  Alta   Floresta D'Oeste ")).toBe(
      "alta floresta d oeste",
    );
    expect(normalizar("Embu-Guaçu")).toBe("embu guacu");
  });
});

describe("buscar", () => {
  it("acha sem acento", () => {
    expect(buscar(indice, "sao paulo").map((r) => r.codigo)).toEqual([
      "3550308",
    ]);
    expect(buscar(indice, "timoteo")[0]?.uf).toBe("MG");
  });

  it("põe primeiro o nome igual, depois prefixo, depois palavra", () => {
    const r = buscar(indice, "paulo").map((x) => x.nome);
    expect(r).toEqual(["Paulo Afonso", "São Paulo"]);
    expect(buscar(indice, "porto")[0]?.nome).toBe("Porto Alegre");
  });

  it("acha pelo apóstrofo escrito como espaço", () => {
    expect(buscar(indice, "d oeste")[0]?.nome).toBe("Alta Floresta D'Oeste");
  });

  it("consulta vazia ou sem resultado", () => {
    expect(buscar(indice, "   ")).toEqual([]);
    expect(buscar(indice, "xyz")).toEqual([]);
  });

  it("respeita o limite", () => {
    expect(buscar(indice, "a", 2)).toHaveLength(2);
  });
});

describe("moverAtivo", () => {
  it("navega de forma circular", () => {
    expect(moverAtivo(-1, 1, 3)).toBe(0);
    expect(moverAtivo(-1, -1, 3)).toBe(2);
    expect(moverAtivo(2, 1, 3)).toBe(0);
    expect(moverAtivo(0, -1, 3)).toBe(2);
    expect(moverAtivo(1, 1, 3)).toBe(2);
  });

  it("sem resultados fica -1", () => {
    expect(moverAtivo(-1, 1, 0)).toBe(-1);
  });
});
