import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import type { ArquivoMarca, IndiceMM, Marca, Modelo } from "./mm";
import {
  CRITERIO_RANKING_CIDADES_EXCLUSIVOS,
  MSG_VAZIO_FILTRO_RANKING_CIDADES_EXCLUSIVOS,
  PLACEHOLDER_FILTRO_RANKING_CIDADES_EXCLUSIVOS,
  TOP_CIDADES_RANKING_EXCLUSIVOS,
  TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS,
  comPosicaoRankingCidadesExclusivos,
  compararCidadesRankingExclusivos,
  filtrarCidadesRankingExclusivos,
  htmlCampoFiltroRankingCidadesExclusivos,
  htmlRankingCidadesExclusivos,
  htmlResultadoFiltroRankingCidadesExclusivos,
  htmlVazioFiltroRankingCidadesExclusivos,
  normalizarConsultaFiltroRankingCidades,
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

  it("inclui campo de filtro discreto com placeholder e limpar oculto", () => {
    const html = htmlRankingCidadesExclusivos(base, "carros");
    expect(html).toContain("data-exc-cid-rank-busca");
    expect(html).toContain("data-exc-cid-rank-limpar");
    expect(html).toContain("data-exc-cid-rank-resultado");
    expect(html).toContain(PLACEHOLDER_FILTRO_RANKING_CIDADES_EXCLUSIVOS);
    expect(html).toContain(" hidden");
    const comBusca = htmlCampoFiltroRankingCidadesExclusivos("SC");
    expect(comBusca).toContain('value="SC"');
    expect(comBusca).not.toMatch(/data-exc-cid-rank-limpar[^>]* hidden/);
  });

  it("vazio devolve string vazia", () => {
    expect(htmlRankingCidadesExclusivos([], "carros")).toBe("");
    expect(htmlRankingCidadesExclusivos([], "motos")).toBe("");
  });
});

describe("filtrarCidadesRankingExclusivos — cidade / UF / posição", () => {
  const ranking: CidadeRankingExclusivos[] = [
    cidade({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      unidades: 33,
      modelos: 3,
    }),
    cidade({
      codigo: "3304557",
      nome: "Rio de Janeiro",
      uf: "RJ",
      unidades: 12,
      modelos: 2,
    }),
    cidade({
      codigo: "4106902",
      nome: "Curitiba",
      uf: "PR",
      unidades: 8,
      modelos: 1,
    }),
    cidade({
      codigo: "4209102",
      nome: "Joinville",
      uf: "SC",
      unidades: 5,
      modelos: 1,
    }),
    cidade({
      codigo: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      unidades: 3,
      modelos: 1,
    }),
  ];
  const comPos = comPosicaoRankingCidadesExclusivos(ranking);

  it("normaliza acentos, pontuação e 'em curitiba'", () => {
    expect(normalizarConsultaFiltroRankingCidades("  Curítiba?? ")).toBe(
      "curitiba",
    );
    expect(normalizarConsultaFiltroRankingCidades("em curitiba")).toBe(
      "curitiba",
    );
    expect(normalizarConsultaFiltroRankingCidades("em Curitiba!")).toBe(
      "curitiba",
    );
    expect(normalizarConsultaFiltroRankingCidades("  ")).toBe("");
  });

  it("filtra por nome da cidade (sem acento / case-insensitive)", () => {
    expect(
      filtrarCidadesRankingExclusivos(comPos, "sao paulo").map((c) => c.codigo),
    ).toEqual(["3550308"]);
    expect(
      filtrarCidadesRankingExclusivos(comPos, "CURITIBA").map((c) => c.codigo),
    ).toEqual(["4106902"]);
    expect(
      filtrarCidadesRankingExclusivos(comPos, "em curitiba").map(
        (c) => c.codigo,
      ),
    ).toEqual(["4106902"]);
    expect(
      filtrarCidadesRankingExclusivos(comPos, "curitiba").map((c) => c.nome),
    ).toEqual(["Curitiba"]);
  });

  it("filtra por UF e preserva ordem do ranking", () => {
    const sc = filtrarCidadesRankingExclusivos(comPos, "SC");
    expect(sc.map((c) => c.codigo)).toEqual(["4209102", "4205407"]);
    expect(sc.map((c) => c.uf)).toEqual(["SC", "SC"]);
    expect(
      filtrarCidadesRankingExclusivos(comPos, "pr").map((c) => c.codigo),
    ).toEqual(["4106902"]);
  });

  it("preserva a posição real (#rank) ao filtrar — não renumera", () => {
    const curitiba = filtrarCidadesRankingExclusivos(comPos, "curitiba");
    expect(curitiba).toHaveLength(1);
    expect(curitiba[0]!.posicao).toBe(3); // #3 no ranking nacional
    expect(curitiba[0]!.nome).toBe("Curitiba");
    expect(curitiba[0]!.uf).toBe("PR");

    const sc = filtrarCidadesRankingExclusivos(comPos, "SC");
    expect(sc.map((c) => c.posicao)).toEqual([4, 5]); // #4 Joinville, #5 Floripa

    const html = htmlResultadoFiltroRankingCidadesExclusivos(
      ranking,
      "curitiba",
    );
    // Posição oficial 3 (não 1) no markup.
    expect(html).toContain('class="exc-cid-rank-pos" aria-hidden="true">3<');
    expect(html).toContain("Curitiba");
    expect(html).toContain(">PR<");
    expect(html).not.toContain("Ver mais");
  });

  it("estado vazio claro quando nenhuma cidade corresponde", () => {
    expect(filtrarCidadesRankingExclusivos(comPos, "xyzzy")).toEqual([]);
    expect(htmlResultadoFiltroRankingCidadesExclusivos(ranking, "xyzzy")).toBe(
      htmlVazioFiltroRankingCidadesExclusivos(),
    );
    expect(htmlVazioFiltroRankingCidadesExclusivos()).toContain(
      MSG_VAZIO_FILTRO_RANKING_CIDADES_EXCLUSIVOS,
    );
    expect(
      htmlResultadoFiltroRankingCidadesExclusivos(ranking, "xyzzy"),
    ).toContain("exc-cid-rank-vazio");
  });

  it("consulta vazia devolve cópia rasa sem filtrar", () => {
    const todas = filtrarCidadesRankingExclusivos(comPos, "  ");
    expect(todas.map((c) => c.codigo)).toEqual(comPos.map((c) => c.codigo));
    expect(todas).not.toBe(comPos);
    const htmlVazio = htmlResultadoFiltroRankingCidadesExclusivos(ranking, "");
    expect(htmlVazio).toContain("exc-cid-rank-lista");
    expect(htmlVazio).toContain("São Paulo");
    expect(htmlVazio).not.toContain("exc-cid-rank-vazio");
    // Com mais de 5 cidades, a lista padrão inclui “Ver mais”.
    const muitas = Array.from({ length: 8 }, (_, i) =>
      cidade({
        codigo: `355030${i}`,
        nome: `Cidade ${i}`,
        uf: "SP",
        unidades: 100 - i,
        modelos: 1,
      }),
    );
    expect(htmlResultadoFiltroRankingCidadesExclusivos(muitas, "")).toContain(
      "Ver mais",
    );
  });

  it("casa combinação cidade+UF e rejeita UF errada", () => {
    expect(
      filtrarCidadesRankingExclusivos(comPos, "Curitiba PR").map(
        (c) => c.codigo,
      ),
    ).toEqual(["4106902"]);
    expect(filtrarCidadesRankingExclusivos(comPos, "Curitiba SC")).toEqual([]);
  });

  it("filtro de carros e motos permanece estritamente separado", () => {
    const indice = indiceFake();
    const arquivosCarros = [
      arquivo(0, [
        {
          modelo: 0,
          cidades: [
            [POS.sp, 10],
            [POS.rj, 2],
            [POS.pr, 5],
          ],
        },
        { modelo: 6, cidades: [[POS.pr, 50]] }, // Sem modelo — ignorar
      ]),
    ];
    const arquivosMotos = [
      arquivo(2, [
        {
          modelo: 3,
          cidades: [
            [POS.sc, 4],
            [POS.pr, 1],
          ],
        },
        { modelo: 8, cidades: [[POS.pr, 90]] }, // Sem modelo — ignorar
      ]),
    ];

    const carros = comPosicaoRankingCidadesExclusivos(
      rankingCidadesExclusivos(dadosFake, indice, arquivosCarros),
    );
    const motos = comPosicaoRankingCidadesExclusivos(
      rankingCidadesExclusivos(dadosFake, indice, arquivosMotos),
    );

    // Curitiba aparece nos dois rankings, mas com posições/totais distintos.
    const curCarros = filtrarCidadesRankingExclusivos(carros, "curitiba");
    const curMotos = filtrarCidadesRankingExclusivos(motos, "curitiba");
    expect(curCarros).toHaveLength(1);
    expect(curMotos).toHaveLength(1);
    expect(curCarros[0]!.unidades).toBe(5);
    expect(curMotos[0]!.unidades).toBe(1);
    expect(curCarros[0]!.unidades).not.toBe(curMotos[0]!.unidades);

    // SC só no ranking de motos neste recorte.
    expect(filtrarCidadesRankingExclusivos(carros, "SC")).toEqual([]);
    expect(
      filtrarCidadesRankingExclusivos(motos, "SC").map((c) => c.codigo),
    ).toEqual(["4209102"]);

    // Sem modelo nunca entra — filtro sobre ranking já limpo.
    expect(carros.every((c) => c.unidades > 0 && c.modelos > 0)).toBe(true);
    expect(motos.every((c) => c.unidades > 0 && c.modelos > 0)).toBe(true);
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

  it("CSS do filtro: layout, print oculto e foco", () => {
    expect(css).toContain(".exc-cid-rank-filtro");
    expect(css).toContain(".exc-cid-rank-busca");
    expect(css).toContain(".exc-cid-rank-busca-limpar");
    expect(css).toContain(".exc-cid-rank-vazio");
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-cid-rank-filtro\s*\{\s*display:\s*none\s*!important/,
    );
  });

  it("CSS oculta o × nativo do input search (evita duplicar o limpar dedicado)", () => {
    expect(css).toContain(".exc-cid-rank-busca::-webkit-search-cancel-button");
    expect(css).toMatch(
      /\.exc-cid-rank-busca::-webkit-search-cancel-button\s*\{[^}]*-webkit-appearance:\s*none/,
    );
    expect(css).toMatch(
      /\.exc-cid-rank-busca::-webkit-search-cancel-button\s*\{[^}]*appearance:\s*none/,
    );
  });

  it("página #/exclusivos importa o módulo (integração mínima)", () => {
    expect(pagina).toContain('from "./exclusivos-cidades-ranking"');
    expect(pagina).toContain("data-exc-cidades-ranking-host");
    expect(pagina).toContain("montarSecaoRankingCidadesExclusivos");
    expect(pagina).toContain("ligarFiltroRankingCidadesExclusivos");
  });
});
