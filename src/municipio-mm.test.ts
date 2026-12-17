import { describe, expect, it } from "vitest";
import { linhasMarcas, linhasModelos } from "./municipio-mm";
import type { FrotaLugarMM, IndiceMM, Marca, Modelo } from "./mm";

const marca = (id: number, slug: string, total = 1000): Marca =>
  ({
    id,
    nome: slug,
    slug,
    grupo: "veiculo",
    total,
    arquivo: -1,
  }) as Marca;

const modelo = (
  id: number,
  marcaId: number,
  slug: string,
  total = 100,
): Modelo =>
  ({
    id,
    marca: marcaId,
    nome: slug,
    slug,
    grupo: "veiculo",
    total,
  }) as Modelo;

const indice: IndiceMM = {
  mes: "2026-01",
  marcas: [
    marca(0, "volkswagen", 5_000_000),
    marca(1, "ferrari", 800),
    marca(2, "porsche", 12_000),
    marca(3, "fiat", 4_000_000),
  ],
  modelos: [
    modelo(0, 0, "gol", 2_000_000),
    modelo(1, 1, "488", 50),
    modelo(2, 2, "911", 3000),
    modelo(3, 3, "uno", 500_000),
    modelo(4, 1, "roma", 20),
  ],
  anos: null,
  semAno: 0,
  pedacos: {},
  idadeMinima: 10,
  fonte: {
    fonte: "test",
    pagina: "",
    arquivo: "",
    url: "",
    modificado_utc: null,
    total_arquivo: 10_000_000,
    sem_municipio: 0,
    total_municipios: 10_000_000,
    total_por_tipo: 10_000_000,
    diferenca_por_tipo: 0,
    marca_modelo_sem_informacao: 0,
  },
};

const cidade: FrotaLugarMM = {
  modelos: [
    { modelo: 0, qtd: 500, idade: 12 },
    { modelo: 1, qtd: 2, idade: null },
    { modelo: 2, qtd: 5, idade: 8 },
    { modelo: 3, qtd: 300, idade: 15 },
    { modelo: 4, qtd: 1, idade: null },
  ],
  anos: null,
  semAno: 0,
};

describe("linhasMarcas", () => {
  it("marca exclusivas com destaque/grupo e comuns sem (sem misturar carros e motos)", () => {
    const porMarca = new Map([
      [0, 500],
      [1, 3],
      [2, 5],
      [3, 300],
    ]);
    const linhas = linhasMarcas(indice, 808, porMarca);
    const porNome = Object.fromEntries(
      linhas.map((l) => [
        l.ordem.nome,
        { destaque: l.destaque, grupo: l.grupo },
      ]),
    );
    expect(porNome).toEqual({
      volkswagen: { destaque: false, grupo: undefined },
      ferrari: { destaque: true, grupo: "Carros exclusivos" },
      porsche: { destaque: true, grupo: "Carros exclusivos" },
      fiat: { destaque: false, grupo: undefined },
    });
  });
});

describe("linhasModelos", () => {
  it("marca modelos de marcas exclusivas com destaque/grupo", () => {
    const linhas = linhasModelos(indice, cidade, 808);
    const porNome = Object.fromEntries(
      linhas.map((l) => [
        l.ordem.nome,
        { destaque: l.destaque, grupo: l.grupo },
      ]),
    );
    expect(porNome).toEqual({
      "volkswagen gol": { destaque: false, grupo: undefined },
      "ferrari 488": { destaque: true, grupo: "Carros exclusivos" },
      "porsche 911": { destaque: true, grupo: "Carros exclusivos" },
      "fiat uno": { destaque: false, grupo: undefined },
      "ferrari roma": { destaque: true, grupo: "Carros exclusivos" },
    });
  });
});
