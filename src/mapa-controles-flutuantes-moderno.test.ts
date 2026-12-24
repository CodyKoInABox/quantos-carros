/**
 * Polimento dos controles flutuantes do mapa (legenda, zoom/reset,
 * pílula Brasil · Minha cidade, tooltip). CSS isolado — não edita
 * style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  ROTULO_EXPANDIR_LEGENDA,
  ROTULO_RECOLHER_LEGENDA,
  formatarExtremaLegenda,
  formatarRotuloFaixa,
  formatarValorLegenda,
  gradienteCssLegenda,
  htmlCabecalhoLegenda,
  htmlItemFaixaLegenda,
} from "./legenda";
import {
  TEXTO_DICA_ACAO,
  htmlConteudoDica,
  prepararDicaMapa,
} from "./hover-mapa";
import {
  ROTULO_AFASTAR,
  ROTULO_APROXIMAR,
  ROTULO_CENTRALIZAR,
  ROTULO_GRUPO_ZOOM,
  ROTULO_VISIVEL_CENTRALIZAR,
  htmlControlesZoomMapa,
} from "./mapa-zoom-controles";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (arquivo: string) => readFileSync(join(dir, arquivo), "utf8");

const css = ler("mapa-controles-flutuantes-moderno.css");
const zoomModulo = ler("mapa-zoom-controles.ts");
const legendaModulo = ler("legenda.ts");
const hoverModulo = ler("hover-mapa.ts");
const main = ler("main.ts");
const style = ler("style.css");

const IMPORT_CSS = 'import "./mapa-controles-flutuantes-moderno.css"';

describe("mapa-controles-flutuantes-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não por style.css / main.ts", () => {
    expect(zoomModulo).toContain(IMPORT_CSS);
    expect(legendaModulo).toContain(IMPORT_CSS);
    expect(hoverModulo).toContain(IMPORT_CSS);
    expect(main).not.toContain("mapa-controles-flutuantes-moderno");
    expect(style).not.toContain("mapa-controles-flutuantes-moderno");
    expect(zoomModulo).not.toContain('import "./style.css"');
    expect(legendaModulo).not.toContain('import "./style.css"');
    expect(hoverModulo).not.toContain('import "./style.css"');
  });

  it("entra depois das camadas moderno base (vence no cascade)", () => {
    expect(zoomModulo.indexOf(IMPORT_CSS)).toBeGreaterThan(
      zoomModulo.indexOf('import "./mapa-zoom-moderno.css"'),
    );
    expect(legendaModulo.indexOf(IMPORT_CSS)).toBeGreaterThan(
      legendaModulo.indexOf('import "./mapa-leitura-ux-moderno.css"'),
    );
    expect(hoverModulo.indexOf(IMPORT_CSS)).toBeGreaterThan(
      hoverModulo.indexOf('import "./mapa-leitura-ux-moderno.css"'),
    );
  });

  it("tokens: superfície fosca, hairline, blur, overlay e anel de foco", () => {
    expect(css).toContain("--mcf-borda");
    expect(css).toContain("--mcf-borda-hairline");
    expect(css).toContain("--mcf-sombra");
    expect(css).toContain("--mcf-blur");
    expect(css).toContain("--mcf-anel-halo");
    expect(css).toContain("--mcf-superficie-overlay");
    expect(css).toMatch(/backdrop-filter:\s*var\(--mcf-blur\)/);
    expect(css).toMatch(/-webkit-backdrop-filter:\s*var\(--mcf-blur\)/);
    expect(css).toMatch(/background:\s*var\(--mcf-superficie-overlay\)/);
  });

  it("não reposiciona #mapa (full-bleed inset 0 fica em style.css)", () => {
    expect(css).not.toMatch(/#mapa\s*\{/);
    expect(css).not.toMatch(/#mapa\s*,/);
    expect(css).toMatch(/full-bleed|#mapa.*inset/i);
  });

  it("zoom: superfície, alvos ≥40/44px, focus-visible, escuro, 360px e print", () => {
    expect(css).toContain(".mapa-zoom-controles");
    expect(css).toContain(".mapa-zoom-btn");
    expect(css).toContain(".mapa-zoom-btn--reset");
    expect(css).toMatch(/min-width:\s*40px/);
    expect(css).toMatch(/min-height:\s*40px/);
    expect(css).toMatch(/min-width:\s*44px/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(
      /\.mapa-zoom-btn:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    // Controles sempre opacos — descoberta imediata de como explorar o mapa.
    // Controles sempre opacos — vence o 0.92 de mapa-zoom-moderno no hover.
    expect(css).toMatch(
      /@media \(hover:\s*hover\)\s+and\s+\(pointer:\s*fine\)[\s\S]*?\.mapa-zoom-controles\s*\{[\s\S]*?opacity:\s*1/s,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.mapa-zoom-controles[\s\S]*?opacity:\s*1/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-zoom-controles/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1280px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-zoom-controles[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("legenda: compacta, tabular-nums, faixas nítidas e contraste escuro", () => {
    expect(css).toContain(".mapa-palco .legenda");
    expect(css).toContain(".mapa-palco .legenda-titulo");
    expect(css).toContain(".mapa-palco .legenda-extrema");
    expect(css).toContain(".mapa-palco .legenda-gradiente");
    expect(css).toContain(".mapa-palco .legenda .cor");
    expect(css).toMatch(
      /\.mapa-palco \.legenda\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(/\.mapa-palco \.legenda li\s*\{[\s\S]*?tabular-nums/s);
    expect(css).toMatch(
      /\.mapa-palco \.legenda-faixa-rotulo\s*\{[\s\S]*?tabular-nums/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.legenda-toggle:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(/print-color-adjust:\s*exact/);
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-palco \.legenda/);
    expect(css).toContain("overflow-x: clip");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-palco \.legenda-toggle[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("pílula Brasil · Minha cidade: fosca, CTA claro, nav mobile, fechar e print", () => {
    expect(css).toContain("body:not(.em-pagina) .mapa-palco .onboarding-mapa");
    expect(css).toContain(".onboarding-mapa-pilula");
    expect(css).toContain(".onboarding-mapa-fechar");
    expect(css).toContain(".onboarding-mapa-acao");
    expect(css).toMatch(
      /body:not\(\.em-pagina\)[\s\S]*?\.onboarding-mapa\s*\{[\s\S]*?backdrop-filter:\s*var\(--mcf-blur\)/s,
    );
    expect(css).toMatch(
      /\.onboarding-mapa-acao\[data-onboarding-acao="minha-cidade"\]\s*\{/s,
    );
    expect(css).toMatch(
      /data-onboarding-acao="minha-cidade"[\s\S]*?font-weight:\s*650/s,
    );
    expect(css).toMatch(
      /\.onboarding-mapa-fechar:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(
      /\.onboarding-mapa-valor\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.onboarding-mapa\s*\{[\s\S]*?var\(--altura-nav-mobile/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*?\.onboarding-mapa\s*\{[\s\S]*?var\(--altura-nav-mobile/s,
    );
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?\.mapa-palco \.onboarding-mapa/,
    );
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?data-onboarding-acao="minha-cidade"/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.onboarding-mapa[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("tooltip: sombra leve, tabular-nums, clamp 360px e oculto na impressão", () => {
    expect(css).toContain(".mapa-palco .dica");
    expect(css).toContain(".mapa-palco .dica strong");
    expect(css).toContain(".mapa-palco .dica-acao");
    expect(css).toContain("--mcf-sombra-dica");
    expect(css).toMatch(
      /\.mapa-palco \.dica\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.dica\s*\{[\s\S]*?pointer-events:\s*none/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-palco \.dica/);
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.mapa-palco \.dica/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-palco \.dica[\s\S]*?display:\s*none\s*!important/s,
    );
  });
});

describe("HTML / ARIA dos controles flutuantes (pt-BR)", () => {
  it("zoom: group + botões com rótulos e titles em português", () => {
    const html = htmlControlesZoomMapa();
    expect(html).toContain('role="group"');
    expect(html).toContain(`aria-label="${ROTULO_GRUPO_ZOOM}"`);
    expect(html).toContain(`aria-label="${ROTULO_APROXIMAR}"`);
    expect(html).toContain(`aria-label="${ROTULO_AFASTAR}"`);
    expect(html).toContain(`aria-label="${ROTULO_CENTRALIZAR}"`);
    expect(html).toContain(ROTULO_VISIVEL_CENTRALIZAR);
    expect(ROTULO_APROXIMAR.toLowerCase()).toContain("aproximar");
    expect(ROTULO_AFASTAR.toLowerCase()).toContain("afastar");
    expect(ROTULO_CENTRALIZAR.toLowerCase()).toContain("brasil");
  });

  it("legenda: faixas tabulares, gradiente e toggle acessível", () => {
    expect(formatarRotuloFaixa("12.345", "45.678")).toBe("12.345 – 45.678");
    expect(formatarExtremaLegenda("1", "100")).toBe("1 – 100");
    expect(formatarValorLegenda("total", 1234567)).toBe("1.234.567");
    expect(gradienteCssLegenda(["#fee5d9", "#a50f15"])).toContain(
      "linear-gradient",
    );

    const item = htmlItemFaixaLegenda("#2563eb", "1.000 – 5.000");
    expect(item).toContain('class="cor"');
    expect(item).toContain("legenda-faixa-rotulo");
    expect(item).toContain("1.000 – 5.000");

    const expandida = htmlCabecalhoLegenda(
      "Frota",
      "veículos",
      "1 – 10",
      true,
      ["#fee5d9", "#a50f15"],
    );
    expect(expandida).toContain(`aria-label="${ROTULO_RECOLHER_LEGENDA}"`);
    expect(expandida).toContain("legenda-gradiente");
    expect(expandida).toContain("Legenda");

    const recolhida = htmlCabecalhoLegenda(
      "Frota",
      "veículos",
      "1 – 10",
      false,
    );
    expect(recolhida).toContain(`aria-label="${ROTULO_EXPANDIR_LEGENDA}"`);
  });

  it("tooltip: nome em destaque, linhas e ação em português", () => {
    const html = htmlConteudoDica({
      nome: "Campinas",
      uf: "SP",
      linhas: ["12.345 veículos", "42,7 por 1.000 hab."],
    });
    expect(html).toContain("<strong>Campinas – SP</strong>");
    expect(html).toContain("12.345 veículos");
    expect(html).toContain("42,7 por 1.000 hab.");
    expect(html).toContain(`class="dica-acao"`);
    expect(html).toContain(TEXTO_DICA_ACAO);
    expect(TEXTO_DICA_ACAO.toLowerCase()).toMatch(/cidade|página/);

    const attrs = new Map<string, string>();
    prepararDicaMapa({
      classList: { add: () => undefined },
      setAttribute(nome, valor) {
        attrs.set(nome, valor);
      },
    });
    expect(attrs.get("role")).toBe("status");
    expect(attrs.get("aria-live")).toBe("polite");
    expect(attrs.get("aria-atomic")).toBe("true");
  });
});
