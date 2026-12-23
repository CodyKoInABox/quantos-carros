/**
 * Testes do markup e do CSS isolado da Busca Global (Ctrl+K).
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { markupBuscaGlobal } from "./busca-global";

describe("markupBuscaGlobal", () => {
  it("monta dialog acessível com campo, limpar e rodapé de atalhos", () => {
    const html = markupBuscaGlobal();
    expect(html).toContain('<dialog class="busca-global busca-global-moderna"');
    expect(html).toContain('aria-labelledby="busca-global-titulo"');
    expect(html).toContain('closedby="any"');
    expect(html).toContain('id="busca-global-input"');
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

describe("CSS isolado da Busca Global", () => {
  it("busca-global.ts importa CSS isolado (não style.css)", () => {
    const modulo = readFileSync(
      new URL("./busca-global.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toMatch(/import\s+["']\.\/busca-global-ui\.css["']/);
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
  });
});
