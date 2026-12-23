/**
 * CSS moderno das ações secundárias Baixar CSV / Copiar resumo.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(raiz, "src/acoes-dados-moderno.css"), "utf8");
const csvBotao = readFileSync(join(raiz, "src/csv-botao.ts"), "utf8");
const copiarResumo = readFileSync(join(raiz, "src/copiar-resumo.ts"), "utf8");
const copiarPaginas = readFileSync(
  join(raiz, "src/copiar-resumo-paginas.ts"),
  "utf8",
);
const styleCss = readFileSync(join(raiz, "src/style.css"), "utf8");
const mainTs = readFileSync(join(raiz, "src/main.ts"), "utf8");

describe("acoes-dados-moderno.css", () => {
  it("é importado pelos módulos de CSV/resumo e não por style.css/main.ts", () => {
    expect(csvBotao).toContain('import "./acoes-dados-moderno.css"');
    expect(copiarResumo).toContain('import "./acoes-dados-moderno.css"');
    expect(copiarPaginas).toContain('import "./acoes-dados-moderno.css"');
    expect(styleCss).not.toContain("acoes-dados-moderno");
    expect(mainTs).not.toContain("acoes-dados-moderno");
    expect(csvBotao).not.toContain('import "./style.css"');
    expect(copiarResumo).not.toContain('import "./style.css"');
    expect(copiarPaginas).not.toContain('import "./style.css"');
  });

  it("cobre foco, feedback, 360px, tema escuro, reduced-motion e print", () => {
    expect(css).toContain("[data-baixar-csv]:focus-visible");
    expect(css).toContain("[data-copiar-resumo]:focus-visible");
    expect(css).toContain("[data-ok]");
    expect(css).toContain("[data-erro]");
    expect(css).toContain("--ad-ok");
    expect(css).toContain("--ad-erro");
    expect(css).toContain("--ad-anel");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("white-space: normal");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*\[data-baixar-csv\][\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\[data-copiar-resumo\][\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("var(--cor-positivo");
    expect(css).toContain("var(--cor-negativo");
    expect(css).toContain("var(--cor-texto-suave");
  });

  it("não importa o monolito nem o design-system global", () => {
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });
});
