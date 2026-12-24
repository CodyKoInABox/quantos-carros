import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  afinarRotulosEixoX,
  aprimorarSvgEvolucao,
  CLASSE_DICA_ABERTA,
  clampPosicao,
  classeVariacao,
  DICA_FADE_MS,
  fatiarPorJanela,
  formatarVariacaoAbs,
  formatarVariacaoCompleta,
  garantirGradienteArea,
  htmlControlesJanela,
  htmlResumoVariacaoPeriodo,
  htmlTooltipEvolucao,
  indicesDaJanela,
  janelasDisponiveis,
  ligarInteracaoGrafico,
  normalizarJanela,
  prepararDica,
  reduzirMovimento,
  textoResumoVariacaoPeriodo,
  variacaoAcumulada,
  variacaoDoPeriodo,
  variacaoMesAMes,
  type JanelaTemporal,
} from "./grafico-interativo";
import { variacao } from "./historico";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const cssGraficos = () =>
  readFileSync(join(raiz, "src/graficos-ui.css"), "utf8");
const cssInterativoModerno = () =>
  readFileSync(join(raiz, "src/grafico-interativo-moderno.css"), "utf8");
const moduloInterativo = () =>
  readFileSync(join(raiz, "src/grafico-interativo.ts"), "utf8");

describe("formatarVariacaoAbs / completa", () => {
  it("formata absoluto com sinal tipográfico", () => {
    expect(formatarVariacaoAbs(1234)).toBe("+1.234");
    expect(formatarVariacaoAbs(-10)).toBe("−10");
    expect(formatarVariacaoAbs(0)).toBe("0");
  });

  it("combina absoluto e percentual em pt-BR", () => {
    const v = variacao(1000, 1004)!;
    expect(formatarVariacaoCompleta(v)).toBe("+4 (+0,40%)");
    const zero = variacao(0, 5)!;
    expect(formatarVariacaoCompleta(zero)).toBe("+5");
  });

  it("classeVariacao marca sobe/desce", () => {
    expect(classeVariacao(variacao(10, 12))).toBe(" sobe");
    expect(classeVariacao(variacao(12, 10))).toBe(" desce");
    expect(classeVariacao(variacao(10, 10))).toBe("");
    expect(classeVariacao(null)).toBe("");
  });
});

describe("variacaoMesAMes / acumulada", () => {
  const serie = [100, 110, 105, 120] as const;

  it("calcula mês a mês", () => {
    expect(variacaoMesAMes(serie, 0)).toBeNull();
    expect(variacaoMesAMes(serie, 1)).toEqual({
      de: 100,
      para: 110,
      absoluta: 10,
      percentual: 10,
    });
    expect(variacaoMesAMes(serie, 2)?.absoluta).toBe(-5);
  });

  it("calcula acumulada desde o primeiro valor", () => {
    expect(variacaoAcumulada(serie, 0)).toBeNull();
    expect(variacaoAcumulada(serie, 3)).toEqual({
      de: 100,
      para: 120,
      absoluta: 20,
      percentual: 20,
    });
  });

  it("respeita nulls no início da série", () => {
    const comNull: (number | null)[] = [null, null, 50, 55, 60];
    expect(variacaoMesAMes(comNull, 2)).toBeNull();
    expect(variacaoMesAMes(comNull, 3)?.absoluta).toBe(5);
    expect(variacaoAcumulada(comNull, 2)).toBeNull();
    expect(variacaoAcumulada(comNull, 4)).toEqual({
      de: 50,
      para: 60,
      absoluta: 10,
      percentual: 20,
    });
  });
});

describe("clampPosicao", () => {
  it("centraliza quando cabe e clampa nos 4 lados", () => {
    expect(clampPosicao(40, 20, 80, 40, 200, 100, 4)).toEqual({
      left: 40,
      top: 20,
    });
    // Estoura à direita e embaixo.
    expect(clampPosicao(180, 90, 80, 40, 200, 100, 4)).toEqual({
      left: 116,
      top: 56,
    });
    // Estoura à esquerda e em cima.
    expect(clampPosicao(-20, -10, 80, 40, 200, 100, 4)).toEqual({
      left: 4,
      top: 4,
    });
  });

  it("não gera NaN em container menor que o tooltip (360px)", () => {
    const pos = clampPosicao(100, 50, 300, 120, 360, 100, 4);
    // tipW cabe em 360px → left máx = 360 − 300 − 4; tipH > altura → top = margem.
    expect(pos.left).toBe(56);
    expect(pos.top).toBe(4);
    expect(Number.isFinite(pos.left)).toBe(true);
    expect(Number.isFinite(pos.top)).toBe(true);
  });

  it("respeita a largura da viewport além do container", () => {
    // Container começa em x=40; tooltip centrado estouraria a direita da tela.
    const pos = clampPosicao(200, 10, 160, 40, 320, 120, 4, {
      containerLeft: 40,
      viewportW: 360,
    });
    // 40 + left + 160 ≤ 360 − 4 → left ≤ 156; também ≤ 320 − 160 − 4 = 156.
    expect(pos.left).toBeLessThanOrEqual(156);
    expect(pos.left).toBeGreaterThanOrEqual(4);
    expect(pos.top).toBe(10);
  });
});

describe("htmlTooltipEvolucao", () => {
  it("formata série única com MoM e acumulado em pt-BR", () => {
    const html = htmlTooltipEvolucao({
      mes: "2026-10",
      meses: ["2026-08", "2026-09", "2026-10"],
      indice: 2,
      series: [
        {
          nome: "",
          valor: 11234,
          serie: [10000, 11000, 11234],
        },
      ],
    });
    expect(html).toContain("<strong>out/2026</strong>");
    expect(html).toContain('class="ge-ux-num"');
    expect(html).toContain("11.234 veículos");
    expect(html).toContain("+234 (+2,13%)");
    expect(html).toContain("desde set/2026");
    expect(html).toContain("+1.234 (+12,34%)");
    expect(html).toContain("desde ago/2026 (acumulado)");
    expect(html).toContain("ev-var sobe");
  });

  it("aceita mês por extenso", () => {
    const html = htmlTooltipEvolucao({
      mes: "2026-10",
      formatoMes: "longo",
      indice: 0,
      series: [{ nome: "", valor: 10 }],
    });
    expect(html).toContain("outubro de 2026");
  });

  it("no modo comparação mostra A, B e a diferença", () => {
    const html = htmlTooltipEvolucao({
      mes: "2024-12",
      indice: 1,
      meses: ["2023-12", "2024-12"],
      series: [
        { nome: "São Paulo", valor: 5000, serie: [4800, 5000] },
        { nome: "Campinas", valor: 3000, serie: [2900, 3000] },
      ],
    });
    expect(html).toContain("São Paulo:");
    expect(html).toContain("Campinas:");
    expect(html).toContain('<span class="ge-ux-num">5.000 veículos</span>');
    expect(html).toContain('<span class="ge-ux-num">3.000 veículos</span>');
    expect(html).toContain("Diferença (São Paulo − Campinas)");
    expect(html).toContain("+2.000");
  });

  it("escapa HTML nos nomes", () => {
    const html = htmlTooltipEvolucao({
      mes: "2026-01",
      indice: 0,
      series: [{ nome: "<img src=x onerror=alert(1)>", valor: 1 }],
    });
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<img src");
  });
});

describe("prepararDica", () => {
  it("define role, aria-live polite, aria-atomic e classe", () => {
    const attrs = new Map<string, string>();
    const dica = {
      classList: { add: vi.fn() },
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
    };
    prepararDica(dica as never);
    expect(dica.classList.add).toHaveBeenCalledWith("ev-dica", "ge-ux-dica");
    expect(attrs.get("role")).toBe("status");
    expect(attrs.get("aria-live")).toBe("polite");
    expect(attrs.get("aria-atomic")).toBe("true");
  });
});

describe("reduzirMovimento", () => {
  it("respeita matchMedia e media injetada", () => {
    expect(reduzirMovimento({ matches: true })).toBe(true);
    expect(reduzirMovimento({ matches: false })).toBe(false);
  });
});

/** Área mínima (sem jsdom) para exercitar pointer/teclado. */
function areaFalsa(nPontos: number) {
  const ouvintes = new Map<string, Set<EventListener>>();
  const estado = {
    ativoGuia: true as boolean,
    pontoAtivo: null as string | null,
    dicaHidden: true,
    dicaHtml: "",
    left: "",
    top: "",
  };

  const guia = {
    setAttribute(nome: string, v: string) {
      if (nome === "hidden") estado.ativoGuia = false;
      void v;
    },
    removeAttribute(nome: string) {
      if (nome === "hidden") estado.ativoGuia = true;
    },
  };

  const alvo = {
    getAttribute(nome: string) {
      if (nome === "x") return "40";
      if (nome === "width") return "20";
      return null;
    },
  };

  const ponto = {
    getAttribute(nome: string) {
      return nome === "data-k" ? "1" : null;
    },
    classList: {
      toggle(cls: string, on: boolean) {
        if (cls === "ativo") estado.pontoAtivo = on ? "1" : null;
      },
      remove(cls: string) {
        if (cls === "ativo") estado.pontoAtivo = null;
      },
    },
    getBoundingClientRect: () => ({
      top: 30,
      left: 50,
      width: 6,
      height: 6,
      bottom: 36,
      right: 56,
    }),
  };

  const svg = {
    classList: { contains: (c: string) => c === "ev-svg" || c === "cmp-svg" },
    viewBox: { baseVal: { width: 600 } },
    getBoundingClientRect: () => ({ width: 300, height: 150 }),
  };

  const classes = new Set<string>();
  const dicaAttrs = new Map<string, string>();
  const dica = {
    hidden: true,
    innerHTML: "",
    offsetWidth: 120,
    offsetHeight: 48,
    style: { left: "", top: "" },
    classList: {
      add: vi.fn((c: string) => {
        classes.add(c);
      }),
      remove: vi.fn((c: string) => {
        classes.delete(c);
      }),
      contains: (c: string) => classes.has(c),
    },
    setAttribute: vi.fn((k: string, v: string) => {
      dicaAttrs.set(k, v);
    }),
    removeAttribute: vi.fn((k: string) => {
      dicaAttrs.delete(k);
    }),
    getAttribute: (k: string) => dicaAttrs.get(k) ?? null,
  };
  Object.defineProperty(dica, "hidden", {
    get: () => estado.dicaHidden,
    set: (v: boolean) => {
      estado.dicaHidden = v;
    },
  });
  Object.defineProperty(dica, "innerHTML", {
    get: () => estado.dicaHtml,
    set: (v: string) => {
      estado.dicaHtml = v;
    },
  });
  Object.defineProperty(dica.style, "left", {
    get: () => estado.left,
    set: (v: string) => {
      estado.left = v;
    },
  });
  Object.defineProperty(dica.style, "top", {
    get: () => estado.top,
    set: (v: string) => {
      estado.top = v;
    },
  });

  const area = {
    clientWidth: 300,
    clientHeight: 150,
    getBoundingClientRect: () => ({
      width: 300,
      height: 150,
      top: 0,
      left: 0,
      bottom: 150,
      right: 300,
    }),
    contains: () => false,
    addEventListener(tipo: string, fn: EventListener) {
      let s = ouvintes.get(tipo);
      if (!s) {
        s = new Set();
        ouvintes.set(tipo, s);
      }
      s.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      ouvintes.get(tipo)?.delete(fn);
    },
    querySelector(sel: string) {
      if (sel === ".ev-guia") return guia;
      if (sel.startsWith(".ev-alvo[data-k=")) return alvo;
      if (sel.includes("cmp-ponto[data-k=") || sel.includes("ev-ponto[data-k="))
        return ponto;
      if (sel === "svg") return svg;
      return null;
    },
    querySelectorAll(sel: string) {
      if (sel.includes("ativo")) return estado.pontoAtivo ? [ponto] : [];
      if (sel.includes("[data-k]")) return [ponto];
      return [];
    },
  };

  return {
    area: area as unknown as HTMLElement,
    dica: dica as unknown as HTMLElement,
    estado,
    classes,
    dicaAttrs,
    nPontos,
    disparar(tipo: string, ev: object) {
      for (const fn of [...(ouvintes.get(tipo) ?? [])]) {
        fn(ev as Event);
      }
    },
    temOuvinte(tipo: string) {
      return (ouvintes.get(tipo)?.size ?? 0) > 0;
    },
  };
}

describe("ligarInteracaoGrafico", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("mostra no pointermove/pointerdown e esconde no pointerleave", () => {
    vi.useFakeTimers();
    const amb = areaFalsa(3);
    const ctrl = ligarInteracaoGrafico(amb.area, {
      dica: amb.dica,
      totalPontos: () => amb.nPontos,
      conteudo: (k) => `ponto-${k}`,
      classesSvg: ["ev-svg", "cmp-svg"],
    });

    expect(amb.temOuvinte("pointermove")).toBe(true);
    expect(amb.temOuvinte("pointerdown")).toBe(true);
    expect(amb.temOuvinte("keydown")).toBe(true);

    const alvo = {
      closest(sel: string) {
        return sel === "[data-k]" ? { getAttribute: () => "1" } : null;
      },
    };
    amb.disparar("pointermove", { target: alvo });
    expect(amb.estado.dicaHidden).toBe(false);
    expect(amb.estado.dicaHtml).toBe("ponto-1");
    expect(ctrl.ativo()).toBe(1);
    expect(amb.classes.has(CLASSE_DICA_ABERTA)).toBe(true);
    expect(amb.estado.left).toMatch(/px$/);
    expect(amb.estado.top).toMatch(/px$/);

    amb.disparar("pointerleave", { pointerType: "mouse" });
    expect(ctrl.ativo()).toBe(-1);
    expect(amb.classes.has(CLASSE_DICA_ABERTA)).toBe(false);
    expect(amb.dicaAttrs.get("aria-hidden")).toBe("true");
    // Fade-out: hidden só após a transição.
    expect(amb.estado.dicaHidden).toBe(false);
    vi.advanceTimersByTime(DICA_FADE_MS);
    expect(amb.estado.dicaHidden).toBe(true);

    ctrl.limpar();
    amb.disparar("pointermove", { target: alvo });
    expect(amb.estado.dicaHidden).toBe(true);
  });

  it("mantém o tooltip no pointerleave de toque (não some ao soltar o dedo)", () => {
    const amb = areaFalsa(3);
    const ctrl = ligarInteracaoGrafico(amb.area, {
      dica: amb.dica,
      totalPontos: () => amb.nPontos,
      conteudo: (k) => `ponto-${k}`,
      classesSvg: ["ev-svg", "cmp-svg"],
    });

    const alvo = {
      closest(sel: string) {
        return sel === "[data-k]" ? { getAttribute: () => "1" } : null;
      },
    };
    amb.disparar("pointerdown", { target: alvo, pointerType: "touch" });
    expect(amb.estado.dicaHidden).toBe(false);
    expect(ctrl.ativo()).toBe(1);
    expect(amb.classes.has(CLASSE_DICA_ABERTA)).toBe(true);

    amb.disparar("pointerleave", { pointerType: "touch" });
    expect(amb.estado.dicaHidden).toBe(false);
    expect(ctrl.ativo()).toBe(1);

    ctrl.limpar();
  });

  it("navega com setas e Escape no SVG focado", () => {
    vi.useFakeTimers();
    const amb = areaFalsa(4);
    const ctrl = ligarInteracaoGrafico(amb.area, {
      dica: amb.dica,
      totalPontos: () => amb.nPontos,
      conteudo: (k) => `k=${k}`,
    });

    const preventDefault = vi.fn();
    amb.disparar("keydown", {
      target: {
        classList: { contains: (c: string) => c === "ev-svg" },
      },
      key: "ArrowLeft",
      preventDefault,
    });
    expect(preventDefault).toHaveBeenCalled();
    // Sem ponto ativo, base = último; seta esquerda vai para n-2.
    expect(ctrl.ativo()).toBe(2);
    expect(amb.estado.dicaHtml).toBe("k=2");
    expect(amb.classes.has(CLASSE_DICA_ABERTA)).toBe(true);

    amb.disparar("keydown", {
      target: {
        classList: { contains: (c: string) => c === "ev-svg" },
      },
      key: "ArrowLeft",
      preventDefault,
    });
    expect(ctrl.ativo()).toBe(1);

    amb.disparar("keydown", {
      target: {
        classList: { contains: (c: string) => c === "ev-svg" },
      },
      key: "Escape",
      preventDefault,
    });
    expect(ctrl.ativo()).toBe(-1);
    expect(amb.classes.has(CLASSE_DICA_ABERTA)).toBe(false);
    vi.advanceTimersByTime(DICA_FADE_MS);
    expect(amb.estado.dicaHidden).toBe(true);
  });

  it("esconde de imediato com prefers-reduced-motion", () => {
    const matchMediaOrig = (
      globalThis as { matchMedia?: (q: string) => { matches: boolean } }
    ).matchMedia;
    (
      globalThis as { matchMedia: (q: string) => { matches: boolean } }
    ).matchMedia = (q: string) => ({
      matches: q.includes("prefers-reduced-motion"),
    });
    try {
      const amb = areaFalsa(3);
      const ctrl = ligarInteracaoGrafico(amb.area, {
        dica: amb.dica,
        totalPontos: () => amb.nPontos,
        conteudo: (k) => `ponto-${k}`,
      });
      const alvo = {
        closest(sel: string) {
          return sel === "[data-k]" ? { getAttribute: () => "0" } : null;
        },
      };
      amb.disparar("pointermove", { target: alvo });
      expect(amb.estado.dicaHidden).toBe(false);
      amb.disparar("pointerleave", { pointerType: "mouse" });
      expect(amb.estado.dicaHidden).toBe(true);
      expect(ctrl.ativo()).toBe(-1);
      ctrl.limpar();
    } finally {
      if (matchMediaOrig) {
        (globalThis as { matchMedia: typeof matchMediaOrig }).matchMedia =
          matchMediaOrig;
      } else {
        delete (globalThis as { matchMedia?: unknown }).matchMedia;
      }
    }
  });
});

describe("janela temporal — fatiamento e pílulas", () => {
  const serie = Array.from({ length: 15 }, (_, i) => i + 1);

  it("fatiarPorJanela / indicesDaJanela: 6m, 12m e Tudo", () => {
    expect(indicesDaJanela(15, "tudo")).toEqual(
      Array.from({ length: 15 }, (_, i) => i),
    );
    expect(fatiarPorJanela(serie, "6m")).toEqual([10, 11, 12, 13, 14, 15]);
    expect(fatiarPorJanela(serie, "12m")).toEqual([
      4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    ]);
    expect(fatiarPorJanela(serie, "tudo")).toEqual(serie);
    // Série curta: 6m/12m devolvem tudo.
    expect(fatiarPorJanela([1, 2, 3], "6m")).toEqual([1, 2, 3]);
    expect(fatiarPorJanela(serie.slice(0, 10), "12m")).toEqual(
      serie.slice(0, 10),
    );
  });

  it("oculta pílulas com ≤6 pontos; 12m só com >12", () => {
    expect(janelasDisponiveis(0)).toEqual([]);
    expect(janelasDisponiveis(6)).toEqual([]);
    expect(janelasDisponiveis(7)).toEqual(["6m", "tudo"]);
    expect(janelasDisponiveis(12)).toEqual(["6m", "tudo"]);
    expect(janelasDisponiveis(13)).toEqual(["6m", "12m", "tudo"]);
    expect(htmlControlesJanela(5, "tudo")).not.toContain("ev-janela-pilula");
    expect(htmlControlesJanela(10, "tudo")).toContain('data-janela="6m"');
    expect(htmlControlesJanela(10, "tudo")).not.toContain('data-janela="12m"');
    expect(htmlControlesJanela(14, "tudo")).toContain('data-janela="12m"');
    expect(htmlControlesJanela(14, "tudo")).toContain('aria-pressed="true"');
  });

  it("normalizarJanela cai para Tudo quando a opção some", () => {
    expect(normalizarJanela(5, "6m")).toBe("tudo");
    expect(normalizarJanela(10, "12m")).toBe("tudo");
    expect(normalizarJanela(15, "12m")).toBe("12m");
  });
});

describe("variacaoDoPeriodo / resumo do recorte", () => {
  it("calcula variação absoluta e percentual (positivo, negativo, zero)", () => {
    expect(variacaoDoPeriodo([1000, 1100, 12450])).toEqual({
      de: 1000,
      para: 12450,
      absoluta: 11450,
      percentual: 1145,
    });
    expect(variacaoDoPeriodo([200, 180, 150])?.absoluta).toBe(-50);
    expect(variacaoDoPeriodo([50, 50, 50])).toEqual({
      de: 50,
      para: 50,
      absoluta: 0,
      percentual: 0,
    });
    expect(variacaoDoPeriodo([null, 10])).toBeNull();
    expect(variacaoDoPeriodo([null, null, 10, null, 20])?.absoluta).toBe(10);
  });

  it("textoResumoVariacaoPeriodo em pt-BR (série única)", () => {
    const meses = ["2026-05", "2026-06", "2026-10"];
    const txt = textoResumoVariacaoPeriodo(meses, [
      { nome: "", valores: [10000, 11000, 12450] },
    ]);
    expect(txt).toBe("De mai/2026 a out/2026: +2.450 veículos (+24,50%)");
    const zero = textoResumoVariacaoPeriodo(meses, [
      { nome: "", valores: [100, 100, 100] },
    ]);
    expect(zero).toContain("0 veículos (0,00%)");
    const neg = textoResumoVariacaoPeriodo(meses, [
      { nome: "", valores: [200, 190, 180] },
    ]);
    expect(neg).toBe("De mai/2026 a out/2026: −20 veículos (−10,00%)");
  });

  it("resumo comparativo A × B lista cada série", () => {
    const meses = ["2026-01", "2026-06"];
    const txt = textoResumoVariacaoPeriodo(meses, [
      { nome: "São Paulo", valores: [5000, 5500] },
      { nome: "Campinas", valores: [3000, 2900] },
    ]);
    expect(txt).toBe(
      "De jan/2026 a jun/2026: São Paulo +500 (+10,00%); Campinas −100 (−3,33%)",
    );
    const html = htmlResumoVariacaoPeriodo(meses, [
      { nome: "São Paulo", valores: [5000, 5500] },
      { nome: "Campinas", valores: [3000, 2900] },
    ]);
    expect(html).toContain("ev-var sobe");
    expect(html).toContain("ev-var desce");
    expect(html).toContain("São Paulo");
  });
});

describe("ligarInteracaoGrafico — janela temporal (clique/teclado)", () => {
  function areaComJanela(nCompleto: number) {
    const amb = areaFalsa(nCompleto);
    const filhos: { className?: string; html?: string }[] = [];
    const estadoJanela = {
      html: "",
      aoMudar: vi.fn(),
      n: nCompleto,
      janela: "tudo" as JanelaTemporal,
    };

    const doc = {
      createElement(tag: string) {
        if (tag !== "div") return {};
        const el: {
          className: string;
          innerHTML: string;
          isConnected: boolean;
          nextElementSibling: null;
          querySelector: (sel: string) => unknown;
          querySelectorAll: (sel: string) => unknown[];
        } = {
          className: "",
          innerHTML: "",
          isConnected: true,
          nextElementSibling: null,
          querySelector(sel: string) {
            if (sel === ".ev-janela-resumo") {
              return estadoJanela.html.includes("ev-janela-resumo")
                ? { hidden: false }
                : null;
            }
            if (sel.startsWith("[data-janela=")) {
              const m = /data-janela="([^"]+)"/.exec(sel);
              const j = m?.[1];
              if (j && estadoJanela.html.includes(`data-janela="${j}"`)) {
                return {
                  focus: vi.fn(),
                  getAttribute: (a: string) => (a === "data-janela" ? j : null),
                };
              }
            }
            return null;
          },
          querySelectorAll() {
            return [];
          },
        };
        Object.defineProperty(el, "innerHTML", {
          get: () => estadoJanela.html,
          set: (v: string) => {
            estadoJanela.html = v;
          },
        });
        filhos.push(el as never);
        return el;
      },
    };

    const areaBase = amb.area as unknown as Record<string, unknown>;
    const querySelectorOrig = areaBase.querySelector as (
      sel: string,
    ) => unknown;
    areaBase.ownerDocument = doc;
    areaBase.contains = () => true;
    areaBase.insertBefore = vi.fn();
    areaBase.appendChild = vi.fn();
    areaBase.querySelector = (sel: string) => {
      if (sel === ":scope > .ev-janela" || sel === ".ev-janela") {
        return (
          filhos.find(
            (f) => (f as { className?: string }).className === "ev-janela",
          ) ?? null
        );
      }
      if (sel === ":scope > svg" || sel === "svg")
        return querySelectorOrig("svg");
      if (sel === ":scope > .ev-dica") return null;
      if (sel.startsWith("[data-janela=")) {
        const m = /\[data-janela="([^"]+)"\]/.exec(sel);
        const j = m?.[1];
        if (j && estadoJanela.html.includes(`data-janela="${j}"`)) {
          return {
            focus: vi.fn(),
            getAttribute: (a: string) => (a === "data-janela" ? j : null),
          };
        }
        return null;
      }
      return querySelectorOrig(sel);
    };

    const ctrl = ligarInteracaoGrafico(amb.area, {
      dica: amb.dica,
      totalPontos: () =>
        indicesDaJanela(estadoJanela.n, estadoJanela.janela).length,
      conteudo: (k) => `k=${k}`,
      janelaTemporal: {
        totalCompleto: () => estadoJanela.n,
        resumoHtml: (j) => `resumo-${j}`,
        aoMudar: (j) => {
          estadoJanela.janela = j;
          estadoJanela.aoMudar(j);
        },
      },
    });

    return { amb, ctrl, estadoJanela, filhos };
  }

  it("clique na pílula muda a janela e notifica aoMudar", () => {
    const { amb, ctrl, estadoJanela } = areaComJanela(15);
    expect(ctrl.janela()).toBe("tudo");
    expect(estadoJanela.html).toContain('data-janela="6m"');
    expect(estadoJanela.html).toContain('data-janela="12m"');
    expect(estadoJanela.html).toContain("resumo-tudo");

    amb.disparar("click", {
      target: {
        closest(sel: string) {
          return sel === "[data-janela]" ? { getAttribute: () => "6m" } : null;
        },
      },
    });
    expect(estadoJanela.aoMudar).toHaveBeenCalledWith("6m");
    expect(ctrl.janela()).toBe("6m");
    expect(estadoJanela.html).toContain('data-janela="6m" aria-pressed="true"');
  });

  it("setas no botão da janela navegam entre as opções", () => {
    const { amb, ctrl, estadoJanela } = areaComJanela(15);
    const preventDefault = vi.fn();
    amb.disparar("keydown", {
      target: {
        closest(sel: string) {
          return sel === "[data-janela]"
            ? { getAttribute: () => "tudo" }
            : null;
        },
      },
      key: "ArrowLeft",
      preventDefault,
    });
    expect(preventDefault).toHaveBeenCalled();
    expect(ctrl.janela()).toBe("12m");
    expect(estadoJanela.aoMudar).toHaveBeenCalledWith("12m");
  });

  it("não mostra pílulas quando a série tem poucos pontos", () => {
    const { estadoJanela } = areaComJanela(4);
    expect(estadoJanela.html).not.toContain("ev-janela-pilula");
    expect(estadoJanela.html).toContain("resumo-tudo");
  });
});

describe("aprimorarSvgEvolucao / gradiente / rótulos", () => {
  function elNs(tag: string) {
    const attrs = new Map<string, string>();
    const children: unknown[] = [];
    return {
      tag,
      classList: { add: vi.fn() },
      children,
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
      getAttribute(k: string) {
        return attrs.get(k) ?? null;
      },
      removeAttribute(k: string) {
        attrs.delete(k);
      },
      append(...nodes: unknown[]) {
        children.push(...nodes);
      },
      appendChild(n: unknown) {
        children.push(n);
        return n;
      },
      querySelector(sel: string) {
        const m = /^#(.+)$/.exec(sel);
        if (!m) return null;
        return (
          children.find(
            (c) =>
              (
                c as { getAttribute?: (a: string) => string | null }
              ).getAttribute?.("id") === m[1],
          ) ?? null
        );
      },
    };
  }

  function svgComAreasERotulos(rotulos: { x: number; w: number }[]) {
    const areas = [elNs("path"), elNs("path")];
    areas.forEach((a) => a.classList.add("ev-area"));
    const textos = rotulos.map((r) => {
      const t = elNs("text") as ReturnType<typeof elNs> & {
        getBBox: () => { x: number; width: number };
      };
      t.classList.add("ev-rotulo-x");
      t.getBBox = () => ({ x: r.x, width: r.w });
      return t;
    });
    let defs: ReturnType<typeof elNs> | null = null;
    const svgAttrs = new Map<string, string>();
    const classListAdd = vi.fn();
    const svg = {
      ownerDocument: {
        createElementNS(_ns: string, tag: string) {
          return elNs(tag);
        },
      },
      firstChild: null as unknown,
      classList: { add: classListAdd },
      getAttribute(k: string) {
        return svgAttrs.get(k) ?? null;
      },
      setAttribute(k: string, v: string) {
        svgAttrs.set(k, v);
      },
      insertBefore(node: unknown) {
        defs = node as ReturnType<typeof elNs>;
        return node;
      },
      querySelector(sel: string) {
        if (sel === ":scope > defs.ev-defs" || sel === "defs.ev-defs") {
          return defs;
        }
        return null;
      },
      querySelectorAll(sel: string) {
        if (sel === ".ev-area") return areas;
        if (sel === ".ev-rotulo-x") return textos;
        return [];
      },
    };
    return {
      svg: svg as unknown as SVGElement,
      areas,
      textos,
      svgAttrs,
      classListAdd,
    };
  }

  it("injeta gradiente idempotente e aplica fill nas áreas", () => {
    const { svg, areas, svgAttrs, classListAdd } = svgComAreasERotulos([
      { x: 0, w: 20 },
      { x: 40, w: 20 },
      { x: 80, w: 20 },
    ]);
    const id1 = garantirGradienteArea(svg);
    expect(id1).toMatch(/^ev-area-g/);
    expect(svgAttrs.get("data-ev-grad-id")).toBe(id1);
    for (const a of areas) {
      expect(a.getAttribute("fill")).toBe(`url(#${id1})`);
    }
    const id2 = garantirGradienteArea(svg);
    expect(id2).toBe(id1);
    aprimorarSvgEvolucao(svg);
    expect(svgAttrs.get("data-ev-polido")).toBe("1");
    expect(classListAdd).toHaveBeenCalledWith("bs-moderno");
  });

  it("oculta rótulos intermediários que se encavalam", () => {
    const { svg, textos } = svgComAreasERotulos([
      { x: 0, w: 30 },
      { x: 20, w: 30 },
      { x: 100, w: 30 },
    ]);
    afinarRotulosEixoX(svg, 6);
    expect(textos[0]!.getAttribute("visibility")).toBeNull();
    expect(textos[1]!.getAttribute("visibility")).toBe("hidden");
    expect(textos[2]!.getAttribute("visibility")).toBeNull();
  });

  it("no-op de aprimorar quando não há Document.createElementNS", () => {
    const svg = {
      ownerDocument: null,
      setAttribute: vi.fn(),
    };
    aprimorarSvgEvolucao(svg as unknown as SVGElement);
    expect(svg.setAttribute).not.toHaveBeenCalled();
  });
});

describe("CSS dedicado dos gráficos (graficos-ui.css)", () => {
  it("oculta tooltip, guia e pílulas na impressão", () => {
    const bloco = cssGraficos().split("@media print")[1] ?? "";
    expect(bloco).toContain(".ev-dica");
    expect(bloco).toContain(".ev-guia");
    expect(bloco).toContain(".ev-janela-pilulas");
  });

  it("mantém touch-action pan-y e respeita reduced-motion no gráfico", () => {
    const texto = cssGraficos();
    expect(texto).toMatch(/touch-action:\s*pan-y/);
    expect(texto).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(texto).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it("pílulas de janela têm alvo ≥44px no mobile e usam tokens AA", () => {
    const texto = cssGraficos();
    expect(texto).toMatch(/\.ev-janela-pilula\s*\{[^}]*min-height:\s*40px/s);
    expect(texto).toMatch(
      /@media \(max-width: 600px\)\s*\{[^}]*\.ev-janela-pilula\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(texto).toMatch(
      /\.ev-janela-pilula\[aria-pressed="true"\]\s*\{[^}]*color:\s*var\(--cor-link\)/s,
    );
  });

  it("destaca o ponto ativo com anel e suaviza a grade", () => {
    const texto = cssGraficos();
    expect(texto).toMatch(/\.ev-ponto\.ativo/);
    expect(texto).toMatch(/paint-order:\s*stroke fill/);
    expect(texto).toMatch(/\.ev-grade\s*\{[^}]*stroke-opacity/s);
  });
});

describe("grafico-interativo-moderno.css", () => {
  it("é importado por grafico-interativo depois dos CSS base", () => {
    const modulo = moduloInterativo();
    expect(modulo).toContain('import "./grafico-interativo-moderno.css"');
    expect(modulo).toContain('import "./graficos-export-ux-moderno.css"');
    expect(
      modulo.indexOf('import "./grafico-interativo-moderno.css"'),
    ).toBeGreaterThan(modulo.indexOf('import "./evolucao-moderno.css"'));
    expect(modulo.indexOf('import "./evolucao-moderno.css"')).toBeGreaterThan(
      modulo.indexOf('import "./graficos-ui.css"'),
    );
    expect(
      modulo.indexOf('import "./graficos-export-ux-moderno.css"'),
    ).toBeGreaterThan(
      modulo.indexOf('import "./grafico-interativo-moderno.css"'),
    );
  });

  it("não edita style.css nem main.ts", () => {
    const main = readFileSync(join(raiz, "src/main.ts"), "utf8");
    const style = readFileSync(join(raiz, "src/style.css"), "utf8");
    expect(main).not.toContain("grafico-interativo-moderno");
    expect(main).not.toContain("graficos-export-ux-moderno");
    expect(style).not.toContain("grafico-interativo-moderno");
    expect(style).not.toContain("--ge-ux-anel");
  });

  it("tooltip limpo: tabular-nums, fade e clamp em 360px", () => {
    const css = cssInterativoModerno();
    expect(css).toMatch(
      /\.ev-dica\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toContain(".ev-dica--aberta");
    expect(css).toContain("--ev-int-dica-borda");
    expect(css).toContain("--ev-int-dica-fundo");
    expect(css).toMatch(/opacity:\s*0/);
    expect(css).toMatch(/visibility:\s*hidden/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("--ev-int-dica-max");
  });

  it("card wrapper, grade/eixos e pílulas com contraste claro/escuro", () => {
    const css = cssInterativoModerno();
    expect(css).toContain("--ev-int-superficie");
    expect(css).toContain("--ev-int-borda");
    expect(css).toContain("--ev-int-grade-opacidade");
    expect(css).toContain("--ev-int-eixo-opacidade");
    expect(css).toMatch(/\.ev-grafico\s+\.ev-grade/);
    expect(css).toMatch(/\.ev-eixo-x/);
    expect(css).toMatch(/\.ev-eixo-y/);
    expect(css).toContain(".ev-janela-pilula");
    expect(css).toMatch(
      /\.ev-janela-pilula\[aria-pressed="true"\][\s\S]*?color:\s*var\(--cor-link\)/,
    );
    expect(css).toContain(".ev-guia");
    expect(css).toContain("--ev-int-guia");
    expect(css).toMatch(/\.ev-ponto\.ativo/);
    expect(css).toContain('data-tema="escuro"');
  });

  it("a11y: focus-visible, reduced-motion, print, legendas e 360 sem overflow", () => {
    const css = cssInterativoModerno();
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.ev-dica/);
    expect(css).toMatch(
      /@media print[\s\S]*?\.ev-grafico[\s\S]*?box-shadow:\s*none/,
    );
    expect(css).toContain(".composicao-legenda");
    expect(css).toContain(".cmp-legenda");
    expect(css).toMatch(
      /\.composicao-legenda[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.ev-janela-pilula[\s\S]*?min-height:\s*44px/,
    );
  });
});
