import { describe, expect, it, vi } from "vitest";
import { botaoImprimir, ligarBotoesImprimir } from "./imprimir";

describe("botaoImprimir", () => {
  it("monta o markup padrão com ícone e data-imprimir", () => {
    const h = botaoImprimir();
    expect(h).toContain('type="button"');
    expect(h).toContain("btn-imprimir");
    expect(h).toContain("copiar-link");
    expect(h).toContain("data-imprimir");
    expect(h).toContain('title="Imprimir ou salvar em PDF (A4)"');
    expect(h).toContain("Imprimir / PDF");
    expect(h).toContain("<svg");
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain("imprimir-icone");
  });

  it("escapa o rótulo customizado", () => {
    const h = botaoImprimir('A <B> & "C"');
    expect(h).toContain("A &lt;B&gt; &amp; &quot;C&quot;");
    expect(h).not.toContain("<B>");
  });
});

/** Raiz mínima para testar a delegação sem jsdom/happy-dom. */
function raizFalsa(): {
  raiz: ParentNode;
  disparar(alvo: Element | null): void;
} {
  const ouvintes = new Set<EventListener>();
  const raiz = {
    addEventListener(_tipo: string, fn: EventListener) {
      ouvintes.add(fn);
    },
    removeEventListener(_tipo: string, fn: EventListener) {
      ouvintes.delete(fn);
    },
  } as unknown as ParentNode;
  return {
    raiz,
    disparar(alvo) {
      const ev = { target: alvo } as unknown as Event;
      for (const fn of [...ouvintes]) fn(ev);
    },
  };
}

function alvoComImprimir(temBotao: boolean): Element {
  const botao = temBotao ? ({} as Element) : null;
  return {
    closest(sel: string) {
      return sel === "[data-imprimir]" ? botao : null;
    },
  } as unknown as Element;
}

describe("ligarBotoesImprimir", () => {
  it("dispara ao clicar no botão ou no ícone interno", () => {
    const { raiz, disparar } = raizFalsa();
    const imprimir = vi.fn();
    const limpar = ligarBotoesImprimir(raiz, imprimir);

    // Clique no próprio botão.
    disparar(alvoComImprimir(true));
    expect(imprimir).toHaveBeenCalledTimes(1);

    // Clique no SVG interno (closest sobe até [data-imprimir]).
    disparar(alvoComImprimir(true));
    expect(imprimir).toHaveBeenCalledTimes(2);

    // Clique em elemento sem data-imprimir.
    disparar(alvoComImprimir(false));
    expect(imprimir).toHaveBeenCalledTimes(2);

    limpar();
    disparar(alvoComImprimir(true));
    expect(imprimir).toHaveBeenCalledTimes(2);
  });

  it("ignora cliques fora de [data-imprimir]", () => {
    const { raiz, disparar } = raizFalsa();
    const imprimir = vi.fn();
    const limpar = ligarBotoesImprimir(raiz, imprimir);
    disparar({
      closest: () => null,
    } as unknown as Element);
    expect(imprimir).not.toHaveBeenCalled();
    limpar();
  });
});
