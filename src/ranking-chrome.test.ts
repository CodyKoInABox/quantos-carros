import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  abasRanking,
  atalhosDescobertaRankingTerritorio,
  ARIA_BREADCRUMB_RANKING,
  ARIA_DESCOBERTA_RANKING,
  CLASSE_BREADCRUMB_RANKING,
  hashAbaRankingMM,
  HASH_INICIO_RANKING,
  HASH_RANKING_COMPARAR,
  HASH_RANKING_ESTADOS,
  HASH_RANKING_EXCLUSIVOS_CARROS,
  HASH_RANKING_EXCLUSIVOS_MOTOS,
  HASH_RANKING_HUB,
  HASH_RANKING_MUNICIPIOS,
  htmlAtalhosDescobertaRanking,
  htmlBarraRanking,
  htmlBreadcrumbRanking,
  htmlBreadcrumbRankingHub,
  htmlBreadcrumbRankingTerritorio,
  htmlDescobertaRankingTerritorio,
  htmlMaisAcoesRanking,
  htmlOrientacaoRankingHub,
  htmlOrientacaoRankingTerritorio,
  htmlPainelFiltrosRanking,
  htmlTopoRanking,
  htmlVoltarRanking,
  ID_RM_ABAS_ATALHOS,
  ID_RM_ABAS_ORIENTACAO,
  ID_RM_DESCOBERTA,
  fraseCriterioOrientacaoRanking,
  ligarMaisAcoesRanking,
  sujeitoOrientacaoRanking,
  textoOrientacaoRanking,
} from "./ranking-chrome";
import { HASH_PESQUISA } from "./rotas";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const fonte = (arquivo: string) =>
  readFileSync(join(raiz, "src", arquivo), "utf8");

describe("abasRanking", () => {
  it("ordena Estados | Cidades | Marcas | Modelos e marca a ativa", () => {
    const html = abasRanking("municipios", null);
    expect(html).toContain('aria-label="Tipo de ranking"');
    expect(html).toContain("abas-ranking-segmento");
    expect(html).toContain("rm-abas-bloco");
    expect(html).toContain(">Estados</a>");
    expect(html).toContain(">Cidades</a>");
    expect(html).toContain(">Marcas</a>");
    expect(html).toContain(">Modelos</a>");
    expect(html).not.toContain(">Municípios</a>");
    expect(html).not.toContain(">Resumo</a>");
    expect(html).toContain('href="#/ranking/municipios"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("aba-ativa");
    expect(html).toContain('title="Veja as maiores cidades"');
    expect(html).toContain('aria-describedby="' + ID_RM_ABAS_ORIENTACAO);
    expect(html).toContain(ID_RM_ABAS_ATALHOS);
    const iEst = html.indexOf(">Estados</a>");
    const iCid = html.indexOf(">Cidades</a>");
    const iMar = html.indexOf(">Marcas</a>");
    const iMod = html.indexOf(">Modelos</a>");
    expect(iEst).toBeLessThan(iCid);
    expect(iCid).toBeLessThan(iMar);
    expect(iMar).toBeLessThan(iMod);
  });

  it("Marcas e Modelos apontam para ?tipo= e resumo não marca aba", () => {
    expect(hashAbaRankingMM("marcas")).toBe("#/ranking?tipo=marcas");
    expect(hashAbaRankingMM("modelos", "sp")).toBe("#/ranking/sp?tipo=modelos");
    const marcas = abasRanking("marcas", null);
    expect(marcas).toContain('href="#/ranking?tipo=marcas"');
    expect(marcas).toContain('aria-current="page"');
    expect(marcas).toContain("aba-ativa");
    const resumo = abasRanking("resumo", null);
    expect(resumo).not.toContain('aria-current="page"');
    expect(resumo).not.toContain("aba-ativa");
  });

  it("orientação nomeia o contexto ativo e como alternar", () => {
    expect(textoOrientacaoRanking("resumo")).toMatch(/Cidades/i);
    expect(textoOrientacaoRanking("resumo")).toMatch(/Estados/i);
    expect(textoOrientacaoRanking("resumo")).toMatch(/Marcas/i);
    expect(textoOrientacaoRanking("resumo")).toMatch(/Modelos/i);
    expect(textoOrientacaoRanking("resumo")).toMatch(/Regiões|exclusivos/i);
    expect(textoOrientacaoRanking("municipios")).toMatch(/Cidades/i);
    expect(textoOrientacaoRanking("municipios")).toMatch(/Troque de aba/i);
    expect(textoOrientacaoRanking("estados")).toMatch(/Estados/i);
    expect(textoOrientacaoRanking("estados")).toMatch(/Troque de aba/i);
    expect(textoOrientacaoRanking("marcas")).toMatch(/Marcas/i);
    expect(textoOrientacaoRanking("modelos")).toMatch(/Modelos/i);
    for (const aba of [
      "resumo",
      "municipios",
      "estados",
      "marcas",
      "modelos",
    ] as const) {
      const t = textoOrientacaoRanking(aba);
      expect(t).not.toMatch(/RENAVAM|SENATRAN|hash|KPI|MM\b/i);
      expect(abasRanking(aba, null)).toContain(t);
      expect(abasRanking(aba, null)).toContain('id="' + ID_RM_ABAS_ORIENTACAO);
    }
  });

  it("orientação territorial reflete indicador, ord=valor-asc e recorte", () => {
    expect(fraseCriterioOrientacaoRanking({ asc: true })).toBe(
      "menos veículos",
    );
    expect(fraseCriterioOrientacaoRanking({ indicador: "eletricos" })).toBe(
      "maior % de elétricos e híbridos",
    );
    expect(fraseCriterioOrientacaoRanking({ indicador: "eletricos-pct" })).toBe(
      "maior % de elétricos e híbridos",
    );
    expect(
      fraseCriterioOrientacaoRanking({
        indicador: "eletricos-pct",
        asc: true,
      }),
    ).toBe("menor % de elétricos e híbridos");
    expect(fraseCriterioOrientacaoRanking({ indicador: "diesel-pct" })).toBe(
      "maior proporção de veículos a diesel",
    );
    expect(
      fraseCriterioOrientacaoRanking({
        indicador: "diesel-pct",
        asc: true,
      }),
    ).toBe("menor proporção de veículos a diesel");
    expect(fraseCriterioOrientacaoRanking({ indicador: "flex-pct" })).toBe(
      "maior proporção de veículos flex",
    );
    expect(
      fraseCriterioOrientacaoRanking({
        indicador: "flex-pct",
        asc: true,
      }),
    ).toBe("menor proporção de veículos flex");
    expect(fraseCriterioOrientacaoRanking({ indicador: "gasolina-pct" })).toBe(
      "maior proporção de veículos a gasolina",
    );
    expect(
      fraseCriterioOrientacaoRanking({
        indicador: "gasolina-pct",
        asc: true,
      }),
    ).toBe("menor proporção de veículos a gasolina");
    expect(
      fraseCriterioOrientacaoRanking({ indicador: "idade-media", asc: true }),
    ).toBe("frota mais nova");
    expect(fraseCriterioOrientacaoRanking({ indicador: "idade-media" })).toBe(
      "frota mais antiga",
    );
    expect(
      fraseCriterioOrientacaoRanking({ indicador: "motos-pct", asc: true }),
    ).toBe("menor % de motos");
    expect(fraseCriterioOrientacaoRanking({ indicador: "por-mil" })).toBe(
      "mais veículos por 1.000 hab.",
    );
    expect(
      fraseCriterioOrientacaoRanking({
        indicador: "tipo-pct",
        tipo: "CAMINHAO",
      }),
    ).toBe("maior % de caminhões");
    expect(sujeitoOrientacaoRanking("municipios", { uf: "RJ" })).toBe(
      "Cidades em RJ",
    );
    expect(sujeitoOrientacaoRanking("estados", { regiao: "nordeste" })).toBe(
      "Estados do Nordeste",
    );

    const t = textoOrientacaoRanking("municipios", {
      indicador: "eletricos",
      asc: true,
    });
    expect(t).toBe(
      "Agora: Cidades com menor % de elétricos e híbridos. Troque de aba para Estados, Marcas ou Modelos.",
    );
    expect(
      abasRanking("municipios", null, { indicador: "eletricos" }),
    ).toContain("maior % de elétricos e híbridos");
  });

  it("atalhos separam Carros exclusivos e Motos exclusivas (+ Regiões)", () => {
    expect(HASH_RANKING_EXCLUSIVOS_CARROS).toBe("#/exclusivos");
    expect(HASH_RANKING_EXCLUSIVOS_MOTOS).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(HASH_RANKING_EXCLUSIVOS_MOTOS).not.toBe(
      HASH_RANKING_EXCLUSIVOS_CARROS,
    );

    const atalhos = htmlAtalhosDescobertaRanking();
    expect(atalhos).toContain('id="' + ID_RM_ABAS_ATALHOS + '"');
    expect(atalhos).toContain('href="#/exclusivos"');
    expect(atalhos).toContain(">Carros exclusivos</a>");
    expect(atalhos).toContain('href="#/exclusivos?cat=motos-exclusivas"');
    expect(atalhos).toContain(">Motos exclusivas</a>");
    expect(atalhos).toContain('href="#/brasil"');
    expect(atalhos).toContain(">Regiões</a>");
    // Carros e motos nunca compartilham o mesmo href.
    const iCarros = atalhos.indexOf('href="#/exclusivos"');
    const iMotos = atalhos.indexOf('href="#/exclusivos?cat=motos-exclusivas"');
    expect(iCarros).toBeGreaterThanOrEqual(0);
    expect(iMotos).toBeGreaterThan(iCarros);

    for (const aba of [
      "resumo",
      "municipios",
      "estados",
      "marcas",
      "modelos",
    ] as const) {
      const html = abasRanking(aba, null);
      expect(html).toContain(atalhos);
      expect(html).toContain(">Carros exclusivos</a>");
      expect(html).toContain(">Motos exclusivas</a>");
      expect(html).toContain(">Regiões</a>");
    }
  });

  it("abas e atalhos nunca abrem nem embutem o popover Filtros", () => {
    for (const aba of [
      "resumo",
      "municipios",
      "estados",
      "marcas",
      "modelos",
    ] as const) {
      const html = abasRanking(aba, null);
      expect(html).not.toContain("rm-filtros");
      expect(html).not.toContain("rm-filtros-botao");
      expect(html).not.toContain("<details");
      expect(html).not.toMatch(/\bopen\b/);
    }
    // Composição típica: chips/atalhos ao lado de Filtros com aberto:false.
    const barra = htmlBarraRanking({
      abasHtml: abasRanking("marcas", null),
      buscaHtml: '<input id="rmm-q" />',
      filtrosHtml: htmlPainelFiltrosRanking({
        ativos: 1,
        corpo: "<label>Exclusivas</label>",
        aberto: false,
        idSufixo: "mm",
      }),
    });
    expect(barra).toContain(">Carros exclusivos</a>");
    expect(barra).toContain(">Motos exclusivas</a>");
    expect(barra).toContain("rm-filtros-badge");
    expect(barra).not.toMatch(/<details class="rm-filtros[^"]*" open\b/);
  });
});

describe("painel Filtros e Mais ações", () => {
  it("mostra badge quando há filtros ativos e respeita aberto:true", () => {
    const html = htmlPainelFiltrosRanking({
      ativos: 2,
      corpo: "<label>Tipo</label>",
      aberto: true,
    });
    expect(html).toContain("rm-filtros-badge");
    expect(html).toContain(">2</span>");
    expect(html).toContain(" open");
    expect(html).toContain("rm-filtros-corpo");
    expect(htmlPainelFiltrosRanking({ ativos: 0, corpo: "x" })).not.toContain(
      "rm-filtros-badge",
    );
  });

  it("inicia fechado por padrão mesmo com badge de filtros ativos", () => {
    const html = htmlPainelFiltrosRanking({
      ativos: 1,
      corpo: "<label>Exclusivas</label>",
    });
    expect(html).toContain("rm-filtros-badge");
    expect(html).toContain(">1</span>");
    expect(html).toContain('aria-label="1 filtro ativo"');
    expect(html).toContain("rm-filtros-ativos");
    expect(html).not.toMatch(/<details class="rm-filtros[^"]*" open\b/);
    // Aberto só com parâmetro explícito; aberto:false e omitido equivalem.
    expect(
      htmlPainelFiltrosRanking({
        ativos: 3,
        corpo: "<label>Indicador</label>",
        aberto: false,
      }),
    ).not.toMatch(/<details class="rm-filtros[^"]*" open\b/);
    expect(
      htmlPainelFiltrosRanking({
        ativos: 1,
        corpo: "f",
        aberto: true,
      }),
    ).toMatch(/<details class="rm-filtros[^"]*" open\b/);
  });

  it("monta menu Mais ações com trigger acessível", () => {
    const html = htmlMaisAcoesRanking({
      itensHtml: '<button type="button">Copiar link</button>',
    });
    expect(html).toContain("Mais ações");
    expect(html).toContain('aria-haspopup="true"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("hidden");
  });

  it("barra e topo agrupa abas, busca e filtros", () => {
    const barra = htmlBarraRanking({
      abasHtml: abasRanking("estados", null),
      buscaHtml: '<input id="re-busca" />',
      filtrosHtml: htmlPainelFiltrosRanking({ ativos: 1, corpo: "f" }),
    });
    expect(barra).toContain("rm-barra");
    expect(barra).toContain("rmm-barra");
    expect(barra).toContain("rm-barra-direita");
    expect(barra).toContain('id="re-busca"');
    expect(barra).toContain("rm-abas-atalhos");

    // stub mínimo de location para linkMapa (sem jsdom).
    const g = globalThis as {
      window?: { location: { pathname: string; search: string } };
    };
    const prev = g.window;
    g.window = { location: { pathname: "/quantos-carros/", search: "" } };
    try {
      const topo = htmlTopoRanking({
        titulo: "Ranking de estados – Brasil",
        subtitulo: "Total · maiores",
        maisAcoesHtml: htmlMaisAcoesRanking({
          itensHtml: "<button>Imprimir</button>",
        }),
      });
      expect(topo).toContain("rm-chrome");
      expect(topo).toContain("rmm-chrome");
      expect(topo).toContain("rm-chrome-sub");
      expect(topo).toContain("← Voltar ao mapa");
      expect(topo).toContain("Ranking de estados – Brasil");
      expect(htmlVoltarRanking()).toContain("data-voltar");
    } finally {
      if (prev === undefined) delete g.window;
      else g.window = prev;
    }
  });

  it("ligarMaisAcoesRanking alterna, fecha com Escape e clique fora", () => {
    const listeners = new Map<string, EventListener[]>();
    const botao = {
      attrs: { "aria-expanded": "false" } as Record<string, string>,
      setAttribute(n: string, v: string) {
        this.attrs[n] = v;
      },
      getAttribute(n: string) {
        return this.attrs[n] ?? null;
      },
      addEventListener(tipo: string, fn: EventListener) {
        const arr = listeners.get(`b:${tipo}`) ?? [];
        arr.push(fn);
        listeners.set(`b:${tipo}`, arr);
      },
      focus: vi.fn(),
      contains: () => false,
    };
    const menu = {
      hidden: true as boolean | string,
      contains: () => false,
      querySelectorAll: () => [] as HTMLElement[],
      addEventListener(tipo: string, fn: EventListener) {
        const arr = listeners.get(`m:${tipo}`) ?? [];
        arr.push(fn);
        listeners.set(`m:${tipo}`, arr);
      },
    };
    const docListeners = new Map<string, EventListener[]>();
    const doc = {
      activeElement: null as Element | null,
      addEventListener(tipo: string, fn: EventListener) {
        const arr = docListeners.get(tipo) ?? [];
        arr.push(fn);
        docListeners.set(tipo, arr);
      },
    };

    const ctrl = ligarMaisAcoesRanking({
      botao: botao as never,
      menu: menu as never,
      doc: doc as never,
    });
    expect(ctrl.aberto()).toBe(false);
    ctrl.abrir();
    expect(ctrl.aberto()).toBe(true);
    expect(menu.hidden).toBe(false);

    for (const fn of docListeners.get("keydown") ?? []) {
      fn({ key: "Escape", preventDefault() {} } as KeyboardEvent);
    }
    expect(ctrl.aberto()).toBe(false);

    ctrl.abrir();
    for (const fn of docListeners.get("click") ?? []) {
      fn({ target: {} } as MouseEvent);
    }
    expect(ctrl.aberto()).toBe(false);
  });
});

describe("orientação territorial (breadcrumb + descoberta)", () => {
  it("breadcrumb nas 3 rotas: hub, estados e municípios com a11y", () => {
    expect(ARIA_BREADCRUMB_RANKING).toBe("Você está em");
    expect(CLASSE_BREADCRUMB_RANKING).toBe("mun-breadcrumb rm-breadcrumb");

    // `#/ranking` → Início › Rankings
    const hub = htmlBreadcrumbRankingHub();
    expect(hub).toBe(htmlBreadcrumbRanking("hub"));
    expect(hub).toContain(`aria-label="${ARIA_BREADCRUMB_RANKING}"`);
    expect(hub).toContain("data-rm-breadcrumb");
    expect(hub).toContain(`href="${HASH_INICIO_RANKING}"`);
    expect(hub).toContain(">Início</a>");
    expect(hub).toContain(
      `href="${HASH_RANKING_HUB}" aria-current="page">Rankings</a>`,
    );
    expect(hub).not.toContain(">Estados</a>");
    expect(hub).not.toContain(">Municípios</a>");
    expect(hub.match(/aria-current="page"/g)?.length).toBe(1);

    // `#/ranking/estados` → Início › Rankings › Estados
    const estados = htmlBreadcrumbRankingTerritorio("estados");
    expect(estados).toBe(htmlBreadcrumbRanking("estados"));
    expect(estados).toContain(`aria-label="${ARIA_BREADCRUMB_RANKING}"`);
    expect(estados).toContain("data-rm-breadcrumb");
    expect(estados).toContain(`href="${HASH_INICIO_RANKING}"`);
    expect(estados).toContain(">Início</a>");
    // Rankings é ancestral (sem aria-current); folha atual é Estados.
    expect(estados).toContain(`href="${HASH_RANKING_HUB}">Rankings</a>`);
    expect(estados).toContain(
      `href="${HASH_RANKING_ESTADOS}" aria-current="page">Estados</a>`,
    );
    expect(estados.match(/aria-current="page"/g)?.length).toBe(1);

    // `#/ranking/municipios` → Início › Rankings › Municípios
    const mun = htmlBreadcrumbRankingTerritorio("municipios");
    expect(mun).toBe(htmlBreadcrumbRanking("municipios"));
    expect(mun).toContain(`href="${HASH_RANKING_HUB}">Rankings</a>`);
    expect(mun).toContain(
      `href="${HASH_RANKING_MUNICIPIOS}" aria-current="page">Municípios</a>`,
    );
    expect(mun).not.toContain(">Estados</a>");
    expect(mun.match(/aria-current="page"/g)?.length).toBe(1);
  });

  it("orientação do hub é só breadcrumb (sem Explorar nem Filtros)", () => {
    const html = htmlOrientacaoRankingHub();
    expect(html).toContain("rm-orientacao");
    expect(html).toContain(htmlBreadcrumbRankingHub());
    expect(html).not.toContain(ID_RM_DESCOBERTA);
    expect(html).not.toContain("rm-descoberta-nav");
    expect(html).not.toContain("<details");
    expect(html).not.toContain("rm-filtros");
    expect(html).not.toMatch(/\bopen\b/);
  });

  it("descoberta separa Carros exclusivos × Motos exclusivas (+ hub, Comparar, Pesquisar)", () => {
    expect(HASH_RANKING_HUB).toBe("#/ranking");
    expect(HASH_RANKING_COMPARAR).toBe("#/comparar");
    expect(HASH_RANKING_EXCLUSIVOS_CARROS).toBe("#/exclusivos");
    expect(HASH_RANKING_EXCLUSIVOS_MOTOS).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(HASH_RANKING_EXCLUSIVOS_MOTOS).not.toBe(
      HASH_RANKING_EXCLUSIVOS_CARROS,
    );

    const itens = atalhosDescobertaRankingTerritorio();
    expect(itens.map((a) => a.rotulo)).toEqual([
      "Rankings",
      "Carros exclusivos",
      "Motos exclusivas",
      "Comparar",
      "Pesquisar",
    ]);
    expect(itens.map((a) => a.href)).toEqual([
      HASH_RANKING_HUB,
      HASH_RANKING_EXCLUSIVOS_CARROS,
      HASH_RANKING_EXCLUSIVOS_MOTOS,
      HASH_RANKING_COMPARAR,
      HASH_PESQUISA,
    ]);

    const html = htmlDescobertaRankingTerritorio();
    expect(html).toContain(`id="${ID_RM_DESCOBERTA}"`);
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_RANKING}"`);
    expect(html).toContain("rm-descoberta-nav");
    expect(html).toContain("Explorar");
    expect(html).toContain(`href="${HASH_RANKING_HUB}"`);
    expect(html).toContain(">Rankings</a>");
    expect(html).toContain(`href="${HASH_RANKING_EXCLUSIVOS_CARROS}"`);
    expect(html).toContain(">Carros exclusivos</a>");
    expect(html).toContain(`href="${HASH_RANKING_EXCLUSIVOS_MOTOS}"`);
    expect(html).toContain(">Motos exclusivas</a>");
    expect(html).toContain(`href="${HASH_RANKING_COMPARAR}"`);
    expect(html).toContain(">Comparar</a>");
    expect(html).toContain(`href="${HASH_PESQUISA}"`);
    expect(html).toContain(">Pesquisar</a>");
    // Carros e motos nunca compartilham o mesmo href.
    const iCarros = html.indexOf(`href="${HASH_RANKING_EXCLUSIVOS_CARROS}"`);
    const iMotos = html.indexOf(`href="${HASH_RANKING_EXCLUSIVOS_MOTOS}"`);
    expect(iCarros).toBeGreaterThanOrEqual(0);
    expect(iMotos).toBeGreaterThan(iCarros);
    // Só links — sem popover/Filtros.
    expect(html).not.toContain("<details");
    expect(html).not.toContain("rm-filtros");
    expect(html).not.toMatch(/\bopen\b/);
  });

  it("orientação junta breadcrumb + descoberta sem abrir Filtros", () => {
    for (const folha of ["estados", "municipios"] as const) {
      const html = htmlOrientacaoRankingTerritorio(folha);
      expect(html).toContain("rm-orientacao");
      expect(html).toContain(htmlBreadcrumbRankingTerritorio(folha));
      expect(html).toContain(htmlDescobertaRankingTerritorio());
      expect(html.indexOf("data-rm-breadcrumb")).toBeLessThan(
        html.indexOf(ID_RM_DESCOBERTA),
      );
      expect(html).not.toContain("<details");
      expect(html).not.toContain("rm-filtros");
      expect(html).not.toMatch(/\bopen\b/);
    }
  });
});

describe("páginas de ranking usam o chrome", () => {
  it("municípios, estados e MM importam ranking-chrome", () => {
    expect(fonte("pagina-ranking-municipios.ts")).toContain("ranking-chrome");
    expect(fonte("pagina-ranking-estados.ts")).toContain("ranking-chrome");
    expect(fonte("pagina-ranking.ts")).toContain("ranking-chrome");
    expect(fonte("ranking-mm-vista.ts")).toContain("ranking-chrome");
    expect(fonte("ranking-chrome.ts")).toContain(
      'import "./ranking-moderno.css"',
    );
    expect(fonte("style.css")).toContain(".rm-barra");
    expect(fonte("style.css")).toContain(".rm-mais-acoes");
    expect(fonte("style.css")).toContain(".rm-filtros");
  });

  it("municípios, estados e MM pedem painel Filtros fechado (aberto:false)", () => {
    const mun = fonte("pagina-ranking-municipios.ts");
    const est = fonte("pagina-ranking-estados.ts");
    const mm = fonte("ranking-mm-vista.ts");
    expect(mun).toContain("htmlPainelFiltrosRanking");
    expect(est).toContain("htmlPainelFiltrosRanking");
    expect(mm).toContain("htmlPainelFiltrosRanking");
    expect(mun).toContain("aberto: false");
    expect(est).toContain("aberto: false");
    expect(mm).toContain("aberto: false");
    expect(mun).not.toContain("aberto: ativos > 0");
    expect(est).not.toContain("aberto: ativos > 0");
    expect(mm).not.toContain("ativos > 0");
  });

  it("hub, estados e municípios renderizam orientação no topo", () => {
    const hub = fonte("pagina-ranking.ts");
    const est = fonte("pagina-ranking-estados.ts");
    const mun = fonte("pagina-ranking-municipios.ts");
    expect(hub).toContain("htmlOrientacaoRankingHub");
    expect(est).toContain("htmlOrientacaoRankingTerritorio");
    expect(est).toContain('htmlOrientacaoRankingTerritorio("estados")');
    expect(mun).toContain("htmlOrientacaoRankingTerritorio");
    expect(mun).toContain('htmlOrientacaoRankingTerritorio("municipios")');
    // Não toca módulos paralelos fora de escopo.
    expect(hub).not.toContain("gerar-seo-estatico");
    expect(hub).not.toContain("comparar-navegacao");
    expect(est).not.toContain("gerar-seo-estatico");
    expect(mun).not.toContain("gerar-seo-estatico");
    expect(est).not.toContain("pagina-mm");
    expect(mun).not.toContain("marca-navegacao");
  });
});
