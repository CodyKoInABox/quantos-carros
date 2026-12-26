import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  CRITERIO_RANKING_EXCLUSIVOS_ESTADO,
  ID_EXCLUSIVOS_ESTADO,
  MSG_VAZIO_FILTRO_EXCLUSIVOS_ESTADO,
  PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO,
  ROTULO_NAV_EXCLUSIVOS_ESTADO,
  TOP_EXCLUSIVOS_ESTADO,
  abrirBlocoPaiExclusivosEstado,
  agregarEstadosRankingExclusivos,
  aplicarPosicoesRankingExclusivosEstado,
  atualizarAtalhoCatalogoExclusivosEstado,
  atualizarContextoNacionalExclusivosEstado,
  calcularPosicaoRankingExclusivosEstado,
  comPosicaoExclusivosEstado,
  compararExclusivosEstado,
  filtrarExclusivosEstado,
  hashExclusivosEstadoTipo,
  htmlAtalhoCatalogoExclusivosEstado,
  htmlCampoFiltroExclusivosEstado,
  htmlContextoNacionalExclusivosEstado,
  htmlExclusivosEstado,
  htmlResultadoFiltroExclusivosEstado,
  htmlVazioFiltroExclusivosEstado,
  ligarExclusivosEstado,
  mostrarFiltroExclusivosEstado,
  ordenarExclusivosEstado,
  rankingExclusivosEstado,
  rotuloAtalhoCatalogoExclusivosEstado,
  secaoExclusivosEstado,
  somarUnidadesExclusivosEstado,
  textoPosicaoRankingExclusivosEstado,
  type ItemExclusivoEstado,
} from "./estado-exclusivos";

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
  parcial: Partial<ItemExclusivoEstado> &
    Pick<
      ItemExclusivoEstado,
      "marcaNome" | "modeloNome" | "qtdEstado" | "totalBrasil" | "tipo"
    >,
): ItemExclusivoEstado {
  return {
    marcaSlug: parcial.marcaSlug ?? parcial.marcaNome.toLowerCase(),
    marcaNome: parcial.marcaNome,
    modeloSlug: parcial.modeloSlug ?? parcial.modeloNome.toLowerCase(),
    modeloNome: parcial.modeloNome,
    qtdEstado: parcial.qtdEstado,
    totalBrasil: parcial.totalBrasil,
    categoria: parcial.categoria ?? "superesportivos",
    rotuloCategoria: parcial.rotuloCategoria ?? "Superesportivos",
    tipo: parcial.tipo,
    hrefModelo: parcial.hrefModelo ?? "#/modelo/x/y",
    hrefMarca: parcial.hrefMarca ?? "#/marca/x",
    soNesteEstado:
      parcial.soNesteEstado ?? parcial.qtdEstado >= parcial.totalBrasil,
    nivelRaridade: parcial.nivelRaridade ?? null,
  };
}

describe("rankingExclusivosEstado", () => {
  it("separa carros e motos e nunca mistura totais/listas", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosEstado(indice, [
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
    const ranking = rankingExclusivosEstado(indice, [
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
    const ranking = rankingExclusivosEstado(indice, [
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
    expect(ranking.carros[0]!.soNesteEstado).toBe(true);
    expect(ranking.carros[0]!.nivelRaridade).toBe("unico");
  });

  it("estado vazio quando não há exclusivos (ou só marcas comuns)", () => {
    const indice = indiceFake();
    expect(rankingExclusivosEstado(indice, [])).toEqual({
      carros: [],
      motos: [],
    });
    expect(rankingExclusivosEstado(indice, [{ modelo: 0, qtd: 999 }])).toEqual({
      carros: [],
      motos: [],
    });
    expect(secaoExclusivosEstado(indice, [], "SP")).toBe("");
    expect(secaoExclusivosEstado(indice, [{ modelo: 0, qtd: 10 }], "SP")).toBe(
      "",
    );
  });

  it("ignora quantidade ≤ 0 e modelos inexistentes", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosEstado(indice, [
      { modelo: 1, qtd: 0 },
      { modelo: 999, qtd: 5 },
      { modelo: 5, qtd: 1 },
    ]);
    expect(ranking.carros.map((i) => i.modeloSlug)).toEqual(["chiron"]);
  });
});

describe("compararExclusivosEstado / ordenar", () => {
  it("desempata por só-neste-estado e quantidade local", () => {
    const a = item({
      marcaNome: "A",
      modeloNome: "Um",
      qtdEstado: 2,
      totalBrasil: 5,
      tipo: "carros",
      soNesteEstado: false,
    });
    const b = item({
      marcaNome: "B",
      modeloNome: "Dois",
      qtdEstado: 5,
      totalBrasil: 5,
      tipo: "carros",
      soNesteEstado: true,
    });
    expect(compararExclusivosEstado(b, a)).toBeLessThan(0);
    const ord = ordenarExclusivosEstado([a, b]);
    expect(ord[0]!.modeloNome).toBe("Dois");
  });
});

describe("htmlExclusivosEstado", () => {
  it("emite abas Carros exclusivos (N) | Motos exclusivas (Y) sem misturar painéis", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosEstado(indice, [
      { modelo: 5, qtd: 1 },
      { modelo: 7, qtd: 1 },
    ]);
    const html = htmlExclusivosEstado(ranking, "SP", "São Paulo");
    expect(html).toContain("Exclusivos do estado");
    expect(html).toContain(CRITERIO_RANKING_EXCLUSIVOS_ESTADO);
    expect(html).toContain(`id="${ID_EXCLUSIVOS_ESTADO}"`);
    expect(html).toContain('role="tablist"');
    expect(html).toContain("Carros exclusivos (1)");
    expect(html).toContain("Motos exclusivas (1)");
    expect(html).not.toMatch(/>Carros \(\d+\)/);
    expect(html).not.toMatch(/>Motos \(\d+\)/);
    expect(html).toContain('data-est-exc-painel="carros"');
    expect(html).toContain('data-est-exc-painel="motos"');
    expect(html).toContain("Chiron");
    expect(html).toContain("Monster");
    expect(html).toContain('href="#/modelo/bugatti/chiron"');
    expect(html).toContain('href="#/marca/bugatti"');
    expect(html).toContain('data-est-exc-uf="SP"');
    expect(html).toContain('data-est-exc-nome="São Paulo"');
    // Aba inicial = carros: atalho único sem cat=motos.
    expect(html).toContain(
      `href="${hashExclusivosEstadoTipo("SP", "carros")}"`,
    );
    expect(html).toContain(
      rotuloAtalhoCatalogoExclusivosEstado("carros", "São Paulo"),
    );
    expect(html).not.toContain("cat=motos-exclusivas");
    expect(html).toContain("data-est-exc-catalogo");
    expect(html).toContain("neste estado");
  });

  it("com um só tipo: rótulo claro sem aba vazia", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosEstado(indice, [{ modelo: 5, qtd: 1 }]);
    const html = htmlExclusivosEstado(ranking, "PR", "Paraná");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`id="${ID_EXCLUSIVOS_ESTADO}"`);
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('data-est-exc-painel="motos"');
    expect(html).toContain("Só neste estado");
    expect(html).toContain(
      `href="${hashExclusivosEstadoTipo("PR", "carros")}"`,
    );
    expect(html).toContain(
      rotuloAtalhoCatalogoExclusivosEstado("carros", "Paraná"),
    );
  });

  it("divulgação progressiva com Ver todos (N) acima do top", () => {
    const muitos: ItemExclusivoEstado[] = Array.from(
      { length: TOP_EXCLUSIVOS_ESTADO + 3 },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdEstado: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNesteEstado: false,
        }),
    );
    const html = htmlExclusivosEstado(
      { carros: ordenarExclusivosEstado(muitos), motos: [] },
      "SP",
    );
    expect(html).toContain(`Ver todos (${TOP_EXCLUSIVOS_ESTADO + 3})`);
    expect(html).toContain('class="est-exc-mais"');
    expect(html).toContain("data-est-exc-busca");
    expect(html).toContain(PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO);
  });

  it("estado pequeno (≤ top) não mostra campo de busca", () => {
    const poucos: ItemExclusivoEstado[] = Array.from(
      { length: TOP_EXCLUSIVOS_ESTADO },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdEstado: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNesteEstado: false,
        }),
    );
    const html = htmlExclusivosEstado(
      { carros: ordenarExclusivosEstado(poucos), motos: [] },
      "SP",
    );
    expect(html).not.toContain("data-est-exc-busca");
    expect(html).not.toContain("est-exc-filtro");
    expect(html).not.toContain("Ver todos");
  });

  it("filtro só no painel com mais de top (carros ≠ motos)", () => {
    const muitosCarros: ItemExclusivoEstado[] = Array.from(
      { length: TOP_EXCLUSIVOS_ESTADO + 2 },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `C${i}`,
          modeloSlug: `c${i}`,
          qtdEstado: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNesteEstado: false,
        }),
    );
    const poucasMotos = [
      item({
        marcaNome: "Ducati",
        marcaSlug: "ducati",
        modeloNome: "Monster",
        modeloSlug: "monster",
        qtdEstado: 1,
        totalBrasil: 2,
        tipo: "motos",
        categoria: "motos-exclusivas",
        rotuloCategoria: "Motos exclusivas",
      }),
    ];
    const html = htmlExclusivosEstado(
      {
        carros: ordenarExclusivosEstado(muitosCarros),
        motos: poucasMotos,
      },
      "SP",
    );
    expect(html).toContain('data-est-exc-busca="carros"');
    expect(html).not.toContain('data-est-exc-busca="motos"');
    expect(html).toContain('data-est-exc-resultado="carros"');
    expect(html).toContain('data-est-exc-resultado="motos"');
  });

  it("vazio devolve string vazia", () => {
    expect(htmlExclusivosEstado({ carros: [], motos: [] }, "SP")).toBe("");
  });
});

describe("filtrarExclusivosEstado — marca / modelo / categoria / posição", () => {
  const base: ItemExclusivoEstado[] = ordenarExclusivosEstado([
    item({
      marcaNome: "Ferrari",
      marcaSlug: "ferrari",
      modeloNome: "Roma",
      modeloSlug: "roma",
      qtdEstado: 1,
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
      qtdEstado: 2,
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
      qtdEstado: 1,
      totalBrasil: 1,
      tipo: "carros",
      categoria: "alto-luxo",
      rotuloCategoria: "Alto luxo",
    }),
  ]);
  const comPos = comPosicaoExclusivosEstado(base);

  it("mostrarFiltroExclusivosEstado: só acima do top", () => {
    expect(mostrarFiltroExclusivosEstado(TOP_EXCLUSIVOS_ESTADO)).toBe(false);
    expect(mostrarFiltroExclusivosEstado(TOP_EXCLUSIVOS_ESTADO + 1)).toBe(true);
    expect(mostrarFiltroExclusivosEstado(0)).toBe(false);
  });

  it("filtra por marca, modelo e categoria (NFD / case-insensitive)", () => {
    expect(
      filtrarExclusivosEstado(comPos, "ferrari").map((i) => i.modeloSlug),
    ).toEqual(["roma"]);
    expect(
      filtrarExclusivosEstado(comPos, "911").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosEstado(comPos, "PORSCHE").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosEstado(comPos, "alto luxo").map((i) => i.modeloSlug),
    ).toEqual(["chiron"]);
    expect(
      filtrarExclusivosEstado(comPos, "iconicos").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosEstado(comPos, "Superesportivos").map(
        (i) => i.modeloSlug,
      ),
    ).toEqual(["roma"]);
  });

  it("preserva a posição real (#rank) ao filtrar — não renumera", () => {
    const porsche = filtrarExclusivosEstado(comPos, "porsche");
    expect(porsche).toHaveLength(1);
    expect(porsche[0]!.posicao).toBe(3);
    expect(comPos.map((i) => i.posicao)).toEqual([1, 2, 3]);
  });

  it("consulta vazia devolve cópia rasa; sem matches = []", () => {
    const todas = filtrarExclusivosEstado(comPos, "  ");
    expect(todas).toEqual(comPos);
    expect(todas).not.toBe(comPos);
    expect(filtrarExclusivosEstado(comPos, "xyzzy")).toEqual([]);
  });

  it("carros e motos permanecem estritamente separados", () => {
    const carros = comPos;
    const motos = comPosicaoExclusivosEstado([
      item({
        marcaNome: "Ducati",
        marcaSlug: "ducati",
        modeloNome: "Panigale V4",
        modeloSlug: "panigale",
        qtdEstado: 1,
        totalBrasil: 80,
        tipo: "motos",
        categoria: "motos-exclusivas",
        rotuloCategoria: "Motos exclusivas",
      }),
    ]);
    expect(filtrarExclusivosEstado(carros, "ducati")).toEqual([]);
    expect(filtrarExclusivosEstado(motos, "ferrari")).toEqual([]);
    expect(
      filtrarExclusivosEstado(motos, "panigale").map((i) => i.modeloSlug),
    ).toEqual(["panigale"]);
  });

  it("htmlResultado: filtro ativo esconde Ver todos e mostra todos os casados", () => {
    const muitos = ordenarExclusivosEstado(
      Array.from({ length: TOP_EXCLUSIVOS_ESTADO + 4 }, (_, i) =>
        item({
          marcaNome: i % 2 === 0 ? "Ferrari" : "Porsche",
          marcaSlug: i % 2 === 0 ? "ferrari" : "porsche",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdEstado: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNesteEstado: false,
        }),
      ),
    );
    const semFiltro = htmlResultadoFiltroExclusivosEstado(muitos, "", "carros");
    expect(semFiltro).toContain("Ver todos");
    expect(semFiltro).toContain("est-exc-mais");

    const filtrado = htmlResultadoFiltroExclusivosEstado(
      muitos,
      "ferrari",
      "carros",
    );
    expect(filtrado).not.toContain("Ver todos");
    expect(filtrado).not.toContain("est-exc-mais");
    expect(filtrado).toContain("Ferrari");
    expect(filtrado).toMatch(/est-exc-pos[^>]*>\d+/);
  });

  it("estado vazio em pt-BR com consulta e botão limpar", () => {
    const vazio = htmlVazioFiltroExclusivosEstado("xyzzy", "carros");
    expect(vazio).toContain(MSG_VAZIO_FILTRO_EXCLUSIVOS_ESTADO);
    expect(vazio).toContain("&quot;xyzzy&quot;");
    expect(vazio).toContain("Limpar busca");
    expect(vazio).toContain('data-est-exc-vazio-limpar="carros"');
    expect(vazio).toContain('role="status"');

    const resultado = htmlResultadoFiltroExclusivosEstado(
      base,
      "xyzzy",
      "carros",
    );
    expect(resultado).toContain(MSG_VAZIO_FILTRO_EXCLUSIVOS_ESTADO);
  });

  it("campo de filtro: limpar oculto sem valor; × customizado", () => {
    const vazio = htmlCampoFiltroExclusivosEstado("carros");
    expect(vazio).toContain('type="search"');
    expect(vazio).toContain('data-est-exc-limpar="carros"');
    expect(vazio).toMatch(/data-est-exc-limpar="carros"[^>]* hidden/);
    expect(vazio).toContain("×");

    const preenchido = htmlCampoFiltroExclusivosEstado("motos", "ducati");
    expect(preenchido).not.toMatch(/data-est-exc-limpar="motos"[^>]* hidden/);
    expect(preenchido).toContain('value="ducati"');
  });

  it("placeholder conciso (cabe em 390px) e aria-label separa carros ≠ motos", () => {
    // Espelha município (#1085): placeholder longo cortava no mobile (~276px).
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO).toBe(
      "Filtrar marca ou modelo…",
    );
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO).not.toMatch(/Ferrari|911/);
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO.length).toBeLessThanOrEqual(28);

    const carros = htmlCampoFiltroExclusivosEstado("carros");
    expect(carros).toContain(
      `placeholder="${PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO}"`,
    );
    expect(carros).toContain('aria-label="Filtrar carros exclusivos"');
    expect(carros).not.toContain("motos exclusivas");

    const motos = htmlCampoFiltroExclusivosEstado("motos");
    expect(motos).toContain(
      `placeholder="${PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO}"`,
    );
    expect(motos).toContain('aria-label="Filtrar motos exclusivas"');
    expect(motos).not.toContain("carros exclusivos");
  });
});

describe("posição no ranking nacional de UFs (carros ≠ motos)", () => {
  const rankingCarros = [
    { uf: "SP", unidades: 500, modelos: 40 }, // 1º
    { uf: "RJ", unidades: 200, modelos: 20 }, // 2º
    { uf: "PR", unidades: 100, modelos: 15 }, // 3º
    { uf: "MG", unidades: 100, modelos: 10 }, // 3º (empate com PR)
    { uf: "BA", unidades: 10, modelos: 2 }, // 5º
  ];
  const rankingMotos = [
    { uf: "SP", unidades: 80, modelos: 8 }, // 1º
    { uf: "SC", unidades: 40, modelos: 5 }, // 2º
    { uf: "RJ", unidades: 10, modelos: 2 }, // 3º
  ];

  it("agregarEstadosRankingExclusivos: soma por UF e ordena", () => {
    const cidades = [
      { uf: "SP", unidades: 300, modelos: 20 },
      { uf: "sp", unidades: 200, modelos: 20 },
      { uf: "RJ", unidades: 200, modelos: 20 },
      { uf: "PR", unidades: 0, modelos: 1 }, // ignorado
      { uf: "", unidades: 50, modelos: 1 }, // ignorado
    ];
    expect(agregarEstadosRankingExclusivos(cidades)).toEqual([
      { uf: "SP", unidades: 500, modelos: 40 },
      { uf: "RJ", unidades: 200, modelos: 20 },
    ]);
  });

  it("calcula posição; carros e motos nunca se misturam", () => {
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "SP", 500),
    ).toBe(1);
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "BA", 10),
    ).toBe(5);
    expect(calcularPosicaoRankingExclusivosEstado(rankingMotos, "SP", 80)).toBe(
      1,
    );
    expect(calcularPosicaoRankingExclusivosEstado(rankingMotos, "RJ", 10)).toBe(
      3,
    );
    // Mesma UF, abas distintas → posições distintas.
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "RJ", 200),
    ).toBe(2);
    expect(calcularPosicaoRankingExclusivosEstado(rankingMotos, "RJ", 10)).toBe(
      3,
    );
  });

  it("empate de unidades: mesma posição (ranking de competição)", () => {
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "PR", 100),
    ).toBe(3);
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "MG", 100),
    ).toBe(3);
    // BA: dois estados com mais unidades → 5º (não 4º).
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "BA", 10),
    ).toBe(5);
  });

  it("0 exclusivos ou UF fora do ranking: null (sem inventar)", () => {
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "SP", 0),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "SP", Number.NaN),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "AC", 12),
    ).toBeNull();
    // Motos: BA existe em carros, mas não no ranking de motos.
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingMotos, "BA", 10),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosEstado(rankingCarros, "", 100),
    ).toBeNull();
  });

  it("texto pt-BR: carros ≠ motos", () => {
    expect(textoPosicaoRankingExclusivosEstado(1, "carros")).toBe(
      "1º estado do Brasil em carros exclusivos",
    );
    expect(textoPosicaoRankingExclusivosEstado(4, "motos")).toBe(
      "4º estado do Brasil em motos exclusivas",
    );
    expect(textoPosicaoRankingExclusivosEstado(null, "carros")).toBe("");
    expect(textoPosicaoRankingExclusivosEstado(0, "motos")).toBe("");
    expect(textoPosicaoRankingExclusivosEstado(Number.NaN, "carros")).toBe("");
  });

  it("HTML do contexto inclui ranking da aba certa sem misturar", () => {
    const htmlCarros = htmlContextoNacionalExclusivosEstado("carros", 1);
    expect(htmlCarros).toContain("data-est-exc-contexto");
    expect(htmlCarros).toContain("data-est-exc-rank");
    expect(htmlCarros).toContain("1º estado do Brasil em carros exclusivos");
    expect(htmlCarros).not.toContain("motos");

    const htmlMotos = htmlContextoNacionalExclusivosEstado("motos", 4);
    expect(htmlMotos).toContain("4º estado do Brasil em motos exclusivas");
    expect(htmlMotos).not.toContain("carros");

    expect(htmlContextoNacionalExclusivosEstado("carros", null)).toBe("");
  });

  it("htmlExclusivosEstado grava data-attrs de posição por aba", () => {
    const ranking = {
      carros: [
        item({
          marcaNome: "Bugatti",
          modeloNome: "Chiron",
          qtdEstado: 10,
          totalBrasil: 1,
          tipo: "carros",
        }),
      ],
      motos: [
        item({
          marcaNome: "Ducati",
          modeloNome: "Monster",
          qtdEstado: 5,
          totalBrasil: 2,
          tipo: "motos",
          categoria: "motos-exclusivas",
          rotuloCategoria: "Motos exclusivas",
        }),
      ],
    };
    const html = htmlExclusivosEstado(ranking, "SP", "São Paulo", {
      posicoesRanking: { carros: 1, motos: 4 },
    });
    expect(html).toContain('data-est-exc-pos-carros="1"');
    expect(html).toContain('data-est-exc-pos-motos="4"');
    // Aba inicial = carros: ranking de carros na linha.
    expect(html).toContain("1º estado do Brasil em carros exclusivos");
    expect(html).toContain("data-est-exc-rank");
    expect(html).not.toContain("motos exclusivas");
    expect(somarUnidadesExclusivosEstado(ranking.carros)).toBe(10);
    expect(somarUnidadesExclusivosEstado(ranking.motos)).toBe(5);
  });

  it("aplicarPosicoesRankingExclusivosEstado atualiza contexto da aba", () => {
    let contextoHtml = "";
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
    const dataset: Record<string, string> = {};
    const secao = {
      dataset,
      querySelector(sel: string) {
        if (sel === "[data-est-exc-contexto]")
          return contextoHtml ? contextoEl : null;
        if (sel === ".est-exc-aba-ativa[data-est-exc-aba]")
          return { dataset: { estExcAba: "carros" } };
        if (sel === ".est-exc-paineis") {
          return {
            insertAdjacentHTML(_pos: string, html: string) {
              contextoHtml = html;
            },
          };
        }
        if (sel === ".est-exc-abas" || sel === ".est-exc-unico") return null;
        if (sel === "[data-est-exc-painel]") return null;
        return null;
      },
    };
    const raiz = {
      querySelector(sel: string) {
        return sel === "[data-est-exc]" ? secao : null;
      },
    };

    aplicarPosicoesRankingExclusivosEstado(raiz as unknown as HTMLElement, {
      carros: 1,
      motos: 4,
    });
    expect(dataset.estExcPosCarros).toBe("1");
    expect(dataset.estExcPosMotos).toBe("4");
    expect(contextoHtml).toContain("1º estado do Brasil em carros exclusivos");
    expect(contextoHtml).not.toContain("motos");

    // Troca de aba via atualizarContexto.
    atualizarContextoNacionalExclusivosEstado(
      secao as unknown as HTMLElement,
      "motos",
    );
    expect(contextoHtml).toContain("4º estado do Brasil em motos exclusivas");
    expect(contextoHtml).not.toContain("carros");
  });
});

describe("hashExclusivosEstadoTipo / atalho catálogo", () => {
  it("mantém carros e motos em hashes separados", () => {
    const carros = hashExclusivosEstadoTipo("SP", "carros");
    const motos = hashExclusivosEstadoTipo("SP", "motos");
    expect(carros).toBe("#/exclusivos?uf=sp");
    expect(motos).toBe("#/exclusivos?cat=motos-exclusivas&uf=sp");
  });

  it("rótulos pt-BR com e sem nome do estado", () => {
    expect(rotuloAtalhoCatalogoExclusivosEstado("carros", "São Paulo")).toBe(
      "Ver carros exclusivos de São Paulo no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosEstado("motos", "São Paulo")).toBe(
      "Ver motos exclusivas de São Paulo no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosEstado("carros")).toBe(
      "Ver carros exclusivos no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosEstado("motos", "  ")).toBe(
      "Ver motos exclusivas no catálogo",
    );
  });

  it("htmlAtalho: href e rótulo exatos por tipo", () => {
    const carros = htmlAtalhoCatalogoExclusivosEstado(
      "SP",
      "carros",
      "São Paulo",
    );
    expect(carros).toContain("data-est-exc-catalogo");
    expect(carros).toContain('href="#/exclusivos?uf=sp"');
    expect(carros).toContain("Ver carros exclusivos de São Paulo no catálogo");
    expect(carros).not.toContain("motos-exclusivas");

    const motos = htmlAtalhoCatalogoExclusivosEstado(
      "SP",
      "motos",
      "São Paulo",
    );
    expect(motos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=sp"',
    );
    expect(motos).toContain("Ver motos exclusivas de São Paulo no catálogo");
  });

  it("ao montar com ambos: atalho inicial = carros; só-motos = motos", () => {
    const ambos = htmlExclusivosEstado(
      {
        carros: [
          item({
            marcaNome: "Bugatti",
            modeloNome: "Chiron",
            qtdEstado: 1,
            totalBrasil: 1,
            tipo: "carros",
          }),
        ],
        motos: [
          item({
            marcaNome: "Ducati",
            modeloNome: "Monster",
            qtdEstado: 1,
            totalBrasil: 2,
            tipo: "motos",
            categoria: "motos-exclusivas",
            rotuloCategoria: "Motos exclusivas",
          }),
        ],
      },
      "SP",
      "São Paulo",
    );
    expect(ambos).toContain('href="#/exclusivos?uf=sp"');
    expect(ambos).toContain("Ver carros exclusivos de São Paulo no catálogo");
    expect(ambos).not.toContain("cat=motos-exclusivas");
    expect(ambos).not.toContain("Ver motos exclusivas");

    const soMotos = htmlExclusivosEstado(
      {
        carros: [],
        motos: [
          item({
            marcaNome: "Ducati",
            modeloNome: "Monster",
            qtdEstado: 1,
            totalBrasil: 2,
            tipo: "motos",
            categoria: "motos-exclusivas",
            rotuloCategoria: "Motos exclusivas",
          }),
        ],
      },
      "SP",
      "São Paulo",
    );
    expect(soMotos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=sp"',
    );
    expect(soMotos).toContain("Ver motos exclusivas de São Paulo no catálogo");
    expect(soMotos).not.toContain("Ver carros exclusivos");
  });

  it("trocar abas atualiza href e rótulo do atalho (sem misturar)", () => {
    const uf = "SP";
    const nome = "São Paulo";
    const hrefCarros = hashExclusivosEstadoTipo(uf, "carros");
    const hrefMotos = hashExclusivosEstadoTipo(uf, "motos");
    const rotuloCarros = rotuloAtalhoCatalogoExclusivosEstado("carros", nome);
    const rotuloMotos = rotuloAtalhoCatalogoExclusivosEstado("motos", nome);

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
      dataset: { estExcAba: "carros" },
      attrs: { "aria-selected": "true" } as Record<string, string>,
      classes: new Set(["est-exc-aba", "est-exc-aba-ativa"]),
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
      dataset: { estExcAba: "motos" },
      attrs: { "aria-selected": "false" } as Record<string, string>,
      classes: new Set(["est-exc-aba"]),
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
      dataset: { estExcPainel: "carros" },
      hidden: null as string | null,
      setAttribute(n: string, v: string) {
        if (n === "hidden") this.hidden = v;
      },
      removeAttribute(n: string) {
        if (n === "hidden") this.hidden = null;
      },
    };
    const painelMotos = {
      dataset: { estExcPainel: "motos" },
      hidden: "until-found" as string | null,
      setAttribute(n: string, v: string) {
        if (n === "hidden") this.hidden = v;
      },
      removeAttribute(n: string) {
        if (n === "hidden") this.hidden = null;
      },
    };

    const secao = {
      dataset: { estExcUf: uf, estExcNome: nome },
      querySelector(sel: string) {
        if (sel === "[data-est-exc-catalogo]") return link;
        if (sel === '[data-est-exc-painel="carros"]') return painelCarros;
        if (sel === '[data-est-exc-painel="motos"]') return painelMotos;
        return null;
      },
      querySelectorAll(sel: string) {
        if (sel === "[data-est-exc-aba]") return [abaCarros, abaMotos];
        if (sel === "[data-est-exc-painel]") return [painelCarros, painelMotos];
        return [];
      },
      addEventListener() {
        /* beforematch — não exercitado aqui */
      },
    };

    const raiz = {
      querySelector(sel: string) {
        return sel === "[data-est-exc]" ? secao : null;
      },
    };

    ligarExclusivosEstado(raiz as unknown as HTMLElement);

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

    abaCarros.listeners.click?.(new Event("click"));
    expect(link.href).toBe(hrefCarros);
    expect(link.textContent).toBe(rotuloCarros);
    expect(link.href).not.toContain("motos-exclusivas");
  });

  it("atualizarAtalhoCatalogoExclusivosEstado é idempotente por tipo", () => {
    const link = {
      href: "",
      textContent: "",
      setAttribute(n: string, v: string) {
        if (n === "href") this.href = v;
      },
    };
    const secao = {
      dataset: { estExcUf: "PR", estExcNome: "Paraná" },
      querySelector(sel: string) {
        return sel === "[data-est-exc-catalogo]" ? link : null;
      },
    };
    atualizarAtalhoCatalogoExclusivosEstado(
      secao as unknown as HTMLElement,
      "motos",
    );
    expect(link.href).toBe(hashExclusivosEstadoTipo("PR", "motos"));
    expect(link.textContent).toBe(
      rotuloAtalhoCatalogoExclusivosEstado("motos", "Paraná"),
    );
  });
});

describe("atalho Exclusivos na nav / bloco recolhido (estado)", () => {
  it("expõe id e rótulo estáveis para a barra de seções", () => {
    expect(ID_EXCLUSIVOS_ESTADO).toBe("exclusivos-estado");
    expect(ROTULO_NAV_EXCLUSIVOS_ESTADO).toBe("Exclusivos");
  });

  it("abrirBlocoPaiExclusivosEstado abre details.lug-painel fechado", () => {
    const details = { open: false } as HTMLDetailsElement;
    const alvo = {
      id: ID_EXCLUSIVOS_ESTADO,
      closest: (sel: string) => (sel === "details.lug-painel" ? details : null),
    } as unknown as Element;

    expect(abrirBlocoPaiExclusivosEstado(alvo)).toBe(true);
    expect(details.open).toBe(true);

    expect(abrirBlocoPaiExclusivosEstado(alvo)).toBe(true);
    expect(details.open).toBe(true);
  });

  it("abrirBlocoPaiExclusivosEstado devolve false sem ancestral recolhível", () => {
    const alvo = {
      id: ID_EXCLUSIVOS_ESTADO,
      closest: () => null,
    } as unknown as Element;
    expect(abrirBlocoPaiExclusivosEstado(alvo)).toBe(false);
  });

  it("integração mínima: nav do estado aponta para exclusivos-estado", () => {
    const ux = ler("territorio-ux.ts");
    const ts = ler("estado-exclusivos.ts");
    expect(ux).toContain(`id: "${ID_EXCLUSIVOS_ESTADO}"`);
    expect(ux).toContain(`rotulo: "${ROTULO_NAV_EXCLUSIVOS_ESTADO}"`);
    expect(ux).toContain("exclusivos-estado");
    // Rolagem abre <details> ancestrais; helper dedica-se a details.lug-painel.
    expect(ts).toContain("details.lug-painel");
    expect(ts).toContain("abrirBlocoPaiExclusivosEstado");
  });
});

describe("CSS dedicado estado-exclusivos", () => {
  it("módulo importa CSS próprio e não edita style.css", () => {
    const ts = ler("estado-exclusivos.ts");
    const css = ler("estado-exclusivos.css");
    const style = ler("style.css");
    expect(ts).toContain('import "./estado-exclusivos.css"');
    expect(ts).not.toContain('import "./style.css"');
    expect(css).toContain(".est-exc");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
    expect(css).toContain("360px");
    expect(css).toContain("64rem");
    expect(css).toContain("Carros exclusivos");
    expect(style).not.toContain(".est-exc-abas");
  });

  it("CSS do filtro: layout, cancel nativo oculto, print e foco", () => {
    const css = ler("estado-exclusivos.css");
    expect(css).toContain(".est-exc-filtro");
    expect(css).toContain(".est-exc-busca");
    expect(css).toContain(".est-exc-busca-limpar");
    expect(css).toContain("::-webkit-search-cancel-button");
    expect(css).toContain(".est-exc-vazio");
    expect(css).toMatch(
      /@media print[\s\S]*\.est-exc-filtro\s*\{\s*display:\s*none\s*!important/,
    );
    expect(css).toContain("min-height: 44px");
  });

  it("CSS do atalho catálogo: centralizado e oculto na impressão", () => {
    const css = ler("estado-exclusivos.css");
    expect(css).toContain(".est-exc-acoes");
    expect(css).toMatch(/\.est-exc-acoes\s*\{[^}]*text-align:\s*center/s);
    expect(css).toMatch(
      /@media print[\s\S]*\.est-exc-acoes\s*\{\s*display:\s*none\s*!important/,
    );
  });

  it("CSS do contexto nacional: limpo, 64rem, escuro, print e 360px", () => {
    const css = ler("estado-exclusivos.css");
    expect(css).toContain(".est-exc-contexto");
    expect(css).toContain(".est-exc-ctx-rank");
    expect(css).toMatch(
      /\.est-exc-contexto\s*\{[^}]*max-width:\s*min\(100%,\s*64rem\)/s,
    );
    expect(css).toMatch(/\.est-exc-contexto\s*\{[^}]*text-align:\s*center/s);
    expect(css).toMatch(
      /@media print[\s\S]*\.est-exc-contexto\s*\{\s*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*\.est-exc-contexto/,
    );
  });

  it("integração mínima em pagina-regiao-estado (só #/estado)", () => {
    const pag = ler("pagina-regiao-estado.ts");
    expect(pag).toContain("htmlExclusivosEstado");
    expect(pag).toContain("rankingExclusivosEstado");
    expect(pag).toContain("ligarExclusivosEstado");
    expect(pag).toContain("somarUnidadesExclusivosEstado");
    expect(pag).toContain("aplicarPosicoesRankingExclusivosEstado");
    expect(pag).toContain("calcularPosicaoRankingExclusivosEstado");
    expect(pag).toContain("agregarEstadosRankingExclusivos");
    expect(pag).toContain("rankingCidadesExclusivos");
    expect(pag).toContain('from "./estado-exclusivos"');
    expect(pag).toContain(
      "htmlExclusivosEstado(rankingExcEstado, lugar.chave, lugar.nome)",
    );
  });
});
