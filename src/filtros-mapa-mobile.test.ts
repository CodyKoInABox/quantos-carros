import { afterEach, describe, expect, it, vi } from "vitest";
import {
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

    return {
      ctrl,
      attrs,
      botaoAbrir,
      cliqueAbrir,
      cliqueFechar,
      badge,
      resumo,
      get aberto() {
        return aberto;
      },
    };
  }

  it("configura aria-controls e aria-expanded=false no início", () => {
    const { attrs } = montar();
    expect(attrs.get("aria-controls")).toBe(ID_FILTROS_MAPA_PAINEL);
    expect(attrs.get("aria-expanded")).toBe("false");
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

  it("não abre no desktop; sincronizarViewport fecha se estava aberto", () => {
    let mobile = true;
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
      addEventListener(tipo: string, fn: EventListener) {
        const lista = listeners.get(tipo) ?? [];
        lista.push(fn);
        listeners.set(tipo, lista);
      },
      removeEventListener: vi.fn(),
      querySelector: () => null,
    };
    const ctrl = ligarFiltrosMapaMobile({
      dialog: dialog as never,
      botaoAbrir: botaoAbrir as never,
      ehMobile: () => mobile,
    });
    ctrl.abrir();
    expect(ctrl.aberta()).toBe(true);
    mobile = false;
    ctrl.sincronizarViewport();
    expect(ctrl.aberta()).toBe(false);
    expect(attrs.get("aria-expanded")).toBe("false");
    ctrl.abrir();
    expect(ctrl.aberta()).toBe(false);
  });

  it("atualiza badge, resumo e aria-label com filtros ativos", () => {
    const { ctrl, badge, resumo, attrs } = montar();
    ctrl.atualizarResumo(base());
    expect(badge.hidden).toBe(true);
    expect(resumo.hidden).toBe(true);
    expect(attrs.get("aria-label")).toBe(ROTULO_FILTROS_MAPA);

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
  });
});
