/**
 * Polimento moderno do header, Explorar e gatilho/modal Ctrl+K.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { markupBuscaGlobal } from "./busca-global";
import { atualizarNavTopo, paginaNavAtiva } from "./nav-topo";
import type { PaginaNav } from "./nav-topo";
import {
  ID_NAV_EXPLORAR_BOTAO,
  ID_NAV_EXPLORAR_MENU,
  ROTULO_NAV_EXPLORAR,
  ligarNavExplorar,
} from "./nav-explorar";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

const css = ler("header-busca-global-moderno.css");
const html = () =>
  readFileSync(new URL("../index.html", import.meta.url), "utf8");

function navFalso(chaves: string[]) {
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
  return { links, querySelectorAll: () => links };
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

describe("header-busca-global-moderno.css — isolamento", () => {
  it("é importado por nav-topo e nav-explorar; não por style/main/busca-global", () => {
    expect(ler("nav-topo.ts")).toContain(
      'import "./header-busca-global-moderno.css"',
    );
    expect(ler("nav-explorar.ts")).toContain(
      'import "./header-busca-global-moderno.css"',
    );
    // Fica no chrome crítico (nav) — não no chunk lazy da palette.
    expect(ler("busca-global.ts")).not.toContain("header-busca-global-moderno");
    expect(ler("style.css")).not.toContain("header-busca-global-moderno");
    expect(ler("main.ts")).not.toContain("header-busca-global-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("não embute a canary .busca-global-lista no CSS crítico", () => {
    const canary = "." + "busca-global" + "-" + "lista";
    expect(css).not.toContain(canary);
  });
});

describe("header-busca-global-moderno.css — cobertura visual / a11y", () => {
  it("mantém header compacto (~56px) e polimenta nav hover/focus/ativo", () => {
    expect(css).toContain(".cabecalho");
    expect(css).toMatch(/min-height:\s*3\.5rem/);
    expect(css).toContain('.nav-topo a[aria-current="page"]');
    expect(css).toContain(":focus-visible");
    expect(css).toContain(".nav-topo a:hover");
    expect(css).toContain(".nav-topo a:active");
    expect(css).toMatch(/outline:\s*2px solid/);
    expect(css).toMatch(/box-shadow:\s*inset 0 -2px 0 var\(--cor-acento\)/);
  });

  it("polimenta Explorar (borda, sombra, alvos ≥44px) e gatilho Ctrl+K", () => {
    expect(css).toContain(".nav-explorar-menu");
    expect(css).toContain('.nav-explorar-botao[aria-expanded="true"]');
    expect(css).toContain('.nav-explorar-menu a[aria-current="page"]');
    expect(css).toContain(".nav-explorar[data-explorar-ativo]");
    expect(css).toContain(".busca-global-botao");
    expect(css).toContain(".busca-global-botao-atalho");
    expect(css).toContain(".busca-global-botao:focus-visible");
    expect(css).toMatch(/\.nav-explorar-menu a\s*\{[\s\S]*?min-height:\s*44px/);
    expect(css).toMatch(
      /@media \(hover:\s*none\),\s*\(max-width:\s*600px\)[\s\S]*?\.busca-global-botao-atalho/,
    );
  });

  it("polimenta o modal moderno com itens e foco, sem a canary da lista", () => {
    expect(css).toContain(".busca-global.busca-global-moderna");
    expect(css).toContain(".busca-global-campo:focus-within");
    expect(css).toContain(".busca-global-item");
    expect(css).toContain('aria-selected="true"');
    expect(css).toContain(".busca-global-item:focus-visible");
    expect(css).toContain(".busca-global-limpar-recentes:focus-visible");
    expect(css).toMatch(
      /\.busca-global-moderna \.busca-global-item\s*\{[\s\S]*?min-height:\s*44px/,
    );
  });

  it("tem contraste escuro, 360px sem overflow, motion e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("var(--cor-texto)");
    expect(css).toContain("var(--cor-texto-suave)");
    expect(css).toMatch(/@media \(max-width:\s*360px\)/);
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.busca-global-botao[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.nav-explorar[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.busca-global(?:\.busca-global-moderna|-moderna)/,
    );
  });

  it("alinha o header à coluna de 64rem em body.em-pagina (≥68rem) e preserva a Home", () => {
    // Não usar split("@media print"): o comentário do arquivo cita a frase.
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)[\s\S]*?body\.em-pagina header\.cabecalho\s*\{[\s\S]*?padding-inline:\s*max\(\s*clamp\(1rem,\s*3vw,\s*2rem\),\s*calc\(\(100% - 64rem\) \/ 2 \+ clamp\(1rem,\s*3vw,\s*2rem\)\)\s*\)/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)[\s\S]*?body\.em-pagina header\.cabecalho\s*\{[\s\S]*?overflow-x:\s*clip/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)[\s\S]*?body\.em-pagina header\.cabecalho \.busca-global-botao\s*\{[\s\S]*?max-width:\s*18rem/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)[\s\S]*?body\.em-pagina header\.cabecalho \.nav-topo\s*\{[\s\S]*?flex-wrap:\s*nowrap/s,
    );
    // Home do mapa: sem padding/largura de coluna no seletor body:not(.em-pagina).
    expect(css).not.toMatch(
      /body:not\(\.em-pagina\)[^{]*header\.cabecalho[^{]*\{[^}]*padding-inline:\s*max\(/s,
    );
    expect(css).not.toMatch(
      /body:not\(\.em-pagina\)[^{]*\.cabecalho[^{]*\{[^}]*padding-inline:\s*max\(/s,
    );
    // Tablet/mobile não recebem o padding da coluna (só ≥68rem).
    expect(css).not.toMatch(
      /@media \(max-width:\s*(?:600|360)px\)[\s\S]*?body\.em-pagina header\.cabecalho[\s\S]*?padding-inline:\s*max\(/,
    );
  });

  it("contém a pílula em body.em-pagina sem cortar o placeholder no meio da palavra", () => {
    // Pílula: overflow + min-width 0 + max-width com folga para o label curto.
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)[\s\S]*?body\.em-pagina header\.cabecalho \.busca-global-botao\s*\{[\s\S]*?min-width:\s*0[\s\S]*?overflow:\s*hidden/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)[\s\S]*?body\.em-pagina header\.cabecalho \.busca-global-botao\s*\{[\s\S]*?max-width:\s*18rem/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)[\s\S]*?body\.em-pagina header\.cabecalho \.busca-global-botao\s*\{[\s\S]*?flex:\s*0 1 18rem/s,
    );
    // Texto encolhe com reticências só como rede de segurança (não empurra o <kbd>).
    expect(css).toMatch(
      /body\.em-pagina header\.cabecalho \.busca-global-botao-texto\s*\{[\s\S]*?min-width:\s*0[\s\S]*?flex:\s*1 1 auto[\s\S]*?overflow:\s*hidden[\s\S]*?text-overflow:\s*ellipsis[\s\S]*?white-space:\s*nowrap/s,
    );
    // Ícone e atalho não encolhem (ficam dentro da pílula).
    expect(css).toMatch(
      /body\.em-pagina header\.cabecalho \.busca-global-botao-icone,\s*body\.em-pagina header\.cabecalho \.busca-global-botao-atalho\s*\{[\s\S]*?flex:\s*0 0 auto/s,
    );
    // Larguras intermediárias (68–72rem): esconde o atalho para ganhar folga.
    expect(css).toMatch(
      /@media \(min-width:\s*68rem\)\s*and\s*\(max-width:\s*71\.98rem\)[\s\S]*?body\.em-pagina header\.cabecalho \.busca-global-botao-atalho\s*\{[\s\S]*?display:\s*none/s,
    );
    // Home do mapa: sem truncamento/overflow forçado no seletor body:not(.em-pagina).
    expect(css).not.toMatch(
      /body:not\(\.em-pagina\)[^{]*\.busca-global-botao-texto[^{]*\{[^}]*text-overflow:\s*ellipsis/s,
    );
    expect(css).not.toMatch(
      /body:not\(\.em-pagina\)[^{]*\.busca-global-botao[^{]*\{[^}]*overflow:\s*hidden/s,
    );
  });
});

describe("markup / contratos — header, Explorar e Busca Global", () => {
  it("index.html expõe gatilho Ctrl+K, nav-topo e Explorar acessível", () => {
    const pagina = html();
    expect(pagina).toContain('id="busca-global-botao"');
    expect(pagina).toContain('class="busca-global-botao"');
    expect(pagina).toContain('class="busca-global-botao-atalho"');
    expect(pagina).toContain(">Ctrl K</kbd>");
    expect(pagina).toContain('class="nav-topo"');
    expect(pagina).toContain(`id="${ID_NAV_EXPLORAR_BOTAO}"`);
    expect(pagina).toContain(`aria-controls="${ID_NAV_EXPLORAR_MENU}"`);
    expect(pagina).toContain('aria-haspopup="menu"');
    expect(pagina).toContain(`id="${ID_NAV_EXPLORAR_MENU}"`);
    expect(pagina).toContain(ROTULO_NAV_EXPLORAR);
  });

  it("placeholder da pílula é conciso; aria-label/title seguem descritivos", () => {
    const pagina = html();
    // Visível: curto o bastante para caber em 1280–1440px sem cortar no meio.
    expect(pagina).toMatch(
      /class="busca-global-botao-texto"\s*>\s*Cidade, marca ou modelo…\s*</,
    );
    expect(pagina).not.toContain(">Buscar cidade, marca ou modelo…</");
    // Acessível: rótulo completo permanece no botão.
    expect(pagina).toContain('aria-label="Buscar cidade, marca ou modelo"');
    expect(pagina).toContain('title="Buscar cidade, marca ou modelo (Ctrl+K)"');
  });

  it("dialog moderno da busca global permanece com combobox e rodapé", () => {
    const markup = markupBuscaGlobal();
    expect(markup).toContain('class="busca-global busca-global-moderna"');
    expect(markup).toContain('role="combobox"');
    expect(markup).toContain('aria-controls="busca-global-lista"');
    expect(markup).toContain('role="listbox"');
    expect(markup).toContain('class="busca-global-rodape"');
  });

  it('marca só a rota ativa com aria-current="page" no nav-topo', () => {
    expect(paginaNavAtiva("mapa")).toBe("mapa");
    expect(paginaNavAtiva("ranking-municipios")).toBe("ranking");
    const nav = navFalso(ABAS);
    atualizarNavTopo(nav, paginaNavAtiva("pesquisa"));
    for (const link of nav.links) {
      if (link.dataset.nav === "pesquisa") {
        expect(link.getAttribute("aria-current")).toBe("page");
      } else {
        expect(link.getAttribute("aria-current")).toBeNull();
      }
    }
  });

  it("marca .nav-explorar com data-explorar-ativo nas rotas secundárias", () => {
    const attrs = new Map<string, string>();
    const explorar = {
      setAttribute: (n: string, v: string) => void attrs.set(n, v),
      removeAttribute: (n: string) => void attrs.delete(n),
      getAttribute: (n: string) => attrs.get(n) ?? null,
    };
    const nav = {
      ...navFalso(ABAS),
      querySelector: (sel: string) =>
        sel === ".nav-explorar" ? explorar : null,
    };
    atualizarNavTopo(nav, "exclusivos");
    expect(explorar.getAttribute("data-explorar-ativo")).toBe("true");
    atualizarNavTopo(nav, "mapa");
    expect(explorar.getAttribute("data-explorar-ativo")).toBeNull();
  });

  it("ligarNavExplorar sincroniza aria-expanded ao abrir/fechar", () => {
    const attrsBotao = new Map<string, string>();
    const botao = {
      setAttribute: (n: string, v: string) => void attrsBotao.set(n, v),
      getAttribute: (n: string) => attrsBotao.get(n) ?? null,
      addEventListener: () => undefined,
      focus: () => undefined,
      contains: () => false,
    };
    let hidden: boolean | string = true;
    const menu = {
      get hidden() {
        return hidden;
      },
      set hidden(v: boolean | string) {
        hidden = v;
      },
      setAttribute: () => undefined,
      querySelectorAll: () => [],
      contains: () => false,
      addEventListener: () => undefined,
    };
    const ctrl = ligarNavExplorar({
      botao: botao as never,
      menu: menu as never,
    });
    expect(botao.getAttribute("aria-expanded")).toBe("false");
    ctrl.abrir();
    expect(botao.getAttribute("aria-expanded")).toBe("true");
    expect(menu.hidden).toBe(false);
    ctrl.fechar();
    expect(botao.getAttribute("aria-expanded")).toBe("false");
    expect(menu.hidden).toBe(true);
  });
});
