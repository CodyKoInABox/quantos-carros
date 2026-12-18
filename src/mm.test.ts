import { describe, expect, it } from "vitest";
import { hashCompararMM } from "./comparar-mm-rotas";
import {
  agruparAnos,
  decodificarLugar,
  desfazerDelta,
  destaquesLocais,
  marcasVizinhas,
  modelosPorteParecido,
  outrosModelosDaMarca,
  pedacoDoMunicipio,
  razaoParticipacao,
  resumirAnos,
  somarHistogramas,
  somarPorMarca,
  textoRazao,
} from "./mm";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";

function marca(
  parcial: Pick<Marca, "id" | "nome" | "slug" | "grupo" | "total">,
): Marca {
  return { arquivo: -1, ...parcial };
}

function modelo(
  parcial: Pick<Modelo, "id" | "marca" | "nome" | "slug" | "grupo" | "total">,
): Modelo {
  return parcial;
}

function indiceCom(marcas: Marca[], modelos: Modelo[] = []): IndiceMM {
  return {
    mes: "2026-01",
    marcas,
    modelos,
    anos: null,
    semAno: 0,
    pedacos: {},
    idadeMinima: 10,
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

describe("decodificação", () => {
  it("desfaz delta", () => {
    expect(desfazerDelta([3, 1, 4])).toEqual([3, 4, 8]);
    expect(desfazerDelta([])).toEqual([]);
  });

  it("acha o pedaço pelo primeiro código", () => {
    const inicios = ["3500105", "3520000", "3540000"];
    expect(pedacoDoMunicipio(inicios, "3500105")).toBe(0);
    expect(pedacoDoMunicipio(inicios, "3519999")).toBe(0);
    expect(pedacoDoMunicipio(inicios, "3520000")).toBe(1);
    expect(pedacoDoMunicipio(inicios, "3599999")).toBe(2);
  });

  it("lê idades esparsas só para modelos com o mínimo", () => {
    const l = decodificarLugar(
      { m: [0, 2, 1], q: [50, 3, 12], i: [85, -1], a: [2020, 1, 2], s: 4 },
      10,
    );
    expect(l.modelos).toEqual([
      { modelo: 0, qtd: 50, idade: 8.5 },
      { modelo: 2, qtd: 3, idade: null },
      { modelo: 3, qtd: 12, idade: null },
    ]);
    expect(l.anos).toEqual({ inicio: 2020, qtd: [1, 2] });
    expect(l.semAno).toBe(4);
  });
});

describe("contas", () => {
  it("soma por marca", () => {
    const indice = {
      modelos: [{ marca: 0 }, { marca: 1 }, { marca: 0 }],
    } as never;
    const r = somarPorMarca(
      [
        { modelo: 0, qtd: 2 },
        { modelo: 1, qtd: 5 },
        { modelo: 2, qtd: 3 },
      ],
      indice,
    );
    expect([...r]).toEqual([
      [0, 5],
      [1, 5],
    ]);
  });

  it("resume anos", () => {
    // 2000: 1, 2010: 0..., 2024: 3 → idade média (26 + 3*2)/4 = 8
    const qtd = new Array(25).fill(0);
    qtd[0] = 1;
    qtd[24] = 3;
    const r = resumirAnos({ inicio: 2000, qtd }, 2026);
    expect(r.total).toBe(4);
    expect(r.idadeMedia).toBeCloseTo(8);
    expect(r.idadeMediana).toBe(2);
    expect(r.ate5).toBeCloseTo(0.75);
    expect(r.mais20).toBeCloseTo(0.25);
    expect(r.anoMaisComum).toBe(2024);
    expect(resumirAnos(null, 2026).idadeMedia).toBeNull();
  });

  it("soma e agrupa histogramas", () => {
    const h = somarHistogramas([
      { inicio: 2001, qtd: [1, 1] },
      null,
      { inicio: 2004, qtd: [5] },
    ])!;
    expect(h).toEqual({ inicio: 2001, qtd: [1, 1, 0, 5] });
    expect(agruparAnos(h, 5)).toEqual([{ de: 2000, ate: 2004, qtd: 7 }]);
    expect(agruparAnos({ inicio: 2004, qtd: [1, 2] }, 5)).toEqual([
      { de: 2000, ate: 2004, qtd: 1 },
      { de: 2005, ate: 2009, qtd: 2 },
    ]);
  });

  it("compara participações", () => {
    expect(razaoParticipacao(4, 100, 2, 100)).toBe(2);
    expect(razaoParticipacao(1, 100, 0, 100)).toBeNull();
    expect(textoRazao(2)).toBe("2× mais comum");
    expect(textoRazao(0.4)).toBe("2,5× menos comum");
    expect(textoRazao(1.05)).toBe("parecido");
    expect(textoRazao(0)).toBe("nenhum aqui");
    expect(textoRazao(null)).toBe("–");
  });

  it("destaca modelos bem mais comuns, com mínimo", () => {
    const ref = (m: number) => [100, 100, 100][m]!;
    const d = destaquesLocais(
      [
        { modelo: 0, qtd: 30 },
        { modelo: 1, qtd: 5 },
        { modelo: 2, qtd: 11 },
      ],
      100,
      ref,
      1000,
      10,
    );
    expect(d.map((x) => x.modelo)).toEqual([0]);
    expect(d[0]!.razao).toBeCloseTo(3);
  });
});

describe("marcasVizinhas", () => {
  const indice = indiceCom([
    marca({
      id: 0,
      nome: "Grande",
      slug: "grande",
      grupo: "veiculo",
      total: 1000,
    }),
    marca({
      id: 1,
      nome: "Média A",
      slug: "media-a",
      grupo: "veiculo",
      total: 520,
    }),
    marca({ id: 2, nome: "Alvo", slug: "alvo", grupo: "veiculo", total: 500 }),
    marca({
      id: 3,
      nome: "Média B",
      slug: "media-b",
      grupo: "veiculo",
      total: 480,
    }),
    marca({
      id: 4,
      nome: "Pequena",
      slug: "pequena",
      grupo: "veiculo",
      total: 50,
    }),
    marca({
      id: 5,
      nome: "Reboque X",
      slug: "reboque-x",
      grupo: "reboque",
      total: 501,
    }),
    marca({
      id: 6,
      nome: "Máquina Y",
      slug: "maquina-y",
      grupo: "maquina",
      total: 499,
    }),
    marca({
      id: 7,
      nome: "Só Reboque",
      slug: "so-reboque",
      grupo: "reboque",
      total: 10,
    }),
  ]);

  it("seleciona só o mesmo grupo e exclui a própria marca", () => {
    const viz = marcasVizinhas(indice, "alvo");
    expect(viz).not.toBeNull();
    expect(viz!.vizinhas.every((v) => v.slug !== "alvo")).toBe(true);
    expect(viz!.vizinhas.map((v) => v.slug)).not.toContain("reboque-x");
    expect(viz!.vizinhas.map((v) => v.slug)).not.toContain("maquina-y");
    for (const v of viz!.vizinhas) {
      const m = indice.marcas.find((x) => x.slug === v.slug)!;
      expect(m.grupo).toBe("veiculo");
    }
  });

  it("prioriza frota parecida, ordena por total desc e respeita o limite", () => {
    const viz = marcasVizinhas(indice, "alvo", 3);
    expect(viz!.vizinhas).toHaveLength(3);
    // |520-500|=20, |480-500|=20, |1000-500|=500, |50-500|=450 → top 3: media-a, media-b, pequena
    expect(viz!.vizinhas.map((v) => v.slug)).toEqual([
      "media-a",
      "media-b",
      "pequena",
    ]);
    for (let i = 1; i < viz!.vizinhas.length; i++) {
      expect(viz!.vizinhas[i - 1]!.total).toBeGreaterThanOrEqual(
        viz!.vizinhas[i]!.total,
      );
    }
  });

  it("gera compararVizinhas com a atual + até 2 mais próximas em frota", () => {
    const viz = marcasVizinhas(indice, "alvo");
    expect(viz!.compararVizinhas).toBe(
      hashCompararMM("marcas", ["alvo", "media-a", "media-b"]),
    );
    expect(viz!.compararVizinhas!.startsWith("#/comparar/marcas?itens=")).toBe(
      true,
    );
  });

  it("propaga ?com_modelo=1 em compararVizinhas e não polui quando desligado", () => {
    const sem = marcasVizinhas(indice, "alvo");
    const com = marcasVizinhas(indice, "alvo", 6, true);
    expect(sem!.compararVizinhas).toBe(
      hashCompararMM("marcas", ["alvo", "media-a", "media-b"]),
    );
    expect(sem!.compararVizinhas).not.toContain("com_modelo");
    expect(com!.compararVizinhas).toBe(
      hashCompararMM("marcas", ["alvo", "media-a", "media-b"], {
        comModelo: true,
      }),
    );
  });

  it("retorna null para slug desconhecido", () => {
    expect(marcasVizinhas(indice, "nao-existe")).toBeNull();
  });

  it("retorna lista vazia quando não há outra marca no mesmo grupo", () => {
    const sozinha = indiceCom([
      marca({
        id: 0,
        nome: "Única Máquina",
        slug: "unica-maquina",
        grupo: "maquina",
        total: 42,
      }),
      marca({
        id: 1,
        nome: "Carro",
        slug: "carro",
        grupo: "veiculo",
        total: 100,
      }),
    ]);
    const viz = marcasVizinhas(sozinha, "unica-maquina");
    expect(viz).toEqual({ vizinhas: [], compararVizinhas: null });
  });
});

describe("outrosModelosDaMarca", () => {
  const fiat = marca({
    id: 0,
    nome: "Fiat",
    slug: "fiat",
    grupo: "veiculo",
    total: 3000,
  });
  const vw = marca({
    id: 1,
    nome: "Volkswagen",
    slug: "volkswagen",
    grupo: "veiculo",
    total: 2500,
  });
  const indice = indiceCom(
    [fiat, vw],
    [
      modelo({
        id: 0,
        marca: 0,
        nome: "Uno",
        slug: "uno",
        grupo: "veiculo",
        total: 900,
      }),
      modelo({
        id: 1,
        marca: 0,
        nome: "Palio",
        slug: "palio",
        grupo: "veiculo",
        total: 700,
      }),
      modelo({
        id: 2,
        marca: 0,
        nome: "Argo",
        slug: "argo",
        grupo: "veiculo",
        total: 500,
      }),
      modelo({
        id: 3,
        marca: 0,
        nome: "Mobi",
        slug: "mobi",
        grupo: "veiculo",
        total: 300,
      }),
      modelo({
        id: 4,
        marca: 0,
        nome: "Strada",
        slug: "strada",
        grupo: "veiculo",
        total: 200,
      }),
      modelo({
        id: 5,
        marca: 0,
        nome: "Toro",
        slug: "toro",
        grupo: "veiculo",
        total: 150,
      }),
      modelo({
        id: 6,
        marca: 0,
        nome: "Cronos",
        slug: "cronos",
        grupo: "veiculo",
        total: 100,
      }),
      modelo({
        id: 7,
        marca: 0,
        nome: "Pulse",
        slug: "pulse",
        grupo: "veiculo",
        total: 80,
      }),
      modelo({
        id: 8,
        marca: 1,
        nome: "Gol",
        slug: "gol",
        grupo: "veiculo",
        total: 800,
      }),
      modelo({
        id: 9,
        marca: 1,
        nome: "Fox",
        slug: "fox",
        grupo: "veiculo",
        total: 400,
      }),
    ],
  );

  it("exclui o modelo atual e filtra apenas a mesma marca", () => {
    const res = outrosModelosDaMarca(indice, "fiat", "argo");
    expect(res).not.toBeNull();
    expect(res!.modelos.every((m) => m.slug !== "argo")).toBe(true);
    expect(res!.modelos.map((m) => m.slug)).not.toContain("gol");
    expect(res!.modelos.map((m) => m.slug)).not.toContain("fox");
    expect(res!.totalNaMarca).toBe(8);
  });

  it("ordena por total decrescente e respeita o limite", () => {
    const res = outrosModelosDaMarca(indice, "fiat", "argo", 3);
    expect(res!.modelos).toHaveLength(3);
    expect(res!.modelos.map((m) => m.slug)).toEqual(["uno", "palio", "mobi"]);
    for (let i = 1; i < res!.modelos.length; i++) {
      expect(res!.modelos[i - 1]!.total).toBeGreaterThanOrEqual(
        res!.modelos[i]!.total,
      );
    }
  });

  it("monta compararOutros com chaves <marca>/<modelo>", () => {
    const res = outrosModelosDaMarca(indice, "fiat", "argo");
    expect(res!.compararOutros).toBe(
      hashCompararMM("modelos", ["fiat/argo", "fiat/uno", "fiat/palio"]),
    );
    expect(res!.compararOutros!.startsWith("#/comparar/modelos?itens=")).toBe(
      true,
    );
  });

  it("retorna lista vazia e compararOutros null quando a marca tem só 1 modelo", () => {
    const sozinho = indiceCom(
      [
        marca({
          id: 0,
          nome: "Rara",
          slug: "rara",
          grupo: "veiculo",
          total: 10,
        }),
      ],
      [
        modelo({
          id: 0,
          marca: 0,
          nome: "Único",
          slug: "unico",
          grupo: "veiculo",
          total: 10,
        }),
      ],
    );
    const res = outrosModelosDaMarca(sozinho, "rara", "unico");
    expect(res).toEqual({
      modelos: [],
      totalNaMarca: 1,
      compararOutros: null,
    });
  });

  it("retorna null para marca ou modelo desconhecido", () => {
    expect(outrosModelosDaMarca(indice, "nao-existe", "argo")).toBeNull();
    expect(outrosModelosDaMarca(indice, "fiat", "nao-existe")).toBeNull();
    expect(outrosModelosDaMarca(indice, "volkswagen", "uno")).toBeNull();
  });
});

describe("modelosPorteParecido", () => {
  const fiat = marca({
    id: 0,
    nome: "Fiat",
    slug: "fiat",
    grupo: "veiculo",
    total: 5000,
  });
  const vw = marca({
    id: 1,
    nome: "Volkswagen",
    slug: "volkswagen",
    grupo: "veiculo",
    total: 4500,
  });
  const gm = marca({
    id: 2,
    nome: "Chevrolet",
    slug: "chevrolet",
    grupo: "veiculo",
    total: 4000,
  });
  const ford = marca({
    id: 3,
    nome: "Ford",
    slug: "ford",
    grupo: "veiculo",
    total: 3000,
  });
  const reboque = marca({
    id: 4,
    nome: "Reboque Co",
    slug: "reboque-co",
    grupo: "reboque",
    total: 500,
  });

  const argo = modelo({
    id: 0,
    marca: 0,
    nome: "Argo",
    slug: "argo",
    grupo: "veiculo",
    total: 500,
  });
  const uno = modelo({
    id: 1,
    marca: 0,
    nome: "Uno",
    slug: "uno",
    grupo: "veiculo",
    total: 900,
  });
  const gol = modelo({
    id: 2,
    marca: 1,
    nome: "Gol",
    slug: "gol",
    grupo: "veiculo",
    total: 520,
  });
  const fox = modelo({
    id: 3,
    marca: 1,
    nome: "Fox",
    slug: "fox",
    grupo: "veiculo",
    total: 480,
  });
  const onix = modelo({
    id: 4,
    marca: 2,
    nome: "Onix",
    slug: "onix",
    grupo: "veiculo",
    total: 1000,
  });
  const prisma = modelo({
    id: 5,
    marca: 2,
    nome: "Prisma",
    slug: "prisma",
    grupo: "veiculo",
    total: 50,
  });
  const ka = modelo({
    id: 6,
    marca: 3,
    nome: "Ka",
    slug: "ka",
    grupo: "veiculo",
    total: 510,
  });
  const fiesta = modelo({
    id: 7,
    marca: 3,
    nome: "Fiesta",
    slug: "fiesta",
    grupo: "veiculo",
    total: 200,
  });
  const semModelo = modelo({
    id: 8,
    marca: 1,
    nome: NOME_SEM_MODELO_INFORMADO,
    slug: SLUG_SEM_MODELO_INFORMADO,
    grupo: "veiculo",
    total: 501,
  });
  const carreta = modelo({
    id: 9,
    marca: 4,
    nome: "Carreta",
    slug: "carreta",
    grupo: "reboque",
    total: 499,
  });

  const indice = indiceCom(
    [fiat, vw, gm, ford, reboque],
    [argo, uno, gol, fox, onix, prisma, ka, fiesta, semModelo, carreta],
  );

  it("exclui a mesma marca e entradas Sem modelo informado", () => {
    const res = modelosPorteParecido(argo, indice);
    expect(res).not.toBeNull();
    expect(res!.modelos.every((m) => m.marcaSlug !== "fiat")).toBe(true);
    expect(res!.modelos.map((m) => m.slug)).not.toContain("uno");
    expect(res!.modelos.map((m) => m.slug)).not.toContain(
      SLUG_SEM_MODELO_INFORMADO,
    );
    expect(res!.modelos.every((m) => m.slug !== "argo")).toBe(true);
    // Só o mesmo grupo (veículo), não reboque
    expect(res!.modelos.map((m) => m.slug)).not.toContain("carreta");
  });

  it("balanceia acima e abaixo no ranking e ordena por total desc", () => {
    // Ranking (candidatos + argo): onix 1000, gol 520, ka 510, argo 500, fox 480, fiesta 200, prisma 50
    // Acima: ka, gol, onix; abaixo: fox, fiesta, prisma → limite 4: ka, fox, gol, fiesta
    const res = modelosPorteParecido(argo, indice, 4);
    expect(res!.modelos).toHaveLength(4);
    expect(res!.modelos.map((m) => `${m.marcaSlug}/${m.slug}`)).toEqual([
      "volkswagen/gol",
      "ford/ka",
      "volkswagen/fox",
      "ford/fiesta",
    ]);
    for (let i = 1; i < res!.modelos.length; i++) {
      expect(res!.modelos[i - 1]!.total).toBeGreaterThanOrEqual(
        res!.modelos[i]!.total,
      );
    }
  });

  it("no topo do ranking só pega vizinhos abaixo", () => {
    // Sem Onix/Prisma (mesma marca): onix → uno → gol → ka → …
    const res = modelosPorteParecido(onix, indice, 3);
    expect(res!.modelos.map((m) => `${m.marcaSlug}/${m.slug}`)).toEqual([
      "fiat/uno",
      "volkswagen/gol",
      "ford/ka",
    ]);
  });

  it("na base do ranking só pega vizinhos acima", () => {
    // … → argo → fox → fiesta → prisma; só acima: fiesta, fox, argo
    const res = modelosPorteParecido(prisma, indice, 3);
    expect(res!.modelos.map((m) => `${m.marcaSlug}/${m.slug}`)).toEqual([
      "fiat/argo",
      "volkswagen/fox",
      "ford/fiesta",
    ]);
  });

  it("seleciona os 2 mais próximos por diferença absoluta para comparação", () => {
    // |gol-500|=20, |ka-500|=10, |fox-500|=20 → ka, depois gol (total maior que fox no empate)
    const res = modelosPorteParecido(argo, indice);
    expect(res!.compararSemelhantes).toBe(
      hashCompararMM("modelos", ["fiat/argo", "ford/ka", "volkswagen/gol"]),
    );
    expect(
      res!.compararSemelhantes!.startsWith("#/comparar/modelos?itens="),
    ).toBe(true);
  });

  it("retorna null para Sem modelo informado", () => {
    expect(modelosPorteParecido(semModelo, indice)).toBeNull();
  });

  it("retorna lista vazia quando não há candidatos de outras marcas", () => {
    const sozinha = indiceCom(
      [fiat, vw],
      [
        argo,
        uno,
        modelo({
          id: 10,
          marca: 1,
          nome: "Só Reboque",
          slug: "so-reboque",
          grupo: "reboque",
          total: 10,
        }),
      ],
    );
    const res = modelosPorteParecido(argo, sozinha);
    expect(res).toEqual({ modelos: [], compararSemelhantes: null });
  });

  it("retorna null se a marca do modelo não existir no índice", () => {
    const orfao = modelo({
      id: 99,
      marca: 99,
      nome: "Órfão",
      slug: "orfao",
      grupo: "veiculo",
      total: 1,
    });
    expect(modelosPorteParecido(orfao, indice)).toBeNull();
  });
});
