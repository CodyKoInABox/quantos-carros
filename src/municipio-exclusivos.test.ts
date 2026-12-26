import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  CRITERIO_RANKING_EXCLUSIVOS_MUNICIPIO,
  ID_EXCLUSIVOS_CIDADE,
  MSG_VAZIO_FILTRO_EXCLUSIVOS_MUNICIPIO,
  PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO,
  ROTULO_NAV_EXCLUSIVOS_MUNICIPIO,
  TOP_EXCLUSIVOS_MUNICIPIO,
  abrirBlocoPaiExclusivosMunicipio,
  aplicarPosicoesRankingExclusivosMunicipio,
  atualizarAtalhoCatalogoExclusivosMunicipio,
  atualizarContextoEstadualExclusivosMunicipio,
  calcularPosicaoRankingExclusivosMunicipio,
  comPosicaoExclusivosMunicipio,
  compararExclusivosMunicipio,
  filtrarExclusivosMunicipio,
  hashExclusivosMunicipio,
  hashExclusivosUfMunicipio,
  htmlAtalhoCatalogoExclusivosMunicipio,
  htmlCampoFiltroExclusivosMunicipio,
  htmlContextoEstadualExclusivosMunicipio,
  htmlExclusivosMunicipio,
  htmlResultadoFiltroExclusivosMunicipio,
  htmlVazioFiltroExclusivosMunicipio,
  ligarExclusivosMunicipio,
  mostrarFiltroExclusivosMunicipio,
  ordenarExclusivosMunicipio,
  participacaoExclusivosNoEstado,
  posicaoCidadeEmRankingExclusivos,
  preposicaoUfExclusivosMunicipio,
  rankingExclusivosMunicipio,
  rotuloAtalhoCatalogoExclusivosMunicipio,
  secaoExclusivosMunicipio,
  somarUnidadesExclusivosMunicipio,
  textoContextoEstadualExclusivosMunicipio,
  textoPosicaoRankingExclusivosMunicipio,
  type ItemExclusivoMunicipio,
} from "./municipio-exclusivos";
import { formatarPercentual } from "./format";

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

/** Índice mínimo: Ferrari/Porsche (carros) + Ducati (motos) + VW comum. */
function indiceFake(): IndiceMM {
  return {
    mes: "2026-01",
    marcas: [
      marca(0, "volkswagen", 5_000_000, "Volkswagen"),
      marca(1, "ferrari", 800, "Ferrari"),
      marca(2, "porsche", 12_000, "Porsche"),
      marca(3, "ducati", 400, "Ducati"),
      marca(4, "bugatti", 51, "Bugatti"),
    ],
    modelos: [
      modelo(0, 0, "gol", 2_000_000, "Gol"),
      modelo(1, 1, "488", 50, "488 GTB"),
      modelo(2, 2, "911", 3000, "911"),
      modelo(3, 3, "panigale", 80, "Panigale V4"),
      modelo(4, 1, "roma", 5, "Roma"),
      modelo(5, 4, "chiron", 1, "Chiron"),
      modelo(6, 1, "sem-modelo-informado", 200, "Sem modelo informado"),
      modelo(7, 3, "monster", 2, "Monster"),
      modelo(8, 4, "sem-modelo-informado", 40, "Bugatti Sem modelo informado"),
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

function item(
  parcial: Partial<ItemExclusivoMunicipio> &
    Pick<
      ItemExclusivoMunicipio,
      "marcaNome" | "modeloNome" | "qtdCidade" | "totalBrasil" | "tipo"
    >,
): ItemExclusivoMunicipio {
  return {
    marcaSlug: parcial.marcaSlug ?? parcial.marcaNome.toLowerCase(),
    marcaNome: parcial.marcaNome,
    modeloSlug: parcial.modeloSlug ?? parcial.modeloNome.toLowerCase(),
    modeloNome: parcial.modeloNome,
    qtdCidade: parcial.qtdCidade,
    totalBrasil: parcial.totalBrasil,
    categoria: parcial.categoria ?? "superesportivos",
    rotuloCategoria: parcial.rotuloCategoria ?? "Superesportivos",
    tipo: parcial.tipo,
    hrefModelo: parcial.hrefModelo ?? "#/modelo/x/y",
    hrefMarca: parcial.hrefMarca ?? "#/marca/x",
    soNestaCidade:
      parcial.soNestaCidade ?? parcial.qtdCidade >= parcial.totalBrasil,
    nivelRaridade: parcial.nivelRaridade ?? null,
  };
}

describe("rankingExclusivosMunicipio", () => {
  it("separa carros e motos e nunca mistura totais/listas", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosMunicipio(indice, [
      { modelo: 1, qtd: 3 }, // Ferrari 488
      { modelo: 3, qtd: 2 }, // Ducati Panigale
      { modelo: 4, qtd: 1 }, // Ferrari Roma
      { modelo: 7, qtd: 1 }, // Ducati Monster
      { modelo: 0, qtd: 100 }, // VW Gol — comum, fora
    ]);

    expect(ranking.carros.every((i) => i.tipo === "carros")).toBe(true);
    expect(ranking.motos.every((i) => i.tipo === "motos")).toBe(true);
    expect(ranking.carros.map((i) => i.modeloSlug)).toEqual(["roma", "488"]);
    expect(ranking.motos.map((i) => i.modeloSlug)).toEqual([
      "monster",
      "panigale",
    ]);
    expect(ranking.carros.some((i) => i.marcaSlug === "ducati")).toBe(false);
    expect(ranking.motos.some((i) => i.marcaSlug === "ferrari")).toBe(false);
  });

  it('ignora "Sem modelo informado" (canônico e composto)', () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosMunicipio(indice, [
      { modelo: 6, qtd: 50 }, // Ferrari Sem modelo informado
      { modelo: 8, qtd: 10 }, // Bugatti Sem modelo informado
      { modelo: 5, qtd: 1 }, // Chiron
    ]);
    expect(ranking.carros.map((i) => i.modeloSlug)).toEqual(["chiron"]);
    expect(
      ranking.carros.every(
        (i) => !i.modeloNome.toLowerCase().includes("sem modelo"),
      ),
    ).toBe(true);
    expect(ranking.motos).toEqual([]);
  });

  it("ordena por raridade nacional (menor frota primeiro)", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosMunicipio(indice, [
      { modelo: 2, qtd: 10 }, // 911 — 3000 no BR
      { modelo: 5, qtd: 1 }, // Chiron — 1 no BR
      { modelo: 4, qtd: 2 }, // Roma — 5 no BR
      { modelo: 1, qtd: 4 }, // 488 — 50 no BR
    ]);
    expect(ranking.carros.map((i) => i.modeloSlug)).toEqual([
      "chiron",
      "roma",
      "488",
      "911",
    ]);
    expect(ranking.carros[0]!.soNestaCidade).toBe(true);
    expect(ranking.carros[0]!.nivelRaridade).toBe("unico");
  });

  it("estado vazio quando não há exclusivos (ou só marcas comuns)", () => {
    const indice = indiceFake();
    expect(rankingExclusivosMunicipio(indice, [])).toEqual({
      carros: [],
      motos: [],
    });
    expect(
      rankingExclusivosMunicipio(indice, [{ modelo: 0, qtd: 999 }]),
    ).toEqual({ carros: [], motos: [] });
    expect(secaoExclusivosMunicipio(indice, [], "3550308")).toBe("");
    expect(
      secaoExclusivosMunicipio(indice, [{ modelo: 0, qtd: 10 }], "3550308"),
    ).toBe("");
  });

  it("ignora quantidade ≤ 0 e modelos inexistentes", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosMunicipio(indice, [
      { modelo: 1, qtd: 0 },
      { modelo: 999, qtd: 5 },
      { modelo: 5, qtd: 1 },
    ]);
    expect(ranking.carros.map((i) => i.modeloSlug)).toEqual(["chiron"]);
  });
});

describe("compararExclusivosMunicipio / ordenar", () => {
  it("desempata por só-nesta-cidade e quantidade local", () => {
    const a = item({
      marcaNome: "A",
      modeloNome: "Um",
      qtdCidade: 2,
      totalBrasil: 5,
      tipo: "carros",
      soNestaCidade: false,
    });
    const b = item({
      marcaNome: "B",
      modeloNome: "Dois",
      qtdCidade: 5,
      totalBrasil: 5,
      tipo: "carros",
      soNestaCidade: true,
    });
    expect(compararExclusivosMunicipio(b, a)).toBeLessThan(0);
    const ord = ordenarExclusivosMunicipio([a, b]);
    expect(ord[0]!.modeloNome).toBe("Dois");
  });
});

describe("htmlExclusivosMunicipio", () => {
  it("emite abas Carros exclusivos (N) | Motos exclusivas (Y) sem misturar painéis", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosMunicipio(indice, [
      { modelo: 5, qtd: 1 },
      { modelo: 7, qtd: 1 },
    ]);
    const html = htmlExclusivosMunicipio(ranking, "3550308", "São Paulo");
    expect(html).toContain("Exclusivos da cidade");
    expect(html).toContain(CRITERIO_RANKING_EXCLUSIVOS_MUNICIPIO);
    expect(html).toContain(`id="${ID_EXCLUSIVOS_CIDADE}"`);
    expect(html).toContain('role="tablist"');
    expect(html).toContain("Carros exclusivos (1)");
    expect(html).toContain("Motos exclusivas (1)");
    expect(html).not.toMatch(/>Carros \(\d+\)/);
    expect(html).not.toMatch(/>Motos \(\d+\)/);
    expect(html).toContain('data-mun-exc-painel="carros"');
    expect(html).toContain('data-mun-exc-painel="motos"');
    expect(html).toContain("Chiron");
    expect(html).toContain("Monster");
    expect(html).toContain('href="#/modelo/bugatti/chiron"');
    expect(html).toContain('href="#/marca/bugatti"');
    expect(html).toContain('data-mun-exc-ibge="3550308"');
    expect(html).toContain('data-mun-exc-nome="São Paulo"');
    // Aba inicial = carros: atalho único sem cat=motos.
    expect(html).toContain(
      `href="${hashExclusivosMunicipio("3550308", "carros")}"`,
    );
    expect(html).toContain(
      rotuloAtalhoCatalogoExclusivosMunicipio("carros", "São Paulo"),
    );
    expect(html).not.toContain("cat=motos-exclusivas");
    expect(html).toContain("data-mun-exc-catalogo");
  });

  it("com um só tipo: rótulo claro sem aba vazia", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosMunicipio(indice, [{ modelo: 5, qtd: 1 }]);
    const html = htmlExclusivosMunicipio(ranking, "4106902", "Curitiba");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`id="${ID_EXCLUSIVOS_CIDADE}"`);
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('data-mun-exc-painel="motos"');
    expect(html).toContain("Só nesta cidade");
    expect(html).toContain(
      `href="${hashExclusivosMunicipio("4106902", "carros")}"`,
    );
    expect(html).toContain(
      rotuloAtalhoCatalogoExclusivosMunicipio("carros", "Curitiba"),
    );
  });

  it("divulgação progressiva com Ver todos (N) acima do top", () => {
    const muitos: ItemExclusivoMunicipio[] = Array.from(
      { length: TOP_EXCLUSIVOS_MUNICIPIO + 3 },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdCidade: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaCidade: false,
        }),
    );
    const html = htmlExclusivosMunicipio(
      { carros: ordenarExclusivosMunicipio(muitos), motos: [] },
      "3550308",
    );
    expect(html).toContain(`Ver todos (${TOP_EXCLUSIVOS_MUNICIPIO + 3})`);
    expect(html).toContain('class="mun-exc-mais"');
    expect(html).toContain("data-mun-exc-busca");
    expect(html).toContain(PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO);
  });

  it("cidade pequena (≤ top) não mostra campo de busca", () => {
    const poucos: ItemExclusivoMunicipio[] = Array.from(
      { length: TOP_EXCLUSIVOS_MUNICIPIO },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdCidade: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaCidade: false,
        }),
    );
    const html = htmlExclusivosMunicipio(
      { carros: ordenarExclusivosMunicipio(poucos), motos: [] },
      "3550308",
    );
    expect(html).not.toContain("data-mun-exc-busca");
    expect(html).not.toContain("mun-exc-filtro");
    expect(html).not.toContain("Ver todos");
  });

  it("filtro só no painel com mais de top (carros ≠ motos)", () => {
    const muitosCarros: ItemExclusivoMunicipio[] = Array.from(
      { length: TOP_EXCLUSIVOS_MUNICIPIO + 2 },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `C${i}`,
          modeloSlug: `c${i}`,
          qtdCidade: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaCidade: false,
        }),
    );
    const poucasMotos = [
      item({
        marcaNome: "Ducati",
        marcaSlug: "ducati",
        modeloNome: "Monster",
        modeloSlug: "monster",
        qtdCidade: 1,
        totalBrasil: 2,
        tipo: "motos",
        categoria: "motos-exclusivas",
        rotuloCategoria: "Motos exclusivas",
      }),
    ];
    const html = htmlExclusivosMunicipio(
      {
        carros: ordenarExclusivosMunicipio(muitosCarros),
        motos: poucasMotos,
      },
      "3550308",
    );
    expect(html).toContain('data-mun-exc-busca="carros"');
    expect(html).not.toContain('data-mun-exc-busca="motos"');
    expect(html).toContain('data-mun-exc-resultado="carros"');
    expect(html).toContain('data-mun-exc-resultado="motos"');
  });

  it("vazio devolve string vazia", () => {
    expect(htmlExclusivosMunicipio({ carros: [], motos: [] }, "1")).toBe("");
  });
});

describe("filtrarExclusivosMunicipio — marca / modelo / categoria / posição", () => {
  const base: ItemExclusivoMunicipio[] = ordenarExclusivosMunicipio([
    item({
      marcaNome: "Ferrari",
      marcaSlug: "ferrari",
      modeloNome: "Roma",
      modeloSlug: "roma",
      qtdCidade: 1,
      totalBrasil: 5,
      tipo: "carros",
      categoria: "superesportivos",
      rotuloCategoria: "Superesportivos",
    }),
    item({
      marcaNome: "Porsche",
      marcaSlug: "porsche",
      modeloNome: "911",
      modeloSlug: "911",
      qtdCidade: 2,
      totalBrasil: 3000,
      tipo: "carros",
      categoria: "esportivos-iconicos",
      rotuloCategoria: "Esportivos icônicos",
    }),
    item({
      marcaNome: "Bugatti",
      marcaSlug: "bugatti",
      modeloNome: "Chiron",
      modeloSlug: "chiron",
      qtdCidade: 1,
      totalBrasil: 1,
      tipo: "carros",
      categoria: "alto-luxo",
      rotuloCategoria: "Alto luxo",
    }),
  ]);
  const comPos = comPosicaoExclusivosMunicipio(base);

  it("mostrarFiltroExclusivosMunicipio: só acima do top", () => {
    expect(mostrarFiltroExclusivosMunicipio(TOP_EXCLUSIVOS_MUNICIPIO)).toBe(
      false,
    );
    expect(mostrarFiltroExclusivosMunicipio(TOP_EXCLUSIVOS_MUNICIPIO + 1)).toBe(
      true,
    );
    expect(mostrarFiltroExclusivosMunicipio(0)).toBe(false);
  });

  it("filtra por marca, modelo e categoria (NFD / case-insensitive)", () => {
    expect(
      filtrarExclusivosMunicipio(comPos, "ferrari").map((i) => i.modeloSlug),
    ).toEqual(["roma"]);
    expect(
      filtrarExclusivosMunicipio(comPos, "911").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosMunicipio(comPos, "PORSCHE").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosMunicipio(comPos, "alto luxo").map((i) => i.modeloSlug),
    ).toEqual(["chiron"]);
    expect(
      filtrarExclusivosMunicipio(comPos, "iconicos").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosMunicipio(comPos, "Superesportivos").map(
        (i) => i.modeloSlug,
      ),
    ).toEqual(["roma"]);
  });

  it("preserva a posição real (#rank) ao filtrar — não renumera", () => {
    const porsche = filtrarExclusivosMunicipio(comPos, "porsche");
    expect(porsche).toHaveLength(1);
    expect(porsche[0]!.posicao).toBe(3); // #3 no ranking da cidade
    expect(comPos.map((i) => i.posicao)).toEqual([1, 2, 3]);
  });

  it("consulta vazia devolve cópia rasa; sem matches = []", () => {
    const todas = filtrarExclusivosMunicipio(comPos, "  ");
    expect(todas).toEqual(comPos);
    expect(todas).not.toBe(comPos);
    expect(filtrarExclusivosMunicipio(comPos, "xyzzy")).toEqual([]);
  });

  it("carros e motos permanecem estritamente separados", () => {
    const carros = comPos;
    const motos = comPosicaoExclusivosMunicipio([
      item({
        marcaNome: "Ducati",
        marcaSlug: "ducati",
        modeloNome: "Panigale V4",
        modeloSlug: "panigale",
        qtdCidade: 1,
        totalBrasil: 80,
        tipo: "motos",
        categoria: "motos-exclusivas",
        rotuloCategoria: "Motos exclusivas",
      }),
    ]);
    expect(filtrarExclusivosMunicipio(carros, "ducati")).toEqual([]);
    expect(filtrarExclusivosMunicipio(motos, "ferrari")).toEqual([]);
    expect(
      filtrarExclusivosMunicipio(motos, "panigale").map((i) => i.modeloSlug),
    ).toEqual(["panigale"]);
  });

  it("htmlResultado: filtro ativo esconde Ver todos e mostra todos os casados", () => {
    const muitos = ordenarExclusivosMunicipio(
      Array.from({ length: TOP_EXCLUSIVOS_MUNICIPIO + 4 }, (_, i) =>
        item({
          marcaNome: i % 2 === 0 ? "Ferrari" : "Porsche",
          marcaSlug: i % 2 === 0 ? "ferrari" : "porsche",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdCidade: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaCidade: false,
        }),
      ),
    );
    const semFiltro = htmlResultadoFiltroExclusivosMunicipio(
      muitos,
      "",
      "carros",
    );
    expect(semFiltro).toContain("Ver todos");
    expect(semFiltro).toContain("mun-exc-mais");

    const filtrado = htmlResultadoFiltroExclusivosMunicipio(
      muitos,
      "ferrari",
      "carros",
    );
    expect(filtrado).not.toContain("Ver todos");
    expect(filtrado).not.toContain("mun-exc-mais");
    expect(filtrado).toContain("Ferrari");
    // Posições oficiais dos Ferraris (pares no ranking ordenado por totalBrasil).
    expect(filtrado).toMatch(/mun-exc-pos[^>]*>\d+/);
  });

  it("estado vazio em pt-BR com consulta e botão limpar", () => {
    const vazio = htmlVazioFiltroExclusivosMunicipio("xyzzy", "carros");
    expect(vazio).toContain(MSG_VAZIO_FILTRO_EXCLUSIVOS_MUNICIPIO);
    expect(vazio).toContain("&quot;xyzzy&quot;");
    expect(vazio).toContain("Limpar busca");
    expect(vazio).toContain('data-mun-exc-vazio-limpar="carros"');
    expect(vazio).toContain('role="status"');

    const resultado = htmlResultadoFiltroExclusivosMunicipio(
      base,
      "xyzzy",
      "carros",
    );
    expect(resultado).toContain(MSG_VAZIO_FILTRO_EXCLUSIVOS_MUNICIPIO);
  });

  it("campo de filtro: limpar oculto sem valor; × customizado", () => {
    const vazio = htmlCampoFiltroExclusivosMunicipio("carros");
    expect(vazio).toContain('type="search"');
    expect(vazio).toContain('data-mun-exc-limpar="carros"');
    expect(vazio).toMatch(/data-mun-exc-limpar="carros"[^>]* hidden/);
    expect(vazio).toContain("×");

    const preenchido = htmlCampoFiltroExclusivosMunicipio("motos", "ducati");
    expect(preenchido).not.toMatch(/data-mun-exc-limpar="motos"[^>]* hidden/);
    expect(preenchido).toContain('value="ducati"');
  });

  it("placeholder conciso (cabe em 390px) e aria-label separa carros ≠ motos", () => {
    // Regressão Playwright v30: placeholder longo cortava no mobile (~282px).
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO).toBe(
      "Filtrar marca ou modelo…",
    );
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO).not.toMatch(/Ferrari|911/);
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO.length).toBeLessThanOrEqual(
      28,
    );

    const carros = htmlCampoFiltroExclusivosMunicipio("carros");
    expect(carros).toContain(
      `placeholder="${PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO}"`,
    );
    expect(carros).toContain('aria-label="Filtrar carros exclusivos"');
    expect(carros).not.toContain("motos exclusivas");

    const motos = htmlCampoFiltroExclusivosMunicipio("motos");
    expect(motos).toContain(
      `placeholder="${PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO}"`,
    );
    expect(motos).toContain('aria-label="Filtrar motos exclusivas"');
    expect(motos).not.toContain("carros exclusivos");
  });
});

describe("contexto estadual — participação carros ≠ motos", () => {
  it("soma unidades sem misturar tipos e ignora NaN/≤0", () => {
    const carros = [
      item({
        marcaNome: "Ferrari",
        modeloNome: "Roma",
        qtdCidade: 3,
        totalBrasil: 5,
        tipo: "carros",
      }),
      item({
        marcaNome: "Bugatti",
        modeloNome: "Chiron",
        qtdCidade: 1,
        totalBrasil: 1,
        tipo: "carros",
      }),
    ];
    const motos = [
      item({
        marcaNome: "Ducati",
        modeloNome: "Monster",
        qtdCidade: 2,
        totalBrasil: 2,
        tipo: "motos",
        categoria: "motos-exclusivas",
        rotuloCategoria: "Motos exclusivas",
      }),
    ];
    expect(somarUnidadesExclusivosMunicipio(carros)).toBe(4);
    expect(somarUnidadesExclusivosMunicipio(motos)).toBe(2);
    expect(
      somarUnidadesExclusivosMunicipio([
        item({
          marcaNome: "X",
          modeloNome: "Y",
          qtdCidade: 0,
          totalBrasil: 1,
          tipo: "carros",
        }),
        item({
          marcaNome: "X",
          modeloNome: "Z",
          qtdCidade: Number.NaN,
          totalBrasil: 1,
          tipo: "carros",
        }),
      ]),
    ).toBe(0);
  });

  it("participação 0–100 sem NaN/undefined; null sem total estadual", () => {
    expect(participacaoExclusivosNoEstado(25, 100)).toBe(25);
    expect(participacaoExclusivosNoEstado(1, 3)).toBeCloseTo(100 / 3, 10);
    expect(participacaoExclusivosNoEstado(0, 100)).toBe(0);
    expect(participacaoExclusivosNoEstado(10, 0)).toBeNull();
    expect(participacaoExclusivosNoEstado(Number.NaN, 100)).toBeNull();
    expect(participacaoExclusivosNoEstado(10, Number.NaN)).toBeNull();
    expect(participacaoExclusivosNoEstado(10, Number.POSITIVE_INFINITY)).toBe(
      null,
    );
  });

  it("preposição da UF: de SP / do PR / da BA (27 UFs)", () => {
    expect(preposicaoUfExclusivosMunicipio("SP")).toBe("de");
    expect(preposicaoUfExclusivosMunicipio("sp")).toBe("de");
    expect(preposicaoUfExclusivosMunicipio("PR")).toBe("do");
    expect(preposicaoUfExclusivosMunicipio("BA")).toBe("da");
    expect(preposicaoUfExclusivosMunicipio("PB")).toBe("da");
    expect(preposicaoUfExclusivosMunicipio("RJ")).toBe("do");
    expect(preposicaoUfExclusivosMunicipio("MG")).toBe("de");
  });

  it("texto/HTML: preposição da UF em carros e motos (SP/PR/BA) sem misturar", () => {
    const pct = participacaoExclusivosNoEstado(12, 100)!;
    const pctTxt = formatarPercentual(pct);

    for (const tipo of ["carros", "motos"] as const) {
      const art = tipo === "motos" ? "das" : "dos";
      const cat = tipo === "motos" ? "motos exclusivas" : "carros exclusivos";
      for (const [uf, prep] of [
        ["SP", "de"],
        ["PR", "do"],
        ["BA", "da"],
      ] as const) {
        const txt = textoContextoEstadualExclusivosMunicipio(tipo, uf, pct);
        expect(txt).toBe(`Representa ${pctTxt} ${art} ${cat} ${prep} ${uf}`);
        if (tipo === "carros") {
          expect(txt).not.toContain("motos");
        } else {
          expect(txt).not.toContain("carros");
        }
        expect(txt).not.toMatch(/NaN|undefined/);

        const html = htmlContextoEstadualExclusivosMunicipio(tipo, uf, pct);
        expect(html).toContain(`${cat} ${prep} ${uf}`);
        expect(html).toContain("data-mun-exc-contexto");
        if (tipo === "carros") {
          expect(html).toContain(`href="#/exclusivos?uf=${uf.toLowerCase()}"`);
          expect(html).not.toContain("motos-exclusivas");
          expect(html).not.toContain("motos exclusivas");
        } else {
          expect(html).toContain(
            `href="#/exclusivos?cat=motos-exclusivas&amp;uf=${uf.toLowerCase()}"`,
          );
          expect(html).not.toContain("carros exclusivos");
        }
        expect(html).not.toMatch(/NaN|undefined/);
      }
    }

    // Regressão Playwright v18: Motos em SP era "do SP" (errado).
    expect(
      textoContextoEstadualExclusivosMunicipio("motos", "SP", pct),
    ).toContain("motos exclusivas de SP");
    expect(
      textoContextoEstadualExclusivosMunicipio("motos", "SP", pct),
    ).not.toContain("do SP");
  });

  it("texto e HTML: carros vs motos estritamente separados + formatação limpa", () => {
    const pct = participacaoExclusivosNoEstado(12, 100)!;
    const txtCarros = textoContextoEstadualExclusivosMunicipio(
      "carros",
      "SP",
      pct,
    );
    const txtMotos = textoContextoEstadualExclusivosMunicipio(
      "motos",
      "PR",
      pct,
    );
    expect(txtCarros).toBe(
      `Representa ${formatarPercentual(pct)} dos carros exclusivos de SP`,
    );
    expect(txtMotos).toBe(
      `Representa ${formatarPercentual(pct)} das motos exclusivas do PR`,
    );
    expect(txtCarros).not.toContain("motos");
    expect(txtMotos).not.toContain("carros");
    expect(txtCarros).not.toMatch(/NaN|undefined/);
    expect(txtMotos).not.toMatch(/NaN|undefined/);

    expect(textoContextoEstadualExclusivosMunicipio("carros", "", pct)).toBe(
      "",
    );
    expect(textoContextoEstadualExclusivosMunicipio("carros", "SP", null)).toBe(
      "",
    );
    expect(
      textoContextoEstadualExclusivosMunicipio("carros", "SP", Number.NaN),
    ).toBe("");

    const htmlCarros = htmlContextoEstadualExclusivosMunicipio(
      "carros",
      "SP",
      pct,
    );
    const htmlMotos = htmlContextoEstadualExclusivosMunicipio(
      "motos",
      "PR",
      pct,
    );
    expect(htmlCarros).toContain("data-mun-exc-contexto");
    expect(htmlCarros).toContain('href="#/exclusivos?uf=sp"');
    expect(htmlCarros).toContain("carros exclusivos de SP");
    expect(htmlCarros).not.toContain("motos-exclusivas");
    expect(htmlCarros).not.toContain("motos exclusivas");

    expect(htmlMotos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=pr"',
    );
    expect(htmlMotos).toContain("motos exclusivas do PR");
    expect(htmlMotos).not.toContain("carros exclusivos");
    expect(htmlMotos).not.toMatch(/NaN|undefined/);

    expect(htmlContextoEstadualExclusivosMunicipio("carros", "SP", null)).toBe(
      "",
    );
  });

  it("hashExclusivosUfMunicipio separa carros e motos", () => {
    expect(hashExclusivosUfMunicipio("SP", "carros")).toBe(
      "#/exclusivos?uf=sp",
    );
    expect(hashExclusivosUfMunicipio("sp", "motos")).toBe(
      "#/exclusivos?cat=motos-exclusivas&uf=sp",
    );
    expect(hashExclusivosUfMunicipio("PR", "carros")).not.toContain(
      "motos-exclusivas",
    );
  });

  it("htmlExclusivosMunicipio inclui contexto da aba ativa e data-attrs", () => {
    const ranking = {
      carros: [
        item({
          marcaNome: "Bugatti",
          modeloNome: "Chiron",
          qtdCidade: 10,
          totalBrasil: 1,
          tipo: "carros",
        }),
      ],
      motos: [
        item({
          marcaNome: "Ducati",
          modeloNome: "Monster",
          qtdCidade: 5,
          totalBrasil: 2,
          tipo: "motos",
          categoria: "motos-exclusivas",
          rotuloCategoria: "Motos exclusivas",
        }),
      ],
    };
    const html = htmlExclusivosMunicipio(ranking, "3550308", "São Paulo", {
      uf: "SP",
      unidadesEstado: { carros: 100, motos: 50 },
    });
    expect(html).toContain('data-mun-exc-uf="SP"');
    expect(html).toContain("data-mun-exc-pct-carros=");
    expect(html).toContain("data-mun-exc-pct-motos=");
    expect(html).toContain("data-mun-exc-contexto");
    // Aba inicial = carros: contexto de carros + link UF carros.
    expect(html).toContain("Representa");
    expect(html).toContain("carros exclusivos de SP");
    expect(html).toContain('href="#/exclusivos?uf=sp"');
    expect(html).not.toContain("das motos exclusivas de SP");
    // Atalho da cidade permanece (categoria da aba ativa).
    expect(html).toContain('href="#/exclusivos?cidade=3550308"');
    expect(html).toContain("data-mun-exc-catalogo");
    expect(html).not.toMatch(/NaN|undefined/);

    const soMotos = htmlExclusivosMunicipio(
      { carros: [], motos: ranking.motos },
      "4106902",
      "Curitiba",
      { uf: "PR", unidadesEstado: { carros: 0, motos: 20 } },
    );
    expect(soMotos).toContain("motos exclusivas do PR");
    expect(soMotos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=pr"',
    );
    expect(soMotos).not.toContain("carros exclusivos");
    expect(soMotos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;cidade=4106902"',
    );
  });

  it("sem UF ou sem total estadual: omite contexto (sem inventar)", () => {
    const ranking = {
      carros: [
        item({
          marcaNome: "Bugatti",
          modeloNome: "Chiron",
          qtdCidade: 1,
          totalBrasil: 1,
          tipo: "carros",
        }),
      ],
      motos: [] as ItemExclusivoMunicipio[],
    };
    expect(
      htmlExclusivosMunicipio(ranking, "3550308", "São Paulo"),
    ).not.toContain("data-mun-exc-contexto");
    expect(
      htmlExclusivosMunicipio(ranking, "3550308", "São Paulo", {
        uf: "SP",
        unidadesEstado: { carros: 0, motos: 0 },
      }),
    ).not.toContain("data-mun-exc-contexto");
  });
});

describe("posição no ranking de municípios (carros ≠ motos)", () => {
  const rankingCarros = [
    { codigo: "3550308", uf: "SP", unidades: 100 }, // 1º BR · 1º SP
    { codigo: "3304557", uf: "RJ", unidades: 80 }, // 2º BR · 1º RJ
    { codigo: "4106902", uf: "PR", unidades: 50 }, // 3º BR · 1º PR
    { codigo: "3518800", uf: "SP", unidades: 40 }, // 4º BR · 2º SP
    { codigo: "2927408", uf: "BA", unidades: 10 }, // 5º BR · 1º BA
  ];
  const rankingMotos = [
    { codigo: "3304557", uf: "RJ", unidades: 60 }, // 1º BR · 1º RJ
    { codigo: "3550308", uf: "SP", unidades: 30 }, // 2º BR · 1º SP
    { codigo: "3518800", uf: "SP", unidades: 5 }, // 3º BR · 2º SP
  ];

  it("posicaoCidadeEmRankingExclusivos: 1-based ou null fora da lista", () => {
    expect(posicaoCidadeEmRankingExclusivos(rankingCarros, "3550308")).toBe(1);
    expect(posicaoCidadeEmRankingExclusivos(rankingCarros, "3518800")).toBe(4);
    expect(
      posicaoCidadeEmRankingExclusivos(rankingCarros, "9999999"),
    ).toBeNull();
    expect(posicaoCidadeEmRankingExclusivos(rankingCarros, "")).toBeNull();
    expect(posicaoCidadeEmRankingExclusivos(rankingCarros, "  ")).toBeNull();
  });

  it("calcula Brasil + UF; carros e motos nunca se misturam", () => {
    const spCarros = calcularPosicaoRankingExclusivosMunicipio(
      rankingCarros,
      "3550308",
      "SP",
      100,
    );
    expect(spCarros).toEqual({ brasil: 1, uf: 1 });

    const spMotos = calcularPosicaoRankingExclusivosMunicipio(
      rankingMotos,
      "3550308",
      "SP",
      30,
    );
    expect(spMotos).toEqual({ brasil: 2, uf: 1 });
    // Mesma cidade, abas distintas → posições distintas.
    expect(spCarros).not.toEqual(spMotos);

    const guaruCarros = calcularPosicaoRankingExclusivosMunicipio(
      rankingCarros,
      "3518800",
      "SP",
      40,
    );
    expect(guaruCarros).toEqual({ brasil: 4, uf: 2 });

    const guaruMotos = calcularPosicaoRankingExclusivosMunicipio(
      rankingMotos,
      "3518800",
      "SP",
      5,
    );
    expect(guaruMotos).toEqual({ brasil: 3, uf: 2 });
  });

  it("0 exclusivos ou cidade fora do ranking: null (sem inventar)", () => {
    expect(
      calcularPosicaoRankingExclusivosMunicipio(
        rankingCarros,
        "3550308",
        "SP",
        0,
      ),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosMunicipio(
        rankingCarros,
        "3550308",
        "SP",
        Number.NaN,
      ),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosMunicipio(
        rankingCarros,
        "9999999",
        "SP",
        12,
      ),
    ).toBeNull();
    // Motos: SP existe em carros, mas aqui o ranking é só motos — cidade
    // ausente no ranking de motos não herda posição de carros.
    expect(
      calcularPosicaoRankingExclusivosMunicipio(
        rankingMotos,
        "4106902",
        "PR",
        50,
      ),
    ).toBeNull();
  });

  it("texto: preposição pt-BR correta (de SP / do RJ / da BA)", () => {
    expect(
      textoPosicaoRankingExclusivosMunicipio({ brasil: 1, uf: 1 }, "SP"),
    ).toBe("1º no Brasil · 1º de SP");
    expect(
      textoPosicaoRankingExclusivosMunicipio({ brasil: 2, uf: 1 }, "RJ"),
    ).toBe("2º no Brasil · 1º do RJ");
    expect(
      textoPosicaoRankingExclusivosMunicipio({ brasil: 5, uf: 1 }, "BA"),
    ).toBe("5º no Brasil · 1º da BA");
    expect(
      textoPosicaoRankingExclusivosMunicipio({ brasil: null, uf: 3 }, "SP"),
    ).toBe("3º de SP");
    expect(
      textoPosicaoRankingExclusivosMunicipio({ brasil: 2, uf: null }, "PR"),
    ).toBe("2º no Brasil");
    expect(
      textoPosicaoRankingExclusivosMunicipio({ brasil: null, uf: null }, "SP"),
    ).toBe("");
    expect(textoPosicaoRankingExclusivosMunicipio(null, "SP")).toBe("");
  });

  it("HTML do contexto inclui ranking na aba certa sem misturar", () => {
    const pct = participacaoExclusivosNoEstado(100, 200)!;
    const htmlCarros = htmlContextoEstadualExclusivosMunicipio(
      "carros",
      "SP",
      pct,
      { brasil: 1, uf: 1 },
    );
    expect(htmlCarros).toContain("data-mun-exc-contexto");
    expect(htmlCarros).toContain("data-mun-exc-rank");
    expect(htmlCarros).toContain("carros exclusivos de SP");
    expect(htmlCarros).toContain("1º no Brasil · 1º de SP");
    expect(htmlCarros).not.toContain("motos");

    const htmlMotos = htmlContextoEstadualExclusivosMunicipio(
      "motos",
      "RJ",
      pct,
      { brasil: 1, uf: 1 },
    );
    expect(htmlMotos).toContain("motos exclusivas do RJ");
    expect(htmlMotos).toContain("1º no Brasil · 1º do RJ");
    expect(htmlMotos).not.toContain("carros");

    // Só posição (sem %): ainda exibe a pílula.
    const soRank = htmlContextoEstadualExclusivosMunicipio(
      "carros",
      "BA",
      null,
      { brasil: 5, uf: 1 },
    );
    expect(soRank).toContain("5º no Brasil · 1º da BA");
    expect(soRank).not.toContain("Representa");
    expect(soRank).toContain("data-mun-exc-rank");
  });

  it("htmlExclusivosMunicipio grava data-attrs de posição por aba", () => {
    const ranking = {
      carros: [
        item({
          marcaNome: "Bugatti",
          modeloNome: "Chiron",
          qtdCidade: 10,
          totalBrasil: 1,
          tipo: "carros",
        }),
      ],
      motos: [
        item({
          marcaNome: "Ducati",
          modeloNome: "Monster",
          qtdCidade: 5,
          totalBrasil: 2,
          tipo: "motos",
          categoria: "motos-exclusivas",
          rotuloCategoria: "Motos exclusivas",
        }),
      ],
    };
    const html = htmlExclusivosMunicipio(ranking, "3550308", "São Paulo", {
      uf: "SP",
      unidadesEstado: { carros: 100, motos: 50 },
      posicoesRanking: {
        carros: { brasil: 1, uf: 1 },
        motos: { brasil: 2, uf: 1 },
      },
    });
    expect(html).toContain('data-mun-exc-pos-br-carros="1"');
    expect(html).toContain('data-mun-exc-pos-uf-carros="1"');
    expect(html).toContain('data-mun-exc-pos-br-motos="2"');
    expect(html).toContain('data-mun-exc-pos-uf-motos="1"');
    // Aba inicial = carros: ranking de carros na linha.
    expect(html).toContain("1º no Brasil · 1º de SP");
    expect(html).toContain("data-mun-exc-rank");
  });

  it("aplicarPosicoesRankingExclusivosMunicipio atualiza contexto da aba", () => {
    let contextoHtml = htmlContextoEstadualExclusivosMunicipio(
      "carros",
      "SP",
      10,
    );
    const contextoEl = {
      get outerHTML() {
        return contextoHtml;
      },
      set outerHTML(v: string) {
        contextoHtml = v;
      },
      remove() {
        contextoHtml = "";
      },
    };
    const dataset: Record<string, string> = {
      munExcUf: "SP",
      munExcPctCarros: "10",
      munExcPctMotos: "20",
    };
    const secao = {
      dataset,
      querySelector(sel: string) {
        if (sel === "[data-mun-exc-contexto]")
          return contextoHtml ? contextoEl : null;
        if (sel === ".mun-exc-aba-ativa[data-mun-exc-aba]")
          return { dataset: { munExcAba: "carros" } };
        if (sel === ".mun-exc-paineis") return null;
        if (sel === ".mun-exc-abas" || sel === ".mun-exc-unico") return null;
        if (sel === "[data-mun-exc-painel]") return null;
        return null;
      },
    };
    const raiz = {
      querySelector(sel: string) {
        return sel === "[data-mun-exc]" ? secao : null;
      },
    };

    aplicarPosicoesRankingExclusivosMunicipio(raiz as unknown as HTMLElement, {
      carros: { brasil: 1, uf: 1 },
      motos: { brasil: 3, uf: 2 },
    });
    expect(dataset.munExcPosBrCarros).toBe("1");
    expect(dataset.munExcPosUfCarros).toBe("1");
    expect(dataset.munExcPosBrMotos).toBe("3");
    expect(dataset.munExcPosUfMotos).toBe("2");
    expect(contextoHtml).toContain("1º no Brasil · 1º de SP");
    expect(contextoHtml).toContain("carros exclusivos de SP");
    expect(contextoHtml).not.toContain("motos");
  });
});

describe("hashExclusivosMunicipio / atalho catálogo", () => {
  it("mantém carros e motos em hashes separados", () => {
    const carros = hashExclusivosMunicipio("3550308", "carros");
    const motos = hashExclusivosMunicipio("3550308", "motos");
    expect(carros).toBe("#/exclusivos?cidade=3550308");
    expect(motos).toBe("#/exclusivos?cat=motos-exclusivas&cidade=3550308");
  });

  it("rótulos pt-BR com e sem nome da cidade", () => {
    expect(rotuloAtalhoCatalogoExclusivosMunicipio("carros", "São Paulo")).toBe(
      "Ver carros exclusivos de São Paulo no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosMunicipio("motos", "São Paulo")).toBe(
      "Ver motos exclusivas de São Paulo no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosMunicipio("carros")).toBe(
      "Ver carros exclusivos no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosMunicipio("motos", "  ")).toBe(
      "Ver motos exclusivas no catálogo",
    );
  });

  it("htmlAtalho: href e rótulo exatos por tipo", () => {
    const carros = htmlAtalhoCatalogoExclusivosMunicipio(
      "3550308",
      "carros",
      "São Paulo",
    );
    expect(carros).toContain("data-mun-exc-catalogo");
    expect(carros).toContain('href="#/exclusivos?cidade=3550308"');
    expect(carros).toContain("Ver carros exclusivos de São Paulo no catálogo");
    expect(carros).not.toContain("motos-exclusivas");

    const motos = htmlAtalhoCatalogoExclusivosMunicipio(
      "3550308",
      "motos",
      "São Paulo",
    );
    expect(motos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;cidade=3550308"',
    );
    expect(motos).toContain("Ver motos exclusivas de São Paulo no catálogo");
  });

  it("ao montar com ambos: atalho inicial = carros; só-motos = motos", () => {
    const ambos = htmlExclusivosMunicipio(
      {
        carros: [
          item({
            marcaNome: "Bugatti",
            modeloNome: "Chiron",
            qtdCidade: 1,
            totalBrasil: 1,
            tipo: "carros",
          }),
        ],
        motos: [
          item({
            marcaNome: "Ducati",
            modeloNome: "Monster",
            qtdCidade: 1,
            totalBrasil: 2,
            tipo: "motos",
            categoria: "motos-exclusivas",
            rotuloCategoria: "Motos exclusivas",
          }),
        ],
      },
      "3550308",
      "São Paulo",
    );
    expect(ambos).toContain('href="#/exclusivos?cidade=3550308"');
    expect(ambos).toContain("Ver carros exclusivos de São Paulo no catálogo");
    expect(ambos).not.toContain("cat=motos-exclusivas");
    expect(ambos).not.toContain("Ver motos exclusivas");

    const soMotos = htmlExclusivosMunicipio(
      {
        carros: [],
        motos: [
          item({
            marcaNome: "Ducati",
            modeloNome: "Monster",
            qtdCidade: 1,
            totalBrasil: 2,
            tipo: "motos",
            categoria: "motos-exclusivas",
            rotuloCategoria: "Motos exclusivas",
          }),
        ],
      },
      "3550308",
      "São Paulo",
    );
    expect(soMotos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;cidade=3550308"',
    );
    expect(soMotos).toContain("Ver motos exclusivas de São Paulo no catálogo");
    expect(soMotos).not.toContain("Ver carros exclusivos");
  });

  it("trocar abas atualiza href e rótulo do atalho (sem misturar)", () => {
    const ibge = "3550308";
    const nome = "São Paulo";
    const hrefCarros = hashExclusivosMunicipio(ibge, "carros");
    const hrefMotos = hashExclusivosMunicipio(ibge, "motos");
    const rotuloCarros = rotuloAtalhoCatalogoExclusivosMunicipio(
      "carros",
      nome,
    );
    const rotuloMotos = rotuloAtalhoCatalogoExclusivosMunicipio("motos", nome);

    const link = {
      href: hrefCarros,
      textContent: rotuloCarros,
      setAttribute(nomeAttr: string, valor: string) {
        if (nomeAttr === "href") this.href = valor;
      },
      getAttribute(nomeAttr: string) {
        return nomeAttr === "href" ? this.href : null;
      },
    };

    const abaCarros = {
      dataset: { munExcAba: "carros" },
      attrs: { "aria-selected": "true" } as Record<string, string>,
      classes: new Set(["mun-exc-aba", "mun-exc-aba-ativa"]),
      setAttribute(n: string, v: string) {
        this.attrs[n] = v;
      },
      classList: {
        toggle: (c: string, on?: boolean) => {
          if (on) abaCarros.classes.add(c);
          else abaCarros.classes.delete(c);
        },
      },
      listeners: {} as Record<string, EventListener>,
      addEventListener(tipo: string, fn: EventListener) {
        this.listeners[tipo] = fn;
      },
      focus() {
        /* no-op */
      },
    };
    const abaMotos = {
      dataset: { munExcAba: "motos" },
      attrs: { "aria-selected": "false" } as Record<string, string>,
      classes: new Set(["mun-exc-aba"]),
      setAttribute(n: string, v: string) {
        this.attrs[n] = v;
      },
      classList: {
        toggle: (c: string, on?: boolean) => {
          if (on) abaMotos.classes.add(c);
          else abaMotos.classes.delete(c);
        },
      },
      listeners: {} as Record<string, EventListener>,
      addEventListener(tipo: string, fn: EventListener) {
        this.listeners[tipo] = fn;
      },
      focus() {
        /* no-op */
      },
    };

    const painelCarros = {
      dataset: { munExcPainel: "carros" },
      hidden: null as string | null,
      setAttribute(n: string, v: string) {
        if (n === "hidden") this.hidden = v;
      },
      removeAttribute(n: string) {
        if (n === "hidden") this.hidden = null;
      },
    };
    const painelMotos = {
      dataset: { munExcPainel: "motos" },
      hidden: "until-found" as string | null,
      setAttribute(n: string, v: string) {
        if (n === "hidden") this.hidden = v;
      },
      removeAttribute(n: string) {
        if (n === "hidden") this.hidden = null;
      },
    };

    let contextoHtml = htmlContextoEstadualExclusivosMunicipio(
      "carros",
      "SP",
      10,
    );
    const contextoEl = {
      get outerHTML() {
        return contextoHtml;
      },
      set outerHTML(v: string) {
        contextoHtml = v;
      },
      remove() {
        contextoHtml = "";
      },
    };

    const secao = {
      dataset: {
        munExcIbge: ibge,
        munExcNome: nome,
        munExcUf: "SP",
        munExcPctCarros: "10",
        munExcPctMotos: "20",
      },
      querySelector(sel: string) {
        if (sel === "[data-mun-exc-catalogo]") return link;
        if (sel === "[data-mun-exc-contexto]")
          return contextoHtml ? contextoEl : null;
        if (sel === '[data-mun-exc-painel="carros"]') return painelCarros;
        if (sel === '[data-mun-exc-painel="motos"]') return painelMotos;
        if (sel === ".mun-exc-paineis") return null;
        return null;
      },
      querySelectorAll(sel: string) {
        if (sel === "[data-mun-exc-aba]") return [abaCarros, abaMotos];
        if (sel === "[data-mun-exc-painel]") return [painelCarros, painelMotos];
        return [];
      },
      addEventListener() {
        /* beforematch — não exercitado aqui */
      },
    };

    const raiz = {
      querySelector(sel: string) {
        return sel === "[data-mun-exc]" ? secao : null;
      },
    };

    ligarExclusivosMunicipio(raiz as unknown as HTMLElement);

    expect(link.href).toBe(hrefCarros);
    expect(link.textContent).toBe(rotuloCarros);

    abaMotos.listeners.click?.(new Event("click"));
    expect(link.href).toBe(hrefMotos);
    expect(link.textContent).toBe(rotuloMotos);
    expect(link.href).not.toBe(hrefCarros);
    expect(abaMotos.attrs["aria-selected"]).toBe("true");
    expect(abaCarros.attrs["aria-selected"]).toBe("false");
    expect(painelMotos.hidden).toBeNull();
    expect(painelCarros.hidden).toBe("until-found");
    expect(contextoHtml).toContain("motos exclusivas de SP");
    expect(contextoHtml).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=sp"',
    );
    expect(contextoHtml).not.toContain("carros exclusivos");

    abaCarros.listeners.click?.(new Event("click"));
    expect(link.href).toBe(hrefCarros);
    expect(link.textContent).toBe(rotuloCarros);
    expect(link.href).not.toContain("motos-exclusivas");
    expect(contextoHtml).toContain("carros exclusivos de SP");
    expect(contextoHtml).toContain('href="#/exclusivos?uf=sp"');
    expect(contextoHtml).not.toContain("motos-exclusivas");
  });

  it("atualizarContextoEstadualExclusivosMunicipio troca categoria sem misturar", () => {
    let html = htmlContextoEstadualExclusivosMunicipio("carros", "SP", 12.5);
    const el = {
      get outerHTML() {
        return html;
      },
      set outerHTML(v: string) {
        html = v;
      },
      remove() {
        html = "";
      },
    };
    const secao = {
      dataset: {
        munExcUf: "SP",
        munExcPctCarros: "12.5",
        munExcPctMotos: "8",
      },
      querySelector(sel: string) {
        return sel === "[data-mun-exc-contexto]" ? el : null;
      },
    };
    atualizarContextoEstadualExclusivosMunicipio(
      secao as unknown as HTMLElement,
      "motos",
    );
    expect(html).toContain("motos exclusivas de SP");
    expect(html).toContain("cat=motos-exclusivas");
    expect(html).not.toContain("carros exclusivos");
    atualizarContextoEstadualExclusivosMunicipio(
      secao as unknown as HTMLElement,
      "carros",
    );
    expect(html).toContain("carros exclusivos de SP");
    expect(html).not.toContain("motos-exclusivas");
  });

  it("atualizarAtalhoCatalogoExclusivosMunicipio é idempotente por tipo", () => {
    const link = {
      href: "",
      textContent: "",
      setAttribute(n: string, v: string) {
        if (n === "href") this.href = v;
      },
    };
    const secao = {
      dataset: { munExcIbge: "4106902", munExcNome: "Curitiba" },
      querySelector(sel: string) {
        return sel === "[data-mun-exc-catalogo]" ? link : null;
      },
    };
    atualizarAtalhoCatalogoExclusivosMunicipio(
      secao as unknown as HTMLElement,
      "motos",
    );
    expect(link.href).toBe(hashExclusivosMunicipio("4106902", "motos"));
    expect(link.textContent).toBe(
      rotuloAtalhoCatalogoExclusivosMunicipio("motos", "Curitiba"),
    );
  });
});

describe("atalho Exclusivos na nav / bloco recolhido", () => {
  it("expõe id e rótulo estáveis para a barra de seções", () => {
    expect(ID_EXCLUSIVOS_CIDADE).toBe("exclusivos-cidade");
    expect(ROTULO_NAV_EXCLUSIVOS_MUNICIPIO).toBe("Exclusivos");
  });

  it("abrirBlocoPaiExclusivosMunicipio abre details.mun-bloco fechado", () => {
    const details = { open: false } as HTMLDetailsElement;
    const alvo = {
      id: ID_EXCLUSIVOS_CIDADE,
      closest: (sel: string) => (sel === "details.mun-bloco" ? details : null),
    } as unknown as Element;

    expect(abrirBlocoPaiExclusivosMunicipio(alvo)).toBe(true);
    expect(details.open).toBe(true);

    // Já aberto: permanece aberto e ainda reporta sucesso.
    expect(abrirBlocoPaiExclusivosMunicipio(alvo)).toBe(true);
    expect(details.open).toBe(true);
  });

  it("abrirBlocoPaiExclusivosMunicipio devolve false sem ancestral recolhível", () => {
    const alvo = {
      id: ID_EXCLUSIVOS_CIDADE,
      closest: () => null,
    } as unknown as Element;
    expect(abrirBlocoPaiExclusivosMunicipio(alvo)).toBe(false);
  });

  it("integração mínima: nav do município aponta para exclusivos-cidade", () => {
    const mun = ler("municipio.ts");
    expect(mun).toContain(`id: "${ID_EXCLUSIVOS_CIDADE}"`);
    expect(mun).toContain(`rotulo: "${ROTULO_NAV_EXCLUSIVOS_MUNICIPIO}"`);
    expect(mun).toContain("exclusivos-cidade");
    // Rolagem aceita o id (abre o <details> pai via closest).
    expect(mun).toMatch(/exclusivos-cidade/);
    expect(mun).toContain("details.mun-bloco");
  });
});

describe("CSS dedicado municipio-exclusivos", () => {
  it("módulo importa CSS próprio e não edita style.css", () => {
    const ts = ler("municipio-exclusivos.ts");
    const css = ler("municipio-exclusivos.css");
    const style = ler("style.css");
    expect(ts).toContain('import "./municipio-exclusivos.css"');
    expect(ts).not.toContain('import "./style.css"');
    expect(css).toContain(".mun-exc");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
    expect(css).toContain("360px");
    expect(css).toContain("Carros exclusivos");
    expect(style).not.toContain(".mun-exc-abas");
  });

  it("CSS do filtro: layout, cancel nativo oculto, print e foco", () => {
    const css = ler("municipio-exclusivos.css");
    expect(css).toContain(".mun-exc-filtro");
    expect(css).toContain(".mun-exc-busca");
    expect(css).toContain(".mun-exc-busca-limpar");
    expect(css).toContain("::-webkit-search-cancel-button");
    expect(css).toContain(".mun-exc-vazio");
    expect(css).toMatch(
      /@media print[\s\S]*\.mun-exc-filtro\s*\{\s*display:\s*none\s*!important/,
    );
    expect(css).toContain("min-height: 44px");
  });

  it("CSS do atalho catálogo: centralizado e oculto na impressão", () => {
    const css = ler("municipio-exclusivos.css");
    expect(css).toContain(".mun-exc-acoes");
    expect(css).toMatch(/\.mun-exc-acoes\s*\{[^}]*text-align:\s*center/s);
    expect(css).toMatch(
      /@media print[\s\S]*\.mun-exc-acoes\s*\{\s*display:\s*none\s*!important/,
    );
  });

  it("CSS do contexto estadual: limpo, 64rem, escuro, print e 360px", () => {
    const css = ler("municipio-exclusivos.css");
    expect(css).toContain(".mun-exc-contexto");
    expect(css).toContain(".mun-exc-ctx-estado");
    expect(css).toContain(".mun-exc-ctx-rank");
    expect(css).toMatch(
      /\.mun-exc-contexto\s*\{[^}]*max-width:\s*min\(100%,\s*64rem\)/s,
    );
    expect(css).toMatch(/\.mun-exc-contexto\s*\{[^}]*text-align:\s*center/s);
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toMatch(
      /@media print[\s\S]*\.mun-exc-ctx-estado\s*\{[\s\S]*pointer-events:\s*none/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*\.mun-exc-contexto/,
    );
  });

  it("integração mínima em municipio-mm", () => {
    const mm = ler("municipio-mm.ts");
    expect(mm).toContain("htmlExclusivosMunicipio");
    expect(mm).toContain("rankingExclusivosMunicipio");
    expect(mm).toContain("ligarExclusivosMunicipio");
    expect(mm).toContain("somarUnidadesExclusivosMunicipio");
    expect(mm).toContain("aplicarPosicoesRankingExclusivosMunicipio");
    expect(mm).toContain("calcularPosicaoRankingExclusivosMunicipio");
    expect(mm).toContain("rankingCidadesExclusivos");
    expect(mm).toContain('from "./municipio-exclusivos"');
    expect(mm).toContain("unidadesEstado");
    expect(mm).toContain("uf: m.uf");
    expect(mm).toMatch(
      /htmlExclusivosMunicipio\(\s*rankingExc,\s*codigo,\s*m\.nome/,
    );
  });
});
