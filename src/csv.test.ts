import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BOM_UTF8,
  botaoBaixarCsv,
  campoCsv,
  escaparCelulaCsv,
  gerarCsv,
  mesReferenciaArquivo,
  montarNomeArquivoCsv,
  numeroCsv,
  protegerFormulaCsv,
} from "./csv";
import {
  COLUNAS_LUGAR,
  csvBrasil,
  csvCompararCidades,
  csvCompararMM,
  csvLugar,
  csvMarca,
  csvModelo,
  csvMunicipio,
  nomeCsvComparacao,
  nomeCsvLugar,
  nomeCsvMarca,
  nomeCsvModelo,
  nomeCsvMunicipio,
} from "./csv-paginas";
import { lugarEstado, lugarRegiao, regiaoPorSlug } from "./regiao-estado";
import { dadosDoItem, resolverItens } from "./comparar-mm";
import { decodificarBlocoMarca, decodificarIndice } from "./mm";
import type { ArquivoMarca } from "./mm";
import type { Dados } from "./dados";

const json = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const dados = {
  meta: {
    ufs: { SP: "São Paulo", RJ: "Rio de Janeiro", BA: "Bahia" },
    populacao: { ano: 2026 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
      { coluna: "CAMINHAO", rotulo: 'Caminhão "pesado"; x' },
    ],
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 0 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 500 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"],
    municipios: {
      "3550308": [600, 400, 150, 50],
      "3509502": [200, 100, 80, 20],
      "3304557": [300, 200, 90, 10],
      "2927408": [100, 50, 50, 0],
    },
  },
} as unknown as Dados;

const linhasDe = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

describe("csv.ts", () => {
  it("escapa ; aspas e quebras de linha e aceita nulos", () => {
    expect(escaparCelulaCsv("São Paulo")).toBe("São Paulo");
    expect(escaparCelulaCsv("Automóvel")).toBe("Automóvel");
    expect(escaparCelulaCsv("Município")).toBe("Município");
    expect(escaparCelulaCsv("a;b")).toBe('"a;b"');
    expect(escaparCelulaCsv('diz "oi"')).toBe('"diz ""oi"""');
    expect(escaparCelulaCsv("x\ny")).toBe('"x\ny"');
    expect(escaparCelulaCsv("x\ry")).toBe('"x\ry"');
    expect(escaparCelulaCsv(null)).toBe("");
    expect(escaparCelulaCsv(undefined)).toBe("");
    expect(escaparCelulaCsv(0)).toBe("0");
  });

  it("protege fórmulas (= + - @) sem quebrar números negativos reais", () => {
    expect(protegerFormulaCsv("=1+1")).toBe("'=1+1");
    expect(protegerFormulaCsv("+cmd")).toBe("'+cmd");
    expect(protegerFormulaCsv("-2+2")).toBe("'-2+2");
    expect(protegerFormulaCsv("@SUM")).toBe("'@SUM");
    expect(protegerFormulaCsv("\t=1")).toBe("'\t=1");
    expect(protegerFormulaCsv("São Paulo")).toBe("São Paulo");
    expect(protegerFormulaCsv("Automóvel")).toBe("Automóvel");
    expect(protegerFormulaCsv(42)).toBe(42);
    expect(protegerFormulaCsv(-7)).toBe(-7);
    expect(protegerFormulaCsv(null)).toBe(null);
    expect(protegerFormulaCsv(undefined)).toBe(undefined);
    // Literais numéricos (pt-BR e en) não recebem o prefixo '
    expect(protegerFormulaCsv("-12")).toBe("-12");
    expect(protegerFormulaCsv("-12,5")).toBe("-12,5");
    expect(protegerFormulaCsv("-12.5")).toBe("-12.5");
    expect(protegerFormulaCsv(numeroCsv(-12.34, 1))).toBe("-12,3");
  });

  it("campoCsv combina anti-fórmula e escape RFC 4180", () => {
    expect(campoCsv("São Paulo")).toBe("São Paulo");
    expect(campoCsv("a;b")).toBe('"a;b"');
    expect(campoCsv('diz "oi"')).toBe('"diz ""oi"""');
    expect(campoCsv("x\ny")).toBe('"x\ny"');
    expect(campoCsv("=CMD|' '/C calc")).toBe("'=CMD|' '/C calc");
    expect(campoCsv('=diz "oi"')).toBe('"\'=diz ""oi"""');
    expect(campoCsv(12)).toBe("12");
    expect(campoCsv(-3)).toBe("-3");
    expect(campoCsv(numeroCsv(-1.5, 1))).toBe("-1,5");
  });

  it("gera CSV com BOM UTF-8, ; e CRLF (acentos intactos)", () => {
    const csv = gerarCsv(
      ["Município", "Tipo"],
      [
        ["São Paulo", "Automóvel"],
        [null, "x;y"],
        ["Hack", '=CMD|" "|calc'],
        ["Queda", numeroCsv(-2.5, 1)],
      ],
    );
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv).toBe(
      BOM_UTF8 +
        "Município;Tipo\r\n" +
        "São Paulo;Automóvel\r\n" +
        ';"x;y"\r\n' +
        'Hack;"\'=CMD|"" ""|calc"\r\n' +
        "Queda;-2,5\r\n",
    );
  });

  it("número com vírgula decimal (positivos e negativos)", () => {
    expect(numeroCsv(12.34, 1)).toBe("12,3");
    expect(numeroCsv(-12.34, 1)).toBe("-12,3");
    expect(numeroCsv(null, 1)).toBe("");
    expect(numeroCsv(Number.NaN, 1)).toBe("");
  });

  it("mesReferenciaArquivo e montarNomeArquivoCsv", () => {
    expect(mesReferenciaArquivo("2026-10")).toBe("2026-10");
    expect(mesReferenciaArquivo(" 2026-10 ")).toBe("2026-10");
    expect(mesReferenciaArquivo("2026-10-01")).toBe(null);
    expect(mesReferenciaArquivo("")).toBe(null);
    expect(mesReferenciaArquivo(undefined)).toBe(null);
    expect(
      montarNomeArquivoCsv([
        "quantos-carros-municipio",
        "sao-paulo",
        "sp",
        mesReferenciaArquivo("2026-10"),
      ]),
    ).toBe("quantos-carros-municipio-sao-paulo-sp-2026-10.csv");
    expect(montarNomeArquivoCsv(["quantos-carros-brasil", null, ""])).toBe(
      "quantos-carros-brasil.csv",
    );
  });

  it("botão", () => {
    expect(botaoBaixarCsv()).toContain("data-baixar-csv");
    expect(botaoBaixarCsv()).toContain("Baixar CSV");
  });
});

describe("CSV da cidade", () => {
  it("resumo, tipos e extras", () => {
    const csv = csvMunicipio(dados, "3550308", {
      evolucao: { meses: ["2013-12", "2014-12"], serie: [null, 450] },
      marcas: { itens: [{ nome: "Volkswagen", qtd: 300 }], total: 600 },
      modelos: { itens: [{ nome: 'VW; "Gol"', qtd: 100 }], total: 600 },
    });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_LUGAR.join(";"));
    expect(l).toContain("Resumo;Município;São Paulo;");
    expect(l).toContain("Resumo;UF;SP;São Paulo");
    expect(l).toContain("Resumo;Total de veículos;600;");
    expect(l).toContain("Resumo;Veículos por 1.000 hab.;600,0;");
    expect(l).toContain("Resumo;Automóveis por 1.000 hab.;400,0;");
    expect(l).toContain("Resumo;Motocicletas por 1.000 hab.;150,0;");
    expect(l).toContain(
      'Tipo de veículo;"Caminhão ""pesado""; x";50;8,3% do total | 50,0 por 1.000 hab.',
    );
    expect(l).toContain("Evolução;2014-12;450;Total de veículos");
    expect(l.some((x) => x.startsWith("Evolução;2013-12"))).toBe(false);
    expect(l).toContain("Marca;Volkswagen;300;50,0% da frota com marca/modelo");
    expect(l).toContain(
      'Modelo;"VW; ""Gol""";100;16,7% da frota com marca/modelo',
    );
    // Todas as linhas com 4 colunas (aspas respeitadas).
    for (const linha of l) {
      const cols = linha.match(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/g) ?? [];
      expect(cols.length).toBe(3);
    }
  });

  it("sem extras e população zero", () => {
    const l = linhasDe(csvMunicipio(dados, "3509502"));
    expect(l).toContain("Resumo;Veículos por 1.000 hab.;;");
    expect(l.some((x) => x.startsWith("Evolução"))).toBe(false);
    expect(l.some((x) => x.startsWith("Marca"))).toBe(false);
  });

  it("nome do arquivo inclui mês de referência", () => {
    expect(nomeCsvMunicipio(dados, "3550308")).toBe(
      "quantos-carros-municipio-sao-paulo-sp-2026-10.csv",
    );
  });
});

describe("CSV de estado, região e Brasil", () => {
  it("estado com todos os municípios", () => {
    const l = linhasDe(csvLugar(dados, lugarEstado("SP", dados.meta.ufs)));
    expect(l[0]).toBe("secao;item;valor;detalhe");
    expect(l).toContain("Resumo;UF;SP;");
    expect(l).toContain("Resumo;Total de veículos;800;");
    expect(l).toContain(
      "Município;São Paulo;600;1º | código IBGE 3550308 | população 1000 | 600,0 por 1.000 hab.",
    );
    expect(l).toContain(
      "Município;Campinas;200;2º | código IBGE 3509502 | população 0",
    );
    expect(l.filter((x) => x.startsWith("Município;")).length).toBe(2);
  });

  it("região com estados e crescimento", () => {
    const cresc = new Map<string, number | null>([
      ["sudeste", 50],
      ["SP", 40.25],
      ["RJ", null],
    ]);
    const lugar = lugarRegiao(regiaoPorSlug("sudeste")!);
    const l = linhasDe(csvLugar(dados, lugar, { crescimentos: cresc }));
    expect(l).toContain("Resumo;Crescimento 2013–2026 (%);50,0;");
    expect(l).toContain(
      "Estado;São Paulo (SP);800;população 1000 | 800,0 por 1.000 hab. | 2 municípios | 72,7% da região | crescimento 40,3%",
    );
    expect(l.some((x) => x.startsWith("Estado;Rio de Janeiro (RJ);300;"))).toBe(
      true,
    );
    expect(l.some((x) => x.includes("crescimento") && x.includes("(RJ)"))).toBe(
      false,
    );
    expect(l).toContain(
      "Município;Rio de Janeiro (RJ);300;2º | código IBGE 3304557 | população 800 | 375,0 por 1.000 hab.",
    );
    expect(nomeCsvLugar(lugar, "2026-10")).toBe(
      "quantos-carros-regiao-sudeste-2026-10.csv",
    );
    expect(nomeCsvLugar(lugarEstado("sp", dados.meta.ufs), "2026-10")).toBe(
      "quantos-carros-estado-sp-2026-10.csv",
    );
  });

  it("Brasil com os estados em tabela própria", () => {
    const csv = csvBrasil(dados, {
      crescimentos: new Map([["BR", 60]]),
    });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasDe(csv);
    expect(l[0]).toBe("secao;item;valor;detalhe");
    expect(l).toContain("Resumo;Total de veículos;1200;");
    expect(l).toContain("Resumo;Crescimento 2013–2026 (%);60,0;");
    const i = l.indexOf(
      "Posição;UF;Estado;Região;Municípios;População;Total de veículos;% do Brasil;Por 1.000 hab.;Crescimento 2013–2026 (%)",
    );
    expect(i).toBeGreaterThan(0);
    expect(l[i - 1]).toBe("");
    expect(l[i + 1]).toBe("1;SP;São Paulo;Sudeste;2;1000;800;66,7;800,0;");
    expect(l.length - i - 1).toBe(3);
    expect(
      nomeCsvLugar(
        {
          tipo: "brasil",
          chave: "BR",
          chaveHistorico: "BR",
          nome: "Brasil",
          ufs: [],
        },
        "2026-10",
      ),
    ).toBe("quantos-carros-brasil-2026-10.csv");
  });
});

describe("CSV do comparador", () => {
  it("cidades lado a lado", () => {
    const csv = csvCompararCidades(dados, ["3550308", "3304557", "0000000"]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasDe(csv);
    expect(l[0]).toBe("Indicador;São Paulo – SP;Rio de Janeiro – RJ");
    expect(l).toContain("Total de veículos;600;300");
    expect(l).toContain("População (2026);1000;800");
    expect(l).toContain("Veículos por 1.000 hab.;600,0;375,0");
    expect(l).toContain("Automóvel (quantidade);400;200");
    expect(l.some((x) => x.startsWith("Posição no Brasil (total);"))).toBe(
      true,
    );
    for (const linha of l)
      expect((linha.match(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/g) ?? []).length).toBe(
        2,
      );
    expect(nomeCsvComparacao("cidades", { mes: "2026-10" })).toBe(
      "quantos-carros-comparacao-cidades-2026-10.csv",
    );
  });

  it("marcas e modelos lado a lado (dados reais)", () => {
    const indice = decodificarIndice(json("mm/indice.json"));
    const mes = json<{ mes_referencia: string }>("meta.json").mes_referencia;
    const real = {
      municipios: json("municipios.json"),
      frota: json("frota/" + mes + ".json"),
    } as unknown as Dados;
    const anoRef = Number(indice.mes.slice(0, 4));
    for (const [aba, chaves] of [
      ["marcas", ["volkswagen", "fiat"]],
      ["modelos", ["volkswagen/gol", "fiat/uno"]],
    ] as const) {
      const itens = resolverItens(indice, aba, [...chaves]);
      expect(itens.length).toBe(2);
      const blocos = itens.map((it) => {
        const m = indice.marcas[it.marca]!;
        if (m.arquivo < 0)
          return decodificarBlocoMarca(
            m.id,
            json("mm/marcas/" + m.slug + ".json"),
          );
        const grupo = json<{ marcas: Record<string, never> }>(
          "mm/marcas/outras-" + m.arquivo + ".json",
        );
        return decodificarBlocoMarca(m.id, grupo.marcas[String(m.id)]!);
      });
      const dadosItens = itens.map((it, i) =>
        dadosDoItem(it, blocos[i] as ArquivoMarca, anoRef),
      );
      const l = linhasDe(csvCompararMM(real, indice, dadosItens));
      expect(l[0]).toBe("Indicador;" + itens.map((i) => i.nome).join(";"));
      expect(l[1]).toBe(
        "Total de veículos no Brasil;" + itens.map((i) => i.total).join(";"),
      );
      expect(l.some((x) => x.startsWith("Região Nordeste (quantidade);"))).toBe(
        true,
      );
      for (const linha of l)
        expect(
          (linha.match(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/g) ?? []).length,
        ).toBe(2);
    }
    expect(nomeCsvComparacao("modelos", { mes: "2026-10" })).toBe(
      "quantos-carros-comparacao-modelos-2026-10.csv",
    );
    expect(
      nomeCsvComparacao("marcas", { comModelo: true, mes: "2026-10" }),
    ).toBe("quantos-carros-comparacao-marcas-com-modelo-2026-10.csv");
  });
});

describe("CSV de marca e modelo", () => {
  it("marca: resumo, UFs, modelos e municípios com BOM e ;", () => {
    const csv = csvMarca({
      marca: 'Volkswagen; "Gol"',
      slug: "volkswagen",
      total: 1000,
      frotaBrasil: 5000,
      municipiosComRegistro: 3,
      idadeMedia: 12.34,
      importados: 50,
      modelos: [
        { nome: "Gol", qtd: 600 },
        { nome: "Fusca", qtd: 400 },
      ],
      ufs: [
        { uf: "SP", nome: "São Paulo", qtd: 700 },
        { uf: "RJ", nome: "Rio de Janeiro", qtd: 300 },
      ],
      municipios: [
        { nome: "São Paulo", uf: "SP", qtd: 500 },
        { nome: "Campinas", uf: "SP", qtd: 200 },
      ],
    });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_LUGAR.join(";"));
    expect(l).toContain('Resumo;Marca;"Volkswagen; ""Gol""";');
    expect(l).toContain("Resumo;Total de veículos;1000;");
    expect(l).toContain("Resumo;Participação no Brasil;20,0%;");
    expect(l).toContain("Resumo;Municípios com registro;3;");
    expect(l).toContain("Resumo;Idade média (anos);12,3;");
    expect(l).toContain("Resumo;% importados;5,0%;");
    expect(l).toContain("Resumo;Nº de modelos;2;");
    expect(l).toContain(
      "Distribuição por UF;São Paulo (SP);700;70,0% do total",
    );
    expect(l).toContain("Principais modelos;Gol;600;60,0% da marca");
    expect(l).toContain("Principais modelos;Fusca;400;40,0% da marca");
    expect(l).toContain(
      "Principais municípios;São Paulo (SP);500;1º | 50,0% do total",
    );
    for (const linha of l) {
      const cols = linha.match(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/g) ?? [];
      expect(cols.length).toBe(3);
    }
  });

  it("marca: campos nulos e frota/total zero", () => {
    const l = linhasDe(
      csvMarca({
        marca: "X",
        slug: "x",
        total: 0,
        frotaBrasil: 0,
        municipiosComRegistro: 0,
        idadeMedia: null,
        importados: 0,
        modelos: [],
        ufs: [],
        municipios: [],
      }),
    );
    expect(l).toContain("Resumo;Participação no Brasil;;");
    expect(l).toContain("Resumo;Idade média (anos);;");
    expect(l).toContain("Resumo;% importados;;");
    expect(l).toContain("Resumo;Nº de modelos;0;");
    expect(l.some((x) => x.startsWith("Distribuição por UF;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Principais modelos;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Principais municípios;"))).toBe(false);
  });

  it("modelo: resumo, UFs e municípios", () => {
    const csv = csvModelo({
      marca: "Volkswagen",
      modelo: "Fusca",
      marcaSlug: "volkswagen",
      modeloSlug: "fusca",
      total: 400,
      totalMarca: 1000,
      municipiosComRegistro: 2,
      idadeMedia: 40.5,
      importados: 10,
      ufs: [{ uf: "SP", nome: "São Paulo", qtd: 400 }],
      municipios: [{ nome: "São Paulo", uf: "SP", qtd: 400 }],
    });
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l).toContain("Resumo;Marca;Volkswagen;");
    expect(l).toContain("Resumo;Modelo;Fusca;");
    expect(l).toContain("Resumo;Total de veículos;400;");
    expect(l).toContain("Resumo;Participação na marca;40,0%;");
    expect(l).toContain("Resumo;Municípios com registro;2;");
    expect(l).toContain("Resumo;Idade média (anos);40,5;");
    expect(l).toContain("Resumo;% importados;2,5%;");
    expect(l).toContain(
      "Distribuição por UF;São Paulo (SP);400;100,0% do total",
    );
    expect(l).toContain(
      "Principais municípios;São Paulo (SP);400;1º | 100,0% do total",
    );
    expect(l.some((x) => x.startsWith("Principais modelos;"))).toBe(false);
  });

  it("modelo: nulos e participação vazia", () => {
    const l = linhasDe(
      csvModelo({
        marca: "A",
        modelo: "B",
        marcaSlug: "a",
        modeloSlug: "b",
        total: 0,
        totalMarca: 0,
        municipiosComRegistro: 0,
        idadeMedia: null,
        importados: 0,
        ufs: [],
        municipios: [],
      }),
    );
    expect(l).toContain("Resumo;Participação na marca;;");
    expect(l).toContain("Resumo;Idade média (anos);;");
    expect(l).toContain("Resumo;% importados;;");
  });

  it("nomes dos arquivos (slug sem acento + mês)", () => {
    expect(nomeCsvMarca("volkswagen", "2026-10")).toBe(
      "quantos-carros-marca-volkswagen-2026-10.csv",
    );
    expect(nomeCsvMarca("São José", "2026-10")).toBe(
      "quantos-carros-marca-sao-jose-2026-10.csv",
    );
    expect(nomeCsvModelo("volkswagen", "fusca", "2026-10")).toBe(
      "quantos-carros-modelo-volkswagen-fusca-2026-10.csv",
    );
    expect(nomeCsvModelo("CAOA Chery", "Tiggo 5X", "2026-10")).toBe(
      "quantos-carros-modelo-caoa-chery-tiggo-5x-2026-10.csv",
    );
  });
});
