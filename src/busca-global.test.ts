/**
 * Testes do markup e do CSS isolado da Busca Global (Ctrl+K).
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  agruparItensBuscaGlobal,
  markupBuscaGlobal,
  markupItensBuscaGlobal,
  markupVazioBuscaGlobal,
} from "./busca-global";
import {
  ATALHOS_PADRAO_PAINEL_VAZIO,
  DICA_VAZIO_BUSCA_GLOBAL,
  interpretarTeclaBuscaGlobal,
  itensPainelVazioLimpo,
  PLACEHOLDER_BUSCA_GLOBAL,
  rotuloCategoriaBuscaGlobal,
  type ItemBuscaGlobal,
} from "./busca-global-motor";

describe("markupBuscaGlobal", () => {
  it("monta dialog acessível com campo, limpar e rodapé de atalhos", () => {
    const html = markupBuscaGlobal();
    expect(html).toContain('<dialog class="busca-global busca-global-moderna"');
    expect(html).toContain('aria-labelledby="busca-global-titulo"');
    expect(html).toContain('closedby="any"');
    expect(html).toContain('id="busca-global-input"');
    expect(html).toContain(`placeholder="${PLACEHOLDER_BUSCA_GLOBAL}"`);
    expect(html).toContain("cidades, estados, marcas, modelos ou páginas");
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-controls="busca-global-lista"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain("data-busca-global-limpar-campo");
    expect(html).toContain('aria-label="Limpar busca"');
    expect(html).toContain('class="busca-global-rodape"');
    expect(html).toContain('class="busca-global-esc"');
    expect(html).toContain("<kbd>↑</kbd>");
    expect(html).toContain("<kbd>↓</kbd>");
    expect(html).toContain("navegar");
    expect(html).toContain("<kbd>Enter</kbd>");
    expect(html).toContain("abrir");
    expect(html).toContain("<kbd>Esc</kbd>");
    expect(html).toContain("fechar");
    // Sem dicas legadas no cabeçalho (Esc moderno usa .busca-global-esc).
    expect(html).not.toContain("busca-global-dica-esc");
    expect(html).not.toContain("busca-global-atalho-hint");
  });
});

describe("painel vazio — atalhos com descrições", () => {
  it("renderiza seção Ir direto para com descrições sob cada atalho", () => {
    const storeVazio = {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    };
    const itens = itensPainelVazioLimpo(storeVazio);
    expect(itens).toEqual([...ATALHOS_PADRAO_PAINEL_VAZIO]);
    const html = markupItensBuscaGlobal(itens, 0);
    expect(html).toContain(rotuloCategoriaBuscaGlobal("pagina"));
    expect(html).toContain("Ir direto para");
    expect(html).toContain("busca-global-item--desc");
    expect(html).toContain("busca-global-item-desc");
    expect(html).toContain("filtrar por tipo, cor, combustível e ano");
    expect(html).toContain("maiores frotas, marcas e modelos");
    expect(html).toContain("modelos raros no Brasil");
    expect(html).toContain("cidades, estados ou modelos lado a lado");
    expect(html).toContain("panorama nacional e por estado");
    expect(html).toContain("visão interativa dos 5.570 municípios");
    expect(html).toContain("Carros e motos exclusivos");
    // Descrições não vão para o badge lateral.
    expect(html).not.toContain("data-busca-badge");
  });

  it("mantém badge curto em resultados (não-atalho descritivo)", () => {
    const html = markupItensBuscaGlobal(
      [
        {
          id: "mun:1",
          categoria: "municipio",
          titulo: "Curitiba",
          detalhe: "PR",
          href: "#/municipio/4106902-curitiba",
        },
        {
          id: "pagina:#/sobre",
          categoria: "pagina",
          titulo: "Sobre",
          detalhe: "página",
          href: "#/sobre",
        },
      ],
      0,
    );
    expect(html).toContain("data-busca-badge");
    expect(html).toContain(">PR</span>");
    expect(html).toContain(">página</span>");
    expect(html).not.toContain("busca-global-item--desc");
    expect(html).not.toContain("busca-global-item-desc");
  });
});

describe("agrupamento estável de categorias", () => {
  const itensIntercalados: ItemBuscaGlobal[] = [
    {
      id: "c1",
      categoria: "consulta",
      titulo: "Pesquisar: Ferrari",
      detalhe: "Pesquisa avançada",
      href: "#/pesquisa?marca=ferrari",
    },
    {
      id: "marca:#/marca/ferrari",
      categoria: "marca",
      titulo: "Ferrari",
      detalhe: "marca",
      href: "#/marca/ferrari",
    },
    {
      id: "modelo:#/modelo/ferrari/296",
      categoria: "modelo",
      titulo: "296",
      detalhe: "modelo · Ferrari",
      href: "#/modelo/ferrari/296",
    },
    {
      id: "pagina:#/ranking",
      categoria: "pagina",
      titulo: "Ranking",
      detalhe: "página",
      href: "#/ranking",
    },
    {
      id: "modelo:#/modelo/ferrari/458",
      categoria: "modelo",
      titulo: "458",
      detalhe: "modelo · Ferrari",
      href: "#/modelo/ferrari/458",
    },
    {
      id: "marca:#/marca/ferrara",
      categoria: "marca",
      titulo: "Ferrara",
      detalhe: "marca",
      href: "#/marca/ferrara",
    },
  ];

  it("agruparItensBuscaGlobal preserva 1ª aparição e junta a mesma categoria", () => {
    const g = agruparItensBuscaGlobal(itensIntercalados);
    expect(g.map((i) => i.categoria)).toEqual([
      "consulta",
      "marca",
      "marca",
      "modelo",
      "modelo",
      "pagina",
    ]);
    expect(g.map((i) => i.titulo)).toEqual([
      "Pesquisar: Ferrari",
      "Ferrari",
      "Ferrara",
      "296",
      "458",
      "Ranking",
    ]);
    expect(agruparItensBuscaGlobal(g)).toEqual(g);
  });

  it("markupItensBuscaGlobal não repete títulos de grupo", () => {
    const html = markupItensBuscaGlobal(itensIntercalados, 0);
    const titulos = [
      ...html.matchAll(/busca-global-grupo-titulo">([^<]+)</g),
    ].map((m) => m[1]);
    expect(titulos).toEqual([
      rotuloCategoriaBuscaGlobal("consulta"),
      rotuloCategoriaBuscaGlobal("marca"),
      rotuloCategoriaBuscaGlobal("modelo"),
      rotuloCategoriaBuscaGlobal("pagina"),
    ]);
    expect(new Set(titulos).size).toBe(titulos.length);
    expect(html).toContain(">Modelos</span>");
    expect(html).toContain(">Marcas</span>");
    // Modelos não ficam sob o cabeçalho Marcas.
    const idxMarcas = html.indexOf(">Marcas</span>");
    const idxModelos = html.indexOf(">Modelos</span>");
    const idx296 = html.indexOf(">296</span>");
    const idx458 = html.indexOf(">458</span>");
    expect(idxModelos).toBeGreaterThan(idxMarcas);
    expect(idx296).toBeGreaterThan(idxModelos);
    expect(idx458).toBeGreaterThan(idxModelos);
  });

  it("data-indice e teclado seguem a ordem renderizada (agrupada)", () => {
    const agrupados = agruparItensBuscaGlobal(itensIntercalados);
    const html = markupItensBuscaGlobal(itensIntercalados, 0);
    const indices = [...html.matchAll(/data-indice="(\d+)"/g)].map((m) =>
      Number(m[1]),
    );
    expect(indices).toEqual(agrupados.map((_, i) => i));
    // ArrowDown do 1º (consulta) → 2º item agrupado (Ferrari/marca).
    expect(
      interpretarTeclaBuscaGlobal("ArrowDown", 0, agrupados.length),
    ).toEqual({ tipo: "navegar", ativo: 1 });
    expect(agrupados[1]?.titulo).toBe("Ferrari");
    expect(agrupados[1]?.categoria).toBe("marca");
    // Enter no índice do modelo 296 (após agrupamento).
    const idx296 = agrupados.findIndex((i) => i.titulo === "296");
    expect(idx296).toBeGreaterThanOrEqual(0);
    expect(
      interpretarTeclaBuscaGlobal("Enter", idx296, agrupados.length),
    ).toEqual({ tipo: "abrir", indice: idx296 });
    expect(agrupados[idx296]?.categoria).toBe("modelo");
    expect(html).toContain(`data-indice="${idx296}"`);
    expect(html).toContain(`id="busca-global-opcao-${idx296}"`);
  });
});

describe("estado vazio e teclado da Busca Global", () => {
  it("markupVazioBuscaGlobal traz título e dica sem acentos", () => {
    const vazio = markupVazioBuscaGlobal();
    expect(vazio).toContain('class="busca-global-vazio"');
    expect(vazio).toContain('role="status"');
    expect(vazio).toContain("busca-global-vazio-titulo");
    expect(vazio).toContain("Nenhum resultado");
    expect(vazio).toContain("busca-global-vazio-dica");
    expect(vazio).toContain(DICA_VAZIO_BUSCA_GLOBAL);

    const comQ = markupVazioBuscaGlobal("xyz <script>");
    expect(comQ).toContain("Nenhum resultado para “xyz &lt;script&gt;”");
    expect(comQ).not.toContain("<script>");
  });

  it("interpretarTeclaBuscaGlobal cobre setas, Enter e Escape", () => {
    expect(interpretarTeclaBuscaGlobal("ArrowDown", -1, 2)?.tipo).toBe(
      "navegar",
    );
    expect(interpretarTeclaBuscaGlobal("ArrowUp", 0, 2)).toEqual({
      tipo: "navegar",
      ativo: 1,
    });
    expect(interpretarTeclaBuscaGlobal("Enter", -1, 2)).toEqual({
      tipo: "abrir",
      indice: 0,
    });
    expect(interpretarTeclaBuscaGlobal("Escape", 0, 2)).toEqual({
      tipo: "fechar",
    });
  });
});

describe("CSS isolado da Busca Global", () => {
  it("busca-global.ts importa CSS isolado (não style.css)", () => {
    const modulo = readFileSync(
      new URL("./busca-global.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toMatch(/import\s+["']\.\/busca-global-ui\.css["']/);
    expect(modulo).toMatch(/import\s+["']\.\/busca-global-moderno\.css["']/);
    expect(modulo).toMatch(/import\s+["']\.\/sobre-busca-moderno\.css["']/);
    expect(modulo).not.toMatch(/import\s+["']\.\/style\.css["']/);
  });

  it("busca-global-ui.css cobre backdrop, mark, rodapé, mobile e print", () => {
    const css = readFileSync(
      new URL("./busca-global-ui.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(".busca-global::backdrop");
    expect(css).toContain("backdrop-filter");
    expect(css).toContain(".busca-global-limpar");
    expect(css).toContain(".busca-global-rodape");
    expect(css).toMatch(
      /\.busca-global-item-titulo mark \{[\s\S]*?background:\s*var\(--bg-ui-mark-bg\)/,
    );
    expect(css).toMatch(/\.busca-global-input \{[\s\S]*?font-size:\s*16px;/);
    expect(css).toMatch(
      /\.busca-global-limpar-recentes \{[\s\S]*?min-height:\s*44px;/,
    );
    expect(css).toMatch(
      /\.busca-global-item-detalhe \{\s*max-width:\s*none;\s*overflow:\s*visible;/,
    );
    expect(css).toMatch(/\.busca-global-item-lado \{\s*flex-shrink:\s*0;\s*\}/);
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.busca-global-rodape \{\s*display:\s*none/,
    );
    expect(css).toMatch(/@media print[\s\S]*?\.busca-global/);
    expect(css).toContain("scroll-behavior: smooth");
    expect(css).toContain(".busca-global-vazio-titulo");
    expect(css).toContain(".busca-global-vazio-dica");
  });

  it("dialog.busca-global usa border-box e não estoura 100vw no mobile", () => {
    const css = readFileSync(
      new URL("./busca-global-ui.css", import.meta.url),
      "utf8",
    );
    expect(css).toMatch(/\.busca-global\s*\{[\s\S]*?box-sizing:\s*border-box/);
    expect(css).toMatch(
      /@media \(max-width:\s*430px\)[\s\S]*?\.busca-global\s*\{[\s\S]*?box-sizing:\s*border-box[\s\S]*?max-width:\s*100vw[\s\S]*?width:\s*100%[\s\S]*?border-left:\s*0[\s\S]*?border-right:\s*0/,
    );
  });
});
