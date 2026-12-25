/**
 * CSS/HTML UX+a11y unificado de `#/sobre` e foco na troca de rota.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CLASSE_FOCO_ROTA,
  FOCO_ROTA_MS,
  aoTrocarPaginaA11y,
  limparFocoTrocaRota,
  marcarFocoTrocaRota,
  reiniciarAnuncioRota,
} from "./a11y-navegacao";
import {
  CONTRASTE_AA_NORMAL,
  PARES_CONTRASTE_AA,
  razaoContraste,
} from "./contraste";
import type { Dados } from "./dados";
import {
  htmlCartoesFontesPrincipais,
  htmlDetalheSobre,
  htmlSobre,
} from "./pagina-sobre";

const ler = (p: string) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  );

const lerSrc = (nome: string) =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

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

const css = lerSrc("sobre-a11y-ux-moderno.css");
const sobre = lerSrc("pagina-sobre.ts");
const a11y = lerSrc("a11y-navegacao.ts");
const rota = lerSrc("acessibilidade-rota.ts");
const contrasteSrc = lerSrc("contraste.ts");
const styleCss = lerSrc("style.css");
const mainTs = lerSrc("main.ts");

afterEach(() => {
  limparFocoTrocaRota();
  reiniciarAnuncioRota();
  vi.useRealTimers();
});

describe("sobre-a11y-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não toca style.css / main.ts", () => {
    const importCss = 'import "./sobre-a11y-ux-moderno.css"';
    expect(sobre).toContain(importCss);
    expect(a11y).toContain(importCss);
    expect(rota).toContain(importCss);
    expect(contrasteSrc).toContain(importCss);
    expect(sobre.indexOf(importCss)).toBeGreaterThan(
      sobre.indexOf('import "./sobre-pagina-moderno.css"'),
    );
    expect(styleCss).not.toContain("sobre-a11y-ux-moderno");
    expect(mainTs).not.toContain("sobre-a11y-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre sobre, foco de rota, escuro, 360px, motion e print", () => {
    expect(css).toContain(".sobre-ui.sobre-a11y-ux");
    expect(css).toContain("64rem");
    expect(css).toContain(".sobre-fontes-grade");
    expect(css).toContain(".sobre-fonte-card");
    expect(css).toContain(".sobre-ui-detalhe");
    expect(css).toContain(".sobre-ui-detalhe-sumario:focus-visible");
    expect(css).toContain(".mun-nav-pill:focus-visible");
    expect(css).toContain("#conteudo-principal.a11y-foco-rota");
    expect(css).toContain(".pular-conteudo:focus-visible");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("content-visibility: auto");
    expect(css).toMatch(/::details-content/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(/data-tema="escuro"/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-nav-secoes[\s\S]*?display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\[data-copiar-link\][\s\S]*?display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?#qc-anuncio-rota[\s\S]*?display:\s*none/,
    );
    expect(css).toMatch(/@media print[\s\S]*?\.sobre-ui-topo/);
  });
});

describe("HTML #/sobre com marcador sobre-a11y-ux", () => {
  const html = htmlSobre(dados, metas, Object.keys(municipios).length);

  it("marca o wrapper e mantém divulgação progressiva fechada", () => {
    expect(html).toContain(
      'class="sobre-ui sobre-moderno sobre-pagina sobre-a11y-ux sobre-leitura"',
    );
    expect(html).toContain("sobre-fontes-grade");
    expect(html).toContain("SENATRAN");
    expect(html).toContain("IBGE");
    expect(html).toContain("Dicionário de fontes oficiais");
    expect(html).toContain("Limitações e particularidades");
    expect(html).toContain("O que fica só no seu aparelho");
    expect(html).not.toMatch(/<details class="sobre-ui-detalhe" open/);
    expect(html.match(/<details\b[^>]*\bopen\b/g) ?? []).toHaveLength(0);
  });

  it("preserva metadados reais nos cartões de fontes", () => {
    const cards = htmlCartoesFontesPrincipais(dados, metas);
    expect(cards).toContain(String(meta.populacao.ano));
    expect(cards).toContain("sobre-fonte-meta");
    expect(cards).toMatch(/Referência|publicado|série/);
    expect(cards).not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b/);
  });

  it("htmlDetalheSobre gera summary acessível sem open", () => {
    const bloco = htmlDetalheSobre("Notas técnicas", "dica", "<p>corpo</p>");
    expect(bloco).toContain('<details class="sobre-ui-detalhe">');
    expect(bloco).toContain("sobre-ui-detalhe-sumario");
    expect(bloco).toContain("Notas técnicas");
    expect(bloco).not.toContain(" open");
  });
});

describe("foco nítido na troca de rota", () => {
  function alvoComClasse() {
    const attrs = new Map<string, string>();
    const classes = new Set<string>();
    const listeners = new Map<string, () => void>();
    return {
      hasAttribute(nome: string) {
        return attrs.has(nome);
      },
      getAttribute(nome: string) {
        return attrs.get(nome) ?? null;
      },
      setAttribute(nome: string, valor: string) {
        attrs.set(nome, valor);
      },
      focus: vi.fn(),
      classList: {
        add(token: string) {
          classes.add(token);
        },
        remove(token: string) {
          classes.delete(token);
        },
        has(token: string) {
          return classes.has(token);
        },
      },
      addEventListener(tipo: string, fn: () => void) {
        listeners.set(tipo, fn);
      },
      removeEventListener(tipo: string, fn: () => void) {
        if (listeners.get(tipo) === fn) listeners.delete(tipo);
      },
      _listeners: listeners,
      _classes: classes,
    };
  }

  it("marcarFocoTrocaRota adiciona e remove a classe após o timer", () => {
    vi.useFakeTimers();
    const alvo = alvoComClasse();
    marcarFocoTrocaRota(alvo, 500);
    expect(alvo.classList.has(CLASSE_FOCO_ROTA)).toBe(true);
    expect(FOCO_ROTA_MS).toBeGreaterThan(0);
    vi.advanceTimersByTime(500);
    expect(alvo.classList.has(CLASSE_FOCO_ROTA)).toBe(false);
  });

  function docAnuncioFalso() {
    const nos = new Map<
      string,
      {
        id: string;
        className: string;
        textContent: string;
        setAttribute: (n: string, v: string) => void;
        getAttribute: (n: string) => string | null;
      }
    >();
    const bodyFilhos: unknown[] = [];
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
      body: {
        appendChild(no: Node) {
          const el = no as HTMLElement;
          if (el.id) nos.set(el.id, el as never);
          bodyFilhos.push(el);
          return no;
        },
      },
    };
  }

  it("aoTrocarPaginaA11y marca o landmark com a11y-foco-rota", () => {
    vi.useFakeTimers();
    const alvo = alvoComClasse();
    const doc = docAnuncioFalso();
    const r = aoTrocarPaginaA11y({
      chaveAnterior: "mapa",
      chaveAtual: "sobre",
      titulo: "Sobre os dados – Quantos Carros",
      alvoFoco: alvo,
      ativo: { tagName: "A" },
      doc: doc as never,
    });
    expect(r.focou).toBe(true);
    expect(r.anunciou).toBe(true);
    expect(alvo.classList.has(CLASSE_FOCO_ROTA)).toBe(true);
    expect(alvo.focus).toHaveBeenCalledWith({ preventScroll: true });
    vi.advanceTimersByTime(FOCO_ROTA_MS);
    expect(alvo.classList.has(CLASSE_FOCO_ROTA)).toBe(false);
  });

  it("não marca foco quando o usuário digita em campo editável", () => {
    const alvo = alvoComClasse();
    const doc = docAnuncioFalso();
    const r = aoTrocarPaginaA11y({
      chaveAnterior: "mapa",
      chaveAtual: "sobre",
      titulo: "Sobre os dados – Quantos Carros",
      alvoFoco: alvo,
      ativo: { tagName: "INPUT" },
      doc: doc as never,
    });
    expect(r.focou).toBe(false);
    expect(r.anunciou).toBe(true);
    expect(alvo.classList.has(CLASSE_FOCO_ROTA)).toBe(false);
  });
});

describe("contraste AA dos tokens sobre-a11y", () => {
  const ids = [
    "claro-sobre-selo",
    "claro-sobre-hint",
    "claro-sobre-hint-superficie",
    "escuro-sobre-selo",
    "escuro-sobre-hint",
    "escuro-sobre-hint-superficie",
  ];

  it("pares dedicados existem e passam o limiar AA normal", () => {
    for (const id of ids) {
      const par = PARES_CONTRASTE_AA.find((p) => p.id === id);
      expect(par, id).toBeDefined();
      const r = razaoContraste(par!.frente, par!.fundo);
      expect(r, id).not.toBeNull();
      expect(r!, id).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
      expect(par!.minimo).toBe(CONTRASTE_AA_NORMAL);
    }
  });

  it("CSS usa as mesmas cores auditadas nos tokens --sa11y-*", () => {
    expect(css).toMatch(/--sa11y-selo-fg:\s*#57606a/);
    expect(css).toMatch(/--sa11y-selo-bg:\s*#f6f8fa/);
    expect(css).toMatch(/--sa11y-hint:\s*#656d76/);
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?--sa11y-selo-fg:\s*#a3b1c2/);
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?--sa11y-selo-bg:\s*#1e293b/);
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?--sa11y-hint:\s*#94a3b8/);
  });
});
