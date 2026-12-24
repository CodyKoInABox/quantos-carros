import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  alternarFavoritoItem,
  itemFavoritoEstado,
  itemFavoritoMarca,
  itemFavoritoModelo,
  itemFavoritoMunicipio,
  itemFavoritoPesquisa,
  itemFavoritoRegiao,
  listarFavoritos,
  type Favorito,
} from "./favoritos";
import {
  ORDEM_TIPO_FAVORITO,
  buscarFavoritos,
  botaoCopiarListaFavoritos,
  botaoLimparFiltrosFavoritos,
  consultaFavoritosAtiva,
  copiarListaFavoritos,
  formatarTextoListaFavoritos,
  htmlControlesFavoritos,
  htmlLimparFiltrosFavoritosSeAtivo,
  normalizarOrdemFavoritos,
  ordenarFavoritos,
  processarFavoritosVisiveis,
  temFiltrosFavoritosAtivos,
  urlOficialFavorito,
} from "./favoritos-filtros";
import { htmlPaginaFavoritos, renderizarFavoritos } from "./pagina-favoritos";
import { URL_CANONICA } from "./seo-meta";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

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

function fav(
  parcial: Partial<Favorito> &
    Pick<Favorito, "id" | "tipo" | "titulo" | "href">,
): Favorito {
  return {
    subtitulo: undefined,
    salvoEm: 0,
    ...parcial,
  };
}

function amostraMista(): Favorito[] {
  const store = armazem();
  const itens = [
    itemFavoritoMunicipio("3550308", "São Paulo", "SP")!,
    itemFavoritoMunicipio("4106902", "Curitiba", "PR")!,
    itemFavoritoEstado("RJ", "Rio de Janeiro"),
    itemFavoritoMarca("fiat", "Fiat"),
    itemFavoritoModelo("vw", "gol", "Volkswagen Gol"),
    itemFavoritoRegiao("sul", "Sul"),
    itemFavoritoPesquisa(
      "#/pesquisa?cor=preta&tipo=AUTOMOVEL",
      "Automóvel preto",
    )!,
  ];
  // Insere do mais antigo ao mais recente (último fica no topo).
  let t = 1_000;
  for (const it of itens) {
    alternarFavoritoItem({ ...it, salvoEm: t }, store);
    t += 1_000;
  }
  return listarFavoritos(store);
}

describe("normalizarOrdemFavoritos", () => {
  it("aceita recentes, nome e tipo; inválido vira recentes", () => {
    expect(normalizarOrdemFavoritos("recentes")).toBe("recentes");
    expect(normalizarOrdemFavoritos("nome")).toBe("nome");
    expect(normalizarOrdemFavoritos("tipo")).toBe("tipo");
    expect(normalizarOrdemFavoritos("xyz")).toBe("recentes");
    expect(normalizarOrdemFavoritos(null)).toBe("recentes");
  });
});

describe("ordenarFavoritos", () => {
  const lista: Favorito[] = [
    fav({
      id: "municipio:2",
      tipo: "municipio",
      titulo: "Curitiba (PR)",
      href: "#/municipio/4106902",
      salvoEm: 100,
    }),
    fav({
      id: "marca:fiat",
      tipo: "marca",
      titulo: "Fiat",
      href: "#/marca/fiat",
      salvoEm: 300,
    }),
    fav({
      id: "estado:SP",
      tipo: "estado",
      titulo: "São Paulo (SP)",
      href: "#/estado/SP",
      salvoEm: 200,
    }),
    fav({
      id: "modelo:vw/gol",
      tipo: "modelo",
      titulo: "Volkswagen Gol",
      href: "#/modelo/vw/gol",
      salvoEm: 50,
    }),
    fav({
      id: "regiao:sul",
      tipo: "regiao",
      titulo: "Sul",
      href: "#/regiao/sul",
      salvoEm: 250,
    }),
    fav({
      id: "pesquisa:x",
      tipo: "pesquisa",
      titulo: "Automóvel preto",
      href: "#/pesquisa?cor=preta",
      salvoEm: 400,
    }),
  ];

  it("Mais recentes: salvoEm desc", () => {
    const ids = ordenarFavoritos(lista, "recentes").map((f) => f.id);
    expect(ids).toEqual([
      "pesquisa:x",
      "marca:fiat",
      "regiao:sul",
      "estado:SP",
      "municipio:2",
      "modelo:vw/gol",
    ]);
  });

  it("Nome A–Z: localeCompare pt-BR", () => {
    const titulos = ordenarFavoritos(lista, "nome").map((f) => f.titulo);
    expect(titulos).toEqual([
      "Automóvel preto",
      "Curitiba (PR)",
      "Fiat",
      "São Paulo (SP)",
      "Sul",
      "Volkswagen Gol",
    ]);
  });

  it("Por tipo: Município → Estado → Marca → Modelo → Região → Pesquisa", () => {
    expect([...ORDEM_TIPO_FAVORITO]).toEqual([
      "municipio",
      "estado",
      "marca",
      "modelo",
      "regiao",
      "pesquisa",
    ]);
    const tipos = ordenarFavoritos(lista, "tipo").map((f) => f.tipo);
    expect(tipos).toEqual([
      "municipio",
      "estado",
      "marca",
      "modelo",
      "regiao",
      "pesquisa",
    ]);
  });

  it("não muta a lista original", () => {
    const copia = [...lista];
    ordenarFavoritos(lista, "nome");
    expect(lista.map((f) => f.id)).toEqual(copia.map((f) => f.id));
  });
});

describe("buscarFavoritos (sem acento)", () => {
  const lista: Favorito[] = [
    fav({
      id: "municipio:sp",
      tipo: "municipio",
      titulo: "São Paulo (SP)",
      subtitulo: "Município",
      href: "#/municipio/3550308",
      salvoEm: 1,
    }),
    fav({
      id: "marca:citroen",
      tipo: "marca",
      titulo: "Citroën",
      subtitulo: "Marca",
      href: "#/marca/citroen",
      salvoEm: 2,
    }),
    fav({
      id: "estado:pr",
      tipo: "estado",
      titulo: "Paraná (PR)",
      href: "#/estado/PR",
      salvoEm: 3,
    }),
  ];

  it("casa título sem acento / maiúsculas", () => {
    expect(consultaFavoritosAtiva("SAO")).toBe("sao");
    expect(buscarFavoritos(lista, "sao paulo").map((f) => f.id)).toEqual([
      "municipio:sp",
    ]);
    expect(buscarFavoritos(lista, "CITROEN").map((f) => f.id)).toEqual([
      "marca:citroen",
    ]);
  });

  it("também busca no subtítulo / tipo", () => {
    expect(buscarFavoritos(lista, "municipio")).toHaveLength(1);
    expect(buscarFavoritos(lista, "marca").map((f) => f.id)).toEqual([
      "marca:citroen",
    ]);
  });

  it("consulta vazia devolve todos", () => {
    expect(buscarFavoritos(lista, "  ")).toHaveLength(3);
  });
});

describe("formatarTextoListaFavoritos", () => {
  it("monta cabeçalho SENATRAN/IBGE com nomes e URLs oficiais", () => {
    const itens: Favorito[] = [
      fav({
        id: "municipio:3550308",
        tipo: "municipio",
        titulo: "São Paulo (SP)",
        subtitulo: "Município",
        href: "#/municipio/3550308-sao-paulo",
        salvoEm: 1,
      }),
      fav({
        id: "marca:fiat",
        tipo: "marca",
        titulo: "Fiat",
        href: "#/marca/fiat",
        salvoEm: 2,
      }),
    ];
    const texto = formatarTextoListaFavoritos(itens);
    expect(texto).toContain(
      "Meus favoritos no Quantos Carros (SENATRAN/IBGE):",
    );
    expect(texto).toContain("• São Paulo (SP) — Município");
    expect(texto).toContain(
      urlOficialFavorito("#/municipio/3550308-sao-paulo"),
    );
    expect(texto).toContain("• Fiat — Marca");
    expect(texto).toContain(URL_CANONICA + "#/marca/fiat");
    expect(urlOficialFavorito("#/marca/fiat")).toBe(
      URL_CANONICA + "#/marca/fiat",
    );
  });
});

describe("htmlControlesFavoritos / página #/favoritos", () => {
  it("expõe busca, ordenação e Copiar lista", () => {
    const html = htmlControlesFavoritos("sao", "nome");
    expect(html).toContain("data-fav-busca");
    expect(html).toContain('role="search"');
    expect(html).toContain('enterkeyhint="search"');
    expect(html).toContain('value="sao"');
    expect(html).toContain("data-fav-busca-limpar");
    expect(html).toContain("data-fav-ordem");
    expect(html).toContain('value="nome" selected');
    expect(html).toContain("Mais recentes");
    expect(html).toContain("Nome A–Z");
    expect(html).toContain(">Tipo</option>");
    expect(botaoCopiarListaFavoritos()).toContain("Copiar lista");
    expect(botaoCopiarListaFavoritos()).toContain('aria-live="polite"');
  });

  it("htmlPaginaFavoritos inclui controles e aplica busca/ordem", () => {
    const lista = amostraMista();
    const html = htmlPaginaFavoritos(lista, "todos", {
      busca: "fiat",
      ordem: "nome",
    });
    expect(html).toContain("data-fav-controles");
    expect(html).toContain("Copiar lista");
    expect(html).toContain("Fiat");
    expect(html).not.toContain('data-fav-id="municipio:3550308"');
    expect(html).not.toContain("Nenhum favorito ainda");
  });

  it("busca sem resultado mostra Limpar busca", () => {
    const lista = amostraMista();
    const html = htmlPaginaFavoritos(lista, "todos", {
      busca: "zzzz-inexistente",
    });
    expect(html).toContain("Nenhum favorito corresponde à busca");
    expect(html).toContain(">Limpar busca</button>");
    expect(html).not.toContain('class="fav-lista"');
  });

  it("lista vazia não mostra controles de busca/ordem", () => {
    const html = htmlPaginaFavoritos([]);
    expect(html).not.toContain("data-fav-controles");
    expect(html).not.toContain("Copiar lista");
    expect(html).toContain("Nenhum favorito ainda");
  });

  it("processarFavoritosVisiveis combina busca + ordem", () => {
    const lista = amostraMista();
    const visiveis = processarFavoritosVisiveis(lista, "paulo", "tipo");
    expect(visiveis.every((f) => /paulo/i.test(f.titulo))).toBe(true);
  });
});

describe("copiarListaFavoritos", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("escreve na clipboard e sinaliza sucesso", async () => {
    const escritos: string[] = [];
    vi.stubGlobal("navigator", {
      clipboard: {
        writeText: async (t: string) => {
          escritos.push(t);
        },
      },
    });

    const status = { textContent: "" };
    const botao = {
      parentElement: {
        querySelector(sel: string) {
          return sel === "[data-copiar-status]" ? status : null;
        },
      },
    } as unknown as Element;

    const itens: Favorito[] = [
      fav({
        id: "marca:fiat",
        tipo: "marca",
        titulo: "Fiat",
        href: "#/marca/fiat",
        salvoEm: 1,
      }),
    ];
    const ok = await copiarListaFavoritos(botao, itens);
    expect(ok).toBe(true);
    expect(escritos[0]).toContain("Fiat");
    expect(escritos[0]).toContain(URL_CANONICA + "#/marca/fiat");
    expect(status.textContent).toBe("Lista copiada!");
  });
});

describe("renderizarFavoritos com busca/ordem", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("digitar na busca filtra a lista na página", () => {
    const store = armazem();
    alternarFavoritoItem(
      itemFavoritoMunicipio("3550308", "São Paulo", "SP")!,
      store,
    );
    alternarFavoritoItem(itemFavoritoMarca("fiat", "Fiat"), store);

    const listeners = new Map<string, EventListener>();
    const container = {
      innerHTML: "",
      addEventListener(tipo: string, fn: EventListener) {
        listeners.set(tipo, fn);
      },
      removeEventListener(tipo: string) {
        listeners.delete(tipo);
      },
      querySelector(sel: string) {
        if (sel === "[data-fav-limpar]") return null;
        if (sel === "[data-fav-busca]") {
          return {
            value: "fiat",
            selectionStart: 4,
            selectionEnd: 4,
            focus() {},
            setSelectionRange() {},
          };
        }
        return null;
      },
    } as unknown as HTMLElement;

    const doc = globalThis as { document?: { title: string } };
    const prev = doc.document;
    doc.document = { title: "" };

    try {
      renderizarFavoritos(container, store);
      expect(container.innerHTML).toContain('data-fav-id="municipio:3550308"');
      expect(container.innerHTML).toContain("Fiat");

      const input = listeners.get("input");
      expect(input).toBeTypeOf("function");
      const campo = {
        closest(sel: string) {
          if (sel === "[data-fav-busca]") {
            return { value: "fiat", selectionStart: 4, selectionEnd: 4 };
          }
          return null;
        },
      };
      input!({ target: campo } as unknown as Event);

      expect(container.innerHTML).toContain("Fiat");
      expect(container.innerHTML).not.toContain(
        'data-fav-id="municipio:3550308"',
      );
      expect(container.innerHTML).toContain('value="fiat"');
    } finally {
      if (prev === undefined) delete doc.document;
      else doc.document = prev;
    }
  });
});

describe("Limpar filtros (divulgação progressiva)", () => {
  it("só renderiza a pill com filtro ativo", () => {
    expect(temFiltrosFavoritosAtivos({ busca: "", ordem: "recentes" })).toBe(
      false,
    );
    expect(htmlLimparFiltrosFavoritosSeAtivo({ ordem: "recentes" })).toBe("");
    const html = htmlLimparFiltrosFavoritosSeAtivo({ busca: "sp" });
    expect(html).toContain("fav-limpar-filtros");
    expect(html).toContain("data-fav-limpar-filtros");
    expect(html).toContain(">Limpar filtro</button>");
    expect(botaoLimparFiltrosFavoritos()).toContain(">Limpar filtros</button>");
  });

  it("página com filtro ativo inclui Limpar; lista limpa não", () => {
    const lista = amostraMista();
    expect(htmlPaginaFavoritos(lista)).not.toContain("data-fav-limpar-filtros");
    expect(htmlPaginaFavoritos(lista, "marca-modelo")).toContain(
      "data-fav-limpar-filtros",
    );
    expect(htmlPaginaFavoritos(lista, "todos", { ordem: "nome" })).toContain(
      "data-fav-limpar-filtros",
    );
  });
});

describe("CSS favoritos-filtros", () => {
  it("alvos ≥44px, sem overflow e oculto em @media print", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const ux = readFileSync(
      new URL("./favoritos-ux-moderno.css", import.meta.url),
      "utf8",
    );
    const fonte = readFileSync(
      new URL("./favoritos-filtros.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./favoritos-ux-moderno.css"');
    expect(fonte).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(css).toContain(".fav-controles");
    expect(css).toContain(".fav-busca-input");
    expect(css).toContain(".fav-ordem");
    expect(css).toContain(".fav-copiar-lista");
    expect(css).toMatch(/\.fav-busca-input\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-busca-limpar\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-ordem\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-copiar-lista\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-controles\s*\{[^}]*max-width:\s*100%/);
    expect(css).toMatch(/@media print[\s\S]*\.fav-controles/);
    expect(css).toMatch(/@media print[\s\S]*\.fav-copiar-lista/);
    expect(css).toMatch(/@media print[\s\S]*\[data-fav-busca\]/);
    expect(ux).toContain(".fav-limpar-filtros");
    expect(ux).toContain("font-variant-numeric: tabular-nums");
    expect(ux).toMatch(/@media print[\s\S]*\.fav-limpar-filtros/);
  });
});
