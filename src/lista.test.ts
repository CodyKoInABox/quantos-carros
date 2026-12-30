import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLASSE_LISTA_COMPACTA_UX,
  filtrarOrdenar,
  gruposPresentes,
  htmlEstruturaLista,
} from "./lista";
import type { LinhaLista } from "./lista";

const linhas: LinhaLista[] = [
  { busca: "Volkswagen Gol", ordem: { qtd: 10, nome: "Gol" }, html: "" },
  { busca: "Fiat Uno", ordem: { qtd: 30, nome: "Uno" }, html: "" },
  { busca: "Citroën C3", ordem: { qtd: 20, nome: "C3" }, html: "" },
];

const cidades: LinhaLista[] = [
  {
    busca: "Curitiba PR",
    grupo: "PR",
    destaque: true,
    ordem: { qtd: 100, nome: "Curitiba" },
    html: "",
  },
  {
    busca: "Londrina PR",
    grupo: "PR",
    destaque: false,
    ordem: { qtd: 40, nome: "Londrina" },
    html: "",
  },
  {
    busca: "São Paulo SP",
    grupo: "SP",
    destaque: true,
    ordem: { qtd: 200, nome: "São Paulo" },
    html: "",
  },
  {
    busca: "Campinas SP",
    grupo: "SP",
    destaque: false,
    ordem: { qtd: 80, nome: "Campinas" },
    html: "",
  },
  {
    busca: "Belo Horizonte MG",
    grupo: "MG",
    destaque: false,
    ordem: { qtd: 90, nome: "Belo Horizonte" },
    html: "",
  },
];

describe("filtrarOrdenar", () => {
  it("ordena por número decrescente", () => {
    expect(
      filtrarOrdenar(linhas, "", "qtd", false).map((l) => l.ordem.nome),
    ).toEqual(["Uno", "C3", "Gol"]);
  });
  it("ordena por texto crescente", () => {
    expect(
      filtrarOrdenar(linhas, "", "nome", true).map((l) => l.ordem.nome),
    ).toEqual(["C3", "Gol", "Uno"]);
  });
  it("busca sem acento nem caixa", () => {
    expect(
      filtrarOrdenar(linhas, "citroen", "qtd", false).map((l) => l.ordem.nome),
    ).toEqual(["C3"]);
  });
  it("aceita múltiplos termos (honda cg / fiat strada)", () => {
    const mm: LinhaLista[] = [
      { busca: "Toyota Corolla", ordem: { qtd: 5, nome: "Corolla" }, html: "" },
      { busca: "Honda CG 160", ordem: { qtd: 4, nome: "CG" }, html: "" },
      { busca: "Fiat Strada", ordem: { qtd: 3, nome: "Strada" }, html: "" },
      { busca: "Honda Civic", ordem: { qtd: 2, nome: "Civic" }, html: "" },
    ];
    expect(
      filtrarOrdenar(mm, "honda cg", "qtd", false).map((l) => l.ordem.nome),
    ).toEqual(["CG"]);
    expect(
      filtrarOrdenar(mm, "fiat strada", "qtd", false).map((l) => l.ordem.nome),
    ).toEqual(["Strada"]);
    expect(filtrarOrdenar(mm, "toyota hatch", "qtd", false)).toEqual([]);
  });
  it("não altera a lista original", () => {
    filtrarOrdenar(linhas, "", "qtd", false);
    expect(linhas[0]!.ordem.nome).toBe("Gol");
  });
  it("retrocompatível: sem filtros se comporta como antes", () => {
    expect(
      filtrarOrdenar(cidades, "", "qtd", false).map((l) => l.ordem.nome),
    ).toEqual([
      "São Paulo",
      "Curitiba",
      "Belo Horizonte",
      "Campinas",
      "Londrina",
    ]);
    expect(
      filtrarOrdenar(cidades, "", "qtd", false, undefined).map(
        (l) => l.ordem.nome,
      ),
    ).toEqual([
      "São Paulo",
      "Curitiba",
      "Belo Horizonte",
      "Campinas",
      "Londrina",
    ]);
    expect(
      filtrarOrdenar(cidades, "", "qtd", false, {}).map((l) => l.ordem.nome),
    ).toEqual([
      "São Paulo",
      "Curitiba",
      "Belo Horizonte",
      "Campinas",
      "Londrina",
    ]);
  });
  it("filtra por grupo (UF)", () => {
    expect(
      filtrarOrdenar(cidades, "", "qtd", false, { grupo: "PR" }).map(
        (l) => l.ordem.nome,
      ),
    ).toEqual(["Curitiba", "Londrina"]);
    expect(
      filtrarOrdenar(cidades, "", "nome", true, { grupo: "SP" }).map(
        (l) => l.ordem.nome,
      ),
    ).toEqual(["Campinas", "São Paulo"]);
  });
  it("filtra só destaques (favoritas)", () => {
    expect(
      filtrarOrdenar(cidades, "", "qtd", false, { soDestaque: true }).map(
        (l) => l.ordem.nome,
      ),
    ).toEqual(["São Paulo", "Curitiba"]);
  });
  it("combina grupo, destaque, busca e ordenação", () => {
    expect(
      filtrarOrdenar(cidades, "pa", "nome", true, {
        grupo: "SP",
        soDestaque: true,
      }).map((l) => l.ordem.nome),
    ).toEqual(["São Paulo"]);
    expect(
      filtrarOrdenar(cidades, "curi", "qtd", false, {
        grupo: "PR",
        soDestaque: false,
      }).map((l) => l.ordem.nome),
    ).toEqual(["Curitiba"]);
    expect(
      filtrarOrdenar(cidades, "", "qtd", true, {
        grupo: "SP",
        soDestaque: true,
      }).map((l) => l.ordem.nome),
    ).toEqual(["São Paulo"]);
  });
  it("grupo vazio ou só espaços equivale a todos", () => {
    expect(
      filtrarOrdenar(cidades, "", "qtd", false, { grupo: "" }).map(
        (l) => l.ordem.nome,
      ),
    ).toEqual(
      filtrarOrdenar(cidades, "", "qtd", false).map((l) => l.ordem.nome),
    );
    expect(
      filtrarOrdenar(cidades, "", "qtd", false, { grupo: "   " }).map(
        (l) => l.ordem.nome,
      ),
    ).toEqual(
      filtrarOrdenar(cidades, "", "qtd", false).map((l) => l.ordem.nome),
    );
  });
});

describe("gruposPresentes", () => {
  it("lista UFs distintas ordenadas A–Z", () => {
    expect(gruposPresentes(cidades)).toEqual(["MG", "PR", "SP"]);
  });
  it("ignora linhas sem grupo", () => {
    expect(gruposPresentes(linhas)).toEqual([]);
    expect(
      gruposPresentes([
        ...linhas,
        { busca: "x", grupo: "RJ", ordem: { qtd: 1 }, html: "" },
      ]),
    ).toEqual(["RJ"]);
  });
});

describe("lista compacta UX", () => {
  it("htmlEstruturaLista marca lista-compacta-ux e importa CSS", () => {
    expect(CLASSE_LISTA_COMPACTA_UX).toBe("lista-compacta-ux");
    const html = htmlEstruturaLista({
      id: "mun",
      cabecalho: "<tr><th>Nome</th></tr>",
      ordens: [{ chave: "nome", rotulo: "Nome", crescente: true }],
      rotuloBusca: "Buscar",
    });
    expect(html).toContain('class="lista-compacta-ux"');
    expect(html).toContain("data-lista-ux");
    expect(html).toContain('id="mun-busca"');
    expect(html).toContain('aria-live="polite"');

    const fonte = readFileSync(new URL("./lista.ts", import.meta.url), "utf8");
    expect(fonte).toContain('import "./municipio-evolucao-ux-moderno.css"');
  });
});
