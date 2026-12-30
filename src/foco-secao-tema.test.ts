import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ATTR_SUBROTA_TEMA_SCROLL,
  ativarEstadoScrollSubrotaTema,
  buscaGlobalAberta,
  desativarEstadoScrollSubrotaTema,
  elementoJaFocavel,
  behaviorScrollEntradaTema,
  ENTRADA_TEMA_SCROLL_INSTANTANEO,
  focarSecaoAposRolagemTema,
  focoEmCampoEditavelSecao,
  forcarRecalculoLayoutTema,
  opcoesScrollEntradaTema,
  prepararScrollSubrotaTema,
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

describe("opcoesScrollEntradaTema", () => {
  it("usa behavior instant e block start (nunca smooth/auto)", () => {
    expect(ENTRADA_TEMA_SCROLL_INSTANTANEO).toBe(true);
    expect(behaviorScrollEntradaTema()).toBe("instant");
    expect(opcoesScrollEntradaTema()).toEqual({
      behavior: "instant",
      block: "start",
    });
    // "auto" herdaria scroll-behavior: smooth de html — instant não.
    expect(opcoesScrollEntradaTema().behavior).not.toBe("smooth");
    expect(opcoesScrollEntradaTema().behavior).not.toBe("auto");
  });
});

describe("prepararScrollSubrotaTema (content-visibility)", () => {
  it("liga data-subrota-tema-scroll e força reflow antes do scroll", () => {
    const attrs = new Map<string, string>();
    const raiz = {
      setAttribute: (n: string, v: string) => void attrs.set(n, v),
      removeAttribute: (n: string) => void attrs.delete(n),
      hasAttribute: (n: string) => attrs.has(n),
    };
    const body = { offsetHeight: 1200 };
    const doc = { body, documentElement: { offsetHeight: 1200 } };

    prepararScrollSubrotaTema({ raiz, doc });

    expect(ATTR_SUBROTA_TEMA_SCROLL).toBe("data-subrota-tema-scroll");
    expect(attrs.get(ATTR_SUBROTA_TEMA_SCROLL)).toBe("1");
    // Leitura de offsetHeight força o layout real (contain-intrinsic-size
    // deixa de ser a altura usada pelo scrollIntoView).
    expect(body.offsetHeight).toBe(1200);
  });

  it("ativar / desativar ligam e removem o atributo na raiz", () => {
    const attrs = new Map<string, string>();
    const raiz = {
      setAttribute: (n: string, v: string) => void attrs.set(n, v),
      removeAttribute: (n: string) => void attrs.delete(n),
      hasAttribute: (n: string) => attrs.has(n),
    };
    ativarEstadoScrollSubrotaTema(raiz);
    expect(raiz.hasAttribute(ATTR_SUBROTA_TEMA_SCROLL)).toBe(true);
    desativarEstadoScrollSubrotaTema(raiz);
    expect(raiz.hasAttribute(ATTR_SUBROTA_TEMA_SCROLL)).toBe(false);
  });

  it("forcarRecalculoLayoutTema engole documento ausente", () => {
    expect(() => forcarRecalculoLayoutTema(null)).not.toThrow();
    expect(() => forcarRecalculoLayoutTema({})).not.toThrow();
  });

  it("é chamado antes de rolarParaSecao* nas páginas territoriais", () => {
    for (const arq of [
      "src/pagina-brasil.ts",
      "src/pagina-regiao-estado.ts",
      "src/municipio.ts",
    ]) {
      const fonte = readFileSync(join(raiz, arq), "utf8");
      expect(fonte).toContain("prepararScrollSubrotaTema");
      expect(fonte).toContain("desativarEstadoScrollSubrotaTema");
      const preparar = fonte.indexOf("prepararScrollSubrotaTema()");
      const rolar = fonte.search(
        /rolarParaSecao(?:Municipio|Territorio)\(\s*container,\s*secaoId/,
      );
      expect(preparar).toBeGreaterThan(-1);
      expect(rolar).toBeGreaterThan(-1);
      expect(preparar).toBeLessThan(rolar);
    }
  });
});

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
      expect(fonte).toContain("prepararScrollSubrotaTema");
      expect(fonte).toContain("ENTRADA_TEMA_SCROLL_INSTANTANEO");
    }
  });

  it("entrada temática passa scroll instantâneo (não smooth via matchMedia)", () => {
    const mun = readFileSync(join(raiz, "src/municipio.ts"), "utf8");
    const corpoMun = mun.slice(
      mun.indexOf("export function rolarParaTemaMunicipioSeHouver"),
      mun.indexOf("function ligarNavSecoes"),
    );
    expect(corpoMun).toMatch(
      /rolarParaSecaoMunicipio\(\s*container,\s*secaoId,\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    expect(corpoMun).not.toContain("matchMedia");
    expect(corpoMun).not.toContain('"smooth"');

    const brasil = readFileSync(join(raiz, "src/pagina-brasil.ts"), "utf8");
    const corpoBr = brasil.slice(
      brasil.indexOf("function rolarParaTemaBrasilSeHouver"),
      brasil.indexOf("function fontes("),
    );
    expect(corpoBr).toMatch(
      /rolarParaSecaoTerritorio\(\s*container,\s*secaoId,\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    expect(corpoBr).not.toContain("matchMedia");

    const lugar = readFileSync(
      join(raiz, "src/pagina-regiao-estado.ts"),
      "utf8",
    );
    const corpoLugar = lugar.slice(
      lugar.indexOf("export function rolarParaTemaLugarSeHouver"),
      lugar.indexOf("export function agendarReScrollAposListaMunicipios"),
    );
    expect(corpoLugar).toMatch(
      /rolarParaSecaoTerritorio\(\s*container,\s*secaoId,\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    expect(corpoLugar).not.toContain("matchMedia");
  });

  it("CSS remove outline feio em tabindex=-1 com foco programático de mouse", () => {
    const css = readFileSync(
      join(raiz, "src/foco-acessivel-moderno.css"),
      "utf8",
    );
    expect(css).toContain('[tabindex="-1"]:focus:not(:focus-visible)');
  });
});
