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
  pagina?: ReturnType<typeof alvoFalso> | null;
  mapa?: ReturnType<typeof alvoFalso> | null;
  controles?: ReturnType<typeof alvoFalso> | null;
  principal?: ReturnType<typeof alvoFalso> | null;
  link?: (ReturnType<typeof alvoFalso> & {
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  }) | null;
}) {
  const mapaSel: Record<string, ReturnType<typeof alvoFalso> | null | undefined> =
    {
      "#pagina-municipio": elementos.pagina,
      "#mapa-area": elementos.mapa,
      ".controles": elementos.controles,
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
  it("foca a subpágina quando #pagina-municipio está visível", () => {
    const pagina = alvoFalso({ id: "pagina-municipio", hidden: false });
    const mapa = alvoFalso({ id: "mapa-area", hidden: true });
    const doc = docFalso({ pagina, mapa });
    expect(resolverAlvoPularConteudo(doc)).toBe(pagina);
  });

  it("foca a área do mapa quando a subpágina está oculta", () => {
    const pagina = alvoFalso({ id: "pagina-municipio", hidden: true });
    const mapa = alvoFalso({ id: "mapa-area", hidden: false });
    const doc = docFalso({ pagina, mapa });
    expect(resolverAlvoPularConteudo(doc)).toBe(mapa);
  });

  it("usa .controles se o mapa não estiver disponível", () => {
    const controles = alvoFalso({ classe: "controles", hidden: false });
    const doc = docFalso({
      pagina: alvoFalso({ hidden: true }),
      mapa: null,
      controles,
    });
    expect(resolverAlvoPularConteudo(doc)).toBe(controles);
  });

  it("cai em #conteudo-principal como fallback", () => {
    const principal = alvoFalso({
      id: "conteudo-principal",
      tabindex: "-1",
    });
    const doc = docFalso({
      pagina: null,
      mapa: null,
      controles: null,
      principal,
    });
    expect(resolverAlvoPularConteudo(doc)).toBe(principal);
  });
});

describe("focarAlvoPularConteudo", () => {
  it("garante tabindex=-1 e chama focus()", () => {
    const alvo = alvoFalso({ id: "mapa-area" });
    focarAlvoPularConteudo(alvo);
    expect(alvo.getAttribute("tabindex")).toBe("-1");
    expect(alvo.focus).toHaveBeenCalledOnce();
  });

  it("não sobrescreve tabindex=-1 já presente", () => {
    const alvo = alvoFalso({ id: "conteudo-principal", tabindex: "-1" });
    const set = vi.spyOn(alvo, "setAttribute");
    focarAlvoPularConteudo(alvo);
    expect(set).not.toHaveBeenCalled();
    expect(alvo.focus).toHaveBeenCalledOnce();
  });
});

describe("aoClicarPularConteudo", () => {
  it("chama preventDefault e não depende de location.hash", () => {
    const pagina = alvoFalso({ id: "pagina-municipio", hidden: false });
    const doc = docFalso({ pagina });
    const preventDefault = vi.fn();
    const hashAntes = "#/brasil";
    const location = { hash: hashAntes };

    aoClicarPularConteudo({ preventDefault }, doc);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(location.hash).toBe(hashAntes);
    expect(pagina.focus).toHaveBeenCalledOnce();
    expect(pagina.getAttribute("tabindex")).toBe("-1");
  });

  it("no mapa foca #mapa-area com tabindex=-1", () => {
    const mapa = alvoFalso({ id: "mapa-area", hidden: false });
    const doc = docFalso({
      pagina: alvoFalso({ hidden: true }),
      mapa,
    });
    const preventDefault = vi.fn();
    aoClicarPularConteudo({ preventDefault }, doc);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(mapa.focus).toHaveBeenCalledOnce();
    expect(mapa.getAttribute("tabindex")).toBe("-1");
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
    const pagina = alvoFalso({ id: "pagina-municipio", hidden: false });
    const doc = docFalso({ link, pagina });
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
    expect(pagina.focus).toHaveBeenCalledOnce();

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
    const primeiroFocavel = corpo.trimStart().slice(0, 200);
    expect(primeiroFocavel).toMatch(
      new RegExp(
        `<a\\s+class="${CLASSE_PULAR_CONTEUDO}"\\s+href="${HREF_PULAR_CONTEUDO}"`,
      ),
    );
    expect(html).toContain(ROTULO_PULAR_CONTEUDO);
    expect(html).toMatch(
      /<main\s+id="conteudo-principal"\s+tabindex="-1">/,
    );
  });

  it("estilos: oculto por padrão, visível no foco, print e z-index", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*clip-path:\s*inset\(50%\)/s);
    expect(css).not.toMatch(
      /\.pular-conteudo\s*\{[^}]*display:\s*none/s,
    );
    expect(css).toMatch(
      /\.pular-conteudo:(?:focus|focus-visible)\s*\{[^}]*clip-path:\s*none/s,
    );
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*z-index:\s*\d{3,}/s);
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*border-radius:/s);
    const blocoPrint = css.split("@media print")[1] ?? "";
    expect(blocoPrint).toContain(".pular-conteudo");
  });
});
