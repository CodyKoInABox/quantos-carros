/**
 * CSS + helpers do polimento unificado dos fluxos de comparação
 * (`#/comparar`, duelos MM e regiões). Isolado de style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  CLASSE_CMP_FLUXO_UX as CLASSE_UI,
  envolverDetalheComparar,
  htmlMaisAcoes,
  htmlTopoComparar,
} from "./comparar-ui";
import {
  CLASSE_CMP_FLUXO_UX as CLASSE_MM,
  CLASSE_CMP_MM_MODERNO,
  marcarCompararMmModerno,
  topModelosDaMarcaComparar,
} from "./comparar-mm";
import {
  CLASSE_CMP_FLUXO_UX as CLASSE_ROTAS,
  hashCompararMM,
  hashCompararMMAtualizarItens,
} from "./comparar-mm-rotas";
import {
  CLASSE_CMP_FLUXO_UX as CLASSE_REG,
  CLASSES_COMPARAR_TERRITORIO_MODERNO,
  marcarCompararTerritorioModerno,
} from "./comparar-regioes";
import { NOME_SEM_MODELO_INFORMADO } from "./dados-mm";
import type { IndiceMM } from "./mm";

const ler = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

const css = ler("comparar-fluxo-ux-moderno.css");
const ui = ler("comparar-ui.ts");
const mm = ler("comparar-mm.ts");
const rotas = ler("comparar-mm-rotas.ts");
const regioes = ler("comparar-regioes.ts");
const main = ler("main.ts");
const style = ler("style.css");

describe("comparar-fluxo-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não por style.css / main.ts", () => {
    expect(ui).toContain('import "./comparar-fluxo-ux-moderno.css"');
    expect(mm).toContain('import "./comparar-fluxo-ux-moderno.css"');
    expect(rotas).toContain('import "./comparar-fluxo-ux-moderno.css"');
    expect(regioes).toContain('import "./comparar-fluxo-ux-moderno.css"');
    expect(main).not.toContain("comparar-fluxo-ux-moderno");
    expect(style).not.toContain("comparar-fluxo-ux-moderno");
    expect(style).not.toContain("cmp-fluxo-ux");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre escopo, cartões, tabular-nums, foco, escuro, 360px, motion e print", () => {
    expect(css).toContain(".cmp-fluxo-ux");
    expect(css).toContain(".cmp-topo.cmp-fluxo-ux");
    expect(css).toContain(".cmp-detalhe.cmp-fluxo-ux");
    expect(css).toContain(".cmp-mais-acoes.cmp-fluxo-ux");
    expect(css).toContain(".cmp-fluxo-ux .cmp-mm-cartoes");
    expect(css).toContain(".cmp-fluxo-ux .cmp-mm-cartao");
    expect(css).toContain(".cmp-fluxo-ux .cmp-placar");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.cmp-fluxo-ux \.cmp-mm-cartoes[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-mais-acoes\.cmp-fluxo-ux[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-fluxo-ux \.cmp-seletor[\s\S]*display:\s*none\s*!important/,
    );
  });

  it("360px: fichas/cartões sem cortar nome, selo de exclusivos nem ações", () => {
    const bloco360 = css.slice(css.indexOf("@media (max-width: 360px)"));
    const fim360 = bloco360.search(/\n@media /);
    const mobile = fim360 === -1 ? bloco360 : bloco360.slice(0, fim360);

    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-fichas\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha\s*\{[\s\S]*?flex-wrap:\s*wrap/,
    );
    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha a[\s\S]*?white-space:\s*normal[\s\S]*?overflow-wrap:\s*anywhere/,
    );
    expect(mobile).toContain(".cmp-exc-chip");
    expect(mobile).toContain(".exc-selo-mm");
    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha-acoes\s*\{[^}]*flex-direction:\s*row/,
    );
    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha-acoes\s*\{[^}]*flex-wrap:\s*nowrap/,
    );
    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha-acoes\s*\{[^}]*width:\s*max-content/,
    );
    expect(mobile).not.toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha-acoes\s*\{[^}]*flex-wrap:\s*wrap(?:\s|;|})/,
    );
    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha-acoes button\s*\{[^}]*width:\s*auto/,
    );
    expect(mobile).toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha-acoes button\s*\{[^}]*flex:\s*0\s+0\s+auto/,
    );
    expect(mobile).not.toMatch(
      /\.cmp-fluxo-ux \.cmp-ficha-acoes button\s*\{[^}]*width:\s*100%/,
    );
    expect(mobile).not.toMatch(/text-overflow:\s*ellipsis/);
  });

  it("seletor de modo com ativo além da cor, 64rem, 360px e print", () => {
    expect(css).toContain(".cmp-fluxo-ux .abas-comparar");
    expect(css).toContain(".cmp-topo.cmp-fluxo-ux ~ .abas-comparar");
    expect(css).toContain('aria-current="page"');
    expect(css).toContain(".aba-ranking.aba-ativa");
    // Indicador ativo além da cor (traço inset + peso).
    expect(css).toMatch(
      /\.abas-comparar[\s\S]*aria-current="page"[\s\S]*box-shadow:\s*inset 0 -2\.5px 0/,
    );
    expect(css).toMatch(
      /\.abas-comparar[\s\S]*aria-current="page"[\s\S]*font-weight:\s*750/,
    );
    expect(css).toContain("@media (min-width: 64rem)");
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.abas-comparar[\s\S]*overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-fluxo-ux \.abas-comparar[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /\.abas-comparar \.aba-ranking:focus-visible[\s\S]*outline:\s*2px solid/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.abas-comparar \.aba-ranking[\s\S]*transition:\s*none/,
    );
  });

  it("estado inicial sem placar: sem stretch ocioso até o rodapé (64rem)", () => {
    // Não estica #conteudo-principal / .pagina quando não há comparação ativa.
    expect(css).toMatch(
      /:not\(\s*:has\(\.cmp-placar\)\s*\)[\s\S]*#conteudo-principal[\s\S]*flex:\s*0 1 auto/,
    );
    expect(css).toMatch(
      /\.pagina\.cmp-pagina-limpa:has\(>\s*\.cmp-topo\.cmp-fluxo-ux\):not\(\s*:has\(\.cmp-placar\)\s*\)[\s\S]*flex:\s*0 1 auto/,
    );
    expect(css).toMatch(
      /\.pagina\.cmp-fluxo-ux:not\(\s*:has\(\.cmp-placar\)\s*\)[\s\S]*min-height:\s*0/,
    );
    // Desktop: padding inferior elegante; comparação ativa mantém flex.
    expect(css).toMatch(
      /@media \(min-width: 64rem\)[\s\S]*:not\(\s*:has\(\.cmp-placar\)\s*\)[\s\S]*padding-block-end:\s*1\.65rem/,
    );
    expect(css).toMatch(
      /@media \(min-width: 64rem\)[\s\S]*:has\(\s*\.cmp-placar\s*\)[\s\S]*flex:\s*1 1 auto/,
    );
    // Exemplos sem margem inferior morta; destaque no desktop.
    expect(css).toMatch(/\.cmp-exemplos[\s\S]*margin-bottom:\s*0/);
    expect(css).toMatch(
      /@media \(min-width: 64rem\)[\s\S]*\.cmp-exemplos[\s\S]*margin-top:\s*0\.85rem/,
    );
    // Não quebra escuro / 360 / print já cobertos nos testes acima.
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media print");
  });
});

describe("marcação observável do escopo cmp-fluxo-ux", () => {
  it("constante alinhada entre ui, rotas, mm e regiões", () => {
    expect(CLASSE_UI).toBe("cmp-fluxo-ux");
    expect(CLASSE_ROTAS).toBe("cmp-fluxo-ux");
    expect(CLASSE_MM).toBe("cmp-fluxo-ux");
    expect(CLASSE_REG).toBe("cmp-fluxo-ux");
    expect(CLASSES_COMPARAR_TERRITORIO_MODERNO).toContain("cmp-fluxo-ux");
  });

  it("htmlTopoComparar / Mais ações / details expõem a classe", () => {
    const topo = htmlTopoComparar({
      hrefVoltar: "#/",
      maisAcoes: htmlMaisAcoes(
        ['<button type="button" data-x>X</button>'],
        "fluxo-t1",
      ),
    });
    expect(topo).toContain(`class="cmp-topo ${CLASSE_UI}"`);
    expect(topo).toContain(`class="cmp-mais-acoes ${CLASSE_UI}"`);
    expect(topo).toContain("Mais ações");

    const detalhe = envolverDetalheComparar("Resumo geral", "<p>ok</p>");
    expect(detalhe).toContain(`class="cmp-detalhe ${CLASSE_UI}"`);
    expect(detalhe).toContain("data-cmp-detalhe");
    expect(detalhe).not.toMatch(/<details[^>]*\sopen/);
  });

  it("marcarCompararMmModerno liga cmp-fluxo-ux junto do escopo MM", () => {
    const el = {
      classList: {
        _set: new Set<string>(),
        toggle(nome: string, forcar?: boolean) {
          if (forcar) this._set.add(nome);
          else this._set.delete(nome);
        },
        contains(nome: string) {
          return this._set.has(nome);
        },
      },
    };
    marcarCompararMmModerno(el as unknown as Element, true);
    expect(el.classList.contains(CLASSE_CMP_MM_MODERNO)).toBe(true);
    expect(el.classList.contains("cmp-pagina-limpa")).toBe(true);
    expect(el.classList.contains(CLASSE_MM)).toBe(true);
    marcarCompararMmModerno(el as unknown as Element, false);
    expect(el.classList.contains(CLASSE_MM)).toBe(false);
    marcarCompararMmModerno(null, true);
  });

  it("marcarCompararTerritorioModerno inclui cmp-fluxo-ux em regiões", () => {
    const added: string[] = [];
    const el = {
      classList: {
        add: (...noms: string[]) => {
          added.push(...noms);
        },
      },
    };
    marcarCompararTerritorioModerno(el as unknown as HTMLElement);
    expect(added).toContain("cmp-pagina-limpa");
    expect(added).toContain("cmp-territorio-moderno");
    expect(added).toContain("dsg-territorio");
    expect(added).toContain(CLASSE_REG);
  });
});

describe("regras de produto preservadas (Sem modelo / com_modelo)", () => {
  const indice = {
    marcas: [{ id: 1, slug: "bugatti", nome: "Bugatti", total: 100 }],
    modelos: [
      {
        id: 10,
        marca: 1,
        slug: "sem-modelo-informado",
        nome: NOME_SEM_MODELO_INFORMADO,
        grupo: "veiculo",
        total: 90,
      },
      {
        id: 11,
        marca: 1,
        slug: "chiron",
        nome: "Chiron",
        grupo: "veiculo",
        total: 8,
      },
      {
        id: 12,
        marca: 1,
        slug: "veyron",
        nome: "Veyron",
        grupo: "veiculo",
        total: 2,
      },
    ],
  } as unknown as IndiceMM;

  it('topModelosDaMarcaComparar sempre exclui "Sem modelo informado"', () => {
    const semFlag = topModelosDaMarcaComparar(indice, 1, 5, false);
    const comFlag = topModelosDaMarcaComparar(indice, 1, 5, true);
    expect(semFlag.every((m) => m.nome !== NOME_SEM_MODELO_INFORMADO)).toBe(
      true,
    );
    expect(comFlag.every((m) => m.nome !== NOME_SEM_MODELO_INFORMADO)).toBe(
      true,
    );
    expect(semFlag.map((m) => m.slug)).toEqual(["chiron", "veyron"]);
    expect(comFlag.map((m) => m.slug)).toEqual(["chiron", "veyron"]);
  });

  it("hashCompararMM respeita ?com_modelo=1 só em marcas", () => {
    expect(
      hashCompararMM("marcas", ["volkswagen", "fiat"], { comModelo: true }),
    ).toBe("#/comparar/marcas?itens=volkswagen,fiat&com_modelo=1");
    expect(
      hashCompararMM("marcas", ["volkswagen", "fiat"], { comModelo: false }),
    ).toBe("#/comparar/marcas?itens=volkswagen,fiat");
    expect(
      hashCompararMM("modelos", ["volkswagen/gol", "fiat/uno"], {
        comModelo: true,
      }),
    ).toBe("#/comparar/modelos?itens=volkswagen/gol,fiat/uno");
  });

  it("hashCompararMMAtualizarItens preserva com_modelo=1 ao inverter", () => {
    expect(
      hashCompararMMAtualizarItens(
        "#/comparar/marcas?itens=vw,fiat&com_modelo=1&uf=sp",
        "marcas",
        ["fiat", "vw"],
      ),
    ).toBe("#/comparar/marcas?itens=fiat,vw&com_modelo=1&uf=sp");
    expect(
      hashCompararMMAtualizarItens(
        "#/comparar/modelos?itens=vw/gol,fiat/uno&com_modelo=1",
        "modelos",
        ["fiat/uno", "vw/gol"],
      ),
    ).toBe("#/comparar/modelos?itens=fiat/uno,vw/gol");
  });
});
