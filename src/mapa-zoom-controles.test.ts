import { describe, expect, it, vi } from "vitest";

import {
  ROTULO_AFASTAR,
  ROTULO_APROXIMAR,
  ROTULO_CENTRALIZAR,
  ROTULO_GRUPO_ZOOM,
  ROTULO_VISIVEL_CENTRALIZAR,
  TITLE_AFASTAR,
  TITLE_APROXIMAR,
  TITLE_CENTRALIZAR,
  ZOOM_MAX_MAPA,
  ZOOM_MIN_MAPA,
  acaoAtalhoZoomMapa,
  anuncioAcaoZoom,
  duracaoZoomPasso,
  estadoBotoesZoom,
  htmlControlesZoomMapa,
  montarControlesZoomMapa,
  podeAfastar,
  podeAproximar,
} from "./mapa-zoom-controles";

describe("limites e estado dos botões de zoom", () => {
  it("exporta os mesmos limites do mapa (2–10)", () => {
    expect(ZOOM_MIN_MAPA).toBe(2);
    expect(ZOOM_MAX_MAPA).toBe(10);
  });

  it("podeAproximar / podeAfastar nas bordas", () => {
    expect(podeAproximar(ZOOM_MAX_MAPA)).toBe(false);
    expect(podeAproximar(ZOOM_MAX_MAPA - 0.01)).toBe(true);
    expect(podeAproximar(5)).toBe(true);

    expect(podeAfastar(ZOOM_MIN_MAPA)).toBe(false);
    expect(podeAfastar(ZOOM_MIN_MAPA + 0.01)).toBe(true);
    expect(podeAfastar(5)).toBe(true);
  });

  it("estadoBotoesZoom desabilita + no máximo e − no mínimo", () => {
    expect(estadoBotoesZoom(ZOOM_MAX_MAPA)).toEqual({
      aproximarDisabled: true,
      afastarDisabled: false,
    });
    expect(estadoBotoesZoom(ZOOM_MIN_MAPA)).toEqual({
      aproximarDisabled: false,
      afastarDisabled: true,
    });
    expect(estadoBotoesZoom(6)).toEqual({
      aproximarDisabled: false,
      afastarDisabled: false,
    });
  });

  it("aceita min/max customizados", () => {
    expect(estadoBotoesZoom(3, 3, 8)).toEqual({
      aproximarDisabled: false,
      afastarDisabled: true,
    });
    expect(estadoBotoesZoom(8, 3, 8)).toEqual({
      aproximarDisabled: true,
      afastarDisabled: false,
    });
  });
});

describe("acaoAtalhoZoomMapa", () => {
  it("mapeia +/=/−/0", () => {
    expect(acaoAtalhoZoomMapa({ key: "+" }, null)).toBe("aproximar");
    expect(acaoAtalhoZoomMapa({ key: "=" }, null)).toBe("aproximar");
    expect(acaoAtalhoZoomMapa({ key: "-" }, null)).toBe("afastar");
    expect(acaoAtalhoZoomMapa({ key: "0" }, null)).toBe("resetar");
  });

  it("ignora quando input, textarea ou select está focado", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(acaoAtalhoZoomMapa({ key: "+" }, { tagName: tag })).toBeNull();
      expect(acaoAtalhoZoomMapa({ key: "-" }, { tagName: tag })).toBeNull();
      expect(acaoAtalhoZoomMapa({ key: "0" }, { tagName: tag })).toBeNull();
      expect(acaoAtalhoZoomMapa({ key: "=" }, { tagName: tag })).toBeNull();
    }
    expect(
      acaoAtalhoZoomMapa(
        { key: "+" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBeNull();
  });

  it("ignora modificadores, shift, composição e defaultPrevented", () => {
    expect(acaoAtalhoZoomMapa({ key: "+", ctrlKey: true }, null)).toBeNull();
    expect(acaoAtalhoZoomMapa({ key: "-", metaKey: true }, null)).toBeNull();
    expect(acaoAtalhoZoomMapa({ key: "0", altKey: true }, null)).toBeNull();
    expect(acaoAtalhoZoomMapa({ key: "+", shiftKey: true }, null)).toBeNull();
    expect(
      acaoAtalhoZoomMapa({ key: "+", defaultPrevented: true }, null),
    ).toBeNull();
    expect(
      acaoAtalhoZoomMapa({ key: "+", isComposing: true }, null),
    ).toBeNull();
  });

  it("respeita mapaAtivo e acorde G pendente", () => {
    expect(
      acaoAtalhoZoomMapa({ key: "+" }, null, { mapaAtivo: false }),
    ).toBeNull();
    expect(
      acaoAtalhoZoomMapa({ key: "0" }, null, { acordeGPendente: true }),
    ).toBeNull();
    expect(
      acaoAtalhoZoomMapa(
        { key: "+" },
        { tagName: "BODY" },
        { mapaAtivo: true },
      ),
    ).toBe("aproximar");
  });

  it("não captura teclas alheias", () => {
    expect(acaoAtalhoZoomMapa({ key: "a" }, null)).toBeNull();
    expect(acaoAtalhoZoomMapa({ key: "_" }, null)).toBeNull();
    expect(acaoAtalhoZoomMapa({ key: "1" }, null)).toBeNull();
  });
});

describe("anúncio e duração", () => {
  it("anuncia ações em português", () => {
    expect(anuncioAcaoZoom("aproximar")).toBe("Mapa aproximado");
    expect(anuncioAcaoZoom("afastar")).toBe("Mapa afastado");
    expect(anuncioAcaoZoom("resetar")).toBe("Visão do Brasil restaurada");
  });

  it("duracaoZoomPasso zera com prefers-reduced-motion", () => {
    expect(duracaoZoomPasso(false)).toBe(300);
    expect(duracaoZoomPasso(false, 200)).toBe(200);
    expect(duracaoZoomPasso(true)).toBe(0);
    expect(duracaoZoomPasso(true, 500)).toBe(0);
  });
});

describe("htmlControlesZoomMapa", () => {
  it("expõe botões acessíveis com atalho no title e aria-live", () => {
    const html = htmlControlesZoomMapa();
    expect(html).toContain('role="group"');
    expect(html).toContain(`aria-label="${ROTULO_GRUPO_ZOOM}"`);
    expect(html).toContain('data-zoom-acao="aproximar"');
    expect(html).toContain('data-zoom-acao="afastar"');
    expect(html).toContain('data-zoom-acao="resetar"');
    expect(html).toContain(`aria-label="${ROTULO_APROXIMAR}"`);
    expect(html).toContain(`aria-label="${ROTULO_AFASTAR}"`);
    expect(html).toContain(`aria-label="${ROTULO_CENTRALIZAR}"`);
    expect(html).toContain(`title="${TITLE_APROXIMAR}"`);
    expect(html).toContain(`title="${TITLE_AFASTAR}"`);
    expect(html).toContain(`title="${TITLE_CENTRALIZAR}"`);
    expect(html).toContain(`>${ROTULO_VISIVEL_CENTRALIZAR}</button>`);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("data-zoom-anuncio");
    expect(html).toContain('role="status"');
  });
});

/** DOM mínimo (sem jsdom) para montarControlesZoomMapa. */
function raizFalsa() {
  const ouvintes = new Map<string, Set<EventListener>>();
  const botoes = new Map<string, BotaoFalso>();
  const anuncio = {
    textContent: "",
  };

  class BotaoFalso {
    disabled = false;
    dataset: { zoomAcao: string };
    constructor(acao: string) {
      this.dataset = { zoomAcao: acao };
    }
    closest(sel: string) {
      if (sel === "[data-zoom-acao]") return this;
      return null;
    }
  }

  for (const acao of ["aproximar", "afastar", "resetar"] as const) {
    botoes.set(acao, new BotaoFalso(acao));
  }

  const docOuvintes = new Map<string, Set<EventListener>>();
  const doc = {
    addEventListener(tipo: string, fn: EventListener) {
      if (!docOuvintes.has(tipo)) docOuvintes.set(tipo, new Set());
      docOuvintes.get(tipo)!.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      docOuvintes.get(tipo)?.delete(fn);
    },
  };

  const raiz = {
    innerHTML: "",
    contains() {
      return true;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, new Set());
      ouvintes.get(tipo)!.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      ouvintes.get(tipo)?.delete(fn);
    },
    querySelector(sel: string) {
      if (sel === '[data-zoom-acao="aproximar"]')
        return botoes.get("aproximar");
      if (sel === '[data-zoom-acao="afastar"]') return botoes.get("afastar");
      if (sel === "[data-zoom-anuncio]") return anuncio;
      return null;
    },
  };

  return {
    raiz: raiz as unknown as HTMLElement,
    doc: doc as unknown as Document,
    anuncio,
    botoes,
    dispararClique(acao: string) {
      const btn = botoes.get(acao)!;
      const ev = { target: btn };
      for (const fn of [...(ouvintes.get("click") ?? [])]) {
        fn(ev as unknown as Event);
      }
    },
    dispararTecla(
      ev: Record<string, unknown>,
      alvo: unknown = { tagName: "BODY" },
    ) {
      const evento = {
        ...ev,
        target: alvo,
        preventDefault: vi.fn(),
      };
      for (const fn of [...(docOuvintes.get("keydown") ?? [])]) {
        fn(evento as unknown as Event);
      }
      return evento;
    },
  };
}

describe("montarControlesZoomMapa", () => {
  it("sincroniza disabled em min/max e anuncia ações", () => {
    const ctx = raizFalsa();
    const aoAcao = vi.fn();
    const ui = montarControlesZoomMapa(ctx.raiz, aoAcao, {
      doc: ctx.doc,
      ligarTeclado: true,
    });

    ui.sincronizar(ZOOM_MAX_MAPA);
    expect(ctx.botoes.get("aproximar")!.disabled).toBe(true);
    expect(ctx.botoes.get("afastar")!.disabled).toBe(false);

    ui.sincronizar(ZOOM_MIN_MAPA);
    expect(ctx.botoes.get("aproximar")!.disabled).toBe(false);
    expect(ctx.botoes.get("afastar")!.disabled).toBe(true);

    ui.anunciar("resetar");
    expect(ctx.anuncio.textContent).toBe("Visão do Brasil restaurada");

    ctx.dispararClique("resetar");
    expect(aoAcao).toHaveBeenCalledWith("resetar");

    ui.destruir();
  });

  it("atalhos de teclado disparam e ignoram campos de texto", () => {
    const ctx = raizFalsa();
    const aoAcao = vi.fn();
    montarControlesZoomMapa(ctx.raiz, aoAcao, {
      doc: ctx.doc,
      mapaAtivo: () => true,
    });

    ctx.dispararTecla({ key: "+" });
    expect(aoAcao).toHaveBeenCalledWith("aproximar");
    aoAcao.mockClear();

    ctx.dispararTecla({ key: "0" });
    expect(aoAcao).toHaveBeenCalledWith("resetar");
    aoAcao.mockClear();

    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      ctx.dispararTecla({ key: "-" }, { tagName: tag });
      expect(aoAcao).not.toHaveBeenCalled();
    }
  });

  it("não aproxima por teclado quando + está disabled", () => {
    const ctx = raizFalsa();
    const aoAcao = vi.fn();
    const ui = montarControlesZoomMapa(ctx.raiz, aoAcao, { doc: ctx.doc });
    ui.sincronizar(ZOOM_MAX_MAPA);
    ctx.dispararTecla({ key: "+" });
    expect(aoAcao).not.toHaveBeenCalled();
  });
});
