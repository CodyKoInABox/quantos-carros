/**
 * Polimento visual da timeline da Home (`timeline-home-moderno.css`) +
 * seletor de velocidade / progresso do slider.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ARIA_VELOCIDADE,
  INTERVALO_ANIMACAO_MS,
  INTERVALO_ANIMACAO_REDUZIDO_MS,
  VELOCIDADES_LINHA_TEMPO,
  aprimorarControlesLinhaTempo,
  fatorVelocidadeLinhaTempo,
  intervaloAnimacaoComVelocidade,
  sincronizarProgressoSlider,
} from "./periodo-mapa";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

describe("timeline-home-moderno.css", () => {
  const css = ler("./timeline-home-moderno.css");
  const periodo = ler("./periodo-mapa.ts");
  const linha = ler("./linha-tempo.ts");
  const main = ler("./main.ts");
  const style = ler("./style.css");
  const rodape = ler("./rodape-moderno.css");
  const painel = ler("./painel-municipio-home-moderno.css");

  it("é importado por periodo-mapa e linha-tempo; não toca arquivos proibidos", () => {
    expect(periodo).toContain('import "./timeline-home-moderno.css"');
    expect(linha).toContain('import "./timeline-home-moderno.css"');
    expect(main).not.toContain("timeline-home-moderno");
    expect(style).not.toContain("timeline-home-moderno");
    expect(style).not.toContain("--th-slider-thumb");
    expect(rodape).not.toContain("timeline-home-moderno");
    expect(painel).not.toContain("timeline-home-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre play, velocidade, slider, tabular-nums e focus-visible", () => {
    expect(css).toContain("--th-");
    expect(css).toContain(".lt-play");
    expect(css).toContain(".lt-velocidade");
    expect(css).toContain('input[type="range"]');
    expect(css).toContain("::-webkit-slider-runnable-track");
    expect(css).toContain("::-moz-range-thumb");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("font-variant-numeric: tabular-nums");
  });

  it("mobile ≤600px, 360px, reduced-motion e print ocultam interativos", () => {
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("min-height: 2.5rem");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.lt-play[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.lt-velocidade[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?input\[type="range"\][\s\S]*?display:\s*none\s*!important/,
    );
  });
});

describe("velocidade da animação", () => {
  it("expõe opções pt-BR e normaliza o fator", () => {
    expect(ARIA_VELOCIDADE).toBe("Velocidade da animação");
    expect(VELOCIDADES_LINHA_TEMPO.map((v) => v.valor)).toEqual([
      "0.5",
      "1",
      "2",
    ]);
    expect(VELOCIDADES_LINHA_TEMPO.map((v) => v.rotulo)).toEqual([
      "0,5×",
      "1×",
      "2×",
    ]);
    expect(fatorVelocidadeLinhaTempo("0.5")).toBe(0.5);
    expect(fatorVelocidadeLinhaTempo("2")).toBe(2);
    expect(fatorVelocidadeLinhaTempo("1")).toBe(1);
    expect(fatorVelocidadeLinhaTempo("xyz")).toBe(1);
    expect(fatorVelocidadeLinhaTempo(null)).toBe(1);
  });

  it("intervaloAnimacaoComVelocidade respeita fator e reduced-motion", () => {
    expect(intervaloAnimacaoComVelocidade(1, false)).toBe(
      INTERVALO_ANIMACAO_MS,
    );
    expect(intervaloAnimacaoComVelocidade(2, false)).toBe(
      Math.round(INTERVALO_ANIMACAO_MS / 2),
    );
    expect(intervaloAnimacaoComVelocidade(0.5, false)).toBe(
      Math.round(INTERVALO_ANIMACAO_MS / 0.5),
    );
    expect(intervaloAnimacaoComVelocidade(2, true)).toBe(
      Math.round(INTERVALO_ANIMACAO_REDUZIDO_MS / 2),
    );
    expect(intervaloAnimacaoComVelocidade(2, false)).toBeGreaterThanOrEqual(
      320,
    );
  });
});

describe("sincronizarProgressoSlider", () => {
  it("grava min/max/value nas variáveis CSS do thumb/trilha", () => {
    const props = new Map<string, string>();
    const slider = {
      min: "0",
      max: "12",
      value: "4",
      style: {
        setProperty(nome: string, valor: string) {
          props.set(nome, valor);
        },
      },
    } as unknown as HTMLInputElement;

    sincronizarProgressoSlider(slider);
    expect(props.get("--th-attr-min")).toBe("0");
    expect(props.get("--th-attr-max")).toBe("12");
    expect(props.get("--th-control-value")).toBe("4");
  });
});

describe("aprimorarControlesLinhaTempo — velocidade e progresso", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function montarDom() {
    const attrs = new Map<string, string>();
    const listeners = new Map<string, Set<() => void>>();
    const styleProps = new Map<string, string>();

    const slider = {
      id: "lt-slider",
      disabled: false,
      min: "0",
      max: "2",
      value: "1",
      style: {
        setProperty(nome: string, valor: string) {
          styleProps.set(nome, valor);
        },
      },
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
        return attrs.get(`play:${nome}`) ?? "Reproduzir linha do tempo";
      },
      setAttribute(nome: string, valor: string) {
        attrs.set(`play:${nome}`, valor);
      },
      removeAttribute(nome: string) {
        attrs.delete(`play:${nome}`);
      },
    };

    const rotulo = { id: "lt-rotulo", textContent: "dez/2024" };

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
    };

    const proximo = {
      id: "lt-proximo",
      disabled: false,
      parentElement: null as unknown,
      title: "",
      nextSibling: null as unknown,
      setAttribute(nome: string, valor: string) {
        attrs.set(`proximo:${nome}`, valor);
      },
      addEventListener(tipo: string, fn: () => void) {
        if (!listeners.has(`proximo:${tipo}`))
          listeners.set(`proximo:${tipo}`, new Set());
        listeners.get(`proximo:${tipo}`)!.add(fn);
      },
    };

    let velocidade: Record<string, unknown> | null = null;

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

    const caixa = {
      id: "linha-tempo",
      dataset,
      classList,
      isConnected: true,
      open: true,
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
            el.id = "lt-velocidade";
            el.className = "lt-velocidade";
            velocidade = el;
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

    const raiz = {
      querySelector(sel: string) {
        if (sel === "#linha-tempo") return caixa;
        return null;
      },
    };

    return {
      raiz,
      caixa,
      slider,
      attrs,
      styleProps,
      getVelocidade: () => velocidade,
      listeners,
    };
  }

  it("insere seletor de velocidade e marca a caixa th-moderna", () => {
    const { raiz, caixa, styleProps, getVelocidade, attrs } = montarDom();
    aprimorarControlesLinhaTempo(raiz as unknown as ParentNode);

    expect(caixa.classList.contains("th-moderna")).toBe(true);
    expect(caixa.classList.contains("linha-tempo-moderna")).toBe(true);
    expect(caixa.dataset.ltVelocidade).toBe("1");
    const vel = getVelocidade();
    expect(vel).not.toBeNull();
    expect(vel!.id).toBe("lt-velocidade");
    expect(vel!.className).toBe("lt-velocidade");
    expect(attrs.get("select:aria-label")).toBe(ARIA_VELOCIDADE);
    expect((vel!.children as unknown[]).length).toBe(3);
    expect(styleProps.get("--th-control-value")).toBe("1");
    expect(styleProps.get("--th-attr-max")).toBe("2");
  });

  it("atualiza data-lt-velocidade ao mudar o seletor", () => {
    const { raiz, caixa, getVelocidade, listeners } = montarDom();
    aprimorarControlesLinhaTempo(raiz as unknown as ParentNode);
    const vel = getVelocidade()!;
    vel.value = "2";
    for (const fn of listeners.get("select:change") ?? []) fn();
    expect(caixa.dataset.ltVelocidade).toBe("2");
  });
});
