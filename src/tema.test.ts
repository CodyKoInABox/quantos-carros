import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CHAVE_TEMA,
  COR_BARRA_CLARO,
  COR_BARRA_ESCURO,
  aplicarTema,
  corDaBarra,
  lerTemaSalvo,
  outroTema,
  pressedBotao,
  resolverTema,
  rotuloBotao,
  salvarTema,
  sincronizarBotaoTema,
  temaAtual,
  temaValido,
} from "./tema";
import { lerCoresMapa } from "./mapa";

function armazem(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => (k in dados ? dados[k]! : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
  };
}

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("bloqueado");
  },
};

function docFalso(tema: string | null = null) {
  const attrs = new Map<string, string>();
  if (tema) attrs.set("data-tema", tema);
  const meta = new Map<string, string>([["content", COR_BARRA_CLARO]]);
  return {
    attrs,
    meta,
    documentElement: {
      setAttribute: (n: string, v: string) => void attrs.set(n, v),
      getAttribute: (n: string) => attrs.get(n) ?? null,
    },
    querySelector: (sel: string) =>
      sel === 'meta[name="theme-color"]'
        ? { setAttribute: (n: string, v: string) => void meta.set(n, v) }
        : null,
  };
}

function botaoFalso(inicial: Record<string, string> = {}) {
  const attrs = { ...inicial };
  return {
    attrs,
    setAttribute: (n: string, v: string) => {
      attrs[n] = v;
    },
    getAttribute: (n: string) => attrs[n] ?? null,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("resolução do tema", () => {
  it("usa a escolha salva antes da preferência do sistema", () => {
    expect(resolverTema("claro", true)).toBe("claro");
    expect(resolverTema("escuro", false)).toBe("escuro");
  });

  it("sem escolha salva, segue prefers-color-scheme (sistema)", () => {
    expect(resolverTema(null, true)).toBe("escuro");
    expect(resolverTema(null, false)).toBe("claro");
    expect(resolverTema(undefined, false)).toBe("claro");
  });

  it("ignora valores salvos inválidos e cai no fallback do sistema", () => {
    expect(resolverTema("roxo", true)).toBe("escuro");
    expect(resolverTema("", false)).toBe("claro");
    expect(temaValido("escuro")).toBe(true);
    expect(temaValido("dark")).toBe(false);
  });

  it("alterna entre claro e escuro", () => {
    expect(outroTema("claro")).toBe("escuro");
    expect(outroTema("escuro")).toBe("claro");
  });
});

describe("rótulos e aria do botão", () => {
  it("rótulo descreve a ação em português (Ativar modo …)", () => {
    expect(rotuloBotao("claro")).toBe("Ativar modo escuro");
    expect(rotuloBotao("escuro")).toBe("Ativar modo claro");
  });

  it("aria-pressed marca o modo escuro como pressionado", () => {
    expect(pressedBotao("escuro")).toBe(true);
    expect(pressedBotao("claro")).toBe(false);
  });

  it("sincroniza aria-label, title e aria-pressed no botão", () => {
    const botao = botaoFalso();
    sincronizarBotaoTema("claro", botao);
    expect(botao.attrs["aria-label"]).toBe("Ativar modo escuro");
    expect(botao.attrs.title).toBe("Ativar modo escuro");
    expect(botao.attrs["aria-pressed"]).toBe("false");

    sincronizarBotaoTema("escuro", botao);
    expect(botao.attrs["aria-label"]).toBe("Ativar modo claro");
    expect(botao.attrs.title).toBe("Ativar modo claro");
    expect(botao.attrs["aria-pressed"]).toBe("true");
  });

  it("não quebra quando o botão não existe", () => {
    expect(() => sincronizarBotaoTema("escuro", null)).not.toThrow();
  });
});

describe("armazenamento (localStorage)", () => {
  it("lê e salva a preferência na chave qc-tema", () => {
    const a = armazem();
    expect(lerTemaSalvo(a)).toBeNull();
    expect(salvarTema("escuro", a)).toBe(true);
    expect(a.dados[CHAVE_TEMA]).toBe("escuro");
    expect(lerTemaSalvo(a)).toBe("escuro");
  });

  it("valor inválido salvo conta como sem preferência (fallback do sistema)", () => {
    expect(lerTemaSalvo(armazem({ [CHAVE_TEMA]: "azul" }))).toBeNull();
    expect(resolverTema(lerTemaSalvo(armazem({ [CHAVE_TEMA]: "azul" })), true)).toBe(
      "escuro",
    );
  });

  it("não quebra quando o armazenamento falha ou não existe", () => {
    expect(lerTemaSalvo(quebrado)).toBeNull();
    expect(salvarTema("escuro", quebrado)).toBe(false);
    expect(lerTemaSalvo(null)).toBeNull();
    expect(salvarTema("claro", null)).toBe(false);
  });
});

describe("aplicação no documento (data-tema + theme-color)", () => {
  it("define data-tema e a cor da barra do navegador", () => {
    const d = docFalso();
    aplicarTema("escuro", d);
    expect(d.attrs.get("data-tema")).toBe("escuro");
    expect(d.meta.get("content")).toBe(corDaBarra("escuro"));
    expect(temaAtual(d)).toBe("escuro");
    aplicarTema("claro", d);
    expect(d.attrs.get("data-tema")).toBe("claro");
    expect(d.meta.get("content")).toBe(COR_BARRA_CLARO);
    expect(temaAtual(d)).toBe("claro");
  });

  it("funciona sem a meta theme-color", () => {
    const d = { ...docFalso(), querySelector: () => null };
    expect(() => aplicarTema("escuro", d)).not.toThrow();
    expect(d.attrs.get("data-tema")).toBe("escuro");
  });

  it("sincroniza theme-color com as cores de superfície em ambos os temas", () => {
    const d = docFalso();
    aplicarTema("escuro", d);
    expect(d.meta.get("content")).toBe(COR_BARRA_ESCURO);
    aplicarTema("claro", d);
    expect(d.meta.get("content")).toBe(COR_BARRA_CLARO);
    expect(corDaBarra("claro")).toBe(COR_BARRA_CLARO);
    expect(corDaBarra("escuro")).toBe(COR_BARRA_ESCURO);
  });

  it("atualiza theme-color e data-tema em tempo real a cada troca", () => {
    const d = docFalso("claro");
    expect(d.meta.get("content")).toBe(COR_BARRA_CLARO);
    for (const tema of ["escuro", "claro", "escuro"] as const) {
      aplicarTema(tema, d);
      expect(d.meta.get("content")).toBe(corDaBarra(tema));
      expect(d.attrs.get("data-tema")).toBe(tema);
    }
  });
});

describe("iniciarTema / alternarTema (DOM mínimo)", () => {
  function montarDom(opcoes: {
    temaInicial?: string | null;
    salvo?: string | null;
    sistemaEscuro?: boolean;
  }) {
    const temaInicial = opcoes.temaInicial ?? null;
    const attrs = new Map<string, string>();
    if (temaInicial) attrs.set("data-tema", temaInicial);
    const meta = new Map<string, string>([["content", COR_BARRA_CLARO]]);
    const botao = botaoFalso({
      "aria-label": "Ativar modo escuro",
      title: "Ativar modo escuro",
      "aria-pressed": "false",
    });
    const listeners = new Map<string, Array<(e?: Event) => void>>();
    const mqListeners: Array<(e: { matches: boolean }) => void> = [];
    const store = armazem(
      opcoes.salvo ? { [CHAVE_TEMA]: opcoes.salvo } : {},
    );

    const doc = {
      documentElement: {
        setAttribute: (n: string, v: string) => void attrs.set(n, v),
        getAttribute: (n: string) => attrs.get(n) ?? null,
      },
      querySelector: (sel: string) =>
        sel === 'meta[name="theme-color"]'
          ? { setAttribute: (n: string, v: string) => void meta.set(n, v) }
          : null,
      getElementById: (id: string) =>
        id === "tema-botao"
          ? ({
              ...botao,
              addEventListener: (tipo: string, fn: (e?: Event) => void) => {
                const lista = listeners.get(tipo) ?? [];
                lista.push(fn);
                listeners.set(tipo, lista);
              },
            } as unknown as HTMLElement)
          : null,
      dispatchEvent: () => true,
      addEventListener: () => undefined,
    };

    vi.stubGlobal("document", doc);
    vi.stubGlobal("localStorage", store);
    vi.stubGlobal("window", {
      matchMedia: (q: string) => ({
        matches:
          q.includes("prefers-color-scheme: dark") &&
          (opcoes.sistemaEscuro ?? false),
        addEventListener: (
          _tipo: string,
          fn: (e: { matches: boolean }) => void,
        ) => {
          mqListeners.push(fn);
        },
      }),
    });

    return { attrs, meta, botao, listeners, mqListeners, store };
  }

  it("inicializa com prefers-color-scheme quando não há escolha salva", async () => {
    vi.resetModules();
    const { attrs, meta, botao } = montarDom({ sistemaEscuro: true });
    const { iniciarTema } = await import("./tema");
    iniciarTema();
    expect(attrs.get("data-tema")).toBe("escuro");
    expect(meta.get("content")).toBe(COR_BARRA_ESCURO);
    expect(botao.attrs["aria-label"]).toBe("Ativar modo claro");
    expect(botao.attrs["aria-pressed"]).toBe("true");
  });

  it("preferência em localStorage vence o sistema", async () => {
    vi.resetModules();
    const { attrs, meta, botao } = montarDom({
      salvo: "claro",
      sistemaEscuro: true,
    });
    const { iniciarTema } = await import("./tema");
    iniciarTema();
    expect(attrs.get("data-tema")).toBe("claro");
    expect(meta.get("content")).toBe(COR_BARRA_CLARO);
    expect(botao.attrs["aria-label"]).toBe("Ativar modo escuro");
    expect(botao.attrs["aria-pressed"]).toBe("false");
  });

  it("alternarTema troca data-tema, theme-color, aria e localStorage", async () => {
    vi.resetModules();
    const { attrs, meta, botao, store } = montarDom({
      temaInicial: "claro",
      sistemaEscuro: false,
    });
    const { iniciarTema, alternarTema } = await import("./tema");
    iniciarTema();
    expect(alternarTema()).toBe("escuro");
    expect(attrs.get("data-tema")).toBe("escuro");
    expect(meta.get("content")).toBe(COR_BARRA_ESCURO);
    expect(store.dados[CHAVE_TEMA]).toBe("escuro");
    expect(botao.attrs["aria-label"]).toBe("Ativar modo claro");
    expect(botao.attrs.title).toBe("Ativar modo claro");
    expect(botao.attrs["aria-pressed"]).toBe("true");

    expect(alternarTema()).toBe("claro");
    expect(attrs.get("data-tema")).toBe("claro");
    expect(meta.get("content")).toBe(COR_BARRA_CLARO);
    expect(store.dados[CHAVE_TEMA]).toBe("claro");
    expect(botao.attrs["aria-pressed"]).toBe("false");
  });
});

describe("cores do mapa", () => {
  it("lê as variáveis CSS e usa o padrão claro quando faltam", () => {
    const escuro: Record<string, string> = {
      "--mapa-fundo": " #0b1120 ",
      "--mapa-divisa": "#cbd5e1",
    };
    const c = lerCoresMapa({ getPropertyValue: (n) => escuro[n] ?? "" });
    expect(c.fundo).toBe("#0b1120");
    expect(c.divisa).toBe("#cbd5e1");
    expect(c.bordaMunicipio).toBe("#ffffff");
    expect(c.foco).toBe("#1f2328");
  });
});
