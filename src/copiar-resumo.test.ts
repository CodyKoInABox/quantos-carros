import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ATTR_FEEDBACK_ERRO,
  ATTR_FEEDBACK_OK,
  TEMPO_AVISO_MS,
  TITLE_COPIAR_RESUMO,
  botaoCopiarResumo,
  conectarCopiarResumo,
  gerarResumoFavoritas,
  mostrarFeedbackAcao,
  resumoTextoSelecaoMapa,
  TEXTO_RESUMO_COPIADO,
  type ItemResumoFavorita,
} from "./copiar-resumo";
import {
  TEXTO_FONTE_RESUMO,
  fecharResumoComFonte,
  resumoTextoBrasil,
  resumoTextoComparacaoFrota,
  resumoTextoComparacaoTerritorial,
  resumoTextoExclusivos,
  resumoTextoMarca,
  resumoTextoModelo,
  resumoTextoMunicipio,
  resumoTextoRanking,
  resumoTextoTerritorio,
} from "./copiar-resumo-paginas";
import { resumoTextoDestaques } from "./copiar-resumo-destaques";
import { TEXTO_FALHOU } from "./copiar-link";

const moduloResumo = readFileSync(
  new URL("./copiar-resumo.ts", import.meta.url),
  "utf8",
);
const moduloPaginas = readFileSync(
  new URL("./copiar-resumo-paginas.ts", import.meta.url),
  "utf8",
);

describe("botaoCopiarResumo", () => {
  it("gera botão com aviso aria-live e atributos acessíveis", () => {
    const h = botaoCopiarResumo();
    expect(h).toContain("data-copiar-resumo");
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('aria-atomic="true"');
    expect(h).toContain(`aria-label="${TITLE_COPIAR_RESUMO}"`);
    expect(h).toContain(`title="${TITLE_COPIAR_RESUMO}"`);
    expect(h).toContain("Copiar resumo");
    expect(h).toContain("copiar-link");
    expect(h).toContain("data-copiar-status");
    expect(TEXTO_RESUMO_COPIADO).toBe("Resumo copiado!");
  });

  it("importa o CSS moderno dedicado (sem style.css)", () => {
    expect(moduloResumo).toContain('import "./acoes-dados-moderno.css"');
    expect(moduloResumo).toContain(
      'import "./acoes-compartilhar-ux-moderno.css"',
    );
    expect(moduloPaginas).toContain('import "./acoes-dados-moderno.css"');
    expect(moduloResumo).not.toContain('import "./style.css"');
    expect(moduloPaginas).not.toContain('import "./style.css"');
  });
});

describe("resumoTextoBrasil", () => {
  it("monta resumo completo com população, taxas e URL", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-10",
      total: 1234567,
      populacao: 203080756,
      municipios: 5570,
      porMil: 567.8,
      autosPorMil: 312.1,
      motosPorMil: 98.4,
      url: "https://exemplo.test/#/brasil",
    });
    expect(texto).toContain("Brasil — Frota de veículos (outubro de 2026)");
    expect(texto).toContain("1.234.567 veículos");
    // formatarPorMil: ≥ 100 → inteiro; < 100 → uma casa.
    expect(texto).toContain("568 por 1.000 hab.");
    expect(texto).toContain("312 carros");
    expect(texto).toContain("98,4 motos");
    expect(texto).toContain("População IBGE: 203.080.756");
    expect(texto).toContain("5.570 municípios");
    expect(texto.endsWith("https://exemplo.test/#/brasil")).toBe(true);
    const linhas = texto.split("\n");
    expect(linhas.length).toBeGreaterThanOrEqual(4);
    expect(linhas.length).toBeLessThanOrEqual(6);
  });

  it("omite taxas e população quando não há dados", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-01",
      total: 1000,
      populacao: 0,
      municipios: 10,
      porMil: null,
      url: "https://exemplo.test/#/brasil",
    });
    expect(texto).toContain("Brasil — Frota de veículos (janeiro de 2026)");
    expect(texto).toContain("1.000 veículos");
    expect(texto).not.toContain("por 1.000");
    expect(texto).not.toContain("População IBGE");
    expect(texto).toContain("10 municípios");
    expect(texto).toContain("https://exemplo.test/#/brasil");
  });

  it("inclui só carros quando motos não vêm", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-10",
      total: 500,
      populacao: 1000,
      municipios: 2,
      porMil: 50.5,
      autosPorMil: 30.2,
      url: "https://x/#/brasil",
    });
    expect(texto).toContain("50,5 por 1.000 hab.");
    expect(texto).toContain("30,2 carros");
    expect(texto).not.toContain("motos");
  });

  it("com tema ativo: rótulo no título e URL com sub-rota #/brasil/<tema>", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-10",
      total: 1000,
      municipios: 10,
      tema: "Histórico",
      url: "https://exemplo.test/#/brasil/historico",
    });
    expect(texto).toContain(
      "Brasil · Histórico — Frota de veículos (outubro de 2026)",
    );
    expect(texto).not.toContain("Brasil — Frota de veículos");
    expect(texto.endsWith("https://exemplo.test/#/brasil/historico")).toBe(
      true,
    );
  });

  it("tema vazio/só espaços não altera o título do hub", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-01",
      total: 1,
      municipios: 1,
      tema: "   ",
      url: "https://exemplo.test/#/brasil",
    });
    expect(texto).toContain("Brasil — Frota de veículos (janeiro de 2026)");
    expect(texto).not.toContain("Brasil ·");
  });
});

describe("fecharResumoComFonte", () => {
  it("junta fatos, fonte SENATRAN/IBGE e URL sem linha em branco", () => {
    const texto = fecharResumoComFonte(
      ["Campinas (SP) — 1.000 veículos"],
      "https://exemplo.test/#/municipio/3509502",
    );
    expect(texto).toBe(
      "Campinas (SP) — 1.000 veículos\n" +
        `${TEXTO_FONTE_RESUMO}\n` +
        "https://exemplo.test/#/municipio/3509502",
    );
    expect(TEXTO_FONTE_RESUMO).toBe("Fonte: SENATRAN/IBGE — Quantos Carros");
  });
});

describe("resumoTextoTerritorio", () => {
  it("monta resumo enxuto de estado com frota, taxa, municípios e fonte", () => {
    const texto = resumoTextoTerritorio({
      tipo: "estado",
      nome: "São Paulo",
      uf: "SP",
      mes: "2026-10",
      total: 31234567,
      pctBrasil: 27.1,
      porMil: 812.3,
      posicaoRanking: { posicao: 1, de: 27 },
      populacao: 46000000,
      municipios: 645,
      url: "https://exemplo.test/#/estado/SP",
    });
    expect(texto).toContain(
      "São Paulo (SP) — 31.234.567 veículos · 812 por 1.000 hab. · 645 municípios",
    );
    expect(texto).not.toContain("% do Brasil");
    expect(texto).not.toContain("º de");
    expect(texto).not.toContain("População:");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(texto.endsWith("https://exemplo.test/#/estado/SP")).toBe(true);
    expect(texto.split("\n")).toHaveLength(3);
  });

  it("monta resumo enxuto de região sem taxa", () => {
    const texto = resumoTextoTerritorio({
      tipo: "regiao",
      nome: "Sudeste",
      mes: "2026-10",
      total: 50000000,
      pctBrasil: 43.5,
      porMil: null,
      posicaoRanking: null,
      populacao: 0,
      municipios: 1668,
      url: "https://exemplo.test/#/regiao/sudeste",
    });
    expect(texto).toContain(
      "Região Sudeste — 50.000.000 veículos · 1.668 municípios",
    );
    expect(texto).not.toContain("por 1.000");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(texto).toContain("https://exemplo.test/#/regiao/sudeste");
  });

  it("usa singular em município único", () => {
    const texto = resumoTextoTerritorio({
      tipo: "regiao",
      nome: "Sul",
      mes: "2026-05",
      total: 100,
      pctBrasil: 10,
      porMil: 40.5,
      posicaoRanking: { posicao: 3, de: 5 },
      populacao: 250,
      municipios: 1,
      url: "https://x/#/regiao/sul",
    });
    expect(texto).toContain(
      "Região Sul — 100 veículos · 40,5 por 1.000 hab. · 1 município",
    );
    expect(texto).not.toContain("1 municípios");
  });

  it("estado com tema: rótulo no título e URL #/estado/:uf/:tema", () => {
    const texto = resumoTextoTerritorio({
      tipo: "estado",
      nome: "São Paulo",
      uf: "SP",
      mes: "2026-10",
      total: 1000,
      municipios: 645,
      tema: "Cores",
      url: "https://exemplo.test/#/estado/SP/cores",
    });
    expect(texto).toContain("São Paulo (SP) · Cores — 1.000 veículos");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(texto.endsWith("https://exemplo.test/#/estado/SP/cores")).toBe(true);
  });

  it("região com tema: rótulo no título e URL #/regiao/:slug/:tema", () => {
    const texto = resumoTextoTerritorio({
      tipo: "regiao",
      nome: "Sudeste",
      mes: "2026-10",
      total: 5000,
      municipios: 1668,
      tema: "Exclusivos",
      url: "https://exemplo.test/#/regiao/sudeste/exclusivos",
    });
    expect(texto).toContain("Região Sudeste · Exclusivos — 5.000 veículos");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(
      texto.endsWith("https://exemplo.test/#/regiao/sudeste/exclusivos"),
    ).toBe(true);
  });
});

describe("resumoTextoMunicipio", () => {
  it("monta resumo enxuto com frota, taxa, tipo líder e fonte", () => {
    const texto = resumoTextoMunicipio({
      nome: "Campinas",
      uf: "SP",
      mes: "2026-10",
      total: 890123,
      porMil: 712.4,
      tipoLider: "Automóvel",
      posicaoBrasil: { posicao: 12, de: 5570 },
      posicaoEstado: { posicao: 3, de: 645 },
      populacao: 1213792,
      url: "https://exemplo.test/#/municipio/3509502-campinas",
    });
    expect(texto).toContain(
      "Campinas (SP) — 890.123 veículos · 712 por 1.000 hab. · Tipo líder: Automóvel",
    );
    expect(texto).not.toContain("º de");
    expect(texto).not.toContain("População IBGE");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(
      texto.endsWith("https://exemplo.test/#/municipio/3509502-campinas"),
    ).toBe(true);
    expect(texto.split("\n")).toHaveLength(3);
  });

  it("omite taxa e tipo líder quando não há dados", () => {
    const texto = resumoTextoMunicipio({
      nome: "Ilha",
      uf: "RR",
      mes: "2026-01",
      total: 42,
      porMil: null,
      tipoLider: null,
      url: "https://exemplo.test/#/municipio/1400000-ilha",
    });
    expect(texto).toBe(
      "Ilha (RR) — 42 veículos\n" +
        `${TEXTO_FONTE_RESUMO}\n` +
        "https://exemplo.test/#/municipio/1400000-ilha",
    );
    expect(texto).not.toContain("por 1.000");
    expect(texto).not.toContain("Tipo líder");
  });

  it("com tema ativo: rótulo no título e URL #/municipio/:cod/:tema", () => {
    const texto = resumoTextoMunicipio({
      nome: "Campinas",
      uf: "SP",
      mes: "2026-10",
      total: 890123,
      porMil: 712.4,
      tipoLider: "Automóvel",
      tema: "Combustível",
      url: "https://exemplo.test/#/municipio/3509502-campinas/combustivel",
    });
    expect(texto).toContain(
      "Campinas (SP) · Combustível — 890.123 veículos · 712 por 1.000 hab. · Tipo líder: Automóvel",
    );
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(
      texto.endsWith(
        "https://exemplo.test/#/municipio/3509502-campinas/combustivel",
      ),
    ).toBe(true);
  });
});

describe("resumoTextoMarca", () => {
  it("monta resumo enxuto com total, modelos, UF líder e fonte", () => {
    const texto = resumoTextoMarca({
      nome: "Volkswagen",
      mes: "2026-10",
      total: 12345678,
      pctBrasil: 10.5,
      posicaoRanking: { posicao: 1, de: 320 },
      modelos: 245,
      municipios: 5400,
      idadeMedia: 12.3,
      pctImportados: 2.1,
      ufLider: "sp",
      comModelo: false,
      url: "https://exemplo.test/#/marca/volkswagen",
    });
    expect(texto).toContain(
      "Volkswagen — 12.345.678 registrados · 245 modelos · UF líder: SP",
    );
    expect(texto).not.toContain("só com modelo");
    expect(texto).not.toContain("% da frota");
    expect(texto).not.toContain("Idade média");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(texto.endsWith("https://exemplo.test/#/marca/volkswagen")).toBe(
      true,
    );
    expect(texto.split("\n")).toHaveLength(3);
  });

  it("indica quando ?com_modelo=1 está ativo", () => {
    const texto = resumoTextoMarca({
      nome: "Fiat",
      mes: "2026-10",
      total: 9000000,
      modelos: 180,
      municipios: 5000,
      ufLider: "MG",
      comModelo: true,
      url: "https://exemplo.test/#/marca/fiat?com_modelo=1",
    });
    expect(texto).toContain(
      "Fiat (só com modelo) — 9.000.000 registrados · 180 modelos · UF líder: MG",
    );
    expect(texto).toContain("https://exemplo.test/#/marca/fiat?com_modelo=1");
  });

  it("omite UF líder e usa singular em 1 modelo", () => {
    const texto = resumoTextoMarca({
      nome: "Nicho",
      mes: "2026-05",
      total: 10,
      modelos: 1,
      municipios: 2,
      ufLider: null,
      url: "https://x/#/marca/nicho",
    });
    expect(texto).toContain("Nicho — 10 registrados · 1 modelo");
    expect(texto).not.toContain("1 modelos");
    expect(texto).not.toContain("UF líder");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
  });
});

describe("resumoTextoExclusivos", () => {
  const marcasCarros = [
    { nome: "Ferrari", total: 500 },
    { nome: "Lamborghini", total: 400 },
    { nome: "Porsche", total: 300 },
    { nome: "McLaren", total: 50 },
  ];
  const marcasMotos = [
    { nome: "Ducati", total: 1200 },
    { nome: "Triumph", total: 800 },
    { nome: "Harley-Davidson", total: 600 },
  ];

  it("monta resumo de Carros exclusivos sem misturar motos", () => {
    const texto = resumoTextoExclusivos({
      tipo: "carros",
      mes: "2026-10",
      totalVeiculos: 1250,
      totalMarcas: 4,
      marcas: marcasCarros,
      url: "https://exemplo.test/#/exclusivos",
    });
    expect(texto).toContain("Carros exclusivos no Brasil (outubro de 2026)");
    expect(texto).not.toContain("Motos exclusivas");
    expect(texto).not.toContain("Ducati");
    expect(texto).toContain("1.250 veículos · 4 marcas");
    expect(texto).toContain(
      "Top: Ferrari (500) · Lamborghini (400) · Porsche (300)",
    );
    expect(texto).not.toContain("McLaren");
    expect(texto.endsWith("https://exemplo.test/#/exclusivos")).toBe(true);
    const linhas = texto.split("\n");
    expect(linhas.length).toBeGreaterThanOrEqual(4);
    expect(linhas.length).toBeLessThanOrEqual(6);
  });

  it("monta resumo de Motos exclusivas sem misturar carros", () => {
    const texto = resumoTextoExclusivos({
      tipo: "motos",
      mes: "2026-10",
      totalVeiculos: 2600,
      totalMarcas: 3,
      marcas: marcasMotos,
      url: "https://exemplo.test/#/exclusivos?cat=motos-exclusivas",
    });
    expect(texto).toContain("Motos exclusivas no Brasil (outubro de 2026)");
    expect(texto).not.toContain("Carros exclusivos");
    expect(texto).not.toContain("Ferrari");
    expect(texto).toContain("2.600 veículos · 3 marcas");
    expect(texto).toContain(
      "Top: Ducati (1.200) · Triumph (800) · Harley-Davidson (600)",
    );
    expect(texto).toContain(
      "https://exemplo.test/#/exclusivos?cat=motos-exclusivas",
    );
  });

  it("inclui país filtrado no título", () => {
    const texto = resumoTextoExclusivos({
      tipo: "carros",
      mes: "2026-10",
      totalVeiculos: 900,
      totalMarcas: 2,
      marcas: [
        { nome: "Ferrari", total: 500 },
        { nome: "Lamborghini", total: 400 },
      ],
      paisNome: "Itália",
      url: "https://exemplo.test/#/exclusivos?pais=italia",
    });
    expect(texto).toContain("Carros exclusivos da Itália (outubro de 2026)");
    expect(texto).not.toContain("no Brasil");
    expect(texto).toContain("900 veículos · 2 marcas");
    expect(texto).toContain("Top: Ferrari (500) · Lamborghini (400)");
    expect(texto).toContain("https://exemplo.test/#/exclusivos?pais=italia");
  });

  it('indica quando ?com_modelo=1 (sem "Sem modelo informado")', () => {
    const texto = resumoTextoExclusivos({
      tipo: "motos",
      mes: "2026-05",
      totalVeiculos: 100,
      totalMarcas: 1,
      marcas: [{ nome: "Ducati", total: 100 }],
      comModelo: true,
      url: "https://exemplo.test/#/exclusivos?cat=motos-exclusivas&com_modelo=1",
    });
    expect(texto).toContain(
      'Motos exclusivas no Brasil (maio de 2026, sem "Sem modelo informado")',
    );
    expect(texto).toContain("100 veículos · 1 marca");
    expect(texto).not.toContain("1 marcas");
    expect(texto).toContain(
      "https://exemplo.test/#/exclusivos?cat=motos-exclusivas&com_modelo=1",
    );
  });

  it("combina país e ?com_modelo=1 e inclui a URL", () => {
    const texto = resumoTextoExclusivos({
      tipo: "carros",
      mes: "2026-10",
      totalVeiculos: 42,
      totalMarcas: 1,
      marcas: [{ nome: "Ferrari", total: 42 }],
      paisNome: "Itália",
      comModelo: true,
      url: "https://exemplo.test/#/exclusivos?pais=italia&com_modelo=1",
    });
    expect(texto).toContain(
      'Carros exclusivos da Itália (outubro de 2026, sem "Sem modelo informado")',
    );
    expect(
      texto.endsWith(
        "https://exemplo.test/#/exclusivos?pais=italia&com_modelo=1",
      ),
    ).toBe(true);
  });

  it('busca vazia/omitida: formato idêntico (sem — filtro: "…")', () => {
    const base = {
      tipo: "carros" as const,
      mes: "2026-10",
      totalVeiculos: 500,
      totalMarcas: 1,
      marcas: [{ nome: "Ferrari", total: 500 }],
      url: "https://exemplo.test/#/exclusivos",
    };
    const sem = resumoTextoExclusivos(base);
    const vazio = resumoTextoExclusivos({ ...base, busca: "" });
    const espacos = resumoTextoExclusivos({ ...base, busca: "   " });
    expect(vazio).toBe(sem);
    expect(espacos).toBe(sem);
    expect(sem).toContain("Carros exclusivos no Brasil (outubro de 2026)");
    expect(sem).not.toContain("filtro:");
  });

  it('busca ativa em carros: — filtro: "…" no título; totais do recorte', () => {
    const texto = resumoTextoExclusivos({
      tipo: "carros",
      mes: "2026-10",
      totalVeiculos: 500,
      totalMarcas: 1,
      marcas: [{ nome: "Ferrari", total: 500 }],
      busca: "ferrari",
      url: "https://exemplo.test/#/exclusivos?q=ferrari",
    });
    expect(texto).toContain(
      'Carros exclusivos no Brasil — filtro: "ferrari" (outubro de 2026)',
    );
    expect(texto).toContain("500 veículos · 1 marca");
    expect(texto).toContain("Top: Ferrari (500)");
    expect(texto).not.toContain("Motos exclusivas");
    expect(texto).not.toContain("Ducati");
    expect(texto).toContain("https://exemplo.test/#/exclusivos?q=ferrari");
  });

  it('busca ativa em motos: — filtro: "…" sem misturar carros', () => {
    const texto = resumoTextoExclusivos({
      tipo: "motos",
      mes: "2026-10",
      totalVeiculos: 1200,
      totalMarcas: 1,
      marcas: [{ nome: "Ducati", total: 1200 }],
      busca: "ducati",
      url: "https://exemplo.test/#/exclusivos?cat=motos-exclusivas&q=ducati",
    });
    expect(texto).toContain(
      'Motos exclusivas no Brasil — filtro: "ducati" (outubro de 2026)',
    );
    expect(texto).not.toContain("Carros exclusivos");
    expect(texto).not.toContain("Ferrari");
    expect(texto).toContain("1.200 veículos · 1 marca");
    expect(texto).toContain("Top: Ducati (1.200)");
  });

  it("0 marcas na busca: título com filtro e sem Top", () => {
    const texto = resumoTextoExclusivos({
      tipo: "carros",
      mes: "2026-10",
      totalVeiculos: 0,
      totalMarcas: 0,
      marcas: [],
      busca: "xyzzy",
      url: "https://exemplo.test/#/exclusivos?q=xyzzy",
    });
    expect(texto).toContain(
      'Carros exclusivos no Brasil — filtro: "xyzzy" (outubro de 2026)',
    );
    expect(texto).toContain("0 veículos · 0 marcas");
    expect(texto).not.toContain("Top:");
    expect(texto.endsWith("https://exemplo.test/#/exclusivos?q=xyzzy")).toBe(
      true,
    );
  });

  it("combina país + busca + ?com_modelo=1", () => {
    const texto = resumoTextoExclusivos({
      tipo: "carros",
      mes: "2026-10",
      totalVeiculos: 42,
      totalMarcas: 1,
      marcas: [{ nome: "Ferrari", total: 42 }],
      paisNome: "Itália",
      comModelo: true,
      busca: "ferrari",
      url: "https://exemplo.test/#/exclusivos?pais=italia&q=ferrari&com_modelo=1",
    });
    expect(texto).toContain(
      'Carros exclusivos da Itália — filtro: "ferrari" (outubro de 2026, sem "Sem modelo informado")',
    );
  });
});

describe("resumoTextoModelo", () => {
  it("monta resumo enxuto com total, cidades, UF líder e fonte", () => {
    const texto = resumoTextoModelo({
      nome: "Volkswagen Gol",
      mes: "2026-10",
      total: 2345678,
      pctBrasil: 2.1,
      pctMarca: 18.5,
      posicaoRanking: { posicao: 5, de: 12000 },
      municipios: 4500,
      idadeMedia: 14.2,
      pctImportados: 0.5,
      ufLider: "pr",
      url: "https://exemplo.test/#/modelo/volkswagen/gol",
    });
    expect(texto).toContain(
      "Volkswagen Gol — 2.345.678 registrados · em 4.500 cidades · UF líder: PR",
    );
    expect(texto).not.toContain("% da frota");
    expect(texto).not.toContain("Idade média");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
    expect(texto.endsWith("https://exemplo.test/#/modelo/volkswagen/gol")).toBe(
      true,
    );
    expect(texto.split("\n")).toHaveLength(3);
  });

  it("omite UF líder e usa singular em 1 cidade", () => {
    const texto = resumoTextoModelo({
      nome: "Marca X",
      mes: "2026-01",
      total: 3,
      municipios: 1,
      ufLider: null,
      url: "https://x/#/modelo/marca/x",
    });
    expect(texto).toContain("Marca X — 3 registrados · em 1 cidade");
    expect(texto).not.toContain("1 cidades");
    expect(texto).not.toContain("UF líder");
    expect(texto).toContain(TEXTO_FONTE_RESUMO);
  });
});

describe("resumoTextoComparacaoTerritorial", () => {
  it("monta comparação de municípios com taxa, carros/motos, tipo e URL", () => {
    const texto = resumoTextoComparacaoTerritorial({
      escopo: "municipios",
      mes: "2026-10",
      itens: [
        {
          nome: "São Paulo (SP)",
          total: 8901234,
          porMil: 712.4,
          autosPorMil: 450.2,
          motosPorMil: 98.4,
          tipoDominante: "Automóveis",
        },
        {
          nome: "Rio de Janeiro (RJ)",
          total: 3456789,
          porMil: 580.1,
          autosPorMil: 310.5,
          motosPorMil: 120.3,
          tipoDominante: "Automóveis",
        },
      ],
      url: "https://exemplo.test/#/comparar?cidades=3550308,3304557",
    });
    expect(texto).toContain(
      "Comparação de municípios (outubro de 2026): São Paulo (SP) × Rio de Janeiro (RJ)",
    );
    expect(texto).toContain("São Paulo (SP): 8.901.234 veículos");
    expect(texto).toContain("712 por 1.000 hab.");
    expect(texto).toContain("450 carros");
    expect(texto).toContain("98,4 motos");
    expect(texto).toContain("tipo dominante: Automóveis");
    expect(texto).toContain("Rio de Janeiro (RJ): 3.456.789 veículos");
    expect(texto).toContain("580 por 1.000 hab.");
    expect(
      texto.endsWith("https://exemplo.test/#/comparar?cidades=3550308,3304557"),
    ).toBe(true);
  });

  it("monta comparação de estados e omite taxas ausentes", () => {
    const texto = resumoTextoComparacaoTerritorial({
      escopo: "estados",
      mes: "2026-05",
      itens: [
        {
          nome: "São Paulo (SP)",
          total: 31234567,
          porMil: 812.3,
          autosPorMil: 500,
          motosPorMil: 90,
          tipoDominante: "Automóveis",
        },
        {
          nome: "Amazonas (AM)",
          total: 900000,
          porMil: null,
          autosPorMil: null,
          motosPorMil: null,
          tipoDominante: "Motos e motonetas",
        },
      ],
      url: "https://exemplo.test/#/comparar/estados?itens=SP,AM",
    });
    expect(texto).toContain(
      "Comparação de estados (maio de 2026): São Paulo (SP) × Amazonas (AM)",
    );
    expect(texto).toContain("São Paulo (SP): 31.234.567 veículos");
    expect(texto).toContain("812 por 1.000 hab.");
    expect(texto).toContain("Amazonas (AM): 900.000 veículos");
    expect(texto).toContain("tipo dominante: Motos e motonetas");
    const linhaAm = texto
      .split("\n")
      .find((l) => l.startsWith("Amazonas (AM):"))!;
    expect(linhaAm).not.toContain("por 1.000");
    expect(texto).toContain(
      "https://exemplo.test/#/comparar/estados?itens=SP,AM",
    );
  });

  it("monta comparação das 5 regiões com veículos por 1.000 hab. e URL", () => {
    const texto = resumoTextoComparacaoTerritorial({
      escopo: "regioes",
      mes: "2026-10",
      itens: [
        {
          nome: "Norte",
          total: 5000000,
          porMil: 280.5,
          autosPorMil: 120,
          motosPorMil: 95.2,
          tipoDominante: "Motos e motonetas",
        },
        {
          nome: "Nordeste",
          total: 15000000,
          porMil: 320.1,
          tipoDominante: "Automóveis",
        },
        {
          nome: "Sudeste",
          total: 50000000,
          porMil: 650.8,
          autosPorMil: 400.2,
          motosPorMil: 80,
          tipoDominante: "Automóveis",
        },
        {
          nome: "Sul",
          total: 18000000,
          porMil: 700.4,
          tipoDominante: "Automóveis",
        },
        {
          nome: "Centro-Oeste",
          total: 9000000,
          porMil: 610.2,
          tipoDominante: "Automóveis",
        },
      ],
      url: "https://exemplo.test/#/comparar/regioes?itens=norte,nordeste,sudeste,sul,centro-oeste",
    });
    expect(texto).toContain(
      "Comparação de regiões (outubro de 2026): Norte × Nordeste × Sudeste × Sul × Centro-Oeste",
    );
    expect(texto).toContain("Norte: 5.000.000 veículos");
    expect(texto).toContain("281 por 1.000 hab.");
    expect(texto).toContain("95,2 motos");
    expect(texto).toContain("tipo dominante: Motos e motonetas");
    expect(texto).toContain("Sudeste: 50.000.000 veículos");
    expect(texto).toContain("651 por 1.000 hab.");
    expect(texto).toContain("Centro-Oeste: 9.000.000 veículos");
    const linhasLocais = texto
      .split("\n")
      .filter((l) => /^(Norte|Nordeste|Sudeste|Sul|Centro-Oeste):/.test(l));
    expect(linhasLocais).toHaveLength(5);
    expect(
      texto.endsWith(
        "https://exemplo.test/#/comparar/regioes?itens=norte,nordeste,sudeste,sul,centro-oeste",
      ),
    ).toBe(true);
  });
});

describe("resumoTextoComparacaoFrota", () => {
  it("monta comparação de marcas com % da frota, estado líder e URL", () => {
    const texto = resumoTextoComparacaoFrota({
      escopo: "marcas",
      mes: "2026-10",
      itens: [
        {
          nome: "Fiat",
          total: 9000000,
          pctFrota: 7.5,
          estadoLider: "SP",
        },
        {
          nome: "Volkswagen",
          total: 12345678,
          pctFrota: 10.5,
          estadoLider: "MG",
        },
      ],
      url: "https://exemplo.test/#/comparar/marcas?itens=fiat,volkswagen",
    });
    expect(texto).toContain(
      "Comparação de marcas (outubro de 2026): Fiat × Volkswagen",
    );
    expect(texto).not.toContain("Sem modelo informado");
    expect(texto).toContain("Fiat: 9.000.000 veículos · 7,5% da frota");
    expect(texto).toContain("estado líder: SP");
    expect(texto).toContain(
      "Volkswagen: 12.345.678 veículos · 10,5% da frota · estado líder: MG",
    );
    expect(texto).toContain(
      "https://exemplo.test/#/comparar/marcas?itens=fiat,volkswagen",
    );
  });

  it('indica ?com_modelo=1 com sem "Sem modelo informado" em marcas', () => {
    const texto = resumoTextoComparacaoFrota({
      escopo: "marcas",
      mes: "2026-05",
      comModelo: true,
      itens: [
        {
          nome: "Fiat",
          total: 8000000,
          pctFrota: 6.8,
          estadoLider: "SP",
        },
        {
          nome: "Ford",
          total: 3000000,
          pctFrota: 2.5,
          estadoLider: "PR",
        },
      ],
      url: "https://exemplo.test/#/comparar/marcas?itens=fiat,ford&com_modelo=1",
    });
    expect(texto).toContain(
      'Comparação de marcas (maio de 2026, sem "Sem modelo informado"): Fiat × Ford',
    );
    expect(texto).toContain("Fiat: 8.000.000 veículos · 6,8% da frota");
    expect(texto).toContain("estado líder: SP");
    expect(texto).toContain("Ford: 3.000.000 veículos · 2,5% da frota");
    expect(texto).toContain("estado líder: PR");
    expect(
      texto.endsWith(
        "https://exemplo.test/#/comparar/marcas?itens=fiat,ford&com_modelo=1",
      ),
    ).toBe(true);
  });

  it("monta comparação de modelos com estado líder e URL", () => {
    const texto = resumoTextoComparacaoFrota({
      escopo: "modelos",
      mes: "2026-10",
      itens: [
        {
          nome: "Volkswagen Gol",
          total: 2500000,
          pctFrota: 2.1,
          estadoLider: "SP",
        },
        {
          nome: "Fiat Uno",
          total: 1800000,
          pctFrota: 1.5,
          estadoLider: "RJ",
        },
        {
          nome: "Ford Ka",
          total: 900000,
          pctFrota: 0.8,
          estadoLider: "MG",
        },
      ],
      url: "https://exemplo.test/#/comparar/modelos?itens=volkswagen/gol,fiat/uno,ford/ka",
    });
    expect(texto).toContain(
      "Comparação de modelos (outubro de 2026): Volkswagen Gol × Fiat Uno × Ford Ka",
    );
    expect(texto).not.toContain("Sem modelo informado");
    expect(texto).toContain(
      "Volkswagen Gol: 2.500.000 veículos · 2,1% da frota · estado líder: SP",
    );
    expect(texto).toContain(
      "Fiat Uno: 1.800.000 veículos · 1,5% da frota · estado líder: RJ",
    );
    expect(texto).toContain(
      "Ford Ka: 900.000 veículos · 0,8% da frota · estado líder: MG",
    );
    expect(
      texto.endsWith(
        "https://exemplo.test/#/comparar/modelos?itens=volkswagen/gol,fiat/uno,ford/ka",
      ),
    ).toBe(true);
  });

  it("omite % da frota e estado líder quando não há dados", () => {
    const texto = resumoTextoComparacaoFrota({
      escopo: "marcas",
      mes: "2026-01",
      itens: [
        { nome: "Rara", total: 42, pctFrota: null, estadoLider: null },
        { nome: "Outra", total: 10 },
      ],
      url: "https://exemplo.test/#/comparar/marcas?itens=rara,outra",
    });
    expect(texto).toContain(
      "Comparação de marcas (janeiro de 2026): Rara × Outra",
    );
    expect(texto).toContain("Rara: 42 veículos");
    expect(texto).toContain("Outra: 10 veículos");
    expect(texto).not.toContain("% da frota");
    expect(texto).not.toContain("estado líder");
    expect(texto).toContain(
      "https://exemplo.test/#/comparar/marcas?itens=rara,outra",
    );
  });

  it("ignora comModelo em escopo modelos", () => {
    const texto = resumoTextoComparacaoFrota({
      escopo: "modelos",
      mes: "2026-10",
      comModelo: true,
      itens: [
        {
          nome: "Porsche 911",
          total: 5000,
          pctFrota: 0.01,
          estadoLider: "SP",
        },
        {
          nome: "Ferrari 458",
          total: 3000,
          pctFrota: 0.005,
          estadoLider: "SP",
        },
      ],
      url: "https://exemplo.test/#/comparar/modelos?itens=porsche/911,ferrari/458",
    });
    expect(texto).toContain(
      "Comparação de modelos (outubro de 2026): Porsche 911 × Ferrari 458",
    );
    expect(texto).not.toContain("Sem modelo informado");
  });

  it("participação positiva < 0,1% vira < 0,1%; zero real permanece 0,0%", () => {
    const texto = resumoTextoComparacaoFrota({
      escopo: "marcas",
      mes: "2026-10",
      itens: [
        {
          nome: "Rara",
          total: 42,
          pctFrota: 0.04,
          estadoLider: "SP",
        },
        {
          nome: "Zero",
          total: 0,
          pctFrota: 0,
          estadoLider: null,
        },
        {
          nome: "Fiat",
          total: 9_000_000,
          pctFrota: 7.5,
          estadoLider: "SP",
        },
      ],
      url: "https://exemplo.test/#/comparar/marcas?itens=rara,zero,fiat",
    });
    expect(texto).toContain("Rara: 42 veículos · < 0,1% da frota");
    expect(texto).toContain("Zero: 0 veículos · 0,0% da frota");
    expect(texto).toContain("Fiat: 9.000.000 veículos · 7,5% da frota");
    expect(texto).not.toContain("%%");
  });
});

describe("resumoTextoRanking", () => {
  it("monta resumo de municípios com filtros, top 5 e URL", () => {
    const texto = resumoTextoRanking({
      escopo: "municipios",
      criterio: "Total de veículos · maiores",
      filtros: ["São Paulo", "≥ 100 mil hab.", "busca “camp”"],
      mes: "2026-10",
      itens: [
        {
          nome: "Campinas (SP)",
          valor: "890.123",
          extra: "1.213.792 hab.",
        },
        {
          nome: "Guarulhos (SP)",
          valor: "780.000",
          extra: "1.300.000 hab.",
        },
        { nome: "São Bernardo (SP)", valor: "650.000", extra: "800.000 hab." },
        { nome: "Santo André (SP)", valor: "500.000", extra: "700.000 hab." },
        { nome: "Osasco (SP)", valor: "400.000", extra: "600.000 hab." },
        { nome: "Extra (SP)", valor: "100.000", extra: "200.000 hab." },
      ],
      url: "https://exemplo.test/#/ranking/municipios?uf=SP&pop=100000",
    });
    expect(texto).toContain(
      "Ranking de municípios — Total de veículos · maiores · São Paulo · ≥ 100 mil hab. · busca “camp” (outubro de 2026)",
    );
    expect(texto).toContain("1. Campinas (SP): 890.123 · 1.213.792 hab.");
    expect(texto).toContain("5. Osasco (SP): 400.000 · 600.000 hab.");
    expect(texto).not.toContain("Extra (SP)");
    expect(
      texto.endsWith(
        "https://exemplo.test/#/ranking/municipios?uf=SP&pop=100000",
      ),
    ).toBe(true);
  });

  it("monta resumo de estados com região e critério ativos", () => {
    const texto = resumoTextoRanking({
      escopo: "estados",
      criterio: "Veículos por 1.000 hab. · maiores",
      filtros: ["Sudeste"],
      mes: "2026-10",
      itens: [
        {
          nome: "São Paulo (SP)",
          valor: "812",
          extra: "27,1% do Brasil",
        },
        {
          nome: "Rio de Janeiro (RJ)",
          valor: "701",
          extra: "8,2% do Brasil",
        },
        { nome: "Minas Gerais (MG)", valor: "650", extra: "10,0% do Brasil" },
      ],
      url: "https://exemplo.test/#/ranking/estados?indicador=por-mil&regiao=sudeste",
    });
    expect(texto).toContain(
      "Ranking de estados — Veículos por 1.000 hab. · maiores · Sudeste (outubro de 2026)",
    );
    expect(texto).toContain("1. São Paulo (SP): 812 · 27,1% do Brasil");
    expect(texto).toContain(
      "https://exemplo.test/#/ranking/estados?indicador=por-mil&regiao=sudeste",
    );
  });

  it("monta resumo de marcas/modelos com exclusivas e busca", () => {
    const texto = resumoTextoRanking({
      escopo: "marcas",
      criterio: "Mais comuns (total de veículos)",
      filtros: ["só carros exclusivos", "busca “ferr”"],
      mes: "2026-10",
      itens: [
        { nome: "Ferrari", valor: "5.000 veículos", extra: "12,3 anos" },
        { nome: "Lamborghini", valor: "3.000 veículos" },
      ],
      url: "https://exemplo.test/#/ranking?tipo=marcas&exclusivas=1&q=ferr",
    });
    expect(texto).toContain(
      "Ranking de marcas — Mais comuns (total de veículos) · só carros exclusivos · busca “ferr” (outubro de 2026)",
    );
    expect(texto).toContain("1. Ferrari: 5.000 veículos · 12,3 anos");
    expect(texto).toContain("2. Lamborghini: 3.000 veículos");
    expect(texto).toContain(
      "https://exemplo.test/#/ranking?tipo=marcas&exclusivas=1&q=ferr",
    );
  });

  it('respeita ?com_modelo=1 com sem "Sem modelo informado"', () => {
    const texto = resumoTextoRanking({
      escopo: "modelos",
      criterio: "Mais comuns (total de veículos)",
      filtros: ['sem "Sem modelo informado"'],
      mes: "2026-05",
      itens: [
        { nome: "Volkswagen Gol", valor: "2.345.678 veículos" },
        { nome: "Fiat Uno", valor: "1.200.000 veículos" },
      ],
      url: "https://exemplo.test/#/ranking?tipo=modelos&com_modelo=1",
    });
    expect(texto).toContain(
      'Ranking de modelos — Mais comuns (total de veículos) · sem "Sem modelo informado" (maio de 2026)',
    );
    expect(texto).toContain("1. Volkswagen Gol: 2.345.678 veículos");
    expect(
      texto.endsWith(
        "https://exemplo.test/#/ranking?tipo=modelos&com_modelo=1",
      ),
    ).toBe(true);
  });

  it("aceita menos de 5 itens e omite filtros vazios", () => {
    const texto = resumoTextoRanking({
      escopo: "estados",
      criterio: "Total de veículos · maiores",
      filtros: ["", "  "],
      mes: "2026-01",
      itens: [{ nome: "Roraima (RR)", valor: "100.000" }],
      url: "https://exemplo.test/#/ranking/estados",
    });
    expect(texto).toContain(
      "Ranking de estados — Total de veículos · maiores (janeiro de 2026)",
    );
    expect(texto).toContain("1. Roraima (RR): 100.000");
    expect(texto.split("\n").filter((l) => /^\d+\./.test(l))).toHaveLength(1);
    expect(texto.endsWith("https://exemplo.test/#/ranking/estados")).toBe(true);
  });
});

describe("resumoTextoDestaques", () => {
  it("monta resumo do Brasil com líderes, exclusivos separados e URL", () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 512.4 },
      motosPorMil: { nome: "Caxias", uf: "MA", valor: 312.1 },
      caminhoesPorMil: { nome: "Lucas do Rio Verde", uf: "MT", valor: 98.4 },
      crescimento: { nome: "Rio Verde", uf: "GO", valor: 118.4 },
      marcaLider: { nome: "Fiat", total: 9_000_000 },
      modeloLider: { nome: "Volkswagen Gol", total: 2_500_000 },
      carroExclusivo: { nome: "Ferrari", total: 500 },
      motoExclusiva: { nome: "Ducati", total: 1_200 },
      url: "https://exemplo.test/#/destaques",
    });
    expect(texto).toContain("Destaques da frota — Brasil (outubro de 2026)");
    expect(texto).toContain("Automóveis/1.000 hab.: Brasília (DF) — 512");
    expect(texto).toContain("Motos/1.000 hab.: Caxias (MA) — 312");
    expect(texto).toContain(
      "Caminhões/1.000 hab.: Lucas do Rio Verde (MT) — 98,4",
    );
    expect(texto).toContain(
      "Crescimento 2013 → 2026: Rio Verde (GO) — +118,4%",
    );
    expect(texto).toContain(
      "Marca líder: Fiat (9.000.000) · Modelo líder: Volkswagen Gol (2.500.000)",
    );
    expect(texto).toContain("Carros exclusivos: Ferrari (500)");
    expect(texto).toContain("Motos exclusivas: Ducati (1.200)");
    // Nunca soma nem mistura os dois segmentos de exclusivos.
    expect(texto).not.toContain("1.700");
    expect(texto).toMatch(/Carros exclusivos:.*· Motos exclusivas:/);
    expect(texto.endsWith("https://exemplo.test/#/destaques")).toBe(true);
    const linhas = texto.split("\n");
    expect(linhas.length).toBeGreaterThanOrEqual(6);
    expect(linhas.length).toBeLessThanOrEqual(9);
  });

  it("respeita recorte por UF no título", () => {
    const texto = resumoTextoDestaques({
      recorte: "São Paulo (SP)",
      mes: "2026-10",
      autosPorMil: { nome: "Campinas", uf: "SP", valor: 450.2 },
      motosPorMil: { nome: "Santos", uf: "SP", valor: 120.5 },
      caminhoesPorMil: null,
      crescimento: null,
      marcaLider: { nome: "Volkswagen", total: 3_000_000 },
      modeloLider: { nome: "Fiat Uno", total: 800_000 },
      url: "https://exemplo.test/#/destaques?uf=sp",
    });
    expect(texto).toContain(
      "Destaques da frota — São Paulo (SP) (outubro de 2026)",
    );
    expect(texto).toContain("Automóveis/1.000 hab.: Campinas (SP) — 450");
    expect(texto).toContain("Motos/1.000 hab.: Santos (SP) — 121");
    expect(texto).not.toContain("Caminhões/1.000");
    expect(texto).not.toContain("Crescimento 2013");
    expect(texto).not.toContain("Carros exclusivos");
    expect(texto).not.toContain("Motos exclusivas");
    expect(texto).toContain("https://exemplo.test/#/destaques?uf=sp");
  });

  it("respeita recorte por região no título", () => {
    const texto = resumoTextoDestaques({
      recorte: "Região Nordeste",
      mes: "2026-05",
      autosPorMil: { nome: "Recife", uf: "PE", valor: 280.1 },
      motosPorMil: { nome: "Teresina", uf: "PI", valor: 410.8 },
      caminhoesPorMil: { nome: "Petrolina", uf: "PE", valor: 40.2 },
      url: "https://exemplo.test/#/destaques?regiao=nordeste",
    });
    expect(texto).toContain(
      "Destaques da frota — Região Nordeste (maio de 2026)",
    );
    expect(texto).toContain("Automóveis/1.000 hab.: Recife (PE) — 280");
    expect(texto).toContain("Motos/1.000 hab.: Teresina (PI) — 411");
    expect(texto).toContain("https://exemplo.test/#/destaques?regiao=nordeste");
  });

  it('indica ?com_modelo=1 com sem "Sem modelo informado"', () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 500 },
      marcaLider: { nome: "Fiat", total: 1_000 },
      modeloLider: { nome: "Fiat Uno", total: 500 },
      comModelo: true,
      url: "https://exemplo.test/#/destaques?com_modelo=1",
    });
    expect(texto).toContain(
      'Destaques da frota — Brasil (outubro de 2026, sem "Sem modelo informado")',
    );
    expect(texto).toContain("Modelo líder: Fiat Uno (500)");
    expect(texto).not.toMatch(/Sem modelo informado(?!")/);
    expect(
      texto.endsWith("https://exemplo.test/#/destaques?com_modelo=1"),
    ).toBe(true);
  });

  it("não mistura Carros exclusivos e Motos exclusivas quando só um aparece", () => {
    const soCarros = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      carroExclusivo: { nome: "Ferrari", total: 500 },
      motoExclusiva: null,
      url: "https://exemplo.test/#/destaques",
    });
    expect(soCarros).toContain("Carros exclusivos: Ferrari (500)");
    expect(soCarros).not.toContain("Motos exclusivas");
    expect(soCarros).not.toContain("Ducati");

    const soMotos = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      carroExclusivo: null,
      motoExclusiva: { nome: "Ducati", total: 1_200 },
      url: "https://exemplo.test/#/destaques",
    });
    expect(soMotos).toContain("Motos exclusivas: Ducati (1.200)");
    expect(soMotos).not.toContain("Carros exclusivos");
    expect(soMotos).not.toContain("Ferrari");
  });

  it("omite líderes ausentes e sempre inclui a URL", () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-01",
      url: "https://exemplo.test/#/destaques",
    });
    expect(texto).toContain("Destaques da frota — Brasil (janeiro de 2026)");
    expect(texto).not.toContain("Automóveis/1.000");
    expect(texto).not.toContain("Marca líder");
    expect(texto).not.toContain("exclusiv");
    expect(texto.endsWith("https://exemplo.test/#/destaques")).toBe(true);
  });

  it('"todos" (ou omitido): título e linhas iguais ao comportamento atual', () => {
    const base = {
      recorte: "Brasil" as const,
      mes: "2026-10",
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 512.4 },
      motosPorMil: { nome: "Caxias", uf: "MA", valor: 312.1 },
      caminhoesPorMil: {
        nome: "Lucas do Rio Verde",
        uf: "MT",
        valor: 98.4,
      },
      crescimento: { nome: "Rio Verde", uf: "GO", valor: 118.4 },
      marcaLider: { nome: "Fiat", total: 9_000_000 },
      modeloLider: { nome: "Volkswagen Gol", total: 2_500_000 },
      carroExclusivo: { nome: "Ferrari", total: 500 },
      motoExclusiva: { nome: "Ducati", total: 1_200 },
      url: "https://exemplo.test/#/destaques",
    };
    const semTema = resumoTextoDestaques(base);
    const comTodos = resumoTextoDestaques({ ...base, tema: "todos" });
    expect(comTodos).toBe(semTema);
    expect(semTema).toContain("Destaques da frota — Brasil (outubro de 2026)");
    expect(semTema).not.toContain(" · Todos");
    expect(semTema).toContain("Automóveis/1.000 hab.");
    expect(semTema).toContain("Marca líder");
  });

  it("recordes: rótulo no título; tipos municipais, sem crescimento nem exclusivos", () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      tema: "recordes",
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 512.4 },
      motosPorMil: { nome: "Caxias", uf: "MA", valor: 312.1 },
      caminhoesPorMil: {
        nome: "Lucas do Rio Verde",
        uf: "MT",
        valor: 98.4,
      },
      crescimento: { nome: "Rio Verde", uf: "GO", valor: 118.4 },
      marcaLider: { nome: "Fiat", total: 9_000_000 },
      modeloLider: { nome: "Volkswagen Gol", total: 2_500_000 },
      carroExclusivo: { nome: "Ferrari", total: 500 },
      motoExclusiva: { nome: "Ducati", total: 1_200 },
      url: "https://exemplo.test/#/destaques?tema=recordes",
    });
    expect(texto).toContain(
      "Destaques da frota — Brasil · Recordes (outubro de 2026)",
    );
    expect(texto).toContain("Automóveis/1.000 hab.: Brasília (DF)");
    expect(texto).toContain("Motos/1.000 hab.: Caxias (MA)");
    expect(texto).toContain("Caminhões/1.000 hab.: Lucas do Rio Verde (MT)");
    expect(texto).not.toContain("Marca líder");
    expect(texto).not.toContain("Modelo líder");
    expect(texto).not.toContain("Crescimento 2013");
    expect(texto).not.toContain("Carros exclusivos");
    expect(texto).not.toContain("Motos exclusivas");
    expect(
      texto.endsWith("https://exemplo.test/#/destaques?tema=recordes"),
    ).toBe(true);
  });

  it("curiosidades: crescimento e líderes; ignora recordes municipais", () => {
    const texto = resumoTextoDestaques({
      recorte: "São Paulo (SP)",
      mes: "2026-10",
      tema: "curiosidades",
      autosPorMil: { nome: "Campinas", uf: "SP", valor: 450 },
      crescimento: { nome: "Rio Verde", uf: "GO", valor: 50 },
      marcaLider: { nome: "Fiat", total: 1_000 },
      url: "https://exemplo.test/#/destaques?uf=sp&tema=curiosidades",
    });
    expect(texto).toContain(
      "Destaques da frota — São Paulo (SP) · Curiosidades (outubro de 2026)",
    );
    expect(texto).toContain("Crescimento 2013 → 2026: Rio Verde (GO)");
    expect(texto).toContain("Marca líder");
    expect(texto).not.toContain("Automóveis/1.000");
    expect(texto).toContain("tema=curiosidades");
  });

  it("carros-exclusivos: só carros; sem motos, tipos nem líderes", () => {
    const texto = resumoTextoDestaques({
      recorte: "Região Sul",
      mes: "2026-05",
      tema: "carros-exclusivos",
      autosPorMil: { nome: "Curitiba", uf: "PR", valor: 400 },
      crescimento: { nome: "Joinville", uf: "SC", valor: 30 },
      marcaLider: { nome: "Volkswagen", total: 500_000 },
      modeloLider: { nome: "Fiat Uno", total: 100_000 },
      carroExclusivo: { nome: "Ferrari", total: 50 },
      motoExclusiva: { nome: "Ducati", total: 80 },
      url: "https://exemplo.test/#/destaques?regiao=sul&tema=carros-exclusivos",
    });
    expect(texto).toContain(
      "Destaques da frota — Região Sul · Carros exclusivos (maio de 2026)",
    );
    expect(texto).toContain("Carros exclusivos: Ferrari");
    expect(texto).not.toContain("Motos exclusivas");
    expect(texto).not.toContain("Marca líder");
    expect(texto).not.toContain("Modelo líder");
    expect(texto).not.toContain("Automóveis/1.000");
    expect(texto).not.toContain("Crescimento 2013");
    expect(texto).toContain("tema=carros-exclusivos");
  });

  it("motos-exclusivas: só motos; sem carros", () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      tema: "motos-exclusivas",
      carroExclusivo: { nome: "Ferrari", total: 50 },
      motoExclusiva: { nome: "Ducati", total: 80 },
      comModelo: true,
      url: "https://exemplo.test/#/destaques?tema=motos-exclusivas&com_modelo=1",
    });
    expect(texto).toContain(
      'Destaques da frota — Brasil · Motos exclusivas (outubro de 2026, sem "Sem modelo informado")',
    );
    expect(texto).toContain("Motos exclusivas: Ducati");
    expect(texto).not.toContain("Carros exclusivos");
    expect(texto).toContain("tema=motos-exclusivas");
  });

  it('busca vazia/omitida: formato idêntico (sem — filtro: "…")', () => {
    const base = {
      recorte: "Brasil" as const,
      mes: "2026-10",
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 512.4 },
      motosPorMil: { nome: "Caxias", uf: "MA", valor: 312.1 },
      marcaLider: { nome: "Fiat", total: 9_000_000 },
      url: "https://exemplo.test/#/destaques",
    };
    const sem = resumoTextoDestaques(base);
    const vazio = resumoTextoDestaques({ ...base, busca: "" });
    const espacos = resumoTextoDestaques({ ...base, busca: "   " });
    expect(vazio).toBe(sem);
    expect(espacos).toBe(sem);
    expect(sem).toContain("Destaques da frota — Brasil (outubro de 2026)");
    expect(sem).not.toContain("filtro:");
  });

  it('busca isolada: — filtro: "diesel" no título; só idsBusca', () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      busca: "diesel",
      idsBusca: new Set(["crescimento"]),
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 500 },
      crescimento: { nome: "Rio Verde", uf: "GO", valor: 40 },
      marcaLider: { nome: "Fiat", total: 1_000 },
      url: "https://exemplo.test/#/destaques",
    });
    expect(texto).toContain(
      'Destaques da frota — Brasil — filtro: "diesel" (outubro de 2026)',
    );
    expect(texto).toContain("Crescimento 2013 → 2026: Rio Verde (GO)");
    expect(texto).not.toContain("Automóveis/1.000");
    expect(texto).not.toContain("Marca líder");
  });

  it("busca + ?tema=: combina rótulo do tema e filtro no título", () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      tema: "recordes",
      busca: "motos",
      idsBusca: new Set(["motos-por-mil", "motos-pct"]),
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 500 },
      motosPorMil: { nome: "Caxias", uf: "MA", valor: 312 },
      caminhoesPorMil: { nome: "Lucas", uf: "MT", valor: 90 },
      url: "https://exemplo.test/#/destaques?tema=recordes",
    });
    expect(texto).toContain(
      'Destaques da frota — Brasil · Recordes — filtro: "motos" (outubro de 2026)',
    );
    expect(texto).toContain("Motos/1.000 hab.: Caxias (MA)");
    expect(texto).not.toContain("Automóveis/1.000");
    expect(texto).not.toContain("Caminhões/1.000");
  });

  it("0 cartões na busca: título com filtro e só a URL", () => {
    const texto = resumoTextoDestaques({
      recorte: "Brasil",
      mes: "2026-10",
      busca: "xyzzy",
      idsBusca: new Set(),
      autosPorMil: { nome: "Brasília", uf: "DF", valor: 500 },
      marcaLider: { nome: "Fiat", total: 1_000 },
      url: "https://exemplo.test/#/destaques",
    });
    expect(texto).toContain(
      'Destaques da frota — Brasil — filtro: "xyzzy" (outubro de 2026)',
    );
    expect(texto).not.toContain("Automóveis/1.000");
    expect(texto).not.toContain("Marca líder");
    expect(texto.endsWith("https://exemplo.test/#/destaques")).toBe(true);
  });
});

describe("resumoTextoSelecaoMapa", () => {
  it("monta resumo com camada padrão (só frota) e URL da vista do mapa", () => {
    const url = "https://exemplo.test/?municipio=3509502#/";
    const texto = resumoTextoSelecaoMapa({
      nome: "Campinas",
      uf: "SP",
      mes: "2026-10",
      total: 890123,
      porMil: 712.4,
      camadaAtiva: null,
      url,
    });
    expect(texto).toContain("Campinas (SP) — outubro de 2026");
    expect(texto).toContain("890.123 veículos");
    expect(texto).toContain("712 por 1.000 hab.");
    expect(texto).not.toContain("Caminhões");
    expect(texto).not.toContain("Elétricos");
    expect(texto.endsWith(url)).toBe(true);
    const linhas = texto.split("\n").filter((l) => l.length > 0);
    expect(linhas.length).toBe(3);
  });

  it("inclui destaque de camada percentual (ex.: caminhões %)", () => {
    const texto = resumoTextoSelecaoMapa({
      nome: "Blumenau",
      uf: "SC",
      mes: "2026-10",
      total: 250000,
      porMil: 690.5,
      camadaAtiva: { rotulo: "Caminhões (%)", valor: "4,2%" },
      url: "https://exemplo.test/?tipo=caminhao&metrica=pct&municipio=4202404#/",
    });
    expect(texto).toContain("Blumenau (SC) — outubro de 2026");
    expect(texto).toContain("250.000 veículos · 691 por 1.000 hab.");
    expect(texto).toContain("Caminhões (%): 4,2%");
    expect(texto).toContain(
      "https://exemplo.test/?tipo=caminhao&metrica=pct&municipio=4202404#/",
    );
    const linhas = texto.split("\n");
    expect(linhas.length).toBeGreaterThanOrEqual(4);
    expect(linhas.length).toBeLessThanOrEqual(5);
  });

  it("inclui destaque de dimensão/preset (elétricos e híbridos)", () => {
    const texto = resumoTextoSelecaoMapa({
      nome: "São Paulo",
      uf: "SP",
      mes: "2026-10",
      total: 8900000,
      porMil: 720.1,
      camadaAtiva: { rotulo: "Elétricos e híbridos", valor: "1,8%" },
      url: "https://exemplo.test/?dim=combustivel&valor=eletrico&metrica=pct#/",
    });
    expect(texto).toContain("Elétricos e híbridos: 1,8%");
    expect(texto).toContain("8.900.000 veículos");
  });

  it("inclui destaque de crescimento e omite taxa sem população", () => {
    const texto = resumoTextoSelecaoMapa({
      nome: "Ilha",
      uf: "RR",
      mes: "2026-01",
      total: 42,
      porMil: null,
      camadaAtiva: {
        rotulo: "Crescimento jan/2013→out/2026",
        valor: "+45,2%",
      },
      url: "https://exemplo.test/?periodo=crescimento&municipio=1400000#/",
    });
    expect(texto).toContain("Ilha (RR) — janeiro de 2026");
    expect(texto).toContain("42 veículos");
    expect(texto).not.toContain("por 1.000");
    expect(texto).toContain("Crescimento jan/2013→out/2026: +45,2%");
    expect(texto).toContain(
      "https://exemplo.test/?periodo=crescimento&municipio=1400000#/",
    );
  });
});

/** Container mínimo com botão + status (sem jsdom). */
function areaCopiarResumoFake(): {
  container: ParentNode;
  botao: Element;
  clicar: () => void;
  status: { textContent: string };
  attrs: Record<string, string>;
} {
  const status = { textContent: "" };
  const attrs: Record<string, string> = {};
  const ouvintes: EventListener[] = [];
  const botao = {
    attrs,
    addEventListener(_tipo: string, fn: EventListener) {
      ouvintes.push(fn);
    },
    setAttribute(nome: string, valor: string) {
      attrs[nome] = valor;
    },
    removeAttribute(nome: string) {
      delete attrs[nome];
    },
    getAttribute(nome: string) {
      return attrs[nome] ?? null;
    },
    hasAttribute(nome: string) {
      return Object.prototype.hasOwnProperty.call(attrs, nome);
    },
    parentElement: {
      querySelector(sel: string) {
        return sel === "[data-copiar-status]" ? status : null;
      },
    },
  };
  const container = {
    querySelector(sel: string) {
      return sel === "[data-copiar-resumo]" ? botao : null;
    },
  } as unknown as ParentNode;
  return {
    container,
    botao: botao as unknown as Element,
    status,
    attrs,
    clicar: () => {
      for (const fn of ouvintes) fn({} as Event);
    },
  };
}

describe("conectarCopiarResumo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("copia o texto montado e mostra o aviso com data-ok", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { container, clicar, status, attrs } = areaCopiarResumoFake();

    conectarCopiarResumo(
      container,
      () => "resumo de teste\nhttps://x/#/brasil",
    );
    clicar();

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "resumo de teste\nhttps://x/#/brasil",
      );
      expect(status.textContent).toBe(TEXTO_RESUMO_COPIADO);
      expect(attrs[ATTR_FEEDBACK_OK]).toBe("");
      expect(attrs[ATTR_FEEDBACK_ERRO]).toBeUndefined();
    });
  });

  it("mostra falha com data-erro quando não há como copiar", async () => {
    vi.stubGlobal("navigator", { clipboard: undefined });
    const { container, clicar, status, attrs } = areaCopiarResumoFake();
    conectarCopiarResumo(container, () => "x");
    clicar();

    await vi.waitFor(() => {
      expect(status.textContent).toBe(TEXTO_FALHOU);
      expect(attrs[ATTR_FEEDBACK_ERRO]).toBe("");
      expect(attrs[ATTR_FEEDBACK_OK]).toBeUndefined();
    });
  });

  it("não quebra se o botão não estiver no container", () => {
    const vazio = {
      querySelector: () => null,
    } as unknown as ParentNode;
    expect(() => conectarCopiarResumo(vazio, () => "x")).not.toThrow();
  });
});

describe("mostrarFeedbackAcao", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("marca data-ok, anuncia e limpa após o tempo sem alterar o texto", () => {
    vi.useFakeTimers();
    const { botao, status, attrs } = areaCopiarResumoFake();
    mostrarFeedbackAcao(botao, true, TEXTO_RESUMO_COPIADO);
    expect(status.textContent).toBe(TEXTO_RESUMO_COPIADO);
    expect(attrs[ATTR_FEEDBACK_OK]).toBe("");
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(status.textContent).toBe("");
    expect(attrs[ATTR_FEEDBACK_OK]).toBeUndefined();
  });

  it("marca data-erro em falha e limpa depois", () => {
    vi.useFakeTimers();
    const { botao, status, attrs } = areaCopiarResumoFake();
    mostrarFeedbackAcao(botao, false, TEXTO_FALHOU);
    expect(status.textContent).toBe(TEXTO_FALHOU);
    expect(attrs[ATTR_FEEDBACK_ERRO]).toBe("");
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(attrs[ATTR_FEEDBACK_ERRO]).toBeUndefined();
  });
});

const SP: ItemResumoFavorita = {
  codigo: "3550308",
  nome: "São Paulo",
  uf: "SP",
  total: 10_000_000,
  populacao: 12_000_000,
  porMil: (10_000_000 / 12_000_000) * 1000,
};
const RJ: ItemResumoFavorita = {
  codigo: "3304557",
  nome: "Rio de Janeiro",
  uf: "RJ",
  total: 4_000_000,
  populacao: 6_000_000,
  porMil: (4_000_000 / 6_000_000) * 1000,
};
const BH: ItemResumoFavorita = {
  codigo: "3106200",
  nome: "Belo Horizonte",
  uf: "MG",
  total: 1_500_000,
  populacao: 2_500_000,
  porMil: (1_500_000 / 2_500_000) * 1000,
};
const BLU_SEM_POP: ItemResumoFavorita = {
  codigo: "4202404",
  nome: "Blumenau",
  uf: "SC",
  total: 100_000,
  populacao: 0,
  porMil: null,
};
const SSA: ItemResumoFavorita = {
  codigo: "2927408",
  nome: "Salvador",
  uf: "BA",
  total: 900_000,
  populacao: 2_400_000,
  porMil: (900_000 / 2_400_000) * 1000,
};

describe("gerarResumoFavoritas", () => {
  it("lista vazia devolve string vazia", () => {
    expect(gerarResumoFavoritas({ mes: "2026-10", cidades: [] })).toBe("");
  });

  it("1 favorita: totais, linha, fonte e link do município", () => {
    const texto = gerarResumoFavoritas({ mes: "2026-10", cidades: [SP] });
    expect(texto).toContain("Cidades favoritas — Quantos Carros (1 cidade)");
    expect(texto).toContain("10.000.000 veículos · 833 por 1.000 hab.");
    expect(texto).toContain("População IBGE: 12.000.000");
    expect(texto).toContain(
      "1. São Paulo (SP): 10.000.000 veículos · 833/1.000 hab.",
    );
    expect(texto).toContain("Fonte: SENATRAN + IBGE · outubro de 2026");
    expect(texto).toContain("#/municipio/3550308-sao-paulo");
    expect(texto).not.toContain("#/comparar");
  });

  it("2 favoritas: soma frota/população, taxa combinada e link do comparador", () => {
    const texto = gerarResumoFavoritas({ mes: "2026-10", cidades: [SP, RJ] });
    expect(texto).toContain("Cidades favoritas — Quantos Carros (2 cidades)");
    expect(texto).toContain("14.000.000 veículos · 778 por 1.000 hab.");
    expect(texto).toContain("População IBGE: 18.000.000");
    expect(texto).toContain(
      "1. São Paulo (SP): 10.000.000 veículos · 833/1.000 hab.",
    );
    expect(texto).toContain(
      "2. Rio de Janeiro (RJ): 4.000.000 veículos · 667/1.000 hab.",
    );
    expect(texto).toContain("#/comparar?cidades=3550308,3304557");
    expect(texto).not.toContain("#/municipio/");
  });

  it("3 favoritas: lista numerada e link do comparador com as 3", () => {
    const texto = gerarResumoFavoritas({
      mes: "2026-01",
      cidades: [SP, RJ, BH],
    });
    expect(texto).toContain("(3 cidades)");
    expect(texto).toContain("15.500.000 veículos");
    expect(texto).toContain("População IBGE: 20.500.000");
    expect(texto).toContain("3. Belo Horizonte (MG):");
    expect(texto).toContain("Fonte: SENATRAN + IBGE · janeiro de 2026");
    expect(texto).toContain("#/comparar?cidades=3550308,3304557,3106200");
  });

  it(">3 favoritas: lista completa sem link automático", () => {
    const texto = gerarResumoFavoritas({
      mes: "2026-10",
      cidades: [SP, RJ, BH, SSA],
    });
    expect(texto).toContain("(4 cidades)");
    expect(texto).toContain("4. Salvador (BA):");
    expect(texto).toContain("Fonte: SENATRAN + IBGE · outubro de 2026");
    expect(texto).not.toContain("#/comparar");
    expect(texto).not.toContain("#/municipio/");
  });

  it("respeita URL absoluta fornecida e formatação pt-BR", () => {
    const texto = gerarResumoFavoritas({
      mes: "2026-10",
      cidades: [SP, RJ],
      url: "https://exemplo.test/#/comparar?cidades=3550308,3304557",
    });
    expect(texto).toContain("14.000.000");
    expect(texto).toContain("18.000.000");
    expect(
      texto.endsWith("https://exemplo.test/#/comparar?cidades=3550308,3304557"),
    ).toBe(true);
  });

  it("cidade sem população: omite taxa na linha e no agregado se só ela", () => {
    const soSemPop = gerarResumoFavoritas({
      mes: "2026-10",
      cidades: [BLU_SEM_POP],
    });
    expect(soSemPop).toContain("Cidades favoritas — Quantos Carros (1 cidade)");
    expect(soSemPop).toContain("100.000 veículos");
    expect(soSemPop).not.toContain("por 1.000");
    expect(soSemPop).not.toContain("/1.000 hab.");
    expect(soSemPop).not.toContain("População IBGE");
    expect(soSemPop).toContain("1. Blumenau (SC): 100.000 veículos");
    expect(soSemPop).toContain("#/municipio/4202404-blumenau");

    const misto = gerarResumoFavoritas({
      mes: "2026-10",
      cidades: [SP, BLU_SEM_POP],
    });
    // Frota soma as duas; população e taxa só com quem tem hab.
    expect(misto).toContain("10.100.000 veículos · 842 por 1.000 hab.");
    expect(misto).toContain("População IBGE: 12.000.000");
    expect(misto).toContain("2. Blumenau (SC): 100.000 veículos");
    expect(misto).not.toMatch(/Blumenau \(SC\): .*\/1\.000/);
  });

  it("com >3 cidades, URL explícita ainda entra no rodapé", () => {
    const texto = gerarResumoFavoritas({
      mes: "2026-10",
      cidades: [SP, RJ, BH, SSA],
      url: "https://exemplo.test/#/",
    });
    expect(texto.endsWith("https://exemplo.test/#/")).toBe(true);
  });
});
