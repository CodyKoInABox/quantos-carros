import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buscaGlobalAberta,
  elementoJaFocavel,
  focarSecaoAposRolagemTema,
  focoEmCampoEditavelSecao,
  resolverAlvoFocoSecao,
  type AlvoFocoSecao,
} from "./foco-secao-tema";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

type AlvoFalso = AlvoFocoSecao & {
  focus: ReturnType<typeof vi.fn<(op?: { preventScroll?: boolean }) => void>>;
};

function alvoFalso(opcoes: {
  tagName?: string;
  tabindex?: string | null;
  titulo?: AlvoFalso | null;
  focus?: AlvoFalso["focus"];
}): AlvoFalso {
  const attrs = new Map<string, string>();
  if (opcoes.tabindex != null) attrs.set("tabindex", opcoes.tabindex);
  const foco =
    opcoes.focus ?? vi.fn<(op?: { preventScroll?: boolean }) => void>();
  return {
    tagName: opcoes.tagName ?? "SECTION",
    focus: foco,
    hasAttribute: (n: string) => attrs.has(n),
    getAttribute: (n: string) => attrs.get(n) ?? null,
    setAttribute: (n: string, v: string) => void attrs.set(n, v),
    querySelector: (sel: string) => {
      if (sel === "h2, h3") return opcoes.titulo ?? null;
      return null;
    },
  };
}

describe("focoEmCampoEditavelSecao", () => {
  it("detecta input, textarea, select e contentEditable", () => {
    expect(focoEmCampoEditavelSecao({ tagName: "INPUT" })).toBe(true);
    expect(focoEmCampoEditavelSecao({ tagName: "TEXTAREA" })).toBe(true);
    expect(focoEmCampoEditavelSecao({ tagName: "SELECT" })).toBe(true);
    expect(
      focoEmCampoEditavelSecao({ tagName: "DIV", isContentEditable: true }),
    ).toBe(true);
  });

  it("ignora links, botões e ausência de foco", () => {
    expect(focoEmCampoEditavelSecao(null)).toBe(false);
    expect(focoEmCampoEditavelSecao(undefined)).toBe(false);
    expect(focoEmCampoEditavelSecao({ tagName: "A" })).toBe(false);
    expect(focoEmCampoEditavelSecao({ tagName: "BUTTON" })).toBe(false);
  });
});

describe("buscaGlobalAberta", () => {
  it("é verdadeiro quando dialog.busca-global está open", () => {
    const doc = {
      querySelector: (sel: string) =>
        sel === "dialog.busca-global" ? { open: true } : null,
    };
    expect(buscaGlobalAberta(doc)).toBe(true);
  });

  it("é falso quando o dialog está fechado ou ausente", () => {
    expect(
      buscaGlobalAberta({
        querySelector: () => ({ open: false }),
      }),
    ).toBe(false);
    expect(buscaGlobalAberta({ querySelector: () => null })).toBe(false);
  });
});

describe("elementoJaFocavel / resolverAlvoFocoSecao", () => {
  it("considera tabindex e tags nativas focáveis", () => {
    expect(elementoJaFocavel(alvoFalso({ tabindex: "-1" }))).toBe(true);
    expect(elementoJaFocavel(alvoFalso({ tabindex: "0" }))).toBe(true);
    expect(elementoJaFocavel(alvoFalso({ tagName: "BUTTON" }))).toBe(true);
    expect(elementoJaFocavel(alvoFalso({ tagName: "SECTION" }))).toBe(false);
  });

  it("prefere h2/h3 dentro da seção", () => {
    const titulo = alvoFalso({ tagName: "H2" });
    const secao = alvoFalso({ titulo });
    expect(resolverAlvoFocoSecao(secao)).toBe(titulo);
  });

  it("usa a própria seção se não houver título", () => {
    const secao = alvoFalso({});
    expect(resolverAlvoFocoSecao(secao)).toBe(secao);
  });
});

describe("focarSecaoAposRolagemTema", () => {
  it("aplica tabindex=-1 e focus({ preventScroll: true }) no título", () => {
    const titulo = alvoFalso({ tagName: "H2" });
    const secao = alvoFalso({ titulo });
    expect(
      focarSecaoAposRolagemTema(secao, {
        ativo: null,
        doc: {
          activeElement: null,
          querySelector: () => null,
        },
      }),
    ).toBe(true);
    expect(titulo.getAttribute("tabindex")).toBe("-1");
    expect(titulo.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("não sobrescreve tabindex já presente", () => {
    const secao = alvoFalso({ tabindex: "-1" });
    const set = vi.spyOn(secao, "setAttribute");
    expect(
      focarSecaoAposRolagemTema(secao, {
        ativo: null,
        doc: { activeElement: null, querySelector: () => null },
      }),
    ).toBe(true);
    expect(set).not.toHaveBeenCalled();
    expect(secao.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("não rouba foco de input/textarea/select ativo", () => {
    const secao = alvoFalso({});
    expect(
      focarSecaoAposRolagemTema(secao, {
        ativo: { tagName: "INPUT" },
        doc: { querySelector: () => null },
      }),
    ).toBe(false);
    expect(secao.focus).not.toHaveBeenCalled();
  });

  it("não rouba foco com o modal Ctrl+K aberto", () => {
    const secao = alvoFalso({});
    expect(
      focarSecaoAposRolagemTema(secao, {
        ativo: { tagName: "BUTTON" },
        doc: {
          activeElement: { tagName: "BUTTON" },
          querySelector: (sel: string) =>
            sel === "dialog.busca-global" ? { open: true } : null,
        },
      }),
    ).toBe(false);
    expect(secao.focus).not.toHaveBeenCalled();
  });

  it("engole erros de focus sem lançar", () => {
    const secao = alvoFalso({
      focus: vi.fn(() => {
        throw new Error("focus indisponível");
      }),
    });
    expect(
      focarSecaoAposRolagemTema(secao, {
        ativo: null,
        doc: { activeElement: null, querySelector: () => null },
      }),
    ).toBe(false);
  });

  it("devolve false se a seção for nula", () => {
    expect(focarSecaoAposRolagemTema(null)).toBe(false);
    expect(focarSecaoAposRolagemTema(undefined)).toBe(false);
  });
});

describe("integração nas páginas territoriais", () => {
  it("é chamado nos auto-scrolls temáticos de brasil, lugar e município", () => {
    for (const arq of [
      "src/pagina-brasil.ts",
      "src/pagina-regiao-estado.ts",
      "src/municipio.ts",
    ]) {
      const fonte = readFileSync(join(raiz, arq), "utf8");
      expect(fonte).toContain('from "./foco-secao-tema"');
      expect(fonte).toContain("focarSecaoAposRolagemTema");
    }
  });

  it("CSS remove outline feio em tabindex=-1 com foco programático de mouse", () => {
    const css = readFileSync(
      join(raiz, "src/foco-acessivel-moderno.css"),
      "utf8",
    );
    expect(css).toContain('[tabindex="-1"]:focus:not(:focus-visible)');
  });
});
