/**
 * Polimento de feedback (toasts, skeletons, vazios) alinhado ao design-system.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

describe("feedback-moderno.css", () => {
  const css = ler("./feedback-moderno.css");
  const toast = ler("./toast.ts");
  const skeleton = ler("./skeleton.ts");

  it("é importado por toast.ts e skeleton.ts depois de feedback-ui.css", () => {
    expect(toast).toContain('import "./feedback-ui.css"');
    expect(toast).toContain('import "./feedback-moderno.css"');
    expect(toast.indexOf('import "./feedback-moderno.css"')).toBeGreaterThan(
      toast.indexOf('import "./feedback-ui.css"'),
    );
    expect(skeleton).toContain('import "./feedback-ui.css"');
    expect(skeleton).toContain('import "./feedback-moderno.css"');
    expect(skeleton.indexOf('import "./feedback-moderno.css"')).toBeGreaterThan(
      skeleton.indexOf('import "./feedback-ui.css"'),
    );
  });

  it("não importa o monolito nem o design-system global", () => {
    expect(toast).not.toContain('import "./style.css"');
    expect(skeleton).not.toContain('import "./style.css"');
    expect(toast).not.toContain('import "./design-system.css"');
    expect(skeleton).not.toContain('import "./design-system.css"');
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("usa tokens do design-system em skeletons, toasts e vazios", () => {
    expect(css).toContain("--ds-card-borda");
    expect(css).toContain("--ds-card-sombra");
    expect(css).toContain("--ds-card-bg");
    expect(css).toContain("--ds-controle-raio");
    expect(css).toContain(".esqueleto-osso");
    expect(css).toContain(".qc-toast");
    expect(css).toContain(".qc-estado-vazio");
  });

  it("desliga shimmer e transições com prefers-reduced-motion", () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*esqueleto-osso[\s\S]*animation:\s*none/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.qc-toast[\s\S]*transition:\s*none/,
    );
  });

  it("esconde toasts na impressão e reforça folga da bottom bar no mobile", () => {
    expect(css).toMatch(/@media print[\s\S]*\.qc-toast-regiao/);
    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*--altura-nav-mobile/,
    );
  });

  it("refina tema escuro de toast e estado vazio", () => {
    expect(css).toContain(':root[data-tema="escuro"] .qc-toast');
    expect(css).toContain(':root[data-tema="escuro"] .esqueleto');
    expect(css).toContain(':root[data-tema="escuro"] .qc-estado-vazio');
  });
});
