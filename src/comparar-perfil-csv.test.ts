import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ATTR_CSV_PERFIL_COMPARACAO,
  csvPerfilComparacao,
  htmlPerfilComparacaoLugares,
  nomeCsvPerfilComparacao,
} from "./comparar-perfil";
import type { OpcoesPerfilComparacao } from "./comparar-perfil";
import { BOM_UTF8 } from "./csv";
import { decodificarDimensoes } from "./dim";
import type { DimensoesMunicipio, MetaDim, NacionalDim, UfDim } from "./dim";
import { regiaoPorSlug } from "./regiao-estado";

const ler = <T>(p: string) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;
const fonte = (p: string) =>
  readFileSync(new URL("./" + p, import.meta.url), "utf8");

const meta = ler<MetaDim>("dim/meta.json");
const nac = ler<NacionalDim>("dim/nacional.json");

const ufs = (lista: string[]) =>
  lista.map((uf) => decodificarDimensoes(meta, nac.ufs[uf]));
const regioes = (slugs: string[]) =>
  slugs.map((s) =>
    decodificarDimensoes(meta, nac.regioes[regiaoPorSlug(s)?.nomeDim ?? ""]),
  );
function cidades(lista: [string, string][]): (DimensoesMunicipio | null)[] {
  return lista.map(([uf, codigo]) =>
    decodificarDimensoes(
      meta,
      ler<UfDim>("dim/uf/" + uf + ".json").municipios[codigo],
    ),
  );
}

/** Linhas do CSV (sem BOM), incluindo o cabeçalho. */
function linhasCsv(csv: string): string[][] {
  expect(csv.startsWith(BOM_UTF8)).toBe(true);
  expect(csv.endsWith("\r\n")).toBe(true);
  return csv
    .slice(1)
    .trimEnd()
    .split("\r\n")
    .map((l) => l.split(";"));
}
const daDimensao = (linhas: string[][], dim: string) =>
  linhas.slice(1).filter((l) => l[0] === dim);
const dimensoesEm = (linhas: string[][]) => [
  ...new Set(linhas.slice(1).map((l) => l[0])),
];

const envolver = (primeira: string, linhas: string) =>
  '<table><thead><tr><th scope="col">' +
  primeira +
  "</th></tr></thead><tbody>" +
  linhas +
  "</tbody></table>";

/** Linhas da tabela da tela: [rótulo, ...células por lugar]. */
function tabelaTela(html: string, titulo: string): string[][] {
  const ini = html.indexOf('<th scope="col">' + titulo + "</th>");
  expect(ini, titulo).toBeGreaterThanOrEqual(0);
  const bloco = html.slice(ini, html.indexOf("</table>", ini));
  return bloco
    .split("<tr>")
    .slice(1)
    .map((tr) => {
      const rotulo = /<th scope="row">([^<]*)<\/th>/.exec(tr)![1]!;
      const celulas = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) =>
        m[1]!.replace(/<span class="sr-only">[^<]*<\/span>/g, ""),
      );
      return [rotulo, ...celulas];
    });
}

/** "12,3% <span…>1.234</span>" → ["1234", "12,3"]; "–" → ["", ""]. */
function celulaTela(td: string): [string, string] {
  if (td === "–") return ["", ""];
  const p =
    /^(?:<\s*)?([\d.,]+)%\s*<span class="cmp-tipo-qtd">([\d.]+)<\/span>$/.exec(
      td,
    );
  expect(p, td).not.toBeNull();
  const pctTxt = (td.startsWith("<") ? "< " : "") + p![1]!.replace(/\./g, "");
  return [p![2]!.replace(/\./g, ""), pctTxt];
}

const num = (v: number) => String(v).replace(".", ",");

const ESTADOS: OpcoesPerfilComparacao = { lugar: "estado", idade: true };
const REGIOES: OpcoesPerfilComparacao = { lugar: "regiao", idade: true };

const CIDADES_SP_RJ: [string, string][] = [
  ["SP", "3550308"],
  ["RJ", "3304557"],
];

describe("csvPerfilComparacao", () => {
  const nomes = ["São Paulo", "Rio de Janeiro", "Minas Gerais"];
  const dims = ufs(["SP", "RJ", "MG"]);
  const csv = () => csvPerfilComparacao(meta, nomes, dims, ESTADOS);

  it("cabeçalho: Dimensão, Categoria e (veículos)/(%) por território", () => {
    expect(linhasCsv(csv())[0]).toEqual([
      "Dimensão",
      "Categoria",
      "São Paulo (veículos)",
      "São Paulo (%)",
      "Rio de Janeiro (veículos)",
      "Rio de Janeiro (%)",
      "Minas Gerais (veículos)",
      "Minas Gerais (%)",
    ]);
  });

  it("exporta as 6 dimensões e a idade na ordem da seção (estados)", () => {
    expect(dimensoesEm(linhasCsv(csv()))).toEqual([
      "Combustível",
      "Cor",
      "Idade",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });

  it("#/comparar (cidades) não inclui a idade, que fica em outra seção", () => {
    const l = linhasCsv(
      csvPerfilComparacao(
        meta,
        ["São Paulo – SP", "Rio de Janeiro – RJ"],
        cidades(CIDADES_SP_RJ),
      ),
    );
    expect(l[0]).toEqual([
      "Dimensão",
      "Categoria",
      "São Paulo – SP (veículos)",
      "São Paulo – SP (%)",
      "Rio de Janeiro – RJ (veículos)",
      "Rio de Janeiro – RJ (%)",
    ]);
    expect(dimensoesEm(l)).toEqual([
      "Combustível",
      "Cor",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });

  it("Combustível: os 5 grupos da tabela, com quantidade e %", () => {
    const l = daDimensao(linhasCsv(csv()), "Combustível");
    expect(l.map((x) => x[1])).toEqual([
      "Flex (álcool/gasolina)",
      "Gasolina",
      "Diesel",
      "Elétrico / híbrido",
      "Álcool",
    ]);
    const sp = dims[0]!.categorias.combustivel!;
    const total = [...sp.values()].reduce((a, b) => a + b, 0);
    const flex = sp.get("alcool-gasolina")!;
    expect(l[0]![2]).toBe(String(flex));
    expect(l[0]![3]).toBe(num(Number(((flex / total) * 100).toFixed(1))));
  });

  it("Cor: todas as cores com veículos, sem as categorias sem informação", () => {
    const l = daDimensao(linhasCsv(csv()), "Cor");
    const rotulos = l.map((x) => x[1]!);
    const cats = meta.dimensoes.cor!.categorias!;
    const excluir = cats
      .filter((c) => ["sem-informacao", "nao-identificado"].includes(c.slug))
      .map((c) => c.rotulo);
    for (const r of excluir) expect(rotulos).not.toContain(r);
    expect(rotulos.length).toBeGreaterThan(3);
    const somas = l.map((x) =>
      [x[2], x[4], x[6]].reduce((a, v) => a + Number(v), 0),
    );
    expect(somas).toEqual([...somas].sort((a, b) => b - a));
    // % sobre a soma de todas as cores do lugar (como na tela).
    const sp = dims[0]!.categorias.cor!;
    const total = [...sp.values()].reduce((a, b) => a + b, 0);
    const slug = cats.find((c) => c.rotulo === rotulos[0])!.slug;
    expect(l[0]![2]).toBe(String(sp.get(slug)));
    expect(l[0]![3]).toBe(
      num(Number((((sp.get(slug) ?? 0) / total) * 100).toFixed(1))),
    );
  });

  it("Idade: média (1 casa), ano mediano e faixas de até 5 e mais de 20 anos", () => {
    const l = daDimensao(linhasCsv(csv()), "Idade");
    expect(l.map((x) => x[1])).toEqual([
      "Idade média",
      "Ano mediano de fabricação",
      "Com até 5 anos",
      "Com mais de 20 anos",
    ]);
    expect(l[0]![2]).toMatch(/^\d+,\d$/);
    expect(l[0]![3]).toBe("");
    expect(l[1]![2]).toMatch(/^\d{4}$/);
    expect(l[1]![3]).toBe("");
    expect(Number(l[2]![2])).toBeGreaterThan(0);
    expect(l[2]![3]).toMatch(/^\d+,\d$/);
  });

  it("Potência e Eixos seguem a ordem das categorias; Espécie, da maior para a menor (até 10)", () => {
    const l = linhasCsv(csv());
    const ordem = (d: string) =>
      meta.dimensoes[d]!.categorias!.map((c) => c.rotulo);
    expect(daDimensao(l, "Potência").map((x) => x[1])).toEqual(
      ordem("potencia"),
    );
    expect(daDimensao(l, "Eixos").map((x) => x[1])).toEqual(ordem("eixos"));
    const esp = daDimensao(l, "Espécie");
    expect(esp.length).toBeLessThanOrEqual(10);
    const somas = esp.map((x) => Number(x[2]) + Number(x[4]) + Number(x[6]));
    expect(somas).toEqual([...somas].sort((a, b) => b - a));
  });

  it("Restrições: sem 'Sem restrição', até 8, % sobre a frota total", () => {
    const l = daDimensao(linhasCsv(csv()), "Restrições");
    expect(l.map((x) => x[1])).not.toContain("Sem restrição");
    expect(l.length).toBeLessThanOrEqual(8);
    expect(l[0]![1]).toBe("Alienação fiduciária");
    // São Paulo: 6.765.496 com alienação fiduciária / 36.238.056 veículos.
    expect(l[0]![2]).toBe("6765496");
    expect(l[0]![3]).toBe(num(Number(((6765496 / 36238056) * 100).toFixed(1))));
  });

  it("lugar sem dados fica com as células vazias", () => {
    const l = linhasCsv(
      csvPerfilComparacao(
        meta,
        ["São Paulo", "Rio de Janeiro"],
        [...ufs(["SP"]), null],
        ESTADOS,
      ),
    );
    for (const x of l.slice(1)) {
      expect(x[4], x.join(";")).toBe("");
      expect(x[5], x.join(";")).toBe("");
      expect(x).toHaveLength(6);
    }
    expect(l.slice(1).some((x) => x[2] !== "")).toBe(true);
  });

  const casos: {
    nome: string;
    nomes: string[];
    dims: (DimensoesMunicipio | null)[];
    opcoes: OpcoesPerfilComparacao;
  }[] = [
    {
      nome: "#/comparar/estados SP × RJ × MG",
      nomes,
      dims,
      opcoes: ESTADOS,
    },
    {
      nome: "#/comparar/regioes Sudeste × Nordeste × Sul",
      nomes: ["Sudeste", "Nordeste", "Sul"],
      dims: regioes(["sudeste", "nordeste", "sul"]),
      opcoes: REGIOES,
    },
    {
      nome: "#/comparar São Paulo × Rio de Janeiro",
      nomes: ["São Paulo – SP", "Rio de Janeiro – RJ"],
      dims: cidades(CIDADES_SP_RJ),
      opcoes: {},
    },
  ];

  for (const c of casos) {
    it("bate com as tabelas da tela: " + c.nome, () => {
      const html = htmlPerfilComparacaoLugares(
        meta,
        c.nomes,
        c.dims,
        envolver,
        c.opcoes,
      );
      const l = linhasCsv(csvPerfilComparacao(meta, c.nomes, c.dims, c.opcoes));
      const conferir = (dimCsv: string, titulo: string) => {
        const tela = tabelaTela(html, titulo);
        const csvDim = daDimensao(l, dimCsv);
        expect(
          csvDim.map((x) => x[1]),
          titulo,
        ).toEqual(tela.map((x) => x[0]));
        tela.forEach((linha, i) => {
          const esperado = linha.slice(1).flatMap(celulaTela);
          const obtido = csvDim[i]!.slice(2);
          const onde = titulo + " / " + linha[0];
          // Quantidades iguais; % com 1 casa no CSV (a tela usa 2 casas abaixo de 1%).
          expect(
            obtido.filter((_, k) => k % 2 === 0),
            onde,
          ).toEqual(esperado.filter((_, k) => k % 2 === 0));
          obtido.forEach((v, k) => {
            if (k % 2 === 0) return;
            const tela = esperado[k]!;
            if (tela === "") expect(v, onde).toBe("");
            else if (tela.startsWith("<")) {
              // Piso na tela (`< 0,1%`); CSV pode arredondar o real para 0,1.
              expect(v, onde).toMatch(/^\d+,\d$/);
              expect(Number(v.replace(",", ".")), onde).toBeLessThanOrEqual(
                0.1,
              );
            } else {
              expect(v, onde).toMatch(/^\d+,\d$/);
              expect(
                Math.abs(
                  Number(v.replace(",", ".")) - Number(tela.replace(",", ".")),
                ),
                onde,
              ).toBeLessThanOrEqual(0.05 + 1e-9);
            }
          });
        });
      };
      for (const d of [
        "Combustível",
        "Potência",
        "Espécie",
        "Eixos",
        "Restrições",
      ])
        conferir(d, d);

      // Idade: a tela mostra % nas faixas e "x,y anos" / ano nas outras linhas.
      if (c.opcoes.idade) {
        const tela = tabelaTela(html, "Idade (ano de fabricação)");
        const csvIdade = daDimensao(l, "Idade");
        expect(csvIdade).toHaveLength(4);
        tela.forEach((linha, i) => {
          linha.slice(1).forEach((td, k) => {
            const valor = csvIdade[i]![2 + 2 * k]!;
            const pct = csvIdade[i]![3 + 2 * k]!;
            if (td === "–") {
              expect(valor).toBe("");
              expect(pct).toBe("");
            } else if (i === 0) {
              // A tela mostra 2 casas; o CSV usa 1 casa, como o CSV do perfil das páginas.
              expect(valor).toMatch(/^\d+,\d$/);
              expect(
                Math.abs(
                  Number(td.replace(" anos", "").replace(",", ".")) -
                    Number(valor.replace(",", ".")),
                ),
              ).toBeLessThanOrEqual(0.05 + 1e-9);
            } else if (i === 1) {
              expect(td).toBe(valor);
            } else {
              expect(td).toBe(pct + "%");
            }
          });
        });
      } else {
        expect(daDimensao(l, "Idade")).toEqual([]);
        expect(html).not.toContain("Idade (ano de fabricação)");
      }

      // Cor: as 3 cores de cada lugar na tela aparecem no CSV com o mesmo %.
      // Swatches reais de `dim-visual` (amostra-cor) acompanham o rótulo.
      const cores = daDimensao(l, "Cor");
      for (const linha of tabelaTela(html, "Cor")) {
        linha.slice(1).forEach((td, k) => {
          if (td === "–") return;
          expect(td).toContain("amostra-cor");
          const m =
            /<span class="cmp-cor-nome">([^<]*)<\/span><span class="cmp-top-pct">([\d.,]+)%<\/span>/.exec(
              td,
            );
          expect(m, td).not.toBeNull();
          const r = cores.find((x) => x[1] === m![1]);
          expect(r, m![1]).toBeDefined();
          expect(
            Math.abs(
              Number(r![3 + 2 * k]!.replace(",", ".")) -
                Number(m![2]!.replace(/\./g, "").replace(",", ".")),
            ),
          ).toBeLessThanOrEqual(0.05 + 1e-9);
        });
      }

      if (c.opcoes.idade) {
        expect(html).toContain("cmp-idade-resumos");
        expect(html).toContain("dim-idade-pilulas");
        expect(html).toContain(
          "dados oficiais de ano de fabricação da SENATRAN",
        );
        expect(html).not.toContain("f_ano_fab_mod");
      }
    });
  }

  it("nomes de arquivo por comparador", () => {
    expect(nomeCsvPerfilComparacao("cidades")).toBe(
      "quantos-carros-comparacao-cidades-perfil.csv",
    );
    expect(nomeCsvPerfilComparacao("estados")).toBe(
      "quantos-carros-comparacao-estados-perfil.csv",
    );
    expect(nomeCsvPerfilComparacao("regioes")).toBe(
      "quantos-carros-comparacao-regioes-perfil.csv",
    );
  });
});

describe("botão Baixar CSV do Perfil da frota nos comparadores", () => {
  const botao =
    '<div class="mm-subcabecalho"><h3>Perfil da frota</h3><button type="button" class="cmp-link-cidade rm-csv" ' +
    ATTR_CSV_PERFIL_COMPARACAO;

  it("aparece no cabeçalho da seção nos 3 comparadores", () => {
    const casos: [
      string[],
      (DimensoesMunicipio | null)[],
      OpcoesPerfilComparacao,
    ][] = [
      [
        ["São Paulo – SP", "Campinas – SP"],
        cidades([
          ["SP", "3550308"],
          ["SP", "3509502"],
        ]),
        {},
      ],
      [["São Paulo", "Rio de Janeiro"], ufs(["SP", "RJ"]), ESTADOS],
      [["Sudeste", "Nordeste"], regioes(["sudeste", "nordeste"]), REGIOES],
    ];
    for (const [n, d, o] of casos) {
      const h = htmlPerfilComparacaoLugares(meta, n, d, envolver, o);
      expect(
        h.startsWith('<section class="secao cmp-perfil-secao">' + botao),
      ).toBe(true);
      expect(h.match(/Baixar CSV/g)).toHaveLength(1);
    }
  });

  it("é ligado ao clique nos 3 comparadores, com o nome de arquivo certo", () => {
    const ligacoes: [string, string][] = [
      ["pagina-comparar.ts", "cidades"],
      ["pagina-comparar-estados.ts", "estados"],
      ["pagina-comparar-regioes.ts", "regioes"],
    ];
    for (const [arq, tipo] of ligacoes) {
      const src = fonte(arq);
      const i = src.indexOf("[${ATTR_CSV_PERFIL_COMPARACAO}]");
      expect(i, arq).toBeGreaterThan(0);
      const trecho = src.slice(i, i + 400);
      expect(trecho, arq).toContain('"click"');
      expect(trecho, arq).toContain('nomeCsvPerfilComparacao("' + tipo + '")');
      expect(trecho, arq).toContain("csvPerfilComparacao(");
    }
  });

  it("fica oculto na impressão (classe rm-csv) e o cabeçalho quebra linha", () => {
    const css = fonte("style.css");
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toMatch(/button\.rm-csv,/);
    expect(css).toMatch(/\.mm-subcabecalho \{[^}]*flex-wrap: wrap;/);
  });
});
