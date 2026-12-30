/**
 * Feedback acessível do Baixar CSV (sem montar páginas inteiras).
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEMPO_AVISO_MS } from "./copiar-link";
import {
  ATTR_CSV_ERRO,
  ATTR_CSV_OK,
  TEXTO_CSV_EXPORTADO,
  TEXTO_CSV_INDISPONIVEL,
  botaoCsvAtivo,
  mostrarFeedbackCsv,
} from "./csv-botao";

const modulo = readFileSync(new URL("./csv-botao.ts", import.meta.url), "utf8");

describe("csv-botao — isolamento e textos", () => {
  it("importa CSS moderno e não toca style.css", () => {
    expect(modulo).toContain('import "./acoes-dados-moderno.css"');
    expect(modulo).toContain('import "./acoes-compartilhar-ux-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
  });

  it("mantém textos de feedback em português", () => {
    expect(TEXTO_CSV_EXPORTADO).toBe("CSV baixado");
    expect(TEXTO_CSV_INDISPONIVEL).toBe("CSV indisponível nesta página");
    expect(ATTR_CSV_OK).toBe("data-ok");
    expect(ATTR_CSV_ERRO).toBe("data-erro");
  });
});

describe("botaoCsvAtivo", () => {
  it("prioriza o activeElement com data-baixar-csv", () => {
    const botao = { matches: (sel: string) => sel === "[data-baixar-csv]" };
    const doc = {
      activeElement: botao,
      querySelector: () => null,
    } as unknown as Document;
    expect(botaoCsvAtivo(doc)).toBe(botao);
  });

  it("cai no botão disabled quando não há activeElement CSV", () => {
    const disabled = { id: "csv-disabled" };
    const doc = {
      activeElement: null,
      querySelector: (sel: string) =>
        sel === "[data-baixar-csv][disabled]" ? disabled : null,
    } as unknown as Document;
    expect(botaoCsvAtivo(doc)).toBe(disabled);
  });
});

describe("mostrarFeedbackCsv", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function botaoFake() {
    const attrs: Record<string, string> = {};
    return {
      attrs,
      setAttribute(nome: string, valor: string) {
        attrs[nome] = valor;
      },
      removeAttribute(nome: string) {
        delete attrs[nome];
      },
      getAttribute(nome: string) {
        return attrs[nome] ?? null;
      },
    } as unknown as Element & { attrs: Record<string, string> };
  }

  function docAvisoFake() {
    const nos = new Map<
      string,
      {
        id: string;
        className: string;
        textContent: string;
        attrs: Record<string, string>;
        setAttribute(n: string, v: string): void;
        getAttribute(n: string): string | null;
      }
    >();
    return {
      nos,
      doc: {
        getElementById(id: string) {
          return nos.get(id) ?? null;
        },
        createElement() {
          const no = {
            id: "",
            className: "",
            textContent: "",
            attrs: {} as Record<string, string>,
            setAttribute(n: string, v: string) {
              no.attrs[n] = v;
            },
            getAttribute(n: string) {
              return no.attrs[n] ?? null;
            },
          };
          return no;
        },
        body: {
          appendChild(no: { id: string }) {
            if (no.id) nos.set(no.id, no as never);
            return no;
          },
        },
      } as unknown as Document,
    };
  }

  it("marca data-ok no sucesso sem anúncio discreto extra", () => {
    vi.useFakeTimers();
    const botao = botaoFake();
    const { doc, nos } = docAvisoFake();
    mostrarFeedbackCsv(botao, true, doc);
    expect(botao.attrs[ATTR_CSV_OK]).toBe("");
    expect(nos.size).toBe(0);
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(botao.attrs[ATTR_CSV_OK]).toBeUndefined();
  });

  it("marca data-erro e anuncia indisponibilidade sem mover o foco", () => {
    vi.useFakeTimers();
    const botao = botaoFake();
    const { doc, nos } = docAvisoFake();
    mostrarFeedbackCsv(botao, false, doc);
    expect(botao.attrs[ATTR_CSV_ERRO]).toBe("");
    const status = nos.get("qc-copiar-link-aviso")!;
    expect(status.className).toBe("sr-only");
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe(TEXTO_CSV_INDISPONIVEL);
    vi.advanceTimersByTime(TEMPO_AVISO_MS);
    expect(botao.attrs[ATTR_CSV_ERRO]).toBeUndefined();
  });

  it("aceita botao null e ainda anuncia falha", () => {
    const { doc, nos } = docAvisoFake();
    expect(() => mostrarFeedbackCsv(null, false, doc)).not.toThrow();
    expect(nos.get("qc-copiar-link-aviso")?.textContent).toBe(
      TEXTO_CSV_INDISPONIVEL,
    );
  });
});
