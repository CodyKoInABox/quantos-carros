import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  definirEstadoBotaoCartaoPng,
  TEXTO_ERRO_CARTAO_IMAGEM,
  TEXTO_GERANDO_CARTAO,
} from "./cartao-png-estado";
import {
  botaoCartaoImagem,
  ligarCartaoImagem,
  TEMPO_ERRO_CARTAO_IMAGEM_MS,
  TEMPO_FEEDBACK_CARTAO_IMAGEM_MS,
  TEXTO_BOTAO_CARTAO_IMAGEM,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COMPARTILHADA,
  TITLE_CARTAO_IMAGEM,
} from "./cartao-imagem-botao";
import { aplicarFeedbackBotaoCartao } from "./cartao-png-estado";
import {
  ARIA_BAIXAR_CARTAO,
  ARIA_COPIAR_CARTAO,
  botaoBaixarCartao,
  botaoCopiarCartao,
  botaoSoBaixarCartao,
  TEMPO_FEEDBACK_CARTAO_MS,
  TEXTO_BOTAO_CARTAO,
  TEXTO_BOTAO_COPIAR_CARTAO,
  TEXTO_CARTAO_BAIXADO,
  TEXTO_ERRO_BAIXAR_CARTAO,
  TEXTO_ERRO_COPIAR_CARTAO,
  TEXTO_IMAGEM_COPIADA,
} from "./cartao-resumo-botao";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(raiz, "src/cartao-png-ui-moderno.css"), "utf8");
const botaoImagem = readFileSync(
  join(raiz, "src/cartao-imagem-botao.ts"),
  "utf8",
);
const botaoResumo = readFileSync(
  join(raiz, "src/cartao-resumo-botao.ts"),
  "utf8",
);
const resumoPng = readFileSync(join(raiz, "src/cartao-resumo-png.ts"), "utf8");
const estadoFonte = readFileSync(
  join(raiz, "src/cartao-png-estado.ts"),
  "utf8",
);
const clipboard = readFileSync(join(raiz, "src/cartao-clipboard.ts"), "utf8");
const cartaoImagem = readFileSync(join(raiz, "src/cartao-imagem.ts"), "utf8");
const style = readFileSync(join(raiz, "src/style.css"), "utf8");
const main = readFileSync(join(raiz, "src/main.ts"), "utf8");

describe("isolamento CSS / módulos", () => {
  it("importa CSS dedicado e não toca style.css / main.ts", () => {
    expect(botaoImagem).toContain('import "./cartao-png-ui-moderno.css"');
    expect(resumoPng).toContain('import "./cartao-png-ui-moderno.css"');
    expect(clipboard).toContain('import "./cartao-png-ui-moderno.css"');
    expect(cartaoImagem).toContain('import "./cartao-png-ui-moderno.css"');
    // cartao-resumo-botao entra no index via main — CSS só nos módulos lazy.
    expect(botaoResumo).not.toContain('import "./cartao-png-ui-moderno.css"');
    expect(botaoResumo).not.toContain("cartao-png-estado");
    expect(main).not.toContain("cartao-png-ui-moderno");
    expect(style).not.toContain("--cpng-anel");
    expect(style).not.toContain("data-cartao-png-estado");
  });

  it("CSS cobre :focus-visible, tema escuro, 360px, reduced-motion e print", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain('[data-tema="escuro"]');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
    expect(css).toContain("[data-cartao-imagem]");
    expect(css).toContain("[data-baixar-cartao]");
    expect(css).toContain("[data-copiar-cartao]");
    expect(css).toContain('[aria-busy="true"]');
    expect(css).toContain('data-cartao-png-estado="gerando"');
    expect(css).toContain('data-cartao-png-estado="sucesso"');
    expect(css).toContain('data-cartao-png-estado="erro"');
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("[data-cartao-png-status]");
    expect(css).toContain("--cpng-positivo");
    expect(css).toContain("--cpng-negativo");
  });
});

describe("renderização dos botões", () => {
  it("Cartão PNG expõe data-cartao-imagem, aria-label e rótulo", () => {
    const html = botaoCartaoImagem();
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain(TEXTO_BOTAO_CARTAO_IMAGEM);
    expect(html).toContain(`aria-label="${TITLE_CARTAO_IMAGEM}"`);
    expect(html).toContain(`title="${TITLE_CARTAO_IMAGEM}"`);
    expect(html).toContain("cartao-imagem");
  });

  it("Baixar + Copiar expõem aria-label, data-* e status acessível", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("data-copiar-cartao");
    expect(html).toContain(TEXTO_BOTAO_CARTAO);
    expect(html).toContain(TEXTO_BOTAO_COPIAR_CARTAO);
    expect(html).toContain(`aria-label="${ARIA_BAIXAR_CARTAO}"`);
    expect(html).toContain(`aria-label="${ARIA_COPIAR_CARTAO}"`);
    expect(html).toContain("data-cartao-png-status");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain(" · ");
    expect(botaoSoBaixarCartao()).toContain("data-baixar-cartao");
    expect(botaoCopiarCartao()).toContain("data-copiar-cartao");
  });

  it("preserva textos de feedback e tempos", () => {
    expect(TEXTO_GERANDO_CARTAO).toBe("Gerando…");
    expect(TEXTO_IMAGEM_BAIXADA).toBe("Imagem baixada");
    expect(TEXTO_IMAGEM_COMPARTILHADA).toBe("Imagem compartilhada");
    expect(TEXTO_CARTAO_BAIXADO).toBe("Cartão baixado");
    expect(TEXTO_IMAGEM_COPIADA).toBe("Imagem copiada");
    expect(TEXTO_ERRO_CARTAO_IMAGEM).toBe("Erro ao gerar");
    expect(TEXTO_ERRO_BAIXAR_CARTAO).toBe("Erro ao baixar");
    expect(TEXTO_ERRO_COPIAR_CARTAO).toBe("Erro ao copiar");
    expect(TEMPO_FEEDBACK_CARTAO_IMAGEM_MS).toBe(1800);
    expect(TEMPO_FEEDBACK_CARTAO_MS).toBe(1800);
    expect(TEMPO_ERRO_CARTAO_IMAGEM_MS).toBe(2500);
  });
});

/** Stub mínimo sem jsdom (padrão do repositório). */
function botaoStub(rotuloInicial: string, comStatus = true) {
  const attrs = new Map<string, string>();
  const dataset: Record<string, string> = {};
  const listeners = new Map<string, Set<(ev?: Event) => void>>();
  const status = comStatus
    ? ({ textContent: "" } as { textContent: string })
    : null;

  const botao = {
    disabled: false,
    textContent: rotuloInicial,
    dataset,
    setAttribute(k: string, v: string) {
      attrs.set(k, v);
    },
    removeAttribute(k: string) {
      attrs.delete(k);
      if (k === "data-cartao-png-estado") delete dataset.cartaoPngEstado;
    },
    getAttribute(k: string) {
      return attrs.get(k) ?? null;
    },
    hasAttribute(k: string) {
      return attrs.has(k);
    },
    closest() {
      return {
        querySelector(sel: string) {
          return sel === "[data-cartao-png-status]" ? status : null;
        },
      };
    },
    addEventListener(tipo: string, fn: (ev?: Event) => void) {
      if (!listeners.has(tipo)) listeners.set(tipo, new Set());
      listeners.get(tipo)!.add(fn);
    },
    click() {
      for (const fn of listeners.get("click") ?? []) fn();
    },
  };

  // Espelha dataset.cartaoPngEstado → atributo data-cartao-png-estado
  Object.defineProperty(dataset, "cartaoPngEstado", {
    get() {
      return attrs.get("data-cartao-png-estado");
    },
    set(v: string) {
      attrs.set("data-cartao-png-estado", v);
    },
    configurable: true,
    enumerable: true,
  });

  return {
    botao: botao as unknown as HTMLButtonElement,
    status,
    attrs,
    dataset,
  };
}

describe("estados de carregamento / sucesso / erro", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("definirEstadoBotaoCartaoPng marca gerando com aria-busy e data-estado", () => {
    const { botao, status, attrs } = botaoStub(TEXTO_BOTAO_CARTAO);
    definirEstadoBotaoCartaoPng(botao, "gerando", TEXTO_BOTAO_CARTAO);
    expect(botao.getAttribute("aria-busy")).toBe("true");
    expect(botao.getAttribute("aria-disabled")).toBe("true");
    expect(attrs.get("data-cartao-png-estado")).toBe("gerando");
    expect(botao.textContent).toBe(TEXTO_GERANDO_CARTAO);
    expect(status?.textContent).toBe(TEXTO_GERANDO_CARTAO);
    expect(estadoFonte).toContain("data-cartao-png-estado");
  });

  it("definirEstadoBotaoCartaoPng confirma sucesso e limpa no ocioso", () => {
    const { botao, status, attrs } = botaoStub(TEXTO_BOTAO_CARTAO);
    definirEstadoBotaoCartaoPng(
      botao,
      "sucesso",
      TEXTO_BOTAO_CARTAO,
      TEXTO_CARTAO_BAIXADO,
    );
    expect(attrs.get("data-cartao-png-estado")).toBe("sucesso");
    expect(botao.textContent).toBe(TEXTO_CARTAO_BAIXADO);
    expect(status?.textContent).toBe(TEXTO_CARTAO_BAIXADO);

    definirEstadoBotaoCartaoPng(botao, "ocioso", TEXTO_BOTAO_CARTAO);
    expect(botao.hasAttribute("aria-busy")).toBe(false);
    expect(botao.hasAttribute("aria-disabled")).toBe(false);
    expect(attrs.has("data-cartao-png-estado")).toBe(false);
    expect(botao.textContent).toBe(TEXTO_BOTAO_CARTAO);
    expect(status?.textContent).toBe("");
  });

  it("definirEstadoBotaoCartaoPng marca erro", () => {
    const { botao, status, attrs } = botaoStub(TEXTO_BOTAO_COPIAR_CARTAO);
    definirEstadoBotaoCartaoPng(botao, "erro", TEXTO_BOTAO_COPIAR_CARTAO);
    expect(attrs.get("data-cartao-png-estado")).toBe("erro");
    expect(botao.textContent).toBe(TEXTO_ERRO_CARTAO_IMAGEM);
    expect(botao.getAttribute("aria-busy")).toBe("true");
    expect(status?.textContent).toBe(TEXTO_ERRO_CARTAO_IMAGEM);
  });

  it("aplicarFeedbackBotaoCartao escolhe mensagens de baixar/copiar", () => {
    const { botao } = botaoStub(TEXTO_BOTAO_CARTAO);
    aplicarFeedbackBotaoCartao(botao, "sucesso", {
      rotuloOcioso: TEXTO_BOTAO_CARTAO,
      copiar: false,
    });
    expect(botao.textContent).toBe(TEXTO_CARTAO_BAIXADO);

    aplicarFeedbackBotaoCartao(botao, "erro", {
      rotuloOcioso: TEXTO_BOTAO_COPIAR_CARTAO,
      copiar: true,
    });
    expect(botao.textContent).toBe(TEXTO_ERRO_COPIAR_CARTAO);

    aplicarFeedbackBotaoCartao(botao, "erro", {
      rotuloOcioso: TEXTO_BOTAO_CARTAO,
      copiar: false,
    });
    expect(botao.textContent).toBe(TEXTO_ERRO_BAIXAR_CARTAO);
  });

  it("ligarCartaoImagem percorre gerando → sucesso → ocioso", async () => {
    vi.useFakeTimers();
    const { botao, attrs } = botaoStub(TEXTO_BOTAO_CARTAO_IMAGEM, false);
    const container = {
      querySelector(sel: string) {
        return sel === "[data-cartao-imagem]" ? botao : null;
      },
    } as unknown as ParentNode;

    ligarCartaoImagem(container, async () => "baixado");
    botao.click();
    expect(botao.getAttribute("aria-busy")).toBe("true");
    expect(attrs.get("data-cartao-png-estado")).toBe("gerando");
    expect(botao.textContent).toBe(TEXTO_GERANDO_CARTAO);

    await vi.waitFor(() => {
      expect(attrs.get("data-cartao-png-estado")).toBe("sucesso");
      expect(botao.textContent).toBe(TEXTO_IMAGEM_BAIXADA);
    });
    await vi.advanceTimersByTimeAsync(TEMPO_FEEDBACK_CARTAO_IMAGEM_MS);
    expect(botao.textContent).toBe(TEXTO_BOTAO_CARTAO_IMAGEM);
    expect(botao.hasAttribute("aria-busy")).toBe(false);
    expect(attrs.has("data-cartao-png-estado")).toBe(false);
  });

  it("ligarCartaoImagem mostra compartilhada e restaura", async () => {
    vi.useFakeTimers();
    const { botao, attrs } = botaoStub(TEXTO_BOTAO_CARTAO_IMAGEM, false);
    const container = {
      querySelector(sel: string) {
        return sel === "[data-cartao-imagem]" ? botao : null;
      },
    } as unknown as ParentNode;

    ligarCartaoImagem(container, async () => "compartilhado");
    botao.click();
    await vi.waitFor(() => {
      expect(botao.textContent).toBe(TEXTO_IMAGEM_COMPARTILHADA);
      expect(attrs.get("data-cartao-png-estado")).toBe("sucesso");
    });
    await vi.advanceTimersByTimeAsync(TEMPO_FEEDBACK_CARTAO_IMAGEM_MS);
    expect(botao.textContent).toBe(TEXTO_BOTAO_CARTAO_IMAGEM);
  });

  it("ligarCartaoImagem em falha mostra erro e restaura", async () => {
    vi.useFakeTimers();
    const { botao, attrs } = botaoStub(TEXTO_BOTAO_CARTAO_IMAGEM, false);
    const container = {
      querySelector(sel: string) {
        return sel === "[data-cartao-imagem]" ? botao : null;
      },
    } as unknown as ParentNode;

    ligarCartaoImagem(container, async () => "falhou");
    botao.click();
    await vi.waitFor(() => {
      expect(botao.textContent).toBe(TEXTO_ERRO_CARTAO_IMAGEM);
      expect(attrs.get("data-cartao-png-estado")).toBe("erro");
    });
    await vi.advanceTimersByTimeAsync(TEMPO_ERRO_CARTAO_IMAGEM_MS);
    expect(botao.textContent).toBe(TEXTO_BOTAO_CARTAO_IMAGEM);
  });

  it("ligarCartaoImagem ignora segundo clique enquanto ocupado", async () => {
    vi.useFakeTimers();
    const { botao, attrs } = botaoStub(TEXTO_BOTAO_CARTAO_IMAGEM, false);
    const container = {
      querySelector(sel: string) {
        return sel === "[data-cartao-imagem]" ? botao : null;
      },
    } as unknown as ParentNode;

    let liberar!: () => void;
    const pendente = new Promise<"baixado">((resolve) => {
      liberar = () => resolve("baixado");
    });
    const aoClique = vi.fn(async () => pendente);
    ligarCartaoImagem(container, aoClique);
    botao.click();
    await vi.waitFor(() => expect(aoClique).toHaveBeenCalledTimes(1));
    botao.click();
    expect(aoClique).toHaveBeenCalledTimes(1);
    liberar();
    await vi.waitFor(() =>
      expect(attrs.get("data-cartao-png-estado")).toBe("sucesso"),
    );
    await vi.advanceTimersByTimeAsync(TEMPO_FEEDBACK_CARTAO_IMAGEM_MS);
  });
});
