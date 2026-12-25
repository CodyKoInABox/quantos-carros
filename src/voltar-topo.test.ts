import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  CLASSE_PROGRESSO_LEITURA,
  CLASSE_VOLTAR_TOPO,
  LIMIAR_VOLTAR_TOPO_PX,
  ROTULO_VOLTAR_TOPO,
  deveMostrarVoltarTopo,
  fracaoProgressoLeitura,
  hashEhMapa,
  ligarVoltarTopo,
  markupProgressoLeitura,
  markupVoltarTopo,
  prefereMovimentoReduzido,
  rolarAoTopo,
} from "./voltar-topo";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("hashEhMapa", () => {
  it("reconhece #/, # e hash vazio como mapa", () => {
    expect(hashEhMapa("#/")).toBe(true);
    expect(hashEhMapa("#")).toBe(true);
    expect(hashEhMapa("")).toBe(true);
    expect(hashEhMapa("#/?tipo=TOTAL")).toBe(true);
  });

  it("não trata páginas longas como mapa", () => {
    expect(hashEhMapa("#/destaques")).toBe(false);
    expect(hashEhMapa("#/exclusivos")).toBe(false);
    expect(hashEhMapa("#/brasil")).toBe(false);
    expect(hashEhMapa("#/estado/sp")).toBe(false);
    expect(hashEhMapa("#/regiao/sudeste")).toBe(false);
    expect(hashEhMapa("#/ranking")).toBe(false);
    expect(hashEhMapa("#/ranking/municipios")).toBe(false);
    expect(hashEhMapa("#/municipio/3550308")).toBe(false);
    expect(hashEhMapa("#/marca/vw")).toBe(false);
    expect(hashEhMapa("#/modelo/vw/gol")).toBe(false);
    expect(hashEhMapa("#/comparar")).toBe(false);
    expect(hashEhMapa("#/sobre")).toBe(false);
  });
});

describe("deveMostrarVoltarTopo", () => {
  it("usa limiar de 420px", () => {
    expect(LIMIAR_VOLTAR_TOPO_PX).toBe(420);
  });

  it("respeita o limiar de rolagem em páginas longas", () => {
    expect(deveMostrarVoltarTopo(0, "#/brasil")).toBe(false);
    expect(deveMostrarVoltarTopo(LIMIAR_VOLTAR_TOPO_PX, "#/brasil")).toBe(
      false,
    );
    expect(deveMostrarVoltarTopo(LIMIAR_VOLTAR_TOPO_PX + 1, "#/brasil")).toBe(
      true,
    );
    expect(deveMostrarVoltarTopo(800, "#/destaques", 420)).toBe(true);
    expect(deveMostrarVoltarTopo(420, "#/destaques", 420)).toBe(false);
  });

  it("nunca mostra no mapa (#/ / vazio), mesmo com rolagem alta", () => {
    expect(deveMostrarVoltarTopo(9999, "#/")).toBe(false);
    expect(deveMostrarVoltarTopo(9999, "")).toBe(false);
    expect(deveMostrarVoltarTopo(9999, "#")).toBe(false);
    expect(deveMostrarVoltarTopo(9999, "#/?foco=sp")).toBe(false);
  });
});

describe("fracaoProgressoLeitura", () => {
  it("devolve 0 sem documento rolável", () => {
    expect(fracaoProgressoLeitura(0, 800, 800)).toBe(0);
    expect(fracaoProgressoLeitura(100, 500, 600)).toBe(0);
  });

  it("calcula a fração e satura em [0, 1]", () => {
    expect(fracaoProgressoLeitura(0, 2000, 1000)).toBe(0);
    expect(fracaoProgressoLeitura(500, 2000, 1000)).toBe(0.5);
    expect(fracaoProgressoLeitura(1000, 2000, 1000)).toBe(1);
    expect(fracaoProgressoLeitura(1500, 2000, 1000)).toBe(1);
    expect(fracaoProgressoLeitura(-10, 2000, 1000)).toBe(0);
  });
});

describe("prefereMovimentoReduzido / rolarAoTopo", () => {
  it("reexporta o helper de movimento", () => {
    expect(typeof prefereMovimentoReduzido).toBe("function");
    expect(prefereMovimentoReduzido()).toBe(false);
  });

  it("chama scrollTo com smooth por padrão", () => {
    const scrollTo = vi.fn();
    rolarAoTopo(scrollTo, false);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("chama scrollTo com auto quando prefers-reduced-motion", () => {
    const scrollTo = vi.fn();
    rolarAoTopo(scrollTo, true);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
  });
});

describe("markupVoltarTopo / markupProgressoLeitura", () => {
  it("monta botão acessível com classe e rótulos", () => {
    const html = markupVoltarTopo();
    expect(html).toContain('type="button"');
    expect(html).toContain(`class="${CLASSE_VOLTAR_TOPO}"`);
    expect(html).toContain("hidden");
    expect(html).toContain(`aria-label="${ROTULO_VOLTAR_TOPO}"`);
    expect(html).toContain(`title="${ROTULO_VOLTAR_TOPO}"`);
    expect(html).toContain("Topo");
    expect(html).toContain("voltar-topo-icone");
  });

  it("monta barra decorativa fora do fluxo de AT", () => {
    const html = markupProgressoLeitura();
    expect(html).toContain(`class="${CLASSE_PROGRESSO_LEITURA}"`);
    expect(html).toContain("hidden");
    expect(html).toContain('role="presentation"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("progresso-leitura-barra");
  });
});

/** Ambiente mínimo sem jsdom para exercitar ligarVoltarTopo. */
function ambienteFalso(opcoes: {
  hash?: string;
  scrollY?: number;
  reduzir?: boolean;
  scrollHeight?: number;
  innerHeight?: number;
}) {
  const ouvintes = new Map<string, Set<EventListener>>();
  const botaoOuvintes = new Set<EventListener>();
  const fill = { style: { transform: "scaleX(0)" } };
  const progresso = {
    hidden: true,
    style: { transform: "" },
    querySelector(sel: string) {
      return sel === ".progresso-leitura-barra" ? fill : null;
    },
  };
  const botao = {
    hidden: true,
    classList: { contains: (t: string) => t === CLASSE_VOLTAR_TOPO },
    addEventListener(_tipo: string, fn: EventListener) {
      botaoOuvintes.add(fn);
    },
    removeEventListener(_tipo: string, fn: EventListener) {
      botaoOuvintes.delete(fn);
    },
  };
  const estado = {
    hash: opcoes.hash ?? "#/brasil",
    scrollY: opcoes.scrollY ?? 0,
    reduzir: opcoes.reduzir ?? false,
    scrollHeight: opcoes.scrollHeight ?? 3000,
    innerHeight: opcoes.innerHeight ?? 800,
  };
  const scrollTo = vi.fn();
  const cancelAnimationFrame = vi.fn();
  let proximoRaf = 1;
  const requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
    const id = proximoRaf++;
    cb(0);
    return id;
  });
  const janela = {
    get scrollY() {
      return estado.scrollY;
    },
    get innerHeight() {
      return estado.innerHeight;
    },
    location: {
      get hash() {
        return estado.hash;
      },
    },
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
    requestAnimationFrame,
    cancelAnimationFrame,
    scrollTo,
    matchMedia(query: string) {
      return {
        matches: query.includes("prefers-reduced-motion") && estado.reduzir,
      };
    },
  };
  const doc = {
    body: { appendChild: vi.fn() },
    documentElement: {
      get scrollHeight() {
        return estado.scrollHeight;
      },
    },
    querySelector(sel: string) {
      if (sel === `button.${CLASSE_VOLTAR_TOPO}`) return botao;
      if (sel === `.${CLASSE_PROGRESSO_LEITURA}`) return progresso;
      return null;
    },
    createElement: vi.fn(),
  };
  return {
    doc,
    janela,
    botao,
    progresso,
    fill,
    scrollTo,
    cancelAnimationFrame,
    requestAnimationFrame,
    estado,
    ouvintes,
    botaoOuvintes,
    disparar(tipo: string) {
      for (const fn of [...(ouvintes.get(tipo) ?? [])]) {
        fn(new Event(tipo));
      }
    },
    clicar() {
      for (const fn of [...botaoOuvintes]) fn(new Event("click"));
    },
  };
}

describe("ligarVoltarTopo", () => {
  it("mostra após o limiar e esconde no mapa / no topo", () => {
    const amb = ambienteFalso({ hash: "#/brasil", scrollY: 0 });
    const limpar = ligarVoltarTopo(
      amb.doc as never,
      amb.janela as never,
      LIMIAR_VOLTAR_TOPO_PX,
    );
    expect(amb.botao.hidden).toBe(true);
    expect(amb.progresso.hidden).toBe(false);

    amb.estado.scrollY = LIMIAR_VOLTAR_TOPO_PX + 50;
    amb.disparar("scroll");
    expect(amb.botao.hidden).toBe(false);
    expect(amb.fill.style.transform).toMatch(/^scaleX\(/);

    amb.estado.scrollY = 0;
    amb.disparar("scroll");
    expect(amb.botao.hidden).toBe(true);

    amb.estado.scrollY = 900;
    amb.estado.hash = "#/";
    amb.disparar("hashchange");
    expect(amb.botao.hidden).toBe(true);
    expect(amb.progresso.hidden).toBe(true);

    limpar();
    expect(amb.botao.hidden).toBe(true);
    expect(amb.progresso.hidden).toBe(true);
  });

  it("no clique usa smooth ou auto conforme prefers-reduced-motion", () => {
    const amb = ambienteFalso({
      hash: "#/sobre",
      scrollY: 500,
      reduzir: false,
    });
    vi.stubGlobal("window", {
      matchMedia: (query: string) => ({
        matches: query.includes("prefers-reduced-motion") && amb.estado.reduzir,
      }),
    });
    try {
      ligarVoltarTopo(amb.doc as never, amb.janela as never);
      amb.clicar();
      expect(amb.scrollTo).toHaveBeenCalledWith({
        top: 0,
        behavior: "smooth",
      });

      amb.scrollTo.mockClear();
      amb.estado.reduzir = true;
      amb.clicar();
      expect(amb.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("registra o listener de scroll com { passive: true } e usa rAF", () => {
    const add = vi.fn();
    const botao = {
      hidden: true,
      classList: { contains: () => true },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const fill = { style: { transform: "scaleX(0)" } };
    const progresso = {
      hidden: true,
      style: { transform: "" },
      querySelector: () => fill,
    };
    const requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    const janela = {
      scrollY: 0,
      innerHeight: 800,
      location: { hash: "#/brasil" },
      addEventListener: add,
      removeEventListener: vi.fn(),
      requestAnimationFrame,
      cancelAnimationFrame: vi.fn(),
      scrollTo: vi.fn(),
      matchMedia: () => ({ matches: false }),
    };
    const doc = {
      body: { appendChild: vi.fn() },
      documentElement: { scrollHeight: 3000 },
      querySelector: (sel: string) => {
        if (sel.startsWith("button")) return botao;
        if (sel.includes(CLASSE_PROGRESSO_LEITURA)) return progresso;
        return null;
      },
      createElement: vi.fn(),
    };
    ligarVoltarTopo(doc as never, janela as never);
    expect(add).toHaveBeenCalledWith("scroll", expect.any(Function), {
      passive: true,
    });

    const aoScroll = add.mock.calls.find((c) => c[0] === "scroll")?.[1] as
      EventListener | undefined;
    expect(aoScroll).toBeTypeOf("function");
    aoScroll?.(new Event("scroll"));
    expect(requestAnimationFrame).toHaveBeenCalled();
  });

  it("remove listeners e cancela rAF no cleanup", () => {
    const amb = ambienteFalso({ hash: "#/brasil", scrollY: 500 });
    // Impede flush imediato para deixar um rAF "pendente".
    let pending: FrameRequestCallback | undefined;
    amb.janela.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      pending = cb;
      return 99;
    }) as never;

    const limpar = ligarVoltarTopo(amb.doc as never, amb.janela as never);
    amb.disparar("scroll");
    expect(pending).toBeTypeOf("function");

    limpar();
    expect(amb.cancelAnimationFrame).toHaveBeenCalledWith(99);
    expect(amb.ouvintes.get("scroll")?.size ?? 0).toBe(0);
    expect(amb.ouvintes.get("hashchange")?.size ?? 0).toBe(0);
    expect(amb.botaoOuvintes.size).toBe(0);
    expect(amb.botao.hidden).toBe(true);
    expect(amb.progresso.hidden).toBe(true);
  });

  it("oculta botão e progresso na rota do mapa", () => {
    const amb = ambienteFalso({ hash: "#/", scrollY: 999 });
    ligarVoltarTopo(amb.doc as never, amb.janela as never);
    expect(amb.botao.hidden).toBe(true);
    expect(amb.progresso.hidden).toBe(true);
    expect(amb.fill.style.transform).toBe("scaleX(0)");
  });
});

describe("voltar-topo / progresso no stylesheet", () => {
  it("importa o CSS UX dedicado (sem style.css / main.ts)", () => {
    const modulo = readFileSync(join(raiz, "src/voltar-topo.ts"), "utf8");
    const style = readFileSync(join(raiz, "src/style.css"), "utf8");
    const main = readFileSync(join(raiz, "src/main.ts"), "utf8");
    expect(modulo).toContain('import "./nav-mobile-ux-moderno.css"');
    expect(style).not.toContain("nav-mobile-ux-moderno");
    expect(main).not.toContain("nav-mobile-ux-moderno");
  });

  it("oculta .voltar-topo e .progresso-leitura em @media print", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const blocoPrint = css.split("@media print")[1] ?? "";
    expect(blocoPrint).toContain(".voltar-topo");
    expect(blocoPrint).toContain(".progresso-leitura");
    const ux = readFileSync(
      join(raiz, "src/nav-mobile-ux-moderno.css"),
      "utf8",
    );
    expect(ux).toMatch(
      /@media print[\s\S]*\.voltar-topo[\s\S]*display:\s*none\s*!important/,
    );
  });

  it("usa variáveis de tema, safe-area, alvo 44px e z-index abaixo de modais", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    expect(css).toMatch(/\.voltar-topo\s*\{[^}]*position:\s*fixed/s);
    expect(css).toMatch(/\.voltar-topo\s*\{[^}]*z-index:\s*40/s);
    expect(css).toMatch(/\.voltar-topo\s*\{[^}]*min-width:\s*44px/s);
    expect(css).toMatch(/\.voltar-topo\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain("var(--cor-painel)");
    expect(css).toContain("var(--cor-texto)");
    expect(css).toContain("var(--cor-borda)");
    expect(css).toMatch(
      /var\(--altura-nav-mobile\)\s*\+\s*env\(safe-area-inset-bottom,\s*0px\)\s*\+\s*12px/,
    );
    expect(css).toMatch(/\.progresso-leitura\s*\{[^}]*position:\s*fixed/s);
    expect(css).toMatch(/\.progresso-leitura\s*\{[^}]*z-index:\s*35/s);
    expect(css).toContain("progresso-leitura-barra");

    const ux = readFileSync(
      join(raiz, "src/nav-mobile-ux-moderno.css"),
      "utf8",
    );
    expect(ux).toMatch(/\.voltar-topo[\s\S]*min-height:\s*44px/);
    expect(ux).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*altura-nav-mobile/,
    );
    expect(ux).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo[\s\S]*width:\s*40px/,
    );
    expect(ux).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.voltar-topo-texto[\s\S]*display:\s*none/,
    );
    expect(ux).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.voltar-topo/,
    );
  });
});
