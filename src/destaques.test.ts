import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { BOM_UTF8 } from "./csv";
import {
  COLUNAS_DESTAQUES,
  csvDestaques,
  nomeArquivoCsvDestaques,
} from "./destaques-csv";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  BUSCA_CARTAO_DESTAQUE,
  CARTOES_DESTAQUES,
  FILTRO_DESTAQUES_PADRAO,
  HASH_DESTAQUES,
  MES_COMPARAR_CRESCIMENTO,
  MINIMO_AUTOMATICO,
  POP_MINIMA_DESTAQUES,
  ROTULOS_TEMA_DESTAQUES,
  TEMAS_DESTAQUES,
  TEMA_DESTAQUES_PADRAO,
  atalhosRegiaoDestaques,
  atalhosTemaDestaques,
  cartaoCorrespondeABusca,
  cartaoPertenceAoTema,
  categoriaPredominante,
  contagemCartoesPorTema,
  ehRotaDestaques,
  ehTemaDestaques,
  filtrarCartoesPorBusca,
  filtrarCartoesPorTema,
  hashDestaques,
  hashRankingMarcasEspalhadosDestaques,
  hashRankingMarcasIdadeDestaques,
  hashRankingMarcasImportadosDestaques,
  hashRankingModelosDestaques,
  hashRankingModelosEspalhadosDestaques,
  hashRankingModelosIdadeDestaques,
  hashRankingModelosImportadosDestaques,
  htmlNomeMunicipioDestaques,
  lerBuscaDestaques,
  lerFiltroDestaques,
  lerTemaDestaques,
  sincronizarUrlDestaques,
  liderGeralMenorQuePiso,
  ehCategoriaDiesel,
  ehCategoriaEtanol,
  ehCategoriaFlex,
  ehCategoriaGasolina,
  ehCategoriaGnv,
  linkCompararTopMM,
  linkMapaAutomoveisPct,
  linkMapaCaminhoesPct,
  linkMapaCaminhonetesPct,
  linkMapaCombustivel,
  linkMapaCrescimento,
  linkMapaDimensao,
  linkMapaMotosPct,
  linkMapaOnibusPct,
  montarDestaques,
  pctSlugsCombustivelPorCodigo,
  resumirRecorteDestaques,
  rotuloRecorteDestaques,
  secaoTemCartoesNoTema,
  secaoTemCartoesVisiveis,
  SLUG_ALTA_POTENCIA_MAPA,
  SLUG_ALIENACAO_FIDUCIARIA,
  SLUG_BRANCA,
  SLUG_CARGA,
  SLUG_COLECAO,
  SLUG_MISTO,
  SLUG_TRACAO,
  SLUG_ESPECIAL,
  SLUG_CORRIDA,
  SLUG_PASSAGEIRO,
  SLUG_DIESEL,
  SLUG_EIXOS_PESADOS_MAPA,
  SLUG_2_EIXOS,
  SLUG_1_EIXO,
  SLUG_3_EIXOS,
  SLUG_4_EIXOS,
  SLUG_5_OU_MAIS_EIXOS,
  SLUG_ETANOL,
  SLUG_FLEX,
  SLUG_GASOLINA,
  SLUG_GASOLINA_ELETRICO,
  SLUGS_GASOLINA_ELETRICO,
  SLUG_GASOLINA_ALCOOL_ELETRICO,
  SLUGS_GASOLINA_ALCOOL_ELETRICO,
  SLUG_FLEX_GNV,
  SLUGS_FLEX_GNV,
  SLUG_GASOLINA_GNV,
  SLUGS_GASOLINA_GNV,
  SLUG_HIBRIDO,
  SLUGS_HIBRIDO,
  SLUG_DIESEL_ELETRICO,
  SLUGS_DIESEL_ELETRICO,
  SLUG_ALCOOL_GNV,
  SLUGS_ALCOOL_GNV,
  SLUG_ELETRICO_FONTE_EXTERNA,
  SLUGS_ELETRICO_FONTE_EXTERNA,
  SLUG_ELETRICO_FONTE_INTERNA,
  SLUGS_ELETRICO_FONTE_INTERNA,
  SLUG_GASOLINA_GAS_NATURAL,
  SLUGS_GASOLINA_GAS_NATURAL,
  SLUG_GAS_METANO,
  SLUGS_GAS_METANO,
  SLUG_ALCOOL_GAS_NATURAL,
  SLUGS_ALCOOL_GAS_NATURAL,
  SLUG_DIESEL_GNV,
  SLUGS_DIESEL_GNV,
  SLUG_GASOGENIO,
  SLUGS_GASOGENIO,
  SLUG_GNL,
  SLUGS_GNL,
  SLUG_DIESEL_GAS_NATURAL,
  SLUGS_DIESEL_GAS_NATURAL,
  SLUG_CELULA_COMBUSTIVEL,
  SLUGS_CELULA_COMBUSTIVEL,
  SLUG_ETANOL_ELETRICO,
  SLUGS_ETANOL_ELETRICO,
  SLUG_HIBRIDO_GNV,
  SLUGS_HIBRIDO_GNV,
  SLUG_HIBRIDO_PLUG_IN,
  SLUGS_HIBRIDO_PLUG_IN,
  SLUG_PRETA,
  SLUG_PRATA,
  SLUG_VERMELHA,
  SLUG_CINZA,
  SLUG_AZUL,
  SLUG_VERDE,
  SLUG_AMARELA,
  SLUG_MARROM,
  SLUG_LARANJA,
  SLUG_BEGE,
  SLUG_DOURADA,
  SLUG_ROXA,
  SLUG_ROSA,
  SLUG_GRENA,
  SLUG_FANTASIA,
  SLUG_ARRENDAMENTO,
  SLUG_RESTRICAO_ADMINISTRATIVA,
  SLUG_RESERVA_DE_DOMINIO,
  SLUG_PENHOR,
  SLUG_BAIXA_ALIENACAO_JUDICIAL,
  SLUG_BENEFICIO_TRIBUTARIO,
  SLUG_RESTRICAO_JUDICIAL,
  SLUG_RESTRICAO_ROUBO_FURTO,
  SLUG_SEM_RESTRICAO,
  SLUGS_ALTA_POTENCIA,
  SLUG_POTENCIA_ACIMA_500,
  SLUG_POTENCIA_301_500,
  SLUG_POTENCIA_201_300,
  SLUG_POTENCIA_151_200,
  SLUG_POTENCIA_126_150,
  SLUG_POTENCIA_101_125,
  SLUG_POTENCIA_76_100,
  SLUG_POTENCIA_51_75,
  SLUG_POTENCIA_21_50,
  SLUG_POTENCIA_ATE_20,
  SLUGS_DIESEL,
  SLUGS_EIXOS_PESADOS,
  SLUGS_ETANOL,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
  SLUGS_GNV,
  temRecorteDestaques,
  slugBuscaDestaques,
  textoBuscaCartaoDestaque,
  textoContagemDestaques,
  tituloDestaques,
  topColecaoPor100Mil,
  topDoRanking,
  topMarcas,
  topMarcasExclusivas,
  topMarcasFrotaMaisAntiga,
  topMarcasFrotaMaisNova,
  topMarcasMaisEspalhadas,
  topMarcasMaisImportadas,
  topModelos,
  topModelosFrotaMaisAntiga,
  topModelosFrotaMaisNova,
  topModelosMaisEspalhados,
  topModelosMaisImportados,
  topPorPctCombustivel,
  topPorPctRestricaoSobreFrota,
} from "./destaques";
import type { CategoriaDim, NacionalDim } from "./dim";
import type { MapaDim } from "./dim-mapa";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";
import type { TipoHistorico } from "./historico";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";
import type { DetalhesMM } from "./ranking-mm";
import { hashRankingMunicipios } from "./ranking-municipios";
import { REGIOES, agregarLugar } from "./regiao-estado";
import { lerRota } from "./rotas";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const municipios = ler<Municipios>("municipios.json");
const frota = ler<Frota>("frota/2026-10.json");
const historico = ler<TipoHistorico>("historico/tipo/total.json");
const combustivelMapa = ler<MapaDim>("dim/mapa/combustivel.json");
const potenciaMapa = ler<MapaDim>("dim/mapa/potencia.json");
const especieMapa = ler<MapaDim>("dim/mapa/especie.json");
const restricaoMapa = ler<MapaDim>("dim/mapa/restricao.json");
const corMapa = ler<MapaDim>("dim/mapa/cor.json");
const eixosMapa = ler<MapaDim>("dim/mapa/eixos.json");
const nacionalDim = ler<NacionalDim>("dim/nacional.json");
const dimMeta = ler<{
  dimensoes: {
    cor: { categorias: CategoriaDim[] };
    combustivel: { categorias: CategoriaDim[] };
    potencia: { categorias: CategoriaDim[] };
    especie: { categorias: CategoriaDim[] };
    restricao: { categorias: CategoriaDim[] };
    eixos: { categorias: CategoriaDim[] };
  };
}>("dim/meta.json");
const indice: IndiceMM = decodificarIndice(
  ler<Parameters<typeof decodificarIndice>[0]>("mm/indice.json"),
);

const dados = { meta, municipios, frota } as unknown as Dados;
const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
  (c) => c.slug,
);
const categoriasPot = dimMeta.dimensoes.potencia.categorias.map((c) => c.slug);
const categoriasEsp = dimMeta.dimensoes.especie.categorias.map((c) => c.slug);
const categoriasRest = dimMeta.dimensoes.restricao.categorias.map(
  (c) => c.slug,
);
const categoriasCor = dimMeta.dimensoes.cor.categorias.map((c) => c.slug);
const categoriasEixos = dimMeta.dimensoes.eixos.categorias.map((c) => c.slug);
const extras = {
  historico,
  combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  potencia: { mapa: potenciaMapa, categorias: categoriasPot },
  especie: { mapa: especieMapa, categorias: categoriasEsp },
  restricao: { mapa: restricaoMapa, categorias: categoriasRest },
  cor: { mapa: corMapa, categorias: categoriasCor },
  eixos: { mapa: eixosMapa, categorias: categoriasEixos },
  indice,
  nacionalDim,
  categoriasCor: dimMeta.dimensoes.cor.categorias,
  categoriasCombustivel: dimMeta.dimensoes.combustivel.categorias,
};

describe("rota #/destaques", () => {
  it("reconhece o hash com ou sem barra final", () => {
    expect(ehRotaDestaques("#/destaques")).toBe(true);
    expect(ehRotaDestaques("#/destaques/")).toBe(true);
    expect(ehRotaDestaques("#/destaques?x=1")).toBe(true);
    expect(ehRotaDestaques("#/destaque")).toBe(false);
    expect(ehRotaDestaques("#/brasil")).toBe(false);
    expect(HASH_DESTAQUES).toBe("#/destaques");
  });

  it("lerRota devolve a página destaques", () => {
    expect(lerRota("#/destaques")).toEqual({ pagina: "destaques" });
    expect(lerRota("#/destaques/")).toEqual({ pagina: "destaques" });
  });
});

describe("filtro na URL (#/destaques)", () => {
  it("padrão Brasil sem query", () => {
    expect(lerFiltroDestaques("#/destaques")).toEqual(FILTRO_DESTAQUES_PADRAO);
    expect(lerFiltroDestaques("#/destaques/")).toEqual(FILTRO_DESTAQUES_PADRAO);
    expect(hashDestaques()).toBe("#/destaques");
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO)).toBe("#/destaques");
    expect(temRecorteDestaques(FILTRO_DESTAQUES_PADRAO)).toBe(false);
  });

  it("lê região e UF normalizadas", () => {
    expect(lerFiltroDestaques("#/destaques?regiao=nordeste")).toEqual({
      regiao: "nordeste",
      uf: null,
    });
    expect(lerFiltroDestaques("#/destaques?regiao=CENTRO-OESTE")).toEqual({
      regiao: "centro-oeste",
      uf: null,
    });
    expect(lerFiltroDestaques("#/destaques?uf=pr")).toEqual({
      regiao: null,
      uf: "PR",
    });
    expect(lerFiltroDestaques("#/destaques?uf=SP")).toEqual({
      regiao: null,
      uf: "SP",
    });
  });

  it("UF válida tem precedência sobre região", () => {
    expect(lerFiltroDestaques("#/destaques?uf=ba&regiao=sul")).toEqual({
      regiao: null,
      uf: "BA",
    });
    expect(hashDestaques({ regiao: "nordeste", uf: "BA" })).toBe(
      "#/destaques?uf=ba",
    );
    expect(hashDestaques({ regiao: "nordeste", uf: null })).toBe(
      "#/destaques?regiao=nordeste",
    );
  });

  it("valores inválidos caem no Brasil", () => {
    expect(lerFiltroDestaques("#/destaques?uf=xx")).toEqual(
      FILTRO_DESTAQUES_PADRAO,
    );
    expect(lerFiltroDestaques("#/destaques?regiao=atlantida")).toEqual(
      FILTRO_DESTAQUES_PADRAO,
    );
    expect(lerFiltroDestaques("#/destaques?uf=1&regiao=xyz")).toEqual(
      FILTRO_DESTAQUES_PADRAO,
    );
    expect(lerFiltroDestaques("#/brasil")).toEqual(FILTRO_DESTAQUES_PADRAO);
  });

  it("ida e volta do hash", () => {
    for (const f of [
      FILTRO_DESTAQUES_PADRAO,
      { regiao: "sul", uf: null },
      { regiao: null, uf: "DF" },
      { regiao: "norte", uf: null },
    ] as const) {
      expect(lerFiltroDestaques(hashDestaques(f))).toEqual(f);
    }
  });

  it("títulos e rótulos do recorte", () => {
    const ufs = meta.ufs;
    expect(tituloDestaques(FILTRO_DESTAQUES_PADRAO, ufs)).toBe(
      "Destaques e recordes do Brasil",
    );
    expect(tituloDestaques({ regiao: null, uf: "PR" }, ufs)).toBe(
      "Destaques e recordes — Paraná",
    );
    expect(tituloDestaques({ regiao: "nordeste", uf: null }, ufs)).toBe(
      "Destaques e recordes — Região Nordeste",
    );
    expect(rotuloRecorteDestaques({ regiao: null, uf: "RR" }, ufs)).toBe(
      "Roraima",
    );
  });
});

describe("tema na URL (#/destaques)", () => {
  it("padrão todos sem parâmetro e omite tema=todos no hash", () => {
    expect(lerTemaDestaques("#/destaques")).toBe(TEMA_DESTAQUES_PADRAO);
    expect(lerTemaDestaques("#/destaques/")).toBe("todos");
    expect(lerTemaDestaques("#/destaques?tema=todos")).toBe("todos");
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "todos")).toBe("#/destaques");
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO)).toBe("#/destaques");
  });

  it("lê e serializa temas válidos", () => {
    expect(lerTemaDestaques("#/destaques?tema=combustivel")).toBe(
      "combustivel",
    );
    expect(lerTemaDestaques("#/destaques?tema=FROTA-MOTORIZACAO")).toBe(
      "frota-motorizacao",
    );
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "tipos-veiculo")).toBe(
      "#/destaques?tema=tipos-veiculo",
    );
    expect(hashDestaques({ regiao: null, uf: "PR" }, "perfil-restricoes")).toBe(
      "#/destaques?uf=pr&tema=perfil-restricoes",
    );
    expect(
      hashDestaques({ regiao: "nordeste", uf: null }, "marcas-modelos"),
    ).toBe("#/destaques?regiao=nordeste&tema=marcas-modelos");
  });

  it("valores inválidos caem em todos (fallback seguro)", () => {
    expect(lerTemaDestaques("#/destaques?tema=atlantida")).toBe("todos");
    expect(lerTemaDestaques("#/destaques?tema=")).toBe("todos");
    expect(lerTemaDestaques("#/destaques?tema=%%")).toBe("todos");
    expect(lerTemaDestaques("#/brasil?tema=combustivel")).toBe("todos");
    expect(ehTemaDestaques("combustivel")).toBe(true);
    expect(ehTemaDestaques("inexistente")).toBe(false);
  });

  it("ida e volta com tema + recorte geográfico", () => {
    for (const tema of TEMAS_DESTAQUES) {
      for (const f of [
        FILTRO_DESTAQUES_PADRAO,
        { regiao: "sul", uf: null },
        { regiao: null, uf: "DF" },
      ] as const) {
        const hash = hashDestaques(f, tema);
        expect(lerFiltroDestaques(hash)).toEqual(f);
        expect(lerTemaDestaques(hash)).toBe(tema);
      }
    }
  });

  it("coexiste com uf= e regiao= na mesma query", () => {
    expect(lerTemaDestaques("#/destaques?uf=sp&tema=combustivel")).toBe(
      "combustivel",
    );
    expect(lerFiltroDestaques("#/destaques?uf=sp&tema=combustivel")).toEqual({
      regiao: null,
      uf: "SP",
    });
    expect(lerTemaDestaques("#/destaques?regiao=sul&tema=tipos-veiculo")).toBe(
      "tipos-veiculo",
    );
    expect(
      lerFiltroDestaques("#/destaques?tema=frota-motorizacao&regiao=norte"),
    ).toEqual({ regiao: "norte", uf: null });
  });
});

describe("busca textual na URL (#/destaques ?q=)", () => {
  it("lê ?q= isolado, com trim e combinado com ?tema=", () => {
    expect(lerBuscaDestaques("#/destaques")).toBe("");
    expect(lerBuscaDestaques("#/destaques?q=diesel")).toBe("diesel");
    expect(lerBuscaDestaques("#/destaques?q=%20diesel%20")).toBe("diesel");
    expect(lerBuscaDestaques("#/destaques?q=  flex  ")).toBe("flex");
    expect(lerBuscaDestaques("#/destaques?tema=combustivel&q=diesel")).toBe(
      "diesel",
    );
    expect(lerBuscaDestaques("#/destaques?q=diesel&tema=combustivel")).toBe(
      "diesel",
    );
    expect(lerBuscaDestaques("#/destaques?uf=pr&tema=combustivel&q=gnv")).toBe(
      "gnv",
    );
    expect(lerBuscaDestaques("#/brasil?q=diesel")).toBe("");
    expect(lerBuscaDestaques("#/destaques?q=")).toBe("");
    expect(lerBuscaDestaques("#/destaques?q=+++")).toBe("");
  });

  it("hash omite ?q= vazio e preserva ao combinar com tema/recorte", () => {
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "")).toBe(
      "#/destaques",
    );
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "   ")).toBe(
      "#/destaques",
    );
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "diesel")).toBe(
      "#/destaques?q=diesel",
    );
    expect(
      hashDestaques(FILTRO_DESTAQUES_PADRAO, "combustivel", "diesel"),
    ).toBe("#/destaques?tema=combustivel&q=diesel");
    expect(hashDestaques({ regiao: null, uf: "PR" }, "todos", "flex")).toBe(
      "#/destaques?uf=pr&q=flex",
    );
    expect(
      hashDestaques({ regiao: "sul", uf: null }, "tipos-veiculo", "moto"),
    ).toBe("#/destaques?regiao=sul&tema=tipos-veiculo&q=moto");
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "a b")).toBe(
      "#/destaques?q=a%20b",
    );
  });

  it("ida e volta: lerBusca + lerTema + lerFiltro com hashDestaques", () => {
    for (const q of ["", "diesel", "frota alta"] as const) {
      for (const tema of ["todos", "combustivel"] as const) {
        for (const f of [
          FILTRO_DESTAQUES_PADRAO,
          { regiao: "nordeste", uf: null },
          { regiao: null, uf: "SP" },
        ] as const) {
          const hash = hashDestaques(f, tema, q);
          expect(lerFiltroDestaques(hash)).toEqual(f);
          expect(lerTemaDestaques(hash)).toBe(tema);
          expect(lerBuscaDestaques(hash)).toBe(q.trim());
        }
      }
    }
  });

  it("chips de tema e região preservam ?q=", () => {
    const temas = atalhosTemaDestaques(
      { regiao: null, uf: "PR" },
      "combustivel",
      "diesel",
    );
    expect(temas.find((c) => c.id === "combustivel")!.href).toBe(
      "#/destaques?uf=pr&tema=combustivel&q=diesel",
    );
    expect(temas.find((c) => c.id === "todos")!.href).toBe(
      "#/destaques?uf=pr&q=diesel",
    );
    expect(temas.find((c) => c.id === "marcas-modelos")!.href).toBe(
      "#/destaques?uf=pr&tema=marcas-modelos&q=diesel",
    );
    const regioes = atalhosRegiaoDestaques(
      FILTRO_DESTAQUES_PADRAO,
      "combustivel",
      "diesel",
    );
    expect(regioes[0]!.href).toBe("#/destaques?tema=combustivel&q=diesel");
    expect(regioes.find((c) => c.id === "sul")!.href).toBe(
      "#/destaques?regiao=sul&tema=combustivel&q=diesel",
    );
  });

  it("carregamento inicial: ?q= filtra os cartões do tema", () => {
    const d = montarDestaques(dados, extras);
    const q = lerBuscaDestaques("#/destaques?tema=combustivel&q=diesel");
    const tema = lerTemaDestaques("#/destaques?tema=combustivel&q=diesel");
    expect(q).toBe("diesel");
    expect(tema).toBe("combustivel");
    const ids = filtrarCartoesPorBusca(tema, q, d);
    expect(ids).toContain("diesel");
    expect(ids.every((id) => cartaoPertenceAoTema(id, "combustivel"))).toBe(
      true,
    );
    // Sem ?q=, o tema inteiro aparece.
    expect(
      filtrarCartoesPorBusca(
        tema,
        lerBuscaDestaques("#/destaques?tema=combustivel"),
        d,
      ),
    ).toEqual(filtrarCartoesPorTema("combustivel").map((c) => c.id));
  });

  it("sincronizarUrlDestaques usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlDestaques(
      FILTRO_DESTAQUES_PADRAO,
      "combustivel",
      "diesel",
      { hashAtual: "#/destaques", replaceState },
    );
    expect(hash).toBe("#/destaques?tema=combustivel&q=diesel");
    expect(calls).toEqual(["#/destaques?tema=combustivel&q=diesel"]);

    calls.length = 0;
    sincronizarUrlDestaques(FILTRO_DESTAQUES_PADRAO, "combustivel", "diesel", {
      hashAtual: "#/destaques?tema=combustivel&q=diesel",
      replaceState,
    });
    expect(calls).toEqual([]);

    // Limpar busca remove ?q= via replaceState (sem pushState).
    sincronizarUrlDestaques(FILTRO_DESTAQUES_PADRAO, "combustivel", "", {
      hashAtual: "#/destaques?tema=combustivel&q=diesel",
      replaceState,
    });
    expect(calls).toEqual(["#/destaques?tema=combustivel"]);
  });
});

describe("catálogo de cartões e filtros por tema", () => {
  it("todo cartão pertence a um tema válido (sem órfãos)", () => {
    const temasValidos = new Set(TEMAS_DESTAQUES.filter((t) => t !== "todos"));
    expect(CARTOES_DESTAQUES.length).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const c of CARTOES_DESTAQUES) {
      expect(temasValidos.has(c.tema)).toBe(true);
      expect(c.tema).not.toBe("todos");
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(cartaoPertenceAoTema(c.id, "todos")).toBe(true);
      expect(cartaoPertenceAoTema(c.id, c.tema)).toBe(true);
      for (const outro of temasValidos) {
        if (outro === c.tema) continue;
        expect(cartaoPertenceAoTema(c.id, outro)).toBe(false);
      }
    }
  });

  it("filtrarCartoesPorTema devolve exatamente os cartões do tema", () => {
    expect(filtrarCartoesPorTema("todos")).toEqual(CARTOES_DESTAQUES);
    expect(filtrarCartoesPorTema("todos").length).toBe(
      CARTOES_DESTAQUES.length,
    );
    const contagens = contagemCartoesPorTema();
    expect(contagens.todos).toBe(CARTOES_DESTAQUES.length);
    let soma = 0;
    for (const tema of TEMAS_DESTAQUES) {
      if (tema === "todos") continue;
      const lista = filtrarCartoesPorTema(tema);
      expect(lista.length).toBe(contagens[tema]);
      expect(lista.every((c) => c.tema === tema)).toBe(true);
      soma += lista.length;
    }
    expect(soma).toBe(CARTOES_DESTAQUES.length);
  });

  it("cobre frota, tipos, combustível, perfil e marcas sem lacunas", () => {
    const porTema = contagemCartoesPorTema();
    expect(porTema["frota-motorizacao"]).toBe(5); // maior/menor frota, menos/mil, maior/menor crescimento
    expect(porTema["tipos-veiculo"]).toBe(10); // 5 tipos × (por-mil + pct)
    expect(porTema.combustivel).toBe(27); // elétricos, diesel, gnv, flex, etanol, gasolina, gasolina/elétrico, híbrido flex, híbrido plug-in, flex + GNV, gasolina + GNV, híbridos, híbridos diesel/elétrico, álcool + GNV, elétrico (fonte externa), elétrico (fonte interna), gasolina / gás natural, gás metano, álcool / gás natural, diesel + GNV, gasogênio, GNL, diesel / gás natural, célula de combustível, etanol / elétrico, híbrido + GNV, predominante
    expect(porTema["perfil-restricoes"]).toBe(51); // potência, coleção, carga, misto, tração, especial, alienação, judicial, roubo/furto, sem restrição, benefício tributário, arrendamento, restrição administrativa, reserva de domínio, brancos, pretos, prata, vermelhos, cinza, azul, verde, amarelo, marrom, laranja, bege, dourada, roxa, rosa, grena, fantasia, pesados, cor, penhor, corrida, passageiro, baixa de alienação judicial, 151 a 200 cv, 126 a 150 cv, 101 a 125 cv, 76 a 100 cv, 51 a 75 cv, 21 a 50 cv, acima de 500 cv, 301 a 500 cv, 201 a 300 cv
    expect(porTema["marcas-modelos"]).toBe(12);
    expect(
      porTema["frota-motorizacao"] +
        porTema["tipos-veiculo"] +
        porTema.combustivel +
        porTema["perfil-restricoes"] +
        porTema["marcas-modelos"],
    ).toBe(porTema.todos);

    const ids = new Set(CARTOES_DESTAQUES.map((c) => c.id));
    for (const id of [
      "maior-frota",
      "crescimento",
      "menor-crescimento",
      "autos-por-mil",
      "motos-pct",
      "eletricos",
      "flex",
      "etanol",
      "gasolina",
      "gasolina-eletrico",
      "gasolina-alcool-eletrico",
      "hibrido-plug-in",
      "gasolina-alcool-gas-natural",
      "gasolina-gas-natural-veicular",
      "hibrido",
      "diesel-eletrico",
      "alcool-gas-natural-veicular",
      "eletrico-fonte-externa",
      "eletrico-fonte-interna",
      "gasol-gas-natural-combustivel",
      "gas-metano",
      "alcool-gas-natural-combustivel",
      "diesel-gas-natural-veicular",
      "gasogenio",
      "gas-natural-liquefeito",
      "diesel-gas-natural-combustivel",
      "celula-combustivel",
      "etanol-eletrico",
      "hibrido-gas-natural-veicular",
      "alta-potencia",
      "potencia-acima-500",
      "potencia-301-500",
      "potencia-201-300",
      "potencia-151-200",
      "potencia-126-150",
      "potencia-101-125",
      "potencia-76-100",
      "potencia-51-75",
      "potencia-21-50",
      "potencia-ate-20",
      "colecao",
      "carga",
      "misto",
      "tracao",
      "especial",
      "corrida",
      "passageiro",
      "alienacao-fiduciaria",
      "restricao-judicial",
      "restricao-roubo-furto",
      "sem-restricao",
      "beneficio-tributario",
      "arrendamento",
      "restricao-administrativa",
      "reserva-de-dominio",
      "penhor",
      "baixa-alienacao-judicial",
      "brancos",
      "pretos",
      "prata",
      "vermelhos",
      "cinza",
      "azul",
      "verde",
      "amarelo",
      "marrom",
      "laranja",
      "bege",
      "dourada",
      "roxa",
      "rosa",
      "grena",
      "fantasia",
      "pesados",
      "eixos-2",
      "eixos-1",
      "eixos-3",
      "eixos-4",
      "eixos-5-ou-mais",
      "marcas-lideres",
      "motos-exclusivas",
    ] as const) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it("secaoTemCartoesNoTema reflete o filtro", () => {
    expect(secaoTemCartoesNoTema("municipios", "todos")).toBe(true);
    expect(secaoTemCartoesNoTema("marcas", "todos")).toBe(true);
    expect(secaoTemCartoesNoTema("municipios", "tipos-veiculo")).toBe(true);
    expect(secaoTemCartoesNoTema("marcas", "tipos-veiculo")).toBe(false);
    expect(secaoTemCartoesNoTema("evolucao", "combustivel")).toBe(true);
    expect(secaoTemCartoesNoTema("municipios", "combustivel")).toBe(false);
    expect(secaoTemCartoesNoTema("evolucao", "frota-motorizacao")).toBe(true);
    expect(secaoTemCartoesNoTema("municipios", "frota-motorizacao")).toBe(true);
  });

  it("atalhosTemaDestaques: Todos ativo por padrão, contagens e hrefs", () => {
    const chips = atalhosTemaDestaques();
    expect(chips.map((c) => c.id)).toEqual([...TEMAS_DESTAQUES]);
    expect(chips.map((c) => c.rotulo)).toEqual(
      TEMAS_DESTAQUES.map((t) => ROTULOS_TEMA_DESTAQUES[t]),
    );
    expect(chips[0]!.ativo).toBe(true);
    expect(chips[0]!.href).toBe("#/destaques");
    expect(chips.filter((c) => c.ativo)).toHaveLength(1);
    const contagens = contagemCartoesPorTema();
    for (const c of chips) {
      expect(c.contagem).toBe(contagens[c.id]);
      expect(lerTemaDestaques(c.href)).toBe(c.id);
    }
    const comb = atalhosTemaDestaques(
      { regiao: null, uf: "PR" },
      "combustivel",
    );
    expect(comb.find((c) => c.id === "combustivel")!.ativo).toBe(true);
    expect(comb.find((c) => c.id === "combustivel")!.href).toBe(
      "#/destaques?uf=pr&tema=combustivel",
    );
    expect(comb.find((c) => c.id === "todos")!.href).toBe("#/destaques?uf=pr");
  });

  it("atalhos de região preservam o tema ativo", () => {
    const chips = atalhosRegiaoDestaques(
      FILTRO_DESTAQUES_PADRAO,
      "combustivel",
    );
    expect(chips[0]!.href).toBe("#/destaques?tema=combustivel");
    expect(chips.find((c) => c.id === "sul")!.href).toBe(
      "#/destaques?regiao=sul&tema=combustivel",
    );
  });
});

describe("busca instantânea dos cartões (#/destaques)", () => {
  const d = montarDestaques(dados, extras);

  it("todo cartão tem título de busca no catálogo", () => {
    for (const c of CARTOES_DESTAQUES) {
      expect(BUSCA_CARTAO_DESTAQUE[c.id].titulo.length).toBeGreaterThan(0);
      expect(textoBuscaCartaoDestaque(c.id, d).length).toBeGreaterThan(0);
    }
  });

  it("normaliza NFD / case-insensitive no título e sinônimos", () => {
    expect(cartaoCorrespondeABusca("eletricos", "eletrico", d)).toBe(true);
    expect(cartaoCorrespondeABusca("eletricos", "ELÉTRICOS", d)).toBe(true);
    expect(cartaoCorrespondeABusca("eletricos", "hibridos", d)).toBe(true);
    expect(cartaoCorrespondeABusca("colecao", "placa preta", d)).toBe(true);
    expect(cartaoCorrespondeABusca("colecao", "veiculos de colecao", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("colecao", "antigomobilismo", d)).toBe(true);
    expect(cartaoCorrespondeABusca("restricao-roubo-furto", "roubo", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("restricao-roubo-furto", "furto", d)).toBe(
      true,
    );
    expect(
      cartaoCorrespondeABusca("restricao-roubo-furto", "restricao", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("restricao-roubo-furto", "seguranca", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("sem-restricao", "sem restricao", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("sem-restricao", "livre", d)).toBe(true);
    expect(cartaoCorrespondeABusca("sem-restricao", "quitado", d)).toBe(true);
    expect(cartaoCorrespondeABusca("sem-restricao", "regular", d)).toBe(true);
    expect(cartaoCorrespondeABusca("sem-restricao", "restricao", d)).toBe(true);
    expect(
      cartaoCorrespondeABusca("beneficio-tributario", "beneficio", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("beneficio-tributario", "tributario", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("beneficio-tributario", "pcd", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("beneficio-tributario", "isencao", d)).toBe(
      true,
    );
    expect(
      cartaoCorrespondeABusca("beneficio-tributario", "restricao", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("arrendamento", "arrendamento", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("arrendamento", "leasing", d)).toBe(true);
    expect(cartaoCorrespondeABusca("arrendamento", "locacao", d)).toBe(true);
    expect(cartaoCorrespondeABusca("arrendamento", "restricao", d)).toBe(true);
    expect(
      cartaoCorrespondeABusca("restricao-administrativa", "administrativa", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("restricao-administrativa", "restricao", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("restricao-administrativa", "bloqueio", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("restricao-administrativa", "detran", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("restricao-administrativa", "impedimento", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("reserva-de-dominio", "reserva", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("reserva-de-dominio", "dominio", d)).toBe(
      true,
    );
    expect(
      cartaoCorrespondeABusca("reserva-de-dominio", "reserva de dominio", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("reserva-de-dominio", "restricao", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("reserva-de-dominio", "gravame", d)).toBe(
      true,
    );
    expect(
      cartaoCorrespondeABusca("reserva-de-dominio", "financiamento", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("penhor", "penhor", d)).toBe(true);
    expect(cartaoCorrespondeABusca("penhor", "penhora", d)).toBe(true);
    expect(cartaoCorrespondeABusca("penhor", "garantia", d)).toBe(true);
    expect(cartaoCorrespondeABusca("penhor", "restricao", d)).toBe(true);
    expect(cartaoCorrespondeABusca("penhor", "gravame", d)).toBe(true);
    expect(cartaoCorrespondeABusca("penhor", "credito", d)).toBe(true);
    expect(
      cartaoCorrespondeABusca("baixa-alienacao-judicial", "baixa", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("baixa-alienacao-judicial", "alienacao", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("baixa-alienacao-judicial", "judicial", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("baixa-alienacao-judicial", "justica", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("baixa-alienacao-judicial", "gravame", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("onibus-pct", "onibus", d)).toBe(true);
    expect(cartaoCorrespondeABusca("caminhoes-por-mil", "caminhoes", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("menor-crescimento", "crescimento", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("menor-crescimento", "menor", d)).toBe(true);
    expect(cartaoCorrespondeABusca("menor-crescimento", "lento", d)).toBe(true);
    expect(cartaoCorrespondeABusca("menor-crescimento", "estagnacao", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("menor-crescimento", "queda", d)).toBe(true);
    expect(cartaoCorrespondeABusca("menor-crescimento", "evolucao", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("menor-crescimento", "historico", d)).toBe(
      true,
    );
  });

  it("busca pelo rótulo do tema", () => {
    const ids = filtrarCartoesPorBusca("todos", "combustivel", d);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every((id) => cartaoPertenceAoTema(id, "combustivel"))).toBe(
      true,
    );
    expect(ids).toContain("eletricos");
    expect(ids).toContain("diesel");
    expect(ids).not.toContain("maior-frota");
  });

  it("busca por município/UF exibido no cartão", () => {
    const lider = d.maiorFrota;
    expect(lider).not.toBeNull();
    const porNome = filtrarCartoesPorBusca("todos", lider!.nome, d);
    expect(porNome).toContain("maior-frota");
    // "sao paulo" encontra São Paulo (NFD) quando estiver no pódio.
    const autos = d.autosPorMil;
    const comAcento = autos.find((m) => /[áàâãéêíóôõúç]/i.test(m.nome));
    if (comAcento) {
      const semAcento = comAcento.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      expect(cartaoCorrespondeABusca("autos-por-mil", semAcento, d)).toBe(true);
    }
    // UF do líder de frota.
    expect(cartaoCorrespondeABusca("maior-frota", lider!.uf, d)).toBe(true);
  });

  it("busca por marca/modelo exibido no cartão", () => {
    expect(d.marcas.length).toBeGreaterThan(0);
    const marca = d.marcas[0]!;
    expect(cartaoCorrespondeABusca("marcas-lideres", marca.nome, d)).toBe(true);
    expect(filtrarCartoesPorBusca("todos", marca.nome, d)).toContain(
      "marcas-lideres",
    );
    if (d.modelos[0]) {
      const modelo = d.modelos[0];
      expect(cartaoCorrespondeABusca("modelos-lideres", modelo.nome, d)).toBe(
        true,
      );
      expect(
        cartaoCorrespondeABusca(
          "modelos-lideres",
          `${modelo.marcaNome} ${modelo.nome}`,
          d,
        ),
      ).toBe(true);
    }
  });

  it("combina com ?tema= (só cartões do tema ativo)", () => {
    const noTema = filtrarCartoesPorBusca("combustivel", "eletrico", d);
    // "eletrico" também casa com os sinônimos "gasolina eletrico",
    // "flex eletrico" / "etanol eletrico" e "diesel eletrico" dos cartões híbridos,
    // e com os títulos dos cartões elétrico (fonte externa) e elétrico (fonte
    // interna), que contêm "elétricos".
    expect(noTema).toEqual([
      "eletricos",
      "gasolina-eletrico",
      "gasolina-alcool-eletrico",
      "diesel-eletrico",
      "eletrico-fonte-externa",
      "eletrico-fonte-interna",
      "etanol-eletrico",
    ]);
    const frota = filtrarCartoesPorBusca("frota-motorizacao", "eletrico", d);
    expect(frota).toEqual([]);
    const todosComb = filtrarCartoesPorBusca("combustivel", "", d);
    expect(todosComb).toEqual(
      filtrarCartoesPorTema("combustivel").map((c) => c.id),
    );
  });

  it("estado vazio e limpeza do filtro (consulta sem matches)", () => {
    const vazios = filtrarCartoesPorBusca("todos", "xyzzy-inexistente-42", d);
    expect(vazios).toEqual([]);
    expect(textoContagemDestaques(0, CARTOES_DESTAQUES.length, true)).toBe(
      "Nenhum destaque corresponde a este filtro",
    );
    // Limpar = consulta vazia devolve o tema inteiro.
    expect(filtrarCartoesPorBusca("tipos-veiculo", "", d)).toEqual(
      filtrarCartoesPorTema("tipos-veiculo").map((c) => c.id),
    );
    expect(filtrarCartoesPorBusca("tipos-veiculo", "   ", d)).toEqual(
      filtrarCartoesPorTema("tipos-veiculo").map((c) => c.id),
    );
  });

  it("textoContagemDestaques: ao vivo, plural e sem filtro", () => {
    expect(textoContagemDestaques(3, 39, true)).toBe(
      "Mostrando 3 de 39 destaques",
    );
    expect(textoContagemDestaques(1, 1, true)).toBe(
      "Mostrando 1 de 1 destaque",
    );
    expect(textoContagemDestaques(39, 39, false)).toBe("39 destaques");
    expect(textoContagemDestaques(1, 1, false)).toBe("1 destaque");
    expect(textoContagemDestaques(0, 6, true)).toBe(
      "Nenhum destaque corresponde a este filtro",
    );
  });

  it("secaoTemCartoesVisiveis reflete o conjunto filtrado", () => {
    const soElet = new Set(filtrarCartoesPorBusca("todos", "eletrico", d));
    expect(secaoTemCartoesVisiveis("evolucao", soElet)).toBe(true);
    expect(secaoTemCartoesVisiveis("municipios", soElet)).toBe(false);
    expect(secaoTemCartoesVisiveis("marcas", soElet)).toBe(false);
  });

  it("slugBuscaDestaques: seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaDestaques("")).toBe("");
    expect(slugBuscaDestaques("   ")).toBe("");
    expect(slugBuscaDestaques("diesel")).toBe("diesel");
    expect(slugBuscaDestaques("Diesel!")).toBe("diesel");
    expect(slugBuscaDestaques("placa preta")).toBe("placa-preta");
    expect(slugBuscaDestaques("São Paulo")).toBe("sao-paulo");
    const longo = "a".repeat(60);
    expect(slugBuscaDestaques(longo).length).toBeLessThanOrEqual(40);
  });
});

describe("atalhosRegiaoDestaques", () => {
  it("gera 6 chips Brasil + regiões com hashes válidos", () => {
    const chips = atalhosRegiaoDestaques(FILTRO_DESTAQUES_PADRAO);
    expect(chips).toHaveLength(6);
    expect(chips.map((c) => c.id)).toEqual([
      "brasil",
      ...REGIOES.map((r) => r.slug),
    ]);
    expect(chips.map((c) => c.rotulo)).toEqual([
      "Brasil",
      ...REGIOES.map((r) => r.nome),
    ]);
    expect(chips[0]!.href).toBe("#/destaques");
    expect(chips[0]!.ativo).toBe(true);
    for (const c of chips.slice(1)) {
      expect(c.href).toBe(hashDestaques({ regiao: c.id, uf: null }));
      expect(lerFiltroDestaques(c.href)).toEqual({
        regiao: c.id,
        uf: null,
      });
      expect(c.ativo).toBe(false);
    }
  });

  it("marca a região ativa quando o filtro é regional", () => {
    const chips = atalhosRegiaoDestaques({
      regiao: "nordeste",
      uf: null,
    });
    expect(chips.find((c) => c.id === "brasil")!.ativo).toBe(false);
    expect(chips.find((c) => c.id === "nordeste")!.ativo).toBe(true);
    expect(chips.filter((c) => c.ativo)).toHaveLength(1);
  });

  it("com UF selecionada nenhum chip de região/Brasil fica ativo", () => {
    const chips = atalhosRegiaoDestaques({ regiao: null, uf: "PR" });
    expect(chips.every((c) => !c.ativo)).toBe(true);
    // Mesmo se a região vier junto, UF prevalece e nenhum chip liga.
    const chipsComRegiao = atalhosRegiaoDestaques({
      regiao: "sul",
      uf: "PR",
    });
    expect(chipsComRegiao.every((c) => !c.ativo)).toBe(true);
  });
});

describe("resumirRecorteDestaques", () => {
  it("Brasil inteiro: totais e pctBrasil null", () => {
    const br = agregarLugar(dados, null);
    const r = resumirRecorteDestaques(dados, FILTRO_DESTAQUES_PADRAO);
    expect(r.municipios).toBe(br.municipios);
    expect(r.populacao).toBe(br.populacao);
    expect(r.frota).toBe(br.total);
    expect(r.porMil).toBeCloseTo((br.total / br.populacao) * 1000, 9);
    const iAuto = dados.frota.colunas.indexOf("AUTOMOVEL");
    const autos = br.colunas[iAuto]!;
    expect(r.autosPorMil).toBeCloseTo((autos / br.populacao) * 1000, 9);
    expect(r.pctBrasil).toBeNull();
  });

  it("recorte por região: soma só as UFs e calcula pctBrasil", () => {
    const ne = REGIOES.find((x) => x.slug === "nordeste")!;
    const a = agregarLugar(dados, ne.ufs);
    const br = agregarLugar(dados, null);
    const r = resumirRecorteDestaques(dados, {
      regiao: "nordeste",
      uf: null,
    });
    expect(r.municipios).toBe(a.municipios);
    expect(r.populacao).toBe(a.populacao);
    expect(r.frota).toBe(a.total);
    expect(r.frota).toBeLessThan(br.total);
    expect(r.porMil).toBeCloseTo((a.total / a.populacao) * 1000, 9);
    expect(r.pctBrasil).not.toBeNull();
    expect(r.pctBrasil!).toBeCloseTo((a.total / br.total) * 100, 9);
  });

  it("recorte por UF: totais do estado e pctBrasil", () => {
    const a = agregarLugar(dados, ["PR"]);
    const br = agregarLugar(dados, null);
    const r = resumirRecorteDestaques(dados, { regiao: null, uf: "PR" });
    expect(r.municipios).toBe(a.municipios);
    expect(r.frota).toBe(a.total);
    expect(r.porMil).toBeCloseTo((a.total / a.populacao) * 1000, 9);
    const iAuto = dados.frota.colunas.indexOf("AUTOMOVEL");
    expect(r.autosPorMil).toBeCloseTo(
      (a.colunas[iAuto]! / a.populacao) * 1000,
      9,
    );
    expect(r.pctBrasil!).toBeCloseTo((a.total / br.total) * 100, 9);
  });
});

describe("linkMapaCrescimento", () => {
  it("usa o mês base 2013-12", () => {
    expect(MES_COMPARAR_CRESCIMENTO).toBe("2013-12");
    expect(linkMapaCrescimento("/quantos-carros/")).toBe(
      "/quantos-carros/?comparar=2013-12",
    );
  });

  it("preserva uf e regiao no foco do mapa", () => {
    expect(
      linkMapaCrescimento("/quantos-carros/", { regiao: null, uf: "PR" }),
    ).toBe("/quantos-carros/?comparar=2013-12&uf=PR");
    expect(
      linkMapaCrescimento("/quantos-carros/", {
        regiao: "nordeste",
        uf: null,
      }),
    ).toBe("/quantos-carros/?comparar=2013-12&regiao=nordeste");
  });
});

describe("linkMapaMotosPct", () => {
  it("abre o mapa em motocicletas com % da frota", () => {
    expect(linkMapaMotosPct("/quantos-carros/")).toBe(
      "/quantos-carros/?tipo=motocicleta&metrica=pct",
    );
  });

  it("preserva uf e regiao no foco do mapa", () => {
    expect(
      linkMapaMotosPct("/quantos-carros/", { regiao: null, uf: "SP" }),
    ).toBe("/quantos-carros/?tipo=motocicleta&metrica=pct&uf=SP");
    expect(
      linkMapaMotosPct("/quantos-carros/", { regiao: "sul", uf: null }),
    ).toBe("/quantos-carros/?tipo=motocicleta&metrica=pct&regiao=sul");
  });
});

describe("linkMapaAutomoveisPct", () => {
  it("abre o mapa em automóveis com % da frota", () => {
    expect(linkMapaAutomoveisPct("/quantos-carros/")).toBe(
      "/quantos-carros/?tipo=automovel&metrica=pct",
    );
  });

  it("preserva uf e regiao no foco do mapa", () => {
    expect(
      linkMapaAutomoveisPct("/quantos-carros/", { regiao: null, uf: "RS" }),
    ).toBe("/quantos-carros/?tipo=automovel&metrica=pct&uf=RS");
    expect(
      linkMapaAutomoveisPct("/quantos-carros/", { regiao: "sul", uf: null }),
    ).toBe("/quantos-carros/?tipo=automovel&metrica=pct&regiao=sul");
  });
});

describe("linkMapaCaminhoesPct", () => {
  it("abre o mapa em caminhões com % da frota", () => {
    expect(linkMapaCaminhoesPct("/quantos-carros/")).toBe(
      "/quantos-carros/?tipo=caminhao&metrica=pct",
    );
  });

  it("preserva uf e regiao no foco do mapa", () => {
    expect(
      linkMapaCaminhoesPct("/quantos-carros/", { regiao: null, uf: "MT" }),
    ).toBe("/quantos-carros/?tipo=caminhao&metrica=pct&uf=MT");
    expect(
      linkMapaCaminhoesPct("/quantos-carros/", { regiao: "sul", uf: null }),
    ).toBe("/quantos-carros/?tipo=caminhao&metrica=pct&regiao=sul");
  });
});

describe("linkMapaOnibusPct", () => {
  it("abre o mapa em ônibus com % da frota", () => {
    expect(linkMapaOnibusPct("/quantos-carros/")).toBe(
      "/quantos-carros/?tipo=onibus&metrica=pct",
    );
  });

  it("preserva uf e regiao no foco do mapa", () => {
    expect(
      linkMapaOnibusPct("/quantos-carros/", { regiao: null, uf: "SP" }),
    ).toBe("/quantos-carros/?tipo=onibus&metrica=pct&uf=SP");
    expect(
      linkMapaOnibusPct("/quantos-carros/", { regiao: "sudeste", uf: null }),
    ).toBe("/quantos-carros/?tipo=onibus&metrica=pct&regiao=sudeste");
  });
});

describe("linkMapaCaminhonetesPct", () => {
  it("abre o mapa em caminhonetes com % da frota", () => {
    expect(linkMapaCaminhonetesPct("/quantos-carros/")).toBe(
      "/quantos-carros/?tipo=caminhonete&metrica=pct",
    );
  });

  it("preserva uf e regiao no foco do mapa", () => {
    expect(
      linkMapaCaminhonetesPct("/quantos-carros/", { regiao: null, uf: "MT" }),
    ).toBe("/quantos-carros/?tipo=caminhonete&metrica=pct&uf=MT");
    expect(
      linkMapaCaminhonetesPct("/quantos-carros/", {
        regiao: "centro-oeste",
        uf: null,
      }),
    ).toBe("/quantos-carros/?tipo=caminhonete&metrica=pct&regiao=centro-oeste");
  });
});

describe("linkMapaCombustivel e linkMapaDimensao", () => {
  it("abre o mapa em combustível com o slug pedido", () => {
    expect(linkMapaCombustivel("/quantos-carros/", SLUG_DIESEL)).toBe(
      "/quantos-carros/?dim=combustivel&valor=diesel",
    );
    expect(
      linkMapaCombustivel("/quantos-carros/", "gas-natural-veicular"),
    ).toBe("/quantos-carros/?dim=combustivel&valor=gas-natural-veicular");
  });

  it("preserva uf e regiao no foco do mapa", () => {
    expect(
      linkMapaCombustivel("/quantos-carros/", SLUG_DIESEL, {
        regiao: null,
        uf: "RJ",
      }),
    ).toBe("/quantos-carros/?dim=combustivel&valor=diesel&uf=RJ");
    expect(
      linkMapaCombustivel("/quantos-carros/", "gas-natural-veicular", {
        regiao: "sudeste",
        uf: null,
      }),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gas-natural-veicular&regiao=sudeste",
    );
  });

  it("abre potência e espécie nos slugs dos cartões novos", () => {
    expect(
      linkMapaDimensao("/quantos-carros/", "potencia", SLUG_ALTA_POTENCIA_MAPA),
    ).toBe("/quantos-carros/?dim=potencia&valor=201-300");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_151_200,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=151-200&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_151_200,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=151-200&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_126_150,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=126-150&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_126_150,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=126-150&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_101_125,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=101-125&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_101_125,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=101-125&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_76_100,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=76-100&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_76_100,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=76-100&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_51_75,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=51-75&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_51_75,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=51-75&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_21_50,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=21-50&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_21_50,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=21-50&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_ATE_20,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=ate-20&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_ATE_20,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=ate-20&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_ACIMA_500,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=acima-500&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_ACIMA_500,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=acima-500&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_301_500,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=301-500&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_301_500,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=301-500&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_201_300,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=201-300&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "potencia",
        SLUG_POTENCIA_201_300,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=potencia&valor=201-300&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao("/quantos-carros/", "especie", SLUG_COLECAO, {
        regiao: null,
        uf: "SP",
      }),
    ).toBe("/quantos-carros/?dim=especie&valor=colecao&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_CARGA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=carga&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_CARGA,
        { regiao: null, uf: "MT" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=carga&metrica=pct&uf=MT");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_MISTO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=misto&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_MISTO,
        { regiao: null, uf: "GO" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=misto&metrica=pct&uf=GO");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_TRACAO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=tracao&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_TRACAO,
        { regiao: null, uf: "MT" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=tracao&metrica=pct&uf=MT");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_ESPECIAL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=especial&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_ESPECIAL,
        { regiao: null, uf: "RJ" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=especial&metrica=pct&uf=RJ");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_CORRIDA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=corrida&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_CORRIDA,
        { regiao: null, uf: "RJ" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=corrida&metrica=pct&uf=RJ");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_PASSAGEIRO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=passageiro&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "especie",
        SLUG_PASSAGEIRO,
        { regiao: null, uf: "RJ" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=especie&valor=passageiro&metrica=pct&uf=RJ");
  });

  it("abre restrição nos slugs de alienação, judicial, roubo/furto, sem restrição, benefício tributário, arrendamento, restrição administrativa e reserva de domínio", () => {
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_ALIENACAO_FIDUCIARIA,
      ),
    ).toBe("/quantos-carros/?dim=restricao&valor=alienacao-fiduciaria");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_RESTRICAO_JUDICIAL,
        {
          regiao: null,
          uf: "DF",
        },
      ),
    ).toBe("/quantos-carros/?dim=restricao&valor=restricao-judical&uf=DF");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_RESTRICAO_ROUBO_FURTO,
        {
          regiao: null,
          uf: "RJ",
        },
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=restricao-por-roubo-e-furto&uf=RJ",
    );
    expect(
      linkMapaDimensao("/quantos-carros/", "restricao", SLUG_SEM_RESTRICAO, {
        regiao: null,
        uf: "SP",
      }),
    ).toBe("/quantos-carros/?dim=restricao&valor=sem-restricao&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_BENEFICIO_TRIBUTARIO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=restricao-beneficiario-tributario&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_BENEFICIO_TRIBUTARIO,
        { regiao: null, uf: "PR" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=restricao-beneficiario-tributario&metrica=pct&uf=PR",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_ARRENDAMENTO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=restricao&valor=arrendamento&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_ARRENDAMENTO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=arrendamento&metrica=pct&uf=SP",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_RESTRICAO_ADMINISTRATIVA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=restricao-administrativa&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_RESTRICAO_ADMINISTRATIVA,
        { regiao: null, uf: "RJ" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=restricao-administrativa&metrica=pct&uf=RJ",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_RESERVA_DE_DOMINIO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=reserva-de-dominio&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_RESERVA_DE_DOMINIO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=reserva-de-dominio&metrica=pct&uf=SP",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_PENHOR,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=restricao&valor=penhor&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_PENHOR,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=restricao&valor=penhor&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_BAIXA_ALIENACAO_JUDICIAL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=baixa-alienacao-por-ordem-judicial&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "restricao",
        SLUG_BAIXA_ALIENACAO_JUDICIAL,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=restricao&valor=baixa-alienacao-por-ordem-judicial&metrica=pct&uf=SP",
    );
  });

  it("abre cor branca, preta, prata, vermelha, cinza, azul, verde, amarela, marrom, laranja, bege, dourada, roxa, rosa, grená, fantasia e eixos 3+ nos slugs dos cartões novos", () => {
    expect(linkMapaDimensao("/quantos-carros/", "cor", SLUG_BRANCA)).toBe(
      "/quantos-carros/?dim=cor&valor=branca",
    );
    expect(linkMapaDimensao("/quantos-carros/", "cor", SLUG_PRETA)).toBe(
      "/quantos-carros/?dim=cor&valor=preta",
    );
    expect(linkMapaDimensao("/quantos-carros/", "cor", SLUG_PRATA)).toBe(
      "/quantos-carros/?dim=cor&valor=prata",
    );
    expect(linkMapaDimensao("/quantos-carros/", "cor", SLUG_VERMELHA)).toBe(
      "/quantos-carros/?dim=cor&valor=vermelha",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_CINZA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=cinza&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_AZUL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=azul&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_VERDE,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=verde&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_AMARELA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=amarela&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_MARROM,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=marrom&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_LARANJA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=laranja&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_BEGE,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=bege&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_DOURADA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=dourada&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_ROXA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=roxa&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_ROSA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=rosa&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_GRENA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=grena&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "cor",
        SLUG_FANTASIA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=cor&valor=fantasia&metrica=pct");
    expect(
      linkMapaDimensao("/quantos-carros/", "eixos", SLUG_EIXOS_PESADOS_MAPA, {
        regiao: null,
        uf: "MT",
      }),
    ).toBe("/quantos-carros/?dim=eixos&valor=3&uf=MT");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_2_EIXOS,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=2&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_2_EIXOS,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=2&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_1_EIXO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=1&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_1_EIXO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=1&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_3_EIXOS,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=3&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_3_EIXOS,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=3&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_4_EIXOS,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=4&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_4_EIXOS,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=4&metrica=pct&uf=SP");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_5_OU_MAIS_EIXOS,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=5-ou-mais&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "eixos",
        SLUG_5_OU_MAIS_EIXOS,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=eixos&valor=5-ou-mais&metrica=pct&uf=SP");
  });

  it("abre flex, etanol e gasolina nos slugs de combustível", () => {
    expect(linkMapaCombustivel("/quantos-carros/", SLUG_FLEX)).toBe(
      "/quantos-carros/?dim=combustivel&valor=alcool-gasolina",
    );
    expect(
      linkMapaCombustivel("/quantos-carros/", SLUG_ETANOL, {
        regiao: null,
        uf: "GO",
      }),
    ).toBe("/quantos-carros/?dim=combustivel&valor=alcool&uf=GO");
    expect(
      linkMapaCombustivel("/quantos-carros/", SLUG_GASOLINA, {
        regiao: null,
        uf: "RS",
      }),
    ).toBe("/quantos-carros/?dim=combustivel&valor=gasolina&uf=RS");
  });
});

describe("helpers diesel e GNV", () => {
  it("ehCategoriaDiesel só aceita slug diesel", () => {
    expect(SLUGS_DIESEL).toEqual([SLUG_DIESEL]);
    expect(ehCategoriaDiesel("diesel")).toBe(true);
    expect(ehCategoriaDiesel("diesel-eletrico")).toBe(false);
    expect(ehCategoriaDiesel("diesel-gas-natural-veicular")).toBe(false);
    expect(ehCategoriaDiesel("gasolina")).toBe(false);
  });

  it("ehCategoriaGnv cobre todas as categorias de gás natural do meta", () => {
    const cats = dimMeta.dimensoes.combustivel.categorias.map((c) => c.slug);
    for (const slug of SLUGS_GNV) {
      expect(cats).toContain(slug);
      expect(ehCategoriaGnv(slug)).toBe(true);
    }
    expect(ehCategoriaGnv("diesel")).toBe(false);
    expect(ehCategoriaGnv("eletrico")).toBe(false);
    expect(ehCategoriaGnv("alcool-gasolina")).toBe(false);
    // Flex + GNV e híbrido + GNV entram no grupo GNV.
    expect(ehCategoriaGnv("gasolina-alcool-gas-natural")).toBe(true);
    expect(ehCategoriaGnv("hibrido-gas-natural-veicular")).toBe(true);
  });

  it("pctSlugsCombustivelPorCodigo bate com a soma manual (São Paulo)", () => {
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iDiesel = categoriasComb.findIndex((s) => s === SLUG_DIESEL);
    expect(iDiesel).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iDiesel] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });
});

describe("helpers flex, etanol e gasolina", () => {
  it("ehCategoriaFlex só aceita slug alcool-gasolina", () => {
    expect(categoriasComb).toContain(SLUG_FLEX);
    expect(SLUG_FLEX).toBe("alcool-gasolina");
    expect(SLUGS_FLEX).toEqual([SLUG_FLEX]);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find((c) => c.slug === SLUG_FLEX)
        ?.rotulo,
    ).toBe("Álcool / Gasolina (flex)");
    expect(ehCategoriaFlex("alcool-gasolina")).toBe(true);
    expect(ehCategoriaFlex("gasolina-alcool-gas-natural")).toBe(false);
    expect(ehCategoriaFlex("gasolina-alcool-eletrico")).toBe(false);
    expect(ehCategoriaFlex("alcool")).toBe(false);
  });

  it("ehCategoriaEtanol só aceita slug alcool", () => {
    expect(categoriasComb).toContain(SLUG_ETANOL);
    expect(SLUG_ETANOL).toBe("alcool");
    expect(SLUGS_ETANOL).toEqual([SLUG_ETANOL]);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_ETANOL,
      )?.rotulo,
    ).toBe("Álcool");
    expect(ehCategoriaEtanol("alcool")).toBe(true);
    expect(ehCategoriaEtanol("alcool-gasolina")).toBe(false);
    expect(ehCategoriaEtanol("alcool-gas-natural-veicular")).toBe(false);
    expect(ehCategoriaEtanol("etanol-eletrico")).toBe(false);
  });

  it("ehCategoriaGasolina só aceita slug gasolina", () => {
    expect(categoriasComb).toContain(SLUG_GASOLINA);
    expect(SLUG_GASOLINA).toBe("gasolina");
    expect(SLUGS_GASOLINA).toEqual([SLUG_GASOLINA]);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_GASOLINA,
      )?.rotulo,
    ).toBe("Gasolina");
    expect(ehCategoriaGasolina("gasolina")).toBe(true);
    expect(ehCategoriaGasolina("alcool-gasolina")).toBe(false);
    expect(ehCategoriaGasolina("gasolina-alcool-gas-natural")).toBe(false);
    expect(ehCategoriaGasolina("gasolina-eletrico")).toBe(false);
    expect(ehCategoriaGasolina("gasolina-alcool-eletrico")).toBe(false);
  });
});

describe("montarDestaques com recorte", () => {
  it("filtra por UF (Paraná)", () => {
    const d = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(d.maiorFrota?.uf).toBe("PR");
    expect(d.menorFrota?.uf).toBe("PR");
    for (const l of [
      ...d.autosPorMil,
      ...d.autosPct,
      ...d.motosPorMil,
      ...d.motosPct,
      ...d.caminhoesPorMil,
      ...d.caminhoesPct,
      ...d.onibusPorMil,
      ...d.onibusPct,
      ...d.caminhonetesPorMil,
      ...d.caminhonetesPct,
      ...d.menosVeiculosPorMil,
      ...d.crescimento,
      ...d.menorCrescimento,
      ...d.eletricos,
      ...d.diesel,
      ...d.gnv,
      ...d.flex,
      ...d.etanol,
      ...d.gasolina,
      ...d.altaPotencia,
      ...d.potenciaAcima500,
      ...d.potencia301a500,
      ...d.potencia201a300,
      ...d.potencia151a200,
      ...d.potencia126a150,
      ...d.potencia101a125,
      ...d.potencia76a100,
      ...d.potencia51a75,
      ...d.potencia21a50,
      ...d.potenciaAte20,
      ...d.colecao,
      ...d.carga,
      ...d.misto,
      ...d.tracao,
      ...d.especial,
      ...d.corrida,
      ...d.passageiro,
      ...d.alienacaoFiduciaria,
      ...d.restricaoJudicial,
      ...d.restricaoRouboFurto,
      ...d.semRestricao,
      ...d.beneficioTributario,
      ...d.arrendamento,
      ...d.restricaoAdministrativa,
      ...d.reservaDeDominio,
      ...d.penhor,
      ...d.baixaAlienacaoJudicial,
      ...d.brancos,
      ...d.pretos,
      ...d.prata,
      ...d.vermelhos,
      ...d.cinza,
      ...d.azul,
      ...d.verde,
      ...d.amarelo,
      ...d.marrom,
      ...d.laranja,
      ...d.bege,
      ...d.dourada,
      ...d.roxa,
      ...d.rosa,
      ...d.grena,
      ...d.fantasia,
      ...d.pesados,
      ...d.eixos2,
      ...d.eixos1,
      ...d.eixos3,
      ...d.eixos4,
      ...d.eixos5OuMais,
    ]) {
      expect(l.uf).toBe("PR");
    }
    // Marcas/modelos e dimensões nacionais não mudam com o recorte.
    expect(d.marcas.length).toBe(3);
    expect(d.corPredominante?.slug).toBe("branca");
  });

  it("filtra por região (Nordeste)", () => {
    const d = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    const ufsNe = new Set([
      "AL",
      "BA",
      "CE",
      "MA",
      "PB",
      "PE",
      "PI",
      "RN",
      "SE",
    ]);
    expect(ufsNe.has(d.maiorFrota!.uf)).toBe(true);
    for (const l of d.autosPorMil) expect(ufsNe.has(l.uf)).toBe(true);
    expect(d.autosPorMil.length).toBeGreaterThan(0);
    for (const l of [
      ...d.autosPct,
      ...d.caminhoesPorMil,
      ...d.caminhoesPct,
      ...d.onibusPorMil,
      ...d.onibusPct,
      ...d.caminhonetesPorMil,
      ...d.caminhonetesPct,
      ...d.menosVeiculosPorMil,
      ...d.altaPotencia,
      ...d.potenciaAcima500,
      ...d.potencia301a500,
      ...d.potencia201a300,
      ...d.potencia151a200,
      ...d.potencia126a150,
      ...d.potencia101a125,
      ...d.potencia76a100,
      ...d.potencia51a75,
      ...d.potencia21a50,
      ...d.potenciaAte20,
      ...d.colecao,
      ...d.carga,
      ...d.misto,
      ...d.tracao,
      ...d.especial,
      ...d.corrida,
      ...d.passageiro,
      ...d.alienacaoFiduciaria,
      ...d.restricaoJudicial,
      ...d.restricaoRouboFurto,
      ...d.semRestricao,
      ...d.beneficioTributario,
      ...d.arrendamento,
      ...d.restricaoAdministrativa,
      ...d.reservaDeDominio,
      ...d.penhor,
      ...d.baixaAlienacaoJudicial,
      ...d.brancos,
      ...d.pretos,
      ...d.prata,
      ...d.vermelhos,
      ...d.cinza,
      ...d.azul,
      ...d.verde,
      ...d.amarelo,
      ...d.marrom,
      ...d.laranja,
      ...d.bege,
      ...d.dourada,
      ...d.roxa,
      ...d.rosa,
      ...d.grena,
      ...d.fantasia,
      ...d.pesados,
      ...d.eixos2,
      ...d.eixos1,
      ...d.eixos3,
      ...d.eixos4,
      ...d.eixos5OuMais,
    ]) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("UF pequena (DF/RR) não quebra com poucos municípios ≥ 50 mil", () => {
    for (const uf of ["DF", "RR", "AP", "AC"] as const) {
      const d = montarDestaques(dados, extras, { regiao: null, uf });
      expect(d.maiorFrota?.uf).toBe(uf);
      expect(d.menorFrota?.uf).toBe(uf);
      expect(d.autosPorMil.length).toBeLessThanOrEqual(3);
      for (const l of d.autosPorMil) {
        expect(l.uf).toBe(uf);
        expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      }
      // Sem throw; listas curtas ou vazias são válidas.
      expect(Array.isArray(d.autosPct)).toBe(true);
      expect(Array.isArray(d.motosPorMil)).toBe(true);
      expect(Array.isArray(d.caminhoesPorMil)).toBe(true);
      expect(Array.isArray(d.caminhoesPct)).toBe(true);
      expect(Array.isArray(d.onibusPorMil)).toBe(true);
      expect(Array.isArray(d.onibusPct)).toBe(true);
      expect(Array.isArray(d.caminhonetesPorMil)).toBe(true);
      expect(Array.isArray(d.caminhonetesPct)).toBe(true);
      expect(Array.isArray(d.menosVeiculosPorMil)).toBe(true);
      expect(Array.isArray(d.crescimento)).toBe(true);
      expect(Array.isArray(d.menorCrescimento)).toBe(true);
      expect(Array.isArray(d.eletricos)).toBe(true);
      expect(Array.isArray(d.diesel)).toBe(true);
      expect(Array.isArray(d.gnv)).toBe(true);
      expect(Array.isArray(d.flex)).toBe(true);
      expect(Array.isArray(d.etanol)).toBe(true);
      expect(Array.isArray(d.gasolina)).toBe(true);
      expect(Array.isArray(d.altaPotencia)).toBe(true);
      expect(Array.isArray(d.potenciaAcima500)).toBe(true);
      expect(Array.isArray(d.potencia301a500)).toBe(true);
      expect(Array.isArray(d.potencia201a300)).toBe(true);
      expect(Array.isArray(d.potencia151a200)).toBe(true);
      expect(Array.isArray(d.potencia126a150)).toBe(true);
      expect(Array.isArray(d.potencia101a125)).toBe(true);
      expect(Array.isArray(d.potencia76a100)).toBe(true);
      expect(Array.isArray(d.potencia51a75)).toBe(true);
      expect(Array.isArray(d.potencia21a50)).toBe(true);
      expect(Array.isArray(d.potenciaAte20)).toBe(true);
      expect(Array.isArray(d.colecao)).toBe(true);
      expect(Array.isArray(d.carga)).toBe(true);
      expect(Array.isArray(d.misto)).toBe(true);
      expect(Array.isArray(d.tracao)).toBe(true);
      expect(Array.isArray(d.especial)).toBe(true);
      expect(Array.isArray(d.corrida)).toBe(true);
      expect(Array.isArray(d.passageiro)).toBe(true);
      expect(Array.isArray(d.alienacaoFiduciaria)).toBe(true);
      expect(Array.isArray(d.restricaoJudicial)).toBe(true);
      expect(Array.isArray(d.restricaoRouboFurto)).toBe(true);
      expect(Array.isArray(d.semRestricao)).toBe(true);
      expect(Array.isArray(d.beneficioTributario)).toBe(true);
      expect(Array.isArray(d.arrendamento)).toBe(true);
      expect(Array.isArray(d.restricaoAdministrativa)).toBe(true);
      expect(Array.isArray(d.reservaDeDominio)).toBe(true);
      expect(Array.isArray(d.penhor)).toBe(true);
      expect(Array.isArray(d.baixaAlienacaoJudicial)).toBe(true);
      expect(Array.isArray(d.brancos)).toBe(true);
      expect(Array.isArray(d.pretos)).toBe(true);
      expect(Array.isArray(d.prata)).toBe(true);
      expect(Array.isArray(d.vermelhos)).toBe(true);
      expect(Array.isArray(d.cinza)).toBe(true);
      expect(Array.isArray(d.azul)).toBe(true);
      expect(Array.isArray(d.verde)).toBe(true);
      expect(Array.isArray(d.amarelo)).toBe(true);
      expect(Array.isArray(d.marrom)).toBe(true);
      expect(Array.isArray(d.laranja)).toBe(true);
      expect(Array.isArray(d.bege)).toBe(true);
      expect(Array.isArray(d.dourada)).toBe(true);
      expect(Array.isArray(d.roxa)).toBe(true);
      expect(Array.isArray(d.rosa)).toBe(true);
      expect(Array.isArray(d.grena)).toBe(true);
      expect(Array.isArray(d.fantasia)).toBe(true);
      expect(Array.isArray(d.pesados)).toBe(true);
      expect(Array.isArray(d.eixos2)).toBe(true);
      expect(Array.isArray(d.eixos1)).toBe(true);
      expect(Array.isArray(d.eixos3)).toBe(true);
      expect(Array.isArray(d.eixos4)).toBe(true);
      expect(Array.isArray(d.eixos5OuMais)).toBe(true);
    }
  });

  it("links de ranking preservam o recorte", () => {
    const filtro = { regiao: null, uf: "PR" as const };
    expect(
      hashRankingMunicipios({
        indicador: "automoveis-por-mil",
        tipo: "TOTAL",
        regiao: filtro.regiao,
        uf: filtro.uf,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toContain("uf=pr");
    expect(
      hashRankingMunicipios({
        indicador: "crescimento",
        tipo: "TOTAL",
        regiao: "nordeste",
        uf: null,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toContain("regiao=nordeste");
    expect(
      hashRankingMunicipios({
        indicador: "crescimento",
        tipo: "TOTAL",
        regiao: filtro.regiao,
        uf: filtro.uf,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: true },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?indicador=crescimento&uf=pr&pop=50000&ord=valor-asc",
    );
    expect(
      hashRankingMunicipios({
        indicador: "por-mil",
        tipo: "CAMINHAO",
        regiao: filtro.regiao,
        uf: filtro.uf,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?tipo=caminhao&indicador=por-mil&uf=pr&pop=50000",
    );
    expect(
      hashRankingMunicipios({
        indicador: "tipo-pct",
        tipo: "CAMINHAO",
        regiao: "centro-oeste",
        uf: null,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct&regiao=centro-oeste&pop=50000",
    );
    expect(
      hashRankingMunicipios({
        indicador: "por-mil",
        tipo: "ONIBUS",
        regiao: filtro.regiao,
        uf: filtro.uf,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?tipo=onibus&indicador=por-mil&uf=pr&pop=50000",
    );
    expect(
      hashRankingMunicipios({
        indicador: "tipo-pct",
        tipo: "ONIBUS",
        regiao: "sudeste",
        uf: null,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?tipo=onibus&indicador=tipo-pct&regiao=sudeste&pop=50000",
    );
    expect(
      hashRankingMunicipios({
        indicador: "por-mil",
        tipo: "CAMINHONETE",
        regiao: filtro.regiao,
        uf: filtro.uf,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=por-mil&uf=pr&pop=50000",
    );
    expect(
      hashRankingMunicipios({
        indicador: "tipo-pct",
        tipo: "CAMINHONETE",
        regiao: "centro-oeste",
        uf: null,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&regiao=centro-oeste&pop=50000",
    );
    expect(
      hashRankingMunicipios({
        indicador: "tipo-pct",
        tipo: "AUTOMOVEL",
        regiao: filtro.regiao,
        uf: filtro.uf,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?tipo=automovel&indicador=tipo-pct&uf=pr&pop=50000",
    );
    expect(
      hashRankingMunicipios({
        indicador: "por-mil",
        tipo: "TOTAL",
        regiao: filtro.regiao,
        uf: filtro.uf,
        pop: POP_MINIMA_DESTAQUES,
        porte: "",
        ordem: { coluna: "valor", crescente: true },
        q: "",
      }),
    ).toBe(
      "#/ranking/municipios?indicador=por-mil&uf=pr&pop=50000&ord=valor-asc",
    );
  });
});

describe("maior e menor frota", () => {
  it("São Paulo tem a maior frota e Afuá a menor", () => {
    const d = montarDestaques(dados);
    expect(d.maiorFrota?.codigo).toBe("3550308");
    expect(d.maiorFrota?.nome).toBe("São Paulo");
    expect(d.maiorFrota?.valor).toBeGreaterThan(10_000_000);
    expect(d.menorFrota?.codigo).toBe("1500305");
    expect(d.menorFrota?.nome).toBe("Afuá");
    expect(d.menorFrota!.valor).toBeLessThan(d.maiorFrota!.valor);
  });
});

describe("densidade com piso de 50 mil habitantes", () => {
  it("só inclui municípios com população ≥ 50.000", () => {
    for (const ind of ["automoveis-por-mil", "motocicletas-por-mil"] as const) {
      const top = topDoRanking(dados, ind, POP_MINIMA_DESTAQUES, 3);
      expect(top.length).toBe(3);
      for (const l of top) {
        expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
        expect(l.valor).toBeGreaterThan(0);
      }
      for (let i = 1; i < top.length; i++)
        expect(top[i - 1]!.valor).toBeGreaterThanOrEqual(top[i]!.valor);
    }
  });

  it("aponta o líder geral de autos se for cidade menor que 50 mil", () => {
    const d = montarDestaques(dados);
    expect(d.autosPorMil.length).toBe(3);
    const geral = liderGeralMenorQuePiso(
      dados,
      "automoveis-por-mil",
      POP_MINIMA_DESTAQUES,
      d.autosPorMil[0]!,
    );
    expect(d.autosPorMilGeral).toEqual(geral);
    if (geral) {
      expect(geral.populacao).toBeLessThan(POP_MINIMA_DESTAQUES);
      expect(geral.valor).toBeGreaterThanOrEqual(d.autosPorMil[0]!.valor);
      expect(geral.codigo).not.toBe(d.autosPorMil[0]!.codigo);
    }
  });

  it("maior fatia de automóveis: top 3 com ≥ 50 mil e contagem absoluta", () => {
    const d = montarDestaques(dados);
    expect(d.autosPct.length).toBe(3);
    expect(new Set(d.autosPct.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.autosPct) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
      expect(l.absoluto).toBeGreaterThan(0);
      expect(l.absoluto!).toBeLessThanOrEqual(l.total);
      expect(l.absolutoRotulo).toBe("automóveis");
      expect(l.valor).toBeCloseTo((l.absoluto! / l.total) * 100, 6);
    }
    for (let i = 1; i < d.autosPct.length; i++)
      expect(d.autosPct[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.autosPct[i]!.valor,
      );
  });

  it("menos veículos por 1.000 hab.: top 3 ascendente, ≥ 50 mil, frota e pop. > 0", () => {
    const d = montarDestaques(dados);
    expect(d.menosVeiculosPorMil.length).toBe(3);
    expect(new Set(d.menosVeiculosPorMil.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.menosVeiculosPorMil) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.populacao).toBeGreaterThan(0);
      expect(l.total).toBeGreaterThan(0);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeCloseTo((l.total / l.populacao) * 1000, 6);
    }
    for (let i = 1; i < d.menosVeiculosPorMil.length; i++)
      expect(d.menosVeiculosPorMil[i - 1]!.valor).toBeLessThanOrEqual(
        d.menosVeiculosPorMil[i]!.valor,
      );
  });

  it("motos por mil: top 3 estáveis e filtrados", () => {
    const d = montarDestaques(dados);
    expect(d.motosPorMil.length).toBe(3);
    expect(new Set(d.motosPorMil.map((m) => m.codigo)).size).toBe(3);
  });

  it("maior fatia de motocicletas: top 3 com ≥ 50 mil e contagem absoluta", () => {
    const d = montarDestaques(dados);
    expect(d.motosPct.length).toBe(3);
    expect(new Set(d.motosPct.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.motosPct) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
      expect(l.absoluto).toBeGreaterThan(0);
      expect(l.absoluto!).toBeLessThanOrEqual(l.total);
      expect(l.absolutoRotulo).toBe("motos");
      expect(l.valor).toBeCloseTo((l.absoluto! / l.total) * 100, 6);
    }
    for (let i = 1; i < d.motosPct.length; i++)
      expect(d.motosPct[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.motosPct[i]!.valor,
      );
  });

  it("caminhões por mil: top 3 estáveis e filtrados (≥ 50 mil)", () => {
    const d = montarDestaques(dados);
    expect(d.caminhoesPorMil.length).toBe(3);
    expect(new Set(d.caminhoesPorMil.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.caminhoesPorMil) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
    }
    for (let i = 1; i < d.caminhoesPorMil.length; i++)
      expect(d.caminhoesPorMil[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.caminhoesPorMil[i]!.valor,
      );
  });

  it("maior fatia de caminhões: top 3 com ≥ 50 mil e contagem absoluta", () => {
    const d = montarDestaques(dados);
    expect(d.caminhoesPct.length).toBe(3);
    expect(new Set(d.caminhoesPct.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.caminhoesPct) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
      expect(l.absoluto).toBeGreaterThan(0);
      expect(l.absoluto!).toBeLessThanOrEqual(l.total);
      expect(l.absolutoRotulo).toBe("caminhões");
      expect(l.valor).toBeCloseTo((l.absoluto! / l.total) * 100, 6);
    }
    for (let i = 1; i < d.caminhoesPct.length; i++)
      expect(d.caminhoesPct[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.caminhoesPct[i]!.valor,
      );
  });

  it("ônibus por mil: top 3 estáveis e filtrados (≥ 50 mil)", () => {
    const d = montarDestaques(dados);
    expect(d.onibusPorMil.length).toBe(3);
    expect(new Set(d.onibusPorMil.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.onibusPorMil) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
    }
    for (let i = 1; i < d.onibusPorMil.length; i++)
      expect(d.onibusPorMil[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.onibusPorMil[i]!.valor,
      );
  });

  it("maior fatia de ônibus: top 3 com ≥ 50 mil e contagem absoluta", () => {
    const d = montarDestaques(dados);
    expect(d.onibusPct.length).toBe(3);
    expect(new Set(d.onibusPct.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.onibusPct) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
      expect(l.absoluto).toBeGreaterThan(0);
      expect(l.absoluto!).toBeLessThanOrEqual(l.total);
      expect(l.absolutoRotulo).toBe("ônibus");
      expect(l.valor).toBeCloseTo((l.absoluto! / l.total) * 100, 6);
    }
    for (let i = 1; i < d.onibusPct.length; i++)
      expect(d.onibusPct[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.onibusPct[i]!.valor,
      );
  });

  it("caminhonetes por mil: top 3 estáveis e filtrados (≥ 50 mil)", () => {
    const d = montarDestaques(dados);
    expect(d.caminhonetesPorMil.length).toBe(3);
    expect(new Set(d.caminhonetesPorMil.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.caminhonetesPorMil) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
    }
    for (let i = 1; i < d.caminhonetesPorMil.length; i++)
      expect(d.caminhonetesPorMil[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.caminhonetesPorMil[i]!.valor,
      );
  });

  it("maior fatia de caminhonetes: top 3 com ≥ 50 mil e contagem absoluta", () => {
    const d = montarDestaques(dados);
    expect(d.caminhonetesPct.length).toBe(3);
    expect(new Set(d.caminhonetesPct.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.caminhonetesPct) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
      expect(l.absoluto).toBeGreaterThan(0);
      expect(l.absoluto!).toBeLessThanOrEqual(l.total);
      expect(l.absolutoRotulo).toBe("caminhonetes");
      expect(l.valor).toBeCloseTo((l.absoluto! / l.total) * 100, 6);
    }
    for (let i = 1; i < d.caminhonetesPct.length; i++)
      expect(d.caminhonetesPct[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.caminhonetesPct[i]!.valor,
      );
  });
});

describe("crescimento e elétricos", () => {
  it("crescimento 2013→2026 entre cidades ≥ 50 mil", () => {
    const d = montarDestaques(dados, extras);
    expect(d.crescimento.length).toBe(3);
    for (const l of d.crescimento) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).not.toBeNull();
    }
    for (let i = 1; i < d.crescimento.length; i++)
      expect(d.crescimento[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.crescimento[i]!.valor,
      );
  });

  it("menor crescimento 2013→2026: ascendente, ≥ 50 mil, frota inicial > 0", () => {
    const d = montarDestaques(dados, extras);
    expect(d.menorCrescimento.length).toBe(3);
    expect(new Set(d.menorCrescimento.map((m) => m.codigo)).size).toBe(3);
    for (const l of d.menorCrescimento) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).not.toBeNull();
    }
    for (let i = 1; i < d.menorCrescimento.length; i++)
      expect(d.menorCrescimento[i - 1]!.valor).toBeLessThanOrEqual(
        d.menorCrescimento[i]!.valor,
      );
    // O 1º do menor ≤ o último do maior (extremos opostos do ranking).
    expect(d.menorCrescimento[0]!.valor).toBeLessThanOrEqual(
      d.crescimento[d.crescimento.length - 1]!.valor,
    );
  });

  it("sem histórico, crescimento e menor crescimento ficam vazios", () => {
    const d = montarDestaques(dados, {});
    expect(d.crescimento).toEqual([]);
    expect(d.menorCrescimento).toEqual([]);
  });

  it("menor-crescimento pertence a frota-motorizacao e responde a ?tema=", () => {
    expect(cartaoPertenceAoTema("menor-crescimento", "frota-motorizacao")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("menor-crescimento", "combustivel")).toBe(
      false,
    );
    const ids = filtrarCartoesPorTema("frota-motorizacao").map((c) => c.id);
    expect(ids).toContain("crescimento");
    expect(ids).toContain("menor-crescimento");
  });

  it("elétricos e híbridos entre cidades ≥ 50 mil", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eletricos.length).toBe(3);
    for (const l of d.eletricos) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
  });

  it("sem combustível, elétricos fica vazio", () => {
    expect(montarDestaques(dados, { historico }).eletricos).toEqual([]);
  });

  it("diesel (%) entre cidades ≥ 50 mil, só slug diesel", () => {
    const d = montarDestaques(dados, extras);
    expect(d.diesel.length).toBe(3);
    for (const l of d.diesel) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.diesel.length; i++)
      expect(d.diesel[i - 1]!.valor).toBeGreaterThanOrEqual(d.diesel[i]!.valor);
    // Confere com o helper puro (mesmo mapa já carregado).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL,
      3,
    );
    expect(d.diesel.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));
  });

  it("GNV (%) entre cidades ≥ 50 mil, soma das categorias GNV", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gnv.length).toBe(3);
    for (const l of d.gnv) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gnv.length; i++)
      expect(d.gnv[i - 1]!.valor).toBeGreaterThanOrEqual(d.gnv[i]!.valor);
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GNV,
      3,
    );
    expect(d.gnv.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));
  });

  it("diesel e GNV respeitam recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.diesel.length).toBeGreaterThan(0);
    expect(pr.gnv.length).toBeGreaterThan(0);
    for (const l of [...pr.diesel, ...pr.gnv]) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.diesel.length).toBeGreaterThan(0);
    expect(ne.gnv.length).toBeGreaterThan(0);
    for (const l of [...ne.diesel, ...ne.gnv]) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, diesel e GNV ficam vazios", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.diesel).toEqual([]);
    expect(d.gnv).toEqual([]);
  });

  it("flex (%) entre cidades ≥ 50 mil, só slug alcool-gasolina", () => {
    const d = montarDestaques(dados, extras);
    expect(d.flex.length).toBe(3);
    for (const l of d.flex) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.flex.length; i++)
      expect(d.flex[i - 1]!.valor).toBeGreaterThanOrEqual(d.flex[i]!.valor);
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_FLEX,
      3,
    );
    expect(d.flex.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iFlex = categoriasComb.indexOf(SLUG_FLEX);
    expect(iFlex).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iFlex] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_FLEX,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("etanol (%) entre cidades ≥ 50 mil, só slug alcool", () => {
    const d = montarDestaques(dados, extras);
    expect(d.etanol.length).toBe(3);
    for (const l of d.etanol) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.etanol.length; i++)
      expect(d.etanol[i - 1]!.valor).toBeGreaterThanOrEqual(d.etanol[i]!.valor);
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ETANOL,
      3,
    );
    expect(d.etanol.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iEtanol = categoriasComb.indexOf(SLUG_ETANOL);
    expect(iEtanol).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iEtanol] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_ETANOL,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("gasolina (%) entre cidades ≥ 50 mil, só slug gasolina", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gasolina.length).toBe(3);
    for (const l of d.gasolina) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gasolina.length; i++)
      expect(d.gasolina[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.gasolina[i]!.valor,
      );
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA,
      3,
    );
    expect(d.gasolina.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iGasolina = categoriasComb.indexOf(SLUG_GASOLINA);
    expect(iGasolina).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iGasolina] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("flex, etanol e gasolina respeitam recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.flex.length).toBeGreaterThan(0);
    expect(pr.etanol.length).toBeGreaterThan(0);
    expect(pr.gasolina.length).toBeGreaterThan(0);
    for (const l of [...pr.flex, ...pr.etanol, ...pr.gasolina]) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.flex.length).toBeGreaterThan(0);
    expect(ne.etanol.length).toBeGreaterThan(0);
    expect(ne.gasolina.length).toBeGreaterThan(0);
    for (const l of [...ne.flex, ...ne.etanol, ...ne.gasolina]) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, flex, etanol e gasolina ficam vazios", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.flex).toEqual([]);
    expect(d.etanol).toEqual([]);
    expect(d.gasolina).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top flex/etanol/gasolina", () => {
    const fl = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_FLEX,
      20,
    );
    const et = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ETANOL,
      20,
    );
    const ga = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA,
      20,
    );
    for (const l of [...fl, ...et, ...ga]) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });
});

describe("cartão híbridos gasolina/elétrico (%)", () => {
  it("slug e rótulo gasolina-eletrico no meta.json", () => {
    expect(SLUG_GASOLINA_ELETRICO).toBe("gasolina-eletrico");
    expect(SLUGS_GASOLINA_ELETRICO).toEqual([SLUG_GASOLINA_ELETRICO]);
    expect(categoriasComb).toContain(SLUG_GASOLINA_ELETRICO);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_GASOLINA_ELETRICO,
      )?.rotulo,
    ).toBe("Gasolina / Elétrico (híbrido)");
  });

  it("gasolina/elétrico (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gasolinaEletrico.length).toBe(3);
    for (const l of d.gasolinaEletrico) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gasolinaEletrico.length; i++)
      expect(d.gasolinaEletrico[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.gasolinaEletrico[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_ELETRICO,
      3,
    );
    expect(d.gasolinaEletrico.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = gasolina-eletrico / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iHibrido = categoriasComb.indexOf(SLUG_GASOLINA_ELETRICO);
    expect(iHibrido).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iHibrido] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_ELETRICO,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("gasolina/elétrico respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.gasolinaEletrico.length).toBeGreaterThan(0);
    for (const l of pr.gasolinaEletrico) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.gasolinaEletrico.length).toBeGreaterThan(0);
    for (const l of ne.gasolinaEletrico) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, gasolina/elétrico fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.gasolinaEletrico).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top gasolina/elétrico", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_ELETRICO,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão gasolina/elétrico entra em combustivel depois de gasolina e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("gasolina-eletrico", "combustivel")).toBe(true);
    expect(cartaoPertenceAoTema("gasolina-eletrico", "perfil-restricoes")).toBe(
      false,
    );
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gasolina-eletrico")).toBe(ids.indexOf("gasolina") + 1);

    const d = montarDestaques(dados, extras);
    for (const q of [
      "hibrido",
      "híbrido",
      "hibridos",
      "híbridos",
      "gasolina eletrico",
      "gasolina elétrico",
      "gasolina/eletrico",
      "gasolina/elétrico",
      "hev",
      "eletrificado",
      "eletrificados",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "gasolina-eletrico",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gasolina-eletrico",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gasolina-eletrico"].titulo).toBe(
      "Mais veículos híbridos gasolina/elétrico (%)",
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gasolina-eletrico (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gasolina-eletrico"');
    expect(pagina).toContain(
      'titulo: "Mais veículos híbridos gasolina/elétrico (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_ELETRICO, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "gasolina-eletrico", gasolinaEletrico)',
    );
    expect(pagina.indexOf('seTema(tema, "gasolina-eletrico"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "gasolina", gasolina)'),
    );
    expect(pagina.indexOf('seTema(tema, "gasolina-eletrico"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'),
    );

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_ELETRICO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-eletrico&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_ELETRICO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-eletrico&metrica=pct&uf=SP",
    );
  });
});

describe("cartão híbridos flex (%)", () => {
  it("slug e rótulo gasolina-alcool-eletrico no meta.json", () => {
    expect(SLUG_GASOLINA_ALCOOL_ELETRICO).toBe("gasolina-alcool-eletrico");
    expect(SLUGS_GASOLINA_ALCOOL_ELETRICO).toEqual([
      SLUG_GASOLINA_ALCOOL_ELETRICO,
    ]);
    expect(categoriasComb).toContain(SLUG_GASOLINA_ALCOOL_ELETRICO);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_GASOLINA_ALCOOL_ELETRICO,
      )?.rotulo,
    ).toBe("Gasolina / Álcool / Elétrico (híbrido flex)");
  });

  it("híbrido flex (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gasolinaAlcoolEletrico.length).toBe(3);
    for (const l of d.gasolinaAlcoolEletrico) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gasolinaAlcoolEletrico.length; i++)
      expect(d.gasolinaAlcoolEletrico[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.gasolinaAlcoolEletrico[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gasolina-eletrico).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_ALCOOL_ELETRICO,
      3,
    );
    expect(d.gasolinaAlcoolEletrico.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = gasolina-alcool-eletrico / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iHibrido = categoriasComb.indexOf(SLUG_GASOLINA_ALCOOL_ELETRICO);
    expect(iHibrido).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iHibrido] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_ALCOOL_ELETRICO,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("híbrido flex respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.gasolinaAlcoolEletrico.length).toBeGreaterThan(0);
    for (const l of pr.gasolinaAlcoolEletrico) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.gasolinaAlcoolEletrico.length).toBeGreaterThan(0);
    for (const l of ne.gasolinaAlcoolEletrico) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, híbrido flex fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.gasolinaAlcoolEletrico).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top híbrido flex", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_ALCOOL_ELETRICO,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão híbrido flex entra em combustivel depois de gasolina-eletrico e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("gasolina-alcool-eletrico", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema("gasolina-alcool-eletrico", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gasolina-alcool-eletrico")).toBe(
      ids.indexOf("gasolina-eletrico") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "hibrido flex",
      "híbrido flex",
      "hibridos flex",
      "híbridos flex",
      "gasolina alcool eletrico",
      "gasolina álcool elétrico",
      "flex eletrico",
      "flex elétrico",
      "hibrido",
      "híbrido",
      "etanol eletrico",
      "etanol elétrico",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "gasolina-alcool-eletrico",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gasolina-alcool-eletrico",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gasolina-alcool-eletrico"].titulo).toBe(
      "Mais veículos híbridos flex (%)",
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gasolina-alcool-eletrico (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gasolina-alcool-eletrico"');
    expect(pagina).toContain('titulo: "Mais veículos híbridos flex (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_ALCOOL_ELETRICO, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "gasolina-alcool-eletrico", gasolinaAlcoolEletrico)',
    );
    expect(
      pagina.indexOf('seTema(tema, "gasolina-alcool-eletrico"'),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "gasolina-eletrico", gasolinaEletrico)'),
    );
    expect(
      pagina.indexOf('seTema(tema, "gasolina-alcool-eletrico"'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_ALCOOL_ELETRICO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-alcool-eletrico&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_ALCOOL_ELETRICO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-alcool-eletrico&metrica=pct&uf=SP",
    );
  });
});

describe("cartão híbridos plug-in (%)", () => {
  it("slug e rótulo hibrido-plug-in no meta.json", () => {
    expect(SLUG_HIBRIDO_PLUG_IN).toBe("hibrido-plug-in");
    expect(SLUGS_HIBRIDO_PLUG_IN).toEqual([SLUG_HIBRIDO_PLUG_IN]);
    expect(categoriasComb).toContain(SLUG_HIBRIDO_PLUG_IN);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_HIBRIDO_PLUG_IN,
      )?.rotulo,
    ).toBe("Híbrido plug-in");
  });

  it("híbrido plug-in (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.hibridoPlugIn.length).toBe(3);
    for (const l of d.hibridoPlugIn) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.hibridoPlugIn.length; i++)
      expect(d.hibridoPlugIn[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.hibridoPlugIn[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gasolina-eletrico).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO_PLUG_IN,
      3,
    );
    expect(d.hibridoPlugIn.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = hibrido-plug-in / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iHibrido = categoriasComb.indexOf(SLUG_HIBRIDO_PLUG_IN);
    expect(iHibrido).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iHibrido] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO_PLUG_IN,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("híbrido plug-in respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.hibridoPlugIn.length).toBeGreaterThan(0);
    for (const l of pr.hibridoPlugIn) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.hibridoPlugIn.length).toBeGreaterThan(0);
    for (const l of ne.hibridoPlugIn) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, híbrido plug-in fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.hibridoPlugIn).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top híbrido plug-in", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO_PLUG_IN,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão híbrido plug-in entra em combustivel depois de gasolina-alcool-eletrico e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("hibrido-plug-in", "combustivel")).toBe(true);
    expect(cartaoPertenceAoTema("hibrido-plug-in", "perfil-restricoes")).toBe(
      false,
    );
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("hibrido-plug-in")).toBe(
      ids.indexOf("gasolina-alcool-eletrico") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "hibrido plug-in",
      "híbrido plug-in",
      "hibrido plugin",
      "híbrido plugin",
      "plug-in",
      "plugin",
      "phev",
      "hibrido",
      "híbrido",
      "hibridos",
      "híbridos",
      "eletrificado",
      "eletrificados",
      "recarregavel",
      "recarregável",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "hibrido-plug-in",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "hibrido-plug-in",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["hibrido-plug-in"].titulo).toBe(
      "Mais veículos híbridos plug-in (%)",
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/hibrido-plug-in (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "hibrido-plug-in"');
    expect(pagina).toContain('titulo: "Mais veículos híbridos plug-in (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_HIBRIDO_PLUG_IN, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "hibrido-plug-in", hibridoPlugIn)');
    expect(pagina.indexOf('seTema(tema, "hibrido-plug-in"')).toBeGreaterThan(
      pagina.indexOf(
        'seTema(tema, "gasolina-alcool-eletrico", gasolinaAlcoolEletrico)',
      ),
    );
    expect(pagina.indexOf('seTema(tema, "hibrido-plug-in"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'),
    );

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_HIBRIDO_PLUG_IN,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=hibrido-plug-in&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_HIBRIDO_PLUG_IN,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=hibrido-plug-in&metrica=pct&uf=SP",
    );
  });
});

describe("cartão flex + GNV (%)", () => {
  it("slug e rótulo gasolina-alcool-gas-natural no meta.json", () => {
    expect(SLUG_FLEX_GNV).toBe("gasolina-alcool-gas-natural");
    expect(SLUGS_FLEX_GNV).toEqual([SLUG_FLEX_GNV]);
    expect(categoriasComb).toContain(SLUG_FLEX_GNV);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_FLEX_GNV,
      )?.rotulo,
    ).toBe("Gasolina / Álcool / Gás natural (flex + GNV)");
  });

  it("flex + GNV (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.flexGnv.length).toBe(3);
    for (const l of d.flexGnv) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.flexGnv.length; i++)
      expect(d.flexGnv[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.flexGnv[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gasolina-eletrico).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_FLEX_GNV,
      3,
    );
    expect(d.flexGnv.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // São Paulo: % = gasolina-alcool-gas-natural / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iFlexGnv = categoriasComb.indexOf(SLUG_FLEX_GNV);
    expect(iFlexGnv).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iFlexGnv] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_FLEX_GNV,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("flex + GNV respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.flexGnv.length).toBeGreaterThan(0);
    for (const l of pr.flexGnv) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.flexGnv.length).toBeGreaterThan(0);
    for (const l of ne.flexGnv) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, flex + GNV fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.flexGnv).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top flex + GNV", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_FLEX_GNV,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão flex + GNV entra em combustivel depois de hibrido-plug-in e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("gasolina-alcool-gas-natural", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema("gasolina-alcool-gas-natural", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gasolina-alcool-gas-natural")).toBe(
      ids.indexOf("hibrido-plug-in") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "flex gnv",
      "flex + gnv",
      "trifuel",
      "tri-fuel",
      "tetrafuel",
      "gasolina alcool gas natural",
      "gasolina álcool gás natural",
      "gnv flex",
      "gas natural flex",
      "gás natural flex",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "gasolina-alcool-gas-natural",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gasolina-alcool-gas-natural",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gasolina-alcool-gas-natural"].titulo).toBe(
      "Mais veículos flex + GNV (%)",
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gasolina-alcool-gas-natural (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gasolina-alcool-gas-natural"');
    expect(pagina).toContain('titulo: "Mais veículos flex + GNV (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_FLEX_GNV, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "gasolina-alcool-gas-natural", flexGnv)',
    );
    expect(
      pagina.indexOf('seTema(tema, "gasolina-alcool-gas-natural"'),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "hibrido-plug-in", hibridoPlugIn)'),
    );
    expect(
      pagina.indexOf('seTema(tema, "gasolina-alcool-gas-natural"'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_FLEX_GNV,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-alcool-gas-natural&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_FLEX_GNV,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-alcool-gas-natural&metrica=pct&uf=SP",
    );
  });
});

describe("cartão gasolina + GNV (%)", () => {
  it("slug e rótulo gasolina-gas-natural-veicular no meta.json", () => {
    expect(SLUG_GASOLINA_GNV).toBe("gasolina-gas-natural-veicular");
    expect(SLUGS_GASOLINA_GNV).toEqual([SLUG_GASOLINA_GNV]);
    expect(categoriasComb).toContain(SLUG_GASOLINA_GNV);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_GASOLINA_GNV,
      )?.rotulo,
    ).toBe("Gasolina / Gás natural veicular (GNV)");
  });

  it("gasolina + GNV (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gasolinaGnv.length).toBe(3);
    for (const l of d.gasolinaGnv) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gasolinaGnv.length; i++)
      expect(d.gasolinaGnv[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.gasolinaGnv[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gasolina-eletrico).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_GNV,
      3,
    );
    expect(d.gasolinaGnv.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = gasolina-gas-natural-veicular / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iGasolinaGnv = categoriasComb.indexOf(SLUG_GASOLINA_GNV);
    expect(iGasolinaGnv).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iGasolinaGnv] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_GNV,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("gasolina + GNV respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.gasolinaGnv.length).toBeGreaterThan(0);
    for (const l of pr.gasolinaGnv) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.gasolinaGnv.length).toBeGreaterThan(0);
    for (const l of ne.gasolinaGnv) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, gasolina + GNV fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.gasolinaGnv).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top gasolina + GNV", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_GNV,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão gasolina + GNV entra em combustivel depois de gasolina-alcool-gas-natural e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("gasolina-gas-natural-veicular", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema(
        "gasolina-gas-natural-veicular",
        "perfil-restricoes",
      ),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gasolina-gas-natural-veicular")).toBe(
      ids.indexOf("gasolina-alcool-gas-natural") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "gasolina gnv",
      "gasolina + gnv",
      "gasolina/gnv",
      "gnv gasolina",
      "gasolina gas natural",
      "gasolina gás natural",
      "gasolina gas natural veicular",
      "gasolina gás natural veicular",
      "bicombustivel gnv",
      "bicombustível gnv",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "gasolina-gas-natural-veicular",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gasolina-gas-natural-veicular",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gasolina-gas-natural-veicular"].titulo).toBe(
      "Mais veículos gasolina + GNV (%)",
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gasolina-gas-natural-veicular (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gasolina-gas-natural-veicular"');
    expect(pagina).toContain('titulo: "Mais veículos gasolina + GNV (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_GNV, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "gasolina-gas-natural-veicular", gasolinaGnv)',
    );
    expect(
      pagina.indexOf('seTema(tema, "gasolina-gas-natural-veicular"'),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "gasolina-alcool-gas-natural", flexGnv)'),
    );
    expect(
      pagina.indexOf('seTema(tema, "gasolina-gas-natural-veicular"'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_GNV,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-gas-natural-veicular&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_GNV,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasolina-gas-natural-veicular&metrica=pct&uf=SP",
    );
  });
});

describe("cartão híbridos (%)", () => {
  it("slug e rótulo hibrido no meta.json", () => {
    expect(SLUG_HIBRIDO).toBe("hibrido");
    expect(SLUGS_HIBRIDO).toEqual([SLUG_HIBRIDO]);
    expect(categoriasComb).toContain(SLUG_HIBRIDO);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_HIBRIDO,
      )?.rotulo,
    ).toBe("Híbrido");
  });

  it("híbridos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.hibrido.length).toBe(3);
    for (const l of d.hibrido) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.hibrido.length; i++)
      expect(d.hibrido[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.hibrido[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gasolina-eletrico).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO,
      3,
    );
    expect(d.hibrido.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // São Paulo: % = hibrido / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iHibrido = categoriasComb.indexOf(SLUG_HIBRIDO);
    expect(iHibrido).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iHibrido] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("híbridos respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.hibrido.length).toBeGreaterThan(0);
    for (const l of pr.hibrido) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.hibrido.length).toBeGreaterThan(0);
    for (const l of ne.hibrido) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, híbridos fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.hibrido).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top híbridos", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão híbridos entra em combustivel depois de gasolina-gas-natural-veicular e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("hibrido", "combustivel")).toBe(true);
    expect(cartaoPertenceAoTema("hibrido", "perfil-restricoes")).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("hibrido")).toBe(
      ids.indexOf("gasolina-gas-natural-veicular") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "hibrido",
      "híbrido",
      "hibridos",
      "híbridos",
      "hibrido puro",
      "híbrido puro",
      "categoria hibrido",
      "categoria híbrido",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("hibrido");
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain("hibrido");
    }
    expect(BUSCA_CARTAO_DESTAQUE.hibrido.titulo).toBe(
      "Mais veículos híbridos (%)",
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/hibrido (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "hibrido"');
    expect(pagina).toContain('titulo: "Mais veículos híbridos (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_HIBRIDO, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "hibrido", hibrido)');
    expect(pagina.indexOf('seTema(tema, "hibrido", hibrido)')).toBeGreaterThan(
      pagina.indexOf(
        'seTema(tema, "gasolina-gas-natural-veicular", gasolinaGnv)',
      ),
    );
    expect(pagina.indexOf('seTema(tema, "hibrido", hibrido)')).toBeLessThan(
      pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'),
    );

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_HIBRIDO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=combustivel&valor=hibrido&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_HIBRIDO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=combustivel&valor=hibrido&metrica=pct&uf=SP");
  });
});

describe("cartão híbridos diesel/elétrico (%)", () => {
  it("slug e rótulo diesel-eletrico no meta.json", () => {
    expect(SLUG_DIESEL_ELETRICO).toBe("diesel-eletrico");
    expect(SLUGS_DIESEL_ELETRICO).toEqual([SLUG_DIESEL_ELETRICO]);
    expect(categoriasComb).toContain(SLUG_DIESEL_ELETRICO);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_DIESEL_ELETRICO,
      )?.rotulo,
    ).toBe("Diesel / Elétrico (híbrido)");
  });

  it("híbridos diesel/elétrico (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.dieselEletrico.length).toBe(3);
    for (const l of d.dieselEletrico) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.dieselEletrico.length; i++)
      expect(d.dieselEletrico[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.dieselEletrico[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gasolina-eletrico).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_ELETRICO,
      3,
    );
    expect(d.dieselEletrico.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = diesel-eletrico / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iDieselEletrico = categoriasComb.indexOf(SLUG_DIESEL_ELETRICO);
    expect(iDieselEletrico).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iDieselEletrico] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_ELETRICO,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("híbridos diesel/elétrico respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.dieselEletrico.length).toBeGreaterThan(0);
    for (const l of pr.dieselEletrico) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.dieselEletrico.length).toBeGreaterThan(0);
    for (const l of ne.dieselEletrico) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, híbridos diesel/elétrico fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.dieselEletrico).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top híbridos diesel/elétrico", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_ELETRICO,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão híbridos diesel/elétrico entra em combustivel depois de hibrido e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("diesel-eletrico", "combustivel")).toBe(true);
    expect(cartaoPertenceAoTema("diesel-eletrico", "perfil-restricoes")).toBe(
      false,
    );
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("diesel-eletrico")).toBe(ids.indexOf("hibrido") + 1);

    const d = montarDestaques(dados, extras);
    for (const q of [
      "diesel eletrico",
      "diesel elétrico",
      "diesel/eletrico",
      "diesel/elétrico",
      "hibrido diesel",
      "híbrido diesel",
      "onibus hibrido",
      "ônibus híbrido",
      "caminhao hibrido",
      "caminhão híbrido",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "diesel-eletrico",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "diesel-eletrico",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["diesel-eletrico"].titulo).toBe(
      "Mais veículos híbridos diesel/elétrico (%)",
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/diesel-eletrico (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "diesel-eletrico"');
    expect(pagina).toContain(
      'titulo: "Mais veículos híbridos diesel/elétrico (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_DIESEL_ELETRICO, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "diesel-eletrico", dieselEletrico)');
    expect(
      pagina.indexOf('seTema(tema, "diesel-eletrico", dieselEletrico)'),
    ).toBeGreaterThan(pagina.indexOf('seTema(tema, "hibrido", hibrido)'));
    expect(
      pagina.indexOf('seTema(tema, "diesel-eletrico", dieselEletrico)'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_DIESEL_ELETRICO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=diesel-eletrico&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_DIESEL_ELETRICO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=diesel-eletrico&metrica=pct&uf=SP",
    );
  });
});

describe("cartão álcool + GNV (%)", () => {
  it("slug e rótulo alcool-gas-natural-veicular no meta.json", () => {
    expect(SLUG_ALCOOL_GNV).toBe("alcool-gas-natural-veicular");
    expect(SLUGS_ALCOOL_GNV).toEqual([SLUG_ALCOOL_GNV]);
    expect(categoriasComb).toContain(SLUG_ALCOOL_GNV);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_ALCOOL_GNV,
      )?.rotulo,
    ).toBe("Álcool / Gás natural veicular (GNV)");
  });

  it("álcool + GNV (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.alcoolGnv.length).toBe(3);
    for (const l of d.alcoolGnv) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.alcoolGnv.length; i++)
      expect(d.alcoolGnv[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.alcoolGnv[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gasolina-eletrico).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ALCOOL_GNV,
      3,
    );
    expect(d.alcoolGnv.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = alcool-gas-natural-veicular / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iAlcoolGnv = categoriasComb.indexOf(SLUG_ALCOOL_GNV);
    expect(iAlcoolGnv).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iAlcoolGnv] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_ALCOOL_GNV,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("álcool + GNV respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.alcoolGnv.length).toBeGreaterThan(0);
    for (const l of pr.alcoolGnv) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.alcoolGnv.length).toBeGreaterThan(0);
    for (const l of ne.alcoolGnv) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, álcool + GNV fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.alcoolGnv).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top álcool + GNV", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ALCOOL_GNV,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão álcool + GNV entra em combustivel depois de diesel-eletrico e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("alcool-gas-natural-veicular", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema("alcool-gas-natural-veicular", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("alcool-gas-natural-veicular")).toBe(
      ids.indexOf("diesel-eletrico") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "alcool gnv",
      "álcool gnv",
      "alcool + gnv",
      "álcool + gnv",
      "alcool/gnv",
      "álcool/gnv",
      "etanol gnv",
      "etanol + gnv",
      "gnv alcool",
      "gnv álcool",
      "gnv etanol",
      "alcool gas natural",
      "álcool gás natural",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "alcool-gas-natural-veicular",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "alcool-gas-natural-veicular",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["alcool-gas-natural-veicular"].titulo).toBe(
      "Mais veículos álcool + GNV (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["alcool-gas-natural-veicular"].sinonimos;
    for (const solta of ["gnv", "etanol", "alcool", "álcool"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/alcool-gas-natural-veicular (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "alcool-gas-natural-veicular"');
    expect(pagina).toContain('titulo: "Mais veículos álcool + GNV (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ALCOOL_GNV, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "alcool-gas-natural-veicular", alcoolGnv)',
    );
    expect(
      pagina.indexOf('seTema(tema, "alcool-gas-natural-veicular", alcoolGnv)'),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "diesel-eletrico", dieselEletrico)'),
    );
    expect(
      pagina.indexOf('seTema(tema, "alcool-gas-natural-veicular", alcoolGnv)'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ALCOOL_GNV,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=alcool-gas-natural-veicular&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ALCOOL_GNV,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=alcool-gas-natural-veicular&metrica=pct&uf=SP",
    );
  });
});

describe("cartão elétrico (fonte externa) (%)", () => {
  it("slug e rótulo eletrico-fonte-externa no meta.json", () => {
    expect(SLUG_ELETRICO_FONTE_EXTERNA).toBe("eletrico-fonte-externa");
    expect(SLUGS_ELETRICO_FONTE_EXTERNA).toEqual([SLUG_ELETRICO_FONTE_EXTERNA]);
    expect(categoriasComb).toContain(SLUG_ELETRICO_FONTE_EXTERNA);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_ELETRICO_FONTE_EXTERNA,
      )?.rotulo,
    ).toBe("Elétrico (fonte externa)");
  });

  it("elétrico (fonte externa) (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eletricoFonteExterna.length).toBe(3);
    for (const l of d.eletricoFonteExterna) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.eletricoFonteExterna.length; i++)
      expect(d.eletricoFonteExterna[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.eletricoFonteExterna[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / álcool + GNV).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ELETRICO_FONTE_EXTERNA,
      3,
    );
    expect(d.eletricoFonteExterna.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = eletrico-fonte-externa / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iEfe = categoriasComb.indexOf(SLUG_ELETRICO_FONTE_EXTERNA);
    expect(iEfe).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iEfe] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_ELETRICO_FONTE_EXTERNA,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Só o slug eletrico-fonte-externa: nunca maior que o agregado de categorias elétricas/híbridas.
    const agregado = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      categoriasComb.filter(
        (s) => s.includes("eletrico") || s.includes("hibrido"),
      ),
    );
    expect(m.get("3550308")!).toBeLessThanOrEqual(agregado.get("3550308")!);
  });

  it("elétrico (fonte externa) respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.eletricoFonteExterna.length).toBeGreaterThan(0);
    for (const l of pr.eletricoFonteExterna) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.eletricoFonteExterna.length).toBeGreaterThan(0);
    for (const l of ne.eletricoFonteExterna) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, elétrico (fonte externa) fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.eletricoFonteExterna).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top elétrico (fonte externa)", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ELETRICO_FONTE_EXTERNA,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão elétrico (fonte externa) entra em combustivel depois de alcool-gas-natural-veicular e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("eletrico-fonte-externa", "combustivel")).toBe(
      true,
    );
    expect(
      cartaoPertenceAoTema("eletrico-fonte-externa", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("eletrico-fonte-externa")).toBe(
      ids.indexOf("alcool-gas-natural-veicular") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "eletrico fonte externa",
      "elétrico fonte externa",
      "fonte externa",
      "eletricos fonte externa",
      "elétricos fonte externa",
      "eletrico tomada",
      "elétrico tomada",
      "eletrico puro",
      "elétrico puro",
      "bev",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "eletrico-fonte-externa",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "eletrico-fonte-externa",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["eletrico-fonte-externa"].titulo).toBe(
      "Mais veículos elétricos (fonte externa) (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["eletrico-fonte-externa"].sinonimos;
    for (const solta of [
      "eletrico",
      "elétrico",
      "eletricos",
      "elétricos",
      "ev",
    ]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca eletrico solto: cartão eletricos continua presente e o novo cartão só entra pelo próprio título", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["eletrico", "elétrico", "eletricos", "elétricos"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("eletricos");
      // O título "Mais veículos elétricos (fonte externa) (%)" contém
      // "elétricos", então a busca solta também encontra o novo cartão;
      // os sinônimos dele não acrescentam nenhuma dessas palavras soltas.
      expect(ids).toContain("eletrico-fonte-externa");
    }
    expect(cartaoCorrespondeABusca("eletricos", "fonte externa", d)).toBe(
      false,
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/eletrico-fonte-externa (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "eletrico-fonte-externa"');
    expect(pagina).toContain(
      'titulo: "Mais veículos elétricos (fonte externa) (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ELETRICO_FONTE_EXTERNA, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "eletrico-fonte-externa", eletricoFonteExterna)',
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "eletrico-fonte-externa", eletricoFonteExterna)',
      ),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "alcool-gas-natural-veicular", alcoolGnv)'),
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "eletrico-fonte-externa", eletricoFonteExterna)',
      ),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ELETRICO_FONTE_EXTERNA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=eletrico-fonte-externa&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ELETRICO_FONTE_EXTERNA,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=eletrico-fonte-externa&metrica=pct&uf=SP",
    );
  });
});

describe("cartão elétrico (fonte interna) (%)", () => {
  it("slug e rótulo eletrico-fonte-interna no meta.json", () => {
    expect(SLUG_ELETRICO_FONTE_INTERNA).toBe("eletrico-fonte-interna");
    expect(SLUGS_ELETRICO_FONTE_INTERNA).toEqual([SLUG_ELETRICO_FONTE_INTERNA]);
    expect(categoriasComb).toContain(SLUG_ELETRICO_FONTE_INTERNA);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_ELETRICO_FONTE_INTERNA,
      )?.rotulo,
    ).toBe("Elétrico (fonte interna)");
  });

  it("elétrico (fonte interna) (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eletricoFonteInterna.length).toBe(3);
    for (const l of d.eletricoFonteInterna) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.eletricoFonteInterna.length; i++)
      expect(d.eletricoFonteInterna[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.eletricoFonteInterna[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / álcool + GNV).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ELETRICO_FONTE_INTERNA,
      3,
    );
    expect(d.eletricoFonteInterna.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = eletrico-fonte-interna / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iEfi = categoriasComb.indexOf(SLUG_ELETRICO_FONTE_INTERNA);
    expect(iEfi).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iEfi] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_ELETRICO_FONTE_INTERNA,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Só o slug eletrico-fonte-interna: nunca maior que o agregado de categorias elétricas/híbridas.
    const agregado = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      categoriasComb.filter(
        (s) => s.includes("eletrico") || s.includes("hibrido"),
      ),
    );
    expect(m.get("3550308")!).toBeLessThanOrEqual(agregado.get("3550308")!);
  });

  it("elétrico (fonte interna) respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.eletricoFonteInterna.length).toBeGreaterThan(0);
    for (const l of pr.eletricoFonteInterna) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.eletricoFonteInterna.length).toBeGreaterThan(0);
    for (const l of ne.eletricoFonteInterna) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, elétrico (fonte interna) fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.eletricoFonteInterna).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top elétrico (fonte interna)", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ELETRICO_FONTE_INTERNA,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão elétrico (fonte interna) entra em combustivel depois de eletrico-fonte-externa e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("eletrico-fonte-interna", "combustivel")).toBe(
      true,
    );
    expect(
      cartaoPertenceAoTema("eletrico-fonte-interna", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("eletrico-fonte-interna")).toBe(
      ids.indexOf("eletrico-fonte-externa") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "eletrico fonte interna",
      "elétrico fonte interna",
      "fonte interna",
      "eletricos fonte interna",
      "elétricos fonte interna",
      "bateria interna",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "eletrico-fonte-interna",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "eletrico-fonte-interna",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["eletrico-fonte-interna"].titulo).toBe(
      "Mais veículos elétricos (fonte interna) (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["eletrico-fonte-interna"].sinonimos;
    for (const solta of [
      "eletrico",
      "elétrico",
      "eletricos",
      "elétricos",
      "ev",
    ]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca eletrico solto: cartão eletricos continua presente e o novo cartão só entra pelo próprio título", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["eletrico", "elétrico", "eletricos", "elétricos"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("eletricos");
      // O título "Mais veículos elétricos (fonte interna) (%)" contém
      // "elétricos", então a busca solta também encontra o novo cartão;
      // os sinônimos dele não acrescentam nenhuma dessas palavras soltas.
      expect(ids).toContain("eletrico-fonte-interna");
    }
    expect(cartaoCorrespondeABusca("eletricos", "fonte interna", d)).toBe(
      false,
    );
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/eletrico-fonte-interna (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "eletrico-fonte-interna"');
    expect(pagina).toContain(
      'titulo: "Mais veículos elétricos (fonte interna) (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ELETRICO_FONTE_INTERNA, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "eletrico-fonte-interna", eletricoFonteInterna)',
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "eletrico-fonte-interna", eletricoFonteInterna)',
      ),
    ).toBeGreaterThan(
      pagina.indexOf(
        'seTema(tema, "eletrico-fonte-externa", eletricoFonteExterna)',
      ),
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "eletrico-fonte-interna", eletricoFonteInterna)',
      ),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ELETRICO_FONTE_INTERNA,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=eletrico-fonte-interna&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ELETRICO_FONTE_INTERNA,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=eletrico-fonte-interna&metrica=pct&uf=SP",
    );
  });
});

describe("cartão gasolina / gás natural (%)", () => {
  it("slug e rótulo gasol-gas-natural-combustivel no meta.json", () => {
    expect(SLUG_GASOLINA_GAS_NATURAL).toBe("gasol-gas-natural-combustivel");
    expect(SLUGS_GASOLINA_GAS_NATURAL).toEqual([SLUG_GASOLINA_GAS_NATURAL]);
    expect(categoriasComb).toContain(SLUG_GASOLINA_GAS_NATURAL);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_GASOLINA_GAS_NATURAL,
      )?.rotulo,
    ).toBe("Gasolina / Gás natural");
    // Distinta de "Gasolina / Gás natural veicular (GNV)" (gasolina-gas-natural-veicular).
    expect(SLUG_GASOLINA_GAS_NATURAL).not.toBe("gasolina-gas-natural-veicular");
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === "gasolina-gas-natural-veicular",
      )?.rotulo,
    ).toBe("Gasolina / Gás natural veicular (GNV)");
  });

  it("gasolina / gás natural (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gasolinaGasNatural.length).toBe(3);
    for (const l of d.gasolinaGasNatural) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gasolinaGasNatural.length; i++)
      expect(d.gasolinaGasNatural[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.gasolinaGasNatural[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / álcool + GNV).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_GAS_NATURAL,
      3,
    );
    expect(d.gasolinaGasNatural.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = gasol-gas-natural-combustivel / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iGgn = categoriasComb.indexOf(SLUG_GASOLINA_GAS_NATURAL);
    expect(iGgn).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iGgn] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_GAS_NATURAL,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Só o slug gasol-gas-natural-combustivel: nunca maior que o agregado GNV (que o inclui).
    const agregado = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GNV,
    );
    expect(m.get("3550308")!).toBeLessThanOrEqual(agregado.get("3550308")!);
  });

  it("gasolina / gás natural respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.gasolinaGasNatural.length).toBeGreaterThan(0);
    for (const l of pr.gasolinaGasNatural) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.gasolinaGasNatural.length).toBeGreaterThan(0);
    for (const l of ne.gasolinaGasNatural) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, gasolina / gás natural fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.gasolinaGasNatural).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top gasolina / gás natural", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOLINA_GAS_NATURAL,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão gasolina / gás natural entra em combustivel depois de eletrico-fonte-interna e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("gasol-gas-natural-combustivel", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema(
        "gasol-gas-natural-combustivel",
        "perfil-restricoes",
      ),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gasol-gas-natural-combustivel")).toBe(
      ids.indexOf("eletrico-fonte-interna") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "gasolina gas natural",
      "gasolina gás natural",
      "gasolina/gas natural",
      "gasolina/gás natural",
      "gasol gas natural",
      "gasolina gas natural combustivel",
      "gasolina gás natural combustível",
      "gas natural gasolina",
      "gás natural gasolina",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "gasol-gas-natural-combustivel",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gasol-gas-natural-combustivel",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gasol-gas-natural-combustivel"].titulo).toBe(
      "Mais veículos gasolina / gás natural (%)",
    );
    const sin =
      BUSCA_CARTAO_DESTAQUE["gasol-gas-natural-combustivel"].sinonimos;
    for (const solta of ["gasolina", "gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca gnv solto: cartão gnv continua presente e os sinônimos do novo cartão não incluem palavras soltas", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["gnv", "gas", "gás"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("gnv");
    }
    expect(
      cartaoCorrespondeABusca("gasol-gas-natural-combustivel", "gnv", d),
    ).toBe(false);
    expect(
      cartaoCorrespondeABusca("eletrico-fonte-interna", "gasol gas natural", d),
    ).toBe(false);
    expect(
      cartaoCorrespondeABusca(
        "gasol-gas-natural-combustivel",
        "gasol gas natural",
        d,
      ),
    ).toBe(true);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gasol-gas-natural-combustivel (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gasol-gas-natural-combustivel"');
    expect(pagina).toContain(
      'titulo: "Mais veículos gasolina / gás natural (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_GAS_NATURAL, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "gasol-gas-natural-combustivel", gasolinaGasNatural)',
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "gasol-gas-natural-combustivel", gasolinaGasNatural)',
      ),
    ).toBeGreaterThan(
      pagina.indexOf(
        'seTema(tema, "eletrico-fonte-interna", eletricoFonteInterna)',
      ),
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "gasol-gas-natural-combustivel", gasolinaGasNatural)',
      ),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_GAS_NATURAL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasol-gas-natural-combustivel&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOLINA_GAS_NATURAL,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasol-gas-natural-combustivel&metrica=pct&uf=SP",
    );
  });
});

describe("cartão gás metano (%)", () => {
  it("slug e rótulo gas-metano no meta.json", () => {
    expect(SLUG_GAS_METANO).toBe("gas-metano");
    expect(SLUGS_GAS_METANO).toEqual([SLUG_GAS_METANO]);
    expect(categoriasComb).toContain(SLUG_GAS_METANO);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_GAS_METANO,
      )?.rotulo,
    ).toBe("Gás metano");
    // Distinta de "Gás natural veicular (GNV)" (gas-natural-veicular).
    expect(SLUG_GAS_METANO).not.toBe("gas-natural-veicular");
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === "gas-natural-veicular",
      )?.rotulo,
    ).toBe("Gás natural veicular (GNV)");
  });

  it("gás metano (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gasMetano.length).toBe(3);
    for (const l of d.gasMetano) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gasMetano.length; i++)
      expect(d.gasMetano[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.gasMetano[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / álcool + GNV).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GAS_METANO,
      3,
    );
    expect(d.gasMetano.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = gas-metano / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iGm = categoriasComb.indexOf(SLUG_GAS_METANO);
    expect(iGm).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iGm] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GAS_METANO,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Só o slug gas-metano: nunca maior que o agregado GNV (que o inclui).
    const agregado = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GNV,
    );
    expect(m.get("3550308")!).toBeLessThanOrEqual(agregado.get("3550308")!);
  });

  it("gás metano respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.gasMetano.length).toBeGreaterThan(0);
    for (const l of pr.gasMetano) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.gasMetano.length).toBeGreaterThan(0);
    for (const l of ne.gasMetano) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, gás metano fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.gasMetano).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top gás metano", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GAS_METANO,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão gás metano entra em combustivel depois de gasol-gas-natural-combustivel e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("gas-metano", "combustivel")).toBe(true);
    expect(cartaoPertenceAoTema("gas-metano", "perfil-restricoes")).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gas-metano")).toBe(
      ids.indexOf("gasol-gas-natural-combustivel") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "gas metano",
      "gás metano",
      "metano",
      "biometano",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("gas-metano");
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gas-metano",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gas-metano"].titulo).toBe(
      "Mais veículos a gás metano (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["gas-metano"].sinonimos;
    for (const solta of ["gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca gnv solto: cartão gnv continua presente e os sinônimos do novo cartão não incluem palavras soltas", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["gnv", "gas", "gás"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("gnv");
    }
    expect(cartaoCorrespondeABusca("gas-metano", "gnv", d)).toBe(false);
    expect(
      cartaoCorrespondeABusca("gasol-gas-natural-combustivel", "metano", d),
    ).toBe(false);
    expect(cartaoCorrespondeABusca("gas-metano", "gas metano", d)).toBe(true);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gas-metano (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gas-metano"');
    expect(pagina).toContain('titulo: "Mais veículos a gás metano (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GAS_METANO, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "gas-metano", gasMetano)');
    expect(
      pagina.indexOf('seTema(tema, "gas-metano", gasMetano)'),
    ).toBeGreaterThan(
      pagina.indexOf(
        'seTema(tema, "gasol-gas-natural-combustivel", gasolinaGasNatural)',
      ),
    );
    expect(
      pagina.indexOf('seTema(tema, "gas-metano", gasMetano)'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GAS_METANO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=combustivel&valor=gas-metano&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GAS_METANO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gas-metano&metrica=pct&uf=SP",
    );
  });
});

describe("cartão álcool / gás natural (%)", () => {
  it("slug e rótulo alcool-gas-natural-combustivel no meta.json", () => {
    expect(SLUG_ALCOOL_GAS_NATURAL).toBe("alcool-gas-natural-combustivel");
    expect(SLUGS_ALCOOL_GAS_NATURAL).toEqual([SLUG_ALCOOL_GAS_NATURAL]);
    expect(categoriasComb).toContain(SLUG_ALCOOL_GAS_NATURAL);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_ALCOOL_GAS_NATURAL,
      )?.rotulo,
    ).toBe("Álcool / Gás natural");
    // Distinta de "Álcool / Gás natural veicular (GNV)" (alcool-gas-natural-veicular).
    expect(SLUG_ALCOOL_GAS_NATURAL).not.toBe("alcool-gas-natural-veicular");
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === "alcool-gas-natural-veicular",
      )?.rotulo,
    ).toBe("Álcool / Gás natural veicular (GNV)");
  });

  it("álcool / gás natural (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.alcoolGasNatural.length).toBe(3);
    for (const l of d.alcoolGasNatural) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.alcoolGasNatural.length; i++)
      expect(d.alcoolGasNatural[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.alcoolGasNatural[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ALCOOL_GAS_NATURAL,
      3,
    );
    expect(d.alcoolGasNatural.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = alcool-gas-natural-combustivel / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iAgn = categoriasComb.indexOf(SLUG_ALCOOL_GAS_NATURAL);
    expect(iAgn).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iAgn] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_ALCOOL_GAS_NATURAL,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Só o slug alcool-gas-natural-combustivel: nunca maior que o agregado GNV (que o inclui).
    const agregado = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GNV,
    );
    expect(m.get("3550308")!).toBeLessThanOrEqual(agregado.get("3550308")!);
  });

  it("álcool / gás natural respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.alcoolGasNatural.length).toBeGreaterThan(0);
    for (const l of pr.alcoolGasNatural) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.alcoolGasNatural.length).toBeGreaterThan(0);
    for (const l of ne.alcoolGasNatural) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, álcool / gás natural fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.alcoolGasNatural).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top álcool / gás natural", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ALCOOL_GAS_NATURAL,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão álcool / gás natural entra em combustivel depois de gas-metano e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("alcool-gas-natural-combustivel", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema(
        "alcool-gas-natural-combustivel",
        "perfil-restricoes",
      ),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("alcool-gas-natural-combustivel")).toBe(
      ids.indexOf("gas-metano") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "alcool gas natural",
      "álcool gás natural",
      "alcool/gas natural",
      "álcool/gás natural",
      "etanol gas natural",
      "etanol gás natural",
      "alcool gas natural combustivel",
      "álcool gás natural combustível",
      "gas natural alcool",
      "gás natural álcool",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "alcool-gas-natural-combustivel",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "alcool-gas-natural-combustivel",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["alcool-gas-natural-combustivel"].titulo).toBe(
      "Mais veículos álcool / gás natural (%)",
    );
    const sin =
      BUSCA_CARTAO_DESTAQUE["alcool-gas-natural-combustivel"].sinonimos;
    for (const solta of ["alcool", "álcool", "etanol", "gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca gnv solto: cartão gnv continua presente e os sinônimos do novo cartão não incluem palavras soltas", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["gnv", "gas", "gás"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("gnv");
    }
    expect(
      cartaoCorrespondeABusca("alcool-gas-natural-combustivel", "gnv", d),
    ).toBe(false);
    expect(cartaoCorrespondeABusca("gas-metano", "alcool/gas natural", d)).toBe(
      false,
    );
    expect(
      cartaoCorrespondeABusca(
        "alcool-gas-natural-combustivel",
        "alcool/gas natural",
        d,
      ),
    ).toBe(true);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/alcool-gas-natural-combustivel (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "alcool-gas-natural-combustivel"');
    expect(pagina).toContain(
      'titulo: "Mais veículos álcool / gás natural (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ALCOOL_GAS_NATURAL, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "alcool-gas-natural-combustivel", alcoolGasNatural)',
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "alcool-gas-natural-combustivel", alcoolGasNatural)',
      ),
    ).toBeGreaterThan(pagina.indexOf('seTema(tema, "gas-metano", gasMetano)'));
    expect(
      pagina.indexOf(
        'seTema(tema, "alcool-gas-natural-combustivel", alcoolGasNatural)',
      ),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ALCOOL_GAS_NATURAL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=alcool-gas-natural-combustivel&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ALCOOL_GAS_NATURAL,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=alcool-gas-natural-combustivel&metrica=pct&uf=SP",
    );
  });
});

describe("cartão diesel + GNV (%)", () => {
  it("slug e rótulo diesel-gas-natural-veicular no meta.json", () => {
    expect(SLUG_DIESEL_GNV).toBe("diesel-gas-natural-veicular");
    expect(SLUGS_DIESEL_GNV).toEqual([SLUG_DIESEL_GNV]);
    expect(categoriasComb).toContain(SLUG_DIESEL_GNV);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_DIESEL_GNV,
      )?.rotulo,
    ).toBe("Diesel / Gás natural veicular (GNV)");
    // Distinta de "Diesel" puro e de "Diesel / Gás natural" (diesel-gas-natural-combustivel).
    expect(SLUG_DIESEL_GNV).not.toBe("diesel-gas-natural-combustivel");
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === "diesel-gas-natural-combustivel",
      )?.rotulo,
    ).toBe("Diesel / Gás natural");
  });

  it("diesel + GNV (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.dieselGnv.length).toBe(3);
    for (const l of d.dieselGnv) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.dieselGnv.length; i++)
      expect(d.dieselGnv[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.dieselGnv[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_GNV,
      3,
    );
    expect(d.dieselGnv.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = diesel-gas-natural-veicular / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iDgn = categoriasComb.indexOf(SLUG_DIESEL_GNV);
    expect(iDgn).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iDgn] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_GNV,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Só o slug diesel-gas-natural-veicular: nunca maior que o agregado GNV (que o inclui).
    const agregado = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GNV,
    );
    expect(m.get("3550308")!).toBeLessThanOrEqual(agregado.get("3550308")!);
  });

  it("diesel + GNV respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.dieselGnv.length).toBeGreaterThan(0);
    for (const l of pr.dieselGnv) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.dieselGnv.length).toBeGreaterThan(0);
    for (const l of ne.dieselGnv) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, diesel + GNV fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.dieselGnv).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top diesel + GNV", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_GNV,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão diesel + GNV entra em combustivel depois de alcool-gas-natural-combustivel e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("diesel-gas-natural-veicular", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema("diesel-gas-natural-veicular", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("diesel-gas-natural-veicular")).toBe(
      ids.indexOf("alcool-gas-natural-combustivel") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "diesel gnv",
      "diesel + gnv",
      "diesel/gnv",
      "gnv diesel",
      "diesel gas natural veicular",
      "diesel gás natural veicular",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "diesel-gas-natural-veicular",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "diesel-gas-natural-veicular",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["diesel-gas-natural-veicular"].titulo).toBe(
      "Mais veículos diesel + GNV (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["diesel-gas-natural-veicular"].sinonimos;
    for (const solta of ["diesel", "gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca gnv solto: cartão gnv continua presente e os sinônimos do novo cartão não incluem palavras soltas", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["gnv", "gas", "gás"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("gnv");
    }
    // "diesel"/"gnv" soltos casam com o título e "gas"/"gás" com os sinônimos
    // "diesel gas natural veicular" etc.; as palavras soltas não entram como sinônimo (acima).
    expect(
      cartaoCorrespondeABusca(
        "alcool-gas-natural-combustivel",
        "diesel/gnv",
        d,
      ),
    ).toBe(false);
    expect(
      cartaoCorrespondeABusca("diesel-gas-natural-veicular", "diesel/gnv", d),
    ).toBe(true);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/diesel-gas-natural-veicular (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "diesel-gas-natural-veicular"');
    expect(pagina).toContain('titulo: "Mais veículos diesel + GNV (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_DIESEL_GNV, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "diesel-gas-natural-veicular", dieselGnv)',
    );
    expect(
      pagina.indexOf('seTema(tema, "diesel-gas-natural-veicular", dieselGnv)'),
    ).toBeGreaterThan(
      pagina.indexOf(
        'seTema(tema, "alcool-gas-natural-combustivel", alcoolGasNatural)',
      ),
    );
    expect(
      pagina.indexOf('seTema(tema, "diesel-gas-natural-veicular", dieselGnv)'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_DIESEL_GNV,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=diesel-gas-natural-veicular&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_DIESEL_GNV,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=diesel-gas-natural-veicular&metrica=pct&uf=SP",
    );
  });
});

describe("cartão gasogênio (%)", () => {
  it("slug e rótulo gasogenio no meta.json", () => {
    expect(SLUG_GASOGENIO).toBe("gasogenio");
    expect(SLUGS_GASOGENIO).toEqual([SLUG_GASOGENIO]);
    expect(categoriasComb).toContain(SLUG_GASOGENIO);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_GASOGENIO,
      )?.rotulo,
    ).toBe("Gasogênio");
    // Categoria própria: não faz parte do agregado GNV / gás natural / metano.
    expect(SLUGS_GNV).not.toContain(SLUG_GASOGENIO);
  });

  it("gasogênio (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gasogenio.length).toBe(3);
    for (const l of d.gasogenio) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gasogenio.length; i++)
      expect(d.gasogenio[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.gasogenio[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOGENIO,
      3,
    );
    expect(d.gasogenio.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = gasogenio / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iDgn = categoriasComb.indexOf(SLUG_GASOGENIO);
    expect(iDgn).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iDgn] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOGENIO,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Top nacional: Bento Gonçalves (RS) lidera entre cidades ≥ 50 mil.
    expect(d.gasogenio[0]!.nome).toBe("Bento Gonçalves");
  });

  it("gasogênio respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "RS" });
    expect(pr.gasogenio.length).toBeGreaterThan(0);
    for (const l of pr.gasogenio) {
      expect(l.uf).toBe("RS");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.gasogenio.length).toBeGreaterThan(0);
    for (const l of ne.gasogenio) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, gasogênio fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.gasogenio).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top gasogênio", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GASOGENIO,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão gasogênio entra em combustivel depois de diesel-gas-natural-veicular e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("gasogenio", "combustivel")).toBe(true);
    expect(cartaoPertenceAoTema("gasogenio", "perfil-restricoes")).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gasogenio")).toBe(
      ids.indexOf("diesel-gas-natural-veicular") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "gasogenio",
      "gasogênio",
      "gas de madeira",
      "gás de madeira",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("gasogenio");
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gasogenio",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gasogenio"].titulo).toBe(
      "Mais veículos a gasogênio (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["gasogenio"].sinonimos;
    for (const solta of ["gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca gasogênio: cartão próprio, distinto de diesel + GNV", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["gnv", "gas", "gás"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("gnv");
    }
    // As palavras soltas "gnv"/"gas"/"gás" não entram como sinônimo (acima).
    expect(cartaoCorrespondeABusca("gasogenio", "gasogênio", d)).toBe(true);
    expect(
      cartaoCorrespondeABusca("diesel-gas-natural-veicular", "gasogênio", d),
    ).toBe(false);
    expect(cartaoCorrespondeABusca("gasogenio", "diesel/gnv", d)).toBe(false);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gasogenio (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gasogenio"');
    expect(pagina).toContain('titulo: "Mais veículos a gasogênio (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOGENIO, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "gasogenio", gasogenio)');
    expect(
      pagina.indexOf('seTema(tema, "gasogenio", gasogenio)'),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "diesel-gas-natural-veicular", dieselGnv)'),
    );
    expect(pagina.indexOf('seTema(tema, "gasogenio", gasogenio)')).toBeLessThan(
      pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'),
    );

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOGENIO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe("/quantos-carros/?dim=combustivel&valor=gasogenio&metrica=pct");
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GASOGENIO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gasogenio&metrica=pct&uf=SP",
    );
  });
});

describe("cartão GNL (%)", () => {
  it("slug e rótulo gas-natural-liquefeito no meta.json", () => {
    expect(SLUG_GNL).toBe("gas-natural-liquefeito");
    expect(SLUGS_GNL).toEqual([SLUG_GNL]);
    expect(categoriasComb).toContain(SLUG_GNL);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find((c) => c.slug === SLUG_GNL)
        ?.rotulo,
    ).toBe("Gás natural liquefeito (GNL)");
    // Categoria própria do cartão: o agregado GNV a inclui, mas o cartão usa só ela.
    expect(SLUGS_GNL).toEqual(["gas-natural-liquefeito"]);
  });

  it("GNL (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.gnl.length).toBe(3);
    for (const l of d.gnl) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.gnl.length; i++)
      expect(d.gnl[i - 1]!.valor).toBeGreaterThanOrEqual(d.gnl[i]!.valor);

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GNL,
      3,
    );
    expect(d.gnl.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // São Paulo: % = gas-natural-liquefeito / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iGnl = categoriasComb.indexOf(SLUG_GNL);
    expect(iGnl).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iGnl] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GNL,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Top nacional: Tefé (AM) lidera entre cidades ≥ 50 mil.
    expect(d.gnl[0]!.nome).toBe("Tefé");
  });

  it("GNL respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "RJ" });
    expect(pr.gnl.length).toBeGreaterThan(0);
    for (const l of pr.gnl) {
      expect(l.uf).toBe("RJ");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.gnl.length).toBeGreaterThan(0);
    for (const l of ne.gnl) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, GNL fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.gnl).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top GNL", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_GNL,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão GNL entra em combustivel depois de gasogenio e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("gas-natural-liquefeito", "combustivel")).toBe(
      true,
    );
    expect(
      cartaoPertenceAoTema("gas-natural-liquefeito", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("gas-natural-liquefeito")).toBe(
      ids.indexOf("gasogenio") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "gnl",
      "gas natural liquefeito",
      "gás natural liquefeito",
      "liquefeito",
      "lng",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "gas-natural-liquefeito",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "gas-natural-liquefeito",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["gas-natural-liquefeito"].titulo).toBe(
      "Mais veículos a GNL (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["gas-natural-liquefeito"].sinonimos;
    for (const solta of ["gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca GNL: cartão próprio, distinto de gasogênio", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["gnv", "gas", "gás"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("gnv");
    }
    // As palavras soltas "gnv"/"gas"/"gás" não entram como sinônimo (acima).
    expect(cartaoCorrespondeABusca("gas-natural-liquefeito", "gnl", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("gasogenio", "gnl", d)).toBe(false);
    expect(
      cartaoCorrespondeABusca("gas-natural-liquefeito", "gasogênio", d),
    ).toBe(false);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/gas-natural-liquefeito (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "gas-natural-liquefeito"');
    expect(pagina).toContain('titulo: "Mais veículos a GNL (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GNL, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "gas-natural-liquefeito", gnl)');
    expect(
      pagina.indexOf('seTema(tema, "gas-natural-liquefeito", gnl)'),
    ).toBeGreaterThan(pagina.indexOf('seTema(tema, "gasogenio", gasogenio)'));
    expect(
      pagina.indexOf('seTema(tema, "gas-natural-liquefeito", gnl)'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GNL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gas-natural-liquefeito&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_GNL,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=gas-natural-liquefeito&metrica=pct&uf=SP",
    );
  });
});

describe("cartão diesel / gás natural (%)", () => {
  it("slug e rótulo diesel-gas-natural-combustivel no meta.json", () => {
    expect(SLUG_DIESEL_GAS_NATURAL).toBe("diesel-gas-natural-combustivel");
    expect(SLUGS_DIESEL_GAS_NATURAL).toEqual([SLUG_DIESEL_GAS_NATURAL]);
    expect(categoriasComb).toContain(SLUG_DIESEL_GAS_NATURAL);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_DIESEL_GAS_NATURAL,
      )?.rotulo,
    ).toBe("Diesel / Gás natural");
    // Distinta de diesel puro e de "Diesel / Gás natural veicular (GNV)".
    expect(SLUG_DIESEL_GAS_NATURAL).not.toBe("diesel");
    expect(SLUG_DIESEL_GAS_NATURAL).not.toBe("diesel-gas-natural-veicular");
  });

  it("diesel / gás natural (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.dieselGasNatural.length).toBe(3);
    for (const l of d.dieselGasNatural) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.dieselGasNatural.length; i++)
      expect(d.dieselGasNatural[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.dieselGasNatural[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_GAS_NATURAL,
      3,
    );
    expect(d.dieselGasNatural.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = diesel-gas-natural-combustivel / soma de todas as categorias da linha.
    const iSp = combustivelMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iDgnc = categoriasComb.indexOf(SLUG_DIESEL_GAS_NATURAL);
    expect(iDgnc).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iDgnc] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_GAS_NATURAL,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);

    // Só o slug diesel-gas-natural-combustivel: nunca maior que o agregado GNV (que o inclui).
    const agregado = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_GNV,
    );
    expect(m.get("3550308")!).toBeLessThanOrEqual(agregado.get("3550308")!);
  });

  it("diesel / gás natural respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "RJ" });
    expect(pr.dieselGasNatural.length).toBeGreaterThan(0);
    for (const l of pr.dieselGasNatural) {
      expect(l.uf).toBe("RJ");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.dieselGasNatural.length).toBeGreaterThan(0);
    for (const l of ne.dieselGasNatural) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, diesel / gás natural fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.dieselGasNatural).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top diesel / gás natural", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_DIESEL_GAS_NATURAL,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão diesel / gás natural entra em combustivel depois de gas-natural-liquefeito e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("diesel-gas-natural-combustivel", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema(
        "diesel-gas-natural-combustivel",
        "perfil-restricoes",
      ),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("diesel-gas-natural-combustivel")).toBe(
      ids.indexOf("gas-natural-liquefeito") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "diesel gas natural",
      "diesel gás natural",
      "diesel/gas natural",
      "diesel/gás natural",
      "diesel gas natural combustivel",
      "diesel gás natural combustível",
      "gas natural diesel",
      "gás natural diesel",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "diesel-gas-natural-combustivel",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "diesel-gas-natural-combustivel",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["diesel-gas-natural-combustivel"].titulo).toBe(
      "Mais veículos diesel / gás natural (%)",
    );
    const sin =
      BUSCA_CARTAO_DESTAQUE["diesel-gas-natural-combustivel"].sinonimos;
    for (const solta of ["gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca diesel / gás natural: cartão próprio, distinto de diesel + GNV e de GNL", () => {
    const d = montarDestaques(dados, extras);
    for (const q of ["gnv", "gas", "gás"]) {
      const ids = filtrarCartoesPorBusca("todos", q, d);
      expect(ids).toContain("gnv");
    }
    expect(
      cartaoCorrespondeABusca(
        "diesel-gas-natural-combustivel",
        "diesel/gas natural",
        d,
      ),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca(
        "diesel-gas-natural-veicular",
        "diesel/gas natural",
        d,
      ),
    ).toBe(false);
    expect(
      cartaoCorrespondeABusca(
        "diesel-gas-natural-combustivel",
        "diesel gás natural veicular",
        d,
      ),
    ).toBe(false);
    expect(cartaoCorrespondeABusca("gas-natural-liquefeito", "gnl", d)).toBe(
      true,
    );
    expect(
      cartaoCorrespondeABusca("diesel-gas-natural-combustivel", "gnl", d),
    ).toBe(false);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/diesel-gas-natural-combustivel (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "diesel-gas-natural-combustivel"');
    expect(pagina).toContain(
      'titulo: "Mais veículos diesel / gás natural (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_DIESEL_GAS_NATURAL, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "diesel-gas-natural-combustivel", dieselGasNatural)',
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "diesel-gas-natural-combustivel", dieselGasNatural)',
      ),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "gas-natural-liquefeito", gnl)'),
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "diesel-gas-natural-combustivel", dieselGasNatural)',
      ),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_DIESEL_GAS_NATURAL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=diesel-gas-natural-combustivel&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_DIESEL_GAS_NATURAL,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=diesel-gas-natural-combustivel&metrica=pct&uf=SP",
    );
  });
});

describe("cartão célula de combustível (%)", () => {
  it("slug e rótulo celula-combustivel no meta.json", () => {
    expect(SLUG_CELULA_COMBUSTIVEL).toBe("celula-combustivel");
    expect(SLUGS_CELULA_COMBUSTIVEL).toEqual([SLUG_CELULA_COMBUSTIVEL]);
    expect(categoriasComb).toContain(SLUG_CELULA_COMBUSTIVEL);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_CELULA_COMBUSTIVEL,
      )?.rotulo,
    ).toBe("Célula de combustível");
    // Categoria própria: distinta das demais categorias de combustível.
    expect(SLUG_CELULA_COMBUSTIVEL).not.toBe("eletrico");
    expect(SLUG_CELULA_COMBUSTIVEL).not.toBe("diesel-gas-natural-combustivel");
  });

  it("célula de combustível (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.celulaCombustivel.length).toBe(3);
    for (const l of d.celulaCombustivel) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.celulaCombustivel.length; i++)
      expect(d.celulaCombustivel[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.celulaCombustivel[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_CELULA_COMBUSTIVEL,
      3,
    );
    expect(d.celulaCombustivel.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // Saquarema (RJ): % = celula-combustivel / soma de todas as categorias da linha.
    const iSaq = combustivelMapa.municipios.indexOf(3305505);
    expect(iSaq).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSaq]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iCel = categoriasComb.indexOf(SLUG_CELULA_COMBUSTIVEL);
    expect(iCel).toBeGreaterThanOrEqual(0);
    expect(linha[iCel]!).toBeGreaterThan(0);
    const esperado = ((linha[iCel] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_CELULA_COMBUSTIVEL,
    );
    expect(m.get("3305505")).toBeCloseTo(esperado, 9);

    // Líder nacional: Saquarema (RJ), a única cidade ≥ 50 mil com célula de
    // combustível fora de SP/RS.
    expect(d.celulaCombustivel[0]!.codigo).toBe("3305505");
    expect(d.celulaCombustivel[0]!.nome).toBe("Saquarema");
  });

  it("célula de combustível respeita recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "RJ" });
    expect(pr.celulaCombustivel.length).toBeGreaterThan(0);
    for (const l of pr.celulaCombustivel) {
      expect(l.uf).toBe("RJ");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.celulaCombustivel.length).toBeGreaterThan(0);
    for (const l of ne.celulaCombustivel) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, célula de combustível fica vazia", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.celulaCombustivel).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top célula de combustível", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_CELULA_COMBUSTIVEL,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão célula de combustível entra em combustivel depois de diesel-gas-natural-combustivel e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("celula-combustivel", "combustivel")).toBe(
      true,
    );
    expect(
      cartaoPertenceAoTema("celula-combustivel", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("celula-combustivel")).toBe(
      ids.indexOf("diesel-gas-natural-combustivel") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "celula",
      "célula",
      "celula combustivel",
      "célula de combustível",
      "celula de combustivel",
      "hidrogenio",
      "hidrogênio",
      "fuel cell",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "celula-combustivel",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "celula-combustivel",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["celula-combustivel"].titulo).toBe(
      "Mais veículos a célula de combustível (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["celula-combustivel"].sinonimos;
    for (const solta of ["gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca célula de combustível: cartão próprio, distinto de diesel / gás natural", () => {
    const d = montarDestaques(dados, extras);
    expect(cartaoCorrespondeABusca("celula-combustivel", "celula", d)).toBe(
      true,
    );
    expect(
      cartaoCorrespondeABusca("diesel-gas-natural-combustivel", "celula", d),
    ).toBe(false);
    expect(
      cartaoCorrespondeABusca("celula-combustivel", "diesel/gas natural", d),
    ).toBe(false);
    expect(cartaoCorrespondeABusca("gas-natural-liquefeito", "gnl", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("celula-combustivel", "gnl", d)).toBe(false);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/celula-combustivel (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "celula-combustivel"');
    expect(pagina).toContain(
      'titulo: "Mais veículos a célula de combustível (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_CELULA_COMBUSTIVEL, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "celula-combustivel", celulaCombustivel)',
    );
    expect(
      pagina.indexOf('seTema(tema, "celula-combustivel", celulaCombustivel)'),
    ).toBeGreaterThan(
      pagina.indexOf(
        'seTema(tema, "diesel-gas-natural-combustivel", dieselGasNatural)',
      ),
    );
    expect(
      pagina.indexOf('seTema(tema, "celula-combustivel", celulaCombustivel)'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_CELULA_COMBUSTIVEL,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=celula-combustivel&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_CELULA_COMBUSTIVEL,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=celula-combustivel&metrica=pct&uf=SP",
    );
  });
});

describe("cartão etanol / elétrico (%)", () => {
  it("slug e rótulo etanol-eletrico no meta.json", () => {
    expect(SLUG_ETANOL_ELETRICO).toBe("etanol-eletrico");
    expect(SLUGS_ETANOL_ELETRICO).toEqual([SLUG_ETANOL_ELETRICO]);
    expect(categoriasComb).toContain(SLUG_ETANOL_ELETRICO);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_ETANOL_ELETRICO,
      )?.rotulo,
    ).toBe("Etanol / Elétrico (híbrido)");
    // Categoria própria: distinta das demais categorias de combustível.
    expect(SLUG_ETANOL_ELETRICO).not.toBe("eletrico");
    expect(SLUG_ETANOL_ELETRICO).not.toBe("alcool");
    expect(SLUG_ETANOL_ELETRICO).not.toBe("gasolina-alcool-eletrico");
    expect(SLUG_ETANOL_ELETRICO).not.toBe("celula-combustivel");
  });

  it("etanol / elétrico (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.etanolEletrico.length).toBe(3);
    for (const l of d.etanolEletrico) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThanOrEqual(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.etanolEletrico.length; i++)
      expect(d.etanolEletrico[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.etanolEletrico[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ETANOL_ELETRICO,
      3,
    );
    expect(d.etanolEletrico.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // Santo André (SP): % = etanol-eletrico / soma de todas as categorias da linha.
    const iSa = combustivelMapa.municipios.indexOf(3547809);
    expect(iSa).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iSa]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iEt = categoriasComb.indexOf(SLUG_ETANOL_ELETRICO);
    expect(iEt).toBeGreaterThanOrEqual(0);
    expect(linha[iEt]!).toBeGreaterThan(0);
    const esperado = ((linha[iEt] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_ETANOL_ELETRICO,
    );
    expect(m.get("3547809")).toBeCloseTo(esperado, 9);

    // Líder nacional: Santo André (SP). Categoria rara: só Santo André (SP)
    // e Rio de Janeiro (RJ) têm veículos etanol / elétrico, então o 3º lugar
    // do top 3 é 0% (desempate alfabético), como nos demais cartões de slug único.
    expect(d.etanolEletrico[0]!.codigo).toBe("3547809");
    expect(d.etanolEletrico[0]!.nome).toBe("Santo André");
    expect(d.etanolEletrico[1]!.codigo).toBe("3304557");
    expect(d.etanolEletrico[1]!.nome).toBe("Rio de Janeiro");
    expect(d.etanolEletrico[0]!.valor).toBeGreaterThan(
      d.etanolEletrico[1]!.valor,
    );
    expect(d.etanolEletrico[1]!.valor).toBeGreaterThan(0);
    expect(d.etanolEletrico[2]!.valor).toBe(0);
  });

  it("etanol / elétrico respeita recorte por UF e região", () => {
    const sp = montarDestaques(dados, extras, { regiao: null, uf: "SP" });
    expect(sp.etanolEletrico.length).toBeGreaterThan(0);
    expect(sp.etanolEletrico[0]!.codigo).toBe("3547809");
    for (const l of sp.etanolEletrico) {
      expect(l.uf).toBe("SP");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const se = montarDestaques(dados, extras, {
      regiao: "sudeste",
      uf: null,
    });
    expect(se.etanolEletrico.length).toBeGreaterThan(0);
    expect(se.etanolEletrico[0]!.codigo).toBe("3547809");
    for (const l of se.etanolEletrico) {
      expect(ufsSe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível, etanol / elétrico fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.etanolEletrico).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top etanol / elétrico", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_ETANOL_ELETRICO,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão etanol / elétrico entra em combustivel depois de celula-combustivel e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("etanol-eletrico", "combustivel")).toBe(true);
    expect(cartaoPertenceAoTema("etanol-eletrico", "perfil-restricoes")).toBe(
      false,
    );
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("etanol-eletrico")).toBe(
      ids.indexOf("celula-combustivel") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "etanol eletrico",
      "etanol elétrico",
      "etanol/eletrico",
      "etanol/elétrico",
      "etanol / elétrico",
      "etanol eletrico hibrido",
      "etanol elétrico híbrido",
      "eletrico etanol",
      "elétrico etanol",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "etanol-eletrico",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "etanol-eletrico",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["etanol-eletrico"].titulo).toBe(
      "Mais veículos etanol / elétrico (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["etanol-eletrico"].sinonimos;
    for (const solta of ["gnv", "gas", "gás"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca etanol / elétrico: cartão próprio, distinto de célula de combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(
      cartaoCorrespondeABusca("etanol-eletrico", "etanol/eletrico", d),
    ).toBe(true);
    expect(
      cartaoCorrespondeABusca("celula-combustivel", "etanol/eletrico", d),
    ).toBe(false);
    expect(
      cartaoCorrespondeABusca("etanol-eletrico", "celula de combustivel", d),
    ).toBe(false);
    expect(cartaoCorrespondeABusca("gas-natural-liquefeito", "gnl", d)).toBe(
      true,
    );
    expect(cartaoCorrespondeABusca("etanol-eletrico", "gnl", d)).toBe(false);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/etanol-eletrico (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "etanol-eletrico"');
    expect(pagina).toContain('titulo: "Mais veículos etanol / elétrico (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ETANOL_ELETRICO, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "etanol-eletrico", etanolEletrico)');
    expect(
      pagina.indexOf('seTema(tema, "etanol-eletrico", etanolEletrico)'),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "celula-combustivel", celulaCombustivel)'),
    );
    expect(
      pagina.indexOf('seTema(tema, "etanol-eletrico", etanolEletrico)'),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ETANOL_ELETRICO,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=etanol-eletrico&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_ETANOL_ELETRICO,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=etanol-eletrico&metrica=pct&uf=SP",
    );
  });
});

describe("cartão híbrido + GNV (%)", () => {
  it("slug e rótulo hibrido-gas-natural-veicular no meta.json", () => {
    expect(SLUG_HIBRIDO_GNV).toBe("hibrido-gas-natural-veicular");
    expect(SLUGS_HIBRIDO_GNV).toEqual([SLUG_HIBRIDO_GNV]);
    expect(categoriasComb).toContain(SLUG_HIBRIDO_GNV);
    expect(
      dimMeta.dimensoes.combustivel.categorias.find(
        (c) => c.slug === SLUG_HIBRIDO_GNV,
      )?.rotulo,
    ).toBe("Híbrido / Gás natural veicular (GNV)");
    // Categoria própria: distinta das demais categorias de combustível.
    expect(SLUG_HIBRIDO_GNV).not.toBe("hibrido");
    expect(SLUG_HIBRIDO_GNV).not.toBe("gas-natural-veicular");
    expect(SLUG_HIBRIDO_GNV).not.toBe("gasolina-gas-natural-veicular");
    expect(SLUG_HIBRIDO_GNV).not.toBe("etanol-eletrico");
  });

  it("híbrido + GNV (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão combustível", () => {
    const d = montarDestaques(dados, extras);
    expect(d.hibridoGnv.length).toBe(3);
    for (const l of d.hibridoGnv) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThanOrEqual(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.hibridoGnv.length; i++)
      expect(d.hibridoGnv[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.hibridoGnv[i]!.valor,
      );

    // Mesmo critério dos cartões de slug único (diesel / flex / etanol / gasolina / gás metano).
    const direto = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO_GNV,
      3,
    );
    expect(d.hibridoGnv.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // João Pessoa (PB): % = hibrido-gas-natural-veicular / soma de todas as categorias da linha.
    const iJp = combustivelMapa.municipios.indexOf(2507507);
    expect(iJp).toBeGreaterThanOrEqual(0);
    const linha = combustivelMapa.v[iJp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iHg = categoriasComb.indexOf(SLUG_HIBRIDO_GNV);
    expect(iHg).toBeGreaterThanOrEqual(0);
    expect(linha[iHg]!).toBe(1);
    const esperado = ((linha[iHg] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO_GNV,
    );
    expect(m.get("2507507")).toBeCloseTo(esperado, 9);

    // Líder nacional: João Pessoa (PB), único município com veículo
    // híbrido + GNV (1 veículo). Categoria raríssima: o 2º e o 3º lugares
    // do top 3 são 0% (desempate alfabético: Abaetetuba, Abreu e Lima),
    // como nos demais cartões de slug único.
    expect(d.hibridoGnv[0]!.codigo).toBe("2507507");
    expect(d.hibridoGnv[0]!.nome).toBe("João Pessoa");
    expect(d.hibridoGnv[0]!.uf).toBe("PB");
    expect(d.hibridoGnv[1]!.codigo).toBe("1500107");
    expect(d.hibridoGnv[1]!.nome).toBe("Abaetetuba");
    expect(d.hibridoGnv[2]!.codigo).toBe("2600054");
    expect(d.hibridoGnv[2]!.nome).toBe("Abreu e Lima");
    expect(d.hibridoGnv[0]!.valor).toBeGreaterThan(d.hibridoGnv[1]!.valor);
    expect(d.hibridoGnv[1]!.valor).toBe(0);
    expect(d.hibridoGnv[2]!.valor).toBe(0);
  });

  it("híbrido + GNV respeita recorte por UF e região", () => {
    const pb = montarDestaques(dados, extras, { regiao: null, uf: "PB" });
    expect(pb.hibridoGnv.length).toBeGreaterThan(0);
    expect(pb.hibridoGnv[0]!.codigo).toBe("2507507");
    for (const l of pb.hibridoGnv) {
      expect(l.uf).toBe("PB");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.hibridoGnv.length).toBeGreaterThan(0);
    expect(ne.hibridoGnv[0]!.codigo).toBe("2507507");
    for (const l of ne.hibridoGnv) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    // SP não tem veículos híbrido + GNV: top 3 zerado, só municípios de SP.
    const sp = montarDestaques(dados, extras, { regiao: null, uf: "SP" });
    expect(sp.hibridoGnv.length).toBe(3);
    for (const l of sp.hibridoGnv) {
      expect(l.uf).toBe("SP");
      expect(l.valor).toBe(0);
    }
  });

  it("sem combustível, híbrido + GNV fica vazio", () => {
    const d = montarDestaques(dados, { historico });
    expect(d.hibridoGnv).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top híbrido + GNV", () => {
    const h = topPorPctCombustivel(
      dados,
      combustivelMapa,
      categoriasComb,
      SLUGS_HIBRIDO_GNV,
      20,
    );
    expect(h.length).toBeGreaterThan(0);
    for (const l of h) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão híbrido + GNV entra em combustivel depois de etanol-eletrico e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("hibrido-gas-natural-veicular", "combustivel"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema("hibrido-gas-natural-veicular", "perfil-restricoes"),
    ).toBe(false);
    const ids = filtrarCartoesPorTema("combustivel").map((c) => c.id);
    expect(ids.indexOf("hibrido-gas-natural-veicular")).toBe(
      ids.indexOf("etanol-eletrico") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "hibrido gnv",
      "híbrido gnv",
      "hibrido + gnv",
      "híbrido + gnv",
      "hibrido/gnv",
      "híbrido/gnv",
      "hibrido gas natural veicular",
      "híbrido gás natural veicular",
      "hibrido/gas natural veicular",
      "híbrido/gás natural veicular",
      "gnv hibrido",
      "gnv híbrido",
      "combustivel",
      "combustível",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "hibrido-gas-natural-veicular",
      );
      expect(filtrarCartoesPorBusca("combustivel", q, d)).toContain(
        "hibrido-gas-natural-veicular",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["hibrido-gas-natural-veicular"].titulo).toBe(
      "Mais veículos híbrido + GNV (%)",
    );
    const sin = BUSCA_CARTAO_DESTAQUE["hibrido-gas-natural-veicular"].sinonimos;
    for (const solta of ["gnv", "gas", "gás", "hibrido", "híbrido"]) {
      expect(sin).not.toContain(solta);
    }
  });

  it("busca híbrido + GNV: cartão próprio, distinto de etanol / elétrico", () => {
    const d = montarDestaques(dados, extras);
    expect(
      cartaoCorrespondeABusca("hibrido-gas-natural-veicular", "hibrido/gnv", d),
    ).toBe(true);
    expect(cartaoCorrespondeABusca("etanol-eletrico", "hibrido/gnv", d)).toBe(
      false,
    );
    expect(
      cartaoCorrespondeABusca(
        "hibrido-gas-natural-veicular",
        "etanol/eletrico",
        d,
      ),
    ).toBe(false);
    expect(
      cartaoCorrespondeABusca(
        "hibrido-gas-natural-veicular",
        "celula de combustivel",
        d,
      ),
    ).toBe(false);
  });

  it("página #/destaques mostra o cartão com Ver no mapa em combustivel/hibrido-gas-natural-veicular (metrica=pct)", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "hibrido-gas-natural-veicular"');
    expect(pagina).toContain('titulo: "Mais veículos híbrido + GNV (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "combustivel", SLUG_HIBRIDO_GNV, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "hibrido-gas-natural-veicular", hibridoGnv)',
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "hibrido-gas-natural-veicular", hibridoGnv)',
      ),
    ).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "etanol-eletrico", etanolEletrico)'),
    );
    expect(
      pagina.indexOf(
        'seTema(tema, "hibrido-gas-natural-veicular", hibridoGnv)',
      ),
    ).toBeLessThan(pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'));

    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_HIBRIDO_GNV,
        FILTRO_DESTAQUES_PADRAO,
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=hibrido-gas-natural-veicular&metrica=pct",
    );
    expect(
      linkMapaDimensao(
        "/quantos-carros/",
        "combustivel",
        SLUG_HIBRIDO_GNV,
        { regiao: null, uf: "SP" },
        "pct",
      ),
    ).toBe(
      "/quantos-carros/?dim=combustivel&valor=hibrido-gas-natural-veicular&metrica=pct&uf=SP",
    );
  });
});

describe("alta potência (200+ cv), veículos de coleção, carga, misto, tração e especial", () => {
  it("SLUGS_ALTA_POTENCIA e espécie (colecao / carga / misto / tracao / especial) batem com o meta", () => {
    for (const slug of SLUGS_ALTA_POTENCIA) {
      expect(categoriasPot).toContain(slug);
    }
    expect(categoriasPot).toContain("nao-informada");
    expect(categoriasEsp).toContain(SLUG_COLECAO);
    expect(categoriasEsp).toContain(SLUG_CARGA);
    expect(categoriasEsp).toContain(SLUG_MISTO);
    expect(categoriasEsp).toContain(SLUG_TRACAO);
    expect(categoriasEsp).toContain(SLUG_ESPECIAL);
    expect(categoriasEsp).toContain(SLUG_CORRIDA);
    expect(categoriasEsp).toContain(SLUG_PASSAGEIRO);
    expect(SLUG_CARGA).toBe("carga");
    expect(SLUG_MISTO).toBe("misto");
    expect(SLUG_TRACAO).toBe("tracao");
    expect(SLUG_ESPECIAL).toBe("especial");
    expect(SLUG_CORRIDA).toBe("corrida");
    expect(SLUG_PASSAGEIRO).toBe("passageiro");
    expect(
      dimMeta.dimensoes.especie.categorias.find((c) => c.slug === SLUG_CARGA)
        ?.rotulo,
    ).toBe("Carga");
    expect(
      dimMeta.dimensoes.especie.categorias.find((c) => c.slug === SLUG_MISTO)
        ?.rotulo,
    ).toBe("Misto");
    expect(
      dimMeta.dimensoes.especie.categorias.find((c) => c.slug === SLUG_TRACAO)
        ?.rotulo,
    ).toBe("Tração");
    expect(
      dimMeta.dimensoes.especie.categorias.find((c) => c.slug === SLUG_ESPECIAL)
        ?.rotulo,
    ).toBe("Especial");
    expect(
      dimMeta.dimensoes.especie.categorias.find((c) => c.slug === SLUG_CORRIDA)
        ?.rotulo,
    ).toBe("Corrida");
    expect(
      dimMeta.dimensoes.especie.categorias.find(
        (c) => c.slug === SLUG_PASSAGEIRO,
      )?.rotulo,
    ).toBe("Passageiro");
    expect(SLUG_ALTA_POTENCIA_MAPA).toBe("201-300");
    expect(categoriasPot).toContain(SLUG_POTENCIA_151_200);
    expect(SLUG_POTENCIA_151_200).toBe("151-200");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_151_200,
      )?.rotulo,
    ).toBe("151 a 200 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_126_150);
    expect(SLUG_POTENCIA_126_150).toBe("126-150");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_126_150,
      )?.rotulo,
    ).toBe("126 a 150 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_101_125);
    expect(SLUG_POTENCIA_101_125).toBe("101-125");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_101_125,
      )?.rotulo,
    ).toBe("101 a 125 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_76_100);
    expect(SLUG_POTENCIA_76_100).toBe("76-100");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_76_100,
      )?.rotulo,
    ).toBe("76 a 100 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_51_75);
    expect(SLUG_POTENCIA_51_75).toBe("51-75");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_51_75,
      )?.rotulo,
    ).toBe("51 a 75 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_21_50);
    expect(SLUG_POTENCIA_21_50).toBe("21-50");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_21_50,
      )?.rotulo,
    ).toBe("21 a 50 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_ATE_20);
    expect(SLUG_POTENCIA_ATE_20).toBe("ate-20");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_ATE_20,
      )?.rotulo,
    ).toBe("Até 20 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_ACIMA_500);
    expect(SLUG_POTENCIA_ACIMA_500).toBe("acima-500");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_ACIMA_500,
      )?.rotulo,
    ).toBe("Acima de 500 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_301_500);
    expect(SLUG_POTENCIA_301_500).toBe("301-500");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_301_500,
      )?.rotulo,
    ).toBe("301 a 500 cv");
    expect(categoriasPot).toContain(SLUG_POTENCIA_201_300);
    expect(SLUG_POTENCIA_201_300).toBe("201-300");
    expect(
      dimMeta.dimensoes.potencia.categorias.find(
        (c) => c.slug === SLUG_POTENCIA_201_300,
      )?.rotulo,
    ).toBe("201 a 300 cv");
  });

  it("alta potência (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão", () => {
    const d = montarDestaques(dados, extras);
    expect(d.altaPotencia.length).toBe(3);
    for (const l of d.altaPotencia) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.altaPotencia.length; i++)
      expect(d.altaPotencia[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.altaPotencia[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de combustível: soma de todas as faixas).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      SLUGS_ALTA_POTENCIA,
      3,
    );
    expect(d.altaPotencia.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = soma 201-300+301-500+acima-500 / total da linha.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const indices = SLUGS_ALTA_POTENCIA.map((s) => categoriasPot.indexOf(s));
    const parte = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      potenciaMapa,
      categoriasPot,
      SLUGS_ALTA_POTENCIA,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("acima de 500 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potenciaAcima500.length).toBe(3);
    for (const l of d.potenciaAcima500) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potenciaAcima500.length; i++)
      expect(d.potenciaAcima500[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potenciaAcima500[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_ACIMA_500],
      3,
    );
    expect(d.potenciaAcima500.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = acima-500 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_ACIMA_500)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_ACIMA_500,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão acima de 500 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("potencia-acima-500", "perfil-restricoes"),
    ).toBe(true);
    expect(cartaoPertenceAoTema("potencia-acima-500", "combustivel")).toBe(
      false,
    );
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-acima-500");
    expect(ids.indexOf("potencia-acima-500")).toBe(
      ids.indexOf("alta-potencia") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "acima 500",
      "500+",
      "500 cv",
      "supercarro",
      "superesportivo",
      "carreta",
      "caminhao pesado",
      "caminhão pesado",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-acima-500",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-acima-500",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-acima-500"].titulo).toBe(
      "Mais veículos acima de 500 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-acima-500"');
    expect(pagina).toContain('titulo: "Mais veículos acima de 500 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_ACIMA_500, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-acima-500", potAcima500)');
    expect(pagina.indexOf('seTema(tema, "potencia-acima-500"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'),
    );
    expect(pagina.indexOf('seTema(tema, "potencia-acima-500"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "potencia-151-200", pot151a200)'),
    );
  });

  it("301 a 500 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia301a500.length).toBe(3);
    for (const l of d.potencia301a500) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia301a500.length; i++)
      expect(d.potencia301a500[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia301a500[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_301_500],
      3,
    );
    expect(d.potencia301a500.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 301-500 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_301_500)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_301_500,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 301 a 500 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-301-500", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-301-500", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-301-500");
    expect(ids.indexOf("potencia-301-500")).toBe(
      ids.indexOf("potencia-acima-500") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "301",
      "500",
      "301-500",
      "esportivo",
      "premium",
      "v6",
      "v8",
      "caminhao",
      "caminhão",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-301-500",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-301-500",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-301-500"].titulo).toBe(
      "Mais veículos de 301 a 500 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-301-500"');
    expect(pagina).toContain('titulo: "Mais veículos de 301 a 500 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_301_500, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-301-500", pot301a500)');
    expect(pagina.indexOf('seTema(tema, "potencia-301-500"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-acima-500", potAcima500)'),
    );
    expect(pagina.indexOf('seTema(tema, "potencia-301-500"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "potencia-151-200", pot151a200)'),
    );
  });

  it("201 a 300 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia201a300.length).toBe(3);
    for (const l of d.potencia201a300) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia201a300.length; i++)
      expect(d.potencia201a300[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia201a300[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_201_300],
      3,
    );
    expect(d.potencia201a300.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 201-300 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_201_300)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_201_300,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 201 a 300 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-201-300", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-201-300", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-201-300");
    expect(ids.indexOf("potencia-201-300")).toBe(
      ids.indexOf("potencia-301-500") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "201",
      "300",
      "201-300",
      "turbo",
      "picape",
      "caminhonete",
      "suv grande",
      "esportivo",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-201-300",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-201-300",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-201-300"].titulo).toBe(
      "Mais veículos de 201 a 300 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-201-300"');
    expect(pagina).toContain('titulo: "Mais veículos de 201 a 300 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_201_300, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-201-300", pot201a300)');
    expect(pagina.indexOf('seTema(tema, "potencia-201-300"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-301-500", pot301a500)'),
    );
    expect(pagina.indexOf('seTema(tema, "potencia-201-300"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "potencia-151-200", pot151a200)'),
    );
  });

  it("151 a 200 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia151a200.length).toBe(3);
    for (const l of d.potencia151a200) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia151a200.length; i++)
      expect(d.potencia151a200[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia151a200[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_151_200],
      3,
    );
    expect(d.potencia151a200.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 151-200 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_151_200)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_151_200,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 151 a 200 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-151-200", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-151-200", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-151-200");
    expect(ids.indexOf("potencia-151-200")).toBe(
      ids.indexOf("potencia-201-300") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "151",
      "200",
      "151-200",
      "medio",
      "médio",
      "turbo",
      "esportivo",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-151-200",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-151-200",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-151-200"].titulo).toBe(
      "Mais veículos de 151 a 200 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-151-200"');
    expect(pagina).toContain('titulo: "Mais veículos de 151 a 200 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_151_200, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-151-200", pot151a200)');
    expect(pagina.indexOf('seTema(tema, "potencia-151-200"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "alta-potencia", altaPot)'),
    );
  });

  it("126 a 150 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia126a150.length).toBe(3);
    for (const l of d.potencia126a150) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia126a150.length; i++)
      expect(d.potencia126a150[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia126a150[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_126_150],
      3,
    );
    expect(d.potencia126a150.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 126-150 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_126_150)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_126_150,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 126 a 150 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-126-150", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-126-150", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-126-150");
    expect(ids.indexOf("potencia-126-150")).toBe(
      ids.indexOf("potencia-151-200") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "126",
      "150",
      "126-150",
      "medio",
      "médio",
      "suv",
      "sedan",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-126-150",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-126-150",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-126-150"].titulo).toBe(
      "Mais veículos de 126 a 150 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-126-150"');
    expect(pagina).toContain('titulo: "Mais veículos de 126 a 150 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_126_150, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-126-150", pot126a150)');
    expect(pagina.indexOf('seTema(tema, "potencia-126-150"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-151-200", pot151a200)'),
    );
  });

  it("101 a 125 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia101a125.length).toBe(3);
    for (const l of d.potencia101a125) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia101a125.length; i++)
      expect(d.potencia101a125[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia101a125[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_101_125],
      3,
    );
    expect(d.potencia101a125.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 101-125 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_101_125)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_101_125,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 101 a 125 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-101-125", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-101-125", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-101-125");
    expect(ids.indexOf("potencia-101-125")).toBe(
      ids.indexOf("potencia-126-150") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "101",
      "125",
      "101-125",
      "intermediario",
      "intermediário",
      "compacto",
      "hatch",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-101-125",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-101-125",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-101-125"].titulo).toBe(
      "Mais veículos de 101 a 125 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-101-125"');
    expect(pagina).toContain('titulo: "Mais veículos de 101 a 125 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_101_125, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-101-125", pot101a125)');
    expect(pagina.indexOf('seTema(tema, "potencia-101-125"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-126-150", pot126a150)'),
    );
  });

  it("76 a 100 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia76a100.length).toBe(3);
    for (const l of d.potencia76a100) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia76a100.length; i++)
      expect(d.potencia76a100[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia76a100[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_76_100],
      3,
    );
    expect(d.potencia76a100.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 76-100 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_76_100)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_76_100,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 76 a 100 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-76-100", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-76-100", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-76-100");
    expect(ids.indexOf("potencia-76-100")).toBe(
      ids.indexOf("potencia-101-125") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "76",
      "100",
      "76-100",
      "popular",
      "1.0",
      "1.4",
      "economico",
      "econômico",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-76-100",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-76-100",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-76-100"].titulo).toBe(
      "Mais veículos de 76 a 100 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-76-100"');
    expect(pagina).toContain('titulo: "Mais veículos de 76 a 100 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_76_100, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-76-100", pot76a100)');
    expect(pagina.indexOf('seTema(tema, "potencia-76-100"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-101-125", pot101a125)'),
    );
  });

  it("51 a 75 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia51a75.length).toBe(3);
    for (const l of d.potencia51a75) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia51a75.length; i++)
      expect(d.potencia51a75[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia51a75[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_51_75],
      3,
    );
    expect(d.potencia51a75.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 51-75 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_51_75)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_51_75,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 51 a 75 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-51-75", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-51-75", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-51-75");
    expect(ids.indexOf("potencia-51-75")).toBe(
      ids.indexOf("potencia-76-100") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "51",
      "75",
      "51-75",
      "entrada",
      "basico",
      "básico",
      "subcompacto",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("potencia-51-75");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-51-75",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-51-75"].titulo).toBe(
      "Mais veículos de 51 a 75 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-51-75"');
    expect(pagina).toContain('titulo: "Mais veículos de 51 a 75 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_51_75, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-51-75", pot51a75)');
    expect(pagina.indexOf('seTema(tema, "potencia-51-75"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-76-100", pot76a100)'),
    );
  });

  it("21 a 50 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potencia21a50.length).toBe(3);
    for (const l of d.potencia21a50) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potencia21a50.length; i++)
      expect(d.potencia21a50[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potencia21a50[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_21_50],
      3,
    );
    expect(d.potencia21a50.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 21-50 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_21_50)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_21_50,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 21 a 50 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-21-50", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-21-50", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-21-50");
    expect(ids.indexOf("potencia-21-50")).toBe(
      ids.indexOf("potencia-51-75") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "21",
      "50",
      "21-50",
      "baixa",
      "leve",
      "moto media",
      "moto média",
      "fusca",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("potencia-21-50");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-21-50",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-21-50"].titulo).toBe(
      "Mais veículos de 21 a 50 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-21-50"');
    expect(pagina).toContain('titulo: "Mais veículos de 21 a 50 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_21_50, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-21-50", pot21a50)');
    expect(pagina.indexOf('seTema(tema, "potencia-21-50"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-51-75", pot51a75)'),
    );
  });

  it("até 20 cv (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão potência", () => {
    const d = montarDestaques(dados, extras);
    expect(d.potenciaAte20.length).toBe(3);
    for (const l of d.potenciaAte20) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.potenciaAte20.length; i++)
      expect(d.potenciaAte20[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.potenciaAte20[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de alta potência: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_ATE_20],
      3,
    );
    expect(d.potenciaAte20.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = ate-20 / total da linha da dimensão potência.
    const iSp = potenciaMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = potenciaMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasPot.indexOf(SLUG_POTENCIA_ATE_20)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(potenciaMapa, categoriasPot, [
      SLUG_POTENCIA_ATE_20,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão até 20 cv entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("potencia-ate-20", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("potencia-ate-20", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("potencia-ate-20");
    expect(ids.indexOf("potencia-ate-20")).toBe(
      ids.indexOf("potencia-21-50") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "ate 20",
      "até 20",
      "ate-20",
      "20 cv",
      "cinquentinha",
      "ciclomotor",
      "motoneta",
      "moto pequena",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "potencia-ate-20",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "potencia-ate-20",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["potencia-ate-20"].titulo).toBe(
      "Mais veículos de até 20 cv (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "potencia-ate-20"');
    expect(pagina).toContain('titulo: "Mais veículos de até 20 cv (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_ATE_20, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "potencia-ate-20", potAte20)');
    expect(pagina.indexOf('seTema(tema, "potencia-ate-20"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "potencia-21-50", pot21a50)'),
    );
  });

  it("coleção por 100 mil hab. entre cidades ≥ 50 mil, ignora colecao === 0", () => {
    const d = montarDestaques(dados, extras);
    expect(d.colecao.length).toBe(3);
    for (const l of d.colecao) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.absoluto).toBeGreaterThan(0);
      expect(l.absolutoRotulo).toBe("de coleção");
    }
    for (let i = 1; i < d.colecao.length; i++)
      expect(d.colecao[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.colecao[i]!.valor,
      );

    const direto = topColecaoPor100Mil(dados, especieMapa, categoriasEsp, 3);
    expect(d.colecao.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // Confere taxa de São Paulo se estiver no pódio ou via helper.
    const iSp = especieMapa.municipios.indexOf(3550308);
    const iCol = categoriasEsp.indexOf(SLUG_COLECAO);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iCol).toBeGreaterThanOrEqual(0);
    const qtd = especieMapa.v[iSp]![iCol]!;
    expect(qtd).toBeGreaterThan(0);
    const popSp = dados.municipios["3550308"]!.populacao;
    const taxaSp = (qtd / popSp) * 100_000;
    const noPodio = d.colecao.find((x) => x.codigo === "3550308");
    if (noPodio) {
      expect(noPodio.valor).toBeCloseTo(taxaSp, 9);
      expect(noPodio.absoluto).toBe(qtd);
    }
  });

  it("carga (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão espécie", () => {
    const d = montarDestaques(dados, extras);
    expect(d.carga.length).toBe(3);
    for (const l of d.carga) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.carga.length; i++)
      expect(d.carga[i - 1]!.valor).toBeGreaterThanOrEqual(d.carga[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_CARGA],
      3,
    );
    expect(d.carga.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = especieMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = especieMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iCarga = categoriasEsp.indexOf(SLUG_CARGA);
    expect(iCarga).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iCarga] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(especieMapa, categoriasEsp, [
      SLUG_CARGA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("misto (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão espécie", () => {
    const d = montarDestaques(dados, extras);
    expect(d.misto.length).toBe(3);
    for (const l of d.misto) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.misto.length; i++)
      expect(d.misto[i - 1]!.valor).toBeGreaterThanOrEqual(d.misto[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_MISTO],
      3,
    );
    expect(d.misto.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = especieMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = especieMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iMisto = categoriasEsp.indexOf(SLUG_MISTO);
    expect(iMisto).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iMisto] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(especieMapa, categoriasEsp, [
      SLUG_MISTO,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("tração (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão espécie", () => {
    const d = montarDestaques(dados, extras);
    expect(d.tracao.length).toBe(3);
    for (const l of d.tracao) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.tracao.length; i++)
      expect(d.tracao[i - 1]!.valor).toBeGreaterThanOrEqual(d.tracao[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_TRACAO],
      3,
    );
    expect(d.tracao.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = especieMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = especieMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iTracao = categoriasEsp.indexOf(SLUG_TRACAO);
    expect(iTracao).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iTracao] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(especieMapa, categoriasEsp, [
      SLUG_TRACAO,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("especial (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão espécie", () => {
    const d = montarDestaques(dados, extras);
    expect(d.especial.length).toBe(3);
    for (const l of d.especial) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.especial.length; i++)
      expect(d.especial[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.especial[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_ESPECIAL],
      3,
    );
    expect(d.especial.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = especieMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = especieMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iEspecial = categoriasEsp.indexOf(SLUG_ESPECIAL);
    expect(iEspecial).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iEspecial] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(especieMapa, categoriasEsp, [
      SLUG_ESPECIAL,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("corrida (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão espécie", () => {
    const d = montarDestaques(dados, extras);
    expect(d.corrida.length).toBe(3);
    for (const l of d.corrida) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.corrida.length; i++)
      expect(d.corrida[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.corrida[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_CORRIDA],
      3,
    );
    expect(d.corrida.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = especieMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = especieMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iCorrida = categoriasEsp.indexOf(SLUG_CORRIDA);
    expect(iCorrida).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iCorrida] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(especieMapa, categoriasEsp, [
      SLUG_CORRIDA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("passageiro (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão espécie", () => {
    const d = montarDestaques(dados, extras);
    expect(d.passageiro.length).toBe(3);
    for (const l of d.passageiro) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.passageiro.length; i++)
      expect(d.passageiro[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.passageiro[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_PASSAGEIRO],
      3,
    );
    expect(d.passageiro.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = especieMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = especieMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iPassageiro = categoriasEsp.indexOf(SLUG_PASSAGEIRO);
    expect(iPassageiro).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iPassageiro] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(especieMapa, categoriasEsp, [
      SLUG_PASSAGEIRO,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("alta potência, coleção, carga, misto, tração e especial respeitam recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.altaPotencia.length).toBeGreaterThan(0);
    expect(pr.potenciaAcima500.length).toBeGreaterThan(0);
    expect(pr.potencia301a500.length).toBeGreaterThan(0);
    expect(pr.potencia201a300.length).toBeGreaterThan(0);
    expect(pr.potencia151a200.length).toBeGreaterThan(0);
    expect(pr.potencia126a150.length).toBeGreaterThan(0);
    expect(pr.potencia101a125.length).toBeGreaterThan(0);
    expect(pr.potencia76a100.length).toBeGreaterThan(0);
    expect(pr.potencia51a75.length).toBeGreaterThan(0);
    expect(pr.potencia21a50.length).toBeGreaterThan(0);
    expect(pr.potenciaAte20.length).toBeGreaterThan(0);
    expect(pr.colecao.length).toBeGreaterThan(0);
    expect(pr.carga.length).toBeGreaterThan(0);
    expect(pr.misto.length).toBeGreaterThan(0);
    expect(pr.tracao.length).toBeGreaterThan(0);
    expect(pr.especial.length).toBeGreaterThan(0);
    expect(pr.corrida.length).toBeGreaterThan(0);
    expect(pr.passageiro.length).toBeGreaterThan(0);
    for (const l of [
      ...pr.altaPotencia,
      ...pr.potenciaAcima500,
      ...pr.potencia301a500,
      ...pr.potencia201a300,
      ...pr.potencia151a200,
      ...pr.potencia126a150,
      ...pr.potencia101a125,
      ...pr.potencia76a100,
      ...pr.potencia51a75,
      ...pr.potencia21a50,
      ...pr.potenciaAte20,
      ...pr.colecao,
      ...pr.carga,
      ...pr.misto,
      ...pr.tracao,
      ...pr.especial,
      ...pr.corrida,
      ...pr.passageiro,
    ]) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.altaPotencia.length).toBeGreaterThan(0);
    expect(ne.potenciaAcima500.length).toBeGreaterThan(0);
    expect(ne.potencia301a500.length).toBeGreaterThan(0);
    expect(ne.potencia201a300.length).toBeGreaterThan(0);
    expect(ne.potencia151a200.length).toBeGreaterThan(0);
    expect(ne.potencia126a150.length).toBeGreaterThan(0);
    expect(ne.potencia101a125.length).toBeGreaterThan(0);
    expect(ne.potencia76a100.length).toBeGreaterThan(0);
    expect(ne.potencia51a75.length).toBeGreaterThan(0);
    expect(ne.potencia21a50.length).toBeGreaterThan(0);
    expect(ne.potenciaAte20.length).toBeGreaterThan(0);
    expect(ne.colecao.length).toBeGreaterThan(0);
    expect(ne.carga.length).toBeGreaterThan(0);
    expect(ne.misto.length).toBeGreaterThan(0);
    expect(ne.tracao.length).toBeGreaterThan(0);
    expect(ne.especial.length).toBeGreaterThan(0);
    expect(ne.corrida.length).toBeGreaterThan(0);
    expect(ne.passageiro.length).toBeGreaterThan(0);
    for (const l of [
      ...ne.altaPotencia,
      ...ne.potenciaAcima500,
      ...ne.potencia301a500,
      ...ne.potencia201a300,
      ...ne.potencia151a200,
      ...ne.potencia126a150,
      ...ne.potencia101a125,
      ...ne.potencia76a100,
      ...ne.potencia51a75,
      ...ne.potencia21a50,
      ...ne.potenciaAte20,
      ...ne.colecao,
      ...ne.carga,
      ...ne.misto,
      ...ne.tracao,
      ...ne.especial,
      ...ne.corrida,
      ...ne.passageiro,
    ]) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem potência/espécie, alta potência, coleção, carga, misto, tração e especial ficam vazios", () => {
    const d = montarDestaques(dados, {
      historico,
      combustivel: extras.combustivel,
    });
    expect(d.altaPotencia).toEqual([]);
    expect(d.potenciaAcima500).toEqual([]);
    expect(d.potencia301a500).toEqual([]);
    expect(d.potencia201a300).toEqual([]);
    expect(d.potencia151a200).toEqual([]);
    expect(d.potencia126a150).toEqual([]);
    expect(d.potencia101a125).toEqual([]);
    expect(d.potencia76a100).toEqual([]);
    expect(d.potencia51a75).toEqual([]);
    expect(d.potencia21a50).toEqual([]);
    expect(d.potenciaAte20).toEqual([]);
    expect(d.colecao).toEqual([]);
    expect(d.carga).toEqual([]);
    expect(d.misto).toEqual([]);
    expect(d.tracao).toEqual([]);
    expect(d.especial).toEqual([]);
    expect(d.corrida).toEqual([]);
    expect(d.passageiro).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top", () => {
    const pot = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      SLUGS_ALTA_POTENCIA,
      20,
    );
    const p151 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_151_200],
      20,
    );
    expect(p151.length).toBeGreaterThan(0);
    const p126 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_126_150],
      20,
    );
    expect(p126.length).toBeGreaterThan(0);
    const p101 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_101_125],
      20,
    );
    expect(p101.length).toBeGreaterThan(0);
    const p76 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_76_100],
      20,
    );
    expect(p76.length).toBeGreaterThan(0);
    const p51 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_51_75],
      20,
    );
    expect(p51.length).toBeGreaterThan(0);
    const p21 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_21_50],
      20,
    );
    expect(p21.length).toBeGreaterThan(0);
    const pAte20 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_ATE_20],
      20,
    );
    expect(pAte20.length).toBeGreaterThan(0);
    const pAcima500 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_ACIMA_500],
      20,
    );
    expect(pAcima500.length).toBeGreaterThan(0);
    const p301 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_301_500],
      20,
    );
    expect(p301.length).toBeGreaterThan(0);
    const p201 = topPorPctCombustivel(
      dados,
      potenciaMapa,
      categoriasPot,
      [SLUG_POTENCIA_201_300],
      20,
    );
    expect(p201.length).toBeGreaterThan(0);
    const col = topColecaoPor100Mil(dados, especieMapa, categoriasEsp, 20);
    const car = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_CARGA],
      20,
    );
    const mis = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_MISTO],
      20,
    );
    const tra = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_TRACAO],
      20,
    );
    const esp = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_ESPECIAL],
      20,
    );
    const cor = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_CORRIDA],
      20,
    );
    const pas = topPorPctCombustivel(
      dados,
      especieMapa,
      categoriasEsp,
      [SLUG_PASSAGEIRO],
      20,
    );
    for (const l of [
      ...pot,
      ...p151,
      ...p126,
      ...p101,
      ...p76,
      ...p51,
      ...p21,
      ...pAte20,
      ...pAcima500,
      ...p301,
      ...p201,
      ...col,
      ...car,
      ...mis,
      ...tra,
      ...esp,
      ...cor,
      ...pas,
    ]) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão carga entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("carga", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("carga", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("carga");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "carga",
      "frete",
      "transporte",
      "espécie",
      "Mais veículos de carga",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("carga");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "carga",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.carga.titulo).toBe(
      "Mais veículos de carga (%)",
    );
  });

  it("cartão misto entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("misto", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("misto", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("misto");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "misto",
      "mistos",
      "especie",
      "utilitario",
      "camioneta",
      "suv",
      "Mais veículos mistos",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("misto");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "misto",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.misto.titulo).toBe("Mais veículos mistos (%)");
  });

  it("cartão tração entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("tracao", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("tracao", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("tracao");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "tracao",
      "cavalo",
      "carreta",
      "caminhao",
      "trator",
      "especie",
      "logistica",
      "Mais veículos de tração",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("tracao");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "tracao",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.tracao.titulo).toBe(
      "Mais veículos de tração (%)",
    );
  });

  it("cartão especial entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("especial", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("especial", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("especial");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "especial",
      "especiais",
      "ambulancia",
      "viatura",
      "bombeiro",
      "motorhome",
      "especie",
      "Mais veículos especiais",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("especial");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "especial",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.especial.titulo).toBe(
      "Mais veículos especiais (%)",
    );
  });

  it("cartão corrida entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("corrida", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("corrida", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("corrida");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "corrida",
      "competicao",
      "pista",
      "esportivo",
      "automobilismo",
      "especie",
      "Mais veículos de corrida",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("corrida");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "corrida",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.corrida.titulo).toBe(
      "Mais veículos de corrida (%)",
    );
  });

  it("cartão passageiro entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("passageiro", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("passageiro", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("passageiro");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "passageiro",
      "passageiros",
      "especie",
      "espécie",
      "transporte",
      "passeio",
      "Mais veículos de passageiros",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("passageiro");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "passageiro",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.passageiro.titulo).toBe(
      "Mais veículos de passageiros (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "passageiro"');
    expect(pagina).toContain('titulo: "Mais veículos de passageiros (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "especie", SLUG_PASSAGEIRO, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "passageiro", passageiro)');
  });
});

describe("alienação fiduciária, restrição judicial, roubo/furto, sem restrição, benefício tributário, arrendamento, restrição administrativa e reserva de domínio", () => {
  it("slugs batem com o meta (judical sem i no SENATRAN; roubo/furto; sem restrição; benefício tributário; arrendamento; restrição administrativa; reserva de domínio)", () => {
    expect(categoriasRest).toContain(SLUG_ALIENACAO_FIDUCIARIA);
    expect(categoriasRest).toContain(SLUG_RESTRICAO_JUDICIAL);
    expect(categoriasRest).toContain(SLUG_RESTRICAO_ROUBO_FURTO);
    expect(categoriasRest).toContain(SLUG_SEM_RESTRICAO);
    expect(categoriasRest).toContain(SLUG_BENEFICIO_TRIBUTARIO);
    expect(categoriasRest).toContain(SLUG_ARRENDAMENTO);
    expect(categoriasRest).toContain(SLUG_RESTRICAO_ADMINISTRATIVA);
    expect(categoriasRest).toContain(SLUG_RESERVA_DE_DOMINIO);
    expect(categoriasRest).toContain(SLUG_PENHOR);
    expect(categoriasRest).toContain(SLUG_BAIXA_ALIENACAO_JUDICIAL);
    expect(SLUG_ALIENACAO_FIDUCIARIA).toBe("alienacao-fiduciaria");
    expect(SLUG_RESTRICAO_JUDICIAL).toBe("restricao-judical");
    expect(SLUG_RESTRICAO_ROUBO_FURTO).toBe("restricao-por-roubo-e-furto");
    expect(SLUG_SEM_RESTRICAO).toBe("sem-restricao");
    expect(SLUG_BENEFICIO_TRIBUTARIO).toBe("restricao-beneficiario-tributario");
    expect(SLUG_ARRENDAMENTO).toBe("arrendamento");
    expect(SLUG_RESTRICAO_ADMINISTRATIVA).toBe("restricao-administrativa");
    expect(SLUG_RESERVA_DE_DOMINIO).toBe("reserva-de-dominio");
    expect(SLUG_PENHOR).toBe("penhor");
    expect(SLUG_BAIXA_ALIENACAO_JUDICIAL).toBe(
      "baixa-alienacao-por-ordem-judicial",
    );
    const rotuloJudicial = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_RESTRICAO_JUDICIAL,
    )?.rotulo;
    expect(rotuloJudicial).toBe("Restrição judicial");
    const rotuloRoubo = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_RESTRICAO_ROUBO_FURTO,
    )?.rotulo;
    expect(rotuloRoubo).toBe("Restrição por roubo e furto");
    const rotuloSem = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_SEM_RESTRICAO,
    )?.rotulo;
    expect(rotuloSem).toBe("Sem restrição");
    const rotuloBenef = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_BENEFICIO_TRIBUTARIO,
    )?.rotulo;
    expect(rotuloBenef).toBe("Restrição de beneficiário tributário");
    const rotuloArrend = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_ARRENDAMENTO,
    )?.rotulo;
    expect(rotuloArrend).toBe("Arrendamento");
    const rotuloAdm = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_RESTRICAO_ADMINISTRATIVA,
    )?.rotulo;
    expect(rotuloAdm).toBe("Restrição administrativa");
    const rotuloReserva = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_RESERVA_DE_DOMINIO,
    )?.rotulo;
    expect(rotuloReserva).toBe("Reserva de domínio");
    const rotuloPenhor = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_PENHOR,
    )?.rotulo;
    expect(rotuloPenhor).toBe("Penhor");
    const rotuloBaixa = dimMeta.dimensoes.restricao.categorias.find(
      (c) => c.slug === SLUG_BAIXA_ALIENACAO_JUDICIAL,
    )?.rotulo;
    expect(rotuloBaixa).toBe("Baixa de alienação por ordem judicial");
  });

  it("alienação fiduciária (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.alienacaoFiduciaria.length).toBe(3);
    for (const l of d.alienacaoFiduciaria) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.alienacaoFiduciaria.length; i++)
      expect(d.alienacaoFiduciaria[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.alienacaoFiduciaria[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_ALIENACAO_FIDUCIARIA,
      3,
    );
    expect(d.alienacaoFiduciaria.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = alienação / TOTAL da frota (não soma das restrições).
    const iSp = restricaoMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const iAf = categoriasRest.indexOf(SLUG_ALIENACAO_FIDUCIARIA);
    expect(iAf).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iAf]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const noPodio = d.alienacaoFiduciaria.find((x) => x.codigo === "3550308");
    if (noPodio) expect(noPodio.valor).toBeCloseTo(esperado, 9);
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_ALIENACAO_FIDUCIARIA,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("restrição judicial (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.restricaoJudicial.length).toBe(3);
    for (const l of d.restricaoJudicial) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.restricaoJudicial.length; i++)
      expect(d.restricaoJudicial[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.restricaoJudicial[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_JUDICIAL,
      3,
    );
    expect(d.restricaoJudicial.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iRj = categoriasRest.indexOf(SLUG_RESTRICAO_JUDICIAL);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iRj).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iRj]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_JUDICIAL,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("restrição de roubo/furto (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.restricaoRouboFurto.length).toBe(3);
    for (const l of d.restricaoRouboFurto) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.restricaoRouboFurto.length; i++)
      expect(d.restricaoRouboFurto[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.restricaoRouboFurto[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_ROUBO_FURTO,
      3,
    );
    expect(d.restricaoRouboFurto.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iRf = categoriasRest.indexOf(SLUG_RESTRICAO_ROUBO_FURTO);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iRf).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iRf]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_ROUBO_FURTO,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão roubo/furto entra em perfil-restricoes e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("restricao-roubo-furto", "perfil-restricoes"),
    ).toBe(true);
    expect(cartaoPertenceAoTema("restricao-roubo-furto", "combustivel")).toBe(
      false,
    );
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("restricao-roubo-furto");

    const d = montarDestaques(dados, extras);
    for (const q of ["roubo", "furto", "restricao", "seguranca"] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "restricao-roubo-furto",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "restricao-roubo-furto",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["restricao-roubo-furto"].titulo).toBe(
      "Mais veículos com restrição de roubo/furto (%)",
    );
  });

  it("sem restrição (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.semRestricao.length).toBe(3);
    for (const l of d.semRestricao) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.semRestricao.length; i++)
      expect(d.semRestricao[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.semRestricao[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_SEM_RESTRICAO,
      3,
    );
    expect(d.semRestricao.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iSr = categoriasRest.indexOf(SLUG_SEM_RESTRICAO);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iSr).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iSr]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_SEM_RESTRICAO,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão sem restrição entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("sem-restricao", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("sem-restricao", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("sem-restricao");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "sem restricao",
      "livre",
      "quitado",
      "regular",
      "restricao",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("sem-restricao");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "sem-restricao",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["sem-restricao"].titulo).toBe(
      "Mais veículos sem restrição (%)",
    );
  });

  it("benefício tributário (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.beneficioTributario.length).toBe(3);
    for (const l of d.beneficioTributario) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.beneficioTributario.length; i++)
      expect(d.beneficioTributario[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.beneficioTributario[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_BENEFICIO_TRIBUTARIO,
      3,
    );
    expect(d.beneficioTributario.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iBt = categoriasRest.indexOf(SLUG_BENEFICIO_TRIBUTARIO);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iBt).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iBt]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_BENEFICIO_TRIBUTARIO,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão benefício tributário entra em perfil-restricoes e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("beneficio-tributario", "perfil-restricoes"),
    ).toBe(true);
    expect(cartaoPertenceAoTema("beneficio-tributario", "combustivel")).toBe(
      false,
    );
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("beneficio-tributario");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "beneficio",
      "tributario",
      "pcd",
      "isencao",
      "restricao",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "beneficio-tributario",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "beneficio-tributario",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["beneficio-tributario"].titulo).toBe(
      "Mais benefício tributário (%)",
    );
  });

  it("arrendamento / leasing (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.arrendamento.length).toBe(3);
    for (const l of d.arrendamento) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.arrendamento.length; i++)
      expect(d.arrendamento[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.arrendamento[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_ARRENDAMENTO,
      3,
    );
    expect(d.arrendamento.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iAr = categoriasRest.indexOf(SLUG_ARRENDAMENTO);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iAr).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iAr]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_ARRENDAMENTO,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão arrendamento entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("arrendamento", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("arrendamento", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("arrendamento");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "arrendamento",
      "leasing",
      "locacao",
      "restricao",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("arrendamento");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "arrendamento",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.arrendamento.titulo).toBe(
      "Mais veículos em leasing (%)",
    );
  });

  it("restrição administrativa (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.restricaoAdministrativa.length).toBe(3);
    for (const l of d.restricaoAdministrativa) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.restricaoAdministrativa.length; i++)
      expect(d.restricaoAdministrativa[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.restricaoAdministrativa[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_ADMINISTRATIVA,
      3,
    );
    expect(d.restricaoAdministrativa.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iRa = categoriasRest.indexOf(SLUG_RESTRICAO_ADMINISTRATIVA);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iRa).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iRa]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_ADMINISTRATIVA,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão restrição administrativa entra em perfil-restricoes e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("restricao-administrativa", "perfil-restricoes"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema("restricao-administrativa", "combustivel"),
    ).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("restricao-administrativa");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "administrativa",
      "restricao",
      "bloqueio",
      "detran",
      "impedimento",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "restricao-administrativa",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "restricao-administrativa",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["restricao-administrativa"].titulo).toBe(
      "Mais veículos com restrição administrativa (%)",
    );
  });

  it("reserva de domínio (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.reservaDeDominio.length).toBe(3);
    for (const l of d.reservaDeDominio) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.reservaDeDominio.length; i++)
      expect(d.reservaDeDominio[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.reservaDeDominio[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESERVA_DE_DOMINIO,
      3,
    );
    expect(d.reservaDeDominio.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iRd = categoriasRest.indexOf(SLUG_RESERVA_DE_DOMINIO);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iRd).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iRd]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESERVA_DE_DOMINIO,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão reserva de domínio entra em perfil-restricoes e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("reserva-de-dominio", "perfil-restricoes"),
    ).toBe(true);
    expect(cartaoPertenceAoTema("reserva-de-dominio", "combustivel")).toBe(
      false,
    );
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("reserva-de-dominio");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "reserva",
      "dominio",
      "reserva de dominio",
      "restricao",
      "gravame",
      "financiamento",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "reserva-de-dominio",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "reserva-de-dominio",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["reserva-de-dominio"].titulo).toBe(
      "Mais veículos com reserva de domínio (%)",
    );
  });

  it("penhor (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.penhor.length).toBe(3);
    for (const l of d.penhor) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.penhor.length; i++)
      expect(d.penhor[i - 1]!.valor).toBeGreaterThanOrEqual(d.penhor[i]!.valor);

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_PENHOR,
      3,
    );
    expect(d.penhor.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iPen = categoriasRest.indexOf(SLUG_PENHOR);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iPen).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iPen]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_PENHOR,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão penhor entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("penhor", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("penhor", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("penhor");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "penhor",
      "penhora",
      "garantia",
      "restricao",
      "gravame",
      "credito",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("penhor");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "penhor",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["penhor"].titulo).toBe(
      "Mais veículos com penhor (%)",
    );
  });

  it("baixa de alienação judicial (%) entre cidades ≥ 50 mil, denominador = frota real", () => {
    const d = montarDestaques(dados, extras);
    expect(d.baixaAlienacaoJudicial.length).toBe(3);
    for (const l of d.baixaAlienacaoJudicial) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.baixaAlienacaoJudicial.length; i++)
      expect(d.baixaAlienacaoJudicial[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.baixaAlienacaoJudicial[i]!.valor,
      );

    const direto = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_BAIXA_ALIENACAO_JUDICIAL,
      3,
    );
    expect(d.baixaAlienacaoJudicial.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = restricaoMapa.municipios.indexOf(3550308);
    const iBaj = categoriasRest.indexOf(SLUG_BAIXA_ALIENACAO_JUDICIAL);
    expect(iSp).toBeGreaterThanOrEqual(0);
    expect(iBaj).toBeGreaterThanOrEqual(0);
    const qtd = restricaoMapa.v[iSp]![iBaj]!;
    const cTotal = dados.frota.colunas.indexOf("TOTAL");
    const total = dados.frota.municipios["3550308"]![cTotal]!;
    const esperado = (qtd / total) * 100;
    const diretoSp = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_BAIXA_ALIENACAO_JUDICIAL,
      5571,
    ).find((x) => x.codigo === "3550308");
    expect(diretoSp?.valor).toBeCloseTo(esperado, 9);
  });

  it("cartão baixa de alienação judicial entra em perfil-restricoes e busca por sinônimos", () => {
    expect(
      cartaoPertenceAoTema("baixa-alienacao-judicial", "perfil-restricoes"),
    ).toBe(true);
    expect(
      cartaoPertenceAoTema("baixa-alienacao-judicial", "combustivel"),
    ).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("baixa-alienacao-judicial");
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids.indexOf("baixa-alienacao-judicial")).toBe(
      ids.indexOf("penhor") + 1,
    );

    const d = montarDestaques(dados, extras);
    for (const q of [
      "baixa",
      "alienacao",
      "alienação",
      "judicial",
      "ordem",
      "justica",
      "justiça",
      "restricao",
      "restrição",
      "gravame",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "baixa-alienacao-judicial",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "baixa-alienacao-judicial",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["baixa-alienacao-judicial"].titulo).toBe(
      "Mais veículos com baixa de alienação judicial (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "baixa-alienacao-judicial"');
    expect(pagina).toContain(
      'titulo: "Mais veículos com baixa de alienação judicial (%)"',
    );
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "restricao", SLUG_BAIXA_ALIENACAO_JUDICIAL, filtro, "pct")',
    );
    expect(pagina).toContain(
      'seTema(tema, "baixa-alienacao-judicial", baixaAlienacaoJudicial)',
    );
    expect(
      pagina.indexOf('seTema(tema, "baixa-alienacao-judicial"'),
    ).toBeGreaterThan(pagina.indexOf('seTema(tema, "penhor", penhor)'));
  });

  it("alienação, judicial, roubo/furto, sem restrição, benefício tributário, arrendamento, restrição administrativa e reserva de domínio respeitam recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.alienacaoFiduciaria.length).toBeGreaterThan(0);
    expect(pr.restricaoJudicial.length).toBeGreaterThan(0);
    expect(pr.restricaoRouboFurto.length).toBeGreaterThan(0);
    expect(pr.semRestricao.length).toBeGreaterThan(0);
    expect(pr.beneficioTributario.length).toBeGreaterThan(0);
    expect(pr.arrendamento.length).toBeGreaterThan(0);
    expect(pr.restricaoAdministrativa.length).toBeGreaterThan(0);
    expect(pr.reservaDeDominio.length).toBeGreaterThan(0);
    expect(pr.penhor.length).toBeGreaterThan(0);
    for (const l of [
      ...pr.alienacaoFiduciaria,
      ...pr.restricaoJudicial,
      ...pr.restricaoRouboFurto,
      ...pr.semRestricao,
      ...pr.beneficioTributario,
      ...pr.arrendamento,
      ...pr.restricaoAdministrativa,
      ...pr.reservaDeDominio,
      ...pr.penhor,
      ...pr.baixaAlienacaoJudicial,
    ]) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.alienacaoFiduciaria.length).toBeGreaterThan(0);
    expect(ne.restricaoJudicial.length).toBeGreaterThan(0);
    expect(ne.restricaoRouboFurto.length).toBeGreaterThan(0);
    expect(ne.semRestricao.length).toBeGreaterThan(0);
    expect(ne.beneficioTributario.length).toBeGreaterThan(0);
    expect(ne.arrendamento.length).toBeGreaterThan(0);
    expect(ne.restricaoAdministrativa.length).toBeGreaterThan(0);
    expect(ne.reservaDeDominio.length).toBeGreaterThan(0);
    expect(ne.penhor.length).toBeGreaterThan(0);
    for (const l of [
      ...ne.alienacaoFiduciaria,
      ...ne.restricaoJudicial,
      ...ne.restricaoRouboFurto,
      ...ne.semRestricao,
      ...ne.beneficioTributario,
      ...ne.arrendamento,
      ...ne.restricaoAdministrativa,
      ...ne.reservaDeDominio,
      ...ne.penhor,
      ...ne.baixaAlienacaoJudicial,
    ]) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem dados de restrição, alienação/judicial/roubo/furto/sem restrição/benefício tributário/arrendamento/restrição administrativa/reserva de domínio ficam vazios", () => {
    const d = montarDestaques(dados, {
      historico,
      combustivel: extras.combustivel,
      potencia: extras.potencia,
      especie: extras.especie,
    });
    expect(d.alienacaoFiduciaria).toEqual([]);
    expect(d.restricaoJudicial).toEqual([]);
    expect(d.restricaoRouboFurto).toEqual([]);
    expect(d.semRestricao).toEqual([]);
    expect(d.beneficioTributario).toEqual([]);
    expect(d.arrendamento).toEqual([]);
    expect(d.restricaoAdministrativa).toEqual([]);
    expect(d.reservaDeDominio).toEqual([]);
    expect(d.penhor).toEqual([]);
    expect(d.baixaAlienacaoJudicial).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top", () => {
    const af = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_ALIENACAO_FIDUCIARIA,
      20,
    );
    const rj = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_JUDICIAL,
      20,
    );
    const rf = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_ROUBO_FURTO,
      20,
    );
    const sr = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_SEM_RESTRICAO,
      20,
    );
    const bt = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_BENEFICIO_TRIBUTARIO,
      20,
    );
    const ar = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_ARRENDAMENTO,
      20,
    );
    const ra = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESTRICAO_ADMINISTRATIVA,
      20,
    );
    const rd = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_RESERVA_DE_DOMINIO,
      20,
    );
    const pen = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_PENHOR,
      20,
    );
    const baj = topPorPctRestricaoSobreFrota(
      dados,
      restricaoMapa,
      categoriasRest,
      SLUG_BAIXA_ALIENACAO_JUDICIAL,
      20,
    );
    for (const l of [
      ...af,
      ...rj,
      ...rf,
      ...sr,
      ...bt,
      ...ar,
      ...ra,
      ...rd,
      ...pen,
      ...baj,
    ]) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });
});

describe("veículos brancos (%), pretos (%), prata (%), vermelhos (%), cinza (%), azuis (%), verdes (%), amarelos (%), marrons (%), laranjas (%), beges (%), dourados (%), roxos (%), rosas (%), grenás (%), fantasias (%) e pesados (3+ eixos, %)", () => {
  it("slugs batem com o meta (branca / preta / prata / vermelha / cinza / azul / verde / amarela / marrom / laranja / bege / dourada / roxa / rosa / grena / fantasia; 3 / 4 / 5-ou-mais)", () => {
    expect(categoriasCor).toContain(SLUG_BRANCA);
    expect(SLUG_BRANCA).toBe("branca");
    const rotuloBranca = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_BRANCA,
    )?.rotulo;
    expect(rotuloBranca).toBe("Branca");

    expect(categoriasCor).toContain(SLUG_PRETA);
    expect(SLUG_PRETA).toBe("preta");
    const rotuloPreta = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_PRETA,
    )?.rotulo;
    expect(rotuloPreta).toBe("Preta");

    expect(categoriasCor).toContain(SLUG_PRATA);
    expect(SLUG_PRATA).toBe("prata");
    const rotuloPrata = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_PRATA,
    )?.rotulo;
    expect(rotuloPrata).toBe("Prata");

    expect(categoriasCor).toContain(SLUG_VERMELHA);
    expect(SLUG_VERMELHA).toBe("vermelha");
    const rotuloVermelha = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_VERMELHA,
    )?.rotulo;
    expect(rotuloVermelha).toBe("Vermelha");

    expect(categoriasCor).toContain(SLUG_CINZA);
    expect(SLUG_CINZA).toBe("cinza");
    const rotuloCinza = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_CINZA,
    )?.rotulo;
    expect(rotuloCinza).toBe("Cinza");

    expect(categoriasCor).toContain(SLUG_AZUL);
    expect(SLUG_AZUL).toBe("azul");
    const rotuloAzul = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_AZUL,
    )?.rotulo;
    expect(rotuloAzul).toBe("Azul");

    expect(categoriasCor).toContain(SLUG_VERDE);
    expect(SLUG_VERDE).toBe("verde");
    const rotuloVerde = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_VERDE,
    )?.rotulo;
    expect(rotuloVerde).toBe("Verde");

    expect(categoriasCor).toContain(SLUG_AMARELA);
    expect(SLUG_AMARELA).toBe("amarela");
    const rotuloAmarela = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_AMARELA,
    )?.rotulo;
    expect(rotuloAmarela).toBe("Amarela");

    expect(categoriasCor).toContain(SLUG_MARROM);
    expect(SLUG_MARROM).toBe("marrom");
    const rotuloMarrom = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_MARROM,
    )?.rotulo;
    expect(rotuloMarrom).toBe("Marrom");

    expect(categoriasCor).toContain(SLUG_LARANJA);
    expect(SLUG_LARANJA).toBe("laranja");
    const rotuloLaranja = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_LARANJA,
    )?.rotulo;
    expect(rotuloLaranja).toBe("Laranja");

    expect(categoriasCor).toContain(SLUG_BEGE);
    expect(SLUG_BEGE).toBe("bege");
    const rotuloBege = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_BEGE,
    )?.rotulo;
    expect(rotuloBege).toBe("Bege");

    expect(categoriasCor).toContain(SLUG_DOURADA);
    expect(SLUG_DOURADA).toBe("dourada");
    const rotuloDourada = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_DOURADA,
    )?.rotulo;
    expect(rotuloDourada).toBe("Dourada");

    expect(categoriasCor).toContain(SLUG_ROXA);
    expect(SLUG_ROXA).toBe("roxa");
    const rotuloRoxa = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_ROXA,
    )?.rotulo;
    expect(rotuloRoxa).toBe("Roxa");

    expect(categoriasCor).toContain(SLUG_ROSA);
    expect(SLUG_ROSA).toBe("rosa");
    const rotuloRosa = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_ROSA,
    )?.rotulo;
    expect(rotuloRosa).toBe("Rosa");

    expect(categoriasCor).toContain(SLUG_GRENA);
    expect(SLUG_GRENA).toBe("grena");
    const rotuloGrena = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_GRENA,
    )?.rotulo;
    expect(rotuloGrena).toBe("Grená");

    expect(categoriasCor).toContain(SLUG_FANTASIA);
    expect(SLUG_FANTASIA).toBe("fantasia");
    const rotuloFantasia = dimMeta.dimensoes.cor.categorias.find(
      (c) => c.slug === SLUG_FANTASIA,
    )?.rotulo;
    expect(rotuloFantasia).toBe("Fantasia");

    for (const slug of SLUGS_EIXOS_PESADOS) {
      expect(categoriasEixos).toContain(slug);
    }
    expect(categoriasEixos).toContain("nao-informado");
    expect(SLUGS_EIXOS_PESADOS).toEqual(["3", "4", "5-ou-mais"]);
    expect(SLUG_EIXOS_PESADOS_MAPA).toBe("3");
    expect(
      dimMeta.dimensoes.eixos.categorias.find((c) => c.slug === "3")?.rotulo,
    ).toBe("3 eixos");
    expect(
      dimMeta.dimensoes.eixos.categorias.find((c) => c.slug === "4")?.rotulo,
    ).toBe("4 eixos");
    expect(
      dimMeta.dimensoes.eixos.categorias.find((c) => c.slug === "5-ou-mais")
        ?.rotulo,
    ).toBe("5 ou mais eixos");
    expect(categoriasEixos).toContain(SLUG_2_EIXOS);
    expect(SLUG_2_EIXOS).toBe("2");
    expect(
      dimMeta.dimensoes.eixos.categorias.find((c) => c.slug === SLUG_2_EIXOS)
        ?.rotulo,
    ).toBe("2 eixos");
    expect(categoriasEixos).toContain(SLUG_1_EIXO);
    expect(SLUG_1_EIXO).toBe("1");
    expect(
      dimMeta.dimensoes.eixos.categorias.find((c) => c.slug === SLUG_1_EIXO)
        ?.rotulo,
    ).toBe("1 eixo");
    expect(categoriasEixos).toContain(SLUG_3_EIXOS);
    expect(SLUG_3_EIXOS).toBe("3");
    expect(
      dimMeta.dimensoes.eixos.categorias.find((c) => c.slug === SLUG_3_EIXOS)
        ?.rotulo,
    ).toBe("3 eixos");
    expect(categoriasEixos).toContain(SLUG_4_EIXOS);
    expect(SLUG_4_EIXOS).toBe("4");
    expect(
      dimMeta.dimensoes.eixos.categorias.find((c) => c.slug === SLUG_4_EIXOS)
        ?.rotulo,
    ).toBe("4 eixos");
    expect(categoriasEixos).toContain(SLUG_5_OU_MAIS_EIXOS);
    expect(SLUG_5_OU_MAIS_EIXOS).toBe("5-ou-mais");
    expect(
      dimMeta.dimensoes.eixos.categorias.find(
        (c) => c.slug === SLUG_5_OU_MAIS_EIXOS,
      )?.rotulo,
    ).toBe("5 ou mais eixos");
  });

  it("brancos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.brancos.length).toBe(3);
    for (const l of d.brancos) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.brancos.length; i++)
      expect(d.brancos[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.brancos[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_BRANCA],
      3,
    );
    expect(d.brancos.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iBranca = categoriasCor.indexOf(SLUG_BRANCA);
    expect(iBranca).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iBranca] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_BRANCA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("pretos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.pretos.length).toBe(3);
    for (const l of d.pretos) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.pretos.length; i++)
      expect(d.pretos[i - 1]!.valor).toBeGreaterThanOrEqual(d.pretos[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_PRETA],
      3,
    );
    expect(d.pretos.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iPreta = categoriasCor.indexOf(SLUG_PRETA);
    expect(iPreta).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iPreta] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_PRETA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("prata (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.prata.length).toBe(3);
    for (const l of d.prata) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.prata.length; i++)
      expect(d.prata[i - 1]!.valor).toBeGreaterThanOrEqual(d.prata[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_PRATA],
      3,
    );
    expect(d.prata.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iPrata = categoriasCor.indexOf(SLUG_PRATA);
    expect(iPrata).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iPrata] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_PRATA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("vermelhos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.vermelhos.length).toBe(3);
    for (const l of d.vermelhos) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.vermelhos.length; i++)
      expect(d.vermelhos[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.vermelhos[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_VERMELHA],
      3,
    );
    expect(d.vermelhos.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iVermelha = categoriasCor.indexOf(SLUG_VERMELHA);
    expect(iVermelha).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iVermelha] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_VERMELHA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cinza (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.cinza.length).toBe(3);
    for (const l of d.cinza) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.cinza.length; i++)
      expect(d.cinza[i - 1]!.valor).toBeGreaterThanOrEqual(d.cinza[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_CINZA],
      3,
    );
    expect(d.cinza.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iCinza = categoriasCor.indexOf(SLUG_CINZA);
    expect(iCinza).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iCinza] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_CINZA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("azul (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.azul.length).toBe(3);
    for (const l of d.azul) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.azul.length; i++)
      expect(d.azul[i - 1]!.valor).toBeGreaterThanOrEqual(d.azul[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_AZUL],
      3,
    );
    expect(d.azul.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iAzul = categoriasCor.indexOf(SLUG_AZUL);
    expect(iAzul).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iAzul] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [SLUG_AZUL]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("verde (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.verde.length).toBe(3);
    for (const l of d.verde) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.verde.length; i++)
      expect(d.verde[i - 1]!.valor).toBeGreaterThanOrEqual(d.verde[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_VERDE],
      3,
    );
    expect(d.verde.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iVerde = categoriasCor.indexOf(SLUG_VERDE);
    expect(iVerde).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iVerde] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_VERDE,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("amarelo (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.amarelo.length).toBe(3);
    for (const l of d.amarelo) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.amarelo.length; i++)
      expect(d.amarelo[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.amarelo[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_AMARELA],
      3,
    );
    expect(d.amarelo.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iAmarela = categoriasCor.indexOf(SLUG_AMARELA);
    expect(iAmarela).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iAmarela] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_AMARELA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("marrom (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.marrom.length).toBe(3);
    for (const l of d.marrom) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.marrom.length; i++)
      expect(d.marrom[i - 1]!.valor).toBeGreaterThanOrEqual(d.marrom[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_MARROM],
      3,
    );
    expect(d.marrom.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iMarrom = categoriasCor.indexOf(SLUG_MARROM);
    expect(iMarrom).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iMarrom] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_MARROM,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("laranja (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.laranja.length).toBe(3);
    for (const l of d.laranja) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.laranja.length; i++)
      expect(d.laranja[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.laranja[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_LARANJA],
      3,
    );
    expect(d.laranja.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iLaranja = categoriasCor.indexOf(SLUG_LARANJA);
    expect(iLaranja).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iLaranja] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_LARANJA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("bege (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.bege.length).toBe(3);
    for (const l of d.bege) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.bege.length; i++)
      expect(d.bege[i - 1]!.valor).toBeGreaterThanOrEqual(d.bege[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_BEGE],
      3,
    );
    expect(d.bege.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iBege = categoriasCor.indexOf(SLUG_BEGE);
    expect(iBege).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iBege] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [SLUG_BEGE]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("dourada (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.dourada.length).toBe(3);
    for (const l of d.dourada) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.dourada.length; i++)
      expect(d.dourada[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.dourada[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_DOURADA],
      3,
    );
    expect(d.dourada.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iDourada = categoriasCor.indexOf(SLUG_DOURADA);
    expect(iDourada).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iDourada] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_DOURADA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("roxa (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.roxa.length).toBe(3);
    for (const l of d.roxa) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.roxa.length; i++)
      expect(d.roxa[i - 1]!.valor).toBeGreaterThanOrEqual(d.roxa[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_ROXA],
      3,
    );
    expect(d.roxa.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iRoxa = categoriasCor.indexOf(SLUG_ROXA);
    expect(iRoxa).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iRoxa] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [SLUG_ROXA]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("rosa (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.rosa.length).toBe(3);
    for (const l of d.rosa) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.rosa.length; i++)
      expect(d.rosa[i - 1]!.valor).toBeGreaterThanOrEqual(d.rosa[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_ROSA],
      3,
    );
    expect(d.rosa.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iRosa = categoriasCor.indexOf(SLUG_ROSA);
    expect(iRosa).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iRosa] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [SLUG_ROSA]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("grená (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.grena.length).toBe(3);
    for (const l of d.grena) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.grena.length; i++)
      expect(d.grena[i - 1]!.valor).toBeGreaterThanOrEqual(d.grena[i]!.valor);

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_GRENA],
      3,
    );
    expect(d.grena.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iGrena = categoriasCor.indexOf(SLUG_GRENA);
    expect(iGrena).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iGrena] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_GRENA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("fantasia (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão cor", () => {
    const d = montarDestaques(dados, extras);
    expect(d.fantasia.length).toBe(3);
    for (const l of d.fantasia) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.fantasia.length; i++)
      expect(d.fantasia[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.fantasia[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_FANTASIA],
      3,
    );
    expect(d.fantasia.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    const iSp = corMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = corMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const iFantasia = categoriasCor.indexOf(SLUG_FANTASIA);
    expect(iFantasia).toBeGreaterThanOrEqual(0);
    const esperado = ((linha[iFantasia] ?? 0) / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(corMapa, categoriasCor, [
      SLUG_FANTASIA,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("pesados 3+ eixos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão", () => {
    const d = montarDestaques(dados, extras);
    expect(d.pesados.length).toBe(3);
    for (const l of d.pesados) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.pesados.length; i++)
      expect(d.pesados[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.pesados[i]!.valor,
      );

    const direto = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      SLUGS_EIXOS_PESADOS,
      3,
    );
    expect(d.pesados.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    const iSp = eixosMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = eixosMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const indices = SLUGS_EIXOS_PESADOS.map((s) => categoriasEixos.indexOf(s));
    const parte = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(
      eixosMapa,
      categoriasEixos,
      SLUGS_EIXOS_PESADOS,
    );
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("2 eixos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão eixos", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eixos2.length).toBe(3);
    for (const l of d.eixos2) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.eixos2.length; i++)
      expect(d.eixos2[i - 1]!.valor).toBeGreaterThanOrEqual(d.eixos2[i]!.valor);

    // Confere com o helper puro (mesmo critério de pesados: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_2_EIXOS],
      3,
    );
    expect(d.eixos2.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // São Paulo: % = 2 eixos / total da linha da dimensão eixos.
    const iSp = eixosMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = eixosMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasEixos.indexOf(SLUG_2_EIXOS)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(eixosMapa, categoriasEixos, [
      SLUG_2_EIXOS,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 2 eixos entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("eixos-2", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("eixos-2", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("eixos-2");
    expect(ids.indexOf("eixos-2")).toBe(ids.indexOf("pesados") + 1);

    const d = montarDestaques(dados, extras);
    for (const q of [
      "eixos",
      "eixo",
      "2 eixos",
      "dois eixos",
      "passeio",
      "automovel",
      "automóvel",
      "toco",
      "caminhao toco",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("eixos-2");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "eixos-2",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["eixos-2"].titulo).toBe(
      "Mais veículos de 2 eixos (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "eixos-2"');
    expect(pagina).toContain('titulo: "Mais veículos de 2 eixos (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "eixos", SLUG_2_EIXOS, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "eixos-2", eixos2)');
    expect(pagina.indexOf('seTema(tema, "eixos-2"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "pesados", pesados)'),
    );
    expect(pagina.indexOf('seTema(tema, "eixos-2"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "cor-predominante", cor)'),
    );
  });

  it("1 eixo (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão eixos", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eixos1.length).toBe(3);
    for (const l of d.eixos1) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.eixos1.length; i++)
      expect(d.eixos1[i - 1]!.valor).toBeGreaterThanOrEqual(d.eixos1[i]!.valor);

    // Confere com o helper puro (mesmo critério de pesados: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_1_EIXO],
      3,
    );
    expect(d.eixos1.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // São Paulo: % = 1 eixo / total da linha da dimensão eixos.
    const iSp = eixosMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = eixosMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasEixos.indexOf(SLUG_1_EIXO)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(eixosMapa, categoriasEixos, [
      SLUG_1_EIXO,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 1 eixo entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("eixos-1", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("eixos-1", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("eixos-1");
    expect(ids.indexOf("eixos-1")).toBe(ids.indexOf("eixos-2") + 1);

    const d = montarDestaques(dados, extras);
    for (const q of [
      "eixos",
      "eixo",
      "1 eixo",
      "um eixo",
      "eixo unico",
      "eixo único",
      "reboque",
      "semirreboque",
      "semi-reboque",
      "carreta",
      "moto",
      "motocicleta",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("eixos-1");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "eixos-1",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["eixos-1"].titulo).toBe(
      "Mais veículos de 1 eixo (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "eixos-1"');
    expect(pagina).toContain('titulo: "Mais veículos de 1 eixo (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "eixos", SLUG_1_EIXO, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "eixos-1", eixos1)');
    expect(pagina.indexOf('seTema(tema, "eixos-1"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "eixos-2", eixos2)'),
    );
    expect(pagina.indexOf('seTema(tema, "eixos-1"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "cor-predominante", cor)'),
    );
  });

  it("3 eixos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão eixos", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eixos3.length).toBe(3);
    for (const l of d.eixos3) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.eixos3.length; i++)
      expect(d.eixos3[i - 1]!.valor).toBeGreaterThanOrEqual(d.eixos3[i]!.valor);

    // Confere com o helper puro (mesmo critério de pesados: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_3_EIXOS],
      3,
    );
    expect(d.eixos3.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // São Paulo: % = 3 eixos / total da linha da dimensão eixos.
    const iSp = eixosMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = eixosMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasEixos.indexOf(SLUG_3_EIXOS)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(eixosMapa, categoriasEixos, [
      SLUG_3_EIXOS,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 3 eixos entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("eixos-3", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("eixos-3", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("eixos-3");
    expect(ids.indexOf("eixos-3")).toBe(ids.indexOf("eixos-1") + 1);

    const d = montarDestaques(dados, extras);
    for (const q of [
      "eixos",
      "eixo",
      "3 eixos",
      "tres eixos",
      "três eixos",
      "caminhao",
      "caminhão",
      "truck",
      "onibus",
      "ônibus",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("eixos-3");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "eixos-3",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["eixos-3"].titulo).toBe(
      "Mais veículos de 3 eixos (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "eixos-3"');
    expect(pagina).toContain('titulo: "Mais veículos de 3 eixos (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "eixos", SLUG_3_EIXOS, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "eixos-3", eixos3)');
    expect(pagina.indexOf('seTema(tema, "eixos-3"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "eixos-1", eixos1)'),
    );
    expect(pagina.indexOf('seTema(tema, "eixos-3"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "cor-predominante", cor)'),
    );
  });

  it("4 eixos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão eixos", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eixos4.length).toBe(3);
    for (const l of d.eixos4) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.eixos4.length; i++)
      expect(d.eixos4[i - 1]!.valor).toBeGreaterThanOrEqual(d.eixos4[i]!.valor);

    // Confere com o helper puro (mesmo critério de pesados: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_4_EIXOS],
      3,
    );
    expect(d.eixos4.map((x) => x.codigo)).toEqual(direto.map((x) => x.codigo));

    // São Paulo: % = 4 eixos / total da linha da dimensão eixos.
    const iSp = eixosMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = eixosMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasEixos.indexOf(SLUG_4_EIXOS)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(eixosMapa, categoriasEixos, [
      SLUG_4_EIXOS,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 4 eixos entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("eixos-4", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("eixos-4", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("eixos-4");
    expect(ids.indexOf("eixos-4")).toBe(ids.indexOf("eixos-3") + 1);

    const d = montarDestaques(dados, extras);
    for (const q of [
      "eixos",
      "eixo",
      "4 eixos",
      "quatro eixos",
      "caminhao",
      "caminhão",
      "truck",
      "onibus",
      "ônibus",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("eixos-4");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "eixos-4",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["eixos-4"].titulo).toBe(
      "Mais veículos de 4 eixos (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "eixos-4"');
    expect(pagina).toContain('titulo: "Mais veículos de 4 eixos (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "eixos", SLUG_4_EIXOS, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "eixos-4", eixos4)');
    expect(pagina.indexOf('seTema(tema, "eixos-4"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "eixos-3", eixos3)'),
    );
    expect(pagina.indexOf('seTema(tema, "eixos-4"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "cor-predominante", cor)'),
    );
  });

  it("5 ou mais eixos (%) entre cidades ≥ 50 mil, denominador = frota total da dimensão eixos", () => {
    const d = montarDestaques(dados, extras);
    expect(d.eixos5OuMais.length).toBe(3);
    for (const l of d.eixos5OuMais) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < d.eixos5OuMais.length; i++)
      expect(d.eixos5OuMais[i - 1]!.valor).toBeGreaterThanOrEqual(
        d.eixos5OuMais[i]!.valor,
      );

    // Confere com o helper puro (mesmo critério de pesados: total da linha).
    const direto = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_5_OU_MAIS_EIXOS],
      3,
    );
    expect(d.eixos5OuMais.map((x) => x.codigo)).toEqual(
      direto.map((x) => x.codigo),
    );

    // São Paulo: % = 5 ou mais eixos / total da linha da dimensão eixos.
    const iSp = eixosMapa.municipios.indexOf(3550308);
    expect(iSp).toBeGreaterThanOrEqual(0);
    const linha = eixosMapa.v[iSp]!;
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = linha[categoriasEixos.indexOf(SLUG_5_OU_MAIS_EIXOS)]!;
    const esperado = (parte / total) * 100;
    const m = pctSlugsCombustivelPorCodigo(eixosMapa, categoriasEixos, [
      SLUG_5_OU_MAIS_EIXOS,
    ]);
    expect(m.get("3550308")).toBeCloseTo(esperado, 9);
  });

  it("cartão 5 ou mais eixos entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("eixos-5-ou-mais", "perfil-restricoes")).toBe(
      true,
    );
    expect(cartaoPertenceAoTema("eixos-5-ou-mais", "combustivel")).toBe(false);
    const ids = filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id);
    expect(ids).toContain("eixos-5-ou-mais");
    expect(ids.indexOf("eixos-5-ou-mais")).toBe(ids.indexOf("eixos-4") + 1);

    const d = montarDestaques(dados, extras);
    for (const q of [
      "eixos",
      "eixo",
      "5 ou mais eixos",
      "cinco ou mais eixos",
      "5+ eixos",
      "caminhao",
      "caminhão",
      "truck",
      "onibus",
      "ônibus",
    ] as const) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain(
        "eixos-5-ou-mais",
      );
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "eixos-5-ou-mais",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE["eixos-5-ou-mais"].titulo).toBe(
      "Mais veículos de 5 ou mais eixos (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "eixos-5-ou-mais"');
    expect(pagina).toContain('titulo: "Mais veículos de 5 ou mais eixos (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "eixos", SLUG_5_OU_MAIS_EIXOS, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "eixos-5-ou-mais", eixos5OuMais)');
    expect(pagina.indexOf('seTema(tema, "eixos-5-ou-mais"')).toBeGreaterThan(
      pagina.indexOf('seTema(tema, "eixos-4", eixos4)'),
    );
    expect(pagina.indexOf('seTema(tema, "eixos-5-ou-mais"')).toBeLessThan(
      pagina.indexOf('seTema(tema, "cor-predominante", cor)'),
    );
  });

  it("brancos, pretos, prata, vermelhos, cinza, azul, verde, amarelo, marrom, laranja, bege, dourada, roxa, rosa, grená, fantasia e pesados respeitam recorte por UF e região", () => {
    const pr = montarDestaques(dados, extras, { regiao: null, uf: "PR" });
    expect(pr.brancos.length).toBeGreaterThan(0);
    expect(pr.pretos.length).toBeGreaterThan(0);
    expect(pr.prata.length).toBeGreaterThan(0);
    expect(pr.vermelhos.length).toBeGreaterThan(0);
    expect(pr.cinza.length).toBeGreaterThan(0);
    expect(pr.azul.length).toBeGreaterThan(0);
    expect(pr.verde.length).toBeGreaterThan(0);
    expect(pr.amarelo.length).toBeGreaterThan(0);
    expect(pr.marrom.length).toBeGreaterThan(0);
    expect(pr.laranja.length).toBeGreaterThan(0);
    expect(pr.bege.length).toBeGreaterThan(0);
    expect(pr.dourada.length).toBeGreaterThan(0);
    expect(pr.roxa.length).toBeGreaterThan(0);
    expect(pr.rosa.length).toBeGreaterThan(0);
    expect(pr.grena.length).toBeGreaterThan(0);
    expect(pr.fantasia.length).toBeGreaterThan(0);
    expect(pr.pesados.length).toBeGreaterThan(0);
    expect(pr.eixos2.length).toBeGreaterThan(0);
    expect(pr.eixos1.length).toBeGreaterThan(0);
    expect(pr.eixos3.length).toBeGreaterThan(0);
    expect(pr.eixos4.length).toBeGreaterThan(0);
    expect(pr.eixos5OuMais.length).toBeGreaterThan(0);
    for (const l of [
      ...pr.brancos,
      ...pr.pretos,
      ...pr.prata,
      ...pr.vermelhos,
      ...pr.cinza,
      ...pr.azul,
      ...pr.verde,
      ...pr.amarelo,
      ...pr.marrom,
      ...pr.laranja,
      ...pr.bege,
      ...pr.dourada,
      ...pr.roxa,
      ...pr.rosa,
      ...pr.grena,
      ...pr.fantasia,
      ...pr.pesados,
      ...pr.eixos2,
      ...pr.eixos1,
      ...pr.eixos3,
      ...pr.eixos4,
      ...pr.eixos5OuMais,
    ]) {
      expect(l.uf).toBe("PR");
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const ne = montarDestaques(dados, extras, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.brancos.length).toBeGreaterThan(0);
    expect(ne.pretos.length).toBeGreaterThan(0);
    expect(ne.prata.length).toBeGreaterThan(0);
    expect(ne.vermelhos.length).toBeGreaterThan(0);
    expect(ne.cinza.length).toBeGreaterThan(0);
    expect(ne.azul.length).toBeGreaterThan(0);
    expect(ne.verde.length).toBeGreaterThan(0);
    expect(ne.amarelo.length).toBeGreaterThan(0);
    expect(ne.marrom.length).toBeGreaterThan(0);
    expect(ne.laranja.length).toBeGreaterThan(0);
    expect(ne.bege.length).toBeGreaterThan(0);
    expect(ne.dourada.length).toBeGreaterThan(0);
    expect(ne.roxa.length).toBeGreaterThan(0);
    expect(ne.rosa.length).toBeGreaterThan(0);
    expect(ne.grena.length).toBeGreaterThan(0);
    expect(ne.fantasia.length).toBeGreaterThan(0);
    expect(ne.pesados.length).toBeGreaterThan(0);
    expect(ne.eixos2.length).toBeGreaterThan(0);
    expect(ne.eixos1.length).toBeGreaterThan(0);
    expect(ne.eixos3.length).toBeGreaterThan(0);
    expect(ne.eixos4.length).toBeGreaterThan(0);
    expect(ne.eixos5OuMais.length).toBeGreaterThan(0);
    for (const l of [
      ...ne.brancos,
      ...ne.pretos,
      ...ne.prata,
      ...ne.vermelhos,
      ...ne.cinza,
      ...ne.azul,
      ...ne.verde,
      ...ne.amarelo,
      ...ne.marrom,
      ...ne.laranja,
      ...ne.bege,
      ...ne.dourada,
      ...ne.roxa,
      ...ne.rosa,
      ...ne.grena,
      ...ne.fantasia,
      ...ne.pesados,
      ...ne.eixos2,
      ...ne.eixos1,
      ...ne.eixos3,
      ...ne.eixos4,
      ...ne.eixos5OuMais,
    ]) {
      expect(ufsNe.has(l.uf)).toBe(true);
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem cor/eixos, brancos, pretos, prata, vermelhos, cinza, azul, verde, amarelo, marrom, laranja, bege, dourada, roxa, rosa, grená, fantasia e pesados ficam vazios", () => {
    const d = montarDestaques(dados, {
      historico,
      combustivel: extras.combustivel,
      potencia: extras.potencia,
      especie: extras.especie,
      restricao: extras.restricao,
    });
    expect(d.brancos).toEqual([]);
    expect(d.pretos).toEqual([]);
    expect(d.prata).toEqual([]);
    expect(d.vermelhos).toEqual([]);
    expect(d.cinza).toEqual([]);
    expect(d.azul).toEqual([]);
    expect(d.verde).toEqual([]);
    expect(d.amarelo).toEqual([]);
    expect(d.marrom).toEqual([]);
    expect(d.laranja).toEqual([]);
    expect(d.bege).toEqual([]);
    expect(d.dourada).toEqual([]);
    expect(d.roxa).toEqual([]);
    expect(d.rosa).toEqual([]);
    expect(d.grena).toEqual([]);
    expect(d.fantasia).toEqual([]);
    expect(d.pesados).toEqual([]);
    expect(d.eixos2).toEqual([]);
    expect(d.eixos1).toEqual([]);
    expect(d.eixos3).toEqual([]);
    expect(d.eixos4).toEqual([]);
    expect(d.eixos5OuMais).toEqual([]);
  });

  it("piso populacional: ninguém abaixo de 50 mil no top", () => {
    const br = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_BRANCA],
      20,
    );
    const pt = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_PRETA],
      20,
    );
    const pa = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_PRATA],
      20,
    );
    const vr = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_VERMELHA],
      20,
    );
    const cz = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_CINZA],
      20,
    );
    const az = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_AZUL],
      20,
    );
    const vd = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_VERDE],
      20,
    );
    const am = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_AMARELA],
      20,
    );
    const mr = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_MARROM],
      20,
    );
    const lr = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_LARANJA],
      20,
    );
    const bg = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_BEGE],
      20,
    );
    const dr = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_DOURADA],
      20,
    );
    const rx = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_ROXA],
      20,
    );
    const rs = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_ROSA],
      20,
    );
    const gr = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_GRENA],
      20,
    );
    const fa = topPorPctCombustivel(
      dados,
      corMapa,
      categoriasCor,
      [SLUG_FANTASIA],
      20,
    );
    const pe = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      SLUGS_EIXOS_PESADOS,
      20,
    );
    const e2 = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_2_EIXOS],
      20,
    );
    expect(e2.length).toBeGreaterThan(0);
    const e1 = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_1_EIXO],
      20,
    );
    expect(e1.length).toBeGreaterThan(0);
    const e3 = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_3_EIXOS],
      20,
    );
    expect(e3.length).toBeGreaterThan(0);
    const e4 = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_4_EIXOS],
      20,
    );
    expect(e4.length).toBeGreaterThan(0);
    const e5 = topPorPctCombustivel(
      dados,
      eixosMapa,
      categoriasEixos,
      [SLUG_5_OU_MAIS_EIXOS],
      20,
    );
    expect(e5.length).toBeGreaterThan(0);
    for (const l of [
      ...br,
      ...pt,
      ...pa,
      ...vr,
      ...cz,
      ...az,
      ...vd,
      ...am,
      ...mr,
      ...lr,
      ...bg,
      ...dr,
      ...rx,
      ...rs,
      ...gr,
      ...fa,
      ...pe,
      ...e2,
      ...e1,
      ...e3,
      ...e4,
      ...e5,
    ]) {
      expect(l.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("cartão pretos entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("pretos", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("pretos", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("pretos");

    const d = montarDestaques(dados, extras);
    for (const q of ["pretos", "cor preta", "Mais veículos pretos"]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("pretos");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "pretos",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.pretos.titulo).toBe(
      "Mais veículos pretos (%)",
    );
  });

  it("cartão prata entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("prata", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("prata", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("prata");

    const d = montarDestaques(dados, extras);
    for (const q of ["prata", "cor prata", "Mais veículos prata"]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("prata");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "prata",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.prata.titulo).toBe("Mais veículos prata (%)");
  });

  it("cartão vermelhos entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("vermelhos", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("vermelhos", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("vermelhos");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "vermelhos",
      "vermelha",
      "cor vermelha",
      "Mais veículos vermelhos",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("vermelhos");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "vermelhos",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.vermelhos.titulo).toBe(
      "Mais veículos vermelhos (%)",
    );
  });

  it("cartão cinza entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("cinza", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("cinza", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("cinza");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "cinza",
      "grafite",
      "cor",
      "cor cinza",
      "Mais veículos cinza",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("cinza");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "cinza",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.cinza.titulo).toBe("Mais veículos cinza (%)");
  });

  it("cartão azul entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("azul", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("azul", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("azul");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "azul",
      "azuis",
      "cor",
      "cores",
      "pintura",
      "Mais veículos azuis",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("azul");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "azul",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.azul.titulo).toBe("Mais veículos azuis (%)");
  });

  it("cartão verde entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("verde", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("verde", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("verde");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "verde",
      "verdes",
      "cor",
      "cores",
      "esmeralda",
      "musgo",
      "Mais veículos verdes",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("verde");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "verde",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.verde.titulo).toBe("Mais veículos verdes (%)");
  });

  it("cartão amarelo entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("amarelo", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("amarelo", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("amarelo");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "amarelo",
      "amarelos",
      "amarela",
      "cor",
      "cores",
      "taxi",
      "ouro",
      "Mais veículos amarelos",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("amarelo");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "amarelo",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.amarelo.titulo).toBe(
      "Mais veículos amarelos (%)",
    );
  });

  it("cartão marrom entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("marrom", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("marrom", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("marrom");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "marrom",
      "marrons",
      "cafe",
      "bronze",
      "terracota",
      "cor",
      "cores",
      "Mais veículos marrons",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("marrom");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "marrom",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.marrom.titulo).toBe(
      "Mais veículos marrons (%)",
    );
  });

  it("cartão laranja entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("laranja", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("laranja", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("laranja");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "laranja",
      "laranjas",
      "alaranjado",
      "cobre",
      "tangerina",
      "cor",
      "cores",
      "Mais veículos laranjas",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("laranja");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "laranja",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.laranja.titulo).toBe(
      "Mais veículos laranjas (%)",
    );
  });

  it("cartão bege entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("bege", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("bege", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("bege");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "bege",
      "beges",
      "creme",
      "areia",
      "champanhe",
      "cor",
      "cores",
      "Mais veículos beges",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("bege");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "bege",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.bege.titulo).toBe("Mais veículos beges (%)");

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "bege"');
    expect(pagina).toContain('titulo: "Mais veículos beges (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "cor", SLUG_BEGE, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "bege", bege)');
  });

  it("cartão dourada entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("dourada", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("dourada", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("dourada");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "dourada",
      "dourado",
      "dourados",
      "douradas",
      "ouro",
      "cor",
      "cores",
      "Mais veículos dourados",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("dourada");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "dourada",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.dourada.titulo).toBe(
      "Mais veículos dourados (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "dourada"');
    expect(pagina).toContain('titulo: "Mais veículos dourados (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "cor", SLUG_DOURADA, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "dourada", dourada)');
  });

  it("cartão roxa entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("roxa", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("roxa", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("roxa");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "roxa",
      "roxo",
      "roxos",
      "roxas",
      "violeta",
      "lilas",
      "lilás",
      "purpura",
      "púrpura",
      "cor",
      "cores",
      "Mais veículos roxos",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("roxa");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "roxa",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.roxa.titulo).toBe("Mais veículos roxos (%)");

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "roxa"');
    expect(pagina).toContain('titulo: "Mais veículos roxos (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "cor", SLUG_ROXA, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "roxa", roxa)');
  });

  it("cartão rosa entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("rosa", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("rosa", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("rosa");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "rosa",
      "rosas",
      "pink",
      "magenta",
      "cor",
      "cores",
      "Mais veículos rosas",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("rosa");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "rosa",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.rosa.titulo).toBe("Mais veículos rosas (%)");

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "rosa"');
    expect(pagina).toContain('titulo: "Mais veículos rosas (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "cor", SLUG_ROSA, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "rosa", rosa)');
  });

  it("cartão grená entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("grena", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("grena", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("grena");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "grena",
      "grená",
      "vinho",
      "bordo",
      "bordô",
      "cor",
      "cores",
      "Mais veículos grená",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("grena");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "grena",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.grena.titulo).toBe("Mais veículos grená (%)");

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "grena"');
    expect(pagina).toContain('titulo: "Mais veículos grená (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "cor", SLUG_GRENA, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "grena", grena)');
  });

  it("cartão fantasia entra em perfil-restricoes e busca por sinônimos", () => {
    expect(cartaoPertenceAoTema("fantasia", "perfil-restricoes")).toBe(true);
    expect(cartaoPertenceAoTema("fantasia", "combustivel")).toBe(false);
    expect(
      filtrarCartoesPorTema("perfil-restricoes").map((c) => c.id),
    ).toContain("fantasia");

    const d = montarDestaques(dados, extras);
    for (const q of [
      "fantasia",
      "fantasias",
      "multicolorido",
      "multicolorida",
      "envelopado",
      "plotado",
      "cor",
      "cores",
      "Mais veículos fantasia",
    ]) {
      expect(filtrarCartoesPorBusca("todos", q, d)).toContain("fantasia");
      expect(filtrarCartoesPorBusca("perfil-restricoes", q, d)).toContain(
        "fantasia",
      );
    }
    expect(BUSCA_CARTAO_DESTAQUE.fantasia.titulo).toBe(
      "Mais veículos fantasia (%)",
    );

    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('id: "fantasia"');
    expect(pagina).toContain('titulo: "Mais veículos fantasia (%)"');
    expect(pagina).toContain(
      'linkMapaDimensao(window.location.pathname, "cor", SLUG_FANTASIA, filtro, "pct")',
    );
    expect(pagina).toContain('seTema(tema, "fantasia", fantasia)');
  });
});

describe("atalhos Comparar top 3 e ranking MM nos destaques", () => {
  it("marcas: 3 itens geram link com até 3 slugs", () => {
    expect(linkCompararTopMM("marcas", ["fiat", "vw", "gm"])).toBe(
      "#/comparar/marcas?itens=fiat,vw,gm",
    );
  });

  it("marcas: 2 itens geram link; <2 retorna null", () => {
    expect(linkCompararTopMM("marcas", ["fiat", "vw"])).toBe(
      "#/comparar/marcas?itens=fiat,vw",
    );
    expect(linkCompararTopMM("marcas", ["fiat"])).toBeNull();
    expect(linkCompararTopMM("marcas", [])).toBeNull();
  });

  it("modelos: 3 itens com marca/slug; 2 itens; <2 null", () => {
    expect(
      linkCompararTopMM("modelos", [
        "volkswagen/gol",
        "fiat/uno",
        "toyota/hilux",
      ]),
    ).toBe("#/comparar/modelos?itens=volkswagen/gol,fiat/uno,toyota/hilux");
    expect(linkCompararTopMM("modelos", ["volkswagen/gol", "fiat/uno"])).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
    );
    expect(linkCompararTopMM("modelos", ["volkswagen/gol"])).toBeNull();
  });

  it("usa os slugs reais do top 3 de marcas e modelos", () => {
    const d = montarDestaques(dados, extras);
    expect(
      linkCompararTopMM(
        "marcas",
        d.marcas.map((m) => m.slug),
      ),
    ).toBe(`#/comparar/marcas?itens=${d.marcas.map((m) => m.slug).join(",")}`);
    expect(
      linkCompararTopMM(
        "modelos",
        d.modelos.map((m) => `${m.marcaSlug}/${m.slug}`),
      ),
    ).toBe(
      `#/comparar/modelos?itens=${d.modelos
        .map((m) => `${m.marcaSlug}/${m.slug}`)
        .join(",")}`,
    );
  });

  it("Ver ranking de modelos abre a aba modelos", () => {
    expect(hashRankingModelosDestaques()).toBe("#/ranking?tipo=modelos");
  });

  it("Ver ranking de marcas por idade aponta a ordem correta", () => {
    expect(hashRankingMarcasIdadeDestaques("mais-novos")).toBe(
      "#/ranking?tipo=marcas&ord=idade-asc",
    );
    expect(hashRankingMarcasIdadeDestaques("mais-antigos")).toBe(
      "#/ranking?tipo=marcas&ord=idade",
    );
  });

  it("Ver ranking de modelos por idade aponta ordem e com_modelo=1", () => {
    expect(hashRankingModelosIdadeDestaques("mais-novos")).toBe(
      "#/ranking?tipo=modelos&ord=idade-asc&com_modelo=1",
    );
    expect(hashRankingModelosIdadeDestaques("mais-antigos")).toBe(
      "#/ranking?tipo=modelos&ord=idade&com_modelo=1",
    );
  });

  it("Ver ranking de marcas importadas e espalhadas aponta a ordem correta", () => {
    expect(hashRankingMarcasImportadosDestaques()).toBe(
      "#/ranking?tipo=marcas&ord=importados",
    );
    expect(hashRankingMarcasEspalhadosDestaques()).toBe(
      `#/ranking?tipo=marcas&ord=municipios&min=${MINIMO_AUTOMATICO}`,
    );
  });

  it("Ver ranking de modelos importados e espalhados aponta ordem, com_modelo e min", () => {
    expect(hashRankingModelosImportadosDestaques()).toBe(
      "#/ranking?tipo=modelos&ord=importados&com_modelo=1",
    );
    expect(hashRankingModelosEspalhadosDestaques()).toBe(
      `#/ranking?tipo=modelos&ord=municipios&min=${MINIMO_AUTOMATICO}&com_modelo=1`,
    );
  });
});

describe("marcas com frota mais nova e mais antiga", () => {
  const marca = (
    id: number,
    nome: string,
    slug: string,
    total: number,
    grupo: IndiceMM["marcas"][number]["grupo"] = "veiculo",
  ): IndiceMM["marcas"][number] => ({
    id,
    nome,
    slug,
    grupo,
    total,
    arquivo: -1,
  });

  const indiceIdade: IndiceMM = {
    ...indice,
    mes: "2026-10",
    marcas: [
      marca(0, "NovaGrande", "nova-grande", 50_000),
      marca(1, "AntigaGrande", "antiga-grande", 40_000),
      marca(2, "MeioTermo", "meio-termo", 30_000),
      marca(3, "MinimaExata", "minima-exata", MINIMO_AUTOMATICO),
      marca(4, "PequenaNova", "pequena-nova", MINIMO_AUTOMATICO - 1),
      marca(5, "ReboqueVelho", "reboque-velho", 80_000, "reboque"),
      marca(6, "SemIdade", "sem-idade", 20_000),
    ],
    modelos: [],
  };

  const detalhesIdade: DetalhesMM = {
    marcas: [
      { idade: 3.0, importados: 0, municipios: 100 },
      { idade: 25.0, importados: 0, municipios: 100 },
      { idade: 12.0, importados: 0, municipios: 100 },
      { idade: 2.5, importados: 0, municipios: 50 },
      { idade: 1.0, importados: 0, municipios: 10 },
      { idade: 40.0, importados: 0, municipios: 200 },
      { idade: null, importados: 0, municipios: 20 },
    ],
    modelos: [],
  };

  it("filtra frota mínima automática (≥ 10.000) e ignora sem idade / não-veículo", () => {
    const novas = topMarcasFrotaMaisNova(indiceIdade, detalhesIdade, 10);
    const slugs = novas.map((m) => m.slug);
    expect(slugs).not.toContain("pequena-nova");
    expect(slugs).not.toContain("reboque-velho");
    expect(slugs).not.toContain("sem-idade");
    expect(slugs).toContain("minima-exata");
    expect(novas.every((m) => m.total >= MINIMO_AUTOMATICO)).toBe(true);
  });

  it("ordena mais novas (menor idade) e preenche ano médio", () => {
    const novas = topMarcasFrotaMaisNova(indiceIdade, detalhesIdade, 5);
    expect(novas.map((m) => m.slug)).toEqual([
      "minima-exata",
      "nova-grande",
      "meio-termo",
      "antiga-grande",
    ]);
    expect(novas[0]!.idade).toBe(2.5);
    expect(novas[0]!.anoMedio).toBeCloseTo(2026 - 2.5, 9);
    expect(novas[1]!.idade).toBeLessThan(novas[2]!.idade);
  });

  it("ordena mais antigas (maior idade)", () => {
    const antigas = topMarcasFrotaMaisAntiga(indiceIdade, detalhesIdade, 5);
    expect(antigas.map((m) => m.slug)).toEqual([
      "antiga-grande",
      "meio-termo",
      "nova-grande",
      "minima-exata",
    ]);
    expect(antigas[0]!.idade).toBe(25);
    expect(antigas[0]!.anoMedio).toBeCloseTo(2026 - 25, 9);
    for (let i = 1; i < antigas.length; i++)
      expect(antigas[i - 1]!.idade).toBeGreaterThanOrEqual(antigas[i]!.idade);
  });

  it("ausência fora do recorte Brasil (UF/região) mesmo com detalhes", () => {
    const extrasIdade = {
      ...extras,
      detalhes: detalhesIdade,
      indice: indiceIdade,
    };
    const br = montarDestaques(dados, extrasIdade, FILTRO_DESTAQUES_PADRAO);
    expect(br.marcasMaisNovas.length).toBeGreaterThan(0);
    expect(br.marcasMaisAntigas.length).toBeGreaterThan(0);
    expect(br.marcasMaisNovas).toEqual(
      topMarcasFrotaMaisNova(indiceIdade, detalhesIdade, 5),
    );
    expect(br.marcasMaisAntigas).toEqual(
      topMarcasFrotaMaisAntiga(indiceIdade, detalhesIdade, 5),
    );

    const pr = montarDestaques(dados, extrasIdade, {
      regiao: null,
      uf: "PR",
    });
    expect(pr.marcasMaisNovas).toEqual([]);
    expect(pr.marcasMaisAntigas).toEqual([]);

    const ne = montarDestaques(dados, extrasIdade, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.marcasMaisNovas).toEqual([]);
    expect(ne.marcasMaisAntigas).toEqual([]);
  });

  it("sem detalhes MM, listas de idade ficam vazias no Brasil", () => {
    const d = montarDestaques(dados, extras, FILTRO_DESTAQUES_PADRAO);
    expect(d.marcasMaisNovas).toEqual([]);
    expect(d.marcasMaisAntigas).toEqual([]);
    expect(d.modelosMaisNovos).toEqual([]);
    expect(d.modelosMaisAntigos).toEqual([]);
    expect(d.marcasMaisImportadas).toEqual([]);
    expect(d.marcasMaisEspalhadas).toEqual([]);
    expect(d.modelosMaisImportados).toEqual([]);
    expect(d.modelosMaisEspalhados).toEqual([]);
  });
});

describe("modelos com frota mais nova e mais antiga", () => {
  const marca = (
    id: number,
    nome: string,
    slug: string,
  ): IndiceMM["marcas"][number] => ({
    id,
    nome,
    slug,
    grupo: "veiculo",
    total: 100_000,
    arquivo: -1,
  });

  const modelo = (
    id: number,
    marcaId: number,
    nome: string,
    slug: string,
    total: number,
    grupo: IndiceMM["modelos"][number]["grupo"] = "veiculo",
  ): IndiceMM["modelos"][number] => ({
    id,
    marca: marcaId,
    nome,
    slug,
    grupo,
    total,
  });

  const indiceModelosIdade: IndiceMM = {
    ...indice,
    mes: "2026-10",
    marcas: [
      marca(0, "Alpha", "alpha"),
      marca(1, "Beta", "beta"),
      marca(2, "Gama", "gama"),
    ],
    modelos: [
      modelo(0, 0, "NovoGrande", "novo-grande", 50_000),
      modelo(1, 0, "AntigoGrande", "antigo-grande", 40_000),
      modelo(2, 1, "MeioTermo", "meio-termo", 30_000),
      modelo(3, 1, "MinimaExata", "minima-exata", MINIMO_AUTOMATICO),
      modelo(4, 2, "PequenoNovo", "pequeno-novo", MINIMO_AUTOMATICO - 1),
      modelo(5, 2, "ReboqueVelho", "reboque-velho", 80_000, "reboque"),
      modelo(6, 0, "SemIdade", "sem-idade", 20_000),
      modelo(
        7,
        1,
        NOME_SEM_MODELO_INFORMADO,
        SLUG_SEM_MODELO_INFORMADO,
        90_000,
      ),
    ],
  };

  const detalhesModelosIdade: DetalhesMM = {
    marcas: [],
    modelos: [
      { idade: 3.0, importados: 0, municipios: 100 },
      { idade: 25.0, importados: 0, municipios: 100 },
      { idade: 12.0, importados: 0, municipios: 100 },
      { idade: 2.5, importados: 0, municipios: 50 },
      { idade: 1.0, importados: 0, municipios: 10 },
      { idade: 40.0, importados: 0, municipios: 200 },
      { idade: null, importados: 0, municipios: 20 },
      { idade: 0.5, importados: 0, municipios: 300 },
    ],
  };

  it("filtra frota mínima, Sem modelo informado e ignora sem idade / não-veículo", () => {
    const novos = topModelosFrotaMaisNova(
      indiceModelosIdade,
      detalhesModelosIdade,
      10,
    );
    const chaves = novos.map((m) => `${m.marcaSlug}/${m.slug}`);
    expect(chaves).not.toContain("gama/pequeno-novo");
    expect(chaves).not.toContain("gama/reboque-velho");
    expect(chaves).not.toContain("alpha/sem-idade");
    expect(chaves).not.toContain(`beta/${SLUG_SEM_MODELO_INFORMADO}`);
    expect(novos.every((m) => m.nome !== NOME_SEM_MODELO_INFORMADO)).toBe(true);
    expect(chaves).toContain("beta/minima-exata");
    expect(novos.every((m) => m.total >= MINIMO_AUTOMATICO)).toBe(true);
  });

  it("ordena mais novos (menor idade) e preenche ano médio + marca", () => {
    const novos = topModelosFrotaMaisNova(
      indiceModelosIdade,
      detalhesModelosIdade,
      5,
    );
    expect(novos.map((m) => `${m.marcaSlug}/${m.slug}`)).toEqual([
      "beta/minima-exata",
      "alpha/novo-grande",
      "beta/meio-termo",
      "alpha/antigo-grande",
    ]);
    expect(novos[0]!.idade).toBe(2.5);
    expect(novos[0]!.anoMedio).toBeCloseTo(2026 - 2.5, 9);
    expect(novos[0]!.marcaNome).toBe("Beta");
    expect(novos[0]!.nome).toBe("MinimaExata");
    expect(novos[1]!.idade).toBeLessThan(novos[2]!.idade);
  });

  it("ordena mais antigos (maior idade)", () => {
    const antigos = topModelosFrotaMaisAntiga(
      indiceModelosIdade,
      detalhesModelosIdade,
      5,
    );
    expect(antigos.map((m) => `${m.marcaSlug}/${m.slug}`)).toEqual([
      "alpha/antigo-grande",
      "beta/meio-termo",
      "alpha/novo-grande",
      "beta/minima-exata",
    ]);
    expect(antigos[0]!.idade).toBe(25);
    expect(antigos[0]!.anoMedio).toBeCloseTo(2026 - 25, 9);
    for (let i = 1; i < antigos.length; i++)
      expect(antigos[i - 1]!.idade).toBeGreaterThanOrEqual(antigos[i]!.idade);
  });

  it("ausência fora do recorte Brasil (UF/região) mesmo com detalhes", () => {
    const extrasIdade = {
      ...extras,
      detalhes: detalhesModelosIdade,
      indice: indiceModelosIdade,
    };
    const br = montarDestaques(dados, extrasIdade, FILTRO_DESTAQUES_PADRAO);
    expect(br.modelosMaisNovos.length).toBeGreaterThan(0);
    expect(br.modelosMaisAntigos.length).toBeGreaterThan(0);
    expect(br.modelosMaisNovos).toEqual(
      topModelosFrotaMaisNova(indiceModelosIdade, detalhesModelosIdade, 5),
    );
    expect(br.modelosMaisAntigos).toEqual(
      topModelosFrotaMaisAntiga(indiceModelosIdade, detalhesModelosIdade, 5),
    );

    const pr = montarDestaques(dados, extrasIdade, {
      regiao: null,
      uf: "PR",
    });
    expect(pr.modelosMaisNovos).toEqual([]);
    expect(pr.modelosMaisAntigos).toEqual([]);

    const ne = montarDestaques(dados, extrasIdade, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.modelosMaisNovos).toEqual([]);
    expect(ne.modelosMaisAntigos).toEqual([]);
  });
});

describe("marcas mais importadas e mais espalhadas", () => {
  const marca = (
    id: number,
    nome: string,
    slug: string,
    total: number,
    grupo: IndiceMM["marcas"][number]["grupo"] = "veiculo",
  ): IndiceMM["marcas"][number] => ({
    id,
    nome,
    slug,
    grupo,
    total,
    arquivo: -1,
  });

  const indiceImpEsp: IndiceMM = {
    ...indice,
    mes: "2026-10",
    marcas: [
      marca(0, "ImportadaGrande", "importada-grande", 50_000),
      marca(1, "EspalhadaGrande", "espalhada-grande", 40_000),
      marca(2, "MeioTermo", "meio-termo", 30_000),
      marca(3, "MinimaExata", "minima-exata", MINIMO_AUTOMATICO),
      marca(4, "PequenaImportada", "pequena-importada", MINIMO_AUTOMATICO - 1),
      marca(5, "ReboqueImportado", "reboque-importado", 80_000, "reboque"),
      marca(6, "SemImportados", "sem-importados", 20_000),
    ],
    modelos: [],
  };

  const detalhesImpEsp: DetalhesMM = {
    marcas: [
      { idade: 5, importados: 40_000, municipios: 200 },
      { idade: 8, importados: 4_000, municipios: 4_000 },
      { idade: 10, importados: 9_000, municipios: 1_500 },
      { idade: 4, importados: 8_000, municipios: 3_000 },
      { idade: 2, importados: 9_000, municipios: 5_000 },
      { idade: 12, importados: 70_000, municipios: 5_500 },
      { idade: 7, importados: 0, municipios: 100 },
    ],
    modelos: [],
  };

  it("filtra frota mínima automática (≥ 10.000) e ignora não-veículo", () => {
    const importadas = topMarcasMaisImportadas(
      indiceImpEsp,
      detalhesImpEsp,
      10,
    );
    const espalhadas = topMarcasMaisEspalhadas(
      indiceImpEsp,
      detalhesImpEsp,
      10,
    );
    for (const lista of [importadas, espalhadas]) {
      const slugs = lista.map((m) => m.slug);
      expect(slugs).not.toContain("pequena-importada");
      expect(slugs).not.toContain("reboque-importado");
      expect(slugs).toContain("minima-exata");
      expect(lista.every((m) => m.total >= MINIMO_AUTOMATICO)).toBe(true);
    }
  });

  it("ordena mais importadas (% importados) e preenche a fração", () => {
    const importadas = topMarcasMaisImportadas(indiceImpEsp, detalhesImpEsp, 5);
    // Empate em 80%: desempate por frota (importada-grande > minima-exata).
    expect(importadas.map((m) => m.slug)).toEqual([
      "importada-grande",
      "minima-exata",
      "meio-termo",
      "espalhada-grande",
      "sem-importados",
    ]);
    expect(importadas[0]!.pctImportados).toBeCloseTo(0.8, 9);
    expect(importadas[1]!.pctImportados).toBeCloseTo(0.8, 9);
    expect(importadas[0]!.total).toBeGreaterThan(importadas[1]!.total);
    for (let i = 1; i < importadas.length; i++)
      expect(importadas[i - 1]!.pctImportados).toBeGreaterThanOrEqual(
        importadas[i]!.pctImportados,
      );
  });

  it("ordena mais espalhadas (nº de municípios)", () => {
    const espalhadas = topMarcasMaisEspalhadas(indiceImpEsp, detalhesImpEsp, 5);
    expect(espalhadas.map((m) => m.slug)).toEqual([
      "espalhada-grande",
      "minima-exata",
      "meio-termo",
      "importada-grande",
      "sem-importados",
    ]);
    expect(espalhadas[0]!.municipios).toBe(4_000);
    for (let i = 1; i < espalhadas.length; i++)
      expect(espalhadas[i - 1]!.municipios).toBeGreaterThanOrEqual(
        espalhadas[i]!.municipios,
      );
  });

  it("ausência fora do recorte Brasil (UF/região) mesmo com detalhes", () => {
    const extrasImpEsp = {
      ...extras,
      detalhes: detalhesImpEsp,
      indice: indiceImpEsp,
    };
    const br = montarDestaques(dados, extrasImpEsp, FILTRO_DESTAQUES_PADRAO);
    expect(br.marcasMaisImportadas.length).toBeGreaterThan(0);
    expect(br.marcasMaisEspalhadas.length).toBeGreaterThan(0);
    expect(br.marcasMaisImportadas).toEqual(
      topMarcasMaisImportadas(indiceImpEsp, detalhesImpEsp, 5),
    );
    expect(br.marcasMaisEspalhadas).toEqual(
      topMarcasMaisEspalhadas(indiceImpEsp, detalhesImpEsp, 5),
    );

    const pr = montarDestaques(dados, extrasImpEsp, {
      regiao: null,
      uf: "PR",
    });
    expect(pr.marcasMaisImportadas).toEqual([]);
    expect(pr.marcasMaisEspalhadas).toEqual([]);

    const ne = montarDestaques(dados, extrasImpEsp, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.marcasMaisImportadas).toEqual([]);
    expect(ne.marcasMaisEspalhadas).toEqual([]);
  });
});

describe("modelos mais importados e mais espalhados", () => {
  const marca = (
    id: number,
    nome: string,
    slug: string,
  ): IndiceMM["marcas"][number] => ({
    id,
    nome,
    slug,
    grupo: "veiculo",
    total: 100_000,
    arquivo: -1,
  });

  const modelo = (
    id: number,
    marcaId: number,
    nome: string,
    slug: string,
    total: number,
    grupo: IndiceMM["modelos"][number]["grupo"] = "veiculo",
  ): IndiceMM["modelos"][number] => ({
    id,
    marca: marcaId,
    nome,
    slug,
    grupo,
    total,
  });

  const indiceModelosImpEsp: IndiceMM = {
    ...indice,
    mes: "2026-10",
    marcas: [
      marca(0, "Alpha", "alpha"),
      marca(1, "Beta", "beta"),
      marca(2, "Gama", "gama"),
    ],
    modelos: [
      modelo(0, 0, "ImportadoGrande", "importado-grande", 50_000),
      modelo(1, 0, "EspalhadoGrande", "espalhado-grande", 40_000),
      modelo(2, 1, "MeioTermo", "meio-termo", 30_000),
      modelo(3, 1, "MinimaExata", "minima-exata", MINIMO_AUTOMATICO),
      modelo(
        4,
        2,
        "PequenoImportado",
        "pequeno-importado",
        MINIMO_AUTOMATICO - 1,
      ),
      modelo(5, 2, "ReboqueImportado", "reboque-importado", 80_000, "reboque"),
      modelo(6, 0, "SemImportados", "sem-importados", 20_000),
      modelo(
        7,
        1,
        NOME_SEM_MODELO_INFORMADO,
        SLUG_SEM_MODELO_INFORMADO,
        90_000,
      ),
    ],
  };

  const detalhesModelosImpEsp: DetalhesMM = {
    marcas: [],
    modelos: [
      { idade: 5, importados: 40_000, municipios: 200 },
      { idade: 8, importados: 4_000, municipios: 4_000 },
      { idade: 10, importados: 9_000, municipios: 1_500 },
      { idade: 4, importados: 8_000, municipios: 3_000 },
      { idade: 2, importados: 9_000, municipios: 5_000 },
      { idade: 12, importados: 70_000, municipios: 5_500 },
      { idade: 7, importados: 0, municipios: 100 },
      { idade: 1, importados: 80_000, municipios: 5_000 },
    ],
  };

  it("filtra frota mínima, Sem modelo informado e ignora não-veículo", () => {
    const importados = topModelosMaisImportados(
      indiceModelosImpEsp,
      detalhesModelosImpEsp,
      10,
    );
    const espalhados = topModelosMaisEspalhados(
      indiceModelosImpEsp,
      detalhesModelosImpEsp,
      10,
    );
    for (const lista of [importados, espalhados]) {
      const chaves = lista.map((m) => `${m.marcaSlug}/${m.slug}`);
      expect(chaves).not.toContain("gama/pequeno-importado");
      expect(chaves).not.toContain("gama/reboque-importado");
      expect(chaves).not.toContain(`beta/${SLUG_SEM_MODELO_INFORMADO}`);
      expect(lista.every((m) => m.nome !== NOME_SEM_MODELO_INFORMADO)).toBe(
        true,
      );
      expect(chaves).toContain("beta/minima-exata");
      expect(lista.every((m) => m.total >= MINIMO_AUTOMATICO)).toBe(true);
    }
  });

  it("ordena mais importados (% importados) e preenche a fração + marca", () => {
    const importados = topModelosMaisImportados(
      indiceModelosImpEsp,
      detalhesModelosImpEsp,
      5,
    );
    // Empate em 80%: desempate por frota (importado-grande > minima-exata).
    expect(importados.map((m) => `${m.marcaSlug}/${m.slug}`)).toEqual([
      "alpha/importado-grande",
      "beta/minima-exata",
      "beta/meio-termo",
      "alpha/espalhado-grande",
      "alpha/sem-importados",
    ]);
    expect(importados[0]!.pctImportados).toBeCloseTo(0.8, 9);
    expect(importados[1]!.pctImportados).toBeCloseTo(0.8, 9);
    expect(importados[0]!.total).toBeGreaterThan(importados[1]!.total);
    expect(importados[0]!.marcaNome).toBe("Alpha");
    expect(importados[0]!.nome).toBe("ImportadoGrande");
    for (let i = 1; i < importados.length; i++)
      expect(importados[i - 1]!.pctImportados).toBeGreaterThanOrEqual(
        importados[i]!.pctImportados,
      );
  });

  it("ordena mais espalhados (nº de municípios)", () => {
    const espalhados = topModelosMaisEspalhados(
      indiceModelosImpEsp,
      detalhesModelosImpEsp,
      5,
    );
    expect(espalhados.map((m) => `${m.marcaSlug}/${m.slug}`)).toEqual([
      "alpha/espalhado-grande",
      "beta/minima-exata",
      "beta/meio-termo",
      "alpha/importado-grande",
      "alpha/sem-importados",
    ]);
    expect(espalhados[0]!.municipios).toBe(4_000);
    expect(espalhados[0]!.marcaNome).toBe("Alpha");
    for (let i = 1; i < espalhados.length; i++)
      expect(espalhados[i - 1]!.municipios).toBeGreaterThanOrEqual(
        espalhados[i]!.municipios,
      );
  });

  it("ausência fora do recorte Brasil (UF/região) mesmo com detalhes", () => {
    const extrasImpEsp = {
      ...extras,
      detalhes: detalhesModelosImpEsp,
      indice: indiceModelosImpEsp,
    };
    const br = montarDestaques(dados, extrasImpEsp, FILTRO_DESTAQUES_PADRAO);
    expect(br.modelosMaisImportados.length).toBeGreaterThan(0);
    expect(br.modelosMaisEspalhados.length).toBeGreaterThan(0);
    expect(br.modelosMaisImportados).toEqual(
      topModelosMaisImportados(indiceModelosImpEsp, detalhesModelosImpEsp, 5),
    );
    expect(br.modelosMaisEspalhados).toEqual(
      topModelosMaisEspalhados(indiceModelosImpEsp, detalhesModelosImpEsp, 5),
    );

    const pr = montarDestaques(dados, extrasImpEsp, {
      regiao: null,
      uf: "PR",
    });
    expect(pr.modelosMaisImportados).toEqual([]);
    expect(pr.modelosMaisEspalhados).toEqual([]);

    const ne = montarDestaques(dados, extrasImpEsp, {
      regiao: "nordeste",
      uf: null,
    });
    expect(ne.modelosMaisImportados).toEqual([]);
    expect(ne.modelosMaisEspalhados).toEqual([]);
  });
});

describe("marcas, modelos e categorias nacionais", () => {
  it("top 3 marcas e modelos do grupo veículo", () => {
    const marcas = topMarcas(indice, 3);
    const modelos = topModelos(indice, 3);
    expect(marcas.length).toBe(3);
    expect(modelos.length).toBe(3);
    for (let i = 1; i < marcas.length; i++)
      expect(marcas[i - 1]!.total).toBeGreaterThanOrEqual(marcas[i]!.total);
    for (let i = 1; i < modelos.length; i++)
      expect(modelos[i - 1]!.total).toBeGreaterThanOrEqual(modelos[i]!.total);
    expect(modelos[0]!.marcaSlug.length).toBeGreaterThan(0);
    const d = montarDestaques(dados, extras);
    expect(d.marcas).toEqual(marcas);
    expect(d.modelos).toEqual(modelos);
  });

  it("top 5 carros exclusivos e motos exclusivas por frota nacional (sem misturar)", () => {
    const carros = topMarcasExclusivas(indice, 5, "carros");
    const motos = topMarcasExclusivas(indice, 5, "motos");
    expect(carros.length).toBe(5);
    expect(motos.length).toBeGreaterThan(0);
    for (let i = 1; i < carros.length; i++)
      expect(carros[i - 1]!.total).toBeGreaterThanOrEqual(carros[i]!.total);
    for (const m of carros) {
      expect(m.slug.length).toBeGreaterThan(0);
      expect(m.nome.length).toBeGreaterThan(0);
      expect(m.total).toBeGreaterThan(0);
    }
    const slugsCarros = new Set(carros.map((m) => m.slug));
    for (const m of motos) expect(slugsCarros.has(m.slug)).toBe(false);
    const d = montarDestaques(dados, extras);
    expect(d.exclusivasCarros).toEqual(carros);
    expect(d.exclusivasMotos).toEqual(motos);
    expect(d.exclusivasCarros.length).toBeLessThanOrEqual(5);
    expect(d.exclusivasMotos.length).toBeLessThanOrEqual(5);
  });

  it("marcas exclusivas: índice vazio e limite de 5", () => {
    const vazio: IndiceMM = { ...indice, marcas: [], modelos: [] };
    expect(topMarcasExclusivas(vazio, 5, "carros")).toEqual([]);
    expect(montarDestaques(dados, {}).exclusivasCarros).toEqual([]);
    expect(montarDestaques(dados, {}).exclusivasMotos).toEqual([]);
    const todas = topMarcasExclusivas(indice, 100, "carros");
    expect(topMarcasExclusivas(indice, 5, "carros").length).toBe(
      Math.min(5, todas.length),
    );
    expect(topMarcasExclusivas(indice, 5, "carros")).toEqual(todas.slice(0, 5));
  });

  it("cor e combustível predominantes no Brasil (sem arquivos de marca)", () => {
    const d = montarDestaques(dados, extras);
    expect(d.corPredominante?.slug).toBe("branca");
    expect(d.corPredominante!.pct).toBeGreaterThan(0);
    expect(d.combustivelPredominante?.slug).toBe("alcool-gasolina");
    expect(d.combustivelPredominante!.qtd).toBeGreaterThan(1_000_000);
  });

  it("categoriaPredominante ignora exclusões e tolera dados ausentes", () => {
    const cats: CategoriaDim[] = [
      { slug: "a", rotulo: "A" },
      { slug: "sem-informacao", rotulo: "Sem" },
      { slug: "b", rotulo: "B" },
    ];
    expect(
      categoriaPredominante(cats, [10, 99, 20], new Set(["sem-informacao"])),
    ).toEqual({ slug: "b", rotulo: "B", qtd: 20, pct: (20 / 129) * 100 });
    expect(categoriaPredominante(cats, undefined)).toBeNull();
    expect(categoriaPredominante([], [1, 2])).toBeNull();
    expect(categoriaPredominante(cats, [0, 0, 0])).toBeNull();
  });

  it("empate na categoria predominante escolhe a primeira na ordem do meta", () => {
    const cats: CategoriaDim[] = [
      { slug: "x", rotulo: "X" },
      { slug: "y", rotulo: "Y" },
    ];
    expect(categoriaPredominante(cats, [5, 5])?.slug).toBe("x");
  });
});

describe("resiliência a dados faltando", () => {
  it("municípios sem frota não quebram o cálculo", () => {
    const muns: Municipios = {
      "3500001": { nome: "A", uf: "SP", populacao: 100_000 },
      "3500002": { nome: "B", uf: "SP", populacao: 80_000 },
      "3500003": { nome: "C", uf: "SP", populacao: 10_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [1000, 600, 200, 40, 10, 30],
        "3500002": [500, 400, 50, 20, 5, 15],
        // 3500003 sem linha de frota
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini);
    expect(d.maiorFrota?.codigo).toBe("3500001");
    expect(d.menorFrota?.codigo).toBe("3500002");
    // 600/100000×1000 = 6; 400/80000×1000 = 5
    expect(d.autosPorMil.map((x) => x.codigo)).toEqual(["3500001", "3500002"]);
  });

  it("população zero não entra em por-mil", () => {
    const muns: Municipios = {
      "3500001": { nome: "A", uf: "SP", populacao: 0 },
      "3500002": { nome: "B", uf: "SP", populacao: 60_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO", "ONIBUS"],
      municipios: {
        "3500001": [9999, 9999, 1, 1, 1],
        "3500002": [600, 300, 100, 30, 15],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const top = topDoRanking(mini, "automoveis-por-mil", 0, 5);
    expect(top.map((t) => t.codigo)).toEqual(["3500002"]);
  });

  it("TOTAL zero não entra em motos-pct", () => {
    const muns: Municipios = {
      "3500001": { nome: "A", uf: "SP", populacao: 80_000 },
      "3500002": { nome: "B", uf: "SP", populacao: 60_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [0, 0, 0, 0, 0, 0],
        "3500002": [800, 200, 400, 80, 40, 20],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini);
    expect(d.motosPct.map((t) => t.codigo)).toEqual(["3500002"]);
    expect(d.motosPct[0]!.valor).toBeCloseTo(50, 9);
    expect(d.motosPct[0]!.absoluto).toBe(400);
  });

  it("TOTAL zero não entra em caminhoes-pct; micro-município fora do piso", () => {
    const muns: Municipios = {
      "3500001": { nome: "A", uf: "SP", populacao: 80_000 },
      "3500002": { nome: "B", uf: "SP", populacao: 60_000 },
      "3500003": { nome: "C", uf: "SP", populacao: 5_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [0, 0, 0, 0, 0, 0],
        "3500002": [1000, 400, 100, 200, 50, 30],
        "3500003": [100, 10, 5, 80, 40, 10],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini);
    expect(d.caminhoesPct.map((t) => t.codigo)).toEqual(["3500002"]);
    expect(d.caminhoesPct[0]!.valor).toBeCloseTo(20, 9);
    expect(d.caminhoesPct[0]!.absoluto).toBe(200);
    expect(d.caminhoesPct[0]!.absolutoRotulo).toBe("caminhões");
    // Micro-município com fatia alta fica fora do piso de 50 mil.
    expect(d.caminhoesPct.every((t) => t.codigo !== "3500003")).toBe(true);
    expect(d.caminhoesPorMil.every((t) => t.codigo !== "3500003")).toBe(true);
    expect(d.caminhoesPorMil[0]!.codigo).toBe("3500002");
    expect(d.caminhoesPorMil[0]!.valor).toBeCloseTo((200 / 60_000) * 1000, 9);
  });

  it("TOTAL zero não entra em onibus-pct; micro-município fora do piso", () => {
    const muns: Municipios = {
      "3500001": { nome: "A", uf: "SP", populacao: 80_000 },
      "3500002": { nome: "B", uf: "SP", populacao: 60_000 },
      "3500003": { nome: "C", uf: "SP", populacao: 5_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [0, 0, 0, 0, 0, 0],
        "3500002": [1000, 400, 100, 50, 200, 30],
        "3500003": [100, 10, 5, 5, 80, 10],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini);
    expect(d.onibusPct.map((t) => t.codigo)).toEqual(["3500002"]);
    expect(d.onibusPct[0]!.valor).toBeCloseTo(20, 9);
    expect(d.onibusPct[0]!.absoluto).toBe(200);
    expect(d.onibusPct[0]!.absolutoRotulo).toBe("ônibus");
    // Micro-município com fatia alta fica fora do piso de 50 mil.
    expect(d.onibusPct.every((t) => t.codigo !== "3500003")).toBe(true);
    expect(d.onibusPorMil.every((t) => t.codigo !== "3500003")).toBe(true);
    expect(d.onibusPorMil[0]!.codigo).toBe("3500002");
    expect(d.onibusPorMil[0]!.valor).toBeCloseTo((200 / 60_000) * 1000, 9);
  });

  it("TOTAL zero não entra em caminhonetes-pct; micro-município fora do piso", () => {
    const muns: Municipios = {
      "3500001": { nome: "A", uf: "SP", populacao: 80_000 },
      "3500002": { nome: "B", uf: "SP", populacao: 60_000 },
      "3500003": { nome: "C", uf: "SP", populacao: 5_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [0, 0, 0, 0, 0, 0],
        "3500002": [1000, 400, 100, 50, 20, 200],
        "3500003": [100, 10, 5, 5, 5, 80],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini);
    expect(d.caminhonetesPct.map((t) => t.codigo)).toEqual(["3500002"]);
    expect(d.caminhonetesPct[0]!.valor).toBeCloseTo(20, 9);
    expect(d.caminhonetesPct[0]!.absoluto).toBe(200);
    expect(d.caminhonetesPct[0]!.absolutoRotulo).toBe("caminhonetes");
    // Micro-município com fatia alta fica fora do piso de 50 mil.
    expect(d.caminhonetesPct.every((t) => t.codigo !== "3500003")).toBe(true);
    expect(d.caminhonetesPorMil.every((t) => t.codigo !== "3500003")).toBe(
      true,
    );
    expect(d.caminhonetesPorMil[0]!.codigo).toBe("3500002");
    expect(d.caminhonetesPorMil[0]!.valor).toBeCloseTo(
      (200 / 60_000) * 1000,
      9,
    );
  });

  it("TOTAL zero não entra em autos-pct; micro-município fora do piso", () => {
    const muns: Municipios = {
      "3500001": { nome: "A", uf: "SP", populacao: 80_000 },
      "3500002": { nome: "B", uf: "SP", populacao: 60_000 },
      "3500003": { nome: "C", uf: "SP", populacao: 5_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [0, 0, 0, 0, 0, 0],
        "3500002": [1000, 700, 100, 50, 20, 30],
        "3500003": [100, 90, 5, 5, 5, 5],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini);
    expect(d.autosPct.map((t) => t.codigo)).toEqual(["3500002"]);
    expect(d.autosPct[0]!.valor).toBeCloseTo(70, 9);
    expect(d.autosPct[0]!.absoluto).toBe(700);
    expect(d.autosPct[0]!.absolutoRotulo).toBe("automóveis");
    expect(d.autosPct.every((t) => t.codigo !== "3500003")).toBe(true);
  });

  it("menos veículos por mil: ascendente; descarta frota zero, pop zero e abaixo do piso", () => {
    const muns: Municipios = {
      "3500001": { nome: "ZeroFrota", uf: "SP", populacao: 80_000 },
      "3500002": { nome: "BaixaMotor", uf: "SP", populacao: 100_000 },
      "3500003": { nome: "MediaMotor", uf: "SP", populacao: 80_000 },
      "3500004": { nome: "AltaMotor", uf: "SP", populacao: 60_000 },
      "3500005": { nome: "Micro", uf: "SP", populacao: 5_000 },
      "3500006": { nome: "SemPop", uf: "SP", populacao: 0 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [0, 0, 0, 0, 0, 0],
        "3500002": [10_000, 5000, 2000, 500, 100, 400],
        "3500003": [20_000, 10000, 4000, 1000, 200, 800],
        "3500004": [30_000, 15000, 6000, 1500, 300, 1200],
        "3500005": [50, 20, 10, 5, 1, 4],
        "3500006": [1000, 500, 200, 50, 10, 40],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini);
    expect(d.menosVeiculosPorMil.map((t) => t.codigo)).toEqual([
      "3500002",
      "3500003",
      "3500004",
    ]);
    expect(d.menosVeiculosPorMil.every((t) => t.codigo !== "3500001")).toBe(
      true,
    );
    expect(d.menosVeiculosPorMil.every((t) => t.codigo !== "3500005")).toBe(
      true,
    );
    expect(d.menosVeiculosPorMil.every((t) => t.codigo !== "3500006")).toBe(
      true,
    );
    expect(d.menosVeiculosPorMil[0]!.valor).toBeCloseTo(100, 9);
    expect(d.menosVeiculosPorMil[1]!.valor).toBeCloseTo(250, 9);
    expect(d.menosVeiculosPorMil[2]!.valor).toBeCloseTo(500, 9);
    for (let i = 1; i < d.menosVeiculosPorMil.length; i++)
      expect(d.menosVeiculosPorMil[i - 1]!.valor).toBeLessThanOrEqual(
        d.menosVeiculosPorMil[i]!.valor,
      );
  });

  it("menor crescimento: queda, empate por nome, exclui frota inicial 0 e pop < 50 mil", () => {
    const muns: Municipios = {
      "3500001": { nome: "AlphaQueda", uf: "SP", populacao: 80_000 },
      "3500002": { nome: "BetaQueda", uf: "SP", populacao: 90_000 },
      "3500003": { nome: "CrescimentoMedio", uf: "SP", populacao: 70_000 },
      "3500004": { nome: "FrotaZero", uf: "SP", populacao: 100_000 },
      "3500005": { nome: "MicroQueda", uf: "SP", populacao: 5_000 },
      "3500006": { nome: "NovoMunicipio", uf: "SP", populacao: 60_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: [
        "TOTAL",
        "AUTOMOVEL",
        "MOTOCICLETA",
        "CAMINHAO",
        "ONIBUS",
        "CAMINHONETE",
      ],
      municipios: {
        "3500001": [800, 400, 100, 50, 20, 30],
        "3500002": [800, 400, 100, 50, 20, 30],
        "3500003": [1500, 700, 200, 100, 40, 60],
        "3500004": [100, 50, 20, 10, 5, 5],
        "3500005": [40, 20, 5, 5, 1, 4],
        "3500006": [198, 100, 40, 20, 10, 10],
      },
    };
    // Diferenças: 1º valor = frota em 2013; 2º = delta até o fim.
    // Alpha/Beta: 1000 → 800 = −20% (empate → nome A–Z).
    // Medio: 1000 → 1500 = +50%.
    // FrotaZero: 0 → 100 = null. Novo: null → 198 = null. Micro: pop < piso.
    const histMini: TipoHistorico = {
      meses: ["2013-12", "2026-10"],
      municipios: [3500001, 3500002, 3500003, 3500004, 3500005, 3500006],
      codificacao: "diferencas",
      v: [
        [1000, -200],
        [1000, -200],
        [1000, 500],
        [0, 100],
        [50, -10],
        [null, 198],
      ],
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const d = montarDestaques(mini, { historico: histMini });
    expect(d.menorCrescimento.map((t) => t.codigo)).toEqual([
      "3500001",
      "3500002",
      "3500003",
    ]);
    expect(d.menorCrescimento[0]!.nome).toBe("AlphaQueda");
    expect(d.menorCrescimento[1]!.nome).toBe("BetaQueda");
    expect(d.menorCrescimento[0]!.valor).toBeCloseTo(-20, 9);
    expect(d.menorCrescimento[1]!.valor).toBeCloseTo(-20, 9);
    expect(d.menorCrescimento[2]!.valor).toBeCloseTo(50, 9);
    expect(d.menorCrescimento.every((t) => t.codigo !== "3500004")).toBe(true);
    expect(d.menorCrescimento.every((t) => t.codigo !== "3500005")).toBe(true);
    expect(d.menorCrescimento.every((t) => t.codigo !== "3500006")).toBe(true);
    for (let i = 1; i < d.menorCrescimento.length; i++)
      expect(d.menorCrescimento[i - 1]!.valor).toBeLessThanOrEqual(
        d.menorCrescimento[i]!.valor,
      );
  });
});

describe("csvDestaques e nomeArquivoCsvDestaques", () => {
  const linhasDe = (csv: string) => csv.slice(1).trimEnd().split("\r\n");
  const celulas = (linha: string) => {
    // Separação simples suficiente para as asserções (sem ; dentro de aspas).
    return linha.split(";");
  };

  it("nome do arquivo conforme Brasil, UF e região", () => {
    expect(nomeArquivoCsvDestaques()).toBe(
      "quantos-carros-destaques-brasil.csv",
    );
    expect(nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO)).toBe(
      "quantos-carros-destaques-brasil.csv",
    );
    expect(nomeArquivoCsvDestaques({ regiao: null, uf: "SC" })).toBe(
      "quantos-carros-destaques-sc.csv",
    );
    expect(nomeArquivoCsvDestaques({ regiao: null, uf: "PR" })).toBe(
      "quantos-carros-destaques-pr.csv",
    );
    expect(nomeArquivoCsvDestaques({ regiao: "sul", uf: null })).toBe(
      "quantos-carros-destaques-sul.csv",
    );
    expect(nomeArquivoCsvDestaques({ regiao: "nordeste", uf: null })).toBe(
      "quantos-carros-destaques-nordeste.csv",
    );
    // UF tem precedência sobre região.
    expect(nomeArquivoCsvDestaques({ regiao: "sul", uf: "PR" })).toBe(
      "quantos-carros-destaques-pr.csv",
    );
  });

  it("Brasil: BOM UTF-8, colunas e categorias base (sem extras)", () => {
    const d = montarDestaques(dados);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));
    expect(l.some((x) => x.startsWith("Maior frota;1;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Menor frota;1;"))).toBe(true);
    expect(
      l.some((x) => x.startsWith("Menos veículos por 1.000 hab.;1;")),
    ).toBe(true);
    expect(
      l.some((x) => x.startsWith("Mais automóveis por 1.000 hab.;1;")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Maior fatia de automóveis;1;"))).toBe(
      true,
    );
    expect(
      l.some((x) => x.startsWith("Mais motocicletas por 1.000 hab.;1;")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Maior fatia de motocicletas;1;"))).toBe(
      true,
    );
    expect(
      l.some((x) => x.startsWith("Mais caminhões por 1.000 hab.;1;")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Maior fatia de caminhões;1;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Mais ônibus por 1.000 hab.;1;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Maior fatia de ônibus;1;"))).toBe(true);
    expect(
      l.some((x) => x.startsWith("Mais caminhonetes por 1.000 hab.;1;")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Maior fatia de caminhonetes;1;"))).toBe(
      true,
    );
    // Sem extras: marcas/modelos/crescimento/elétricos/diesel/GNV/flex/etanol/gasolina/potência/coleção ficam de fora.
    expect(l.some((x) => x.startsWith("Maior crescimento"))).toBe(false);
    expect(l.some((x) => x.startsWith("Menor crescimento"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais elétricos"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos a GNV"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos flex"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos a etanol"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos a gasolina"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos de alta potência"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos de coleção"))).toBe(false);
    expect(l.some((x) => x.startsWith("Marcas líderes;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Carros exclusivos;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Motos exclusivas;"))).toBe(false);
  });

  it("com extras: inclui crescimento, elétricos, diesel, GNV, flex, etanol, gasolina, alta potência, coleção, marcas, modelos e exclusivos", () => {
    const d = montarDestaques(dados, extras);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(
      l.some((x) => x.startsWith("Maior crescimento 2013 → 2026;1;")),
    ).toBe(true);
    expect(
      l.some((x) => x.startsWith("Menor crescimento 2013 → 2026;1;")),
    ).toBe(true);
    expect(
      l.some((x) => x.startsWith("Mais elétricos e híbridos (%);1;")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);1;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Mais veículos a GNV (%);1;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Mais veículos flex (%);1;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a etanol (%);1;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Mais veículos a gasolina (%);1;"))).toBe(
      true,
    );
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos de alta potência (200+ cv, %);1;"),
      ),
    ).toBe(true);
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos de coleção (por 100 mil hab.);1;"),
      ),
    ).toBe(true);
    expect(
      l.filter((x) => x.startsWith("Maior crescimento 2013 → 2026;")).length,
    ).toBe(3);
    expect(
      l.filter((x) => x.startsWith("Menor crescimento 2013 → 2026;")).length,
    ).toBe(3);
    expect(celulas(l.find((x) => x.startsWith("Menor crescimento"))!)[2]).toBe(
      d.menorCrescimento[0]!.nome,
    );
    expect(
      l.filter((x) => x.startsWith("Mais elétricos e híbridos (%);")).length,
    ).toBe(3);
    expect(
      l.filter((x) => x.startsWith("Mais veículos a diesel (%);")).length,
    ).toBe(3);
    expect(
      l.filter((x) => x.startsWith("Mais veículos a GNV (%);")).length,
    ).toBe(3);
    expect(
      l.filter((x) => x.startsWith("Mais veículos flex (%);")).length,
    ).toBe(3);
    expect(
      l.filter((x) => x.startsWith("Mais veículos a etanol (%);")).length,
    ).toBe(3);
    expect(
      l.filter((x) => x.startsWith("Mais veículos a gasolina (%);")).length,
    ).toBe(3);
    expect(
      l.filter((x) =>
        x.startsWith("Mais veículos de alta potência (200+ cv, %);"),
      ).length,
    ).toBe(3);
    expect(
      l.filter((x) =>
        x.startsWith("Mais veículos de coleção (por 100 mil hab.);"),
      ).length,
    ).toBe(3);

    expect(l.some((x) => x.startsWith("Marcas líderes;1;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Modelos líderes;1;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Cor predominante;1;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Combustível predominante;1;"))).toBe(
      true,
    );

    // Carros e motos exclusivos: categorias sempre separadas.
    expect(l.some((x) => x.startsWith("Carros exclusivos;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Motos exclusivas;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Marcas exclusivas;"))).toBe(false);
    const carros = l.filter((x) => x.startsWith("Carros exclusivos;"));
    const motos = l.filter((x) => x.startsWith("Motos exclusivas;"));
    expect(carros.length).toBeGreaterThan(0);
    expect(motos.length).toBeGreaterThan(0);
    expect(carros.length).toBe(d.exclusivasCarros.length);
    expect(motos.length).toBe(d.exclusivasMotos.length);
  });

  it("recorte por UF e região: só municípios do escopo + cartões nacionais", () => {
    const filtroPr = { regiao: null, uf: "PR" as const };
    const dPr = montarDestaques(dados, extras, filtroPr);
    const lPr = linhasDe(csvDestaques(dPr, filtroPr));
    // Municípios do podio carregam UF no Detalhe.
    const munPr = lPr.filter(
      (x) =>
        x.startsWith("Maior frota;") ||
        x.startsWith("Menor frota;") ||
        x.startsWith("Menos veículos por 1.000 hab.;") ||
        x.startsWith("Mais automóveis por 1.000 hab.;") ||
        x.startsWith("Maior fatia de automóveis;") ||
        x.startsWith("Mais motocicletas por 1.000 hab.;") ||
        x.startsWith("Maior fatia de motocicletas;") ||
        x.startsWith("Mais caminhões por 1.000 hab.;") ||
        x.startsWith("Maior fatia de caminhões;") ||
        x.startsWith("Mais ônibus por 1.000 hab.;") ||
        x.startsWith("Maior fatia de ônibus;") ||
        x.startsWith("Mais caminhonetes por 1.000 hab.;") ||
        x.startsWith("Maior fatia de caminhonetes;"),
    );
    expect(munPr.length).toBeGreaterThan(0);
    for (const x of munPr) {
      const c = celulas(x);
      expect(c[3]).toBe("PR");
    }
    // Marcas nacionais continuam presentes mesmo com recorte UF.
    expect(lPr.some((x) => x.startsWith("Marcas líderes;"))).toBe(true);
    expect(lPr.some((x) => x.startsWith("Carros exclusivos;"))).toBe(true);
    expect(lPr.some((x) => x.startsWith("Motos exclusivas;"))).toBe(true);

    const filtroNe = { regiao: "nordeste" as const, uf: null };
    const dNe = montarDestaques(dados, extras, filtroNe);
    const lNe = linhasDe(csvDestaques(dNe, filtroNe));
    const munNe = lNe.filter((x) => x.startsWith("Maior frota;"));
    expect(munNe.length).toBe(1);
    const ufsNordeste = new Set(
      REGIOES.find((r) => r.slug === "nordeste")!.ufs,
    );
    expect(ufsNordeste.has(celulas(munNe[0]!)[3]!)).toBe(true);
  });

  it("modelo leva a marca no Detalhe; marca deixa Detalhe vazio", () => {
    const d = montarDestaques(dados, extras);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    const marca = l.find((x) => x.startsWith("Marcas líderes;1;"));
    const modelo = l.find((x) => x.startsWith("Modelos líderes;1;"));
    expect(marca).toBeDefined();
    expect(modelo).toBeDefined();
    expect(celulas(marca!)[3]).toBe("");
    expect(celulas(modelo!)[2]).toBe(d.modelos[0]!.nome);
    expect(celulas(modelo!)[3]).toBe(d.modelos[0]!.marcaNome);
  });

  it("escapa ; aspas e quebras no nome do município", () => {
    const d = montarDestaques(dados);
    const fake = {
      ...d,
      maiorFrota: d.maiorFrota
        ? {
            ...d.maiorFrota,
            nome: 'Foo; "Bar"\nBaz',
          }
        : null,
    };
    const csv = csvDestaques(fake, FILTRO_DESTAQUES_PADRAO);
    expect(csv).toContain('"Foo; ""Bar""\nBaz"');
  });

  it("líder geral de autos entra sem posição quando existir", () => {
    const d = montarDestaques(dados);
    if (!d.autosPorMilGeral) return;
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    const geral = l.find((x) =>
      x.startsWith("Mais automóveis por 1.000 hab. (líder geral);;"),
    );
    expect(geral).toBeDefined();
    expect(geral).toContain(d.autosPorMilGeral.nome);
    expect(celulas(geral!)[3]).toBe(d.autosPorMilGeral.uf);
  });
});

describe("estrela de favoritar nas linhas de município (#/destaques)", () => {
  const SP = { codigo: "3550308", nome: "São Paulo", uf: "SP" };
  const RJ = { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" };

  function armazem(inicial: Record<string, string> = {}) {
    const store = { ...inicial };
    return {
      getItem: (k: string) => (k in store ? store[k]! : null),
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
    };
  }

  it("renderiza estrela favorita vs. não (aria-pressed e label contextual)", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = htmlNomeMunicipioDestaques(SP, { armazem: store });
    const hRj = htmlNomeMunicipioDestaques(RJ, { armazem: store });

    expect(hSp).toContain('data-favorito="3550308"');
    expect(hSp).toContain('data-favorito-nome="São Paulo"');
    expect(hSp).toContain('data-favorito-uf="SP"');
    expect(hSp).toContain('aria-label="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toContain('title="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toMatch(
      /data-favorito="3550308"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-favorito="3550308"/,
    );
    expect(hSp).toContain("favorito-icone-cheia");
    expect(hSp).toContain('class="sr-only"');
    expect(hSp).toContain("btn-favorito");
    expect(hSp).toContain("São Paulo");
    expect(hSp).toContain(`href="#/municipio/`);
    expect(hSp).toContain('class="dst-uf"');
    expect(hSp).toContain("(SP)");

    expect(hRj).toContain('data-favorito="3304557"');
    expect(hRj).toContain('data-favorito-nome="Rio de Janeiro"');
    expect(hRj).toContain('data-favorito-uf="RJ"');
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toContain('title="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toMatch(
      /data-favorito="3304557"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-favorito="3304557"/,
    );
    expect(hRj).toContain("favorito-icone");
    expect(hRj).not.toContain("favorito-icone-cheia");
    expect(hRj).toContain("(RJ)");
  });

  it("página de destaques usa htmlNomeMunicipioDestaques nos cartões de município", () => {
    const pagina = readFileSync(
      new URL("./pagina-destaques.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("htmlNomeMunicipioDestaques");
    expect(pagina).toContain("dst-podium");
    expect(pagina).toContain("cartaoPodio");
    expect(pagina).toContain("cartaoExtremo");
    // Cartões de marcas/modelos continuam só com hashMarca/hashModelo (sem estrela).
    expect(pagina).toContain("hashMarca");
    expect(pagina).toContain("hashModelo");
    const modulo = readFileSync(
      new URL("./destaques.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("soIcone: true");
    expect(modulo).toContain("botaoFavorito");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".dst-podium .btn-favorito");
    expect(css).toContain(".dst-destaque .btn-favorito");
  });

  it("alterna favorito no clique e sincroniza todos os botões do mesmo código", () => {
    const store = armazem();
    function botaoMock(codigo: string, nome: string, uf: string) {
      const attrs = new Map<string, string>([
        ["data-favorito", codigo],
        ["data-favorito-nome", nome],
        ["data-favorito-uf", uf],
        ["aria-pressed", "false"],
        ["aria-label", rotuloAcessivelFavorito(false, nome, uf)],
        ["title", rotuloAcessivelFavorito(false, nome, uf)],
      ]);
      const span = { textContent: "Favoritar" };
      let iconeHtml = "vazia";
      const botao = {
        getAttribute: (n: string) => attrs.get(n) ?? null,
        setAttribute: (n: string, v: string) => {
          attrs.set(n, v);
        },
        querySelector: (sel: string) => {
          if (sel === "span") return span;
          if (sel === ".favorito-icone") {
            return {
              get className() {
                return iconeHtml === "cheia"
                  ? "favorito-icone favorito-icone-cheia"
                  : "favorito-icone";
              },
              set outerHTML(html: string) {
                iconeHtml = html.includes("favorito-icone-cheia")
                  ? "cheia"
                  : "vazia";
              },
            };
          }
          return null;
        },
        insertAdjacentHTML() {
          /* no-op */
        },
        closest(sel: string) {
          return sel === "[data-favorito]" ? botao : null;
        },
        get span() {
          return span;
        },
        get icone() {
          return iconeHtml;
        },
      };
      return botao;
    }

    const botaoA = botaoMock(SP.codigo, SP.nome, SP.uf);
    const botaoB = botaoMock(SP.codigo, SP.nome, SP.uf);
    const botaoRj = botaoMock(RJ.codigo, RJ.nome, RJ.uf);
    const ouvintes = new Set<EventListener>();
    const raiz = {
      addEventListener(_t: string, fn: EventListener) {
        ouvintes.add(fn);
      },
      removeEventListener(_t: string, fn: EventListener) {
        ouvintes.delete(fn);
      },
      querySelectorAll(sel: string) {
        return sel === "[data-favorito]" ? [botaoA, botaoB, botaoRj] : [];
      },
    } as unknown as ParentNode;
    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);

    // Clique na estrela de SP num cartão → atualiza a outra estrela de SP.
    for (const fn of ouvintes) fn({ target: botaoA } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(true);
    expect(botaoA.getAttribute("aria-pressed")).toBe("true");
    expect(botaoB.getAttribute("aria-pressed")).toBe("true");
    expect(botaoA.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(botaoB.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(botaoA.span.textContent).toBe("Favorita");
    expect(botaoB.span.textContent).toBe("Favorita");
    expect(botaoA.icone).toBe("cheia");
    expect(botaoB.icone).toBe("cheia");
    // RJ permanece intacto.
    expect(botaoRj.getAttribute("aria-pressed")).toBe("false");
    expect(aoMudar).toHaveBeenCalledTimes(1);

    for (const fn of ouvintes) fn({ target: botaoB } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(false);
    expect(botaoA.getAttribute("aria-pressed")).toBe("false");
    expect(botaoB.getAttribute("aria-pressed")).toBe("false");
    expect(botaoA.getAttribute("aria-label")).toBe("Favoritar São Paulo (SP)");
    expect(aoMudar).toHaveBeenCalledTimes(2);

    limpar();
  });
});
