import { describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  nomeArquivoCartao,
  truncarTextoCanvas,
} from "./cartao-resumo-png";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { proporcaoBarraTop } from "./cartao-mm-png";
import { montarGeografia } from "./mm-geo";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  montarDadosCartaoComparacaoMM,
  parteArquivoDaChave,
  partesArquivoComparacaoMM,
  renderizarCartaoComparacaoMMCanvas,
  textoPosicaoRanking,
  type DadosCartaoComparacaoMM,
} from "./cartao-comparacao-mm-png";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      PR: "Paraná",
      RJ: "Rio de Janeiro",
      MG: "Minas Gerais",
      BA: "Bahia",
      RS: "Rio Grande do Sul",
    },
    populacao: { ano: 2024 },
    tipos: [{ coluna: "TOTAL", rotulo: "Total" }],
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 11_000_000 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_800_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
    "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2_300_000 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 2_400_000 },
    "4314902": { nome: "Porto Alegre", uf: "RS", populacao: 1_300_000 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL"],
    municipios: {
      "3550308": [8_000_000],
      "4106902": [1_500_000],
      "3304557": [3_000_000],
      "3106200": [1_800_000],
      "2927408": [1_200_000],
      "4314902": [1_000_000],
    },
  },
} as unknown as Dados;

const geo = montarGeografia(dados);

const marcaVw: Marca = {
  id: 0,
  nome: "Volkswagen",
  slug: "volkswagen",
  grupo: "veiculo",
  total: 10_000_000,
  arquivo: -1,
};

const marcaFiat: Marca = {
  id: 1,
  nome: "Fiat",
  slug: "fiat",
  grupo: "veiculo",
  total: 8_000_000,
  arquivo: -1,
};

const marcaChevrolet: Marca = {
  id: 2,
  nome: "Chevrolet",
  slug: "chevrolet",
  grupo: "veiculo",
  total: 7_000_000,
  arquivo: -1,
};

const modeloGol: Modelo = {
  id: 0,
  marca: 0,
  nome: "Gol",
  slug: "gol",
  grupo: "veiculo",
  total: 4_000_000,
};

const modeloUno: Modelo = {
  id: 1,
  marca: 1,
  nome: "Uno",
  slug: "uno",
  grupo: "veiculo",
  total: 3_000_000,
};

const modeloOnix: Modelo = {
  id: 2,
  marca: 2,
  nome: "Onix",
  slug: "onix",
  grupo: "veiculo",
  total: 2_500_000,
};

const indice = {
  mes: "2026-10",
  marcas: [marcaVw, marcaFiat, marcaChevrolet],
  modelos: [modeloGol, modeloUno, modeloOnix],
  anos: null,
  semAno: 0,
  pedacos: {},
  idadeMinima: 50,
  fonte: {
    fonte: "RENAVAM",
    pagina: "https://example.com",
    arquivo: "x",
    url: "https://example.com",
    modificado_utc: null,
    total_arquivo: 120_000_000,
    sem_municipio: 0,
    total_municipios: 100_000_000,
    total_por_tipo: 100_000_000,
    diferenca_por_tipo: 0,
    marca_modelo_sem_informacao: 0,
  },
} as unknown as IndiceMM;

function mockCtx(): CanvasRenderingContext2D {
  const medidas = new Map<string, number>();
  return {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textBaseline: "alphabetic",
    textAlign: "left",
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    measureText: (t: string) => {
      const w = medidas.get(t) ?? t.length * 8;
      return { width: w } as TextMetrics;
    },
  } as unknown as CanvasRenderingContext2D;
}

describe("partes e nome de arquivo da comparação MM", () => {
  it("monta comparacao-marcas-a-vs-b e com 3 itens", () => {
    expect(partesArquivoComparacaoMM("marcas", ["volkswagen", "fiat"])).toEqual(
      ["comparacao", "marcas", "volkswagen", "vs", "fiat"],
    );
    expect(
      partesArquivoComparacaoMM("marcas", ["volkswagen", "fiat", "chevrolet"]),
    ).toEqual([
      "comparacao",
      "marcas",
      "volkswagen",
      "vs",
      "fiat",
      "vs",
      "chevrolet",
    ]);
  });

  it("gera slug sem acentos para marcas e modelos", () => {
    expect(
      nomeArquivoCartao(
        ...partesArquivoComparacaoMM("marcas", [
          "volkswagen",
          "fiat",
          "chevrolet",
        ]),
      ),
    ).toBe(
      "quantos-carros-comparacao-marcas-volkswagen-vs-fiat-vs-chevrolet.png",
    );
    expect(
      nomeArquivoCartao(
        ...partesArquivoComparacaoMM("modelos", [
          "volkswagen-gol",
          "fiat-uno",
          "chevrolet-onix",
        ]),
      ),
    ).toBe(
      "quantos-carros-comparacao-modelos-volkswagen-gol-vs-fiat-uno-vs-chevrolet-onix.png",
    );
  });

  it("converte chave com barra em parte de arquivo", () => {
    expect(parteArquivoDaChave("volkswagen")).toBe("volkswagen");
    expect(parteArquivoDaChave("volkswagen/gol")).toBe("volkswagen-gol");
  });

  it("trunca nomes de arquivo longos com segurança", () => {
    const longo = "a".repeat(200);
    const nome = nomeArquivoCartao(
      ...partesArquivoComparacaoMM("marcas", [longo, longo, longo]),
    );
    expect(nome.startsWith("quantos-carros-")).toBe(true);
    expect(nome.endsWith(".png")).toBe(true);
    expect(nome.length).toBeLessThanOrEqual("quantos-carros-".length + 120 + 4);
  });
});

describe("montagem dos dados comparativos MM", () => {
  it("monta 2 e 3 marcas com KPIs e cores de série", () => {
    const dois = montarDadosCartaoComparacaoMM(
      dados,
      indice,
      "marcas",
      ["volkswagen", "fiat"],
      { geo, ufsLider: ["SP", "PR"] },
    );
    expect(dois).not.toBeNull();
    expect(dois!.escopo).toBe("marcas");
    expect(dois!.itens).toHaveLength(2);
    expect(dois!.titulo).toBe("Volkswagen × Fiat");
    expect(dois!.itens[0]!.frotaTotal).toBe(10_000_000);
    expect(dois!.itens[0]!.cor).toBe("#1f6feb");
    expect(dois!.itens[1]!.cor).toBe("#d9480f");
    expect(dois!.itens[0]!.participacao).toContain("%");
    expect(dois!.itens[0]!.ufLider).toBe("SP");
    expect(dois!.itens[0]!.posicao).toBe(1);
    expect(dois!.partesArquivo).toEqual([
      "comparacao",
      "marcas",
      "volkswagen",
      "vs",
      "fiat",
    ]);
    expect(dois!.fonte).toContain("SENATRAN / RENAVAM");

    const tres = montarDadosCartaoComparacaoMM(
      dados,
      indice,
      "marcas",
      ["volkswagen", "fiat", "chevrolet"],
      { geo, ufsLider: ["SP", "PR", "RJ"] },
    );
    expect(tres!.itens).toHaveLength(3);
    expect(tres!.titulo).toBe("Volkswagen × Fiat × Chevrolet");
    expect(tres!.itens[2]!.cor).toBe("#8250df");
    expect(nomeArquivoCartao(...tres!.partesArquivo)).toBe(
      "quantos-carros-comparacao-marcas-volkswagen-vs-fiat-vs-chevrolet.png",
    );
  });

  it("monta 2 e 3 modelos com subtítulo da marca pai", () => {
    const dois = montarDadosCartaoComparacaoMM(
      dados,
      indice,
      "modelos",
      ["volkswagen/gol", "fiat/uno"],
      { geo, ufsLider: ["SP", null] },
    );
    expect(dois).not.toBeNull();
    expect(dois!.escopo).toBe("modelos");
    expect(dois!.itens).toHaveLength(2);
    expect(dois!.titulo).toBe("Volkswagen Gol × Fiat Uno");
    expect(dois!.itens[0]!.nomeCurto).toBe("Gol");
    expect(dois!.itens[0]!.subtitulo).toBe("Volkswagen");
    expect(dois!.itens[1]!.subtitulo).toBe("Fiat");
    expect(dois!.itens[0]!.ufLider).toBe("SP");
    expect(dois!.itens[1]!.ufLider).toBeNull();
    expect(dois!.partesArquivo).toEqual([
      "comparacao",
      "modelos",
      "volkswagen-gol",
      "vs",
      "fiat-uno",
    ]);

    const tres = montarDadosCartaoComparacaoMM(
      dados,
      indice,
      "modelos",
      ["volkswagen/gol", "fiat/uno", "chevrolet/onix"],
      { geo },
    );
    expect(tres!.itens).toHaveLength(3);
    expect(tres!.titulo).toContain("Chevrolet Onix");
    expect(nomeArquivoCartao(...tres!.partesArquivo)).toBe(
      "quantos-carros-comparacao-modelos-volkswagen-gol-vs-fiat-uno-vs-chevrolet-onix.png",
    );
  });

  it("devolve null com menos de 2 itens", () => {
    expect(
      montarDadosCartaoComparacaoMM(dados, indice, "marcas", ["volkswagen"], {
        geo,
      }),
    ).toBeNull();
    expect(
      montarDadosCartaoComparacaoMM(dados, indice, "modelos", [], { geo }),
    ).toBeNull();
  });

  it("com_modelo reduz frota e acrescenta com-modelo no arquivo", () => {
    expect(partesArquivoComparacaoMM("marcas", ["bugatti", "ferrari"])).toEqual(
      ["comparacao", "marcas", "bugatti", "vs", "ferrari"],
    );
    expect(
      partesArquivoComparacaoMM("marcas", ["bugatti", "ferrari"], {
        comModelo: true,
      }),
    ).toEqual([
      "comparacao",
      "marcas",
      "bugatti",
      "vs",
      "ferrari",
      "com-modelo",
    ]);

    const marcaBugatti: Marca = {
      id: 3,
      nome: "Bugatti",
      slug: "bugatti",
      grupo: "veiculo",
      total: 51,
      arquivo: -1,
    };
    const marcaFerrari: Marca = {
      id: 4,
      nome: "Ferrari",
      slug: "ferrari",
      grupo: "veiculo",
      total: 100,
      arquivo: -1,
    };
    const indiceComSemModelo: IndiceMM = {
      ...indice,
      marcas: [...indice.marcas, marcaBugatti, marcaFerrari],
      modelos: [
        ...indice.modelos,
        {
          id: 100,
          marca: 3,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "sem_informacao",
          total: 50,
        },
        {
          id: 101,
          marca: 3,
          nome: "Chiron",
          slug: "chiron",
          grupo: "veiculo",
          total: 1,
        },
        {
          id: 102,
          marca: 4,
          nome: "458",
          slug: "458",
          grupo: "veiculo",
          total: 100,
        },
      ],
    };
    const oficial = montarDadosCartaoComparacaoMM(
      dados,
      indiceComSemModelo,
      "marcas",
      ["bugatti", "ferrari"],
      { geo },
    )!;
    expect(oficial.itens[0]!.frotaTotal).toBe(51);
    expect(oficial.partesArquivo).not.toContain("com-modelo");

    const filtrado = montarDadosCartaoComparacaoMM(
      dados,
      indiceComSemModelo,
      "marcas",
      ["bugatti", "ferrari"],
      { geo, comModelo: true },
    )!;
    expect(filtrado.itens[0]!.frotaTotal).toBe(1);
    expect(filtrado.itens[1]!.frotaTotal).toBe(100);
    expect(filtrado.partesArquivo).toContain("com-modelo");
  });
});

describe("posição, proporção e truncamento", () => {
  it("formata posição como #N", () => {
    expect(textoPosicaoRanking(1)).toBe("#1");
    expect(textoPosicaoRanking(12)).toBe("#12");
  });

  it("calcula barras proporcionais pelo máximo", () => {
    expect(proporcaoBarraTop(10_000_000, 10_000_000)).toBe(1);
    expect(proporcaoBarraTop(5_000_000, 10_000_000)).toBe(0.5);
    expect(proporcaoBarraTop(0, 10_000_000)).toBe(0);
    expect(proporcaoBarraTop(10, 0)).toBe(0);
  });

  it("trunca títulos longos no canvas", () => {
    const ctx = mockCtx();
    ctx.font = "700 30px sans-serif";
    const longo =
      "Volkswagen Gol × Fiat Uno × Chevrolet Onix × Extra Extra Extra Extra";
    const truncado = truncarTextoCanvas(ctx, longo, 200);
    expect(truncado.endsWith("…")).toBe(true);
    expect(truncado.length).toBeLessThan(longo.length);
    expect(ctx.measureText(truncado).width).toBeLessThanOrEqual(200);
  });

  it("reusa os botões Baixar cartão PNG e Copiar imagem", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain("data-copiar-cartao");
    expect(html).toContain("Copiar imagem");
  });
});

describe("renderização canvas MM comparativa (claro e escuro)", () => {
  function stubCanvas(): HTMLCanvasElement {
    const ctx = mockCtx();
    return {
      width: 0,
      height: 0,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
  }

  function amostraMarcas(n: 2 | 3): DadosCartaoComparacaoMM {
    const chaves =
      n === 2 ? ["volkswagen", "fiat"] : ["volkswagen", "fiat", "chevrolet"];
    return montarDadosCartaoComparacaoMM(dados, indice, "marcas", chaves, {
      geo,
      ufsLider: ["SP", "PR", "RJ"].slice(0, n),
    })!;
  }

  function amostraModelos(): DadosCartaoComparacaoMM {
    return montarDadosCartaoComparacaoMM(
      dados,
      indice,
      "modelos",
      ["volkswagen/gol", "fiat/uno", "chevrolet/onix"],
      { geo, ufsLider: ["SP", "PR", "RJ"] },
    )!;
  }

  it("preenche o canvas 2× 1200×630 no tema claro (3 marcas)", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoComparacaoMMCanvas(
      canvas,
      amostraMarcas(3),
      "claro",
    );
    expect(out.width).toBe(LARGURA_CARTAO * ESCALA_CARTAO);
    expect(out.height).toBe(ALTURA_CARTAO * ESCALA_CARTAO);
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const ctx = out.getContext("2d")!;
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled();
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("Quantos Carros · Comparação");
    expect(textos).toContain("Marcas");
    expect(textos).toContain("Frota no Brasil");
    expect(textos.some((t) => String(t).includes("Volkswagen"))).toBe(true);
    expect(textos.some((t) => String(t).includes("#"))).toBe(true);
  });

  it("renderiza 2 marcas no tema escuro", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoComparacaoMMCanvas(
      canvas,
      amostraMarcas(2),
      "escuro",
    );
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const textos = (
      out.getContext("2d")!.fillText as ReturnType<typeof vi.fn>
    ).mock.calls.map((c) => c[0]);
    expect(textos).toContain("Quantos Carros · Comparação");
    expect(textos).toContain("Participação nacional");
  });

  it("renderiza 3 modelos no tema claro com subtítulos", () => {
    const canvas = stubCanvas();
    renderizarCartaoComparacaoMMCanvas(canvas, amostraModelos(), "claro");
    const textos = (
      canvas.getContext("2d")!.fillText as ReturnType<typeof vi.fn>
    ).mock.calls.map((c) => c[0]);
    expect(textos).toContain("Modelos");
    expect(textos.some((t) => String(t).includes("Gol"))).toBe(true);
    expect(textos).toContain("Volkswagen");
    expect(textos).toContain("Fiat");
  });
});
