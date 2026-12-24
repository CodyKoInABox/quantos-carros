/**
 * Polimento moderno do menu Explorar / badge / nav-topo:
 * CSS isolado + contratos a11y e divulgação progressiva.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  PAGINAS_NAV_EXPLORAR,
  ROTULO_NAV_EXPLORAR,
  ligarNavExplorar,
  paginaNoMenuExplorar,
} from "./nav-explorar";
import { atualizarNavTopo, paginaNavAtiva } from "./nav-topo";
import type { PaginaNav } from "./nav-topo";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

const css = () => ler("nav-explorar-moderno.css");
const html = () =>
  readFileSync(new URL("../index.html", import.meta.url), "utf8");

describe("nav-explorar-moderno.css — isolamento", () => {
  it("é importado pelos módulos tocados e não por style.css/main.ts", () => {
    expect(ler("nav-explorar.ts")).toContain(
      'import "./nav-explorar-moderno.css"',
    );
    expect(ler("nav-favoritos-badge.ts")).toContain(
      'import "./nav-explorar-moderno.css"',
    );
    expect(ler("nav-topo.ts")).toContain('import "./nav-explorar-moderno.css"');
    expect(ler("style.css")).not.toContain("nav-explorar-moderno");
    expect(ler("main.ts")).not.toContain("nav-explorar-moderno");
    expect(css()).not.toMatch(/@import\s+["'].*style\.css/);
  });
});

describe("nav-explorar-moderno.css — cobertura visual / a11y", () => {
  it("define grupos, ativo, focus-visible, badge, escuro, 360px, print e motion", () => {
    const texto = css();
    expect(texto).toContain(".nav-explorar-grupo");
    expect(texto).toContain(".nav-explorar-grupo-rotulo");
    expect(texto).toContain(".nav-explorar-item-titulo");
    expect(texto).toContain(".nav-explorar-item-desc");
    expect(texto).toContain(".nav-explorar[data-explorar-ativo]");
    expect(texto).toMatch(/\.nav-topo a\[aria-current="page"\]\s*\{/);
    expect(texto).toMatch(
      /\.nav-explorar \.nav-explorar-menu a\[aria-current="page"\]/,
    );
    expect(texto).toMatch(
      /\.nav-explorar \.nav-explorar-menu a\[aria-current="page"\]:hover/,
    );
    expect(texto).toMatch(/inset 3px 0 0 var\(--ne-acento\)/);
    expect(texto).toMatch(/:focus-visible/);
    expect(texto).toMatch(/outline:\s*2px solid/);
    expect(texto).toMatch(/font-variant-numeric:\s*tabular-nums/);
    expect(texto).toMatch(/\.nav-favoritos-badge\[hidden\]/);
    expect(texto).toMatch(/data-tema="escuro"/);
    expect(texto).toMatch(/--ne-sombra:/);
    expect(texto).toMatch(/0 0 0 1px/);
    expect(texto).toMatch(/--ne-borda-div:/);
    expect(texto).toMatch(/--ne-menu-min:\s*16\.25rem/);
    expect(texto).toMatch(/--ne-menu-max:\s*17\.5rem/);
    expect(texto).toMatch(
      /\.nav-explorar-menu a\s*\{[\s\S]*?flex-direction:\s*column/,
    );
    expect(texto).toMatch(
      /\.nav-explorar-item-desc\s*\{[\s\S]*?color:\s*var\(--ne-texto-suave\)/,
    );
    expect(texto).toMatch(/@media \(max-width:\s*360px\)/);
    expect(texto).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*\.nav-favoritos-badge/,
    );
    expect(texto).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*\.nav-explorar-item-desc/,
    );
    expect(texto).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*1440px\)/,
    );
    expect(texto).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*1440px\)[\s\S]*?env\(safe-area-inset-right/s,
    );
    expect(texto).toMatch(
      /@media \(min-width:\s*601px\) and \(max-width:\s*1440px\)[\s\S]*?inset-inline-end:\s*0/s,
    );
    expect(texto).toMatch(
      /@media print[\s\S]*\.nav-topo[\s\S]*display:\s*none\s*!important/,
    );
    expect(texto).toMatch(
      /@media print[\s\S]*\.nav-explorar-menu[\s\S]*display:\s*none\s*!important/,
    );
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toContain("var(--ne-texto)");
    expect(texto).toContain("var(--ne-texto-suave)");
  });
});

describe("markup Explorar — divulgação progressiva", () => {
  it("expõe botão acessível, grupos Descobrir/Mais e badge de favoritos", () => {
    const pagina = html();
    expect(pagina).toContain('id="nav-explorar-botao"');
    expect(pagina).toContain('aria-controls="nav-explorar-menu"');
    expect(pagina).toContain('aria-haspopup="menu"');
    expect(pagina).toContain('aria-expanded="false"');
    expect(pagina).toContain('id="nav-explorar-menu"');
    expect(pagina).toContain('role="menu"');
    expect(pagina).toContain('class="nav-explorar-grupo"');
    expect(pagina).toContain('role="group"');
    expect(pagina).toContain("nav-explorar-grupo-descobrir");
    expect(pagina).toContain("nav-explorar-grupo-mais");
    expect(pagina).toContain("Descobrir");
    expect(pagina).toContain("Mais");
    expect(pagina).toContain('class="nav-favoritos-badge"');
    expect(pagina).toContain("data-favoritos-badge");
    expect(ROTULO_NAV_EXPLORAR).toBe("Explorar");
  });

  it("mostra título + descrição escaneável em cada item do menu", () => {
    const pagina = html();
    const menu = pagina.match(
      /id="nav-explorar-menu"[\s\S]*?<\/div>\s*<\/div>\s*<\/nav>/,
    )?.[0];
    expect(menu).toBeTruthy();
    expect(menu!).toContain('class="nav-explorar-item-titulo"');
    expect(menu!).toContain('class="nav-explorar-item-desc"');
    expect(menu!).toContain(">Exclusivos</span>");
    expect(menu!).toContain("Carros e motos raros no Brasil");
    expect(menu!).toContain(">Comparar</span>");
    expect(menu!).toContain("Cidades, estados ou modelos lado a lado");
    expect(menu!).toContain("data-favoritos-badge");
    expect(menu!).toContain("Suas cidades e modelos salvos");
    expect(menu!).toContain(">Sobre</span>");
    expect(menu!).toContain("Fontes SENATRAN/IBGE e metodologia");
  });

  it("esclarece as abas principais com title nativo", () => {
    const pagina = html();
    expect(pagina).toMatch(
      /data-nav="mapa"[\s\S]*?title="Mapa interativo da frota por município"/,
    );
    expect(pagina).toContain(
      'title="Filtrar frota por tipo, cor, combustível, ano e lugar"',
    );
    expect(pagina).toMatch(
      /data-nav="pesquisa"[\s\S]*?title="Filtrar frota por tipo, cor, combustível, ano e lugar"/,
    );
    expect(pagina).toMatch(
      /data-nav="ranking"[\s\S]*?title="Maiores e menores frotas por município e estado"/,
    );
    expect(pagina).toMatch(
      /data-nav="brasil"[\s\S]*?title="Visão nacional da frota e indicadores oficiais"/,
    );
  });
});

describe("paginaNoMenuExplorar", () => {
  it("reconhece só as rotas secundárias do menu", () => {
    expect(PAGINAS_NAV_EXPLORAR).toEqual([
      "exclusivos",
      "comparar",
      "favoritos",
      "sobre",
    ]);
    for (const p of PAGINAS_NAV_EXPLORAR) {
      expect(paginaNoMenuExplorar(p)).toBe(true);
    }
    expect(paginaNoMenuExplorar("mapa")).toBe(false);
    expect(paginaNoMenuExplorar("pesquisa")).toBe(false);
    expect(paginaNoMenuExplorar(null)).toBe(false);
    expect(paginaNoMenuExplorar(undefined)).toBe(false);
  });
});

describe("atualizarNavTopo + data-explorar-ativo", () => {
  function navFalso(chaves: string[]) {
    const attrsExplorar = new Map<string, string>();
    const links = chaves.map((chave) => {
      const attrs = new Map<string, string>();
      return {
        dataset: { nav: chave },
        attrs,
        setAttribute: (n: string, v: string) => void attrs.set(n, v),
        removeAttribute: (n: string) => void attrs.delete(n),
        getAttribute: (n: string) => attrs.get(n) ?? null,
        hasAttribute: (n: string) => attrs.has(n),
      };
    });
    const explorar = {
      setAttribute: (n: string, v: string) => void attrsExplorar.set(n, v),
      removeAttribute: (n: string) => void attrsExplorar.delete(n),
      getAttribute: (n: string) => attrsExplorar.get(n) ?? null,
      hasAttribute: (n: string) => attrsExplorar.has(n),
    };
    return {
      links,
      explorar,
      querySelectorAll: () => links,
      querySelector: (sel: string) =>
        sel === ".nav-explorar" ? explorar : null,
    };
  }

  const ABAS: PaginaNav[] = [
    "mapa",
    "pesquisa",
    "ranking",
    "brasil",
    "exclusivos",
    "comparar",
    "favoritos",
    "sobre",
  ];

  it.each([
    ["Home (Mapa)", "mapa" as const, "mapa" as const, false],
    ["Pesquisa", "pesquisa" as const, "pesquisa" as const, false],
    ["Rankings", "ranking" as const, "ranking" as const, false],
    ["Brasil", "brasil" as const, "brasil" as const, false],
    ["Exclusivos", "exclusivos" as const, "exclusivos" as const, true],
    ["Comparar", "comparar" as const, "comparar" as const, true],
    ["Favoritos", "favoritos" as const, "favoritos" as const, true],
    ["Sobre", "sobre" as const, "sobre" as const, true],
  ] as const)(
    "marca $0 ($1) com aria-current; Explorar ativo=$3",
    (_rotulo, pagina, esperada, explorarAtivo) => {
      expect(paginaNavAtiva(pagina)).toBe(esperada);
      const nav = navFalso(ABAS);
      atualizarNavTopo(nav, paginaNavAtiva(pagina));
      for (const link of nav.links) {
        if (link.dataset.nav === esperada) {
          expect(link.getAttribute("aria-current")).toBe("page");
        } else {
          expect(link.getAttribute("aria-current")).toBeNull();
        }
      }
      if (explorarAtivo) {
        expect(nav.explorar.getAttribute("data-explorar-ativo")).toBe("true");
      } else {
        expect(nav.explorar.hasAttribute("data-explorar-ativo")).toBe(false);
      }
    },
  );
});

describe("ligarNavExplorar — Tab fecha o menu", () => {
  it("fecha ao Tab no painel (sai do widget composto)", () => {
    const attrsBotao = new Map<string, string>();
    const botao = {
      setAttribute(nome: string, valor: string) {
        attrsBotao.set(nome, valor);
      },
      getAttribute(nome: string) {
        return attrsBotao.get(nome) ?? null;
      },
      addEventListener: vi.fn(),
      focus: vi.fn(),
    };
    let hidden: boolean | string = true;
    const menu = {
      get hidden() {
        return hidden;
      },
      set hidden(v: boolean | string) {
        hidden = v;
      },
      setAttribute: vi.fn(),
      querySelectorAll: () => [
        { addEventListener: vi.fn(), focus: vi.fn() } as unknown as HTMLElement,
      ],
      addEventListener: vi.fn(),
    };
    const ctrl = ligarNavExplorar({
      botao: botao as never,
      menu: menu as never,
      doc: { addEventListener: vi.fn(), activeElement: null },
    });
    ctrl.abrir();
    expect(ctrl.aberto()).toBe(true);
    const keydown = (
      menu.addEventListener as ReturnType<typeof vi.fn>
    ).mock.calls.find((c) => c[0] === "keydown")?.[1] as
      ((ev: KeyboardEvent) => void) | undefined;
    expect(keydown).toBeTypeOf("function");
    keydown!({ key: "Tab" } as KeyboardEvent);
    expect(ctrl.aberto()).toBe(false);
  });
});
