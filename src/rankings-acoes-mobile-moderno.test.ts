/**
 * `#/ranking(s)`: "Abrir na Pesquisa" no overflow "Mais ações"
 * (divulgação progressiva no mobile).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HASH_PESQUISA } from "./rotas";
import {
  htmlItemAbrirPesquisaCatalogoMM,
  htmlItensSecundariosCatalogoMM,
  hrefPesquisaCatalogoMM,
} from "./ranking-mm-ux";

const pagina = readFileSync(
  new URL("./pagina-ranking.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./rankings-acoes-mobile-moderno.css", import.meta.url),
  "utf8",
);
const ux = readFileSync(new URL("./ranking-mm-ux.ts", import.meta.url), "utf8");

describe("Abrir na Pesquisa recolhido em Mais ações", () => {
  it("pagina-ranking importa CSS isolado e não edita style.css / main.ts", () => {
    expect(pagina).toContain('import "./rankings-acoes-mobile-moderno.css"');
    expect(pagina).toContain('import "./ranking-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(pagina).toContain("rm-acoes-overflow");
    expect(pagina).toContain("htmlItensSecundariosCatalogoMM");
    expect(pagina).not.toContain("htmlAcaoPrimariaCatalogoMM");
    expect(pagina).not.toContain("rm-acao-primaria");
  });

  it("item Abrir na Pesquisa usa classe do menu e preserva href dos filtros", () => {
    const item = htmlItemAbrirPesquisaCatalogoMM("#/pesquisa?local=uf%3Asp");
    expect(item).toContain('class="rm-mais-acoes-item"');
    expect(item).toContain("Abrir na Pesquisa");
    expect(item).toContain('href="#/pesquisa?local=uf%3Asp"');
    expect(item).not.toContain("rm-acao-primaria");
    expect(item).not.toContain("mun-acao-destaque");

    const brasil = htmlItemAbrirPesquisaCatalogoMM();
    expect(brasil).toContain(`href="${HASH_PESQUISA}"`);
  });

  it("secundárias incluem Pesquisa primeiro com URL do recorte ativo", () => {
    const g = globalThis as {
      window?: { location: { pathname: string; search: string; hash: string } };
    };
    const prev = g.window;
    g.window = {
      location: { pathname: "/quantos-carros/", search: "", hash: "#/ranking" },
    };
    try {
      const hrefSp = hrefPesquisaCatalogoMM("SP");
      expect(hrefSp).toContain("local=uf%3Asp");

      const itens = htmlItensSecundariosCatalogoMM("SP", {
        hrefPesquisa: hrefSp,
      });
      expect(itens.indexOf("Abrir na Pesquisa")).toBeGreaterThanOrEqual(0);
      expect(itens.indexOf("Abrir na Pesquisa")).toBeLessThan(
        itens.indexOf("Exclusivos"),
      );
      expect(itens).toContain(`href="${hrefSp}"`);
      expect(itens).toContain("Exclusivos");
      expect(itens).toContain("Duelo de Modelos");
      expect(itens).toContain("Ver no mapa");

      const semPesquisa = htmlItensSecundariosCatalogoMM(null, {
        hrefPesquisa: null,
      });
      expect(semPesquisa).not.toContain("Abrir na Pesquisa");
      expect(semPesquisa).toContain("Exclusivos");
    } finally {
      if (prev === undefined) delete g.window;
      else g.window = prev;
    }
  });

  it("CSS cobre mobile 360px, tema escuro e print sem controles", () => {
    expect(css).toContain(".rm-chrome-acoes.rm-acoes-overflow");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media print");
    expect(css).toMatch(/@media print[\s\S]*display:\s*none/s);
    expect(css).toContain("prefers-reduced-motion");
    expect(ux).toContain("htmlItemAbrirPesquisaCatalogoMM");
  });
});
