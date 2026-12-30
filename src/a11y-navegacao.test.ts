import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_ANUNCIO_ROTA,
  CLASSE_PULAR_CONTEUDO,
  HREF_PULAR_CONTEUDO,
  ID_ANUNCIO_ROTA,
  PREFIXO_ANUNCIO_ROTA,
  ROTULO_PULAR_CONTEUDO,
  anunciarTituloRota,
  aoTrocarPaginaA11y,
  focoEmCampoEditavel,
  garantirRegiaoAnuncioRota,
  garantirSkipLink,
  iniciarA11yNavegacao,
  reiniciarAnuncioRota,
  textoAnuncioTrocaRota,
} from "./a11y-navegacao";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  reiniciarAnuncioRota();
});

function docAnuncioFalso() {
  const nos = new Map<string, HTMLElement>();
  const bodyFilhos: HTMLElement[] = [];
  const body = {
    appendChild(no: Node) {
      const el = no as HTMLElement;
      if (el.id) nos.set(el.id, el);
      bodyFilhos.push(el);
      return no;
    },
    insertBefore(novo: Node) {
      return this.appendChild(novo);
    },
    firstChild: null as Node | null,
  };
  return {
    getElementById(id: string) {
      return nos.get(id) ?? null;
    },
    createElement(tag: string) {
      const attrs = new Map<string, string>();
      const el = {
        tagName: tag.toUpperCase(),
        id: "",
        className: "",
        textContent: "",
        setAttribute(nome: string, valor: string) {
          attrs.set(nome, valor);
          if (nome === "id") el.id = valor;
          if (nome === "href") attrs.set("href", valor);
        },
        getAttribute(nome: string) {
          return attrs.get(nome) ?? null;
        },
        href: "",
        addEventListener() {},
        removeEventListener() {},
      };
      return el as unknown as HTMLElement;
    },
    querySelector(sel: string) {
      if (
        sel === `a.${CLASSE_PULAR_CONTEUDO}` ||
        sel === `.${CLASSE_PULAR_CONTEUDO}`
      ) {
        return (
          bodyFilhos.find(
            (el) =>
              (el as { className?: string }).className ===
              CLASSE_PULAR_CONTEUDO,
          ) ?? null
        );
      }
      if (sel === "#conteudo-principal") {
        return nos.get("conteudo-principal") ?? null;
      }
      return null;
    },
    body,
    _filhos: bodyFilhos,
    _nos: nos,
  };
}

describe("focoEmCampoEditavel", () => {
  it("detecta input, textarea, select e contenteditable", () => {
    expect(focoEmCampoEditavel({ tagName: "INPUT" })).toBe(true);
    expect(focoEmCampoEditavel({ tagName: "TEXTAREA" })).toBe(true);
    expect(focoEmCampoEditavel({ tagName: "SELECT" })).toBe(true);
    expect(
      focoEmCampoEditavel({ tagName: "DIV", isContentEditable: true }),
    ).toBe(true);
  });

  it("ignora links, botões e ausência de alvo", () => {
    expect(focoEmCampoEditavel(null)).toBe(false);
    expect(focoEmCampoEditavel(undefined)).toBe(false);
    expect(focoEmCampoEditavel({ tagName: "A" })).toBe(false);
    expect(focoEmCampoEditavel({ tagName: "BUTTON" })).toBe(false);
    expect(focoEmCampoEditavel({ tagName: "BODY" })).toBe(false);
  });
});

describe("garantirRegiaoAnuncioRota (via a11y-navegacao)", () => {
  it("cria região aria-live polite de forma idempotente", () => {
    const doc = docAnuncioFalso();
    const a = garantirRegiaoAnuncioRota(doc);
    const b = garantirRegiaoAnuncioRota(doc);
    expect(a).toBe(b);
    expect(a.id).toBe(ID_ANUNCIO_ROTA);
    expect(a.className).toBe(CLASSE_ANUNCIO_ROTA);
    expect(a.getAttribute("role")).toBe("status");
    expect(a.getAttribute("aria-live")).toBe("polite");
    expect(a.getAttribute("aria-atomic")).toBe("true");
    expect(doc._filhos).toHaveLength(1);
  });
});

describe("textoAnuncioTrocaRota", () => {
  it("gera anúncio curto em português sem o sufixo do site", () => {
    expect(
      textoAnuncioTrocaRota("Ranking de municípios – Quantos Carros"),
    ).toBe(`${PREFIXO_ANUNCIO_ROTA} Ranking de municípios`);
    expect(textoAnuncioTrocaRota("Favoritos — Quantos Carros")).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Favoritos`,
    );
    expect(
      textoAnuncioTrocaRota(
        "Quantos carros tem no Brasil? Frota por cidade – Quantos Carros",
      ),
    ).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Quantos carros tem no Brasil? Frota por cidade`,
    );
  });

  it("ignora título em branco e não duplica o prefixo Página:", () => {
    expect(textoAnuncioTrocaRota("   ")).toBe("");
    expect(textoAnuncioTrocaRota(" – Quantos Carros")).toBe("");
    expect(textoAnuncioTrocaRota("Página: Pesquisa avançada")).toBe(
      "Página: Pesquisa avançada",
    );
  });
});

describe("anunciarTituloRota (deduplicação)", () => {
  it("anuncia uma vez e ignora repetição do mesmo título", () => {
    const doc = docAnuncioFalso();
    expect(
      anunciarTituloRota("Ranking de municípios — Quantos Carros", doc),
    ).toBe(true);
    expect(
      anunciarTituloRota("Ranking de municípios — Quantos Carros", doc),
    ).toBe(false);
    expect(
      anunciarTituloRota("  Ranking de municípios — Quantos Carros  ", doc),
    ).toBe(false);
    expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Ranking de municípios`,
    );
  });

  it("não anuncia título em branco", () => {
    const doc = docAnuncioFalso();
    expect(anunciarTituloRota("   ", doc)).toBe(false);
    expect(anunciarTituloRota(" – Quantos Carros", doc)).toBe(false);
    expect(doc.getElementById(ID_ANUNCIO_ROTA)).toBeNull();
  });
});

describe("garantirSkipLink", () => {
  it("cria o skip-link quando ausente", () => {
    const doc = docAnuncioFalso();
    const link = garantirSkipLink(doc);
    expect(link.className).toBe(CLASSE_PULAR_CONTEUDO);
    expect(link.getAttribute("href")).toBe(HREF_PULAR_CONTEUDO);
    expect(link.textContent).toBe(ROTULO_PULAR_CONTEUDO);
    expect(doc._filhos).toHaveLength(1);
  });

  it("reutiliza o skip-link existente (idempotente)", () => {
    const doc = docAnuncioFalso();
    const a = garantirSkipLink(doc);
    const b = garantirSkipLink(doc);
    expect(a).toBe(b);
    expect(doc._filhos).toHaveLength(1);
  });
});

describe("iniciarA11yNavegacao", () => {
  it("garante skip-link e região live e devolve cleanup", () => {
    const doc = docAnuncioFalso();
    const limpar = iniciarA11yNavegacao(doc as never);
    expect(typeof limpar).toBe("function");
    expect(
      doc._filhos.some(
        (el) =>
          (el as { className?: string }).className === CLASSE_PULAR_CONTEUDO,
      ),
    ).toBe(true);
    expect(doc.getElementById(ID_ANUNCIO_ROTA)).not.toBeNull();
    expect(() => limpar()).not.toThrow();
  });
});

describe("aoTrocarPaginaA11y", () => {
  function alvoFoco() {
    const attrs = new Map<string, string>();
    return {
      hasAttribute(nome: string) {
        return attrs.has(nome);
      },
      getAttribute(nome: string) {
        return attrs.get(nome) ?? null;
      },
      setAttribute(nome: string, valor: string) {
        attrs.set(nome, valor);
      },
      focus: vi.fn(),
    };
  }

  it("não anuncia nem foca na carga inicial", () => {
    const doc = docAnuncioFalso();
    const alvo = alvoFoco();
    const r = aoTrocarPaginaA11y({
      chaveAnterior: null,
      chaveAtual: "ranking-municipios",
      titulo: "Ranking de municípios — Quantos Carros",
      alvoFoco: alvo,
      doc,
    });
    expect(r).toEqual({ focou: false, anunciou: false });
    expect(alvo.focus).not.toHaveBeenCalled();
    expect(doc.getElementById(ID_ANUNCIO_ROTA)).toBeNull();
  });

  it("não faz nada quando a chave da página não muda (filtro/query)", () => {
    const doc = docAnuncioFalso();
    const alvo = alvoFoco();
    anunciarTituloRota("Ranking de municípios — Quantos Carros", doc);
    const r = aoTrocarPaginaA11y({
      chaveAnterior: "ranking-municipios",
      chaveAtual: "ranking-municipios",
      titulo: "Ranking de municípios — Quantos Carros",
      alvoFoco: alvo,
      doc,
    });
    expect(r).toEqual({ focou: false, anunciou: false });
    expect(alvo.focus).not.toHaveBeenCalled();
  });

  it("foca e anuncia ao trocar de rota distinta", () => {
    const doc = docAnuncioFalso();
    const alvo = alvoFoco();
    const r = aoTrocarPaginaA11y({
      chaveAnterior: "mapa",
      chaveAtual: "ranking-municipios",
      titulo: "Ranking de municípios — Quantos Carros",
      alvoFoco: alvo,
      ativo: { tagName: "A" },
      doc,
    });
    expect(r.focou).toBe(true);
    expect(r.anunciou).toBe(true);
    expect(alvo.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(alvo.getAttribute("tabindex")).toBe("-1");
    expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Ranking de municípios`,
    );
  });

  it.each([
    ["#/", "mapa", "pesquisa"],
    ["#/pesquisa", "pesquisa", "brasil"],
    ["#/brasil", "brasil", "municipio"],
    ["#/municipio/3550308", "municipio", "estado"],
    ["#/estado/SP", "estado", "regiao"],
    ["#/regiao/sul", "regiao", "ranking-municipios"],
    ["#/rankings", "ranking-municipios", "exclusivos"],
    ["#/exclusivos", "exclusivos", "comparar"],
    ["#/comparar", "comparar", "duelo"],
    ["#/duelo", "duelo", "favoritos"],
    ["#/favoritos", "favoritos", "sobre"],
    ["#/sobre", "sobre", "mapa"],
  ] as const)(
    "anuncia e foca na troca envolvendo %s",
    (_hash, chaveAnterior, chaveAtual) => {
      const doc = docAnuncioFalso();
      const alvo = alvoFoco();
      reiniciarAnuncioRota();
      const r = aoTrocarPaginaA11y({
        chaveAnterior,
        chaveAtual,
        titulo: `Rota ${_hash} – Quantos Carros`,
        alvoFoco: alvo,
        ativo: { tagName: "BUTTON" },
        doc,
      });
      expect(r.focou).toBe(true);
      expect(r.anunciou).toBe(true);
      expect(alvo.focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).toMatch(
        new RegExp(`^${PREFIXO_ANUNCIO_ROTA} `),
      );
      expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).not.toMatch(
        /Quantos Carros/,
      );
    },
  );

  it("preserva o foco quando o usuário digita em input/select", () => {
    const doc = docAnuncioFalso();
    const alvo = alvoFoco();
    for (const tag of ["INPUT", "SELECT", "TEXTAREA"] as const) {
      reiniciarAnuncioRota();
      alvo.focus.mockClear();
      const r = aoTrocarPaginaA11y({
        chaveAnterior: "mapa",
        chaveAtual: "pesquisa",
        titulo: "Pesquisa avançada – Quantos Carros",
        alvoFoco: alvo,
        ativo: { tagName: tag },
        doc,
      });
      expect(r.focou).toBe(false);
      expect(r.anunciou).toBe(true);
      expect(alvo.focus).not.toHaveBeenCalled();
    }
  });
});

describe("integração CSS e main.ts", () => {
  it("a11y-navegacao importa CSS isolado (focus + moderno + print + sobre-a11y)", () => {
    const fonte = readFileSync(join(raiz, "src/a11y-navegacao.ts"), "utf8");
    expect(fonte).toContain('import "./a11y-focus.css"');
    expect(fonte).toContain('import "./a11y-navegacao-moderno.css"');
    expect(fonte).toContain('import "./print-polish.css"');
    expect(fonte).toContain('import "./sobre-a11y-ux-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
  });

  it("a11y-focus.css estiliza skip-link, :focus-visible e print", () => {
    const css = readFileSync(join(raiz, "src/a11y-focus.css"), "utf8");
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*clip-path:\s*inset\(50%\)/s);
    expect(css).toMatch(
      /\.pular-conteudo:focus-visible\s*\{[^}]*clip-path:\s*none/s,
    );
    expect(css).toMatch(
      /:where\([^)]+\):focus:not\(:focus-visible\)\s*\{[^}]*outline:\s*none/s,
    );
    expect(css).toMatch(
      /:where\([^)]+\):focus-visible\s*\{[^}]*outline:\s*2px\s+solid/s,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print\s*\{[^}]*\.pular-conteudo/s);
  });

  it("a11y-navegacao-moderno.css cobre skip-link, tema escuro, print e motion", () => {
    const css = readFileSync(
      join(raiz, "src/a11y-navegacao-moderno.css"),
      "utf8",
    );
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*z-index:\s*1100/s);
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*clip-path:\s*inset\(50%\)/s);
    expect(css).toMatch(
      /\.pular-conteudo:focus-visible\s*\{[^}]*clip-path:\s*none/s,
    );
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain(":focus-visible");
    expect(css).toContain(":focus:not(:focus-visible)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print\s*\{[^}]*\.pular-conteudo[\s\S]*?#qc-anuncio-rota/s,
    );
    expect(css).not.toMatch(/\.pular-conteudo:focus\s*,/);
    expect(css).not.toMatch(/\.pular-conteudo:focus\s*\{/);
  });

  it("main.ts usa o módulo dedicado com troca de rota", () => {
    const main = readFileSync(join(raiz, "src/main.ts"), "utf8");
    expect(main).toContain('from "./a11y-navegacao"');
    expect(main).toContain("iniciarA11yNavegacao()");
    expect(main).toContain("aoTrocarPaginaA11y(");
    expect(main).not.toContain('from "./pular-conteudo"');
    expect(main).not.toContain('from "./acessibilidade-rota"');
  });
});
