import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hashComparar } from "./comparar";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  ARIA_BREADCRUMB_DESTAQUES,
  ARIA_DESCOBERTA_DESTAQUES,
  atalhosDescobertaDestaques,
  filtrarRecordesPorRegiao,
  HASH_DESTAQUES_EXCLUSIVOS_CARROS,
  HASH_DESTAQUES_EXCLUSIVOS_MOTOS,
  HASH_INICIO_DESTAQUES,
  HASH_MAPA_DESTAQUES,
  HASH_RANKING_DESTAQUES,
  htmlBarraDescobertaDestaques,
  htmlBreadcrumbDestaques,
  htmlDescobertaDestaques,
  htmlOrientacaoDestaques,
  ID_DST_DESCOBERTA,
  liderRecordePorRegiao,
  listarModelosExclusivosParaSorteio,
  PILULAS_REGIAO_DESTAQUES,
  sortearCidadeDestaques,
  sortearExclusivoDestaques,
  type ModeloExclusivoParaSorteio,
} from "./destaques-descoberta";
import type { RecordeMunicipio } from "./destaques";
import type { IndiceMM, Marca, Modelo } from "./mm";
import { REGIOES } from "./regiao-estado-base";
import { HASH_DESTAQUES, HASH_PESQUISA } from "./rotas";

function recorde(
  parcial: Partial<RecordeMunicipio> &
    Pick<RecordeMunicipio, "codigo" | "nome" | "uf" | "valor">,
): RecordeMunicipio {
  return {
    total: parcial.total ?? 1000,
    populacao: parcial.populacao ?? 50_000,
    ...parcial,
  };
}

function rngFixo(...vals: number[]): () => number {
  let i = 0;
  return () => {
    const v = vals[i] ?? vals[vals.length - 1] ?? 0;
    i += 1;
    return v;
  };
}

describe("PILULAS_REGIAO_DESTAQUES", () => {
  it("lista Brasil + 5 regiões na ordem IBGE", () => {
    expect(PILULAS_REGIAO_DESTAQUES.map((p) => p.rotulo)).toEqual([
      "Brasil",
      "Norte",
      "Nordeste",
      "Sudeste",
      "Sul",
      "Centro-Oeste",
    ]);
    expect(PILULAS_REGIAO_DESTAQUES[0]?.slug).toBeNull();
    expect(PILULAS_REGIAO_DESTAQUES.slice(1).map((p) => p.slug)).toEqual(
      REGIOES.map((r) => r.slug),
    );
  });
});

describe("filtrarRecordesPorRegiao", () => {
  const lista = [
    recorde({ codigo: "3550308", nome: "São Paulo", uf: "SP", valor: 10 }),
    recorde({ codigo: "4106902", nome: "Curitiba", uf: "PR", valor: 9 }),
    recorde({ codigo: "2304400", nome: "Fortaleza", uf: "CE", valor: 8 }),
    recorde({ codigo: "1302603", nome: "Manaus", uf: "AM", valor: 7 }),
    recorde({ codigo: "5208707", nome: "Goiânia", uf: "GO", valor: 6 }),
  ];

  it("Brasil (null) devolve todos", () => {
    expect(filtrarRecordesPorRegiao(lista, null)).toHaveLength(5);
    expect(filtrarRecordesPorRegiao(lista, "")).toHaveLength(5);
  });

  it("filtra por Grande Região sem inventar dados", () => {
    expect(filtrarRecordesPorRegiao(lista, "sul").map((r) => r.uf)).toEqual([
      "PR",
    ]);
    expect(
      filtrarRecordesPorRegiao(lista, "sudeste").map((r) => r.nome),
    ).toEqual(["São Paulo"]);
    expect(
      filtrarRecordesPorRegiao(lista, "nordeste").map((r) => r.uf),
    ).toEqual(["CE"]);
    expect(filtrarRecordesPorRegiao(lista, "norte").map((r) => r.uf)).toEqual([
      "AM",
    ]);
    expect(
      filtrarRecordesPorRegiao(lista, "centro-oeste").map((r) => r.uf),
    ).toEqual(["GO"]);
  });

  it("slug desconhecido devolve lista vazia", () => {
    expect(filtrarRecordesPorRegiao(lista, "atlantida")).toEqual([]);
  });

  it("liderRecordePorRegiao pega o primeiro do filtro", () => {
    expect(liderRecordePorRegiao(lista, "sul")?.nome).toBe("Curitiba");
    expect(liderRecordePorRegiao(lista, null)?.nome).toBe("São Paulo");
    expect(liderRecordePorRegiao([], "sul")).toBeNull();
  });
});

describe("sortearCidadeDestaques", () => {
  const mun = [
    { codigo: "1100015", nome: "A" },
    { codigo: "3550308", nome: "B" },
    { codigo: "3304557", nome: "C" },
  ];

  it("é determinístico com RNG injetável", () => {
    expect(sortearCidadeDestaques(mun, undefined, rngFixo(0))?.codigo).toBe(
      "1100015",
    );
    expect(sortearCidadeDestaques(mun, undefined, rngFixo(0.99))?.codigo).toBe(
      "3304557",
    );
  });

  it("não repete o último quando há alternativa", () => {
    for (let i = 0; i < 20; i++) {
      const s = sortearCidadeDestaques(mun, "3550308", rngFixo(i / 20));
      expect(s?.codigo).not.toBe("3550308");
    }
  });
});

describe("sortearExclusivoDestaques (carros × motos)", () => {
  const carros: ModeloExclusivoParaSorteio[] = [
    {
      chave: "ferrari/488",
      nome: "Ferrari 488",
      marcaSlug: "ferrari",
      modeloSlug: "488",
    },
    {
      chave: "lamborghini/huracan",
      nome: "Lamborghini Huracán",
      marcaSlug: "lamborghini",
      modeloSlug: "huracan",
    },
    {
      chave: "ferrari/" + SLUG_SEM_MODELO_INFORMADO,
      nome: "Ferrari " + NOME_SEM_MODELO_INFORMADO,
      marcaSlug: "ferrari",
      modeloSlug: SLUG_SEM_MODELO_INFORMADO,
    },
  ];

  const motos: ModeloExclusivoParaSorteio[] = [
    {
      chave: "ducati/panigale",
      nome: "Ducati Panigale",
      marcaSlug: "ducati",
      modeloSlug: "panigale",
    },
    {
      chave: "harley-davidson/sportster",
      nome: "Harley-Davidson Sportster",
      marcaSlug: "harley-davidson",
      modeloSlug: "sportster",
    },
  ];

  it("nunca sorteia Sem modelo informado", () => {
    for (let i = 0; i < 30; i++) {
      const s = sortearExclusivoDestaques(carros, undefined, () => i / 30);
      expect(s).not.toBeNull();
      expect(s!.modeloSlug).not.toBe(SLUG_SEM_MODELO_INFORMADO);
      expect(s!.nome).not.toContain(NOME_SEM_MODELO_INFORMADO);
    }
  });

  it("mantém carros e motos separados", () => {
    const soCarro = sortearExclusivoDestaques(carros, undefined, rngFixo(0));
    const soMoto = sortearExclusivoDestaques(motos, undefined, rngFixo(0));
    expect(soCarro?.marcaSlug).toBe("ferrari");
    expect(soMoto?.marcaSlug).toBe("ducati");
    expect(soCarro?.chave).not.toEqual(soMoto?.chave);
    // Lista só de carros nunca devolve moto.
    expect(
      sortearExclusivoDestaques(carros, undefined, rngFixo(0.5))?.marcaSlug,
    ).not.toBe("ducati");
  });

  it("evita repetir a última chave quando há opção", () => {
    const s = sortearExclusivoDestaques(carros, "ferrari/488", rngFixo(0));
    expect(s?.chave).toBe("lamborghini/huracan");
  });

  it("devolve null se só restar Sem modelo informado", () => {
    expect(
      sortearExclusivoDestaques([
        {
          chave: "x/" + SLUG_SEM_MODELO_INFORMADO,
          nome: NOME_SEM_MODELO_INFORMADO,
          marcaSlug: "x",
          modeloSlug: SLUG_SEM_MODELO_INFORMADO,
        },
      ]),
    ).toBeNull();
  });
});

describe("listarModelosExclusivosParaSorteio", () => {
  function indiceStub(): IndiceMM {
    const marcas: Marca[] = [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo",
        total: 10,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Ducati",
        slug: "ducati",
        grupo: "veiculo",
        total: 8,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "VW",
        slug: "vw",
        grupo: "veiculo",
        total: 1000,
        arquivo: 0,
      },
    ];
    const modelos: Modelo[] = [
      {
        id: 0,
        marca: 0,
        nome: "488",
        slug: "488",
        grupo: "veiculo",
        total: 5,
      },
      {
        id: 1,
        marca: 0,
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: SLUG_SEM_MODELO_INFORMADO,
        grupo: "veiculo",
        total: 99,
      },
      {
        id: 2,
        marca: 1,
        nome: "Panigale",
        slug: "panigale",
        grupo: "veiculo",
        total: 4,
      },
      {
        id: 3,
        marca: 2,
        nome: "Gol",
        slug: "gol",
        grupo: "veiculo",
        total: 500,
      },
    ];
    return {
      mes: "2026-01",
      marcas,
      modelos,
      anos: null,
      semAno: 0,
      pedacos: {},
      idadeMinima: 0,
      fonte: {
        fonte: "t",
        pagina: "t",
        arquivo: "t",
        url: "t",
        modificado_utc: null,
        total_arquivo: 0,
        sem_municipio: 0,
        total_municipios: 0,
        total_por_tipo: 0,
        diferenca_por_tipo: 0,
        marca_modelo_sem_informacao: 0,
      },
    };
  }

  it("separa carros e motos e omite Sem modelo informado", () => {
    const indice = indiceStub();
    const carros = listarModelosExclusivosParaSorteio(indice, "carros");
    const motos = listarModelosExclusivosParaSorteio(indice, "motos");
    expect(carros.map((c) => c.chave)).toEqual(["ferrari/488"]);
    expect(motos.map((m) => m.chave)).toEqual(["ducati/panigale"]);
    for (const m of [...carros, ...motos]) {
      expect(m.modeloSlug).not.toBe(SLUG_SEM_MODELO_INFORMADO);
      expect(m.nome).not.toContain(NOME_SEM_MODELO_INFORMADO);
    }
    const chavesCarro = new Set(carros.map((c) => c.chave));
    for (const m of motos) expect(chavesCarro.has(m.chave)).toBe(false);
  });
});

describe("breadcrumb Início › Destaques", () => {
  it("emite Início › Destaques com aria-label e aria-current", () => {
    expect(HASH_INICIO_DESTAQUES).toBe("#/");
    const html = htmlBreadcrumbDestaques();
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_DESTAQUES}"`);
    expect(html).toContain("data-dst-breadcrumb");
    expect(html).toContain(`href="${HASH_INICIO_DESTAQUES}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain(`href="${HASH_DESTAQUES}"`);
    expect(html).toContain(">Destaques</a>");
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(
      new RegExp(`href="${HASH_DESTAQUES}"[^>]*aria-current="page"`),
    );
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Destaques"));
    // Início sem aria-current (volta ao mapa com 1 clique).
    expect(html).toMatch(
      new RegExp(`href="${HASH_INICIO_DESTAQUES}"(?![^>]*aria-current)`),
    );
  });
});

describe("atalhos de descoberta (Mapa · Rankings · exclusivos separados)", () => {
  it("lista Mapa, Rankings, Carros exclusivos, Motos exclusivas, Comparar, Pesquisar", () => {
    const itens = atalhosDescobertaDestaques();
    expect(itens.map((a) => a.rotulo)).toEqual([
      "Mapa",
      "Rankings",
      "Carros exclusivos",
      "Motos exclusivas",
      "Comparar",
      "Pesquisar",
    ]);
    expect(itens[0]?.href).toBe(HASH_MAPA_DESTAQUES);
    expect(itens[1]?.href).toBe(HASH_RANKING_DESTAQUES);
    expect(itens[2]?.href).toBe(HASH_DESTAQUES_EXCLUSIVOS_CARROS);
    expect(itens[3]?.href).toBe(HASH_DESTAQUES_EXCLUSIVOS_MOTOS);
    expect(itens[4]?.href).toBe(hashComparar([]));
    expect(itens[5]?.href).toBe(HASH_PESQUISA);
    // Carros e motos sempre em hashes distintos.
    expect(HASH_DESTAQUES_EXCLUSIVOS_CARROS).toBe("#/exclusivos");
    expect(HASH_DESTAQUES_EXCLUSIVOS_MOTOS).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(HASH_DESTAQUES_EXCLUSIVOS_CARROS).not.toBe(
      HASH_DESTAQUES_EXCLUSIVOS_MOTOS,
    );
  });

  it("htmlDescobertaDestaques separa carros × motos e expõe aria-label", () => {
    const html = htmlDescobertaDestaques();
    expect(html).toContain(`id="${ID_DST_DESCOBERTA}"`);
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_DESTAQUES}"`);
    expect(html).toContain("Explorar");
    expect(html).toContain(">Mapa</a>");
    expect(html).toContain(">Rankings</a>");
    expect(html).toContain(">Carros exclusivos</a>");
    expect(html).toContain(">Motos exclusivas</a>");
    expect(html).toContain(">Comparar</a>");
    expect(html).toContain(">Pesquisar</a>");
    expect(html).toContain(`href="${HASH_DESTAQUES_EXCLUSIVOS_CARROS}"`);
    expect(html).toContain(`href="${HASH_DESTAQUES_EXCLUSIVOS_MOTOS}"`);
    expect(html.indexOf("Carros exclusivos")).toBeLessThan(
      html.indexOf("Motos exclusivas"),
    );
    // Nunca um único atalho misturando os dois grupos.
    expect(html).not.toMatch(/Carros e motos exclusiv/i);
    expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
  });

  it("htmlOrientacaoDestaques junta breadcrumb + atalhos sem blocos pesados", () => {
    const html = htmlOrientacaoDestaques();
    expect(html).toContain('class="dst-orientacao"');
    expect(html).toContain("data-dst-breadcrumb");
    expect(html).toContain(`id="${ID_DST_DESCOBERTA}"`);
    expect(html.indexOf("data-dst-breadcrumb")).toBeLessThan(
      html.indexOf(ID_DST_DESCOBERTA),
    );
    expect(html).toContain(">Início</a>");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">Carros exclusivos</a>");
    expect(html).toContain(">Motos exclusivas</a>");
    expect(html).not.toContain("lug-migalhas");
    expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
  });
});

describe("htmlBarraDescobertaDestaques", () => {
  it("renderiza Surpreenda-me com Me Surpreenda e os três atalhos", () => {
    const html = htmlBarraDescobertaDestaques({
      temSurpresa: true,
      temCidade: true,
      temCarro: true,
      temMoto: false,
    });
    expect(html).toContain("Surpreenda-me");
    expect(html).toContain("data-dst-me-surpreenda");
    expect(html).toContain("Me Surpreenda");
    expect(html).toContain("Outros sorteios");
    expect(html).toContain("dst-descoberta-acoes");
    expect(html).toContain("data-dst-cidade-aleatoria");
    expect(html).toContain("Cidade aleatória");
    expect(html).toContain("data-dst-carro-exclusivo-aleatorio");
    expect(html).toContain("Carro exclusivo aleatório");
    expect(html).toContain("data-dst-moto-exclusiva-aleatoria");
    expect(html).toContain("Moto exclusiva aleatória");
    expect(html).toMatch(/data-dst-moto-exclusiva-aleatoria[^>]*\sdisabled/);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain(
      'aria-label="Abrir uma curiosidade aleatória dos destaques (cidade, modelo ou exclusivo)"',
    );
    expect(html).toContain(
      'aria-label="Abrir um carro exclusivo aleatório (sem misturar motos)"',
    );
    expect(html).not.toMatch(
      /data-dst-carro-exclusivo-aleatorio[^>]*\sdisabled/,
    );
    expect(html.indexOf("data-dst-me-surpreenda")).toBeLessThan(
      html.indexOf("data-dst-cidade-aleatoria"),
    );
  });

  it("CSS moderno cobre orientação, foco, dark, mobile 360px, motion e print", () => {
    const css = readFileSync(
      new URL("./destaques-ux-moderno.css", import.meta.url),
      "utf8",
    );
    const fonte = readFileSync(
      new URL("./destaques-descoberta.ts", import.meta.url),
      "utf8",
    );
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./destaques-ux-moderno.css"');
    expect(fonte).toContain("htmlOrientacaoDestaques");
    expect(fonte).toContain("htmlBreadcrumbDestaques");
    expect(pagina).toContain("htmlOrientacaoDestaques");
    expect(css).toContain(".dst-orientacao");
    expect(css).toContain(".dst-breadcrumb");
    expect(css).toContain(".dst-descoberta-nav");
    expect(css).toContain(".dst-descoberta-atalho");
    expect(css).toContain("max-width: min(64rem, 100%)");
    expect(css).toContain(".dst-descoberta-btn");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.dst-descoberta-nav/);
    expect(css).toMatch(/@media print[\s\S]*?\.dst-descoberta/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("font-variant-numeric: tabular-nums");
  });
});
