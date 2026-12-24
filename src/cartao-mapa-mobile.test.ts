import { afterEach, describe, expect, it, vi } from "vitest";

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ALTURA_SHEET_RECOLHIDO_PX,
  ARIA_LABEL_ALCA_SHEET,
  ARIA_LABEL_CARTAO_MAPA,
  CLASSE_CARTAO_MAPA_ABERTO,
  CLASSE_INFO_ARRASTANDO,
  CLASSE_INFO_EXPANDIDO,
  CLASSE_INFO_RECOLHIDO,
  CLASSE_INFO_SHEET,
  FRACAO_ALTURA_SHEET_EXPANDIDO,
  LARGURA_CARTAO_MAPA_MOBILE_PX,
  QUERY_CARTAO_MAPA_LARGURA,
  QUERY_CARTAO_MAPA_TOQUE,
  alturaSheetExpandidoPx,
  alternarEstadoSheet,
  decidirSnapSheet,
  hashPesquisaCartao,
  htmlCartaoMapaMobile,
  ligarCartaoMapaMobile,
  linksAcoesCartao,
  mensagemSnapSheet,
  metricasDoCartao,
  regiaoDoMunicipio,
  viewportCartaoMapaMobile,
  type DadosCartaoMapaMobile,
} from "./cartao-mapa-mobile";
import {
  atualizarBotoesFavorito,
  CHAVE_FAVORITOS,
  limparFavoritos,
  rotuloAcessivelFavorito,
} from "./favoritos";

const SP = "3550308";
const CURITIBA = "4106902";

const cssSheet = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "bottom-sheet-ui.css"),
  "utf8",
);

function memoria(): Storage {
  const dados = new Map<string, string>();
  return {
    get length() {
      return dados.size;
    },
    clear() {
      dados.clear();
    },
    getItem(k: string) {
      return dados.has(k) ? dados.get(k)! : null;
    },
    key(i: number) {
      return [...dados.keys()][i] ?? null;
    },
    removeItem(k: string) {
      dados.delete(k);
    },
    setItem(k: string, v: string) {
      dados.set(k, v);
    },
  } as Storage;
}

function dadosBase(
  parcial: Partial<DadosCartaoMapaMobile> = {},
): DadosCartaoMapaMobile {
  return {
    codigo: SP,
    nome: "São Paulo",
    uf: "SP",
    regiao: "Sudeste",
    principal: { rotulo: "Frota total", valor: "8.987.654" },
    complementares: [
      { rotulo: "Por 1.000 hab.", valor: "725,3" },
      { rotulo: "População (2024)", valor: "12.396.372" },
    ],
    ...parcial,
  };
}

describe("viewportCartaoMapaMobile", () => {
  it("usa a consulta injetada", () => {
    expect(viewportCartaoMapaMobile(() => true)).toBe(true);
    expect(viewportCartaoMapaMobile(() => false)).toBe(false);
  });

  it("exporta queries alinhadas ao CSS / toque", () => {
    expect(LARGURA_CARTAO_MAPA_MOBILE_PX).toBe(768);
    expect(QUERY_CARTAO_MAPA_LARGURA).toBe("(max-width: 768px)");
    expect(QUERY_CARTAO_MAPA_TOQUE).toBe("(hover: none)");
  });
});

describe("regiaoDoMunicipio / links", () => {
  it("resolve região pela UF", () => {
    expect(regiaoDoMunicipio("SP")).toBe("Sudeste");
    expect(regiaoDoMunicipio("PR")).toBe("Sul");
    expect(regiaoDoMunicipio("XX")).toBe("");
  });

  it("monta links de ficha, pesquisa e comparar", () => {
    const l = linksAcoesCartao(SP, "São Paulo");
    expect(l.ficha).toBe("#/municipio/3550308-sao-paulo");
    expect(l.pesquisa).toBe(hashPesquisaCartao(SP));
    expect(l.pesquisa).toContain("#/pesquisa?local=");
    expect(decodeURIComponent(l.pesquisa)).toContain("municipio:3550308");
    expect(l.comparar).toBe("#/comparar?cidades=3550308");
  });

  it("hashPesquisaCartao valida o IBGE", () => {
    expect(hashPesquisaCartao("abc")).toBe("#/pesquisa");
    expect(hashPesquisaCartao(CURITIBA)).toContain("municipio%3A4106902");
  });
});

describe("metricasDoCartao", () => {
  const base = {
    codigo: SP,
    nome: "São Paulo",
    uf: "SP",
    populacao: 1000,
    anoPopulacao: 2024,
    nomeCamada: "Frota total",
    tituloCamada: "Frota total",
    frotaTotal: 500 as number | undefined,
  };

  it("destaca total e complementa com por 1.000 hab. + população", () => {
    const m = metricasDoCartao({
      ...base,
      metrica: "total",
      valorCamada: 500,
    });
    expect(m.principal).toEqual({ rotulo: "Frota total", valor: "500" });
    expect(m.complementares).toHaveLength(2);
    expect(m.complementares![0]!.rotulo).toBe("Por 1.000 hab.");
    expect(m.complementares![1]!.rotulo).toContain("População");
  });

  it("destaca por 1.000 hab. e complementa com frota + população", () => {
    const m = metricasDoCartao({
      ...base,
      metrica: "por1000",
      valorCamada: 500,
    });
    expect(m.principal.rotulo).toContain("por 1.000 hab.");
    expect(m.principal.valor).toBe("500");
    expect(m.complementares!.some((c) => c.rotulo === "Frota total")).toBe(
      true,
    );
  });

  it("destaca % da frota", () => {
    const m = metricasDoCartao({
      ...base,
      nomeCamada: "Automóveis",
      tituloCamada: "Automóveis",
      metrica: "pct",
      valorCamada: 250,
      frotaTotal: 500,
    });
    expect(m.principal.rotulo).toContain("% da frota");
    expect(m.principal.valor).toContain("%");
  });

  it("modo crescimento usa rótulo/valor fornecidos", () => {
    const m = metricasDoCartao({
      ...base,
      metrica: "total",
      valorCamada: 12.5,
      crescimento: {
        rotulo: "Crescimento dez/2013→out/2026",
        valorFormatado: "+12,50%",
      },
    });
    expect(m.principal.valor).toBe("+12,50%");
    expect(m.principal.rotulo).toContain("Crescimento");
  });

  it("sem dados na camada", () => {
    const m = metricasDoCartao({
      ...base,
      metrica: "total",
      valorCamada: undefined,
    });
    expect(m.principal.valor).toBe("sem dados");
  });
});

describe("htmlCartaoMapaMobile", () => {
  it("renderiza nome, UF, região, métricas e ações", () => {
    const h = htmlCartaoMapaMobile(dadosBase());
    expect(h).toContain("São Paulo");
    expect(h).toContain("SP · Sudeste");
    expect(h).toContain("Frota total");
    expect(h).toContain("8.987.654");
    expect(h).toContain("Por 1.000 hab.");
    expect(h).toContain('href="#/municipio/3550308-sao-paulo"');
    expect(h).toContain("Abrir ficha");
    expect(h).toContain("Pesquisar na cidade");
    expect(h).toContain("Comparar");
    expect(h).toContain('class="info-link info-link-ficha"');
    expect(h).toContain('class="info-link info-link-comparar"');
    expect(h).toContain('class="info-mais"');
    expect(h).toContain("Mais opções");
    expect(h).toContain("#/pesquisa?local=");
    expect(h).toContain("#/comparar?cidades=3550308");
    // CTA primário sozinho; Comparar e pesquisa sob "Mais opções".
    expect(h.indexOf("info-acoes")).toBeLessThan(h.indexOf("info-link-ficha"));
    expect(h.indexOf("info-link-ficha")).toBeLessThan(h.indexOf("info-mais"));
    expect(h.indexOf("info-mais")).toBeLessThan(
      h.indexOf("info-link-comparar"),
    );
    expect(h.indexOf("info-link-comparar")).toBeLessThan(
      h.indexOf("info-link-pesquisa"),
    );
    expect(h).toContain('data-favorito="3550308"');
    expect(h).toContain("Favoritar");
    expect(h).toContain('aria-label="Favoritar São Paulo (SP)"');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain('class="sr-only"');
    expect(h).toContain("info-favorito");
    expect(h).toContain('class="info-fechar"');
    expect(h).toContain('aria-label="Fechar prévia do município"');
  });

  it("inclui mini barra de composição quando há frota", () => {
    const h = htmlCartaoMapaMobile(
      dadosBase({
        valoresComposicao: {
          AUTOMOVEL: 564,
          MOTOCICLETA: 231,
          CAMINHONETE: 100,
          CAMINHAO: 55,
          REBOQUE: 50,
        },
        totalComposicao: 1000,
      }),
    );
    expect(h).toContain("info-composicao");
    expect(h).toContain("composicao-frota--mapa");
    expect(h).toContain("Automóveis");
    expect(h).toContain("Motos");
    expect(h).toContain("Pesados/Outros");
    expect(h).toContain("56,4%");
    expect(h).toContain("composicao-seg--pesados");
  });

  it("omite composição sem total e sincroniza aria-pressed do favorito", () => {
    expect(
      htmlCartaoMapaMobile(
        dadosBase({ valoresComposicao: { AUTOMOVEL: 10 }, totalComposicao: 0 }),
      ),
    ).not.toContain("info-composicao");

    const h = htmlCartaoMapaMobile(dadosBase());
    expect(h).toContain(`data-favorito="${SP}"`);
    expect(h).toContain('data-favorito-nome="São Paulo"');
    expect(h).toContain('data-favorito-uf="SP"');

    const attrs = new Map<string, string>([
      ["data-favorito", SP],
      ["data-favorito-id", `municipio:${SP}`],
      ["data-favorito-nome", "São Paulo"],
      ["data-favorito-uf", "SP"],
      ["aria-pressed", "false"],
      ["aria-label", rotuloAcessivelFavorito(false, "São Paulo", "SP")],
      ["title", rotuloAcessivelFavorito(false, "São Paulo", "SP")],
    ]);
    const span = { textContent: "Favoritar" };
    const icone = {
      outerHTML: "",
      className: "favorito-icone",
    };
    const botao = {
      getAttribute(n: string) {
        return attrs.get(n) ?? null;
      },
      setAttribute(n: string, v: string) {
        attrs.set(n, v);
      },
      querySelector(sel: string) {
        if (sel === "span") return span;
        if (sel === ".favorito-icone") return icone;
        return null;
      },
      insertAdjacentHTML() {
        /* no-op */
      },
    };
    const raiz = {
      querySelectorAll(sel: string) {
        if (sel === "[data-favorito]" || sel === "[data-favorito-id]") {
          return [botao] as unknown as NodeListOf<Element>;
        }
        return [] as unknown as NodeListOf<Element>;
      },
    } as unknown as ParentNode;

    atualizarBotoesFavorito(SP, true, raiz);
    expect(botao.getAttribute("aria-pressed")).toBe("true");
    expect(botao.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(span.textContent).toBe("Favorita");

    atualizarBotoesFavorito(SP, false, raiz);
    expect(botao.getAttribute("aria-pressed")).toBe("false");
    expect(botao.getAttribute("aria-label")).toBe("Favoritar São Paulo (SP)");
    expect(span.textContent).toBe("Favoritar");
  });

  it("escapa HTML no nome e rejeita código inválido", () => {
    expect(
      htmlCartaoMapaMobile(
        dadosBase({ nome: "<img src=x onerror=alert(1)>", codigo: "123" }),
      ),
    ).toBe("");
    const h = htmlCartaoMapaMobile(dadosBase({ nome: 'Foo <bar> & "baz"' }));
    expect(h).toContain("Foo &lt;bar&gt; &amp; &quot;baz&quot;");
    expect(h).not.toContain("<bar>");
  });

  it("omite região quando vazia", () => {
    const h = htmlCartaoMapaMobile(dadosBase({ regiao: "" }));
    expect(h).toContain("SP");
    expect(h).not.toContain("·");
  });
});

type ListenerMap = Map<string, Set<EventListener>>;

interface ClassListStub {
  add(...nomes: string[]): void;
  remove(...nomes: string[]): void;
  toggle(nome: string, forcar?: boolean): boolean;
  contains(nome: string): boolean;
  readonly value: string;
}

interface ElStub {
  tagName: string;
  hidden: boolean | string;
  classList: ClassListStub;
  style: {
    setProperty(nome: string, valor: string): void;
    removeProperty(nome: string): void;
    getPropertyValue(nome: string): string;
  };
  className: string;
  readonly firstChild: ElStub | null;
  innerHTML: string;
  textContent: string | null;
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  appendChild(filho: ElStub): ElStub;
  insertBefore(filho: ElStub, ref: unknown): ElStub;
  querySelector(sel: string): ElStub | { closest(s: string): unknown } | null;
  querySelectorAll(sel: string): NodeListOf<Element>;
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
  getBoundingClientRect(): {
    height: number;
    width: number;
    top: number;
    left: number;
    bottom: number;
    right: number;
  };
  setPointerCapture(): void;
  releasePointerCapture(): void;
  _listeners: ListenerMap;
  _filhos: ElStub[];
  _attrs: Map<string, string>;
}

function fazerClassList(inicial: Iterable<string> = []): ClassListStub {
  const classes = new Set(inicial);
  return {
    add(...nomes: string[]) {
      for (const n of nomes) classes.add(n);
    },
    remove(...nomes: string[]) {
      for (const n of nomes) classes.delete(n);
    },
    toggle(nome: string, forcar?: boolean) {
      if (forcar === true) classes.add(nome);
      else if (forcar === false) classes.delete(nome);
      else if (classes.has(nome)) classes.delete(nome);
      else classes.add(nome);
      return classes.has(nome);
    },
    contains(nome: string) {
      return classes.has(nome);
    },
    get value() {
      return [...classes].join(" ");
    },
  };
}

function elStub(tag: string, classe = ""): ElStub {
  const attrs = new Map<string, string>();
  const listeners: ListenerMap = new Map();
  const filhos: ElStub[] = [];
  let html = "";
  let nomeClasse = classe;
  let lista = fazerClassList(classe ? [classe] : []);
  const styleProps = new Map<string, string>();
  const self: ElStub = {
    tagName: tag.toUpperCase(),
    hidden: false,
    get classList() {
      return lista;
    },
    style: {
      setProperty(nome: string, valor: string) {
        styleProps.set(nome, valor);
      },
      removeProperty(nome: string) {
        styleProps.delete(nome);
      },
      getPropertyValue(nome: string) {
        return styleProps.get(nome) ?? "";
      },
    },
    get className() {
      return nomeClasse;
    },
    set className(v: string) {
      nomeClasse = v;
      lista = fazerClassList(v ? v.split(/\s+/).filter(Boolean) : []);
    },
    get firstChild() {
      return filhos[0] ?? null;
    },
    get innerHTML() {
      return html;
    },
    set innerHTML(v: string) {
      html = v;
    },
    textContent: "",
    setAttribute(nome: string, valor: string) {
      attrs.set(nome, valor);
    },
    getAttribute(nome: string) {
      return attrs.get(nome) ?? null;
    },
    appendChild(filho: ElStub) {
      filhos.push(filho);
      return filho;
    },
    insertBefore(filho: ElStub, ref: unknown) {
      const i = filhos.indexOf(ref as ElStub);
      if (i < 0) filhos.unshift(filho);
      else filhos.splice(i, 0, filho);
      return filho;
    },
    querySelector(sel: string) {
      if (sel === ".info-conteudo" || sel === ":scope > .info-conteudo") {
        return (
          filhos.find((f) => f.classList.contains("info-conteudo")) ?? null
        );
      }
      if (sel === ".info-alca" || sel === ":scope > .info-alca") {
        return filhos.find((f) => f.classList.contains("info-alca")) ?? null;
      }
      if (
        sel === ".info-sheet-status" ||
        sel === ":scope > .info-sheet-status"
      ) {
        return (
          filhos.find((f) => f.classList.contains("info-sheet-status")) ?? null
        );
      }
      if (sel === ".info-fechar" && html.includes("info-fechar")) {
        return {
          closest(s: string) {
            return s === ".info-fechar" ? this : null;
          },
        };
      }
      return null;
    },
    querySelectorAll(sel: string) {
      if (sel === ":scope > .info-fechar")
        return [] as unknown as NodeListOf<Element>;
      return [] as unknown as NodeListOf<Element>;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!listeners.has(tipo)) listeners.set(tipo, new Set());
      listeners.get(tipo)!.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      listeners.get(tipo)?.delete(fn);
    },
    getBoundingClientRect() {
      const h = parseFloat(styleProps.get("--info-sheet-altura") || "") || 360;
      return { height: h, width: 360, top: 0, left: 0, bottom: h, right: 360 };
    },
    setPointerCapture() {},
    releasePointerCapture() {},
    _listeners: listeners,
    _filhos: filhos,
    _attrs: attrs,
  };
  return self;
}

/**
 * DOM mínimo (sem jsdom) para exercitar ligarCartaoMapaMobile:
 * setAttribute, querySelector, innerHTML, classList, alça e eventos.
 */
function montarDomCartao() {
  const raiz = elStub("div", "info");
  raiz.hidden = true;
  const corpo = elStub("div", "info-conteudo");
  raiz.appendChild(corpo);

  const palcoClasses = fazerClassList();
  const palco = { classList: palcoClasses };

  const focoAnterior = { focus: vi.fn() };
  const keyFns = new Set<(ev: KeyboardEvent) => void>();
  const win = {
    innerHeight: 800,
    addEventListener(tipo: string, fn: EventListener) {
      if (tipo === "keydown") keyFns.add(fn as (ev: KeyboardEvent) => void);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      if (tipo === "keydown") keyFns.delete(fn as (ev: KeyboardEvent) => void);
    },
  };

  const doc = {
    activeElement: focoAnterior,
    createElement(tag: string) {
      return elStub(tag);
    },
  };

  const destacar = vi.fn();
  const aoFechar = vi.fn();
  const ctrl = ligarCartaoMapaMobile({
    raiz: raiz as unknown as HTMLElement,
    palco: palco as unknown as HTMLElement,
    destacar,
    aoFechar,
    escutarEscape: true,
    doc: doc as unknown as Document,
    win: win as unknown as Window & typeof globalThis,
  });

  const alca = raiz.querySelector(":scope > .info-alca") as ElStub | null;

  return {
    raiz,
    palco,
    corpo,
    alca,
    destacar,
    aoFechar,
    focoAnterior,
    ctrl,
    attrs: raiz._attrs,
    dispararFechar() {
      const alvo = {
        closest(sel: string) {
          return sel === ".info-fechar" ? alvo : null;
        },
      };
      const ev = {
        target: alvo,
        preventDefault() {},
      } as unknown as Event;
      for (const fn of [...(raiz._listeners.get("click") ?? [])]) fn(ev);
    },
    dispararEscape() {
      const ev = {
        key: "Escape",
        preventDefault() {},
      } as unknown as KeyboardEvent;
      for (const fn of [...keyFns]) fn(ev);
    },
    dispararAlca(
      tipo: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
      parcial: Partial<PointerEvent> & { clientY: number },
    ) {
      if (!alca) throw new Error("alça ausente");
      const ev = {
        button: 0,
        pointerId: 1,
        timeStamp: Date.now(),
        preventDefault() {},
        ...parcial,
      } as unknown as PointerEvent;
      for (const fn of [...(alca._listeners.get(tipo) ?? [])]) {
        (fn as (e: PointerEvent) => void)(ev);
      }
    },
    dispararTeclaAlca(key: string) {
      if (!alca) throw new Error("alça ausente");
      const ev = {
        key,
        preventDefault() {},
      } as unknown as KeyboardEvent;
      for (const fn of [...(alca._listeners.get("keydown") ?? [])]) {
        (fn as (e: KeyboardEvent) => void)(ev);
      }
    },
    keyListeners: () => keyFns.size,
  };
}

describe("snap helpers do bottom sheet", () => {
  it("calcula ~45% da viewport no expandido", () => {
    expect(FRACAO_ALTURA_SHEET_EXPANDIDO).toBe(0.45);
    expect(alturaSheetExpandidoPx(800)).toBe(360);
    expect(alturaSheetExpandidoPx(0)).toBe(0);
  });

  it("alterna recolhido ↔ expandido", () => {
    expect(alternarEstadoSheet("expandido")).toBe("recolhido");
    expect(alternarEstadoSheet("recolhido")).toBe("expandido");
  });

  it("decide snap por altura e velocidade", () => {
    const expandido = alturaSheetExpandidoPx(800);
    expect(
      decidirSnapSheet({
        alturaAtualPx: expandido,
        alturaExpandidoPx: expandido,
      }),
    ).toBe("expandido");
    expect(
      decidirSnapSheet({
        alturaAtualPx: ALTURA_SHEET_RECOLHIDO_PX,
        alturaExpandidoPx: expandido,
      }),
    ).toBe("recolhido");
    expect(
      decidirSnapSheet({
        alturaAtualPx: ALTURA_SHEET_RECOLHIDO_PX * 0.4,
        alturaExpandidoPx: expandido,
      }),
    ).toBe("fechar");
    expect(
      decidirSnapSheet({
        alturaAtualPx: ALTURA_SHEET_RECOLHIDO_PX,
        alturaExpandidoPx: expandido,
        velocidadeY: 1.5,
      }),
    ).toBe("fechar");
  });

  it("mensagens de status em pt-BR", () => {
    expect(mensagemSnapSheet("expandido")).toBe("Prévia expandida");
    expect(mensagemSnapSheet("recolhido")).toBe("Prévia recolhida");
    expect(mensagemSnapSheet("fechar")).toBe("Prévia do município fechada");
  });
});

describe("bottom-sheet-ui.css", () => {
  it("cobre alça ≥44px, safe-area/nav, reduced-motion e print", () => {
    expect(cssSheet).toContain(".info.info--sheet");
    expect(cssSheet).toContain(".info-alca");
    expect(cssSheet).toContain("min-height: 44px");
    expect(cssSheet).toContain("touch-action: none");
    expect(cssSheet).toContain("--altura-nav-mobile");
    expect(cssSheet).toContain("env(safe-area-inset-bottom");
    expect(cssSheet).toContain("prefers-reduced-motion");
    expect(cssSheet).toContain("@media print");
    expect(cssSheet).toContain("info--recolhido");
    expect(cssSheet).toContain("info--expandido");
    expect(cssSheet).toContain(":focus-visible");
    expect(cssSheet).toMatch(/45dvh|45vh/);
  });

  it("é importado pelo módulo do cartão", () => {
    const fonte = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "cartao-mapa-mobile.ts"),
      "utf8",
    );
    expect(fonte).toContain('import "./bottom-sheet-ui.css"');
    expect(fonte).toContain('import "./mapa-card-moderno.css"');
    expect(fonte).toContain('import "./mapa-mobile-moderno.css"');
    expect(fonte).toContain('import "./mapa-mobile-ux-moderno.css"');
  });
});

describe("mapa-mobile-moderno.css (cartão)", () => {
  const cssModerno = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "mapa-mobile-moderno.css"),
    "utf8",
  );

  it("garante fechar ≥44px, tabular-nums, safe-area e print no sheet", () => {
    expect(cssModerno).toContain(".info.info--sheet");
    expect(cssModerno).toContain(".info-fechar");
    expect(cssModerno).toMatch(
      /\.info-fechar\s*\{[\s\S]*?min-width:\s*44px[\s\S]*?min-height:\s*44px/s,
    );
    expect(cssModerno).toContain("font-variant-numeric: tabular-nums");
    expect(cssModerno).toContain("--altura-nav-mobile");
    expect(cssModerno).toContain("env(safe-area-inset-bottom");
    expect(cssModerno).toContain(":focus-visible");
    expect(cssModerno).toContain("@media (max-width: 360px)");
    expect(cssModerno).toContain("@media (prefers-reduced-motion: reduce)");
    expect(cssModerno).toMatch(/@media print[\s\S]*\.info\.info--sheet/);
  });
});

describe("ligarCartaoMapaMobile", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("abre expandido com role/aria, alça e destaca o município", () => {
    const { raiz, palco, destacar, ctrl, attrs, corpo, alca } =
      montarDomCartao();
    ctrl.mostrar(dadosBase());
    expect(ctrl.aberto()).toBe(true);
    expect(ctrl.codigo()).toBe(SP);
    expect(ctrl.estadoSheet()).toBe("expandido");
    expect(raiz.hidden).toBe(false);
    expect(attrs.get("role")).toBe("region");
    expect(attrs.get("aria-label")).toBe(ARIA_LABEL_CARTAO_MAPA);
    expect(attrs.get("aria-live")).toBe("polite");
    expect(raiz.classList.contains(CLASSE_INFO_SHEET)).toBe(true);
    expect(raiz.classList.contains(CLASSE_INFO_EXPANDIDO)).toBe(true);
    expect(palco.classList.contains(CLASSE_CARTAO_MAPA_ABERTO)).toBe(true);
    expect(destacar).toHaveBeenCalledWith(SP);
    expect(corpo.innerHTML).toContain("Abrir ficha");
    expect(corpo.innerHTML).toContain("Comparar");
    expect(corpo.innerHTML).toContain("Pesquisar na cidade");
    expect(corpo.innerHTML).toContain("#/comparar?cidades=3550308");
    expect(corpo.innerHTML).toContain('data-favorito="3550308"');
    expect(alca).not.toBeNull();
    expect(alca!.getAttribute("aria-label")).toBe(ARIA_LABEL_ALCA_SHEET);
    expect(alca!.getAttribute("aria-expanded")).toBe("true");
    expect(alca!.hidden).toBe(false);
  });

  it("atualiza instantaneamente ao trocar de município e preserva snap", () => {
    const { destacar, ctrl, corpo } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    ctrl.definirEstadoSheet("recolhido");
    expect(ctrl.estadoSheet()).toBe("recolhido");
    ctrl.atualizar(
      dadosBase({
        codigo: CURITIBA,
        nome: "Curitiba",
        uf: "PR",
        regiao: "Sul",
        principal: { rotulo: "Frota total", valor: "1.234.567" },
      }),
    );
    expect(ctrl.codigo()).toBe(CURITIBA);
    expect(ctrl.estadoSheet()).toBe("recolhido");
    expect(corpo.innerHTML).toContain("Curitiba");
    expect(corpo.innerHTML).toContain("PR · Sul");
    expect(corpo.innerHTML).toContain("1.234.567");
    expect(corpo.innerHTML).toContain("#/municipio/4106902-curitiba");
    expect(corpo.innerHTML).toContain("#/pesquisa?local=");
    expect(corpo.innerHTML).toContain("#/comparar?cidades=4106902");
    expect(destacar).toHaveBeenLastCalledWith(CURITIBA);
  });

  it("toque na alça alterna recolhido ↔ expandido", () => {
    const { ctrl, raiz, dispararAlca } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    expect(ctrl.estadoSheet()).toBe("expandido");
    dispararAlca("pointerdown", { clientY: 400 });
    dispararAlca("pointerup", { clientY: 402 });
    expect(ctrl.estadoSheet()).toBe("recolhido");
    expect(raiz.classList.contains(CLASSE_INFO_RECOLHIDO)).toBe(true);
    dispararAlca("pointerdown", { clientY: 400 });
    dispararAlca("pointerup", { clientY: 401 });
    expect(ctrl.estadoSheet()).toBe("expandido");
    expect(raiz.classList.contains(CLASSE_INFO_EXPANDIDO)).toBe(true);
  });

  it("arrastar para baixo além do limiar fecha o sheet", () => {
    const { ctrl, destacar, aoFechar, dispararAlca, raiz } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    dispararAlca("pointerdown", { clientY: 200, timeStamp: 1000 });
    expect(raiz.classList.contains(CLASSE_INFO_ARRASTANDO)).toBe(true);
    dispararAlca("pointermove", { clientY: 520, timeStamp: 1100 });
    dispararAlca("pointerup", { clientY: 560, timeStamp: 1200 });
    expect(ctrl.aberto()).toBe(false);
    expect(ctrl.estadoSheet()).toBeNull();
    expect(destacar).toHaveBeenLastCalledWith(null);
    expect(aoFechar).toHaveBeenCalled();
  });

  it("setas na alça expandem, recolhem e fecham", () => {
    const { ctrl, dispararTeclaAlca } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    dispararTeclaAlca("ArrowDown");
    expect(ctrl.estadoSheet()).toBe("recolhido");
    dispararTeclaAlca("ArrowUp");
    expect(ctrl.estadoSheet()).toBe("expandido");
    dispararTeclaAlca("ArrowDown");
    dispararTeclaAlca("ArrowDown");
    expect(ctrl.aberto()).toBe(false);
  });

  it("fecha pelo ×, limpa destaque, restaura foco e remove classe da legenda", () => {
    const {
      raiz,
      palco,
      destacar,
      aoFechar,
      ctrl,
      dispararFechar,
      corpo,
      focoAnterior,
    } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    expect(corpo.innerHTML).toContain("info-fechar");
    dispararFechar();
    expect(ctrl.aberto()).toBe(false);
    expect(ctrl.codigo()).toBeNull();
    expect(ctrl.estadoSheet()).toBeNull();
    expect(raiz.hidden).toBe(true);
    expect(corpo.innerHTML).toBe("");
    expect(palco.classList.contains(CLASSE_CARTAO_MAPA_ABERTO)).toBe(false);
    expect(destacar).toHaveBeenLastCalledWith(null);
    expect(aoFechar).toHaveBeenCalled();
    expect(focoAnterior.focus).toHaveBeenCalled();
  });

  it("fecha com Escape e devolve o foco ao elemento anterior", () => {
    const { ctrl, destacar, dispararEscape, focoAnterior } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    dispararEscape();
    expect(ctrl.aberto()).toBe(false);
    expect(destacar).toHaveBeenLastCalledWith(null);
    expect(focoAnterior.focus).toHaveBeenCalled();
  });

  it("fechar é idempotente e destruir remove listeners de Escape", () => {
    const { ctrl, destacar, dispararEscape, keyListeners } = montarDomCartao();
    ctrl.fechar();
    expect(destacar).not.toHaveBeenCalled();
    ctrl.mostrar(dadosBase());
    expect(keyListeners()).toBe(1);
    ctrl.destruir();
    expect(ctrl.aberto()).toBe(false);
    expect(keyListeners()).toBe(0);
    dispararEscape();
    expect(ctrl.aberto()).toBe(false);
  });

  it("HTML do cartão inclui botão de favoritar integrado", () => {
    const store = memoria();
    limparFavoritos(store);
    const h = htmlCartaoMapaMobile(dadosBase());
    expect(h).toContain('data-favorito="3550308"');
    expect(h).toContain('data-favorito-id="municipio:3550308"');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain("Favoritar");
    // Persistência local (mesmo contrato de favoritos.ts).
    store.setItem(
      CHAVE_FAVORITOS,
      JSON.stringify([
        {
          id: `municipio:${SP}`,
          tipo: "municipio",
          titulo: "São Paulo (SP)",
          subtitulo: "Município",
          href: "#/municipio/3550308-sao-paulo",
          salvoEm: 1,
        },
      ]),
    );
    expect(store.getItem(CHAVE_FAVORITOS)).toContain(SP);
  });
});
