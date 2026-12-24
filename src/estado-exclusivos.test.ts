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
  comPosicaoExclusivosEstado,
  compararExclusivosEstado,
  filtrarExclusivosEstado,
  hashExclusivosEstadoTipo,
  htmlCampoFiltroExclusivosEstado,
  htmlExclusivosEstado,
  htmlResultadoFiltroExclusivosEstado,
  htmlVazioFiltroExclusivosEstado,
  mostrarFiltroExclusivosEstado,
  ordenarExclusivosEstado,
  rankingExclusivosEstado,
  secaoExclusivosEstado,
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
    const html = htmlExclusivosEstado(ranking, "SP");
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
    expect(html).toContain("uf=sp");
    expect(html).toContain("cat=motos-exclusivas");
    expect(html).toContain("neste estado");
  });

  it("com um só tipo: rótulo claro sem aba vazia", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosEstado(indice, [{ modelo: 5, qtd: 1 }]);
    const html = htmlExclusivosEstado(ranking, "PR");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`id="${ID_EXCLUSIVOS_ESTADO}"`);
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('data-est-exc-painel="motos"');
    expect(html).toContain("Só neste estado");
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
});

describe("hashExclusivosEstadoTipo", () => {
  it("mantém carros e motos em hashes separados", () => {
    const carros = hashExclusivosEstadoTipo("SP", "carros");
    const motos = hashExclusivosEstadoTipo("SP", "motos");
    expect(carros).toContain("uf=sp");
    expect(carros).not.toContain("motos-exclusivas");
    expect(motos).toContain("uf=sp");
    expect(motos).toContain("cat=motos-exclusivas");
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

  it("integração mínima em pagina-regiao-estado (só #/estado)", () => {
    const pag = ler("pagina-regiao-estado.ts");
    expect(pag).toContain("htmlExclusivosEstado");
    expect(pag).toContain("rankingExclusivosEstado");
    expect(pag).toContain("ligarExclusivosEstado");
    expect(pag).toContain('from "./estado-exclusivos"');
  });
});
