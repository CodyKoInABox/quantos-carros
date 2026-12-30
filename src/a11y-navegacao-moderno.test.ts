/**
 * CSS moderno da navegação acessível: skip-link, foco e impressão.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  ID_ANUNCIO_ROTA,
  PREFIXO_ANUNCIO_ROTA,
  anunciarTituloRota,
  garantirRegiaoAnuncioRota,
  reiniciarAnuncioRota,
  textoAnuncioTrocaRota,
} from "./a11y-navegacao";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(raiz, "src/a11y-navegacao-moderno.css"), "utf8");
const modulo = readFileSync(join(raiz, "src/a11y-navegacao.ts"), "utf8");
const styleCss = readFileSync(join(raiz, "src/style.css"), "utf8");
const main = readFileSync(join(raiz, "src/main.ts"), "utf8");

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
          if (nome === "id") el.id = valor;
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

describe("a11y-navegacao-moderno.css (isolamento)", () => {
  it("é importado por a11y-navegacao e não por style.css / main.ts", () => {
    expect(modulo).toContain('import "./a11y-navegacao-moderno.css"');
    expect(modulo).toContain('import "./a11y-focus.css"');
    expect(modulo).toContain('import "./print-polish.css"');
    expect(styleCss).not.toContain("a11y-navegacao-moderno");
    expect(main).not.toContain('import "./a11y-navegacao-moderno.css"');
    expect(main).not.toContain('import "./a11y-focus.css"');
  });

  it("skip-link: contraste, z-index alto, :focus-visible e alvo ≥44px", () => {
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*z-index:\s*1100/s);
    expect(css).toMatch(/\.pular-conteudo\s*\{[^}]*clip-path:\s*inset\(50%\)/s);
    expect(css).toMatch(
      /\.pular-conteudo:focus-visible\s*\{[^}]*clip-path:\s*none/s,
    );
    expect(css).toMatch(
      /\.pular-conteudo:focus-visible\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(css).toMatch(
      /\.pular-conteudo:focus-visible\s*\{[^}]*outline:\s*3px\s+solid/s,
    );
    // Só teclado: sem regra `.pular-conteudo:focus` sozinha.
    expect(css).not.toMatch(/\.pular-conteudo:focus\s*,/);
    expect(css).not.toMatch(/\.pular-conteudo:focus\s*\{/);
  });

  it("modo escuro, landmarks :focus-visible e forced-colors", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(
      /\[data-tema="escuro"\]\s*\.pular-conteudo:focus-visible/,
    );
    expect(css).toContain("#conteudo-principal:focus:not(:focus-visible)");
    expect(css).toContain("#conteudo-principal:focus-visible");
    expect(css).toContain("@media (forced-colors: active)");
  });

  it("respeita prefers-reduced-motion e oculta em @media print", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.pular-conteudo\s*\{[^}]*transition:\s*none/s,
    );
    expect(css).toMatch(
      /@media print\s*\{[^}]*\.pular-conteudo[\s\S]*?#qc-anuncio-rota[\s\S]*?display:\s*none\s*!important/s,
    );
  });
});

describe("anúncio ARIA de troca de rota (moderno)", () => {
  it("formata títulos das rotas principais em português claro", () => {
    const casos: Array<[string, string]> = [
      ["#/", "Quantos carros tem no Brasil? Frota por cidade – Quantos Carros"],
      ["#/pesquisa", "Pesquisa avançada – Quantos Carros"],
      ["#/brasil", "Brasil – Quantos Carros"],
      ["#/municipio/3550308", "São Paulo (SP) – Quantos Carros"],
      ["#/estado/SP", "São Paulo – Quantos Carros"],
      ["#/regiao/sul", "Sul – Quantos Carros"],
      ["#/rankings", "Ranking de municípios – Quantos Carros"],
      ["#/exclusivos", "Marcas exclusivas – Quantos Carros"],
      ["#/comparar", "Comparar cidades – Quantos Carros"],
      ["#/duelo", "Duelo de modelos – Quantos Carros"],
      ["#/favoritos", "Favoritos – Quantos Carros"],
      ["#/sobre", "Sobre os dados – Quantos Carros"],
    ];
    for (const [hash, titulo] of casos) {
      const anuncio = textoAnuncioTrocaRota(titulo);
      expect(anuncio, hash).toMatch(new RegExp(`^${PREFIXO_ANUNCIO_ROTA} `));
      expect(anuncio, hash).not.toMatch(/Quantos Carros/);
      expect(anuncio.trim().length, hash).toBeGreaterThan(
        PREFIXO_ANUNCIO_ROTA.length + 1,
      );
    }
  });

  it("não duplica a região aria-live e não anuncia em branco", () => {
    const doc = docFalso();
    garantirRegiaoAnuncioRota(doc);
    garantirRegiaoAnuncioRota(doc);
    expect(doc._filhos.filter((el) => el.id === ID_ANUNCIO_ROTA)).toHaveLength(
      1,
    );
    expect(anunciarTituloRota("   ", doc)).toBe(false);
    expect(anunciarTituloRota(" – Quantos Carros", doc)).toBe(false);
    expect(doc.getElementById(ID_ANUNCIO_ROTA)!.textContent).toBe("");
  });
});
