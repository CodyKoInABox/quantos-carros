import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import {
  ATTR_CSV_COMPARACAO,
  botaoExportarCsvComparacao,
  campoCsvComparacao,
  csvTabelaComparacao,
  gerarCsvComparacao,
  indicesLideres,
  nomeArquivoCsvTabelaComparacao,
  textoEmResumoComparacao,
  textoVantagemSobreSegundo,
  valorSegundo,
  type ItemComparacaoResumoCsv,
} from "./comparar-resumo-csv";

const item = (
  p: Partial<ItemComparacaoResumoCsv> & Pick<ItemComparacaoResumoCsv, "nome">,
): ItemComparacaoResumoCsv => ({
  total: null,
  populacao: null,
  porMil: null,
  automoveis: null,
  motocicletas: null,
  caminhoes: null,
  onibus: null,
  ...p,
});

describe("indicesLideres / valorSegundo", () => {
  it("liderança, empate e ausência de dados", () => {
    expect(indicesLideres([10, 30, 20])).toEqual([1]);
    expect(indicesLideres([10, 10, 5])).toEqual([0, 1]);
    expect(indicesLideres([null, undefined, NaN])).toEqual([]);
    expect(valorSegundo([10, 30, 20], [1])).toBe(20);
    expect(valorSegundo([30, 30], [0, 1])).toBe(null);
  });
});

describe("textoVantagemSobreSegundo", () => {
  it("usa vezes (≥2×), % a mais e nunca divide por zero", () => {
    expect(textoVantagemSobreSegundo(200, 100)).toBe("2 vezes");
    expect(textoVantagemSobreSegundo(250, 100)).toBe("2,5 vezes");
    expect(textoVantagemSobreSegundo(120, 100)).toBe("20,00% a mais");
    expect(textoVantagemSobreSegundo(100, 0)).toBe(null);
    expect(textoVantagemSobreSegundo(100, null)).toBe(null);
    expect(textoVantagemSobreSegundo(100, 100)).toBe(null);
  });
});

describe("textoEmResumoComparacao", () => {
  it("destaca frota e motorização com vantagem sobre o 2º", () => {
    const texto = textoEmResumoComparacao([
      item({ nome: "São Paulo (SP)", total: 2000, porMil: 400 }),
      item({ nome: "Rio de Janeiro (RJ)", total: 1000, porMil: 500 }),
    ]);
    expect(texto).toContain("São Paulo (SP) tem a maior frota");
    expect(texto).toMatch(/2 vezes a de Rio de Janeiro/);
    expect(texto).toContain("Em motorização, Rio de Janeiro (RJ) lidera");
    expect(texto).toMatch(/25,00% a mais que São Paulo/);
  });

  it("trata empate na frota e liderança distinta na motorização", () => {
    const texto = textoEmResumoComparacao([
      item({ nome: "A", total: 100, porMil: 200 }),
      item({ nome: "B", total: 100, porMil: 300 }),
    ]);
    expect(texto).toContain("A e B empatam na maior frota");
    expect(texto).toContain("Em motorização, B lidera");
  });

  it("ignora divisão por zero e dados ausentes sem inventar vantagem", () => {
    const soUmComFrota = textoEmResumoComparacao([
      item({ nome: "A", total: 50, porMil: null }),
      item({ nome: "B", total: 0, porMil: null }),
    ]);
    expect(soUmComFrota).toContain("A tem a maior frota");
    expect(soUmComFrota).not.toMatch(/vezes|% a mais/);
    expect(soUmComFrota).not.toContain("motorização");

    const semDados = textoEmResumoComparacao([
      item({ nome: "A" }),
      item({ nome: "B" }),
    ]);
    expect(semDados).toBe("");
  });

  it("funciona com 3+ itens (líder vs 2º)", () => {
    const texto = textoEmResumoComparacao([
      item({ nome: "Sul", total: 100, porMil: 400 }),
      item({ nome: "Sudeste", total: 500, porMil: 450 }),
      item({ nome: "Nordeste", total: 200, porMil: 300 }),
    ]);
    expect(texto).toContain("Sudeste tem a maior frota");
    expect(texto).toMatch(/2,5 vezes a de Nordeste/);
    expect(texto).toContain("Em motorização, Sudeste lidera");
  });

  it("exige pelo menos 2 itens", () => {
    expect(textoEmResumoComparacao([item({ nome: "A", total: 1 })])).toBe("");
  });
});

describe("csvTabelaComparacao", () => {
  const itens: ItemComparacaoResumoCsv[] = [
    item({
      nome: "São Paulo (SP)",
      total: 1000,
      populacao: 2000,
      porMil: 500.5,
      automoveis: 600,
      motocicletas: 200,
      caminhoes: 50,
      onibus: 30,
    }),
    item({
      nome: '=CMD|" "|calc',
      total: 100,
      populacao: 400,
      porMil: 250,
      automoveis: 40,
      motocicletas: 20,
      caminhoes: 5,
      onibus: 2,
    }),
  ];

  it("gera BOM UTF-8, cabeçalhos e CRLF", () => {
    const csv = csvTabelaComparacao(itens, "2026-10");
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "Nome;Frota Total;População;Veículos por 1.000 hab.;Automóveis;Motocicletas;Caminhões;Ônibus;Mês de Referência",
    );
    expect(linhas[1]).toBe(
      "São Paulo (SP);1000;2000;500,5;600;200;50;30;2026-10",
    );
    expect(linhas.length).toBe(3);
  });

  it("protege formula injection e escapa RFC 4180", () => {
    expect(campoCsvComparacao("=1+1")).toBe("'=1+1");
    expect(campoCsvComparacao("+x")).toBe("'+x");
    expect(campoCsvComparacao("-y")).toBe("'-y");
    expect(campoCsvComparacao("@SUM")).toBe("'@SUM");
    expect(campoCsvComparacao("a;b")).toBe('"a;b"');
    expect(campoCsvComparacao('diz "oi"')).toBe('"diz ""oi"""');
    const csv = gerarCsvComparacao(["Nome"], [['=CMD|" "|calc']]);
    expect(csv).toContain('"\'=CMD|"" ""|calc"');
    const linhas = csvTabelaComparacao(itens, "2026-10")
      .slice(1)
      .trimEnd()
      .split("\r\n");
    expect(linhas[2]!.startsWith("\"'=CMD")).toBe(true);
  });

  it("nome do arquivo limpo com mês", () => {
    expect(nomeArquivoCsvTabelaComparacao("2026-10")).toBe(
      "quantos-carros-comparacao-2026-10.csv",
    );
    expect(nomeArquivoCsvTabelaComparacao("")).toBe(
      "quantos-carros-comparacao.csv",
    );
  });
});

describe("botaoExportarCsvComparacao", () => {
  it("rótulo, aria-label, data attrs e disabled", () => {
    const html = botaoExportarCsvComparacao({
      desabilitado: true,
      ariaLabel: "Exportar CSV da comparação de municípios",
    });
    expect(html).toContain("Exportar CSV");
    expect(html).toContain(ATTR_CSV_COMPARACAO);
    expect(html).toContain("data-baixar-csv");
    expect(html).toContain("rm-csv");
    expect(html).toContain("baixar-csv");
    expect(html).toContain("disabled");
    expect(html).toContain(
      'aria-label="Exportar CSV da comparação de municípios"',
    );
  });
});
