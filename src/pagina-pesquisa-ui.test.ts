import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
  hashRankingMunicipiosTipoIntencao,
  interpretarIntencaoBuscaGlobal,
} from "./busca-global-intencao";
import type { Dados, Municipios } from "./dados";
import {
  formatarPctFrotaPesquisa,
  hrefIntencaoEstruturalPesquisa,
} from "./pagina-pesquisa";
import {
  ESTADO_PESQUISA_PADRAO,
  hashConsultaNaturalPendente,
  lerEstadoPesquisa,
  soConsultaNaturalPendente,
  type EstadoPesquisa,
} from "./pesquisa";
import {
  ATALHOS_DESTINO_PESQUISA,
  htmlGaleriaExemplosPesquisa,
} from "./pesquisa-exemplos";
import { catalogoPadraoParser } from "./pesquisa-parser";
import {
  indiceAtivoSugestoesAposAtualizar,
  submitBuscaRapidaUsaSugestao,
} from "./pesquisa-sugestoes";
import { pctDaFrota } from "./selecao";

const src = readFileSync(
  new URL("./pagina-pesquisa.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
const chipsCss = readFileSync(
  new URL("./pesquisa-chips.css", import.meta.url),
  "utf8",
);
const modernaCss = readFileSync(
  new URL("./pesquisa-moderna.css", import.meta.url),
  "utf8",
);
const resultadosCss = readFileSync(
  new URL("./pesquisa-resultados-moderno.css", import.meta.url),
  "utf8",
);

describe("UI progressiva de #/pesquisa", () => {
  it("hero limpo + busca + filtros essenciais + Mais filtros", () => {
    expect(src).toContain("pq-hero-titulo");
    expect(src).toContain(">Pesquisa</h2>");
    expect(src).toContain('class="pq-essenciais"');
    expect(src).toContain('id="pq-escopo"');
    expect(src).toContain('id="pq-tipo"');
    expect(src).toContain('id="pq-marca"');
    expect(src).toContain("Mais filtros");
    expect(src).toContain('id="pq-mais-filtros"');
    expect(src).toContain("quantidadeFiltrosSecundarios");
    expect(src).toContain("pq-mais-badge");
    expect(src).toContain("pq-filtros-topo");
    // Painel começa fechado (badge + chips bastam); sem open automático.
    expect(src).not.toMatch(/id="pq-mais-filtros"[^>]*\sopen/);
  });

  it("mantém todos os controles secundários e com_modelo", () => {
    for (const id of [
      "pq-cor",
      "pq-combustivel",
      "pq-ano-fab",
      "pq-ano-mod",
      "pq-potencia",
      "pq-especie",
      "pq-eixos",
      "pq-restricao",
      "pq-comparar",
      "pq-cidade",
      "pq-cidade-comparar",
    ]) {
      expect(src, id).toContain(`id="${id}"`);
    }
    expect(src).toContain("data-pq-minha-cidade");
    expect(src).toContain("htmlCheckboxComModelo");
    expect(src).toContain('id: "pq-com-modelo"');
  });

  it("agrupa ações secundárias em Exportar / Ações", () => {
    expect(src).toContain("Exportar / Ações");
    expect(src).toContain("data-pq-mais-acoes");
    expect(src).toContain("ligarMaisAcoesPesquisa");
    expect(src).toContain("botaoExportarCsvPesquisa");
    expect(src.match(/data-pq-copiar-consulta/g)?.length).toBe(2);
  });

  it("CSS cobre essenciais, mais filtros, atalhos e menu de ações", () => {
    expect(css).toContain(".pq-essenciais");
    expect(css).toContain(".pq-mais-filtros");
    expect(css).toContain(".pq-atalhos-com-resultado");
    expect(css).toContain(".pq-mais-acoes-menu");
    expect(css).toContain(".pq-resultado-cabecalho");
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toContain(".pq-essenciais");
    expect(print).toContain(".pq-mais-filtros");
    expect(print).toContain(".pq-atalhos");
    expect(print).toContain(".pq-busca-rapida-wrap");
    expect(print).toContain(".pq-controles");
  });
});

describe("visual moderno de #/pesquisa", () => {
  it("importa CSS dedicado e envolve a página em .pq-moderna", () => {
    expect(src).toContain('import "./pesquisa-moderna.css"');
    expect(src).toContain('import "./pesquisa-resultados-moderno.css"');
    expect(src).toContain('class="pq-moderna"');
    expect(src).not.toContain("chipsPresets");
    expect(src).not.toContain("pq-presets");
    expect(src).not.toContain("← Voltar ao mapa");
  });

  it("pesquisa-resultados-moderno.css cobre leitura tabular e filtros recolhidos", () => {
    expect(resultadosCss).toContain(".pq-resultados-mod");
    expect(resultadosCss).toContain(".pq-filtros-mod");
    expect(resultadosCss).toContain("font-variant-numeric: tabular-nums");
    expect(resultadosCss).toContain("@media (max-width: 360px)");
    expect(resultadosCss).toContain("@media print");
  });

  it("placeholder da busca rápida cabe inteiro em 360px", () => {
    expect(src).toContain(
      'placeholder="Ex.: comparar sp e rj, ferrari vs porsche"',
    );
    expect(src).not.toContain("anos 90…");
    expect(src).not.toContain("elétricos Curitiba, vermelhos SP");
  });

  it("prioriza intenções NL estruturais (comparar / ranking / evolução)", () => {
    expect(src).toContain("hrefIntencaoEstruturalPesquisa");
    expect(src).toContain("interpretarIntencaoBuscaGlobal");
    expect(src).toContain("ehHrefCompararIntencao");
    expect(src).toContain("ehHrefRankingIntencao");
    expect(src).toContain("HASH_BRASIL_HISTORICO_INTENCAO");
    expect(src).toContain("soConsultaNaturalPendente");
    expect(src).toContain("criarIndiceVeiculos");
  });

  it("busca rápida: Enter/Buscar sem ↑/↓ usam o texto (não pré-selecionam Aplicar)", () => {
    expect(src).toContain("indiceAtivoSugestoesAposAtualizar");
    expect(src).toContain("submitBuscaRapidaUsaSugestao");
    expect(src).toContain("moverIndiceSugestaoPesquisa");
    expect(src).toContain("submeterBuscaRapida");
    // Regressão: não voltar a pré-selecionar a 1ª sugestão.
    expect(src).not.toMatch(/ativo\s*=\s*sugestoes\.length\s*\?\s*0\s*:\s*-1/);
  });

  it("mobile ≤600px: botão Buscar acima do dropdown de sugestões", () => {
    expect(modernaCss).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*\.pq-buscar-btn[\s\S]*z-index:\s*50/,
    );
  });

  it("expõe atalho clicável “cidades com mais motos por habitante” → ranking densidades", () => {
    const href = HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO;
    expect(href).toBe("#/ranking/municipios?indicador=motocicletas-por-mil");
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais motos por habitante")
        .paginasPrioritarias,
    ).toEqual([href]);

    const atalho = ATALHOS_DESTINO_PESQUISA.find(
      (a) => a.id === "dest-ranking-motos-por-hab",
    );
    expect(atalho?.rotulo).toBe("cidades com mais motos por habitante");
    expect(atalho?.href).toBe(href);

    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
    });
    expect(html).toContain("cidades com mais motos por habitante");
    expect(html).toContain(
      'data-pq-atalho-destino="dest-ranking-motos-por-hab"',
    );
    expect(html).toContain(`href="${href}"`);
  });

  it("usa breadcrumb discreto Início › Pesquisar", () => {
    expect(src).toContain("pq-breadcrumb");
    expect(src).toContain("pq-breadcrumb-link");
    expect(src).toContain("linkMapa()");
    expect(src).toContain('aria-label="Você está em"');
    expect(src).toContain(">Início</a>");
    expect(src).toContain('aria-hidden="true">›</span>');
    expect(src).toContain('aria-current="page">Pesquisar');
    expect(src).not.toContain(">Mapa</a>");
    expect(src).not.toContain('aria-hidden="true">/</span>');
  });

  it("pesquisa-moderna.css cobre coluna 64rem, busca, filtros, wrap e print/motion", () => {
    expect(modernaCss).toContain(".pq-moderna");
    expect(modernaCss).toContain("max-width: min(64rem, 100%)");
    expect(modernaCss).toContain(".pq-buscar-btn");
    expect(modernaCss).toContain(".pq-essenciais");
    expect(modernaCss).toContain(".pq-exemplos-chips");
    expect(modernaCss).toContain(".pq-breadcrumb");
    expect(modernaCss).toMatch(/flex-wrap:\s*wrap/);
    expect(modernaCss).toContain("prefers-reduced-motion");
    expect(modernaCss).toMatch(
      /@media print[\s\S]*\.pq-exemplos[\s\S]*display:\s*none\s*!important/,
    );
    expect(modernaCss).toMatch(
      /@media print[\s\S]*\.pq-voltar[\s\S]*display:\s*none\s*!important/,
    );
    expect(modernaCss).toContain('data-tema="escuro"');
    expect(modernaCss).toContain('html[data-tema="escuro"]');
    expect(modernaCss).toContain("@media (max-width: 360px)");
  });
});

describe("#pq-busca-rapida — Enter / Buscar com intenção natural", () => {
  const municipios: Municipios = {
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_800_000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 1_200_000 },
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
  };
  const dados = {
    meta: {
      tipos: [
        { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
        { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
        { coluna: "CAMINHAO", rotulo: "Caminhão" },
      ],
      ufs: { SP: "São Paulo", PR: "Paraná" },
    },
    municipios,
  } as unknown as Dados;

  it.each([
    [
      "cidades com mais motos por habitante",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    ["comparar campinas e curitiba", "#/comparar?cidades=3509502,4106902"],
    [
      "cidades com mais caminhões",
      hashRankingMunicipiosTipoIntencao("caminhao"),
    ],
  ] as const)(
    "Enter/Buscar em %j → %s (texto, sem sugestão pré-selecionada)",
    (q, href) => {
      const ativo = indiceAtivoSugestoesAposAtualizar(3);
      expect(submitBuscaRapidaUsaSugestao(true, ativo)).toBe(false);
      expect(hrefIntencaoEstruturalPesquisa(q, dados, null)).toBe(href);
    },
  );

  it("↓ + Enter numa sugestão: submit usa a sugestão destacada", () => {
    expect(submitBuscaRapidaUsaSugestao(true, 0)).toBe(true);
    expect(submitBuscaRapidaUsaSugestao(true, 2)).toBe(true);
    expect(submitBuscaRapidaUsaSugestao(false, 0)).toBe(false);
  });
});

describe("abertura direta #/pesquisa?q= (consulta natural)", () => {
  const tipos = [
    { coluna: "TOTAL", rotulo: "Total" },
    { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  ];
  const ufs = { SP: "São Paulo", PR: "Paraná" };
  const municipios: Municipios = {
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1900000 },
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 12000000 },
  };
  const ctx = { tipos, ufs, municipios };
  const catalogo = {
    ...catalogoPadraoParser(),
    municipios: new Map([
      ["4106902", ["curitiba", "curitiba pr"]],
      ["3550308", ["sao paulo", "sao paulo sp"]],
    ]),
  };

  function estadoDeHash(hash: string): EstadoPesquisa {
    return lerEstadoPesquisa(hash, ctx);
  }

  it("renderizarPesquisa interpreta ?q= na carga (mesmo fluxo do submit)", () => {
    expect(src).toContain("hashConsultaNaturalPendente");
    expect(src).toContain("destinoNatural");
    expect(src).toMatch(
      /destinoNatural\s*&&\s*destinoNatural\s*!==\s*window\.location\.hash/,
    );
  });

  it("só ?q= (sem filtros estruturados) marca consulta pendente", () => {
    expect(
      soConsultaNaturalPendente(
        estadoDeHash("#/pesquisa?q=quantas+ferraris+em+curitiba"),
      ),
    ).toBe(true);
    expect(
      soConsultaNaturalPendente(
        estadoDeHash("#/pesquisa?q=quantos+carros+em+curitiba"),
      ),
    ).toBe(true);
    expect(
      soConsultaNaturalPendente(
        estadoDeHash("#/pesquisa?q=carros+exclusivos+em+curitiba"),
      ),
    ).toBe(true);
  });

  it("não reinterpreta quando já há filtros estruturados ou q vazio", () => {
    expect(
      soConsultaNaturalPendente(
        estadoDeHash("#/pesquisa?local=uf%3Asp&marca=ferrari&q=ferrari"),
      ),
    ).toBe(false);
    expect(
      soConsultaNaturalPendente(estadoDeHash("#/pesquisa?local=uf%3Asp")),
    ).toBe(false);
    expect(soConsultaNaturalPendente(estadoDeHash("#/pesquisa"))).toBe(false);
    expect(soConsultaNaturalPendente(estadoDeHash("#/pesquisa?q="))).toBe(
      false,
    );
    expect(
      soConsultaNaturalPendente(
        estadoDeHash("#/pesquisa?q=quantas+ferraris+em+curitiba&com_modelo=1"),
      ),
    ).toBe(true);
  });

  it("interpreta #/pesquisa?q=quantas+ferraris+em+curitiba sem submit manual", () => {
    const e = estadoDeHash("#/pesquisa?q=quantas+ferraris+em+curitiba");
    const destino = hashConsultaNaturalPendente(e, catalogo, ctx);
    expect(destino).toBeTruthy();
    expect(destino).toContain("marca=ferrari");
    expect(destino).toMatch(/local=municipio%3A4106902|local=mun%3A4106902/);
    expect(destino).toContain("q=quantas");
    // Idempotente: após aplicar, não há nova navegação pendente.
    const aplicado = lerEstadoPesquisa(destino!, ctx);
    expect(soConsultaNaturalPendente(aplicado)).toBe(false);
    expect(hashConsultaNaturalPendente(aplicado, catalogo, ctx)).toBeNull();
  });

  it("interpreta #/pesquisa?q=quantos+carros+em+curitiba sem submit manual", () => {
    const e = estadoDeHash("#/pesquisa?q=quantos+carros+em+curitiba");
    const destino = hashConsultaNaturalPendente(e, catalogo, ctx);
    expect(destino).toBeTruthy();
    expect(destino).toMatch(/local=municipio%3A4106902|local=mun%3A4106902/);
    expect(destino).toMatch(/tipo=automovel/);
    expect(destino).toContain("q=quantos");
    expect(destino).not.toContain("exclusivos");
    const aplicado = lerEstadoPesquisa(destino!, ctx);
    expect(soConsultaNaturalPendente(aplicado)).toBe(false);
  });

  it("interpreta #/pesquisa?q=carros+exclusivos+em+curitiba → exclusivos (≠ motos)", () => {
    const e = estadoDeHash("#/pesquisa?q=carros+exclusivos+em+curitiba");
    const destino = hashConsultaNaturalPendente(e, catalogo, ctx);
    expect(destino).toBe("#/exclusivos?cidade=4106902");
    expect(destino).not.toContain("motos");
    expect(destino).not.toContain("motos-exclusivas");

    const motos = hashConsultaNaturalPendente(
      { ...ESTADO_PESQUISA_PADRAO, q: "motos exclusivas em curitiba" },
      catalogo,
      ctx,
    );
    expect(motos).toBe("#/exclusivos?cat=motos-exclusivas&cidade=4106902");
    expect(motos).not.toBe(destino);
  });

  it("preserva ?com_modelo=1 ao interpretar q", () => {
    const e = estadoDeHash(
      "#/pesquisa?q=quantas+ferraris+em+curitiba&com_modelo=1",
    );
    const destino = hashConsultaNaturalPendente(e, catalogo, ctx);
    expect(destino).toContain("com_modelo=1");
    expect(destino).toContain("marca=ferrari");
  });

  it("não cria loop quando o parser não muda o hash", () => {
    const e = { ...ESTADO_PESQUISA_PADRAO, q: "xyzzy sem sentido" };
    expect(hashConsultaNaturalPendente(e, catalogo, ctx)).toBeNull();
  });
});

describe("chips removíveis de filtros ativos em #/pesquisa", () => {
  it("importa CSS isolado e monta barra só com filtros ativos", () => {
    expect(src).toContain('import "./pesquisa-chips.css"');
    expect(src).toContain('aria-label="Filtros ativos"');
    expect(src).toContain('if (chips.length === 0) return ""');
    expect(src).toContain("chips.length >= 2");
    expect(src).toContain(">Limpar filtros</button>");
    expect(src).not.toContain("Limpar tudo");
  });

  it("cada chip tem rótulo curto e × com aria-label Remover filtro", () => {
    expect(src).toContain('class="pq-chip-filtro"');
    expect(src).toContain('class="pq-chip-rotulo"');
    expect(src).toContain('class="pq-chip-remover"');
    expect(src).toContain('aria-label="Remover filtro ');
    expect(src).toContain("data-pq-remover");
    expect(src).toContain("data-pq-limpar");
    expect(src).toContain("removerChipFiltro");
  });

  it("pesquisa-chips.css cobre toque, contraste, motion e print", () => {
    expect(chipsCss).toContain(".pq-chips-ativos");
    expect(chipsCss).toContain(".pq-chip-remover");
    expect(chipsCss).toContain("min-height: 44px");
    expect(chipsCss).toContain("min-width: 44px");
    expect(chipsCss).toContain("overflow-x: auto");
    expect(chipsCss).toContain('data-tema="escuro"');
    expect(chipsCss).toContain("prefers-reduced-motion");
    expect(chipsCss).toMatch(
      /@media print[\s\S]*\.pq-chips-ativos[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("formatarPctFrotaPesquisa", () => {
  it("mantém 0,00% só quando o percentual é zero", () => {
    expect(formatarPctFrotaPesquisa(0)).toBe("0,00%");
    expect(formatarPctFrotaPesquisa(-0)).toBe("0,00%");
    expect(formatarPctFrotaPesquisa(pctDaFrota(0, 10_000_000))).toBe("0,00%");
  });

  it("frações positivas < 0,01% viram < 0,01% (ex.: Ferraris em SP)", () => {
    const pct = pctDaFrota(838, 10_000_000);
    expect(pct).toBeCloseTo(0.00838, 5);
    expect(pct!).toBeLessThan(0.01);
    expect(formatarPctFrotaPesquisa(pct)).toBe("< 0,01%");
    expect(formatarPctFrotaPesquisa(0.008)).toBe("< 0,01%");
    expect(formatarPctFrotaPesquisa(0.00999)).toBe("< 0,01%");
  });

  it("1 veículo em 100.000.000 vira < 0,01% (não 0,00%)", () => {
    const pct = pctDaFrota(1, 100_000_000);
    expect(pct).toBeCloseTo(0.000001, 9);
    expect(formatarPctFrotaPesquisa(pct)).toBe("< 0,01%");
    expect(formatarPctFrotaPesquisa(pct)).not.toBe("0,00%");
  });

  it("percentuais >= 0,01% usam vírgula pt-BR com 2 casas", () => {
    expect(formatarPctFrotaPesquisa(0.01)).toBe("0,01%");
    expect(formatarPctFrotaPesquisa(1.23)).toBe("1,23%");
    expect(formatarPctFrotaPesquisa(12.345)).toBe("12,35%");
    expect(formatarPctFrotaPesquisa(100)).toBe("100,00%");
  });

  it("null continua como travessão", () => {
    expect(formatarPctFrotaPesquisa(null)).toBe("–");
  });

  it("reutiliza formatarPct (sem formatter local pct2)", () => {
    expect(src).toContain("formatarPct(v, 2)");
    expect(src).not.toMatch(/const pct2\s*=\s*new Intl\.NumberFormat/);
  });
});
