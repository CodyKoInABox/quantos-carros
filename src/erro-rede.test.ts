import { describe, expect, it, vi } from "vitest";
import {
  MENSAGEM_ERRO_REDE,
  ROTULO_TENTAR_NOVAMENTE,
  SELETOR_BOTAO_RETRY,
  ligarErroRede,
  markupErroRede,
  markupSecaoErroRede,
  mostrarErroRede,
} from "./erro-rede";

function botaoMock(opcoes: { connected?: boolean } = {}) {
  const listeners = new Map<string, Set<EventListener>>();
  const self = {
    disabled: false,
    isConnected: opcoes.connected ?? true,
    attrs: new Map<string, string>(),
    setAttribute(nome: string, valor: string) {
      this.attrs.set(nome, valor);
    },
    removeAttribute(nome: string) {
      this.attrs.delete(nome);
    },
    getAttribute(nome: string) {
      return this.attrs.get(nome) ?? null;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!listeners.has(tipo)) listeners.set(tipo, new Set());
      listeners.get(tipo)!.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      listeners.get(tipo)?.delete(fn);
    },
    click() {
      for (const fn of [...(listeners.get("click") ?? [])]) {
        fn({ preventDefault: vi.fn() } as unknown as Event);
      }
    },
  };
  return self;
}

describe("markupErroRede", () => {
  it("renderiza mensagem padrão, role=alert assertive e botão de retry", () => {
    const html = markupErroRede();
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-live="assertive"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain("erro-rede-marca");
    expect(html).toContain("erro-rede-corpo");
    expect(html).toContain(MENSAGEM_ERRO_REDE);
    expect(html).toContain(ROTULO_TENTAR_NOVAMENTE);
    expect(html).toContain(`aria-label="${ROTULO_TENTAR_NOVAMENTE}"`);
    expect(html).toContain("data-erro-rede-retry");
    expect(html).toContain('class="erro-rede"');
    expect(MENSAGEM_ERRO_REDE).toMatch(/conexão|tente de novo/i);
  });

  it("inclui detalhe opcional e escapa HTML", () => {
    const html = markupErroRede({
      mensagem: "Falha <script>",
      detalhe: 'HTTP "503"',
      className: "extra",
    });
    expect(html).toContain("Falha &lt;script&gt;");
    expect(html).toContain("HTTP &quot;503&quot;");
    expect(html).toContain("erro-rede extra");
    expect(html).not.toContain("<script>");
  });

  it("markupSecaoErroRede envolve título e erro", () => {
    const html = markupSecaoErroRede("Marcas e modelos", { heading: "h2" });
    expect(html).toContain("<h2>Marcas e modelos</h2>");
    expect(html).toContain("data-erro-rede-retry");
    expect(html).toContain('<section class="secao">');
  });
});

describe("ligarErroRede / mostrarErroRede", () => {
  it("dispara o callback de retry ao clicar", async () => {
    const botao = botaoMock();
    const raiz = {
      querySelector(sel: string) {
        return sel === SELETOR_BOTAO_RETRY ? botao : null;
      },
    } as unknown as ParentNode;
    const aoTentar = vi.fn();
    ligarErroRede(raiz, aoTentar);
    botao.click();
    await Promise.resolve();
    expect(aoTentar).toHaveBeenCalledTimes(1);
  });

  it("evita clique concorrente enquanto recarrega", async () => {
    const botao = botaoMock();
    let resolver!: () => void;
    const pendente = new Promise<void>((r) => {
      resolver = r;
    });
    const aoTentar = vi.fn(() => pendente);
    const raiz = {
      querySelector(sel: string) {
        return sel === SELETOR_BOTAO_RETRY ? botao : null;
      },
    } as unknown as ParentNode;

    ligarErroRede(raiz, aoTentar);
    botao.click();
    botao.click();
    botao.click();
    expect(aoTentar).toHaveBeenCalledTimes(1);
    expect(botao.disabled).toBe(true);
    expect(botao.getAttribute("aria-busy")).toBe("true");

    resolver();
    await pendente;
    await Promise.resolve();
    expect(botao.disabled).toBe(false);
    expect(botao.getAttribute("aria-busy")).toBe(null);
  });

  it("mostrarErroRede injeta markup e liga o botão", async () => {
    const botao = botaoMock();
    let html = "";
    const el = {
      set innerHTML(v: string) {
        html = v;
      },
      get innerHTML() {
        return html;
      },
      querySelector(sel: string) {
        return sel === SELETOR_BOTAO_RETRY &&
          html.includes("data-erro-rede-retry")
          ? botao
          : null;
      },
    } as unknown as HTMLElement;

    const aoTentar = vi.fn();
    mostrarErroRede(el, aoTentar, {
      prefixoHtml: "<nav>voltar</nav>",
      detalhe: "timeout",
    });
    expect(html).toContain("<nav>voltar</nav>");
    expect(html).toContain(MENSAGEM_ERRO_REDE);
    expect(html).toContain("timeout");
    botao.click();
    await Promise.resolve();
    expect(aoTentar).toHaveBeenCalledTimes(1);
  });

  it("não quebra sem botão no DOM", () => {
    const raiz = {
      querySelector() {
        return null;
      },
    } as unknown as ParentNode;
    expect(() => ligarErroRede(raiz, () => {})).not.toThrow();
  });

  it("importa feedback-ux-moderno.css com focus-visible e print", async () => {
    const { readFileSync } = await import("node:fs");
    const modulo = readFileSync(
      new URL("./erro-rede.ts", import.meta.url),
      "utf8",
    );
    const ux = readFileSync(
      new URL("./feedback-ux-moderno.css", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain('import "./feedback-ux-moderno.css"');
    expect(modulo).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(ux).toContain(".erro-rede-retry:focus-visible");
    expect(ux).toMatch(/@media \(max-width: 360px\)[\s\S]*\.erro-rede/);
    expect(ux).toMatch(/@media print[\s\S]*\.erro-rede/);
    expect(ux).toContain('data-tema="escuro"');
  });
});
