import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import type { Dados } from "./dados";
import {
  csvTiposMunicipio,
  hrefPosicaoRankingMunicipio,
  linhasTiposMunicipio,
  nomeArquivoCsvTiposMunicipio,
} from "./municipio";
import { lerEstadoRankingMunicipios } from "./ranking-municipios";
import { ordenarTipos } from "./selecao";

describe("hrefPosicaoRankingMunicipio", () => {
  const indicadores = ["total", "por-mil", "automoveis-por-mil"] as const;

  it("round-trip com UF e no Brasil, com pop: 0", () => {
    for (const indicador of indicadores) {
      for (const uf of ["SP", null] as const) {
        const href = hrefPosicaoRankingMunicipio(indicador, uf);
        const estado = lerEstadoRankingMunicipios(href);
        expect(estado).toEqual({
          indicador,
          tipo: "TOTAL",
          regiao: null,
          uf,
          pop: 0,
          porte: "",
          ordem: "desc",
        });
      }
    }
  });

  it("normaliza UF para maiúsculas no round-trip", () => {
    const href = hrefPosicaoRankingMunicipio("por-mil", "pr");
    expect(lerEstadoRankingMunicipios(href).uf).toBe("PR");
  });
});

const dadosTipos = {
  meta: {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo" },
    populacao: { ano: 2024 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
      { coluna: "CAMINHAO", rotulo: "Caminhão" },
    ],
    senatran: { url: "", modificado_em: null },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
  },
  frota: {
    mes: "2026-01",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"],
    municipios: {
      "3550308": [500, 300, 150, 50],
    },
  },
} as unknown as Dados;

const linhasCsv = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

describe("CSV das tabelas de #/municipio", () => {
  it("tipos: cabeçalho, ordem, valores formatados e nome do arquivo", () => {
    const linhas = linhasTiposMunicipio(
      dadosTipos,
      "3550308",
      ordenarTipos(dadosTipos.meta.tipos),
    );
    const csv = csvTiposMunicipio(linhas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasCsv(csv);
    expect(l[0]).toBe("Tipo;Quantidade;% do total;Por 1.000 hab.");
    expect(l[1]).toBe("Automóvel;300;60,0;300,0");
    expect(l[2]).toBe("Motocicleta;150;30,0;150,0");
    expect(l[3]).toBe("Caminhão;50;10,0;50,0");
    expect(l).toHaveLength(4);
    expect(nomeArquivoCsvTiposMunicipio("sao-paulo", "SP")).toBe(
      "quantos-carros-sao-paulo-sp-tipos.csv",
    );
  });

  it("tipos: escapa células com aspas e ponto e vírgula", () => {
    const csv = csvTiposMunicipio([
      {
        rotulo: 'Tipo "especial";raro',
        qtd: 10,
        pct: 12.5,
        porMil: null,
      },
    ]);
    expect(linhasCsv(csv)[1]).toBe('"Tipo ""especial"";raro";10;12,5;');
  });
});
