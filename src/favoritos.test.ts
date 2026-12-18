import { describe, expect, it, vi } from "vitest";
import {
  CHAVE_FAVORITOS,
  MAX_FAVORITOS,
  acoesInfoMapa,
  atualizarBotoesFavorito,
  alternarFavorito,
  botaoFavorito,
  ehFavorito,
  favoritasParaComparar,
  ligarBotoesFavorito,
  limparFavoritos,
  lerFavoritos,
  removerFavorito,
} from "./favoritos";
import { htmlFavoritasComparar } from "./pagina-comparar";
import type { Dados } from "./dados";

function armazem(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => (k in dados ? dados[k]! : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
    removeItem: (k: string) => {
      delete dados[k];
    },
  };
}

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("bloqueado");
  },
  removeItem: () => {
    throw new Error("bloqueado");
  },
};

const SP = "3550308";
const RJ = "3304557";
const BH = "3106200";

describe("lerFavoritos", () => {
  it("devolve lista vazia sem chave", () => {
    expect(lerFavoritos(armazem())).toEqual([]);
  });

  it("lê códigos válidos", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP, RJ]) });
    expect(lerFavoritos(a)).toEqual([SP, RJ]);
  });

  it("recupera de JSON corrompido", () => {
    expect(lerFavoritos(armazem({ [CHAVE_FAVORITOS]: "{não é json" }))).toEqual(
      [],
    );
    expect(lerFavoritos(armazem({ [CHAVE_FAVORITOS]: '"texto"' }))).toEqual([]);
    expect(lerFavoritos(armazem({ [CHAVE_FAVORITOS]: "null" }))).toEqual([]);
    expect(lerFavoritos(armazem({ [CHAVE_FAVORITOS]: "{}" }))).toEqual([]);
  });

  it("ignora entradas inválidas e deduplica", () => {
    const a = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([
        SP,
        "abc",
        42,
        null,
        "",
        "123",
        SP,
        RJ,
        "3550308x",
      ]),
    });
    expect(lerFavoritos(a)).toEqual([SP, RJ]);
  });

  it("corta em MAX_FAVORITOS", () => {
    const muitos = Array.from({ length: MAX_FAVORITOS + 5 }, (_, i) =>
      String(1000000 + i).padStart(7, "0"),
    );
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify(muitos) });
    expect(lerFavoritos(a)).toHaveLength(MAX_FAVORITOS);
    expect(lerFavoritos(a)[0]).toBe(muitos[0]);
  });

  it("não quebra com armazenamento indisponível", () => {
    expect(lerFavoritos(null)).toEqual([]);
    expect(lerFavoritos(quebrado)).toEqual([]);
  });
});

describe("ehFavorito / alternarFavorito / removerFavorito", () => {
  it("alterna e coloca o mais novo no topo", () => {
    const a = armazem();
    expect(ehFavorito(SP, a)).toBe(false);
    expect(alternarFavorito(SP, a)).toEqual({ salvo: true, codigos: [SP] });
    expect(ehFavorito(SP, a)).toBe(true);
    expect(alternarFavorito(RJ, a)).toEqual({
      salvo: true,
      codigos: [RJ, SP],
    });
    expect(JSON.parse(a.dados[CHAVE_FAVORITOS]!)).toEqual([RJ, SP]);
  });

  it("remove ao alternar de novo", () => {
    const a = armazem();
    alternarFavorito(SP, a);
    alternarFavorito(RJ, a);
    expect(alternarFavorito(SP, a)).toEqual({
      salvo: false,
      codigos: [RJ],
    });
    expect(ehFavorito(SP, a)).toBe(false);
  });

  it("deduplica ao adicionar existente (move para o topo)", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP, RJ, BH]) });
    // Já está na lista: alternar remove, não move.
    expect(alternarFavorito(RJ, a).salvo).toBe(false);
    expect(lerFavoritos(a)).toEqual([SP, BH]);
    expect(alternarFavorito(RJ, a)).toEqual({
      salvo: true,
      codigos: [RJ, SP, BH],
    });
  });

  it(`mantém no máximo ${MAX_FAVORITOS} itens`, () => {
    const a = armazem();
    for (let i = 0; i < MAX_FAVORITOS + 3; i++) {
      const c = String(2000000 + i).padStart(7, "0");
      alternarFavorito(c, a);
    }
    const lista = lerFavoritos(a);
    expect(lista).toHaveLength(MAX_FAVORITOS);
    expect(lista[0]).toBe(String(2000000 + MAX_FAVORITOS + 2).padStart(7, "0"));
    expect(lista.at(-1)).toBe("2000003");
  });

  it("ignora código inválido", () => {
    const a = armazem();
    expect(alternarFavorito("xyz", a)).toEqual({ salvo: false, codigos: [] });
    expect(ehFavorito("xyz", a)).toBe(false);
    expect(a.dados[CHAVE_FAVORITOS]).toBeUndefined();
  });

  it("funciona sem armazenamento", () => {
    expect(alternarFavorito(SP, null)).toEqual({
      salvo: true,
      codigos: [SP],
    });
    expect(alternarFavorito(RJ, quebrado).codigos).toEqual([RJ]);
  });

  it("removerFavorito e limparFavoritos", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP, RJ]) });
    expect(removerFavorito(SP, a)).toEqual([RJ]);
    expect(removerFavorito("9999999", a)).toEqual([RJ]);
    limparFavoritos(a);
    expect(a.dados[CHAVE_FAVORITOS]).toBeUndefined();
    expect(lerFavoritos(a)).toEqual([]);
  });

  it("não quebra ao limpar com armazenamento falho", () => {
    expect(() => limparFavoritos(null)).not.toThrow();
    expect(() => limparFavoritos(quebrado)).not.toThrow();
  });
});

describe("botaoFavorito", () => {
  it("monta markup com estrela vazia quando não é favorito", () => {
    const h = botaoFavorito(SP, armazem());
    expect(h).toContain('type="button"');
    expect(h).toContain("btn-favorito");
    expect(h).toContain("copiar-link");
    expect(h).toContain(`data-favorito="${SP}"`);
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain("Favoritar");
    expect(h).toContain("<svg");
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain("favorito-icone");
    expect(h).not.toContain("favorito-icone-cheia");
  });

  it("monta markup preenchido quando já é favorito", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP]) });
    const h = botaoFavorito(SP, a);
    expect(h).toContain('aria-pressed="true"');
    expect(h).toContain("Favorita");
    expect(h).toContain("favorito-icone-cheia");
    expect(h).toContain("Remover dos favoritos");
  });

  it("escapa o código no atributo", () => {
    // Códigos inválidos ainda renderizam o atributo escapado (sem ativar).
    const h = botaoFavorito('12"34', armazem());
    expect(h).toContain("data-favorito=");
    expect(h).toContain("&quot;");
    expect(h).not.toContain('data-favorito="12"34"');
  });
});

describe("acoesInfoMapa", () => {
  it("inclui favoritar e o link da cidade", () => {
    const h = acoesInfoMapa(SP, "#/municipio/3550308-sao-paulo", {
      armazem: armazem(),
    });
    expect(h).toContain('class="info-acoes"');
    expect(h).toContain(`data-favorito="${SP}"`);
    expect(h).toContain('href="#/municipio/3550308-sao-paulo"');
    expect(h).toContain("Ver página da cidade →");
    expect(h).not.toContain(">Comparar</a>");
    expect(h).not.toContain("Comparar com");
  });

  it("opcionalmente inclui Comparar", () => {
    const h = acoesInfoMapa(SP, "#/municipio/3550308-sao-paulo", {
      comparar: "#/comparar?cidades=3550308",
      armazem: armazem(),
    });
    expect(h).toContain('href="#/comparar?cidades=3550308"');
    expect(h).toContain(">Comparar</a>");
  });

  it("exibe Comparar com a capital no painel (município do interior)", () => {
    const h = acoesInfoMapa("4202404", "#/municipio/4202404-blumenau", {
      comparar: "#/comparar?cidades=4202404",
      compararCapital: {
        hash: "#/comparar?cidades=4202404,4205407",
        nome: "Florianópolis",
      },
      armazem: armazem(),
    });
    expect(h).toContain('href="#/comparar?cidades=4202404,4205407"');
    expect(h).toContain(">Comparar com Florianópolis</a>");
    expect(h).toContain(">Comparar</a>");
  });

  it("omite Comparar com a capital quando compararCapital é null (própria capital)", () => {
    const h = acoesInfoMapa(SP, "#/municipio/3550308-sao-paulo", {
      comparar: "#/comparar?cidades=3550308",
      compararCapital: null,
      armazem: armazem(),
    });
    expect(h).toContain(">Comparar</a>");
    expect(h).not.toContain("Comparar com");
  });

  it("escapa nome e hash do atalho da capital", () => {
    const h = acoesInfoMapa("4202404", "#/municipio/4202404-blumenau", {
      compararCapital: {
        hash: '#/comparar?cidades=1"><img',
        nome: "Flor<script>ópolis",
      },
      armazem: armazem(),
    });
    expect(h).toContain("Comparar com Flor&lt;script&gt;ópolis");
    expect(h).not.toContain("<script>");
    expect(h).toContain("&quot;");
  });
});

describe("favoritasParaComparar", () => {
  const existe = (c: string) => [SP, RJ, BH].includes(c);

  it("devolve só favoritas válidas fora da seleção", () => {
    expect(favoritasParaComparar([SP, RJ, "9999999"], [], existe)).toEqual([
      SP,
      RJ,
    ]);
    expect(favoritasParaComparar([SP, RJ, BH], [RJ], existe)).toEqual([SP, BH]);
  });

  it("fica vazio quando a seleção já está no limite", () => {
    expect(favoritasParaComparar([SP, RJ], [SP, RJ, BH], existe)).toEqual([]);
    expect(favoritasParaComparar([SP], ["1", "2", "3"], () => true, 3)).toEqual(
      [],
    );
  });
});

describe("htmlFavoritasComparar", () => {
  const dados = {
    municipios: {
      [SP]: { nome: "São Paulo", uf: "SP", populacao: 1 },
      [RJ]: { nome: "Rio de Janeiro", uf: "RJ", populacao: 1 },
      [BH]: { nome: "Belo Horizonte", uf: "MG", populacao: 1 },
    },
  } as unknown as Dados;

  it("não renderiza nada sem favoritas válidas (presets intactos)", () => {
    expect(htmlFavoritasComparar(dados, [], [])).toBe("");
    expect(htmlFavoritasComparar(dados, [], ["0000000"])).toBe("");
  });

  it("mostra chips + Nome — UF e o atalho Comparar favoritas", () => {
    const h = htmlFavoritasComparar(dados, [], [SP, RJ, BH]);
    expect(h).toContain('class="cmp-favoritas"');
    expect(h).toContain("Suas favoritas");
    expect(h).toContain("Comparar favoritas");
    expect(h).toContain('href="#/comparar?cidades=3550308,3304557,3106200"');
    expect(h).toContain("+ São Paulo — SP");
    expect(h).toContain("+ Rio de Janeiro — RJ");
    expect(h).toContain("+ Belo Horizonte — MG");
    expect(h).toContain('href="#/comparar?cidades=3550308"');
  });

  it("omite favoritas já selecionadas e o atalho se já há cidade", () => {
    const h = htmlFavoritasComparar(dados, [SP], [SP, RJ]);
    expect(h).toContain("+ Rio de Janeiro — RJ");
    expect(h).not.toContain("+ São Paulo — SP");
    expect(h).not.toContain("Comparar favoritas");
  });

  it("some quando já há 3 cidades na comparação", () => {
    expect(htmlFavoritasComparar(dados, [SP, RJ, BH], [SP, RJ, BH])).toBe("");
  });
});

/** Botão mínimo com o estado que `atualizarBotoesFavorito` / `ligarBotoesFavorito` mexem. */
function botaoFake(codigo: string, salvo: boolean) {
  const attrs = new Map<string, string>([
    ["data-favorito", codigo],
    ["aria-pressed", salvo ? "true" : "false"],
    ["title", salvo ? "Remover dos favoritos" : "Salvar cidade nos favoritos"],
  ]);
  const span = { textContent: salvo ? "Favorita" : "Favoritar" };
  let iconeHtml = salvo ? "cheia" : "vazia";
  const icone = {
    get className() {
      return iconeHtml === "cheia"
        ? "favorito-icone favorito-icone-cheia"
        : "favorito-icone";
    },
    set outerHTML(html: string) {
      iconeHtml = html.includes("favorito-icone-cheia") ? "cheia" : "vazia";
    },
  };
  const botao = {
    attrs,
    span,
    icone,
    getAttribute(n: string) {
      return attrs.get(n) ?? null;
    },
    setAttribute(n: string, v: string) {
      attrs.set(n, v);
    },
    querySelector(sel: string) {
      if (sel === "span") return span;
      if (sel === ".favorito-icone") return icone;
      return null;
    },
    insertAdjacentHTML() {
      /* no-op nos testes */
    },
    closest(sel: string) {
      return sel === "[data-favorito]" ? botao : null;
    },
  };
  return botao;
}

function raizComBotoes(botoes: ReturnType<typeof botaoFake>[]) {
  const ouvintes = new Set<EventListener>();
  const raiz = {
    addEventListener(_tipo: string, fn: EventListener) {
      ouvintes.add(fn);
    },
    removeEventListener(_tipo: string, fn: EventListener) {
      ouvintes.delete(fn);
    },
    querySelectorAll(sel: string) {
      if (sel !== "[data-favorito]") return [];
      return botoes;
    },
  } as unknown as ParentNode;
  return {
    raiz,
    disparar(alvo: Element | null) {
      const ev = { target: alvo } as unknown as Event;
      for (const fn of [...ouvintes]) fn(ev);
    },
  };
}

describe("atualizarBotoesFavorito / ligarBotoesFavorito", () => {
  it("sincroniza aria-pressed, rótulo e ícone em todos os botões do código", () => {
    const a = botaoFake(SP, false);
    const b = botaoFake(SP, false);
    const outro = botaoFake(RJ, false);
    const { raiz } = raizComBotoes([a, b, outro]);
    atualizarBotoesFavorito(SP, true, raiz);
    expect(a.getAttribute("aria-pressed")).toBe("true");
    expect(b.getAttribute("aria-pressed")).toBe("true");
    expect(a.span.textContent).toBe("Favorita");
    expect(b.span.textContent).toBe("Favorita");
    expect(a.icone.className).toContain("favorito-icone-cheia");
    expect(outro.getAttribute("aria-pressed")).toBe("false");
    expect(outro.span.textContent).toBe("Favoritar");
  });

  it("alterna no clique, sincroniza o DOM e chama aoMudar", () => {
    const store = armazem();
    const a = botaoFake(SP, false);
    const b = botaoFake(SP, false);
    const { raiz, disparar } = raizComBotoes([a, b]);
    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);

    disparar(a as unknown as Element);
    expect(ehFavorito(SP, store)).toBe(true);
    expect(a.getAttribute("aria-pressed")).toBe("true");
    expect(b.getAttribute("aria-pressed")).toBe("true");
    expect(a.span.textContent).toBe("Favorita");
    expect(aoMudar).toHaveBeenCalledTimes(1);

    disparar(b as unknown as Element);
    expect(ehFavorito(SP, store)).toBe(false);
    expect(a.getAttribute("aria-pressed")).toBe("false");
    expect(b.span.textContent).toBe("Favoritar");
    expect(aoMudar).toHaveBeenCalledTimes(2);

    limpar();
    disparar(a as unknown as Element);
    expect(aoMudar).toHaveBeenCalledTimes(2);
    expect(ehFavorito(SP, store)).toBe(false);
  });

  it("ignora cliques fora de [data-favorito]", () => {
    const store = armazem();
    const { raiz, disparar } = raizComBotoes([]);
    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);
    disparar({
      closest: () => null,
    } as unknown as Element);
    expect(aoMudar).not.toHaveBeenCalled();
    expect(lerFavoritos(store)).toEqual([]);
    limpar();
  });
});
