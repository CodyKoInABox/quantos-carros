import { afterEach, describe, expect, it, vi } from "vitest";
import { TEXTO_COPIADO, TEXTO_FALHOU } from "./copiar-link";
import { BOM_UTF8 } from "./csv";
import {
  CHAVE_FAVORITOS,
  COLUNAS_CSV_FAVORITOS,
  MAX_FAVORITOS,
  acoesInfoMapa,
  atualizarBotoesFavorito,
  alternarFavorito,
  alternarFavoritoItem,
  botaoBaixarCsvFavoritos,
  botaoCartaoPngFavoritos,
  botaoCopiarLinkFavoritos,
  botaoCopiarResumoFavoritos,
  botaoFavorito,
  cidadesFavoritasParaResumo,
  copiarLinkFavoritos,
  criarBotaoFavorito,
  csvFavoritos,
  ehFavorito,
  favoritasParaComparar,
  idFavorito,
  itemFavoritoEstado,
  itemFavoritoMarca,
  itemFavoritoModelo,
  itemFavoritoMunicipio,
  itemFavoritoPesquisa,
  itemFavoritoRegiao,
  ligarBotoesFavorito,
  limparFavoritos,
  listarFavoritos,
  lerFavoritos,
  nomeArquivoCsvFavoritos,
  removerFavorito,
  rotuloAcessivelFavorito,
  urlFavoritas,
} from "./favoritos";
import { htmlFavoritasComparar } from "./pagina-comparar";
import type { Dados, Frota, Municipios } from "./dados";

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
    expect(lerFavoritos(a)).toEqual([RJ, SP]);
    const gravados = JSON.parse(a.dados[CHAVE_FAVORITOS]!) as {
      id: string;
      tipo: string;
    }[];
    expect(gravados.map((f) => f.id)).toEqual([
      `municipio:${RJ}`,
      `municipio:${SP}`,
    ]);
    expect(gravados.every((f) => f.tipo === "municipio")).toBe(true);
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

describe("limparFavoritos", () => {
  it("apaga a chave e deixa a lista vazia", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP, RJ, BH]) });
    expect(lerFavoritos(a)).toEqual([SP, RJ, BH]);
    limparFavoritos(a);
    expect(a.dados[CHAVE_FAVORITOS]).toBeUndefined();
    expect(lerFavoritos(a)).toEqual([]);
    expect(ehFavorito(SP, a)).toBe(false);
  });

  it("é idempotente quando já está vazio", () => {
    const a = armazem();
    limparFavoritos(a);
    expect(lerFavoritos(a)).toEqual([]);
    limparFavoritos(a);
    expect(lerFavoritos(a)).toEqual([]);
    expect(a.dados[CHAVE_FAVORITOS]).toBeUndefined();
  });

  it("permite gravar de novo depois de limpar", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP, RJ]) });
    limparFavoritos(a);
    expect(alternarFavorito(BH, a)).toEqual({ salvo: true, codigos: [BH] });
    expect(lerFavoritos(a)).toEqual([BH]);
  });
});

describe("rotuloAcessivelFavorito", () => {
  it("usa rótulos genéricos sem nome/UF", () => {
    expect(rotuloAcessivelFavorito(false)).toBe("Salvar nos favoritos");
    expect(rotuloAcessivelFavorito(true)).toBe("Remover dos favoritos");
  });

  it("contextualiza com título genérico", () => {
    expect(rotuloAcessivelFavorito(false, null, null, "Ferrari")).toBe(
      "Favoritar Ferrari",
    );
    expect(rotuloAcessivelFavorito(true, null, null, "Ferrari")).toBe(
      "Remover Ferrari dos favoritos",
    );
  });

  it("contextualiza com nome e UF", () => {
    expect(rotuloAcessivelFavorito(false, "São Paulo", "SP")).toBe(
      "Favoritar São Paulo (SP)",
    );
    expect(rotuloAcessivelFavorito(true, "São Paulo", "SP")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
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

  it("aceita nome/UF e modo só ícone (chips do comparador)", () => {
    const h = botaoFavorito(SP, armazem(), {
      nome: "São Paulo",
      uf: "SP",
      soIcone: true,
    });
    expect(h).toContain(`data-favorito="${SP}"`);
    expect(h).toContain('data-favorito-nome="São Paulo"');
    expect(h).toContain('data-favorito-uf="SP"');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain('aria-label="Favoritar São Paulo (SP)"');
    expect(h).toContain('title="Favoritar São Paulo (SP)"');
    expect(h).toContain('class="sr-only"');
    expect(h).toContain("Favoritar");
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
  it("inclui favoritar, Copiar resumo e o link da cidade", () => {
    const h = acoesInfoMapa(SP, "#/municipio/3550308-sao-paulo", {
      armazem: armazem(),
    });
    expect(h).toContain('class="info-acoes"');
    expect(h).toContain(`data-favorito="${SP}"`);
    expect(h).toContain("data-copiar-resumo");
    expect(h).toContain("Copiar resumo");
    expect(h).toContain('href="#/municipio/3550308-sao-paulo"');
    expect(h).toContain("Ver página da cidade →");
    expect(h).not.toContain(">Comparar</a>");
    expect(h).not.toContain("Comparar com");
  });

  it("com nome/UF usa aria-label contextual e soIcone no favoritar", () => {
    const h = acoesInfoMapa(SP, "#/municipio/3550308-sao-paulo", {
      armazem: armazem(),
      nome: "São Paulo",
      uf: "SP",
    });
    expect(h).toContain('aria-label="Favoritar São Paulo (SP)"');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain("info-favorito");
    expect(h).toContain('class="sr-only"');
    expect(h).toContain('data-favorito-nome="São Paulo"');
    expect(h).toContain('data-favorito-uf="SP"');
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
function botaoFake(
  codigo: string,
  salvo: boolean,
  opcoes: { nome?: string; uf?: string } = {},
) {
  const acessivel = rotuloAcessivelFavorito(salvo, opcoes.nome, opcoes.uf);
  const attrs = new Map<string, string>([
    ["data-favorito", codigo],
    ["aria-pressed", salvo ? "true" : "false"],
    ["title", acessivel],
  ]);
  if (opcoes.nome && opcoes.uf) {
    attrs.set("data-favorito-nome", opcoes.nome);
    attrs.set("data-favorito-uf", opcoes.uf);
    attrs.set("aria-label", acessivel);
  }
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
      return sel === "[data-favorito]" || sel === "[data-favorito-id]"
        ? botao
        : null;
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
      if (sel === "[data-favorito]" || sel === "[data-favorito-id]") {
        return botoes;
      }
      return [];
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

  it("atualiza aria-label contextual com nome e UF", () => {
    const a = botaoFake(SP, false, { nome: "São Paulo", uf: "SP" });
    const { raiz } = raizComBotoes([a]);
    atualizarBotoesFavorito(SP, true, raiz);
    expect(a.getAttribute("aria-pressed")).toBe("true");
    expect(a.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(a.getAttribute("title")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    atualizarBotoesFavorito(SP, false, raiz);
    expect(a.getAttribute("aria-label")).toBe("Favoritar São Paulo (SP)");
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

const municipiosCsv: Municipios = {
  [SP]: { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
  [RJ]: { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
  [BH]: { nome: "Belo Horizonte", uf: "MG", populacao: 2_500_000 },
  "4202404": { nome: "Blumenau", uf: "SC", populacao: 0 },
};

const frotaCsv: Frota = {
  mes: "2026-10",
  colunas: [
    "TOTAL",
    "AUTOMOVEL",
    "MOTOCICLETA",
    "CAMINHONETE",
    "CAMINHAO",
    "ONIBUS",
  ],
  municipios: {
    [SP]: [10_000_000, 6_000_000, 1_000_000, 800_000, 400_000, 50_000],
    [RJ]: [4_000_000, 2_000_000, 800_000, 300_000, 200_000, 30_000],
    [BH]: [1_500_000, 900_000, 200_000, 100_000, 80_000, 10_000],
    "4202404": [100_000, 60_000, 20_000, 10_000, 5_000, 1_000],
  },
};

function linhasCsv(csv: string): string[] {
  return csv
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split("\r\n");
}

describe("csvFavoritos / nomeArquivoCsvFavoritos", () => {
  it("gera BOM UTF-8, cabeçalho e valores na ordem dos favoritos", () => {
    const csv = csvFavoritos([RJ, SP], {
      municipios: municipiosCsv,
      frota: frotaCsv,
    });
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = linhasCsv(csv);
    expect(linhas[0]).toBe(COLUNAS_CSV_FAVORITOS.join(";"));
    expect(linhas).toHaveLength(3);
    // RJ primeiro (ordem salva), depois SP.
    expect(linhas[1]!.startsWith(`${RJ};Rio de Janeiro;RJ;Sudeste;`)).toBe(
      true,
    );
    expect(linhas[2]!.startsWith(`${SP};São Paulo;SP;Sudeste;`)).toBe(true);
    // Totais inteiros + por mil com vírgula decimal.
    expect(linhas[1]).toContain(";4000000;666,7;6000000;");
    expect(linhas[2]).toContain(";10000000;833,3;12000000;");
    // Principais tipos (Automóvel … Ônibus).
    expect(linhas[1]).toMatch(/;2000000;800000;300000;200000;30000$/);
    expect(linhas[2]).toMatch(/;6000000;1000000;800000;400000;50000$/);
  });

  it("lista vazia devolve só o cabeçalho com BOM", () => {
    const csv = csvFavoritos([], {
      municipios: municipiosCsv,
      frota: frotaCsv,
    });
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(linhasCsv(csv)).toEqual([COLUNAS_CSV_FAVORITOS.join(";")]);
  });

  it("ignora código ausente nos municípios e mantém os válidos", () => {
    const csv = csvFavoritos([SP, "9999999", RJ], {
      municipios: municipiosCsv,
      frota: frotaCsv,
    });
    const linhas = linhasCsv(csv);
    expect(linhas).toHaveLength(3);
    expect(linhas[1]).toContain(SP);
    expect(linhas[2]).toContain(RJ);
    expect(csv).not.toContain("9999999");
  });

  it("população zero vira célula vazia e sem taxa por mil", () => {
    const csv = csvFavoritos(["4202404"], {
      municipios: municipiosCsv,
      frota: frotaCsv,
    });
    const linha = linhasCsv(csv)[1]!;
    expect(linha).toBe(
      "4202404;Blumenau;SC;Sul;100000;;;60000;20000;10000;5000;1000",
    );
  });

  it("nome do arquivo inclui o mês dos dados quando houver", () => {
    expect(nomeArquivoCsvFavoritos()).toBe("favoritos-quantos-carros.csv");
    expect(nomeArquivoCsvFavoritos(null)).toBe("favoritos-quantos-carros.csv");
    expect(nomeArquivoCsvFavoritos("  ")).toBe("favoritos-quantos-carros.csv");
    expect(nomeArquivoCsvFavoritos("2026-10")).toBe(
      "favoritos-quantos-carros-2026-10.csv",
    );
  });

  it("botão Baixar CSV usa a classe discreta do painel de favoritas", () => {
    const h = botaoBaixarCsvFavoritos();
    expect(h).toContain('type="button"');
    expect(h).toContain("busca-baixar-csv-fav");
    expect(h).toContain("data-busca-baixar-csv-fav");
    expect(h).toContain("Baixar CSV");
  });

  it("botão Cartão PNG usa a classe discreta do painel de favoritas", () => {
    const h = botaoCartaoPngFavoritos();
    expect(h).toContain('type="button"');
    expect(h).toContain("busca-cartao-png-fav");
    expect(h).toContain("data-busca-cartao-png-fav");
    expect(h).toContain("Cartão PNG");
  });

  it("botão Copiar resumo usa estilo discreto com aria-live", () => {
    const h = botaoCopiarResumoFavoritos();
    expect(h).toContain('type="button"');
    expect(h).toContain("busca-copiar-resumo-fav");
    expect(h).toContain("data-busca-copiar-resumo-fav");
    expect(h).toContain("Copiar resumo");
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain("data-copiar-status");
  });

  it("botão Copiar link usa estilo discreto com aria-live", () => {
    const h = botaoCopiarLinkFavoritos();
    expect(h).toContain('type="button"');
    expect(h).toContain("busca-copiar-link-fav");
    expect(h).toContain("data-busca-copiar-link-fav");
    expect(h).toContain("busca-copiar-link-fav-area");
    expect(h).toContain("Copiar link");
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain("data-copiar-status");
    expect(h).toContain("copiar-link-area");
  });
});

describe("urlFavoritas", () => {
  const base = "https://exemplo.test/quantos-carros/";

  it("1 favorita → link #/municipio/<ibge>-<slug>", () => {
    expect(urlFavoritas([SP], municipiosCsv, base)).toBe(
      `${base}#/municipio/${SP}-sao-paulo`,
    );
  });

  it("2 favoritas → link #/comparar?cidades=…", () => {
    expect(urlFavoritas([SP, RJ], municipiosCsv, base)).toBe(
      `${base}#/comparar?cidades=${SP},${RJ}`,
    );
  });

  it("3 favoritas → link #/comparar com as 3", () => {
    expect(urlFavoritas([SP, RJ, BH], municipiosCsv, base)).toBe(
      `${base}#/comparar?cidades=${SP},${RJ},${BH}`,
    );
  });

  it("0 ou >3 favoritas → sem link automático", () => {
    expect(urlFavoritas([], municipiosCsv, base)).toBeUndefined();
    expect(
      urlFavoritas([SP, RJ, BH, "4202404"], municipiosCsv, base),
    ).toBeUndefined();
  });

  it("1 código ausente nos municípios → undefined", () => {
    expect(urlFavoritas(["9999999"], municipiosCsv, base)).toBeUndefined();
  });
});

/** Botão + status mínimos para exercitar copiarLinkFavoritos sem jsdom. */
function areaCopiarLinkFavFake(): {
  botao: Element;
  status: { textContent: string };
} {
  const status = { textContent: "" };
  const botao = {
    parentElement: {
      querySelector(sel: string) {
        return sel === "[data-copiar-status]" ? status : null;
      },
    },
  } as unknown as Element;
  return { botao, status };
}

describe("copiarLinkFavoritos", () => {
  const base = "https://exemplo.test/quantos-carros/";

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("1 favorita: copia o link do município e mostra Link copiado!", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { botao, status } = areaCopiarLinkFavFake();

    const ok = await copiarLinkFavoritos(botao, [SP], municipiosCsv, base);

    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith(
      `${base}#/municipio/${SP}-sao-paulo`,
    );
    expect(status.textContent).toBe(TEXTO_COPIADO);
  });

  it("2–3 favoritas: copia o link do comparador", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { botao, status } = areaCopiarLinkFavFake();

    await copiarLinkFavoritos(botao, [RJ, SP, BH], municipiosCsv, base);

    expect(writeText).toHaveBeenCalledWith(
      `${base}#/comparar?cidades=${RJ},${SP},${BH}`,
    );
    expect(status.textContent).toBe(TEXTO_COPIADO);
  });

  it(">3 favoritas: usa as primeiras 3 no link do comparador", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { botao } = areaCopiarLinkFavFake();

    await copiarLinkFavoritos(
      botao,
      [SP, RJ, BH, "4202404"],
      municipiosCsv,
      base,
    );

    expect(writeText).toHaveBeenCalledWith(
      `${base}#/comparar?cidades=${SP},${RJ},${BH}`,
    );
  });

  it("mostra falha quando não há como copiar", async () => {
    vi.stubGlobal("navigator", { clipboard: undefined });
    const { botao, status } = areaCopiarLinkFavFake();

    const ok = await copiarLinkFavoritos(botao, [SP], municipiosCsv, base);

    expect(ok).toBe(false);
    expect(status.textContent).toBe(TEXTO_FALHOU);
  });
});

describe("cidadesFavoritasParaResumo", () => {
  it("resolve nome, UF, frota, população e taxa na ordem salva", () => {
    const r = cidadesFavoritasParaResumo([RJ, SP], {
      municipios: municipiosCsv,
      frota: frotaCsv,
    });
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({
      codigo: RJ,
      nome: "Rio de Janeiro",
      uf: "RJ",
      total: 4_000_000,
      populacao: 6_000_000,
    });
    expect(r[0]!.porMil).toBeCloseTo((4_000_000 / 6_000_000) * 1000, 5);
    expect(r[1]!.codigo).toBe(SP);
  });

  it("ignora código ausente e trata população zero sem taxa", () => {
    const r = cidadesFavoritasParaResumo(["9999999", "4202404"], {
      municipios: municipiosCsv,
      frota: frotaCsv,
    });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({
      codigo: "4202404",
      nome: "Blumenau",
      total: 100_000,
      populacao: 0,
      porMil: null,
    });
  });
});

describe("favoritos tipados (listar / alternar / criarBotao)", () => {
  it("migra formato legado (códigos) para objetos tipados na leitura", () => {
    const a = armazem({ [CHAVE_FAVORITOS]: JSON.stringify([SP, RJ]) });
    const lista = listarFavoritos(a);
    expect(lista).toHaveLength(2);
    expect(lista[0]).toMatchObject({
      id: idFavorito("municipio", SP),
      tipo: "municipio",
      href: expect.stringContaining(SP),
    });
    expect(lerFavoritos(a)).toEqual([SP, RJ]);
  });

  it("CRUD tipado: estado, marca, modelo, pesquisa e município", () => {
    const a = armazem();
    const estado = itemFavoritoEstado("SP", "São Paulo");
    const marca = itemFavoritoMarca("ferrari", "Ferrari");
    const modelo = itemFavoritoModelo("ferrari", "488", "Ferrari 488");
    const pesquisa = itemFavoritoPesquisa(
      "#/pesquisa?combustivel=eletrico&local=uf%3Asp",
      "Elétricos em SP",
    )!;
    const mun = itemFavoritoMunicipio(SP, "São Paulo", "SP")!;

    expect(alternarFavoritoItem(estado, a).salvo).toBe(true);
    expect(alternarFavoritoItem(marca, a).salvo).toBe(true);
    expect(alternarFavoritoItem(modelo, a).salvo).toBe(true);
    expect(alternarFavoritoItem(pesquisa, a).salvo).toBe(true);
    expect(alternarFavoritoItem(mun, a).salvo).toBe(true);

    expect(listarFavoritos(a).map((f) => f.tipo)).toEqual([
      "municipio",
      "pesquisa",
      "modelo",
      "marca",
      "estado",
    ]);
    expect(ehFavorito("estado:SP", a)).toBe(true);
    expect(ehFavorito(SP, a)).toBe(true);
    expect(lerFavoritos(a)).toEqual([SP]);

    expect(alternarFavoritoItem(marca, a).salvo).toBe(false);
    expect(ehFavorito("marca:ferrari", a)).toBe(false);
    expect(removerFavorito("estado:SP", a)).toEqual([SP]);
    expect(listarFavoritos(a).some((f) => f.tipo === "estado")).toBe(false);
  });

  it("deduplica por id e corta em MAX_FAVORITOS misturando tipos", () => {
    const a = armazem();
    for (let i = 0; i < MAX_FAVORITOS + 3; i++) {
      alternarFavoritoItem(
        itemFavoritoEstado(
          String.fromCharCode(65 + (i % 26)) + String(i % 10),
          `Estado ${i}`,
        ),
        a,
      );
    }
    expect(listarFavoritos(a)).toHaveLength(MAX_FAVORITOS);
    const id = listarFavoritos(a)[0]!.id;
    expect(alternarFavoritoItem(listarFavoritos(a)[0]!, a).salvo).toBe(false);
    expect(listarFavoritos(a).some((f) => f.id === id)).toBe(false);
  });

  it("ignora JSON tipado corrompido e resiste a falha de localStorage", () => {
    expect(
      listarFavoritos(
        armazem({
          [CHAVE_FAVORITOS]: JSON.stringify([
            { id: "x", tipo: "marca" },
            null,
            {
              id: "marca:ok",
              tipo: "marca",
              titulo: "Ok",
              href: "#/marca/ok",
              salvoEm: 1,
            },
            { id: "bad", tipo: "alien", titulo: "X", href: "#/x", salvoEm: 1 },
          ]),
        }),
      ).map((f) => f.id),
    ).toEqual(["marca:ok"]);
    expect(listarFavoritos(quebrado)).toEqual([]);
    expect(listarFavoritos(null)).toEqual([]);
    expect(
      alternarFavoritoItem(itemFavoritoMarca("byd", "BYD"), quebrado).codigos,
    ).toEqual([]);
  });

  it("criarBotaoFavorito: aria-pressed, rótulos e data-attrs tipados", () => {
    const item = itemFavoritoRegiao("sul", "Sul");
    const h = criarBotaoFavorito(item, armazem());
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain('aria-label="Favoritar Sul"');
    expect(h).toContain("Favoritar");
    expect(h).toContain('data-favorito-id="regiao:sul"');
    expect(h).toContain('data-favorito-tipo="regiao"');
    expect(h).toContain('data-favorito-href="#/regiao/sul"');
    expect(h).toContain("btn-favorito");
    expect(h).not.toContain("data-favorito=");

    const a = armazem();
    alternarFavoritoItem(item, a);
    const salvo = criarBotaoFavorito(item, a);
    expect(salvo).toContain('aria-pressed="true"');
    expect(salvo).toContain(">Salvo</span>");
    expect(salvo).toContain("favorito-icone-cheia");
  });

  it("itemFavoritoPesquisa exige query string", () => {
    expect(itemFavoritoPesquisa("#/pesquisa", "X")).toBeNull();
    expect(
      itemFavoritoPesquisa("#/pesquisa?combustivel=eletrico", "Elétricos")?.id,
    ).toBe("pesquisa:combustivel=eletrico");
  });
});
