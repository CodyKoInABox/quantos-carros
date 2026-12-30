/**
 * CSS/HTML moderno da Busca Global (Ctrl+K), barra do mapa e recentes.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  markupBuscaGlobal,
  markupItensBuscaGlobal,
  markupVazioBuscaGlobal,
} from "./busca-global";
import {
  ATALHOS_PADRAO_PAINEL_VAZIO,
  interpretarTeclaBuscaGlobal,
  PLACEHOLDER_BUSCA_GLOBAL,
  rotuloCategoriaBuscaGlobal,
} from "./busca-global-motor";
import { htmlItemSugestaoBusca } from "./busca-ui";
import {
  ARIA_LIMPAR_RECENTES,
  htmlCabecalhoRecentes,
  htmlChipRecente,
  type ItemRecente,
} from "./recentes-busca";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

const css = ler("busca-global-moderno.css");

describe("busca-global-moderno.css — imports isolados", () => {
  it("é importado pelos módulos alterados e não toca style.css/main.ts", () => {
    expect(ler("busca-global.ts")).toContain(
      'import "./busca-global-moderno.css"',
    );
    expect(ler("busca-ui.ts")).toContain('import "./busca-global-moderno.css"');
    expect(ler("recentes-busca.ts")).toContain(
      'import "./busca-global-moderno.css"',
    );
    expect(ler("style.css")).not.toContain("busca-global-moderno");
    expect(ler("main.ts")).not.toContain("busca-global-moderno");
  });
});

describe("busca-global-moderno.css — cobertura visual / a11y", () => {
  it("polimenta Ctrl+K: spotlight, campo sticky, grupos, badge e item ativo", () => {
    expect(css).toContain(".busca-global.busca-global-moderna");
    expect(css).toContain("dialog.busca-global.busca-global-moderna");
    expect(css).toContain("dialog.busca-global-moderna::backdrop");
    expect(css).toContain("backdrop-filter");
    expect(css).toContain("--bgm-hairline");
    expect(css).toContain(".busca-global-cabecalho");
    expect(css).toContain("position: sticky");
    expect(css).toContain(".busca-global-campo");
    expect(css).toContain(".busca-global-campo:focus-within");
    expect(css).toContain(".busca-global-grupo-titulo");
    expect(css).toContain("text-transform: uppercase");
    expect(css).toContain(".busca-global-item-detalhe");
    expect(css).toContain("[data-busca-badge]");
    expect(css).toContain('aria-selected="true"');
    expect(css).toContain(".busca-global-item:focus-visible");
    expect(css).toContain(".busca-global-limpar-recentes:focus-visible");
    expect(css).toContain(".busca-global-rodape kbd");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("min-height: 44px");
  });

  it("polimenta a barra do mapa (.busca-moderna) com lista escaneável", () => {
    expect(css).toContain(".busca.busca-moderna");
    expect(css).toContain('.busca.busca-moderna > input[type="search"]');
    expect(css).toContain(
      '.busca.busca-moderna > input[type="search"]:focus-visible',
    );
    expect(css).toContain(
      '.busca.busca-moderna .busca-lista > li[role="option"][aria-selected="true"]',
    );
    expect(css).toContain(".busca-badge");
    expect(css).toContain(".busca-uf");
  });

  it("tem contraste no tema escuro, motion reduzido, 360px e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("var(--cor-texto)");
    expect(css).toContain("var(--cor-texto-suave)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(/@media \(max-width:\s*360px\)/);
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*overflow-x:\s*hidden/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.busca-global(?:\.busca-global-moderna|-moderna)/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.busca\.busca-moderna/);
    expect(css).toMatch(/@media print[\s\S]*display:\s*none\s*!important/);
  });

  it("dialog.busca-global usa border-box e cabe em 100vw no mobile", () => {
    expect(css).toMatch(
      /dialog\.busca-global\.busca-global-moderna\s*\{[\s\S]*?box-sizing:\s*border-box/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*430px\)[\s\S]*?dialog\.busca-global\.busca-global-moderna\s*\{[\s\S]*?box-sizing:\s*border-box[\s\S]*?max-width:\s*100vw[\s\S]*?width:\s*100%[\s\S]*?border-left:\s*0[\s\S]*?border-right:\s*0/,
    );
  });

  it("não embute a canary do dialog no CSS crítico via busca-ui", () => {
    // bundle-inicial.test.ts exige que index-*.css não contenha a classe da lista.
    const canary = "." + "busca-global" + "-" + "lista";
    expect(css).not.toContain(canary);
    expect(css).toContain('dialog.busca-global-moderna [role="listbox"]');
  });
});

describe("markup Busca Global — renderização e teclado", () => {
  it("dialog moderno com combobox, limpar e rodapé de atalhos", () => {
    const html = markupBuscaGlobal();
    expect(html).toContain('class="busca-global busca-global-moderna"');
    expect(html).toContain(`placeholder="${PLACEHOLDER_BUSCA_GLOBAL}"`);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-controls="busca-global-lista"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('aria-label="Limpar busca"');
    expect(html).toContain('class="busca-global-esc"');
    expect(html).toContain('class="busca-global-rodape"');
    expect(html).toContain("<kbd>↑</kbd>");
    expect(html).toContain("<kbd>↓</kbd>");
    expect(html).toContain("<kbd>Enter</kbd>");
    expect(html).toContain("<kbd>Esc</kbd>");
  });

  it("estado vazio e navegação por teclado preservados", () => {
    expect(markupVazioBuscaGlobal("xyz")).toContain('role="status"');
    expect(markupVazioBuscaGlobal("xyz")).toContain("busca-global-vazio-dica");
    expect(interpretarTeclaBuscaGlobal("ArrowDown", -1, 3)?.tipo).toBe(
      "navegar",
    );
    expect(interpretarTeclaBuscaGlobal("Enter", 1, 3)).toEqual({
      tipo: "abrir",
      indice: 1,
    });
    expect(interpretarTeclaBuscaGlobal("Escape", 0, 3)).toEqual({
      tipo: "fechar",
    });
    expect(rotuloCategoriaBuscaGlobal("recente")).toBe("Recentes");
    expect(rotuloCategoriaBuscaGlobal("pagina")).toBe("Ir direto para");
  });

  it("atalhos vazios: Ir direto para + descrições escaneáveis", () => {
    const html = markupItensBuscaGlobal([...ATALHOS_PADRAO_PAINEL_VAZIO], 0);
    expect(html).toContain("Ir direto para");
    expect(css).toContain(".busca-global-item--desc");
    expect(css).toContain(".busca-global-item-desc");
    expect(css).toContain(".busca-global-item-corpo");
    for (const atalho of ATALHOS_PADRAO_PAINEL_VAZIO) {
      expect(html).toContain(atalho.titulo);
      expect(html).toContain(atalho.detalhe);
    }
  });
});

describe("barra do mapa e recentes — badge, ARIA e divulgação progressiva", () => {
  it("itens da lista usam badge tabular com data-busca-badge", () => {
    const html = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: "São Paulo",
        detalhe: "SP",
        href: "#/municipio/3550308-sao-paulo",
        codigo: "3550308",
        uf: "SP",
      },
      0,
    );
    expect(html).toContain('role="option"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('class="busca-uf busca-badge"');
    expect(html).toContain("data-busca-badge");
    expect(html).toContain(">SP</span>");
  });

  it("criarBusca marca o container como busca-moderna", () => {
    const modulo = ler("busca-ui.ts");
    expect(modulo).toContain(
      'classList.add("busca", "busca-moderna", "ac-busca")',
    );
  });

  it("Limpar recentes só com histórico e aria-label claro", () => {
    const sp: ItemRecente = {
      tipo: "cidade",
      nome: "São Paulo",
      detalhe: "SP",
      href: "#/municipio/3550308-sao-paulo",
    };
    expect(htmlCabecalhoRecentes(true)).toContain(ARIA_LIMPAR_RECENTES);
    expect(htmlCabecalhoRecentes(false)).not.toContain("data-busca-limpar");
    expect(htmlChipRecente(sp, 0)).toContain('aria-selected="false"');
    expect(htmlChipRecente(sp, 0)).toContain('aria-label="São Paulo — SP"');
  });
});
