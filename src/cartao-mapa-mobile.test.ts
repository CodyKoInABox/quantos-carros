import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ARIA_LABEL_CARTAO_MAPA,
  CLASSE_CARTAO_MAPA_ABERTO,
  LARGURA_CARTAO_MAPA_MOBILE_PX,
  QUERY_CARTAO_MAPA_LARGURA,
  QUERY_CARTAO_MAPA_TOQUE,
  hashPesquisaCartao,
  htmlCartaoMapaMobile,
  ligarCartaoMapaMobile,
  linksAcoesCartao,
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
    expect(h).toContain("Ver ficha completa →");
    expect(h).toContain("Pesquisar na cidade");
    expect(h).toContain("Comparar");
    expect(h).toContain('class="info-mais"');
    expect(h).toContain("Mais opções");
    expect(h).toContain("#/pesquisa?local=");
    expect(h).toContain("#/comparar?cidades=3550308");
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

/**
 * DOM mínimo (sem jsdom) para exercitar ligarCartaoMapaMobile:
 * setAttribute, querySelector, innerHTML, classList e eventos.
 */
function montarDomCartao() {
  const attrs = new Map<string, string>();
  const classes = new Set<string>();
  let htmlCorpo = "";
  const clickFns = new Set<EventListener>();
  const keyFns = new Set<(ev: KeyboardEvent) => void>();

  const corpo = {
    get innerHTML() {
      return htmlCorpo;
    },
    set innerHTML(v: string) {
      htmlCorpo = v;
    },
  };

  const raiz = {
    hidden: true as boolean | string,
    setAttribute(nome: string, valor: string) {
      attrs.set(nome, valor);
    },
    getAttribute(nome: string) {
      return attrs.get(nome) ?? null;
    },
    querySelector(sel: string) {
      if (sel === ".info-conteudo") return corpo;
      if (sel === ".info-fechar" && htmlCorpo.includes("info-fechar")) {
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
    appendChild() {
      return corpo;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (tipo === "click") clickFns.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      if (tipo === "click") clickFns.delete(fn);
    },
    get innerHTML() {
      return htmlCorpo;
    },
  };

  const palco = {
    classList: {
      toggle(nome: string, forcar?: boolean) {
        if (forcar === true) classes.add(nome);
        else if (forcar === false) classes.delete(nome);
        else if (classes.has(nome)) classes.delete(nome);
        else classes.add(nome);
      },
      contains(nome: string) {
        return classes.has(nome);
      },
    },
  };

  const win = {
    addEventListener(tipo: string, fn: EventListener) {
      if (tipo === "keydown") keyFns.add(fn as (ev: KeyboardEvent) => void);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      if (tipo === "keydown") keyFns.delete(fn as (ev: KeyboardEvent) => void);
    },
  };

  const doc = {
    createElement() {
      return corpo;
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

  return {
    raiz,
    palco,
    corpo,
    destacar,
    aoFechar,
    ctrl,
    attrs,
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
      for (const fn of [...clickFns]) fn(ev);
    },
    dispararEscape() {
      const ev = {
        key: "Escape",
        preventDefault() {},
      } as unknown as KeyboardEvent;
      for (const fn of [...keyFns]) fn(ev);
    },
    keyListeners: () => keyFns.size,
  };
}

describe("ligarCartaoMapaMobile", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("abre com role/aria e destaca o município", () => {
    const { raiz, palco, destacar, ctrl, attrs, corpo } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    expect(ctrl.aberto()).toBe(true);
    expect(ctrl.codigo()).toBe(SP);
    expect(raiz.hidden).toBe(false);
    expect(attrs.get("role")).toBe("region");
    expect(attrs.get("aria-label")).toBe(ARIA_LABEL_CARTAO_MAPA);
    expect(attrs.get("aria-live")).toBe("polite");
    expect(palco.classList.contains(CLASSE_CARTAO_MAPA_ABERTO)).toBe(true);
    expect(destacar).toHaveBeenCalledWith(SP);
    expect(corpo.innerHTML).toContain("Ver ficha completa");
    expect(corpo.innerHTML).toContain("Pesquisar na cidade");
    expect(corpo.innerHTML).toContain("#/comparar?cidades=3550308");
    expect(corpo.innerHTML).toContain('data-favorito="3550308"');
  });

  it("atualiza instantaneamente ao trocar de município", () => {
    const { destacar, ctrl, corpo } = montarDomCartao();
    ctrl.mostrar(dadosBase());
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
    expect(corpo.innerHTML).toContain("Curitiba");
    expect(corpo.innerHTML).toContain("PR · Sul");
    expect(corpo.innerHTML).toContain("1.234.567");
    expect(corpo.innerHTML).toContain("#/municipio/4106902-curitiba");
    expect(corpo.innerHTML).toContain("#/pesquisa?local=");
    expect(corpo.innerHTML).toContain("#/comparar?cidades=4106902");
    expect(destacar).toHaveBeenLastCalledWith(CURITIBA);
  });

  it("fecha pelo ×, limpa destaque e remove classe da legenda", () => {
    const { raiz, palco, destacar, aoFechar, ctrl, dispararFechar, corpo } =
      montarDomCartao();
    ctrl.mostrar(dadosBase());
    expect(corpo.innerHTML).toContain("info-fechar");
    dispararFechar();
    expect(ctrl.aberto()).toBe(false);
    expect(ctrl.codigo()).toBeNull();
    expect(raiz.hidden).toBe(true);
    expect(corpo.innerHTML).toBe("");
    expect(palco.classList.contains(CLASSE_CARTAO_MAPA_ABERTO)).toBe(false);
    expect(destacar).toHaveBeenLastCalledWith(null);
    expect(aoFechar).toHaveBeenCalled();
  });

  it("fecha com Escape", () => {
    const { ctrl, destacar, dispararEscape } = montarDomCartao();
    ctrl.mostrar(dadosBase());
    dispararEscape();
    expect(ctrl.aberto()).toBe(false);
    expect(destacar).toHaveBeenLastCalledWith(null);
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
