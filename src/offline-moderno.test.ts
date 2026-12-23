/**
 * CSS/HTML moderno do banner offline e do estado de erro de rede.
 * Arquivo isolado — não edita style.css.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  MENSAGEM_ERRO_REDE,
  ROTULO_TENTAR_NOVAMENTE,
  markupErroRede,
} from "./erro-rede";
import {
  ROTULO_DISPENSAR,
  TEXTO_OFFLINE,
  TEXTO_ONLINE,
  markupOfflineBanner,
} from "./offline-banner";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(raiz, "src/offline-moderno.css"), "utf8");
const offlineModulo = readFileSync(join(raiz, "src/offline-banner.ts"), "utf8");
const erroModulo = readFileSync(join(raiz, "src/erro-rede.ts"), "utf8");
const styleCss = readFileSync(join(raiz, "src/style.css"), "utf8");

describe("offline-moderno.css", () => {
  it("é importado pelos módulos de offline/erro e não por style.css", () => {
    expect(offlineModulo).toContain('import "./offline-moderno.css"');
    expect(erroModulo).toContain('import "./offline-moderno.css"');
    expect(styleCss).not.toContain("offline-moderno");
    expect(offlineModulo).not.toContain('import "./style.css"');
    expect(erroModulo).not.toContain('import "./style.css"');
  });

  it("cobre banner offline: indicador, contraste claro/escuro e nav mobile", () => {
    expect(css).toContain(".qc-offline-banner");
    expect(css).toContain(".qc-offline-banner::before");
    expect(css).toContain(".qc-offline-banner--online");
    expect(css).toContain(".qc-offline-banner-texto");
    expect(css).toContain(".qc-offline-banner-fechar");
    expect(css).toContain("--altura-nav-mobile");
    expect(css).toContain("safe-area-inset-bottom");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("var(--cor-texto");
    expect(css).toContain("var(--cor-positivo");
  });

  it("cobre erro-rede: mensagem acolhedora, retry 44px e tema escuro", () => {
    expect(css).toContain(".erro-rede");
    expect(css).toContain(".erro-rede::before");
    expect(css).toContain(".erro-rede-mensagem");
    expect(css).toContain(".erro-rede-detalhe");
    expect(css).toContain(".erro-rede-retry");
    expect(css).toMatch(/\.erro-rede-retry\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toMatch(/\.erro-rede-retry\s*\{[^}]*min-width:\s*44px/s);
    expect(css).toContain("var(--cor-acento");
    expect(css).toContain("var(--cor-foco");
    expect(css).toMatch(/@media print[\s\S]*?\.erro-rede-retry/);
  });
});

describe("markup acessível offline / erro", () => {
  it("banner expõe status polite e dispensar acessível", () => {
    const html = markupOfflineBanner();
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain(`aria-label="${ROTULO_DISPENSAR}"`);
    expect(TEXTO_OFFLINE.length).toBeGreaterThan(12);
    expect(TEXTO_ONLINE.length).toBeGreaterThan(8);
  });

  it("erro de rede expõe alert assertive e botão Tentar novamente", () => {
    const html = markupErroRede();
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-live="assertive"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain(MENSAGEM_ERRO_REDE);
    expect(html).toContain(ROTULO_TENTAR_NOVAMENTE);
    expect(html).toContain(`aria-label="${ROTULO_TENTAR_NOVAMENTE}"`);
    expect(MENSAGEM_ERRO_REDE).toMatch(/conexão|tente de novo/i);
  });
});
