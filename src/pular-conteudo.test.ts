import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  CLASSE_PULAR_CONTEUDO,
  HREF_PULAR_CONTEUDO,
  ROTULO_PULAR_CONTEUDO,
  aoClicarPularConteudo,
  focarAlvoPularConteudo,
  ligarPularConteudo,
  resolverAlvoPularConteudo,
} from "./pular-conteudo";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

function alvoFalso(opcoes: {
  id?: string;
  classe?: string;
  hidden?: boolean;
  tabindex?: string | null;
}) {
  const attrs = new Map<string, string>();
  if (opcoes.tabindex != null) attrs.set("tabindex", opcoes.tabindex);
  const foco = vi.fn();
  return {
    id: opcoes.id ?? "",
    className: opcoes.classe ?? "",
    hidden: opcoes.hidden ?? false,
    focus: foco,
    hasAttribute: (n: string) => attrs.has(n),
    getAttribute: (n: string) => attrs.get(n) ?? null,
    setAttribute: (n: string, v: string) => void attrs.set(n, v),
    removeAttribute: (n: string) => void attrs.delete(n),
  };
}

function docFalso(elementos: {
  principal?: ReturnType<typeof alvoFalso> | null;
  link?:
    | (ReturnType<typeof alvoFalso> & {
        addEventListener: ReturnType<typeof vi.fn>;
        removeEventListener: ReturnType<typeof vi.fn>;
      })
    | null;
}) {
  const mapaSel: Record<
    string,
    ReturnType<typeof alvoFalso> | null | undefined
  > = {
    "#conteudo-principal": elementos.principal,
    [`a.${CLASSE_PULAR_CONTEUDO}`]: elementos.link,
    [`.${CLASSE_PULAR_CONTEUDO}`]: elementos.link,
  };
  return {
    querySelector(sel: string) {
      return mapaSel[sel] ?? null;
    },
  };
}

describe("resolverAlvoPularConteudo", () => {
  it("sempre resolve para #conteudo-principal", () => {
    const principal = alvoFalso({
      id: "conteudo-principal",
      tabindex: "-1",
    });
    const doc = docFalso({ principal });
    expect(resolverAlvoPularConteudo(doc)).toBe(principal);
  });

  it("devolve null se o main não existir", () => {
    expect(resolverAlvoPularConteudo(docFalso({ principal: null }))).toBeNull();
  });
});

describe("focarAlvoPularConteudo", () => {
  it("garante tabindex=-1 e chama focus({ preventScroll: true })", () => {
    const alvo = alvoFalso({ id: "conteudo-principal" });
    focarAlvoPularConteudo(alvo);
    expect(alvo.getAttribute("tabindex")).toBe("-1");
    expect(alvo.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("não sobrescreve tabindex=-1 já presente", () => {
    const alvo = alvoFalso({ id: "conteudo-principal", tabindex: "-1" });
    const set = vi.spyOn(alvo, "setAttribute");
    focarAlvoPularConteudo(alvo);
    expect(set).not.toHaveBeenCalled();
    expect(alvo.focus).toHaveBeenCalledWith({ preventScroll: true });
  });
});

describe("aoClicarPularConteudo", () => {
  it("chama preventDefault e foca #conteudo-principal sem mudar o hash", () => {
    const principal = alvoFalso({
      id: "conteudo-principal",
      tabindex: "-1",
    });
    const doc = docFalso({ principal });
    const preventDefault = vi.fn();
    const hashAntes = "#/brasil";
    const location = { hash: hashAntes };

    aoClicarPularConteudo({ preventDefault }, doc);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(location.hash).toBe(hashAntes);
    expect(principal.focus).toHaveBeenCalledWith({ preventScroll: true });
  });
});

describe("ligarPularConteudo", () => {
  it("liga e remove o listener de click no link", () => {
    const ouvintes = new Set<EventListener>();
    const link = Object.assign(alvoFalso({ classe: CLASSE_PULAR_CONTEUDO }), {
      addEventListener: vi.fn((_t: string, fn: EventListener) => {
        ouvintes.add(fn);
      }),
      removeEventListener: vi.fn((_t: string, fn: EventListener) => {
        ouvintes.delete(fn);
      }),
    });
    const principal = alvoFalso({
      id: "conteudo-principal",
      tabindex: "-1",
    });
    const doc = docFalso({ link, principal });
    const limpar = ligarPularConteudo(doc as never);
    expect(link.addEventListener).toHaveBeenCalledWith(
      "click",
      expect.any(Function),
    );

    const preventDefault = vi.fn();
    for (const fn of [...ouvintes]) {
      fn({ preventDefault } as unknown as Event);
    }
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(principal.focus).toHaveBeenCalledWith({ preventScroll: true });

    limpar();
    expect(link.removeEventListener).toHaveBeenCalled();
    expect(ouvintes.size).toBe(0);
  });

  it("é no-op se o link não existir", () => {
    const limpar = ligarPularConteudo(docFalso({ link: null }) as never);
    expect(() => limpar()).not.toThrow();
  });
});

describe("pular-conteudo no HTML e CSS", () => {
  it("está presente como primeiro elemento focável no body", () => {
    const html = readFileSync(join(raiz, "index.html"), "utf8");
    const corpo = html.split("<body>")[1] ?? "";
    const primeiroFocavel = corpo.trimStart().slice(0, 220);
    expect(primeiroFocavel).toMatch(
      new RegExp(
        `<a\\s+class="${CLASSE_PULAR_CONTEUDO}"\\s+href="${HREF_PULAR_CONTEUDO}"`,
      ),
    );
    expect(html).toContain(ROTULO_PULAR_CONTEUDO);
    expect(html).toMatch(/<main\s+id="conteudo-principal"\s+tabindex="-1">/);
  });

  it("importa layout-chrome-moderno.css (não style.css / main.ts)", () => {
    const fonte = readFileSync(join(raiz, "src/pular-conteudo.ts"), "utf8");
    expect(fonte).toContain('import "./layout-chrome-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
    expect(readFileSync(join(raiz, "src/main.ts"), "utf8")).not.toContain(
      "layout-chrome-moderno",
    );
  });

  it("estilos: oculto por padrão, visível no :focus-visible, print e z-index", () => {
    const cssLegacy = readFileSync(join(raiz, "src/style.css"), "utf8");
    const cssChrome = readFileSync(
      join(raiz, "src/layout-chrome-moderno.css"),
      "utf8",
    );
    for (const css of [cssLegacy, cssChrome]) {
      const tela = css.split("@media print")[0] ?? css;
      expect(tela).toMatch(
        /\.pular-conteudo\s*\{[^}]*clip-path:\s*inset\(50%\)/s,
      );
      // Em tela: sem display:none (clip-path). Em @media print pode ocultar.
      expect(tela).not.toMatch(/\.pular-conteudo\s*\{[^}]*display:\s*none/s);
      expect(css).toMatch(
        /\.pular-conteudo:focus-visible\s*\{[^}]*clip-path:\s*none/s,
      );
      expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*z-index:\s*\d{3,}/s);
      expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*border-radius:/s);
    }
    expect(cssChrome).toContain("min-height: 44px");
    expect(cssChrome).toContain('data-tema="escuro"');
    const blocoPrint = cssChrome.split("@media print")[1] ?? "";
    expect(blocoPrint).toContain(".pular-conteudo");
    expect(blocoPrint).toMatch(/display:\s*none\s*!important/);
  });
});
