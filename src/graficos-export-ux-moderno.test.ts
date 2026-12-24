/**
 * CSS/UX unificado de linha do tempo, tooltips e exportação PNG
 * (gráfico + mapa): isolamento, a11y e comportamento observável.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { htmlTooltipEvolucao, prepararDica } from "./grafico-interativo";
import {
  botaoCopiarGrafico,
  botaoSalvarGrafico,
  botaoSoSalvarGrafico,
  cabecalhoEvolucao,
} from "./salvar-grafico";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./graficos-export-ux-moderno.css");
const linha = ler("./linha-tempo.ts");
const grafico = ler("./grafico-interativo.ts");
const salvar = ler("./salvar-grafico.ts");
const mapa = ler("./exportar-mapa-png.ts");
const main = ler("./main.ts");
const style = ler("./style.css");

describe("graficos-export-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não por style.css / main.ts", () => {
    expect(linha).toContain('import "./graficos-export-ux-moderno.css"');
    expect(grafico).toContain('import "./graficos-export-ux-moderno.css"');
    expect(salvar).toContain('import "./graficos-export-ux-moderno.css"');
    expect(mapa).toContain('import "./graficos-export-ux-moderno.css"');
    expect(linha).not.toContain('import "./style.css"');
    expect(grafico).not.toContain('import "./style.css"');
    expect(salvar).not.toContain('import "./style.css"');
    expect(mapa).not.toContain('import "./style.css"');
    expect(main).not.toContain("graficos-export-ux-moderno");
    expect(style).not.toContain("graficos-export-ux-moderno");
    expect(style).not.toContain("--ge-ux-anel");
    expect(style).not.toContain("ge-ux-num");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre timeline, tooltip, PNG, dark, 360px, motion e print", () => {
    expect(css).toContain(".linha-tempo");
    expect(css).toContain(".ev-dica");
    expect(css).toContain(".ge-ux-num");
    expect(css).toContain(".ge-ux-png");
    expect(css).toContain(".salvar-grafico");
    expect(css).toContain(".copiar-grafico");
    expect(css).toContain(".salvar-imagem");
    expect(css).toContain("#salvar-imagem");
    expect(css).toContain("#copiar-imagem");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("--ge-ux-anel");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.salvar-grafico[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.salvar-imagem[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.lt-play[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.ev-dica[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(/min-height:\s*44px/);
  });
});

describe("comportamento observável (tooltip / PNG / dica)", () => {
  it("tooltip envolve valores em ge-ux-num com tabular-nums no CSS", () => {
    const html = htmlTooltipEvolucao({
      mes: "2026-10",
      indice: 0,
      series: [{ nome: "", valor: 12345 }],
    });
    expect(html).toContain('class="ge-ux-num"');
    expect(html).toContain("12.345 veículos");
    expect(html).toMatch(/<span class="ge-ux-num">12\.345 veículos<\/span>/);
    expect(css).toMatch(
      /\.ev-dica\s+\.ge-ux-num[\s\S]*?font-variant-numeric:\s*tabular-nums/,
    );
  });

  it("prepararDica marca ge-ux-dica e status aria-live", () => {
    const attrs = new Map<string, string>();
    const dica = {
      classList: { add: vi.fn() },
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
    };
    prepararDica(dica as never);
    expect(dica.classList.add).toHaveBeenCalledWith("ev-dica", "ge-ux-dica");
    expect(attrs.get("role")).toBe("status");
    expect(attrs.get("aria-live")).toBe("polite");
    expect(attrs.get("aria-atomic")).toBe("true");
  });

  it("botões de gráfico expõem ge-ux-png e status acessível", () => {
    expect(botaoSoSalvarGrafico()).toContain("ge-ux-png");
    expect(botaoCopiarGrafico()).toContain("ge-ux-png");
    const html = botaoSalvarGrafico();
    expect(html).toContain("ge-ux-png");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(cabecalhoEvolucao("Evolução")).toContain("ge-ux-png");
    expect(cabecalhoEvolucao("Evolução")).toContain("ev-cabecalho-acoes");
  });
});
