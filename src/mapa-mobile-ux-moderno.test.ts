/**
 * Camada UX do mapa mobile (Home `#/`) + Minha cidade:
 * isolamento do CSS, a11y observável e regras 360px / escuro / print.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ATTR_FILTROS_ATIVOS,
  ID_FILTROS_MAPA_PAINEL,
  ligarFiltrosMapaMobile,
  ROTULO_FILTROS_MAPA,
} from "./filtros-mapa-mobile";
import { htmlCartaoMapaMobile } from "./cartao-mapa-mobile";
import { htmlControleMinhaCidade } from "./minha-cidade";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (nome: string) => readFileSync(join(dir, nome), "utf8");

const css = ler("mapa-mobile-ux-moderno.css");
const filtros = ler("filtros-mapa-mobile.ts");
const cartao = ler("cartao-mapa-mobile.ts");
const minhaCidade = ler("minha-cidade.ts");
const localizar = ler("localizar-municipio.ts");
const main = ler("main.ts");
const style = ler("style.css");

describe("mapa-mobile-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não por style.css / main.ts", () => {
    expect(filtros).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(cartao).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(minhaCidade).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(localizar).toContain('import "./mapa-mobile-ux-moderno.css"');
    expect(main).not.toContain("mapa-mobile-ux-moderno");
    expect(style).not.toContain("mapa-mobile-ux-moderno");
    expect(filtros).not.toContain('import "./style.css"');
    expect(cartao).not.toContain('import "./style.css"');
    expect(minhaCidade).not.toContain('import "./style.css"');
    expect(localizar).not.toContain('import "./style.css"');
  });

  it("entra depois do CSS base nos módulos que já têm camada moderno", () => {
    expect(
      filtros.indexOf('import "./mapa-mobile-ux-moderno.css"'),
    ).toBeGreaterThan(filtros.indexOf('import "./mapa-mobile-moderno.css"'));
    expect(
      cartao.indexOf('import "./mapa-mobile-ux-moderno.css"'),
    ).toBeGreaterThan(cartao.indexOf('import "./mapa-mobile-moderno.css"'));
    expect(
      minhaCidade.indexOf('import "./mapa-mobile-ux-moderno.css"'),
    ).toBeGreaterThan(
      minhaCidade.indexOf('import "./minha-cidade-ux-moderno.css"'),
    );
  });

  it("cobre divulgação progressiva, sheet, cartão, Minha cidade, 360px, escuro, motion e print", () => {
    expect(css).toContain("--mmux-anel");
    expect(css).toContain("--mmux-anel-halo");
    expect(css).toContain("--mmux-borda-forte");
    expect(css).toContain("--mmux-fundo-campo");
    expect(css).toMatch(/@media \(max-width:\s*600px\)/);
    expect(css).toContain(".filtros-mapa-abrir");
    expect(css).toContain("data-filtros-ativos");
    expect(css).toContain(".filtros-mapa-badge");
    expect(css).toMatch(
      /\.filtros-mapa-resumo\s*\{[\s\S]*?display:\s*none\s*!important/s,
    );
    expect(css).toContain("dialog.filtros-mapa-painel:modal");
    expect(css).toContain("overscroll-behavior: contain");
    expect(css).toContain("overflow-x: clip");

    expect(css).toContain(".info.info--sheet");
    expect(css).toContain(".info-principal-valor");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/min-width:\s*44px/);
    expect(css).toContain(":focus-visible");

    expect(css).toContain(".mc-gatilho");
    expect(css).toContain(".mc-painel");
    expect(css).toContain(".mc-painel-fechar");
    expect(css).toContain("#mc-painel-host");
    expect(css).toContain('aria-expanded="true"');

    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*\.filtros-mapa-abrir/);
    expect(css).toMatch(/@media print[\s\S]*\.info\.info--sheet/);
    expect(css).toMatch(/@media print[\s\S]*\.mc-painel/);
    expect(css).toMatch(/@media print[\s\S]*\.mc-busca/);
    expect(css).toMatch(/@media print[\s\S]*#mc-painel-host/);
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain("--altura-nav-mobile");
  });

  it("barra de busca de município: superfície, placeholder AA, focus-visible e 360px", () => {
    expect(css).toMatch(
      /\.mc-busca\s*\{[\s\S]*?min-height:\s*44px[\s\S]*?border:\s*1px solid\s+var\(--mmux-borda-forte\)/s,
    );
    expect(css).toMatch(
      /\.mc-busca\s*\{[\s\S]*?background:\s*var\(--mmux-fundo-campo\)/s,
    );
    expect(css).toMatch(/\.mc-busca::placeholder\s*\{[\s\S]*?opacity:\s*1/s);
    expect(css).toMatch(
      /\.mc-busca:focus(?:-visible)?[\s\S]*?outline:\s*2px solid\s+var\(--mmux-anel\)/s,
    );
    expect(css).toMatch(
      /\.mc-busca:focus(?:-visible)?[\s\S]*?box-shadow:\s*0 0 0 3px/s,
    );
    expect(css).toContain(".mc-busca-label");
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?\.mc-busca\s*\{[\s\S]*?--mmux-fundo-campo/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.mc-busca\s*\{[\s\S]*?min-height:\s*44px/s,
    );
    // Sem novos painéis empilhados nem mexer no full-bleed do SVG.
    expect(css).not.toMatch(/#mapa\s*\{/);
    expect(css).not.toMatch(/position:\s*fixed[\s\S]*?\.mc-busca/s);
  });
});

describe("filtros mobile: aria-expanded e Escape observáveis", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("abre/fecha com aria-expanded e Escape devolve o foco", () => {
    const attrs = new Map<string, string>();
    const botaoAbrir = {
      hidden: false,
      textContent: ROTULO_FILTROS_MAPA,
      setAttribute(nome: string, valor: string) {
        attrs.set(nome, valor);
      },
      getAttribute(nome: string) {
        return attrs.get(nome) ?? null;
      },
      addEventListener: vi.fn(),
      focus: vi.fn(),
      querySelector: () => null,
    };
    let aberto = false;
    const listeners = new Map<string, EventListener[]>();
    const dialog = {
      get open() {
        return aberto;
      },
      showModal() {
        aberto = true;
      },
      close() {
        aberto = false;
        for (const fn of listeners.get("close") ?? []) {
          fn(new Event("close"));
        }
      },
      getBoundingClientRect() {
        return {
          left: 0,
          right: 100,
          top: 50,
          bottom: 200,
          width: 100,
          height: 150,
          x: 0,
          y: 50,
          toJSON() {
            return {};
          },
        } as DOMRect;
      },
      addEventListener(tipo: string, fn: EventListener) {
        const lista = listeners.get(tipo) ?? [];
        lista.push(fn);
        listeners.set(tipo, lista);
      },
      removeEventListener: vi.fn(),
      querySelector: () => null,
    };

    const ctrl = ligarFiltrosMapaMobile({
      dialog: dialog as never,
      botaoAbrir: botaoAbrir as never,
      ehMobile: () => true,
    });

    expect(attrs.get("aria-controls")).toBe(ID_FILTROS_MAPA_PAINEL);
    expect(attrs.get("aria-expanded")).toBe("false");
    expect(attrs.get(ATTR_FILTROS_ATIVOS)).toBe("false");

    ctrl.abrir();
    expect(ctrl.aberta()).toBe(true);
    expect(attrs.get("aria-expanded")).toBe("true");

    for (const fn of listeners.get("keydown") ?? []) {
      fn({ key: "Escape", preventDefault() {} } as unknown as KeyboardEvent);
    }
    expect(ctrl.aberta()).toBe(false);
    expect(attrs.get("aria-expanded")).toBe("false");
    expect(botaoAbrir.focus).toHaveBeenCalled();
  });
});

describe("cartão mobile: markup observável para o CSS UX", () => {
  it("expõe classes de valor numérico, fechar e divulgação progressiva", () => {
    const html = htmlCartaoMapaMobile({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      regiao: "Sudeste",
      principal: { rotulo: "Frota total", valor: "8.765.432" },
      complementares: [{ rotulo: "Por 1.000 hab.", valor: "712,3" }],
    });
    expect(html).toContain('class="info-principal-valor"');
    expect(html).toContain("8.765.432");
    expect(html).toContain('class="info-metrica-valor"');
    expect(html).toContain('class="info-fechar"');
    expect(html).toContain('class="info-mais"');
    expect(html).toContain("Mais opções");
    expect(html).toContain("Abrir ficha");
    expect(html).toContain("Comparar");
  });
});

describe("Minha cidade: aria-expanded no gatilho do painel", () => {
  it("markup do gatilho expõe aria-expanded e aria-controls", () => {
    const html = htmlControleMinhaCidade({
      idPainel: "mc-p",
      idBusca: "mc-b",
      idLista: "mc-l",
      cidade: null,
    });
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="mc-p"');
    expect(html).toContain('aria-haspopup="dialog"');
  });

  it("montarControleMinhaCidade sincroniza aria ao abrir, fechar e Escape", () => {
    expect(minhaCidade).toContain("sincronizarAriaGatilho");
    expect(minhaCidade).toMatch(
      /sincronizarAriaGatilho\s*=\s*\(aberto:\s*boolean\)[\s\S]*?aria-expanded/,
    );
    // abrir → true; fechar / Escape → false (ordem estável no fonte).
    expect(minhaCidade).toMatch(
      /const abrirPainel[\s\S]*?sincronizarAriaGatilho\(true\)/,
    );
    expect(minhaCidade).toMatch(
      /const fecharPainel[\s\S]*?sincronizarAriaGatilho\(false\)/,
    );
    expect(minhaCidade).toMatch(
      /if \(ev\.key === "Escape"\)[\s\S]*?fecharPainel\(\)/,
    );
    expect(minhaCidade).toMatch(
      /const onToggle[\s\S]*?sincronizarAriaGatilho\(aberto\)/,
    );
  });
});
