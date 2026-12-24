import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  CRITERIO_RANKING_EXCLUSIVOS_MUNICIPIO,
  ID_EXCLUSIVOS_CIDADE,
  ROTULO_NAV_EXCLUSIVOS_MUNICIPIO,
  TOP_EXCLUSIVOS_MUNICIPIO,
  abrirBlocoPaiExclusivosMunicipio,
  compararExclusivosMunicipio,
  hashExclusivosMunicipio,
  htmlExclusivosMunicipio,
  ordenarExclusivosMunicipio,
  rankingExclusivosMunicipio,
  secaoExclusivosMunicipio,
  type ItemExclusivoMunicipio,
} from "./municipio-exclusivos";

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
    const html = htmlExclusivosMunicipio(ranking, "3550308");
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
    expect(html).toContain("cidade=3550308");
    expect(html).toContain("cat=motos-exclusivas");
  });

  it("com um só tipo: rótulo claro sem aba vazia", () => {
    const indice = indiceFake();
    const ranking = rankingExclusivosMunicipio(indice, [{ modelo: 5, qtd: 1 }]);
    const html = htmlExclusivosMunicipio(ranking, "4106902");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`id="${ID_EXCLUSIVOS_CIDADE}"`);
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('data-mun-exc-painel="motos"');
    expect(html).toContain("Só nesta cidade");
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
  });

  it("vazio devolve string vazia", () => {
    expect(htmlExclusivosMunicipio({ carros: [], motos: [] }, "1")).toBe("");
  });
});

describe("hashExclusivosMunicipio", () => {
  it("mantém carros e motos em hashes separados", () => {
    const carros = hashExclusivosMunicipio("3550308", "carros");
    const motos = hashExclusivosMunicipio("3550308", "motos");
    expect(carros).toContain("cidade=3550308");
    expect(carros).not.toContain("motos-exclusivas");
    expect(motos).toContain("cidade=3550308");
    expect(motos).toContain("cat=motos-exclusivas");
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

  it("integração mínima em municipio-mm", () => {
    const mm = ler("municipio-mm.ts");
    expect(mm).toContain("secaoExclusivosMunicipio");
    expect(mm).toContain("ligarExclusivosMunicipio");
    expect(mm).toContain('from "./municipio-exclusivos"');
  });
});
