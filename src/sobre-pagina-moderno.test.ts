/**
 * CSS/HTML moderno dedicado de `#/sobre` (sobre-pagina-moderno.css).
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import {
  GUIA_POR_ONDE_COMECAR,
  htmlCartoesFontesPrincipais,
  htmlDetalheSobre,
  htmlMetricasSobre,
  htmlSobre,
  ligarImpressaoSobre,
  ligarNavSecoesSobre,
} from "./pagina-sobre";

const ler = (p: string) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  );

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

const meta = ler("meta.json");
const municipios = ler("municipios.json");
const dados = { meta, municipios } as unknown as Dados;
const metas = {
  historico: ler("historico/meta.json"),
  mm: ler("mm/indice.json"),
  dim: ler("dim/meta.json"),
};

const css = readFileSync(
  new URL("./sobre-pagina-moderno.css", import.meta.url),
  "utf8",
);
const sobreModulo = readFileSync(
  new URL("./pagina-sobre.ts", import.meta.url),
  "utf8",
);
const styleModulo = readFileSync(
  new URL("./style.css", import.meta.url),
  "utf8",
);
const mainModulo = readFileSync(new URL("./main.ts", import.meta.url), "utf8");

describe("sobre-pagina-moderno.css", () => {
  it("é importado por pagina-sobre.ts e não por style.css / main.ts", () => {
    expect(sobreModulo).toContain('import "./sobre-pagina-moderno.css"');
    expect(
      sobreModulo.indexOf('import "./sobre-pagina-moderno.css"'),
    ).toBeGreaterThan(
      sobreModulo.indexOf('import "./sobre-busca-moderno.css"'),
    );
    expect(sobreModulo).not.toContain('import "./style.css"');
    expect(styleModulo).not.toContain("sobre-pagina-moderno");
    expect(mainModulo).not.toContain("sobre-pagina-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre hierarquia, focus-visible, escuro, 360px, motion e print", () => {
    expect(css).toContain(".sobre-ui.sobre-pagina");
    expect(css).toContain(".sobre-breadcrumb");
    expect(css).toContain(".sobre-fontes-grade");
    expect(css).toContain(".sobre-fonte-card");
    expect(css).toContain(".sobre-ui-detalhe");
    expect(css).toContain(":focus-visible");
    expect(css).toContain(".mun-nav-pill:focus-visible");
    expect(css).toContain(".sobre-atalho-link:focus-visible");
    expect(css).toContain(".sobre-ui-detalhe-sumario:focus-visible");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("--ds-card-borda");
    // Medida ~68–72ch e coluna alinhada a 64rem; sumário de seções claro.
    expect(css).toMatch(/--spg-medida:\s*min\(\s*7[0-2]ch/);
    expect(css).toContain("64rem");
    expect(css).toMatch(
      /\.mun-nav-secoes\s*\{[\s\S]*?border-bottom:\s*1px solid/,
    );
    expect(css).toMatch(/\.sobre-ui-secao\s*\{[\s\S]*?border-top:\s*1px solid/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/::details-content/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(/data-tema="escuro"/);
    expect(css).toMatch(/@media print[\s\S]*?\.mun-nav-secoes/);
    expect(css).toMatch(/@media print[\s\S]*?\.sobre-ui-topo/);
    expect(css).toMatch(
      /@media print[\s\S]*?\[data-copiar-link\][\s\S]*?display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\[data-imprimir\][\s\S]*?display:\s*none/,
    );
  });
});

describe("HTML moderno e acessível de #/sobre", () => {
  const html = htmlSobre(dados, metas, Object.keys(municipios).length);

  it("marca o wrapper com sobre-pagina e cartões SENATRAN/IBGE", () => {
    expect(html).toContain(
      'class="sobre-ui sobre-moderno sobre-pagina sobre-a11y-ux sobre-leitura"',
    );
    expect(html).toContain("data-sobre-breadcrumb");
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">Sobre</a>");
    expect(html).toContain("sobre-fontes-grade");
    expect(html).toContain("sobre-fonte-card");
    expect(html).toContain('aria-label="Fontes principais"');
    expect(html).toContain("SENATRAN");
    expect(html).toContain("IBGE");
    expect(html).toContain("sobre-fonte-selo");
    expect(html).toContain("Frota");
    expect(html).toContain("Território");
  });

  it("mantém divulgação progressiva fechada por padrão", () => {
    expect(html).toContain('class="sobre-ui-detalhe"');
    expect(html).toContain("Dicionário de fontes oficiais");
    expect(html).toContain("Planilhas separadas (sem cruzamento individual)");
    expect(html).toContain("Páginas estáticas de SEO");
    expect(html).toContain("scripts/gerar-seo-estatico.mjs");
    expect(html).toContain("Detalhes das funcionalidades");
    expect(html).toContain("Limitações e particularidades");
    expect(html).toContain("O que fica só no seu aparelho");
    expect(html).not.toMatch(/<details class="sobre-ui-detalhe" open/);
    const abertos = html.match(/<details\b[^>]*\bopen\b/g) ?? [];
    expect(abertos).toHaveLength(0);
  });

  it("expõe navegação de seções e hero com métricas reais", () => {
    expect(html).toContain('aria-label="Seções desta página"');
    expect(html).toContain('data-sobre-secao="sobre-explorar"');
    expect(html).toContain('data-sobre-secao="sobre-fontes"');
    expect(html).toContain('data-sobre-secao="sobre-cuidados"');
    expect(html).toContain('data-sobre-secao="sobre-privacidade"');
    expect(html).toContain('data-sobre-secao="sobre-codigo"');
    expect(html).toContain('aria-label="Cobertura dos dados"');
    expect(html).toContain("municípios cobertos");
    expect(html).toContain("mês de referência");
    expect(html).toContain('aria-label="Por onde começar"');
    expect(GUIA_POR_ONDE_COMECAR.length).toBe(6);
  });

  it("preserva metadados reais nos cartões e métricas", () => {
    const cards = htmlCartoesFontesPrincipais(dados, metas);
    expect(cards).toContain("sobre-fonte-meta");
    expect(cards).toContain(String(meta.populacao.ano));
    expect(cards).toMatch(/Referência|publicado|série/);

    const meses = metas.historico.meses as string[];
    const metricas = htmlMetricasSobre(
      Object.keys(municipios).length,
      meta.mes_referencia,
      meses[0],
      meses[meses.length - 1],
    );
    expect(metricas).toContain("sobre-ui-metricas");
    expect(metricas).toContain("série histórica");
    expect(metricas).not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b/);
  });

  it("htmlDetalheSobre gera summary acessível sem open", () => {
    const bloco = htmlDetalheSobre("Título", "dica curta", "<p>corpo</p>");
    expect(bloco).toContain('<details class="sobre-ui-detalhe">');
    expect(bloco).toContain('class="sobre-ui-detalhe-sumario"');
    expect(bloco).toContain('class="sobre-ui-detalhe-titulo">Título</span>');
    expect(bloco).toContain('class="sobre-ui-detalhe-hint">dica curta</span>');
    expect(bloco).toContain(
      'class="sobre-ui-detalhe-corpo"><p>corpo</p></div>',
    );
    expect(bloco).not.toContain(" open");
  });

  it("mantém lead de privacidade curto e detalhes sob demanda", () => {
    expect(html).toContain("100% no navegador");
    expect(html).toContain("sem rastreadores");
    expect(html).toContain("O que fica só no seu aparelho");
    expect(html).toContain("Geolocalização, favoritos e fotos sob demanda");
    expect(html).toContain("qc-favoritos");
    expect(html).toContain("Haversine");
    expect(html).toMatch(
      /<details class="sobre-ui-detalhe">[\s\S]*O que fica só no seu aparelho[\s\S]*qc-favoritos/,
    );
  });
});

describe("ligarNavSecoesSobre / ligarImpressaoSobre (sem jsdom)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rola até a seção e abre details internos sem alterar o hash", () => {
    const scrollCalls: Array<{ behavior?: string; block?: string }> = [];
    const detalhes = [{ open: false }, { open: false }] as HTMLDetailsElement[];
    const alvo = {
      querySelectorAll: (sel: string) =>
        sel.includes("sobre-ui-detalhe") ? detalhes : [],
      scrollIntoView: (opts: { behavior?: string; block?: string }) => {
        scrollCalls.push(opts);
      },
    };
    let handler: ((ev: Event) => void) | undefined;
    const nav = {
      addEventListener: (_tipo: string, fn: (ev: Event) => void) => {
        handler = fn;
      },
    };
    const container = {
      querySelector: (sel: string) => {
        if (sel === ".mun-nav-secoes") return nav;
        if (sel === "#sobre-fontes") return alvo;
        return null;
      },
    };

    ligarNavSecoesSobre(container as unknown as HTMLElement);
    expect(handler).toBeTypeOf("function");

    const btn = {
      closest: (sel: string) =>
        sel === "[data-sobre-secao]"
          ? {
              getAttribute: (nome: string) =>
                nome === "data-sobre-secao" ? "sobre-fontes" : null,
            }
          : null,
    };
    handler?.({ target: btn } as unknown as Event);
    expect(detalhes.every((d) => d.open)).toBe(true);
    expect(scrollCalls).toHaveLength(1);
    expect(scrollCalls[0]?.block).toBe("start");
  });

  it("abre details no beforeprint e restaura no afterprint", () => {
    const listeners = new Map<string, EventListener>();
    const mqlListeners = new Map<string, EventListener>();
    const d1 = { open: false, dataset: {} as Record<string, string> };
    const d2 = { open: true, dataset: {} as Record<string, string> };
    const container = {
      dataset: {} as Record<string, string>,
      querySelectorAll: (sel: string) =>
        sel.includes("sobre-ui-detalhe") ? [d1, d2] : [],
    };

    vi.stubGlobal("window", {
      matchMedia: () => ({
        matches: false,
        addEventListener: (tipo: string, fn: EventListener) => {
          mqlListeners.set(tipo, fn);
        },
        addListener: (fn: EventListener) => {
          mqlListeners.set("change", fn);
        },
      }),
      addEventListener: (tipo: string, fn: EventListener) => {
        listeners.set(tipo, fn);
      },
    });

    ligarImpressaoSobre(container as unknown as HTMLElement);
    expect(container.dataset.sobrePrintLigado).toBe("1");
    // Idempotente.
    ligarImpressaoSobre(container as unknown as HTMLElement);

    listeners.get("beforeprint")?.(new Event("beforeprint"));
    expect(d1.open).toBe(true);
    expect(d2.open).toBe(true);
    expect(d1.dataset.sobrePrintWasOpen).toBe("0");
    expect(d2.dataset.sobrePrintWasOpen).toBe("1");

    listeners.get("afterprint")?.(new Event("afterprint"));
    expect(d1.open).toBe(false);
    expect(d2.open).toBe(true);
    expect(d1.dataset.sobrePrintWasOpen).toBeUndefined();
    expect(mqlListeners.size).toBeGreaterThanOrEqual(1);
  });
});
