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
import { montarGeografia } from "./mm-geo";
import type { IndiceMM, Marca, Modelo, ModeloDaMarca } from "./mm";
import {
  montarDadosCartaoMarca,
  montarDadosCartaoModelo,
  proporcaoBarraTop,
  renderizarCartaoMMCanvas,
  textoFonteCartaoMM,
  topNBarras,
  type DadosCartaoMM,
} from "./cartao-mm-png";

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

function pos(codigo: string): number {
  return geo.codigos.indexOf(codigo);
}

const marcaVw: Marca = {
  id: 1,
  nome: "Volkswagen",
  slug: "volkswagen",
  grupo: "veiculo",
  total: 10_000_000,
  arquivo: -1,
};

const modeloGol: Modelo = {
  id: 1,
  marca: 1,
  nome: "Gol",
  slug: "gol",
  grupo: "veiculo",
  total: 4_000_000,
};

const modeloFox: Modelo = {
  id: 9,
  marca: 1,
  nome: "Fox",
  slug: "fox",
  grupo: "veiculo",
  total: 1_200_000,
};

const modeloPolo: Modelo = {
  id: 22,
  marca: 1,
  nome: "Polo",
  slug: "polo",
  grupo: "veiculo",
  total: 900_000,
};

const modeloKombi: Modelo = {
  id: 26,
  marca: 1,
  nome: "Kombi",
  slug: "kombi",
  grupo: "veiculo",
  total: 700_000,
};

const modeloSaveiro: Modelo = {
  id: 15,
  marca: 1,
  nome: "Saveiro",
  slug: "saveiro",
  grupo: "veiculo",
  total: 1_400_000,
};

const modeloVoyage: Modelo = {
  id: 18,
  marca: 1,
  nome: "Voyage",
  slug: "voyage",
  grupo: "veiculo",
  total: 800_000,
};

const indice = {
  mes: "2026-10",
  marcas: [marcaVw],
  modelos: [
    modeloGol,
    modeloFox,
    modeloPolo,
    modeloKombi,
    modeloSaveiro,
    modeloVoyage,
  ],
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

function modeloDaMarca(
  modelo: Modelo,
  cidades: [string, number][],
): ModeloDaMarca {
  return {
    modelo: modelo.id,
    cidades: cidades.map(([c, q]) => [pos(c), q] as [number, number]),
    anos: null,
    semAno: 0,
    importados: 0,
    versoes: [],
  };
}

const modelosVw: ModeloDaMarca[] = [
  modeloDaMarca(modeloGol, [
    ["3550308", 800_000],
    ["3304557", 500_000],
    ["4106902", 200_000],
    ["3106200", 150_000],
    ["2927408", 100_000],
    ["4314902", 80_000],
  ]),
  modeloDaMarca(modeloSaveiro, [
    ["3550308", 300_000],
    ["3304557", 100_000],
  ]),
  modeloDaMarca(modeloFox, [["3550308", 200_000]]),
  modeloDaMarca(modeloVoyage, [["4106902", 90_000]]),
  modeloDaMarca(modeloPolo, [["3106200", 70_000]]),
  modeloDaMarca(modeloKombi, [["4314902", 40_000]]),
];

// Índice com modelos indexados por id (como no runtime real)
indice.modelos = [];
for (const m of [
  modeloGol,
  modeloFox,
  modeloPolo,
  modeloKombi,
  modeloSaveiro,
  modeloVoyage,
]) {
  (indice.modelos as Modelo[])[m.id] = m;
}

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
    _setLargura: (t: string, w: number) => medidas.set(t, w),
  } as unknown as CanvasRenderingContext2D & {
    _setLargura: (t: string, w: number) => void;
  };
}

describe("fonte e botão MM", () => {
  it("monta rodapé SENATRAN / RENAVAM", () => {
    expect(textoFonteCartaoMM("outubro de 2026")).toBe(
      "SENATRAN / RENAVAM · out/2026 · codykoinabox.github.io/quantos-carros",
    );
  });

  it("reusa os botões Baixar cartão PNG e Copiar imagem", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain("data-copiar-cartao");
    expect(html).toContain("Copiar imagem");
  });
});

describe("slug do arquivo", () => {
  it("gera nomes limpos sem acentos para marca e modelo", () => {
    expect(nomeArquivoCartao("marca", "volkswagen")).toBe(
      "quantos-carros-marca-volkswagen.png",
    );
    expect(nomeArquivoCartao("modelo", "volkswagen", "gol")).toBe(
      "quantos-carros-modelo-volkswagen-gol.png",
    );
    expect(nomeArquivoCartao("marca", "São José")).toBe(
      "quantos-carros-marca-sao-jose.png",
    );
  });
});

describe("barras proporcionais do Top 5", () => {
  it("calcula proporção pelo máximo", () => {
    expect(proporcaoBarraTop(100, 100)).toBe(1);
    expect(proporcaoBarraTop(50, 100)).toBe(0.5);
    expect(proporcaoBarraTop(0, 100)).toBe(0);
    expect(proporcaoBarraTop(10, 0)).toBe(0);
  });

  it("ordena, limita a 5 e ignora zeros", () => {
    const top = topNBarras(
      [
        { rotulo: "A", valor: 10, textoValor: "10" },
        { rotulo: "B", valor: 50, textoValor: "50" },
        { rotulo: "C", valor: 0, textoValor: "0" },
        { rotulo: "D", valor: 30, textoValor: "30" },
        { rotulo: "E", valor: 40, textoValor: "40" },
        { rotulo: "F", valor: 20, textoValor: "20" },
        { rotulo: "G", valor: 5, textoValor: "5" },
      ],
      5,
    );
    expect(top.map((t) => t.rotulo)).toEqual(["B", "E", "D", "F", "A"]);
  });

  it("aceita lista curta ou vazia", () => {
    expect(topNBarras([{ rotulo: "Só", valor: 1, textoValor: "1" }])).toEqual([
      { rotulo: "Só", valor: 1, textoValor: "1" },
    ]);
    expect(topNBarras([])).toEqual([]);
    expect(topNBarras([{ rotulo: "Zero", valor: 0, textoValor: "0" }])).toEqual(
      [],
    );
  });
});

describe("montagem Marca", () => {
  it("monta título, KPIs e Top 5 modelos", () => {
    const d = montarDadosCartaoMarca(dados, indice, marcaVw, modelosVw, {
      geo,
    });
    expect(d.tipo).toBe("marca");
    expect(d.selo).toBe("Quantos Carros · Marca");
    expect(d.titulo).toBe("Volkswagen");
    expect(d.subtitulo).toContain("Veículos");
    expect(d.subtitulo).toContain("2ª no ranking");
    expect(d.kpis).toHaveLength(4);
    expect(d.kpis[0]).toMatchObject({
      rotulo: "Frota no Brasil",
      valor: "10.000.000",
    });
    expect(d.kpis[1].rotulo).toMatch(/Participação/);
    expect(d.kpis[1].valor).toContain("%");
    expect(d.kpis[2]).toMatchObject({
      rotulo: "Posição no ranking",
      valor: "2ª",
    });
    expect(d.kpis[3].rotulo).toBe("Modelos catalogados");
    expect(d.kpis[3].valor).toBe("6");
    expect(d.top5Titulo).toBe("Top 5 modelos");
    expect(d.top5).toHaveLength(5);
    expect(d.top5[0]!.rotulo).toBe("Gol");
    expect(d.top5[0]!.valor).toBe(4_000_000);
    expect(d.partesArquivo).toEqual(["marca", "volkswagen"]);
    expect(d.fonte).toContain("SENATRAN / RENAVAM");
  });

  it("cai no Top 5 UFs quando não há modelos", () => {
    const d = montarDadosCartaoMarca(dados, indice, marcaVw, [], { geo });
    expect(d.top5Titulo).toBe("Top 5 estados");
    expect(d.top5.length).toBe(0);
    expect(d.kpis[3].rotulo).toBe("UF líder");
  });

  it('omite "Sem modelo informado" do Top 5 quando há modelos reais', () => {
    const semModelo: Modelo = {
      id: 99,
      marca: 1,
      nome: "Sem modelo informado",
      slug: "sem-modelo-informado",
      grupo: "veiculo",
      total: 9_000_000,
    };
    (indice.modelos as Modelo[])[semModelo.id] = semModelo;
    const lista = [
      modeloDaMarca(semModelo, [
        ["3550308", 5_000_000],
        ["3304557", 2_000_000],
      ]),
      ...modelosVw,
    ];
    const d = montarDadosCartaoMarca(dados, indice, marcaVw, lista, { geo });
    expect(d.top5Titulo).toBe("Top 5 modelos");
    expect(d.top5.map((t) => t.rotulo)).not.toContain("Sem modelo informado");
    expect(d.top5[0]!.rotulo).toBe("Gol");
    expect(d.kpis[3].valor).toBe("6");
    expect(d.fonte).toContain("SENATRAN / RENAVAM");
    expect(d.fonte).toContain("out/2026");
  });

  it("cai no Top 5 estados se só restar Sem modelo informado", () => {
    const semModelo: Modelo = {
      id: 100,
      marca: 1,
      nome: "Sem modelo informado",
      slug: "sem-modelo-informado",
      grupo: "veiculo",
      total: 1_000,
    };
    (indice.modelos as Modelo[])[semModelo.id] = semModelo;
    const d = montarDadosCartaoMarca(
      dados,
      indice,
      marcaVw,
      [
        modeloDaMarca(semModelo, [
          ["3550308", 800],
          ["3304557", 200],
        ]),
      ],
      { geo },
    );
    expect(d.top5Titulo).toBe("Top 5 estados");
    expect(d.top5.map((t) => t.rotulo)).not.toContain("Sem modelo informado");
    expect(d.kpis[3].rotulo).toBe("UF líder");
  });
});

describe("montagem Modelo", () => {
  it("monta título com marca pai, KPIs e Top 5 UFs", () => {
    const d = montarDadosCartaoModelo(
      dados,
      indice,
      marcaVw,
      modeloGol,
      modelosVw[0]!,
      { geo },
    );
    expect(d.tipo).toBe("modelo");
    expect(d.selo).toBe("Quantos Carros · Modelo");
    expect(d.titulo).toBe("Volkswagen Gol");
    expect(d.subtitulo).toContain("Modelo da Volkswagen");
    expect(d.kpis[0].valor).toBe("4.000.000");
    expect(d.kpis[2].valor).toBe("2º");
    expect(d.kpis[3].rotulo).toBe("UF líder");
    expect(d.kpis[3].valor).toBe("SP");
    expect(d.top5Titulo).toBe("Top 5 estados");
    expect(d.top5.length).toBeGreaterThan(0);
    expect(d.top5[0]!.rotulo).toBe("SP");
    expect(d.partesArquivo).toEqual(["modelo", "volkswagen", "gol"]);
  });

  it("usa Top 5 municípios se não houver UFs com frota", () => {
    const vazio: ModeloDaMarca = {
      modelo: modeloGol.id,
      cidades: [],
      anos: null,
      semAno: 0,
      importados: 0,
      versoes: [],
    };
    const d = montarDadosCartaoModelo(
      dados,
      indice,
      marcaVw,
      modeloGol,
      vazio,
      { geo },
    );
    expect(d.top5).toEqual([]);
    expect(d.kpis[3].rotulo).toBe("Municípios");
  });
});

describe("truncamento de títulos longos", () => {
  it("corta com reticências quando não cabe", () => {
    const ctx = mockCtx() as CanvasRenderingContext2D & {
      _setLargura: (t: string, w: number) => void;
    };
    const longo = "Fabricante Com Nome Extremamente Longo Para Caber No Cartão";
    expect(truncarTextoCanvas(ctx, "Volkswagen", 500)).toBe("Volkswagen");
    ctx._setLargura(longo, 900);
    const curto = truncarTextoCanvas(ctx, longo, 80);
    expect(curto.endsWith("…")).toBe(true);
    expect(curto.length).toBeLessThan(longo.length);
  });
});

describe("renderização canvas (claro e escuro)", () => {
  function stubCanvas(): HTMLCanvasElement {
    const ctx = mockCtx();
    return {
      width: 0,
      height: 0,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
  }

  const amostraMarca: DadosCartaoMM = {
    tipo: "marca",
    selo: "Quantos Carros · Marca",
    titulo: "Volkswagen",
    subtitulo: "Veículos · 2ª no ranking nacional",
    kpis: [
      { rotulo: "Frota no Brasil", valor: "21.765.920" },
      { rotulo: "Participação na frota", valor: "18,1%", detalhe: "nacional" },
      { rotulo: "Posição no ranking", valor: "2ª", detalhe: "nacional" },
      {
        rotulo: "Modelos catalogados",
        valor: "120",
        detalhe: "UF líder: SP",
      },
    ],
    top5Titulo: "Top 5 modelos",
    top5: [
      { rotulo: "Gol", valor: 7_000_000, textoValor: "7.000.000 (32,2%)" },
      { rotulo: "Fusca", valor: 1_900_000, textoValor: "1.900.000 (8,7%)" },
      { rotulo: "Saveiro", valor: 1_400_000, textoValor: "1.400.000 (6,4%)" },
      { rotulo: "Fox", valor: 1_300_000, textoValor: "1.300.000 (6,0%)" },
      { rotulo: "Voyage", valor: 1_200_000, textoValor: "1.200.000 (5,5%)" },
    ],
    fonte: textoFonteCartaoMM("outubro de 2026"),
    partesArquivo: ["marca", "volkswagen"],
  };

  const amostraModelo: DadosCartaoMM = {
    ...amostraMarca,
    tipo: "modelo",
    selo: "Quantos Carros · Modelo",
    titulo: "Volkswagen Gol",
    subtitulo: "Modelo da Volkswagen · Veículos · 2º no ranking nacional",
    top5Titulo: "Top 5 estados",
    top5: [
      { rotulo: "SP", valor: 900_000, textoValor: "900.000 (12,8%)" },
      { rotulo: "MG", valor: 500_000, textoValor: "500.000 (7,1%)" },
      { rotulo: "RJ", valor: 400_000, textoValor: "400.000 (5,7%)" },
      { rotulo: "PR", valor: 300_000, textoValor: "300.000 (4,3%)" },
      { rotulo: "RS", valor: 250_000, textoValor: "250.000 (3,6%)" },
    ],
    partesArquivo: ["modelo", "volkswagen", "gol"],
  };

  it("preenche o canvas 2× 1200×630 no tema claro (marca)", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoMMCanvas(canvas, amostraMarca, "claro");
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
    expect(textos).toContain("Quantos Carros · Marca");
    expect(textos).toContain("Volkswagen");
    expect(textos).toContain("Top 5 modelos");
  });

  it("renderiza modelo no tema escuro", () => {
    const canvas = stubCanvas();
    const out = renderizarCartaoMMCanvas(canvas, amostraModelo, "escuro");
    expect(out.width).toBe(2400);
    expect(out.height).toBe(1260);
    const ctx = out.getContext("2d")!;
    const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
      (c) => c[0],
    );
    expect(textos).toContain("Quantos Carros · Modelo");
    expect(textos).toContain("Volkswagen Gol");
    expect(textos).toContain("Top 5 estados");
    expect(textos.some((t) => String(t).includes("SENATRAN / RENAVAM"))).toBe(
      true,
    );
  });
});
