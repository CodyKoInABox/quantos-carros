/**
 * CSS + helpers de leitura em tempo real do mapa (tooltip, legenda,
 * carregamento, cache discreto e composição compacta).
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { renderizarComposicaoMapaCompacta } from "./composicao-mapa-compact";
import { aplicarPosicaoDica, prepararElementoDica } from "./hover-mapa";
import { htmlItemFaixaLegenda } from "./legenda";
import {
  ligarMapaCarregando,
  TEXTO_CARREGANDO_MAPA,
  TEXTO_ERRO_MAPA,
} from "./mapa-carregando";
import {
  aplicarIndicadorCache,
  chaveBaseCamada,
  CLASSE_CACHE_HIT,
  CLASSE_CACHE_INDICADOR,
  CLASSE_CACHE_MISS,
  consultarPinturaIndicador,
  htmlIndicadorCache,
  resetCacheIndicadorParaTestes,
  TEXTO_CACHE_HIT,
  TEXTO_CACHE_MISS,
} from "./mapa-indicador-cache";
import type { Municipios } from "./dados";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (nome: string) => readFileSync(join(dir, nome), "utf8");

const css = ler("mapa-leitura-ux-moderno.css");
const hover = ler("hover-mapa.ts");
const legenda = ler("legenda.ts");
const carregando = ler("mapa-carregando.ts");
const cache = ler("mapa-indicador-cache.ts");
const composicao = ler("composicao-mapa-compact.ts");
const main = ler("main.ts");
const style = ler("style.css");

afterEach(() => {
  resetCacheIndicadorParaTestes();
});

describe("mapa-leitura-ux-moderno.css (isolamento)", () => {
  it("é importado pelos cinco módulos e não por style.css / main.ts", () => {
    expect(hover).toContain('import "./mapa-leitura-ux-moderno.css"');
    expect(legenda).toContain('import "./mapa-leitura-ux-moderno.css"');
    expect(carregando).toContain('import "./mapa-leitura-ux-moderno.css"');
    expect(cache).toContain('import "./mapa-leitura-ux-moderno.css"');
    expect(composicao).toContain('import "./mapa-leitura-ux-moderno.css"');
    expect(main).not.toContain("mapa-leitura-ux-moderno");
    expect(style).not.toContain("mapa-leitura-ux-moderno");
    expect(hover).not.toContain('import "./style.css"');
    expect(legenda).not.toContain('import "./style.css"');
    expect(carregando).not.toContain('import "./style.css"');
    expect(cache).not.toContain('import "./style.css"');
    expect(composicao).not.toContain('import "./style.css"');
  });

  it("cobre dica, legenda, carregando, cache, composição, escuro, 360px, motion e print", () => {
    expect(css).toContain(".mapa-palco .dica");
    expect(css).toMatch(
      /\.mapa-palco \.dica\s*\{[\s\S]*?pointer-events:\s*none/s,
    );
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".mapa-palco .legenda");
    expect(css).toContain(".legenda-faixa-rotulo");
    expect(css).toContain(".mapa-palco .mapa-carregando");
    expect(css).toContain(".mapa-cache-indicador");
    expect(css).toContain(".mapa-cache-indicador--hit");
    expect(css).toContain(".mapa-cache-indicador--miss");
    expect(css).toContain(".composicao-frota--mapa");
    expect(css).toContain(".info-composicao-pct");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-carregando[\s\S]*?display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-cache-indicador[\s\S]*?display:\s*none\s*!important/s,
    );
  });
});

describe("tooltip: a11y e posição observáveis", () => {
  it("prepararElementoDica define status/aria-live e não captura ponteiro", () => {
    const attrs: Record<string, string> = {};
    const styleObj: { pointerEvents?: string; left?: string; top?: string } =
      {};
    const el = {
      setAttribute(n: string, v: string) {
        attrs[n] = v;
      },
      getAttribute(n: string) {
        return attrs[n] ?? null;
      },
      style: styleObj,
    };
    prepararElementoDica(el);
    expect(attrs.role).toBe("status");
    expect(attrs["aria-live"]).toBe("polite");
    expect(attrs["aria-atomic"]).toBe("true");
    expect(styleObj.pointerEvents).toBe("none");

    aplicarPosicaoDica(el, { esquerda: 12, topo: 34 });
    expect(styleObj.left).toBe("12px");
    expect(styleObj.top).toBe("34px");
  });
});

describe("legenda: faixa tabular", () => {
  it("htmlItemFaixaLegenda expõe amostra aria-hidden e rótulo", () => {
    const item = htmlItemFaixaLegenda("#08519c", "1.000 – 5.000");
    expect(item).toContain('aria-hidden="true"');
    expect(item).toContain("legenda-faixa-rotulo");
    expect(item).toContain("1.000 – 5.000");
  });
});

describe("carregamento: aria-live polite → assertive no erro", () => {
  function elFake(): HTMLElement {
    const attrs: Record<string, string> = {};
    const classes = new Set<string>();
    let hidden = false;
    let textContent = "";
    const filhos: HTMLElement[] = [];
    const el = {
      tagName: "DIV",
      get hidden() {
        return hidden;
      },
      set hidden(v: boolean) {
        hidden = v;
      },
      get textContent() {
        return textContent;
      },
      set textContent(v: string) {
        textContent = v;
      },
      classList: {
        add: (...noms: string[]) => {
          for (const n of noms) classes.add(n);
        },
        remove: (...noms: string[]) => {
          for (const n of noms) classes.delete(n);
        },
        contains: (n: string) => classes.has(n),
      },
      setAttribute(nome: string, valor: string) {
        attrs[nome] = valor;
      },
      getAttribute(nome: string) {
        return attrs[nome] ?? null;
      },
      querySelector(sel: string) {
        if (sel === ".mapa-carregando-texto") {
          return filhos[0] ?? null;
        }
        return null;
      },
      appendChild(filho: HTMLElement) {
        filhos.push(filho);
        return filho;
      },
    } as unknown as HTMLElement;
    const texto = {
      tagName: "P",
      className: "mapa-carregando-texto",
      textContent: "…",
      setAttribute() {},
      getAttribute() {
        return null;
      },
    } as unknown as HTMLElement;
    (el as unknown as { appendChild: (f: HTMLElement) => void }).appendChild(
      texto,
    );
    return el;
  }

  it("anuncia erro com aria-live assertive", () => {
    const el = elFake();
    const c = ligarMapaCarregando(el, { reduzirMovimento: true });
    c.mostrar(TEXTO_CARREGANDO_MAPA);
    expect(el.getAttribute("aria-live")).toBe("polite");
    c.erro(TEXTO_ERRO_MAPA);
    expect(el.getAttribute("aria-live")).toBe("assertive");
    expect(c.estado()).toBe("erro");
  });
});

describe("indicador discreto de cache", () => {
  const municipios: Municipios = {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
  };

  it("consultarPinturaIndicador reporta miss depois hit", () => {
    const base = new Map([["3550308", 50]]);
    const total = new Map([["3550308", 100]]);
    const chave = {
      base: chaveBaseCamada({ tipo: "AUTOMOVEL" }),
      metrica: "total" as const,
    };
    const a = consultarPinturaIndicador(chave, base, municipios, total);
    expect(a.doCache).toBe(false);
    const b = consultarPinturaIndicador(chave, base, municipios, total);
    expect(b.doCache).toBe(true);
    expect(b.pintura).toBe(a.pintura);
  });

  it("htmlIndicadorCache e aplicarIndicadorCache refletem hit/miss", () => {
    expect(htmlIndicadorCache(true)).toContain(CLASSE_CACHE_HIT);
    expect(htmlIndicadorCache(true)).toContain(TEXTO_CACHE_HIT);
    expect(htmlIndicadorCache(true)).toContain('aria-live="polite"');
    expect(htmlIndicadorCache(false)).toContain(CLASSE_CACHE_MISS);
    expect(htmlIndicadorCache(false)).toContain(TEXTO_CACHE_MISS);

    const classes = new Set<string>();
    const attrs: Record<string, string> = {};
    let text = "";
    const el = {
      classList: {
        add(...tokens: string[]) {
          for (const t of tokens) classes.add(t);
        },
        remove(...tokens: string[]) {
          for (const t of tokens) classes.delete(t);
        },
        contains(token: string) {
          return classes.has(token);
        },
      },
      get textContent() {
        return text;
      },
      set textContent(v: string) {
        text = v;
      },
      setAttribute(n: string, v: string) {
        attrs[n] = v;
      },
      hidden: true,
    };
    aplicarIndicadorCache(el, true);
    expect(classes.has(CLASSE_CACHE_INDICADOR)).toBe(true);
    expect(classes.has(CLASSE_CACHE_HIT)).toBe(true);
    expect(classes.has(CLASSE_CACHE_MISS)).toBe(false);
    expect(text).toBe(TEXTO_CACHE_HIT);
    expect(attrs["aria-live"]).toBe("polite");
    expect(el.hidden).toBe(false);

    aplicarIndicadorCache(el, false);
    expect(classes.has(CLASSE_CACHE_MISS)).toBe(true);
    expect(classes.has(CLASSE_CACHE_HIT)).toBe(false);
    expect(text).toBe(TEXTO_CACHE_MISS);
  });
});

describe("composição compacta no mapa", () => {
  it("renderiza com aria-live e classes de leitura", () => {
    const html = renderizarComposicaoMapaCompacta({ AUTOMOVEL: 100 }, 100);
    expect(html).toContain("composicao-frota--mapa");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("info-composicao-pct");
    expect(html).toContain("100,0%");
  });
});
