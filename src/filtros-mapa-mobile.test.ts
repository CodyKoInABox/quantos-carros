import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ATTR_FILTROS_ATIVOS,
  ID_FILTROS_MAPA_PAINEL,
  QUERY_FILTROS_MOBILE,
  ROTULO_FILTROS_MAPA,
  contarFiltrosAtivos,
  ligarFiltrosMapaMobile,
  listarFiltrosAtivos,
  textoResumoFiltros,
  viewportFiltrosMobile,
  type EstadoFiltrosMapa,
} from "./filtros-mapa-mobile";
import { PERIODO_ATUAL } from "./linha-tempo";
import { SELECAO_PADRAO } from "./selecao";

const dir = dirname(fileURLToPath(import.meta.url));
const cssModerno = () =>
  readFileSync(join(dir, "mapa-mobile-moderno.css"), "utf8");
const fonteModulo = () =>
  readFileSync(join(dir, "filtros-mapa-mobile.ts"), "utf8");

const base = (): EstadoFiltrosMapa => ({
  selecao: { ...SELECAO_PADRAO },
  periodo: PERIODO_ATUAL,
  foco: null,
});

describe("listarFiltrosAtivos / contar / resumo", () => {
  it("sem filtros retorna lista vazia e resumo vazio", () => {
    const e = base();
    expect(listarFiltrosAtivos(e)).toEqual([]);
    expect(contarFiltrosAtivos(e)).toBe(0);
    expect(textoResumoFiltros(e)).toBe("");
  });

  it("conta tipo, métrica, período e foco", () => {
    const e: EstadoFiltrosMapa = {
      selecao: {
        tipo: "AUTOMOVEL",
        metrica: "por1000",
        veiculo: null,
        dimensao: null,
      },
      periodo: { modo: "crescimento", de: "2013-12" },
      foco: { tipo: "uf", uf: "SP" },
    };
    const ids = listarFiltrosAtivos(e).map((i) => i.id);
    expect(ids).toEqual(["tipo", "metrica", "periodo", "foco"]);
    expect(contarFiltrosAtivos(e)).toBe(4);
    expect(textoResumoFiltros(e)).toBe("4 filtros ativos");
  });

  it("marca/modelo tem prioridade sobre tipo; resumo com até 2 itens", () => {
    const e: EstadoFiltrosMapa = {
      selecao: {
        tipo: "TOTAL",
        metrica: "pct",
        veiculo: { marca: "fiat", modelo: "uno" },
        dimensao: null,
      },
      periodo: PERIODO_ATUAL,
      foco: null,
    };
    const itens = listarFiltrosAtivos(e);
    expect(itens.map((i) => i.id)).toEqual(["veiculo", "metrica"]);
    expect(itens[0]!.rotulo).toContain("fiat/uno");
    expect(textoResumoFiltros(e)).toContain("% da frota");
    expect(textoResumoFiltros(e)).toContain("·");
  });

  it("dimensão aparece no lugar do tipo", () => {
    const e: EstadoFiltrosMapa = {
      selecao: {
        tipo: "TOTAL",
        metrica: "total",
        veiculo: null,
        dimensao: { dim: "cor", valor: "vermelha" },
      },
      periodo: { modo: "mes", mes: "2020-12" },
      foco: { tipo: "regiao", slug: "sudeste" },
    };
    const ids = listarFiltrosAtivos(e).map((i) => i.id);
    expect(ids).toEqual(["dimensao", "periodo", "foco"]);
    expect(textoResumoFiltros(e)).toBe("3 filtros ativos");
  });
});

describe("viewportFiltrosMobile", () => {
  it("usa a consulta injetada", () => {
    expect(viewportFiltrosMobile(() => true)).toBe(true);
    expect(viewportFiltrosMobile(() => false)).toBe(false);
  });

  it("exporta a query alinhada ao CSS", () => {
    expect(QUERY_FILTROS_MOBILE).toBe("(max-width: 600px)");
  });
});

describe("ligarFiltrosMapaMobile", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function montar(mobile = true) {
    const attrs = new Map<string, string>();
    const botaoAbrir = {
      hidden: false,
      textContent: ROTULO_FILTROS_MAPA,
      setAttribute(nome: string, valor: string) {
        attrs.set(nome, valor);
      },
      getAttribute(nome: string) {
        return attrs.get(nome) ?? null;
      },
      addEventListener: vi.fn(),
      focus: vi.fn(),
      querySelector: () => null,
    };
    const botaoFechar = {
      hidden: false,
      textContent: "×",
      setAttribute: vi.fn(),
      getAttribute: () => null,
      addEventListener: vi.fn(),
      focus: vi.fn(),
      querySelector: () => null,
    };
    let aberto = false;
    const listeners = new Map<string, EventListener[]>();
    const dialog = {
      get open() {
        return aberto;
      },
      showModal() {
        aberto = true;
      },
      close() {
        aberto = false;
        for (const fn of listeners.get("close") ?? []) {
          fn(new Event("close"));
        }
      },
      getBoundingClientRect() {
        return {
          left: 0,
          right: 100,
          top: 50,
          bottom: 200,
          width: 100,
          height: 150,
          x: 0,
          y: 50,
          toJSON() {
            return {};
          },
        } as DOMRect;
      },
      addEventListener(tipo: string, fn: EventListener) {
        const lista = listeners.get(tipo) ?? [];
        lista.push(fn);
        listeners.set(tipo, lista);
      },
      removeEventListener: vi.fn(),
      querySelector: () => null,
    };
    const badge = { hidden: true, textContent: "" as string | null };
    const resumo = { hidden: true, textContent: "" as string | null };

    const ctrl = ligarFiltrosMapaMobile({
      dialog: dialog as never,
      botaoAbrir: botaoAbrir as never,
      botaoFechar: botaoFechar as never,
      badge,
      resumo,
      ehMobile: () => mobile,
    });

    const cliqueAbrir = (
      botaoAbrir.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "click")?.[1] as () => void;
    const cliqueFechar = (
      botaoFechar.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "click")?.[1] as () => void;

    const dispararEscape = () => {
      const fns = listeners.get("keydown") ?? [];
      const ev = {
        key: "Escape",
        preventDefault() {},
      } as unknown as KeyboardEvent;
      for (const fn of fns) fn(ev);
    };

    return {
      ctrl,
      attrs,
      botaoAbrir,
      cliqueAbrir,
      cliqueFechar,
      badge,
      resumo,
      dispararEscape,
      get aberto() {
        return aberto;
      },
    };
  }

  it("configura aria-controls, aria-expanded e data-filtros-ativos no início", () => {
    const { attrs } = montar();
    expect(attrs.get("aria-controls")).toBe(ID_FILTROS_MAPA_PAINEL);
    expect(attrs.get("aria-expanded")).toBe("false");
    expect(attrs.get(ATTR_FILTROS_ATIVOS)).toBe("false");
  });

  it("abre e fecha a gaveta no mobile com aria-expanded", () => {
    const { ctrl, attrs, cliqueAbrir, cliqueFechar } = montar(true);
    expect(ctrl.aberta()).toBe(false);
    cliqueAbrir();
    expect(ctrl.aberta()).toBe(true);
    expect(attrs.get("aria-expanded")).toBe("true");
    cliqueFechar();
    expect(ctrl.aberta()).toBe(false);
    expect(attrs.get("aria-expanded")).toBe("false");
  });

  it("fecha com Escape e devolve o foco ao botão Abrir", () => {
    const { ctrl, attrs, cliqueAbrir, dispararEscape, botaoAbrir } =
      montar(true);
    cliqueAbrir();
    expect(ctrl.aberta()).toBe(true);
    dispararEscape();
    expect(ctrl.aberta()).toBe(false);
    expect(attrs.get("aria-expanded")).toBe("false");
    expect(botaoAbrir.focus).toHaveBeenCalled();
  });

  it("chama aoAbrir ao abrir a gaveta (uma vez por abertura)", () => {
    const aoAbrir = vi.fn();
    const attrs = new Map<string, string>();
    const botaoAbrir = {
      hidden: false,
      textContent: ROTULO_FILTROS_MAPA,
      setAttribute(nome: string, valor: string) {
        attrs.set(nome, valor);
      },
      getAttribute(nome: string) {
        return attrs.get(nome) ?? null;
      },
      addEventListener: vi.fn(),
      focus: vi.fn(),
      querySelector: () => null,
    };
    let aberto = false;
    const dialog = {
      get open() {
        return aberto;
      },
      showModal() {
        aberto = true;
      },
      close() {
        aberto = false;
      },
      getBoundingClientRect() {
        return {
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          width: 0,
          height: 0,
          x: 0,
          y: 0,
          toJSON() {
            return {};
          },
        } as DOMRect;
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      querySelector: () => null,
    };
    const ctrl = ligarFiltrosMapaMobile({
      dialog: dialog as never,
      botaoAbrir: botaoAbrir as never,
      ehMobile: () => true,
      aoAbrir,
    });
    ctrl.abrir();
    expect(aoAbrir).toHaveBeenCalledTimes(1);
    ctrl.abrir();
    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });

  it("alterna pelo mesmo botão Abrir e devolve o foco ao fechar", () => {
    const { ctrl, cliqueAbrir, botaoAbrir, attrs } = montar(true);
    cliqueAbrir();
    expect(ctrl.aberta()).toBe(true);
    cliqueAbrir();
    expect(ctrl.aberta()).toBe(false);
    expect(attrs.get("aria-expanded")).toBe("false");
    expect(botaoAbrir.focus).toHaveBeenCalled();
  });

  it("abre também no desktop (painel modal sob demanda)", () => {
    const { ctrl, attrs, cliqueAbrir } = montar(false);
    expect(ctrl.aberta()).toBe(false);
    cliqueAbrir();
    expect(ctrl.aberta()).toBe(true);
    expect(attrs.get("aria-expanded")).toBe("true");
    ctrl.sincronizarViewport();
    expect(ctrl.aberta()).toBe(true);
    expect(attrs.get("aria-expanded")).toBe("true");
    cliqueAbrir();
    expect(ctrl.aberta()).toBe(false);
  });

  it("atualiza badge, resumo, aria-label e data-filtros-ativos", () => {
    const { ctrl, badge, resumo, attrs } = montar();
    ctrl.atualizarResumo(base());
    expect(badge.hidden).toBe(true);
    expect(resumo.hidden).toBe(true);
    expect(attrs.get("aria-label")).toBe(ROTULO_FILTROS_MAPA);
    expect(attrs.get(ATTR_FILTROS_ATIVOS)).toBe("false");

    ctrl.atualizarResumo({
      selecao: {
        tipo: "MOTOCICLETA",
        metrica: "pct",
        veiculo: null,
        dimensao: null,
      },
      periodo: PERIODO_ATUAL,
      foco: { tipo: "uf", uf: "RJ" },
    });
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toBe("3");
    expect(resumo.hidden).toBe(false);
    expect(resumo.textContent).toBe("3 filtros ativos");
    expect(attrs.get("aria-label")).toBe(`${ROTULO_FILTROS_MAPA}, 3 ativos`);
    expect(attrs.get(ATTR_FILTROS_ATIVOS)).toBe("true");
  });
});

describe("mapa-mobile-moderno.css (filtros)", () => {
  it("é importado pelo módulo de filtros, não por main/style", () => {
    expect(fonteModulo()).toContain('import "./mapa-mobile-moderno.css"');
    expect(fonteModulo()).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(fonteModulo()).toContain(
      'import "./filtros-popover-home-moderno.css"',
    );
    const main = readFileSync(join(dir, "main.ts"), "utf8");
    const style = readFileSync(join(dir, "style.css"), "utf8");
    expect(main).not.toContain('import "./mapa-mobile-moderno.css"');
    expect(main).not.toContain("mapa-mobile-ux-moderno");
    expect(main).not.toContain("filtros-popover-home-moderno");
    expect(style).not.toContain("mapa-mobile-moderno");
    expect(style).not.toContain("mapa-mobile-ux-moderno");
    expect(style).not.toContain("filtros-popover-home-moderno");
  });

  it("cobre botão ≥44px, badge, safe-area, reduced-motion e print", () => {
    const css = cssModerno();
    expect(css).toContain(".filtros-mapa-abrir");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("min-width: 44px");
    expect(css).toContain("data-filtros-ativos");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain("--altura-nav-mobile");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(/@media print[\s\S]*\.filtros-mapa-abrir/);
    expect(css).toContain("overflow-x: clip");
  });
});
