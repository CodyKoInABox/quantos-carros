import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import type { ArquivoMarca, IndiceMM, Marca, Modelo } from "./mm";
import {
  CRITERIO_RANKING_CIDADES_EXCLUSIVOS,
  TOP_CIDADES_RANKING_EXCLUSIVOS,
  TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS,
  compararCidadesRankingExclusivos,
  htmlRankingCidadesExclusivos,
  ordenarCidadesRankingExclusivos,
  rankingCidadesExclusivos,
  rotuloRankingCidadesExclusivos,
  secaoRankingCidadesExclusivos,
  type CidadeRankingExclusivos,
} from "./exclusivos-cidades-ranking";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const marca = (id: number, slug: string, total = 1000, nome = slug): Marca =>
  ({
    id,
    nome,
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
  nome = slug,
): Modelo =>
  ({
    id,
    marca: marcaId,
    nome,
    slug,
    grupo: "veiculo",
    total,
  }) as Modelo;

/** Índice mínimo: Ferrari/Porsche (carros) + Ducati (motos). */
function indiceFake(): IndiceMM {
  return {
    mes: "2026-01",
    marcas: [
      marca(0, "ferrari", 800, "Ferrari"),
      marca(1, "porsche", 12_000, "Porsche"),
      marca(2, "ducati", 400, "Ducati"),
      marca(3, "bugatti", 51, "Bugatti"),
    ],
    modelos: [
      modelo(0, 0, "488", 50, "488 GTB"),
      modelo(1, 0, "roma", 5, "Roma"),
      modelo(2, 1, "911", 3000, "911"),
      modelo(3, 2, "panigale", 80, "Panigale V4"),
      modelo(4, 2, "monster", 2, "Monster"),
      modelo(5, 3, "chiron", 1, "Chiron"),
      modelo(6, 0, "sem-modelo-informado", 200, "Sem modelo informado"),
      modelo(7, 3, "sem-modelo-informado", 40, "Bugatti Sem modelo informado"),
      modelo(8, 2, "sem-modelo-informado", 90, "Sem modelo informado"),
    ],
    anos: null,
    semAno: 0,
    pedacos: {},
    idadeMinima: 10,
    fonte: {
      fonte: "",
      pagina: "",
      arquivo: "",
      url: "",
      modificado_utc: null,
      total_arquivo: 0,
      sem_municipio: 0,
      total_municipios: 1,
      total_por_tipo: 0,
      diferenca_por_tipo: 0,
      marca_modelo_sem_informacao: 0,
    },
  };
}

/**
 * Geografia mínima: posições 0..4 alinhadas a `montarGeografia` (códigos
 * ordenados). Códigos escolhidos para cobrir SP / RJ / PR / RO.
 */
const dadosFake = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      PR: "Paraná",
      RO: "Rondônia",
    },
  },
  municipios: {
    "1100015": { nome: "Alta Floresta D'Oeste", uf: "RO", populacao: 5_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 80_000 },
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 100_000 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 50_000 },
    "4209102": { nome: "Joinville", uf: "SC", populacao: 40_000 },
  },
  frota: {
    colunas: ["TOTAL"],
    municipios: {
      "1100015": [50],
      "3304557": [400],
      "3550308": [500],
      "4106902": [200],
      "4209102": [150],
    },
  },
} as unknown as Dados;

/** Posições após sort de códigos: 0=RO, 1=RJ, 2=SP, 3=PR, 4=SC. */
const POS = {
  ro: 0,
  rj: 1,
  sp: 2,
  pr: 3,
  sc: 4,
} as const;

function arquivo(
  marcaId: number,
  modelos: { modelo: number; cidades: [number, number][] }[],
): ArquivoMarca {
  return {
    marca: marcaId,
    modelos: modelos.map((m) => ({
      modelo: m.modelo,
      cidades: m.cidades,
      anos: null,
      semAno: 0,
      importados: 0,
      versoes: [],
    })),
  };
}

function cidade(
  parcial: Partial<CidadeRankingExclusivos> &
    Pick<CidadeRankingExclusivos, "codigo" | "nome" | "unidades" | "modelos">,
): CidadeRankingExclusivos {
  return {
    codigo: parcial.codigo,
    nome: parcial.nome,
    uf: parcial.uf ?? "SP",
    unidades: parcial.unidades,
    modelos: parcial.modelos,
    href: parcial.href ?? `#/municipio/${parcial.codigo}`,
  };
}

describe("rankingCidadesExclusivos — separação carros/motos", () => {
  const indice = indiceFake();

  const arquivosCarros = [
    arquivo(0, [
      {
        modelo: 0,
        cidades: [
          [POS.sp, 10],
          [POS.rj, 2],
        ],
      }, // 488
      { modelo: 1, cidades: [[POS.sp, 3]] }, // Roma
      {
        modelo: 6,
        cidades: [
          [POS.sp, 100],
          [POS.pr, 50],
        ],
      }, // Sem modelo — ignorar
    ]),
    arquivo(1, [
      {
        modelo: 2,
        cidades: [
          [POS.sp, 20],
          [POS.pr, 5],
        ],
      }, // 911
    ]),
    arquivo(3, [
      { modelo: 5, cidades: [[POS.rj, 1]] }, // Chiron
      { modelo: 7, cidades: [[POS.rj, 40]] }, // Sem modelo composto
    ]),
  ];

  const arquivosMotos = [
    arquivo(2, [
      {
        modelo: 3,
        cidades: [
          [POS.sp, 4],
          [POS.sc, 1],
        ],
      }, // Panigale
      {
        modelo: 4,
        cidades: [
          [POS.sp, 1],
          [POS.rj, 1],
        ],
      }, // Monster
      { modelo: 8, cidades: [[POS.sp, 90]] }, // Sem modelo — ignorar
    ]),
  ];

  it("ranking de carros não inclui unidades/modelos de motos", () => {
    const ranking = rankingCidadesExclusivos(dadosFake, indice, arquivosCarros);
    expect(ranking.every((c) => c.unidades > 0 && c.modelos > 0)).toBe(true);
    // SP: 10+3+20 = 33 un, 3 modelos (488, Roma, 911) — Sem modelo fora
    const sp = ranking.find((c) => c.codigo === "3550308");
    expect(sp).toMatchObject({ unidades: 33, modelos: 3 });
    // RJ: 2+1 = 3 un, 2 modelos — Sem modelo Bugatti fora
    const rj = ranking.find((c) => c.codigo === "3304557");
    expect(rj).toMatchObject({ unidades: 3, modelos: 2 });
    // PR: só 911 (5) — Sem modelo Ferrari fora
    const pr = ranking.find((c) => c.codigo === "4106902");
    expect(pr).toMatchObject({ unidades: 5, modelos: 1 });
    // SC não aparece (só motos)
    expect(ranking.some((c) => c.codigo === "4209102")).toBe(false);
  });

  it("ranking de motos não inclui unidades/modelos de carros", () => {
    const ranking = rankingCidadesExclusivos(dadosFake, indice, arquivosMotos);
    const sp = ranking.find((c) => c.codigo === "3550308");
    expect(sp).toMatchObject({ unidades: 5, modelos: 2 }); // 4+1, Sem modelo fora
    // Empate 1 un / 1 modelo: Joinville antes de Rio (nome A–Z).
    expect(ranking.map((c) => c.codigo)).toEqual([
      "3550308",
      "4209102",
      "3304557",
    ]);
    expect(ranking.some((c) => c.codigo === "4106902")).toBe(false);
  });

  it("nunca mistura totais: soma carros+motos ≠ cada ranking isolado", () => {
    const carros = rankingCidadesExclusivos(dadosFake, indice, arquivosCarros);
    const motos = rankingCidadesExclusivos(dadosFake, indice, arquivosMotos);
    const misturado = rankingCidadesExclusivos(dadosFake, indice, [
      ...arquivosCarros,
      ...arquivosMotos,
    ]);
    const unSpCarros = carros.find((c) => c.codigo === "3550308")!.unidades;
    const unSpMotos = motos.find((c) => c.codigo === "3550308")!.unidades;
    const unSpMix = misturado.find((c) => c.codigo === "3550308")!.unidades;
    expect(unSpMix).toBe(unSpCarros + unSpMotos);
    expect(unSpCarros).not.toBe(unSpMix);
    expect(unSpMotos).not.toBe(unSpMix);
  });
});

describe("rankingCidadesExclusivos — Sem modelo informado", () => {
  it("exclui canônico e composto; cidade só com genérico some", () => {
    const indice = indiceFake();
    const arquivos = [
      arquivo(0, [
        { modelo: 6, cidades: [[POS.ro, 200]] }, // só Sem modelo em RO
        { modelo: 0, cidades: [[POS.sp, 2]] },
      ]),
      arquivo(3, [
        { modelo: 7, cidades: [[POS.ro, 40]] }, // composto em RO
      ]),
    ];
    const ranking = rankingCidadesExclusivos(dadosFake, indice, arquivos);
    expect(ranking.map((c) => c.codigo)).toEqual(["3550308"]);
    expect(ranking[0]).toMatchObject({ unidades: 2, modelos: 1 });
    expect(ranking.some((c) => c.codigo === "1100015")).toBe(false);
  });
});

describe("rankingCidadesExclusivos — agregação e ordenação", () => {
  it("agrega unidades e conta modelos distintos por cidade", () => {
    const indice = indiceFake();
    const arquivos = [
      arquivo(0, [
        {
          modelo: 0,
          cidades: [
            [POS.sp, 5],
            [POS.rj, 1],
          ],
        },
        { modelo: 1, cidades: [[POS.sp, 2]] },
      ]),
      arquivo(1, [
        {
          modelo: 2,
          cidades: [
            [POS.sp, 10],
            [POS.pr, 8],
          ],
        },
      ]),
    ];
    const ranking = rankingCidadesExclusivos(dadosFake, indice, arquivos);
    expect(ranking.map((c) => c.codigo)).toEqual([
      "3550308", // 17 un, 3 modelos
      "4106902", // 8 un, 1 modelo
      "3304557", // 1 un, 1 modelo
    ]);
    expect(ranking[0]).toMatchObject({
      nome: "São Paulo",
      uf: "SP",
      unidades: 17,
      modelos: 3,
      href: "#/municipio/3550308-sao-paulo",
    });
  });

  it("ordena por unidades desc, depois modelos, depois nome", () => {
    const a = cidade({
      codigo: "1",
      nome: "Beta",
      unidades: 10,
      modelos: 1,
    });
    const b = cidade({
      codigo: "2",
      nome: "Alfa",
      unidades: 10,
      modelos: 2,
    });
    const c = cidade({
      codigo: "3",
      nome: "Gama",
      unidades: 20,
      modelos: 1,
    });
    const d = cidade({
      codigo: "4",
      nome: "Delta",
      unidades: 10,
      modelos: 2,
    });
    expect(
      ordenarCidadesRankingExclusivos([a, b, c, d]).map((x) => x.codigo),
    ).toEqual([
      "3",
      "2", // Alfa antes de Delta (mesmo un/mod)
      "4",
      "1",
    ]);
    expect(compararCidadesRankingExclusivos(b, a)).toBeLessThan(0);
  });

  it("estado vazio quando não há arquivos / só genéricos / qtd 0", () => {
    const indice = indiceFake();
    expect(rankingCidadesExclusivos(dadosFake, indice, [])).toEqual([]);
    expect(
      rankingCidadesExclusivos(dadosFake, indice, [
        arquivo(0, [{ modelo: 6, cidades: [[POS.sp, 99]] }]),
      ]),
    ).toEqual([]);
    expect(
      rankingCidadesExclusivos(dadosFake, indice, [
        arquivo(0, [{ modelo: 0, cidades: [[POS.sp, 0]] }]),
      ]),
    ).toEqual([]);
    expect(secaoRankingCidadesExclusivos(dadosFake, indice, [], "carros")).toBe(
      "",
    );
  });
});

describe("rankingCidadesExclusivos — filtros UF/região/cidade", () => {
  const indice = indiceFake();
  const arquivos = [
    arquivo(0, [
      {
        modelo: 0,
        cidades: [
          [POS.sp, 10],
          [POS.rj, 5],
          [POS.pr, 3],
          [POS.sc, 2],
        ],
      },
    ]),
  ];

  it("filtra por UF", () => {
    const ranking = rankingCidadesExclusivos(dadosFake, indice, arquivos, {
      uf: "SP",
    });
    expect(ranking.map((c) => c.codigo)).toEqual(["3550308"]);
  });

  it("filtra por região (slug)", () => {
    const sul = rankingCidadesExclusivos(dadosFake, indice, arquivos, {
      regiao: "sul",
    });
    expect(sul.map((c) => c.codigo).sort()).toEqual(["4106902", "4209102"]);
    const sudeste = rankingCidadesExclusivos(dadosFake, indice, arquivos, {
      regiao: "sudeste",
    });
    expect(sudeste.map((c) => c.codigo).sort()).toEqual(["3304557", "3550308"]);
  });

  it("filtra por cidade IBGE ou nome", () => {
    expect(
      rankingCidadesExclusivos(dadosFake, indice, arquivos, {
        cidade: "4106902",
      }).map((c) => c.codigo),
    ).toEqual(["4106902"]);
    expect(
      rankingCidadesExclusivos(dadosFake, indice, arquivos, {
        cidade: "curitiba",
      }).map((c) => c.codigo),
    ).toEqual(["4106902"]);
  });
});

describe("htmlRankingCidadesExclusivos / rótulos", () => {
  const base: CidadeRankingExclusivos[] = Array.from({ length: 8 }, (_, i) =>
    cidade({
      codigo: `355030${i}`,
      nome: `Cidade ${i}`,
      uf: "SP",
      unidades: 100 - i,
      modelos: 3,
      href: `#/municipio/355030${i}`,
    }),
  );

  it("rótulos separam carros e motos no summary", () => {
    expect(rotuloRankingCidadesExclusivos("carros")).toBe(
      "Cidades com mais exclusivos de carros",
    );
    expect(rotuloRankingCidadesExclusivos("motos")).toBe(
      "Cidades com mais exclusivos de motos",
    );
    const htmlCarros = htmlRankingCidadesExclusivos(base.slice(0, 2), "carros");
    const htmlMotos = htmlRankingCidadesExclusivos(base.slice(0, 2), "motos");
    expect(htmlCarros).toContain("exclusivos de carros");
    expect(htmlCarros).not.toContain("exclusivos de motos");
    expect(htmlMotos).toContain("exclusivos de motos");
    expect(htmlMotos).not.toContain("exclusivos de carros");
    expect(htmlCarros).toContain("carros exclusivos");
    expect(htmlMotos).toContain("motos exclusivas");
  });

  it("details compacto, top 5 + Ver mais, links para município", () => {
    const html = htmlRankingCidadesExclusivos(base, "carros");
    expect(html).toContain('class="exc-cid-rank"');
    expect(html).toContain("data-exc-cidades-ranking");
    expect(html).toContain("<details");
    expect(html).toContain(CRITERIO_RANKING_CIDADES_EXCLUSIVOS);
    expect(html).toContain(`#/municipio/${base[0]!.codigo}`);
    expect(html).toContain("exc-cid-rank-chip");
    // Top 5 visíveis; resto sob Ver mais (até expandido).
    expect(TOP_CIDADES_RANKING_EXCLUSIVOS).toBe(5);
    expect(TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS).toBe(15);
    expect(html).toContain("Ver mais");
    expect(html).toContain("exc-cid-rank-mais");
    for (let i = 0; i < 5; i++) {
      expect(html).toContain(base[i]!.nome);
    }
  });

  it("vazio devolve string vazia", () => {
    expect(htmlRankingCidadesExclusivos([], "carros")).toBe("");
    expect(htmlRankingCidadesExclusivos([], "motos")).toBe("");
  });
});

describe("isolamento CSS / módulo", () => {
  const css = ler("exclusivos-cidades-ranking.css");
  const mod = ler("exclusivos-cidades-ranking.ts");
  const pagina = ler("pagina-exclusivos.ts");

  it("CSS cobre tema, foco, motion, print, 64rem e 360px", () => {
    expect(mod).toContain('import "./exclusivos-cidades-ranking.css"');
    expect(css).toContain(".exc-cid-rank");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("64rem");
    expect(css).toContain("min-height: 44px");
  });

  it("página #/exclusivos importa o módulo (integração mínima)", () => {
    expect(pagina).toContain('from "./exclusivos-cidades-ranking"');
    expect(pagina).toContain("data-exc-cidades-ranking-host");
    expect(pagina).toContain("secaoRankingCidadesExclusivos");
  });
});
