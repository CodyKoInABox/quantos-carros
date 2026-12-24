import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  CLASSE_ANUNCIO_ROTA,
  ID_ANUNCIO_ROTA,
  PREFIXO_ANUNCIO_ROTA,
  anunciarTituloRota,
  garantirRegiaoAnuncioRota,
  reiniciarAnuncioRota,
  textoAnuncioTrocaRota,
  ultimoTituloRotaAnunciado,
} from "./acessibilidade-rota";
import {
  CLASSE_PULAR_CONTEUDO,
  HREF_PULAR_CONTEUDO,
  ROTULO_PULAR_CONTEUDO,
} from "./pular-conteudo";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  reiniciarAnuncioRota();
});

function docFalso() {
  const nos = new Map<string, HTMLElement>();
  const bodyFilhos: HTMLElement[] = [];
  const body = {
    appendChild(no: Node) {
      const el = no as HTMLElement;
      if (el.id) nos.set(el.id, el);
      bodyFilhos.push(el);
      return no;
    },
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
        },
        getAttribute(nome: string) {
          return attrs.get(nome) ?? null;
        },
      };
      return el as unknown as HTMLElement;
    },
    body,
    _filhos: bodyFilhos,
  };
}

describe("garantirRegiaoAnuncioRota", () => {
  it("cria região aria-live polite, atomic e sr-only", () => {
    const doc = docFalso();
    const regiao = garantirRegiaoAnuncioRota(doc);
    expect(regiao.id).toBe(ID_ANUNCIO_ROTA);
    expect(regiao.className).toBe(CLASSE_ANUNCIO_ROTA);
    expect(regiao.getAttribute("role")).toBe("status");
    expect(regiao.getAttribute("aria-live")).toBe("polite");
    expect(regiao.getAttribute("aria-atomic")).toBe("true");
    expect(doc._filhos).toHaveLength(1);
  });

  it("reutiliza a região existente sem duplicar no DOM", () => {
    const doc = docFalso();
    const a = garantirRegiaoAnuncioRota(doc);
    const b = garantirRegiaoAnuncioRota(doc);
    expect(a).toBe(b);
    expect(doc._filhos).toHaveLength(1);
    expect(doc._filhos.filter((el) => el.id === ID_ANUNCIO_ROTA)).toHaveLength(
      1,
    );
  });
});

describe("textoAnuncioTrocaRota", () => {
  it("produz anúncio conciso em pt-BR", () => {
    expect(textoAnuncioTrocaRota("Pesquisa avançada – Quantos Carros")).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Pesquisa avançada`,
    );
    expect(textoAnuncioTrocaRota("")).toBe("");
  });
});

describe("anunciarTituloRota", () => {
  it("anuncia o título na região live", () => {
    const doc = docFalso();
    expect(anunciarTituloRota("Pesquisa avançada – Quantos Carros", doc)).toBe(
      true,
    );
    const regiao = doc.getElementById(ID_ANUNCIO_ROTA)!;
    expect(regiao.textContent).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Pesquisa avançada`,
    );
    expect(ultimoTituloRotaAnunciado()).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Pesquisa avançada`,
    );
  });

  it("evita anúncios duplicados para o mesmo título", () => {
    const doc = docFalso();
    expect(anunciarTituloRota("Favoritos – Quantos Carros", doc)).toBe(true);
    expect(anunciarTituloRota("Favoritos – Quantos Carros", doc)).toBe(false);
    expect(anunciarTituloRota("  Favoritos – Quantos Carros  ", doc)).toBe(
      false,
    );
    expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Favoritos`,
    );
  });

  it("anuncia de novo quando o título muda", () => {
    const doc = docFalso();
    anunciarTituloRota("Mapa", doc);
    expect(anunciarTituloRota("Município 3550308 – Quantos Carros", doc)).toBe(
      true,
    );
    expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Município 3550308`,
    );
  });

  it("ignora título vazio e documento ausente", () => {
    expect(anunciarTituloRota("   ")).toBe(false);
    expect(anunciarTituloRota("Ok", undefined)).toBe(false);
  });
});

describe("skip-link e :focus-visible no HTML/CSS", () => {
  it("index.html tem skip-link como primeiro focável e main com tabindex=-1", () => {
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

  it("style.css define tokens de anel e skip-link só no teclado", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    expect(css).toMatch(/--cor-anel-foco:\s*#d9480f;/);
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?--cor-anel-foco:\s*#fb923c;/,
    );
    expect(css).toMatch(
      /:where\(\s*a,\s*button,\s*input,\s*select,\s*textarea,\s*summary\s*\):focus-visible\s*\{[^}]*outline:\s*2px\s+solid\s+var\(--cor-anel-foco\)/s,
    );
    expect(css).toMatch(
      /\.pular-conteudo:focus-visible\s*\{[^}]*clip-path:\s*none/s,
    );
    // Clique com mouse não deve revelar o skip-link via :focus sozinho.
    expect(css).not.toMatch(/\.pular-conteudo:focus\s*,/);
    expect(css).not.toMatch(/\.pular-conteudo:focus\s*\{/);
  });

  it("a11y-navegacao-moderno.css reforça skip-link, escuro, print e motion", () => {
    const css = readFileSync(
      join(raiz, "src/a11y-navegacao-moderno.css"),
      "utf8",
    );
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*z-index:\s*1100/s);
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print\s*\{[^}]*\.pular-conteudo/s);
  });
});

describe("integração em main.ts", () => {
  it("anuncia o título ao trocar de página SPA via a11y-navegacao", () => {
    const main = readFileSync(join(raiz, "src/main.ts"), "utf8");
    expect(main).toContain('from "./a11y-navegacao"');
    expect(main).toContain("iniciarA11yNavegacao()");
    expect(main).toContain("aoTrocarPaginaA11y(");
    expect(main).toContain("titulo: metaPorRota(rota).titulo");
  });
});

describe("ponte acessibilidade → atalhos-teclado", () => {
  it("acessibilidade-rota reexporta o módulo de acessibilidade", () => {
    const fonte = readFileSync(
      join(raiz, "src/acessibilidade-rota.ts"),
      "utf8",
    );
    expect(fonte).toContain('from "./acessibilidade"');
    expect(fonte).toContain("carregarAjudaAtalhosTeclado");
    expect(fonte).toContain('import "./sobre-a11y-ux-moderno.css"');
  });

  it("acessibilidade carrega a ajuda de atalhos sob demanda", () => {
    const fonte = readFileSync(join(raiz, "src/acessibilidade.ts"), "utf8");
    expect(fonte).toContain('import("./atalhos-teclado")');
    expect(fonte).toContain("carregarAjudaAtalhosTeclado");
  });
});

describe("reiniciarAnuncioRota", () => {
  it("permite reanunciar o mesmo título após reinício", () => {
    const doc = docFalso();
    expect(anunciarTituloRota("Sobre os dados – Quantos Carros", doc)).toBe(
      true,
    );
    reiniciarAnuncioRota();
    expect(ultimoTituloRotaAnunciado()).toBe("");
    expect(anunciarTituloRota("Sobre os dados – Quantos Carros", doc)).toBe(
      true,
    );
    expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).toBe(
      `${PREFIXO_ANUNCIO_ROTA} Sobre os dados`,
    );
  });
});
