import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  ARIA_IMPRIMIR,
  FONTE_OFICIAL,
  ROTULO_IMPRIMIR,
  botaoImprimir,
  comCabecalhoImpressao,
  htmlSoImpressao,
  ligarBotoesImprimir,
  urlPaginaAtual,
} from "./imprimir";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("botaoImprimir", () => {
  it("monta o markup padrão com ícone, aria-label e data-imprimir", () => {
    const h = botaoImprimir();
    expect(h).toContain('type="button"');
    expect(h).toContain("btn-imprimir");
    expect(h).toContain("copiar-link");
    expect(h).toContain("data-imprimir");
    expect(h).toContain(`aria-label="${ARIA_IMPRIMIR}"`);
    expect(h).toContain('title="Imprimir ou salvar em PDF (A4)"');
    expect(h).toContain(ROTULO_IMPRIMIR);
    expect(h).toContain("<svg");
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain("imprimir-icone");
    expect(h).toContain("imprimir-rotulo");
  });

  it("importa atalhos-ux-moderno.css e não style.css/main.ts", () => {
    const fonte = readFileSync(join(raiz, "src/imprimir.ts"), "utf8");
    const css = readFileSync(join(raiz, "src/atalhos-ux-moderno.css"), "utf8");
    expect(fonte).toContain('import "./atalhos-ux-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
    expect(readFileSync(join(raiz, "src/main.ts"), "utf8")).not.toContain(
      "atalhos-ux-moderno",
    );
    expect(css).toContain(".btn-imprimir:focus-visible");
    expect(css).toMatch(
      /@media print[\s\S]*\.btn-imprimir[\s\S]*display:\s*none\s*!important/,
    );
  });

  it("escapa o rótulo customizado", () => {
    const h = botaoImprimir('A <B> & "C"');
    expect(h).toContain("A &lt;B&gt; &amp; &quot;C&quot;");
    expect(h).not.toContain("<B>");
  });
});

describe("htmlSoImpressao", () => {
  it("inclui marca, fonte oficial, mês de referência e URL", () => {
    const h = htmlSoImpressao({
      mes: "outubro de 2026",
      url: "https://exemplo.test/#/brasil",
    });
    expect(h).toContain('class="so-impressao"');
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain("Quantos Carros");
    expect(h).toContain(FONTE_OFICIAL);
    expect(h).toContain("Fonte oficial:");
    expect(h).toContain("Referência: outubro de 2026");
    expect(h).toContain("https://exemplo.test/#/brasil");
    expect(h).toContain("so-impressao-marca");
    expect(h).toContain("so-impressao-fonte");
    expect(h).toContain("so-impressao-url");
  });

  it("escapa mês e URL", () => {
    const h = htmlSoImpressao({
      mes: 'a <b> & "c"',
      url: 'https://x.test/?q="a"&b=<c>',
    });
    expect(h).toContain("a &lt;b&gt; &amp; &quot;c&quot;");
    expect(h).toContain("https://x.test/?q=&quot;a&quot;&amp;b=&lt;c&gt;");
    expect(h).not.toContain("<b>");
  });

  it("omite a linha da URL quando vazia", () => {
    const h = htmlSoImpressao({ mes: "janeiro de 2026", url: "" });
    expect(h).toContain("Referência: janeiro de 2026");
    expect(h).not.toContain("so-impressao-url");
  });

  it("comCabecalhoImpressao prefixa o HTML da página", () => {
    const h = comCabecalhoImpressao(
      "<h2>Brasil</h2>",
      "março de 2026",
      "#/brasil",
    );
    expect(h.startsWith('<aside class="so-impressao"')).toBe(true);
    expect(h).toContain("Referência: março de 2026");
    expect(h).toContain("#/brasil");
    expect(h.endsWith("<h2>Brasil</h2>")).toBe(true);
  });
});

describe("urlPaginaAtual", () => {
  it("lê href do location passado", () => {
    expect(urlPaginaAtual({ href: "https://qc.test/#/estado/sp" })).toBe(
      "https://qc.test/#/estado/sp",
    );
  });

  it("devolve string vazia sem location", () => {
    expect(urlPaginaAtual(undefined)).toBe("");
  });
});

/** Raiz mínima para testar a delegação sem jsdom/happy-dom. */
function raizFalsa(): {
  raiz: ParentNode;
  disparar(alvo: Element | null): void;
} {
  const ouvintes = new Set<EventListener>();
  const raiz = {
    addEventListener(_tipo: string, fn: EventListener) {
      ouvintes.add(fn);
    },
    removeEventListener(_tipo: string, fn: EventListener) {
      ouvintes.delete(fn);
    },
  } as unknown as ParentNode;
  return {
    raiz,
    disparar(alvo) {
      const ev = { target: alvo } as unknown as Event;
      for (const fn of [...ouvintes]) fn(ev);
    },
  };
}

function alvoComImprimir(temBotao: boolean): Element {
  const botao = temBotao ? ({} as Element) : null;
  return {
    closest(sel: string) {
      return sel === "[data-imprimir]" ? botao : null;
    },
  } as unknown as Element;
}

describe("ligarBotoesImprimir", () => {
  it("dispara ao clicar no botão ou no ícone interno", () => {
    const { raiz, disparar } = raizFalsa();
    const imprimir = vi.fn();
    const limpar = ligarBotoesImprimir(raiz, imprimir);

    // Clique no próprio botão.
    disparar(alvoComImprimir(true));
    expect(imprimir).toHaveBeenCalledTimes(1);

    // Clique no SVG interno (closest sobe até [data-imprimir]).
    disparar(alvoComImprimir(true));
    expect(imprimir).toHaveBeenCalledTimes(2);

    // Clique em elemento sem data-imprimir.
    disparar(alvoComImprimir(false));
    expect(imprimir).toHaveBeenCalledTimes(2);

    limpar();
    disparar(alvoComImprimir(true));
    expect(imprimir).toHaveBeenCalledTimes(2);
  });

  it("ignora cliques fora de [data-imprimir]", () => {
    const { raiz, disparar } = raizFalsa();
    const imprimir = vi.fn();
    const limpar = ligarBotoesImprimir(raiz, imprimir);
    disparar({
      closest: () => null,
    } as unknown as Element);
    expect(imprimir).not.toHaveBeenCalled();
    limpar();
  });

  it("usa window.print() como padrão (default do helper)", () => {
    const fonte = readFileSync(join(raiz, "src/imprimir.ts"), "utf8");
    expect(fonte).toMatch(
      /imprimir:\s*\(\)\s*=>\s*void\s*=\s*\(\)\s*=>\s*window\.print\(\)/,
    );
  });
});

describe("@media print (chrome e so-impressao)", () => {
  const blocoPrint = () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const inicio = css.indexOf("@media print {");
    expect(inicio).toBeGreaterThan(-1);
    return {
      tela: css.slice(0, inicio),
      impressao: css.slice(inicio),
      css,
    };
  };

  it("esconde .so-impressao na tela e mostra na impressão", () => {
    const { tela, impressao } = blocoPrint();
    expect(tela).toMatch(/\.so-impressao\s*\{\s*display:\s*none;/);
    expect(impressao).toMatch(
      /\.so-impressao\s*\{\s*display:\s*block\s*!important;/,
    );
  });

  it("oculta chrome novo (nav mobile, voltar ao topo, toasts, atalhos, chips, buscas)", () => {
    const { impressao } = blocoPrint();
    for (const sel of [
      ".nav-mobile-inferior",
      ".voltar-topo",
      ".progresso-leitura",
      ".atalhos-ajuda",
      ".atalhos-ajuda-caixa",
      ".qc-toast",
      ".qc-toast-regiao",
      ".btn-imprimir",
      "[data-imprimir]",
      ".fav-barra-acoes",
      ".pq-chips-ativos",
      ".pq-busca-rapida-wrap",
      ".pq-controles",
      ".exc-chips-ativos",
      ".exc-filtros",
      ".cat-mm-filtro-chips",
      ".cmp-busca",
      ".cmp-seletor",
      ".lista-controles",
      ".lug-mun-controles",
      ".rmm-busca",
      ".rf-chips",
      ".rf-busca-wrap",
    ]) {
      expect(impressao, sel).toContain(sel);
    }
    expect(impressao).toMatch(
      /\.nav-mobile-inferior[\s\S]*?\.voltar-topo[\s\S]*?display:\s*none\s*!important;/,
    );
  });

  it("força cores legíveis em papel branco mesmo no modo escuro", () => {
    const { impressao } = blocoPrint();
    expect(impressao).toContain("color-scheme: only light");
    expect(impressao).toContain("--cor-texto: #1f2328");
    expect(impressao).toContain("--cor-fundo: #ffffff");
    expect(impressao).toContain("background-color: #ffffff");
    expect(impressao).toContain(':root[data-tema="escuro"]');
  });

  it("evita quebra dentro de KPIs, SVG, cartogramas e tabelas curtas", () => {
    const { impressao } = blocoPrint();
    expect(impressao).toMatch(/\.resumo > div,\s*\.mun-kpis/);
    expect(impressao).toContain(".ev-svg");
    expect(impressao).toContain(".cartouf");
    expect(impressao).toContain(".cartouf-uf");
    expect(impressao).toContain(
      ".tabela-rolagem:has(tbody tr:nth-child(-n + 12))",
    );
    expect(impressao).toMatch(/\.mun-kpis[\s\S]*?break-inside:\s*avoid/);
  });

  it("garante alvo de toque ≥44px no botão Imprimir em mobile", () => {
    const { css } = blocoPrint();
    const mobile = css.match(
      /@media \(max-width: 768px\) \{[\s\S]*?\.btn-imprimir[\s\S]*?min-height:\s*44px/,
    );
    expect(mobile).not.toBeNull();
  });
});
