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
import { MAX_CIDADES } from "./comparar";
import {
  ARIA_BREADCRUMB_FAVORITOS,
  HASH_FAV_EXCLUSIVOS_CARROS,
  HASH_FAV_EXCLUSIVOS_MOTOS,
  HASH_FAVORITOS,
  HASH_INICIO_FAVORITOS,
  HASH_RANKING_FAVORITOS,
  atalhosEstadoVazioFavoritos,
  botaoLimparTodosConfirmando,
  botaoLimparTodosFavoritos,
  categoriasComFavoritos,
  chavesModelosFavoritos,
  codigosMunicipiosFavoritos,
  contagensFavoritos,
  deveExibirFiltrosTipo,
  deveExibirFiltrosUf,
  filtrarFavoritos,
  filtrarFavoritosPorUf,
  hrefCompararEstadosFavoritos,
  hrefCompararMunicipiosFavoritos,
  hrefDueloModelosFavoritos,
  htmlBreadcrumbFavoritos,
  htmlCompararRapidoFavoritos,
  htmlEstadoVazioFavoritos,
  htmlPaginaFavoritos,
  qtdCompararMunicipiosFavoritos,
  renderizarFavoritos,
  rotuloCompararMunicipiosFavoritos,
  sincronizarBotaoLimparTodos,
  ufsEstadosFavoritos,
  ufsMunicipiosFavoritos,
} from "./pagina-favoritos";
import { HASH_EXCLUSIVOS, HASH_PESQUISA, lerRota } from "./rotas";
import { metaPorRota, breadcrumbPorRota, URL_CANONICA } from "./seo-meta";
import * as toast from "./toast";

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

const SP = "3550308";
const RJ = "3304557";
const BH = "3106200";

function amostraFavoritos(): Favorito[] {
  const store = armazem();
  const itens = [
    itemFavoritoMunicipio(SP, "São Paulo", "SP")!,
    itemFavoritoMunicipio(RJ, "Rio de Janeiro", "RJ")!,
    itemFavoritoMunicipio(BH, "Belo Horizonte", "MG")!,
    itemFavoritoEstado("SP", "São Paulo"),
    itemFavoritoEstado("RJ", "Rio de Janeiro"),
    itemFavoritoRegiao("sudeste", "Sudeste"),
    itemFavoritoMarca("fiat", "Fiat"),
    itemFavoritoModelo("vw", "gol", "Volkswagen Gol"),
    itemFavoritoModelo("fiat", "uno", "Fiat Uno"),
    itemFavoritoPesquisa(
      "#/pesquisa?cor=preta&tipo=AUTOMOVEL",
      "Automóvel preto",
    )!,
  ];
  for (const it of [...itens].reverse()) {
    alternarFavoritoItem(it, store);
  }
  return listarFavoritos(store);
}

describe("rota #/favoritos", () => {
  it("reconhece #/favoritos com ou sem barra", () => {
    expect(lerRota("#/favoritos")).toEqual({ pagina: "favoritos" });
    expect(lerRota("#/favoritos/")).toEqual({ pagina: "favoritos" });
    expect(lerRota("#/FAVORITOS")).toEqual({ pagina: "favoritos" });
    expect(HASH_FAVORITOS).toBe("#/favoritos");
  });

  it("não confunde com outras rotas", () => {
    expect(lerRota("#/favoritos/x")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/favorito")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/pesquisa")).toEqual({ pagina: "pesquisa" });
  });

  it("main.ts carrega a página só via import() dinâmico", () => {
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(main).toContain('import("./pagina-favoritos")');
    expect(main).not.toMatch(
      /import\s+\{[^}]*renderizarFavoritos[^}]*\}\s+from\s+"\.\/pagina-favoritos"/,
    );
    expect(main).toContain('rota.pagina === "favoritos"');
  });
});

describe("seo #/favoritos", () => {
  it("define title, description e breadcrumb", () => {
    const rota = lerRota("#/favoritos");
    const meta = metaPorRota(rota);
    expect(meta.titulo).toMatch(/Favoritos/);
    expect(meta.descricao.length).toBeGreaterThan(40);
    expect(meta.descricao).toMatch(/favoritos|navegador/i);
    expect(meta.url).toBe(URL_CANONICA + "#/favoritos");
    expect(breadcrumbPorRota(rota)?.map((i) => i.nome)).toEqual([
      "Início",
      "Favoritos",
    ]);
  });
});

describe("filtragem e contagens", () => {
  const lista = amostraFavoritos();

  it("conta por categoria com Marcas/Modelos agrupados", () => {
    const c = contagensFavoritos(lista);
    expect(c.todos).toBe(10);
    expect(c.municipio).toBe(3);
    expect(c.estado).toBe(2);
    expect(c.regiao).toBe(1);
    expect(c["marca-modelo"]).toBe(3);
    expect(c.pesquisa).toBe(1);
  });

  it("filtra por tipo", () => {
    expect(filtrarFavoritos(lista, "municipio")).toHaveLength(3);
    expect(filtrarFavoritos(lista, "estado")).toHaveLength(2);
    expect(filtrarFavoritos(lista, "regiao")).toHaveLength(1);
    expect(filtrarFavoritos(lista, "pesquisa")).toHaveLength(1);
    const mm = filtrarFavoritos(lista, "marca-modelo");
    expect(mm).toHaveLength(3);
    expect(mm.every((f) => f.tipo === "marca" || f.tipo === "modelo")).toBe(
      true,
    );
    expect(filtrarFavoritos(lista, "todos")).toHaveLength(lista.length);
  });

  it("HTML dos filtros mostra contadores reais e aria-pressed", () => {
    const html = htmlPaginaFavoritos(lista, "municipio");
    expect(html).toContain('data-fav-filtro="municipio"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Municípios");
    expect(html).toContain("Marcas/Modelos");
    expect(html).toMatch(/Municípios[\s\S]*?>3</);
    expect(html).toMatch(/Estados[\s\S]*?>2</);
    expect(html).toMatch(/Marcas\/Modelos[\s\S]*?>3</);
    // Só municípios na lista filtrada (nome + UF separados no card).
    expect(html).toContain('class="fav-item-titulo">São Paulo</span>');
    expect(html).toContain('class="fav-item-uf">SP</span>');
    expect(html).toContain('data-fav-id="municipio:3550308"');
    expect(html).not.toContain('data-fav-id="estado:SP"');
  });

  it("omite filtros por tipo com uma só categoria", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(
      itemFavoritoMunicipio(RJ, "Rio de Janeiro", "RJ")!,
      store,
    );
    const soMun = listarFavoritos(store);
    expect(deveExibirFiltrosTipo(contagensFavoritos(soMun))).toBe(false);
    expect(categoriasComFavoritos(contagensFavoritos(soMun))).toEqual([
      "municipio",
    ]);
    const html = htmlPaginaFavoritos(soMun);
    expect(html).not.toContain('data-fav-filtro="municipio"');
    expect(html).not.toContain("Marcas/Modelos");
  });

  it("filtro por UF só com municípios em 2+ estados", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(
      itemFavoritoMunicipio(RJ, "Rio de Janeiro", "RJ")!,
      store,
    );
    alternarFavoritoItem(
      itemFavoritoMunicipio(BH, "Belo Horizonte", "MG")!,
      store,
    );
    const soMun = listarFavoritos(store);
    expect(deveExibirFiltrosUf(soMun)).toBe(true);
    expect(ufsMunicipiosFavoritos(soMun)).toEqual(["MG", "RJ", "SP"]);
    const html = htmlPaginaFavoritos(soMun, "todos", { filtroUf: "SP" });
    expect(html).toContain('data-fav-filtro-uf="SP"');
    expect(html).toContain('data-fav-filtro-uf=""');
    expect(html).toContain('data-fav-id="municipio:3550308"');
    expect(html).toContain('class="fav-item-titulo">São Paulo</span>');
    expect(html).not.toContain('data-fav-id="municipio:3304557"');
    expect(filtrarFavoritosPorUf(soMun, "RJ")).toHaveLength(1);

    // Uma só UF → sem pílulas.
    const umEstado = armazem();
    alternarFavoritoItem(
      itemFavoritoMunicipio(SP, "São Paulo", "SP")!,
      umEstado,
    );
    alternarFavoritoItem(
      itemFavoritoMunicipio("3509502", "Campinas", "SP")!,
      umEstado,
    );
    expect(deveExibirFiltrosUf(listarFavoritos(umEstado))).toBe(false);
    expect(htmlPaginaFavoritos(listarFavoritos(umEstado))).not.toContain(
      "data-fav-filtro-uf",
    );
  });

  it("não mistura filtro por UF com múltiplos tipos", () => {
    expect(deveExibirFiltrosUf(lista)).toBe(false);
    expect(htmlPaginaFavoritos(lista)).not.toContain("data-fav-filtro-uf");
    expect(deveExibirFiltrosTipo(contagensFavoritos(lista))).toBe(true);
  });
});

describe("atalhos Comparar / Duelar", () => {
  it("gera link Comparar com até MAX_CIDADES municípios", () => {
    const lista = amostraFavoritos();
    const codigos = codigosMunicipiosFavoritos(lista);
    expect(codigos.length).toBeGreaterThanOrEqual(2);
    const qtd = qtdCompararMunicipiosFavoritos(lista);
    expect(qtd).toBe(Math.min(codigos.length, MAX_CIDADES));
    const href = hrefCompararMunicipiosFavoritos(lista);
    expect(href).toBe(
      `#/comparar?cidades=${codigos.slice(0, MAX_CIDADES).join(",")}`,
    );
    const rotulo = rotuloCompararMunicipiosFavoritos(qtd);
    expect(rotulo).toBe(
      qtd === 2 ? "Comparar 2 primeiras" : `Comparar ${qtd} primeiras`,
    );
    const html = htmlPaginaFavoritos(lista);
    expect(html).toContain(rotulo);
    expect(html).toContain(`href="${href}"`);
    expect(html).toContain("data-fav-comparar-rapido");
    expect(htmlCompararRapidoFavoritos(lista)).toContain(rotulo);
  });

  it("gera link Comparar com os estados favoritos (máx. do comparador)", () => {
    const lista = amostraFavoritos();
    const ufs = ufsEstadosFavoritos(lista);
    expect(ufs).toEqual(["SP", "RJ"]);
    const href = hrefCompararEstadosFavoritos(lista);
    expect(href).toBe("#/comparar/estados?itens=SP,RJ");
    expect(htmlPaginaFavoritos(lista)).toContain("Comparar 2 estados");
  });

  it("gera link Duelar com os modelos favoritos (máx. do comparador)", () => {
    const lista = amostraFavoritos();
    const modelos = chavesModelosFavoritos(lista);
    expect(modelos.length).toBeGreaterThanOrEqual(2);
    const href = hrefDueloModelosFavoritos(lista);
    expect(href).toBe(`#/comparar/modelos?itens=${modelos[0]},${modelos[1]}`);
    expect(htmlPaginaFavoritos(lista)).toContain("Duelar 2 modelos");
    expect(htmlPaginaFavoritos(lista)).toContain(`href="${href}"`);
  });

  it("omite atalhos com menos de 2 itens do tipo", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(itemFavoritoEstado("SP", "São Paulo"), store);
    alternarFavoritoItem(
      itemFavoritoModelo("vw", "gol", "Volkswagen Gol"),
      store,
    );
    const lista = listarFavoritos(store);
    expect(hrefCompararMunicipiosFavoritos(lista)).toBeNull();
    expect(hrefCompararEstadosFavoritos(lista)).toBeNull();
    expect(hrefDueloModelosFavoritos(lista)).toBeNull();
    const html = htmlPaginaFavoritos(lista);
    expect(html).not.toContain("Comparar 2 primeiras");
    expect(html).not.toContain("data-fav-comparar-rapido");
    expect(html).not.toContain("Duelar 2 modelos");
    expect(htmlCompararRapidoFavoritos(lista)).toBe("");
  });
});

describe("remoção individual", () => {
  it("botão Remover tem alvo acessível e data-fav-remover", () => {
    const lista = amostraFavoritos();
    const html = htmlPaginaFavoritos(lista);
    expect(html).toContain('data-fav-remover="municipio:3550308"');
    expect(html).toContain('aria-label="Remover São Paulo (SP) dos favoritos"');
    expect(html).toContain(">Remover</button>");
  });

  it("renderizarFavoritos remove item, persiste e avisa via toast", () => {
    const store = armazem();
    alternarFavoritoItem(itemFavoritoMunicipio(SP, "São Paulo", "SP")!, store);
    alternarFavoritoItem(
      itemFavoritoMunicipio(RJ, "Rio de Janeiro", "RJ")!,
      store,
    );

    const toastSpy = vi
      .spyOn(toast, "mostrarToast")
      .mockImplementation(() => undefined);

    const classes = new Set<string>();
    const listeners = new Map<string, EventListener>();
    const container = {
      innerHTML: "",
      classList: {
        add(...nomes: string[]) {
          for (const n of nomes) classes.add(n);
        },
      },
      addEventListener(tipo: string, fn: EventListener) {
        listeners.set(tipo, fn);
      },
      removeEventListener(tipo: string) {
        listeners.delete(tipo);
      },
      querySelector(sel: string) {
        if (sel === "[data-fav-limpar]") return null;
        return null;
      },
    } as unknown as HTMLElement;

    // Stub mínimo de document.title
    const doc = globalThis as { document?: { title: string } };
    const prev = doc.document;
    doc.document = { title: "" };

    try {
      renderizarFavoritos(container, store);
      expect(classes.has("df-ui")).toBe(true);
      expect(classes.has("fav-moderno")).toBe(true);
      expect(classes.has("fav-cards")).toBe(true);
      expect(container.innerHTML).toContain('data-fav-id="municipio:3550308"');
      expect(container.innerHTML).toContain('data-fav-id="municipio:3304557"');
      expect(container.innerHTML).toContain(
        'class="fav-item-titulo">São Paulo</span>',
      );
      expect(container.innerHTML).toContain(
        'class="fav-item-titulo">Rio de Janeiro</span>',
      );

      const click = listeners.get("click");
      expect(click).toBeTypeOf("function");
      const botao = {
        closest(sel: string) {
          if (sel === "[data-fav-remover]") {
            return {
              getAttribute(nome: string) {
                return nome === "data-fav-remover" ? `municipio:${SP}` : null;
              },
            };
          }
          return null;
        },
      };
      click!({ target: botao } as unknown as Event);

      expect(listarFavoritos(store).map((f) => f.id)).toEqual([
        `municipio:${RJ}`,
      ]);
      expect(container.innerHTML).not.toContain(
        'data-fav-id="municipio:3550308"',
      );
      expect(container.innerHTML).toContain('data-fav-id="municipio:3304557"');
      expect(container.innerHTML).toContain(
        'class="fav-item-titulo">Rio de Janeiro</span>',
      );
      expect(toastSpy).toHaveBeenCalledWith("Removido dos favoritos");
    } finally {
      toastSpy.mockRestore();
      if (prev === undefined) delete doc.document;
      else doc.document = prev;
    }
  });
});

describe("breadcrumb Início › Favoritos", () => {
  it("emite Início › Favoritos com aria-label e aria-current", () => {
    const html = htmlBreadcrumbFavoritos();
    expect(html).toContain('aria-label="' + ARIA_BREADCRUMB_FAVORITOS + '"');
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain("data-fav-breadcrumb");
    expect(html).toContain(`href="${HASH_INICIO_FAVORITOS}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain(`href="${HASH_FAVORITOS}"`);
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">Favoritos</a>");
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(
      new RegExp(`href="${HASH_INICIO_FAVORITOS}"(?![^>]*aria-current)`),
    );
  });

  it("htmlPaginaFavoritos inclui o breadcrumb no topo", () => {
    const html = htmlPaginaFavoritos([]);
    expect(html).toContain(htmlBreadcrumbFavoritos());
    expect(html.indexOf("data-fav-breadcrumb")).toBeLessThan(
      html.indexOf("municipio-titulo"),
    );
  });
});

describe("estado vazio", () => {
  it("explica como salvar e oferece atalhos de descoberta (carros ≠ motos)", () => {
    const html = htmlEstadoVazioFavoritos();
    expect(html).toContain("Nenhum favorito ainda");
    expect(html).toMatch(/estrela|★/);
    expect(html).toContain('aria-label="Começar a explorar"');
    expect(html).toContain("data-voltar");
    expect(html).toContain("Mapa interativo");
    expect(html).toContain(`href="${HASH_INICIO_FAVORITOS}"`);
    expect(html).toContain("Pesquisar cidade ou marca");
    expect(html).toContain(`href="${HASH_PESQUISA}"`);
    expect(html).toContain("Rankings");
    expect(html).toContain(`href="${HASH_RANKING_FAVORITOS}"`);
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain(`href="${HASH_FAV_EXCLUSIVOS_CARROS}"`);
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain(`href="${HASH_FAV_EXCLUSIVOS_MOTOS}"`);
    expect(html).toContain("fav-vazio-acao--primaria");
    expect(html).not.toContain("Explorar destaques");
    expect(html).not.toContain("Carros e motos");
    // Carros e motos estritamente separados (hrefs distintos).
    expect(HASH_FAV_EXCLUSIVOS_CARROS).toBe(HASH_EXCLUSIVOS);
    expect(HASH_FAV_EXCLUSIVOS_MOTOS).toBe(
      `${HASH_EXCLUSIVOS}?cat=motos-exclusivas`,
    );
    expect(html.indexOf("Carros exclusivos")).toBeLessThan(
      html.indexOf("Motos exclusivas"),
    );
    expect(html.length).toBeLessThan(1200);
  });

  it("atalhosEstadoVazioFavoritos cobre as 5 rotas pedidas", () => {
    const atalhos = atalhosEstadoVazioFavoritos();
    expect(atalhos.map((a) => a.rotulo)).toEqual([
      "Mapa interativo",
      "Pesquisar cidade ou marca",
      "Rankings",
      "Carros exclusivos",
      "Motos exclusivas",
    ]);
    expect(atalhos.map((a) => a.href)).toEqual([
      "#/",
      "#/pesquisa",
      "#/ranking",
      "#/exclusivos",
      "#/exclusivos?cat=motos-exclusivas",
    ]);
  });

  it("htmlPaginaFavoritos usa o estado vazio sem filtros nem Limpar", () => {
    const html = htmlPaginaFavoritos([]);
    expect(html).toContain("Nenhum favorito ainda");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain('aria-label="Você está em"');
    expect(html).not.toContain("data-fav-filtro");
    expect(html).not.toContain("data-fav-filtro-uf");
    expect(html).not.toContain("data-fav-limpar");
    expect(html).not.toContain("data-fav-comparar-rapido");
    expect(html).not.toContain("Comparar 2 primeiras");
  });
});

describe("Limpar todos (confirmação em 2 cliques)", () => {
  it("botão alterna Limpar todos ↔ Confirmar?", () => {
    expect(botaoLimparTodosFavoritos(false)).toContain(
      ">Limpar todos</button>",
    );
    expect(botaoLimparTodosFavoritos(false)).not.toContain("data-confirmando");
    const conf = botaoLimparTodosFavoritos(true);
    expect(conf).toContain('data-confirmando="true"');
    expect(conf).toContain(">Confirmar?</button>");
  });

  it("sincronizarBotaoLimparTodos atualiza atributos", () => {
    const attrs = new Map<string, string>();
    const botao = {
      textContent: "Limpar todos",
      getAttribute(n: string) {
        return attrs.has(n) ? attrs.get(n)! : null;
      },
      setAttribute(n: string, v: string) {
        attrs.set(n, v);
      },
      removeAttribute(n: string) {
        attrs.delete(n);
      },
    } as unknown as HTMLElement;

    sincronizarBotaoLimparTodos(botao, true);
    expect(botaoLimparTodosConfirmando(botao)).toBe(true);
    expect(botao.textContent).toBe("Confirmar?");
    sincronizarBotaoLimparTodos(botao, false);
    expect(botaoLimparTodosConfirmando(botao)).toBe(false);
    expect(botao.textContent).toBe("Limpar todos");
  });
});

describe("CSS da página favoritos", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("define alvos ≥44px, evita overflow e limpa @media print", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const ui = readFileSync(
      new URL("./destaques-favoritos-ui.css", import.meta.url),
      "utf8",
    );
    const fav = readFileSync(
      new URL("./pagina-favoritos.css", import.meta.url),
      "utf8",
    );
    const moderno = readFileSync(
      new URL("./destaques-favoritos-moderno.css", import.meta.url),
      "utf8",
    );
    const favModerno = readFileSync(
      new URL("./favoritos-moderno.css", import.meta.url),
      "utf8",
    );
    const favUx = readFileSync(
      new URL("./favoritos-ux-moderno.css", import.meta.url),
      "utf8",
    );
    const paginaTs = readFileSync(
      new URL("./pagina-favoritos.ts", import.meta.url),
      "utf8",
    );
    expect(paginaTs).toContain('import "./favoritos-ux-moderno.css"');
    expect(css).toContain(".fav-lista");
    expect(css).toContain(".fav-atalho--destaque");
    expect(css).toContain(".fav-vazio");
    expect(css).toContain(".fav-controles");
    expect(css).toMatch(/\.fav-remover\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-limpar\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-atalho\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-busca-input\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-copiar-lista\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.fav-item\s*\{[^}]*max-width:\s*100%/);
    expect(css).toMatch(/@media print[\s\S]*\.fav-limpar/);
    expect(css).toMatch(/@media print[\s\S]*\.fav-remover/);
    expect(css).toMatch(/@media print[\s\S]*\.fav-filtros/);
    expect(css).toMatch(/@media print[\s\S]*\.fav-controles/);
    expect(ui).toContain(".df-fav-toolbar");
    expect(ui).toContain(".df-mais-acoes");
    expect(ui).toMatch(/@media print[\s\S]*\.df-mais-acoes/);
    expect(fav).toContain(".fav-comparar-rapido");
    expect(fav).toContain(".fav-filtros-uf");
    expect(fav).toMatch(/\.fav-comparar-rapido\s*\{[^}]*min-height:\s*44px/);
    expect(fav).toMatch(/\.fav-filtro[,\s][^}]*min-height:\s*44px/);
    expect(fav).toMatch(
      /\.fav-filtros \.mun-nav-secoes-rolagem\s*\{[^}]*flex-wrap:\s*wrap/,
    );
    expect(fav).toMatch(
      /@media \(max-width:\s*540px\)[\s\S]*flex-wrap:\s*wrap/,
    );
    expect(moderno).toContain(".df-fav-barra");
    expect(moderno).toContain(".fav-vazio");
    expect(moderno).toMatch(/@media \(prefers-reduced-motion:\s*reduce\)/);
    expect(moderno).toMatch(/@media print[\s\S]*\.df-fav-barra/);
    /* .df-ui .fav-filtros… é mais específica que .fav-filtros… — não pode forçar nowrap. */
    expect(moderno).toMatch(
      /\.df-ui \.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*?flex-wrap:\s*wrap/,
    );
    expect(moderno).toMatch(
      /\.df-ui \.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*?overflow-x:\s*visible/,
    );
    expect(moderno).not.toMatch(
      /\.df-ui \.fav-filtros \.mun-nav-secoes-rolagem\s*,[\s\S]*?\{[^}]*flex-wrap:\s*nowrap/,
    );
    expect(moderno).not.toMatch(
      /\.df-ui \.fav-filtros \.mun-nav-secoes-rolagem\s*\{[^}]*flex-wrap:\s*nowrap/,
    );
    /*
     * #/favoritos reusa #pagina-municipio. Seletores com ID + .fav-filtros
     * vencem `#pagina-municipio .mun-nav-secoes-rolagem { flex-wrap: nowrap }`
     * do mobile-polish (auditoria Playwright v26 pós-PR #1029).
     */
    expect(moderno).toContain(
      "#pagina-municipio .df-ui .fav-filtros .mun-nav-secoes-rolagem",
    );
    expect(moderno).toMatch(
      /#pagina-municipio \.df-ui \.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*?flex-wrap:\s*wrap/,
    );
    expect(moderno).toMatch(
      /#pagina-municipio \.df-ui \.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*?overflow-x:\s*visible/,
    );
    expect(fav).toMatch(/@media \(max-width:\s*360px\)/);
    expect(fav).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(fav).toMatch(/@media print[\s\S]*\.fav-comparar-rapido/);
    expect(fav).toMatch(/@media print[\s\S]*\.fav-filtros/);
    expect(favModerno).toContain(".fav-moderno");
    expect(favModerno).toContain(".fav-vazio-acao--primaria");
    expect(favModerno).toMatch(/@media \(max-width:\s*360px\)/);
    expect(favModerno).toMatch(/@media \(min-width:\s*1280px\)/);
    expect(favModerno).toMatch(/@media print[\s\S]*\.fav-remover/);
    expect(favUx).toContain(".fav-limpar-filtros");
    expect(favUx).toContain("font-variant-numeric: tabular-nums");
    expect(favUx).toContain(":focus-visible");
    expect(favUx).toContain('data-tema="escuro"');
    expect(favUx).toMatch(/@media \(max-width:\s*360px\)/);
    expect(favUx).toMatch(/@media print[\s\S]*\.fav-limpar-filtros/);
    expect(favUx).toMatch(
      /\.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*flex-wrap:\s*wrap/,
    );
    const favCards = readFileSync(
      new URL("./favoritos-cards-moderno.css", import.meta.url),
      "utf8",
    );
    expect(paginaTs).toContain('import "./favoritos-cards-moderno.css"');
    expect(favCards).toContain(".fav-cards");
    expect(favCards).toContain(".fav-item--cards");
    expect(favCards).toContain(".fav-comparar-rapido--discreto");
    expect(favCards).toMatch(/@media \(min-width:\s*1440px\)/);
  });

  it("mobile-polish exclui .fav-filtros do trilho #pagina-municipio e força wrap", () => {
    const polish = readFileSync(
      new URL("./mobile-polish.css", import.meta.url),
      "utf8",
    );
    const bloco640 = polish.match(
      /@media \(max-width:\s*640px\)\s*\{[\s\S]*?(?=@media|$)/,
    )?.[0];
    expect(bloco640).toBeTruthy();
    // Trilho nowrap do host #pagina-municipio não aplica a nav.fav-filtros.
    expect(bloco640).toMatch(
      /#pagina-municipio\s+\.mun-nav-secoes:not\(\.fav-filtros\)\s*>\s*\.mun-nav-secoes-rolagem/,
    );
    expect(bloco640).not.toMatch(
      /#pagina-municipio\s+\.mun-nav-secoes-rolagem\s*,/,
    );
    expect(bloco640).not.toMatch(
      /#pagina-municipio\s+\.mun-nav-secoes-rolagem\s*\{/,
    );
    // Wrap com ID vence qualquer trilho residual no mesmo host (360/390).
    expect(bloco640).toContain(
      "#pagina-municipio .fav-filtros .mun-nav-secoes-rolagem",
    );
    expect(bloco640).toMatch(
      /#pagina-municipio \.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*?flex-wrap:\s*wrap/,
    );
    expect(bloco640).toMatch(
      /#pagina-municipio \.fav-filtros \.mun-nav-secoes-rolagem[\s\S]*?overflow-x:\s*visible/,
    );
  });

  it("HTML enxuto: busca + Mais ações + atalho Comparar discreto", () => {
    const html = htmlPaginaFavoritos(amostraFavoritos());
    expect(html).toContain('class="df-fav-barra"');
    expect(html).toContain("Mais ações");
    expect(html).toContain("data-df-mais-acoes");
    expect(html).toContain("data-fav-busca");
    expect(html).toContain("data-fav-ordem");
    expect(html).toContain("Copiar lista");
    expect(html).toContain("data-fav-limpar");
    expect(html).toContain("Comparar 3 primeiras");
    expect(html).toContain("data-fav-comparar-rapido");
    expect(html).not.toContain("data-fav-limpar-filtros");
  });

  it("pill Limpar filtros só com filtro ativo (tipo/busca/ordem)", () => {
    const lista = amostraFavoritos();
    expect(htmlPaginaFavoritos(lista, "municipio")).toContain(
      "data-fav-limpar-filtros",
    );
    expect(htmlPaginaFavoritos(lista, "todos", { busca: "fiat" })).toContain(
      "data-fav-limpar-filtros",
    );
    expect(htmlPaginaFavoritos(lista, "todos", { ordem: "nome" })).toContain(
      "data-fav-limpar-filtros",
    );
    expect(htmlPaginaFavoritos([])).not.toContain("data-fav-limpar-filtros");
  });
});
