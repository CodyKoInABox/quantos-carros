import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEXTO_COMPARTILHAR_FALHOU,
  TEXTO_LINK_COPIADO,
  atualizarRotulosCompartilhar,
  compartilharRota,
  grupoExclusivosDoHash,
  normalizarHashCompartilhar,
  normalizarUrlCompartilhar,
  opcoesCompartilharPaginaAtual,
  podeCompartilharNativo,
  rotuloBotaoCompartilhar,
  textosCompartilharPagina,
  titleBotaoCompartilhar,
} from "./compartilhar";
import {
  CLASSE_TOAST,
  CLASSE_TOAST_MENSAGEM,
  ID_REGIAO_TOAST,
  limparToast,
  type DocToast,
} from "./toast";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const moduloCompartilhar = readFileSync(
  join(raiz, "src/compartilhar.ts"),
  "utf8",
);
const cssCompartilhar = readFileSync(
  join(raiz, "src/compartilhar-moderno.css"),
  "utf8",
);

describe("isolamento CSS compartilhar", () => {
  it("importa CSS dedicado e cobre foco / print / tema", () => {
    expect(moduloCompartilhar).toContain('import "./compartilhar-moderno.css"');
    expect(moduloCompartilhar).toContain(
      'import "./acoes-compartilhar-ux-moderno.css"',
    );
    expect(cssCompartilhar).toContain(":focus-visible");
    expect(cssCompartilhar).toContain("@media print");
    expect(cssCompartilhar).toContain('data-tema="escuro"');
    expect(cssCompartilhar).toContain("[data-copiar-link]");
  });
});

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
    expect(botao.getAttribute("aria-label")).toBe("Compartilhar esta página");
    void nos;
  });
});

describe("normalizarHashCompartilhar / normalizarUrlCompartilhar", () => {
  it("remove parâmetros vazios e defaults redundantes", () => {
    // Na marca, ?com_modelo=0 é override explícito (filtro ligado por padrão).
    expect(
      normalizarHashCompartilhar("#/marca/fiat?q=&com_modelo=0&ord="),
    ).toBe("#/marca/fiat?com_modelo=0");
    expect(normalizarHashCompartilhar("#/brasil?q=")).toBe("#/brasil");
    expect(normalizarHashCompartilhar("#/exclusivos?cat=todas&raras=0")).toBe(
      "#/exclusivos",
    );
  });

  it("preserva ?com_modelo=1 e demais filtros ativos", () => {
    expect(normalizarHashCompartilhar("#/marca/fiat?com_modelo=1&q=uno")).toBe(
      "#/marca/fiat?com_modelo=1&q=uno",
    );
    expect(
      normalizarHashCompartilhar(
        "#/comparar/marcas?itens=fiat,ford&com_modelo=1",
      ),
    ).toBe("#/comparar/marcas?itens=fiat,ford&com_modelo=1");
    expect(
      normalizarHashCompartilhar(
        "#/ranking?tipo=modelos&com_modelo=1&ord=frota",
      ),
    ).toBe("#/ranking?tipo=modelos&com_modelo=1&ord=frota");
  });

  it("remove com_modelo residual em #/comparar/modelos", () => {
    expect(
      normalizarHashCompartilhar(
        "#/comparar/modelos?itens=vw/gol,fiat/uno&com_modelo=1",
      ),
    ).toBe("#/comparar/modelos?itens=vw/gol,fiat/uno");
  });

  it("separa carros exclusivos (padrão) de motos exclusivas", () => {
    expect(normalizarHashCompartilhar("#/exclusivos")).toBe("#/exclusivos");
    expect(normalizarHashCompartilhar("#/exclusivos?cat=todas")).toBe(
      "#/exclusivos",
    );
    expect(
      normalizarHashCompartilhar("#/exclusivos?cat=motos-exclusivas"),
    ).toBe("#/exclusivos?cat=motos-exclusivas");
    expect(
      normalizarHashCompartilhar(
        "#/exclusivos?cat=motos-exclusivas&com_modelo=1&pais=italia",
      ),
    ).toBe("#/exclusivos?cat=motos-exclusivas&com_modelo=1&pais=italia");
    expect(grupoExclusivosDoHash("#/exclusivos")).toBe("carros");
    expect(grupoExclusivosDoHash("#/exclusivos?cat=motos-exclusivas")).toBe(
      "motos",
    );
    expect(
      grupoExclusivosDoHash("#/exclusivos?cat=superesportivos&com_modelo=1"),
    ).toBe("carros");
  });

  it("preserva ordenação, abas e comparação", () => {
    expect(
      normalizarHashCompartilhar("#/exclusivos?ordem=nome&dir=desc&q=ferrari"),
    ).toBe("#/exclusivos?ordem=nome&dir=desc&q=ferrari");
    expect(
      normalizarHashCompartilhar("#/comparar?cidades=3550308,4106902"),
    ).toBe("#/comparar?cidades=3550308,4106902");
    expect(normalizarHashCompartilhar("#/comparar/estados?itens=SP,RJ")).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
  });

  it("normaliza URL absoluta preservando origem e limpando o hash", () => {
    expect(
      normalizarUrlCompartilhar(
        "https://exemplo.test/quantos-carros/#/exclusivos?cat=todas&com_modelo=1&q=",
      ),
    ).toBe("https://exemplo.test/quantos-carros/#/exclusivos?com_modelo=1");
    expect(
      normalizarUrlCompartilhar(
        "https://exemplo.test/#/exclusivos?cat=motos-exclusivas&raras=0",
      ),
    ).toBe("https://exemplo.test/#/exclusivos?cat=motos-exclusivas");
  });

  it("aceita hash sem # e barra final", () => {
    expect(normalizarHashCompartilhar("/exclusivos/?cat=todas")).toBe(
      "#/exclusivos",
    );
    expect(normalizarHashCompartilhar("#/brasil/")).toBe("#/brasil");
  });
});

describe("textosCompartilharPagina / opcoesCompartilharPaginaAtual", () => {
  it("monta texto de Carros exclusivos sem misturar motos", () => {
    const t = textosCompartilharPagina("#/exclusivos");
    expect(t.texto).toContain("Carros exclusivos");
    expect(t.texto).not.toContain("Motos exclusivas");
    expect(t.texto).toContain("Quantos Carros");
  });

  it("monta texto de Motos exclusivas sem misturar carros", () => {
    const t = textosCompartilharPagina(
      "#/exclusivos?cat=motos-exclusivas&com_modelo=1",
    );
    expect(t.texto).toContain("Motos exclusivas");
    expect(t.texto).not.toContain("Carros exclusivos");
    expect(t.texto).toContain('sem "Sem modelo informado"');
  });

  it("usa document.title quando disponível e normaliza a URL", () => {
    const op = opcoesCompartilharPaginaAtual(
      "https://exemplo.test/#/marca/fiat?com_modelo=1&q=",
      "Fiat – Quantos Carros",
    );
    expect(op.titulo).toBe("Fiat – Quantos Carros");
    expect(op.url).toBe("https://exemplo.test/#/marca/fiat?com_modelo=1");
    expect(op.texto).toContain("fiat");
    expect(op.texto).toContain('sem "Sem modelo informado"');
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

  it("AbortError por code=20 também cancela em silêncio", async () => {
    const share = vi.fn(async () => {
      throw { name: "AbortError", code: 20, message: "cancel" };
    });
    const writeText = vi.fn(async () => undefined);
    const { doc, nos } = docFake();
    const r = await compartilharRota(
      {
        titulo: "Exclusivos",
        url: "https://exemplo.test/#/exclusivos?cat=motos-exclusivas",
      },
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

  it("normaliza a URL ao copiar no fallback (remove defaults)", async () => {
    const writeText = vi.fn(async () => undefined);
    const { doc } = docFake();
    const r = await compartilharRota(
      {
        titulo: "Exclusivos",
        url: "https://exemplo.test/#/exclusivos?cat=todas&com_modelo=1&q=",
      },
      { clipboard: { writeText } },
      doc,
    );
    expect(r).toBe("copiado");
    expect(writeText).toHaveBeenCalledWith(
      "https://exemplo.test/#/exclusivos?com_modelo=1",
    );
  });

  it("preserva cat=motos-exclusivas ao compartilhar com sucesso", async () => {
    const share = vi.fn(async () => undefined);
    const { doc } = docFake();
    await compartilharRota(
      {
        titulo: "Motos exclusivas – Quantos Carros",
        texto: "Motos exclusivas no Brasil — Quantos Carros",
        url: "https://exemplo.test/#/exclusivos?cat=motos-exclusivas&com_modelo=0",
      },
      { share },
      doc,
    );
    expect(share).toHaveBeenCalledWith({
      title: "Motos exclusivas – Quantos Carros",
      text: "Motos exclusivas no Brasil — Quantos Carros",
      url: "https://exemplo.test/#/exclusivos?cat=motos-exclusivas",
    });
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
