import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";
import {
  CATALOGO_EXCLUSIVOS,
  CATEGORIAS_CARROS_EXCLUSIVOS,
  COMPARATIVOS_EXCLUSIVOS,
  ESTADO_EXCLUSIVOS_PADRAO,
  LIMIAR_RARIDADE,
  buscarCatalogoExclusivo,
  buscarCatalogoExclusivoDeChave,
  chipsCategoriaExclusivos,
  chipsRaridadeExclusivos,
  compararExclusivosCidades,
  filtrandoListagemExclusivos,
  composicaoCategoriasExclusivas,
  composicaoPaisesExclusivos,
  LIMITE_MODELOS_EXPANDIDO,
  LIMITE_MODELOS_PADRAO,
  ORDEM_EXCLUSIVOS_PADRAO,
  ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
  csvExclusivos,
  csvLinhasModelosExclusivos,
  csvModelosExclusivos,
  direcaoInicialOrdemExclusivos,
  direcaoInicialOrdemModelosExclusivos,
  ehCategoriaMoto,
  ehColunaOrdemExclusivos,
  ehColunaOrdemModelosExclusivos,
  ehRotaExclusivos,
  estadoOrdemDeLegadoExclusivos,
  exclusivosDoBrasil,
  exclusivosDoLugar,
  filtrarExclusivosPorGrupo,
  filtrarMarcasExclusivos,
  filtrarModelosExclusivos,
  filtrarOrdenarExclusivos,
  formatarOrdModelosExclusivos,
  hashExclusivos,
  hashExclusivosCidade,
  hashExclusivosDoGrupo,
  hashExclusivosUf,
  aplicarComModeloExclusivos,
  hashExclusivosEstado,
  tituloSeoExclusivos,
  descricaoSeoExclusivos,
  lerCategoriaExclusivos,
  lerEstadoExclusivos,
  lerOrdModelosExclusivos,
  sincronizarUrlExclusivos,
  sincronizarUrlOrdTabelasExclusivos,
  temOrdModelosExclusivosValido,
  botaoModeloAleatorioExclusivos,
  botaoSortearDueloExclusivos,
  botaoSortearDueloModelosExclusivos,
  linkCompararTopExclusivos,
  linkCompararTopModelosExclusivos,
  marcasElegiveisDueloExclusivos,
  modelosElegiveisSorteioExclusivos,
  modeloGenerico,
  montarComparativosExclusivos,
  montarExclusivos,
  montarExclusivosEstado,
  nomeArquivoCsvExclusivos,
  nomeArquivoCsvModelosExclusivos,
  nomePaisExclusivo,
  slugBuscaExclusivos,
  normalizarOrdemExclusivos,
  ordenarLinhasMarcasExclusivos,
  ordenarLinhasModelosExclusivos,
  paisDaOrigem,
  paisesExclusivos,
  partesOrigem,
  pctSegmentoExclusivo,
  proximaOrdemExclusivos,
  proximaOrdemModelosExclusivos,
  renderizarOrigemClicavel,
  renderizarSecaoExclusivosComparacao,
  renderizarSecaoExclusivosLugar,
  renderizarSecoesExclusivosComparacao,
  renderizarSecoesExclusivosLugar,
  renderizarTabelaExclusivosComparacao,
  ROTULO_GRUPO_EXCLUSIVOS,
  rotuloCategoriaExclusiva,
  serializarOrdemExclusivos,
  slugPaisOrigem,
  sortearDueloExclusivos,
  sortearDueloModelosExclusivos,
  sortearMarcaExclusiva,
  sortearModeloExclusivo,
  temMarcasParaDueloExclusivos,
  temModelosParaDueloExclusivos,
  textoContagemMarcasExclusivos,
  textoContagemModelosExclusivos,
  tipoExclusivoDaCategoria,
  tituloExclusivosLugar,
  topModelosExclusivos,
  vizinhasExclusivas,
  type CategoriaExclusivos,
  type ComparacaoExclusivosCidades,
  type EstadoExclusivos,
  type ItemModeloExclusivo,
  type MarcaExclusiva,
} from "./exclusivos";
import {
  atalhoCompararTopCidadesExclusivos,
  ehColunaOrdemEstadosExclusivos,
  direcaoInicialOrdemEstadosExclusivos,
  filtrarCidadesExclusivos,
  formatarOrdCidadesExclusivos,
  lerOrdCidadesExclusivos,
  nomeArquivoCsvExclusivosGeo,
  ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
  ORDEM_ESTADOS_EXCLUSIVOS_PADRAO,
  ordenarLinhasCidadesExclusivos,
  ordenarLinhasEstadosExclusivos,
  proximaOrdemEstadosExclusivos,
  csvEstadosExclusivos,
  temOrdCidadesExclusivosValido,
  type CidadeExclusivosGeo,
  type EstadoExclusivosGeo,
} from "./exclusivos-geo";
import { HASH_EXCLUSIVOS, lerRota } from "./rotas";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const indice: IndiceMM = decodificarIndice(
  ler<Parameters<typeof decodificarIndice>[0]>("mm/indice.json"),
);

describe("constantes", () => {
  it("exporta limiar de raridade 10", () => {
    expect(LIMIAR_RARIDADE).toBe(10);
  });

  it("curadoria usa só slugs presentes no índice", () => {
    const noIndice = new Set(indice.marcas.map((m) => m.slug));
    for (const cat of CATALOGO_EXCLUSIVOS) {
      for (const e of cat.marcas) {
        expect(noIndice.has(e.slug), e.slug).toBe(true);
        const marca = indice.marcas.find((m) => m.slug === e.slug)!;
        expect(marca.grupo, e.slug).toBe("veiculo");
        expect(marca.total, e.slug).toBeGreaterThan(0);
      }
    }
  });

  it("inclui raridades e fora-de-série reais do RENAVAM", () => {
    const porCat = Object.fromEntries(
      CATALOGO_EXCLUSIVOS.map((c) => [c.id, c.marcas.map((m) => m.slug)]),
    );
    expect(porCat.superesportivos).toEqual(expect.arrayContaining(["ruf"]));
    expect(porCat["alto-luxo"]).toEqual(
      expect.arrayContaining(["lincoln", "infiniti", "genesis"]),
    );
    expect(porCat["esportivos-iconicos"]).toEqual(
      expect.arrayContaining([
        "wiesmann",
        "jensen",
        "lancia",
        "abarth",
        "acura",
        "miura",
        "mp-lafer",
        "puma",
        "santa-matilde",
        "lobini",
      ]),
    );
    expect(porCat["eletricos-exclusivos"]).toEqual(
      expect.arrayContaining(["fisker"]),
    );

    const m = montarExclusivos(indice, "todas");
    for (const slug of [
      "ruf",
      "wiesmann",
      "fisker",
      "lobini",
      "genesis",
      "acura",
    ]) {
      expect(
        m.marcas.some((x) => x.slug === slug),
        slug,
      ).toBe(true);
    }
    expect(buscarCatalogoExclusivo("ruf")?.origem).toBe(
      "Alemanha · superesportivos",
    );
    expect(buscarCatalogoExclusivo("genesis")?.paisSlug).toBe("coreia-do-sul");
    expect(buscarCatalogoExclusivo("acura")?.paisSlug).toBe("japao");
    expect(buscarCatalogoExclusivo("miura")?.paisSlug).toBe("brasil");
    expect(buscarCatalogoExclusivo("fisker")?.categoria).toBe(
      "eletricos-exclusivos",
    );
  });

  it("tem comparativos prontos separados por tipo (carros × motos)", () => {
    expect(COMPARATIVOS_EXCLUSIVOS).toHaveLength(6);
    expect(COMPARATIVOS_EXCLUSIVOS.map((c) => c.titulo)).toEqual([
      "Ferrari × Lamborghini × McLaren",
      "Rolls-Royce × Bentley × Aston Martin",
      "Porsche × Ferrari × Maserati",
      "Tesla × Rivian × Zeekr",
      "Ducati × MV Agusta × Indian",
      "Harley-Davidson × Triumph × Ducati",
    ]);
    expect(
      COMPARATIVOS_EXCLUSIVOS.filter((c) => c.tipo === "carros"),
    ).toHaveLength(4);
    expect(
      COMPARATIVOS_EXCLUSIVOS.filter((c) => c.tipo === "motos"),
    ).toHaveLength(2);
  });

  it("helpers separam carros e motos", () => {
    expect(CATEGORIAS_CARROS_EXCLUSIVOS).toEqual([
      "superesportivos",
      "alto-luxo",
      "esportivos-iconicos",
      "eletricos-exclusivos",
    ]);
    expect(ehCategoriaMoto("motos-exclusivas")).toBe(true);
    expect(ehCategoriaMoto("todas")).toBe(false);
    expect(ehCategoriaMoto("superesportivos")).toBe(false);
    expect(tipoExclusivoDaCategoria("todas")).toBe("carros");
    expect(tipoExclusivoDaCategoria("alto-luxo")).toBe("carros");
    expect(tipoExclusivoDaCategoria("motos-exclusivas")).toBe("motos");
  });
});

describe("rota #/exclusivos", () => {
  it("reconhece o hash com ou sem barra e query", () => {
    expect(ehRotaExclusivos("#/exclusivos")).toBe(true);
    expect(ehRotaExclusivos("#/exclusivos/")).toBe(true);
    expect(ehRotaExclusivos("#/exclusivos?cat=superesportivos")).toBe(true);
    expect(ehRotaExclusivos("#/exclusivo")).toBe(false);
    expect(ehRotaExclusivos("#/destaques")).toBe(false);
  });

  it("lê a categoria do hash", () => {
    expect(lerCategoriaExclusivos("#/exclusivos")).toBe("todas");
    expect(lerCategoriaExclusivos("#/exclusivos?cat=superesportivos")).toBe(
      "superesportivos",
    );
    expect(lerCategoriaExclusivos("#/exclusivos?cat=alto-luxo")).toBe(
      "alto-luxo",
    );
    expect(lerCategoriaExclusivos("#/exclusivos?cat=inexistente")).toBe(
      "todas",
    );
    expect(lerCategoriaExclusivos("#/outra")).toBe("todas");
  });

  it("monta o hash canônico", () => {
    expect(hashExclusivos()).toBe(HASH_EXCLUSIVOS);
    expect(hashExclusivos("todas")).toBe("#/exclusivos");
    expect(hashExclusivos("motos-exclusivas")).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
  });

  it("lê e escreve o estado completo (padrões, query e round-trip)", () => {
    expect(lerEstadoExclusivos("#/exclusivos")).toEqual(
      ESTADO_EXCLUSIVOS_PADRAO,
    );
    expect(lerEstadoExclusivos("#/outra")).toEqual(ESTADO_EXCLUSIVOS_PADRAO);
    expect(hashExclusivosEstado(ESTADO_EXCLUSIVOS_PADRAO)).toBe("#/exclusivos");

    expect(
      lerEstadoExclusivos("#/exclusivos?cat=superesportivos"),
    ).toMatchObject({
      categoria: "superesportivos",
      ordem: ORDEM_EXCLUSIVOS_PADRAO,
      raras: false,
      busca: "",
      pais: "",
    });
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "superesportivos",
      }),
    ).toBe("#/exclusivos?cat=superesportivos");

    const completo: EstadoExclusivos = {
      categoria: "alto-luxo",
      ordem: { coluna: "veiculos", crescente: true },
      raras: true,
      busca: "Itália",
      pais: "italia",
      comModelo: false,
      regiao: "",
      uf: "",
      cidade: "",
      faixaRaridade: "todos",
      detalhe: "",
    };
    const h = hashExclusivosEstado(completo);
    expect(h).toContain("cat=alto-luxo");
    expect(h).toContain("ordem=raras");
    expect(h).toContain("raras=1");
    expect(h).toMatch(/q=It(á|%C3%A1)lia/);
    expect(h).toContain("pais=italia");
    expect(lerEstadoExclusivos(h)).toEqual(completo);

    expect(
      lerEstadoExclusivos("#/exclusivos?ordem=nome&q=ferrari"),
    ).toMatchObject({
      categoria: "todas",
      ordem: { coluna: "marca", crescente: true },
      raras: false,
      busca: "ferrari",
      pais: "",
    });
    expect(
      lerEstadoExclusivos("#/exclusivos?ordem=zzz&raras=sim&cat=x"),
    ).toEqual(ESTADO_EXCLUSIVOS_PADRAO);

    expect(lerEstadoExclusivos("#/exclusivos?ordem=pais")).toMatchObject({
      ordem: { coluna: "pais", crescente: true },
    });
    expect(lerEstadoExclusivos("#/exclusivos?ordem=pct&dir=asc")).toMatchObject(
      {
        ordem: { coluna: "pct", crescente: true },
      },
    );
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        ordem: { coluna: "modelos", crescente: false },
      }),
    ).toBe("#/exclusivos?ordem=modelos");
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        ordem: { coluna: "marca", crescente: false },
      }),
    ).toBe("#/exclusivos?ordem=marca&dir=desc");

    expect(lerEstadoExclusivos("#/exclusivos?pais=italia")).toMatchObject({
      pais: "italia",
    });
    expect(lerEstadoExclusivos("#/exclusivos?pais=reino-unido")).toMatchObject({
      pais: "reino-unido",
    });
    expect(lerEstadoExclusivos("#/exclusivos?pais=eua-irlanda")).toMatchObject({
      pais: "eua-irlanda",
    });
    expect(lerEstadoExclusivos("#/exclusivos?pais=marte")).toEqual(
      ESTADO_EXCLUSIVOS_PADRAO,
    );
    expect(
      hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, pais: "franca" }),
    ).toBe("#/exclusivos?pais=franca");
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        pais: "inexistente",
      }),
    ).toBe("#/exclusivos");

    expect(lerEstadoExclusivos("#/exclusivos?com_modelo=1")).toMatchObject({
      comModelo: true,
    });
    expect(
      hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, comModelo: true }),
    ).toBe("#/exclusivos?com_modelo=1");
    expect(nomeArquivoCsvExclusivos("todas", "", true)).toBe(
      "quantos-carros-exclusivos-com-modelo.csv",
    );

    // Retrocompatibilidade: APIs antigas continuam válidas.
    expect(lerCategoriaExclusivos("#/exclusivos?cat=superesportivos")).toBe(
      "superesportivos",
    );
    expect(hashExclusivos("superesportivos")).toBe(
      "#/exclusivos?cat=superesportivos",
    );
    expect(
      lerEstadoExclusivos(hashExclusivos("eletricos-exclusivos")),
    ).toMatchObject({
      categoria: "eletricos-exclusivos",
      ordem: ORDEM_EXCLUSIVOS_PADRAO,
      raras: false,
      busca: "",
      pais: "",
    });
  });

  it("lerRota reconhece a página", () => {
    expect(lerRota("#/exclusivos")).toEqual({ pagina: "exclusivos" });
    expect(lerRota("#/exclusivos?cat=porsche")).toEqual({
      pagina: "exclusivos",
    });
  });
});

describe("busca textual na URL (#/exclusivos ?q=)", () => {
  it("lê ?q= isolado, com trim e combinado com outros params", () => {
    expect(lerEstadoExclusivos("#/exclusivos").busca).toBe("");
    expect(lerEstadoExclusivos("#/exclusivos?q=ferrari").busca).toBe("ferrari");
    expect(lerEstadoExclusivos("#/exclusivos?q=%20ducati%20").busca).toBe(
      "ducati",
    );
    expect(
      lerEstadoExclusivos("#/exclusivos?cat=superesportivos&q=ferrari").busca,
    ).toBe("ferrari");
    expect(
      lerEstadoExclusivos(
        "#/exclusivos?cat=motos-exclusivas&com_modelo=1&q=ducati",
      ).busca,
    ).toBe("ducati");
    expect(lerEstadoExclusivos("#/marca/volkswagen?q=sp").busca).toBe("");
    expect(lerEstadoExclusivos("#/exclusivos?q=").busca).toBe("");
    expect(lerEstadoExclusivos("#/exclusivos?q=+++").busca).toBe("");
    expect(ehRotaExclusivos("#/exclusivos?q=ferrari")).toBe(true);
  });

  it("hash omite ?q= vazio e preserva demais params (cat, com_modelo, pais)", () => {
    expect(
      hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, busca: "" }),
    ).toBe("#/exclusivos");
    expect(
      hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, busca: "   " }),
    ).toBe("#/exclusivos");
    expect(
      hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, busca: "ferrari" }),
    ).toBe("#/exclusivos?q=ferrari");
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        busca: "alto luxo",
      }),
    ).toBe("#/exclusivos?q=alto%20luxo");
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "superesportivos",
        comModelo: true,
        busca: "ferrari",
      }),
    ).toBe("#/exclusivos?cat=superesportivos&q=ferrari&com_modelo=1");
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "motos-exclusivas",
        pais: "italia",
        busca: "ducati",
      }),
    ).toBe("#/exclusivos?cat=motos-exclusivas&q=ducati&pais=italia");
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "motos-exclusivas",
        comModelo: true,
        busca: "",
      }),
    ).toBe("#/exclusivos?cat=motos-exclusivas&com_modelo=1");
  });

  it("ida e volta: lerEstado + hash com ?q=", () => {
    for (const q of ["", "ferrari", "alto luxo"] as const) {
      const hash = hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        busca: q,
      });
      expect(lerEstadoExclusivos(hash).busca).toBe(q.trim());
      expect(lerRota(hash)).toEqual({ pagina: "exclusivos" });
    }
    const motos = hashExclusivosEstado({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      categoria: "motos-exclusivas",
      busca: "ducati",
      comModelo: true,
    });
    expect(lerEstadoExclusivos(motos)).toMatchObject({
      categoria: "motos-exclusivas",
      busca: "ducati",
      comModelo: true,
    });
  });

  it("carregamento inicial: ?q= filtra o catálogo na aba ativa (carros ≠ motos)", () => {
    const qCarros = lerEstadoExclusivos("#/exclusivos?q=ferrari").busca;
    expect(qCarros).toBe("ferrari");
    const carros = filtrarOrdenarExclusivos(montarExclusivos(indice, "todas"), {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: qCarros,
    });
    expect(carros.marcas.map((m) => m.slug)).toEqual(["ferrari"]);
    expect(
      carros.marcas.every(
        (m) => tipoExclusivoDaCategoria(m.categoria) === "carros",
      ),
    ).toBe(true);

    const estMotos = lerEstadoExclusivos(
      "#/exclusivos?cat=motos-exclusivas&q=ducati",
    );
    expect(estMotos.categoria).toBe("motos-exclusivas");
    expect(estMotos.busca).toBe("ducati");
    const motos = filtrarOrdenarExclusivos(
      montarExclusivos(indice, "motos-exclusivas"),
      estMotos,
    );
    expect(motos.marcas.map((m) => m.slug)).toEqual(["ducati"]);
    expect(
      motos.marcas.every(
        (m) => tipoExclusivoDaCategoria(m.categoria) === "motos",
      ),
    ).toBe(true);

    // ?q=ferrari na aba motos não mistura carros (recorte já é só motos).
    const ferrariNasMotos = filtrarOrdenarExclusivos(
      montarExclusivos(indice, "motos-exclusivas"),
      { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "ferrari" },
    );
    expect(ferrariNasMotos.marcas).toEqual([]);

    // Sem ?q=, o catálogo da aba permanece completo.
    expect(
      filtrarOrdenarExclusivos(
        montarExclusivos(indice, "todas"),
        ESTADO_EXCLUSIVOS_PADRAO,
      ).marcas.length,
    ).toBe(montarExclusivos(indice, "todas").marcas.length);
  });

  it("sincronizarUrlExclusivos usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlExclusivos(
      { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "ferrari" },
      { hashAtual: "#/exclusivos", replaceState },
    );
    expect(hash).toBe("#/exclusivos?q=ferrari");
    expect(calls).toEqual(["#/exclusivos?q=ferrari"]);

    calls.length = 0;
    sincronizarUrlExclusivos(
      { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "ferrari" },
      { hashAtual: "#/exclusivos?q=ferrari", replaceState },
    );
    expect(calls).toEqual([]);

    sincronizarUrlExclusivos(
      {
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "motos-exclusivas",
        comModelo: true,
        busca: "",
      },
      {
        hashAtual: "#/exclusivos?cat=motos-exclusivas&com_modelo=1&q=ducati",
        replaceState,
      },
    );
    expect(calls).toEqual(["#/exclusivos?cat=motos-exclusivas&com_modelo=1"]);
  });

  it("?q= nunca mistura carros e motos ao serializar a aba ativa", () => {
    const carros = hashExclusivosEstado({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: "ferrari",
    });
    expect(carros).toBe("#/exclusivos?q=ferrari");
    expect(lerEstadoExclusivos(carros).categoria).toBe("todas");
    expect(ehCategoriaMoto(lerEstadoExclusivos(carros).categoria)).toBe(false);

    const motos = hashExclusivosEstado({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      categoria: "motos-exclusivas",
      busca: "ducati",
    });
    expect(motos).toBe("#/exclusivos?cat=motos-exclusivas&q=ducati");
    expect(ehCategoriaMoto(lerEstadoExclusivos(motos).categoria)).toBe(true);

    // Troca de aba via hashExclusivos reinicia a busca (sem carregar q da outra aba).
    expect(hashExclusivos("motos-exclusivas")).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(hashExclusivos("todas")).toBe("#/exclusivos");
  });
});

describe("ordenação na URL (#/exclusivos ?ord_cidades= / ?ord_modelos=)", () => {
  it("leitura inicial: ?ord_modelos= e ?ord_cidades= (aria-sort / coluna ativa)", () => {
    expect(lerOrdModelosExclusivos("#/exclusivos")).toEqual(
      ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
    );
    expect(lerOrdCidadesExclusivos("#/exclusivos")).toEqual(
      ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
    );

    expect(lerOrdModelosExclusivos("#/exclusivos?ord_modelos=marca")).toEqual({
      coluna: "marca",
      crescente: true,
    });
    expect(
      lerOrdModelosExclusivos("#/exclusivos?ord_modelos=veiculos-asc"),
    ).toEqual({ coluna: "veiculos", crescente: true });
    expect(
      lerOrdModelosExclusivos(
        "#/exclusivos?cat=motos-exclusivas&q=ducati&ord_modelos=modelo-desc",
      ),
    ).toEqual({ coluna: "modelo", crescente: false });

    expect(lerOrdCidadesExclusivos("#/exclusivos?ord_cidades=nome")).toEqual({
      coluna: "nome",
      crescente: true,
    });
    expect(
      lerOrdCidadesExclusivos("#/exclusivos?ord_cidades=por100mil"),
    ).toEqual({ coluna: "por100mil", crescente: false });
    expect(lerOrdCidadesExclusivos("#/exclusivos?ord_cidades=qtd-asc")).toEqual(
      { coluna: "qtd", crescente: true },
    );

    // Ambos na mesma URL da aba ativa.
    const ambos =
      "#/exclusivos?q=ferrari&ord_cidades=uf&ord_modelos=marca-desc";
    expect(lerOrdCidadesExclusivos(ambos)).toEqual({
      coluna: "uf",
      crescente: true,
    });
    expect(lerOrdModelosExclusivos(ambos)).toEqual({
      coluna: "marca",
      crescente: false,
    });
    expect(lerEstadoExclusivos(ambos).busca).toBe("ferrari");
  });

  it("fallback seguro para valores inválidos", () => {
    expect(lerOrdModelosExclusivos("#/exclusivos?ord_modelos=xyz")).toEqual(
      ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
    );
    expect(
      lerOrdModelosExclusivos("#/exclusivos?ord_modelos=veiculos-up"),
    ).toEqual(ORDEM_MODELOS_EXCLUSIVOS_PADRAO);
    expect(lerOrdCidadesExclusivos("#/exclusivos?ord_cidades=")).toEqual(
      ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
    );
    expect(
      lerOrdCidadesExclusivos("#/exclusivos?ord_cidades=municipio"),
    ).toEqual(ORDEM_CIDADES_EXCLUSIVOS_PADRAO);
    expect(
      lerOrdModelosExclusivos("#/marca/volkswagen?ord_modelos=marca"),
    ).toEqual(ORDEM_MODELOS_EXCLUSIVOS_PADRAO);
    expect(lerOrdCidadesExclusivos("#/brasil?ord_cidades=nome")).toEqual(
      ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
    );
    expect(temOrdModelosExclusivosValido("#/exclusivos?ord_modelos=xyz")).toBe(
      false,
    );
    expect(temOrdCidadesExclusivosValido("#/exclusivos?ord_cidades=nome")).toBe(
      true,
    );
    expect(temOrdCidadesExclusivosValido("#/exclusivos?ord_cidades=xyz")).toBe(
      false,
    );
  });

  it("formatar omite o padrão e serializa coluna / coluna-direção", () => {
    expect(
      formatarOrdModelosExclusivos(ORDEM_MODELOS_EXCLUSIVOS_PADRAO),
    ).toBeNull();
    expect(
      formatarOrdCidadesExclusivos(ORDEM_CIDADES_EXCLUSIVOS_PADRAO),
    ).toBeNull();
    expect(
      formatarOrdModelosExclusivos({ coluna: "marca", crescente: true }),
    ).toBe("marca");
    expect(
      formatarOrdModelosExclusivos({ coluna: "veiculos", crescente: true }),
    ).toBe("veiculos-asc");
    expect(
      formatarOrdCidadesExclusivos({ coluna: "nome", crescente: true }),
    ).toBe("nome");
    expect(
      formatarOrdCidadesExclusivos({ coluna: "qtd", crescente: true }),
    ).toBe("qtd-asc");
    expect(
      formatarOrdCidadesExclusivos({ coluna: "por100mil", crescente: false }),
    ).toBe("por100mil");
  });

  it("hash omite no padrão, escreve quando difere e preserva ?q=", () => {
    expect(
      hashExclusivosEstado(ESTADO_EXCLUSIVOS_PADRAO, {
        ordModelos: formatarOrdModelosExclusivos(
          ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
        ),
        ordCidades: formatarOrdCidadesExclusivos(
          ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
        ),
      }),
    ).toBe("#/exclusivos");

    expect(
      hashExclusivosEstado(
        { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "ferrari" },
        {
          ordModelos: formatarOrdModelosExclusivos({
            coluna: "marca",
            crescente: true,
          }),
          ordCidades: formatarOrdCidadesExclusivos({
            coluna: "nome",
            crescente: true,
          }),
        },
      ),
    ).toBe("#/exclusivos?q=ferrari&ord_cidades=nome&ord_modelos=marca");

    expect(
      hashExclusivosEstado(
        {
          ...ESTADO_EXCLUSIVOS_PADRAO,
          categoria: "motos-exclusivas",
          busca: "ducati",
        },
        {
          ordModelos: formatarOrdModelosExclusivos({
            coluna: "modelo",
            crescente: false,
          }),
        },
      ),
    ).toBe(
      "#/exclusivos?cat=motos-exclusivas&q=ducati&ord_modelos=modelo-desc",
    );
  });

  it("sincronizarUrlOrdTabelasExclusivos usa replaceState e omite no padrão", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };

    const h1 = sincronizarUrlOrdTabelasExclusivos(
      {
        ordModelos: formatarOrdModelosExclusivos({
          coluna: "marca",
          crescente: true,
        }),
      },
      { hashAtual: "#/exclusivos?q=ferrari", replaceState },
    );
    expect(h1).toBe("#/exclusivos?q=ferrari&ord_modelos=marca");
    expect(calls).toEqual(["#/exclusivos?q=ferrari&ord_modelos=marca"]);

    calls.length = 0;
    const h2 = sincronizarUrlOrdTabelasExclusivos(
      {
        ordCidades: formatarOrdCidadesExclusivos({
          coluna: "uf",
          crescente: true,
        }),
      },
      {
        hashAtual: "#/exclusivos?q=ferrari&ord_modelos=marca",
        replaceState,
      },
    );
    expect(h2).toBe("#/exclusivos?q=ferrari&ord_cidades=uf&ord_modelos=marca");
    expect(calls).toEqual([
      "#/exclusivos?q=ferrari&ord_cidades=uf&ord_modelos=marca",
    ]);

    // Voltar ao padrão omite o param e preserva o outro + ?q=.
    calls.length = 0;
    const h3 = sincronizarUrlOrdTabelasExclusivos(
      {
        ordModelos: formatarOrdModelosExclusivos(
          ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
        ),
      },
      {
        hashAtual: "#/exclusivos?q=ferrari&ord_cidades=uf&ord_modelos=marca",
        replaceState,
      },
    );
    expect(h3).toBe("#/exclusivos?q=ferrari&ord_cidades=uf");
    expect(calls).toEqual(["#/exclusivos?q=ferrari&ord_cidades=uf"]);

    // Idempotente: não reescreve se igual.
    calls.length = 0;
    sincronizarUrlOrdTabelasExclusivos(
      {
        ordCidades: formatarOrdCidadesExclusivos({
          coluna: "uf",
          crescente: true,
        }),
      },
      { hashAtual: "#/exclusivos?q=ferrari&ord_cidades=uf", replaceState },
    );
    expect(calls).toEqual([]);
  });

  it("atualizar ?q= via sincronizarUrlExclusivos preserva ord_* da aba", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    sincronizarUrlExclusivos(
      { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "porsche" },
      {
        hashAtual: "#/exclusivos?q=ferrari&ord_cidades=nome&ord_modelos=marca",
        replaceState,
      },
    );
    expect(calls).toEqual([
      "#/exclusivos?q=porsche&ord_cidades=nome&ord_modelos=marca",
    ]);

    calls.length = 0;
    sincronizarUrlExclusivos(
      { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "" },
      {
        hashAtual: "#/exclusivos?q=porsche&ord_cidades=nome&ord_modelos=marca",
        replaceState,
      },
    );
    expect(calls).toEqual(["#/exclusivos?ord_cidades=nome&ord_modelos=marca"]);
  });

  it("separação estrita Carros ↔ Motos: troca de aba limpa ord_*", () => {
    const carrosComOrd = hashExclusivosEstado(
      { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "ferrari" },
      {
        ordModelos: formatarOrdModelosExclusivos({
          coluna: "marca",
          crescente: true,
        }),
        ordCidades: formatarOrdCidadesExclusivos({
          coluna: "nome",
          crescente: true,
        }),
      },
    );
    expect(carrosComOrd).toBe(
      "#/exclusivos?q=ferrari&ord_cidades=nome&ord_modelos=marca",
    );
    expect(ehCategoriaMoto(lerEstadoExclusivos(carrosComOrd).categoria)).toBe(
      false,
    );

    const motosComOrd = hashExclusivosEstado(
      {
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "motos-exclusivas",
        busca: "ducati",
      },
      {
        ordModelos: formatarOrdModelosExclusivos({
          coluna: "modelo",
          crescente: true,
        }),
      },
    );
    expect(motosComOrd).toBe(
      "#/exclusivos?cat=motos-exclusivas&q=ducati&ord_modelos=modelo",
    );
    expect(ehCategoriaMoto(lerEstadoExclusivos(motosComOrd).categoria)).toBe(
      true,
    );

    // Links de troca de aba (hashExclusivos) não carregam ord da outra aba.
    expect(hashExclusivos("motos-exclusivas")).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(hashExclusivos("todas")).toBe("#/exclusivos");
    expect(lerOrdModelosExclusivos(hashExclusivos("motos-exclusivas"))).toEqual(
      ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
    );
    expect(lerOrdCidadesExclusivos(hashExclusivos("todas"))).toEqual(
      ORDEM_CIDADES_EXCLUSIVOS_PADRAO,
    );

    // ?ord_modelos=marca na aba motos não “vaza” estado de carros: a leitura
    // respeita só a URL da aba ativa (cat=motos-exclusivas).
    const motosOrdMarca = lerOrdModelosExclusivos(
      "#/exclusivos?cat=motos-exclusivas&ord_modelos=marca",
    );
    expect(motosOrdMarca).toEqual({ coluna: "marca", crescente: true });
    expect(
      lerEstadoExclusivos("#/exclusivos?cat=motos-exclusivas&ord_modelos=marca")
        .categoria,
    ).toBe("motos-exclusivas");
  });

  it("ida e volta: formatar → hash → ler preserva ordenação (exceto padrão)", () => {
    const casosModelos = [
      { coluna: "marca" as const, crescente: true },
      { coluna: "modelo" as const, crescente: false },
      { coluna: "veiculos" as const, crescente: true },
    ];
    for (const e of casosModelos) {
      const raw = formatarOrdModelosExclusivos(e);
      expect(raw).not.toBeNull();
      const hash = hashExclusivosEstado(ESTADO_EXCLUSIVOS_PADRAO, {
        ordModelos: raw,
      });
      expect(lerOrdModelosExclusivos(hash)).toEqual(e);
    }

    const casosCidades = [
      { coluna: "nome" as const, crescente: true },
      { coluna: "uf" as const, crescente: false },
      { coluna: "pct" as const, crescente: true },
      { coluna: "por100mil" as const, crescente: false },
    ];
    for (const e of casosCidades) {
      const raw = formatarOrdCidadesExclusivos(e);
      expect(raw).not.toBeNull();
      const hash = hashExclusivosEstado(ESTADO_EXCLUSIVOS_PADRAO, {
        ordCidades: raw,
      });
      expect(lerOrdCidadesExclusivos(hash)).toEqual(e);
    }
  });
});

describe("sortearMarcaExclusiva", () => {
  const marcas = (
    slugs: readonly string[],
  ): readonly Pick<MarcaExclusiva, "slug">[] => slugs.map((slug) => ({ slug }));

  it("retorna null para lista vazia", () => {
    expect(sortearMarcaExclusiva([])).toBeNull();
    expect(sortearMarcaExclusiva([], "ferrari")).toBeNull();
  });

  it("devolve a única marca quando não há exclusão", () => {
    expect(sortearMarcaExclusiva(marcas(["ferrari"]))).toBe("ferrari");
    expect(sortearMarcaExclusiva(marcas(["ferrari"]), "porsche")).toBe(
      "ferrari",
    );
  });

  it("retorna null quando a única marca é excluída", () => {
    expect(sortearMarcaExclusiva(marcas(["ferrari"]), "ferrari")).toBeNull();
  });

  it("exclui excluirSlug entre várias opções", () => {
    const lista = marcas(["ferrari", "lamborghini", "mclaren"]);
    for (let i = 0; i < 40; i++) {
      const slug = sortearMarcaExclusiva(lista, "ferrari");
      expect(slug).not.toBe("ferrari");
      expect(["lamborghini", "mclaren"]).toContain(slug);
    }
  });

  it("é determinístico com aleatorio customizado e clampeia >= 1", () => {
    const lista = marcas(["a", "b", "c"]);
    expect(sortearMarcaExclusiva(lista, undefined, () => 0)).toBe("a");
    expect(sortearMarcaExclusiva(lista, undefined, () => 0.5)).toBe("b");
    expect(sortearMarcaExclusiva(lista, undefined, () => 0.9999)).toBe("c");
    expect(sortearMarcaExclusiva(lista, undefined, () => 1)).toBe("c");
    expect(sortearMarcaExclusiva(lista, undefined, () => 2)).toBe("c");
    expect(sortearMarcaExclusiva(lista, undefined, () => -0.5)).toBe("a");
  });
});

describe("sortearDueloExclusivos", () => {
  const marca = (
    slug: string,
    total: number,
  ): Pick<MarcaExclusiva, "slug" | "total"> => ({ slug, total });

  const slugsDoHash = (hash: string): string[] => {
    const qs = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
    const itens = new URLSearchParams(qs).get("itens") ?? "";
    return itens ? itens.split(",") : [];
  };

  const slugsMotos = new Set(
    CATALOGO_EXCLUSIVOS.find((c) => c.id === "motos-exclusivas")!.marcas.map(
      (m) => m.slug,
    ),
  );

  it("retorna null com menos de 2 marcas elegíveis", () => {
    expect(sortearDueloExclusivos([])).toBeNull();
    expect(sortearDueloExclusivos([marca("ferrari", 100)])).toBeNull();
    expect(
      sortearDueloExclusivos([marca("ferrari", 0), marca("lamborghini", 0)]),
    ).toBeNull();
    expect(
      sortearDueloExclusivos([marca("ferrari", 100), marca("ferrari", 80)]),
    ).toBeNull();
    expect(temMarcasParaDueloExclusivos(0)).toBe(false);
    expect(temMarcasParaDueloExclusivos(1)).toBe(false);
    expect(temMarcasParaDueloExclusivos(2)).toBe(true);
  });

  it("exclui marcas sem veículos (total ≤ 0)", () => {
    expect(
      marcasElegiveisDueloExclusivos([
        marca("ferrari", 100),
        marca("bugatti", 0),
        marca("", 50),
        marca("lamborghini", 80),
      ]).map((m) => m.slug),
    ).toEqual(["ferrari", "lamborghini"]);

    expect(
      sortearDueloExclusivos([marca("ferrari", 100), marca("bugatti", 0)], {
        rng: () => 0,
      }),
    ).toBeNull();
  });

  it("sorteia 2 carros distintos e nunca inclui motos", () => {
    const carros = montarExclusivos(indice, "todas").marcas;
    expect(carros.length).toBeGreaterThanOrEqual(2);
    expect(carros.every((m) => !slugsMotos.has(m.slug))).toBe(true);

    const hash = sortearDueloExclusivos(carros, { rng: () => 0 });
    expect(hash).toMatch(/^#\/comparar\/marcas\?itens=/);
    const par = slugsDoHash(hash!);
    expect(par).toHaveLength(2);
    expect(par[0]).not.toBe(par[1]);
    for (const slug of par) {
      expect(slugsMotos.has(slug), slug).toBe(false);
      expect(
        carros.some((m) => m.slug === slug),
        slug,
      ).toBe(true);
    }

    for (let i = 0; i < 30; i++) {
      const h = sortearDueloExclusivos(carros);
      const s = slugsDoHash(h!);
      expect(s).toHaveLength(2);
      expect(s[0]).not.toBe(s[1]);
      expect(slugsMotos.has(s[0]!)).toBe(false);
      expect(slugsMotos.has(s[1]!)).toBe(false);
    }
  });

  it("sorteia 2 motos distintas e nunca inclui carros", () => {
    const motos = montarExclusivos(indice, "motos-exclusivas").marcas;
    expect(motos.length).toBeGreaterThanOrEqual(2);
    expect(motos.every((m) => slugsMotos.has(m.slug))).toBe(true);

    const hash = sortearDueloExclusivos(motos, { rng: () => 0 });
    expect(hash).toMatch(/^#\/comparar\/marcas\?itens=/);
    const par = slugsDoHash(hash!);
    expect(par).toHaveLength(2);
    expect(par[0]).not.toBe(par[1]);
    for (const slug of par) {
      expect(slugsMotos.has(slug), slug).toBe(true);
    }

    for (let i = 0; i < 30; i++) {
      const h = sortearDueloExclusivos(motos);
      const s = slugsDoHash(h!);
      expect(s).toHaveLength(2);
      expect(s[0]).not.toBe(s[1]);
      expect(slugsMotos.has(s[0]!)).toBe(true);
      expect(slugsMotos.has(s[1]!)).toBe(true);
    }
  });

  it("preserva ?com_modelo=1 no hash quando comModelo=true", () => {
    const lista = [marca("ferrari", 100), marca("lamborghini", 80)];
    expect(sortearDueloExclusivos(lista, { rng: () => 0 })).toBe(
      "#/comparar/marcas?itens=ferrari,lamborghini",
    );
    expect(
      sortearDueloExclusivos(lista, { comModelo: true, rng: () => 0 }),
    ).toBe("#/comparar/marcas?itens=ferrari,lamborghini&com_modelo=1");
    expect(
      sortearDueloExclusivos(lista, { comModelo: false, rng: () => 0 }),
    ).toBe("#/comparar/marcas?itens=ferrari,lamborghini");
  });

  it("com comModelo=true no pipeline, exclui marcas que ficam sem veículos", () => {
    const base = montarExclusivosEstado(indice, {
      categoria: "todas",
      comModelo: true,
    });
    expect(base.marcas.every((m) => m.total > 0)).toBe(true);
    const comZero = [
      ...base.marcas.slice(0, 1),
      { ...base.marcas[0]!, slug: "fantasma-sem-frota", total: 0 },
    ];
    const elegiveis = marcasElegiveisDueloExclusivos(comZero);
    expect(elegiveis.every((m) => m.total > 0)).toBe(true);
    expect(elegiveis.some((m) => m.slug === "fantasma-sem-frota")).toBe(false);

    if (base.marcas.length < 2) {
      expect(
        sortearDueloExclusivos(base.marcas, { comModelo: true }),
      ).toBeNull();
      return;
    }
    const hash = sortearDueloExclusivos(base.marcas, {
      comModelo: true,
      rng: () => 0,
    });
    expect(hash).toContain("com_modelo=1");
    for (const slug of slugsDoHash(hash!)) {
      expect(base.marcas.some((m) => m.slug === slug && m.total > 0)).toBe(
        true,
      );
    }
  });

  it("é determinístico com rng customizado e clampeia fora de [0, 1)", () => {
    const lista = [marca("a", 10), marca("b", 20), marca("c", 30)];
    // rng=0 → 1º índice 0 (a); resto [b,c] → 2º índice 0 (b)
    expect(sortearDueloExclusivos(lista, { rng: () => 0 })).toBe(
      "#/comparar/marcas?itens=a,b",
    );
    // rng=0.5 → 1º índice 1 (b); resto [a,c] → 2º índice 1 (c)
    expect(sortearDueloExclusivos(lista, { rng: () => 0.5 })).toBe(
      "#/comparar/marcas?itens=b,c",
    );
    // rng≈1 → 1º índice 2 (c); resto [a,b] → 2º índice 1 (b) após clamp
    expect(sortearDueloExclusivos(lista, { rng: () => 0.9999 })).toBe(
      "#/comparar/marcas?itens=c,b",
    );
    expect(sortearDueloExclusivos(lista, { rng: () => 1 })).toBe(
      "#/comparar/marcas?itens=c,b",
    );
    expect(sortearDueloExclusivos(lista, { rng: () => -0.5 })).toBe(
      "#/comparar/marcas?itens=a,b",
    );
  });

  it("botão Sortear duelo some com < 2 marcas e reflete carros/motos", () => {
    expect(botaoSortearDueloExclusivos(0, "carros")).toBe("");
    expect(botaoSortearDueloExclusivos(1, "motos")).toBe("");

    const carros = botaoSortearDueloExclusivos(5, "carros");
    expect(carros).toContain("Sortear duelo");
    expect(carros).toContain("data-exc-duelo");
    expect(carros).toContain("data-sortear-duelo");
    expect(carros).toContain("carros exclusivos");
    expect(carros).toContain(
      'aria-label="Sortear duelo entre dois carros exclusivos"',
    );

    const motos = botaoSortearDueloExclusivos(3, "motos");
    expect(motos).toContain("motos exclusivas");
    expect(motos).toContain(
      'aria-label="Sortear duelo entre duas motos exclusivas"',
    );
    expect(motos).not.toContain("carros exclusivos");
  });
});

describe("sortearModeloExclusivo / sortearDueloModelosExclusivos", () => {
  const modelo = (
    parcial: Partial<ItemModeloExclusivo> &
      Pick<
        ItemModeloExclusivo,
        "marcaSlug" | "modeloSlug" | "modeloNome" | "total"
      >,
  ): ItemModeloExclusivo => ({
    modeloId: parcial.modeloId ?? 1,
    marcaNome: parcial.marcaNome ?? parcial.marcaSlug,
    href: parcial.href ?? `#/modelo/${parcial.marcaSlug}/${parcial.modeloSlug}`,
    hrefMarca: parcial.hrefMarca ?? `#/marca/${parcial.marcaSlug}`,
    ...parcial,
  });

  const chavesDoHashModelos = (hash: string): string[] => {
    const qs = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
    const itens = new URLSearchParams(qs).get("itens") ?? "";
    return itens ? itens.split(",") : [];
  };

  const slugsMotos = new Set(
    CATALOGO_EXCLUSIVOS.find((c) => c.id === "motos-exclusivas")!.marcas.map(
      (m) => m.slug,
    ),
  );

  it("exclui Sem modelo informado mesmo com comModelo=false (como ?com_modelo=0)", () => {
    const linhas = [
      modelo({
        marcaSlug: "ferrari",
        modeloSlug: "sem-modelo-informado",
        modeloNome: "Sem modelo informado",
        total: 900,
      }),
      modelo({
        marcaSlug: "ferrari",
        modeloSlug: "488-gtb",
        modeloNome: "488 GTB",
        total: 100,
      }),
      modelo({
        marcaSlug: "lamborghini",
        modeloSlug: "sem-modelo-informado",
        modeloNome: "Sem modelo informado",
        total: 800,
      }),
      modelo({
        marcaSlug: "lamborghini",
        modeloSlug: "huracan",
        modeloNome: "Huracán",
        total: 80,
      }),
    ];

    const elegiveis = modelosElegiveisSorteioExclusivos(linhas);
    expect(elegiveis).toHaveLength(2);
    expect(
      elegiveis.every(
        (m) => !modeloGenerico({ nome: m.modeloNome, slug: m.modeloSlug }),
      ),
    ).toBe(true);

    // Pipeline real: topModelos com comModelo=false ainda traz Sem modelo.
    const carros = montarExclusivos(indice, "todas");
    const comSem = topModelosExclusivos(indice, carros.marcas, Infinity, false);
    expect(
      comSem.itens.some((i) =>
        modeloGenerico({ nome: i.modeloNome, slug: i.modeloSlug }),
      ),
    ).toBe(true);
    const elegiveisReais = modelosElegiveisSorteioExclusivos(comSem.itens);
    expect(
      elegiveisReais.every(
        (m) => !modeloGenerico({ nome: m.modeloNome, slug: m.modeloSlug }),
      ),
    ).toBe(true);
    expect(elegiveisReais.length).toBeGreaterThan(0);

    for (let i = 0; i < 20; i++) {
      const um = sortearModeloExclusivo(comSem.itens);
      expect(um).toMatch(/^#\/modelo\/[^/]+\/[^/]+$/);
      expect(um).not.toContain("sem-modelo-informado");

      const duelo = sortearDueloModelosExclusivos(comSem.itens);
      expect(duelo).toMatch(/^#\/comparar\/modelos\?itens=/);
      for (const chave of chavesDoHashModelos(duelo!)) {
        expect(chave.split("/")[1]).not.toBe("sem-modelo-informado");
      }
    }

    // Só genéricos → null / botões ocultos.
    const soGenericos = [
      modelo({
        marcaSlug: "ferrari",
        modeloSlug: "sem-modelo-informado",
        modeloNome: "Sem modelo informado",
        total: 50,
      }),
    ];
    expect(sortearModeloExclusivo(soGenericos)).toBeNull();
    expect(sortearDueloModelosExclusivos(soGenericos)).toBeNull();
    expect(botaoModeloAleatorioExclusivos(soGenericos)).toBe("");
    expect(botaoSortearDueloModelosExclusivos(soGenericos)).toBe("");
  });

  it("retorna null / oculta botões com 0 ou 1 modelo válido", () => {
    expect(sortearModeloExclusivo([])).toBeNull();
    expect(sortearDueloModelosExclusivos([])).toBeNull();
    expect(botaoModeloAleatorioExclusivos([])).toBe("");
    expect(botaoSortearDueloModelosExclusivos([])).toBe("");
    expect(temModelosParaDueloExclusivos(0)).toBe(false);
    expect(temModelosParaDueloExclusivos(1)).toBe(false);
    expect(temModelosParaDueloExclusivos(2)).toBe(true);

    const um = [
      modelo({
        marcaSlug: "ferrari",
        modeloSlug: "488-gtb",
        modeloNome: "488 GTB",
        total: 100,
      }),
    ];
    expect(sortearModeloExclusivo(um, () => 0)).toBe(
      "#/modelo/ferrari/488-gtb",
    );
    expect(sortearDueloModelosExclusivos(um)).toBeNull();
    expect(botaoModeloAleatorioExclusivos(um)).toContain("Modelo aleatório");
    expect(botaoModeloAleatorioExclusivos(um)).toContain(
      "data-exc-modelo-aleatorio",
    );
    expect(botaoModeloAleatorioExclusivos(um)).toContain(
      'aria-label="Abrir um modelo aleatório deste recorte"',
    );
    expect(botaoSortearDueloModelosExclusivos(um)).toBe("");

    // Com 1 elegível, excluirChave não impede o sorteio (permite repetir).
    expect(
      sortearModeloExclusivo(um, {
        excluirChave: "ferrari/488-gtb",
        rng: () => 0,
      }),
    ).toBe("#/modelo/ferrari/488-gtb");
  });

  it("evita repetição consecutiva com ≥ 2 elegíveis e nunca sorteia Sem modelo informado", () => {
    const linhas = [
      modelo({
        marcaSlug: "ferrari",
        modeloSlug: "488-gtb",
        modeloNome: "488 GTB",
        total: 100,
      }),
      modelo({
        marcaSlug: "lamborghini",
        modeloSlug: "huracan",
        modeloNome: "Huracán",
        total: 80,
      }),
      modelo({
        marcaSlug: "porsche",
        modeloSlug: "911",
        modeloNome: "911",
        total: 200,
      }),
      modelo({
        marcaSlug: "ferrari",
        modeloSlug: "sem-modelo-informado",
        modeloNome: "Sem modelo informado",
        total: 900,
      }),
    ];
    for (let i = 0; i < 40; i++) {
      const hash = sortearModeloExclusivo(linhas, {
        excluirChave: "ferrari/488-gtb",
      });
      expect(hash).not.toBe("#/modelo/ferrari/488-gtb");
      expect(hash).not.toContain("sem-modelo-informado");
      expect([
        "#/modelo/lamborghini/huracan",
        "#/modelo/porsche/911",
      ]).toContain(hash);
    }
  });

  it("duelo devolve 2 slugs sempre distintos", () => {
    const linhas = [
      modelo({
        marcaSlug: "ferrari",
        modeloSlug: "488-gtb",
        modeloNome: "488 GTB",
        total: 100,
      }),
      modelo({
        marcaSlug: "lamborghini",
        modeloSlug: "huracan",
        modeloNome: "Huracán",
        total: 80,
      }),
      modelo({
        marcaSlug: "porsche",
        modeloSlug: "911",
        modeloNome: "911",
        total: 200,
      }),
    ];
    expect(sortearDueloModelosExclusivos(linhas, () => 0)).toBe(
      "#/comparar/modelos?itens=ferrari/488-gtb,lamborghini/huracan",
    );
    for (let i = 0; i < 40; i++) {
      const hash = sortearDueloModelosExclusivos(linhas);
      const par = chavesDoHashModelos(hash!);
      expect(par).toHaveLength(2);
      expect(par[0]).not.toBe(par[1]);
    }

    const btn = botaoSortearDueloModelosExclusivos(linhas);
    expect(btn).toContain("Sortear duelo");
    expect(btn).toContain("data-exc-modelos-duelo");
    expect(btn).toContain("data-sortear-duelo");
    expect(btn).toContain('aria-label="Sortear duelo entre dois modelos"');
  });

  it("respeita a aba ativa: carros nunca misturam motos e vice-versa", () => {
    const carros = montarExclusivos(indice, "todas");
    const motos = montarExclusivos(indice, "motos-exclusivas");
    const topCarros = topModelosExclusivos(indice, carros.marcas, Infinity);
    const topMotos = topModelosExclusivos(indice, motos.marcas, Infinity);
    expect(topCarros.itens.length).toBeGreaterThanOrEqual(2);
    expect(topMotos.itens.length).toBeGreaterThanOrEqual(2);
    expect(topCarros.itens.every((i) => !slugsMotos.has(i.marcaSlug))).toBe(
      true,
    );
    expect(topMotos.itens.every((i) => slugsMotos.has(i.marcaSlug))).toBe(true);

    for (let i = 0; i < 25; i++) {
      const umCarro = sortearModeloExclusivo(topCarros.itens);
      expect(umCarro).toMatch(/^#\/modelo\//);
      const marcaCarro = umCarro!.slice("#/modelo/".length).split("/")[0]!;
      expect(slugsMotos.has(marcaCarro)).toBe(false);

      const dueloCarro = sortearDueloModelosExclusivos(topCarros.itens);
      for (const chave of chavesDoHashModelos(dueloCarro!)) {
        expect(slugsMotos.has(chave.split("/")[0]!)).toBe(false);
      }

      const umMoto = sortearModeloExclusivo(topMotos.itens);
      const marcaMoto = umMoto!.slice("#/modelo/".length).split("/")[0]!;
      expect(slugsMotos.has(marcaMoto)).toBe(true);

      const dueloMoto = sortearDueloModelosExclusivos(topMotos.itens);
      for (const chave of chavesDoHashModelos(dueloMoto!)) {
        expect(slugsMotos.has(chave.split("/")[0]!)).toBe(true);
      }
    }
  });

  it("é determinístico com rng customizado e clampeia fora de [0, 1)", () => {
    const linhas = [
      modelo({
        marcaSlug: "a",
        modeloSlug: "x",
        modeloNome: "X",
        total: 10,
      }),
      modelo({
        marcaSlug: "b",
        modeloSlug: "y",
        modeloNome: "Y",
        total: 20,
      }),
      modelo({
        marcaSlug: "c",
        modeloSlug: "z",
        modeloNome: "Z",
        total: 30,
      }),
    ];
    expect(sortearModeloExclusivo(linhas, () => 0)).toBe("#/modelo/a/x");
    expect(sortearModeloExclusivo(linhas, () => 0.5)).toBe("#/modelo/b/y");
    expect(sortearModeloExclusivo(linhas, () => 0.9999)).toBe("#/modelo/c/z");
    expect(sortearModeloExclusivo(linhas, () => 1)).toBe("#/modelo/c/z");
    expect(sortearModeloExclusivo(linhas, () => -0.5)).toBe("#/modelo/a/x");

    expect(sortearDueloModelosExclusivos(linhas, () => 0)).toBe(
      "#/comparar/modelos?itens=a/x,b/y",
    );
    expect(sortearDueloModelosExclusivos(linhas, () => 0.5)).toBe(
      "#/comparar/modelos?itens=b/y,c/z",
    );
  });
});

describe("montarExclusivos", () => {
  it("monta só as 4 categorias de carros em 'todas' (zero motos)", () => {
    const m = montarExclusivos(indice, "todas");
    expect(m.categoria).toBe("todas");
    expect(m.grupos.length).toBe(CATEGORIAS_CARROS_EXCLUSIVOS.length);
    expect(m.grupos.every((g) => g.id !== "motos-exclusivas")).toBe(true);
    expect(m.marcas.every((x) => x.categoria !== "motos-exclusivas")).toBe(
      true,
    );
    expect(m.marcas.some((x) => x.slug === "ducati")).toBe(false);
    expect(m.marcas.some((x) => x.slug === "harley-davidson")).toBe(false);
    expect(m.resumo.totalMarcas).toBe(m.marcas.length);
    expect(m.resumo.totalVeiculos).toBe(
      m.marcas.reduce((s, x) => s + x.total, 0),
    );
    expect(m.resumo.lider?.slug).toBe(m.marcas[0]!.slug);
    expect(m.comparativos.some((c) => c.titulo.includes("Ducati"))).toBe(false);
    expect(
      m.comparativos.every((c) =>
        COMPARATIVOS_EXCLUSIVOS.some(
          (x) => x.titulo === c.titulo && x.tipo === "carros",
        ),
      ),
    ).toBe(true);

    for (let i = 1; i < m.marcas.length; i++) {
      expect(m.marcas[i - 1]!.total).toBeGreaterThanOrEqual(m.marcas[i]!.total);
    }

    const ferrari = m.marcas.find((x) => x.slug === "ferrari");
    expect(ferrari?.nome).toBe("Ferrari");
    expect(ferrari?.total).toBe(
      indice.marcas.find((x) => x.slug === "ferrari")!.total,
    );

    const mclaren = m.marcas.find((x) => x.slug === "mclaren");
    expect(mclaren?.nome).toBe("McLaren");

    const rolls = m.marcas.find((x) => x.slug === "rolls-royce");
    expect(rolls?.nome).toBe("Rolls-Royce");

    const delorean = m.marcas.find((x) => x.slug === "delorean");
    expect(delorean?.nome).toBe("DeLorean");

    const detomaso = m.marcas.find((x) => x.slug === "detomaso");
    expect(detomaso?.nome).toBe("De Tomaso");
  });

  it("monta só motos-exclusivas no recorte de motos", () => {
    const m = montarExclusivos(indice, "motos-exclusivas");
    expect(m.categoria).toBe("motos-exclusivas");
    expect(m.grupos).toHaveLength(1);
    expect(m.grupos[0]!.id).toBe("motos-exclusivas");
    expect(m.marcas.every((x) => x.categoria === "motos-exclusivas")).toBe(
      true,
    );
    expect(m.marcas.some((x) => x.slug === "ducati")).toBe(true);
    expect(m.marcas.some((x) => x.slug === "ferrari")).toBe(false);
    expect(
      m.comparativos.every((c) =>
        COMPARATIVOS_EXCLUSIVOS.some(
          (x) => x.titulo === c.titulo && x.tipo === "motos",
        ),
      ),
    ).toBe(true);
    expect(m.comparativos.some((c) => c.titulo.includes("Ferrari"))).toBe(
      false,
    );
  });

  it("marca raridades com total < LIMIAR_RARIDADE", () => {
    const m = montarExclusivos(indice, "superesportivos");
    for (const marca of m.marcas) {
      expect(marca.raridade).toBe(marca.total < LIMIAR_RARIDADE);
    }
    const raros = m.resumo.raridades.map((r) => r.slug);
    expect(raros).toContain("pagani");
    expect(raros).toContain("spyker");
    expect(raros).not.toContain("ferrari");
  });

  it("filtra por categoria", () => {
    const m = montarExclusivos(indice, "eletricos-exclusivos");
    expect(m.grupos).toHaveLength(1);
    expect(m.grupos[0]!.id).toBe("eletricos-exclusivos");
    expect(m.marcas.every((x) => x.categoria === "eletricos-exclusivos")).toBe(
      true,
    );
    expect(m.marcas.map((x) => x.slug)).toContain("tesla");
    expect(m.marcas.map((x) => x.slug)).not.toContain("ferrari");
  });

  it("ignora slug ausente ou com total 0", () => {
    const fake: IndiceMM = {
      ...indice,
      marcas: indice.marcas.filter((m) => m.slug !== "pagani"),
    };
    const m = montarExclusivos(fake, "superesportivos");
    expect(m.marcas.find((x) => x.slug === "pagani")).toBeUndefined();
  });

  it("preenche topModelos (até 3) e qtdModelos ignorando genéricos", () => {
    const ferrariMarca = indice.marcas.find((x) => x.slug === "ferrari")!;
    const validos = indice.modelos
      .filter((x) => x.marca === ferrariMarca.id && !modeloGenerico(x))
      .sort(
        (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"),
      );
    expect(validos.length).toBeGreaterThanOrEqual(3);
    expect(
      indice.modelos.some(
        (x) =>
          x.marca === ferrariMarca.id &&
          x.nome.toLowerCase() === "sem modelo informado",
      ),
    ).toBe(true);

    const m = montarExclusivos(indice, "superesportivos");
    const ferrari = m.marcas.find((x) => x.slug === "ferrari")!;
    expect(ferrari.qtdModelos).toBe(validos.length);
    expect(ferrari.topModelos).toHaveLength(3);
    expect(ferrari.topModelos.map((x) => x.slug)).toEqual(
      validos.slice(0, 3).map((x) => x.slug),
    );
    expect(ferrari.topModelos.map((x) => x.total)).toEqual(
      validos.slice(0, 3).map((x) => x.total),
    );
    for (let i = 1; i < ferrari.topModelos.length; i++) {
      expect(ferrari.topModelos[i - 1]!.total).toBeGreaterThanOrEqual(
        ferrari.topModelos[i]!.total,
      );
    }
    expect(ferrari.topModelos.every((x) => !modeloGenerico(x))).toBe(true);

    const fake: IndiceMM = {
      ...indice,
      modelos: [
        {
          id: 0,
          marca: ferrariMarca.id,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "veiculo",
          total: 999,
        },
        {
          id: 1,
          marca: ferrariMarca.id,
          nome: "Testarossa",
          slug: "testarossa",
          grupo: "veiculo",
          total: 5,
        },
        {
          id: 2,
          marca: ferrariMarca.id,
          nome: "Enzo",
          slug: "enzo",
          grupo: "veiculo",
          total: 3,
        },
        {
          id: 3,
          marca: ferrariMarca.id,
          nome: "F40",
          slug: "",
          grupo: "veiculo",
          total: 100,
        },
      ],
    };
    const mFake = montarExclusivos(fake, "superesportivos");
    const f = mFake.marcas.find((x) => x.slug === "ferrari")!;
    expect(f.qtdModelos).toBe(2);
    expect(f.topModelos).toEqual([
      { nome: "Testarossa", slug: "testarossa", total: 5 },
      { nome: "Enzo", slug: "enzo", total: 3 },
    ]);
  });
});

describe("aplicarComModeloExclusivos", () => {
  it("Bugatti: 51 → 1 (só Chiron) ao ignorar Sem modelo informado", () => {
    const base = montarExclusivos(indice, "superesportivos");
    const bugatti = base.marcas.find((x) => x.slug === "bugatti");
    expect(bugatti?.total).toBe(51);

    const filtrado = aplicarComModeloExclusivos(base, indice);
    const b = filtrado.marcas.find((x) => x.slug === "bugatti");
    expect(b?.total).toBe(1);
    expect(b?.topModelos.map((m) => m.slug)).toEqual(["chiron"]);
    expect(b?.qtdModelos).toBe(1);
    expect(b?.raridade).toBe(true);

    const viaEstado = montarExclusivosEstado(indice, {
      categoria: "superesportivos",
      comModelo: true,
    });
    expect(viaEstado.marcas.find((x) => x.slug === "bugatti")?.total).toBe(1);
  });

  it("marca só com Sem modelo informado some do ranking", () => {
    const bugattiMeta = indice.marcas.find((x) => x.slug === "bugatti")!;
    const fake: IndiceMM = {
      ...indice,
      marcas: indice.marcas.map((m) =>
        m.slug === "bugatti" ? { ...m, total: 50 } : m,
      ),
      modelos: [
        {
          id: 0,
          marca: bugattiMeta.id,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "veiculo",
          total: 50,
        },
      ],
    };
    const base = montarExclusivos(fake, "superesportivos");
    expect(base.marcas.some((x) => x.slug === "bugatti")).toBe(true);
    const filtrado = aplicarComModeloExclusivos(base, fake);
    expect(filtrado.marcas.find((x) => x.slug === "bugatti")).toBeUndefined();
  });

  it("topModelosExclusivos com comModelo omite Sem modelo informado", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const com = topModelosExclusivos(indice, m.marcas, Infinity, true);
    expect(
      com.itens.every(
        (i) => i.modeloNome.toLowerCase() !== "sem modelo informado",
      ),
    ).toBe(true);
  });

  it("topModelosExclusivos propaga ?com_modelo=1 em hrefMarca", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const sem = topModelosExclusivos(indice, m.marcas, 5, false);
    const com = topModelosExclusivos(indice, m.marcas, 5, true);
    expect(sem.itens.length).toBeGreaterThan(0);
    // Marca: filtro ligado por padrão; comModelo=false → override ?com_modelo=0.
    expect(
      sem.itens.every(
        (i) => i.hrefMarca === `#/marca/${i.marcaSlug}?com_modelo=0`,
      ),
    ).toBe(true);
    expect(
      com.itens.every(
        (i) => i.hrefMarca === `#/marca/${i.marcaSlug}?com_modelo=1`,
      ),
    ).toBe(true);
  });
});

describe("csvExclusivos", () => {
  it("monta cabeçalho, linhas, top_modelos e raridade", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const csv = csvExclusivos(m, "2026-01");
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "marca;categoria;origem;veiculos;modelos_registrados;top_modelos;raridade;mes_referencia",
    );
    expect(linhas.length).toBe(m.marcas.length + 1);

    const ferrari = m.marcas.find((x) => x.slug === "ferrari")!;
    const linhaFerrari = linhas.find((l) => l.startsWith("Ferrari;"))!;
    expect(linhaFerrari).toContain("Superesportivos e hipercarros");
    expect(linhaFerrari).toContain(String(ferrari.total));
    expect(linhaFerrari).toContain(String(ferrari.qtdModelos));
    expect(linhaFerrari).toContain(
      ferrari.topModelos.map((x) => `${x.nome} (${x.total})`).join(" | "),
    );
    expect(linhaFerrari.endsWith(";nao;2026-01")).toBe(true);

    const pagani = m.marcas.find((x) => x.slug === "pagani")!;
    expect(pagani.raridade).toBe(true);
    const linhaPagani = linhas.find((l) => l.startsWith("Pagani;"))!;
    expect(linhaPagani).toMatch(/;sim;2026-01$/);
  });

  it("nomeia o arquivo conforme a categoria e o país", () => {
    expect(nomeArquivoCsvExclusivos()).toBe("quantos-carros-exclusivos.csv");
    expect(nomeArquivoCsvExclusivos("todas")).toBe(
      "quantos-carros-exclusivos.csv",
    );
    expect(nomeArquivoCsvExclusivos("superesportivos")).toBe(
      "quantos-carros-exclusivos-superesportivos.csv",
    );
    expect(nomeArquivoCsvExclusivos("todas", "italia")).toBe(
      "quantos-carros-exclusivos-italia.csv",
    );
    expect(nomeArquivoCsvExclusivos("superesportivos", "italia")).toBe(
      "quantos-carros-exclusivos-superesportivos-italia.csv",
    );
    expect(nomeArquivoCsvExclusivos("alto-luxo", "reino-unido")).toBe(
      "quantos-carros-exclusivos-alto-luxo-reino-unido.csv",
    );
  });

  it("inclui slug da busca (?q=) no nome do CSV; conteúdo já filtrado", () => {
    expect(nomeArquivoCsvExclusivos("todas", "", false, "ferrari")).toBe(
      "quantos-carros-exclusivos-ferrari.csv",
    );
    expect(nomeArquivoCsvExclusivos("todas", "italia", false, "ferrari")).toBe(
      "quantos-carros-exclusivos-italia-ferrari.csv",
    );
    expect(
      nomeArquivoCsvExclusivos("motos-exclusivas", "", false, "ducati"),
    ).toBe("quantos-carros-exclusivos-motos-exclusivas-ducati.csv");
    expect(nomeArquivoCsvExclusivos("todas", "", true, "ferrari")).toBe(
      "quantos-carros-exclusivos-com-modelo-ferrari.csv",
    );
    expect(nomeArquivoCsvExclusivos("todas", "", false, "   ")).toBe(
      "quantos-carros-exclusivos.csv",
    );

    const carros = filtrarOrdenarExclusivos(montarExclusivos(indice, "todas"), {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: "ferrari",
    });
    const csvCarros = csvExclusivos(carros, "2026-01");
    expect(csvCarros).toContain("Ferrari;");
    expect(csvCarros).not.toContain("Ducati;");

    const motos = filtrarOrdenarExclusivos(
      montarExclusivos(indice, "motos-exclusivas"),
      { ...ESTADO_EXCLUSIVOS_PADRAO, busca: "ducati" },
    );
    const csvMotos = csvExclusivos(motos, "2026-01");
    expect(csvMotos).toContain("Ducati;");
    expect(csvMotos).not.toContain("Ferrari;");
  });
});

describe("slugBuscaExclusivos", () => {
  it("slug seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaExclusivos("")).toBe("");
    expect(slugBuscaExclusivos("   ")).toBe("");
    expect(slugBuscaExclusivos("ferrari")).toBe("ferrari");
    expect(slugBuscaExclusivos("Ferrari!")).toBe("ferrari");
    expect(slugBuscaExclusivos("alto luxo")).toBe("alto-luxo");
    expect(slugBuscaExclusivos("São Paulo")).toBe("sao-paulo");
    const longo = "a".repeat(80);
    expect(slugBuscaExclusivos(longo).length).toBeLessThanOrEqual(40);
  });
});

describe("país de origem", () => {
  it("extrai o país antes de ' · '", () => {
    expect(paisDaOrigem("Itália · superesportivos")).toBe("Itália");
    expect(paisDaOrigem("Reino Unido · ultra-luxo")).toBe("Reino Unido");
    expect(paisDaOrigem("EUA/Irlanda · ícone pop")).toBe("EUA/Irlanda");
    expect(paisDaOrigem("Alemanha")).toBe("Alemanha");
    expect(slugPaisOrigem("Itália · superesportivos")).toBe("italia");
    expect(slugPaisOrigem("Reino Unido · ultra-luxo")).toBe("reino-unido");
    expect(slugPaisOrigem("Países Baixos · hipercarros")).toBe("paises-baixos");
    expect(slugPaisOrigem("EUA/Irlanda · ícone pop")).toBe("eua-irlanda");
    expect(slugPaisOrigem("França · hipercarros")).toBe("franca");
    expect(slugPaisOrigem("Brasil · elétricos")).toBe("brasil");
    expect(slugPaisOrigem("Japão")).toBe("japao");
    expect(slugPaisOrigem("Coreia do Sul · elétricos")).toBe("coreia-do-sul");
    expect(nomePaisExclusivo("italia")).toBe("Itália");
    expect(nomePaisExclusivo("eua")).toBe("EUA");
    expect(nomePaisExclusivo("marte")).toBeNull();
  });

  it("ao abrir detalhe do modelo, a página rola o painel para a vista", () => {
    const fonte = readFileSync(
      new URL("./pagina-exclusivos.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toMatch(
      /manterFoco === "detalhe"[\s\S]*?scrollIntoView\(\{\s*block:\s*"nearest"/,
    );
  });

  it("partesOrigem separa país, slug, detalhe e hrefPais", () => {
    expect(partesOrigem("Itália · superesportivos")).toEqual({
      pais: "Itália",
      paisSlug: "italia",
      detalhe: "superesportivos",
      hrefPais: "#/exclusivos?pais=italia",
    });
    expect(partesOrigem("Reino Unido · ultra-luxo")).toEqual({
      pais: "Reino Unido",
      paisSlug: "reino-unido",
      detalhe: "ultra-luxo",
      hrefPais: "#/exclusivos?pais=reino-unido",
    });
    expect(partesOrigem("EUA/Irlanda · ícone pop")).toEqual({
      pais: "EUA/Irlanda",
      paisSlug: "eua-irlanda",
      detalhe: "ícone pop",
      hrefPais: "#/exclusivos?pais=eua-irlanda",
    });
    expect(partesOrigem("Alemanha")).toEqual({
      pais: "Alemanha",
      paisSlug: "alemanha",
      detalhe: null,
      hrefPais: "#/exclusivos?pais=alemanha",
    });
  });

  it("renderizarOrigemClicavel gera link ?pais= e preserva detalhe escapado", () => {
    expect(renderizarOrigemClicavel("Itália · superesportivos")).toBe(
      `<a class="exc-origem-link" href="#/exclusivos?pais=italia">Itália</a> · superesportivos`,
    );
    expect(renderizarOrigemClicavel("Reino Unido")).toBe(
      `<a class="exc-origem-link" href="#/exclusivos?pais=reino-unido">Reino Unido</a>`,
    );
    expect(
      renderizarOrigemClicavel('EUA · luxo <"premium">', "exc-origem-link"),
    ).toBe(
      `<a class="exc-origem-link" href="#/exclusivos?pais=eua">EUA</a> · luxo &lt;&quot;premium&quot;&gt;`,
    );
  });

  it("lista países únicos do recorte ordenados por frota", () => {
    const m = montarExclusivos(indice, "todas");
    const paises = paisesExclusivos(m.marcas);
    expect(paises.length).toBeGreaterThan(1);
    expect(paises.map((p) => p.slug)).toEqual(
      expect.arrayContaining([
        "italia",
        "reino-unido",
        "alemanha",
        "eua",
        "china",
        "franca",
        "paises-baixos",
        "eua-irlanda",
        "brasil",
        "japao",
        "coreia-do-sul",
      ]),
    );
    for (let i = 1; i < paises.length; i++) {
      expect(paises[i - 1]!.total).toBeGreaterThanOrEqual(paises[i]!.total);
    }
    const italia = paises.find((p) => p.slug === "italia")!;
    expect(italia.nome).toBe("Itália");
    expect(italia.marcas).toBe(
      m.marcas.filter((x) => slugPaisOrigem(x.origem) === "italia").length,
    );
    expect(italia.total).toBe(
      m.marcas
        .filter((x) => slugPaisOrigem(x.origem) === "italia")
        .reduce((s, x) => s + x.total, 0),
    );
  });
});

describe("links de descoberta", () => {
  it("pagina-destaques e ranking-mm-vista referenciam HASH_EXCLUSIVOS", () => {
    const destaques = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    const ranking = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    expect(destaques).toContain("HASH_EXCLUSIVOS");
    expect(ranking).toContain("HASH_EXCLUSIVOS");
  });
});

describe("filtrarOrdenarExclusivos", () => {
  const base = montarExclusivos(indice, "todas");

  it("filtra só raridades e recalcula o resumo", () => {
    const f = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: true,
      busca: "",
      pais: "",
    });
    expect(f.marcas.length).toBeGreaterThan(0);
    expect(f.marcas.every((m) => m.raridade)).toBe(true);
    expect(f.resumo.totalMarcas).toBe(f.marcas.length);
    expect(f.resumo.raridades).toHaveLength(f.marcas.length);
    expect(f.resumo.totalVeiculos).toBe(
      f.marcas.reduce((s, m) => s + m.total, 0),
    );
    expect(f.resumo.lider?.slug).toBe(
      [...f.marcas].sort(
        (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"),
      )[0]!.slug,
    );
  });

  it("busca por nome, origem e modelo (sem acentos / case-insensitive)", () => {
    const porNome = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "Ferrari",
      pais: "",
    });
    expect(porNome.marcas.map((m) => m.slug)).toEqual(["ferrari"]);

    const porOrigem = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "Italia",
      pais: "",
    });
    expect(porOrigem.marcas.length).toBeGreaterThan(1);
    expect(
      porOrigem.marcas.every((m) =>
        m.origem.toLowerCase().normalize("NFD").includes("ita"),
      ),
    ).toBe(true);

    const urus = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "urus",
      pais: "",
    });
    expect(urus.marcas.some((m) => m.slug === "lamborghini")).toBe(true);

    const chiron = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "Chiron",
      pais: "",
    });
    expect(chiron.marcas.map((m) => m.slug)).toContain("bugatti");
  });

  it("filtra por país e combina com categoria, busca e raridades", () => {
    const italia = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "",
      pais: "italia",
    });
    expect(italia.marcas.length).toBeGreaterThan(1);
    expect(
      italia.marcas.every((m) => slugPaisOrigem(m.origem) === "italia"),
    ).toBe(true);
    expect(italia.marcas.map((m) => m.slug)).toContain("ferrari");
    expect(italia.marcas.map((m) => m.slug)).not.toContain("porsche");

    const superBase = montarExclusivos(indice, "superesportivos");
    const superItalia = filtrarOrdenarExclusivos(superBase, {
      ordem: "frota",
      raras: false,
      busca: "",
      pais: "italia",
    });
    expect(
      superItalia.marcas.every((m) => m.categoria === "superesportivos"),
    ).toBe(true);
    expect(
      superItalia.marcas.every((m) => slugPaisOrigem(m.origem) === "italia"),
    ).toBe(true);

    const buscaItalia = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "ferrari",
      pais: "italia",
    });
    expect(buscaItalia.marcas.map((m) => m.slug)).toEqual(["ferrari"]);

    const rarasUk = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: true,
      busca: "",
      pais: "reino-unido",
    });
    expect(rarasUk.marcas.every((m) => m.raridade)).toBe(true);
    expect(
      rarasUk.marcas.every((m) => slugPaisOrigem(m.origem) === "reino-unido"),
    ).toBe(true);

    const euaIrlanda = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "",
      pais: "eua-irlanda",
    });
    expect(euaIrlanda.marcas.map((m) => m.slug)).toEqual(["delorean"]);
  });

  it("ordena por frota, raras e nome", () => {
    const frota = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "",
      pais: "",
    });
    for (let i = 1; i < frota.marcas.length; i++) {
      expect(frota.marcas[i - 1]!.total).toBeGreaterThanOrEqual(
        frota.marcas[i]!.total,
      );
    }

    const raras = filtrarOrdenarExclusivos(base, {
      ordem: "raras",
      raras: false,
      busca: "",
      pais: "",
    });
    for (let i = 1; i < raras.marcas.length; i++) {
      expect(raras.marcas[i - 1]!.total).toBeLessThanOrEqual(
        raras.marcas[i]!.total,
      );
    }

    const nome = filtrarOrdenarExclusivos(base, {
      ordem: "nome",
      raras: false,
      busca: "",
      pais: "",
    });
    const nomes = nome.marcas.map((m) => m.nome);
    expect(nomes).toEqual(
      [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")),
    );
  });

  it("omite grupos vazios após o filtro", () => {
    const f = filtrarOrdenarExclusivos(base, {
      ordem: "frota",
      raras: false,
      busca: "pagani",
      pais: "",
    });
    expect(f.grupos).toHaveLength(1);
    expect(f.grupos[0]!.id).toBe("superesportivos");
    expect(f.marcas).toHaveLength(1);
  });
});

describe("composicaoCategoriasExclusivas", () => {
  const marca = (
    slug: string,
    total: number,
    categoria: CategoriaExclusivos = "superesportivos",
  ): MarcaExclusiva => ({
    slug,
    nome: slug,
    origem: "teste",
    total,
    categoria,
    raridade: total < LIMIAR_RARIDADE,
    topModelos: [],
    qtdModelos: 0,
  });

  it("devolve [] para lista vazia ou só totais ≤ 0", () => {
    expect(composicaoCategoriasExclusivas([])).toEqual([]);
    expect(
      composicaoCategoriasExclusivas([
        marca("a", 0, "superesportivos"),
        marca("b", 0, "alto-luxo"),
      ]),
    ).toEqual([]);
  });

  it("omite categorias sem veículos e ordena por frota decrescente", () => {
    const fatias = composicaoCategoriasExclusivas([
      marca("ferrari", 40, "superesportivos"),
      marca("mclaren", 10, "superesportivos"),
      marca("tesla", 30, "eletricos-exclusivos"),
      marca("ducati", 20, "motos-exclusivas"),
      marca("pagani", 0, "alto-luxo"),
    ]);
    expect(fatias.map((f) => f.id)).toEqual([
      "superesportivos",
      "eletricos-exclusivos",
      "motos-exclusivas",
    ]);
    expect(fatias.find((f) => f.id === "alto-luxo")).toBeUndefined();
    expect(fatias[0]).toMatchObject({
      id: "superesportivos",
      marcas: 2,
      veiculos: 50,
      percentual: 50,
    });
    expect(fatias[1]).toMatchObject({
      id: "eletricos-exclusivos",
      marcas: 1,
      veiculos: 30,
      percentual: 30,
    });
    expect(fatias[2]).toMatchObject({
      id: "motos-exclusivas",
      marcas: 1,
      veiculos: 20,
      percentual: 20,
    });
  });

  it("percentuais somam 100% do total de veículos", () => {
    const marcas = [
      marca("ferrari", 100, "superesportivos"),
      marca("bentley", 50, "alto-luxo"),
      marca("porsche", 30, "esportivos-iconicos"),
      marca("tesla", 15, "eletricos-exclusivos"),
      marca("ducati", 5, "motos-exclusivas"),
    ];
    const fatias = composicaoCategoriasExclusivas(marcas);
    expect(fatias).toHaveLength(5);
    const somaPct = fatias.reduce((s, f) => s + f.percentual, 0);
    expect(somaPct).toBeCloseTo(100, 10);
    expect(fatias.reduce((s, f) => s + f.veiculos, 0)).toBe(200);
    expect(fatias.reduce((s, f) => s + f.marcas, 0)).toBe(5);
  });

  it("usa dados reais do índice montado em todas as categorias", () => {
    const m = montarExclusivos(indice, "todas");
    const fatias = composicaoCategoriasExclusivas(m.marcas);
    expect(fatias.length).toBeGreaterThanOrEqual(2);
    expect(fatias.reduce((s, f) => s + f.percentual, 0)).toBeCloseTo(100, 10);
    expect(fatias.reduce((s, f) => s + f.veiculos, 0)).toBe(
      m.resumo.totalVeiculos,
    );
    expect(fatias.reduce((s, f) => s + f.marcas, 0)).toBe(m.resumo.totalMarcas);
    for (let i = 1; i < fatias.length; i++) {
      expect(fatias[i - 1]!.veiculos).toBeGreaterThanOrEqual(
        fatias[i]!.veiculos,
      );
    }
  });
});

describe("composicaoPaisesExclusivos", () => {
  const marca = (
    slug: string,
    total: number,
    origem: string,
    categoria: CategoriaExclusivos = "superesportivos",
  ): MarcaExclusiva => ({
    slug,
    nome: slug,
    origem,
    total,
    categoria,
    raridade: total < LIMIAR_RARIDADE,
    topModelos: [],
    qtdModelos: 0,
  });

  it("devolve [] para lista vazia ou só totais ≤ 0", () => {
    expect(composicaoPaisesExclusivos([])).toEqual([]);
    expect(
      composicaoPaisesExclusivos([
        marca("a", 0, "Itália · teste"),
        marca("b", 0, "França · teste"),
      ]),
    ).toEqual([]);
  });

  it("omite países sem veículos e ordena por total decrescente", () => {
    const fatias = composicaoPaisesExclusivos([
      marca("ferrari", 40, "Itália · superesportivos"),
      marca("lamborghini", 10, "Itália · superesportivos"),
      marca("mclaren", 30, "Reino Unido · superesportivos"),
      marca("bugatti", 20, "França · hipercarros"),
      marca("spyker", 0, "Países Baixos · hipercarros"),
    ]);
    expect(fatias.map((f) => f.slug)).toEqual([
      "italia",
      "reino-unido",
      "franca",
    ]);
    expect(fatias.find((f) => f.slug === "paises-baixos")).toBeUndefined();
    expect(fatias[0]).toMatchObject({
      slug: "italia",
      nome: "Itália",
      marcas: 2,
      total: 50,
      pct: 50,
    });
    expect(fatias[1]).toMatchObject({
      slug: "reino-unido",
      nome: "Reino Unido",
      marcas: 1,
      total: 30,
      pct: 30,
    });
    expect(fatias[2]).toMatchObject({
      slug: "franca",
      nome: "França",
      marcas: 1,
      total: 20,
      pct: 20,
    });
  });

  it("percentuais somam 100% do total de veículos", () => {
    const marcas = [
      marca("ferrari", 100, "Itália · superesportivos"),
      marca("mclaren", 50, "Reino Unido · superesportivos"),
      marca("bugatti", 30, "França · hipercarros"),
      marca("spyker", 15, "Países Baixos · hipercarros"),
      marca("porsche", 5, "Alemanha · esportivos"),
    ];
    const fatias = composicaoPaisesExclusivos(marcas);
    expect(fatias).toHaveLength(5);
    const somaPct = fatias.reduce((s, f) => s + f.pct, 0);
    expect(somaPct).toBeCloseTo(100, 10);
    expect(fatias.reduce((s, f) => s + f.total, 0)).toBe(200);
    expect(fatias.reduce((s, f) => s + f.marcas, 0)).toBe(5);
  });

  it("no recorte de Superesportivos lista Itália, Reino Unido, França e Países Baixos", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const fatias = composicaoPaisesExclusivos(m.marcas);
    expect(fatias.length).toBeGreaterThanOrEqual(2);
    expect(fatias.map((f) => f.slug)).toEqual(
      expect.arrayContaining([
        "italia",
        "reino-unido",
        "franca",
        "paises-baixos",
      ]),
    );
    expect(fatias.reduce((s, f) => s + f.pct, 0)).toBeCloseTo(100, 10);
    expect(fatias.reduce((s, f) => s + f.total, 0)).toBe(
      m.resumo.totalVeiculos,
    );
    expect(fatias.reduce((s, f) => s + f.marcas, 0)).toBe(m.resumo.totalMarcas);
    for (let i = 1; i < fatias.length; i++) {
      expect(fatias[i - 1]!.total).toBeGreaterThanOrEqual(fatias[i]!.total);
    }
    // Uma só categoria no recorte → composição por país continua útil.
    expect(composicaoCategoriasExclusivas(m.marcas)).toHaveLength(1);
  });

  it("usa dados reais do índice em todas as categorias", () => {
    const m = montarExclusivos(indice, "todas");
    const fatias = composicaoPaisesExclusivos(m.marcas);
    expect(fatias.length).toBeGreaterThanOrEqual(2);
    expect(fatias.reduce((s, f) => s + f.pct, 0)).toBeCloseTo(100, 10);
    expect(fatias.reduce((s, f) => s + f.total, 0)).toBe(
      m.resumo.totalVeiculos,
    );
    expect(fatias.reduce((s, f) => s + f.marcas, 0)).toBe(m.resumo.totalMarcas);
    for (let i = 1; i < fatias.length; i++) {
      expect(fatias[i - 1]!.total).toBeGreaterThanOrEqual(fatias[i]!.total);
    }
  });
});

describe("linkCompararTopExclusivos", () => {
  const marca = (slug: string, total: number): MarcaExclusiva => ({
    slug,
    nome: slug,
    origem: "teste",
    total,
    categoria: "superesportivos",
    raridade: total < LIMIAR_RARIDADE,
    topModelos: [],
    qtdModelos: 0,
  });

  it("devolve null com 0 ou 1 marca e link com 2 ou 3+", () => {
    expect(linkCompararTopExclusivos([])).toBeNull();
    expect(linkCompararTopExclusivos([marca("ferrari", 100)])).toBeNull();

    const dois = linkCompararTopExclusivos([
      marca("ferrari", 100),
      marca("lamborghini", 80),
    ]);
    expect(dois).toBe("#/comparar/marcas?itens=ferrari,lamborghini");

    const tres = linkCompararTopExclusivos([
      marca("ferrari", 100),
      marca("lamborghini", 80),
      marca("mclaren", 50),
      marca("porsche", 200),
    ]);
    expect(tres).toBe("#/comparar/marcas?itens=ferrari,lamborghini,mclaren");
  });

  it("propaga ?com_modelo=1 e não polui a URL quando desligado", () => {
    const marcas = [marca("ferrari", 100), marca("lamborghini", 80)];
    expect(linkCompararTopExclusivos(marcas, false)).toBe(
      "#/comparar/marcas?itens=ferrari,lamborghini",
    );
    expect(linkCompararTopExclusivos(marcas, true)).toBe(
      "#/comparar/marcas?itens=ferrari,lamborghini&com_modelo=1",
    );
  });
});

describe("topModelosExclusivos", () => {
  const marcaExc = (
    slug: string,
    nome: string,
    total: number,
  ): MarcaExclusiva => ({
    slug,
    nome,
    origem: "teste",
    total,
    categoria: "superesportivos",
    raridade: total < LIMIAR_RARIDADE,
    topModelos: [],
    qtdModelos: 0,
  });

  it("retorna vazio quando marcas é vazio", () => {
    expect(topModelosExclusivos(indice, [])).toEqual({
      itens: [],
      totalModelos: 0,
      compararTop3: null,
    });
  });

  it("filtra apenas modelos das marcas do recorte", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const soFerrari = m.marcas.filter((x) => x.slug === "ferrari");
    const r = topModelosExclusivos(indice, soFerrari);
    expect(r.itens.length).toBeGreaterThan(0);
    expect(r.itens.every((x) => x.marcaSlug === "ferrari")).toBe(true);
    expect(r.itens.every((x) => x.href.startsWith("#/modelo/ferrari/"))).toBe(
      true,
    );
    expect(
      r.itens.every((x) => x.hrefMarca === "#/marca/ferrari?com_modelo=0"),
    ).toBe(true);

    const ferrariId = indice.marcas.find((x) => x.slug === "ferrari")!.id;
    const esperados = indice.modelos.filter(
      (x) => x.marca === ferrariId && x.total > 0,
    ).length;
    expect(r.totalModelos).toBe(esperados);
  });

  it("ordena por total decrescente (empate: marca + modelo em pt-BR)", () => {
    const ferrari = indice.marcas.find((x) => x.slug === "ferrari")!;
    const lambo = indice.marcas.find((x) => x.slug === "lamborghini")!;
    const fake: IndiceMM = {
      ...indice,
      marcas: [ferrari, lambo],
      modelos: [
        {
          id: 0,
          marca: ferrari.id,
          nome: "Zeta",
          slug: "zeta",
          grupo: "veiculo",
          total: 10,
        },
        {
          id: 1,
          marca: lambo.id,
          nome: "Alpha",
          slug: "alpha",
          grupo: "veiculo",
          total: 10,
        },
        {
          id: 2,
          marca: ferrari.id,
          nome: "Beta",
          slug: "beta",
          grupo: "veiculo",
          total: 20,
        },
        {
          id: 3,
          marca: lambo.id,
          nome: "Zero",
          slug: "zero",
          grupo: "veiculo",
          total: 0,
        },
      ],
    };
    const r = topModelosExclusivos(fake, [
      marcaExc("ferrari", "Ferrari", 100),
      marcaExc("lamborghini", "Lamborghini", 80),
    ]);
    expect(r.itens.map((x) => `${x.marcaSlug}/${x.modeloSlug}`)).toEqual([
      "ferrari/beta",
      "ferrari/zeta",
      "lamborghini/alpha",
    ]);
    expect(r.totalModelos).toBe(3);
    for (let i = 1; i < r.itens.length; i++) {
      expect(r.itens[i - 1]!.total).toBeGreaterThanOrEqual(r.itens[i]!.total);
    }
  });

  it("respeita o limite e preenche campos do item", () => {
    const m = montarExclusivos(indice, "todas");
    const r = topModelosExclusivos(indice, m.marcas, 3);
    expect(r.itens).toHaveLength(3);
    expect(r.totalModelos).toBeGreaterThan(3);
    const primeiro = r.itens[0]!;
    expect(primeiro.modeloId).toEqual(expect.any(Number));
    expect(primeiro.modeloNome.length).toBeGreaterThan(0);
    expect(primeiro.marcaNome.length).toBeGreaterThan(0);
    expect(primeiro.href).toBe(
      `#/modelo/${primeiro.marcaSlug}/${primeiro.modeloSlug}`,
    );
    expect(primeiro.hrefMarca).toBe(
      `#/marca/${primeiro.marcaSlug}?com_modelo=0`,
    );
    expect(primeiro.total).toBeGreaterThan(0);
  });

  it("gera compararTop3 com chaves marca/modelo", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const r = topModelosExclusivos(indice, m.marcas, LIMITE_MODELOS_PADRAO);
    expect(r.itens.length).toBeGreaterThanOrEqual(3);
    expect(r.compararTop3).toBeTruthy();
    expect(r.compararTop3!.startsWith("#/comparar/modelos?itens=")).toBe(true);
    const chaves = r.itens
      .slice(0, 3)
      .map((x) => `${x.marcaSlug}/${x.modeloSlug}`);
    expect(r.compararTop3).toBe(`#/comparar/modelos?itens=${chaves.join(",")}`);
  });

  it("aceita limite 25 e Infinity (todos os modelos)", () => {
    expect(LIMITE_MODELOS_PADRAO).toBe(10);
    expect(LIMITE_MODELOS_EXPANDIDO).toBe(25);
    const m = montarExclusivos(indice, "todas");
    const top25 = topModelosExclusivos(
      indice,
      m.marcas,
      LIMITE_MODELOS_EXPANDIDO,
    );
    expect(top25.itens.length).toBe(
      Math.min(LIMITE_MODELOS_EXPANDIDO, top25.totalModelos),
    );
    expect(top25.totalModelos).toBeGreaterThan(LIMITE_MODELOS_PADRAO);

    const todos = topModelosExclusivos(indice, m.marcas, Infinity);
    expect(todos.itens).toHaveLength(todos.totalModelos);
    expect(todos.itens.length).toBeGreaterThan(top25.itens.length);
    expect(todos.itens.slice(0, top25.itens.length)).toEqual(top25.itens);
  });

  it("retorna compararTop3 null com menos de 2 modelos", () => {
    const ferrari = indice.marcas.find((x) => x.slug === "ferrari")!;
    const fake: IndiceMM = {
      ...indice,
      marcas: [ferrari],
      modelos: [
        {
          id: 0,
          marca: ferrari.id,
          nome: "Único",
          slug: "unico",
          grupo: "veiculo",
          total: 5,
        },
      ],
    };
    const um = topModelosExclusivos(fake, [marcaExc("ferrari", "Ferrari", 5)]);
    expect(um.itens).toHaveLength(1);
    expect(um.compararTop3).toBeNull();

    const fakeDois: IndiceMM = {
      ...fake,
      modelos: [
        ...fake.modelos,
        {
          id: 1,
          marca: ferrari.id,
          nome: "Dois",
          slug: "dois",
          grupo: "veiculo",
          total: 3,
        },
      ],
    };
    const dois = topModelosExclusivos(fakeDois, [
      marcaExc("ferrari", "Ferrari", 8),
    ]);
    expect(dois.itens).toHaveLength(2);
    expect(dois.compararTop3).toBe(
      "#/comparar/modelos?itens=ferrari/unico,ferrari/dois",
    );
  });
});

describe("csvModelosExclusivos", () => {
  it("monta cabeçalho, ordem e colunas com categoria/origem/mês", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const csv = csvModelosExclusivos(indice, m.marcas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "posicao;marca;modelo;categoria;origem;veiculos;mes_referencia",
    );

    const ranking = topModelosExclusivos(indice, m.marcas, Infinity);
    expect(linhas.length).toBe(ranking.itens.length + 1);

    const porSlug = new Map(m.marcas.map((x) => [x.slug, x]));
    for (let i = 0; i < ranking.itens.length; i++) {
      const item = ranking.itens[i]!;
      const marca = porSlug.get(item.marcaSlug)!;
      expect(linhas[i + 1]).toBe(
        [
          i + 1,
          item.marcaNome,
          item.modeloNome,
          rotuloCategoriaExclusiva(marca.categoria),
          marca.origem,
          item.total,
          indice.mes,
        ].join(";"),
      );
    }

    for (let i = 2; i < linhas.length; i++) {
      const veiculosAnt = Number(linhas[i - 1]!.split(";").at(-2));
      const veiculos = Number(linhas[i]!.split(";").at(-2));
      expect(veiculosAnt).toBeGreaterThanOrEqual(veiculos);
    }
  });

  it("lista vazia gera só cabeçalho", () => {
    const csv = csvModelosExclusivos(indice, []);
    expect(csv).toBe(
      BOM_UTF8 +
        "posicao;marca;modelo;categoria;origem;veiculos;mes_referencia\r\n",
    );
  });
});

describe("nomeArquivoCsvModelosExclusivos", () => {
  const estado = (
    parcial: Partial<EstadoExclusivos> = {},
  ): EstadoExclusivos => ({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    ...parcial,
  });

  it("nomeia sem filtros extras", () => {
    expect(nomeArquivoCsvModelosExclusivos(estado(), "2026-01")).toBe(
      "quantos-carros-exclusivos-modelos-2026-01.csv",
    );
  });

  it("inclui categoria, país, raridades e busca", () => {
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ categoria: "superesportivos" }),
        "2026-01",
      ),
    ).toBe("quantos-carros-exclusivos-modelos-superesportivos-2026-01.csv");
    expect(
      nomeArquivoCsvModelosExclusivos(estado({ pais: "italia" }), "2026-01"),
    ).toBe("quantos-carros-exclusivos-modelos-italia-2026-01.csv");
    expect(
      nomeArquivoCsvModelosExclusivos(estado({ raras: true }), "2026-01"),
    ).toBe("quantos-carros-exclusivos-modelos-raras-2026-01.csv");
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ busca: "Ferrari 488" }),
        "2026-02",
      ),
    ).toBe("quantos-carros-exclusivos-modelos-ferrari-488-2026-02.csv");
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({
          categoria: "alto-luxo",
          pais: "reino-unido",
          raras: true,
          busca: "Phantom",
        }),
        "2026-03",
      ),
    ).toBe(
      "quantos-carros-exclusivos-modelos-alto-luxo-reino-unido-raras-phantom-2026-03.csv",
    );
  });

  it("busca omitida/vazia/só espaços: retrocompatível; acentos e extras", () => {
    expect(
      nomeArquivoCsvModelosExclusivos(estado({ busca: "" }), "2026-01"),
    ).toBe("quantos-carros-exclusivos-modelos-2026-01.csv");
    expect(
      nomeArquivoCsvModelosExclusivos(estado({ busca: "   " }), "2026-01"),
    ).toBe("quantos-carros-exclusivos-modelos-2026-01.csv");
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ busca: "  São José  " }),
        "2026-01",
      ),
    ).toBe("quantos-carros-exclusivos-modelos-sao-jose-2026-01.csv");
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ categoria: "motos-exclusivas", busca: "Ducati!" }),
        "2026-01",
      ),
    ).toBe(
      "quantos-carros-exclusivos-modelos-motos-exclusivas-ducati-2026-01.csv",
    );
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({
          categoria: "superesportivos",
          pais: "italia",
          comModelo: true,
          busca: "  488 GTB  ",
        }),
        "2026-02",
      ),
    ).toBe(
      "quantos-carros-exclusivos-modelos-superesportivos-italia-com-modelo-488-gtb-2026-02.csv",
    );
  });

  it("carros e motos exclusivas nunca se misturam no nome do CSV", () => {
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ categoria: "superesportivos", busca: "ferrari" }),
        "2026-01",
      ),
    ).toBe(
      "quantos-carros-exclusivos-modelos-superesportivos-ferrari-2026-01.csv",
    );
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ categoria: "motos-exclusivas", busca: "ducati" }),
        "2026-01",
      ),
    ).toBe(
      "quantos-carros-exclusivos-modelos-motos-exclusivas-ducati-2026-01.csv",
    );
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ categoria: "superesportivos", busca: "ferrari" }),
        "2026-01",
      ),
    ).not.toContain("motos-exclusivas");
    expect(
      nomeArquivoCsvModelosExclusivos(
        estado({ categoria: "motos-exclusivas", busca: "ducati" }),
        "2026-01",
      ),
    ).not.toContain("superesportivos");
  });
});

describe("nomeArquivoCsvExclusivosGeo (busca da tabela de cidades)", () => {
  const estado = (
    parcial: Partial<EstadoExclusivos> = {},
  ): EstadoExclusivos => ({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    ...parcial,
  });

  it("sem busca: idêntico ao comportamento anterior", () => {
    expect(nomeArquivoCsvExclusivosGeo(estado(), "total", "2026-01")).toBe(
      "quantos-carros-exclusivos-geo-total-2026-01.csv",
    );
    expect(nomeArquivoCsvExclusivosGeo(estado(), "qtd", "2026-01", "")).toBe(
      "quantos-carros-exclusivos-geo-total-2026-01.csv",
    );
    expect(
      nomeArquivoCsvExclusivosGeo(estado(), "por100mil", "2026-01", "   "),
    ).toBe("quantos-carros-exclusivos-geo-por100mil-2026-01.csv");
  });

  it("inclui slug da busca com acentos, espaços e combinação país/ordem", () => {
    expect(
      nomeArquivoCsvExclusivosGeo(estado(), "total", "2026-01", "  São José  "),
    ).toBe("quantos-carros-exclusivos-geo-total-sao-jose-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(estado(), "nome", "2026-01", "Campinas"),
    ).toBe("quantos-carros-exclusivos-geo-nome-campinas-2026-01.csv");
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({ categoria: "superesportivos", pais: "italia" }),
        "por100mil",
        "2026-02",
        "Florianópolis!",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-por100mil-superesportivos-italia-florianopolis-2026-02.csv",
    );
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({
          categoria: "alto-luxo",
          pais: "reino-unido",
          raras: true,
        }),
        "qtd",
        "2026-03",
        "SP",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-total-alto-luxo-reino-unido-raras-sp-2026-03.csv",
    );
  });

  it("carros e motos exclusivas nunca se misturam no CSV geo", () => {
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({ categoria: "superesportivos" }),
        "total",
        "2026-01",
        "curitiba",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-total-superesportivos-curitiba-2026-01.csv",
    );
    expect(
      nomeArquivoCsvExclusivosGeo(
        estado({ categoria: "motos-exclusivas" }),
        "total",
        "2026-01",
        "curitiba",
      ),
    ).toBe(
      "quantos-carros-exclusivos-geo-total-motos-exclusivas-curitiba-2026-01.csv",
    );
  });
});

describe("CSV das sub-tabelas filtráveis em pagina-exclusivos", () => {
  const src = readFileSync(
    new URL("./pagina-exclusivos.ts", import.meta.url),
    "utf8",
  );

  it("passa buscaCidades / buscaModelos ao nome do CSV", () => {
    expect(src).toContain("data-exc-geo-csv");
    expect(src).toContain("data-exc-modelos-csv");
    expect(src).toContain("data-exc-cidades-busca");
    expect(src).toContain("data-exc-modelos-busca");
    expect(src).toContain("buscaCidades");
    expect(src).toContain("buscaModelos");
    expect(src).toMatch(
      /nomeArquivoCsvExclusivosGeo\(\s*estado,\s*ordemCidades\.coluna,\s*mesCsv,\s*buscaCidades,/,
    );
    expect(src).toMatch(
      /nomeArquivoCsvModelosExclusivos\(\s*\{\s*\.\.\.est,\s*busca:\s*buscaModelos\s*\},\s*mesCsv,/,
    );
  });

  it("liga Modelo aleatório e Sortear duelo na seção de modelos", () => {
    expect(src).toContain("botaoModeloAleatorioExclusivos");
    expect(src).toContain("botaoSortearDueloModelosExclusivos");
    expect(src).toContain("sortearModeloExclusivo");
    expect(src).toContain("sortearDueloModelosExclusivos");
    expect(src).toContain("data-exc-modelo-aleatorio");
    expect(src).toContain("data-exc-modelos-duelo");
    expect(src).toContain("data-exc-modelos-sorteios");
    expect(src).toMatch(/window\.location\.hash\s*=\s*hash/);
  });

  it("0 linhas no filtro: desabilita CSV e reabilita ao limpar/alterar", () => {
    expect(filtrarCidadesExclusivos([], "xyzzy")).toEqual([]);
    expect(src).toContain('todasCidades.length === 0 ? " disabled"');
    expect(src).toContain('ordenados.length === 0 ? " disabled"');
    expect(src).toContain("todasCidades.length > 0 || filtrandoCid");
    expect(src).toContain("ordenados.length > 0 || filtrando");
  });
});

describe("buscarCatalogoExclusivo", () => {
  it("devolve metadados de marca exclusiva conhecida", () => {
    const ferrari = buscarCatalogoExclusivo("ferrari");
    expect(ferrari).toMatchObject({
      slug: "ferrari",
      nomeExibicao: "Ferrari",
      categoria: "superesportivos",
      rotuloCategoria: "Superesportivos e hipercarros",
      origem: "Itália · superesportivos",
      pais: "Itália",
      paisSlug: "italia",
      hrefPais: "#/exclusivos?pais=italia",
      hrefCategoria: "#/exclusivos?cat=superesportivos",
    });

    const rolls = buscarCatalogoExclusivo("rolls-royce");
    expect(rolls).toMatchObject({
      slug: "rolls-royce",
      nomeExibicao: "Rolls-Royce",
      categoria: "alto-luxo",
      pais: "Reino Unido",
      paisSlug: "reino-unido",
      hrefPais: "#/exclusivos?pais=reino-unido",
      hrefCategoria: "#/exclusivos?cat=alto-luxo",
    });

    const delorean = buscarCatalogoExclusivo("delorean");
    expect(delorean).toMatchObject({
      pais: "EUA/Irlanda",
      paisSlug: "eua-irlanda",
      hrefPais: "#/exclusivos?pais=eua-irlanda",
    });
  });

  it("retorna null para marca comum fora do catálogo", () => {
    expect(buscarCatalogoExclusivo("fiat")).toBeNull();
    expect(buscarCatalogoExclusivo("volkswagen")).toBeNull();
    expect(buscarCatalogoExclusivo("honda")).toBeNull();
    expect(buscarCatalogoExclusivo("inexistente")).toBeNull();
  });
});

describe("buscarCatalogoExclusivoDeChave", () => {
  it("resolve marca pura e chave de modelo marca/modelo", () => {
    const marca = buscarCatalogoExclusivoDeChave("porsche");
    expect(marca).toMatchObject({
      slug: "porsche",
      categoria: "esportivos-iconicos",
      hrefCategoria: "#/exclusivos?cat=esportivos-iconicos",
    });

    const modelo = buscarCatalogoExclusivoDeChave("porsche/911");
    expect(modelo).toEqual(marca);

    const ferrari = buscarCatalogoExclusivoDeChave("ferrari/458");
    expect(ferrari).toMatchObject({
      slug: "ferrari",
      categoria: "superesportivos",
      hrefCategoria: "#/exclusivos?cat=superesportivos",
    });
  });

  it("retorna null para marca comum e chave de modelo comum", () => {
    expect(buscarCatalogoExclusivoDeChave("fiat")).toBeNull();
    expect(buscarCatalogoExclusivoDeChave("volkswagen/gol")).toBeNull();
    expect(buscarCatalogoExclusivoDeChave("inexistente/x")).toBeNull();
  });
});

describe("rotuloCategoriaExclusiva", () => {
  it("devolve o rótulo curado da categoria", () => {
    expect(rotuloCategoriaExclusiva("superesportivos")).toBe(
      "Superesportivos e hipercarros",
    );
    expect(rotuloCategoriaExclusiva("esportivos-iconicos")).toBe(
      "Esportivos e ícones",
    );
  });
});

describe("vizinhasExclusivas", () => {
  it("exclui a própria marca, ordena por frota e respeita o limite", () => {
    const viz = vizinhasExclusivas(indice, "ferrari");
    expect(viz).not.toBeNull();
    expect(viz!.vizinhas.every((v) => v.slug !== "ferrari")).toBe(true);
    expect(viz!.vizinhas.length).toBeGreaterThan(0);
    expect(viz!.vizinhas.length).toBeLessThanOrEqual(6);

    for (let i = 1; i < viz!.vizinhas.length; i++) {
      expect(viz!.vizinhas[i - 1]!.total).toBeGreaterThanOrEqual(
        viz!.vizinhas[i]!.total,
      );
    }

    const limitado = vizinhasExclusivas(indice, "ferrari", 2);
    expect(limitado!.vizinhas).toHaveLength(2);
    expect(limitado!.vizinhas.map((v) => v.slug)).toEqual(
      viz!.vizinhas.slice(0, 2).map((v) => v.slug),
    );
  });

  it("gera compararConcorrentes com a própria marca + até 2 vizinhas", () => {
    const viz = vizinhasExclusivas(indice, "ferrari");
    expect(viz!.compararConcorrentes).toBeTruthy();
    expect(
      viz!.compararConcorrentes!.startsWith("#/comparar/marcas?itens="),
    ).toBe(true);
    expect(viz!.compararConcorrentes).toContain("ferrari");
    const top2 = viz!.vizinhas.slice(0, 2).map((v) => v.slug);
    for (const s of top2) {
      expect(viz!.compararConcorrentes).toContain(s);
    }
    // Ferrari × Lamborghini × McLaren (quando as duas lideram a categoria).
    expect(viz!.compararConcorrentes).toMatch(/lamborghini/);
    expect(viz!.compararConcorrentes).toMatch(/mclaren/);
  });

  it("propaga ?com_modelo=1 em compararConcorrentes", () => {
    const sem = vizinhasExclusivas(indice, "ferrari");
    const com = vizinhasExclusivas(indice, "ferrari", 6, true);
    expect(sem!.compararConcorrentes).not.toContain("com_modelo");
    expect(com!.compararConcorrentes).toMatch(/com_modelo=1$/);
    expect(
      com!.compararConcorrentes!.startsWith(sem!.compararConcorrentes!),
    ).toBe(true);
  });

  it("retorna null para marca fora do catálogo", () => {
    expect(vizinhasExclusivas(indice, "fiat")).toBeNull();
    expect(vizinhasExclusivas(indice, "toyota")).toBeNull();
  });
});

describe("exclusivosDoLugar", () => {
  const idDe = (slug: string): number => {
    const m = indice.marcas.find((x) => x.slug === slug);
    expect(m, slug).toBeTruthy();
    return m!.id;
  };

  it("retorna lista vazia e total 0 sem exclusivos (ou todos zerados)", () => {
    expect(exclusivosDoLugar(indice, new Map()).marcas).toEqual([]);
    expect(exclusivosDoLugar(indice, new Map()).total).toBe(0);
    expect(exclusivosDoLugar(indice, new Map()).compararTop).toBeNull();

    const soComuns = new Map<number, number>([
      [idDe("fiat"), 100],
      [idDe("volkswagen"), 50],
    ]);
    expect(exclusivosDoLugar(indice, soComuns)).toEqual({
      total: 0,
      marcas: [],
      compararTop: null,
    });

    const zerados = new Map<number, number>([
      [idDe("ferrari"), 0],
      [idDe("mclaren"), -1],
    ]);
    expect(exclusivosDoLugar(indice, zerados).marcas).toEqual([]);
    expect(exclusivosDoLugar(indice, zerados).total).toBe(0);
  });

  it("ignora comuns, usa nomes do catálogo e ordena por quantidade", () => {
    const porMarca = new Map<number, number>([
      [idDe("fiat"), 9000],
      [idDe("volkswagen"), 8000],
      [idDe("mclaren"), 3],
      [idDe("rolls-royce"), 12],
      [idDe("delorean"), 1],
      [idDe("ferrari"), 12],
    ]);
    const r = exclusivosDoLugar(indice, porMarca);
    expect(r.marcas.map((m) => m.slug)).toEqual([
      "ferrari",
      "rolls-royce",
      "mclaren",
      "delorean",
    ]);
    expect(r.marcas.map((m) => m.nome)).toEqual([
      "Ferrari",
      "Rolls-Royce",
      "McLaren",
      "DeLorean",
    ]);
    expect(r.marcas[0]).toMatchObject({
      categoria: "superesportivos",
      rotuloCategoria: "Superesportivos e hipercarros",
      total: 12,
    });
    expect(r.marcas[1]).toMatchObject({
      categoria: "alto-luxo",
      total: 12,
    });
    // Empate 12×12: Ferrari antes de Rolls-Royce (A–Z em pt-BR).
    expect(r.total).toBe(12 + 12 + 3 + 1);
  });

  it("calcula compararTop (null com 0–1 marca; hash com 2 ou 3)", () => {
    const uma = exclusivosDoLugar(indice, new Map([[idDe("porsche"), 5]]));
    expect(uma.marcas).toHaveLength(1);
    expect(uma.compararTop).toBeNull();

    const duas = exclusivosDoLugar(
      indice,
      new Map([
        [idDe("ferrari"), 10],
        [idDe("lamborghini"), 8],
      ]),
    );
    expect(duas.marcas).toHaveLength(2);
    expect(duas.compararTop).toBe(
      "#/comparar/marcas?itens=ferrari,lamborghini",
    );

    const tres = exclusivosDoLugar(
      indice,
      new Map([
        [idDe("ferrari"), 10],
        [idDe("lamborghini"), 8],
        [idDe("mclaren"), 4],
        [idDe("porsche"), 2],
      ]),
    );
    expect(tres.marcas).toHaveLength(4);
    expect(tres.compararTop).toBe(
      "#/comparar/marcas?itens=ferrari,lamborghini,mclaren",
    );
  });
});

describe("filtrarExclusivosPorGrupo", () => {
  const idDe = (slug: string): number => {
    const m = indice.marcas.find((x) => x.slug === slug);
    expect(m, slug).toBeTruthy();
    return m!.id;
  };

  it("separa carros e motos sem misturar totais nem Comparar top", () => {
    const misturado = exclusivosDoLugar(
      indice,
      new Map([
        [idDe("ferrari"), 10],
        [idDe("ducati"), 7],
        [idDe("harley-davidson"), 5],
        [idDe("porsche"), 3],
      ]),
    );
    expect(misturado.marcas.map((m) => m.slug)).toEqual([
      "ferrari",
      "ducati",
      "harley-davidson",
      "porsche",
    ]);
    expect(misturado.total).toBe(25);
    expect(misturado.compararTop).toContain("ducati");

    const carros = filtrarExclusivosPorGrupo(misturado, "carros");
    expect(carros.marcas.map((m) => m.slug)).toEqual(["ferrari", "porsche"]);
    expect(carros.total).toBe(13);
    expect(carros.compararTop).toBe("#/comparar/marcas?itens=ferrari,porsche");
    expect(carros.compararTop).not.toContain("ducati");

    const motos = filtrarExclusivosPorGrupo(misturado, "motos");
    expect(motos.marcas.map((m) => m.slug)).toEqual([
      "ducati",
      "harley-davidson",
    ]);
    expect(motos.total).toBe(12);
    expect(motos.compararTop).toBe(
      "#/comparar/marcas?itens=ducati,harley-davidson",
    );
    expect(motos.compararTop).not.toContain("ferrari");
  });

  it("títulos e hashes do grupo", () => {
    expect(ROTULO_GRUPO_EXCLUSIVOS.carros).toBe("Carros exclusivos");
    expect(ROTULO_GRUPO_EXCLUSIVOS.motos).toBe("Motos exclusivas");
    expect(tituloExclusivosLugar("carros", "no Brasil")).toBe(
      "Carros exclusivos no Brasil",
    );
    expect(tituloExclusivosLugar("motos", "na cidade")).toBe(
      "Motos exclusivas na cidade",
    );
    expect(hashExclusivosDoGrupo("carros")).toBe("#/exclusivos");
    expect(hashExclusivosDoGrupo("motos")).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
  });
});

describe("compararExclusivosCidades", () => {
  const idDe = (slug: string): number => {
    const m = indice.marcas.find((x) => x.slug === slug);
    expect(m, slug).toBeTruthy();
    return m!.id;
  };

  it("sem marcas exclusivas retorna linhas vazias e totais zerados", () => {
    const vazios = compararExclusivosCidades(indice, [
      new Map(),
      new Map([[idDe("fiat"), 100]]),
    ]);
    expect(vazios.linhas).toEqual([]);
    expect(vazios.totais).toEqual([0, 0]);
    expect(vazios.qtdMarcas).toEqual([0, 0]);
    expect(vazios.totalMarcasEncontradas).toBe(0);

    const soZerados = compararExclusivosCidades(indice, [
      new Map([
        [idDe("ferrari"), 0],
        [idDe("mclaren"), -1],
      ]),
    ]);
    expect(soZerados.linhas).toEqual([]);
    expect(soZerados.totais).toEqual([0]);
    expect(soZerados.qtdMarcas).toEqual([0]);
  });

  it("cruza cidades, trata null e ordena por soma (desempate por nome)", () => {
    const cidadeA = new Map<number, number>([
      [idDe("fiat"), 9000],
      [idDe("ferrari"), 10],
      [idDe("lamborghini"), 5],
      [idDe("mclaren"), 2],
    ]);
    const cidadeB = new Map<number, number>([
      [idDe("volkswagen"), 8000],
      [idDe("ferrari"), 4],
      [idDe("porsche"), 7],
      [idDe("rolls-royce"), 3],
    ]);
    const r = compararExclusivosCidades(indice, [cidadeA, null, cidadeB]);

    expect(r.totais).toEqual([17, 0, 14]);
    expect(r.qtdMarcas).toEqual([3, 0, 3]);
    expect(r.totalMarcasEncontradas).toBe(5);
    expect(r.linhas.map((l) => l.slug)).toEqual([
      "ferrari",
      "porsche",
      "lamborghini",
      "rolls-royce",
      "mclaren",
    ]);
    expect(r.linhas[0]).toEqual({
      slug: "ferrari",
      nome: "Ferrari",
      valores: [10, 0, 4],
    });
    expect(r.linhas.find((l) => l.slug === "porsche")!.valores).toEqual([
      0, 0, 7,
    ]);
    expect(r.linhas.find((l) => l.slug === "lamborghini")!.valores).toEqual([
      5, 0, 0,
    ]);
  });

  it("respeita o limite e desempatar por nome em pt-BR", () => {
    const empate = new Map<number, number>([
      [idDe("ferrari"), 12],
      [idDe("rolls-royce"), 12],
      [idDe("mclaren"), 3],
      [idDe("delorean"), 1],
    ]);
    const limitado = compararExclusivosCidades(indice, [empate], 2);
    expect(limitado.totalMarcasEncontradas).toBe(4);
    expect(limitado.linhas).toHaveLength(2);
    // Empate 12×12: Ferrari antes de Rolls-Royce (A–Z em pt-BR).
    expect(limitado.linhas.map((l) => l.slug)).toEqual([
      "ferrari",
      "rolls-royce",
    ]);
    expect(limitado.totais).toEqual([28]);
    expect(limitado.qtdMarcas).toEqual([4]);

    const zeroLimite = compararExclusivosCidades(indice, [empate], 0);
    expect(zeroLimite.linhas).toEqual([]);
    expect(zeroLimite.totalMarcasEncontradas).toBe(4);
  });
});

describe("renderizarTabelaExclusivosComparacao / seção", () => {
  const vazia: ComparacaoExclusivosCidades = {
    totais: [0, 0],
    qtdMarcas: [0, 0],
    totalMarcasEncontradas: 0,
    linhas: [],
  };

  const amostra: ComparacaoExclusivosCidades = {
    totais: [15, 7],
    qtdMarcas: [2, 2],
    totalMarcasEncontradas: 3,
    linhas: [
      { slug: "ferrari", nome: "Ferrari", valores: [10, 4] },
      { slug: "mclaren", nome: "McLaren", valores: [5, 0] },
      { slug: "porsche", nome: "Porsche", valores: [0, 3] },
    ],
  };

  const envolver = (primeira: string, corpo: string) =>
    `<table data-primeira="${primeira}">${corpo}</table>`;

  it("retorna string vazia sem linhas", () => {
    expect(renderizarTabelaExclusivosComparacao(vazia, ["A", "B"])).toBe("");
    expect(
      renderizarSecaoExclusivosComparacao(vazia, ["A", "B"], {
        escopo: "em cada estado",
        envolverTabela: envolver,
      }),
    ).toBe("");
  });

  it("monta totais, links de marca, destaque do líder e nota com escopo", () => {
    const corpo = renderizarTabelaExclusivosComparacao(amostra, [
      "São Paulo",
      "Rio",
    ]);
    expect(corpo).toContain("Total de exclusivos");
    expect(corpo).toContain("Marcas exclusivas distintas");
    expect(corpo).toContain('href="#/marca/ferrari"');
    expect(corpo).toContain(">Ferrari</a>");
    expect(corpo).toContain('href="#/marca/mclaren"');
    expect(corpo).toContain('data-rotulo="São Paulo"');
    expect(corpo).toContain('data-rotulo="Rio"');
    // Ferrari 10 > 4 → líder na 1ª coluna; McLaren 5 > 0; Porsche 0 < 3.
    expect(corpo).toMatch(
      /Ferrari<\/a><\/th><td class="num cmp-lider" title="Maior valor"[^>]*>10<span class="sr-only"> \(destaque\)<\/span><\/td><td class="num"[^>]*>4<\/td>/,
    );
    expect(corpo).toMatch(
      /McLaren<\/a><\/th><td class="num cmp-lider" title="Maior valor"[^>]*>5<span class="sr-only"> \(destaque\)<\/span><\/td><td class="num"[^>]*>0<\/td>/,
    );
    expect(corpo).toMatch(
      /Porsche<\/a><\/th><td class="num"[^>]*>0<\/td><td class="num cmp-lider" title="Maior valor"[^>]*>3<span class="sr-only"> \(destaque\)<\/span><\/td>/,
    );

    const secao = renderizarSecaoExclusivosComparacao(
      amostra,
      ["São Paulo", "Rio"],
      { escopo: "em cada região", envolverTabela: envolver },
    );
    expect(secao).toContain("<h3>Marcas exclusivas</h3>");
    expect(secao).toContain('data-primeira="Marca"');
    expect(secao).toContain("em cada região");
    expect(secao).toContain(`href="${HASH_EXCLUSIVOS}"`);
    expect(secao).toContain("Ver todas em Exclusivos →");
    expect(secao).toContain(corpo);
  });

  it("escapa nomes de coluna e escopo no HTML", () => {
    const corpo = renderizarTabelaExclusivosComparacao(
      {
        totais: [1],
        qtdMarcas: [1],
        totalMarcasEncontradas: 1,
        linhas: [{ slug: "ferrari", nome: "Ferrari", valores: [1] }],
      },
      ["A <b>X</b>"],
    );
    expect(corpo).toContain('data-rotulo="A &lt;b&gt;X&lt;/b&gt;"');
    expect(corpo).not.toContain('data-rotulo="A <b>X</b>"');

    const secao = renderizarSecaoExclusivosComparacao(amostra, ["A", "B"], {
      escopo: "em cada <script>alert(1)</script>",
      envolverTabela: envolver,
    });
    expect(secao).toContain("em cada &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(secao).not.toContain("<script>alert(1)</script>");
  });

  it("não destaca líder quando todos os valores empatam", () => {
    const corpo = renderizarTabelaExclusivosComparacao(
      {
        totais: [3, 3],
        qtdMarcas: [1, 1],
        totalMarcasEncontradas: 1,
        linhas: [{ slug: "ferrari", nome: "Ferrari", valores: [3, 3] }],
      },
      ["A", "B"],
    );
    expect(corpo).not.toContain("cmp-lider");
  });
});

describe("integração em pagina-comparar", () => {
  it("usa renderizarSecoesExclusivosComparacao (carros e motos separados)", () => {
    const src = readFileSync(
      new URL("./pagina-comparar.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("renderizarSecoesExclusivosComparacao");
    expect(src).not.toMatch(/\bcompararExclusivosCidades\b/);
    expect(src).toContain("em cada cidade");
  });
});

describe("integração em pagina-comparar-estados", () => {
  it("reusa renderizarSecoesExclusivosComparacao sem misturar tipos", () => {
    const src = readFileSync(
      new URL("./pagina-comparar-estados.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("renderizarSecoesExclusivosComparacao");
    expect(src).not.toMatch(/\bcompararExclusivosCidades\b/);
    expect(src).toContain("em cada estado");
    expect(src).toContain("mapasPorMarca");
    expect(src).toContain("somarPorMarca");
  });
});

describe("integração em pagina-comparar-regioes", () => {
  it("reusa renderizarSecoesExclusivosComparacao sem misturar tipos", () => {
    const src = readFileSync(
      new URL("./pagina-comparar-regioes.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("renderizarSecoesExclusivosComparacao");
    expect(src).not.toMatch(/\bcompararExclusivosCidades\b/);
    expect(src).toContain("em cada região");
    expect(src).toContain("mapasPorMarca");
    expect(src).toContain("somarPorMarca");
  });
});

describe("integração em pagina-mm", () => {
  it("usa buscarCatalogoExclusivo e vizinhasExclusivas", () => {
    const src = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    const enriquecido = readFileSync(
      new URL("./mm-enriquecido.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("buscarCatalogoExclusivo");
    expect(src).toContain("vizinhasExclusivas");
    expect(src).toContain("renderizarOrigemClicavel");
    expect(src).toContain("exc-selo-link");
    expect(src).toContain("htmlHeroBadgesMm");
    expect(src).toContain("hashExclusivosDoGrupo");
    expect(enriquecido).toContain("exc-badge-raridade");
    expect(src).toContain("Outras marcas em");
  });
});

describe("renderizarSecaoExclusivosLugar", () => {
  const opcoes = {
    titulo: "Marcas exclusivas na cidade",
    complemento: "neste município",
  };

  it("retorna string vazia sem marcas", () => {
    expect(
      renderizarSecaoExclusivosLugar(
        { total: 0, marcas: [], compararTop: null },
        opcoes,
      ),
    ).toBe("");
  });

  it("usa singular com 1 veículo de 1 marca exclusiva", () => {
    const html = renderizarSecaoExclusivosLugar(
      {
        total: 1,
        marcas: [
          {
            slug: "ferrari",
            nome: "Ferrari",
            categoria: "superesportivos",
            rotuloCategoria: "Superesportivos e hipercarros",
            total: 1,
          },
        ],
        compararTop: null,
      },
      opcoes,
    );
    expect(html).toContain("1 veículo de 1 marca exclusiva registrado");
    expect(html).toContain("neste município");
    expect(html).toContain('href="#/marca/ferrari"');
    expect(html).toContain(`href="${HASH_EXCLUSIVOS}"`);
    expect(html).toContain("Ver todas em Exclusivos →");
    expect(html).not.toContain("Comparar");
  });

  it("com 2 marcas mostra Comparar as 2", () => {
    const html = renderizarSecaoExclusivosLugar(
      {
        total: 18,
        marcas: [
          {
            slug: "ferrari",
            nome: "Ferrari",
            categoria: "superesportivos",
            rotuloCategoria: "Superesportivos e hipercarros",
            total: 10,
          },
          {
            slug: "lamborghini",
            nome: "Lamborghini",
            categoria: "superesportivos",
            rotuloCategoria: "Superesportivos e hipercarros",
            total: 8,
          },
        ],
        compararTop: "#/comparar/marcas?itens=ferrari,lamborghini",
      },
      opcoes,
    );
    expect(html).toContain("18 veículos de 2 marcas exclusivas registrados");
    expect(html).toContain("Comparar as 2");
    expect(html).toContain('href="#/marca/ferrari"');
    expect(html).toContain('href="#/marca/lamborghini"');
    expect(html).toContain(
      'href="#/comparar/marcas?itens=ferrari,lamborghini"',
    );
    expect(html).toContain(`href="${HASH_EXCLUSIVOS}"`);
  });

  it("com 3+ marcas mostra Comparar top 3", () => {
    const html = renderizarSecaoExclusivosLugar(
      {
        total: 22,
        marcas: [
          {
            slug: "ferrari",
            nome: "Ferrari",
            categoria: "superesportivos",
            rotuloCategoria: "Superesportivos e hipercarros",
            total: 10,
          },
          {
            slug: "lamborghini",
            nome: "Lamborghini",
            categoria: "superesportivos",
            rotuloCategoria: "Superesportivos e hipercarros",
            total: 8,
          },
          {
            slug: "mclaren",
            nome: "McLaren",
            categoria: "superesportivos",
            rotuloCategoria: "Superesportivos e hipercarros",
            total: 4,
          },
        ],
        compararTop: "#/comparar/marcas?itens=ferrari,lamborghini,mclaren",
      },
      { titulo: "Marcas exclusivas no estado", complemento: "neste estado" },
    );
    expect(html).toContain("Marcas exclusivas no estado");
    expect(html).toContain("Comparar top 3");
    expect(html).toContain("neste estado");
    expect(html).toContain('href="#/marca/mclaren"');
    expect(html).toContain(`href="${HASH_EXCLUSIVOS}"`);
  });
});

describe("integração em municipio-mm", () => {
  it("usa ranking dedicado municipio-exclusivos (carros ≠ motos)", () => {
    const src = readFileSync(
      new URL("./municipio-mm.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("htmlExclusivosMunicipio");
    expect(src).toContain("rankingExclusivosMunicipio");
    expect(src).toContain("ligarExclusivosMunicipio");
    expect(src).toContain('from "./municipio-exclusivos"');
    expect(src).not.toContain("renderizarSecoesExclusivosLugar");
    expect(src).not.toContain("exclusivosDoLugar");
  });
});

describe("integração em pagina-regiao-estado", () => {
  it("estado e região usam rankings dedicados (sem seções por marca)", () => {
    const src = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("htmlExclusivosEstado");
    expect(src).toContain("rankingExclusivosEstado");
    expect(src).toContain("ligarExclusivosEstado");
    expect(src).toContain('from "./estado-exclusivos"');
    expect(src).toContain("htmlExclusivosRegiao");
    expect(src).toContain("rankingExclusivosRegiao");
    expect(src).toContain("ligarExclusivosRegiao");
    expect(src).toContain('from "./regiao-exclusivos"');
    expect(src).not.toContain("exclusivosDoLugar");
    expect(src).not.toContain("renderizarSecoesExclusivosLugar");
  });
});

describe("exclusivosDoBrasil", () => {
  it("equivale a exclusivosDoLugar com o mapa de totais nacionais", () => {
    const mapa = new Map<number, number>();
    for (const marca of indice.marcas) mapa.set(marca.id, marca.total);
    const direto = exclusivosDoLugar(indice, mapa);
    const br = exclusivosDoBrasil(indice);
    expect(br).toEqual(direto);
    expect(br.marcas.length).toBeGreaterThan(0);
    expect(br.total).toBe(br.marcas.reduce((s, m) => s + m.total, 0));
    for (let i = 1; i < br.marcas.length; i++) {
      expect(br.marcas[i - 1]!.total).toBeGreaterThanOrEqual(
        br.marcas[i]!.total,
      );
    }
    expect(br.marcas.every((m) => buscarCatalogoExclusivo(m.slug))).toBe(true);
    expect(br.compararTop).toBeTruthy();
  });

  it("usa totais do índice (Ferrari nacional)", () => {
    const ferrariIndice = indice.marcas.find((m) => m.slug === "ferrari")!;
    const br = exclusivosDoBrasil(indice);
    const ferrari = br.marcas.find((m) => m.slug === "ferrari");
    expect(ferrari?.nome).toBe("Ferrari");
    expect(ferrari?.total).toBe(ferrariIndice.total);
    expect(ferrari?.categoria).toBe("superesportivos");
  });
});

describe("integração em pagina-brasil", () => {
  it("usa exclusivosDoBrasil e renderizarSecoesExclusivosLugar", () => {
    const src = readFileSync(
      new URL("./pagina-brasil.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("exclusivosDoBrasil");
    expect(src).toContain("renderizarSecoesExclusivosLugar");
    expect(src).toContain("no Brasil");
    expect(src).toContain("no país");
  });
});

describe("renderizarSecoesExclusivosLugar", () => {
  it("emite seções separadas e não mistura Ferrari com Ducati no Comparar", () => {
    const resultado = {
      total: 25,
      marcas: [
        {
          slug: "ferrari",
          nome: "Ferrari",
          categoria: "superesportivos" as const,
          rotuloCategoria: "Superesportivos e hipercarros",
          total: 10,
        },
        {
          slug: "ducati",
          nome: "Ducati",
          categoria: "motos-exclusivas" as const,
          rotuloCategoria: "Motos exclusivas",
          total: 8,
        },
        {
          slug: "porsche",
          nome: "Porsche",
          categoria: "esportivos-iconicos" as const,
          rotuloCategoria: "Esportivos icônicos",
          total: 7,
        },
      ],
      compararTop: "#/comparar/marcas?itens=ferrari,ducati,porsche",
    };
    const html = renderizarSecoesExclusivosLugar(resultado, {
      lugar: "no Brasil",
      complemento: "no país",
    });
    expect(html).toContain("<h3>Carros exclusivos no Brasil</h3>");
    expect(html).toContain("<h3>Motos exclusivas no Brasil</h3>");
    expect(html).toContain("17 veículos de 2 marcas exclusivas");
    expect(html).toContain("8 veículos de 1 marca exclusiva");
    expect(html).toContain('href="#/comparar/marcas?itens=ferrari,porsche"');
    expect(html).not.toContain("itens=ferrari,ducati");
    expect(html).toContain('href="#/exclusivos"');
    expect(html).toContain('href="#/exclusivos?cat=motos-exclusivas"');
  });

  it("com cidade/uf, Ver todas leva ao filtro territorial (carros ≠ motos)", () => {
    const resultado = {
      total: 10,
      marcas: [
        {
          slug: "ferrari",
          nome: "Ferrari",
          categoria: "superesportivos" as const,
          rotuloCategoria: "Superesportivos e hipercarros",
          total: 10,
        },
      ],
      compararTop: null as string | null,
    };
    const htmlCid = renderizarSecoesExclusivosLugar(resultado, {
      lugar: "na cidade",
      complemento: "neste município",
      cidade: "4106902",
    });
    expect(htmlCid).toContain("#/exclusivos?cidade=4106902");
    expect(htmlCid).not.toContain("cat=motos-exclusivas&cidade=");

    const htmlUf = renderizarSecoesExclusivosLugar(resultado, {
      lugar: "no estado",
      complemento: "neste estado",
      uf: "PR",
    });
    expect(htmlUf).toContain("#/exclusivos?uf=pr");
  });
});

describe("compararExclusivosCidades por grupo", () => {
  const idDe = (slug: string): number => {
    const m = indice.marcas.find((x) => x.slug === slug);
    expect(m, slug).toBeTruthy();
    return m!.id;
  };

  it("filtra só carros ou só motos e renderiza seções separadas", () => {
    const mapa = new Map<number, number>([
      [idDe("ferrari"), 10],
      [idDe("ducati"), 6],
      [idDe("porsche"), 4],
    ]);
    const carros = compararExclusivosCidades(indice, [mapa], 12, "carros");
    expect(carros.linhas.map((l) => l.slug)).toEqual(["ferrari", "porsche"]);
    expect(carros.totais).toEqual([14]);
    const motos = compararExclusivosCidades(indice, [mapa], 12, "motos");
    expect(motos.linhas.map((l) => l.slug)).toEqual(["ducati"]);
    expect(motos.totais).toEqual([6]);

    const secao = renderizarSecoesExclusivosComparacao(
      indice,
      [mapa],
      ["Cidade"],
      {
        escopo: "em cada cidade",
        envolverTabela: (primeira, corpo) =>
          `<table data-primeira="${primeira}">${corpo}</table>`,
      },
    );
    expect(secao).toContain("<h3>Carros exclusivos</h3>");
    expect(secao).toContain("<h3>Motos exclusivas</h3>");
    expect(secao).toContain("ferrari");
    expect(secao).toContain("ducati");
  });
});

describe("comparativos e chips", () => {
  it("monta hrefs só com slugs existentes e separa carros de motos", () => {
    const carros = montarComparativosExclusivos(indice, "todas");
    expect(carros.length).toBe(4);
    for (const l of carros) {
      expect(l.slugs.length).toBeGreaterThanOrEqual(2);
      expect(l.href.startsWith("#/comparar/marcas?itens=")).toBe(true);
      expect(l.href).not.toContain("com_modelo");
      for (const s of l.slugs) {
        const m = indice.marcas.find((x) => x.slug === s);
        expect(m && m.total > 0).toBe(true);
      }
    }
    expect(carros[0]!.href).toContain("ferrari");
    expect(carros[0]!.href).toContain("lamborghini");
    expect(carros[0]!.href).toContain("mclaren");
    expect(carros.every((c) => !c.titulo.includes("Ducati"))).toBe(true);

    const motos = montarComparativosExclusivos(indice, "motos-exclusivas");
    expect(motos.length).toBe(2);
    expect(motos.map((c) => c.titulo)).toEqual([
      "Ducati × MV Agusta × Indian",
      "Harley-Davidson × Triumph × Ducati",
    ]);
    expect(motos.every((c) => !c.titulo.includes("Ferrari"))).toBe(true);

    const comModelo = montarComparativosExclusivos(indice, "todas", true);
    expect(comModelo.length).toBe(carros.length);
    for (const l of comModelo) {
      expect(l.href).toMatch(/&com_modelo=1$/);
    }
  });

  it("aplicarComModeloExclusivos reescreve hrefs dos comparativos", () => {
    const base = montarExclusivos(indice, "superesportivos");
    expect(base.comparativos.every((c) => !c.href.includes("com_modelo"))).toBe(
      true,
    );
    const filtrado = aplicarComModeloExclusivos(base, indice);
    expect(filtrado.comparativos.length).toBe(base.comparativos.length);
    expect(
      filtrado.comparativos.every((c) => c.href.endsWith("&com_modelo=1")),
    ).toBe(true);
  });

  it("chips de categoria são só de carros, marcam o ativo e preservam filtros", () => {
    const chips = chipsCategoriaExclusivos("alto-luxo");
    expect(chips.map((c) => c.id)).toEqual([
      "todas",
      ...CATEGORIAS_CARROS_EXCLUSIVOS,
    ]);
    expect(chips.some((c) => c.id === "motos-exclusivas")).toBe(false);
    expect(chips[0]).toMatchObject({
      id: "todas",
      rotulo: "Todos os carros",
      href: "#/exclusivos",
      ativo: false,
    });
    const luxo = chips.find((c) => c.id === "alto-luxo");
    expect(luxo?.ativo).toBe(true);
    expect(luxo?.rotulo).toBe("Alto luxo");
    expect(luxo?.href).toBe("#/exclusivos?cat=alto-luxo");

    const comFiltro = chipsCategoriaExclusivos({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      categoria: "superesportivos",
      ordem: { coluna: "marca", crescente: true },
      raras: true,
      busca: "urus",
      pais: "italia",
      comModelo: false,
    });
    const chip = comFiltro.find((c) => c.id === "alto-luxo")!;
    expect(chip.href).toContain("cat=alto-luxo");
    expect(chip.href).toContain("ordem=nome");
    expect(chip.href).toContain("raras=1");
    expect(chip.href).toContain("q=urus");
    expect(chip.href).toContain("pais=italia");
  });
});

describe("ordenarLinhasMarcasExclusivos / proximaOrdemExclusivos", () => {
  const marca = (
    slug: string,
    total: number,
    extras: Partial<MarcaExclusiva> = {},
  ): MarcaExclusiva => ({
    slug,
    nome: extras.nome ?? slug,
    origem: extras.origem ?? "Itália · teste",
    total,
    categoria: extras.categoria ?? "superesportivos",
    raridade: extras.raridade ?? total < LIMIAR_RARIDADE,
    topModelos: extras.topModelos ?? [],
    qtdModelos: extras.qtdModelos ?? 0,
  });

  const base = (): MarcaExclusiva[] => [
    marca("zeta", 100, {
      nome: "Zeta",
      origem: "Alemanha · teste",
      qtdModelos: 2,
      raridade: false,
    }),
    marca("alfa", 50, {
      nome: "Alfa",
      origem: "Itália · teste",
      qtdModelos: 5,
      raridade: false,
    }),
    marca("beta", 50, {
      nome: "Beta",
      origem: "França · teste",
      qtdModelos: 1,
      raridade: false,
    }),
    marca("rara", 3, {
      nome: "Rara",
      origem: "Reino Unido · teste",
      qtdModelos: 1,
      raridade: true,
    }),
  ];

  const slugs = (lista: readonly MarcaExclusiva[]) => lista.map((m) => m.slug);
  const totalSeg = (lista: readonly MarcaExclusiva[]) =>
    lista.reduce((s, m) => s + m.total, 0);

  it("veículos desc (padrão) e asc", () => {
    const lista = base();
    const tot = totalSeg(lista);
    expect(
      slugs(ordenarLinhasMarcasExclusivos(lista, ORDEM_EXCLUSIVOS_PADRAO, tot)),
    ).toEqual(["zeta", "alfa", "beta", "rara"]);
    expect(
      slugs(
        ordenarLinhasMarcasExclusivos(
          lista,
          { coluna: "veiculos", crescente: true },
          tot,
        ),
      ),
    ).toEqual(["rara", "alfa", "beta", "zeta"]);
  });

  it("marca e país A–Z / Z–A", () => {
    const lista = base();
    const tot = totalSeg(lista);
    expect(
      slugs(
        ordenarLinhasMarcasExclusivos(
          lista,
          { coluna: "marca", crescente: true },
          tot,
        ),
      ),
    ).toEqual(["alfa", "beta", "rara", "zeta"]);
    expect(
      slugs(
        ordenarLinhasMarcasExclusivos(
          lista,
          { coluna: "marca", crescente: false },
          tot,
        ),
      ),
    ).toEqual(["zeta", "rara", "beta", "alfa"]);
    expect(
      slugs(
        ordenarLinhasMarcasExclusivos(
          lista,
          { coluna: "pais", crescente: true },
          tot,
        ),
      ),
    ).toEqual(["zeta", "beta", "alfa", "rara"]);
  });

  it("% do segmento e modelos", () => {
    const lista = base();
    const tot = totalSeg(lista);
    expect(
      slugs(
        ordenarLinhasMarcasExclusivos(
          lista,
          { coluna: "pct", crescente: false },
          tot,
        ),
      ),
    ).toEqual(["zeta", "alfa", "beta", "rara"]);
    expect(
      slugs(
        ordenarLinhasMarcasExclusivos(
          lista,
          { coluna: "modelos", crescente: false },
          tot,
        ),
      ),
    ).toEqual(["alfa", "zeta", "beta", "rara"]);
  });

  it("raridade desc coloca raridades primeiro; nulls de pct no fim", () => {
    const lista = base();
    expect(
      slugs(
        ordenarLinhasMarcasExclusivos(
          lista,
          { coluna: "raridade", crescente: false },
          totalSeg(lista),
        ),
      ),
    ).toEqual(["rara", "zeta", "alfa", "beta"]);

    const comPctNull = ordenarLinhasMarcasExclusivos(
      lista,
      { coluna: "pct", crescente: false },
      0,
    );
    expect(slugs(comPctNull)).toEqual(["zeta", "alfa", "beta", "rara"]);
    expect(pctSegmentoExclusivo(10, 0)).toBeNull();
    expect(pctSegmentoExclusivo(10, 100)).toBe(10);
  });

  it("não muta a lista original e desempata por nome/slug", () => {
    const lista = base();
    const copia = lista.map((m) => m.slug);
    ordenarLinhasMarcasExclusivos(
      lista,
      { coluna: "veiculos", crescente: false },
      totalSeg(lista),
    );
    expect(lista.map((m) => m.slug)).toEqual(copia);
    // alfa e beta empatam em 50: nome A–Z (alfa antes de beta) no desempate
    // quando a coluna primária empata e crescente=false nos veículos…
    const empate = ordenarLinhasMarcasExclusivos(
      [marca("b", 10, { nome: "B" }), marca("a", 10, { nome: "A" })],
      { coluna: "veiculos", crescente: false },
      20,
    );
    expect(slugs(empate)).toEqual(["a", "b"]);
  });

  it("proximaOrdem: 1º clique padrão; novo clique inverte; troca reinicia", () => {
    const a = proximaOrdemExclusivos(ORDEM_EXCLUSIVOS_PADRAO, "pct");
    expect(a).toEqual({ coluna: "pct", crescente: false });
    expect(proximaOrdemExclusivos(a, "pct")).toEqual({
      coluna: "pct",
      crescente: true,
    });
    const m = proximaOrdemExclusivos(ORDEM_EXCLUSIVOS_PADRAO, "marca");
    expect(m).toEqual({ coluna: "marca", crescente: true });
    expect(proximaOrdemExclusivos(m, "marca")).toEqual({
      coluna: "marca",
      crescente: false,
    });
    expect(proximaOrdemExclusivos(m, "veiculos")).toEqual({
      coluna: "veiculos",
      crescente: false,
    });
  });

  it("legado frota/raras/nome e helpers de coluna", () => {
    expect(estadoOrdemDeLegadoExclusivos("frota")).toEqual(
      ORDEM_EXCLUSIVOS_PADRAO,
    );
    expect(estadoOrdemDeLegadoExclusivos("raras")).toEqual({
      coluna: "veiculos",
      crescente: true,
    });
    expect(estadoOrdemDeLegadoExclusivos("nome")).toEqual({
      coluna: "marca",
      crescente: true,
    });
    expect(normalizarOrdemExclusivos("pais")).toEqual({
      coluna: "pais",
      crescente: true,
    });
    expect(ehColunaOrdemExclusivos("veiculos")).toBe(true);
    expect(ehColunaOrdemExclusivos("xyz")).toBe(false);
    expect(direcaoInicialOrdemExclusivos("marca")).toBe(true);
    expect(direcaoInicialOrdemExclusivos("veiculos")).toBe(false);
    expect(serializarOrdemExclusivos(ORDEM_EXCLUSIVOS_PADRAO)).toEqual({});
    expect(
      serializarOrdemExclusivos({ coluna: "veiculos", crescente: true }),
    ).toEqual({ ordem: "raras" });
  });

  it("CSV e filtro respeitam a ordem ativa; carros ≠ motos", () => {
    const carros = montarExclusivos(indice, "todas");
    const motos = montarExclusivos(indice, "motos-exclusivas");
    expect(carros.marcas.some((m) => m.categoria === "motos-exclusivas")).toBe(
      false,
    );
    expect(motos.marcas.every((m) => m.categoria === "motos-exclusivas")).toBe(
      true,
    );

    const porNome = filtrarOrdenarExclusivos(carros, {
      ordem: { coluna: "marca", crescente: true },
      raras: false,
      busca: "",
      pais: "",
    });
    const nomes = porNome.marcas.map((m) => m.nome);
    expect(nomes).toEqual(
      [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")),
    );

    const csv = csvExclusivos(porNome, "2026-01");
    const linhas = csv
      .replace(/^\uFEFF/, "")
      .trim()
      .split("\n")
      .slice(1);
    expect(linhas.map((l) => l.split(";")[0])).toEqual(nomes);

    const comModelo = filtrarOrdenarExclusivos(
      montarExclusivosEstado(indice, {
        categoria: "todas",
        comModelo: true,
      }),
      {
        ordem: { coluna: "veiculos", crescente: false },
        raras: false,
        busca: "",
        pais: "italia",
      },
    );
    expect(
      comModelo.marcas.every((m) => slugPaisOrigem(m.origem) === "italia"),
    ).toBe(true);
    for (let i = 1; i < comModelo.marcas.length; i++) {
      expect(comModelo.marcas[i - 1]!.total).toBeGreaterThanOrEqual(
        comModelo.marcas[i]!.total,
      );
    }
  });
});

describe("ordenarLinhasModelosExclusivos / proximaOrdemModelosExclusivos", () => {
  const item = (
    parcial: Partial<ItemModeloExclusivo> &
      Pick<
        ItemModeloExclusivo,
        "modeloId" | "modeloNome" | "marcaNome" | "total"
      >,
  ): ItemModeloExclusivo => ({
    marcaSlug: parcial.marcaSlug ?? parcial.marcaNome.toLowerCase(),
    modeloSlug: parcial.modeloSlug ?? parcial.modeloNome.toLowerCase(),
    href: parcial.href ?? "#",
    hrefMarca: parcial.hrefMarca ?? "#",
    ...parcial,
  });

  const base = (): ItemModeloExclusivo[] => [
    item({
      modeloId: 1,
      modeloNome: "Zeta",
      marcaNome: "Ferrari",
      total: 100,
    }),
    item({
      modeloId: 2,
      modeloNome: "Alfa",
      marcaNome: "Lamborghini",
      total: 50,
    }),
    item({
      modeloId: 3,
      modeloNome: "Beta",
      marcaNome: "Ferrari",
      total: 50,
    }),
    item({
      modeloId: 4,
      modeloNome: "Gama",
      marcaNome: "Bugatti",
      total: 10,
    }),
  ];

  const ids = (lista: readonly ItemModeloExclusivo[]) =>
    lista.map((m) => m.modeloId);

  it("veículos desc (padrão) e asc", () => {
    // Empate em 50: desempate por marca A–Z (Ferrari/Beta antes de Lamborghini/Alfa)
    expect(
      ids(
        ordenarLinhasModelosExclusivos(base(), ORDEM_MODELOS_EXCLUSIVOS_PADRAO),
      ),
    ).toEqual([1, 3, 2, 4]);
    expect(
      ids(
        ordenarLinhasModelosExclusivos(base(), {
          coluna: "veiculos",
          crescente: true,
        }),
      ),
    ).toEqual([4, 3, 2, 1]);
  });

  it("modelo e marca A–Z / Z–A", () => {
    expect(
      ids(
        ordenarLinhasModelosExclusivos(base(), {
          coluna: "modelo",
          crescente: true,
        }),
      ),
    ).toEqual([2, 3, 4, 1]);
    expect(
      ids(
        ordenarLinhasModelosExclusivos(base(), {
          coluna: "modelo",
          crescente: false,
        }),
      ),
    ).toEqual([1, 4, 3, 2]);
    expect(
      ids(
        ordenarLinhasModelosExclusivos(base(), {
          coluna: "marca",
          crescente: true,
        }),
      ),
    ).toEqual([4, 1, 3, 2]);
  });

  it("não muta a lista e desempata por marca/modelo/id", () => {
    const lista = base();
    const copia = ids(lista);
    ordenarLinhasModelosExclusivos(lista, {
      coluna: "veiculos",
      crescente: false,
    });
    expect(ids(lista)).toEqual(copia);
    // Alfa (Lamborghini) e Beta (Ferrari) empatam em 50: marca A–Z → Ferrari antes
    expect(
      ids(
        ordenarLinhasModelosExclusivos(
          [
            item({
              modeloId: 10,
              modeloNome: "X",
              marcaNome: "Zeta",
              total: 5,
            }),
            item({
              modeloId: 11,
              modeloNome: "Y",
              marcaNome: "Alfa",
              total: 5,
            }),
          ],
          { coluna: "veiculos", crescente: false },
        ),
      ),
    ).toEqual([11, 10]);
  });

  it("proximaOrdem: 1º clique padrão; novo clique inverte; troca reinicia", () => {
    const a = proximaOrdemModelosExclusivos(
      ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
      "marca",
    );
    expect(a).toEqual({ coluna: "marca", crescente: true });
    expect(proximaOrdemModelosExclusivos(a, "marca")).toEqual({
      coluna: "marca",
      crescente: false,
    });
    expect(proximaOrdemModelosExclusivos(a, "veiculos")).toEqual({
      coluna: "veiculos",
      crescente: false,
    });
    expect(ehColunaOrdemModelosExclusivos("modelo")).toBe(true);
    expect(ehColunaOrdemModelosExclusivos("xyz")).toBe(false);
    expect(direcaoInicialOrdemModelosExclusivos("modelo")).toBe(true);
    expect(direcaoInicialOrdemModelosExclusivos("veiculos")).toBe(false);
  });

  it("CSV e ?com_modelo=1 respeitam a ordem ativa; carros ≠ motos", () => {
    const carros = montarExclusivos(indice, "todas");
    const motos = montarExclusivos(indice, "motos-exclusivas");
    const topCarros = topModelosExclusivos(indice, carros.marcas, Infinity);
    const topMotos = topModelosExclusivos(indice, motos.marcas, Infinity);
    const slugsCarro = new Set(carros.marcas.map((m) => m.slug));
    const slugsMoto = new Set(motos.marcas.map((m) => m.slug));
    expect(topCarros.itens.every((i) => slugsCarro.has(i.marcaSlug))).toBe(
      true,
    );
    expect(topMotos.itens.every((i) => slugsMoto.has(i.marcaSlug))).toBe(true);
    expect(topCarros.itens.some((i) => slugsMoto.has(i.marcaSlug))).toBe(false);

    const porModelo = ordenarLinhasModelosExclusivos(topCarros.itens, {
      coluna: "modelo",
      crescente: true,
    });
    const csv = csvModelosExclusivos(indice, carros.marcas, false, {
      coluna: "modelo",
      crescente: true,
    });
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n").slice(1);
    expect(linhas.map((l) => l.split(";")[2])).toEqual(
      porModelo.map((i) => i.modeloNome),
    );

    const sem = topModelosExclusivos(indice, carros.marcas, Infinity, false);
    const com = topModelosExclusivos(indice, carros.marcas, Infinity, true);
    expect(
      com.itens.every(
        (i) => !modeloGenerico({ nome: i.modeloNome, slug: i.modeloSlug }),
      ),
    ).toBe(true);
    expect(com.totalModelos).toBeLessThanOrEqual(sem.totalModelos);

    const cmp = linkCompararTopModelosExclusivos(porModelo);
    expect(cmp).toMatch(/^#\/comparar\/modelos\?/);
    expect(cmp).toContain(porModelo[0]!.marcaSlug);
  });
});

describe("filtrarMarcasExclusivos / textoContagemMarcasExclusivos", () => {
  const marca = (
    parcial: Partial<MarcaExclusiva> &
      Pick<MarcaExclusiva, "slug" | "nome" | "origem" | "total" | "categoria">,
  ): MarcaExclusiva => ({
    raridade: parcial.raridade ?? parcial.total < LIMIAR_RARIDADE,
    topModelos: parcial.topModelos ?? [],
    qtdModelos: parcial.qtdModelos ?? parcial.topModelos?.length ?? 0,
    ...parcial,
  });

  const carros: MarcaExclusiva[] = [
    marca({
      slug: "ferrari",
      nome: "Ferrari",
      origem: "Itália · superesportivos",
      total: 1000,
      categoria: "superesportivos",
      topModelos: [
        { nome: "488 GTB", slug: "488-gtb", total: 100 },
        { nome: "Roma", slug: "roma", total: 40 },
      ],
    }),
    marca({
      slug: "lamborghini",
      nome: "Lamborghini",
      origem: "Itália · superesportivos",
      total: 800,
      categoria: "superesportivos",
      topModelos: [{ nome: "Huracán", slug: "huracan", total: 80 }],
    }),
    marca({
      slug: "bugatti",
      nome: "Bugatti",
      origem: "França · hipercarros",
      total: 5,
      categoria: "superesportivos",
      topModelos: [{ nome: "Chiron", slug: "chiron", total: 5 }],
    }),
    marca({
      slug: "porsche",
      nome: "Porsche",
      origem: "Alemanha · esportivos",
      total: 5000,
      categoria: "esportivos-iconicos",
      topModelos: [{ nome: "911", slug: "911", total: 2000 }],
    }),
  ];

  const motos: MarcaExclusiva[] = [
    marca({
      slug: "ducati",
      nome: "Ducati",
      origem: "Itália · motos esportivas",
      total: 2000,
      categoria: "motos-exclusivas",
      topModelos: [{ nome: "Panigale V4", slug: "panigale-v4", total: 200 }],
    }),
    marca({
      slug: "harley-davidson",
      nome: "Harley-Davidson",
      origem: "EUA · cruisers icônicas",
      total: 1500,
      categoria: "motos-exclusivas",
      topModelos: [{ nome: "Sportster", slug: "sportster", total: 300 }],
    }),
  ];

  const nomes = (lista: readonly MarcaExclusiva[]) => lista.map((l) => l.nome);

  it("texto vazio devolve cópia rasa de todas as marcas", () => {
    const out = filtrarMarcasExclusivos(carros, "  ");
    expect(nomes(out)).toEqual(nomes(carros));
    expect(out).not.toBe(carros);
  });

  it("filtra por marca sem acento e sem maiúsculas", () => {
    expect(nomes(filtrarMarcasExclusivos(carros, "FERRARI"))).toEqual([
      "Ferrari",
    ]);
    expect(nomes(filtrarMarcasExclusivos(carros, "bugatti"))).toEqual([
      "Bugatti",
    ]);
  });

  it("filtra por origem (país) com NFD", () => {
    expect(nomes(filtrarMarcasExclusivos(carros, "Italia"))).toEqual([
      "Ferrari",
      "Lamborghini",
    ]);
    expect(nomes(filtrarMarcasExclusivos(carros, "ALEMANHA"))).toEqual([
      "Porsche",
    ]);
    expect(nomes(filtrarMarcasExclusivos(carros, "França"))).toEqual([
      "Bugatti",
    ]);
  });

  it("filtra por top modelo", () => {
    expect(nomes(filtrarMarcasExclusivos(carros, "HURACAN"))).toEqual([
      "Lamborghini",
    ]);
    expect(nomes(filtrarMarcasExclusivos(carros, "chiron"))).toEqual([
      "Bugatti",
    ]);
    expect(nomes(filtrarMarcasExclusivos(carros, "488"))).toEqual(["Ferrari"]);
  });

  it("resultado vazio quando nada casa", () => {
    expect(filtrarMarcasExclusivos(carros, "xyzzy")).toEqual([]);
    expect(textoContagemMarcasExclusivos(0, carros.length, true)).toBe(
      "Nenhuma marca corresponde a este filtro",
    );
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemMarcasExclusivos(4, 4, false)).toBe("4 no total");
    expect(textoContagemMarcasExclusivos(2, 4, true)).toBe(
      "Mostrando 2 de 4 marcas",
    );
    expect(textoContagemMarcasExclusivos(1, 1, true)).toBe(
      "Mostrando 1 de 1 marca",
    );
  });

  it("sincroniza filtro + ordenação + CSV na ordem ativa", () => {
    const filtrados = filtrarMarcasExclusivos(carros, "Italia");
    const ordenados = ordenarLinhasMarcasExclusivos(
      filtrados,
      {
        coluna: "veiculos",
        crescente: false,
      },
      1800,
    );
    expect(nomes(ordenados)).toEqual(["Ferrari", "Lamborghini"]);
    const montado = {
      categoria: "todas" as const,
      grupos: [],
      marcas: ordenados,
      resumo: {
        totalVeiculos: 1800,
        totalMarcas: 2,
        raridades: [],
        lider: ordenados[0]!,
      },
      comparativos: [],
    };
    const csv = csvExclusivos(montado, "2026-01");
    const rows = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(rows[0]).toBe(
      "marca;categoria;origem;veiculos;modelos_registrados;top_modelos;raridade;mes_referencia",
    );
    expect(rows[1]).toContain("Ferrari");
    expect(rows[1]).toContain("1000");
    expect(rows[2]).toContain("Lamborghini");
    expect(rows[2]).toContain("800");
    expect(rows).toHaveLength(3);

    const porNome = ordenarLinhasMarcasExclusivos(
      filtrados,
      {
        coluna: "marca",
        crescente: true,
      },
      1800,
    );
    expect(nomes(porNome)).toEqual(["Ferrari", "Lamborghini"]);
  });

  it("não muta a lista original", () => {
    const orig = nomes(carros);
    filtrarMarcasExclusivos(carros, "Ferrari");
    expect(nomes(carros)).toEqual(orig);
  });

  it("não mistura Carros exclusivos com Motos exclusivas", () => {
    expect(filtrarMarcasExclusivos(carros, "Ducati")).toEqual([]);
    expect(filtrarMarcasExclusivos(motos, "Ferrari")).toEqual([]);
    expect(nomes(filtrarMarcasExclusivos(motos, "panigale"))).toEqual([
      "Ducati",
    ]);
    expect(nomes(filtrarMarcasExclusivos(carros, "huracan"))).toEqual([
      "Lamborghini",
    ]);
    expect(nomes(carros)).not.toContain("Ducati");
    expect(nomes(motos)).not.toContain("Lamborghini");

    const carrosIdx = montarExclusivos(indice, "todas");
    const motosIdx = montarExclusivos(indice, "motos-exclusivas");
    expect(
      filtrarMarcasExclusivos(carrosIdx.marcas, "ducati").map((m) => m.slug),
    ).toEqual([]);
    expect(
      filtrarMarcasExclusivos(motosIdx.marcas, "ferrari").map((m) => m.slug),
    ).toEqual([]);
    expect(
      filtrarMarcasExclusivos(motosIdx.marcas, "ducati").map((m) => m.slug),
    ).toEqual(["ducati"]);
  });

  it("limpeza do filtro devolve o catálogo completo do modo ativo", () => {
    const filtrados = filtrarMarcasExclusivos(carros, "Ferrari");
    expect(filtrados).toHaveLength(1);
    const limpo = filtrarMarcasExclusivos(carros, "");
    expect(nomes(limpo)).toEqual(nomes(carros));
    expect(
      textoContagemMarcasExclusivos(limpo.length, carros.length, false),
    ).toBe("4 no total");
  });
});

describe("filtrarModelosExclusivos / textoContagemModelosExclusivos", () => {
  const item = (
    parcial: Partial<ItemModeloExclusivo> &
      Pick<
        ItemModeloExclusivo,
        "modeloId" | "modeloNome" | "marcaNome" | "total"
      >,
  ): ItemModeloExclusivo => ({
    marcaSlug: parcial.marcaSlug ?? parcial.marcaNome.toLowerCase(),
    modeloSlug: parcial.modeloSlug ?? parcial.modeloNome.toLowerCase(),
    href: parcial.href ?? "#",
    hrefMarca: parcial.hrefMarca ?? "#",
    ...parcial,
  });

  const carros: ItemModeloExclusivo[] = [
    item({
      modeloId: 1,
      modeloNome: "488 GTB",
      marcaNome: "Ferrari",
      total: 100,
    }),
    item({
      modeloId: 2,
      modeloNome: "Huracán",
      marcaNome: "Lamborghini",
      total: 80,
    }),
    item({
      modeloId: 3,
      modeloNome: "Roma",
      marcaNome: "Ferrari",
      total: 40,
    }),
    item({
      modeloId: 4,
      modeloNome: "Chiron",
      marcaNome: "Bugatti",
      total: 5,
    }),
  ];

  const motos: ItemModeloExclusivo[] = [
    item({
      modeloId: 10,
      modeloNome: "Panigale V4",
      marcaNome: "Ducati",
      total: 200,
    }),
    item({
      modeloId: 11,
      modeloNome: "S 1000 RR",
      marcaNome: "BMW",
      total: 150,
    }),
  ];

  const nomes = (lista: readonly ItemModeloExclusivo[]) =>
    lista.map((l) => l.modeloNome);

  it("texto vazio devolve cópia rasa de todos os modelos", () => {
    const out = filtrarModelosExclusivos(carros, "  ");
    expect(nomes(out)).toEqual(nomes(carros));
    expect(out).not.toBe(carros);
  });

  it("filtra por modelo sem acento e sem maiúsculas", () => {
    expect(nomes(filtrarModelosExclusivos(carros, "HURACAN"))).toEqual([
      "Huracán",
    ]);
    expect(nomes(filtrarModelosExclusivos(carros, "488"))).toEqual(["488 GTB"]);
  });

  it("filtra por marca", () => {
    expect(nomes(filtrarModelosExclusivos(carros, "ferrari"))).toEqual([
      "488 GTB",
      "Roma",
    ]);
    expect(nomes(filtrarModelosExclusivos(carros, "BUGATTI"))).toEqual([
      "Chiron",
    ]);
  });

  it("aceita combinação modelo + marca", () => {
    expect(nomes(filtrarModelosExclusivos(carros, "Roma Ferrari"))).toEqual([
      "Roma",
    ]);
    expect(filtrarModelosExclusivos(carros, "Roma Lamborghini")).toEqual([]);
  });

  it("resultado vazio quando nada casa", () => {
    expect(filtrarModelosExclusivos(carros, "xyzzy")).toEqual([]);
    expect(textoContagemModelosExclusivos(0, carros.length, true)).toBe(
      "Nenhum modelo corresponde a este filtro",
    );
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemModelosExclusivos(4, 4, false)).toBe("4 no total");
    expect(textoContagemModelosExclusivos(2, 4, true)).toBe(
      "Mostrando 2 de 4 modelos",
    );
    expect(textoContagemModelosExclusivos(1, 1, true)).toBe(
      "Mostrando 1 de 1 modelo",
    );
  });

  it("sincroniza filtro + ordenação + CSV na ordem ativa", () => {
    const filtrados = filtrarModelosExclusivos(carros, "Ferrari");
    const ordenados = ordenarLinhasModelosExclusivos(filtrados, {
      coluna: "veiculos",
      crescente: false,
    });
    expect(nomes(ordenados)).toEqual(["488 GTB", "Roma"]);
    const csv = csvLinhasModelosExclusivos(ordenados, [], "2026-01");
    const rows = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n");
    expect(rows[0]).toBe(
      "posicao;marca;modelo;categoria;origem;veiculos;mes_referencia",
    );
    expect(rows[1]).toBe("1;Ferrari;488 GTB;;;100;2026-01");
    expect(rows[2]).toBe("2;Ferrari;Roma;;;40;2026-01");
    expect(rows).toHaveLength(3);

    const porModelo = ordenarLinhasModelosExclusivos(filtrados, {
      coluna: "modelo",
      crescente: true,
    });
    expect(nomes(porModelo)).toEqual(["488 GTB", "Roma"]);
  });

  it("csvModelosExclusivos aplica o filtro opcional", () => {
    const carrosM = montarExclusivos(indice, "todas");
    const todos = csvModelosExclusivos(indice, carrosM.marcas);
    const filtrado = csvModelosExclusivos(
      indice,
      carrosM.marcas,
      false,
      ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
      "zzzz-inexistente",
    );
    expect(
      todos.slice(BOM_UTF8.length).trimEnd().split("\r\n").length,
    ).toBeGreaterThan(1);
    expect(filtrado.slice(BOM_UTF8.length).trimEnd().split("\r\n")).toEqual([
      "posicao;marca;modelo;categoria;origem;veiculos;mes_referencia",
    ]);
  });

  it("não muta a lista original", () => {
    const orig = nomes(carros);
    filtrarModelosExclusivos(carros, "Ferrari");
    expect(nomes(carros)).toEqual(orig);
  });

  it("não mistura Carros exclusivos com Motos exclusivas", () => {
    expect(filtrarModelosExclusivos(carros, "Ducati")).toEqual([]);
    expect(filtrarModelosExclusivos(motos, "Ferrari")).toEqual([]);
    expect(nomes(filtrarModelosExclusivos(motos, "panigale"))).toEqual([
      "Panigale V4",
    ]);
    expect(nomes(filtrarModelosExclusivos(carros, "huracan"))).toEqual([
      "Huracán",
    ]);
    expect(nomes(carros)).not.toContain("Panigale V4");
    expect(nomes(motos)).not.toContain("Huracán");
  });
});

describe("ordenarLinhasEstadosExclusivos / proximaOrdemEstadosExclusivos", () => {
  const estado = (
    parcial: Partial<EstadoExclusivosGeo> & Pick<EstadoExclusivosGeo, "uf">,
  ): EstadoExclusivosGeo => ({
    nome: parcial.nome ?? parcial.uf,
    populacao: 100_000,
    total: 40,
    por100Mil: 40,
    pct: 0.4,
    ...parcial,
  });

  const base = (): EstadoExclusivosGeo[] => [
    estado({
      uf: "SP",
      nome: "São Paulo",
      total: 100,
      por100Mil: 50,
      pct: 0.5,
      populacao: 200_000,
    }),
    estado({
      uf: "RJ",
      nome: "Rio de Janeiro",
      total: 50,
      por100Mil: 80,
      pct: 0.25,
      populacao: 62_500,
    }),
    estado({
      uf: "MG",
      nome: "Minas Gerais",
      total: 50,
      por100Mil: 20,
      pct: 0.25,
      populacao: 250_000,
    }),
  ];

  const ufs = (lista: readonly EstadoExclusivosGeo[]) => lista.map((e) => e.uf);

  it("total desc (padrão) e asc; todas as colunas", () => {
    expect(
      ufs(
        ordenarLinhasEstadosExclusivos(base(), ORDEM_ESTADOS_EXCLUSIVOS_PADRAO),
      ),
    ).toEqual(["SP", "MG", "RJ"]);
    expect(
      ufs(
        ordenarLinhasEstadosExclusivos(base(), {
          coluna: "total",
          crescente: true,
        }),
      ),
    ).toEqual(["MG", "RJ", "SP"]);
    expect(
      ufs(
        ordenarLinhasEstadosExclusivos(base(), {
          coluna: "por100mil",
          crescente: false,
        }),
      ),
    ).toEqual(["RJ", "SP", "MG"]);
    expect(
      ufs(
        ordenarLinhasEstadosExclusivos(base(), {
          coluna: "pct",
          crescente: false,
        }),
      ),
    ).toEqual(["SP", "MG", "RJ"]);
    expect(
      ufs(
        ordenarLinhasEstadosExclusivos(base(), {
          coluna: "populacao",
          crescente: false,
        }),
      ),
    ).toEqual(["MG", "SP", "RJ"]);
    expect(
      ufs(
        ordenarLinhasEstadosExclusivos(base(), {
          coluna: "nome",
          crescente: true,
        }),
      ),
    ).toEqual(["MG", "RJ", "SP"]);
  });

  it("não muta a lista e desempata por nome/UF", () => {
    const lista = base();
    const copia = ufs(lista);
    ordenarLinhasEstadosExclusivos(lista, {
      coluna: "total",
      crescente: false,
    });
    expect(ufs(lista)).toEqual(copia);
    // MG e RJ empatam em 50: nome A–Z → Minas antes de Rio
    expect(
      ufs(
        ordenarLinhasEstadosExclusivos(base(), {
          coluna: "total",
          crescente: false,
        }),
      ),
    ).toEqual(["SP", "MG", "RJ"]);
  });

  it("proximaOrdem e CSV na ordem ativa", () => {
    const a = proximaOrdemEstadosExclusivos(
      ORDEM_ESTADOS_EXCLUSIVOS_PADRAO,
      "nome",
    );
    expect(a).toEqual({ coluna: "nome", crescente: true });
    expect(proximaOrdemEstadosExclusivos(a, "nome")).toEqual({
      coluna: "nome",
      crescente: false,
    });
    expect(proximaOrdemEstadosExclusivos(a, "por100mil")).toEqual({
      coluna: "por100mil",
      crescente: false,
    });
    expect(ehColunaOrdemEstadosExclusivos("populacao")).toBe(true);
    expect(ehColunaOrdemEstadosExclusivos("xyz")).toBe(false);
    expect(direcaoInicialOrdemEstadosExclusivos("nome")).toBe(true);

    const ordenados = ordenarLinhasEstadosExclusivos(base(), {
      coluna: "nome",
      crescente: true,
    });
    const csv = csvEstadosExclusivos(ordenados);
    const linhas = csv.slice(BOM_UTF8.length).trimEnd().split("\r\n").slice(1);
    expect(linhas.map((l) => l.split(";")[1])).toEqual(["MG", "RJ", "SP"]);
  });
});

describe("atalhoCompararTopCidadesExclusivos (Cidades líderes)", () => {
  const cidade = (
    parcial: Partial<CidadeExclusivosGeo> & Pick<CidadeExclusivosGeo, "codigo">,
  ): CidadeExclusivosGeo => ({
    nome: parcial.nome ?? "Cidade",
    uf: parcial.uf ?? "SP",
    populacao: parcial.populacao ?? 100_000,
    total: parcial.total ?? 10,
    por100Mil: parcial.por100Mil ?? 10,
    pct: parcial.pct ?? 0.1,
    ...parcial,
  });

  /** Recorte típico da aba Carros exclusivos (nunca misturar com motos). */
  const carros: CidadeExclusivosGeo[] = [
    cidade({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      total: 100,
      por100Mil: 10,
      pct: 0.4,
    }),
    cidade({
      codigo: "4106902",
      nome: "Curitiba",
      uf: "PR",
      total: 90,
      por100Mil: 9,
      pct: 0.36,
    }),
    cidade({
      codigo: "4209102",
      nome: "Joinville",
      uf: "SC",
      total: 70,
      por100Mil: 8,
      pct: 0.28,
    }),
    cidade({
      codigo: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      total: 50,
      por100Mil: 12,
      pct: 0.2,
    }),
    cidade({
      codigo: "4314902",
      nome: "Porto Alegre",
      uf: "RS",
      total: 60,
      por100Mil: 7,
      pct: 0.24,
    }),
  ];

  /** Recorte típico da aba Motos exclusivas — códigos distintos dos carros. */
  const motos: CidadeExclusivosGeo[] = [
    cidade({
      codigo: "2304400",
      nome: "Fortaleza",
      uf: "CE",
      total: 200,
      por100Mil: 20,
      pct: 0.5,
    }),
    cidade({
      codigo: "2611606",
      nome: "Recife",
      uf: "PE",
      total: 150,
      por100Mil: 15,
      pct: 0.375,
    }),
    cidade({
      codigo: "2927408",
      nome: "Salvador",
      uf: "BA",
      total: 80,
      por100Mil: 8,
      pct: 0.2,
    }),
  ];

  it("null / oculto com menos de 2 cidades", () => {
    expect(atalhoCompararTopCidadesExclusivos([])).toBeNull();
    expect(
      atalhoCompararTopCidadesExclusivos([cidade({ codigo: "3550308" })]),
    ).toBeNull();
  });

  it("exatamente 2 cidades: Comparar top 2 cidades", () => {
    expect(
      atalhoCompararTopCidadesExclusivos([
        cidade({ codigo: "3550308" }),
        cidade({ codigo: "3304557" }),
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3304557",
      rotulo: "Comparar top 2 cidades",
    });
  });

  it("3+ cidades: Comparar top 3 cidades e só os 3 primeiros", () => {
    const ordenadas = ordenarLinhasCidadesExclusivos(carros, {
      coluna: "qtd",
      crescente: false,
    });
    expect(atalhoCompararTopCidadesExclusivos(ordenadas)).toEqual({
      href: "#/comparar?cidades=3550308,4106902,4209102",
      rotulo: "Comparar top 3 cidades",
    });
  });

  it("atualiza dinamicamente com filtro e ordenação (aria-sort)", () => {
    const filtradas = filtrarCidadesExclusivos(carros, "SC");
    const porQtd = ordenarLinhasCidadesExclusivos(filtradas, {
      coluna: "qtd",
      crescente: false,
    });
    expect(atalhoCompararTopCidadesExclusivos(porQtd)).toEqual({
      href: "#/comparar?cidades=4209102,4205407",
      rotulo: "Comparar top 2 cidades",
    });

    const porNome = ordenarLinhasCidadesExclusivos(filtradas, {
      coluna: "nome",
      crescente: true,
    });
    expect(atalhoCompararTopCidadesExclusivos(porNome)).toEqual({
      href: "#/comparar?cidades=4205407,4209102",
      rotulo: "Comparar top 2 cidades",
    });

    expect(
      atalhoCompararTopCidadesExclusivos(
        filtrarCidadesExclusivos(carros, "xyzzy"),
      ),
    ).toBeNull();
  });

  it("nunca mistura Carros exclusivos com Motos exclusivas", () => {
    const topCarros = ordenarLinhasCidadesExclusivos(carros, {
      coluna: "qtd",
      crescente: false,
    });
    const topMotos = ordenarLinhasCidadesExclusivos(motos, {
      coluna: "qtd",
      crescente: false,
    });
    const cmpCarros = atalhoCompararTopCidadesExclusivos(topCarros);
    const cmpMotos = atalhoCompararTopCidadesExclusivos(topMotos);
    expect(cmpCarros).toEqual({
      href: "#/comparar?cidades=3550308,4106902,4209102",
      rotulo: "Comparar top 3 cidades",
    });
    expect(cmpMotos).toEqual({
      href: "#/comparar?cidades=2304400,2611606,2927408",
      rotulo: "Comparar top 3 cidades",
    });
    expect(cmpCarros!.href).not.toContain("2304400");
    expect(cmpMotos!.href).not.toContain("3550308");

    // Filtro em uma aba não altera a outra.
    const soScCarros = filtrarCidadesExclusivos(carros, "SC");
    expect(atalhoCompararTopCidadesExclusivos(soScCarros)?.href).toBe(
      "#/comparar?cidades=4209102,4205407",
    );
    expect(filtrarCidadesExclusivos(motos, "SC").map((c) => c.codigo)).toEqual(
      [],
    );
    expect(atalhoCompararTopCidadesExclusivos(motos)?.href).toContain(
      "2304400",
    );
  });
});

describe("filtros avançados de exclusivos (região/UF/cidade/raridade/detalhe)", () => {
  it("lê e serializa regiao, uf, cidade, raridade e detalhe", () => {
    expect(
      lerEstadoExclusivos(
        "#/exclusivos?regiao=sul&uf=sc&raridade=unico&detalhe=ferrari/roma",
      ),
    ).toMatchObject({
      regiao: "sul",
      uf: "SC",
      faixaRaridade: "unico",
      detalhe: "ferrari/roma",
    });
    expect(lerEstadoExclusivos("#/exclusivos?cidade=4106902")).toMatchObject({
      cidade: "4106902",
    });
    expect(lerEstadoExclusivos("#/exclusivos?cidade=Curitiba")).toMatchObject({
      cidade: "Curitiba",
    });
    expect(lerEstadoExclusivos("#/exclusivos?raridade=unica")).toMatchObject({
      faixaRaridade: "unico",
    });
    expect(
      lerEstadoExclusivos("#/exclusivos?raridade=ultrarrara"),
    ).toMatchObject({ faixaRaridade: "ate5" });
    expect(lerEstadoExclusivos("#/exclusivos?raridade=rara")).toMatchObject({
      faixaRaridade: "ate20",
    });
    const hDet = hashExclusivosEstado({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      regiao: "sul",
      uf: "SC",
      cidade: "4106902",
      faixaRaridade: "ate5",
      detalhe: "pagani/huayra",
    });
    expect(hDet).toContain("regiao=sul");
    expect(hDet).toContain("uf=sc");
    expect(hDet).toContain("cidade=4106902");
    expect(hDet).toContain("raridade=ate5");
    expect(hDet).toMatch(/detalhe=pagani(%2F|\/)huayra/);
    expect(lerEstadoExclusivos(hDet).detalhe).toBe("pagani/huayra");
    expect(lerEstadoExclusivos(hDet).cidade).toBe("4106902");
    expect(lerEstadoExclusivos("#/exclusivos?regiao=marte&uf=xx")).toEqual(
      ESTADO_EXCLUSIVOS_PADRAO,
    );
    expect(lerEstadoExclusivos("#/exclusivos?raridade=xyz")).toEqual(
      ESTADO_EXCLUSIVOS_PADRAO,
    );
  });

  it("hashExclusivosCidade / hashExclusivosUf geram deep-links de carros", () => {
    expect(hashExclusivosCidade("4106902")).toBe("#/exclusivos?cidade=4106902");
    expect(hashExclusivosUf("PR")).toBe("#/exclusivos?uf=pr");
    expect(hashExclusivosUf("xx")).toBe("#/exclusivos");
    expect(
      ehCategoriaMoto(
        lerEstadoExclusivos(hashExclusivosCidade("4106902")).categoria,
      ),
    ).toBe(false);
  });

  it("título e descrição SEO respeitam filtros e separam carros/motos", () => {
    expect(
      tituloSeoExclusivos(
        { ...ESTADO_EXCLUSIVOS_PADRAO, cidade: "4106902" },
        { nomeCidade: "Curitiba", ufCidade: "PR" },
      ),
    ).toBe("Carros exclusivos em Curitiba (PR)");
    expect(
      tituloSeoExclusivos({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "motos-exclusivas",
        uf: "SP",
      }),
    ).toBe("Motos exclusivas em SP");
    const desc = descricaoSeoExclusivos(
      { ...ESTADO_EXCLUSIVOS_PADRAO, cidade: "4106902" },
      { nomeCidade: "Curitiba", ufCidade: "PR" },
    );
    expect(desc).toMatch(/carros exclusivos em Curitiba \(PR\)/i);
    expect(desc).toMatch(/não misturar|abas separadas/i);
  });

  it("filtra por faixa de raridade sem misturar carros e motos", () => {
    const carros = montarExclusivos(indice, "todas");
    const unicos = filtrarOrdenarExclusivos(carros, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      faixaRaridade: "unico",
    });
    expect(unicos.marcas.every((m) => m.total === 1)).toBe(true);
    expect(unicos.marcas.every((m) => m.categoria !== "motos-exclusivas")).toBe(
      true,
    );

    const de2a5 = filtrarOrdenarExclusivos(carros, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      faixaRaridade: "de2a5",
    });
    expect(de2a5.marcas.every((m) => m.total >= 2 && m.total <= 5)).toBe(true);
    expect(de2a5.marcas.every((m) => m.categoria !== "motos-exclusivas")).toBe(
      true,
    );

    const de6a10 = filtrarOrdenarExclusivos(carros, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      faixaRaridade: "de6a10",
    });
    expect(de6a10.marcas.every((m) => m.total >= 6 && m.total <= 10)).toBe(
      true,
    );
    expect(de6a10.marcas.every((m) => m.categoria !== "motos-exclusivas")).toBe(
      true,
    );

    const motos = montarExclusivos(indice, "motos-exclusivas");
    const motosAte20 = filtrarOrdenarExclusivos(motos, {
      ordem: ESTADO_EXCLUSIVOS_PADRAO.ordem,
      raras: false,
      busca: "",
      pais: "",
      faixaRaridade: "ate20",
    });
    expect(
      motosAte20.marcas.every((m) => m.categoria === "motos-exclusivas"),
    ).toBe(true);
    expect(motosAte20.marcas.every((m) => m.total <= 20)).toBe(true);

    // Busca na aba motos não traz carros; faixa na aba carros não traz motos.
    const buscaMoto = filtrarOrdenarExclusivos(motos, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: "ferrari",
    });
    expect(buscaMoto.marcas).toEqual([]);
    expect(unicos.marcas.some((m) => m.slug === "ducati")).toBe(false);
  });

  it("lê/serializa chips de2a5 e de6a10 (+ aliases 2a5/6a10)", () => {
    expect(lerEstadoExclusivos("#/exclusivos?raridade=de2a5")).toMatchObject({
      faixaRaridade: "de2a5",
    });
    expect(lerEstadoExclusivos("#/exclusivos?raridade=2a5")).toMatchObject({
      faixaRaridade: "de2a5",
    });
    expect(lerEstadoExclusivos("#/exclusivos?raridade=de6a10")).toMatchObject({
      faixaRaridade: "de6a10",
    });
    expect(lerEstadoExclusivos("#/exclusivos?raridade=6a10")).toMatchObject({
      faixaRaridade: "de6a10",
    });
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        faixaRaridade: "de2a5",
      }),
    ).toBe("#/exclusivos?raridade=de2a5");
    expect(
      hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria: "motos-exclusivas",
        faixaRaridade: "de6a10",
      }),
    ).toBe("#/exclusivos?cat=motos-exclusivas&raridade=de6a10");
  });

  it("chipsRaridadeExclusivos preservam a aba e marcam o ativo", () => {
    const carros = chipsRaridadeExclusivos({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      faixaRaridade: "unico",
    });
    expect(carros.map((c) => c.id)).toEqual([
      "todos",
      "unico",
      "de2a5",
      "de6a10",
    ]);
    expect(carros.find((c) => c.id === "unico")?.ativo).toBe(true);
    expect(carros.find((c) => c.id === "todos")?.ativo).toBe(false);
    expect(carros.every((c) => !c.href.includes("motos"))).toBe(true);

    const motos = chipsRaridadeExclusivos({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      categoria: "motos-exclusivas",
      faixaRaridade: "de2a5",
      busca: "ducati",
    });
    expect(motos.find((c) => c.id === "de2a5")?.ativo).toBe(true);
    expect(motos.find((c) => c.id === "todos")?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas&q=ducati",
    );
    expect(motos.find((c) => c.id === "unico")?.href).toContain(
      "cat=motos-exclusivas",
    );
    expect(motos.find((c) => c.id === "unico")?.href).toContain("q=ducati");
  });

  it("filtrandoListagemExclusivos cobre busca e raridade; estado vazio", () => {
    expect(filtrandoListagemExclusivos(ESTADO_EXCLUSIVOS_PADRAO)).toBe(false);
    expect(
      filtrandoListagemExclusivos({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        busca: "ferrari",
      }),
    ).toBe(true);
    expect(
      filtrandoListagemExclusivos({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        faixaRaridade: "unico",
      }),
    ).toBe(true);

    const carros = montarExclusivos(indice, "todas");
    const vazio = filtrarOrdenarExclusivos(carros, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: "xyzzy-inexistente",
      faixaRaridade: "unico",
    });
    expect(vazio.marcas).toEqual([]);
    expect(
      textoContagemMarcasExclusivos(0, carros.marcas.length, true),
    ).toMatch(/Nenhuma marca corresponde/);
    expect(vazio.marcas.every((m) => m.categoria !== "motos-exclusivas")).toBe(
      true,
    );
  });

  it("ordena por cidades quando qtdCidades está preenchida", () => {
    const base = montarExclusivos(indice, "todas");
    const comCidades = {
      ...base,
      marcas: base.marcas.map((m, i) => ({ ...m, qtdCidades: i + 1 })),
      grupos: base.grupos.map((g) => ({
        ...g,
        marcas: g.marcas.map((m, i) => ({ ...m, qtdCidades: i + 1 })),
      })),
    };
    const ord = filtrarOrdenarExclusivos(comCidades, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      ordem: { coluna: "cidades", crescente: false },
    });
    const qs = ord.marcas.map((m) => m.qtdCidades ?? 0);
    expect(qs).toEqual([...qs].sort((a, b) => b - a));
  });
});
