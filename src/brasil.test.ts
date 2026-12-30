import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  ORDEM_MM_BR_PADRAO,
  ORDEM_REGIOES_BR_PADRAO,
  ORDEM_TIPOS_BR_PADRAO,
  atalhoCompararTopEstadosBrasil,
  botaoEstadoAleatorioBrasil,
  botaoRegiaoAleatoriaBrasil,
  botaoSortearDueloEstadosBrasil,
  botaoSortearDueloRegioesBrasil,
  cardsRegioesBrasil,
  crescimentoDesdeInicio,
  larguraBarraRegiaoBrasil,
  crescimentoUltimos12,
  crescimentosDoHistorico,
  csvEstadosBrasil,
  csvMmBrasil,
  csvRegioesBrasil,
  csvTiposBrasil,
  direcaoPadraoColunaMmBr,
  direcaoPadraoColunaRegioesBr,
  direcaoPadraoColunaTiposBr,
  ehColunaOrdemMmBr,
  ehColunaOrdemRegioesBr,
  ehColunaOrdemTiposBr,
  ehOrdemEstados,
  ehRotaBrasil,
  filtrarEstadosBrasil,
  hashBrasil,
  htmlCardsRegioesBrasil,
  idSecaoTemaBrasil,
  lerBuscaBrasil,
  lerOrdBrasil,
  linkCompararTopEstadosBrasil,
  linkCompararTopRegioesBrasil,
  linhasEstados,
  linhasRegioes,
  nomeArquivoCsvEstadosBrasil,
  nomeArquivoCsvMmBrasil,
  nomeArquivoCsvRegioesBrasil,
  nomeArquivoCsvTiposBrasil,
  ordenarEstados,
  ordenarMmBrasil,
  ordenarRegioesBrasil,
  ordenarTiposBrasil,
  proximaOrdemMmBr,
  proximaOrdemRegioesBr,
  proximaOrdemTiposBr,
  rotuloCompararTopEstadosBrasil,
  sincronizarUrlBrasil,
  temaRotaBrasil,
  slugBuscaBrasil,
  slugsDistintosRegioesBrasil,
  sortearDueloEstadosBrasil,
  sortearDueloRegioesBrasil,
  sortearEstadoBrasil,
  sortearRegiaoBrasil,
  temEstadosParaAleatoriaBrasil,
  temEstadosParaDueloBrasil,
  temRegioesParaAleatoriaBrasil,
  temRegioesParaDueloBrasil,
  textoContagemEstadosBrasil,
  ufsDistintasEstadosBrasil,
} from "./brasil";
import type { LinhaMmBrasil, LinhaRegiao } from "./brasil";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";
import { BOM_UTF8 } from "./csv";
import { hashEstado, hashRegiao, lerRota } from "./rotas";
import { buscar, criarIndice, criarIndiceLugares } from "./busca";
import {
  ARIA_DESCOBERTA_BRASIL,
  HASH_BRASIL_EXCLUSIVOS_CARROS,
  HASH_BRASIL_EXCLUSIVOS_MOTOS,
  HASH_MAPA_BRASIL,
  HASH_RANKING_BRASIL,
  ID_BR_DESCOBERTA,
  atalhosDescobertaBrasil,
  frasesBrasil,
  htmlAcoesHeroBrasil,
  htmlAtalhosPanoramaBrasil,
  htmlDescobertaBrasil,
  htmlMaisAcoesBrasil,
  htmlOrientacaoBrasil,
  htmlSubtituloBrasil,
  linhasMmBrasil,
  painelBrasil,
  secaoPerfil,
  tabelaEstadosBrasil,
  topsNacionais,
} from "./pagina-brasil";
import {
  ARIA_BREADCRUMB_BRASIL,
  htmlBreadcrumbBrasil,
} from "./pagina-brasil-cat";
import { decodificarDimensoes, linhasPerfilFrotaCsv } from "./dim";
import type { MetaDim, NacionalDim } from "./dim";
import { formatarInteiro } from "./format";
import type { Dados } from "./dados";
import { agregarLugar, distribuicaoTipos } from "./regiao-estado";
import type { LinhaTipo } from "./regiao-estado";
import { ordenarTipos } from "./selecao";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      PR: "Paraná",
      SC: "Santa Catarina",
      BA: "Bahia",
      AM: "Amazonas",
    },
    populacao: { ano: 2026 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 400 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 100 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 600 },
    "1302603": { nome: "Manaus", uf: "AM", populacao: 700 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [800, 500, 200],
      "3509502": [300, 200, 50],
      "3304557": [400, 250, 60],
      "4106902": [500, 300, 100],
      "4205407": [150, 80, 40],
      "2927408": [300, 100, 150],
      "1302603": [200, 60, 120],
    },
  },
} as unknown as Dados;

const cresc = crescimentosDoHistorico({
  BR: { TOTAL: [100, 150] },
  sudeste: { TOTAL: [100, 120] },
  SP: { TOTAL: [100, 110] },
  PR: { TOTAL: [100, 200] },
  BA: { TOTAL: [null, 50] },
});

describe("rota #/brasil", () => {
  it("reconhece a página do Brasil", () => {
    expect(lerRota("#/brasil")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/BRASIL")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil?com_modelo=1")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil?q=nordeste")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil?com_modelo=1&q=nordeste")).toEqual({
      pagina: "brasil",
    });
    expect(lerRota("#/brasilx")).toEqual({ pagina: "mapa" });
  });
  it("não muda as outras rotas", () => {
    expect(lerRota("#/estado/SP")).toEqual({ pagina: "estado", uf: "SP" });
    expect(lerRota("#/regiao/nordeste")).toEqual({
      pagina: "regiao",
      slug: "nordeste",
    });
  });
});

describe("busca por Brasil", () => {
  const indice = criarIndice(dados.municipios).concat(
    criarIndiceLugares(dados.meta.ufs),
    [
      {
        tipo: "modelo" as const,
        nome: "Brasil",
        detalhe: "modelo · Sul",
        hash: "#/modelo/sul/brasil",
        chave: "brasil",
        peso: 5000,
      },
    ],
  );
  it("Brasil exato vem primeiro e leva a #/brasil", () => {
    const r = buscar(indice, "Brasil");
    expect(r[0]).toMatchObject({ tipo: "brasil", hash: "#/brasil" });
  });
  it("sigla de estado continua vindo primeiro", () => {
    expect(buscar(indice, "sp")[0]).toMatchObject({ tipo: "estado" });
  });
});

describe("agregados nacionais", () => {
  it("regiões somam o Brasil", () => {
    const regs = linhasRegioes(dados, cresc);
    expect(regs).toHaveLength(5);
    expect(regs.reduce((s, r) => s + r.total, 0)).toBe(2650);
    const se = regs.find((r) => r.slug === "sudeste")!;
    expect(se.total).toBe(1500);
    expect(se.estados).toBe(4);
    expect(se.municipios).toBe(3);
    expect(se.pct).toBeCloseTo((1500 / 2650) * 100);
    expect(se.crescimento).toBeCloseTo(20);
    expect(regs.find((r) => r.slug === "norte")!.crescimento).toBeNull();
  });
  it("estados com região, taxa e crescimento", () => {
    const es = linhasEstados(dados, null);
    expect(es).toHaveLength(6);
    const pr = es.find((e) => e.uf === "PR")!;
    expect(pr.regiao).toBe("Sul");
    expect(pr.porMil).toBeCloseTo(1250);
    expect(pr.crescimento).toBeNull();
  });
});

describe("cards das 5 Grandes Regiões (#/brasil)", () => {
  it("ordena por frota total decrescente e calcula % + barra", () => {
    const regs = linhasRegioes(dados, null);
    const totalBr = agregarLugar(dados, null).total;
    expect(totalBr).toBe(2650);

    const cards = cardsRegioesBrasil(regs);
    expect(cards).toHaveLength(5);
    expect(cards.map((c) => c.slug)).toEqual([
      "sudeste",
      "sul",
      "nordeste",
      "norte",
      "centro-oeste",
    ]);
    expect(cards.map((c) => c.total)).toEqual([1500, 650, 300, 200, 0]);

    const somaPct = cards.reduce((s, c) => s + (c.pct ?? 0), 0);
    expect(somaPct).toBeCloseTo(100);
    expect(cards.reduce((s, c) => s + c.total, 0)).toBe(totalBr);

    for (const c of cards) {
      expect(Number.isNaN(c.barraPct)).toBe(false);
      expect(c.barraPct).toBeGreaterThanOrEqual(0);
      expect(c.barraPct).toBeLessThanOrEqual(100);
      if (c.pct !== null) {
        expect(Number.isNaN(c.pct)).toBe(false);
        expect(c.pct).toBeGreaterThanOrEqual(0);
        expect(c.pct).toBeCloseTo((c.total / totalBr) * 100);
      }
    }

    expect(cards[0]!.barraPct).toBe(100);
    expect(cards[1]!.barraPct).toBeCloseTo((650 / 1500) * 100);
    expect(cards[2]!.barraPct).toBeCloseTo((300 / 1500) * 100);
    expect(cards[3]!.barraPct).toBeCloseTo((200 / 1500) * 100);
    expect(cards[4]!.barraPct).toBe(0);
  });

  it("larguraBarraRegiaoBrasil: líder=100, inválidos=0, sem negativos", () => {
    expect(larguraBarraRegiaoBrasil(0, 100)).toBe(0);
    expect(larguraBarraRegiaoBrasil(50, 0)).toBe(0);
    expect(larguraBarraRegiaoBrasil(NaN, 100)).toBe(0);
    expect(larguraBarraRegiaoBrasil(10, NaN)).toBe(0);
    expect(larguraBarraRegiaoBrasil(-10, 100)).toBe(0);
    expect(larguraBarraRegiaoBrasil(100, 100)).toBe(100);
    expect(larguraBarraRegiaoBrasil(50, 100)).toBe(50);
    expect(larguraBarraRegiaoBrasil(200, 100)).toBe(100);
  });

  it("html dos cards: links #/regiao, frota, % e barra CSS", () => {
    const cards = cardsRegioesBrasil(linhasRegioes(dados, null));
    const html = htmlCardsRegioesBrasil(cards);
    expect(html).toContain('aria-label="Grandes Regiões por frota"');
    expect(html).toContain("br-estados-ux");
    expect(html).toContain('href="#/regiao/sudeste"');
    expect(html).toContain('href="#/regiao/sul"');
    expect(html).toContain('href="#/regiao/nordeste"');
    expect(html).toContain('href="#/regiao/norte"');
    expect(html).toContain('href="#/regiao/centro-oeste"');
    expect(html).toContain("Sudeste");
    expect(html).toContain("1.500 veículos");
    expect(html).toContain("do Brasil");
    expect(html).toContain("por 1.000 hab.");
    expect(html).toContain('style="width:100.0%"');
    expect(html).toContain("br-card-regiao-barra");
    expect(html).toContain("br-card-regiao-mais");
    expect(html).toContain("Participação e motorização");
    expect(html.indexOf("sudeste")).toBeLessThan(html.indexOf("sul"));
    expect(html.indexOf("sul")).toBeLessThan(html.indexOf("nordeste"));
  });

  it("brasil.ts importa CSS UX isolado (não style.css/main.ts)", () => {
    const fonte = readFileSync(new URL("./brasil.ts", import.meta.url), "utf8");
    const css = readFileSync(
      new URL("./brasil-estados-ux-moderno.css", import.meta.url),
      "utf8",
    );
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(fonte).toContain('import "./brasil-estados-ux-moderno.css"');
    expect(fonte).toContain("htmlCardsRegioesBrasil");
    expect(main).not.toContain("brasil-estados-ux-moderno");
    expect(style).not.toContain("brasil-estados-ux-moderno");
    expect(css).toContain(".br-cards-regioes.br-estados-ux");
    expect(css).toContain(".br-card-regiao-mais");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("@media print");
  });

  it("faixa de descoberta: Mapa, Rankings, exclusivos separados, Comparar, Pesquisar", () => {
    expect(HASH_MAPA_BRASIL).toBe("#/");
    expect(HASH_RANKING_BRASIL).toBe("#/ranking");
    expect(HASH_BRASIL_EXCLUSIVOS_CARROS).toBe("#/exclusivos");
    expect(HASH_BRASIL_EXCLUSIVOS_MOTOS).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(HASH_BRASIL_EXCLUSIVOS_MOTOS).not.toBe(
      HASH_BRASIL_EXCLUSIVOS_CARROS,
    );

    const atalhos = atalhosDescobertaBrasil();
    expect(atalhos.map((a) => a.rotulo)).toEqual([
      "Mapa do Brasil",
      "Rankings",
      "Carros exclusivos",
      "Motos exclusivas",
      "Comparar",
      "Pesquisar",
    ]);
    expect(atalhos.map((a) => a.href)).toEqual([
      "#/",
      "#/ranking",
      "#/exclusivos",
      "#/exclusivos?cat=motos-exclusivas",
      "#/comparar",
      "#/pesquisa",
    ]);

    const html = htmlDescobertaBrasil();
    expect(html).toContain(`id="${ID_BR_DESCOBERTA}"`);
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_BRASIL}"`);
    expect(html).toContain('href="#/"');
    expect(html).toContain(">Mapa do Brasil</a>");
    expect(html).toContain('href="#/ranking"');
    expect(html).toContain(">Rankings</a>");
    expect(html).toContain('href="#/exclusivos"');
    expect(html).toContain(">Carros exclusivos</a>");
    expect(html).toContain('href="#/exclusivos?cat=motos-exclusivas"');
    expect(html).toContain(">Motos exclusivas</a>");
    expect(html).toContain('href="#/comparar"');
    expect(html).toContain(">Comparar</a>");
    expect(html).toContain('href="#/pesquisa"');
    expect(html).toContain(">Pesquisar</a>");
    // Carros e motos nunca compartilham o mesmo href.
    const iCarros = html.indexOf('href="#/exclusivos"');
    const iMotos = html.indexOf('href="#/exclusivos?cat=motos-exclusivas"');
    expect(iCarros).toBeGreaterThanOrEqual(0);
    expect(iMotos).toBeGreaterThan(iCarros);
    // Alias legado aponta para a mesma faixa.
    expect(htmlAtalhosPanoramaBrasil()).toBe(html);
  });

  it("orientação junta breadcrumb + descoberta com aria-label", () => {
    const tiposLocais = ordenarTipos([
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    ]);
    const total = htmlOrientacaoBrasil("TOTAL", tiposLocais);
    expect(total).toContain('class="br-orientacao"');
    expect(total).toContain(htmlBreadcrumbBrasil("TOTAL", tiposLocais));
    expect(total).toContain(htmlDescobertaBrasil());
    expect(total).toContain(`aria-label="${ARIA_BREADCRUMB_BRASIL}"`);
    expect(total).toContain(`aria-label="${ARIA_DESCOBERTA_BRASIL}"`);
    expect(total).toContain('aria-current="page"');
    expect(total).toContain(">Brasil</a>");

    const cat = htmlOrientacaoBrasil("AUTOMOVEL", tiposLocais);
    expect(cat).toContain(">Início</a>");
    expect(cat).toContain('href="#/brasil"');
    expect(cat).toContain(">Automóvel</a>");
    expect(cat).toContain('href="#/brasil?cat=automovel"');
    expect(cat.match(/aria-current="page"/g)?.length).toBe(1);

    const tema = htmlOrientacaoBrasil("TOTAL", tiposLocais, "ano-fabricacao");
    expect(tema).toContain(
      htmlBreadcrumbBrasil("TOTAL", tiposLocais, "ano-fabricacao"),
    );
    expect(tema).toContain(">Ano de fabricação</a>");
    expect(tema).toContain('href="#/brasil/ano-fabricacao"');
    expect(tema).toMatch(/href="#\/brasil"(?![^>]*aria-current)/);
    expect(tema.match(/aria-current="page"/g)?.length).toBe(1);
  });

  it("hero: Ver no mapa + Rankings + menu Mais ações", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlAcoesHeroBrasil([
      `<button type="button" class="copiar-link">Copiar link</button>`,
    ]);
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("Rankings");
    expect(html).toContain('href="#/ranking/estados"');
    expect(html).toContain("Mais ações");
    expect(html).toContain("data-br-mais-acoes-btn");
    expect(html).toContain("Pesquisar no Brasil");
    expect(html).toContain("Comparar regiões");
    expect(html).toContain("Ver destaques e recordes");
    expect(html).toContain("data-copiar-resumo");
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain("Copiar link");
    expect(html).not.toContain("br-descoberta");
    vi.unstubAllGlobals();
  });

  it("hero: subtítulo compacto com municípios e mês SENATRAN", () => {
    const html = htmlSubtituloBrasil("2026-10", 5571);
    expect(html).toContain("5.571 municípios");
    expect(html).toContain("outubro de 2026");
    expect(html).toContain("br-hero-meta");
  });

  it("painelBrasil: details com resumo e corpo", () => {
    const html = painelBrasil(
      "br-visao",
      "Visão geral",
      "resumo curto",
      "<p>corpo</p>",
    );
    expect(html).toContain('id="br-visao"');
    expect(html).toContain('class="br-painel mun-secao-alvo"');
    expect(html).toContain("Visão geral");
    expect(html).toContain("resumo curto");
    expect(html).toContain("<p>corpo</p>");
    expect(html).not.toContain(" open");
    expect(painelBrasil("x", "T", "", "c", true)).toContain(" open");
  });

  it("htmlMaisAcoesBrasil omite menu vazio", () => {
    expect(htmlMaisAcoesBrasil([])).toBe("");
    expect(htmlMaisAcoesBrasil(["", "  "])).toBe("");
    expect(htmlMaisAcoesBrasil(["<a href='#'>A</a>"])).toContain("Mais ações");
  });
});

describe("ordenação dos estados", () => {
  const es = linhasEstados(dados, cresc);
  const ufs = (o: Parameters<typeof ordenarEstados>[1]) =>
    ordenarEstados(es, o).map((e) => e.uf);
  it("por total, por 1.000 hab. e por população", () => {
    expect(ufs("total")).toEqual(["SP", "PR", "RJ", "BA", "AM", "SC"]);
    expect(ufs("porMil")[0]).toBe("SC");
    expect(ufs("populacao")).toEqual(["SP", "RJ", "AM", "BA", "PR", "SC"]);
  });
  it("por crescimento, com valores ausentes no fim", () => {
    expect(ufs("crescimento").slice(0, 2)).toEqual(["PR", "SP"]);
    expect(ufs("crescimento").slice(2).sort()).toEqual([
      "AM",
      "BA",
      "RJ",
      "SC",
    ]);
  });
  it("reconhece as ordens válidas", () => {
    expect(ehOrdemEstados("porMil")).toBe(true);
    expect(ehOrdemEstados("nome")).toBe(false);
  });
  it("a tabela marca a coluna ordenada e numera as linhas", () => {
    const html = tabelaEstadosBrasil(dados, cresc, "crescimento");
    expect(html).toContain('aria-sort="descending"');
    expect(html.indexOf("Paraná")).toBeLessThan(html.indexOf("São Paulo"));
    expect(html).toContain("1. <a");
    expect(html).toContain('href="#/estado/PR"');
  });
});

describe("filtrarEstadosBrasil / textoContagemEstadosBrasil", () => {
  const es = linhasEstados(dados, cresc);

  it("busca sem acento e maiúsculas", () => {
    const comAcento = filtrarEstadosBrasil(es, "São Paulo");
    const semAcento = filtrarEstadosBrasil(es, "sao paulo");
    expect(comAcento.map((l) => l.uf)).toEqual(semAcento.map((l) => l.uf));
    expect(semAcento).toHaveLength(1);
    expect(semAcento[0]!.uf).toBe("SP");
  });

  it("filtra por UF (maiúsculas ou minúsculas)", () => {
    expect(filtrarEstadosBrasil(es, "SC").map((l) => l.uf)).toEqual(["SC"]);
    expect(filtrarEstadosBrasil(es, "pr").map((l) => l.uf)).toEqual(["PR"]);
  });

  it("filtra por região", () => {
    expect(
      filtrarEstadosBrasil(es, "sul")
        .map((l) => l.uf)
        .sort(),
    ).toEqual(["PR", "SC"]);
    expect(
      filtrarEstadosBrasil(es, "SUDESTE")
        .map((l) => l.uf)
        .sort(),
    ).toEqual(["RJ", "SP"]);
  });

  it("aceita múltiplos termos (ex.: santa catarina sc)", () => {
    expect(filtrarEstadosBrasil(es, "santa catarina")).toHaveLength(1);
    expect(filtrarEstadosBrasil(es, "santa catarina sc")[0]!.uf).toBe("SC");
    expect(filtrarEstadosBrasil(es, "rio janeiro").map((l) => l.uf)).toEqual([
      "RJ",
    ]);
  });

  it("consulta vazia / sem match devolve cópia ou lista vazia", () => {
    const todas = filtrarEstadosBrasil(es, "  ");
    expect(todas).toEqual(es);
    expect(todas).not.toBe(es);
    expect(filtrarEstadosBrasil(es, "xyzzy-estado")).toEqual([]);
    expect(textoContagemEstadosBrasil(0, es.length, true)).toBe(
      "Nenhum estado corresponde a este filtro",
    );
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemEstadosBrasil(6, 6, false)).toBe("6 estados");
    expect(textoContagemEstadosBrasil(1, 1, false)).toBe("1 estado");
    expect(textoContagemEstadosBrasil(2, 6, true)).toBe(
      "Mostrando 2 de 6 estados",
    );
    expect(textoContagemEstadosBrasil(1, 1, true)).toBe(
      "Mostrando 1 de 1 estado",
    );
  });

  it("sincroniza filtro + ordenação + CSV", () => {
    const filtradas = ordenarEstados(filtrarEstadosBrasil(es, "sul"), "total");
    expect(filtradas.map((l) => l.uf)).toEqual(["PR", "SC"]);
    const csv = csvEstadosBrasil(filtradas);
    const linhas = csv
      .replace(/^\uFEFF/, "")
      .trimEnd()
      .split("\r\n");
    expect(linhas).toHaveLength(3);
    expect(linhas[1]!.startsWith("1;PR;")).toBe(true);
    expect(linhas[2]!.startsWith("2;SC;")).toBe(true);

    const porMil = ordenarEstados(filtrarEstadosBrasil(es, "sul"), "porMil");
    expect(porMil[0]!.uf).toBe("SC");
    expect(csvEstadosBrasil(porMil).includes("1;SC;")).toBe(true);
  });

  it("tabela filtrada oculta rodapé e estado vazio tem Limpar filtro", () => {
    const sul = tabelaEstadosBrasil(dados, cresc, "total", "sul");
    expect(sul).toContain("Paraná");
    expect(sul).toContain("Santa Catarina");
    expect(sul).not.toContain("<tfoot>");
    expect(sul).toContain('aria-sort="descending"');

    const vazio = tabelaEstadosBrasil(dados, cresc, "total", "xyzzy");
    expect(vazio).toContain("Nenhum estado corresponde a este filtro");
    expect(vazio).toContain("data-br-estados-limpar");
    expect(vazio).toContain("Limpar filtro");
    expect(vazio).not.toContain("<table");
  });

  it("não muta a lista original", () => {
    const orig = es.map((l) => l.uf);
    filtrarEstadosBrasil(es, "SC");
    expect(es.map((l) => l.uf)).toEqual(orig);
  });

  it("slugBuscaBrasil: seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaBrasil("")).toBe("");
    expect(slugBuscaBrasil("   ")).toBe("");
    expect(slugBuscaBrasil("sul")).toBe("sul");
    expect(slugBuscaBrasil("São Paulo")).toBe("sao-paulo");
    expect(slugBuscaBrasil("Santa Catarina!")).toBe("santa-catarina");
    const longo = "a".repeat(80);
    expect(slugBuscaBrasil(longo).length).toBeLessThanOrEqual(40);
  });

  it("0 estados no filtro: desabilita Baixar CSV e reabilita ao limpar", () => {
    expect(filtrarEstadosBrasil(es, "xyzzy-estado")).toEqual([]);
    const pagina = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('"[data-br-estados-csv]"');
    expect(pagina).toContain("csv.disabled = filtradas.length === 0");
    expect(pagina).toContain("nomeArquivoCsvEstadosBrasil(estado.consulta)");
    expect(pagina).not.toContain(
      "csv.hidden = filtrando && filtradas.length === 0",
    );
  });
});

describe("temas de #/brasil/<tema>", () => {
  it("mapeia os 5 slugs para o tema e a seção", () => {
    expect(temaRotaBrasil("#/brasil/combustivel")).toBe("combustivel");
    expect(temaRotaBrasil("#/brasil/cores")).toBe("cores");
    expect(temaRotaBrasil("#/brasil/ano-fabricacao")).toBe("ano-fabricacao");
    expect(temaRotaBrasil("#/brasil/tipos-de-veiculos")).toBe(
      "tipos-de-veiculos",
    );
    expect(temaRotaBrasil("#/brasil/historico")).toBe("historico");
    expect(idSecaoTemaBrasil("combustivel")).toBe("br-cor-combustivel");
    expect(idSecaoTemaBrasil("cores")).toBe("br-cores");
    expect(idSecaoTemaBrasil("ano-fabricacao")).toBe("br-ano-potencia");
    expect(idSecaoTemaBrasil("tipos-de-veiculos")).toBe("br-tipos");
    expect(idSecaoTemaBrasil("historico")).toBe("br-evolucao");
  });

  it("é case-insensitive e ignora barra final", () => {
    expect(temaRotaBrasil("#/Brasil/Combustivel")).toBe("combustivel");
    expect(temaRotaBrasil("#/BRASIL/CORES/")).toBe("cores");
    expect(temaRotaBrasil("#/brasil/Ano-Fabricacao/")).toBe("ano-fabricacao");
    expect(temaRotaBrasil("#/brasil/TIPOS-DE-VEICULOS")).toBe(
      "tipos-de-veiculos",
    );
    expect(temaRotaBrasil("#/BRASIL/HISTORICO/")).toBe("historico");
  });

  it("preserva query params e devolve null sem tema", () => {
    expect(temaRotaBrasil("#/brasil/combustivel?q=flex")).toBe("combustivel");
    expect(temaRotaBrasil("#/brasil/cores?com_modelo=1&ord=porMil")).toBe(
      "cores",
    );
    expect(temaRotaBrasil("#/brasil/ano-fabricacao?q=2010")).toBe(
      "ano-fabricacao",
    );
    expect(temaRotaBrasil("#/brasil/tipos-de-veiculos?q=moto")).toBe(
      "tipos-de-veiculos",
    );
    expect(temaRotaBrasil("#/brasil/historico?q=frota")).toBe("historico");
    expect(temaRotaBrasil("#/brasil")).toBeNull();
    expect(temaRotaBrasil("#/brasil/")).toBeNull();
    expect(temaRotaBrasil("#/brasil?q=sul")).toBeNull();
    expect(temaRotaBrasil("#/brasil/inexistente")).toBeNull();
    expect(temaRotaBrasil("#/estado/SP")).toBeNull();
    expect(temaRotaBrasil("#/destaques")).toBeNull();
  });

  it("hashBrasil preserva o tema ao sincronizar ?q=", () => {
    expect(hashBrasil("flex", "#/brasil/combustivel")).toBe(
      "#/brasil/combustivel?q=flex",
    );
    expect(hashBrasil("", "#/brasil/cores?q=branco")).toBe("#/brasil/cores");
    expect(hashBrasil("sul", "#/brasil/tipos-de-veiculos?com_modelo=1")).toBe(
      "#/brasil/tipos-de-veiculos?com_modelo=1&q=sul",
    );
    expect(hashBrasil("frota", "#/brasil/historico")).toBe(
      "#/brasil/historico?q=frota",
    );
    expect(ehRotaBrasil("#/brasil/combustivel?q=flex")).toBe(true);
    expect(ehRotaBrasil("#/brasil/historico")).toBe(true);
  });

  it("pagina-brasil rola para a seção do tema após montar o DOM", () => {
    const pagina = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("temaRotaBrasil");
    expect(pagina).toContain("idSecaoTemaBrasil");
    expect(pagina).toContain("rolarParaTemaBrasilSeHouver");
    expect(pagina).toContain("ENTRADA_TEMA_SCROLL_INSTANTANEO");
    expect(pagina).toMatch(
      /rolarParaSecaoTerritorio\(\s*container,\s*secaoId,\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    // /cores → #br-cores; fallback para a seção pai se o sub-bloco ainda não existir.
    expect(pagina).toContain('id: "br-cores"');
    expect(pagina).toMatch(
      /rolarParaSecaoTerritorio\(\s*container,\s*"br-cor-combustivel",\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    // /historico → #br-evolucao; re-rola após preencherHistorico.
    expect(pagina).toContain('temaAtivoScroll === "historico"');
  });
});

describe("busca textual na URL (#/brasil ?q=)", () => {
  it("lê ?q= isolado, com trim e combinado com outros params", () => {
    expect(lerBuscaBrasil("#/brasil")).toBe("");
    expect(lerBuscaBrasil("#/brasil?q=nordeste")).toBe("nordeste");
    expect(lerBuscaBrasil("#/brasil?q=%20sul%20")).toBe("sul");
    expect(lerBuscaBrasil("#/brasil?com_modelo=1&q=nordeste")).toBe("nordeste");
    expect(lerBuscaBrasil("#/brasil?q=nordeste&com_modelo=1")).toBe("nordeste");
    expect(lerBuscaBrasil("#/destaques?q=nordeste")).toBe("");
    expect(lerBuscaBrasil("#/estado/SP?q=campinas")).toBe("");
    expect(lerBuscaBrasil("#/brasil?q=")).toBe("");
    expect(lerBuscaBrasil("#/brasil?q=+++")).toBe("");
    expect(ehRotaBrasil("#/brasil?q=sul")).toBe(true);
  });

  it("hash omite ?q= vazio e preserva demais params", () => {
    expect(hashBrasil("")).toBe("#/brasil");
    expect(hashBrasil("   ")).toBe("#/brasil");
    expect(hashBrasil("nordeste")).toBe("#/brasil?q=nordeste");
    expect(hashBrasil("rio grande")).toBe("#/brasil?q=rio%20grande");
    expect(hashBrasil("nordeste", "#/brasil?com_modelo=1")).toBe(
      "#/brasil?com_modelo=1&q=nordeste",
    );
    expect(hashBrasil("", "#/brasil?com_modelo=1&q=nordeste")).toBe(
      "#/brasil?com_modelo=1",
    );
    expect(hashBrasil("sul", "#/destaques?com_modelo=1")).toBe(
      "#/brasil?q=sul",
    );
  });

  it("ida e volta: lerBusca + hash com ?q=", () => {
    for (const q of ["", "nordeste", "rio grande"] as const) {
      const hash = hashBrasil(q);
      expect(lerBuscaBrasil(hash)).toBe(q.trim());
      expect(lerRota(hash)).toEqual({ pagina: "brasil" });
    }
    const comModelo = hashBrasil("sul", "#/brasil?com_modelo=1");
    expect(lerBuscaBrasil(comModelo)).toBe("sul");
    expect(comModelo).toContain("com_modelo=1");
  });

  it("carregamento inicial: ?q= filtra a tabela de estados", () => {
    const es = linhasEstados(dados, cresc);
    const q = lerBuscaBrasil("#/brasil?q=nordeste");
    expect(q).toBe("nordeste");
    const filtradas = filtrarEstadosBrasil(es, q);
    expect(filtradas.map((l) => l.uf).sort()).toEqual(["BA"]);
    expect(filtrarEstadosBrasil(es, lerBuscaBrasil("#/brasil"))).toHaveLength(
      es.length,
    );
    const html = tabelaEstadosBrasil(dados, cresc, "total", q);
    expect(html).toContain("Bahia");
    expect(html).not.toContain("<tfoot>");
    expect(html).toContain('aria-sort="descending"');
  });

  it("sincronizarUrlBrasil usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlBrasil("nordeste", {
      hashAtual: "#/brasil",
      replaceState,
    });
    expect(hash).toBe("#/brasil?q=nordeste");
    expect(calls).toEqual(["#/brasil?q=nordeste"]);

    calls.length = 0;
    sincronizarUrlBrasil("nordeste", {
      hashAtual: "#/brasil?q=nordeste",
      replaceState,
    });
    expect(calls).toEqual([]);

    sincronizarUrlBrasil("", {
      hashAtual: "#/brasil?com_modelo=1&q=nordeste",
      replaceState,
    });
    expect(calls).toEqual(["#/brasil?com_modelo=1"]);
  });
});

describe("ordenação na URL (#/brasil ?ord=)", () => {
  it("lê ?ord= válido, inválido e combinado com ?q=", () => {
    expect(lerOrdBrasil("#/brasil")).toBe("total");
    expect(lerOrdBrasil("#/brasil?ord=porMil")).toBe("porMil");
    expect(lerOrdBrasil("#/brasil?ord=porMil-desc")).toBe("porMil");
    expect(lerOrdBrasil("#/brasil?ord=porMil-asc")).toBe("porMil");
    expect(lerOrdBrasil("#/brasil?ord=populacao")).toBe("populacao");
    expect(lerOrdBrasil("#/brasil?ord=crescimento")).toBe("crescimento");
    expect(lerOrdBrasil("#/brasil?ord=xyz")).toBe("total");
    expect(lerOrdBrasil("#/brasil?ord=")).toBe("total");
    expect(lerOrdBrasil("#/brasil?q=sul&ord=porMil")).toBe("porMil");
    expect(lerOrdBrasil("#/brasil?ord=porMil&q=sul")).toBe("porMil");
    expect(lerOrdBrasil("#/estado/SP?ord=porMil")).toBe("total");
    expect(ehRotaBrasil("#/brasil?ord=porMil")).toBe(true);
  });

  it("hash omite ?ord= no padrão e preserva ?q=", () => {
    expect(hashBrasil("", "#/brasil", "total")).toBe("#/brasil");
    expect(hashBrasil("", "#/brasil", "porMil")).toBe("#/brasil?ord=porMil");
    expect(hashBrasil("sul", "#/brasil", "porMil")).toBe(
      "#/brasil?q=sul&ord=porMil",
    );
    expect(hashBrasil("sul", "#/brasil?ord=porMil")).toBe(
      "#/brasil?ord=porMil&q=sul",
    );
    expect(hashBrasil("sul", "#/brasil?ord=porMil&q=sul", "total")).toBe(
      "#/brasil?q=sul",
    );
    expect(hashBrasil("nordeste", "#/brasil?com_modelo=1", "populacao")).toBe(
      "#/brasil?com_modelo=1&q=nordeste&ord=populacao",
    );
  });

  it("ida e volta: lerOrd + hash com ?ord= e ?q=", () => {
    for (const ord of [
      "total",
      "porMil",
      "populacao",
      "crescimento",
    ] as const) {
      const hash = hashBrasil("", "#/brasil", ord);
      expect(lerOrdBrasil(hash)).toBe(ord);
      expect(lerRota(hash)).toEqual({ pagina: "brasil" });
    }
    const ambos = hashBrasil("sul", "#/brasil", "porMil");
    expect(lerBuscaBrasil(ambos)).toBe("sul");
    expect(lerOrdBrasil(ambos)).toBe("porMil");
  });

  it("carregamento inicial: ?ord= aplica aria-sort na tabela de estados", () => {
    const htmlPadrao = tabelaEstadosBrasil(dados, cresc, "total");
    expect(htmlPadrao).toContain('data-ordem="total"');
    expect(htmlPadrao).toMatch(
      /aria-sort="descending"[^>]*>[\s\S]*?data-ordem="total"|data-ordem="total"[\s\S]*?aria-sort="descending"/,
    );

    const ord = lerOrdBrasil("#/brasil?ord=porMil");
    expect(ord).toBe("porMil");
    const html = tabelaEstadosBrasil(dados, cresc, ord);
    expect(html).toContain('data-ordem="porMil"');
    expect(html).toContain('class="br-ordenar ativo"');
    // Coluna ativa = porMil com aria-sort descending.
    expect(html).toMatch(
      /<th[^>]*aria-sort="descending"[^>]*>[\s\S]*?data-ordem="porMil"|data-ordem="porMil"[\s\S]*?aria-sort="descending"/,
    );
    expect(html).toContain('data-ordem="total"');
    // total não é a coluna ativa.
    expect(html).not.toMatch(
      /class="br-ordenar ativo"[^>]*data-ordem="total"|data-ordem="total"[^>]*class="br-ordenar ativo"/,
    );

    const htmlInvalido = tabelaEstadosBrasil(
      dados,
      cresc,
      lerOrdBrasil("#/brasil?ord=xyz"),
    );
    expect(htmlInvalido).toContain('data-ordem="total"');
  });

  it("sincronizarUrlBrasil atualiza ?ord= e preserva ?q=", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlBrasil("sul", {
      hashAtual: "#/brasil?q=sul",
      replaceState,
      ord: "porMil",
    });
    expect(hash).toBe("#/brasil?q=sul&ord=porMil");
    expect(calls).toEqual(["#/brasil?q=sul&ord=porMil"]);

    calls.length = 0;
    sincronizarUrlBrasil("sul", {
      hashAtual: "#/brasil?q=sul&ord=porMil",
      replaceState,
      ord: "porMil",
    });
    expect(calls).toEqual([]);

    sincronizarUrlBrasil("sul", {
      hashAtual: "#/brasil?q=sul&ord=porMil",
      replaceState,
      ord: "total",
    });
    expect(calls).toEqual(["#/brasil?q=sul"]);

    calls.length = 0;
    // Sem deps.ord: editar ?q= preserva ?ord=.
    sincronizarUrlBrasil("nordeste", {
      hashAtual: "#/brasil?ord=porMil&q=sul",
      replaceState,
    });
    expect(calls).toEqual(["#/brasil?ord=porMil&q=nordeste"]);
  });

  it("página lê ?ord= no carregamento e sincroniza ao ordenar", () => {
    const pagina = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("lerOrdBrasil");
    expect(pagina).toContain("ord: estado.ordem");
    expect(pagina).toContain(
      "sincronizarUrlBrasil(estado.consulta, { ord: estado.ordem })",
    );
  });
});

describe("linkCompararTopRegioesBrasil", () => {
  it("null com menos de 2 slugs", () => {
    expect(linkCompararTopRegioesBrasil([])).toBeNull();
    expect(linkCompararTopRegioesBrasil([{ slug: "sudeste" }])).toBeNull();
    expect(
      linkCompararTopRegioesBrasil([{ slug: "" }, { slug: "sudeste" }]),
    ).toBeNull();
  });
  it("2 regiões: n = 2", () => {
    expect(
      linkCompararTopRegioesBrasil([{ slug: "sudeste" }, { slug: "sul" }]),
    ).toEqual({
      href: "#/comparar/regioes?itens=sudeste,sul",
      n: 2,
    });
  });
  it("3+: n = 3 com os primeiros slugs", () => {
    expect(
      linkCompararTopRegioesBrasil([
        { slug: "sudeste" },
        { slug: "sul" },
        { slug: "nordeste" },
        { slug: "norte" },
      ]),
    ).toEqual({
      href: "#/comparar/regioes?itens=sudeste,sul,nordeste",
      n: 3,
    });
  });
});

describe("linkCompararTopEstadosBrasil", () => {
  const es = linhasEstados(dados, cresc);
  it("null com menos de 2 estados", () => {
    expect(linkCompararTopEstadosBrasil([])).toBeNull();
    expect(linkCompararTopEstadosBrasil([{ uf: "SP" }])).toBeNull();
  });
  it("2 estados: n = 2", () => {
    expect(linkCompararTopEstadosBrasil([{ uf: "SP" }, { uf: "PR" }])).toEqual({
      href: "#/comparar/estados?itens=SP,PR",
      n: 2,
    });
  });
  it("3+: n = 3 e acompanha ordenarEstados", () => {
    const total = linkCompararTopEstadosBrasil(ordenarEstados(es, "total"));
    expect(total).toEqual({
      href: "#/comparar/estados?itens=SP,PR,RJ",
      n: 3,
    });

    const porMil = linkCompararTopEstadosBrasil(ordenarEstados(es, "porMil"));
    expect(porMil?.n).toBe(3);
    expect(porMil!.href).toMatch(/^#\/comparar\/estados\?itens=/);
    expect(porMil!.href.split("=")[1]!.split(",")[0]).toBe("SC");

    const crescimento = linkCompararTopEstadosBrasil(
      ordenarEstados(es, "crescimento"),
    );
    expect(crescimento).toEqual({
      href: "#/comparar/estados?itens=PR,SP,BA",
      n: 3,
    });

    expect(total!.href).not.toBe(porMil!.href);
    expect(total!.href).not.toBe(crescimento!.href);
  });
});

describe("atalhoCompararTopEstadosBrasil", () => {
  const es = linhasEstados(dados, cresc);

  it("null / oculto com 0 ou 1 linha", () => {
    expect(atalhoCompararTopEstadosBrasil([])).toBeNull();
    expect(atalhoCompararTopEstadosBrasil([{ uf: "SP" }])).toBeNull();
  });

  it("2 estados: rótulo Comparar top 2 estados", () => {
    expect(
      atalhoCompararTopEstadosBrasil([{ uf: "SP" }, { uf: "PR" }]),
    ).toEqual({
      href: "#/comparar/estados?itens=SP,PR",
      rotulo: "Comparar top 2 estados",
    });
    expect(rotuloCompararTopEstadosBrasil(2)).toBe("Comparar top 2 estados");
  });

  it("3+: rótulo Comparar top 3 estados e só os 3 primeiros", () => {
    expect(atalhoCompararTopEstadosBrasil(ordenarEstados(es, "total"))).toEqual(
      {
        href: "#/comparar/estados?itens=SP,PR,RJ",
        rotulo: "Comparar top 3 estados",
      },
    );
    expect(rotuloCompararTopEstadosBrasil(5)).toBe("Comparar top 3 estados");
  });

  it("atualiza conforme filtro e ordenação ativos", () => {
    const sul = filtrarEstadosBrasil(es, "sul");
    const porTotal = ordenarEstados(sul, "total");
    expect(atalhoCompararTopEstadosBrasil(porTotal)).toEqual({
      href: "#/comparar/estados?itens=PR,SC",
      rotulo: "Comparar top 2 estados",
    });

    const porMil = ordenarEstados(sul, "porMil");
    expect(atalhoCompararTopEstadosBrasil(porMil)).toEqual({
      href: "#/comparar/estados?itens=SC,PR",
      rotulo: "Comparar top 2 estados",
    });

    const top3 = ordenarEstados(es, "total");
    expect(atalhoCompararTopEstadosBrasil(top3)).toEqual({
      href: "#/comparar/estados?itens=SP,PR,RJ",
      rotulo: "Comparar top 3 estados",
    });

    expect(
      atalhoCompararTopEstadosBrasil(filtrarEstadosBrasil(es, "xyzzy")),
    ).toBeNull();
  });

  it("com ?com_modelo=1 na URL de #/brasil: atalho usa a ordem recebida e hashBrasil preserva o param", () => {
    // A tabela de estados não muda com com_modelo=1; o atalho só reflete
    // a lista filtrada/ordenada e a URL de #/brasil mantém o param.
    const uma = filtrarEstadosBrasil(es, "santa catarina");
    expect(
      atalhoCompararTopEstadosBrasil(ordenarEstados(uma, "total")),
    ).toBeNull();

    const sul = ordenarEstados(filtrarEstadosBrasil(es, "sul"), "total");
    expect(atalhoCompararTopEstadosBrasil(sul)).toEqual({
      href: "#/comparar/estados?itens=PR,SC",
      rotulo: "Comparar top 2 estados",
    });

    expect(hashBrasil("sul", "#/brasil?com_modelo=1")).toBe(
      "#/brasil?com_modelo=1&q=sul",
    );
    expect(hashBrasil("", "#/brasil?com_modelo=1&q=sul")).toBe(
      "#/brasil?com_modelo=1",
    );
  });
});

describe("sortearEstadoBrasil / botaoEstadoAleatorioBrasil", () => {
  const es = linhasEstados(dados, cresc);

  it("null / botão oculto com 0 estados", () => {
    expect(sortearEstadoBrasil([])).toBeNull();
    expect(botaoEstadoAleatorioBrasil([])).toBe("");
    expect(temEstadosParaAleatoriaBrasil(0)).toBe(false);
    expect(temEstadosParaAleatoriaBrasil(1)).toBe(true);
    expect(temEstadosParaAleatoriaBrasil(Number.NaN)).toBe(false);
  });

  it("1 estado: botão visível e rota #/estado/<UF>", () => {
    const uma = ["sp"];
    expect(sortearEstadoBrasil(uma, () => 0)).toBe(hashEstado("SP"));
    expect(sortearEstadoBrasil(uma, () => 0)).toBe("#/estado/SP");
    const html = botaoEstadoAleatorioBrasil(uma);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-br-est-aleatorio");
    expect(html).toContain("Estado aleatório");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Estado aleatório deste recorte"');
    expect(html).toContain('title="Abrir um estado aleatório deste recorte"');
  });

  it("≥2 estados: sorteia só UFs do recorte e usa hashEstado", () => {
    const ufs = es.map((l) => l.uf);
    for (let n = 0; n < 40; n++) {
      const hash = sortearEstadoBrasil(ufs)!;
      expect(hash.startsWith("#/estado/")).toBe(true);
      const uf = hash.slice("#/estado/".length);
      expect(ufs).toContain(uf);
      expect(hash).toBe(hashEstado(uf));
      expect(lerRota(hash)).toEqual({ pagina: "estado", uf });
    }
    expect(sortearEstadoBrasil(ufs, () => 0)).toBe(hashEstado(ufs[0]!));
    expect(sortearEstadoBrasil(ufs, () => 0.9999)).toBe(
      hashEstado(ufs[ufs.length - 1]!),
    );
    expect(sortearEstadoBrasil(ufs, () => 1)).toBe(
      hashEstado(ufs[ufs.length - 1]!),
    );
    expect(sortearEstadoBrasil(ufs, () => -0.5)).toBe(hashEstado(ufs[0]!));
  });

  it("deduplica UFs e ignora vazias; aceita { uf }", () => {
    expect(ufsDistintasEstadosBrasil([" sp ", "SP", "", "rj"])).toEqual([
      "SP",
      "RJ",
    ]);
    expect(
      ufsDistintasEstadosBrasil([{ uf: " sp " }, { uf: "SP" }, { uf: "mg" }]),
    ).toEqual(["SP", "MG"]);
    expect(sortearEstadoBrasil(["SP", "sp", ""], () => 0)).toBe(
      hashEstado("SP"),
    );
  });

  it("visibilidade acompanha o filtro (0, 1 e ≥2 resultados)", () => {
    expect(botaoEstadoAleatorioBrasil(filtrarEstadosBrasil(es, "xyzzy"))).toBe(
      "",
    );
    const uma = filtrarEstadosBrasil(es, "santa catarina");
    expect(uma).toHaveLength(1);
    expect(botaoEstadoAleatorioBrasil(uma)).toContain("data-br-est-aleatorio");
    const sul = filtrarEstadosBrasil(es, "sul");
    expect(sul.length).toBeGreaterThanOrEqual(2);
    expect(botaoEstadoAleatorioBrasil(sul)).toContain("data-br-est-aleatorio");
    expect(temEstadosParaAleatoriaBrasil(0)).toBe(false);
    expect(temEstadosParaAleatoriaBrasil(1)).toBe(true);
    expect(temEstadosParaAleatoriaBrasil(2)).toBe(true);
  });
});

describe("sortearDueloEstadosBrasil / botaoSortearDueloEstadosBrasil", () => {
  const es = linhasEstados(dados, cresc);

  it("null / botão oculto com 0 ou 1 estado", () => {
    expect(sortearDueloEstadosBrasil([])).toBeNull();
    expect(sortearDueloEstadosBrasil(["SP"])).toBeNull();
    expect(botaoSortearDueloEstadosBrasil([])).toBe("");
    expect(botaoSortearDueloEstadosBrasil(["SP"])).toBe("");
    expect(temEstadosParaDueloBrasil(0)).toBe(false);
    expect(temEstadosParaDueloBrasil(1)).toBe(false);
    expect(temEstadosParaDueloBrasil(2)).toBe(true);
    // Duplicatas não contam como 2 elegíveis.
    expect(sortearDueloEstadosBrasil(["SP", "sp"])).toBeNull();
    expect(botaoSortearDueloEstadosBrasil(["SP", "sp"])).toBe("");
  });

  it("2 UFs sempre distintas e rota válida de #/comparar/estados", () => {
    const ufs = ["SP", "RJ", "MG"];
    const hash = sortearDueloEstadosBrasil(ufs, () => 0);
    expect(hash).toBe(hashCompararEstados(["SP", "RJ"]));
    expect(hash).toMatch(/^#\/comparar\/estados\?itens=[A-Z]{2},[A-Z]{2}$/);
    expect(lerRota(hash!)).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "estados",
      itens: ["SP", "RJ"],
    });

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloEstadosBrasil(ufs)!;
      expect(h.startsWith("#/comparar/estados?itens=")).toBe(true);
      const par = h.split("itens=")[1]!.split(",");
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
      expect(ufs).toContain(par[0]!);
      expect(ufs).toContain(par[1]!);
      expect(h).toBe(hashCompararEstados(par));
    }

    expect(sortearDueloEstadosBrasil(ufs, () => 0.9999)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosBrasil(ufs, () => 1)).toBe(
      hashCompararEstados(["MG", "RJ"]),
    );
    expect(sortearDueloEstadosBrasil(ufs, () => -0.5)).toBe(
      hashCompararEstados(["SP", "RJ"]),
    );
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloEstadosBrasil(ufs, () => seq[k++] ?? 0)).toBe(
      hashCompararEstados(["MG", "SP"]),
    );
  });

  it("respeita o filtro ativo (ex.: Sul)", () => {
    const sul = filtrarEstadosBrasil(es, "sul").map((l) => l.uf);
    const set = new Set(sul);
    for (let n = 0; n < 30; n++) {
      const h = sortearDueloEstadosBrasil(sul)!;
      const par = h.split("itens=")[1]!.split(",");
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
      expect(set.has(par[0]!)).toBe(true);
      expect(set.has(par[1]!)).toBe(true);
      expect(set.has("SP")).toBe(false);
    }
  });

  it("visibilidade acompanha o filtro (0, 1 e ≥2 resultados)", () => {
    expect(
      botaoSortearDueloEstadosBrasil(filtrarEstadosBrasil(es, "xyzzy")),
    ).toBe("");
    const uma = filtrarEstadosBrasil(es, "santa catarina");
    expect(uma).toHaveLength(1);
    expect(botaoSortearDueloEstadosBrasil(uma)).toBe("");
    const sul = filtrarEstadosBrasil(es, "sul");
    expect(sul.length).toBeGreaterThanOrEqual(2);
    expect(botaoSortearDueloEstadosBrasil(sul)).toContain("data-br-est-duelo");
    expect(temEstadosParaDueloBrasil(0)).toBe(false);
    expect(temEstadosParaDueloBrasil(1)).toBe(false);
    expect(temEstadosParaDueloBrasil(2)).toBe(true);
  });

  it("botão HTML com classe, data-br-est-duelo e data-sortear-duelo", () => {
    const html = botaoSortearDueloEstadosBrasil(["SP", "RJ"]);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-br-est-duelo");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Sortear duelo entre dois estados"');
    expect(html).toContain(
      'title="Sortear dois estados distintos deste recorte para comparar"',
    );
  });

  it("página liga clique, atualiza hidden no filtro e usa lista filtrada", () => {
    const pagina = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoEstadoAleatorioBrasil");
    expect(pagina).toContain("botaoSortearDueloEstadosBrasil");
    expect(pagina).toContain("sortearEstadoBrasil");
    expect(pagina).toContain("sortearDueloEstadosBrasil");
    expect(pagina).toContain('"[data-br-est-aleatorio]"');
    expect(pagina).toContain('"[data-br-est-duelo]"');
    expect(pagina).toContain(
      "sortearEstadoBrasil(linhasEstadosVisiveis(dados, estado))",
    );
    expect(pagina).toContain("sortearDueloEstadosBrasil(");
    expect(pagina).toContain("linhasEstadosVisiveis(dados, estado)");
    expect(pagina).toContain("window.location.hash = hash");
    expect(pagina).toContain(
      "btnAleatorio.hidden = !temEstadosParaAleatoriaBrasil(qtdUfs)",
    );
    expect(pagina).toContain(
      "btnDuelo.hidden = !temEstadosParaDueloBrasil(qtdUfs)",
    );

    const idxSecao = pagina.indexOf("function secaoTabelasLugaresBrasil");
    const idxAleatorio = pagina.indexOf(
      "botaoEstadoAleatorioBrasil(estadosIniciais)",
      idxSecao,
    );
    const idxDuelo = pagina.indexOf(
      "botaoSortearDueloEstadosBrasil(estadosIniciais)",
      idxSecao,
    );
    expect(idxSecao).toBeGreaterThan(-1);
    expect(idxAleatorio).toBeGreaterThan(idxSecao);
    expect(idxDuelo).toBeGreaterThan(idxAleatorio);

    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".br-estados-controles .copiar-link");
    // .copiar-link já some em @media print (mesmo padrão dos PRs #343/#345).
    expect(css).toMatch(/@media print[\s\S]*\.copiar-link/);
  });

  it("markup dos controles inclui os botões com ≥2 UFs; oculta com 0", () => {
    const controles =
      botaoEstadoAleatorioBrasil(es) + botaoSortearDueloEstadosBrasil(es);
    expect(controles).toContain("data-br-est-aleatorio");
    expect(controles).toContain("data-br-est-duelo");
    expect(controles).toContain("Estado aleatório");
    expect(controles).toContain("Sortear duelo");

    const vazios =
      botaoEstadoAleatorioBrasil([]) + botaoSortearDueloEstadosBrasil([]);
    expect(vazios).toBe("");
    expect(vazios).not.toContain("data-br-est-aleatorio");
    expect(vazios).not.toContain("data-br-est-duelo");
  });
});

describe("sortearRegiaoBrasil / botaoRegiaoAleatoriaBrasil", () => {
  const rs = linhasRegioes(dados, cresc);

  it("null / botão oculto com 0 regiões", () => {
    expect(sortearRegiaoBrasil([])).toBeNull();
    expect(botaoRegiaoAleatoriaBrasil([])).toBe("");
    expect(temRegioesParaAleatoriaBrasil(0)).toBe(false);
    expect(temRegioesParaAleatoriaBrasil(1)).toBe(true);
    expect(temRegioesParaAleatoriaBrasil(Number.NaN)).toBe(false);
  });

  it("1 região: botão visível e rota #/regiao/<slug>", () => {
    const uma = ["SUL"];
    expect(sortearRegiaoBrasil(uma, () => 0)).toBe(hashRegiao("sul"));
    expect(sortearRegiaoBrasil(uma, () => 0)).toBe("#/regiao/sul");
    const html = botaoRegiaoAleatoriaBrasil(uma);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-br-reg-aleatorio");
    expect(html).toContain("Região aleatória");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Região aleatória desta lista"');
    expect(html).toContain('title="Abrir uma região aleatória desta lista"');
  });

  it("≥2 regiões: sorteia só slugs da lista e usa hashRegiao", () => {
    const slugs = rs.map((l) => l.slug);
    for (let n = 0; n < 40; n++) {
      const hash = sortearRegiaoBrasil(slugs)!;
      expect(hash.startsWith("#/regiao/")).toBe(true);
      const slug = hash.slice("#/regiao/".length);
      expect(slugs).toContain(slug);
      expect(hash).toBe(hashRegiao(slug));
      expect(lerRota(hash)).toEqual({ pagina: "regiao", slug });
    }
    expect(sortearRegiaoBrasil(slugs, () => 0)).toBe(hashRegiao(slugs[0]!));
    expect(sortearRegiaoBrasil(slugs, () => 0.9999)).toBe(
      hashRegiao(slugs[slugs.length - 1]!),
    );
    expect(sortearRegiaoBrasil(slugs, () => 1)).toBe(
      hashRegiao(slugs[slugs.length - 1]!),
    );
    expect(sortearRegiaoBrasil(slugs, () => -0.5)).toBe(hashRegiao(slugs[0]!));
  });

  it("deduplica slugs e ignora vazios; aceita { slug }", () => {
    expect(
      slugsDistintosRegioesBrasil([" sul ", "SUL", "", "nordeste"]),
    ).toEqual(["sul", "nordeste"]);
    expect(
      slugsDistintosRegioesBrasil([
        { slug: " sul " },
        { slug: "SUL" },
        { slug: "norte" },
      ]),
    ).toEqual(["sul", "norte"]);
    expect(sortearRegiaoBrasil(["SUL", "sul", ""], () => 0)).toBe(
      hashRegiao("sul"),
    );
  });

  it("visibilidade com 0, 1 e ≥2 regiões", () => {
    expect(botaoRegiaoAleatoriaBrasil([])).toBe("");
    expect(botaoRegiaoAleatoriaBrasil(["sudeste"])).toContain(
      "data-br-reg-aleatorio",
    );
    expect(botaoRegiaoAleatoriaBrasil(rs)).toContain("data-br-reg-aleatorio");
    expect(temRegioesParaAleatoriaBrasil(0)).toBe(false);
    expect(temRegioesParaAleatoriaBrasil(1)).toBe(true);
    expect(temRegioesParaAleatoriaBrasil(2)).toBe(true);
  });
});

describe("sortearDueloRegioesBrasil / botaoSortearDueloRegioesBrasil", () => {
  const rs = linhasRegioes(dados, cresc);

  it("null / botão oculto com 0 ou 1 região", () => {
    expect(sortearDueloRegioesBrasil([])).toBeNull();
    expect(sortearDueloRegioesBrasil(["sul"])).toBeNull();
    expect(botaoSortearDueloRegioesBrasil([])).toBe("");
    expect(botaoSortearDueloRegioesBrasil(["sul"])).toBe("");
    expect(temRegioesParaDueloBrasil(0)).toBe(false);
    expect(temRegioesParaDueloBrasil(1)).toBe(false);
    expect(temRegioesParaDueloBrasil(2)).toBe(true);
    // Duplicatas não contam como 2 elegíveis.
    expect(sortearDueloRegioesBrasil(["sul", "SUL"])).toBeNull();
    expect(botaoSortearDueloRegioesBrasil(["sul", "SUL"])).toBe("");
  });

  it("2 regiões sempre distintas e rota válida de #/comparar/regioes", () => {
    const slugs = ["sudeste", "sul", "nordeste"];
    const hash = sortearDueloRegioesBrasil(slugs, () => 0);
    expect(hash).toBe(hashCompararRegioes(["sudeste", "sul"]));
    expect(hash).toMatch(/^#\/comparar\/regioes\?itens=[a-z-]+,[a-z-]+$/);
    expect(lerRota(hash!)).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "regioes",
      itens: ["sudeste", "sul"],
    });

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloRegioesBrasil(slugs)!;
      expect(h.startsWith("#/comparar/regioes?itens=")).toBe(true);
      const par = h.split("itens=")[1]!.split(",");
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
      expect(slugs).toContain(par[0]!);
      expect(slugs).toContain(par[1]!);
      expect(h).toBe(hashCompararRegioes(par));
    }

    expect(sortearDueloRegioesBrasil(slugs, () => 0.9999)).toBe(
      hashCompararRegioes(["nordeste", "sul"]),
    );
    expect(sortearDueloRegioesBrasil(slugs, () => 1)).toBe(
      hashCompararRegioes(["nordeste", "sul"]),
    );
    expect(sortearDueloRegioesBrasil(slugs, () => -0.5)).toBe(
      hashCompararRegioes(["sudeste", "sul"]),
    );
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloRegioesBrasil(slugs, () => seq[k++] ?? 0)).toBe(
      hashCompararRegioes(["nordeste", "sudeste"]),
    );
  });

  it("sorteia só entre as regiões presentes (≥2)", () => {
    const sub = ["norte", "centro-oeste"];
    const set = new Set(sub);
    for (let n = 0; n < 30; n++) {
      const h = sortearDueloRegioesBrasil(sub)!;
      const par = h.split("itens=")[1]!.split(",");
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
      expect(set.has(par[0]!)).toBe(true);
      expect(set.has(par[1]!)).toBe(true);
      expect(set.has("sudeste")).toBe(false);
    }
  });

  it("visibilidade com 0, 1 e ≥2 regiões", () => {
    expect(botaoSortearDueloRegioesBrasil([])).toBe("");
    expect(botaoSortearDueloRegioesBrasil(["sul"])).toBe("");
    expect(rs.length).toBeGreaterThanOrEqual(2);
    expect(botaoSortearDueloRegioesBrasil(rs)).toContain("data-br-reg-duelo");
    expect(temRegioesParaDueloBrasil(0)).toBe(false);
    expect(temRegioesParaDueloBrasil(1)).toBe(false);
    expect(temRegioesParaDueloBrasil(2)).toBe(true);
  });

  it("botão HTML com classe, data-br-reg-duelo e data-sortear-duelo", () => {
    const html = botaoSortearDueloRegioesBrasil(["sudeste", "sul"]);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-br-reg-duelo");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Sortear duelo entre duas regiões"');
    expect(html).toContain(
      'title="Sortear duas regiões distintas desta lista para comparar"',
    );
  });

  it("página liga clique, atualiza hidden e usa lista de regiões", () => {
    const pagina = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoRegiaoAleatoriaBrasil");
    expect(pagina).toContain("botaoSortearDueloRegioesBrasil");
    expect(pagina).toContain("sortearRegiaoBrasil");
    expect(pagina).toContain("sortearDueloRegioesBrasil");
    expect(pagina).toContain('"[data-br-reg-aleatorio]"');
    expect(pagina).toContain('"[data-br-reg-duelo]"');
    expect(pagina).toContain("sortearRegiaoBrasil(");
    expect(pagina).toContain("sortearDueloRegioesBrasil(");
    expect(pagina).toContain("linhasRegioes(dados, estado.cresc)");
    expect(pagina).toContain("window.location.hash = hash");
    expect(pagina).toContain(
      "btnAleatorio.hidden = !temRegioesParaAleatoriaBrasil(qtdReg)",
    );
    expect(pagina).toContain(
      "btnDuelo.hidden = !temRegioesParaDueloBrasil(qtdReg)",
    );
    expect(pagina).toContain("data-br-comparar-regioes");

    const idxSecao = pagina.indexOf("function secaoTabelasLugaresBrasil");
    const idxCmp = pagina.indexOf("data-br-comparar-regioes", idxSecao);
    const idxAleatorio = pagina.indexOf(
      "botaoRegiaoAleatoriaBrasil(regioesIniciais)",
      idxSecao,
    );
    const idxDuelo = pagina.indexOf(
      "botaoSortearDueloRegioesBrasil(regioesIniciais)",
      idxSecao,
    );
    expect(idxSecao).toBeGreaterThan(-1);
    expect(idxCmp).toBeGreaterThan(idxSecao);
    expect(idxAleatorio).toBeGreaterThan(idxSecao);
    expect(idxDuelo).toBeGreaterThan(idxAleatorio);

    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".br-comparar-regioes .copiar-link");
    // .copiar-link já some em @media print (mesmo padrão do PR #347).
    expect(css).toMatch(/@media print[\s\S]*\.copiar-link/);
  });

  it("markup dos controles inclui os botões com ≥2 regiões; oculta com 0", () => {
    const controles =
      botaoRegiaoAleatoriaBrasil(rs) + botaoSortearDueloRegioesBrasil(rs);
    expect(controles).toContain("data-br-reg-aleatorio");
    expect(controles).toContain("data-br-reg-duelo");
    expect(controles).toContain("Região aleatória");
    expect(controles).toContain("Sortear duelo");

    const vazios =
      botaoRegiaoAleatoriaBrasil([]) + botaoSortearDueloRegioesBrasil([]);
    expect(vazios).toBe("");
    expect(vazios).not.toContain("data-br-reg-aleatorio");
    expect(vazios).not.toContain("data-br-reg-duelo");
  });
});

describe("crescimento da série", () => {
  const meses = ["2013-12", "2025-11", "2026-10"];
  it("do início ao fim e nos últimos 12 meses", () => {
    expect(crescimentoDesdeInicio(meses, [100, 180, 200])).toMatchObject({
      de: 100,
      para: 200,
      mesDe: "2013-12",
      mesPara: "2026-10",
      pct: 100,
    });
    expect(
      crescimentoUltimos12(meses, [100, 180, 200], [1, 2])?.pct,
    ).toBeCloseTo((20 / 180) * 100);
    expect(crescimentoDesdeInicio(meses, undefined)).toBeNull();
  });
});

describe("textos e marcas", () => {
  it("Em resumo cita a maior região e o maior estado", () => {
    const f = frasesBrasil(dados, null, null).join(" ");
    expect(f).toContain("Sudeste");
    expect(f).toContain("São Paulo");
    expect(f).toContain("2.650");
  });
  it("top marcas e modelos nacionais só com veículos", () => {
    const t = topsNacionais({
      marcas: [
        {
          id: 0,
          nome: "A",
          slug: "a",
          grupo: "veiculo",
          total: 5,
          arquivo: -1,
        },
        {
          id: 1,
          nome: "R",
          slug: "r",
          grupo: "reboque",
          total: 50,
          arquivo: -1,
        },
        {
          id: 2,
          nome: "B",
          slug: "b",
          grupo: "veiculo",
          total: 9,
          arquivo: -1,
        },
      ],
      modelos: [
        {
          id: 0,
          marca: 0,
          nome: "X",
          slug: "x",
          grupo: "veiculo",
          total: 3,
        },
      ],
    });
    expect(t.marcas.map((m) => m.id)).toEqual([2, 0]);
    expect(t.modelos).toHaveLength(1);
    expect(t.totalMarcas).toBe(14);
    expect(t.totalModelos).toBe(3);
  });

  it("com ?com_modelo=1 omite Sem modelo informado nos modelos", () => {
    const indice = {
      marcas: [
        {
          id: 0,
          nome: "Fiat",
          slug: "fiat",
          grupo: "veiculo" as const,
          total: 20,
          arquivo: -1,
        },
      ],
      modelos: [
        {
          id: 0,
          marca: 0,
          nome: "Uno",
          slug: "uno",
          grupo: "veiculo" as const,
          total: 8,
        },
        {
          id: 1,
          marca: 0,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "veiculo" as const,
          total: 100,
        },
        {
          id: 2,
          marca: 0,
          nome: "Palio",
          slug: "palio",
          grupo: "veiculo" as const,
          total: 5,
        },
      ],
    };
    const semFiltro = topsNacionais(indice);
    expect(semFiltro.modelos.map((m) => m.id)).toEqual([1, 0, 2]);
    expect(semFiltro.totalModelos).toBe(113);
    const comModelo = topsNacionais(indice, { comModelo: true });
    expect(comModelo.modelos.map((m) => m.id)).toEqual([0, 2]);
    expect(comModelo.totalModelos).toBe(13);
    expect(comModelo.marcas.map((m) => m.id)).toEqual([0]);
  });
});

const linhasCsv = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

describe("ordenarRegioesBrasil / proximaOrdemRegioesBr", () => {
  const regs = linhasRegioes(dados, cresc);
  const slugs = (ordem: Parameters<typeof ordenarRegioesBrasil>[1]) =>
    ordenarRegioesBrasil(regs, ordem).map((r) => r.slug);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemRegioesBr("total")).toBe(true);
    expect(ehColunaOrdemRegioesBr("porMil")).toBe(true);
    expect(ehColunaOrdemRegioesBr("qtd")).toBe(false);
    expect(direcaoPadraoColunaRegioesBr("nome")).toBe("asc");
    expect(direcaoPadraoColunaRegioesBr("total")).toBe("desc");
    expect(direcaoPadraoColunaRegioesBr("crescimento")).toBe("desc");
    expect(ORDEM_REGIOES_BR_PADRAO).toEqual({
      coluna: "total",
      direcao: "desc",
    });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemRegioesBr(ORDEM_REGIOES_BR_PADRAO, "porMil");
    expect(a).toEqual({ coluna: "porMil", direcao: "desc" });
    expect(proximaOrdemRegioesBr(a, "porMil")).toEqual({
      coluna: "porMil",
      direcao: "asc",
    });
    expect(proximaOrdemRegioesBr(a, "nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    const n = proximaOrdemRegioesBr(ORDEM_REGIOES_BR_PADRAO, "nome");
    expect(n).toEqual({ coluna: "nome", direcao: "asc" });
    expect(proximaOrdemRegioesBr(n, "nome")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
  });

  it("total desc/asc", () => {
    expect(slugs({ coluna: "total", direcao: "desc" })[0]).toBe("sudeste");
    expect(slugs({ coluna: "total", direcao: "asc" })[0]).toBe("centro-oeste");
  });

  it("pct, porMil, populacao e estados", () => {
    expect(slugs({ coluna: "pct", direcao: "desc" })[0]).toBe("sudeste");
    expect(slugs({ coluna: "porMil", direcao: "desc" })[0]).toBe("sul");
    expect(slugs({ coluna: "populacao", direcao: "desc" })[0]).toBe("sudeste");
    expect(slugs({ coluna: "estados", direcao: "desc" })[0]).toBe("nordeste");
  });

  it("crescimento desc com nulls no fim; nome A–Z", () => {
    const porCresc = slugs({ coluna: "crescimento", direcao: "desc" });
    expect(porCresc[0]).toBe("sudeste");
    expect(porCresc.slice(1).sort()).toEqual([
      "centro-oeste",
      "nordeste",
      "norte",
      "sul",
    ]);
    expect(slugs({ coluna: "nome", direcao: "asc" })).toEqual([
      "centro-oeste",
      "nordeste",
      "norte",
      "sudeste",
      "sul",
    ]);
    expect(slugs({ coluna: "nome", direcao: "desc" })).toEqual([
      "sul",
      "sudeste",
      "norte",
      "nordeste",
      "centro-oeste",
    ]);
  });

  it("desempate por total desc e slug; não muta a lista", () => {
    const empate: LinhaRegiao[] = [
      {
        slug: "b",
        nome: "Beta",
        estados: 1,
        municipios: 1,
        total: 10,
        pct: 50,
        populacao: 100,
        porMil: 100,
        crescimento: null,
      },
      {
        slug: "a",
        nome: "Alfa",
        estados: 1,
        municipios: 1,
        total: 10,
        pct: 50,
        populacao: 100,
        porMil: 100,
        crescimento: null,
      },
    ];
    expect(
      ordenarRegioesBrasil(empate, { coluna: "total", direcao: "desc" }).map(
        (r) => r.slug,
      ),
    ).toEqual(["a", "b"]);
    const orig = regs.map((r) => r.slug);
    ordenarRegioesBrasil(regs, { coluna: "nome", direcao: "asc" });
    expect(regs.map((r) => r.slug)).toEqual(orig);
  });
});

describe("ordenarTiposBrasil / proximaOrdemTiposBr", () => {
  const br = agregarLugar(dados, null);
  const tipos = distribuicaoTipos(
    dados.frota,
    ordenarTipos(dados.meta.tipos),
    br,
    br,
  );
  const cols = (ordem: Parameters<typeof ordenarTiposBrasil>[1]) =>
    ordenarTiposBrasil(tipos, ordem).map((t) => t.coluna);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemTiposBr("qtd")).toBe(true);
    expect(ehColunaOrdemTiposBr("nome")).toBe(true);
    expect(ehColunaOrdemTiposBr("total")).toBe(false);
    expect(direcaoPadraoColunaTiposBr("nome")).toBe("asc");
    expect(direcaoPadraoColunaTiposBr("qtd")).toBe("desc");
    expect(direcaoPadraoColunaTiposBr("pct")).toBe("desc");
    expect(ORDEM_TIPOS_BR_PADRAO).toEqual({ coluna: "qtd", direcao: "desc" });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemTiposBr(ORDEM_TIPOS_BR_PADRAO, "pct");
    expect(a).toEqual({ coluna: "pct", direcao: "desc" });
    expect(proximaOrdemTiposBr(a, "pct")).toEqual({
      coluna: "pct",
      direcao: "asc",
    });
    const n = proximaOrdemTiposBr(ORDEM_TIPOS_BR_PADRAO, "nome");
    expect(n).toEqual({ coluna: "nome", direcao: "asc" });
    expect(proximaOrdemTiposBr(n, "nome")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
  });

  it("qtd e pct desc/asc; nome A–Z", () => {
    expect(cols({ coluna: "qtd", direcao: "desc" })).toEqual([
      "AUTOMOVEL",
      "MOTOCICLETA",
    ]);
    expect(cols({ coluna: "qtd", direcao: "asc" })).toEqual([
      "MOTOCICLETA",
      "AUTOMOVEL",
    ]);
    expect(cols({ coluna: "pct", direcao: "desc" })[0]).toBe("AUTOMOVEL");
    expect(cols({ coluna: "nome", direcao: "asc" })).toEqual([
      "AUTOMOVEL",
      "MOTOCICLETA",
    ]);
    expect(cols({ coluna: "nome", direcao: "desc" })).toEqual([
      "MOTOCICLETA",
      "AUTOMOVEL",
    ]);
  });

  it("desempate por qtd desc e coluna; nulls no fim; não muta", () => {
    const empate: LinhaTipo[] = [
      { coluna: "B", rotulo: "Beta", qtd: 5, pct: null, pctBr: null },
      { coluna: "A", rotulo: "Alfa", qtd: 5, pct: null, pctBr: null },
      { coluna: "C", rotulo: "Gama", qtd: 9, pct: 10, pctBr: null },
    ];
    expect(
      ordenarTiposBrasil(empate, { coluna: "pct", direcao: "desc" }).map(
        (t) => t.coluna,
      ),
    ).toEqual(["C", "A", "B"]);
    const orig = tipos.map((t) => t.coluna);
    ordenarTiposBrasil(tipos, { coluna: "nome", direcao: "asc" });
    expect(tipos.map((t) => t.coluna)).toEqual(orig);
  });
});

describe("CSV das tabelas de #/brasil", () => {
  it("regiões: cabeçalho, valores formatados e nome do arquivo", () => {
    const regs = ordenarRegioesBrasil(
      linhasRegioes(dados, cresc),
      ORDEM_REGIOES_BR_PADRAO,
    );
    const csv = csvRegioesBrasil(regs);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasCsv(csv);
    expect(l[0]).toBe(
      "Região;Veículos;% do Brasil;Por 1.000 hab.;População;Estados;Crescimento 2013–2026 (%)",
    );
    expect(l[1]).toBe("Sudeste;1500;56,6;652,2;2300;4;20,0");
    expect(l.some((x) => x.startsWith("Norte;") && x.endsWith(";"))).toBe(true);
    expect(l).toHaveLength(6);
    expect(nomeArquivoCsvRegioesBrasil()).toBe(
      "quantos-carros-brasil-regioes.csv",
    );
  });

  it("regiões: CSV acompanha a ordem ativa (nome A–Z)", () => {
    const regs = ordenarRegioesBrasil(linhasRegioes(dados, cresc), {
      coluna: "nome",
      direcao: "asc",
    });
    const l = linhasCsv(csvRegioesBrasil(regs));
    expect(l[1]!.startsWith("Centro-Oeste;")).toBe(true);
    expect(l[2]!.startsWith("Nordeste;")).toBe(true);
    expect(l[5]!.startsWith("Sul;")).toBe(true);
  });

  it("estados: acompanha a ordenação e escapa células", () => {
    const es = ordenarEstados(linhasEstados(dados, cresc), "total");
    const csv = csvEstadosBrasil(es);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasCsv(csv);
    expect(l[0]).toBe(
      "Posição;UF;Estado;Região;Veículos;% do Brasil;Por 1.000 hab.;População;Municípios;Crescimento 2013–2026 (%)",
    );
    expect(l[1]).toBe("1;SP;São Paulo;Sudeste;1100;41,5;733,3;1500;2;10,0");
    expect(l[2]!.startsWith("2;PR;")).toBe(true);
    expect(l).toHaveLength(es.length + 1);
    const comAspas = csvEstadosBrasil([
      {
        ...es[0]!,
        nome: 'São "Paulo"',
        regiao: "Sudeste;Leste",
      },
    ]);
    expect(linhasCsv(comAspas)[1]).toContain('"São ""Paulo"""');
    expect(linhasCsv(comAspas)[1]).toContain('"Sudeste;Leste"');
    expect(nomeArquivoCsvEstadosBrasil()).toBe(
      "quantos-carros-brasil-estados.csv",
    );
  });

  it("nomeArquivoCsvEstadosBrasil: slug da busca ?q= e retrocompatibilidade", () => {
    expect(nomeArquivoCsvEstadosBrasil()).toBe(
      "quantos-carros-brasil-estados.csv",
    );
    expect(nomeArquivoCsvEstadosBrasil("")).toBe(
      "quantos-carros-brasil-estados.csv",
    );
    expect(nomeArquivoCsvEstadosBrasil("   ")).toBe(
      "quantos-carros-brasil-estados.csv",
    );
    expect(nomeArquivoCsvEstadosBrasil("sul")).toBe(
      "quantos-carros-brasil-estados-sul.csv",
    );
    expect(nomeArquivoCsvEstadosBrasil("  São Paulo  ")).toBe(
      "quantos-carros-brasil-estados-sao-paulo.csv",
    );
    expect(nomeArquivoCsvEstadosBrasil("Santa Catarina!")).toBe(
      "quantos-carros-brasil-estados-santa-catarina.csv",
    );
  });

  it("tipos: ordem por quantidade e porcentagens com vírgula", () => {
    const br = agregarLugar(dados, null);
    const tipos = ordenarTiposBrasil(
      distribuicaoTipos(dados.frota, ordenarTipos(dados.meta.tipos), br, br),
      ORDEM_TIPOS_BR_PADRAO,
    );
    const csv = csvTiposBrasil(tipos);
    const l = linhasCsv(csv);
    expect(l[0]).toBe("Tipo;Quantidade;% da frota");
    expect(l[1]).toBe("Automóvel;1490;56,2");
    expect(l[2]).toBe("Motocicleta;720;27,2");
    expect(nomeArquivoCsvTiposBrasil()).toBe("quantos-carros-brasil-tipos.csv");
  });

  it("tipos: CSV acompanha a ordem ativa (nome Z–A)", () => {
    const br = agregarLugar(dados, null);
    const tipos = ordenarTiposBrasil(
      distribuicaoTipos(dados.frota, ordenarTipos(dados.meta.tipos), br, br),
      { coluna: "nome", direcao: "desc" },
    );
    const l = linhasCsv(csvTiposBrasil(tipos));
    expect(l[1]).toBe("Motocicleta;720;27,2");
    expect(l[2]).toBe("Automóvel;1490;56,2");
  });

  it("marcas e modelos: colunas e nomes de arquivo", () => {
    const csvM = csvMmBrasil("marca", [
      { nome: "Volkswagen", qtd: 100, pct: 10 },
      { nome: "Fiat", qtd: 50, pct: 5 },
    ]);
    expect(linhasCsv(csvM)[0]).toBe("Marca;Quantidade;% do Brasil");
    expect(linhasCsv(csvM)[1]).toBe("Volkswagen;100;10,0");
    const csvMo = csvMmBrasil("modelo", [
      { nome: "VW Gol", qtd: 40, pct: null },
    ]);
    expect(linhasCsv(csvMo)[0]).toBe("Modelo;Quantidade;% do Brasil");
    expect(linhasCsv(csvMo)[1]).toBe("VW Gol;40;");
    expect(nomeArquivoCsvMmBrasil("marca")).toBe(
      "quantos-carros-brasil-marcas.csv",
    );
    expect(nomeArquivoCsvMmBrasil("modelo")).toBe(
      "quantos-carros-brasil-modelos.csv",
    );
  });

  it("marcas e modelos: CSV acompanha a ordem ativa (nome A–Z)", () => {
    const linhas: LinhaMmBrasil[] = [
      { id: 2, nome: "Volkswagen", qtd: 100, pct: 50 },
      { id: 1, nome: "Fiat", qtd: 80, pct: 40 },
      { id: 0, nome: "Chevrolet", qtd: 20, pct: 10 },
    ];
    const ordenadas = ordenarMmBrasil(linhas, {
      coluna: "nome",
      direcao: "asc",
    });
    const l = linhasCsv(csvMmBrasil("marca", ordenadas));
    expect(l[1]).toBe("Chevrolet;20;10,0");
    expect(l[2]).toBe("Fiat;80;40,0");
    expect(l[3]).toBe("Volkswagen;100;50,0");
  });
});

describe("ordenarMmBrasil / proximaOrdemMmBr", () => {
  const linhas: LinhaMmBrasil[] = [
    { id: 2, nome: "Volkswagen", qtd: 100, pct: 50 },
    { id: 1, nome: "Fiat", qtd: 80, pct: 40 },
    { id: 0, nome: "Chevrolet", qtd: 100, pct: 50 },
    { id: 3, nome: "Sem pct", qtd: 10, pct: null },
  ];
  const ids = (ordem: Parameters<typeof ordenarMmBrasil>[1]) =>
    ordenarMmBrasil(linhas, ordem).map((l) => l.id);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemMmBr("qtd")).toBe(true);
    expect(ehColunaOrdemMmBr("pct")).toBe(true);
    expect(ehColunaOrdemMmBr("nome")).toBe(true);
    expect(ehColunaOrdemMmBr("total")).toBe(false);
    expect(direcaoPadraoColunaMmBr("nome")).toBe("asc");
    expect(direcaoPadraoColunaMmBr("qtd")).toBe("desc");
    expect(direcaoPadraoColunaMmBr("pct")).toBe("desc");
    expect(ORDEM_MM_BR_PADRAO).toEqual({ coluna: "qtd", direcao: "desc" });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemMmBr(ORDEM_MM_BR_PADRAO, "pct");
    expect(a).toEqual({ coluna: "pct", direcao: "desc" });
    expect(proximaOrdemMmBr(a, "pct")).toEqual({
      coluna: "pct",
      direcao: "asc",
    });
    expect(proximaOrdemMmBr(a, "nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    const n = proximaOrdemMmBr(ORDEM_MM_BR_PADRAO, "nome");
    expect(n).toEqual({ coluna: "nome", direcao: "asc" });
    expect(proximaOrdemMmBr(n, "nome")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
  });

  it("qtd desc/asc com desempate por id", () => {
    // Chevrolet (0) e Volkswagen (2) empatam em 100 → id menor primeiro
    expect(ids({ coluna: "qtd", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "qtd", direcao: "asc" })).toEqual([3, 1, 0, 2]);
  });

  it("pct desc/asc; nulls no fim", () => {
    expect(ids({ coluna: "pct", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "pct", direcao: "asc" })).toEqual([1, 0, 2, 3]);
  });

  it("nome A–Z / Z–A; empate por qtd desc e id", () => {
    expect(ids({ coluna: "nome", direcao: "asc" })).toEqual([0, 1, 3, 2]);
    expect(ids({ coluna: "nome", direcao: "desc" })).toEqual([2, 3, 1, 0]);
    const empate: LinhaMmBrasil[] = [
      { id: 2, nome: "X", qtd: 1, pct: 0 },
      { id: 1, nome: "X", qtd: 9, pct: 0 },
    ];
    expect(
      ordenarMmBrasil(empate, { coluna: "nome", direcao: "asc" }).map(
        (l) => l.id,
      ),
    ).toEqual([1, 2]);
  });

  it("não muta a lista original", () => {
    const orig = linhas.map((l) => l.id);
    ordenarMmBrasil(linhas, { coluna: "nome", direcao: "asc" });
    expect(linhas.map((l) => l.id)).toEqual(orig);
  });

  it("linhasMmBrasil + comModelo: CSV na ordem ativa sem Sem modelo informado", () => {
    const indice = {
      marcas: [
        {
          id: 0,
          nome: "Fiat",
          slug: "fiat",
          grupo: "veiculo" as const,
          total: 20,
          arquivo: -1,
        },
      ],
      modelos: [
        {
          id: 0,
          marca: 0,
          nome: "Uno",
          slug: "uno",
          grupo: "veiculo" as const,
          total: 8,
        },
        {
          id: 1,
          marca: 0,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "veiculo" as const,
          total: 100,
        },
        {
          id: 2,
          marca: 0,
          nome: "Palio",
          slug: "palio",
          grupo: "veiculo" as const,
          total: 5,
        },
      ],
    };
    const tops = topsNacionais(indice, { comModelo: true });
    const base = linhasMmBrasil(
      indice,
      "modelo",
      tops.modelos,
      tops.totalModelos,
    );
    const ordenadas = ordenarMmBrasil(base, {
      coluna: "nome",
      direcao: "asc",
    });
    expect(ordenadas.map((l) => l.nome)).toEqual(["Fiat Palio", "Fiat Uno"]);
    const l = linhasCsv(csvMmBrasil("modelo", ordenadas));
    expect(l[1]).toBe("Fiat Palio;5;38,5");
    expect(l[2]).toBe("Fiat Uno;8;61,5");
  });
});

describe("Perfil da frota brasileira: tabela Eixos (#/brasil)", () => {
  const meta = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/meta.json", import.meta.url),
      "utf8",
    ),
  ) as MetaDim;
  const nac = JSON.parse(
    readFileSync(
      new URL("../public/data/dim/nacional.json", import.meta.url),
      "utf8",
    ),
  ) as NacionalDim;
  const br = decodificarDimensoes(meta, nac.brasil);
  const html = secaoPerfil(meta, br, 0);
  const titulos = [...html.matchAll(/<h4>([^<]+)<\/h4>/g)].map((m) => m[1]);
  const blocoEixos =
    html.split("<h4>Eixos</h4>")[1]?.split("</table>")[0] ?? "";
  // Aceita `<tr>` e `<tr class="dim-topo">` (destaque da linha líder).
  const linhasEixos = blocoEixos
    .split(/<tr\b[^>]*>/)
    .slice(2)
    .map((tr) => {
      const celulas = [...tr.matchAll(/<(?:th|td)\b[^>]*>(.*?)<\/(?:th|td)>/g)];
      return [celulas[0]?.[1], celulas[1]?.[1], celulas[2]?.[1]];
    });

  it("mostra as 6 dimensões da SENATRAN, com Eixos depois de Espécie", () => {
    expect(titulos).toEqual([
      "Combustível",
      "Cor",
      "Idade (ano de fabricação)",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });

  it("Eixos na ordem das categorias, com os valores nacionais reais", () => {
    const cats = meta.dimensoes.eixos?.categorias ?? [];
    const vals = br!.categorias.eixos!;
    const total = [...vals.values()].reduce((a, b) => a + b, 0);
    const esperadas = cats
      .filter((c) => (vals.get(c.slug) ?? 0) > 0)
      .map((c) => c.rotulo);
    expect(linhasEixos.map((l) => l[0])).toEqual(esperadas);
    expect(linhasEixos[0]?.[0]).toBe("Não informado");
    for (const [rotulo, , qtd] of linhasEixos) {
      const slug = cats.find((c) => c.rotulo === rotulo)!.slug;
      expect(qtd).toBe(formatarInteiro(vals.get(slug) ?? 0));
    }
    const dois = linhasEixos.find((l) => l[0] === "2 eixos");
    expect(dois).toBeDefined();
    const pctDois = ((vals.get("2") ?? 0) / total) * 100;
    expect(dois![1]).toBe(
      `${pctDois.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
    );
  });

  it("layout: Espécie | Eixos numa linha e Restrições na linha seguinte (sob details)", () => {
    const secundarias = html.indexOf('class="br-dim-secundarias"');
    const especie = html.indexOf("<h4>Espécie</h4>");
    const eixos = html.indexOf("<h4>Eixos</h4>");
    const restr = html.indexOf("<h4>Restrições</h4>");
    expect(secundarias).toBeGreaterThan(-1);
    expect(especie).toBeGreaterThan(secundarias);
    const entre = html.slice(especie, eixos);
    expect(entre).not.toContain('<div class="pagina-colunas">');
    expect(html.slice(eixos, restr)).toContain('<div class="pagina-colunas">');
    expect(html.slice(restr)).not.toContain('<div class="pagina-colunas">');
  });

  it("sem dados de perfil: mensagem e nenhuma tabela", () => {
    const vazio = secaoPerfil(meta, null, 0);
    expect(vazio).toContain("Sem dados de perfil.");
    expect(vazio).not.toContain("<h4>Eixos</h4>");
  });

  it("CSV do perfil (#/brasil) cobre as 6 dimensões da SENATRAN e a idade", () => {
    const pagina = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("[data-br-perfil-csv]");
    expect(
      pagina.includes("[data-br-perfil-csv]") &&
        pagina.includes("frotaTotal: agregarLugar(dados, null).total"),
    ).toBe(true);
    const dims = new Set(
      linhasPerfilFrotaCsv(meta, br, {
        frotaTotal: agregarLugar(dados, null).total,
      }).map((l) => l.dimensao),
    );
    expect([...dims]).toEqual([
      "Combustível",
      "Cor",
      "Idade",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });
});
