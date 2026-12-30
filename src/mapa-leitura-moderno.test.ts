/**
 * CSS dedicado de legibilidade da legenda e do tooltip de hover no mapa.
 * Não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  ROTULO_EXPANDIR_LEGENDA,
  ROTULO_LEGENDA_PILULA,
  ROTULO_RECOLHER_LEGENDA,
  TEXTO_SEM_DADOS_LEGENDA,
  formatarExtremaLegenda,
  formatarRotuloFaixa,
  formatarValorLegenda,
  htmlCabecalhoLegenda,
  htmlCorpoLegenda,
  htmlItemFaixaLegenda,
  prepararRaizLegenda,
} from "./legenda";
import {
  LARGURA_AREA_ESTREITA_PX,
  MARGEM_DICA_ESTREITA,
  MARGEM_DICA_PADRAO,
  TEXTO_DICA_ACAO,
  dicaDentroDaArea,
  htmlConteudoDica,
  posicaoDica,
  prepararDicaMapa,
} from "./hover-mapa";

const dir = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(dir, "mapa-leitura-moderno.css"), "utf8");
const legendaModulo = readFileSync(join(dir, "legenda.ts"), "utf8");
const hoverModulo = readFileSync(join(dir, "hover-mapa.ts"), "utf8");
const main = readFileSync(join(dir, "main.ts"), "utf8");
const style = readFileSync(join(dir, "style.css"), "utf8");

describe("mapa-leitura-moderno.css", () => {
  it("é importado por legenda.ts e hover-mapa.ts, sem tocar style/main", () => {
    expect(legendaModulo).toContain('import "./mapa-leitura-moderno.css"');
    expect(hoverModulo).toContain('import "./mapa-leitura-moderno.css"');
    expect(main).not.toContain("mapa-leitura-moderno");
    expect(style).not.toContain("mapa-leitura-moderno");
  });

  it("legenda: compacta, tabular-nums, extrema e focus-visible", () => {
    expect(css).toContain("body:not(.em-pagina) .mapa-palco .legenda");
    expect(css).toContain(".legenda-extrema");
    expect(css).toContain(".legenda-faixa-rotulo");
    expect(css).toMatch(
      /\.mapa-palco \.legenda\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /\.legenda-toggle:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-palco \.legenda/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("max-width: min(15.75rem");
  });

  it("tooltip: sombra suave, contraste escuro, clamp 360px e print", () => {
    expect(css).toContain("body:not(.em-pagina) .mapa-palco .dica");
    expect(css).toContain("--mlr-dica-sombra");
    expect(css).toMatch(
      /\.mapa-palco \.dica\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.dica\s*\{[\s\S]*?overflow-wrap:\s*anywhere/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-palco \.dica/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-palco \.dica[\s\S]*?display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-palco \.legenda[\s\S]*?background:\s*#fff/s,
    );
  });
});

describe("renderização da legenda (leitura)", () => {
  it("htmlItemFaixaLegenda: amostra aria-hidden + rótulo limpo", () => {
    const item = htmlItemFaixaLegenda("#08519c", "1.000 – 5.000");
    expect(item).toContain('class="cor"');
    expect(item).toContain('aria-hidden="true"');
    expect(item).toContain('class="legenda-faixa-rotulo"');
    expect(item).toContain("1.000 – 5.000");
    expect(item).toContain("#08519c");
    expect(item).not.toContain("<script");
  });

  it("escapa HTML em cor/rótulo da faixa", () => {
    const item = htmlItemFaixaLegenda('"><img>', "<b>x</b>");
    expect(item).not.toContain("<img>");
    expect(item).not.toContain("<b>");
    expect(item).toContain("&lt;b&gt;");
  });

  it("monta cabeçalho + corpo com ARIA e extremos tabulares", () => {
    const min = formatarValorLegenda("total", 1000);
    const max = formatarValorLegenda("total", 5000);
    const extrema = formatarExtremaLegenda(min, max);
    expect(extrema).toBe("1.000 – 5.000");
    expect(formatarRotuloFaixa(min, max)).toBe(extrema);

    const cab = htmlCabecalhoLegenda(
      "Total de veículos",
      "veículos",
      extrema,
      true,
      ["#eff3ff", "#08519c"],
    );
    expect(cab).toContain('aria-expanded="true"');
    expect(cab).toContain(`aria-label="${ROTULO_RECOLHER_LEGENDA}"`);
    expect(cab).toContain(`title="${ROTULO_RECOLHER_LEGENDA}"`);
    expect(cab).toContain("legenda-extrema");
    expect(cab).toContain("1.000 – 5.000");

    const itens =
      htmlItemFaixaLegenda("#eff3ff", formatarRotuloFaixa("0", "999")) +
      htmlItemFaixaLegenda("#08519c", extrema);
    const corpo = htmlCorpoLegenda({
      itensHtml: itens,
      nota: "out/2026",
      semDados: true,
      corSemDados: "#e0e0e0",
    });
    expect(corpo).toContain("legenda-faixa-rotulo");
    expect(corpo).toContain(TEXTO_SEM_DADOS_LEGENDA);
    expect(corpo).toContain("out/2026");

    const recolhida = htmlCabecalhoLegenda("Frota", "veículos", "", false);
    expect(recolhida).toContain(`aria-label="${ROTULO_EXPANDIR_LEGENDA}"`);
    expect(recolhida).toContain(ROTULO_LEGENDA_PILULA);
  });

  it("prepararRaizLegenda define region e aria-label", () => {
    const attrs = new Map<string, string>();
    const raiz = {
      getAttribute(nome: string) {
        return attrs.has(nome) ? attrs.get(nome)! : null;
      },
      setAttribute(nome: string, valor: string) {
        attrs.set(nome, valor);
      },
    };
    prepararRaizLegenda(raiz);
    expect(attrs.get("role")).toBe("region");
    expect(attrs.get("aria-label")).toBe(ROTULO_LEGENDA_PILULA);

    attrs.set("aria-label", "Legenda da escala");
    prepararRaizLegenda(raiz);
    expect(attrs.get("aria-label")).toBe("Legenda da escala");
  });
});

describe("posicionamento e conteúdo do tooltip", () => {
  it("não vaza em 360px (bordas e margem estreita)", () => {
    const area = LARGURA_AREA_ESTREITA_PX;
    const largura = 220;
    const altura = 96;
    const direita = posicaoDica(340, 80, largura, altura, area, 640);
    expect(dicaDentroDaArea(direita, largura, altura, area, 640)).toBe(true);
    expect(direita.esquerda).toBeGreaterThanOrEqual(0);
    expect(direita.esquerda + largura).toBeLessThanOrEqual(area);

    const canto = posicaoDica(8, 620, 200, 120, area, 640);
    expect(dicaDentroDaArea(canto, 200, 120, area, 640)).toBe(true);

    // Margem padrão adapta em área estreita.
    const comPadrao = posicaoDica(100, 50, 180, 80, area, 640);
    const comEstreita = posicaoDica(100, 50, 180, 80, area, 640, {
      margem: MARGEM_DICA_ESTREITA,
    });
    expect(comPadrao).toEqual(comEstreita);
    expect(MARGEM_DICA_ESTREITA).toBeLessThan(MARGEM_DICA_PADRAO);
  });

  it("no desktop mantém margem padrão e evita a legenda", () => {
    const pos = posicaoDica(100, 50, 200, 100, 1000, 600);
    expect(pos).toEqual({
      esquerda: 100 + MARGEM_DICA_PADRAO,
      topo: 50 + MARGEM_DICA_PADRAO,
    });

    const pertoLegenda = posicaoDica(920, 540, 200, 100, 1000, 600, {
      reservaLargura: 280,
      reservaAltura: 140,
    });
    expect(dicaDentroDaArea(pertoLegenda, 200, 100, 1000, 600)).toBe(true);
    const rEsq = 1000 - 280;
    const rTopo = 600 - 140;
    const invade = !(
      pertoLegenda.esquerda + 200 <= rEsq ||
      pertoLegenda.esquerda >= 1000 ||
      pertoLegenda.topo + 100 <= rTopo ||
      pertoLegenda.topo >= 600
    );
    expect(invade).toBe(false);
  });

  it("htmlConteudoDica: nome em destaque, linhas e ação", () => {
    const html = htmlConteudoDica({
      nome: "Campinas",
      uf: "SP",
      linhas: ["Automóveis: 12.345", "Por 1.000 hab.: 42,7"],
    });
    expect(html).toContain("<strong>Campinas – SP</strong>");
    expect(html).toContain("Automóveis: 12.345");
    expect(html).toContain("Por 1.000 hab.: 42,7");
    expect(html).toContain(`class="dica-acao"`);
    expect(html).toContain(TEXTO_DICA_ACAO);

    const semAcao = htmlConteudoDica({
      nome: "A",
      uf: "RJ",
      linhas: ["x"],
      acao: false,
    });
    expect(semAcao).not.toContain("dica-acao");
  });

  it("escapa HTML no conteúdo da dica", () => {
    const html = htmlConteudoDica({
      nome: "<script>",
      uf: "SP",
      linhas: ["<img src=x onerror=alert(1)>"],
      acao: "<b>clique</b>",
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("prepararDicaMapa define status + aria-live + aria-atomic", () => {
    const attrs = new Map<string, string>();
    const classes = new Set<string>();
    prepararDicaMapa({
      classList: {
        add(...tokens: string[]) {
          for (const t of tokens) classes.add(t);
        },
      },
      setAttribute(nome: string, valor: string) {
        attrs.set(nome, valor);
      },
    });
    expect(classes.has("dica")).toBe(true);
    expect(attrs.get("role")).toBe("status");
    expect(attrs.get("aria-live")).toBe("polite");
    expect(attrs.get("aria-atomic")).toBe("true");
  });
});
