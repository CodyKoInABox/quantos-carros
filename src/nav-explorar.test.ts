import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ID_NAV_EXPLORAR_MENU,
  PAGINAS_NAV_EXPLORAR,
  ROTULO_NAV_EXPLORAR,
  ligarNavExplorar,
  paginaNoMenuExplorar,
} from "./nav-explorar";

describe("ligarNavExplorar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function montar() {
    const attrsBotao = new Map<string, string>();
    const botao = {
      attrs: attrsBotao,
      setAttribute(nome: string, valor: string) {
        attrsBotao.set(nome, valor);
      },
      getAttribute(nome: string) {
        return attrsBotao.get(nome) ?? null;
      },
      addEventListener: vi.fn(),
      focus: vi.fn(),
      contains: (no: Node | null) => no === (botao as unknown as Node),
    };

    let hidden: boolean | string = true;
    const attrsMenu = new Map<string, string>();
    const links = [
      {
        dataset: { nav: "exclusivos" },
        focus: vi.fn(),
        addEventListener: vi.fn(),
      },
      {
        dataset: { nav: "comparar" },
        focus: vi.fn(),
        addEventListener: vi.fn(),
      },
      {
        dataset: { nav: "favoritos" },
        focus: vi.fn(),
        addEventListener: vi.fn(),
      },
      {
        dataset: { nav: "sobre" },
        focus: vi.fn(),
        addEventListener: vi.fn(),
      },
    ];
    const menu = {
      get hidden() {
        return hidden;
      },
      set hidden(v: boolean | string) {
        hidden = v;
      },
      setAttribute(nome: string, valor: string) {
        attrsMenu.set(nome, valor);
      },
      querySelectorAll: () => links,
      contains: (no: Node | null) =>
        links.includes(no as unknown as (typeof links)[number]),
      addEventListener: vi.fn(),
    };

    const docListeners = new Map<string, EventListener[]>();
    const doc = {
      activeElement: null as Element | null,
      addEventListener(tipo: string, fn: EventListener) {
        const lista = docListeners.get(tipo) ?? [];
        lista.push(fn);
        docListeners.set(tipo, lista);
      },
    };

    const ctrl = ligarNavExplorar({
      botao: botao as never,
      menu: menu as never,
      doc: doc as never,
    });

    const clique = (
      botao.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "click")?.[1] as (ev: Event) => void;

    return {
      ctrl,
      botao,
      menu,
      attrsBotao,
      attrsMenu,
      links,
      clique,
      docListeners,
    };
  }

  it("configura aria e começa fechado", () => {
    const { attrsBotao, attrsMenu, menu } = montar();
    expect(attrsBotao.get("aria-controls")).toBe(ID_NAV_EXPLORAR_MENU);
    expect(attrsBotao.get("aria-haspopup")).toBe("menu");
    expect(attrsBotao.get("aria-expanded")).toBe("false");
    expect(attrsMenu.get("aria-hidden")).toBe("true");
    expect(menu.hidden).toBe(true);
    expect(ROTULO_NAV_EXPLORAR).toBe("Explorar");
  });

  it("alterna aberto/fechado no clique", () => {
    const { ctrl, clique, attrsBotao, attrsMenu, menu } = montar();
    clique({ preventDefault() {}, stopPropagation() {} } as Event);
    expect(ctrl.aberto()).toBe(true);
    expect(attrsBotao.get("aria-expanded")).toBe("true");
    expect(attrsMenu.get("aria-hidden")).toBe("false");
    expect(menu.hidden).toBe(false);

    clique({ preventDefault() {}, stopPropagation() {} } as Event);
    expect(ctrl.aberto()).toBe(false);
    expect(attrsBotao.get("aria-expanded")).toBe("false");
    expect(attrsMenu.get("aria-hidden")).toBe("true");
    expect(menu.hidden).toBe(true);
  });

  it("Esc no documento fecha e devolve o foco ao botão", () => {
    const { ctrl, botao, docListeners } = montar();
    ctrl.abrir();
    expect(ctrl.aberto()).toBe(true);
    const keydown = docListeners.get("keydown")?.[0] as
      ((ev: KeyboardEvent) => void) | undefined;
    expect(keydown).toBeTypeOf("function");
    keydown!({
      key: "Escape",
      preventDefault() {},
    } as KeyboardEvent);
    expect(ctrl.aberto()).toBe(false);
    expect(botao.focus).toHaveBeenCalled();
  });

  it("Esc no menu fecha e devolve o foco ao botão", () => {
    const { ctrl, botao, menu } = montar();
    ctrl.abrir();
    const keydown = (
      menu.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "keydown")?.[1] as
      ((ev: KeyboardEvent) => void) | undefined;
    expect(keydown).toBeTypeOf("function");
    keydown!({
      key: "Escape",
      preventDefault() {},
    } as KeyboardEvent);
    expect(ctrl.aberto()).toBe(false);
    expect(botao.focus).toHaveBeenCalled();
  });

  it("Esc no botão fecha e mantém o foco no botão", () => {
    const { ctrl, botao } = montar();
    ctrl.abrir();
    const keydown = (
      botao.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "keydown")?.[1] as
      ((ev: KeyboardEvent) => void) | undefined;
    expect(keydown).toBeTypeOf("function");
    keydown!({
      key: "Escape",
      preventDefault() {},
    } as KeyboardEvent);
    expect(ctrl.aberto()).toBe(false);
    expect(botao.focus).toHaveBeenCalled();
  });

  it("ArrowDown no botão abre e foca o primeiro item", () => {
    const { ctrl, botao, links } = montar();
    const keydown = (
      botao.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "keydown")?.[1] as
      ((ev: KeyboardEvent) => void) | undefined;
    keydown!({
      key: "ArrowDown",
      preventDefault() {},
    } as KeyboardEvent);
    expect(ctrl.aberto()).toBe(true);
    expect(links[0]!.focus).toHaveBeenCalled();
  });

  it("clique fora fecha o menu", () => {
    const { ctrl, docListeners } = montar();
    ctrl.abrir();
    const click = docListeners.get("click")?.[0] as
      ((ev: MouseEvent) => void) | undefined;
    expect(click).toBeTypeOf("function");
    click!({ target: {} } as MouseEvent);
    expect(ctrl.aberto()).toBe(false);
  });

  it("clique dentro do menu não fecha", () => {
    const { ctrl, docListeners, links } = montar();
    ctrl.abrir();
    const click = docListeners.get("click")?.[0] as
      ((ev: MouseEvent) => void) | undefined;
    click!({ target: links[0] as unknown as Node } as unknown as MouseEvent);
    expect(ctrl.aberto()).toBe(true);
  });

  it("Tab no menu fecha (sai do widget composto)", () => {
    const { ctrl, menu } = montar();
    ctrl.abrir();
    const keydown = (
      menu.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "keydown")?.[1] as
      ((ev: KeyboardEvent) => void) | undefined;
    expect(keydown).toBeTypeOf("function");
    keydown!({ key: "Tab" } as KeyboardEvent);
    expect(ctrl.aberto()).toBe(false);
  });

  it("Home/End percorrem o primeiro e o último item", () => {
    const { ctrl, menu, links, docListeners } = montar();
    ctrl.abrir();
    const keydown = (
      menu.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "keydown")?.[1] as
      ((ev: KeyboardEvent) => void) | undefined;
    // activeElement no doc stub (não usado por Home/End além do índice)
    void docListeners;
    keydown!({ key: "End", preventDefault() {} } as KeyboardEvent);
    expect(links[3]!.focus).toHaveBeenCalled();
    keydown!({ key: "Home", preventDefault() {} } as KeyboardEvent);
    expect(links[0]!.focus).toHaveBeenCalled();
  });
});

describe("paginaNoMenuExplorar", () => {
  it("lista as rotas secundárias do disclosure", () => {
    expect(PAGINAS_NAV_EXPLORAR).toContain("exclusivos");
    expect(PAGINAS_NAV_EXPLORAR).toContain("favoritos");
    expect(paginaNoMenuExplorar("comparar")).toBe(true);
    expect(paginaNoMenuExplorar("mapa")).toBe(false);
  });
});
