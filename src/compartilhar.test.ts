import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEXTO_COMPARTILHAR_FALHOU,
  TEXTO_LINK_COPIADO,
  atualizarRotulosCompartilhar,
  compartilharRota,
  podeCompartilharNativo,
  rotuloBotaoCompartilhar,
  titleBotaoCompartilhar,
} from "./compartilhar";
import {
  CLASSE_TOAST,
  CLASSE_TOAST_MENSAGEM,
  ID_REGIAO_TOAST,
  limparToast,
  type DocToast,
} from "./toast";

function textoToast(regiao: {
  filhos: Array<{
    className: string;
    textContent: string;
    filhos: Array<{ className: string; textContent: string }>;
  }>;
}): string {
  const toast = regiao.filhos[0];
  const msg = toast?.filhos.find((f) => f.className === CLASSE_TOAST_MENSAGEM);
  return msg?.textContent ?? toast?.textContent ?? "";
}

type NoFake = {
  id: string;
  className: string;
  textContent: string;
  value: string;
  style: Record<string, string>;
  attrs: Record<string, string>;
  filhos: NoFake[];
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  appendChild(no: NoFake): NoFake;
  replaceChildren(...nos: NoFake[]): void;
  select(): void;
  setSelectionRange(_a: number, _b: number): void;
  remove(): void;
};

function noFake(): NoFake {
  const no: NoFake = {
    id: "",
    className: "",
    textContent: "",
    value: "",
    style: {},
    attrs: {},
    filhos: [],
    setAttribute(nome, valor) {
      no.attrs[nome] = valor;
    },
    getAttribute(nome) {
      return no.attrs[nome] ?? null;
    },
    appendChild(filho) {
      no.filhos.push(filho);
      return filho;
    },
    replaceChildren(...nos) {
      no.filhos = [...nos];
      if (nos.length === 0) no.textContent = "";
    },
    select() {},
    setSelectionRange() {},
    remove() {},
  };
  return no;
}

function docFake(): { doc: Document; nos: Map<string, NoFake> } {
  const nos = new Map<string, NoFake>();
  const body = noFake();
  const doc = {
    activeElement: null,
    getElementById(id: string) {
      return (nos.get(id) as unknown as HTMLElement) ?? null;
    },
    createElement() {
      return noFake() as unknown as HTMLElement;
    },
    body: {
      appendChild(no: Node) {
        const el = no as unknown as NoFake;
        if (el.id) nos.set(el.id, el);
        body.appendChild(el);
        return no;
      },
    },
    querySelectorAll(sel: string) {
      if (sel !== "[data-copiar-link]") return [];
      return [...nos.values()].filter(
        (n) => n.attrs["data-copiar-link"] != null,
      );
    },
    execCommand() {
      return false;
    },
  };
  return { doc: doc as unknown as Document, nos };
}

describe("rótulos de compartilhar", () => {
  it("usa Compartilhar quando navigator.share existe", () => {
    const nav = { share: async () => undefined };
    expect(podeCompartilharNativo(nav)).toBe(true);
    expect(rotuloBotaoCompartilhar(nav)).toBe("Compartilhar");
    expect(titleBotaoCompartilhar(nav)).toBe("Compartilhar esta página");
  });

  it("usa Copiar link quando não há Web Share", () => {
    expect(podeCompartilharNativo({})).toBe(false);
    expect(rotuloBotaoCompartilhar({})).toBe("Copiar link");
    expect(titleBotaoCompartilhar({})).toBe("Copiar o link desta página");
  });

  it("atualiza botões data-copiar-link no DOM", () => {
    const botao = noFake();
    botao.attrs["data-copiar-link"] = "";
    botao.textContent = "Copiar link";
    const nos = new Map<string, NoFake>([["b", botao]]);
    const doc = {
      querySelectorAll() {
        return [botao as unknown as HTMLElement];
      },
    } as unknown as Document;
    atualizarRotulosCompartilhar(doc, { share: async () => undefined });
    expect(botao.textContent).toBe("Compartilhar");
    expect(botao.getAttribute("title")).toBe("Compartilhar esta página");
    void nos;
  });
});

describe("compartilharRota", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    limparToast();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("chama navigator.share com sucesso e não mostra toast", async () => {
    const share = vi.fn(async () => undefined);
    const writeText = vi.fn(async () => undefined);
    const { doc, nos } = docFake();
    const r = await compartilharRota(
      {
        titulo: "São Paulo (SP) – Quantos Carros",
        texto: "São Paulo (SP) – Quantos Carros",
        url: "https://exemplo.test/#/municipio/3550308",
      },
      { share, clipboard: { writeText } },
      doc,
    );
    expect(r).toBe("compartilhado");
    expect(share).toHaveBeenCalledWith({
      title: "São Paulo (SP) – Quantos Carros",
      text: "São Paulo (SP) – Quantos Carros",
      url: "https://exemplo.test/#/municipio/3550308",
    });
    expect(writeText).not.toHaveBeenCalled();
    expect(nos.has(ID_REGIAO_TOAST)).toBe(false);
  });

  it("AbortError cancela em silêncio (sem toast nem cópia)", async () => {
    const share = vi.fn(async () => {
      const err = new Error("Negado");
      err.name = "AbortError";
      throw err;
    });
    const writeText = vi.fn(async () => undefined);
    const { doc, nos } = docFake();
    const r = await compartilharRota(
      { titulo: "Brasil", url: "https://exemplo.test/#/brasil" },
      { share, clipboard: { writeText } },
      doc,
    );
    expect(r).toBe("cancelado");
    expect(writeText).not.toHaveBeenCalled();
    expect(nos.has(ID_REGIAO_TOAST)).toBe(false);
  });

  it("cai no clipboard + toast quando share falha por outro motivo", async () => {
    const share = vi.fn(async () => {
      throw new Error("NotAllowedError");
    });
    const writeText = vi.fn(async () => undefined);
    const { doc, nos } = docFake();
    const r = await compartilharRota(
      { titulo: "Pesquisa", url: "https://exemplo.test/#/pesquisa" },
      { share, clipboard: { writeText } },
      doc,
    );
    expect(r).toBe("copiado");
    expect(writeText).toHaveBeenCalledWith("https://exemplo.test/#/pesquisa");
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.filhos[0].className).toContain(CLASSE_TOAST);
    expect(textoToast(regiao)).toBe(TEXTO_LINK_COPIADO);
  });

  it("copia via clipboard quando não há navigator.share", async () => {
    const writeText = vi.fn(async () => undefined);
    const { doc, nos } = docFake();
    const r = await compartilharRota(
      { titulo: "Comparar", url: "https://exemplo.test/#/comparar" },
      { clipboard: { writeText } },
      doc,
    );
    expect(r).toBe("copiado");
    expect(writeText).toHaveBeenCalledWith("https://exemplo.test/#/comparar");
    expect(textoToast(nos.get(ID_REGIAO_TOAST)!)).toBe(TEXTO_LINK_COPIADO);
  });

  it("mostra toast de falha quando share e clipboard falham", async () => {
    const share = vi.fn(async () => {
      throw new Error("boom");
    });
    const writeText = vi.fn(async () => {
      throw new Error("negado");
    });
    const { doc, nos } = docFake();
    const r = await compartilharRota(
      { titulo: "Exclusivos", url: "https://exemplo.test/#/exclusivos" },
      { share, clipboard: { writeText } },
      doc,
    );
    expect(r).toBe("falhou");
    expect(textoToast(nos.get(ID_REGIAO_TOAST)!)).toBe(
      TEXTO_COMPARTILHAR_FALHOU,
    );
  });

  it("cai no clipboard quando canShare retorna false", async () => {
    const share = vi.fn(async () => undefined);
    const canShare = vi.fn(() => false);
    const writeText = vi.fn(async () => undefined);
    const { doc } = docFake();
    const r = await compartilharRota(
      { titulo: "Marca", url: "https://exemplo.test/#/marca/fiat" },
      { share, canShare, clipboard: { writeText } },
      doc,
    );
    expect(r).toBe("copiado");
    expect(share).not.toHaveBeenCalled();
    expect(writeText).toHaveBeenCalled();
  });
});

describe("opções e tipagem DocToast", () => {
  it("DocToast é usável como documento mínimo", () => {
    const d: DocToast = docFake().doc;
    expect(d.body).toBeTruthy();
  });
});
