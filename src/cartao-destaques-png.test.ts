import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import type { CategoriaDim, NacionalDim } from "./dim";
import type { MapaDim } from "./dim-mapa";
import type { TipoHistorico } from "./historico";
import {
  FILTRO_DESTAQUES_PADRAO,
  ROTULOS_TEMA_DESTAQUES,
  TEMAS_DESTAQUES,
  montarDestaques,
  type DestaquesCalculados,
  type RecordeMunicipio,
  type TemaDestaques,
} from "./destaques";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
} from "./cartao-resumo-png";
import {
  desenharCartaoDestaques,
  limparCacheCartaoDestaques,
  montarDadosCartaoDestaques,
  montarDadosCartaoDestaquesDaPagina,
  nomeArquivoCartaoDestaques,
  subtituloCartaoDestaques,
  textoFonteCartaoDestaques,
  tituloCartaoDestaques,
  atualizarCacheCartaoDestaques,
  type DadosCartaoDestaques,
} from "./cartao-destaques-png";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const municipios = ler<Municipios>("municipios.json");
const frota = ler<Frota>("frota/2026-10.json");
const historico = ler<TipoHistorico>("historico/tipo/total.json");
const combustivelMapa = ler<MapaDim>("dim/mapa/combustivel.json");
const nacionalDim = ler<NacionalDim>("dim/nacional.json");
const dimMeta = ler<{
  dimensoes: {
    cor: { categorias: CategoriaDim[] };
    combustivel: { categorias: CategoriaDim[] };
    eixos: { categorias: CategoriaDim[] };
  };
}>("dim/meta.json");

const dados = { meta, municipios, frota } as unknown as Dados;
const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
  (c) => c.slug,
);
const extras = {
  historico,
  combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  nacionalDim,
  categoriasCor: dimMeta.dimensoes.cor.categorias,
  categoriasCombustivel: dimMeta.dimensoes.combustivel.categorias,
};

function mockCtx() {
  return {
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((t: string) => ({ width: String(t).length * 8 })),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    arc: vi.fn(),
    font: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    textBaseline: "top",
    textAlign: "left",
  };
}

function stubCanvas(): HTMLCanvasElement {
  const ctx = mockCtx();
  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

function re(
  codigo: string,
  nome: string,
  uf: string,
  valor: number,
  extrasRec: Partial<RecordeMunicipio> = {},
): RecordeMunicipio {
  return {
    codigo,
    nome,
    uf,
    populacao: extrasRec.populacao ?? 100_000,
    total: extrasRec.total ?? valor,
    valor,
    ...extrasRec,
  };
}

function baseDestaques(
  parcial: Partial<DestaquesCalculados> = {},
): DestaquesCalculados {
  return {
    maiorFrota: re("3550308", "São Paulo", "SP", 9_736_932),
    menorFrota: re("4300001", "Borá", "SP", 1_234, { populacao: 800 }),
    autosPorMil: [re("4301602", "Bagé", "RS", 870.5, { populacao: 6_000 })],
    autosPorMilGeral: null,
    autosPct: [re("4305108", "Porto Alegre", "RS", 72.4)],
    motosPorMil: [re("1302603", "Manaus", "AM", 412.3)],
    motosPct: [re("2304400", "Fortaleza", "CE", 48.2)],
    caminhoesPorMil: [re("5103403", "Cuiabá", "MT", 95.4)],
    caminhoesPct: [re("5100250", "Alta Floresta", "MT", 12.8)],
    onibusPorMil: [re("3304557", "Rio de Janeiro", "RJ", 12.4)],
    onibusPct: [re("3550308", "São Paulo", "SP", 1.8)],
    caminhonetesPorMil: [re("5103403", "Cuiabá", "MT", 180.2)],
    caminhonetesPct: [re("5100250", "Alta Floresta", "MT", 22.4)],
    menosVeiculosPorMil: [re("2111300", "São Luís", "MA", 210.5)],
    crescimento: [re("5218805", "Rio Verde", "GO", 118.4)],
    menorCrescimento: [re("3550308", "São Paulo", "SP", 12.4)],
    eletricos: [re("3550308", "São Paulo", "SP", 3.2)],
    diesel: [re("5103403", "Cuiabá", "MT", 28.4)],
    gnv: [re("3304557", "Rio de Janeiro", "RJ", 4.1)],
    flex: [re("2507507", "João Pessoa", "PB", 82.1)],
    etanol: [re("5208707", "Goiânia", "GO", 6.4)],
    gasolina: [re("4305108", "Porto Alegre", "RS", 35.2)],
    gasolinaEletrico: [re("3550308", "São Paulo", "SP", 1.2)],
    gasolinaAlcoolEletrico: [re("4106902", "Curitiba", "PR", 0.8)],
    hibridoPlugIn: [re("4205407", "Florianópolis", "SC", 0.3)],
    flexGnv: [re("3304557", "Rio de Janeiro", "RJ", 1.1)],
    gasolinaGnv: [re("3304557", "Rio de Janeiro", "RJ", 1.3)],
    hibrido: [re("4106902", "Curitiba", "PR", 0.2)],
    dieselEletrico: [re("4106902", "Curitiba", "PR", 0.1)],
    alcoolGnv: [re("3304557", "Rio de Janeiro", "RJ", 0.5)],
    eletricoFonteExterna: [re("3550308", "São Paulo", "SP", 0.3)],
    eletricoFonteInterna: [re("4106902", "Curitiba", "PR", 0.2)],
    gasolinaGasNatural: [re("4106902", "Curitiba", "PR", 0.1)],
    gasMetano: [re("3550308", "São Paulo", "SP", 0.02)],
    alcoolGasNatural: [re("4106902", "Curitiba", "PR", 0.01)],
    dieselGnv: [re("4109807", "Ibiporã", "PR", 0.07)],
    gasogenio: [re("3550308", "São Paulo", "SP", 0.01)],
    gnl: [re("1304203", "Tefé", "AM", 0.01)],
    dieselGasNatural: [re("3550308", "São Paulo", "SP", 0.01)],
    celulaCombustivel: [re("3305505", "Saquarema", "RJ", 0.01)],
    etanolEletrico: [re("3547809", "Santo André", "SP", 0.01)],
    hibridoGnv: [re("2507507", "João Pessoa", "PB", 0.01)],
    altaPotencia: [re("4106902", "Curitiba", "PR", 4.6)],
    potenciaAcima500: [re("5300108", "Brasília", "DF", 0.4)],
    potencia301a500: [re("3509502", "Campinas", "SP", 0.9)],
    potencia201a300: [re("3304557", "Rio de Janeiro", "RJ", 6.1)],
    potencia151a200: [re("4205407", "Florianópolis", "SC", 21.3)],
    potencia126a150: [re("3106200", "Belo Horizonte", "MG", 33.7)],
    potencia101a125: [re("2927408", "Salvador", "BA", 41.2)],
    potencia76a100: [re("2304400", "Fortaleza", "CE", 52.8)],
    potencia51a75: [re("4314902", "Porto Alegre", "RS", 24.6)],
    potencia21a50: [re("4106902", "Curitiba", "PR", 18.3)],
    potenciaAte20: [re("1302603", "Manaus", "AM", 2.1)],
    colecao: [
      re("3550308", "São Paulo", "SP", 30.5, {
        absoluto: 36_935,
        absolutoRotulo: "de coleção",
      }),
    ],
    carga: [re("5103403", "Cuiabá", "MT", 22.8)],
    misto: [re("5208707", "Goiânia", "GO", 18.5)],
    tracao: [re("5103403", "Cuiabá", "MT", 4.2)],
    especial: [re("3304557", "Rio de Janeiro", "RJ", 1.8)],
    corrida: [re("3550308", "São Paulo", "SP", 0.01)],
    passageiro: [re("3550308", "São Paulo", "SP", 96.5)],
    alienacaoFiduciaria: [re("1504901", "Muaná", "PA", 79.9)],
    restricaoJudicial: [re("5300108", "Brasília", "DF", 2.6)],
    restricaoRouboFurto: [re("3304557", "Rio de Janeiro", "RJ", 1.2)],
    semRestricao: [re("4106902", "Curitiba", "PR", 68.4)],
    beneficioTributario: [re("2304400", "Fortaleza", "CE", 3.8)],
    arrendamento: [re("3550308", "São Paulo", "SP", 1.4)],
    restricaoAdministrativa: [re("3304557", "Rio de Janeiro", "RJ", 0.8)],
    reservaDeDominio: [re("3106200", "Belo Horizonte", "MG", 2.1)],
    penhor: [re("4106902", "Curitiba", "PR", 0.3)],
    baixaAlienacaoJudicial: [re("2111300", "São Luís", "MA", 0.1)],
    brancos: [re("3550308", "São Paulo", "SP", 28.4)],
    pretos: [re("3304557", "Rio de Janeiro", "RJ", 12.1)],
    prata: [re("3106200", "Belo Horizonte", "MG", 18.7)],
    vermelhos: [re("2611606", "Recife", "PE", 9.4)],
    cinza: [re("2927408", "Salvador", "BA", 14.2)],
    azul: [re("2304400", "Fortaleza", "CE", 11.3)],
    verde: [re("4314902", "Porto Alegre", "RS", 8.6)],
    amarelo: [re("1501402", "Belém", "PA", 7.1)],
    marrom: [re("2611606", "Recife", "PE", 3.4)],
    laranja: [re("1302603", "Manaus", "AM", 2.8)],
    bege: [re("5208707", "Goiânia", "GO", 2.1)],
    dourada: [re("3106200", "Belo Horizonte", "MG", 1.4)],
    roxa: [re("2304400", "Fortaleza", "CE", 0.9)],
    rosa: [re("1302603", "Manaus", "AM", 0.4)],
    grena: [re("4106902", "Curitiba", "PR", 0.3)],
    fantasia: [re("2304400", "Fortaleza", "CE", 0.2)],
    pesados: [re("5103403", "Cuiabá", "MT", 5.2)],
    eixos2: [re("3550308", "São Paulo", "SP", 93.4)],
    eixos1: [re("1302603", "Manaus", "AM", 41.2)],
    eixos3: [re("3509502", "Campinas", "SP", 2.7)],
    eixos4: [re("4106902", "Curitiba", "PR", 1.3)],
    eixos5OuMais: [re("5103403", "Cuiabá", "MT", 0.6)],
    marcas: [],
    modelos: [],
    exclusivasCarros: [],
    exclusivasMotos: [],
    marcasMaisNovas: [],
    marcasMaisAntigas: [],
    modelosMaisNovos: [],
    modelosMaisAntigos: [],
    marcasMaisImportadas: [],
    marcasMaisEspalhadas: [],
    modelosMaisImportados: [],
    modelosMaisEspalhados: [],
    corPredominante: null,
    combustivelPredominante: null,
    ...parcial,
  };
}

describe("nomeArquivoCartaoDestaques", () => {
  it("gera nomes por Brasil, UF e região", () => {
    expect(nomeArquivoCartaoDestaques()).toBe(
      "quantos-carros-destaques-brasil.png",
    );
    expect(nomeArquivoCartaoDestaques(FILTRO_DESTAQUES_PADRAO)).toBe(
      "quantos-carros-destaques-brasil.png",
    );
    expect(nomeArquivoCartaoDestaques({ regiao: null, uf: "PR" })).toBe(
      "quantos-carros-destaques-pr.png",
    );
    expect(nomeArquivoCartaoDestaques({ regiao: "nordeste", uf: null })).toBe(
      "quantos-carros-destaques-regiao-nordeste.png",
    );
  });

  it('"todos" (padrão): nome sem slug do tema', () => {
    expect(nomeArquivoCartaoDestaques(FILTRO_DESTAQUES_PADRAO, "todos")).toBe(
      "quantos-carros-destaques-brasil.png",
    );
    expect(
      nomeArquivoCartaoDestaques({ regiao: null, uf: "PR" }, "todos"),
    ).toBe("quantos-carros-destaques-pr.png");
  });

  it("inclui slug do tema no nome (Brasil, UF e região)", () => {
    expect(
      nomeArquivoCartaoDestaques(FILTRO_DESTAQUES_PADRAO, "curiosidades"),
    ).toBe("quantos-carros-destaques-brasil-curiosidades.png");
    expect(
      nomeArquivoCartaoDestaques(FILTRO_DESTAQUES_PADRAO, "recordes"),
    ).toBe("quantos-carros-destaques-brasil-recordes.png");
    expect(
      nomeArquivoCartaoDestaques(FILTRO_DESTAQUES_PADRAO, "recordes"),
    ).toBe("quantos-carros-destaques-brasil-recordes.png");
    expect(
      nomeArquivoCartaoDestaques(FILTRO_DESTAQUES_PADRAO, "curiosidades"),
    ).toBe("quantos-carros-destaques-brasil-curiosidades.png");
    expect(
      nomeArquivoCartaoDestaques(FILTRO_DESTAQUES_PADRAO, "recordes"),
    ).toBe("quantos-carros-destaques-brasil-recordes.png");
    expect(
      nomeArquivoCartaoDestaques({ regiao: null, uf: "SC" }, "curiosidades"),
    ).toBe("quantos-carros-destaques-sc-curiosidades.png");
    expect(
      nomeArquivoCartaoDestaques({ regiao: "sul", uf: null }, "recordes"),
    ).toBe("quantos-carros-destaques-regiao-sul-recordes.png");
  });
});

describe("título e subtítulo do cartão", () => {
  it("reflete Brasil, região e estado", () => {
    const ufs = meta.ufs;
    expect(tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, ufs)).toBe(
      "Destaques do Brasil",
    );
    expect(tituloCartaoDestaques({ regiao: null, uf: "PR" }, ufs)).toBe(
      "Destaques — Paraná",
    );
    expect(tituloCartaoDestaques({ regiao: "nordeste", uf: null }, ufs)).toBe(
      "Destaques — Região Nordeste",
    );
  });

  it("acrescenta rótulo do tema no título (sem mudar o padrão em Todos)", () => {
    const ufs = meta.ufs;
    expect(tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, ufs, "todos")).toBe(
      "Destaques do Brasil",
    );
    expect(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, ufs, "curiosidades"),
    ).toBe("Destaques do Brasil · Curiosidades");
    expect(
      tituloCartaoDestaques({ regiao: null, uf: "PR" }, ufs, "recordes"),
    ).toBe("Destaques — Paraná · Recordes");
    expect(
      tituloCartaoDestaques({ regiao: "nordeste", uf: null }, ufs, "recordes"),
    ).toBe("Destaques — Região Nordeste · Recordes");
  });

  it("monta subtítulo com mês e nota de recorte", () => {
    expect(
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
    ).toContain("50.000");
    expect(
      subtituloCartaoDestaques(
        "outubro de 2026",
        { regiao: null, uf: "PR" },
        {
          PR: "Paraná",
        },
      ),
    ).toBe("outubro de 2026 · Recorte: Paraná");
  });

  it("rodapé com SENATRAN • IBGE • Quantos Carros e mês", () => {
    expect(textoFonteCartaoDestaques("outubro de 2026")).toBe(
      "SENATRAN • IBGE • Quantos Carros · out/2026",
    );
  });
});

describe("montarDadosCartaoDestaques", () => {
  it("monta os 4 blocos no Brasil com dados completos", () => {
    const d = montarDestaques(dados, extras);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs),
      subtituloCartaoDestaques(
        "outubro de 2026",
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
      ),
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(cartao.titulo).toBe("Destaques do Brasil");
    expect(cartao.blocos).toHaveLength(4);
    expect(cartao.blocos[0]!.rotulo).toBe("Maior frota");
    expect(cartao.blocos[0]!.cidade).toMatch(/\(SP\)$/);
    expect(cartao.blocos[0]!.valor).toMatch(/veículos$/);
    expect(cartao.blocos[1]!.rotulo).toBe("Mais carros / 1.000 hab.");
    expect(cartao.blocos[2]!.rotulo).toBe("Maior % de motocicletas");
    expect(cartao.blocos[2]!.valor).toMatch(/%$/);
    expect(cartao.blocos[3]!.rotulo).toBe("Maior crescimento (2013→2026)");
    expect(cartao.fonte).toContain("SENATRAN • IBGE • Quantos Carros");
    expect(cartao.tema).toBe("todos");
  });

  it("respeita recorte por UF (Paraná)", () => {
    const filtro = { regiao: null, uf: "PR" as const };
    const d = montarDestaques(dados, extras, filtro);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(filtro, meta.ufs),
      subtituloCartaoDestaques("outubro de 2026", filtro, meta.ufs),
      d,
      filtro,
      "outubro de 2026",
    );
    expect(cartao.titulo).toBe("Destaques — Paraná");
    for (const b of cartao.blocos) {
      if (b.cidade !== "–") expect(b.cidade).toMatch(/\(PR\)$/);
    }
    expect(nomeArquivoCartaoDestaques(cartao.filtro)).toBe(
      "quantos-carros-destaques-pr.png",
    );
  });

  it("respeita recorte por região (Nordeste)", () => {
    const filtro = { regiao: "nordeste", uf: null };
    const d = montarDestaques(dados, extras, filtro);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(filtro, meta.ufs),
      subtituloCartaoDestaques("outubro de 2026", filtro, meta.ufs),
      d,
      filtro,
      "outubro de 2026",
    );
    expect(cartao.titulo).toBe("Destaques — Região Nordeste");
    expect(cartao.subtitulo).toContain("Nordeste");
    expect(nomeArquivoCartaoDestaques(cartao.filtro)).toBe(
      "quantos-carros-destaques-regiao-nordeste.png",
    );
  });

  it("usa autosPorMilGeral quando não há município ≥ 50 mil", () => {
    const d = baseDestaques({
      autosPorMil: [],
      autosPorMilGeral: re("4301602", "Bagé", "RS", 1200, {
        populacao: 6_000,
      }),
    });
    const cartao = montarDadosCartaoDestaques(
      "Destaques do Brasil",
      "outubro de 2026 · nota",
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(cartao.blocos[1]!.cidade).toBe("Bagé (RS)");
    expect(cartao.blocos[1]!.valor).toContain("/ 1.000 hab.");
  });

  it("participação positiva < 0,1% vira < 0,1%; crescimento com sinal intacto", () => {
    const cartao = montarDadosCartaoDestaques(
      "T",
      "S",
      baseDestaques({
        motosPct: [re("2304400", "Fortaleza", "CE", 0.04)],
        eletricos: [re("3550308", "São Paulo", "SP", 0)],
        crescimento: [re("5218805", "Rio Verde", "GO", 0.04)],
      }),
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(cartao.blocos[2]!.rotulo).toBe("Maior % de motocicletas");
    expect(cartao.blocos[2]!.valor).toBe("< 0,1%");
    expect(cartao.blocos[2]!.valor).not.toContain("%%");
    expect(cartao.blocos[3]!.rotulo).toBe("Maior crescimento (2013→2026)");
    // Variação com sinal: sem piso "< 0,1%" (0,04 arredonda para 0,0%).
    expect(cartao.blocos[3]!.valor).toBe("0,0%");
    expect(cartao.blocos[3]!.valor).not.toContain("< 0,1%");

    const zero = montarDadosCartaoDestaques(
      "T",
      "S",
      baseDestaques({
        motosPct: [re("2304400", "Fortaleza", "CE", 0)],
      }),
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(zero.blocos[2]!.valor).toBe("0,0%");
    expect(zero.blocos[2]!.valor).not.toContain("< 0,1%");

    const normal = montarDadosCartaoDestaques(
      "T",
      "S",
      baseDestaques(),
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(normal.blocos[2]!.valor).toBe("48,2%");
  });

  it("cai em Mais motos / 1.000 hab. ou Menor frota sem motosPct", () => {
    const comMotosMil = montarDadosCartaoDestaques(
      "T",
      "S",
      baseDestaques({ motosPct: [] }),
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(comMotosMil.blocos[2]!.rotulo).toBe("Mais motos / 1.000 hab.");
    expect(comMotosMil.blocos[2]!.cidade).toBe("Manaus (AM)");

    const semMotos = montarDadosCartaoDestaques(
      "T",
      "S",
      baseDestaques({ motosPct: [], motosPorMil: [] }),
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(semMotos.blocos[2]!.rotulo).toBe("Menor frota");
    expect(semMotos.blocos[2]!.cidade).toBe("Borá (SP)");
  });

  it("cai em Mais elétricos ou Menor frota sem crescimento", () => {
    const comElet = montarDadosCartaoDestaques(
      "T",
      "S",
      baseDestaques({ crescimento: [] }),
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(comElet.blocos[3]!.rotulo).toBe("Mais elétricos");
    expect(comElet.blocos[3]!.cidade).toBe("São Paulo (SP)");

    const semExtras = montarDadosCartaoDestaques(
      "T",
      "S",
      baseDestaques({ crescimento: [], eletricos: [] }),
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(semExtras.blocos[3]!.rotulo).toBe("Menor frota");
  });

  it("sem histórico/elétricos (extras ainda não carregados) usa fallbacks", () => {
    const d = montarDestaques(dados, {});
    expect(d.crescimento).toEqual([]);
    expect(d.eletricos).toEqual([]);
    const cartao = montarDadosCartaoDestaques(
      "Destaques do Brasil",
      "outubro de 2026 · nota",
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
    );
    expect(cartao.blocos[0]!.rotulo).toBe("Maior frota");
    expect(cartao.blocos[3]!.rotulo).toBe("Menor frota");
  });
});

describe("montarDadosCartaoDestaques — filtro por tema (?tema=)", () => {
  const mes = "outubro de 2026";

  function cartaoTema(
    tema: TemaDestaques,
    d: DestaquesCalculados = baseDestaques(),
    filtro = FILTRO_DESTAQUES_PADRAO,
    comModelo = false,
  ): DadosCartaoDestaques {
    return montarDadosCartaoDestaques(
      tituloCartaoDestaques(filtro, meta.ufs, tema),
      subtituloCartaoDestaques(mes, filtro, meta.ufs),
      d,
      filtro,
      mes,
      tema,
      comModelo,
    );
  }

  it('"todos": mesmo grid clássico e nome sem slug', () => {
    const d = baseDestaques();
    const padrao = cartaoTema("todos", d);
    const implicito = montarDadosCartaoDestaques(
      "Destaques do Brasil",
      `${mes} · nota`,
      d,
      FILTRO_DESTAQUES_PADRAO,
      mes,
    );
    expect(padrao.tema).toBe("todos");
    expect(padrao.titulo).toBe("Destaques do Brasil");
    expect(padrao.blocos.map((b) => b.rotulo)).toEqual(
      implicito.blocos.map((b) => b.rotulo),
    );
    expect(padrao.blocos[0]!.rotulo).toBe("Maior frota");
    expect(padrao.blocos[1]!.rotulo).toBe("Mais carros / 1.000 hab.");
    expect(padrao.blocos[2]!.rotulo).toBe("Maior % de motocicletas");
    expect(padrao.blocos[3]!.rotulo).toBe("Maior crescimento (2013→2026)");
    expect(nomeArquivoCartaoDestaques(padrao.filtro, padrao.tema)).toBe(
      "quantos-carros-destaques-brasil.png",
    );
  });

  it("recordes: 4 primeiros cartões municipais; título e arquivo com slug", () => {
    const cartao = cartaoTema("recordes");
    expect(cartao.tema).toBe("recordes");
    expect(cartao.titulo).toBe(
      `Destaques do Brasil · ${ROTULOS_TEMA_DESTAQUES.recordes}`,
    );
    expect(cartao.blocos.map((b) => b.rotulo)).toEqual([
      "Maior frota",
      "Menor frota",
      "Menos veículos / 1.000 hab.",
      "Mais carros / 1.000 hab.",
    ]);
    expect(cartao.blocos[0]!.cidade).toBe("São Paulo (SP)");
    expect(cartao.blocos[1]!.cidade).toBe("Borá (SP)");
    expect(cartao.blocos[2]!.cidade).toBe("São Luís (MA)");
    expect(cartao.blocos[3]!.cidade).toBe("Bagé (RS)");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema)).toBe(
      "quantos-carros-destaques-brasil-recordes.png",
    );
  });

  it("curiosidades: primeiros cartões do tema enxuto (crescimento + combustíveis)", () => {
    const cartao = cartaoTema("curiosidades");
    expect(cartao.titulo).toBe(
      `Destaques do Brasil · ${ROTULOS_TEMA_DESTAQUES.curiosidades}`,
    );
    expect(cartao.blocos.map((b) => b.rotulo)).toEqual([
      "Maior crescimento (2013→2026)",
      "Menor crescimento (2013→2026)",
      "Mais elétricos",
      "Mais diesel",
    ]);
    expect(cartao.blocos[0]!.cidade).toBe("Rio Verde (GO)");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema)).toBe(
      "quantos-carros-destaques-brasil-curiosidades.png",
    );
  });

  it("carros exclusivos: só o cartão de carros (completa com vazios)", () => {
    const d = baseDestaques({
      exclusivasCarros: [{ nome: "Ferrari", slug: "ferrari", total: 100 }],
      exclusivasMotos: [{ nome: "Triumph", slug: "triumph", total: 50 }],
    });
    const cartao = cartaoTema("carros-exclusivos", d);
    expect(cartao.titulo).toContain("Carros exclusivos");
    expect(cartao.blocos[0]!.rotulo).toMatch(/Carros exclusivos/i);
    expect(cartao.blocos.map((b) => b.rotulo).join(" ")).not.toMatch(
      /Motos exclusivas/i,
    );
    expect(cartao.blocos).toHaveLength(4);
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema)).toBe(
      "quantos-carros-destaques-brasil-carros-exclusivos.png",
    );
  });

  it("motos exclusivas: só o cartão de motos", () => {
    const d = baseDestaques({
      exclusivasCarros: [{ nome: "Ferrari", slug: "ferrari", total: 100 }],
      exclusivasMotos: [{ nome: "Triumph", slug: "triumph", total: 50 }],
    });
    const cartao = cartaoTema("motos-exclusivas", d);
    expect(cartao.titulo).toContain("Motos exclusivas");
    expect(cartao.blocos[0]!.rotulo).toMatch(/Motos exclusivas/i);
    expect(cartao.blocos.map((b) => b.rotulo).join(" ")).not.toMatch(
      /Carros exclusivos/i,
    );
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema)).toBe(
      "quantos-carros-destaques-brasil-motos-exclusivas.png",
    );
  });

  it("frota-tipos + comModelo: líderes usam modelo informado", () => {
    const d = baseDestaques({
      marcas: [{ nome: "Fiat", slug: "fiat", total: 9_000_000 }],
      modelos: [
        {
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          marcaNome: "—",
          marcaSlug: "sem-marca",
          total: 5_000_000,
        },
        {
          nome: "Gol",
          slug: "gol",
          marcaNome: "Volkswagen",
          marcaSlug: "volkswagen",
          total: 2_500_000,
        },
      ],
    });
    const comModelo = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "curiosidades"),
      subtituloCartaoDestaques(
        "outubro de 2026",
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
      ),
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "curiosidades",
      true,
      "modelos lideres",
    );
    const modelo = comModelo.blocos.find((b) => /modelo/i.test(b.rotulo));
    expect(modelo?.cidade).toBe("Volkswagen Gol");
    expect(modelo?.cidade ?? "").not.toContain("Sem modelo informado");
  });

  it("combina tema com recorte geográfico (UF / região)", () => {
    const filtroUf = { regiao: null, uf: "PR" as const };
    const cartaoUf = cartaoTema("curiosidades", baseDestaques(), filtroUf);
    expect(cartaoUf.titulo).toBe("Destaques — Paraná · Curiosidades");
    expect(nomeArquivoCartaoDestaques(cartaoUf.filtro, cartaoUf.tema)).toBe(
      "quantos-carros-destaques-pr-curiosidades.png",
    );

    const filtroReg = { regiao: "sul", uf: null };
    const cartaoReg = cartaoTema("recordes", baseDestaques(), filtroReg);
    expect(cartaoReg.titulo).toBe("Destaques — Região Sul · Recordes");
    expect(nomeArquivoCartaoDestaques(cartaoReg.filtro, cartaoReg.tema)).toBe(
      "quantos-carros-destaques-regiao-sul-recordes.png",
    );
  });

  it("cobre todos os temas válidos (rótulo + slug no arquivo)", () => {
    for (const tema of TEMAS_DESTAQUES) {
      const cartao = cartaoTema(tema);
      expect(cartao.tema).toBe(tema);
      expect(cartao.blocos).toHaveLength(4);
      if (tema === "todos") {
        expect(cartao.titulo).toBe("Destaques do Brasil");
        expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema)).toBe(
          "quantos-carros-destaques-brasil.png",
        );
      } else {
        expect(cartao.titulo).toContain(ROTULOS_TEMA_DESTAQUES[tema]);
        expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema)).toBe(
          `quantos-carros-destaques-brasil-${tema}.png`,
        );
      }
    }
  });

  it("montarDadosCartaoDestaquesDaPagina lê ?tema= e ?com_modelo=1 do hash", () => {
    limparCacheCartaoDestaques();
    const d = baseDestaques({
      marcas: [{ nome: "Fiat", slug: "fiat", total: 1 }],
      modelos: [
        {
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          marcaNome: "X",
          marcaSlug: "x",
          total: 9,
        },
        {
          nome: "Uno",
          slug: "uno",
          marcaNome: "Fiat",
          marcaSlug: "fiat",
          total: 3,
        },
      ],
      marcasMaisNovas: [],
      marcasMaisAntigas: [],
    });
    atualizarCacheCartaoDestaques({
      filtro: FILTRO_DESTAQUES_PADRAO,
      destaques: d,
      mes: dados.frota.mes,
      ufs: meta.ufs,
      consulta: "",
    });
    const modelo = montarDadosCartaoDestaquesDaPagina(
      dados,
      "#/destaques?tema=recordes&com_modelo=1",
    );
    expect(modelo).not.toBeNull();
    expect(modelo!.tema).toBe("recordes");
    expect(modelo!.titulo).toContain("Recordes");
    expect(modelo!.blocos[0]!.rotulo).toBe("Maior frota");
    expect(nomeArquivoCartaoDestaques(modelo!.filtro, modelo!.tema)).toBe(
      "quantos-carros-destaques-brasil-recordes.png",
    );
    // ?com_modelo=1 + curiosidades: modelos líderes sem "Sem modelo informado".
    const comModelo = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "curiosidades"),
      modelo!.subtitulo,
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "curiosidades",
      true,
      "modelos lideres",
    );
    const blocoModelo = comModelo.blocos.find((b) => /modelo/i.test(b.rotulo));
    expect(blocoModelo?.cidade).toBe("Fiat Uno");
    expect(blocoModelo?.cidade ?? "").not.toContain("Sem modelo informado");
    limparCacheCartaoDestaques();
  });
});

describe("cartão PNG — busca textual", () => {
  const d = montarDestaques(dados, extras);

  it("consulta vazia: grid clássico e nome sem slug de busca", () => {
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", ""),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "",
    );
    expect(cartao.titulo).toBe("Destaques do Brasil");
    expect(cartao.titulo).not.toContain("filtro:");
    expect(cartao.blocos[0]!.rotulo).toBe("Maior frota");
    expect(cartao.consulta).toBe("");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "")).toBe(
      "quantos-carros-destaques-brasil.png",
    );
  });

  it("busca isolada: título com filtro; blocos dos cartões; slug no arquivo", () => {
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "diesel",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "diesel",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "diesel"');
    expect(cartao.consulta).toBe("diesel");
    expect(cartao.blocos[0]!.rotulo).toBe("Mais diesel");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "diesel"),
    ).toBe("quantos-carros-destaques-brasil-diesel.png");
  });

  it("busca tracao: bloco do cartão de veículos de tração", () => {
    const especieMapa = ler<MapaDim>("dim/mapa/especie.json");
    const metaEsp = ler<{
      dimensoes: { especie: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comEsp = montarDestaques(dados, {
      ...extras,
      especie: {
        mapa: especieMapa,
        categorias: metaEsp.dimensoes.especie.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "tracao",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEsp,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "tracao",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "tracao"');
    expect(cartao.consulta).toBe("tracao");
    expect(cartao.blocos[0]!.rotulo).toBe("Mais tração (%)");
    expect(cartao.blocos[0]!.cidade).toMatch(/\([A-Z]{2}\)$/);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "tracao"),
    ).toBe("quantos-carros-destaques-brasil-tracao.png");
  });

  it("busca especial: bloco do cartão de veículos especiais", () => {
    const especieMapa = ler<MapaDim>("dim/mapa/especie.json");
    const metaEsp = ler<{
      dimensoes: { especie: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comEsp = montarDestaques(dados, {
      ...extras,
      especie: {
        mapa: especieMapa,
        categorias: metaEsp.dimensoes.especie.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "especial",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEsp,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "especial",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "especial"');
    expect(cartao.consulta).toBe("especial");
    expect(cartao.blocos[0]!.rotulo).toBe("Mais especiais (%)");
    expect(cartao.blocos[0]!.cidade).toMatch(/\([A-Z]{2}\)$/);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "especial"),
    ).toBe("quantos-carros-destaques-brasil-especial.png");
  });

  it("busca corrida: bloco do cartão de veículos de corrida", () => {
    const especieMapa = ler<MapaDim>("dim/mapa/especie.json");
    const metaEsp = ler<{
      dimensoes: { especie: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comEsp = montarDestaques(dados, {
      ...extras,
      especie: {
        mapa: especieMapa,
        categorias: metaEsp.dimensoes.especie.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "corrida",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEsp,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "corrida",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "corrida"');
    expect(cartao.consulta).toBe("corrida");
    expect(cartao.blocos[0]!.rotulo).toBe("Mais corrida (%)");
    expect(cartao.blocos[0]!.cidade).toMatch(/\([A-Z]{2}\)$/);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "corrida"),
    ).toBe("quantos-carros-destaques-brasil-corrida.png");
  });

  it("busca passageiro: bloco do cartão de veículos de passageiros", () => {
    const especieMapa = ler<MapaDim>("dim/mapa/especie.json");
    const metaEsp = ler<{
      dimensoes: { especie: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comEsp = montarDestaques(dados, {
      ...extras,
      especie: {
        mapa: especieMapa,
        categorias: metaEsp.dimensoes.especie.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "passageiro",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEsp,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "passageiro",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "passageiro"');
    expect(cartao.consulta).toBe("passageiro");
    expect(cartao.blocos[0]!.rotulo).toBe("Mais passageiros (%)");
    expect(cartao.blocos[0]!.cidade).toMatch(/\([A-Z]{2}\)$/);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "passageiro"),
    ).toBe("quantos-carros-destaques-brasil-passageiro.png");
  });

  it("busca roubo: bloco do cartão de restrição por roubo/furto", () => {
    const restricaoMapa = ler<MapaDim>("dim/mapa/restricao.json");
    const metaRest = ler<{
      dimensoes: { restricao: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comRest = montarDestaques(dados, {
      ...extras,
      restricao: {
        mapa: restricaoMapa,
        categorias: metaRest.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "roubo",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comRest,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "roubo",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "roubo"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais restrição roubo/furto (%)");
    expect(cartao.blocos[0]!.cidade).toContain("(");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "roubo"),
    ).toBe("quantos-carros-destaques-brasil-roubo.png");
  });

  it("busca livre: bloco do cartão de veículos sem restrição", () => {
    const restricaoMapa = ler<MapaDim>("dim/mapa/restricao.json");
    const metaRest = ler<{
      dimensoes: { restricao: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comRest = montarDestaques(dados, {
      ...extras,
      restricao: {
        mapa: restricaoMapa,
        categorias: metaRest.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "livre",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comRest,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "livre",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "livre"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais sem restrição (%)");
    expect(cartao.blocos[0]!.cidade).toContain("(");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "livre"),
    ).toBe("quantos-carros-destaques-brasil-livre.png");
  });

  it("busca detran: bloco do cartão de restrição administrativa", () => {
    const restricaoMapa = ler<MapaDim>("dim/mapa/restricao.json");
    const metaRest = ler<{
      dimensoes: { restricao: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comRest = montarDestaques(dados, {
      ...extras,
      restricao: {
        mapa: restricaoMapa,
        categorias: metaRest.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "detran",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comRest,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "detran",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "detran"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais restrição administrativa (%)");
    expect(cartao.blocos[0]!.cidade).toContain("(");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "detran"),
    ).toBe("quantos-carros-destaques-brasil-detran.png");
  });

  it("busca gravame: bloco do cartão de reserva de domínio", () => {
    const restricaoMapa = ler<MapaDim>("dim/mapa/restricao.json");
    const metaRest = ler<{
      dimensoes: { restricao: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comRest = montarDestaques(dados, {
      ...extras,
      restricao: {
        mapa: restricaoMapa,
        categorias: metaRest.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gravame",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comRest,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gravame",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "gravame"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais reserva de domínio (%)");
    expect(cartao.blocos[0]!.cidade).toContain("(");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "gravame"),
    ).toBe("quantos-carros-destaques-brasil-gravame.png");
  });

  it("busca penhora: bloco do cartão de penhor", () => {
    const restricaoMapa = ler<MapaDim>("dim/mapa/restricao.json");
    const metaRest = ler<{
      dimensoes: { restricao: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comRest = montarDestaques(dados, {
      ...extras,
      restricao: {
        mapa: restricaoMapa,
        categorias: metaRest.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "penhora",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comRest,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "penhora",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "penhora"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais penhor (%)");
    expect(cartao.blocos[0]!.cidade).toContain("(");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "penhora"),
    ).toBe("quantos-carros-destaques-brasil-penhora.png");
  });

  it("busca cavalos: bloco do cartão de 151 a 200 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    expect(comPot.potencia151a200.length).toBe(3);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "cavalos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "cavalos",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "cavalos"');
    expect(
      cartao.blocos.some(
        (b) => b.rotulo === "Mais veículos de 151 a 200 cv (%)",
      ),
    ).toBe(true);
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 151 a 200 cv (%)",
    )!;
    expect(bloco.cidade).toContain(comPot.potencia151a200[0]!.nome);
    expect(bloco.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "cavalos"),
    ).toBe("quantos-carros-destaques-brasil-cavalos.png");
  });

  it("busca sedan: bloco do cartão de 126 a 150 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    expect(comPot.potencia126a150.length).toBe(3);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "sedan",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "sedan",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "sedan"');
    expect(
      cartao.blocos.some(
        (b) => b.rotulo === "Mais veículos de 126 a 150 cv (%)",
      ),
    ).toBe(true);
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 126 a 150 cv (%)",
    )!;
    expect(bloco.cidade).toContain(comPot.potencia126a150[0]!.nome);
    expect(bloco.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "sedan"),
    ).toBe("quantos-carros-destaques-brasil-sedan.png");
  });

  it("busca hatch: bloco do cartão de 101 a 125 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    expect(comPot.potencia101a125.length).toBe(3);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hatch",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hatch",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "hatch"');
    expect(
      cartao.blocos.some(
        (b) => b.rotulo === "Mais veículos de 101 a 125 cv (%)",
      ),
    ).toBe(true);
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 101 a 125 cv (%)",
    )!;
    expect(bloco.cidade).toContain(comPot.potencia101a125[0]!.nome);
    expect(bloco.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hatch"),
    ).toBe("quantos-carros-destaques-brasil-hatch.png");
  });

  it("busca popular: bloco do cartão de 76 a 100 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    expect(comPot.potencia76a100.length).toBe(3);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "popular",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "popular",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "popular"');
    expect(
      cartao.blocos.some(
        (b) => b.rotulo === "Mais veículos de 76 a 100 cv (%)",
      ),
    ).toBe(true);
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 76 a 100 cv (%)",
    )!;
    expect(bloco.cidade).toContain(comPot.potencia76a100[0]!.nome);
    expect(bloco.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "popular"),
    ).toBe("quantos-carros-destaques-brasil-popular.png");
  });

  it("busca subcompacto: bloco do cartão de 51 a 75 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    expect(comPot.potencia51a75.length).toBe(3);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "subcompacto",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "subcompacto",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "subcompacto"');
    expect(
      cartao.blocos.some((b) => b.rotulo === "Mais veículos de 51 a 75 cv (%)"),
    ).toBe(true);
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 51 a 75 cv (%)",
    )!;
    expect(bloco.cidade).toContain(comPot.potencia51a75[0]!.nome);
    expect(bloco.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "subcompacto"),
    ).toBe("quantos-carros-destaques-brasil-subcompacto.png");
  });

  it("busca fusca: bloco do cartão de 21 a 50 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    expect(comPot.potencia21a50.length).toBe(3);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "fusca",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "fusca",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "fusca"');
    expect(
      cartao.blocos.some((b) => b.rotulo === "Mais veículos de 21 a 50 cv (%)"),
    ).toBe(true);
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 21 a 50 cv (%)",
    )!;
    expect(bloco.cidade).toContain(comPot.potencia21a50[0]!.nome);
    expect(bloco.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "fusca"),
    ).toBe("quantos-carros-destaques-brasil-fusca.png");
  });

  it("busca 76-100: bloco do cartão de 76 a 100 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "76-100",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "76-100",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 76 a 100 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potencia76a100[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "76-100"),
    ).toBe("quantos-carros-destaques-brasil-76-100.png");
  });

  it("busca 51-75: bloco do cartão de 51 a 75 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "51-75",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "51-75",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 51 a 75 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potencia51a75[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "51-75"),
    ).toBe("quantos-carros-destaques-brasil-51-75.png");
  });

  it("busca 21-50: bloco do cartão de 21 a 50 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "21-50",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "21-50",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 21 a 50 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potencia21a50[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "21-50"),
    ).toBe("quantos-carros-destaques-brasil-21-50.png");
  });

  it("busca cinquentinha: bloco do cartão de até 20 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "cinquentinha",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "cinquentinha",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de até 20 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potenciaAte20[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "cinquentinha"),
    ).toBe("quantos-carros-destaques-brasil-cinquentinha.png");
  });

  it("busca ate-20: bloco do cartão de até 20 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "ate-20",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "ate-20",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de até 20 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potenciaAte20[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "ate-20"),
    ).toBe("quantos-carros-destaques-brasil-ate-20.png");
  });

  it("busca superesportivo: bloco do cartão acima de 500 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "superesportivo",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "superesportivo",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos acima de 500 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potenciaAcima500[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "superesportivo"),
    ).toBe("quantos-carros-destaques-brasil-superesportivo.png");
  });

  it("busca acima-500: bloco do cartão acima de 500 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "acima-500",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "acima-500",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos acima de 500 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potenciaAcima500[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "acima-500"),
    ).toBe("quantos-carros-destaques-brasil-acima-500.png");
  });

  it("busca v8: bloco do cartão de 301 a 500 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "v8"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "v8",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 301 a 500 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potencia301a500[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "v8")).toBe(
      "quantos-carros-destaques-brasil-v8.png",
    );
  });

  it("busca 301-500: bloco do cartão de 301 a 500 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "301-500",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "301-500",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 301 a 500 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potencia301a500[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "301-500"),
    ).toBe("quantos-carros-destaques-brasil-301-500.png");
  });

  it("busca caminhonete: bloco do cartão de 201 a 300 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "caminhonete",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "caminhonete",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 201 a 300 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potencia201a300[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "caminhonete"),
    ).toBe("quantos-carros-destaques-brasil-caminhonete.png");
  });

  it("busca 201-300: bloco do cartão de 201 a 300 cv", () => {
    const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
    const metaPot = ler<{
      dimensoes: { potencia: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comPot = montarDestaques(dados, {
      ...extras,
      potencia: {
        mapa: potenciaMapa,
        categorias: metaPot.dimensoes.potencia.categorias.map((c) => c.slug),
      },
    });
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "201-300",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comPot,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "201-300",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 201 a 300 cv (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comPot.potencia201a300[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "201-300"),
    ).toBe("quantos-carros-destaques-brasil-201-300.png");
  });

  it("busca baixa: bloco do cartão de baixa de alienação judicial", () => {
    const restricaoMapa = ler<MapaDim>("dim/mapa/restricao.json");
    const metaRest = ler<{
      dimensoes: { restricao: { categorias: CategoriaDim[] } };
    }>("dim/meta.json");
    const comRest = montarDestaques(dados, {
      ...extras,
      restricao: {
        mapa: restricaoMapa,
        categorias: metaRest.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    expect(comRest.baixaAlienacaoJudicial.length).toBe(3);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "baixa",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comRest,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "baixa",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "baixa"');
    expect(
      cartao.blocos.some(
        (b) => b.rotulo === "Mais baixa de alienação judicial (%)",
      ),
    ).toBe(true);
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais baixa de alienação judicial (%)",
    )!;
    expect(bloco.cidade).toContain(comRest.baixaAlienacaoJudicial[0]!.nome);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "baixa"),
    ).toBe("quantos-carros-destaques-brasil-baixa.png");
  });

  it("busca queda: bloco do cartão Menor crescimento", () => {
    expect(d.menorCrescimento[0]).toBeTruthy();
    const lider = d.menorCrescimento[0]!;
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "queda",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "queda",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "queda"');
    expect(cartao.blocos[0]!.rotulo).toBe("Menor crescimento (2013→2026)");
    expect(cartao.blocos[0]!.cidade).toBe(`${lider.nome} (${lider.uf})`);
    expect(cartao.blocos[0]!.valor).toMatch(/%$/);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "queda"),
    ).toBe("quantos-carros-destaques-brasil-queda.png");
  });

  it("busca bege: bloco do cartão de veículos beges", () => {
    const corMapa = ler<MapaDim>("dim/mapa/cor.json");
    const comCor = montarDestaques(dados, {
      ...extras,
      cor: {
        mapa: corMapa,
        categorias: dimMeta.dimensoes.cor.categorias.map((c) => c.slug),
      },
    });
    expect(comCor.bege.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "bege"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comCor,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "bege",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "bege"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais beges (%)");
    expect(cartao.blocos[0]!.cidade).toContain(comCor.bege[0]!.nome);
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "bege")).toBe(
      "quantos-carros-destaques-brasil-bege.png",
    );
  });

  it("busca dourada: bloco do cartão de veículos dourados", () => {
    const corMapa = ler<MapaDim>("dim/mapa/cor.json");
    const comCor = montarDestaques(dados, {
      ...extras,
      cor: {
        mapa: corMapa,
        categorias: dimMeta.dimensoes.cor.categorias.map((c) => c.slug),
      },
    });
    expect(comCor.dourada.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "dourada",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comCor,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "dourada",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "dourada"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais dourados (%)");
    expect(cartao.blocos[0]!.cidade).toContain(comCor.dourada[0]!.nome);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "dourada"),
    ).toBe("quantos-carros-destaques-brasil-dourada.png");
  });

  it("busca roxa: bloco do cartão de veículos roxos", () => {
    const corMapa = ler<MapaDim>("dim/mapa/cor.json");
    const comCor = montarDestaques(dados, {
      ...extras,
      cor: {
        mapa: corMapa,
        categorias: dimMeta.dimensoes.cor.categorias.map((c) => c.slug),
      },
    });
    expect(comCor.roxa.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "roxa"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comCor,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "roxa",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "roxa"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais roxos (%)");
    expect(cartao.blocos[0]!.cidade).toContain(comCor.roxa[0]!.nome);
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "roxa")).toBe(
      "quantos-carros-destaques-brasil-roxa.png",
    );
  });

  it("busca rosa: bloco do cartão de veículos rosas", () => {
    const corMapa = ler<MapaDim>("dim/mapa/cor.json");
    const comCor = montarDestaques(dados, {
      ...extras,
      cor: {
        mapa: corMapa,
        categorias: dimMeta.dimensoes.cor.categorias.map((c) => c.slug),
      },
    });
    expect(comCor.rosa.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "rosa"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comCor,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "rosa",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "rosa"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais rosas (%)");
    expect(cartao.blocos[0]!.cidade).toContain(comCor.rosa[0]!.nome);
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "rosa")).toBe(
      "quantos-carros-destaques-brasil-rosa.png",
    );
  });

  it("busca grená: bloco do cartão de veículos grená", () => {
    const corMapa = ler<MapaDim>("dim/mapa/cor.json");
    const comCor = montarDestaques(dados, {
      ...extras,
      cor: {
        mapa: corMapa,
        categorias: dimMeta.dimensoes.cor.categorias.map((c) => c.slug),
      },
    });
    expect(comCor.grena.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "grena",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comCor,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "grena",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "grena"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais grenás (%)");
    expect(cartao.blocos[0]!.cidade).toContain(comCor.grena[0]!.nome);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "grena"),
    ).toBe("quantos-carros-destaques-brasil-grena.png");
  });

  it("busca fantasia: bloco do cartão de veículos fantasia", () => {
    const corMapa = ler<MapaDim>("dim/mapa/cor.json");
    const comCor = montarDestaques(dados, {
      ...extras,
      cor: {
        mapa: corMapa,
        categorias: dimMeta.dimensoes.cor.categorias.map((c) => c.slug),
      },
    });
    expect(comCor.fantasia.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "fantasia",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comCor,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "fantasia",
    );
    expect(cartao.titulo).toBe('Destaques do Brasil — filtro: "fantasia"');
    expect(cartao.blocos[0]!.rotulo).toBe("Mais fantasias (%)");
    expect(cartao.blocos[0]!.cidade).toContain(comCor.fantasia[0]!.nome);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "fantasia"),
    ).toBe("quantos-carros-destaques-brasil-fantasia.png");
  });

  it("busca dois eixos: bloco do cartão de 2 eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos2.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "dois eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "dois eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 2 eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos2[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "dois eixos"),
    ).toBe("quantos-carros-destaques-brasil-dois-eixos.png");
  });

  it("busca 2 eixos: bloco do cartão de 2 eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos2.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "2 eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "2 eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 2 eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos2[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "2 eixos"),
    ).toBe("quantos-carros-destaques-brasil-2-eixos.png");
  });

  it("busca um eixo: bloco do cartão de 1 eixo", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos1.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "um eixo",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "um eixo",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 1 eixo (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos1[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "um eixo"),
    ).toBe("quantos-carros-destaques-brasil-um-eixo.png");
  });

  it("busca 1 eixo: bloco do cartão de 1 eixo", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos1.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "1 eixo",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "1 eixo",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 1 eixo (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos1[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "1 eixo"),
    ).toBe("quantos-carros-destaques-brasil-1-eixo.png");
  });

  it("busca três eixos: bloco do cartão de 3 eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos3.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "três eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "três eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 3 eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos3[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "três eixos"),
    ).toBe("quantos-carros-destaques-brasil-tres-eixos.png");
  });

  it("busca 3 eixos: bloco do cartão de 3 eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos3.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "3 eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "3 eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 3 eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos3[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "3 eixos"),
    ).toBe("quantos-carros-destaques-brasil-3-eixos.png");
  });

  it("busca quatro eixos: bloco do cartão de 4 eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos4.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "quatro eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "quatro eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 4 eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos4[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "quatro eixos"),
    ).toBe("quantos-carros-destaques-brasil-quatro-eixos.png");
  });

  it("busca 4 eixos: bloco do cartão de 4 eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos4.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "4 eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "4 eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 4 eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos4[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "4 eixos"),
    ).toBe("quantos-carros-destaques-brasil-4-eixos.png");
  });

  it("busca cinco ou mais eixos: bloco do cartão de 5 ou mais eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos5OuMais.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "cinco ou mais eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "cinco ou mais eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 5 ou mais eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos5OuMais[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "cinco ou mais eixos",
      ),
    ).toBe("quantos-carros-destaques-brasil-cinco-ou-mais-eixos.png");
  });

  it("busca 5 ou mais eixos: bloco do cartão de 5 ou mais eixos", () => {
    const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
    const comEixos = montarDestaques(dados, {
      ...extras,
      eixos: {
        mapa: eixosMapa,
        categorias: dimMeta.dimensoes.eixos.categorias.map((c) => c.slug),
      },
    });
    expect(comEixos.eixos5OuMais.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "5 ou mais eixos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comEixos,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "5 ou mais eixos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais veículos de 5 ou mais eixos (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comEixos.eixos5OuMais[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "5 ou mais eixos"),
    ).toBe("quantos-carros-destaques-brasil-5-ou-mais-eixos.png");
  });

  it("busca hev: bloco do cartão híbridos gasolina/elétrico", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "hev"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hev",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos gasolina/elétrico (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hev")).toBe(
      "quantos-carros-destaques-brasil-hev.png",
    );
  });

  it("busca hibridos: bloco do cartão híbridos gasolina/elétrico", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hibridos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hibridos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos gasolina/elétrico (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hibridos"),
    ).toBe("quantos-carros-destaques-brasil-hibridos.png");
  });

  it("busca hibrido flex: bloco do cartão híbridos flex", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaAlcoolEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hibrido flex",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hibrido flex",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos flex (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaAlcoolEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hibrido flex"),
    ).toBe("quantos-carros-destaques-brasil-hibrido-flex.png");
  });

  it("busca hibridos: bloco do cartão híbridos flex", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaAlcoolEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hibridos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hibridos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos flex (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaAlcoolEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hibridos"),
    ).toBe("quantos-carros-destaques-brasil-hibridos.png");
  });

  it("busca phev: bloco do cartão híbridos plug-in", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.hibridoPlugIn.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "phev"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "phev",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos plug-in (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.hibridoPlugIn[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "phev")).toBe(
      "quantos-carros-destaques-brasil-phev.png",
    );
  });

  it("busca hibridos: bloco do cartão híbridos plug-in", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.hibridoPlugIn.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hibridos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hibridos",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos plug-in (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.hibridoPlugIn[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hibridos"),
    ).toBe("quantos-carros-destaques-brasil-hibridos.png");
  });

  it("busca trifuel: bloco do cartão flex + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.flexGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "trifuel",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "trifuel",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais flex + GNV (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.flexGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "trifuel"),
    ).toBe("quantos-carros-destaques-brasil-trifuel.png");
  });

  it("busca flex gnv: bloco do cartão flex + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.flexGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "flex gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "flex gnv",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais flex + GNV (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.flexGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "flex gnv"),
    ).toBe("quantos-carros-destaques-brasil-flex-gnv.png");
  });

  it("busca gasolina gnv: bloco do cartão gasolina + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gasolina gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gasolina gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais gasolina + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "gasolina gnv"),
    ).toBe("quantos-carros-destaques-brasil-gasolina-gnv.png");
  });

  it("busca gasolina + gnv: bloco do cartão gasolina + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gasolina + gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gasolina + gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais gasolina + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "gasolina + gnv"),
    ).toBe("quantos-carros-destaques-brasil-gasolina-gnv.png");
  });

  it("busca hibrido puro: bloco do cartão híbridos", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.hibrido.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hibrido puro",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hibrido puro",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais híbridos (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.hibrido[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hibrido puro"),
    ).toBe("quantos-carros-destaques-brasil-hibrido-puro.png");
  });

  it("busca categoria hibrido: bloco do cartão híbridos", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.hibrido.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "categoria hibrido",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "categoria hibrido",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais híbridos (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.hibrido[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "categoria hibrido",
      ),
    ).toBe("quantos-carros-destaques-brasil-categoria-hibrido.png");
  });

  it("busca hibrido diesel: bloco do cartão híbridos diesel/elétrico", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.dieselEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hibrido diesel",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hibrido diesel",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos diesel/elétrico (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.dieselEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hibrido diesel"),
    ).toBe("quantos-carros-destaques-brasil-hibrido-diesel.png");
  });

  it("busca caminhao hibrido: bloco do cartão híbridos diesel/elétrico", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.dieselEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "caminhao hibrido",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "caminhao hibrido",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbridos diesel/elétrico (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.dieselEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "caminhao hibrido",
      ),
    ).toBe("quantos-carros-destaques-brasil-caminhao-hibrido.png");
  });

  it("busca alcool gnv: bloco do cartão álcool + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.alcoolGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "alcool gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "alcool gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais álcool + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.alcoolGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "alcool gnv"),
    ).toBe("quantos-carros-destaques-brasil-alcool-gnv.png");
  });

  it("busca etanol gnv: bloco do cartão álcool + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.alcoolGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "etanol gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "etanol gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais álcool + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.alcoolGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "etanol gnv"),
    ).toBe("quantos-carros-destaques-brasil-etanol-gnv.png");
  });

  it("busca fonte externa: bloco do cartão elétrico (fonte externa)", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.eletricoFonteExterna.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "fonte externa",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "fonte externa",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais elétricos fonte externa (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.eletricoFonteExterna[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "fonte externa"),
    ).toBe("quantos-carros-destaques-brasil-fonte-externa.png");
  });

  it("busca bev: bloco do cartão elétrico (fonte externa)", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.eletricoFonteExterna.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "bev"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "bev",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais elétricos fonte externa (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.eletricoFonteExterna[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "bev")).toBe(
      "quantos-carros-destaques-brasil-bev.png",
    );
  });

  it("busca fonte interna: bloco do cartão elétrico (fonte interna)", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.eletricoFonteInterna.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "fonte interna",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "fonte interna",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais elétricos fonte interna (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.eletricoFonteInterna[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "fonte interna"),
    ).toBe("quantos-carros-destaques-brasil-fonte-interna.png");
  });

  it("busca bateria interna: bloco do cartão elétrico (fonte interna)", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.eletricoFonteInterna.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "bateria interna",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "bateria interna",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais elétricos fonte interna (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.eletricoFonteInterna[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "bateria interna"),
    ).toBe("quantos-carros-destaques-brasil-bateria-interna.png");
  });

  it("busca gasol gas natural: bloco do cartão gasolina / gás natural", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaGasNatural.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gasol gas natural",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gasol gas natural",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais gasolina / gás natural (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaGasNatural[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "gasol gas natural",
      ),
    ).toBe("quantos-carros-destaques-brasil-gasol-gas-natural.png");
  });

  it("busca gas natural gasolina: bloco do cartão gasolina / gás natural", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasolinaGasNatural.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gas natural gasolina",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gas natural gasolina",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais gasolina / gás natural (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasolinaGasNatural[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "gas natural gasolina",
      ),
    ).toBe("quantos-carros-destaques-brasil-gas-natural-gasolina.png");
  });

  it("busca gas metano: bloco do cartão gás metano", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasMetano.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gas metano",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gas metano",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais gás metano (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasMetano[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "gas metano"),
    ).toBe("quantos-carros-destaques-brasil-gas-metano.png");
  });

  it("busca biometano: bloco do cartão gás metano", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasMetano.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "biometano",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "biometano",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais gás metano (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasMetano[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "biometano"),
    ).toBe("quantos-carros-destaques-brasil-biometano.png");
  });

  it("busca alcool/gas natural: bloco do cartão álcool / gás natural", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.alcoolGasNatural.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "alcool/gas natural",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "alcool/gas natural",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais álcool / gás natural (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.alcoolGasNatural[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "alcool/gas natural",
      ),
    ).toBe("quantos-carros-destaques-brasil-alcool-gas-natural.png");
  });

  it("busca álcool/gás natural: bloco do cartão álcool / gás natural", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.alcoolGasNatural.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "álcool/gás natural",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "álcool/gás natural",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais álcool / gás natural (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.alcoolGasNatural[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "álcool/gás natural",
      ),
    ).toBe("quantos-carros-destaques-brasil-alcool-gas-natural.png");
  });

  it("busca diesel/gnv: bloco do cartão diesel + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.dieselGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "diesel/gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "diesel/gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais diesel + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.dieselGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "diesel/gnv"),
    ).toBe("quantos-carros-destaques-brasil-diesel-gnv.png");
  });

  it("busca diesel + gnv: bloco do cartão diesel + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.dieselGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "diesel + gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "diesel + gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais diesel + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.dieselGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "diesel + gnv"),
    ).toBe("quantos-carros-destaques-brasil-diesel-gnv.png");
  });

  it("busca gasogenio: bloco do cartão gasogênio", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasogenio.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gasogenio",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gasogenio",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais gasogênio (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasogenio[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "gasogenio"),
    ).toBe("quantos-carros-destaques-brasil-gasogenio.png");
  });

  it("busca gás de madeira: bloco do cartão gasogênio", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gasogenio.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gás de madeira",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gás de madeira",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais gasogênio (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gasogenio[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "gás de madeira"),
    ).toBe("quantos-carros-destaques-brasil-gas-de-madeira.png");
  });

  it("busca gnl: bloco do cartão GNL", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gnl.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(FILTRO_DESTAQUES_PADRAO, meta.ufs, "todos", "gnl"),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gnl",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais GNL (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gnl[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "gnl")).toBe(
      "quantos-carros-destaques-brasil-gnl.png",
    );
  });

  it("busca gás natural liquefeito: bloco do cartão GNL", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.gnl.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "gás natural liquefeito",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "gás natural liquefeito",
    );
    const bloco = cartao.blocos.find((b) => b.rotulo === "Mais GNL (%)");
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.gnl[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "gás natural liquefeito",
      ),
    ).toBe("quantos-carros-destaques-brasil-gas-natural-liquefeito.png");
  });

  it("busca diesel/gas natural: bloco do cartão diesel / gás natural", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.dieselGasNatural.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "diesel/gas natural",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "diesel/gas natural",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais diesel / gás natural (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.dieselGasNatural[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "diesel/gas natural",
      ),
    ).toBe("quantos-carros-destaques-brasil-diesel-gas-natural.png");
  });

  it("busca diesel/gás natural: bloco do cartão diesel / gás natural", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.dieselGasNatural.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "diesel/gás natural",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "diesel/gás natural",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais diesel / gás natural (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.dieselGasNatural[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "diesel/gás natural",
      ),
    ).toBe("quantos-carros-destaques-brasil-diesel-gas-natural.png");
  });

  it("busca celula: bloco do cartão célula de combustível", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.celulaCombustivel.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "celula",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "celula",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais célula de combustível (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.celulaCombustivel[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "celula"),
    ).toBe("quantos-carros-destaques-brasil-celula.png");
  });

  it("busca célula de combustível: bloco do cartão célula de combustível", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.celulaCombustivel.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "célula de combustível",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "célula de combustível",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais célula de combustível (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.celulaCombustivel[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "célula de combustível",
      ),
    ).toBe("quantos-carros-destaques-brasil-celula-de-combustivel.png");
  });

  it("busca etanol eletrico: bloco do cartão etanol / elétrico", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.etanolEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "etanol eletrico",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "etanol eletrico",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais etanol / elétrico (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.etanolEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "etanol eletrico"),
    ).toBe("quantos-carros-destaques-brasil-etanol-eletrico.png");
  });

  it("busca etanol / elétrico: bloco do cartão etanol / elétrico", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.etanolEletrico.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "etanol / elétrico",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "etanol / elétrico",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais etanol / elétrico (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.etanolEletrico[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "etanol / elétrico",
      ),
    ).toBe("quantos-carros-destaques-brasil-etanol-eletrico.png");
  });

  it("busca hibrido gnv: bloco do cartão híbrido + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.hibridoGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "hibrido gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "hibrido gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbrido + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.hibridoGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "hibrido gnv"),
    ).toBe("quantos-carros-destaques-brasil-hibrido-gnv.png");
  });

  it("busca híbrido + gnv: bloco do cartão híbrido + GNV", () => {
    const comComb = montarDestaques(dados, extras);
    expect(comComb.hibridoGnv.length).toBeGreaterThan(0);
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "híbrido + gnv",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      comComb,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "híbrido + gnv",
    );
    const bloco = cartao.blocos.find(
      (b) => b.rotulo === "Mais híbrido + GNV (%)",
    );
    expect(bloco).toBeDefined();
    expect(bloco!.cidade).toContain(comComb.hibridoGnv[0]!.nome);
    expect(bloco!.valor).toContain("%");
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "híbrido + gnv"),
    ).toBe("quantos-carros-destaques-brasil-hibrido-gnv.png");
  });

  it("busca + ?tema=: combina rótulo, blocos filtrados e slugs", () => {
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "recordes",
        "motos",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "recordes",
      false,
      "motos",
    );
    expect(cartao.titulo).toBe(
      'Destaques do Brasil · Recordes — filtro: "motos"',
    );
    expect(cartao.blocos[0]!.rotulo).toMatch(/motos/i);
    expect(cartao.blocos[0]!.rotulo).not.toMatch(/automóveis|carros/i);
    expect(
      nomeArquivoCartaoDestaques(cartao.filtro, cartao.tema, "motos"),
    ).toBe("quantos-carros-destaques-brasil-recordes-motos.png");
  });

  it("0 cartões: grid com –; título e slug com a busca", () => {
    const cartao = montarDadosCartaoDestaques(
      tituloCartaoDestaques(
        FILTRO_DESTAQUES_PADRAO,
        meta.ufs,
        "todos",
        "xyzzy-inexistente-42",
      ),
      subtituloCartaoDestaques("outubro de 2026", FILTRO_DESTAQUES_PADRAO, {}),
      d,
      FILTRO_DESTAQUES_PADRAO,
      "outubro de 2026",
      "todos",
      false,
      "xyzzy-inexistente-42",
    );
    expect(cartao.titulo).toContain('filtro: "xyzzy-inexistente-42"');
    expect(
      cartao.blocos.every((b) => b.cidade === "–" && b.valor === "–"),
    ).toBe(true);
    expect(
      nomeArquivoCartaoDestaques(
        cartao.filtro,
        cartao.tema,
        "xyzzy-inexistente-42",
      ),
    ).toBe("quantos-carros-destaques-brasil-xyzzy-inexistente-42.png");
  });

  it("cache da página propaga a consulta para o PNG", () => {
    limparCacheCartaoDestaques();
    atualizarCacheCartaoDestaques({
      filtro: FILTRO_DESTAQUES_PADRAO,
      destaques: d,
      mes: dados.frota.mes,
      ufs: meta.ufs,
      consulta: "eletrico",
    });
    const modelo = montarDadosCartaoDestaquesDaPagina(dados, "#/destaques");
    expect(modelo).not.toBeNull();
    expect(modelo!.consulta).toBe("eletrico");
    expect(modelo!.titulo).toContain('filtro: "eletrico"');
    expect(
      nomeArquivoCartaoDestaques(
        modelo!.filtro,
        modelo!.tema,
        modelo!.consulta,
      ),
    ).toBe("quantos-carros-destaques-brasil-eletrico.png");
    limparCacheCartaoDestaques();
  });
});

describe("cache da página e botões", () => {
  it("usa o cache da página no download", () => {
    limparCacheCartaoDestaques();
    const filtro = { regiao: null, uf: "PR" as const };
    const d = montarDestaques(dados, extras, filtro);
    atualizarCacheCartaoDestaques({
      filtro,
      destaques: d,
      mes: dados.frota.mes,
      ufs: meta.ufs,
      consulta: "",
    });
    const modelo = montarDadosCartaoDestaquesDaPagina(
      dados,
      "#/destaques?uf=pr",
    );
    expect(modelo).not.toBeNull();
    expect(modelo!.titulo).toBe("Destaques — Paraná");
    expect(modelo!.blocos[3]!.rotulo).toBe("Maior crescimento (2013→2026)");
    limparCacheCartaoDestaques();
    expect(montarDadosCartaoDestaquesDaPagina(dados, "#/brasil")).toBeNull();
  });

  it("botão Baixar cartão PNG segue o padrão visual compartilhado", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("data-copiar-cartao");
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain("Copiar imagem");
  });
});

describe("desenharCartaoDestaques", () => {
  const amostra: DadosCartaoDestaques = {
    titulo: "Destaques do Brasil",
    subtitulo: "outubro de 2026 · Municípios ≥ 50.000 hab.",
    blocos: [
      {
        rotulo: "Maior frota",
        cidade: "São Paulo (SP)",
        valor: "9.736.932 veículos",
      },
      {
        rotulo: "Mais carros / 1.000 hab.",
        cidade: "Bagé (RS)",
        valor: "870,5 / 1.000 hab.",
      },
      {
        rotulo: "Maior % de motocicletas",
        cidade: "Fortaleza (CE)",
        valor: "48,2%",
      },
      {
        rotulo: "Maior crescimento (2013→2026)",
        cidade: "Rio Verde (GO)",
        valor: "+118,4%",
      },
    ],
    fonte: "SENATRAN • IBGE • Quantos Carros · out/2026",
    filtro: FILTRO_DESTAQUES_PADRAO,
    tema: "todos",
    consulta: "",
  };

  it("preenche o canvas em 2× 1200×630 nos temas claro e escuro", () => {
    for (const tema of ["claro", "escuro"] as const) {
      const canvas = stubCanvas();
      const out = desenharCartaoDestaques(amostra, tema, canvas);
      expect(out.width).toBe(LARGURA_CARTAO * ESCALA_CARTAO);
      expect(out.height).toBe(ALTURA_CARTAO * ESCALA_CARTAO);
      expect(out.width).toBe(2400);
      expect(out.height).toBe(1260);
      const ctx = out.getContext("2d")!;
      expect(ctx.fillRect).toHaveBeenCalled();
      const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
        (c) => c[0],
      );
      expect(textos).toContain("Quantos Carros · Destaques");
      expect(textos).toContain("Destaques do Brasil");
      expect(textos).toContain("São Paulo (SP)");
      expect(textos).toContain("SENATRAN • IBGE • Quantos Carros · out/2026");
    }
  });
});
