import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { numeroCsv } from "./csv";
import {
  csvPerfilFrota,
  decodificarDimensoes,
  linhasPerfilFrotaCsv,
} from "./dim";
import type { DimensoesMunicipio, MetaDim, NacionalDim, UfDim } from "./dim";
import type { Dados } from "./dados";
import {
  agregarLugar,
  lugarEstado,
  lugarRegiao,
  regiaoPorSlug,
} from "./regiao-estado";
import { secaoPerfil as secaoPerfilLugar } from "./pagina-regiao-estado";
import { secaoPerfil as secaoPerfilBrasil } from "./pagina-brasil";
import { pct } from "./municipio-mm";

const ler = <T>(p: string) =>
  JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")) as T;
const fonte = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

const meta = ler<MetaDim>("../public/data/dim/meta.json");
const nac = ler<NacionalDim>("../public/data/dim/nacional.json");
const sp = ler<UfDim>("../public/data/dim/uf/SP.json");
const municipios = ler<Dados["municipios"]>("../public/data/municipios.json");
const frota = ler<Dados["frota"]>("../public/data/frota/2026-10.json");
const dados = { municipios, frota } as Pick<Dados, "frota" | "municipios">;

const TODAS = [
  "Combustível",
  "Cor",
  "Idade",
  "Potência",
  "Espécie",
  "Eixos",
  "Restrições",
];

/** Linhas do CSV como [dimensão, categoria, veículos, %]. */
function linhasCsv(csv: string): string[][] {
  return csv
    .slice(1)
    .trimEnd()
    .split("\r\n")
    .slice(1)
    .map((l) => l.split(";"));
}

const daDimensao = (linhas: string[][], dim: string) =>
  linhas.filter((l) => l[0] === dim);

/** Linhas da tabela de uma dimensão na tela: [rótulo, % local, ...]. */
function tabelaTela(html: string, titulo: string): string[][] {
  const bloco =
    html.split("<h4>" + titulo + "</h4>")[1]?.split("</table>")[0] ?? "";
  return bloco
    .split("<tr>")
    .slice(2)
    .map((tr) =>
      [...tr.matchAll(/<(?:th|td)\b[^>]*>(.*?)<\/(?:th|td)>/g)].map(
        (m) => m[1] ?? "",
      ),
    );
}

const somaMapa = (m: Map<string, number> | undefined) =>
  [...(m?.values() ?? [])].reduce((a, b) => a + b, 0);

/** Confere que cada linha da tela aparece no CSV com a mesma quantidade e o mesmo %. */
function conferirComTela(
  csv: string[][],
  dim: string,
  tela: string[][],
  colunaQtd: number,
) {
  const doCsv = daDimensao(csv, dim);
  expect(tela.length).toBeGreaterThan(0);
  for (const linha of tela) {
    const achada = doCsv.find((l) => l[1] === linha[0]);
    expect(achada, dim + " / " + linha[0]).toBeDefined();
    // A tela formata o % com pct (1 casa + piso `< 0,1%`); o CSV usa 1 casa.
    const pctCsv = Number((achada![3] ?? "").replace(",", "."));
    const txtTela = linha[1] ?? "";
    if (txtTela.startsWith("<")) {
      // CSV arredonda 1 casa; o real pode fechar em 0,1%.
      expect(pctCsv, dim + " / " + linha[0]).toBeLessThanOrEqual(0.1);
    } else {
      const pctTela = Number(txtTela.replace("%", "").replace(",", "."));
      expect(Math.abs(pctCsv - pctTela), dim + " / " + linha[0]).toBeLessThan(
        0.06,
      );
    }
    expect(achada![2]).toBe((linha[colunaQtd] ?? "").replace(/\./g, ""));
  }
}

describe("CSV do perfil da frota com as 6 dimensões da SENATRAN", () => {
  const br = decodificarDimensoes(meta, nac.brasil)!;
  const frotaBr = agregarLugar(dados, null).total;

  it("ordem das dimensões: Combustível, Cor, Idade, Potência, Espécie, Eixos, Restrições", () => {
    const linhas = linhasPerfilFrotaCsv(meta, br, { frotaTotal: frotaBr });
    expect([...new Set(linhas.map((l) => l.dimensao))]).toEqual(TODAS);
    const csv = csvPerfilFrota(linhas);
    expect(csv.slice(1).split("\r\n")[0]).toBe(
      "Dimensão;Categoria;Veículos;% do recorte",
    );
  });

  it("Potência e Eixos seguem a ordem das categorias de meta.json; Espécie e Restrições, da maior para a menor", () => {
    const linhas = linhasPerfilFrotaCsv(meta, br, { frotaTotal: frotaBr });
    for (const [dim, nome] of [
      ["potencia", "Potência"],
      ["eixos", "Eixos"],
    ] as const) {
      const ordem = (meta.dimensoes[dim]?.categorias ?? [])
        .filter((c) => (br.categorias[dim]?.get(c.slug) ?? 0) > 0)
        .map((c) => c.rotulo);
      expect(
        linhas.filter((l) => l.dimensao === nome).map((l) => l.categoria),
      ).toEqual(ordem);
    }
    for (const nome of ["Espécie", "Restrições"]) {
      const qtds = linhas
        .filter((l) => l.dimensao === nome)
        .map((l) => l.veiculos ?? 0);
      expect(qtds.length).toBeGreaterThan(3);
      expect(qtds).toEqual([...qtds].sort((a, b) => b - a));
    }
  });

  it('#/brasil: bate com as tabelas da tela, e Restrições usa a frota total sem "Sem restrição"', () => {
    const html = secaoPerfilBrasil(meta, br, frotaBr);
    const csv = linhasCsv(
      csvPerfilFrota(linhasPerfilFrotaCsv(meta, br, { frotaTotal: frotaBr })),
    );
    conferirComTela(csv, "Potência", tabelaTela(html, "Potência"), 2);
    conferirComTela(csv, "Espécie", tabelaTela(html, "Espécie"), 2);
    conferirComTela(csv, "Eixos", tabelaTela(html, "Eixos"), 2);
    conferirComTela(csv, "Restrições", tabelaTela(html, "Restrições"), 2);
    const restr = daDimensao(csv, "Restrições");
    expect(restr.map((l) => l[1])).not.toContain("Sem restrição");
    const alien = br.categorias.restricao!.get("alienacao-fiduciaria")!;
    const linha = restr.find((l) => l[1] === "Alienação fiduciária")!;
    expect(linha[3]).toBe(numeroCsv((alien / frotaBr) * 100, 1));
    // Base diferente da soma das restrições.
    expect(linha[3]).not.toBe(
      numeroCsv((alien / somaMapa(br.categorias.restricao)) * 100, 1),
    );
    expect(somaMapa(br.categorias.cor)).not.toBe(frotaBr);
  });

  for (const caso of [
    {
      nome: "#/estado SP",
      lugar: lugarEstado("SP", { SP: "São Paulo" }),
      bruto: nac.ufs.SP!,
      ufs: ["SP"],
    },
    {
      nome: "#/regiao sudeste",
      lugar: lugarRegiao(regiaoPorSlug("sudeste")!),
      bruto: nac.regioes.Sudeste!,
      ufs: regiaoPorSlug("sudeste")!.ufs,
    },
  ]) {
    it(caso.nome + ": bate com as tabelas da tela (coluna do lugar)", () => {
      const local = decodificarDimensoes(meta, caso.bruto)!;
      const frotaLocal = agregarLugar(dados, caso.ufs).total;
      const html = secaoPerfilLugar(caso.lugar, meta, local, br, {
        local: frotaLocal,
        br: frotaBr,
      });
      const csv = linhasCsv(
        csvPerfilFrota(
          linhasPerfilFrotaCsv(meta, local, { frotaTotal: frotaLocal }),
        ),
      );
      expect([...new Set(csv.map((l) => l[0]))]).toEqual(TODAS);
      conferirComTela(csv, "Potência", tabelaTela(html, "Potência"), 3);
      conferirComTela(csv, "Espécie", tabelaTela(html, "Espécie"), 3);
      conferirComTela(csv, "Eixos", tabelaTela(html, "Eixos"), 3);
      conferirComTela(csv, "Restrições", tabelaTela(html, "Restrições"), 3);
      expect(daDimensao(csv, "Restrições").map((l) => l[1])).not.toContain(
        "Sem restrição",
      );
    });
  }

  it("#/municipio: Restrições sobre a soma das cores (frota dos arquivos de dimensões), como na tela", () => {
    const cidade = decodificarDimensoes(meta, sp.municipios["3550308"])!;
    const total = somaMapa(cidade.categorias.cor);
    const csv = linhasCsv(
      csvPerfilFrota(linhasPerfilFrotaCsv(meta, cidade, { frotaTotal: total })),
    );
    // Sem frotaTotal explícita, o padrão é a mesma soma das cores.
    expect(csvPerfilFrota(linhasPerfilFrotaCsv(meta, cidade))).toBe(
      csvPerfilFrota(linhasPerfilFrotaCsv(meta, cidade, { frotaTotal: total })),
    );
    const restr = daDimensao(csv, "Restrições");
    expect(restr.length).toBeGreaterThan(0);
    expect(restr.map((l) => l[1])).not.toContain("Sem restrição");
    const cats = meta.dimensoes.restricao?.categorias ?? [];
    for (const l of restr) {
      const slug = cats.find((c) => c.rotulo === l[1])!.slug;
      const qtd = cidade.categorias.restricao!.get(slug)!;
      expect(l[2]).toBe(String(qtd));
      expect(l[3]).toBe(numeroCsv((qtd / total) * 100, 1));
      // Mesmo texto que a tabela da cidade mostraria (pct) quando ≥ 1%.
      if (qtd / total >= 0.01) expect(l[3] + "%").toBe(pct(qtd, total));
    }
    // Potência: todas as faixas com veículos, % sobre a soma da dimensão.
    const pot = daDimensao(csv, "Potência");
    const totalPot = somaMapa(cidade.categorias.potencia);
    for (const l of pot) {
      const slug = meta.dimensoes.potencia!.categorias!.find(
        (c) => c.rotulo === l[1],
      )!.slug;
      const qtd = cidade.categorias.potencia!.get(slug)!;
      expect(l[3]).toBe(numeroCsv((qtd / totalPot) * 100, 1));
    }
  });

  it("dimensão ausente é omitida sem quebrar, e frotaTotal inválida cai na soma das cores", () => {
    const cidade = decodificarDimensoes(meta, sp.municipios["3550308"])!;
    const semPotencia: DimensoesMunicipio = {
      categorias: Object.fromEntries(
        Object.entries(cidade.categorias).filter(([d]) => d !== "potencia"),
      ),
      anos: cidade.anos,
    };
    const dims = new Set(
      linhasPerfilFrotaCsv(meta, semPotencia).map((l) => l.dimensao),
    );
    expect(dims.has("Potência")).toBe(false);
    expect(dims.has("Restrições")).toBe(true);
    const soRestricao: DimensoesMunicipio = {
      categorias: { restricao: cidade.categorias.restricao! },
      anos: {},
    };
    const linhas = linhasPerfilFrotaCsv(meta, soRestricao);
    // Combustível sempre sai (grupos zerados), como antes.
    expect([...new Set(linhas.map((l) => l.dimensao))]).toEqual([
      "Combustível",
      "Restrições",
    ]);
    // Sem cores nem frotaTotal: sem base, porcentagem vazia.
    expect(linhas.every((l) => l.pct === null)).toBe(true);
    const base = csvPerfilFrota(linhasPerfilFrotaCsv(meta, cidade));
    for (const invalida of [0, -1, Number.NaN])
      expect(
        csvPerfilFrota(
          linhasPerfilFrotaCsv(meta, cidade, { frotaTotal: invalida }),
        ),
      ).toBe(base);
    expect(linhasPerfilFrotaCsv(meta, null, { frotaTotal: 10 })).toEqual([]);
  });

  it("botão Baixar CSV das 4 páginas passa a frota total usada na tela", () => {
    const brasil = fonte("./pagina-brasil.ts");
    expect(brasil).toContain('addEventListener("click"');
    expect(brasil).toContain("frotaTotal: agregarLugar(dados, null).total");
    const lugar = fonte("./pagina-regiao-estado.ts");
    expect(lugar).toContain("[data-lug-perfil-csv]");
    expect(lugar).toContain("frotaTotal: c.agregado.total");
    const mun = fonte("./municipio-dim.ts");
    expect(mun).toContain("[data-mun-perfil-csv]");
    expect(mun).toContain(
      "linhasPerfilFrotaCsv(meta, cidade, { frotaTotal: c.total })",
    );
  });
});
