/**
 * Divulgação progressiva da tabela Tipos de veículo em `#/estado` / `#/regiao`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LIMITE_TIPOS_TABELA_LUGAR,
  ROTULO_RECOLHER_TIPOS_LUGAR,
  rotuloMostrarTodosTiposLugar,
  sincronizarExpansaoTiposLugar,
  tabelaTiposLugarHtml,
} from "./pagina-regiao-estado";
import { ORDEM_PADRAO_TIPOS_LUGAR, type LinhaTipo } from "./regiao-estado";

function ler(nome: string): string {
  return readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");
}

function muitosTipos(): LinhaTipo[] {
  return Array.from({ length: 21 }, (_, i) => ({
    coluna: `T${i}`,
    rotulo: `Tipo ${i + 1}`,
    qtd: 21 - i,
    pct: ((21 - i) / 231) * 100,
    pctBr: ((21 - i) / 500) * 100,
  }));
}

function poucosTipos(): LinhaTipo[] {
  return muitosTipos().slice(0, LIMITE_TIPOS_TABELA_LUGAR);
}

describe("constantes e rótulos (tipos colapsáveis no estado)", () => {
  it("limite padrão é 8 e rótulos em pt-BR", () => {
    expect(LIMITE_TIPOS_TABELA_LUGAR).toBe(8);
    expect(rotuloMostrarTodosTiposLugar(21)).toBe("Mostrar todos os 21 tipos");
    expect(ROTULO_RECOLHER_TIPOS_LUGAR).toBe("Mostrar menos tipos");
  });
});

describe("tabelaTiposLugarHtml (divulgação progressiva)", () => {
  it("recolhida: 8 visíveis na cauda CSS, botão Mostrar todos e aria-expanded=false", () => {
    const html = tabelaTiposLugarHtml(
      muitosTipos(),
      ORDEM_PADRAO_TIPOS_LUGAR,
      231,
      { uf: "SP" },
    );
    expect(html).toContain('data-lug-tipos-expandido="false"');
    expect(html).toContain("lug-tipos");
    expect(html).toContain('class="lug-tipo-extra"');
    expect(html.match(/lug-tipo-extra/g)?.length).toBe(
      21 - LIMITE_TIPOS_TABELA_LUGAR,
    );
    expect(html).toContain(rotuloMostrarTodosTiposLugar(21));
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("data-lug-tipos-mais");
    expect(html).toContain('data-lug-tipos-total="21"');
    expect(html).not.toContain(ROTULO_RECOLHER_TIPOS_LUGAR);
    // Todas as 21 linhas no HTML (print / expand via CSS).
    expect(html.match(/<tr(?:\s[^>]*)?>/g)?.length).toBe(23); // thead + 21 + tfoot
  });

  it("expandida: botão Mostrar menos e aria-expanded=true", () => {
    const html = tabelaTiposLugarHtml(
      muitosTipos(),
      ORDEM_PADRAO_TIPOS_LUGAR,
      231,
      { uf: "SP" },
      true,
    );
    expect(html).toContain('data-lug-tipos-expandido="true"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain(ROTULO_RECOLHER_TIPOS_LUGAR);
    expect(html).not.toContain(rotuloMostrarTodosTiposLugar(21));
    expect(html.match(/lug-tipo-extra/g)?.length).toBe(
      21 - LIMITE_TIPOS_TABELA_LUGAR,
    );
  });

  it("sem botão quando a lista cabe no limite", () => {
    const html = tabelaTiposLugarHtml(
      poucosTipos(),
      ORDEM_PADRAO_TIPOS_LUGAR,
      100,
      { uf: "SP" },
    );
    expect(html).toContain("lug-tipos");
    expect(html).not.toContain("data-lug-tipos-mais");
    expect(html).not.toContain("lug-tipo-extra");
    expect(html).toContain('data-lug-tipos-expandido="false"');
  });
});

describe("sincronizarExpansaoTiposLugar (clique Mostrar todos / menos)", () => {
  it("expande e recolhe aria-expanded, data-attr e rótulo", () => {
    const attrs = new Map<string, string>();
    const wrap = {
      setAttribute(nome: string, valor: string) {
        attrs.set(`wrap:${nome}`, valor);
      },
    } as unknown as HTMLElement;

    let texto = rotuloMostrarTodosTiposLugar(21);
    const botaoAttrs = new Map<string, string>([
      ["aria-expanded", "false"],
      ["data-lug-tipos-total", "21"],
    ]);
    const botao = {
      getAttribute(nome: string) {
        return botaoAttrs.get(nome) ?? null;
      },
      setAttribute(nome: string, valor: string) {
        botaoAttrs.set(nome, valor);
      },
      get textContent() {
        return texto;
      },
      set textContent(v: string | null) {
        texto = v ?? "";
      },
    } as unknown as HTMLButtonElement;

    sincronizarExpansaoTiposLugar(wrap, botao, true);
    expect(attrs.get("wrap:data-lug-tipos-expandido")).toBe("true");
    expect(botaoAttrs.get("aria-expanded")).toBe("true");
    expect(texto).toBe(ROTULO_RECOLHER_TIPOS_LUGAR);

    sincronizarExpansaoTiposLugar(wrap, botao, false);
    expect(attrs.get("wrap:data-lug-tipos-expandido")).toBe("false");
    expect(botaoAttrs.get("aria-expanded")).toBe("false");
    expect(texto).toBe(rotuloMostrarTodosTiposLugar(21));
  });
});

describe("estado-tipos-colapsavel-moderno.css", () => {
  const css = ler("estado-tipos-colapsavel-moderno.css");
  const pagina = ler("pagina-regiao-estado.ts");
  const style = ler("style.css");
  const main = ler("main.ts");

  it("é importado por pagina-regiao-estado e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./estado-tipos-colapsavel-moderno.css"');
    expect(main).not.toContain("estado-tipos-colapsavel-moderno");
    expect(style).not.toContain("estado-tipos-colapsavel-moderno");
    expect(style).not.toContain("lug-tipos-mais");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("esconde cauda, preserva print, dark e tabular-nums", () => {
    expect(css).toContain("lug-tipo-extra");
    expect(css).toContain('data-lug-tipos-expandido="false"');
    expect(css).toContain("display: none");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*lug-tipo-extra[\s\S]*display:\s*table-row\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.lug-tipos-mais[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("ligarOrdenacaoTipos preserva expansão ao reordenar e trata o clique", () => {
    expect(pagina).toContain("let tiposExpandido = false");
    expect(pagina).toContain('t?.closest?.("[data-lug-tipos-mais]")');
    expect(pagina).toContain("sincronizarExpansaoTiposLugar");
    expect(pagina).toContain("tiposExpandido");
  });
});
