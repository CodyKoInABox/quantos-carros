import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  CRITERIO_RANKING_EXCLUSIVOS_REGIAO,
  ID_EXCLUSIVOS_REGIAO,
  MSG_VAZIO_FILTRO_EXCLUSIVOS_REGIAO,
  PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO,
  ROTULO_NAV_EXCLUSIVOS_REGIAO,
  TOP_EXCLUSIVOS_REGIAO,
  abrirBlocoPaiExclusivosRegiao,
  agregarRegioesRankingExclusivos,
  aplicarPosicoesRankingExclusivosRegiao,
  atualizarAtalhoCatalogoExclusivosRegiao,
  atualizarContextoNacionalExclusivosRegiao,
  calcularPosicaoRankingExclusivosRegiao,
  comPosicaoExclusivosRegiao,
  compararExclusivosRegiao,
  filtrarExclusivosRegiao,
  hashExclusivosRegiaoTipo,
  htmlAtalhoCatalogoExclusivosRegiao,
  htmlCampoFiltroExclusivosRegiao,
  htmlContextoNacionalExclusivosRegiao,
  htmlExclusivosRegiao,
  htmlResultadoFiltroExclusivosRegiao,
  htmlVazioFiltroExclusivosRegiao,
  ligarExclusivosRegiao,
  mostrarFiltroExclusivosRegiao,
  ordenarExclusivosRegiao,
  rankingExclusivosRegiao,
  rotuloAtalhoCatalogoExclusivosRegiao,
  secaoExclusivosRegiao,
  somarUnidadesExclusivosRegiao,
  textoPosicaoRankingExclusivosRegiao,
  type ItemExclusivoRegiao,
} from "./regiao-exclusivos";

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
  parcial: Partial<ItemExclusivoRegiao> &
    Pick<
      ItemExclusivoRegiao,
      "marcaNome" | "modeloNome" | "qtdRegiao" | "totalBrasil" | "tipo"
    >,
): ItemExclusivoRegiao {
  return {
    marcaSlug: parcial.marcaSlug ?? parcial.marcaNome.toLowerCase(),
    marcaNome: parcial.marcaNome,
    modeloSlug: parcial.modeloSlug ?? parcial.modeloNome.toLowerCase(),
    modeloNome: parcial.modeloNome,
    qtdRegiao: parcial.qtdRegiao,
    totalBrasil: parcial.totalBrasil,
    categoria: parcial.categoria ?? "superesportivos",
    rotuloCategoria: parcial.rotuloCategoria ?? "Superesportivos",
    tipo: parcial.tipo,
    hrefModelo: parcial.hrefModelo ?? "#/modelo/x/y",
    hrefMarca: parcial.hrefMarca ?? "#/marca/x",
    soNestaRegiao:
      parcial.soNestaRegiao ?? parcial.qtdRegiao >= parcial.totalBrasil,
    ufs: parcial.ufs ?? [],
    nivelRaridade: parcial.nivelRaridade ?? null,
  };
}

describe("rankingExclusivosRegiao", () => {
  it("separa carros e motos e nunca mistura totais/listas", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosRegiao(indice, [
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
    const ranking = rankingExclusivosRegiao(indice, [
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
    const ranking = rankingExclusivosRegiao(indice, [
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
    expect(ranking.carros[0]!.soNestaRegiao).toBe(true);
    expect(ranking.carros[0]!.nivelRaridade).toBe("unico");
  });

  it("região vazia quando não há exclusivos (ou só marcas comuns)", () => {
    const indice = indiceFake();
    expect(rankingExclusivosRegiao(indice, [])).toEqual({
      carros: [],
      motos: [],
    });
    expect(rankingExclusivosRegiao(indice, [{ modelo: 0, qtd: 999 }])).toEqual({
      carros: [],
      motos: [],
    });
    expect(secaoExclusivosRegiao(indice, [], "sul")).toBe("");
    expect(secaoExclusivosRegiao(indice, [{ modelo: 0, qtd: 10 }], "sul")).toBe(
      "",
    );
  });

  it("ignora quantidade ≤ 0 e modelos inexistentes", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosRegiao(indice, [
      { modelo: 1, qtd: 0 },
      { modelo: 999, qtd: 5 },
      { modelo: 5, qtd: 1 },
    ]);
    expect(ranking.carros.map((i) => i.modeloSlug)).toEqual(["chiron"]);
  });

  it("anexa UFs reais quando a frota por UF é informada (sem inventar cidade)", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosRegiao(
      indice,
      [
        { modelo: 5, qtd: 1 }, // Chiron — só PR
        { modelo: 4, qtd: 3 }, // Roma — PR + SC
      ],
      [
        {
          uf: "pr",
          modelos: [
            { modelo: 5, qtd: 1 },
            { modelo: 4, qtd: 2 },
          ],
        },
        { uf: "SC", modelos: [{ modelo: 4, qtd: 1 }] },
        { uf: "rs", modelos: [{ modelo: 0, qtd: 10 }] },
      ],
    );
    expect(ranking.carros[0]!.modeloSlug).toBe("chiron");
    expect(ranking.carros[0]!.ufs).toEqual(["PR"]);
    expect(ranking.carros[1]!.modeloSlug).toBe("roma");
    expect(ranking.carros[1]!.ufs).toEqual(["PR", "SC"]);
  });
});

describe("compararExclusivosRegiao / ordenar", () => {
  it("desempata por só-nesta-região e quantidade local", () => {
    const a = item({
      marcaNome: "A",
      modeloNome: "Um",
      qtdRegiao: 2,
      totalBrasil: 5,
      tipo: "carros",
      soNestaRegiao: false,
    });
    const b = item({
      marcaNome: "B",
      modeloNome: "Dois",
      qtdRegiao: 5,
      totalBrasil: 5,
      tipo: "carros",
      soNestaRegiao: true,
    });
    expect(compararExclusivosRegiao(b, a)).toBeLessThan(0);
    const ord = ordenarExclusivosRegiao([a, b]);
    expect(ord[0]!.modeloNome).toBe("Dois");
  });
});

describe("htmlExclusivosRegiao", () => {
  it("emite abas Carros exclusivos (N) | Motos exclusivas (Y) sem misturar painéis", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosRegiao(
      indice,
      [
        { modelo: 5, qtd: 1 },
        { modelo: 7, qtd: 1 },
      ],
      [{ uf: "PR", modelos: [{ modelo: 5, qtd: 1 }] }],
    );
    const html = htmlExclusivosRegiao(ranking, "sul", "Sul");
    expect(html).toContain("Exclusivos da região");
    expect(html).toContain(CRITERIO_RANKING_EXCLUSIVOS_REGIAO);
    expect(html).toContain(`id="${ID_EXCLUSIVOS_REGIAO}"`);
    expect(html).toContain('role="tablist"');
    expect(html).toContain("Carros exclusivos (1)");
    expect(html).toContain("Motos exclusivas (1)");
    expect(html).not.toMatch(/>Carros \(\d+\)/);
    expect(html).not.toMatch(/>Motos \(\d+\)/);
    expect(html).toContain('data-reg-exc-painel="carros"');
    expect(html).toContain('data-reg-exc-painel="motos"');
    expect(html).toContain("Chiron");
    expect(html).toContain("Monster");
    expect(html).toContain('href="#/modelo/bugatti/chiron"');
    expect(html).toContain('href="#/marca/bugatti"');
    expect(html).toContain('data-reg-exc-slug="sul"');
    expect(html).toContain('data-reg-exc-nome="Sul"');
    // Aba inicial = carros: atalho único sem cat=motos.
    expect(html).toContain(
      `href="${hashExclusivosRegiaoTipo("sul", "carros")}"`,
    );
    expect(html).toContain(
      rotuloAtalhoCatalogoExclusivosRegiao("carros", "Sul"),
    );
    expect(html).not.toContain("cat=motos-exclusivas");
    expect(html).toContain("data-reg-exc-catalogo");
    expect(html).toContain("nesta região");
    expect(html).toContain("PR");
  });

  it("com um só tipo: rótulo claro sem aba vazia", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosRegiao(indice, [{ modelo: 5, qtd: 1 }]);
    const html = htmlExclusivosRegiao(ranking, "sudeste", "Sudeste");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`id="${ID_EXCLUSIVOS_REGIAO}"`);
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('data-reg-exc-painel="motos"');
    expect(html).toContain("Só nesta região");
    expect(html).toContain(
      `href="${hashExclusivosRegiaoTipo("sudeste", "carros")}"`,
    );
    expect(html).toContain(
      rotuloAtalhoCatalogoExclusivosRegiao("carros", "Sudeste"),
    );
  });

  it("divulgação progressiva com Ver todos (N) acima do top", () => {
    const muitos: ItemExclusivoRegiao[] = Array.from(
      { length: TOP_EXCLUSIVOS_REGIAO + 3 },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdRegiao: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaRegiao: false,
        }),
    );
    const html = htmlExclusivosRegiao(
      { carros: ordenarExclusivosRegiao(muitos), motos: [] },
      "sul",
    );
    expect(html).toContain(`Ver todos (${TOP_EXCLUSIVOS_REGIAO + 3})`);
    expect(html).toContain('class="reg-exc-mais"');
    expect(html).toContain("data-reg-exc-busca");
    expect(html).toContain(PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO);
  });

  it("região pequena (≤ top) não mostra campo de busca", () => {
    const poucos: ItemExclusivoRegiao[] = Array.from(
      { length: TOP_EXCLUSIVOS_REGIAO },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdRegiao: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaRegiao: false,
        }),
    );
    const html = htmlExclusivosRegiao(
      { carros: ordenarExclusivosRegiao(poucos), motos: [] },
      "sul",
    );
    expect(html).not.toContain("data-reg-exc-busca");
    expect(html).not.toContain("reg-exc-filtro");
    expect(html).not.toContain("Ver todos");
  });

  it("filtro só no painel com mais de top (carros ≠ motos)", () => {
    const muitosCarros: ItemExclusivoRegiao[] = Array.from(
      { length: TOP_EXCLUSIVOS_REGIAO + 2 },
      (_, i) =>
        item({
          marcaNome: "Ferrari",
          marcaSlug: "ferrari",
          modeloNome: `C${i}`,
          modeloSlug: `c${i}`,
          qtdRegiao: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaRegiao: false,
        }),
    );
    const poucasMotos = [
      item({
        marcaNome: "Ducati",
        marcaSlug: "ducati",
        modeloNome: "Monster",
        modeloSlug: "monster",
        qtdRegiao: 1,
        totalBrasil: 2,
        tipo: "motos",
        categoria: "motos-exclusivas",
        rotuloCategoria: "Motos exclusivas",
      }),
    ];
    const html = htmlExclusivosRegiao(
      {
        carros: ordenarExclusivosRegiao(muitosCarros),
        motos: poucasMotos,
      },
      "sul",
    );
    expect(html).toContain('data-reg-exc-busca="carros"');
    expect(html).not.toContain('data-reg-exc-busca="motos"');
    expect(html).toContain('data-reg-exc-resultado="carros"');
    expect(html).toContain('data-reg-exc-resultado="motos"');
  });

  it("vazio devolve string vazia", () => {
    expect(htmlExclusivosRegiao({ carros: [], motos: [] }, "sul")).toBe("");
  });
});

describe("filtrarExclusivosRegiao — marca / modelo / categoria / posição", () => {
  const base: ItemExclusivoRegiao[] = ordenarExclusivosRegiao([
    item({
      marcaNome: "Ferrari",
      marcaSlug: "ferrari",
      modeloNome: "Roma",
      modeloSlug: "roma",
      qtdRegiao: 1,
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
      qtdRegiao: 2,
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
      qtdRegiao: 1,
      totalBrasil: 1,
      tipo: "carros",
      categoria: "alto-luxo",
      rotuloCategoria: "Alto luxo",
    }),
  ]);
  const comPos = comPosicaoExclusivosRegiao(base);

  it("mostrarFiltroExclusivosRegiao: só acima do top", () => {
    expect(mostrarFiltroExclusivosRegiao(TOP_EXCLUSIVOS_REGIAO)).toBe(false);
    expect(mostrarFiltroExclusivosRegiao(TOP_EXCLUSIVOS_REGIAO + 1)).toBe(true);
    expect(mostrarFiltroExclusivosRegiao(0)).toBe(false);
  });

  it("filtra por marca, modelo e categoria (NFD / case-insensitive)", () => {
    expect(
      filtrarExclusivosRegiao(comPos, "ferrari").map((i) => i.modeloSlug),
    ).toEqual(["roma"]);
    expect(
      filtrarExclusivosRegiao(comPos, "911").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosRegiao(comPos, "PORSCHE").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosRegiao(comPos, "alto luxo").map((i) => i.modeloSlug),
    ).toEqual(["chiron"]);
    expect(
      filtrarExclusivosRegiao(comPos, "iconicos").map((i) => i.modeloSlug),
    ).toEqual(["911"]);
    expect(
      filtrarExclusivosRegiao(comPos, "Superesportivos").map(
        (i) => i.modeloSlug,
      ),
    ).toEqual(["roma"]);
  });

  it("preserva a posição real (#rank) ao filtrar — não renumera", () => {
    const porsche = filtrarExclusivosRegiao(comPos, "porsche");
    expect(porsche).toHaveLength(1);
    expect(porsche[0]!.posicao).toBe(3);
    expect(comPos.map((i) => i.posicao)).toEqual([1, 2, 3]);
  });

  it("consulta vazia devolve cópia rasa; sem matches = []", () => {
    const todas = filtrarExclusivosRegiao(comPos, "  ");
    expect(todas).toEqual(comPos);
    expect(todas).not.toBe(comPos);
    expect(filtrarExclusivosRegiao(comPos, "xyzzy")).toEqual([]);
  });

  it("carros e motos permanecem estritamente separados", () => {
    const carros = comPos;
    const motos = comPosicaoExclusivosRegiao([
      item({
        marcaNome: "Ducati",
        marcaSlug: "ducati",
        modeloNome: "Panigale V4",
        modeloSlug: "panigale",
        qtdRegiao: 1,
        totalBrasil: 80,
        tipo: "motos",
        categoria: "motos-exclusivas",
        rotuloCategoria: "Motos exclusivas",
      }),
    ]);
    expect(filtrarExclusivosRegiao(carros, "ducati")).toEqual([]);
    expect(filtrarExclusivosRegiao(motos, "ferrari")).toEqual([]);
    expect(
      filtrarExclusivosRegiao(motos, "panigale").map((i) => i.modeloSlug),
    ).toEqual(["panigale"]);
  });

  it("htmlResultado: filtro ativo esconde Ver todos e mostra todos os casados", () => {
    const muitos = ordenarExclusivosRegiao(
      Array.from({ length: TOP_EXCLUSIVOS_REGIAO + 4 }, (_, i) =>
        item({
          marcaNome: i % 2 === 0 ? "Ferrari" : "Porsche",
          marcaSlug: i % 2 === 0 ? "ferrari" : "porsche",
          modeloNome: `M${i}`,
          modeloSlug: `m${i}`,
          qtdRegiao: 1,
          totalBrasil: i + 1,
          tipo: "carros",
          soNestaRegiao: false,
        }),
      ),
    );
    const semFiltro = htmlResultadoFiltroExclusivosRegiao(muitos, "", "carros");
    expect(semFiltro).toContain("Ver todos");
    expect(semFiltro).toContain("reg-exc-mais");

    const filtrado = htmlResultadoFiltroExclusivosRegiao(
      muitos,
      "ferrari",
      "carros",
    );
    expect(filtrado).not.toContain("Ver todos");
    expect(filtrado).not.toContain("reg-exc-mais");
    expect(filtrado).toContain("Ferrari");
    expect(filtrado).toMatch(/reg-exc-pos[^>]*>\d+/);
  });

  it("estado vazio em pt-BR com consulta e botão limpar", () => {
    const vazio = htmlVazioFiltroExclusivosRegiao("xyzzy", "carros");
    expect(vazio).toContain(MSG_VAZIO_FILTRO_EXCLUSIVOS_REGIAO);
    expect(vazio).toContain("&quot;xyzzy&quot;");
    expect(vazio).toContain("Limpar busca");
    expect(vazio).toContain('data-reg-exc-vazio-limpar="carros"');
    expect(vazio).toContain('role="status"');

    const resultado = htmlResultadoFiltroExclusivosRegiao(
      base,
      "xyzzy",
      "carros",
    );
    expect(resultado).toContain(MSG_VAZIO_FILTRO_EXCLUSIVOS_REGIAO);
  });

  it("campo de filtro: limpar oculto sem valor; × customizado", () => {
    const vazio = htmlCampoFiltroExclusivosRegiao("carros");
    expect(vazio).toContain('type="search"');
    expect(vazio).toContain('data-reg-exc-limpar="carros"');
    expect(vazio).toMatch(/data-reg-exc-limpar="carros"[^>]* hidden/);
    expect(vazio).toContain("×");

    const preenchido = htmlCampoFiltroExclusivosRegiao("motos", "ducati");
    expect(preenchido).not.toMatch(/data-reg-exc-limpar="motos"[^>]* hidden/);
    expect(preenchido).toContain('value="ducati"');
  });

  it("placeholder conciso (cabe em 390px) e aria-label separa carros ≠ motos", () => {
    // Espelha município (#1085): placeholder longo cortava no mobile (~276px).
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO).toBe(
      "Filtrar marca ou modelo…",
    );
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO).not.toMatch(/Ferrari|911/);
    expect(PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO.length).toBeLessThanOrEqual(28);

    const carros = htmlCampoFiltroExclusivosRegiao("carros");
    expect(carros).toContain(
      `placeholder="${PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO}"`,
    );
    expect(carros).toContain('aria-label="Filtrar carros exclusivos"');
    expect(carros).not.toContain("motos exclusivas");

    const motos = htmlCampoFiltroExclusivosRegiao("motos");
    expect(motos).toContain(
      `placeholder="${PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO}"`,
    );
    expect(motos).toContain('aria-label="Filtrar motos exclusivas"');
    expect(motos).not.toContain("carros exclusivos");
  });
});

describe("hashExclusivosRegiaoTipo / atalho catálogo", () => {
  it("mantém carros e motos em hashes separados", () => {
    const carros = hashExclusivosRegiaoTipo("Sul", "carros");
    const motos = hashExclusivosRegiaoTipo("sul", "motos");
    expect(carros).toBe("#/exclusivos?regiao=sul");
    expect(motos).toBe("#/exclusivos?cat=motos-exclusivas&regiao=sul");
  });

  it("rótulos pt-BR com e sem nome da região", () => {
    expect(rotuloAtalhoCatalogoExclusivosRegiao("carros", "Sul")).toBe(
      "Ver carros exclusivos da Região Sul no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosRegiao("motos", "Sul")).toBe(
      "Ver motos exclusivas da Região Sul no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosRegiao("carros")).toBe(
      "Ver carros exclusivos no catálogo",
    );
    expect(rotuloAtalhoCatalogoExclusivosRegiao("motos", "  ")).toBe(
      "Ver motos exclusivas no catálogo",
    );
  });

  it("htmlAtalho: href e rótulo exatos por tipo", () => {
    const carros = htmlAtalhoCatalogoExclusivosRegiao("sul", "carros", "Sul");
    expect(carros).toContain("data-reg-exc-catalogo");
    expect(carros).toContain('href="#/exclusivos?regiao=sul"');
    expect(carros).toContain("Ver carros exclusivos da Região Sul no catálogo");
    expect(carros).not.toContain("motos-exclusivas");

    const motos = htmlAtalhoCatalogoExclusivosRegiao("sul", "motos", "Sul");
    expect(motos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;regiao=sul"',
    );
    expect(motos).toContain("Ver motos exclusivas da Região Sul no catálogo");
  });

  it("ao montar com ambos: atalho inicial = carros; só-motos = motos", () => {
    const ambos = htmlExclusivosRegiao(
      {
        carros: [
          item({
            marcaNome: "Bugatti",
            modeloNome: "Chiron",
            qtdRegiao: 1,
            totalBrasil: 1,
            tipo: "carros",
          }),
        ],
        motos: [
          item({
            marcaNome: "Ducati",
            modeloNome: "Monster",
            qtdRegiao: 1,
            totalBrasil: 2,
            tipo: "motos",
            categoria: "motos-exclusivas",
            rotuloCategoria: "Motos exclusivas",
          }),
        ],
      },
      "sul",
      "Sul",
    );
    expect(ambos).toContain('href="#/exclusivos?regiao=sul"');
    expect(ambos).toContain("Ver carros exclusivos da Região Sul no catálogo");
    expect(ambos).not.toContain("cat=motos-exclusivas");
    expect(ambos).not.toContain("Ver motos exclusivas");

    const soMotos = htmlExclusivosRegiao(
      {
        carros: [],
        motos: [
          item({
            marcaNome: "Ducati",
            modeloNome: "Monster",
            qtdRegiao: 1,
            totalBrasil: 2,
            tipo: "motos",
            categoria: "motos-exclusivas",
            rotuloCategoria: "Motos exclusivas",
          }),
        ],
      },
      "sul",
      "Sul",
    );
    expect(soMotos).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;regiao=sul"',
    );
    expect(soMotos).toContain("Ver motos exclusivas da Região Sul no catálogo");
    expect(soMotos).not.toContain("Ver carros exclusivos");
  });

  it("trocar abas atualiza href e rótulo do atalho (sem misturar)", () => {
    const slug = "sul";
    const nome = "Sul";
    const hrefCarros = hashExclusivosRegiaoTipo(slug, "carros");
    const hrefMotos = hashExclusivosRegiaoTipo(slug, "motos");
    const rotuloCarros = rotuloAtalhoCatalogoExclusivosRegiao("carros", nome);
    const rotuloMotos = rotuloAtalhoCatalogoExclusivosRegiao("motos", nome);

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
      dataset: { regExcAba: "carros" },
      attrs: { "aria-selected": "true" } as Record<string, string>,
      classes: new Set(["reg-exc-aba", "reg-exc-aba-ativa"]),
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
      dataset: { regExcAba: "motos" },
      attrs: { "aria-selected": "false" } as Record<string, string>,
      classes: new Set(["reg-exc-aba"]),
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
      dataset: { regExcPainel: "carros" },
      hidden: null as string | null,
      setAttribute(n: string, v: string) {
        if (n === "hidden") this.hidden = v;
      },
      removeAttribute(n: string) {
        if (n === "hidden") this.hidden = null;
      },
    };
    const painelMotos = {
      dataset: { regExcPainel: "motos" },
      hidden: "until-found" as string | null,
      setAttribute(n: string, v: string) {
        if (n === "hidden") this.hidden = v;
      },
      removeAttribute(n: string) {
        if (n === "hidden") this.hidden = null;
      },
    };

    const secao = {
      dataset: { regExcSlug: slug, regExcNome: nome },
      querySelector(sel: string) {
        if (sel === "[data-reg-exc-catalogo]") return link;
        if (sel === '[data-reg-exc-painel="carros"]') return painelCarros;
        if (sel === '[data-reg-exc-painel="motos"]') return painelMotos;
        return null;
      },
      querySelectorAll(sel: string) {
        if (sel === "[data-reg-exc-aba]") return [abaCarros, abaMotos];
        if (sel === "[data-reg-exc-painel]") return [painelCarros, painelMotos];
        return [];
      },
      addEventListener() {
        /* beforematch — não exercitado aqui */
      },
    };

    const raiz = {
      querySelector(sel: string) {
        return sel === "[data-reg-exc]" ? secao : null;
      },
    };

    ligarExclusivosRegiao(raiz as unknown as HTMLElement);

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

  it("atualizarAtalhoCatalogoExclusivosRegiao é idempotente por tipo", () => {
    const link = {
      href: "",
      textContent: "",
      setAttribute(n: string, v: string) {
        if (n === "href") this.href = v;
      },
    };
    const secao = {
      dataset: { regExcSlug: "sudeste", regExcNome: "Sudeste" },
      querySelector(sel: string) {
        return sel === "[data-reg-exc-catalogo]" ? link : null;
      },
    };
    atualizarAtalhoCatalogoExclusivosRegiao(
      secao as unknown as HTMLElement,
      "motos",
    );
    expect(link.href).toBe(hashExclusivosRegiaoTipo("sudeste", "motos"));
    expect(link.textContent).toBe(
      rotuloAtalhoCatalogoExclusivosRegiao("motos", "Sudeste"),
    );
  });
});

describe("atalho Exclusivos na nav / bloco recolhido (região)", () => {
  it("expõe id e rótulo estáveis para a barra de seções", () => {
    expect(ID_EXCLUSIVOS_REGIAO).toBe("exclusivos-regiao");
    expect(ROTULO_NAV_EXCLUSIVOS_REGIAO).toBe("Exclusivos");
  });

  it("abrirBlocoPaiExclusivosRegiao abre details.lug-painel fechado", () => {
    const details = { open: false } as HTMLDetailsElement;
    const alvo = {
      id: ID_EXCLUSIVOS_REGIAO,
      closest: (sel: string) => (sel === "details.lug-painel" ? details : null),
    } as unknown as Element;

    expect(abrirBlocoPaiExclusivosRegiao(alvo)).toBe(true);
    expect(details.open).toBe(true);

    expect(abrirBlocoPaiExclusivosRegiao(alvo)).toBe(true);
    expect(details.open).toBe(true);
  });

  it("abrirBlocoPaiExclusivosRegiao devolve false sem ancestral recolhível", () => {
    const alvo = {
      id: ID_EXCLUSIVOS_REGIAO,
      closest: () => null,
    } as unknown as Element;
    expect(abrirBlocoPaiExclusivosRegiao(alvo)).toBe(false);
  });

  it("integração mínima: nav da região aponta para exclusivos-regiao", () => {
    const ux = ler("territorio-ux.ts");
    const ts = ler("regiao-exclusivos.ts");
    expect(ux).toContain(`id: "${ID_EXCLUSIVOS_REGIAO}"`);
    expect(ux).toContain(`rotulo: "${ROTULO_NAV_EXCLUSIVOS_REGIAO}"`);
    expect(ux).toContain("exclusivos-regiao");
    // Rolagem abre <details> ancestrais; helper dedica-se a details.lug-painel.
    expect(ts).toContain("details.lug-painel");
    expect(ts).toContain("abrirBlocoPaiExclusivosRegiao");
  });
});

describe("posição no ranking nacional das 5 regiões (carros ≠ motos)", () => {
  const rankingCarros = [
    { slug: "sudeste", unidades: 500, modelos: 40 }, // 1ª
    { slug: "sul", unidades: 200, modelos: 20 }, // 2ª
    { slug: "nordeste", unidades: 100, modelos: 15 }, // 3ª
    { slug: "centro-oeste", unidades: 100, modelos: 10 }, // 3ª (empate)
    { slug: "norte", unidades: 10, modelos: 2 }, // 5ª
  ];
  const rankingMotos = [
    { slug: "sudeste", unidades: 80, modelos: 8 }, // 1ª
    { slug: "sul", unidades: 40, modelos: 5 }, // 2ª
    { slug: "nordeste", unidades: 10, modelos: 2 }, // 3ª
  ];

  it("agregarRegioesRankingExclusivos: soma UFs nas 5 regiões e ordena", () => {
    const entradas = [
      { uf: "SP", unidades: 300, modelos: 20 }, // sudeste
      { uf: "rj", unidades: 200, modelos: 20 }, // sudeste
      { uf: "PR", unidades: 200, modelos: 20 }, // sul
      { uf: "BA", unidades: 0, modelos: 1 }, // ignorado
      { uf: "", unidades: 50, modelos: 1 }, // ignorado
      { uf: "XX", unidades: 50, modelos: 1 }, // UF inválida
    ];
    expect(agregarRegioesRankingExclusivos(entradas)).toEqual([
      { slug: "sudeste", unidades: 500, modelos: 40 },
      { slug: "sul", unidades: 200, modelos: 20 },
    ]);
  });

  it("calcula posição entre as 5 regiões; carros e motos nunca se misturam", () => {
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "sudeste", 500),
    ).toBe(1);
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "norte", 10),
    ).toBe(5);
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingMotos, "sudeste", 80),
    ).toBe(1);
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingMotos, "nordeste", 10),
    ).toBe(3);
    // Mesma região, abas distintas → posições distintas.
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "sul", 200),
    ).toBe(2);
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingMotos, "sul", 40),
    ).toBe(2);
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingMotos, "nordeste", 10),
    ).toBe(3);
  });

  it("empate de unidades: mesma posição (ranking de competição)", () => {
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "nordeste", 100),
    ).toBe(3);
    expect(
      calcularPosicaoRankingExclusivosRegiao(
        rankingCarros,
        "centro-oeste",
        100,
      ),
    ).toBe(3);
    // Norte: quatro regiões com mais unidades → 5ª (não 4ª).
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "norte", 10),
    ).toBe(5);
  });

  it("0 exclusivos ou slug fora do ranking: null (sem inventar)", () => {
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "sudeste", 0),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosRegiao(
        rankingCarros,
        "sudeste",
        Number.NaN,
      ),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "amazonia", 12),
    ).toBeNull();
    // Motos: norte existe em carros, mas não no ranking de motos.
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingMotos, "norte", 10),
    ).toBeNull();
    expect(
      calcularPosicaoRankingExclusivosRegiao(rankingCarros, "", 100),
    ).toBeNull();
  });

  it("texto pt-BR: carros ≠ motos (ordinal feminino)", () => {
    expect(textoPosicaoRankingExclusivosRegiao(1, "carros")).toBe(
      "1ª região do Brasil em carros exclusivos",
    );
    expect(textoPosicaoRankingExclusivosRegiao(2, "motos")).toBe(
      "2ª região do Brasil em motos exclusivas",
    );
    expect(textoPosicaoRankingExclusivosRegiao(null, "carros")).toBe("");
    expect(textoPosicaoRankingExclusivosRegiao(0, "motos")).toBe("");
    expect(textoPosicaoRankingExclusivosRegiao(Number.NaN, "carros")).toBe("");
  });

  it("HTML do contexto inclui ranking da aba certa sem misturar", () => {
    const htmlCarros = htmlContextoNacionalExclusivosRegiao("carros", 1);
    expect(htmlCarros).toContain("data-reg-exc-contexto");
    expect(htmlCarros).toContain("data-reg-exc-rank");
    expect(htmlCarros).toContain("1ª região do Brasil em carros exclusivos");
    expect(htmlCarros).not.toContain("motos");

    const htmlMotos = htmlContextoNacionalExclusivosRegiao("motos", 2);
    expect(htmlMotos).toContain("2ª região do Brasil em motos exclusivas");
    expect(htmlMotos).not.toContain("carros");

    expect(htmlContextoNacionalExclusivosRegiao("carros", null)).toBe("");
  });

  it("htmlExclusivosRegiao grava data-attrs de posição por aba", () => {
    const ranking = {
      carros: [
        item({
          marcaNome: "Bugatti",
          modeloNome: "Chiron",
          qtdRegiao: 10,
          totalBrasil: 1,
          tipo: "carros",
        }),
      ],
      motos: [
        item({
          marcaNome: "Ducati",
          modeloNome: "Monster",
          qtdRegiao: 5,
          totalBrasil: 2,
          tipo: "motos",
          categoria: "motos-exclusivas",
          rotuloCategoria: "Motos exclusivas",
        }),
      ],
    };
    const html = htmlExclusivosRegiao(ranking, "sudeste", "Sudeste", {
      posicoesRanking: { carros: 1, motos: 2 },
    });
    expect(html).toContain('data-reg-exc-pos-carros="1"');
    expect(html).toContain('data-reg-exc-pos-motos="2"');
    // Aba inicial = carros: ranking de carros na linha.
    expect(html).toContain("1ª região do Brasil em carros exclusivos");
    expect(html).toContain("data-reg-exc-rank");
    expect(html).not.toContain("motos exclusivas");
    expect(somarUnidadesExclusivosRegiao(ranking.carros)).toBe(10);
    expect(somarUnidadesExclusivosRegiao(ranking.motos)).toBe(5);
  });

  it("aplicarPosicoesRankingExclusivosRegiao atualiza contexto da aba", () => {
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
        if (sel === "[data-reg-exc-contexto]")
          return contextoHtml ? contextoEl : null;
        if (sel === ".reg-exc-aba-ativa[data-reg-exc-aba]")
          return { dataset: { regExcAba: "carros" } };
        if (sel === ".reg-exc-paineis") {
          return {
            insertAdjacentHTML(_pos: string, html: string) {
              contextoHtml = html;
            },
          };
        }
        if (sel === ".reg-exc-abas" || sel === ".reg-exc-unico") return null;
        if (sel === "[data-reg-exc-painel]") return null;
        return null;
      },
    };
    const raiz = {
      querySelector(sel: string) {
        return sel === "[data-reg-exc]" ? secao : null;
      },
    };

    aplicarPosicoesRankingExclusivosRegiao(raiz as unknown as HTMLElement, {
      carros: 1,
      motos: 2,
    });
    expect(dataset.regExcPosCarros).toBe("1");
    expect(dataset.regExcPosMotos).toBe("2");
    expect(contextoHtml).toContain("1ª região do Brasil em carros exclusivos");
    expect(contextoHtml).not.toContain("motos");

    atualizarContextoNacionalExclusivosRegiao(
      secao as unknown as HTMLElement,
      "motos",
    );
    expect(contextoHtml).toContain("2ª região do Brasil em motos exclusivas");
    expect(contextoHtml).not.toContain("carros");
  });
});

describe("CSS dedicado regiao-exclusivos", () => {
  it("módulo importa CSS próprio e não edita style.css", () => {
    const ts = ler("regiao-exclusivos.ts");
    const css = ler("regiao-exclusivos.css");
    const style = ler("style.css");
    expect(ts).toContain('import "./regiao-exclusivos.css"');
    expect(ts).not.toContain('import "./style.css"');
    expect(css).toContain(".reg-exc");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
    expect(css).toContain("360px");
    expect(css).toContain("64rem");
    expect(css).toContain("Carros exclusivos");
    expect(style).not.toContain(".reg-exc-abas");
  });

  it("CSS do filtro: layout, cancel nativo oculto, print e foco", () => {
    const css = ler("regiao-exclusivos.css");
    expect(css).toContain(".reg-exc-filtro");
    expect(css).toContain(".reg-exc-busca");
    expect(css).toContain(".reg-exc-busca-limpar");
    expect(css).toContain("::-webkit-search-cancel-button");
    expect(css).toContain(".reg-exc-vazio");
    expect(css).toMatch(
      /@media print[\s\S]*\.reg-exc-filtro\s*\{\s*display:\s*none\s*!important/,
    );
    expect(css).toContain("min-height: 44px");
  });

  it("CSS do atalho catálogo: centralizado e oculto na impressão", () => {
    const css = ler("regiao-exclusivos.css");
    expect(css).toContain(".reg-exc-acoes");
    expect(css).toMatch(/\.reg-exc-acoes\s*\{[^}]*text-align:\s*center/s);
    expect(css).toMatch(
      /@media print[\s\S]*\.reg-exc-acoes\s*\{\s*display:\s*none\s*!important/,
    );
  });

  it("CSS do contexto nacional: limpo, 64rem, escuro, print e 360px", () => {
    const css = ler("regiao-exclusivos.css");
    expect(css).toContain(".reg-exc-contexto");
    expect(css).toContain(".reg-exc-ctx-rank");
    expect(css).toMatch(
      /\.reg-exc-contexto\s*\{[^}]*max-width:\s*min\(100%,\s*64rem\)/s,
    );
    expect(css).toMatch(/\.reg-exc-contexto\s*\{[^}]*text-align:\s*center/s);
    expect(css).toMatch(
      /@media print[\s\S]*\.reg-exc-contexto\s*\{\s*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*\.reg-exc-contexto/,
    );
  });

  it("integração mínima em pagina-regiao-estado (#/regiao)", () => {
    const pag = ler("pagina-regiao-estado.ts");
    expect(pag).toContain("htmlExclusivosRegiao");
    expect(pag).toContain("rankingExclusivosRegiao");
    expect(pag).toContain("ligarExclusivosRegiao");
    expect(pag).toContain("somarUnidadesExclusivosRegiao");
    expect(pag).toContain("aplicarPosicoesRankingExclusivosRegiao");
    expect(pag).toContain("calcularPosicaoRankingExclusivosRegiao");
    expect(pag).toContain("agregarRegioesRankingExclusivos");
    expect(pag).toContain("rankingCidadesExclusivos");
    expect(pag).toContain('from "./regiao-exclusivos"');
    expect(pag).toContain(
      "htmlExclusivosRegiao(rankingExcRegiao, lugar.chave, lugar.nome)",
    );
  });
});
