/**
 * CSS/HTML moderno das ações secundárias de compartilhamento e exportação.
 * Isolamento do CSS + comportamento observável (feedback / a11y).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ATTR_FEEDBACK_ERRO,
  ATTR_FEEDBACK_OK,
  TEMPO_AVISO_MS,
  TEXTO_COPIADO,
  TEXTO_FALHOU,
  botaoCopiarLink,
  mostrarFeedbackAcao,
} from "./copiar-link";
import { botaoCopiarResumo } from "./copiar-resumo";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/acoes-compartilhar-ux-moderno.css");
const compartilhar = ler("src/compartilhar.ts");
const copiarLink = ler("src/copiar-link.ts");
const copiarResumo = ler("src/copiar-resumo.ts");
const csvBotao = ler("src/csv-botao.ts");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");

describe("acoes-compartilhar-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não por style.css / main.ts", () => {
    expect(compartilhar).toContain(
      'import "./acoes-compartilhar-ux-moderno.css"',
    );
    expect(copiarLink).toContain(
      'import "./acoes-compartilhar-ux-moderno.css"',
    );
    expect(copiarResumo).toContain(
      'import "./acoes-compartilhar-ux-moderno.css"',
    );
    expect(csvBotao).toContain('import "./acoes-compartilhar-ux-moderno.css"');
    expect(styleCss).not.toContain("acoes-compartilhar-ux-moderno");
    expect(mainTs).not.toContain("acoes-compartilhar-ux-moderno");
    expect(compartilhar).not.toContain('import "./style.css"');
    expect(copiarLink).not.toContain('import "./style.css"');
    expect(copiarResumo).not.toContain('import "./style.css"');
    expect(csvBotao).not.toContain('import "./style.css"');
  });

  it("cobre ações, feedback, foco, escuro, 360px, motion e print", () => {
    expect(css).toContain("[data-copiar-link]");
    expect(css).toContain("[data-copiar-resumo]");
    expect(css).toContain("[data-baixar-csv]");
    expect(css).toContain(".copiar-link-area");
    expect(css).toContain(".salvar-imagem");
    expect(css).toContain(".copiar-imagem-mapa");
    expect(css).toContain("[data-cartao-imagem]");
    expect(css).toContain("[data-ok]");
    expect(css).toContain("[data-erro]");
    expect(css).toContain('[aria-busy="true"]');
    expect(css).toContain(":focus-visible");
    expect(css).toContain(":active");
    expect(css).toContain("--acx-ok");
    expect(css).toContain("--acx-erro");
    expect(css).toContain("--acx-anel");
    expect(css).toContain("--acx-borda");
    expect(css).toContain("--acx-ok-bg");
    expect(css).toContain("--acx-erro-bg");
    expect(css).toContain("--acx-altura");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/border:\s*1px solid\s+var\(--acx-borda\)/);
    expect(css).toMatch(/align-items:\s*center/);
    expect(css).toMatch(/flex:\s*none/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*\[data-copiar-link\][\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\[data-baixar-csv\][\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.salvar-imagem[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\[data-cartao-imagem\][\s\S]*display:\s*none\s*!important/,
    );
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("ancora o menu Mais ações no gatilho (anchor-name + position-anchor)", () => {
    expect(css).toMatch(/@supports\s*\(\s*anchor-name:\s*--x\s*\)/);
    expect(css).toMatch(
      /\.mun-mais-trigger\s*\{[^}]*anchor-name:\s*--mun-mais/,
    );
    expect(css).toMatch(
      /\.mun-mais-menu\s*\{[^}]*position-anchor:\s*--mun-mais/,
    );
  });

  it("limita a altura do menu Mais ações no mobile acima da nav (~58px)", () => {
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)\s*\{[\s\S]*?\.mun-mais-menu:popover-open\s*\{[^}]*overscroll-behavior:\s*contain/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)\s*\{[\s\S]*?\.mun-mais-menu:popover-open\s*\{[^}]*max-height:\s*calc\(\s*100dvh\s*-\s*var\(--altura-nav-mobile,\s*58px\)\s*-[\s\S]*?safe-area-inset-bottom[\s\S]*?24px/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)\s*\{[\s\S]*?@supports\s*\(\s*anchor-name:\s*--x\s*\)\s*\{[\s\S]*?\.mun-mais-menu:popover-open\s*\{[^}]*max-height:\s*calc\(\s*100dvh\s*-\s*anchor\(bottom\)/s,
    );
  });
});

describe("markup acessível das ações secundárias", () => {
  it("Copiar link: status aria-live atomic + title/aria-label", () => {
    const h = botaoCopiarLink();
    expect(h).toContain("data-copiar-link");
    expect(h).toContain('role="status"');
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('aria-atomic="true"');
    expect(h).toContain("data-copiar-status");
    expect(h).toMatch(/aria-label="[^"]+"/);
    expect(h).toMatch(/title="[^"]+"/);
  });

  it("Copiar resumo: status aria-live atomic e data-copiar-resumo", () => {
    const h = botaoCopiarResumo();
    expect(h).toContain("data-copiar-resumo");
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('aria-atomic="true"');
    expect(h).toContain("data-copiar-status");
  });
});

describe("mostrarFeedbackAcao (compartilhar / copiar)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function botaoFake() {
    const attrs: Record<string, string> = {};
    const status = { textContent: "" };
    return {
      attrs,
      status,
      setAttribute(nome: string, valor: string) {
        attrs[nome] = valor;
      },
      removeAttribute(nome: string) {
        delete attrs[nome];
      },
      getAttribute(nome: string) {
        return attrs[nome] ?? null;
      },
      parentElement: {
        querySelector: () => status,
      },
    } as unknown as Element & {
      attrs: Record<string, string>;
      status: { textContent: string };
    };
  }

  it("marca data-ok, anuncia e limpa sem alterar o texto do botão", () => {
    vi.useFakeTimers();
    const botao = botaoFake();
    const rotuloAntes = "Copiar link";
    (botao as { textContent?: string }).textContent = rotuloAntes;
    mostrarFeedbackAcao(botao, true, TEXTO_COPIADO);
    expect(botao.attrs[ATTR_FEEDBACK_OK]).toBe("");
    expect(botao.attrs[ATTR_FEEDBACK_ERRO]).toBeUndefined();
    expect(botao.status.textContent).toBe(TEXTO_COPIADO);
    expect((botao as { textContent?: string }).textContent).toBe(rotuloAntes);
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(botao.attrs[ATTR_FEEDBACK_OK]).toBeUndefined();
    expect(botao.status.textContent).toBe("");
  });

  it("marca data-erro e anuncia falha de forma acessível", () => {
    vi.useFakeTimers();
    const botao = botaoFake();
    mostrarFeedbackAcao(botao, false, TEXTO_FALHOU);
    expect(botao.attrs[ATTR_FEEDBACK_ERRO]).toBe("");
    expect(botao.attrs[ATTR_FEEDBACK_OK]).toBeUndefined();
    expect(botao.status.textContent).toBe(TEXTO_FALHOU);
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(botao.attrs[ATTR_FEEDBACK_ERRO]).toBeUndefined();
  });
});

describe("comportamento nos módulos tocados", () => {
  it("ligarCopiarLink usa aria-busy e feedback data-ok/data-erro", () => {
    expect(copiarLink).toContain('setAttribute("aria-busy", "true")');
    expect(copiarLink).toContain('removeAttribute("aria-busy")');
    expect(copiarLink).toContain("mostrarFeedbackAcao");
    expect(copiarLink).toContain("ATTR_FEEDBACK_OK");
  });

  it("csv-botao marca aria-busy durante o download", () => {
    expect(csvBotao).toContain('setAttribute("aria-busy", "true")');
    expect(csvBotao).toContain('removeAttribute("aria-busy")');
    expect(csvBotao).toContain("mostrarFeedbackCsv");
  });

  it("copiar-resumo reutiliza feedback e marca aria-busy no clique", () => {
    expect(copiarResumo).toContain("mostrarFeedbackAcao");
    expect(copiarResumo).toContain('setAttribute("aria-busy", "true")');
    expect(copiarResumo).toContain('removeAttribute("aria-busy")');
  });
});
