import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Dados } from "./dados";
import {
  ARIA_BREADCRUMB_BRASIL,
  CAT_PILLS_DESTAQUE_BRASIL,
  CLASSE_BREADCRUMB_BRASIL,
  HASH_INICIO_BRASIL,
  LIMITE_CAT_TIPOS_VISIVEL,
  PARAM_CAT_BRASIL,
  TOP_UFS_BRASIL,
  calcularKpisCatBrasil,
  categoriasFrotaBrasil,
  colunaDeCatSlug,
  hashBrasilComCat,
  htmlBreadcrumbBrasil,
  htmlComCatTiposMais,
  htmlKpisCatBrasil,
  htmlSecaoDistribuicaoUfBrasil,
  htmlSeletorCatBrasil,
  htmlTopUfsBrasil,
  lerCatBrasil,
  ligarSeletorCatBrasil,
  partirCatTiposVisivel,
  rotuloBreadcrumbCatBrasil,
  sincronizarCatBrasil,
  topUfsPorCategoria,
  totaisUfPorCategoria,
} from "./pagina-brasil-cat";
import { HASH_BRASIL } from "./rotas";
import { ordenarTipos, slugTipo } from "./selecao";

const tipos = ordenarTipos([
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "CAMINHAO", rotulo: "Caminhão" },
  { coluna: "BONDE", rotulo: "Bonde" },
]);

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
    tipos,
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
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"],
    municipios: {
      "3550308": [800, 500, 200, 50],
      "3509502": [300, 200, 50, 20],
      "3304557": [400, 250, 60, 30],
      "4106902": [500, 300, 100, 40],
      "4205407": [150, 80, 40, 10],
      "2927408": [300, 100, 150, 5],
      "1302603": [200, 60, 120, 15],
    },
  },
} as unknown as Dados;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("categoriasFrotaBrasil", () => {
  it("usa só colunas reais da frota, na ordem canônica", () => {
    const cats = categoriasFrotaBrasil(dados.frota.colunas, tipos);
    expect(cats.map((c) => c.coluna)).toEqual([
      "TOTAL",
      "AUTOMOVEL",
      "MOTOCICLETA",
      "CAMINHAO",
    ]);
    expect(cats.find((c) => c.coluna === "BONDE")).toBeUndefined();
  });
});

describe("breadcrumb Início › Brasil › Categoria", () => {
  it("TOTAL: Início › Brasil com aria-current em Brasil", () => {
    expect(HASH_INICIO_BRASIL).toBe("#/");
    expect(rotuloBreadcrumbCatBrasil("TOTAL", tipos)).toBeNull();
    const html = htmlBreadcrumbBrasil("TOTAL", tipos);
    expect(html).toContain(`class="${CLASSE_BREADCRUMB_BRASIL}"`);
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_BRASIL}"`);
    expect(html).toContain("data-br-breadcrumb");
    expect(html).toContain(`href="${HASH_INICIO_BRASIL}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain(`href="${HASH_BRASIL}"`);
    expect(html).toContain(">Brasil</a>");
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).not.toContain("Automóvel");
    expect(html).not.toContain("Combustível");
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Brasil"));
  });

  it("categoria: Início › Brasil › rotulo com aria-current na categoria", () => {
    expect(rotuloBreadcrumbCatBrasil("AUTOMOVEL", tipos)).toBe("Automóvel");
    const html = htmlBreadcrumbBrasil("AUTOMOVEL", tipos);
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_BRASIL}"`);
    expect(html).toContain(`href="${HASH_INICIO_BRASIL}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain(`href="${HASH_BRASIL}"`);
    expect(html).toContain(">Brasil</a>");
    expect(html).toContain('href="#/brasil?cat=automovel"');
    expect(html).toContain(">Automóvel</a>");
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    // Brasil sem aria-current (volta com 1 clique).
    expect(html).toMatch(
      new RegExp(`href="${HASH_BRASIL}"(?![^>]*aria-current)`),
    );
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Brasil"));
    expect(html.indexOf("Brasil")).toBeLessThan(html.indexOf("Automóvel"));
  });

  it("tema: Início › Brasil › tema com aria-current no tema", () => {
    const html = htmlBreadcrumbBrasil("TOTAL", tipos, "combustivel");
    expect(html).toContain(`href="${HASH_BRASIL}"`);
    expect(html).toContain(">Brasil</a>");
    expect(html).toContain('href="#/brasil/combustivel"');
    expect(html).toContain(">Combustível</a>");
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(
      new RegExp(`href="${HASH_BRASIL}"(?![^>]*aria-current)`),
    );
    expect(html).toMatch(
      /href="#\/brasil\/combustivel"[^>]*aria-current="page"/,
    );
    expect(html.indexOf("Brasil")).toBeLessThan(html.indexOf("Combustível"));
    expect(html).not.toContain("Automóvel");
  });

  it("tema tem prioridade sobre ?cat= na migalha", () => {
    const html = htmlBreadcrumbBrasil("AUTOMOVEL", tipos, "cores");
    expect(html).toContain(">Cores</a>");
    expect(html).toContain('href="#/brasil/cores"');
    expect(html).not.toContain("Automóvel");
    expect(html).not.toContain("?cat=");
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
  });

  it("todos os temas nacionais têm rótulo e aria-current", () => {
    const casos = [
      ["combustivel", "Combustível"],
      ["cores", "Cores"],
      ["ano-fabricacao", "Ano de fabricação"],
      ["tipos-de-veiculos", "Tipos de veículo"],
      ["historico", "Histórico"],
    ] as const;
    for (const [tema, rotulo] of casos) {
      const html = htmlBreadcrumbBrasil("TOTAL", tipos, tema);
      expect(html).toContain(`href="#/brasil/${tema}"`);
      expect(html).toContain(`>${rotulo}</a>`);
      expect(html).toMatch(
        new RegExp(`href="#/brasil/${tema}"[^>]*aria-current="page"`),
      );
    }
  });

  it("escapa HTML perigoso no rótulo da categoria", () => {
    const tiposX = ordenarTipos([
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "X", rotulo: `<img src=x onerror=alert(1)> & "Y"` },
    ]);
    const html = htmlBreadcrumbBrasil("X", tiposX);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain("&amp;");
    expect(html).toContain("&quot;Y&quot;");
  });

  it("ligarSeletorCatBrasil redesenha o breadcrumb ao trocar categoria", () => {
    const replaceState = vi.fn();
    vi.stubGlobal("location", { hash: "#/brasil" });
    vi.stubGlobal("history", { replaceState });
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });

    let bcHtml = htmlBreadcrumbBrasil("TOTAL", tipos);
    const bcHost = {
      get outerHTML() {
        return bcHtml;
      },
      set outerHTML(v: string) {
        bcHtml = v;
      },
    };
    const raiz = {
      querySelector(sel: string) {
        if (sel === "[data-br-breadcrumb]") return bcHost;
        return null;
      },
      querySelectorAll: () => [],
      addEventListener() {},
      removeEventListener() {},
      contains: () => false,
    };
    const ctrl = ligarSeletorCatBrasil(raiz as unknown as HTMLElement, dados, {
      colunaInicial: "TOTAL",
    });
    expect(bcHtml).toContain(">Brasil</a>");
    expect(bcHtml).toContain('aria-current="page"');
    ctrl.setColuna("AUTOMOVEL");
    expect(bcHtml).toContain(">Automóvel</a>");
    expect(bcHtml).toContain('href="#/brasil?cat=automovel"');
    expect(bcHtml).toContain(`href="${HASH_BRASIL}"`);
    expect(bcHtml.match(/aria-current="page"/g)?.length).toBe(1);
    ctrl.destruir();
  });
});

describe("URL ?cat= em #/brasil", () => {
  it("lê slug conhecido e ignora inválido", () => {
    expect(lerCatBrasil("#/brasil?cat=automovel", tipos)).toBe("AUTOMOVEL");
    expect(lerCatBrasil("#/brasil?cat=motocicleta", tipos)).toBe("MOTOCICLETA");
    expect(lerCatBrasil("#/brasil?cat=caminhoes", tipos)).toBe("TOTAL");
    expect(lerCatBrasil("#/brasil", tipos)).toBe("TOTAL");
    expect(lerCatBrasil("#/brasil?cat=total", tipos)).toBe("TOTAL");
    expect(lerCatBrasil("#/estado/SP?cat=automovel", tipos)).toBe("TOTAL");
  });

  it("colunaDeCatSlug espelha slugTipo dos tipos reais", () => {
    expect(colunaDeCatSlug(slugTipo("CAMINHAO"), tipos)).toBe("CAMINHAO");
    expect(colunaDeCatSlug("automovel", tipos)).toBe("AUTOMOVEL");
    expect(colunaDeCatSlug("inexistente", tipos)).toBe("TOTAL");
  });

  it("hash omite ?cat= no TOTAL e preserva q/ord", () => {
    expect(hashBrasilComCat("TOTAL", "#/brasil?q=sul&ord=porMil", tipos)).toBe(
      "#/brasil?q=sul&ord=porMil",
    );
    expect(
      hashBrasilComCat("AUTOMOVEL", "#/brasil?q=sul&ord=porMil", tipos),
    ).toBe("#/brasil?q=sul&ord=porMil&cat=automovel");
    expect(hashBrasilComCat("MOTOCICLETA", "#/brasil", tipos)).toBe(
      `#/brasil?${PARAM_CAT_BRASIL}=motocicleta`,
    );
  });

  it("sincronizarCatBrasil chama replaceState só quando muda", () => {
    const replaceState = vi.fn();
    const a = sincronizarCatBrasil("AUTOMOVEL", {
      hashAtual: "#/brasil",
      tipos,
      replaceState,
    });
    expect(a).toBe("#/brasil?cat=automovel");
    expect(replaceState).toHaveBeenCalledOnce();
    expect(replaceState.mock.calls[0]![2]).toBe("#/brasil?cat=automovel");

    replaceState.mockClear();
    const b = sincronizarCatBrasil("AUTOMOVEL", {
      hashAtual: "#/brasil?cat=automovel",
      tipos,
      replaceState,
    });
    expect(b).toBe("#/brasil?cat=automovel");
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe("KPIs e top UFs por categoria", () => {
  it("TOTAL: frota nacional e tipo predominante reais", () => {
    const k = calcularKpisCatBrasil(dados, "TOTAL", tipos);
    expect(k.frota).toBe(2650);
    expect(k.rotuloFrota).toBe("Frota total");
    expect(k.municipios).toBe(7);
    expect(k.rotuloTerciario).toBe("Municípios");
    expect(k.rotuloQuaternario).toBe("Tipo predominante");
    expect(k.valorQuaternarioHtml).toContain("Automóvel");
  });

  it("AUTOMOVEL: frota, % da frota e UF líder com dados reais", () => {
    // 500+200+250+300+80+100+60 = 1490
    const k = calcularKpisCatBrasil(dados, "AUTOMOVEL", tipos);
    expect(k.frota).toBe(1490);
    expect(k.rotuloFrota).toBe("Automóvel");
    expect(k.rotuloTerciario).toBe("% da frota");
    expect(k.valorTerciario).toMatch(/56/);
    expect(k.rotuloQuaternario).toBe("UF líder");
    expect(k.valorQuaternarioHtml).toContain("São Paulo");
    expect(k.valorQuaternarioHtml).toContain("#/estado/SP");
    // Todos os 7 municípios têm automóvel > 0
    expect(k.municipios).toBe(7);
  });

  it("totais e top UFs por MOTOCICLETA", () => {
    const totais = totaisUfPorCategoria(dados, "MOTOCICLETA");
    expect(totais.get("SP")).toBe(250);
    expect(totais.get("BA")).toBe(150);
    expect(totais.get("AM")).toBe(120);
    const top = topUfsPorCategoria(dados, "MOTOCICLETA", TOP_UFS_BRASIL);
    expect(top.map((t) => t.uf)).toEqual(["SP", "BA", "AM", "PR", "RJ"]);
    expect(top[0]!.qtd).toBe(250);
  });

  it("html dos KPIs usa tabular-nums e seletor tem pills + select SENATRAN", () => {
    const k = calcularKpisCatBrasil(dados, "CAMINHAO", tipos);
    const kpis = htmlKpisCatBrasil(k);
    expect(kpis).toContain("data-br-kpis");
    expect(kpis).toContain("br-cat-num");
    expect(kpis).toContain("Caminhão");

    const sel = htmlSeletorCatBrasil(dados.frota.colunas, tipos, "CAMINHAO");
    expect(sel).toContain('role="tablist"');
    expect(sel).toContain('aria-label="Categorias em destaque"');
    expect(sel).toContain("data-br-cat-select");
    expect(sel).toContain('aria-label="Todas as categorias de veículo"');
    expect(sel).toContain("br-cat-mais-rotulo");
    expect(sel).toContain("Mais categorias");
    // Caminhão fica no <select> (não nas pills de destaque).
    expect(sel).toContain('<option value="CAMINHAO"');
    expect(sel).toContain("selected");
    expect(sel).toContain('data-br-cat="TOTAL"');
    expect(sel).toContain('data-br-cat="AUTOMOVEL"');
    expect(sel).toContain("Automóvel");
    expect(sel).toContain("Motocicleta");
    expect(sel).not.toContain("Bonde");
  });

  it("seção distribuição traz cartograma e top UFs", () => {
    const html = htmlSecaoDistribuicaoUfBrasil(dados, "AUTOMOVEL", tipos);
    expect(html).toContain("Distribuição por UF");
    expect(html).toContain("data-br-cartograma");
    expect(html).toContain("data-cartouf");
    expect(html).toContain("data-br-top-ufs");
    expect(html).toContain("São Paulo");
    expect(html).toContain("#/estado/SP");
    expect(html).toContain("br-top-ufs-barra");
    expect(html).toContain('aria-hidden="true"');
  });

  it("htmlTopUfs lista vazia quando ninguém tem a categoria", () => {
    const vazio = htmlTopUfsBrasil([], "Bonde");
    expect(vazio).toContain("Nenhuma UF");
    expect(vazio).toContain("bonde");
  });

  it("htmlTopUfs preserva quantidades e links reais com barra", () => {
    const top = topUfsPorCategoria(dados, "MOTOCICLETA", 3);
    const html = htmlTopUfsBrasil(top, "Motocicleta");
    expect(html).toContain("250");
    expect(html).toContain("#/estado/SP");
    expect(html).toContain("#/estado/BA");
    expect(html).toContain("br-top-ufs-barra");
    expect(html).toContain("width:100.0%");
  });
});

describe("divulgação progressiva de tipos", () => {
  it("parte no limite e htmlComCatTiposMais só envolve quando há resto", () => {
    expect(LIMITE_CAT_TIPOS_VISIVEL).toBe(8);
    const itens = Array.from({ length: 10 }, (_, i) => i + 1);
    const { visiveis, resto } = partirCatTiposVisivel(itens);
    expect(visiveis).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(resto).toEqual([9, 10]);
    expect(partirCatTiposVisivel([1, 2, 3])).toEqual({
      visiveis: [1, 2, 3],
      resto: [],
    });

    expect(htmlComCatTiposMais("<p>a</p>", null, "Ver todos")).toBe("<p>a</p>");
    const com = htmlComCatTiposMais("<p>a</p>", "<p>b</p>", "Ver todos (10)");
    expect(com).toContain("br-cat-tipos-mais");
    expect(com).toContain("<summary>Ver todos (10)</summary>");
    expect(com).toContain("br-cat-tipos-mais-corpo");
    expect(com).toContain("<p>b</p>");
  });
});

describe("troca de categoria — KPIs + top UFs + URL (sem jsdom)", () => {
  it("TOTAL → AUTOMOVEL recalcula painel e sincroniza ?cat=", () => {
    const replaceState = vi.fn();
    const kTotal = calcularKpisCatBrasil(dados, "TOTAL", tipos);
    const kAuto = calcularKpisCatBrasil(dados, "AUTOMOVEL", tipos);

    expect(kTotal.frota).toBe(2650);
    expect(kAuto.frota).toBe(1490);
    expect(kTotal.rotuloQuaternario).toBe("Tipo predominante");
    expect(kAuto.rotuloQuaternario).toBe("UF líder");

    const htmlTotal = htmlKpisCatBrasil(kTotal);
    const htmlAuto = htmlKpisCatBrasil(kAuto);
    expect(htmlTotal).toContain("Frota total");
    expect(htmlAuto).toContain("Automóvel");
    expect(htmlAuto).toContain("1.490");
    expect(htmlAuto).toContain("% da frota");
    expect(htmlAuto).toContain("#/estado/SP");

    const topAuto = topUfsPorCategoria(dados, "AUTOMOVEL", 3);
    expect(topAuto.map((t) => t.uf)).toEqual(["SP", "PR", "RJ"]);
    expect(topAuto[0]!.qtd).toBe(700);

    const selAuto = htmlSeletorCatBrasil(
      dados.frota.colunas,
      tipos,
      "AUTOMOVEL",
    );
    expect(selAuto).toMatch(
      /data-br-cat="AUTOMOVEL"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-br-cat="AUTOMOVEL"/,
    );
    expect(selAuto).toMatch(
      /data-br-cat="TOTAL"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-br-cat="TOTAL"/,
    );
    expect(selAuto).toContain(
      '<option value="AUTOMOVEL" data-br-cat-slug="automovel" selected>',
    );

    const dist = htmlSecaoDistribuicaoUfBrasil(dados, "AUTOMOVEL", tipos);
    expect(dist).toContain('data-cartouf-uf="SP"');
    expect(dist).toContain('data-cartouf-qtd="700"');
    expect(dist).toContain("Top UFs · Automóvel");

    const hash = sincronizarCatBrasil("AUTOMOVEL", {
      hashAtual: "#/brasil?q=sul",
      tipos,
      replaceState,
    });
    expect(hash).toBe("#/brasil?q=sul&cat=automovel");
    expect(replaceState).toHaveBeenCalledTimes(1);
  });

  it("ligarSeletorCatBrasil não quebra com container mínimo", () => {
    const replaceState = vi.fn();
    vi.stubGlobal("location", { hash: "#/brasil" });
    vi.stubGlobal("history", { replaceState });

    const clickFns = new Set<EventListener>();
    const keyFns = new Set<EventListener>();
    const raiz = {
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener(tipo: string, fn: EventListener) {
        if (tipo === "click") clickFns.add(fn);
        if (tipo === "keydown") keyFns.add(fn);
      },
      removeEventListener(tipo: string, fn: EventListener) {
        if (tipo === "click") clickFns.delete(fn);
        if (tipo === "keydown") keyFns.delete(fn);
      },
      contains: () => false,
    };
    const ctrl = ligarSeletorCatBrasil(raiz as unknown as HTMLElement, dados, {
      colunaInicial: "TOTAL",
    });
    expect(ctrl.coluna()).toBe("TOTAL");
    expect(clickFns.size).toBe(1);
    ctrl.setColuna("MOTOCICLETA");
    // Sem nós de KPI/cartograma, só atualiza estado interno + URL.
    expect(ctrl.coluna()).toBe("MOTOCICLETA");
    expect(replaceState).toHaveBeenCalled();
    expect(String(replaceState.mock.calls.at(-1)?.[2])).toContain(
      "cat=motocicleta",
    );
    ctrl.destruir();
    expect(clickFns.size).toBe(0);
  });
});

describe("CSS isolado de #/brasil cat", () => {
  it("pagina-brasil-cat.css existe com tablist, 44px, print e reduced-motion", () => {
    const css = readFileSync(
      new URL("./pagina-brasil-cat.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(".br-cat-pill");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("overflow-x: auto");
  });

  it("pagina-brasil-cat-moderno.css cobre a11y, 360px, print e tabular-nums", () => {
    const css = readFileSync(
      new URL("./pagina-brasil-cat-moderno.css", import.meta.url),
      "utf8",
    );
    const cat = readFileSync(
      new URL("./pagina-brasil-cat.ts", import.meta.url),
      "utf8",
    );
    const pagina = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");

    expect(cat).toContain('import "./pagina-brasil-cat-moderno.css"');
    expect(cat).toContain("htmlBreadcrumbBrasil");
    expect(cat).toContain("data-br-breadcrumb");
    expect(pagina).toContain('import "./pagina-brasil-cat-moderno.css"');
    expect(pagina).toContain("htmlOrientacaoBrasil");
    expect(pagina).toContain("htmlDescobertaBrasil");
    expect(pagina).toContain("partirCatTiposVisivel");
    expect(pagina).toContain("htmlComCatTiposMais");
    expect(pagina).toContain("br-tipos-wrap");
    expect(main).not.toContain("pagina-brasil-cat-moderno");
    expect(style).not.toContain("pagina-brasil-cat-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);

    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain(".br-cat-tipos-mais");
    expect(css).toContain(".br-top-ufs-barra");
    expect(css).toContain(".br-cat-mais-select");
    expect(css).toContain("@media (max-width: 860px)");
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).not.toContain("@media (max-width: 720px)");
  });

  /** Corpo de um `@media (max-width: Npx)` (respeita chaves aninhadas). */
  function blocoMediaMaxWidth(fonte: string, px: number): string {
    const start = fonte.search(
      new RegExp(`@media\\s*\\(\\s*max-width:\\s*${px}px\\s*\\)`),
    );
    expect(start).toBeGreaterThan(-1);
    const open = fonte.indexOf("{", start);
    let depth = 0;
    for (let i = open; i < fonte.length; i++) {
      if (fonte[i] === "{") depth++;
      else if (fonte[i] === "}") {
        depth--;
        if (depth === 0) return fonte.slice(open + 1, i);
      }
    }
    throw new Error(`bloco @media (max-width: ${px}px) sem fechamento`);
  }

  it("em ≤860px, fileira de categorias faz wrap (não corta Utilitário)", () => {
    const css = readFileSync(
      new URL("./pagina-brasil-cat-moderno.css", import.meta.url),
      "utf8",
    );
    // Base ainda usa nowrap + scroll (desktop largo).
    const base = readFileSync(
      new URL("./pagina-brasil-cat.css", import.meta.url),
      "utf8",
    );
    expect(base).toMatch(/\.br-cat-seletor\s*\{[^}]*flex-wrap:\s*nowrap/);
    expect(base).toContain("overflow-x: auto");

    // mobile-polish (≤640px) força nowrap com body.em-pagina — vencer isso.
    const polish = readFileSync(
      new URL("./mobile-polish.css", import.meta.url),
      "utf8",
    );
    expect(polish).toMatch(
      /body\.em-pagina\s+\.br-cat-seletor[\s\S]*?flex-wrap:\s*nowrap/,
    );

    const tablet = blocoMediaMaxWidth(css, 860);
    expect(tablet).toMatch(/\.br-cat-seletor[\s\S]*?\{[^}]*flex-wrap:\s*wrap/);
    expect(tablet).toMatch(/\.br-cat-seletor[\s\S]*?\{[^}]*overflow-x:\s*clip/);
    expect(tablet).toMatch(/\.br-cat-seletor[\s\S]*?\{[^}]*mask-image:\s*none/);
    expect(tablet).toMatch(
      /\.br-cat-seletor[\s\S]*?\{[^}]*scroll-snap-type:\s*none/,
    );
    // Especificidade ≥ body.em-pagina (.br-moderno) .br-cat-seletor (vence polish).
    expect(tablet).toContain("body.em-pagina .br-cat-seletor");
    expect(tablet).toContain("body.em-pagina .br-moderno .br-cat-seletor");
    expect(tablet).toMatch(
      /body\.em-pagina\s+\.br-moderno\s+\.br-cat-seletor[\s\S]*?\{[^}]*flex-wrap:\s*wrap/,
    );
    expect(tablet).toMatch(
      /body\.em-pagina\s+\.br-moderno\s+\.br-cat-seletor[\s\S]*?\{[^}]*overflow-x:\s*clip/,
    );
    // Chips compactos (não blocos que preenchem a fileira).
    expect(tablet).toMatch(/\.br-cat-pill[\s\S]*?\{[^}]*flex:\s*0\s+0\s+auto/);
    expect(tablet).toContain("body.em-pagina .br-cat-pill");
    // Destaque inclui Utilitário como último pill — alvo do corte em 601–768.
    expect([...CAT_PILLS_DESTAQUE_BRASIL].at(-1)).toBe("UTILITARIO");
  });

  it("em ≤768px, .br-cat-seletor não usa flex-basis que vira altura dos chips", () => {
    const css = readFileSync(
      new URL("./pagina-brasil-cat-moderno.css", import.meta.url),
      "utf8",
    );
    expect(css).toMatch(/\.br-cat-seletor\s*\{[^}]*flex:\s*1\s+1\s+12rem/);
    const mobile = blocoMediaMaxWidth(css, 768);
    expect(mobile).toMatch(/\.br-cat-seletor\s*\{[^}]*flex:\s*0\s+0\s+auto/);
    expect(mobile).toMatch(/\.br-cat-seletor\s*\{[^}]*align-self:\s*stretch/);
    expect(mobile).toMatch(/\.br-cat-seletor\s*\{[^}]*height:\s*auto/);
    expect(mobile).toMatch(/\.br-cat-mais\s*\{[^}]*flex-direction:\s*row/);
    expect(mobile).toMatch(/\.br-cat-barra\s*\{[^}]*flex-direction:\s*column/);
  });

  it("pagina-brasil importa o módulo de categoria e brasil-moderno.css", () => {
    const src = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('from "./pagina-brasil-cat"');
    expect(src).toContain("ligarSeletorCatBrasil");
    expect(src).toContain("htmlSecaoDistribuicaoUfBrasil");
    expect(src).toContain('import "./brasil-moderno.css"');
  });
});
