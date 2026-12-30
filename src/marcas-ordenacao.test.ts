import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  ORDEM_MARCAS_PADRAO,
  PARAM_ORDEM_MARCAS,
  aplicarOrdemMarcasEmParams,
  contarModelosPorMarca,
  ehOrdemMarcas,
  estadoDeOrdemMarcas,
  hashComOrdemMarcas,
  htmlSeletorOrdemMarcas,
  lerOrdemMarcasDoHash,
  normalizarOrdemMarcas,
  ordemMarcasDeEstado,
  ordenarLinhasMarcas,
  type LinhaOrdemMarcas,
} from "./marcas-ordenacao";
import type { IndiceMM } from "./mm";
import {
  hashRankingMM,
  lerEstadoRankingMM,
  montarRankingMM,
  type ItemRankingMM,
} from "./ranking-mm";

const moduloOrdem = readFileSync(
  new URL("./marcas-ordenacao.ts", import.meta.url),
  "utf8",
);

const linhas: LinhaOrdemMarcas[] = [
  { id: 0, nome: "Fiat", qtd: 100, nModelos: 5, chave: "fiat" },
  { id: 1, nome: "Volkswagen", qtd: 300, nModelos: 3, chave: "volkswagen" },
  { id: 2, nome: "BMW", qtd: 50, nModelos: 8, chave: "bmw" },
  { id: 3, nome: "Audi", qtd: 50, nModelos: 8, chave: "audi" },
];

describe("normalizarOrdemMarcas / ehOrdemMarcas", () => {
  it("aceita frota, modelos e nome", () => {
    expect(ehOrdemMarcas("frota")).toBe(true);
    expect(ehOrdemMarcas("modelos")).toBe(true);
    expect(ehOrdemMarcas("nome")).toBe(true);
    expect(ehOrdemMarcas("idade")).toBe(false);
    expect(normalizarOrdemMarcas("MODELOS")).toBe("modelos");
    expect(normalizarOrdemMarcas("xyz")).toBe(ORDEM_MARCAS_PADRAO);
    expect(normalizarOrdemMarcas(null)).toBe("frota");
  });
});

describe("ordenarLinhasMarcas", () => {
  it("ordena por maior frota (padrão) com desempate A–Z", () => {
    expect(ordenarLinhasMarcas(linhas, "frota").map((l) => l.chave)).toEqual([
      "volkswagen",
      "fiat",
      "audi",
      "bmw",
    ]);
  });

  it("ordena por mais modelos com desempate frota/nome", () => {
    expect(ordenarLinhasMarcas(linhas, "modelos").map((l) => l.chave)).toEqual([
      "audi",
      "bmw",
      "fiat",
      "volkswagen",
    ]);
  });

  it("ordena alfabeticamente A–Z", () => {
    expect(ordenarLinhasMarcas(linhas, "nome").map((l) => l.nome)).toEqual([
      "Audi",
      "BMW",
      "Fiat",
      "Volkswagen",
    ]);
  });

  it("não muta a lista original", () => {
    const before = linhas.map((l) => l.chave);
    ordenarLinhasMarcas(linhas, "nome");
    expect(linhas.map((l) => l.chave)).toEqual(before);
  });
});

describe("contarModelosPorMarca", () => {
  const indice = {
    marcas: [
      { id: 0, nome: "A", slug: "a", grupo: "veiculo", total: 1, arquivo: -1 },
      { id: 1, nome: "B", slug: "b", grupo: "veiculo", total: 1, arquivo: -1 },
    ],
    modelos: [
      {
        id: 0,
        marca: 0,
        nome: "Uno",
        slug: "uno",
        grupo: "veiculo",
        total: 10,
      },
      {
        id: 1,
        marca: 0,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        grupo: "sem_informacao",
        total: 99,
      },
      {
        id: 2,
        marca: 1,
        nome: "Gol",
        slug: "gol",
        grupo: "veiculo",
        total: 20,
      },
      {
        id: 3,
        marca: 1,
        nome: "Fox",
        slug: "fox",
        grupo: "veiculo",
        total: 5,
      },
    ],
  } as Pick<IndiceMM, "marcas" | "modelos">;

  it("conta só modelos reais por marca (ignora Sem modelo informado)", () => {
    expect(contarModelosPorMarca(indice)).toEqual([1, 2]);
  });
});

describe("URL ?ordem= na listagem de marcas", () => {
  it("lê e omite o padrão frota", () => {
    expect(lerOrdemMarcasDoHash("#/ranking?tipo=marcas")).toBe("frota");
    expect(lerOrdemMarcasDoHash("#/ranking?tipo=marcas&ordem=frota")).toBe(
      "frota",
    );
    expect(lerOrdemMarcasDoHash("#/ranking?tipo=marcas&ordem=modelos")).toBe(
      "modelos",
    );
    expect(lerOrdemMarcasDoHash("#/ranking?tipo=marcas&ordem=nome")).toBe(
      "nome",
    );
    expect(lerOrdemMarcasDoHash("#/ranking/sp?tipo=marcas&ordem=nome")).toBe(
      "nome",
    );
  });

  it("ignora fora de #/ranking e na aba modelos", () => {
    expect(lerOrdemMarcasDoHash("#/brasil?ordem=modelos")).toBe("frota");
    expect(lerOrdemMarcasDoHash("#/ranking?tipo=modelos&ordem=nome")).toBe(
      "frota",
    );
  });

  it("preserva q, com_modelo e demais params ao aplicar ordem", () => {
    const p = new URLSearchParams("tipo=marcas&q=ferr&com_modelo=1&min=1000");
    aplicarOrdemMarcasEmParams(p, "modelos");
    expect(p.get(PARAM_ORDEM_MARCAS)).toBe("modelos");
    expect(p.get("q")).toBe("ferr");
    expect(p.get("com_modelo")).toBe("1");
    expect(p.get("min")).toBe("1000");
    aplicarOrdemMarcasEmParams(p, "frota");
    expect(p.has(PARAM_ORDEM_MARCAS)).toBe(false);
    expect(p.get("q")).toBe("ferr");
  });

  it("hashComOrdemMarcas preserva filtros e omite padrão", () => {
    expect(
      hashComOrdemMarcas(
        "#/ranking?tipo=marcas&q=ferr&com_modelo=1",
        "modelos",
      ),
    ).toBe("#/ranking?tipo=marcas&q=ferr&com_modelo=1&ordem=modelos");
    expect(
      hashComOrdemMarcas("#/ranking?tipo=marcas&ordem=modelos&q=a", "frota"),
    ).toBe("#/ranking?tipo=marcas&q=a");
  });
});

describe("mapeamento com EstadoRankingMM", () => {
  it("estadoDeOrdemMarcas / ordemMarcasDeEstado são inversos nos atalhos", () => {
    for (const o of ["frota", "modelos", "nome"] as const) {
      expect(ordemMarcasDeEstado(estadoDeOrdemMarcas(o))).toBe(o);
    }
    expect(
      ordemMarcasDeEstado({ ordenarPor: "idade", ordem: "asc" }),
    ).toBeNull();
  });

  it("lerEstadoRankingMM lê ?ordem=modelos|nome e define tipo=marcas", () => {
    expect(
      lerEstadoRankingMM("#/ranking?tipo=marcas&ordem=modelos"),
    ).toMatchObject({
      tipo: "marcas",
      ordenarPor: "modelos",
      ordem: "desc",
    });
    expect(lerEstadoRankingMM("#/ranking?ordem=nome&q=ferr")).toMatchObject({
      tipo: "marcas",
      ordenarPor: "nome",
      ordem: "asc",
      q: "ferr",
    });
  });

  it("hashRankingMM escreve ?ordem= nos atalhos e preserva filtros", () => {
    expect(
      hashRankingMM(null, {
        tipo: "marcas",
        ordenarPor: "modelos",
        ordem: "desc",
        min: null,
        q: "ferr",
        exclusivas: false,
        comModelo: false,
      }),
    ).toBe("#/ranking?tipo=marcas&ordem=modelos&q=ferr");
    expect(
      hashRankingMM(null, {
        tipo: "marcas",
        ordenarPor: "nome",
        ordem: "asc",
        min: null,
        q: "",
        exclusivas: false,
        comModelo: false,
      }),
    ).toBe("#/ranking?tipo=marcas&ordem=nome");
    expect(
      hashRankingMM(null, {
        tipo: "marcas",
        ordenarPor: "qtd",
        ordem: "desc",
        min: null,
        q: "",
        exclusivas: false,
        comModelo: false,
      }),
    ).toBe("#/ranking?tipo=marcas");
  });

  it("?ord= canônico tem prioridade sobre ?ordem= simples", () => {
    expect(
      lerEstadoRankingMM("#/ranking?tipo=marcas&ord=idade&ordem=modelos"),
    ).toMatchObject({ ordenarPor: "idade", ordem: "desc" });
  });

  it("preserva ?com_modelo=1 e exclusivas com atalho de ordem", () => {
    const h = hashRankingMM(null, {
      tipo: "marcas",
      ordenarPor: "modelos",
      ordem: "desc",
      min: 1000,
      q: "a b",
      exclusivas: "carros",
      comModelo: false,
    });
    expect(h).toBe(
      "#/ranking?tipo=marcas&ordem=modelos&min=1000&exclusivas=1&q=a%20b",
    );
    expect(lerEstadoRankingMM(h)).toMatchObject({
      tipo: "marcas",
      ordenarPor: "modelos",
      min: 1000,
      exclusivas: "carros",
      q: "a b",
    });
  });

  it("montarRankingMM ordena marcas por nModelos", () => {
    const itens: ItemRankingMM[] = [
      { id: 0, nome: "Fiat", chave: "fiat", qtd: 100, nModelos: 2 },
      { id: 1, nome: "BMW", chave: "bmw", qtd: 40, nModelos: 9 },
      { id: 2, nome: "Audi", chave: "audi", qtd: 40, nModelos: 9 },
    ];
    const { linhas: out } = montarRankingMM(
      itens,
      {
        tipo: "marcas",
        ordenarPor: "modelos",
        ordem: "desc",
        min: null,
        q: "",
        exclusivas: false,
        comModelo: false,
      },
      null,
      "marcas",
    );
    expect(out.map((l) => l.chave)).toEqual(["audi", "bmw", "fiat"]);
  });
});

describe("htmlSeletorOrdemMarcas", () => {
  it("associa label e opções em português", () => {
    const html = htmlSeletorOrdemMarcas("modelos");
    expect(html).toContain('for="rmm-ordem-marcas"');
    expect(html).toContain('id="rmm-ordem-marcas"');
    expect(html).toContain('aria-label="Ordenar marcas"');
    expect(html).toContain("mm-filtros-ordem");
    expect(html).toContain("Maior frota");
    expect(html).toContain("Mais modelos");
    expect(html).toContain("Ordem alfabética");
    expect(html).toContain('value="modelos" selected');
  });

  it("mostra Outra… quando a ordenação é avançada", () => {
    const html = htmlSeletorOrdemMarcas(null);
    expect(html).toContain("Outra (filtros)");
    expect(html).toContain("selected disabled");
  });

  it("importa mm-filtros-moderno.css e mm-ranking-ux-moderno.css sem tocar style.css/main.ts", () => {
    expect(moduloOrdem).toContain('import "./mm-filtros-moderno.css"');
    expect(moduloOrdem).toContain('import "./mm-ranking-ux-moderno.css"');
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(style).not.toContain("mm-filtros-moderno");
    expect(style).not.toContain("mm-ranking-ux-moderno");
    expect(main).not.toContain("mm-filtros-moderno");
    expect(main).not.toContain("mm-ranking-ux-moderno");
  });
});
