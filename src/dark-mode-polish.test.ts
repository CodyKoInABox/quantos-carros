/**
 * Polimento do modo escuro — arquivo dedicado importado por tema.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

describe("dark-mode-polish.css", () => {
  const css = ler("./dark-mode-polish.css");
  const tema = ler("./tema.ts");
  const style = ler("./style.css");
  const main = ler("./main.ts");

  it("é importado por tema.ts e não por style.css / main.ts", () => {
    expect(tema).toContain('import "./dark-mode-polish.css"');
    expect(style).not.toContain("dark-mode-polish");
    expect(main).not.toContain("dark-mode-polish");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("escopo só em data-tema=escuro (sem vazamento no claro)", () => {
    expect(css).toContain(':root[data-tema="escuro"]');
    expect(css).toContain('html[data-tema="escuro"]');
    // Regras de UI usam o prefixo escuro — não há bloco :root “solto” de UI.
    expect(css).toMatch(
      /html\[data-tema="escuro"\] body\.em-pagina[\s\S]*\.tabela thead th/,
    );
  });

  it("reforça tokens de superfície, borda hairline e texto suave", () => {
    expect(css).toMatch(/--cor-texto-suave:\s*#a3b1c2/);
    expect(css).toMatch(/--cor-superficie:\s*#151c2c/);
    expect(css).toMatch(/--cor-borda:\s*rgba\(255,\s*255,\s*255,\s*0\.16\)/);
    expect(css).toMatch(
      /--ds-card-borda:\s*rgba\(255,\s*255,\s*255,\s*0\.16\)/,
    );
    expect(css).toContain("--dmp-hover-linha");
    expect(css).toContain("--dmp-zebra");
    expect(css).toContain("--dmp-ativo-fundo");
    expect(css).toContain("--dmp-foco-anel");
    expect(css).toContain("--dmp-foco-halo");
  });

  it("pares reforçados passam WCAG AA normal", () => {
    const pares = [
      { id: "texto-fundo", frente: "#f1f5f9", fundo: "#0b1120" },
      { id: "suave-fundo", frente: "#a3b1c2", fundo: "#0b1120" },
      { id: "suave-superficie", frente: "#a3b1c2", fundo: "#151c2c" },
      { id: "link-fundo", frente: "#60a5fa", fundo: "#0b1120" },
      { id: "sobre-acento", frente: "#ffffff", fundo: "#2563eb" },
      { id: "eixo-svg", frente: "#cbd5e1", fundo: "#0b1120" },
    ] as const;
    for (const par of pares) {
      const r = razaoContraste(par.frente, par.fundo);
      expect(r, par.id).not.toBeNull();
      expect(r!, par.id).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
    }
  });

  it("cobre superfícies elevadas, abas ativas, zebra/hover e gráficos", () => {
    expect(css).toContain(".rm-filtros-corpo");
    expect(css).toContain(".rm-mais-acoes-menu");
    expect(css).toContain(".mun-mais-menu");
    expect(css).toContain(".filtro-limpar");
    expect(css).toContain(".aba-ranking.aba-ativa");
    expect(css).toContain(".lug-pilula.atual");
    expect(css).toContain('.preset-chip[aria-pressed="true"]');
    expect(css).toContain(".exc-tipo-seg");
    expect(css).toContain(".rm-tabela tbody tr:hover > td");
    expect(css).toContain("tbody tr:nth-child(even)");
    expect(css).toContain(".ev-grade");
    expect(css).toContain(".ev-rotulo-y");
    expect(css).toContain(".ev-tabela summary");
  });

  it("define bordas 1px e anéis de foco suaves em campos", () => {
    expect(css).toMatch(
      /\.mun-kpis > div[\s\S]*border:\s*1px solid var\(--ds-card-borda\)/,
    );
    expect(css).toMatch(
      /body\.em-pagina select[\s\S]*border:\s*1px solid var\(--cor-borda-forte\)/,
    );
    expect(css).toContain("select:focus-visible");
    expect(css).toContain("textarea:focus-visible");
    expect(css).toContain("outline: 2px solid var(--dmp-foco-anel)");
    expect(css).toContain("0 0 0 3px var(--dmp-foco-halo)");
  });

  it("dialog.busca-global no escuro interno: border-box sem estouro mobile", () => {
    expect(css).toMatch(
      /html\[data-tema="escuro"\] body\.em-pagina dialog\.busca-global[\s\S]*?box-sizing:\s*border-box/,
    );
    // Sem shorthand border: 1px que reintroduza laterais sobre o mobile.
    expect(css).not.toMatch(
      /html\[data-tema="escuro"\] body\.em-pagina[\s\S]*?\.busca-global\s*\{[^}]*border:\s*1px solid/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*430px\)[\s\S]*?html\[data-tema="escuro"\] body\.em-pagina dialog\.busca-global[\s\S]*?box-sizing:\s*border-box[\s\S]*?max-width:\s*100vw[\s\S]*?width:\s*100%[\s\S]*?border-left:\s*0[\s\S]*?border-right:\s*0/,
    );
  });

  it("mantém botão primário branco mesmo com data-voltar / a:link", () => {
    expect(css).toContain("a.mun-acao-destaque[data-voltar]");
    expect(css).toContain(
      "a[data-voltar]:not(.mun-acao-destaque):not(.rm-link-primario)",
    );
    expect(css).toMatch(
      /\[data-tema="escuro"\] \.cartouf\.cartouf[\s\S]*--cartouf-n6-bg:\s*#1d4ed8/,
    );
    expect(css).toContain("li.mun-ctx-barra-item");
    expect(css).toContain(".mun-ctx-barra-trilha");
  });

  it("não altera impressão para fundo escuro no papel", () => {
    expect(css).toMatch(
      /@media print[\s\S]*data-tema="escuro"[\s\S]*--cor-superficie:\s*#ffffff/,
    );
    expect(css).toMatch(/@media print[\s\S]*--dmp-zebra:\s*transparent/);
  });
});
