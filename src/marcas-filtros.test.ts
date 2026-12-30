import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NOME_SEM_MODELO_INFORMADO } from "./dados-mm";
import {
  ATALHOS_DESCOBERTA_MARCAS,
  aplicarAtalhoDescobertaMarcas,
  atalhoDescobertaMarcasAtivo,
  htmlChipsDescobertaMarcas,
} from "./marcas-filtros";
import {
  ESTADO_MM_PADRAO,
  hashRankingMM,
  montarRankingMM,
  type ItemRankingMM,
} from "./ranking-mm";
import { controlesMM } from "./ranking-mm-vista";

const e = (
  p: Partial<typeof ESTADO_MM_PADRAO> = {},
): typeof ESTADO_MM_PADRAO => ({
  ...ESTADO_MM_PADRAO,
  tipo: "marcas",
  ...p,
});

describe("atalhos de descoberta de marcas", () => {
  it("expõe as quatro opções na ordem pedida", () => {
    expect(ATALHOS_DESCOBERTA_MARCAS.map((a) => a.rotulo)).toEqual([
      "Todas",
      "Mais emplacadas",
      "Carros exclusivos",
      "Motos exclusivas",
    ]);
  });

  it("detecta o chip ativo sem misturar carros e motos", () => {
    expect(atalhoDescobertaMarcasAtivo(e())).toBe("mais-emplacadas");
    expect(
      atalhoDescobertaMarcasAtivo(e({ ordenarPor: "nome", ordem: "asc" })),
    ).toBe("todas");
    expect(atalhoDescobertaMarcasAtivo(e({ exclusivas: "carros" }))).toBe(
      "carros",
    );
    expect(atalhoDescobertaMarcasAtivo(e({ exclusivas: "motos" }))).toBe(
      "motos",
    );
    // Exclusivas vencem a ordenação
    expect(
      atalhoDescobertaMarcasAtivo(
        e({ exclusivas: "carros", ordenarPor: "nome", ordem: "asc" }),
      ),
    ).toBe("carros");
    expect(
      atalhoDescobertaMarcasAtivo(
        e({ exclusivas: "motos", ordenarPor: "qtd", ordem: "desc" }),
      ),
    ).toBe("motos");
  });

  it("aplica atalhos: Todas A–Z, Mais emplacadas por frota, exclusivas separadas", () => {
    const base = e({ q: "ferr", comModelo: true, min: 1000 });
    const todas = aplicarAtalhoDescobertaMarcas(base, "todas");
    expect(todas).toMatchObject({
      tipo: "marcas",
      exclusivas: false,
      ordenarPor: "nome",
      ordem: "asc",
      q: "ferr",
      comModelo: true,
      min: null,
    });

    const frota = aplicarAtalhoDescobertaMarcas(base, "mais-emplacadas");
    expect(frota).toMatchObject({
      tipo: "marcas",
      exclusivas: false,
      ordenarPor: "qtd",
      ordem: "desc",
    });

    const carros = aplicarAtalhoDescobertaMarcas(base, "carros");
    const motos = aplicarAtalhoDescobertaMarcas(base, "motos");
    expect(carros.exclusivas).toBe("carros");
    expect(motos.exclusivas).toBe("motos");
    expect(carros.exclusivas).not.toBe(motos.exclusivas);
    expect(hashRankingMM(null, carros)).toContain("exclusivas=1");
    expect(hashRankingMM(null, motos)).toContain("exclusivas=motos");
    expect(hashRankingMM(null, carros)).not.toContain("exclusivas=motos");
  });

  it("html dos chips marca o ativo e some fora da aba marcas", () => {
    const html = htmlChipsDescobertaMarcas(e(), null);
    expect(html).toContain("Todas");
    expect(html).toContain("Mais emplacadas");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain("cat-mm-filtro-chips");
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("Mais emplacadas");
    expect(htmlChipsDescobertaMarcas(e({ tipo: "modelos" }), null)).toBe("");
    expect(htmlChipsDescobertaMarcas(e({ tipo: null }), null)).toBe("");
  });
});

describe("separação estrita carros exclusivos × motos exclusivas", () => {
  const marcasExc: ItemRankingMM[] = [
    { id: 0, nome: "Volkswagen", chave: "volkswagen", qtd: 9000 },
    { id: 1, nome: "Ferrari", chave: "ferrari", qtd: 80 },
    { id: 2, nome: "Porsche", chave: "porsche", qtd: 400 },
    { id: 3, nome: "Ducati", chave: "ducati", qtd: 120 },
    { id: 4, nome: "Harley-Davidson", chave: "harley-davidson", qtd: 90 },
    {
      id: 5,
      nome: NOME_SEM_MODELO_INFORMADO,
      chave: "fiat/sem-modelo-informado",
      qtd: 50,
    },
  ];

  it("atalho carros não inclui motos; atalho motos não inclui carros", () => {
    const estCarros = aplicarAtalhoDescobertaMarcas(e(), "carros");
    const estMotos = aplicarAtalhoDescobertaMarcas(e(), "motos");
    const carros = montarRankingMM(
      marcasExc,
      estCarros,
      null,
      "marcas",
    ).linhas.map((l) => l.chave);
    const motos = montarRankingMM(
      marcasExc,
      estMotos,
      null,
      "marcas",
    ).linhas.map((l) => l.chave);

    expect(carros).toContain("ferrari");
    expect(carros).toContain("porsche");
    expect(carros).not.toContain("ducati");
    expect(carros).not.toContain("harley-davidson");

    expect(motos).toContain("ducati");
    expect(motos).toContain("harley-davidson");
    expect(motos).not.toContain("ferrari");
    expect(motos).not.toContain("porsche");

    // Nunca somar os dois conjuntos no mesmo filtro
    expect(carros.some((c) => motos.includes(c))).toBe(false);
  });

  it('com_modelo ignora "Sem modelo informado" nos filtros de exclusivas', () => {
    const modelos: ItemRankingMM[] = [
      {
        id: 0,
        nome: `Ferrari ${NOME_SEM_MODELO_INFORMADO}`,
        chave: "ferrari/sem-modelo-informado",
        qtd: 50,
      },
      { id: 1, nome: "Ferrari 458", chave: "ferrari/458", qtd: 40 },
      { id: 2, nome: "Ducati Panigale", chave: "ducati/panigale", qtd: 30 },
    ];
    const carros = montarRankingMM(
      modelos,
      {
        ...ESTADO_MM_PADRAO,
        tipo: "modelos",
        exclusivas: "carros",
        comModelo: true,
      },
      null,
      "modelos",
    ).linhas;
    expect(carros.map((l) => l.chave)).toEqual(["ferrari/458"]);
    expect(carros.some((l) => l.nome.includes(NOME_SEM_MODELO_INFORMADO))).toBe(
      false,
    );
    expect(carros.some((l) => l.chave.startsWith("ducati/"))).toBe(false);

    const motos = montarRankingMM(
      modelos,
      {
        ...ESTADO_MM_PADRAO,
        tipo: "modelos",
        exclusivas: "motos",
        comModelo: true,
      },
      null,
      "modelos",
    ).linhas;
    expect(motos.map((l) => l.chave)).toEqual(["ducati/panigale"]);
    expect(motos.some((l) => l.chave.startsWith("ferrari/"))).toBe(false);
  });
});

describe("controlesMM expõe chips na aba marcas", () => {
  it("renderiza chips só em tipo=marcas e preserva CSS 64rem/print", () => {
    const marcas = controlesMM(e(), null);
    expect(marcas).toContain("Todas");
    expect(marcas).toContain("Mais emplacadas");
    expect(marcas).toContain("Carros exclusivos");
    expect(marcas).toContain("Motos exclusivas");
    expect(marcas).toContain("cat-mm-filtro-chips");

    const modelos = controlesMM(e({ tipo: "modelos" }), null);
    expect(modelos).not.toContain("Mais emplacadas");

    const css = readFileSync(
      new URL("./mm-ranking-ux-moderno.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(".cat-mm-filtro-chips.mm-ranking-ux");
    expect(css).toContain("@media print");
    expect(css).toMatch(/64rem|max-width:\s*100%/);
    expect(css).toContain('data-tema="escuro"');
  });

  it("chips Carros/Motos exclusivas mantêm o popover Filtros fechado", () => {
    for (const atalho of [
      "carros",
      "motos",
      "todas",
      "mais-emplacadas",
    ] as const) {
      const html = controlesMM(
        aplicarAtalhoDescobertaMarcas(e(), atalho),
        null,
      );
      // Popover só abre no clique em "Filtros" — nunca via chip rápido.
      expect(html).not.toMatch(/<details class="rm-filtros[^"]*" open\b/);
      expect(html).toContain("rm-filtros-botao");
      expect(html).toContain(">Filtros</span>");
      // Demais chips continuam no markup (fora do details), acessíveis.
      expect(html).toContain("cat-mm-filtro-chips");
      expect(html).toContain("Todas");
      expect(html).toContain("Mais emplacadas");
      expect(html).toContain("Carros exclusivos");
      expect(html).toContain("Motos exclusivas");
      // Chips ficam depois do painel (não cobertos pelo corpo aberto).
      const iPainel = html.indexOf("rm-filtros-painel-mm");
      const iChips = html.indexOf("cat-mm-filtro-chips");
      expect(iPainel).toBeGreaterThan(-1);
      expect(iChips).toBeGreaterThan(iPainel);
    }
    // Badge de exclusivas permanece; só o atributo open some.
    const comExclusivas = controlesMM(
      aplicarAtalhoDescobertaMarcas(e(), "carros"),
      null,
    );
    expect(comExclusivas).toContain("rm-filtros-badge");
    expect(comExclusivas).toContain("rm-filtros-ativos");
  });
});
