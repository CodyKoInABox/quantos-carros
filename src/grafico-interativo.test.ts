import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  clampPosicao,
  classeVariacao,
  formatarVariacaoAbs,
  formatarVariacaoCompleta,
  htmlTooltipEvolucao,
  ligarInteracaoGrafico,
  prepararDica,
  variacaoAcumulada,
  variacaoMesAMes,
} from "./grafico-interativo";
import { variacao } from "./historico";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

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
    expect(html).toContain("São Paulo: 5.000 veículos");
    expect(html).toContain("Campinas: 3.000 veículos");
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
  it("define role, aria-live e classe", () => {
    const attrs = new Map<string, string>();
    const dica = {
      classList: { add: vi.fn() },
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
    };
    prepararDica(dica as never);
    expect(dica.classList.add).toHaveBeenCalledWith("ev-dica");
    expect(attrs.get("role")).toBe("status");
    expect(attrs.get("aria-live")).toBe("polite");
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

  const dica = {
    hidden: true,
    innerHTML: "",
    offsetWidth: 120,
    offsetHeight: 48,
    style: { left: "", top: "" },
    classList: { add: vi.fn() },
    setAttribute: vi.fn(),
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
  it("mostra no pointermove/pointerdown e esconde no pointerleave", () => {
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
    expect(amb.estado.left).toMatch(/px$/);
    expect(amb.estado.top).toMatch(/px$/);

    amb.disparar("pointerleave", { pointerType: "mouse" });
    expect(amb.estado.dicaHidden).toBe(true);
    expect(ctrl.ativo()).toBe(-1);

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

    amb.disparar("pointerleave", { pointerType: "touch" });
    expect(amb.estado.dicaHidden).toBe(false);
    expect(ctrl.ativo()).toBe(1);

    ctrl.limpar();
  });

  it("navega com setas e Escape no SVG focado", () => {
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
    expect(amb.estado.dicaHidden).toBe(true);
  });
});

describe("CSS do tooltip / guia", () => {
  const css = () => readFileSync(join(raiz, "src/style.css"), "utf8");

  it("oculta tooltip e guia na impressão", () => {
    const bloco = css().split("@media print")[1] ?? "";
    expect(bloco).toContain(".ev-dica");
    expect(bloco).toContain(".ev-guia");
  });

  it("mantém touch-action pan-y e respeita reduced-motion no gráfico", () => {
    const texto = css();
    expect(texto).toMatch(/\.ev-svg\s*\{[^}]*touch-action:\s*pan-y/s);
    expect(texto).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*\.ev-dica/);
  });
});
