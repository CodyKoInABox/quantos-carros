import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import type { Dados } from "./dados";
import {
  HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
  interpretarIntencaoBuscaGlobal,
} from "./busca-global-intencao";
import {
  ATALHOS_DESTINO_PESQUISA,
  CTX_HREF_EXEMPLOS_PESQUISA,
  EXEMPLOS_GALERIA_PESQUISA,
  EXEMPLOS_PESQUISA,
  MUNICIPIOS_EXEMPLOS_PESQUISA,
  ORDEM_CATEGORIAS_EXEMPLO,
  ROTULOS_CATEGORIA_EXEMPLO,
  catalogoExemplosPesquisa,
  deveRecolherExemplosPorPadrao,
  destinoDoExemplo,
  estadoDoExemplo,
  exemploPesquisaValido,
  filtrosDoExemplo,
  hrefDoExemplo,
  htmlAtalhosDestinoPesquisa,
  htmlGaleriaExemplosPesquisa,
  ligarGaleriaExemplosPesquisa,
} from "./pesquisa-exemplos";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  quantidadeCriterios,
  type EstadoPesquisa,
} from "./pesquisa";
import {
  filtrosParserTemConteudo,
  hrefExclusivosDoParser,
  parsearBuscaRapida,
} from "./pesquisa-parser";

const ctx = CTX_HREF_EXEMPLOS_PESQUISA;
const catalogo = catalogoExemplosPesquisa();

describe("EXEMPLOS_PESQUISA (lista curada)", () => {
  it("não está vazia e cobre intenções cidade / estado / marca-modelo / exclusivos", () => {
    expect(EXEMPLOS_PESQUISA.length).toBeGreaterThanOrEqual(8);
    const cats = new Set(EXEMPLOS_PESQUISA.map((e) => e.categoria));
    for (const cat of ORDEM_CATEGORIAS_EXEMPLO) {
      expect(cats.has(cat)).toBe(true);
      expect(ROTULOS_CATEGORIA_EXEMPLO[cat].trim().length).toBeGreaterThan(0);
    }
    expect(ROTULOS_CATEGORIA_EXEMPLO.cidade).toBe("Cidade");
    expect(ROTULOS_CATEGORIA_EXEMPLO.estado).toBe("Estado");
    expect(ROTULOS_CATEGORIA_EXEMPLO.marcaModelo).toBe("Marca e modelo");
    expect(ROTULOS_CATEGORIA_EXEMPLO.exclusivos).toBe("Exclusivos");
  });

  it("inclui perguntas naturais de entrada (SP, Ferraris, Porsche 911, exclusivos)", () => {
    const textos = EXEMPLOS_PESQUISA.map((e) => e.texto);
    expect(textos).toContain("Quantos carros em São Paulo");
    expect(textos).toContain("Quantas Ferraris em SP");
    expect(textos).toContain("Porsche 911 em SP");
    expect(textos).toContain("Carros exclusivos em Curitiba");
    expect(textos).toContain("Motos exclusivas no PR");
    for (const t of textos) {
      expect(t.toLowerCase()).not.toContain("sem modelo informado");
    }
  });

  it("não tem ids, textos ou rótulos vazios/duplicados", () => {
    const ids = EXEMPLOS_PESQUISA.map((e) => e.id);
    const textos = EXEMPLOS_PESQUISA.map((e) => e.texto.trim().toLowerCase());
    const rotulos = EXEMPLOS_PESQUISA.map((e) => e.rotulo.trim().toLowerCase());

    for (const e of EXEMPLOS_PESQUISA) {
      expect(e.id.trim().length).toBeGreaterThan(0);
      expect(e.texto.trim().length).toBeGreaterThan(0);
      expect(e.rotulo.trim().length).toBeGreaterThan(0);
    }

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(textos).size).toBe(textos.length);
    expect(new Set(rotulos).size).toBe(rotulos.length);
  });

  it("inclui municípios IBGE reais usados pelos exemplos", () => {
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("4106902")).toBe(true); // Curitiba
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("2304400")).toBe(true); // Fortaleza
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("4202008")).toBe(true); // Balneário
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("3550308")).toBe(true); // São Paulo
  });
});

describe("ATALHOS_DESTINO_PESQUISA", () => {
  it("expõe frases NL reais + carros e motos exclusivos separados", () => {
    expect(ATALHOS_DESTINO_PESQUISA.length).toBe(9);
    const porId = Object.fromEntries(
      ATALHOS_DESTINO_PESQUISA.map((a) => [a.id, a]),
    );
    expect(porId["dest-brasil"]?.rotulo).toBe("Brasil inteiro");
    expect(porId["dest-brasil"]?.href).toBe("#/brasil");
    expect(porId["dest-ranking-estados"]?.rotulo).toBe(
      "estados com mais carros",
    );
    expect(porId["dest-ranking-estados"]?.href).toBe("#/ranking/estados");
    expect(porId["dest-ranking-motos-por-hab"]?.rotulo).toBe(
      "cidades com mais motos por habitante",
    );
    expect(porId["dest-ranking-motos-por-hab"]?.href).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(porId["dest-ranking-motos-por-hab"]?.href).toBe(
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    );
    expect(porId["dest-cmp-cidades"]?.rotulo).toBe(
      "comparar campinas e curitiba",
    );
    expect(porId["dest-cmp-cidades"]?.href).toBe(
      "#/comparar?cidades=3509502,4106902",
    );
    expect(porId["dest-cmp-estados"]?.rotulo).toBe("comparar sp e rj");
    expect(porId["dest-cmp-estados"]?.href).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
    expect(porId["dest-duelo-marcas"]?.rotulo).toBe("ferrari vs porsche");
    expect(porId["dest-duelo-marcas"]?.href).toBe(
      "#/comparar/marcas?itens=ferrari,porsche",
    );
    expect(porId["dest-historico"]?.rotulo).toBe("evolução da frota no brasil");
    expect(porId["dest-historico"]?.href).toBe("#/brasil/historico");
    expect(porId["dest-carros-exc"]?.rotulo).toBe("Carros exclusivos");
    expect(porId["dest-carros-exc"]?.href).toBe("#/exclusivos");
    expect(porId["dest-motos-exc"]?.rotulo).toBe("Motos exclusivas");
    expect(porId["dest-motos-exc"]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(porId["dest-carros-exc"]?.href).not.toBe(
      porId["dest-motos-exc"]?.href,
    );
    for (const a of ATALHOS_DESTINO_PESQUISA) {
      expect(a.rotulo.toLowerCase()).not.toContain("sem modelo informado");
      expect(a.href.toLowerCase()).not.toContain("sem-modelo");
      expect(a.href.startsWith("#/")).toBe(true);
    }
  });

  it("“cidades com mais motos por habitante” resolve via intenção NL para ranking densidades", () => {
    const href = HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO;
    expect(href).toBe("#/ranking/municipios?indicador=motocicletas-por-mil");
    expect(
      interpretarIntencaoBuscaGlobal("cidades com mais motos por habitante")
        .paginasPrioritarias,
    ).toEqual([href]);
    const atalho = ATALHOS_DESTINO_PESQUISA.find(
      (a) => a.id === "dest-ranking-motos-por-hab",
    );
    expect(atalho?.href).toBe(href);
  });

  it("htmlAtalhosDestinoPesquisa marca Ir direto para e data-pq-atalho-destino", () => {
    const html = htmlAtalhosDestinoPesquisa();
    expect(html).toContain("Ir direto para");
    expect(html).toContain("pq-exemplos-destino");
    expect(html).toContain("pq-exemplo-atalho");
    for (const a of ATALHOS_DESTINO_PESQUISA) {
      expect(html).toContain(`data-pq-atalho-destino="${a.id}"`);
      expect(html).toContain(`href="${a.href}"`);
      expect(html).toContain(a.rotulo);
    }
  });
});

describe("exemplos × pesquisa-parser / estado", () => {
  it.each(EXEMPLOS_PESQUISA)(
    "resolve filtros válidos: $id ($rotulo)",
    (exemplo) => {
      const filtros = filtrosDoExemplo(exemplo, catalogo);
      expect(filtrosParserTemConteudo(filtros)).toBe(true);

      const direto = parsearBuscaRapida(exemplo.texto, catalogo);
      expect(direto).toEqual(filtros);

      expect(exemploPesquisaValido(exemplo, ctx, catalogo)).toBe(true);

      const estado = estadoDoExemplo(exemplo, ctx, catalogo);
      const temLocalUtil = estado.local.tipo !== "brasil";
      expect(
        quantidadeCriterios(estado) >= 1 ||
          temLocalUtil ||
          estado.comparar !== null,
      ).toBe(true);
      expect(estado.q).toBe(exemplo.texto.trim().slice(0, 120));

      const hash = hashPesquisa(estado);
      expect(hash.startsWith("#/pesquisa")).toBe(true);
      expect(hash).toContain("?");

      if (exemplo.categoria === "comparacao") {
        expect(exemplo.comparar).toBeTruthy();
        expect(estado.comparar).toEqual(exemplo.comparar);
        expect(hash).toContain("comparar=");
      }
    },
  );

  it("Quantos carros em São Paulo → AUTOMOVEL + UF SP", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cidade-sp")!;
    expect(ex.texto).toBe("Quantos carros em São Paulo");
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.tipo).toBe("AUTOMOVEL");
    expect(f.local).toEqual({ tipo: "uf", valor: "SP" });
    expect(f.resto).not.toContain("quantos");
    const dest = destinoDoExemplo(ex, ctx, catalogo);
    expect(dest.tipo).toBe("pesquisa");
    if (dest.tipo === "pesquisa") {
      expect(hashPesquisa(dest.estado).startsWith("#/pesquisa")).toBe(true);
    }
  });

  it("Curitiba (pergunta natural) → município IBGE", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cidade-curitiba")!;
    expect(ex.texto.toLowerCase()).toContain("quantos carros");
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(f.tipo).toBe("AUTOMOVEL");
    expect(f.resto).not.toContain("quantos");
  });

  it("Fortaleza → município IBGE", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cidade-fortaleza")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.local).toEqual({ tipo: "municipio", valor: "2304400" });
  });

  it("Minas Gerais → UF", () => {
    const mg = EXEMPLOS_PESQUISA.find((e) => e.id === "estado-mg")!;
    expect(filtrosDoExemplo(mg, catalogo).local).toEqual({
      tipo: "uf",
      valor: "MG",
    });
  });

  it("Elétricos em São Paulo → combustível elétrico + UF SP", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "estado-eletricos-sp")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.combustivel).toBe("eletrico");
    expect(f.local).toEqual({ tipo: "uf", valor: "SP" });
  });

  it("Corolla em Curitiba → modelo + município", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "mm-corolla-curitiba")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.marca).toBe("toyota");
    expect(f.modelo).toBe("corolla");
    expect(f.local).toEqual({ tipo: "municipio", valor: "4106902" });
  });

  it("Quantas Ferraris em SP → ferrari + UF SP", () => {
    const ferrari = EXEMPLOS_PESQUISA.find((e) => e.id === "mm-ferrari-sp")!;
    expect(ferrari.texto.toLowerCase()).toContain("ferraris");
    const f = filtrosDoExemplo(ferrari, catalogo);
    expect(f.marca).toBe("ferrari");
    expect(f.local).toEqual({ tipo: "uf", valor: "SP" });
    expect(f.exclusivos).toBeUndefined();
  });

  it("Porsche 911 em SP → marca + modelo + UF", () => {
    const porsche = EXEMPLOS_PESQUISA.find(
      (e) => e.id === "mm-porsche-911-sp",
    )!;
    const f = filtrosDoExemplo(porsche, catalogo);
    expect(f.marca).toBe("porsche");
    expect(f.modelo).toBe("911");
    expect(f.local).toEqual({ tipo: "uf", valor: "SP" });
  });

  it("separação estrita: Carros exclusivos ≠ Motos exclusivas", () => {
    const carros = EXEMPLOS_PESQUISA.find(
      (e) => e.id === "exc-carros-curitiba",
    )!;
    const motos = EXEMPLOS_PESQUISA.find((e) => e.id === "exc-motos-pr")!;
    const fCarros = filtrosDoExemplo(carros, catalogo);
    const fMotos = filtrosDoExemplo(motos, catalogo);
    expect(fCarros.exclusivos).toBe("carros");
    expect(fMotos.exclusivos).toBe("motos");
    expect(fCarros.tipo).toBeUndefined();
    expect(fMotos.tipo).toBeUndefined();

    const hrefCarros = hrefExclusivosDoParser(fCarros)!;
    const hrefMotos = hrefExclusivosDoParser(fMotos)!;
    expect(hrefCarros).toBe("#/exclusivos?cidade=4106902");
    expect(hrefMotos).toBe("#/exclusivos?cat=motos-exclusivas&uf=pr");
    expect(hrefCarros).not.toBe(hrefMotos);
    expect(hrefCarros).not.toContain("motos-exclusivas");
    expect(hrefMotos).toContain("motos-exclusivas");

    expect(destinoDoExemplo(carros, ctx, catalogo)).toEqual({
      tipo: "exclusivos",
      href: hrefCarros,
    });
    expect(destinoDoExemplo(motos, ctx, catalogo)).toEqual({
      tipo: "exclusivos",
      href: hrefMotos,
    });
    expect(hrefDoExemplo(carros, ctx, catalogo)).toBe(hrefCarros);
    expect(hrefDoExemplo(motos, ctx, catalogo)).toBe(hrefMotos);
  });

  it("comparação Curitiba × São Paulo tem segundo município", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cmp-curitiba-sp")!;
    const estado = estadoDoExemplo(ex, ctx, catalogo);
    expect(estado.local).toEqual({ tipo: "municipio", codigo: "4106902" });
    expect(estado.comparar).toEqual({ tipo: "municipio", codigo: "3550308" });
    expect(estado.tipo).toBe("AUTOMOVEL");
  });
});

describe("EXEMPLOS_GALERIA_PESQUISA", () => {
  it("expõe sugestões por intenção sem comparação", () => {
    expect(EXEMPLOS_GALERIA_PESQUISA.length).toBeGreaterThanOrEqual(8);
    expect(EXEMPLOS_GALERIA_PESQUISA.length).toBeLessThanOrEqual(14);
    for (const ex of EXEMPLOS_GALERIA_PESQUISA) {
      expect(ex.categoria).not.toBe("comparacao");
      expect(EXEMPLOS_PESQUISA.some((e) => e.id === ex.id)).toBe(true);
    }
    const cats = new Set(EXEMPLOS_GALERIA_PESQUISA.map((e) => e.categoria));
    expect(cats.has("cidade")).toBe(true);
    expect(cats.has("estado")).toBe(true);
    expect(cats.has("marcaModelo")).toBe(true);
    expect(cats.has("exclusivos")).toBe(true);
  });
});

describe("htmlGaleriaExemplosPesquisa", () => {
  it("renderiza atalhos + seções por intenção com chips da galeria", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).toContain("data-pq-exemplos");
    expect(html).toContain("Por onde começar");
    expect(html).toContain("Perguntas naturais");
    expect(html).toContain("Ir direto para");
    expect(html).toContain("Brasil inteiro");
    expect(html).toContain("estados com mais carros");
    expect(html).toContain("cidades com mais motos por habitante");
    expect(html).toContain("comparar campinas e curitiba");
    expect(html).toContain("comparar sp e rj");
    expect(html).toContain("ferrari vs porsche");
    expect(html).toContain("evolução da frota no brasil");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain('href="#/ranking/estados"');
    expect(html).toContain(
      'href="#/ranking/municipios?indicador=motocicletas-por-mil"',
    );
    expect(html).toContain('href="#/comparar?cidades=3509502,4106902"');
    expect(html).toContain('href="#/comparar/estados?itens=SP,RJ"');
    expect(html).toContain('href="#/comparar/marcas?itens=ferrari,porsche"');
    expect(html).toContain('href="#/brasil/historico"');
    expect(html).not.toContain("Sem modelo informado");
    expect(html).toContain('class="pq-exemplos-grupos"');
    expect(html).toContain('class="pq-exemplos-grupo"');
    expect(html).toContain('class="pq-exemplos-cat"');
    expect(html).toContain("Cidade");
    expect(html).toContain("Estado");
    expect(html).toContain("Marca e modelo");
    expect(html).toContain("Exclusivos");
    expect(html).toContain("Quantos carros em São Paulo");
    expect(html).toContain("Quantas Ferraris em SP");
    expect(html).toContain("Porsche 911 em SP");
    expect(html).toContain("Carros exclusivos em Curitiba");
    expect(html).toContain("Motos exclusivas no PR");
    expect(html).toContain('href="#/exclusivos?cidade=4106902"');
    expect(html).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=pr"',
    );
    for (const ex of EXEMPLOS_GALERIA_PESQUISA) {
      expect(html).toContain(`data-pq-exemplo="${ex.id}"`);
      expect(html).toContain(ex.rotulo);
    }
    expect(html).not.toContain('data-pq-exemplo="cmp-curitiba-sp"');
    expect(html).not.toContain("pq-exemplo-chip-cat");
    expect(html).not.toContain("Sem modelo informado");
  });

  it("recolhe por padrão quando já há filtros e mostra toggle", () => {
    const comFiltro = {
      ...ESTADO_PESQUISA_PADRAO,
      combustivel: "eletrico",
      local: { tipo: "uf" as const, uf: "SP" },
    };
    expect(deveRecolherExemplosPorPadrao(comFiltro)).toBe(true);
    const html = htmlGaleriaExemplosPesquisa(comFiltro, {
      aberto: false,
      ctx,
      catalogo,
    });
    expect(html).toContain("pq-exemplos-recolhido");
    expect(html).toContain("Mostrar exemplos");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("hidden");
  });

  it("sem filtros: galeria aberta sem toggle de poluição", () => {
    expect(deveRecolherExemplosPorPadrao(ESTADO_PESQUISA_PADRAO)).toBe(false);
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).not.toContain("pq-exemplos-recolhido");
    expect(html).not.toContain("data-pq-exemplos-toggle");
  });

  it("com histórico recente: recolhe exemplos (sem empilhar blocos)", () => {
    expect(
      deveRecolherExemplosPorPadrao(ESTADO_PESQUISA_PADRAO, {
        temHistorico: true,
      }),
    ).toBe(true);
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      temHistorico: true,
      aberto: false,
      ctx,
      catalogo,
    });
    expect(html).toContain("pq-exemplos-recolhido");
    expect(html).toContain("Mostrar exemplos");
    expect(html).toContain('aria-label="Mostrar exemplos de busca"');
    expect(html).toContain('aria-expanded="false"');
  });

  it("chips e toggle têm aria-label claros em português", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).toContain('aria-label="Exemplos de busca"');
    expect(html).toContain('aria-label="Exemplo: Quantos carros em São Paulo"');
    expect(html).toContain('aria-label="Exemplo: Curitiba"');
    expect(html).toContain('aria-label="Exemplo: Corolla em Curitiba"');
    expect(html).toContain(
      'aria-label="Exemplo: Carros exclusivos em Curitiba"',
    );
    expect(html).toContain('aria-label="Exemplo: Motos exclusivas no PR"');
    expect(html).toContain('id="pq-exemplos-titulo"');
    expect(html).toContain('id="pq-ex-cat-cidade"');
    expect(html).toContain('id="pq-ex-cat-exclusivos"');
    expect(html).toContain('id="pq-ex-cat-destino"');
    expect(html).toContain("Brasil inteiro — panorama nacional");
  });
});

/** DOM mínimo (sem jsdom) para exercitar clique nos chips de exemplo. */
function montarDomGaleriaExemplos(ids: readonly string[]) {
  const clickFns = new Set<EventListener>();
  const chips = ids.map((id) => {
    const attrs = new Map<string, string>([["data-pq-exemplo", id]]);
    const chip = {
      getAttribute(nome: string) {
        return attrs.get(nome) ?? null;
      },
      closest(sel: string) {
        return sel === "[data-pq-exemplo]" ? chip : null;
      },
    };
    return chip;
  });
  const secao = {
    querySelector(sel: string) {
      if (sel === "[data-pq-exemplos-toggle]") return null;
      if (sel === "#pq-exemplos-corpo") return null;
      if (sel === "[data-pq-exemplos-status]") return null;
      return null;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (tipo === "click") clickFns.add(fn);
    },
    contains() {
      return true;
    },
    classList: { add() {}, remove() {} },
  };
  const container = {
    querySelector(sel: string) {
      return sel === "[data-pq-exemplos]" ? secao : null;
    },
  };
  return {
    container: container as unknown as HTMLElement,
    disparar(id: string) {
      const chip = chips.find((c) => c.getAttribute("data-pq-exemplo") === id);
      expect(chip).toBeTruthy();
      const ev = {
        target: chip,
        preventDefault: vi.fn(),
      } as unknown as Event;
      for (const fn of [...clickFns]) fn(ev);
      return ev as unknown as { preventDefault: ReturnType<typeof vi.fn> };
    },
  };
}

describe("ligarGaleriaExemplosPesquisa (clique executa pesquisa)", () => {
  const dados = {
    meta: {
      tipos: CTX_HREF_EXEMPLOS_PESQUISA.tipos,
      ufs: CTX_HREF_EXEMPLOS_PESQUISA.ufs,
    },
    municipios: CTX_HREF_EXEMPLOS_PESQUISA.municipios,
  } as unknown as Dados;

  it("clique em pergunta natural preenche e navega para #/pesquisa", () => {
    const { container, disparar } = montarDomGaleriaExemplos([
      "cidade-sp",
      "mm-ferrari-sp",
      "mm-porsche-911-sp",
    ]);
    const irPara = vi.fn<(e: EstadoPesquisa) => void>();
    const navegar = vi.fn<(href: string) => void>();
    ligarGaleriaExemplosPesquisa(
      container,
      dados,
      ESTADO_PESQUISA_PADRAO,
      irPara,
      catalogo,
      navegar,
    );

    disparar("cidade-sp");
    expect(irPara).toHaveBeenCalledTimes(1);
    expect(navegar).not.toHaveBeenCalled();
    const estadoSp = irPara.mock.calls[0]![0]!;
    expect(estadoSp.tipo).toBe("AUTOMOVEL");
    expect(estadoSp.local).toEqual({ tipo: "uf", uf: "SP" });
    expect(estadoSp.q).toBe("Quantos carros em São Paulo");
    expect(hashPesquisa(estadoSp).startsWith("#/pesquisa")).toBe(true);

    disparar("mm-ferrari-sp");
    expect(irPara).toHaveBeenCalledTimes(2);
    const estadoFerrari = irPara.mock.calls[1]![0]!;
    expect(estadoFerrari.marca).toBe("ferrari");
    expect(estadoFerrari.local).toEqual({ tipo: "uf", uf: "SP" });
    expect(estadoFerrari.q).toBe("Quantas Ferraris em SP");

    disparar("mm-porsche-911-sp");
    expect(irPara).toHaveBeenCalledTimes(3);
    const estadoPorsche = irPara.mock.calls[2]![0]!;
    expect(estadoPorsche.marca).toBe("porsche");
    expect(estadoPorsche.modelo).toBe("911");
    expect(estadoPorsche.local).toEqual({ tipo: "uf", uf: "SP" });
  });

  it("clique em exclusivos navega separado (carros ≠ motos)", () => {
    const { container, disparar } = montarDomGaleriaExemplos([
      "exc-carros-curitiba",
      "exc-motos-pr",
    ]);
    const irPara = vi.fn<(e: EstadoPesquisa) => void>();
    const navegar = vi.fn<(href: string) => void>();
    ligarGaleriaExemplosPesquisa(
      container,
      dados,
      ESTADO_PESQUISA_PADRAO,
      irPara,
      catalogo,
      navegar,
    );

    disparar("exc-carros-curitiba");
    expect(irPara).not.toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith("#/exclusivos?cidade=4106902");

    disparar("exc-motos-pr");
    expect(irPara).not.toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith(
      "#/exclusivos?cat=motos-exclusivas&uf=pr",
    );
    expect(navegar.mock.calls[0]![0]).not.toBe(navegar.mock.calls[1]![0]);
  });
});

describe("CSS galeria exemplos (pesquisa-moderna + ux-moderno)", () => {
  const dir = dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(join(dir, "pesquisa-moderna.css"), "utf8");
  const ux = readFileSync(join(dir, "pesquisa-ux-moderno.css"), "utf8");
  const disc = readFileSync(
    join(dir, "pesquisa-descoberta-moderno.css"),
    "utf8",
  );
  const fonte = readFileSync(join(dir, "pesquisa-exemplos.ts"), "utf8");

  it("define chips tocáveis ≥ 44px com wrap (sem corte horizontal)", () => {
    expect(css).toMatch(/\.pq-exemplo-chip[\s\S]*?min-height:\s*44px/);
    expect(css).toContain(".pq-exemplos-chips");
    expect(css).toMatch(/\.pq-exemplos-chips[\s\S]*?flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.pq-exemplos-chips[\s\S]*?overflow:\s*visible/);
  });

  it("descoberta agrupa por intenção com wrap e atalhos (sem scroll-x)", () => {
    expect(disc).toContain(".pq-exemplos-grupos");
    expect(disc).toContain(".pq-exemplos-grupo");
    expect(disc).toContain(".pq-exemplos-cat");
    expect(disc).toContain(".pq-exemplos-destino");
    expect(disc).toContain(".pq-exemplo-atalho");
    expect(disc).toMatch(/\.pq-exemplos-chips[\s\S]*?flex-wrap:\s*wrap/);
    expect(disc).toMatch(/overflow-x:\s*clip/);
  });

  it("respeita prefers-reduced-motion e some em @media print", () => {
    expect(css).toMatch(
      /prefers-reduced-motion:\s*reduce[\s\S]*?\.pq-exemplo-chip/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.pq-exemplos/);
    expect(css).toMatch(/@media print[\s\S]*\.pq-voltar/);
  });

  it("coluna central 64rem + mobile 360px sem overflow", () => {
    expect(css).toContain("max-width: min(64rem, 100%)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('html[data-tema="escuro"]');
  });

  it("importa CSS UX/descoberta e hierarquiza exemplos sob histórico", () => {
    expect(fonte).toContain('import "./pesquisa-ux-moderno.css"');
    expect(fonte).toContain('import "./pesquisa-descoberta-moderno.css"');
    expect(ux).toContain(":has(.pq-recentes)");
    expect(ux).toContain("prefers-reduced-motion");
    expect(ux).toMatch(/@media print[\s\S]*\.pq-exemplos/);
    expect(ux).toContain('data-tema="escuro"');
  });

  it("markup de descoberta inclui pq-descoberta e aria-live", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).toContain('class="pq-exemplos pq-descoberta"');
    expect(html).toContain("data-pq-exemplos-status");
    expect(html).toContain('aria-live="polite"');
  });
});
