/**
 * CSS moderno dos presets rápidos e da dica de onboarding do mapa.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = () =>
  readFileSync(new URL("./presets-mapa-moderno.css", import.meta.url), "utf8");
const presetsUi = () =>
  readFileSync(new URL("./presets-mapa-ui.ts", import.meta.url), "utf8");
const onboardingUi = () =>
  readFileSync(new URL("./onboarding-mapa-ui.ts", import.meta.url), "utf8");
const main = () => readFileSync(new URL("./main.ts", import.meta.url), "utf8");
const style = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");

describe("presets-mapa-moderno.css (isolamento)", () => {
  it("é importado pelas UIs de presets/onboarding, não por main/style", () => {
    expect(presetsUi()).toContain('import "./presets-mapa-moderno.css"');
    expect(onboardingUi()).toContain('import "./presets-mapa-moderno.css"');
    expect(main()).not.toContain('import "./presets-mapa-moderno.css"');
    expect(style()).not.toContain("presets-mapa-moderno");
  });
});

describe("presets-mapa-moderno.css (a11y / contraste / responsivo)", () => {
  it("marca estado ativo com aria-pressed e anel :focus-visible", () => {
    const texto = css();
    expect(texto).toContain('.presets-mapa-grupo[aria-pressed="true"]');
    expect(texto).toContain('.preset-mapa[aria-pressed="true"]');
    expect(texto).toContain(":focus-visible");
    expect(texto).toMatch(
      /\.preset-mapa:focus-visible[\s\S]*?outline:\s*2px solid/s,
    );
    expect(texto).toMatch(
      /\.presets-mapa-grupo\[aria-pressed="true"\][\s\S]*?color:\s*var\(--cor-link\)/s,
    );
    expect(texto).toMatch(
      /\.onboarding-mapa \.onboarding-mapa-fechar:focus-visible/s,
    );
  });

  it("cobre modo escuro, mobile 360px, reduced-motion e print", () => {
    const texto = css();
    expect(texto).toContain('data-tema="escuro"');
    expect(texto).toMatch(
      /data-tema="escuro"[\s\S]*?\.presets-mapa-grupo\[aria-pressed="true"\]/s,
    );
    expect(texto).toMatch(
      /data-tema="escuro"[\s\S]*?\.preset-mapa\[aria-pressed="true"\]/s,
    );
    expect(texto).toContain("@media (max-width: 360px)");
    expect(texto).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.presets-mapa[\s\S]*?overflow-x:\s*clip/s,
    );
    expect(texto).toContain("@media (prefers-reduced-motion: reduce)");
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.preset-mapa[\s\S]*?transition:\s*none/s,
    );
    expect(texto).toMatch(/@media print[\s\S]*?\.presets-mapa/s);
    expect(texto).toMatch(/@media print[\s\S]*?\.onboarding-mapa/s);
    expect(texto).toMatch(
      /@media print[\s\S]*?\.presets-mapa[\s\S]*?display:\s*none\s*!important/s,
    );
  });
});
