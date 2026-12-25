import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import { HASH_DUELO } from "./duelo-sugestoes";
import {
  comClasseMaisAcoesMm,
  htmlAcoesHeroMmDetalhe,
  htmlAtalhoDuelarMaisAcoesMm,
  htmlHeroMmDetalhe,
  htmlKpisMmDetalhe,
  htmlMaisAcoesMm,
  htmlVoltarMmDetalhe,
  ID_MAIS_ACOES_MM,
  itemMaisAcoesMm,
  ligarMaisAcoesMm,
  ligarPaineisAcordeaoMm,
  ligarPaineisImpressaoMm,
  MIN_ITENS_FILTRO_RAPIDO_MM,
  modeloTopoElegivelDueloMm,
  painelMmDetalhe,
  SELETORES_PAINEIS_ACORDEAO_MM,
  secaoAbertaMmDetalhe,
  temFiltroRapidoMm,
} from "./mm-detalhe-ui";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const fonte = (arquivo: string) =>
  readFileSync(join(raiz, "src", arquivo), "utf8");

describe("mm-detalhe-ui builders", () => {
  it("monta menu Mais ações com popover e aria", () => {
    const html = htmlMaisAcoesMm([
      '<button type="button" class="copiar-link">Copiar resumo</button>',
    ]);
    expect(html).toContain("Mais ações");
    expect(html).toContain(`id="${ID_MAIS_ACOES_MM}"`);
    expect(html).toContain('popover="auto"');
    expect(html).toContain('aria-haspopup="true"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("data-mm-mais-acoes-btn");
    expect(itemMaisAcoesMm("")).toBe("");
  });

  it("KPIs usam dl e detalhe opcional", () => {
    const html = htmlKpisMmDetalhe([
      { rotulo: "Frota no Brasil", valor: "1.000" },
      { rotulo: "UF líder", valor: "SP", detalhe: "São Paulo · 30%" },
    ]);
    expect(html).toContain('aria-label="Indicadores"');
    expect(html).toContain("mm-detalhe-kpis");
    expect(html).toContain("Frota no Brasil");
    expect(html).toContain("mm-kpi-detalhe");
    expect(htmlKpisMmDetalhe([])).toBe("");
  });

  it("hero combina mídia, título compatível e ações", () => {
    const g = globalThis as unknown as {
      window?: { location: { pathname: string; search: string } };
    };
    const prev = g.window;
    g.window = { location: { pathname: "/quantos-carros/", search: "" } };
    try {
      const html = htmlHeroMmDetalhe({
        tituloHtml: "Fiat",
        subtituloHtml: "Marca · dados de teste",
        mediaHtml: '<div class="foto-modelo-espaco" hidden></div>',
        acoesHtml: htmlAcoesHeroMmDetalhe({
          principais: [
            '<button type="button" class="mun-acao">Favoritar</button>',
          ],
          secundarias: ['<button type="button">Imprimir</button>'],
        }),
      });
      expect(html).toContain("mm-detalhe-hero");
      expect(html).toContain("mm-detalhe-hero-fino");
      expect(html).toContain("municipio-titulo");
      expect(html).toContain("municipio-sub");
      expect(html).toContain("foto-modelo-espaco");
      expect(html).toContain("Mais ações");
      expect(htmlVoltarMmDetalhe()).toContain("data-voltar");
    } finally {
      if (prev === undefined) delete g.window;
      else g.window = prev;
    }
  });

  it("painéis details e seção aberta", () => {
    const painel = painelMmDetalhe(
      "mm-geo",
      "Distribuição por região e estado",
      "Tabelas",
      '<section class="secao"><h3>Por estado</h3><p>ok</p></section>',
    );
    expect(painel).toContain("<details");
    expect(painel).toContain('id="mm-geo"');
    expect(painel).toContain("mm-painel-resumo");
    expect(painel).toContain("mm-detalhe-cartao");
    expect(painel).not.toContain(" open");
    expect(painelMmDetalhe("x", "T", "", "<p>y</p>", true)).toContain(" open");
    expect(painelMmDetalhe("x", "T", "", "  ")).toBe("");
    expect(secaoAbertaMmDetalhe("mm-aberta", "<section>a</section>")).toContain(
      "mm-secao-aberta",
    );
  });

  it("comClasseMaisAcoesMm marca controles reutilizados", () => {
    expect(comClasseMaisAcoesMm('class="copiar-link"')).toContain(
      "mm-mais-acoes-ctrl",
    );
    expect(comClasseMaisAcoesMm('class="copiar-link btn"')).toContain(
      "mm-mais-acoes-ctrl",
    );
  });
});

describe("ligarMaisAcoesMm fallback", () => {
  it("alterna, fecha com Escape e clique fora sem Popover API", () => {
    const btnListeners = new Map<string, EventListener[]>();
    const docListeners = new Map<string, EventListener[]>();

    const menu = {
      hidden: true as boolean,
      style: {} as Record<string, string>,
      offsetWidth: 200,
      offsetHeight: 100,
      contains: () => false,
      showPopover: undefined as undefined,
      addEventListener: vi.fn(),
      removeAttribute: vi.fn(),
      matches: () => false,
    };

    const btn = {
      dataset: {} as Record<string, string>,
      attrs: { "aria-expanded": "false" } as Record<string, string>,
      setAttribute(n: string, v: string) {
        this.attrs[n] = v;
      },
      getAttribute(n: string) {
        return this.attrs[n] ?? null;
      },
      removeAttribute: vi.fn(),
      getBoundingClientRect: () => ({
        bottom: 40,
        left: 10,
        top: 10,
        right: 80,
        width: 70,
        height: 30,
      }),
      contains: () => false,
      focus: vi.fn(),
      addEventListener(tipo: string, fn: EventListener) {
        const arr = btnListeners.get(tipo) ?? [];
        arr.push(fn);
        btnListeners.set(tipo, arr);
      },
    };

    const container = {
      querySelector(sel: string) {
        if (sel === "[data-mm-mais-acoes-btn]") return btn;
        if (sel === "[data-mm-mais-acoes]") return menu;
        return null;
      },
    };

    const g = globalThis as unknown as {
      document: Document;
      window?: { innerHeight: number; innerWidth: number };
      CSS?: { supports: (...args: string[]) => boolean };
    };
    const prevDoc = g.document;
    const prevWin = g.window;
    const prevCss = g.CSS;
    g.document = {
      addEventListener(tipo: string, fn: EventListener) {
        const arr = docListeners.get(tipo) ?? [];
        arr.push(fn);
        docListeners.set(tipo, arr);
      },
    } as unknown as Document;
    g.window = { innerHeight: 800, innerWidth: 1200 };
    g.CSS = { supports: () => false };

    try {
      ligarMaisAcoesMm(container as unknown as HTMLElement);
      expect(btn.dataset.mmMaisLigado).toBe("1");
      expect(menu.hidden).toBe(true);

      const clickBtn = btnListeners.get("click")![0]!;
      clickBtn({
        preventDefault() {},
        stopPropagation() {},
      } as unknown as Event);
      expect(menu.hidden).toBe(false);
      expect(btn.attrs["aria-expanded"]).toBe("true");

      for (const fn of docListeners.get("keydown") ?? []) {
        fn({ key: "Escape", preventDefault() {} } as KeyboardEvent);
      }
      expect(menu.hidden).toBe(true);

      clickBtn({
        preventDefault() {},
        stopPropagation() {},
      } as unknown as Event);
      for (const fn of docListeners.get("pointerdown") ?? []) {
        fn({ target: {} } as PointerEvent);
      }
      expect(menu.hidden).toBe(true);
    } finally {
      g.document = prevDoc;
      if (prevWin === undefined) delete g.window;
      else g.window = prevWin;
      if (prevCss === undefined) delete g.CSS;
      else g.CSS = prevCss;
    }
  });
});

describe("filtro rápido e Duelar em Mais ações", () => {
  it("só mostra filtro com mais de 8 itens", () => {
    expect(MIN_ITENS_FILTRO_RAPIDO_MM).toBe(9);
    expect(temFiltroRapidoMm(8)).toBe(false);
    expect(temFiltroRapidoMm(9)).toBe(true);
  });

  it("escolhe o topo elegível excluindo Sem modelo informado", () => {
    const topo = modeloTopoElegivelDueloMm([
      {
        slug: SLUG_SEM_MODELO_INFORMADO,
        nome: NOME_SEM_MODELO_INFORMADO,
        total: 999,
      },
      { slug: "uno", nome: "Uno", total: 100 },
      { slug: "argo", nome: "Argo", total: 80 },
    ]);
    expect(topo?.slug).toBe("uno");
    expect(
      modeloTopoElegivelDueloMm([
        {
          slug: SLUG_SEM_MODELO_INFORMADO,
          nome: NOME_SEM_MODELO_INFORMADO,
          total: 1,
        },
      ]),
    ).toBeNull();
  });

  it("atalho Duelar usa o hash real do Duelo", () => {
    const html = htmlAtalhoDuelarMaisAcoesMm({
      marcaSlug: "fiat",
      modeloSlug: "uno",
      modeloNome: "Uno",
    });
    expect(HASH_DUELO).toBe("#/comparar/modelos");
    expect(html).toContain(">Duelar<");
    expect(html).toContain("data-mm-duelar");
    expect(html).toContain(`${HASH_DUELO}?itens=fiat/uno`);
    expect(
      htmlAtalhoDuelarMaisAcoesMm({
        marcaSlug: "fiat",
        modeloSlug: SLUG_SEM_MODELO_INFORMADO,
        modeloNome: NOME_SEM_MODELO_INFORMADO,
      }),
    ).toBe("");
  });
});

describe("integração pagina-mm + css isolado", () => {
  it("pagina-mm importa mm-detalhe-ui e usa painéis / Mais ações / Duelar", () => {
    const pagina = fonte("pagina-mm.ts");
    expect(pagina).toContain('from "./mm-detalhe-ui"');
    expect(pagina).toContain("htmlHeroMmDetalhe");
    expect(pagina).toContain("htmlKpisMmDetalhe");
    expect(pagina).toContain("htmlAcoesHeroMmDetalhe");
    expect(pagina).toContain("painelMmDetalhe");
    expect(pagina).toContain("ligarMaisAcoesMm");
    expect(pagina).toContain("ligarPaineisImpressaoMm");
    expect(pagina).toContain("Mais ações");
    expect(pagina).toContain("htmlAtalhoDuelarMaisAcoesMm");
    expect(pagina).toContain("modeloTopoElegivelDueloMm");
    expect(pagina).toContain("temFiltroRapidoCidadesMM");
    expect(pagina).toContain("htmlFiltroRapidoBuscaCidadesMM");
  });

  it("% do total das regiões usa pct (piso < 0,1%), sem pctRegiao local", () => {
    const pagina = fonte("pagina-mm.ts");
    expect(pagina).toContain("pct(r.pct, 1)");
    expect(pagina).not.toMatch(/const pctRegiao\s*=/);
    expect(pagina).not.toContain("pctRegiao.format");
  });

  it("css dedicado existe e cobre print / mobile / filtro rápido", () => {
    const css = fonte("mm-detalhe-ui.css");
    expect(css).toContain(".mm-detalhe-kpis");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("@media print");
    expect(css).toContain(".mm-mais-acoes");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain(".mm-filtro-rapido");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain('[data-tema="escuro"]');
    expect(css).toContain("--mm-ui-hairline");
    expect(css).toContain("--mm-ui-anel");
    expect(css).toContain("--ds-card-sombra");
    expect(css).toContain("foto-modelo-espaco");
    expect(css).toContain("border: 1px dashed");
    expect(css).toMatch(/\.mm-detalhe-voltar a:focus-visible/);
    expect(css).toMatch(/\.mm-kpi-valor a:focus-visible/);
    expect(css).toMatch(/\.mm-detalhe-acoes[\s\S]*:focus-visible/);
    expect(css).toMatch(
      /@supports \(anchor-name: --mm-mais\)[\s\S]*position-anchor:\s*--mm-mais/,
    );
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*flex-direction:\s*column/,
    );
    expect(fonte("mm-detalhe-ui.ts")).toContain('import "./mm-detalhe-ui.css"');
    expect(fonte("mm-detalhe-ui.ts")).toContain(
      'import "./mm-podio-moderno.css"',
    );
    expect(fonte("mm-detalhe-ui.ts")).toContain(
      'import "./mm-detalhe-moderno.css"',
    );
  });

  it("mm-podio-moderno reforça a11y do detalhe (escuro, 360px, print)", () => {
    const css = fonte("mm-podio-moderno.css");
    expect(css).toContain(".mm-detalhe");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*\.mm-detalhe \.mm-mais-acoes/);
    expect(css).toMatch(/\.mm-detalhe \.mm-detalhe-voltar a:focus-visible/);
  });

  it("mm-detalhe-moderno cobre cartões, geo, a11y e print", () => {
    const css = fonte("mm-detalhe-moderno.css");
    expect(css).toContain(".mm-detalhe-cartao");
    expect(css).toContain("[data-mm-reg-secao]");
    expect(css).toContain("[data-mm-uf-secao]");
    expect(css).toContain(".mm-modelo-regioes");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(/@media print[\s\S]*\.mm-modelo-regioes-atalhos/);
    expect(fonte("mm-detalhe-ui.ts")).not.toContain('import "./style.css"');
    expect(fonte("main.ts")).not.toContain("mm-detalhe-moderno");
    expect(fonte("style.css")).not.toContain("mm-detalhe-moderno");
  });
});

describe("acordeão de painéis (divulgação progressiva)", () => {
  it("fecha irmãos ao abrir um painel e respeita impressão", () => {
    expect(SELETORES_PAINEIS_ACORDEAO_MM).toContain("details.mm-painel");
    expect(SELETORES_PAINEIS_ACORDEAO_MM).toContain("details.lista-completa");

    const listeners = new Map<HTMLDetailsElement, EventListener[]>();
    const makeDet = (open = false) => {
      const det = {
        open,
        addEventListener(tipo: string, fn: EventListener) {
          if (tipo !== "toggle") return;
          const arr = listeners.get(det as unknown as HTMLDetailsElement) ?? [];
          arr.push(fn);
          listeners.set(det as unknown as HTMLDetailsElement, arr);
        },
        matches(sel: string) {
          return sel.includes("mm-painel");
        },
        contains() {
          return false;
        },
      };
      return det as unknown as HTMLDetailsElement;
    };

    const a = makeDet(false);
    const b = makeDet(true);
    const dets = [a, b];
    const container = {
      dataset: {} as Record<string, string>,
      querySelectorAll(sel: string) {
        if (sel.includes("mm-painel")) return dets;
        return [];
      },
    } as unknown as HTMLElement;

    const g = globalThis as unknown as {
      window?: { matchMedia?: (q: string) => { matches: boolean } };
    };
    const prevWin = g.window;
    g.window = { matchMedia: () => ({ matches: false }) };

    try {
      ligarPaineisAcordeaoMm(container);
      expect(container.dataset.mmAcordeaoLigado).toBe("1");
      // Idempotente.
      ligarPaineisAcordeaoMm(container);

      a.open = true;
      for (const fn of listeners.get(a) ?? []) fn({} as Event);
      expect(b.open).toBe(false);

      // Durante impressão, não fecha irmãos.
      container.dataset.mmImprimindo = "1";
      b.open = true;
      a.open = true;
      for (const fn of listeners.get(a) ?? []) fn({} as Event);
      expect(b.open).toBe(true);
    } finally {
      if (prevWin === undefined) delete g.window;
      else g.window = prevWin;
    }
  });

  it("não fecha o painel pai ao abrir lista-completa aninhada", () => {
    const listeners = new Map<HTMLDetailsElement, EventListener[]>();
    const makeDet = (open: boolean) => {
      const det = {
        open,
        addEventListener(tipo: string, fn: EventListener) {
          if (tipo !== "toggle") return;
          const arr = listeners.get(det as unknown as HTMLDetailsElement) ?? [];
          arr.push(fn);
          listeners.set(det as unknown as HTMLDetailsElement, arr);
        },
        contains() {
          return false;
        },
      };
      return det as unknown as HTMLDetailsElement;
    };

    const painel = makeDet(true);
    const lista = makeDet(false);
    // pai contém filho; filho não contém pai.
    (
      painel as unknown as { contains: (o: HTMLDetailsElement) => boolean }
    ).contains = (o) => o === lista;
    (
      lista as unknown as { contains: (o: HTMLDetailsElement) => boolean }
    ).contains = () => false;

    const outroPainel = makeDet(true);
    (
      outroPainel as unknown as { contains: (o: HTMLDetailsElement) => boolean }
    ).contains = () => false;

    const dets = [painel, lista, outroPainel];
    const container = {
      dataset: {} as Record<string, string>,
      querySelectorAll() {
        return dets;
      },
    } as unknown as HTMLElement;

    const g = globalThis as unknown as {
      window?: { matchMedia?: (q: string) => { matches: boolean } };
    };
    const prevWin = g.window;
    g.window = { matchMedia: () => ({ matches: false }) };

    try {
      ligarPaineisAcordeaoMm(container);
      lista.open = true;
      for (const fn of listeners.get(lista) ?? []) fn({} as Event);
      // Pai permanece aberto (ancestro); irmão fecha.
      expect(painel.open).toBe(true);
      expect(outroPainel.open).toBe(false);
    } finally {
      if (prevWin === undefined) delete g.window;
      else g.window = prevWin;
    }
  });

  it("ligarPaineisImpressaoMm liga o acordeão", () => {
    const listeners = new Map<string, EventListener[]>();
    const container = {
      dataset: {} as Record<string, string>,
      querySelectorAll() {
        return [];
      },
    } as unknown as HTMLElement;

    const winMock = {
      matchMedia: () => ({
        matches: false,
        addEventListener(tipo: string, fn: EventListener) {
          const arr = listeners.get(`mql:${tipo}`) ?? [];
          arr.push(fn);
          listeners.set(`mql:${tipo}`, arr);
        },
        addListener(fn: EventListener) {
          const arr = listeners.get("mql:change") ?? [];
          arr.push(fn);
          listeners.set("mql:change", arr);
        },
      }),
      addEventListener(tipo: string, fn: EventListener) {
        const arr = listeners.get(tipo) ?? [];
        arr.push(fn);
        listeners.set(tipo, arr);
      },
    };

    const g = globalThis as unknown as { window?: typeof winMock };
    const prevWin = g.window;
    g.window = winMock;
    try {
      ligarPaineisImpressaoMm(container);
      expect(container.dataset.mmAcordeaoLigado).toBe("1");
      expect(listeners.has("beforeprint")).toBe(true);
      expect(listeners.has("afterprint")).toBe(true);
    } finally {
      if (prevWin === undefined) delete g.window;
      else g.window = prevWin;
    }
  });
});
