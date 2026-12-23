/**
 * CSS dedicado + divulgação progressiva dos atalhos do mapa (presets,
 * período e onboarding). Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import { htmlOnboardingMapa, htmlPilulaOnboarding } from "./onboarding-mapa-ui";
import {
  ARIA_SLIDER,
  PERIODO_ATUAL,
  atributosAriaSlider,
  mesPorExtenso,
  textoAriaValorPeriodo,
} from "./periodo-mapa";
import {
  ESTADO_FILTRO_PRESETS_INICIAL,
  ROTULO_PRESETS_MAPA,
  ROTULO_TEMAS_PRESETS,
  htmlGruposPresets,
  htmlPresetsMapaUi,
  temasPresetsAbertos,
} from "./presets-mapa-ui";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (arquivo: string) => readFileSync(join(dir, arquivo), "utf8");

const css = ler("mapa-atalhos-moderno.css");
const presetsUi = ler("presets-mapa-ui.ts");
const onboardingUi = ler("onboarding-mapa-ui.ts");
const periodo = ler("periodo-mapa.ts");
const main = ler("main.ts");
const style = ler("style.css");

describe("mapa-atalhos-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não por style.css / main.ts", () => {
    expect(presetsUi).toContain('import "./mapa-atalhos-moderno.css"');
    expect(onboardingUi).toContain('import "./mapa-atalhos-moderno.css"');
    expect(periodo).toContain('import "./mapa-atalhos-moderno.css"');
    expect(main).not.toContain("mapa-atalhos-moderno");
    expect(style).not.toContain("mapa-atalhos-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("tipografia tabular, foco nítido e alvos táteis", () => {
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toMatch(/--ma-alvo:\s*2\.5rem/);
    expect(css).toMatch(/min-height:\s*var\(--ma-alvo\)/);
    expect(css).toMatch(
      /\.presets-mapa-grupo:focus-visible[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(
      /\.onboarding-mapa \.onboarding-mapa-fechar:focus-visible[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(
      /\.linha-tempo[\s\S]*?summary:focus-visible[\s\S]*?outline:\s*2px solid/s,
    );
  });

  it("modo escuro, mobile 360px, reduced-motion e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?\.presets-mapa-grupo\[aria-pressed="true"\]/s,
    );
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?\.preset-mapa\[aria-pressed="true"\]/s,
    );
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?\.onboarding-mapa \.onboarding-mapa-valor/s,
    );
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.presets-mapa[\s\S]*?overflow-x:\s*clip/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?--ma-alvo:\s*2\.75rem/s,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.preset-mapa[\s\S]*?transition:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.presets-mapa[\s\S]*?display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.onboarding-mapa[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("estilos de divulgação progressiva dos temas", () => {
    expect(css).toContain(".presets-mapa-temas");
    expect(css).toContain(".presets-mapa-temas > summary");
    expect(css).toContain(".presets-mapa-temas[open] > summary");
    expect(css).toMatch(
      /\.presets-mapa-temas\s*>\s*summary:focus-visible\s*\{/s,
    );
  });
});

describe("contraste AA dos pares tipográficos auditados", () => {
  it("texto × fundo ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste("#0f172a", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#f1f5f9", "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#475569", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#94a3b8", "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("divulgação progressiva dos presets (renderização)", () => {
  it("temasPresetsAbertos só com grupo ≠ todos", () => {
    expect(temasPresetsAbertos(ESTADO_FILTRO_PRESETS_INICIAL)).toBe(false);
    expect(temasPresetsAbertos({ grupo: "todos", busca: "flex" })).toBe(false);
    expect(temasPresetsAbertos({ grupo: "cor", busca: "" })).toBe(true);
    expect(ROTULO_PRESETS_MAPA).toBe("Atalhos");
    expect(ROTULO_TEMAS_PRESETS).toBe("Temas");
  });

  it("htmlGruposPresets envolve pílulas em <details> fechado por padrão", () => {
    const h = htmlGruposPresets(ESTADO_FILTRO_PRESETS_INICIAL);
    expect(h).toContain('class="presets-mapa-temas"');
    expect(h).toContain(
      `<summary class="presets-mapa-temas-resumo">${ROTULO_TEMAS_PRESETS}</summary>`,
    );
    expect(h).toContain('aria-label="Grupos de presets rápidos"');
    expect(h).toContain('data-grupo-preset="todos"');
    expect(h).toContain("Combustível");
    expect(h).not.toMatch(/<details class="presets-mapa-temas" open/);
  });

  it("abre o disclosure quando um tema específico está ativo", () => {
    const h = htmlGruposPresets({ grupo: "eixos", busca: "" });
    expect(h).toMatch(/<details class="presets-mapa-temas" open>/);
    expect(h).toContain('data-grupo-preset="eixos" aria-pressed="true"');
  });

  it("htmlPresetsMapaUi mantém cabeçalho + temas + faixa", () => {
    const h = htmlPresetsMapaUi();
    expect(h).toContain('class="presets-mapa-rotulo"');
    expect(h).toContain("presets-mapa-temas");
    expect(h).toContain('aria-label="Atalhos de visualização"');
    expect(h).toContain("data-preset=");
  });
});

describe("onboarding discreto (markup)", () => {
  it("pílula enxuta com valor tabular e fechar acessível", () => {
    const html = htmlOnboardingMapa({ frotaTotal: "133.826.984" });
    expect(html).toContain("onboarding-mapa-pilula");
    expect(html).toContain("onboarding-mapa-valor");
    expect(html).toContain("133.826.984");
    expect(html).toContain('data-onboarding-acao="fechar"');
    expect(htmlPilulaOnboarding({ frotaTotal: "10" })).toContain(
      "onboarding-mapa-valor",
    );
  });
});

describe("período: ARIA e tipografia tabular no rótulo", () => {
  const meses = ["2013-12", "2024-12", "2026-10"] as const;

  it("mês por extenso e aria-valuetext em português", () => {
    expect(mesPorExtenso("2026-10")).toBe("Outubro de 2026");
    expect(textoAriaValorPeriodo(PERIODO_ATUAL, meses)).toBe("Outubro de 2026");
    expect(atributosAriaSlider(PERIODO_ATUAL, meses)["aria-label"]).toBe(
      ARIA_SLIDER,
    );
  });

  it("CSS do período marca output com tabular-nums", () => {
    expect(css).toMatch(
      /#lt-rotulo[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
  });
});
