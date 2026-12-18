/**
 * Testes da estrela compacta nas sugestões de município da busca global.
 */

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  botaoFavoritoSugestaoBusca,
  cliqueEhFavoritoSugestao,
  htmlItemSugestaoBusca,
} from "./busca-ui";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";

const SP = { codigo: "3550308", nome: "São Paulo", uf: "SP" };
const RJ = { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" };

function armazem(inicial: Record<string, string> = {}) {
  const store = { ...inicial };
  return {
    getItem: (k: string) => (k in store ? store[k]! : null),
    setItem: (k: string, v: string) => {
      store[k] = v;
    },
    removeItem: (k: string) => {
      delete store[k];
    },
  };
}

describe("botaoFavoritoSugestaoBusca", () => {
  it("usa soIcone com tabindex=-1 e rótulos contextuais", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = botaoFavoritoSugestaoBusca(SP.codigo, SP.nome, SP.uf, store);
    const hRj = botaoFavoritoSugestaoBusca(RJ.codigo, RJ.nome, RJ.uf, store);

    expect(hSp).toContain('tabindex="-1"');
    expect(hSp).toContain('data-favorito="3550308"');
    expect(hSp).toContain('data-favorito-nome="São Paulo"');
    expect(hSp).toContain('data-favorito-uf="SP"');
    expect(hSp).toContain('aria-label="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toContain('title="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toMatch(
      /data-favorito="3550308"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-favorito="3550308"/,
    );
    expect(hSp).toContain("favorito-icone-cheia");
    expect(hSp).toContain('class="sr-only"');
    expect(hSp).toContain("btn-favorito");

    expect(hRj).toContain('tabindex="-1"');
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toMatch(
      /data-favorito="3304557"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-favorito="3304557"/,
    );
    expect(hRj).toContain("favorito-icone");
    expect(hRj).not.toContain("favorito-icone-cheia");
  });
});

describe("htmlItemSugestaoBusca", () => {
  it("renderiza estrela só em sugestões de município (não estado/marca/modelo)", () => {
    const store = armazem();
    const cidade = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: SP.nome,
        detalhe: SP.uf,
        href: `#/municipio/${SP.codigo}-sao-paulo`,
        codigo: SP.codigo,
        uf: SP.uf,
      },
      0,
      "busca-cidades",
      store,
    );
    const estado = htmlItemSugestaoBusca(
      {
        tipo: "estado",
        nome: "São Paulo",
        detalhe: "SP",
        href: "#/estado/SP",
      },
      1,
    );
    const marca = htmlItemSugestaoBusca(
      {
        tipo: "marca",
        nome: "Chevrolet",
        detalhe: "marca",
        href: "#/marca/chevrolet",
      },
      2,
    );
    const modelo = htmlItemSugestaoBusca(
      {
        tipo: "modelo",
        nome: "Onix",
        detalhe: "modelo · Chevrolet",
        href: "#/modelo/chevrolet/onix",
      },
      3,
    );
    const regiao = htmlItemSugestaoBusca(
      {
        tipo: "regiao",
        nome: "Sudeste",
        detalhe: "região",
        href: "#/regiao/sudeste",
      },
      4,
    );

    expect(cidade).toContain('data-tipo="cidade"');
    expect(cidade).toContain('data-favorito="3550308"');
    expect(cidade).toContain("btn-favorito");
    expect(cidade).toContain('class="busca-direita"');
    expect(cidade).toContain('aria-pressed="false"');
    expect(cidade).toContain('aria-label="Favoritar São Paulo (SP)"');

    for (const h of [estado, marca, modelo, regiao]) {
      expect(h).not.toContain("data-favorito");
      expect(h).not.toContain("btn-favorito");
    }
  });

  it("mostra estado favorita vs. não favorita (aria-pressed e ícone)", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: SP.nome,
        detalhe: SP.uf,
        href: `#/municipio/${SP.codigo}-sao-paulo`,
        codigo: SP.codigo,
        uf: SP.uf,
      },
      0,
      "busca-cidades",
      store,
    );
    const hRj = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: RJ.nome,
        detalhe: RJ.uf,
        href: `#/municipio/${RJ.codigo}-rio-de-janeiro`,
        codigo: RJ.codigo,
        uf: RJ.uf,
      },
      1,
      "busca-cidades",
      store,
    );

    expect(hSp).toContain('aria-pressed="true"');
    expect(hSp).toContain("favorito-icone-cheia");
    expect(hSp).toContain('aria-label="Remover São Paulo (SP) das favoritas"');
    expect(hRj).toContain('aria-pressed="false"');
    expect(hRj).not.toContain("favorito-icone-cheia");
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
  });

  it("módulo e CSS integram a estrela na busca (soIcone, print)", () => {
    const modulo = readFileSync(
      new URL("./busca-ui.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("botaoFavorito");
    expect(modulo).toContain("soIcone: true");
    expect(modulo).toContain("tabindex");
    expect(modulo).toContain("cliqueEhFavoritoSugestao");
    expect(modulo).toContain("stopPropagation");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".busca-lista .btn-favorito");
    expect(css).toContain(".busca-direita");
    // Já oculto em @media print via .btn-favorito / [data-favorito].
    expect(css).toMatch(/@media print[\s\S]*\.btn-favorito/);
  });
});

describe("cliqueEhFavoritoSugestao", () => {
  it("identifica clique na estrela sem confundir com o item", () => {
    const botao = {
      closest(sel: string) {
        return sel === "[data-favorito]" ? botao : null;
      },
    };
    const li = {
      closest(sel: string) {
        return sel === "li[data-i]" ? li : null;
      },
    };
    expect(cliqueEhFavoritoSugestao(botao as unknown as EventTarget)).toBe(
      true,
    );
    expect(cliqueEhFavoritoSugestao(li as unknown as EventTarget)).toBe(false);
    expect(cliqueEhFavoritoSugestao(null)).toBe(false);
  });

  it("alterna favorito no clique sem acionar seleção do item", () => {
    const store = armazem();
    const attrs = new Map<string, string>([
      ["data-favorito", SP.codigo],
      ["data-favorito-nome", SP.nome],
      ["data-favorito-uf", SP.uf],
      ["aria-pressed", "false"],
      ["aria-label", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
      ["title", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
    ]);
    const span = { textContent: "Favoritar" };
    let iconeHtml = "vazia";
    const botao = {
      getAttribute: (n: string) => attrs.get(n) ?? null,
      setAttribute: (n: string, v: string) => {
        attrs.set(n, v);
      },
      querySelector: (sel: string) => {
        if (sel === "span") return span;
        if (sel === ".favorito-icone") {
          return {
            get className() {
              return iconeHtml === "cheia"
                ? "favorito-icone favorito-icone-cheia"
                : "favorito-icone";
            },
            set outerHTML(html: string) {
              iconeHtml = html.includes("favorito-icone-cheia")
                ? "cheia"
                : "vazia";
            },
          };
        }
        return null;
      },
      insertAdjacentHTML() {
        /* no-op */
      },
      closest(sel: string) {
        return sel === "[data-favorito]" ? botao : null;
      },
    };
    const ouvintes = new Set<EventListener>();
    const raiz = {
      addEventListener(_t: string, fn: EventListener) {
        ouvintes.add(fn);
      },
      removeEventListener(_t: string, fn: EventListener) {
        ouvintes.delete(fn);
      },
      querySelectorAll(sel: string) {
        return sel === "[data-favorito]" ? [botao] : [];
      },
    } as unknown as ParentNode;

    let selecionou = false;
    const aoClicarLista = (ev: { target: unknown }) => {
      // Espelha o early-return de `criarBusca` antes de `escolher`.
      if (cliqueEhFavoritoSugestao(ev.target as EventTarget)) return;
      selecionou = true;
    };

    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);

    aoClicarLista({ target: botao });
    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);

    expect(selecionou).toBe(false);
    expect(ehFavorito(SP.codigo, store)).toBe(true);
    expect(botao.getAttribute("aria-pressed")).toBe("true");
    expect(botao.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(span.textContent).toBe("Favorita");
    expect(iconeHtml).toBe("cheia");
    expect(aoMudar).toHaveBeenCalledTimes(1);

    limpar();
  });
});
