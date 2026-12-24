/**
 * CSS isolado + acessibilidade ARIA da linha do tempo do mapa.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ARIA_PASSO_ANTERIOR,
  ARIA_PASSO_PROXIMO,
  ARIA_PAUSAR,
  ARIA_REPRODUZIR,
  ARIA_SLIDER,
  INTERVALO_ANIMACAO_MS,
  INTERVALO_ANIMACAO_REDUZIDO_MS,
  PERIODO_ATUAL,
  aplicarAriaControlesLinhaTempo,
  aprimorarControlesLinhaTempo,
  atributosAriaSlider,
  deslocarIndicePeriodo,
  indiceDoPeriodo,
  intervaloAnimacaoMs,
  mesDeCurto,
  mesPorExtenso,
  periodoDoIndice,
  rotuloAriaPlay,
  textoAriaDeRotulo,
  textoAriaValorPeriodo,
} from "./periodo-mapa";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const MESES = ["2013-12", "2024-12", "2026-10"] as const;

describe("linha-tempo-moderno.css", () => {
  const css = ler("./linha-tempo-moderno.css");
  const periodo = ler("./periodo-mapa.ts");
  const linha = ler("./linha-tempo.ts");
  const main = ler("./main.ts");
  const style = ler("./style.css");
  const html = ler("../index.html");

  it("é importado por periodo-mapa e linha-tempo; não edita style.css/main.ts", () => {
    expect(periodo).toContain('import "./linha-tempo-moderno.css"');
    expect(linha).toContain('import "./linha-tempo-moderno.css"');
    expect(linha).toContain('import "./graficos-export-ux-moderno.css"');
    expect(main).not.toContain("linha-tempo-moderno");
    expect(main).not.toContain("graficos-export-ux-moderno");
    expect(style).not.toContain("linha-tempo-moderna");
    expect(style).not.toContain("linha-tempo-moderno");
    expect(style).not.toContain("--ge-ux-anel");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("index.html tem controles enxutos com aria-label em português", () => {
    expect(html).toContain('id="lt-anterior"');
    expect(html).toContain('id="lt-proximo"');
    expect(html).toContain('id="lt-play"');
    expect(html).toContain('id="lt-slider"');
    expect(html).toContain(`aria-label="${ARIA_REPRODUZIR}"`);
    expect(html).toContain(`aria-label="${ARIA_PASSO_ANTERIOR}"`);
    expect(html).toContain(`aria-label="${ARIA_PASSO_PROXIMO}"`);
    expect(html).toContain(`aria-label="${ARIA_SLIDER}"`);
    expect(html).toContain('class="lt-controles"');
  });

  it("tipografia tabular, foco nítido e contraste claro/escuro", () => {
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("--lt-anel");
    expect(css).toContain("var(--cor-texto");
  });

  it("mobile 360px, reduced-motion e print ocultam interativos", () => {
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.lt-play[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?input\[type="range"\][\s\S]*?display:\s*none\s*!important/,
    );
  });
});

describe("ARIA e formatação do período", () => {
  it("mesPorExtenso capitaliza o mês em português", () => {
    expect(mesPorExtenso("2026-10")).toBe("Outubro de 2026");
    expect(mesPorExtenso("2013-12")).toBe("Dezembro de 2013");
    expect(mesPorExtenso("2024-03")).toBe("Março de 2024");
    expect(mesPorExtenso("lixo")).toBe("lixo");
  });

  it("mesDeCurto e textoAriaDeRotulo expandem o output", () => {
    expect(mesDeCurto("out/2026")).toBe("2026-10");
    expect(mesDeCurto("dez/2013")).toBe("2013-12");
    expect(textoAriaDeRotulo("out/2026")).toBe("Outubro de 2026");
    expect(textoAriaDeRotulo("dez/2013 → out/2026")).toBe(
      "Crescimento de Dezembro de 2013 a Outubro de 2026",
    );
  });

  it("textoAriaValorPeriodo e atributosAriaSlider", () => {
    expect(textoAriaValorPeriodo(PERIODO_ATUAL, MESES)).toBe("Outubro de 2026");
    expect(textoAriaValorPeriodo({ modo: "mes", mes: "2024-12" }, MESES)).toBe(
      "Dezembro de 2024",
    );
    expect(
      textoAriaValorPeriodo({ modo: "crescimento", de: "2013-12" }, MESES),
    ).toBe("Crescimento de Dezembro de 2013 a Outubro de 2026");

    const aria = atributosAriaSlider({ modo: "mes", mes: "2026-10" }, MESES);
    expect(aria["aria-label"]).toBe(ARIA_SLIDER);
    expect(aria["aria-valuetext"]).toBe("Outubro de 2026");
  });

  it("rotuloAriaPlay e intervalo com prefers-reduced-motion", () => {
    expect(rotuloAriaPlay(false)).toBe(ARIA_REPRODUZIR);
    expect(rotuloAriaPlay(true)).toBe(ARIA_PAUSAR);
    expect(intervaloAnimacaoMs(false)).toBe(INTERVALO_ANIMACAO_MS);
    expect(intervaloAnimacaoMs(true)).toBe(INTERVALO_ANIMACAO_REDUZIDO_MS);
    expect(intervaloAnimacaoMs(undefined, () => ({ matches: true }))).toBe(
      INTERVALO_ANIMACAO_REDUZIDO_MS,
    );
    expect(intervaloAnimacaoMs(undefined, () => ({ matches: false }))).toBe(
      INTERVALO_ANIMACAO_MS,
    );
  });

  it("indice / período / deslocamento do slider", () => {
    expect(indiceDoPeriodo(PERIODO_ATUAL, MESES)).toBe(2);
    expect(indiceDoPeriodo({ modo: "mes", mes: "2013-12" }, MESES)).toBe(0);
    expect(periodoDoIndice(2, MESES)).toEqual(PERIODO_ATUAL);
    expect(periodoDoIndice(0, MESES)).toEqual({
      modo: "mes",
      mes: "2013-12",
    });
    expect(deslocarIndicePeriodo(1, -1, MESES)).toBe(0);
    expect(deslocarIndicePeriodo(0, -1, MESES)).toBe(0);
    expect(deslocarIndicePeriodo(1, 1, MESES)).toBe(2);
    expect(deslocarIndicePeriodo(2, 1, MESES)).toBe(2);
  });
});

describe("aplicarAriaControlesLinhaTempo", () => {
  it("grava aria-label e aria-valuetext nos elementos", () => {
    const attrs = new Map<string, string>();
    const slider = {
      setAttribute(nome: string, valor: string) {
        attrs.set(`slider:${nome}`, valor);
      },
    } as unknown as HTMLInputElement;
    const play = {
      setAttribute(nome: string, valor: string) {
        attrs.set(`play:${nome}`, valor);
      },
    } as unknown as HTMLButtonElement;

    aplicarAriaControlesLinhaTempo(
      { slider, play, rotulo: { textContent: "out/2026" } as HTMLElement },
      {
        periodo: { modo: "mes", mes: "2026-10" },
        meses: MESES,
        animando: false,
      },
    );

    expect(attrs.get("play:aria-label")).toBe(ARIA_REPRODUZIR);
    expect(attrs.get("slider:aria-label")).toBe(ARIA_SLIDER);
    expect(attrs.get("slider:aria-valuetext")).toBe("Outubro de 2026");

    aplicarAriaControlesLinhaTempo({ slider, play }, { animando: true });
    expect(attrs.get("play:aria-label")).toBe(ARIA_PAUSAR);
  });
});

describe("aprimorarControlesLinhaTempo", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function montarDom() {
    const attrs = new Map<string, string>();
    const listeners = new Map<string, Set<() => void>>();

    const slider = {
      id: "lt-slider",
      disabled: false,
      min: "0",
      max: "2",
      value: "1",
      getAttribute(nome: string) {
        return attrs.get(`slider:${nome}`) ?? null;
      },
      setAttribute(nome: string, valor: string) {
        attrs.set(`slider:${nome}`, valor);
      },
      addEventListener(tipo: string, fn: () => void) {
        if (!listeners.has(`slider:${tipo}`))
          listeners.set(`slider:${tipo}`, new Set());
        listeners.get(`slider:${tipo}`)!.add(fn);
      },
      dispatchEvent() {
        for (const fn of listeners.get("slider:input") ?? []) fn();
        return true;
      },
    };

    const play = {
      id: "lt-play",
      parentElement: null as { appendChild: (el: unknown) => unknown } | null,
      getAttribute(nome: string) {
        return attrs.get(`play:${nome}`) ?? "Animar ano a ano";
      },
      setAttribute(nome: string, valor: string) {
        attrs.set(`play:${nome}`, valor);
      },
      removeAttribute(nome: string) {
        attrs.delete(`play:${nome}`);
      },
    };

    const rotulo = {
      id: "lt-rotulo",
      textContent: "dez/2024",
    };

    const anterior = {
      id: "lt-anterior",
      disabled: false,
      parentElement: null as unknown,
      title: "",
      setAttribute(nome: string, valor: string) {
        attrs.set(`anterior:${nome}`, valor);
      },
      addEventListener(tipo: string, fn: () => void) {
        if (!listeners.has(`anterior:${tipo}`))
          listeners.set(`anterior:${tipo}`, new Set());
        listeners.get(`anterior:${tipo}`)!.add(fn);
      },
      click() {
        for (const fn of listeners.get("anterior:click") ?? []) fn();
      },
    };

    const proximo = {
      id: "lt-proximo",
      disabled: false,
      parentElement: null as unknown,
      title: "",
      setAttribute(nome: string, valor: string) {
        attrs.set(`proximo:${nome}`, valor);
      },
      addEventListener(tipo: string, fn: () => void) {
        if (!listeners.has(`proximo:${tipo}`))
          listeners.set(`proximo:${tipo}`, new Set());
        listeners.get(`proximo:${tipo}`)!.add(fn);
      },
      click() {
        for (const fn of listeners.get("proximo:click") ?? []) fn();
      },
    };

    const controles = {
      className: "lt-controles",
      querySelector(sel: string) {
        if (sel === ".lt-controles") return controles;
        return null;
      },
      insertBefore(el: unknown) {
        return el;
      },
      appendChild(el: unknown) {
        return el;
      },
    };
    play.parentElement = controles;
    anterior.parentElement = controles;
    proximo.parentElement = controles;

    const corpo = {
      className: "linha-tempo-corpo",
      querySelector(sel: string) {
        if (sel === ".lt-controles") return controles;
        return null;
      },
      insertBefore(el: unknown) {
        return el;
      },
    };

    const dataset: Record<string, string> = {};
    const classList = {
      values: new Set<string>(["controle", "linha-tempo"]),
      add(c: string) {
        this.values.add(c);
      },
      contains(c: string) {
        return this.values.has(c);
      },
    };

    let velocidade: {
      id: string;
      className: string;
      value: string;
      disabled: boolean;
      title: string;
      children: unknown[];
      parentElement: unknown;
      setAttribute: (nome: string, valor: string) => void;
      addEventListener: (tipo: string, fn: () => void) => void;
      appendChild: (el: unknown) => unknown;
    } | null = null;

    const caixa = {
      id: "linha-tempo",
      dataset,
      classList,
      isConnected: true,
      ownerDocument: {
        createElement(tag: string) {
          const el: Record<string, unknown> = {
            tagName: tag.toUpperCase(),
            className: "",
            id: "",
            value: tag === "select" ? "1" : "",
            textContent: "",
            selected: false,
            disabled: false,
            title: "",
            children: [] as unknown[],
            parentElement: null,
            style: { setProperty() {} },
            setAttribute(nome: string, valor: string) {
              attrs.set(`${tag}:${nome}`, valor);
            },
            addEventListener(tipo: string, fn: () => void) {
              if (!listeners.has(`${tag}:${tipo}`))
                listeners.set(`${tag}:${tipo}`, new Set());
              listeners.get(`${tag}:${tipo}`)!.add(fn);
            },
            appendChild(child: unknown) {
              (el.children as unknown[]).push(child);
              return child;
            },
          };
          if (tag === "select") {
            velocidade = el as typeof velocidade;
            el.id = "lt-velocidade";
            el.className = "lt-velocidade";
          }
          return el;
        },
      },
      querySelector(sel: string) {
        if (sel === ".linha-tempo-corpo") return corpo;
        if (sel === "#lt-play") return play;
        if (sel === "#lt-slider") return slider;
        if (sel === "#lt-rotulo") return rotulo;
        if (sel === "#lt-anterior") return anterior;
        if (sel === "#lt-proximo") return proximo;
        if (sel === "#lt-velocidade") return velocidade;
        return null;
      },
    };

    // slider precisa de style.setProperty p/ progresso visual
    (slider as { style?: { setProperty: () => void } }).style = {
      setProperty() {},
    };

    const raiz = {
      querySelector(sel: string) {
        if (sel === "#linha-tempo") return caixa;
        return null;
      },
    };

    return { raiz, caixa, slider, play, anterior, proximo, attrs, listeners };
  }

  it("marca a caixa como moderna e aplica ARIA nos botões/slider", () => {
    const { raiz, caixa, attrs, anterior, proximo } = montarDom();
    const out = aprimorarControlesLinhaTempo(raiz as unknown as ParentNode);
    expect(out).toBe(caixa);
    expect(caixa.dataset.ltModerno).toBe("1");
    expect(caixa.classList.contains("linha-tempo-moderna")).toBe(true);
    expect(attrs.get("play:aria-label")).toBe(ARIA_REPRODUZIR);
    expect(attrs.get("slider:aria-label")).toBe(ARIA_SLIDER);
    expect(attrs.get("slider:aria-valuetext")).toBe("Dezembro de 2024");
    expect(attrs.get("anterior:aria-label")).toBe(ARIA_PASSO_ANTERIOR);
    expect(attrs.get("proximo:aria-label")).toBe(ARIA_PASSO_PROXIMO);
    expect(anterior.title).toBe(ARIA_PASSO_ANTERIOR);
    expect(proximo.title).toBe(ARIA_PASSO_PROXIMO);
  });

  it("passo anterior/próximo altera o slider e dispara input", () => {
    const { raiz, slider, anterior, proximo } = montarDom();
    aprimorarControlesLinhaTempo(raiz as unknown as ParentNode);

    anterior.click();
    expect(slider.value).toBe("0");

    proximo.click();
    expect(slider.value).toBe("1");
    proximo.click();
    expect(slider.value).toBe("2");
    proximo.click();
    expect(slider.value).toBe("2");
  });

  it("é idempotente", () => {
    const { raiz, caixa } = montarDom();
    expect(aprimorarControlesLinhaTempo(raiz as unknown as ParentNode)).toBe(
      caixa,
    );
    expect(aprimorarControlesLinhaTempo(raiz as unknown as ParentNode)).toBe(
      caixa,
    );
  });
});
