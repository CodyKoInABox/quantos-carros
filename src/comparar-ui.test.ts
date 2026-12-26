/**
 * Helpers de UI do redesign de #/comparar e #/comparar/modelos (Duelo).
 * Sem jsdom: markup e CSS; listeners são exercitados via mocks mínimos.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  CLASSE_CMP_FLUXO_UX,
  CLASSE_CMP_TOPO_MAIS,
  SUMARIO_CMP_TOPO_MAIS,
  SUMARIO_CMP_TOPO_MAIS_SUGESTOES,
  botaoInverterSelecao,
  envolverDetalheComparar,
  fichasComInverterEntre,
  htmlAcoesSecundariasTopoComparar,
  htmlDetalheAssincrono,
  htmlMaisAcoes,
  htmlTopoComparar,
  ligarDetalhesImpressao,
  ligarMaisAcoes,
} from "./comparar-ui";

const raizRepo = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("htmlMaisAcoes", () => {
  it("monta menu com gatilho, painel popover e itens", () => {
    const html = htmlMaisAcoes(
      [
        '<button type="button" class="copiar-link" data-baixar-csv>Baixar CSV</button>',
        '<button type="button" class="copiar-link" data-imprimir>Imprimir / PDF</button>',
        "",
      ],
      "cmp-teste-mais",
    );
    expect(html).toContain("Mais ações");
    expect(html).toContain(`class="cmp-mais-acoes ${CLASSE_CMP_FLUXO_UX}"`);
    expect(html).toContain('id="cmp-teste-mais"');
    expect(html).toContain('popovertarget="cmp-teste-mais-painel"');
    expect(html).toContain('popover="auto"');
    expect(html).toContain('role="menu"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("data-baixar-csv");
    expect(html).toContain("data-imprimir");
    expect(html).toContain('role="menuitem"');
  });

  it("devolve vazio sem itens úteis", () => {
    expect(htmlMaisAcoes([])).toBe("");
    expect(htmlMaisAcoes(["", "  "])).toBe("");
  });
});

describe("htmlTopoComparar", () => {
  it("combina voltar e menu", () => {
    const html = htmlTopoComparar({
      hrefVoltar: "#/",
      maisAcoes: htmlMaisAcoes(
        ['<button type="button" data-x>X</button>'],
        "t1",
      ),
      acoesPrimarias:
        '<button type="button" class="mun-acao duelo-aleatorio">Duelo aleatório</button>',
    });
    expect(html).toContain(`class="cmp-topo ${CLASSE_CMP_FLUXO_UX}"`);
    expect(html).toContain("data-voltar");
    expect(html).toContain("← Voltar ao mapa");
    expect(html).toContain("Mais ações");
    expect(html).toContain("Duelo aleatório");
  });
});

describe("htmlAcoesSecundariasTopoComparar", () => {
  it("recolhe ações em details fechado por padrão (acessível sob demanda)", () => {
    const html = htmlAcoesSecundariasTopoComparar([
      '<button type="button" class="copiar-link" data-copiar-link>Copiar link</button>',
      '<button type="button" class="copiar-link" data-imprimir>Imprimir / PDF</button>',
      '<button type="button" data-cmp-csv>Exportar CSV</button>',
    ]);
    expect(html).toContain(
      `class="${CLASSE_CMP_TOPO_MAIS} ${CLASSE_CMP_FLUXO_UX}"`,
    );
    expect(html).toContain("data-cmp-topo-mais");
    expect(html).toContain(SUMARIO_CMP_TOPO_MAIS);
    expect(html).toContain("data-copiar-link");
    expect(html).toContain("data-imprimir");
    expect(html).toContain("data-cmp-csv");
    expect(html).toContain("cmp-topo-mais-acoes");
    expect(html).not.toMatch(/<details[^>]*\sopen/);
    expect(html).not.toContain("data-cmp-detalhe");
  });

  it("inclui sugestões e usa summary combinado quando há comparação ativa", () => {
    const html = htmlAcoesSecundariasTopoComparar(
      ['<button type="button" data-x>X</button>'],
      {
        sugestoesHtml:
          '<div class="cmp-exemplos cmp-sugestoes-vazias">pares</div>',
      },
    );
    expect(html).toContain(SUMARIO_CMP_TOPO_MAIS_SUGESTOES);
    expect(html).toContain("cmp-sugestoes-vazias");
    expect(html).not.toMatch(/<details[^>]*\sopen/);
  });

  it("abre sob demanda quando aberto=true (estado vazio / explicito)", () => {
    const html = htmlAcoesSecundariasTopoComparar(
      ['<button type="button" data-y>Y</button>'],
      { aberto: true },
    );
    expect(html).toMatch(/<details[^>]*\sopen/);
  });

  it("devolve vazio sem itens nem sugestões", () => {
    expect(htmlAcoesSecundariasTopoComparar([])).toBe("");
    expect(htmlAcoesSecundariasTopoComparar(["", "  "])).toBe("");
    expect(htmlAcoesSecundariasTopoComparar([], { sugestoesHtml: "   " })).toBe(
      "",
    );
  });
});

describe("envolverDetalheComparar / htmlDetalheAssincrono", () => {
  it("envolve corpo em details fechado por padrão", () => {
    const html = envolverDetalheComparar(
      "Resumo geral",
      '<section class="secao"><h3>Resumo geral</h3><p>ok</p></section>',
    );
    expect(html).toContain("data-cmp-detalhe");
    expect(html).toContain(`class="cmp-detalhe ${CLASSE_CMP_FLUXO_UX}"`);
    expect(html).toContain("cmp-detalhe-titulo");
    expect(html).toContain("Resumo geral");
    expect(html).toContain("cmp-detalhe-corpo");
    expect(html).not.toMatch(/<details[^>]*\sopen/);
  });

  it("respeita aberto e classe", () => {
    const html = envolverDetalheComparar("X", "<p>y</p>", {
      aberto: true,
      classe: "extra",
      id: "d1",
    });
    expect(html).toContain(" open");
    expect(html).toContain(`cmp-detalhe ${CLASSE_CMP_FLUXO_UX} extra`);
    expect(html).toContain('id="d1"');
  });

  it("monta detalhe assíncrono com seletor interno", () => {
    const html = htmlDetalheAssincrono(
      "Evolução",
      "cmp-evolucao",
      '<section class="secao">skeleton</section>',
    );
    expect(html).toContain('class="cmp-evolucao"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("skeleton");
    expect(html).toContain("Evolução");
  });
});

describe("ligarMaisAcoes / ligarDetalhesImpressao (sem jsdom)", () => {
  it("não quebra em container mínimo sem nós", () => {
    const raiz = {
      dataset: {} as Record<string, string>,
      querySelectorAll: () => [],
    };
    expect(() => ligarMaisAcoes(raiz as unknown as ParentNode)).not.toThrow();
    expect(() =>
      ligarDetalhesImpressao(raiz as unknown as HTMLElement),
    ).not.toThrow();
  });

  it("abre details no beforeprint e restaura no afterprint", () => {
    const listeners = new Map<string, EventListener>();
    const d1 = { open: false, isConnected: true };
    const d2 = { open: true, isConnected: true };
    const raiz = {
      dataset: {} as Record<string, string>,
      querySelectorAll: (sel: string) =>
        sel.includes("data-cmp-detalhe") ? [d1, d2] : [],
    };
    vi.stubGlobal("window", {
      addEventListener: (tipo: string, fn: EventListener) => {
        listeners.set(tipo, fn);
      },
    });
    try {
      ligarDetalhesImpressao(raiz as unknown as HTMLElement);
      expect(raiz.dataset.cmpDetalhePrint).toBe("1");
      listeners.get("beforeprint")?.(new Event("beforeprint"));
      expect(d1.open).toBe(true);
      expect(d2.open).toBe(true);
      listeners.get("afterprint")?.(new Event("afterprint"));
      expect(d1.open).toBe(false);
      expect(d2.open).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("fallback sem Popover: toggle, Escape e clique fora", () => {
    const estado = { hidden: true, expanded: "false" };
    const gatilhoListeners: Record<string, EventListener> = {};
    const painelListeners: Record<string, EventListener> = {};
    const docListeners: Record<string, EventListener> = {};

    const gatilho = {
      setAttribute: (nome: string, valor: string) => {
        if (nome === "aria-expanded") estado.expanded = valor;
      },
      removeAttribute: () => undefined,
      getAttribute: (nome: string) =>
        nome === "aria-expanded" ? estado.expanded : null,
      focus: () => undefined,
      addEventListener: (tipo: string, fn: EventListener) => {
        gatilhoListeners[tipo] = fn;
      },
    };
    const painel = {
      get hidden() {
        return estado.hidden;
      },
      set hidden(v: boolean) {
        estado.hidden = v;
      },
      // Sem showPopover → caminho de fallback.
      removeAttribute: () => undefined,
      addEventListener: (tipo: string, fn: EventListener) => {
        painelListeners[tipo] = fn;
      },
      querySelector: () => null,
    };
    const wrap = {
      dataset: {} as Record<string, string>,
      classList: { toggle: () => undefined },
      contains: (n: unknown) => n === gatilho || n === painel || n === wrap,
      querySelector: (sel: string) => {
        if (sel.includes("gatilho")) return gatilho;
        if (sel.includes("painel")) return painel;
        return null;
      },
      addEventListener: () => undefined,
    };
    const raiz = {
      querySelectorAll: (sel: string) =>
        sel.includes("data-cmp-mais-acoes") ? [wrap] : [],
    };

    const doc = {
      addEventListener: (tipo: string, fn: EventListener) => {
        docListeners[tipo] = fn;
      },
    };
    vi.stubGlobal("document", doc);
    try {
      ligarMaisAcoes(raiz as unknown as ParentNode);
      expect(wrap.dataset.cmpMaisAcoesLigado).toBe("1");
      expect(estado.hidden).toBe(true);

      gatilhoListeners.click?.({
        preventDefault: () => undefined,
      } as unknown as Event);
      expect(estado.hidden).toBe(false);
      expect(estado.expanded).toBe("true");

      docListeners.keydown?.({ key: "Escape" } as unknown as KeyboardEvent);
      expect(estado.hidden).toBe(true);
      expect(estado.expanded).toBe("false");

      gatilhoListeners.click?.({
        preventDefault: () => undefined,
      } as unknown as Event);
      docListeners.click?.({ target: {} } as unknown as Event);
      expect(estado.hidden).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("botaoInverterSelecao / fichasComInverterEntre", () => {
  it("monta botão ⇄ com aria-label e data-inverter-ordem", () => {
    const html = botaoInverterSelecao(
      2,
      "data-cmp-inverter-ordem-mun",
      "Inverter A e B",
    );
    expect(html).toContain("cmp-inverter-selecao");
    expect(html).toContain("⇄");
    expect(html).toContain('aria-label="Inverter seleção"');
    expect(html).toContain('title="Inverter A e B"');
    expect(html).toContain("data-cmp-inverter-ordem-mun");
    expect(html).toContain("data-inverter-ordem");
  });

  it("só aparece com ≥ 2 itens e dataAttr válido", () => {
    expect(botaoInverterSelecao(1, "data-mm-inverter-ordem")).toBe("");
    expect(botaoInverterSelecao(0, "data-mm-inverter-ordem")).toBe("");
    expect(botaoInverterSelecao(2, "data-invalido!")).toBe("");
  });

  it("insere o botão entre a 1ª e a 2ª ficha", () => {
    const html = fichasComInverterEntre(
      ['<li class="cmp-ficha">A</li>', '<li class="cmp-ficha">B</li>'],
      botaoInverterSelecao(2, "data-mm-inverter-ordem"),
    );
    expect(html).toMatch(
      /cmp-ficha">A<\/li><li class="cmp-inverter-item">[\s\S]*⇄[\s\S]*cmp-ficha">B<\/li>/,
    );
    expect(fichasComInverterEntre(["<li>A</li>"], "x")).toBe("<li>A</li>");
    expect(fichasComInverterEntre([], "x")).toBe("");
  });
});

describe("CSS dedicado comparar-ui", () => {
  it("existe e isola impressão do menu Mais ações e do topo-mais", () => {
    const css = readFileSync(join(raizRepo, "src/comparar-ui.css"), "utf8");
    expect(css).toContain(".cmp-mais-acoes");
    expect(css).toContain(".cmp-detalhe");
    expect(css).toContain(".cmp-topo-mais");
    expect(css).toContain(".cmp-topo-mais-acoes");
    expect(css).toContain("@media print");
    expect(css).toContain(".cmp-mais-acoes-painel");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(".cmp-inverter-selecao");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain(".cmp-sugestoes-vazias");
  });

  it("polimento: cards, delta/vencedor, foco, 360px, tema e print", () => {
    const css = readFileSync(join(raizRepo, "src/comparar-ui.css"), "utf8");
    expect(css).toContain(".cmp-pagina-limpa .cmp-ficha");
    expect(css).toContain(".cmp-pagina-limpa .cmp-ficha-acoes");
    expect(css).toContain(".cmp-pagina-limpa .cmp-placar-lider");
    expect(css).toContain(".cmp-pagina-limpa .cmp-placar-diff");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(/\.cmp-mais-acoes-gatilho:focus-visible/);
    expect(css).toMatch(/\.cmp-inverter-selecao:focus-visible/);
    expect(css).toMatch(/\.cmp-detalhe-resumo:focus-visible/);
    expect(css).toMatch(/\.cmp-topo-mais-resumo:focus-visible/);
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-pagina-limpa \.cmp-ficha-acoes/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.cmp-mais-acoes/);
    expect(css).toMatch(/@media print[\s\S]*\.cmp-topo-mais/);
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.cmp-topo-mais[\s\S]*overflow-x:\s*clip/,
    );
  });

  it("360px: fichas wrap sem cortar nome, selo de exclusivos nem remover", () => {
    const css = readFileSync(join(raizRepo, "src/comparar-ui.css"), "utf8");
    const bloco360 = css.slice(css.indexOf("@media (max-width: 360px)"));
    const fim360 = bloco360.search(/\n@media /);
    const mobile = fim360 === -1 ? bloco360 : bloco360.slice(0, fim360);

    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha\s*\{[^}]*flex-wrap:\s*wrap/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha a\s*\{[^}]*white-space:\s*normal/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha a\s*\{[^}]*overflow-wrap:\s*anywhere/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha a\s*\{[^}]*overflow:\s*visible/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha a\s*\{[^}]*text-overflow:\s*unset/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha \.cmp-exc-chip\s*\{[^}]*white-space:\s*normal/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha \.cmp-exc-chip\s*\{[^}]*overflow-wrap:\s*anywhere/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha-acoes\s*\{[^}]*flex-direction:\s*row/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha-acoes\s*\{[^}]*flex-wrap:\s*nowrap/,
    );
    expect(mobile).toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha-acoes\s*\{[^}]*width:\s*max-content/,
    );
    expect(mobile).not.toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha-acoes\s*\{[^}]*flex-wrap:\s*wrap(?:\s|;|})/,
    );
    expect(mobile).not.toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha a\s*\{[^}]*text-overflow:\s*ellipsis/,
    );
    expect(mobile).not.toMatch(
      /\.cmp-pagina-limpa \.cmp-ficha\s*\{[^}]*flex-wrap:\s*nowrap/,
    );
  });

  it("360px: ações ← → × das fichas ficam em linha horizontal", () => {
    const css = readFileSync(join(raizRepo, "src/comparar-ui.css"), "utf8");
    const bloco360 = css.slice(css.indexOf("@media (max-width: 360px)"));
    const fim360 = bloco360.search(/\n@media /);
    const mobile = fim360 === -1 ? bloco360 : bloco360.slice(0, fim360);
    const acoes = [
      ...mobile.matchAll(/\.cmp-pagina-limpa \.cmp-ficha-acoes\s*\{[^}]+\}/g),
    ]
      .map((m) => m[0])
      .find((regra) => /flex-wrap:/.test(regra));
    const botoes = [
      ...mobile.matchAll(
        /\.cmp-pagina-limpa \.cmp-ficha-acoes button\s*\{[^}]+\}/g,
      ),
    ].map((m) => m[0])[0];

    expect(acoes).toBeTruthy();
    expect(acoes).toMatch(/flex-direction:\s*row/);
    expect(acoes).toMatch(/flex-wrap:\s*nowrap/);
    expect(acoes).toMatch(/width:\s*max-content/);
    expect(acoes).not.toMatch(/flex-direction:\s*column/);
    expect(acoes).not.toMatch(/flex-wrap:\s*wrap(?:\s|;|})/);
    expect(botoes).toBeTruthy();
    expect(botoes).toMatch(/width:\s*auto/);
    expect(botoes).toMatch(/flex:\s*0\s+0\s+auto/);
    expect(botoes).not.toMatch(/width:\s*100%/);
  });

  it("≤560px: .cmp-seletor .cmp-ficha-acoes button não herda width:100%", () => {
    const style = readFileSync(join(raizRepo, "src/style.css"), "utf8");
    const bloco560 = style.slice(style.indexOf("@media (max-width: 560px)"));
    const fim560 = bloco560.search(/\n@media /);
    const mobile = fim560 === -1 ? bloco560 : bloco560.slice(0, fim560);
    const regras = [
      ...mobile.matchAll(
        /\.cmp-seletor \.cmp-ficha-acoes button[^{]*\{[^}]+\}/g,
      ),
    ].map((m) => m[0]);

    expect(regras.length).toBeGreaterThan(0);
    for (const regra of regras) {
      expect(regra).not.toMatch(/width:\s*100%/);
      expect(regra).toMatch(/width:\s*auto/);
      expect(regra).toMatch(/flex:\s*0\s+0\s+auto/);
    }
    // Não compartilha o bloco width:100% de copiar-link / busca.
    expect(mobile).not.toMatch(
      /\.cmp-seletor \.cmp-ficha-acoes button\s*,[\s\S]*?width:\s*100%/,
    );
  });

  it("importa o CSS unificado dos fluxos sem tocar style.css", () => {
    const modulo = readFileSync(join(raizRepo, "src/comparar-ui.ts"), "utf8");
    const style = readFileSync(join(raizRepo, "src/style.css"), "utf8");
    expect(modulo).toContain('import "./comparar-fluxo-ux-moderno.css"');
    expect(modulo).toContain(
      'export const CLASSE_CMP_FLUXO_UX = "cmp-fluxo-ux"',
    );
    expect(style).not.toContain("comparar-fluxo-ux-moderno");
  });
});
