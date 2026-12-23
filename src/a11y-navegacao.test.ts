import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_ANUNCIO_ROTA,
  CLASSE_PULAR_CONTEUDO,
  HREF_PULAR_CONTEUDO,
  ID_ANUNCIO_ROTA,
  ROTULO_PULAR_CONTEUDO,
  anunciarTituloRota,
  aoTrocarPaginaA11y,
  focoEmCampoEditavel,
  garantirRegiaoAnuncioRota,
  garantirSkipLink,
  iniciarA11yNavegacao,
  reiniciarAnuncioRota,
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
      "Ranking de municípios — Quantos Carros",
    );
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
      "Ranking de municípios — Quantos Carros",
    );
  });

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
  it("a11y-navegacao importa a11y-focus.css e print-polish.css", () => {
    const fonte = readFileSync(join(raiz, "src/a11y-navegacao.ts"), "utf8");
    expect(fonte).toContain('import "./a11y-focus.css"');
    expect(fonte).toContain('import "./print-polish.css"');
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

  it("main.ts usa o módulo dedicado com troca de rota", () => {
    const main = readFileSync(join(raiz, "src/main.ts"), "utf8");
    expect(main).toContain('from "./a11y-navegacao"');
    expect(main).toContain("iniciarA11yNavegacao()");
    expect(main).toContain("aoTrocarPaginaA11y(");
    expect(main).not.toContain('from "./pular-conteudo"');
    expect(main).not.toContain('from "./acessibilidade-rota"');
  });
});
