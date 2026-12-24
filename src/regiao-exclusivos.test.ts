import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  CRITERIO_RANKING_EXCLUSIVOS_REGIAO,
  ID_EXCLUSIVOS_REGIAO,
  ROTULO_NAV_EXCLUSIVOS_REGIAO,
  TOP_EXCLUSIVOS_REGIAO,
  abrirBlocoPaiExclusivosRegiao,
  compararExclusivosRegiao,
  hashExclusivosRegiaoTipo,
  htmlExclusivosRegiao,
  ordenarExclusivosRegiao,
  rankingExclusivosRegiao,
  secaoExclusivosRegiao,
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
    const html = htmlExclusivosRegiao(ranking, "sul");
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
    expect(html).toContain("regiao=sul");
    expect(html).toContain("cat=motos-exclusivas");
    expect(html).toContain("nesta região");
    expect(html).toContain("PR");
  });

  it("com um só tipo: rótulo claro sem aba vazia", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosRegiao(indice, [{ modelo: 5, qtd: 1 }]);
    const html = htmlExclusivosRegiao(ranking, "sudeste");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`id="${ID_EXCLUSIVOS_REGIAO}"`);
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('data-reg-exc-painel="motos"');
    expect(html).toContain("Só nesta região");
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
  });

  it("vazio devolve string vazia", () => {
    expect(htmlExclusivosRegiao({ carros: [], motos: [] }, "sul")).toBe("");
  });
});

describe("hashExclusivosRegiaoTipo", () => {
  it("mantém carros e motos em hashes separados", () => {
    const carros = hashExclusivosRegiaoTipo("Sul", "carros");
    const motos = hashExclusivosRegiaoTipo("sul", "motos");
    expect(carros).toContain("regiao=sul");
    expect(carros).not.toContain("motos-exclusivas");
    expect(motos).toContain("regiao=sul");
    expect(motos).toContain("cat=motos-exclusivas");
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

  it("integração mínima em pagina-regiao-estado (#/regiao)", () => {
    const pag = ler("pagina-regiao-estado.ts");
    expect(pag).toContain("secaoExclusivosRegiao");
    expect(pag).toContain("ligarExclusivosRegiao");
    expect(pag).toContain('from "./regiao-exclusivos"');
  });
});
