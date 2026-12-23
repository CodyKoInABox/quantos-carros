import { describe, expect, it } from "vitest";
import {
  CHAVE_TEMA,
  aplicarTema,
  corDaBarra,
  lerTemaSalvo,
  outroTema,
  resolverTema,
  rotuloBotao,
  salvarTema,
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
  const meta = new Map<string, string>([["content", "#1d68b2"]]);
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

describe("resolução do tema", () => {
  it("usa a escolha salva antes da preferência do sistema", () => {
    expect(resolverTema("claro", true)).toBe("claro");
    expect(resolverTema("escuro", false)).toBe("escuro");
  });

  it("sem escolha salva, segue o sistema", () => {
    expect(resolverTema(null, true)).toBe("escuro");
    expect(resolverTema(null, false)).toBe("claro");
    expect(resolverTema(undefined, false)).toBe("claro");
  });

  it("ignora valores salvos inválidos", () => {
    expect(resolverTema("roxo", true)).toBe("escuro");
    expect(resolverTema("", false)).toBe("claro");
    expect(temaValido("escuro")).toBe(true);
    expect(temaValido("dark")).toBe(false);
  });

  it("alterna entre claro e escuro", () => {
    expect(outroTema("claro")).toBe("escuro");
    expect(outroTema("escuro")).toBe("claro");
  });

  it("rótulo do botão descreve a ação", () => {
    expect(rotuloBotao("claro")).toBe("Alternar para modo escuro");
    expect(rotuloBotao("escuro")).toBe("Alternar para modo claro");
  });
});

describe("armazenamento", () => {
  it("lê e salva a preferência na chave qc-tema", () => {
    const a = armazem();
    expect(lerTemaSalvo(a)).toBeNull();
    expect(salvarTema("escuro", a)).toBe(true);
    expect(a.dados[CHAVE_TEMA]).toBe("escuro");
    expect(lerTemaSalvo(a)).toBe("escuro");
  });

  it("valor inválido salvo conta como sem preferência", () => {
    expect(lerTemaSalvo(armazem({ [CHAVE_TEMA]: "azul" }))).toBeNull();
  });

  it("não quebra quando o armazenamento falha ou não existe", () => {
    expect(lerTemaSalvo(quebrado)).toBeNull();
    expect(salvarTema("escuro", quebrado)).toBe(false);
    expect(lerTemaSalvo(null)).toBeNull();
    expect(salvarTema("claro", null)).toBe(false);
  });
});

describe("aplicação no documento", () => {
  it("define data-tema e a cor da barra do navegador", () => {
    const d = docFalso();
    aplicarTema("escuro", d);
    expect(d.attrs.get("data-tema")).toBe("escuro");
    expect(d.meta.get("content")).toBe(corDaBarra("escuro"));
    expect(temaAtual(d)).toBe("escuro");
    aplicarTema("claro", d);
    expect(d.attrs.get("data-tema")).toBe("claro");
    expect(d.meta.get("content")).toBe("#1d68b2");
    expect(temaAtual(d)).toBe("claro");
  });

  it("funciona sem a meta theme-color", () => {
    const d = { ...docFalso(), querySelector: () => null };
    expect(() => aplicarTema("escuro", d)).not.toThrow();
    expect(d.attrs.get("data-tema")).toBe("escuro");
  });

  it("sincroniza theme-color com as cores da barra em ambos os temas", () => {
    const d = docFalso();
    aplicarTema("escuro", d);
    expect(d.meta.get("content")).toBe("#0f172a");
    aplicarTema("claro", d);
    expect(d.meta.get("content")).toBe("#1d68b2");
    expect(corDaBarra("claro")).toBe("#1d68b2");
    expect(corDaBarra("escuro")).toBe("#0f172a");
  });

  it("atualiza theme-color em tempo real a cada troca claro/escuro", () => {
    const d = docFalso("claro");
    expect(d.meta.get("content")).toBe("#1d68b2");
    for (const tema of ["escuro", "claro", "escuro"] as const) {
      aplicarTema(tema, d);
      expect(d.meta.get("content")).toBe(corDaBarra(tema));
      expect(d.attrs.get("data-tema")).toBe(tema);
    }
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
