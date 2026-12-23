import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import {
  badgesModeloExclusivo,
  csvDistribuicaoModeloExclusivo,
  filtrarCidadesDetalheExclusivo,
  hashPesquisaExclusivoLocal,
  lerChaveDetalheExclusivo,
  marcaCasaComGeo,
  modeloCasaComCidade,
  montarIndiceGeoMarca,
  pegadaDePosicoes,
  pegadaDoModelo,
  posicoesDoModelo,
  textoResumoDetalheExclusivo,
  totalMarcaNaCidade,
} from "./exclusivos-detalhe";
import type { ArquivoMarca } from "./mm";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      PR: "Paraná",
      RJ: "Rio de Janeiro",
    },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 100_000 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 50_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 80_000 },
  },
  frota: {
    colunas: ["TOTAL"],
    municipios: {
      "3550308": [500],
      "4106902": [200],
      "3304557": [400],
    },
  },
} as unknown as Dados;

/** Posições = índice em Object.keys(municipios).sort() → 3304557, 3550308, 4106902. */
const arquivo: ArquivoMarca = {
  marca: 1,
  modelos: [
    {
      modelo: 10,
      cidades: [
        [1, 7], // São Paulo
        [2, 3], // Curitiba
      ],
      anos: null,
      semAno: 0,
      importados: 2,
      versoes: [
        ["GTB", 5],
        ["Spider", 2],
      ],
    },
  ],
};

describe("lerChaveDetalheExclusivo", () => {
  it("aceita marca/modelo canônicos", () => {
    expect(lerChaveDetalheExclusivo("ferrari/488-gtb")).toEqual({
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
    });
    expect(lerChaveDetalheExclusivo("x")).toBeNull();
    expect(lerChaveDetalheExclusivo("")).toBeNull();
  });
});

describe("pegadaDoModelo", () => {
  it("agrega cidades/UFs/regiões reais do arquivo da marca", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(pegada.total).toBe(10);
    expect(pegada.qtdCidades).toBe(2);
    expect(pegada.qtdUfs).toBe(2);
    expect(pegada.cidadeLider?.nome).toBe("São Paulo");
    expect(pegada.cidadeLider?.uf).toBe("SP");
    expect(pegada.pctCidadeLider).toBeCloseTo(0.7);
    expect(pegada.ufLider?.uf).toBe("SP");
    expect(pegada.regioes.map((r) => r.slug).sort()).toEqual([
      "sudeste",
      "sul",
    ]);
  });

  it("devolve vazio para modelo ausente", () => {
    expect(posicoesDoModelo(arquivo, 999).size).toBe(0);
    expect(pegadaDoModelo(dados, arquivo, 999).total).toBe(0);
  });
});

describe("montarIndiceGeoMarca / marcaCasaComGeo", () => {
  it("permite filtrar por região, UF, IBGE de município e texto de cidade", () => {
    const idx = montarIndiceGeoMarca(dados, "ferrari", arquivo);
    expect(marcaCasaComGeo(idx, { regiao: "sul" })).toBe(true);
    expect(marcaCasaComGeo(idx, { regiao: "norte" })).toBe(false);
    expect(marcaCasaComGeo(idx, { uf: "PR" })).toBe(true);
    expect(marcaCasaComGeo(idx, { uf: "AM" })).toBe(false);
    expect(marcaCasaComGeo(idx, { buscaLocal: "curitiba" })).toBe(true);
    expect(marcaCasaComGeo(idx, { buscaLocal: "manaus" })).toBe(false);
    // IBGE exato: arquivo de teste tem SP (3550308) e Curitiba (4106902).
    expect(marcaCasaComGeo(idx, { cidade: "4106902" })).toBe(true);
    expect(marcaCasaComGeo(idx, { cidade: "3550308" })).toBe(true);
    expect(marcaCasaComGeo(idx, { cidade: "2304400" })).toBe(false);
    expect(marcaCasaComGeo(idx, { cidade: "Curitiba" })).toBe(true);
    expect(marcaCasaComGeo(idx, { cidade: "Manaus" })).toBe(false);
    expect(marcaCasaComGeo(undefined, { uf: "SP" })).toBe(false);
    expect(marcaCasaComGeo(undefined, { cidade: "4106902" })).toBe(false);
    expect(marcaCasaComGeo(undefined, {})).toBe(true);
  });

  it("totalMarcaNaCidade devolve unidades no IBGE (ou 0/null)", () => {
    const idx = montarIndiceGeoMarca(dados, "ferrari", arquivo);
    expect(totalMarcaNaCidade(idx, "3550308")).toBeGreaterThan(0);
    expect(totalMarcaNaCidade(idx, "2304400")).toBe(0);
    expect(totalMarcaNaCidade(undefined, "3550308")).toBeNull();
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(modeloCasaComCidade(pegada, "3550308")).toBe(true);
    expect(modeloCasaComCidade(pegada, "2304400")).toBe(false);
    expect(modeloCasaComCidade(null, "3550308")).toBe(false);
    expect(modeloCasaComCidade(pegada, "")).toBe(true);
  });
});

describe("badges e CSV do detalhe", () => {
  it("combina raridade e pegada", () => {
    const pegada = pegadaDePosicoes(
      dados,
      new Map([
        [1, 1],
        [2, 0],
      ]),
    );
    // total 1 na posição 1 = só SP
    const badges = badgesModeloExclusivo(1, pegada);
    expect(badges[0]).toBe("Único no Brasil");
    expect(badges.some((b) => b.startsWith("Em "))).toBe(true);
  });

  it("filtra cidades e gera CSV", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(filtrarCidadesDetalheExclusivo(pegada.cidades, "curi")).toHaveLength(
      1,
    );
    const csv = csvDistribuicaoModeloExclusivo(pegada.cidades, "2026-10");
    expect(csv).toContain("3550308");
    expect(csv).toContain("Curitiba");
  });

  it("monta link de pesquisa e resumo", () => {
    expect(
      hashPesquisaExclusivoLocal({
        marcaSlug: "ferrari",
        modeloSlug: "roma",
        local: { tipo: "municipio", codigo: "3550308" },
      }),
    ).toContain("local=municipio%3A3550308");
    const texto = textoResumoDetalheExclusivo({
      marcaNome: "Ferrari",
      modeloNome: "Roma",
      total: 10,
      pegada: pegadaDoModelo(dados, arquivo, 10),
      mes: "2026-10",
    });
    expect(texto).toContain("Ferrari Roma");
    expect(texto).toContain("São Paulo");
  });
});
