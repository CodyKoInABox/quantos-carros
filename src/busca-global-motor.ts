/**
 * Motor puro da busca global (Ctrl+K): ranqueia municípios, lugares, marcas,
 * páginas e consultas prontas da pesquisa avançada. Sem DOM.
 */

import {
  buscar,
  criarIndice,
  criarIndiceLugares,
  limitarPorTipo,
  marcaOuModeloValidoParaBusca,
  moverAtivo,
  normalizar,
  type ItemBusca,
} from "./busca";
import {
  ehHrefCompararIntencao,
  ehHrefEstadoRegiaoTematicoIntencao,
  ehHrefMunicipioTematicoIntencao,
  ehHrefRankingIntencao,
  ehHrefRankingMmIntencao,
  ehHrefTematicoIntencao,
  HASH_BRASIL_ANO_FABRICACAO_INTENCAO,
  HASH_BRASIL_COMBUSTIVEL_INTENCAO,
  HASH_BRASIL_CORES_INTENCAO,
  HASH_BRASIL_HISTORICO_INTENCAO,
  HASH_BRASIL_TIPOS_INTENCAO,
  HASH_COMPARAR_ESTADOS_INTENCAO,
  HASH_COMPARAR_INTENCAO,
  HASH_COMPARAR_MARCAS_INTENCAO,
  HASH_COMPARAR_MODELOS_INTENCAO,
  HASH_COMPARAR_REGIOES_INTENCAO,
  HASH_RANKING_ESTADOS_INTENCAO,
  HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
  HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
  HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_MARCAS_INTENCAO,
  HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
  HASH_RANKING_MARCAS_MOTOS_INTENCAO,
  HASH_RANKING_MODELOS_INTENCAO,
  HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
  HASH_RANKING_MUNICIPIOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
  ORD_RANKING_TERRITORIAL_ASC_INTENCAO,
  ORD_RANKING_TERRITORIAL_DESC_INTENCAO,
  ehHrefEstadoEletricosPctIntencao,
  ehHrefEstadoIdadeMediaIntencao,
  hashRankingEstadosTipoPctIntencao,
  hashRankingEstadosTipoPorMilIntencao,
  hashRankingMunicipiosTipoPctIntencao,
  hashRankingMunicipiosTipoPorMilIntencao,
  interpretarIntencaoBuscaGlobal,
  temIntencaoFrotaMaisAntigaTokens,
  temIntencaoFrotaMaisNovaTokens,
  temIntencaoOrdemCrescenteTokens,
  type IntencaoBuscaGlobal,
  type SlugTemaIntencao,
  type SlugTemaMunicipioIntencao,
} from "./busca-global-intencao";
import type { Municipios } from "./dados";
import { listarFavoritos, type Favorito } from "./favoritos";
import {
  catalogoPadraoParser,
  hrefExclusivosDoParser,
  parsearBuscaRapida,
  type CatalogoParser,
  type FiltrosParser,
} from "./pesquisa-parser";
import {
  HASH_BRASIL,
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_FAVORITOS,
  HASH_PESQUISA,
  HASH_SOBRE,
  hashModelo,
  hashMunicipio,
} from "./rotas";
import { slugTipo } from "./selecao";
import {
  locativoEstadoSeo,
  locativoRegiaoSeo,
  nomeRegiaoSeo,
  nomeUfSeo,
} from "./seo-metadados";

const HASH_MAPA = "#/";
/** Página nacional de motos exclusivas (mesmo href indexado em `PAGINAS_BUSCA_GLOBAL`). */
const HASH_MOTOS_EXCLUSIVAS = HASH_EXCLUSIVOS + "?cat=motos-exclusivas";

/**
 * Apelidos comuns de cidades (normalizados) → nome normalizado do município.
 * Usado só na Busca Global; o índice do topo (`busca.ts`) permanece intacto.
 */
export const APELIDOS_CIDADE_BUSCA_GLOBAL: Readonly<Record<string, string>> = {
  bh: "belo horizonte",
  floripa: "florianopolis",
  poa: "porto alegre",
  cwb: "curitiba",
  sampa: "sao paulo",
};

export { moverAtivo, normalizar };

/**
 * Nota de relevância natural (menor = melhor):
 * 0 = correspondência exata, 1 = prefixo, 2 = início de palavra, 3 = substring,
 * 9 = sem correspondência.
 * Compara textos já normalizados (sem acento/caixa).
 */
export function notaRelevanciaBusca(chave: string, qNorm: string): number {
  if (!qNorm || !chave) return 9;
  const i = chave.indexOf(qNorm);
  if (i < 0) return 9;
  if (chave === qNorm) return 0;
  if (i === 0) return 1;
  if (chave[i - 1] === " ") return 2;
  return 3;
}

/**
 * Melhor nota entre várias chaves normalizadas (título, aliases, chave2…).
 */
export function melhorNotaRelevancia(
  chaves: readonly string[],
  qNorm: string,
): number {
  let melhor = 9;
  for (const c of chaves) {
    melhor = Math.min(melhor, notaRelevanciaBusca(c, qNorm));
    if (melhor === 0) break;
  }
  return melhor;
}

/** Dica do estado vazio da palette (sem resultados). */
export const DICA_VAZIO_BUSCA_GLOBAL =
  "Tente outro termo, sem acentos — ex.: sao paulo, brasilia, onibus.";

/**
 * Interpreta teclas da palette: setas, Enter e Escape.
 * Retorna `null` para teclas que a UI não trata.
 */
export type AcaoTeclaBuscaGlobal =
  | { tipo: "navegar"; ativo: number }
  | { tipo: "abrir"; indice: number }
  | { tipo: "fechar" };

export function interpretarTeclaBuscaGlobal(
  key: string,
  ativo: number,
  total: number,
): AcaoTeclaBuscaGlobal | null {
  if (key === "ArrowDown") {
    return { tipo: "navegar", ativo: moverAtivo(ativo, 1, total) };
  }
  if (key === "ArrowUp") {
    return { tipo: "navegar", ativo: moverAtivo(ativo, -1, total) };
  }
  if (key === "Enter") {
    if (total <= 0) return null;
    return { tipo: "abrir", indice: ativo < 0 ? 0 : ativo };
  }
  if (key === "Escape") {
    return { tipo: "fechar" };
  }
  return null;
}

/** Categorias exibidas na palette. */
export type CategoriaBuscaGlobal =
  | "favorito"
  | "consulta"
  | "municipio"
  | "lugar"
  | "marca"
  | "modelo"
  | "pagina"
  | "recente"
  | "sugestao"
  | "acao";

export interface ItemBuscaGlobal {
  id: string;
  categoria: CategoriaBuscaGlobal;
  /** Rótulo principal. */
  titulo: string;
  /** Texto auxiliar (UF, "página", resumo…). */
  detalhe: string;
  /** Destino `#/…` (ou âncora sentinela para ação local). */
  href: string;
  /** Ação local (não navega nem entra em recentes). */
  acao?: "alternar-tema";
}

/** Trecho do título para highlight seguro (texto original preservado). */
export interface TrechoDestaque {
  texto: string;
  marcado: boolean;
}

export interface ContextoBuscaGlobal {
  municipios: Municipios;
  ufs: Record<string, string>;
  /** Tipos SENATRAN (só para slug de tipo na URL da pesquisa). */
  tipos?: readonly { coluna: string; rotulo: string }[];
  /** Marcas já carregadas (sem "Sem modelo informado"). */
  marcas?: readonly ItemBusca[];
  /** Catálogo do parser; se omitido, usa o padrão + municípios do contexto. */
  catalogo?: CatalogoParser;
}

export const CHAVE_RECENTES_GLOBAL = "qc-busca-global-recentes";
export const MAX_RECENTES_GLOBAL = 5;

export const LIMITE_MUNICIPIOS = 5;
export const LIMITE_LUGARES = 5;
export const LIMITE_MARCAS = 5;
export const LIMITE_PAGINAS = 5;

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const CATEGORIAS_RECENTES = new Set<string>([
  "consulta",
  "municipio",
  "lugar",
  "marca",
  "modelo",
  "pagina",
  "recente",
  "sugestao",
]);

function itemRecenteValido(v: unknown): v is ItemBuscaGlobal {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    typeof x.titulo === "string" &&
    x.titulo.trim().length > 0 &&
    typeof x.detalhe === "string" &&
    typeof x.href === "string" &&
    x.href.startsWith("#/") &&
    typeof x.categoria === "string" &&
    CATEGORIAS_RECENTES.has(x.categoria)
  );
}

/** Lê buscas recentes; [] se vazio, corrompido ou armazenamento indisponível. */
export function lerRecentesGlobal(
  armazem: Armazem | null = armazemPadrao(),
): ItemBuscaGlobal[] {
  try {
    const raw = armazem?.getItem(CHAVE_RECENTES_GLOBAL);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: ItemBuscaGlobal[] = [];
    const vistos = new Set<string>();
    for (const it of parsed) {
      if (!itemRecenteValido(it) || vistos.has(it.href)) continue;
      vistos.add(it.href);
      out.push({
        id: it.id,
        categoria: "recente",
        titulo: it.titulo.trim(),
        detalhe: it.detalhe,
        href: it.href,
      });
      if (out.length >= MAX_RECENTES_GLOBAL) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** Insere no topo, deduplica por href e corta em {@link MAX_RECENTES_GLOBAL}. */
export function adicionarRecenteGlobal(
  item: ItemBuscaGlobal,
  armazem: Armazem | null = armazemPadrao(),
): ItemBuscaGlobal[] {
  const candidato: ItemBuscaGlobal = {
    id: item.id || item.href,
    categoria: item.categoria,
    titulo: (item.titulo ?? "").trim(),
    detalhe: item.detalhe ?? "",
    href: item.href,
  };
  if (!itemRecenteValido(candidato)) return lerRecentesGlobal(armazem);
  const limpo: ItemBuscaGlobal = {
    id: candidato.id,
    categoria: "recente",
    titulo: candidato.titulo,
    detalhe: candidato.detalhe,
    href: candidato.href,
  };
  const next = [
    limpo,
    ...lerRecentesGlobal(armazem).filter((r) => r.href !== limpo.href),
  ].slice(0, MAX_RECENTES_GLOBAL);
  try {
    armazem?.setItem(CHAVE_RECENTES_GLOBAL, JSON.stringify(next));
  } catch {
    // cota / modo privado
  }
  return next;
}

/** Apaga o histórico da busca global. */
export function limparRecentesGlobal(
  armazem: Armazem | null = armazemPadrao(),
): void {
  try {
    armazem?.removeItem(CHAVE_RECENTES_GLOBAL);
  } catch {
    // ignore
  }
}

/** Páginas do site indexadas na busca global. */
export const PAGINAS_BUSCA_GLOBAL: readonly {
  titulo: string;
  detalhe: string;
  href: string;
  aliases: readonly string[];
}[] = [
  {
    titulo: "Mapa",
    detalhe: "página",
    href: HASH_MAPA,
    aliases: ["mapa", "inicio", "home"],
  },
  {
    titulo: "Pesquisa avançada",
    detalhe: "página",
    href: HASH_PESQUISA,
    aliases: [
      "pesquisa",
      "pesquisa avancada",
      "busca avancada",
      "consultar",
      "consulta",
    ],
  },
  {
    titulo: "Brasil",
    detalhe: "página",
    href: HASH_BRASIL,
    aliases: ["brasil", "pais", "nacional"],
  },
  {
    titulo: "Combustível no Brasil",
    detalhe: "elétricos, híbridos, flex…",
    href: HASH_BRASIL_COMBUSTIVEL_INTENCAO,
    aliases: [
      "combustivel",
      "frota por combustivel",
      "carros eletricos",
      "carros hibridos",
      "eletricos no brasil",
      "hibridos no brasil",
    ],
  },
  {
    titulo: "Cores no Brasil",
    detalhe: "cores mais comuns da frota",
    href: HASH_BRASIL_CORES_INTENCAO,
    aliases: [
      "cores",
      "cores de carros",
      "frota por cor",
      "cor mais comum",
      "carros brancos",
    ],
  },
  {
    titulo: "Ano de fabricação no Brasil",
    detalhe: "idade da frota nacional",
    href: HASH_BRASIL_ANO_FABRICACAO_INTENCAO,
    aliases: [
      "ano de fabricacao",
      "idade da frota",
      "carros por ano de fabricacao",
      "ano fabricacao",
    ],
  },
  {
    titulo: "Tipos de veículos no Brasil",
    detalhe: "automóveis, caminhões, ônibus…",
    href: HASH_BRASIL_TIPOS_INTENCAO,
    aliases: [
      "tipos de veiculos",
      "frota por tipo",
      "quantos caminhoes",
      "tipos de veiculo",
    ],
  },
  {
    titulo: "Histórico no Brasil",
    detalhe: "evolução da frota nacional",
    href: HASH_BRASIL_HISTORICO_INTENCAO,
    aliases: [
      "historico",
      "historico da frota",
      "historico de carros",
      "evolucao da frota",
      "evolucao de veiculos",
      "crescimento da frota",
      "historico brasil",
    ],
  },
  {
    titulo: "Rankings",
    detalhe: "página",
    href: "#/ranking",
    aliases: ["ranking", "rankings", "top", "maiores"],
  },
  {
    titulo: "Ranking de municípios",
    detalhe: "página",
    href: HASH_RANKING_MUNICIPIOS_INTENCAO,
    aliases: [
      "ranking de municipios",
      "ranking de cidades",
      "cidades com mais carros",
      "municipios com mais carros",
      "cidades com maior frota",
      "cidades com maior frota de veiculos",
      "cidades com mais veiculos",
      "municipios com maior frota de veiculos",
    ],
  },
  {
    titulo: "Ranking de estados",
    detalhe: "página",
    href: HASH_RANKING_ESTADOS_INTENCAO,
    aliases: [
      "ranking de estados",
      "estados com mais carros",
      "estados com mais veiculos",
      "ranking estados",
      "estados com maior frota",
      "estados com maior frota de veiculos",
      "ranking de estados por frota total",
    ],
  },
  {
    titulo: "Carros por habitante",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
    aliases: [
      "carros por habitante",
      "mais carros por habitante",
      "cidades com mais carros por habitante",
    ],
  },
  {
    titulo: "Estados por habitante",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
    aliases: [
      "ranking de estados por habitante",
      "estados por habitante",
      "estados com mais carros por habitante",
    ],
  },
  {
    titulo: "Motos por habitante",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    aliases: [
      "motos por habitante",
      "cidades com mais motos por habitante",
      "motocicletas por 1000 habitantes",
      "motos por mil hab",
      "ranking motos per capita",
    ],
  },
  {
    titulo: "Estados · motos por habitante",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
    aliases: [
      "estados com mais motos por habitante",
      "ufs com mais motos por mil habitantes",
      "estados motos per capita",
    ],
  },
  {
    titulo: "Cidades com mais motos",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
    aliases: [
      "cidades com mais motos",
      "municipios com mais motos",
      "ranking de motos",
    ],
  },
  {
    titulo: "Estados com mais motos",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
    aliases: [
      "estados com mais motos",
      "ranking de estados com mais motos",
      "estados com mais motocicletas",
    ],
  },
  {
    titulo: "Elétricos e híbridos",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO,
    aliases: [
      "cidades com mais carros eletricos",
      "cidades com mais eletricos",
      "municipios com mais veiculos eletricos",
      "ranking de hibridos",
      "ranking de eletricos",
    ],
  },
  {
    titulo: "Estados · elétricos e híbridos",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO,
    aliases: [
      "estados com mais carros eletricos",
      "estados com mais eletricos",
      "ranking de estados com mais eletricos",
      "estados com mais hibridos",
    ],
  },
  {
    titulo: "Maior % de motos",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO,
    aliases: [
      "cidades com maior proporcao de motos",
      "cidades com maior percentual de motos",
      "participacao de motos por cidade",
      "porcentagem de motos por municipio",
      "onde tem mais moto que carro",
    ],
  },
  {
    titulo: "Estados · % de motos",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO,
    aliases: [
      "estados com maior proporcao de motos",
      "estados com maior percentual de motos",
      "participacao de motos por estado",
      "porcentagem de motos por estado",
    ],
  },
  {
    titulo: "Maior % de elétricos",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO,
    aliases: [
      "cidades com maior proporcao de carros eletricos",
      "cidades com maior proporcao de eletricos",
      "cidades com maior percentual de eletricos",
      "cidades com maior % de eletricos",
      "proporcao de eletricos por cidade",
      "participacao de eletricos por municipio",
    ],
  },
  {
    titulo: "Estados · % de elétricos",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO,
    aliases: [
      "estados com maior proporcao de carros eletricos",
      "estados com maior proporcao de eletricos",
      "estados com maior percentual de veiculos eletricos",
      "estados com maior % de veiculos eletricos",
      "proporcao de eletricos por estado",
      "participacao de eletricos por estado",
    ],
  },
  {
    titulo: "Maior % de diesel",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO,
    aliases: [
      "cidades com maior proporcao de diesel",
      "cidades com mais carros a diesel",
      "cidades com mais veiculos a diesel",
      "municipios com maior proporcao de diesel",
      "cidades mais diesel",
      "ranking de cidades por diesel",
      "percentual de diesel por cidade",
      "proporcao de diesel por municipio",
      "participacao de diesel por cidade",
    ],
  },
  {
    titulo: "Estados · % de diesel",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO,
    aliases: [
      "estados com maior proporcao de diesel",
      "estados com mais veiculos a diesel",
      "estados com mais carros a diesel",
      "ranking de estados por diesel",
      "percentual de diesel por estado",
      "proporcao de diesel por estado",
      "participacao de diesel por estado",
    ],
  },
  {
    titulo: "Maior % de flex",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO,
    aliases: [
      "cidades com maior proporcao de flex",
      "cidades com mais carros flex",
      "cidades com mais veiculos flex",
      "municipios com maior proporcao de flex",
      "cidades mais flex",
      "cidades mais bicombustiveis",
      "ranking de cidades por flex",
      "percentual de flex por cidade",
      "proporcao de flex por municipio",
      "participacao de flex por cidade",
    ],
  },
  {
    titulo: "Estados · % de flex",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO,
    aliases: [
      "estados com maior proporcao de flex",
      "estados com mais carros flex",
      "estados com mais veiculos flex",
      "estados com mais carros bicombustivel",
      "proporcao de veiculos flex por estado",
      "ranking de estados por flex",
      "ranking flex",
      "percentual de flex por estado",
      "proporcao de flex por estado",
      "participacao de flex por estado",
      "estados com mais alcool e gasolina",
      "proporcao de alcool e gasolina por estado",
    ],
  },
  {
    titulo: "Maior % de gasolina",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO,
    aliases: [
      "cidades com maior proporcao de gasolina",
      "cidades com mais carros a gasolina",
      "cidades com mais veiculos a gasolina",
      "municipios com maior proporcao de gasolina",
      "cidades mais gasolina",
      "ranking de cidades por gasolina",
      "percentual de gasolina por cidade",
      "proporcao de gasolina por municipio",
      "participacao de gasolina por cidade",
      "cidades com mais gasolina pura",
      "proporcao de gasolina pura por cidade",
    ],
  },
  {
    titulo: "Estados · % de gasolina",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO,
    aliases: [
      "estados com maior proporcao de gasolina",
      "estados com mais carros a gasolina",
      "estados com mais veiculos a gasolina",
      "proporcao de gasolina por estado",
      "proporcao de veiculos a gasolina por estado",
      "ranking de estados por gasolina",
      "ranking gasolina estados",
      "ranking gasolina",
      "percentual de gasolina por estado",
      "participacao de gasolina por estado",
      "estados com mais gasolina pura",
      "proporcao de gasolina pura por estado",
    ],
  },
  {
    titulo: "Estados · idade média da frota",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO,
    aliases: [
      "estados com a frota mais nova",
      "estados com frota mais nova",
      "estados com carros mais novos",
      "idade media da frota por estado",
      "idade media da frota por estados",
      "idade media por estado",
      "ranking idade media estados",
    ],
  },
  {
    titulo: "Estados · frota mais antiga",
    detalhe: "ranking · estados",
    href:
      HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO +
      "&ord=" +
      ORD_RANKING_TERRITORIAL_DESC_INTENCAO,
    aliases: [
      "estados com a frota mais antiga",
      "estados com frota mais antiga",
      "estados com carros mais velhos",
      "estados com frota mais velha",
      "estados com a frota mais velha",
    ],
  },
  {
    titulo: "Maior % de caminhões",
    detalhe: "ranking · municípios",
    href: hashRankingMunicipiosTipoPctIntencao("caminhao"),
    aliases: [
      "cidades com maior proporcao de caminhoes",
      "cidades com maior percentual de caminhoes",
      "participacao de caminhoes por cidade",
    ],
  },
  {
    titulo: "Estados · % de caminhões",
    detalhe: "ranking · estados",
    href: hashRankingEstadosTipoPctIntencao("caminhao"),
    aliases: [
      "estados com maior proporcao de caminhoes",
      "estados com maior percentual de caminhoes",
      "participacao de caminhoes por estado",
    ],
  },
  {
    titulo: "Maior % de caminhonetes",
    detalhe: "ranking · municípios",
    href: hashRankingMunicipiosTipoPctIntencao("caminhonete"),
    aliases: [
      "cidades com maior proporcao de caminhonetes",
      "cidades com maior proporcao de caminhonetes na frota",
      "cidades com maior percentual de caminhonetes",
      "cidades com maior proporcao de picapes",
      "cidades com maior percentual de picapes",
      "municipios com maior proporcao de caminhonetes",
      "participacao de caminhonetes por cidade",
      "participacao de picapes na frota por cidade",
      "percentual de caminhonetes por cidade",
      "proporcao de caminhonetes por cidade",
      "proporcao de picapes por cidade",
      "proporcao de pickups por cidade",
    ],
  },
  {
    titulo: "Maior % de ônibus",
    detalhe: "ranking · municípios",
    href: hashRankingMunicipiosTipoPctIntencao("onibus"),
    aliases: [
      "cidades com maior proporcao de onibus",
      "cidades com maior proporcao de onibus na frota",
      "cidades com maior percentual de onibus",
      "cidades com maior proporcao de coletivos",
      "cidades com maior percentual de coletivos",
      "municipios com maior proporcao de onibus",
      "participacao de onibus por cidade",
      "participacao de onibus na frota por cidade",
      "participacao de coletivos na frota por cidade",
      "percentual de onibus por cidade",
      "proporcao de onibus por cidade",
      "proporcao de coletivos por cidade",
    ],
  },
  {
    titulo: "Estados · % de ônibus",
    detalhe: "ranking · estados",
    href: hashRankingEstadosTipoPctIntencao("onibus"),
    aliases: [
      "estados com maior proporcao de onibus",
      "estados com maior percentual de onibus",
      "estados com maior proporcao de coletivos",
      "estados com maior percentual de coletivos",
      "percentual de onibus por estado",
      "proporcao de onibus por estado",
      "proporcao de coletivos por estado",
      "participacao de onibus por estado",
      "participacao de onibus na frota por estado",
      "participacao de coletivos na frota por estado",
    ],
  },
  {
    titulo: "Maior % de automóveis",
    detalhe: "ranking · municípios",
    href: hashRankingMunicipiosTipoPctIntencao("automovel"),
    aliases: [
      "cidades com maior proporcao de carros",
      "cidades com maior proporcao de carros na frota",
      "cidades com maior percentual de carros",
      "cidades com maior percentual de automoveis",
      "municipios com maior proporcao de carros",
      "participacao de automoveis por cidade",
      "participacao de automoveis na frota por cidade",
      "percentual de carros por cidade",
      "proporcao de carros por cidade",
    ],
  },
  {
    titulo: "Estados · % de automóveis",
    detalhe: "ranking · estados",
    href: hashRankingEstadosTipoPctIntencao("automovel"),
    aliases: [
      "estados com maior proporcao de carros",
      "estados com maior percentual de carros",
      "estados com maior percentual de automoveis",
      "percentual de carros por estado",
      "proporcao de carros por estado",
      "participacao de automoveis por estado",
      "participacao de carros na frota por estado",
    ],
  },
  {
    titulo: "Estados · % de caminhonetes",
    detalhe: "ranking · estados",
    href: hashRankingEstadosTipoPctIntencao("caminhonete"),
    aliases: [
      "estados com maior proporcao de caminhonetes",
      "estados com maior percentual de caminhonetes",
      "estados com maior proporcao de picapes",
      "estados com maior percentual de picapes",
      "percentual de caminhonetes por estado",
      "proporcao de caminhonetes por estado",
      "proporcao de picapes por estado",
      "proporcao de pickups por estado",
      "participacao de caminhonetes por estado",
      "participacao de picapes na frota por estado",
    ],
  },
  {
    titulo: "Caminhões por habitante",
    detalhe: "ranking · municípios",
    href: hashRankingMunicipiosTipoPorMilIntencao("caminhao"),
    aliases: [
      "cidades com mais caminhoes por habitante",
      "caminhoes por habitante",
      "caminhoes por 1000 hab",
    ],
  },
  {
    titulo: "Estados · caminhões por habitante",
    detalhe: "ranking · estados",
    href: hashRankingEstadosTipoPorMilIntencao("caminhao"),
    aliases: [
      "estados com mais caminhoes por habitante",
      "caminhoes por habitante por estado",
    ],
  },
  {
    titulo: "Ônibus por habitante",
    detalhe: "ranking · municípios",
    href: hashRankingMunicipiosTipoPorMilIntencao("onibus"),
    aliases: [
      "cidades com mais onibus por habitante",
      "onibus por habitante",
      "onibus por 1000 hab",
    ],
  },
  {
    titulo: "Estados · ônibus por habitante",
    detalhe: "ranking · estados",
    href: hashRankingEstadosTipoPorMilIntencao("onibus"),
    aliases: [
      "estados com mais onibus por habitante",
      "onibus por habitante por estado",
    ],
  },
  {
    titulo: "Caminhonetes por habitante",
    detalhe: "ranking · municípios",
    href: hashRankingMunicipiosTipoPorMilIntencao("caminhonete"),
    aliases: [
      "cidades com mais caminhonetes por habitante",
      "caminhonetes por 1000 hab",
      "caminhonetes por habitante",
    ],
  },
  {
    titulo: "Estados · caminhonetes por habitante",
    detalhe: "ranking · estados",
    href: hashRankingEstadosTipoPorMilIntencao("caminhonete"),
    aliases: ["estados com mais caminhonetes por habitante"],
  },
  {
    titulo: "Veículos por habitante",
    detalhe: "ranking · municípios",
    href: HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO,
    aliases: [
      "veiculos por habitante",
      "frota por habitante",
      "taxa de motorizacao",
      "motorizacao por cidade",
      "cidades com mais veiculos por habitante",
    ],
  },
  {
    titulo: "Estados · veículos por habitante",
    detalhe: "ranking · estados",
    href: HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO,
    aliases: [
      "estados com mais veiculos por habitante",
      "frota por habitante por estado",
      "motorizacao por estado",
    ],
  },
  {
    titulo: "Ranking de marcas",
    detalhe: "ranking · marcas",
    href: HASH_RANKING_MARCAS_INTENCAO,
    aliases: [
      "ranking de marcas",
      "marcas mais populares",
      "marcas com mais carros",
      "marcas mais comuns",
    ],
  },
  {
    titulo: "Ranking de modelos",
    detalhe: "ranking · modelos",
    href: HASH_RANKING_MODELOS_INTENCAO,
    aliases: [
      "ranking de modelos",
      "modelos mais populares",
      "modelos mais comuns",
      "carros mais comuns",
    ],
  },
  {
    titulo: "Marcas de motos exclusivas",
    detalhe: "ranking · exclusivos · motos",
    href: HASH_RANKING_MARCAS_MOTOS_INTENCAO,
    aliases: [
      "marcas com mais motos",
      "marcas de motos",
      "marcas de motos exclusivas",
      "marcas exclusivas de motos",
      "ranking marcas motos exclusivas",
    ],
  },
  {
    titulo: "Modelos de motos",
    detalhe: "ranking · motos",
    href: HASH_RANKING_MODELOS_MOTOS_INTENCAO,
    aliases: [
      "motos mais comuns",
      "motos mais populares",
      "modelos de motos mais comuns",
    ],
  },
  {
    titulo: "Marcas de carros exclusivos",
    detalhe: "ranking · exclusivos · carros",
    href: HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
    aliases: [
      "marcas de carros exclusivos",
      "marcas exclusivas de carros",
      "marcas de supercarros",
      "ranking marcas carros exclusivos",
      "ranking de marcas exclusivas",
      "marcas exclusivas",
    ],
  },
  {
    titulo: "Modelos de carros exclusivos",
    detalhe: "ranking · exclusivos · carros",
    href: HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
    aliases: [
      "modelos de carros exclusivos",
      "modelos exclusivos de carros",
      "carros mais exclusivos",
      "supercarros mais exclusivos",
      "ranking modelos carros exclusivos",
    ],
  },
  {
    titulo: "Modelos de motos exclusivas",
    detalhe: "ranking · exclusivos · motos",
    href: HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
    aliases: [
      "modelos de motos exclusivas",
      "modelos exclusivos de motos",
      "motos mais exclusivas",
      "ranking modelos motos exclusivas",
    ],
  },
  {
    titulo: "Carros exclusivos",
    detalhe: "página",
    href: HASH_EXCLUSIVOS,
    aliases: ["carros exclusivos", "exclusivos", "luxo", "raridades"],
  },
  {
    titulo: "Motos exclusivas",
    detalhe: "página",
    href: HASH_EXCLUSIVOS + "?cat=motos-exclusivas",
    aliases: ["motos exclusivas", "motos", "motocicletas exclusivas"],
  },
  {
    titulo: "Comparar",
    detalhe: "página",
    href: HASH_COMPARAR_INTENCAO,
    aliases: ["comparar", "comparador", "comparar cidades"],
  },
  {
    titulo: "Comparar estados",
    detalhe: "página",
    href: HASH_COMPARAR_ESTADOS_INTENCAO,
    aliases: ["comparar estados", "comparar estado", "duelo de estados"],
  },
  {
    titulo: "Comparar regiões",
    detalhe: "página",
    href: HASH_COMPARAR_REGIOES_INTENCAO,
    aliases: ["comparar regioes", "comparar regiao", "duelo de regioes"],
  },
  {
    titulo: "Comparar marcas",
    detalhe: "página",
    href: HASH_COMPARAR_MARCAS_INTENCAO,
    aliases: ["comparar marcas", "comparar marca", "duelo de marcas"],
  },
  {
    titulo: "Duelo de modelos",
    detalhe: "página",
    href: HASH_COMPARAR_MODELOS_INTENCAO,
    aliases: ["duelo", "duelo de modelos", "comparar modelos"],
  },
  {
    titulo: "Destaques",
    detalhe: "página",
    href: HASH_DESTAQUES,
    aliases: ["destaques", "recordes", "destaques e recordes"],
  },
  {
    titulo: "Favoritos",
    detalhe: "página",
    href: HASH_FAVORITOS,
    aliases: ["favoritos", "favoritas", "salvos", "estrelas"],
  },
  {
    titulo: "Sobre",
    detalhe: "página",
    href: HASH_SOBRE,
    aliases: ["sobre", "metodologia", "fonte", "dados"],
  },
];

const HASH_RANKING = "#/ranking";
const HASH_DUELO_MODELOS = "#/comparar/modelos";
/** Âncora sentinela: a UI trata `acao` e não navega. */
export const HREF_ACAO_ALTERNAR_TEMA = "#/acao/alternar-tema";

/** Rótulos curtos para hrefs de intenção com query (rankings). */
const ROTULO_HREF_INTENCAO_QUERY: Readonly<
  Record<string, { titulo: string; detalhe: string }>
> = {
  [HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO]: {
    titulo: "Carros por habitante",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO]: {
    titulo: "Estados por habitante",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO]: {
    titulo: "Motos por habitante",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO]: {
    titulo: "Estados · motos por habitante",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO]: {
    titulo: "Cidades com mais motos",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_MOTOS_INTENCAO]: {
    titulo: "Estados com mais motos",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO]: {
    titulo: "Elétricos e híbridos",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO]: {
    titulo: "Estados · elétricos e híbridos",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO]: {
    titulo: "Maior % de motos",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO]: {
    titulo: "Estados · % de motos",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO]: {
    titulo: "Maior % de elétricos",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO]: {
    titulo: "Estados · % de elétricos",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO]: {
    titulo: "Maior % de diesel",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO]: {
    titulo: "Estados · % de diesel",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO]: {
    titulo: "Maior % de flex",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO]: {
    titulo: "Estados · % de flex",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO]: {
    titulo: "Maior % de gasolina",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO]: {
    titulo: "Estados · % de gasolina",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO]: {
    titulo: "Estados · idade média da frota",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO +
  "&ord=" +
  ORD_RANKING_TERRITORIAL_DESC_INTENCAO]: {
    titulo: "Estados · frota mais antiga",
    detalhe: "ranking · estados",
  },
  [hashRankingMunicipiosTipoPctIntencao("caminhao")]: {
    titulo: "Maior % de caminhões",
    detalhe: "ranking · municípios",
  },
  [hashRankingEstadosTipoPctIntencao("caminhao")]: {
    titulo: "Estados · % de caminhões",
    detalhe: "ranking · estados",
  },
  [hashRankingMunicipiosTipoPctIntencao("caminhonete")]: {
    titulo: "Maior % de caminhonetes",
    detalhe: "ranking · municípios",
  },
  [hashRankingEstadosTipoPctIntencao("caminhonete")]: {
    titulo: "Estados · % de caminhonetes",
    detalhe: "ranking · estados",
  },
  [hashRankingMunicipiosTipoPctIntencao("onibus")]: {
    titulo: "Maior % de ônibus",
    detalhe: "ranking · municípios",
  },
  [hashRankingEstadosTipoPctIntencao("onibus")]: {
    titulo: "Estados · % de ônibus",
    detalhe: "ranking · estados",
  },
  [hashRankingMunicipiosTipoPctIntencao("automovel")]: {
    titulo: "Maior % de automóveis",
    detalhe: "ranking · municípios",
  },
  [hashRankingEstadosTipoPctIntencao("automovel")]: {
    titulo: "Estados · % de automóveis",
    detalhe: "ranking · estados",
  },
  [hashRankingMunicipiosTipoPorMilIntencao("caminhao")]: {
    titulo: "Caminhões por habitante",
    detalhe: "ranking · municípios",
  },
  [hashRankingEstadosTipoPorMilIntencao("caminhao")]: {
    titulo: "Estados · caminhões por habitante",
    detalhe: "ranking · estados",
  },
  [hashRankingMunicipiosTipoPorMilIntencao("onibus")]: {
    titulo: "Ônibus por habitante",
    detalhe: "ranking · municípios",
  },
  [hashRankingEstadosTipoPorMilIntencao("onibus")]: {
    titulo: "Estados · ônibus por habitante",
    detalhe: "ranking · estados",
  },
  [hashRankingMunicipiosTipoPorMilIntencao("caminhonete")]: {
    titulo: "Caminhonetes por habitante",
    detalhe: "ranking · municípios",
  },
  [hashRankingEstadosTipoPorMilIntencao("caminhonete")]: {
    titulo: "Estados · caminhonetes por habitante",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO]: {
    titulo: "Veículos por habitante",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO]: {
    titulo: "Estados · veículos por habitante",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MARCAS_INTENCAO]: {
    titulo: "Ranking de marcas",
    detalhe: "ranking · marcas",
  },
  [HASH_RANKING_MODELOS_INTENCAO]: {
    titulo: "Ranking de modelos",
    detalhe: "ranking · modelos",
  },
  [HASH_RANKING_MARCAS_MOTOS_INTENCAO]: {
    titulo: "Marcas de motos exclusivas",
    detalhe: "ranking · exclusivos · motos",
  },
  [HASH_RANKING_MODELOS_MOTOS_INTENCAO]: {
    titulo: "Modelos de motos",
    detalhe: "ranking · motos",
  },
  [HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO]: {
    titulo: "Marcas de carros exclusivos",
    detalhe: "ranking · exclusivos · carros",
  },
  [HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO]: {
    titulo: "Modelos de carros exclusivos",
    detalhe: "ranking · exclusivos · carros",
  },
  [HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO]: {
    titulo: "Modelos de motos exclusivas",
    detalhe: "ranking · exclusivos · motos",
  },
};

type AcaoRapida = ItemBuscaGlobal & { aliases: readonly string[] };

/**
 * Ações rápidas do painel vazio (e filtráveis por texto na busca).
 * "Alternar tema" é ação local (`acao: "alternar-tema"`).
 */
export const ACOES_RAPIDAS_BUSCA_GLOBAL: readonly AcaoRapida[] = [
  {
    id: "acao:pesquisa",
    categoria: "acao",
    titulo: "Ir para Pesquisa específica",
    detalhe: "ação rápida",
    href: HASH_PESQUISA,
    aliases: [
      "pesquisa",
      "pesquisa especifica",
      "pesquisa avancada",
      "busca",
      "consultar",
    ],
  },
  {
    id: "acao:exclusivos",
    categoria: "acao",
    titulo: "Ir para Carros exclusivos",
    detalhe: "ação rápida",
    href: HASH_EXCLUSIVOS,
    aliases: ["exclusivos", "carros exclusivos", "luxo", "raridades"],
  },
  {
    id: "acao:destaques",
    categoria: "acao",
    titulo: "Ir para Destaques",
    detalhe: "ação rápida",
    href: HASH_DESTAQUES,
    aliases: ["destaques", "recordes", "destaques e recordes"],
  },
  {
    id: "acao:rankings",
    categoria: "acao",
    titulo: "Ir para Rankings",
    detalhe: "ação rápida",
    href: HASH_RANKING,
    aliases: ["ranking", "rankings", "top", "maiores"],
  },
  {
    id: "acao:duelo",
    categoria: "acao",
    titulo: "Ir para Duelo de modelos",
    detalhe: "ação rápida",
    href: HASH_DUELO_MODELOS,
    aliases: [
      "duelo",
      "duelo de modelos",
      "comparar modelos",
      "comparar/modelos",
    ],
  },
  {
    id: "acao:tema",
    categoria: "acao",
    titulo: "Alternar tema claro/escuro",
    detalhe: "ação rápida",
    href: HREF_ACAO_ALTERNAR_TEMA,
    acao: "alternar-tema",
    aliases: ["tema", "escuro", "claro", "dark", "light", "alternar tema"],
  },
];

/** Remove campos internos e devolve item pronto para a lista. */
function itemAcao(a: AcaoRapida): ItemBuscaGlobal {
  const item: ItemBuscaGlobal = {
    id: a.id,
    categoria: "acao",
    titulo: a.titulo,
    detalhe: a.detalhe,
    href: a.href,
  };
  if (a.acao) item.acao = a.acao;
  return item;
}

/**
 * Filtra ações rápidas pelo texto (título + aliases, sem acento/caixa).
 * Consulta vazia → todas. Com texto: ordena por relevância
 * (exato > prefixo > início de palavra > substring).
 */
export function filtrarAcoesRapidas(consulta: string): ItemBuscaGlobal[] {
  const q = normalizar(consulta);
  if (!q) return ACOES_RAPIDAS_BUSCA_GLOBAL.map(itemAcao);
  const achados: { item: ItemBuscaGlobal; nota: number }[] = [];
  for (const a of ACOES_RAPIDAS_BUSCA_GLOBAL) {
    const chaves = [normalizar(a.titulo), ...a.aliases.map(normalizar)];
    const nota = melhorNotaRelevancia(chaves, q);
    if (nota === 9) continue;
    achados.push({ item: itemAcao(a), nota });
  }
  achados.sort(
    (a, b) =>
      a.nota - b.nota || a.item.titulo.localeCompare(b.item.titulo, "pt-BR"),
  );
  return achados.map((a) => a.item);
}

/**
 * Divide `texto` em trechos, marcando ocorrências de `consulta` com
 * normalização sem acentos/caixa. Preserva acentos do texto original.
 * Não usa RegExp com o input do usuário (caracteres especiais são literais).
 */
export function trechosDestaque(
  texto: string,
  consulta: string,
): TrechoDestaque[] {
  const q = normalizar(consulta);
  if (!q || !texto) return texto ? [{ texto, marcado: false }] : [];

  const normChars: string[] = [];
  const toOrig: number[] = [];
  for (let i = 0; i < texto.length; i++) {
    const nfd = texto[i]!.normalize("NFD");
    for (const c of nfd) {
      if (/[\u0300-\u036f]/.test(c)) continue;
      let k = c.toLowerCase();
      if (k === "'" || k === "\u2019" || k === "`" || k === "-") k = " ";
      if (k === " " && normChars[normChars.length - 1] === " ") continue;
      normChars.push(k);
      toOrig.push(i);
    }
  }
  while (normChars[0] === " ") {
    normChars.shift();
    toOrig.shift();
  }
  while (normChars.length && normChars[normChars.length - 1] === " ") {
    normChars.pop();
    toOrig.pop();
  }
  const norm = normChars.join("");
  if (!norm) return [{ texto, marcado: false }];

  const partes: TrechoDestaque[] = [];
  let cursorOrig = 0;
  let from = 0;
  while (from < norm.length) {
    const m = norm.indexOf(q, from);
    if (m < 0) break;
    const inicioOrig = toOrig[m]!;
    const fimOrigExclusivo = toOrig[m + q.length - 1]! + 1;
    if (inicioOrig > cursorOrig) {
      partes.push({
        texto: texto.slice(cursorOrig, inicioOrig),
        marcado: false,
      });
    }
    partes.push({
      texto: texto.slice(inicioOrig, fimOrigExclusivo),
      marcado: true,
    });
    cursorOrig = fimOrigExclusivo;
    from = m + q.length;
  }
  if (cursorOrig < texto.length) {
    partes.push({ texto: texto.slice(cursorOrig), marcado: false });
  }
  return partes.length ? partes : [{ texto, marcado: false }];
}

/**
 * Preenche um elemento com o texto e `<mark>` via DOM seguro
 * (`createElement` + `textContent` — nunca `innerHTML` com input do usuário).
 */
/** Documento mínimo para testes sem jsdom. */
export type DocDestaque = {
  createElement(tag: string): HTMLElement;
  createTextNode(text: string): Node;
};

export function preencherComDestaque(
  el: HTMLElement,
  texto: string,
  consulta: string,
  doc: DocDestaque = document,
): void {
  while (el.firstChild) el.removeChild(el.firstChild);
  for (const trecho of trechosDestaque(texto, consulta)) {
    if (trecho.marcado) {
      const mark = doc.createElement("mark");
      mark.textContent = trecho.texto;
      el.appendChild(mark);
    } else {
      el.appendChild(doc.createTextNode(trecho.texto));
    }
  }
}

/** Sugestões rápidas com o campo vazio. */
export const SUGESTOES_BUSCA_GLOBAL: readonly ItemBuscaGlobal[] = [
  {
    id: "sug-sp",
    categoria: "sugestao",
    titulo: "São Paulo",
    detalhe: "SP",
    href: "#/municipio/3550308-sao-paulo",
  },
  {
    id: "sug-exclusivos",
    categoria: "sugestao",
    titulo: "Carros exclusivos",
    detalhe: "página",
    href: HASH_EXCLUSIVOS,
  },
  {
    id: "sug-eletricos",
    categoria: "sugestao",
    titulo: "Elétricos no Brasil",
    detalhe: "pesquisa avançada",
    href: HASH_PESQUISA + "?combustivel=eletrico",
  },
  {
    id: "sug-comparar",
    categoria: "sugestao",
    titulo: "Comparar cidades",
    detalhe: "página",
    href: "#/comparar",
  },
  {
    id: "sug-pesquisa",
    categoria: "sugestao",
    titulo: "Pesquisa avançada",
    detalhe: "página",
    href: HASH_PESQUISA,
  },
];

/** Monta catálogo do parser com todos os municípios do contexto. */
export function catalogoParaBuscaGlobal(
  municipios: Municipios,
  ufs: Record<string, string>,
  base: CatalogoParser = catalogoPadraoParser(),
): CatalogoParser {
  const mapa = new Map<string, readonly string[]>();
  for (const [codigo, m] of Object.entries(municipios)) {
    const nome = normalizar(m.nome);
    const comUf = normalizar(`${m.nome} ${m.uf}`);
    const sins = nome === comUf ? [nome] : [nome, comUf];
    mapa.set(codigo, sins);
  }
  // Garante sinônimos de UF a partir do meta (além do catálogo padrão).
  const ufsMap = new Map(base.ufs);
  for (const [uf, nome] of Object.entries(ufs)) {
    const atual = ufsMap.get(uf) ?? [];
    const extra = [uf.toLowerCase(), normalizar(nome)].filter(
      (s) => s && !atual.includes(s),
    );
    if (extra.length) ufsMap.set(uf, [...atual, ...extra]);
  }
  return { ...base, municipios: mapa, ufs: ufsMap };
}

function temFiltroDimensao(f: FiltrosParser): boolean {
  return !!(
    f.tipo ||
    f.marca ||
    f.modelo ||
    f.cor ||
    f.combustivel ||
    f.potencia ||
    f.especie ||
    f.eixos ||
    f.restricao ||
    f.anoFab !== undefined ||
    f.anoMod !== undefined
  );
}

/** Dimensões extras além de marca/modelo/local (cor, ano…). */
function temFiltroExtraAlemDeMarcaModeloLocal(f: FiltrosParser): boolean {
  return !!(
    f.tipo ||
    f.cor ||
    f.combustivel ||
    f.potencia ||
    f.especie ||
    f.eixos ||
    f.restricao ||
    f.anoFab !== undefined ||
    f.anoMod !== undefined ||
    f.exclusivos
  );
}

/**
 * Marca/modelo + cidade/UF/região (não Brasil) — atalho composto
 * `#/pesquisa?marca=…&modelo=…&local=…` deve ir ao topo (Enter abre a pesquisa).
 */
export function filtrosSaoMarcaComLocalidade(f: FiltrosParser): boolean {
  return !!(f.marca || f.modelo) && !!f.local && f.local.tipo !== "brasil";
}

/**
 * Dimensão SENATRAN real (cor/combustível/ano/…) + cidade/UF/região (não Brasil)
 * — “carros brancos em curitiba” / “elétricos em SP” abrem `#/pesquisa?…`
 * no topo (em vez da página temática nacional ou só o município).
 * Não usa `tipo` sozinho: o parser infere `automóvel` de “carros em X”.
 */
export function filtrosSaoDimensaoComLocalidade(f: FiltrosParser): boolean {
  if (!f.local || f.local.tipo === "brasil") return false;
  return !!(
    f.cor ||
    f.combustivel ||
    f.potencia ||
    f.especie ||
    f.eixos ||
    f.restricao ||
    f.anoFab !== undefined ||
    f.anoMod !== undefined
  );
}

const ROTULO_TEMA_TERRITORIO: Readonly<
  Record<SlugTemaIntencao, { titulo: string; detalhe: string }>
> = {
  combustivel: {
    titulo: "Combustível",
    detalhe: "elétricos, híbridos, flex…",
  },
  cores: { titulo: "Cores", detalhe: "cores mais comuns da frota" },
  "ano-fabricacao": {
    titulo: "Ano de fabricação",
    detalhe: "idade da frota",
  },
  "tipos-de-veiculos": {
    titulo: "Tipos de veículos",
    detalhe: "automóveis, caminhões, ônibus…",
  },
  marcas: { titulo: "Marcas", detalhe: "marcas mais registradas" },
  modelos: { titulo: "Modelos", detalhe: "modelos mais registrados" },
  historico: { titulo: "Histórico", detalhe: "evolução da frota" },
  exclusivos: { titulo: "Exclusivos", detalhe: "carros e motos raros" },
};

const ROTULO_TEMA_MUNICIPIO: Readonly<
  Record<SlugTemaMunicipioIntencao, { titulo: string; detalhe: string }>
> = {
  ...ROTULO_TEMA_TERRITORIO,
};

const RE_TEMA_ESTADO =
  /^#\/estado\/([a-z]{2})\/(combustivel|cores|ano-fabricacao|tipos-de-veiculos|marcas|modelos|exclusivos|historico)$/i;
const RE_TEMA_REGIAO =
  /^#\/regiao\/([a-z-]+)\/(combustivel|cores|ano-fabricacao|tipos-de-veiculos|marcas|modelos|exclusivos|historico)$/i;
const RE_TEMA_MUNICIPIO =
  /^#\/municipio\/(\d{7})(?:-[a-z0-9-]*)?\/(exclusivos|marcas|modelos|combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico)$/i;

/** Rótulos curtos de tipo SENATRAN para títulos de ranking crescente. */
const ROTULO_TIPO_RANKING_ASC: Readonly<Record<string, string>> = {
  motocicleta: "motos",
  caminhao: "caminhões",
  caminhonete: "caminhonetes",
  camioneta: "camionetas",
  onibus: "ônibus",
  "micro-onibus": "micro-ônibus",
  utilitario: "utilitários",
  motoneta: "motonetas",
  reboque: "reboques",
  automovel: "automóveis",
};

const ROTULO_PORTE_RANKING: Readonly<Record<string, string>> = {
  "ate-20k": "até 20 mil hab.",
  "20k-100k": "20–100 mil hab.",
  "100k-500k": "100–500 mil hab.",
  "acima-500k": "acima de 500 mil hab.",
};

/**
 * Rótulo Ctrl+K para `#/ranking/estados?indicador=idade-media`.
 * Distingue frota mais nova / mais antiga / idade média conforme `ord=` e
 * a consulta normalizada (mesma URL canônica para nova e neutra).
 */
export function rotuloRankingIdadeMediaEstadosIntencao(
  href: string,
  consultaNormalizada = "",
): { titulo: string; detalhe: string } | null {
  const q = href.indexOf("?");
  if (q < 0) return null;
  const base = href.slice(0, q);
  if (base !== HASH_RANKING_ESTADOS_INTENCAO) return null;
  const params = new URLSearchParams(href.slice(q + 1));
  if (params.get("indicador") !== "idade-media") return null;

  const regiao = params.get("regiao");
  const ord = params.get("ord");
  let detalhe = "ranking · estados";
  if (regiao) detalhe += " · " + regiao;

  const tokensConsulta = consultaNormalizada.split(/\s+/).filter(Boolean);
  let titulo: string;
  if (ord === ORD_RANKING_TERRITORIAL_DESC_INTENCAO) {
    titulo = "Estados · frota mais antiga";
  } else if (temIntencaoFrotaMaisAntigaTokens(tokensConsulta)) {
    titulo = "Estados · frota mais antiga";
  } else if (temIntencaoFrotaMaisNovaTokens(tokensConsulta)) {
    titulo = "Estados · frota mais nova";
  } else {
    titulo = "Estados · idade média da frota";
  }
  return { titulo, detalhe };
}

/**
 * Rótulo Ctrl+K para `#/estado/<UF>?indicador=idade-media`.
 * Títulos descritivos com o nome do estado e a direção (frota mais nova /
 * mais antiga / idade média). Padrão municipal = `valor` desc (antiga);
 * `ord=valor-asc` = frota mais nova.
 */
export function rotuloEstadoIdadeMediaIntencao(
  href: string,
  consultaNormalizada = "",
  ctx?: Pick<ContextoBuscaGlobal, "ufs">,
): { titulo: string; detalhe: string } | null {
  if (!ehHrefEstadoIdadeMediaIntencao(href)) return null;
  const m = /^#\/estado\/([a-z]{2})\?/i.exec(href);
  if (!m) return null;
  const uf = m[1]!.toUpperCase();
  const params = new URLSearchParams(href.slice(href.indexOf("?") + 1));
  if (params.get("indicador") !== "idade-media") return null;

  const nome = ctx?.ufs?.[uf] || nomeUfSeo(uf) || uf;
  const ord = params.get("ord");
  const tokensConsulta = consultaNormalizada.split(/\s+/).filter(Boolean);
  let direcao: string;
  if (ord === ORD_RANKING_TERRITORIAL_ASC_INTENCAO) {
    direcao = "frota mais nova";
  } else if (temIntencaoFrotaMaisNovaTokens(tokensConsulta)) {
    direcao = "frota mais nova";
  } else if (
    ord === ORD_RANKING_TERRITORIAL_DESC_INTENCAO ||
    temIntencaoFrotaMaisAntigaTokens(tokensConsulta)
  ) {
    direcao = "frota mais antiga";
  } else {
    direcao = "idade média da frota";
  }
  return {
    titulo: `Cidades de ${nome} · ${direcao}`,
    detalhe: `estado · ${uf}`,
  };
}

/**
 * Rótulo Ctrl+K para `#/estado/<UF>?indicador=eletricos-pct`.
 * Título com o nome do estado e a fatia elétrica (coluna
 * `% de elétricos e híbridos`); `ord=valor-asc` / “menor/menos” →
 * menor proporção.
 */
export function rotuloEstadoEletricosPctIntencao(
  href: string,
  consultaNormalizada = "",
  ctx?: Pick<ContextoBuscaGlobal, "ufs">,
): { titulo: string; detalhe: string } | null {
  if (!ehHrefEstadoEletricosPctIntencao(href)) return null;
  const m = /^#\/estado\/([a-z]{2})\?/i.exec(href);
  if (!m) return null;
  const uf = m[1]!.toUpperCase();
  const params = new URLSearchParams(href.slice(href.indexOf("?") + 1));
  if (params.get("indicador") !== "eletricos-pct") return null;

  const nome = ctx?.ufs?.[uf] || nomeUfSeo(uf) || uf;
  const ord = params.get("ord");
  const tokensConsulta = consultaNormalizada.split(/\s+/).filter(Boolean);
  const menor =
    ord === ORD_RANKING_TERRITORIAL_ASC_INTENCAO ||
    temIntencaoOrdemCrescenteTokens(tokensConsulta);
  return {
    titulo: menor
      ? `Cidades de ${nome} · menor proporção de elétricos`
      : `Cidades de ${nome} · % de elétricos e híbridos`,
    detalhe: `estado · ${uf}`,
  };
}

/**
 * Rótulo Ctrl+K para `#/ranking/municipios|estados` com query conhecida
 * (`?indicador=`, `?tipo=`…). Aceita o href canônico ou o mesmo com
 * `uf` / `regiao` / `porte` / `ord` — o título vem do indicador/tipo;
 * o detalhe acrescenta o recorte quando houver.
 */
export function rotuloRankingTerritorialQueryIntencao(
  href: string,
  consultaNormalizada = "",
): { titulo: string; detalhe: string } | null {
  const idadeMedia = rotuloRankingIdadeMediaEstadosIntencao(
    href,
    consultaNormalizada,
  );
  if (idadeMedia) return idadeMedia;

  const exact = ROTULO_HREF_INTENCAO_QUERY[href];
  if (exact) return exact;

  const q = href.indexOf("?");
  if (q < 0) return null;
  const base = href.slice(0, q);
  if (
    base !== HASH_RANKING_MUNICIPIOS_INTENCAO &&
    base !== HASH_RANKING_ESTADOS_INTENCAO
  ) {
    return null;
  }
  const params = new URLSearchParams(href.slice(q + 1));
  const uf = params.get("uf");
  const regiao = params.get("regiao");
  const porte = params.get("porte");
  params.delete("uf");
  params.delete("regiao");
  params.delete("porte");
  params.delete("ord");
  const qs = params.toString();
  if (!qs) return null;
  const rotulo = ROTULO_HREF_INTENCAO_QUERY[base + "?" + qs];
  if (!rotulo) return null;

  let detalhe = rotulo.detalhe;
  if (porte && ROTULO_PORTE_RANKING[porte]) {
    detalhe += " · " + ROTULO_PORTE_RANKING[porte];
  } else if (uf) {
    detalhe += " · " + uf.toUpperCase();
  } else if (regiao) {
    detalhe += " · " + regiao;
  }
  return { titulo: rotulo.titulo, detalhe };
}

/**
 * Rótulo Ctrl+K para ranking territorial com `?ord=valor-asc` (menor → maior).
 * Títulos naturais em pt-BR (“Menos carros”, “Menor proporção de motos”…).
 * Null se não for `#/ranking/municipios|estados` em ordem crescente.
 */
export function rotuloRankingTerritorialAscIntencao(
  href: string,
): { titulo: string; detalhe: string } | null {
  const q = href.indexOf("?");
  const base = q < 0 ? href : href.slice(0, q);
  if (
    base !== HASH_RANKING_MUNICIPIOS_INTENCAO &&
    base !== HASH_RANKING_ESTADOS_INTENCAO
  ) {
    return null;
  }
  const params = new URLSearchParams(q < 0 ? "" : href.slice(q + 1));
  if (params.get("ord") !== ORD_RANKING_TERRITORIAL_ASC_INTENCAO) return null;

  const indicador = params.get("indicador");
  const tipo = params.get("tipo");
  const porte = params.get("porte");
  const uf = params.get("uf");
  const regiao = params.get("regiao");
  const ehEstados = base === HASH_RANKING_ESTADOS_INTENCAO;

  let detalhe = ehEstados ? "ranking · estados" : "ranking · municípios";
  if (porte && ROTULO_PORTE_RANKING[porte]) {
    detalhe += " · " + ROTULO_PORTE_RANKING[porte];
  } else if (uf) {
    detalhe += " · " + uf.toUpperCase();
  } else if (regiao) {
    detalhe += " · " + regiao;
  }
  detalhe += " · menor → maior";

  const rotuloTipo = tipo
    ? (ROTULO_TIPO_RANKING_ASC[tipo] ?? tipo.replace(/-/g, " "))
    : null;

  let titulo: string;
  if (indicador === "automoveis-por-mil") {
    titulo = "Menos carros por habitante";
  } else if (indicador === "motocicletas-por-mil") {
    titulo = "Menos motos por habitante";
  } else if (indicador === "por-mil" && rotuloTipo) {
    titulo = `Menos ${rotuloTipo} por habitante`;
  } else if (indicador === "por-mil") {
    titulo = "Menos veículos por habitante";
  } else if (indicador === "motos-pct") {
    titulo = "Menor proporção de motos";
  } else if (indicador === "eletricos-pct") {
    titulo = "Menor proporção de elétricos";
  } else if (indicador === "diesel-pct") {
    titulo = "Menor proporção de diesel";
  } else if (indicador === "flex-pct") {
    titulo = "Menor proporção de flex";
  } else if (indicador === "gasolina-pct") {
    titulo = "Menor proporção de gasolina";
  } else if (indicador === "tipo-pct" && rotuloTipo) {
    titulo = `Menor proporção de ${rotuloTipo}`;
  } else if (indicador === "crescimento") {
    titulo = "Menor crescimento da frota";
  } else if (indicador === "eletricos") {
    titulo = "Menos elétricos";
  } else if (tipo === "motocicleta") {
    titulo = "Menos motos";
  } else if (rotuloTipo) {
    titulo = `Menos ${rotuloTipo}`;
  } else {
    titulo = "Menos carros";
  }

  return { titulo, detalhe };
}

/**
 * Item de ranking MM por UF (`#/ranking/sp?tipo=marcas` etc. — `hashRankingMM`).
 * Título com locativo pt-BR; carros × motos nunca se misturam no rótulo.
 */
export function itemRankingMmUf(
  href: string,
  ctx: ContextoBuscaGlobal,
): ItemBuscaGlobal | null {
  if (!ehHrefRankingMmIntencao(href)) return null;
  const m = /^#\/ranking\/([a-z]{2})\?/i.exec(href);
  if (!m) return null;
  const uf = m[1]!.toUpperCase();
  const params = new URLSearchParams(href.slice(href.indexOf("?") + 1));
  const tipo = params.get("tipo");
  const exclusivas = params.get("exclusivas");
  const nome = ctx.ufs?.[uf] || nomeUfSeo(uf) || uf;
  const locativo = locativoEstadoSeo(nome, uf);
  const soMotos = exclusivas === "motos";
  const soCarrosExc = exclusivas === "carros" || exclusivas === "1";
  let titulo: string;
  let detalhe: string;
  if (soMotos && tipo === "modelos") {
    titulo = `Modelos de motos exclusivas ${locativo}`;
    detalhe = `ranking · exclusivos · motos · ${uf}`;
  } else if (soMotos) {
    titulo = `Marcas de motos exclusivas ${locativo}`;
    detalhe = `ranking · exclusivos · motos · ${uf}`;
  } else if (soCarrosExc && tipo === "modelos") {
    titulo = `Modelos de carros exclusivos ${locativo}`;
    detalhe = `ranking · exclusivos · carros · ${uf}`;
  } else if (soCarrosExc) {
    titulo = `Marcas de carros exclusivos ${locativo}`;
    detalhe = `ranking · exclusivos · carros · ${uf}`;
  } else if (tipo === "modelos") {
    titulo = `Ranking de modelos ${locativo}`;
    detalhe = `ranking · modelos · ${uf}`;
  } else {
    titulo = `Ranking de marcas ${locativo}`;
    detalhe = `ranking · marcas · ${uf}`;
  }
  return {
    id: "pagina:" + href,
    categoria: "pagina",
    titulo,
    detalhe,
    href,
  };
}

/**
 * Item de página temática `#/estado/<UF>/<tema>` ou `#/regiao/<slug>/<tema>`
 * com preposição pt-BR correta (`em São Paulo`, `no Paraná`, `na Bahia`,
 * `no Nordeste`).
 */
export function itemTemaEstadoRegiao(
  href: string,
  ctx: ContextoBuscaGlobal,
): ItemBuscaGlobal | null {
  if (!ehHrefEstadoRegiaoTematicoIntencao(href)) return null;
  const mEst = RE_TEMA_ESTADO.exec(href);
  if (mEst) {
    const uf = mEst[1]!.toUpperCase();
    const tema = mEst[2]!.toLowerCase() as SlugTemaIntencao;
    const rotulo = ROTULO_TEMA_TERRITORIO[tema];
    if (!rotulo) return null;
    const nome = ctx.ufs?.[uf] || nomeUfSeo(uf) || uf;
    const locativo = locativoEstadoSeo(nome, uf);
    return {
      id: "pagina:" + href,
      categoria: "pagina",
      titulo: `${rotulo.titulo} ${locativo}`,
      detalhe: rotulo.detalhe,
      href,
    };
  }
  const mReg = RE_TEMA_REGIAO.exec(href);
  if (mReg) {
    const slug = mReg[1]!.toLowerCase();
    const tema = mReg[2]!.toLowerCase() as SlugTemaIntencao;
    const rotulo = ROTULO_TEMA_TERRITORIO[tema];
    if (!rotulo) return null;
    const nome = nomeRegiaoSeo(slug) || slug;
    const locativo = locativoRegiaoSeo(nome);
    return {
      id: "pagina:" + href,
      categoria: "pagina",
      titulo: `${rotulo.titulo} ${locativo}`,
      detalhe: rotulo.detalhe,
      href,
    };
  }
  return null;
}

/**
 * Item de página temática `#/municipio/<cod>/<tema>` (`em Curitiba`).
 * Exclusivos de município na busca NL priorizam `#/exclusivos?cidade=…`.
 */
export function itemTemaMunicipio(
  href: string,
  ctx: ContextoBuscaGlobal,
): ItemBuscaGlobal | null {
  if (!ehHrefMunicipioTematicoIntencao(href)) return null;
  const m = RE_TEMA_MUNICIPIO.exec(href);
  if (!m) return null;
  const codigo = m[1]!;
  const tema = m[2]!.toLowerCase() as SlugTemaMunicipioIntencao;
  const rotulo = ROTULO_TEMA_MUNICIPIO[tema];
  if (!rotulo) return null;
  const mun = ctx.municipios[codigo];
  const nome = mun?.nome || codigo;
  const uf = mun?.uf;
  return {
    id: "pagina:" + href,
    categoria: "pagina",
    titulo: `${rotulo.titulo} em ${nome}`,
    detalhe: uf ? `${rotulo.detalhe} · ${uf}` : rotulo.detalhe,
    href,
  };
}

/**
 * Só marca+modelo (Brasil ou sem local) — página `#/modelo/…` no topo.
 * Nunca aceita slugs de “Sem modelo informado”.
 */
export function filtrosSaoSoModelo(f: FiltrosParser): boolean {
  if (!f.marca || !f.modelo) return false;
  if (f.local && f.local.tipo !== "brasil") return false;
  if (temFiltroExtraAlemDeMarcaModeloLocal(f)) return false;
  const marca = f.marca.toLowerCase();
  const modelo = f.modelo.toLowerCase();
  if (
    marca.includes("sem-modelo") ||
    marca === "sem-informacao" ||
    modelo.includes("sem-modelo") ||
    modelo === "sem-informacao"
  ) {
    return false;
  }
  return true;
}

/**
 * Só marca, sem local nem outras dimensões — página `#/marca/…` no topo
 * (não engolir com “Pesquisar: ferrari”).
 */
export function filtrosSaoSoMarca(f: FiltrosParser): boolean {
  return (
    !!f.marca &&
    !f.modelo &&
    !f.local &&
    !temFiltroExtraAlemDeMarcaModeloLocal(f)
  );
}

/**
 * Item Ctrl+K para `#/modelo/<marca>/<modelo>` a partir dos filtros do parser.
 * Prefere o índice carregado (nome canônico); senão usa os slugs do catálogo.
 */
export function itemModeloDeFiltros(
  f: FiltrosParser,
  ctx: ContextoBuscaGlobal,
): ItemBuscaGlobal | null {
  if (!filtrosSaoSoModelo(f)) return null;
  const href = hashModelo(f.marca!, f.modelo!);
  const doIndice = ctx.marcas?.find(
    (m) =>
      m.tipo === "modelo" &&
      m.hash === href &&
      marcaOuModeloValidoParaBuscaGlobal(m),
  );
  if (doIndice) return itemDeBusca(doIndice);
  const titulo = f.modelo!.replace(/-/g, " ");
  const marcaRotulo = f.marca!.replace(/-/g, " ");
  return {
    id: "modelo:" + href,
    categoria: "modelo",
    titulo: titulo.charAt(0).toUpperCase() + titulo.slice(1),
    detalhe: "modelo · " + marcaRotulo,
    href,
  };
}

function rotuloPotencia(slug: string): string {
  const mapa: Record<string, string> = {
    "acima-500": "Acima de 500 cv",
    "301-500": "301 a 500 cv",
    "201-300": "201 a 300 cv",
    "151-200": "151 a 200 cv",
    "126-150": "126 a 150 cv",
    "101-125": "101 a 125 cv",
    "76-100": "76 a 100 cv",
    "51-75": "51 a 75 cv",
    "21-50": "21 a 50 cv",
    "ate-20": "Até 20 cv",
  };
  return mapa[slug] ?? slug;
}

function rotuloCor(slug: string): string {
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

function rotuloCombustivel(slug: string): string {
  const mapa: Record<string, string> = {
    eletrico: "Elétrico",
    hibrido: "Híbrido",
    "hibrido-plug-in": "Híbrido plug-in",
    diesel: "Diesel",
    gasolina: "Gasolina",
    alcool: "Etanol",
    "alcool-gasolina": "Flex",
    "gas-natural-veicular": "GNV",
    "eletrico-fonte-externa": "Elétrico (fonte externa)",
  };
  return mapa[slug] ?? slug;
}

function rotuloAno(v: FiltrosParser["anoFab"]): string {
  if (v === undefined) return "";
  if (typeof v === "number") return String(v);
  return v.de === v.ate ? String(v.de) : `${v.de}–${v.ate}`;
}

function rotuloLocal(
  f: FiltrosParser,
  ctx: ContextoBuscaGlobal,
): string | null {
  if (!f.local) return null;
  if (f.local.tipo === "brasil") return "Brasil";
  if (f.local.tipo === "uf") {
    const uf = f.local.valor.toUpperCase();
    return ctx.ufs[uf] ? `${ctx.ufs[uf]} (${uf})` : uf;
  }
  if (f.local.tipo === "regiao") {
    const nome =
      f.local.valor === "centro-oeste"
        ? "Centro-Oeste"
        : f.local.valor.charAt(0).toUpperCase() + f.local.valor.slice(1);
    return nome;
  }
  const m = ctx.municipios[f.local.valor];
  return m ? `${m.nome} (${m.uf})` : f.local.valor;
}

/**
 * Resumo legível dos filtros do parser para o item
 * "Pesquisar: …".
 */
export function resumoFiltrosParser(
  f: FiltrosParser,
  ctx: ContextoBuscaGlobal,
): string {
  const partes: string[] = [];
  if (f.cor) partes.push(rotuloCor(f.cor));
  if (f.combustivel) partes.push(rotuloCombustivel(f.combustivel));
  if (f.potencia) partes.push(rotuloPotencia(f.potencia));
  if (f.especie) partes.push(f.especie);
  if (f.restricao) partes.push(f.restricao.replace(/-/g, " "));
  if (f.eixos)
    partes.push(f.eixos === "5-ou-mais" ? "5+ eixos" : `${f.eixos} eixo(s)`);
  if (f.tipo) {
    const t = ctx.tipos?.find((x) => x.coluna === f.tipo);
    partes.push(t?.rotulo ?? f.tipo);
  }
  if (f.marca && f.modelo) partes.push(f.marca + " " + f.modelo);
  else if (f.marca) partes.push(f.marca);
  else if (f.modelo) partes.push(f.modelo);
  if (f.anoFab !== undefined) partes.push("fab. " + rotuloAno(f.anoFab));
  if (f.anoMod !== undefined) partes.push("mod. " + rotuloAno(f.anoMod));
  const local = rotuloLocal(f, ctx);
  if (local) partes.push(local);
  return partes.join(" · ") || "filtros reconhecidos";
}

/** Monta `#/pesquisa?…` a partir dos filtros do parser. */
export function hashPesquisaDeFiltros(f: FiltrosParser, q = ""): string {
  const p = new URLSearchParams();
  if (f.local) {
    if (f.local.tipo === "regiao") p.set("local", "regiao:" + f.local.valor);
    else if (f.local.tipo === "uf")
      p.set("local", "uf:" + f.local.valor.toLowerCase());
    else if (f.local.tipo === "municipio")
      p.set("local", "municipio:" + f.local.valor);
  }
  if (f.tipo) p.set("tipo", slugTipo(f.tipo));
  if (f.marca) p.set("marca", f.marca);
  if (f.marca && f.modelo) p.set("modelo", f.modelo);
  if (f.cor) p.set("cor", f.cor);
  if (f.combustivel) p.set("combustivel", f.combustivel);
  if (f.potencia) p.set("potencia", f.potencia);
  if (f.especie) p.set("especie", f.especie);
  if (f.eixos) p.set("eixos", f.eixos);
  if (f.restricao) p.set("restricao", f.restricao);
  if (f.anoFab !== undefined) {
    p.set(
      "ano_fab",
      typeof f.anoFab === "number"
        ? String(f.anoFab)
        : f.anoFab.de === f.anoFab.ate
          ? String(f.anoFab.de)
          : `${f.anoFab.de}-${f.anoFab.ate}`,
    );
  }
  if (f.anoMod !== undefined) {
    p.set(
      "ano_mod",
      typeof f.anoMod === "number"
        ? String(f.anoMod)
        : f.anoMod.de === f.anoMod.ate
          ? String(f.anoMod.de)
          : `${f.anoMod.de}-${f.anoMod.ate}`,
    );
  }
  const qq = q.trim().slice(0, 120);
  if (qq) p.set("q", qq);
  const qs = p.toString().replace(/\+/g, "%20");
  return HASH_PESQUISA + (qs ? "?" + qs : "");
}

/**
 * Se o texto reconhece filtros de dimensão (cor, combustível, ano…),
 * devolve o atalho "Pesquisar: …" para `#/pesquisa?…`.
 * Só localização (ex.: "Curitiba") não gera consulta — o município basta.
 */
export function consultaProntaDeTexto(
  texto: string,
  ctx: ContextoBuscaGlobal,
): ItemBuscaGlobal | null {
  const q = texto.trim();
  if (!q) return null;
  const catalogo =
    ctx.catalogo ?? catalogoParaBuscaGlobal(ctx.municipios, ctx.ufs);
  const filtros = parsearBuscaRapida(q, catalogo);
  if (!temFiltroDimensao(filtros)) return null;
  const resumo = resumoFiltrosParser(filtros, ctx);
  const href = hashPesquisaDeFiltros(filtros, q);
  return {
    id: "consulta:" + href,
    categoria: "consulta",
    titulo: "Pesquisar: " + resumo,
    detalhe: "Pesquisa avançada",
    href,
  };
}

/**
 * Rótulo de estados/regiões/Brasil na palette.
 * Estados usam `estado · UF` (não só a sigla) para não confundir com
 * municípios homônimos como São Paulo e Rio de Janeiro.
 */
function detalheLugar(item: ItemBusca): string {
  if (item.tipo === "estado") {
    const uf = (item.chave2 ?? "").toUpperCase();
    if (uf) return `estado · ${uf}`;
    // Fallback: detalhe do índice já vem como "estado · UF".
    return item.detalhe;
  }
  if (item.tipo === "regiao") return "região";
  if (item.tipo === "brasil") return "país";
  return item.detalhe;
}

function itemDeBusca(item: ItemBusca): ItemBuscaGlobal {
  if (item.tipo === "cidade") {
    return {
      id: "mun:" + (item.codigo ?? item.hash),
      categoria: "municipio",
      titulo: item.nome,
      detalhe: item.detalhe,
      href: item.hash,
    };
  }
  if (
    item.tipo === "estado" ||
    item.tipo === "regiao" ||
    item.tipo === "brasil"
  ) {
    return {
      id: "lugar:" + item.hash,
      categoria: "lugar",
      titulo: item.nome,
      detalhe: detalheLugar(item),
      href: item.hash,
    };
  }
  if (item.tipo === "modelo") {
    return {
      id: "modelo:" + item.hash,
      categoria: "modelo",
      titulo: item.nome,
      detalhe: item.detalhe,
      href: item.hash,
    };
  }
  return {
    id: "marca:" + item.hash,
    categoria: "marca",
    titulo: item.nome,
    detalhe: item.detalhe,
    href: item.hash,
  };
}

/** Apelidos normalizados que apontam para este município. */
function aliasesDeMunicipio(chaveNome: string): string[] | undefined {
  const aliases: string[] = [];
  for (const [apelido, alvo] of Object.entries(APELIDOS_CIDADE_BUSCA_GLOBAL)) {
    if (alvo === chaveNome) aliases.push(apelido);
  }
  return aliases.length ? aliases : undefined;
}

/**
 * Enriquece o índice municipal com `chave2` ("nome uf") e apelidos
 * (bh, floripa, poa…), para "Campinas SP" / "curitiba pr" / "BH".
 */
export function enriquecerIndiceMunicipios(
  indice: readonly ItemBusca[],
): ItemBusca[] {
  return indice.map((item) => {
    if (item.tipo !== "cidade" || !item.uf) return item;
    const chave2 = normalizar(`${item.nome} ${item.uf}`);
    const aliases = aliasesDeMunicipio(item.chave);
    return {
      ...item,
      chave2,
      ...(aliases ? { aliases } : {}),
    };
  });
}

/** Sigla de UF ou nome completo de estado/região/Brasil — sobe ao topo. */
export function ehCorrespondenciaInstantaneaLugar(
  item: ItemBusca,
  qNorm: string,
): boolean {
  if (!qNorm) return false;
  if (item.tipo === "estado") {
    return item.chave2 === qNorm || item.chave === qNorm;
  }
  if (item.tipo === "regiao" || item.tipo === "brasil") {
    return item.chave === qNorm;
  }
  return false;
}

/**
 * Marca/modelo exibível: nunca "Sem modelo informado" / "Sem informação"
 * (nem por nome nem por slug/hash), para não dominar resultados reais.
 * Delega ao helper compartilhado da Home (`marcaOuModeloValidoParaBusca`).
 */
export function marcaOuModeloValidoParaBuscaGlobal(item: ItemBusca): boolean {
  return marcaOuModeloValidoParaBusca(item);
}

function buscarPaginas(
  consulta: string,
): { item: ItemBuscaGlobal; nota: number }[] {
  const q = normalizar(consulta);
  if (!q) return [];
  const achados: { item: ItemBuscaGlobal; nota: number }[] = [];
  for (const p of PAGINAS_BUSCA_GLOBAL) {
    const chaves = [normalizar(p.titulo), ...p.aliases.map(normalizar)];
    const nota = melhorNotaRelevancia(chaves, q);
    if (nota === 9) continue;
    achados.push({
      item: {
        id: "pagina:" + p.href,
        categoria: "pagina",
        titulo: p.titulo,
        detalhe: p.detalhe,
        href: p.href,
      },
      nota,
    });
  }
  achados.sort(
    (a, b) =>
      a.nota - b.nota || a.item.titulo.localeCompare(b.item.titulo, "pt-BR"),
  );
  return achados.slice(0, LIMITE_PAGINAS);
}

/** Href nacional do grupo (carros vs motos) a partir de um hash de exclusivos. */
export function baseExclusivosDoGrupo(href: string): string {
  return href.includes("cat=motos-exclusivas")
    ? HASH_MOTOS_EXCLUSIVAS
    : HASH_EXCLUSIVOS;
}

/** True se o hash de exclusivos carrega cidade, UF ou região. */
export function exclusivosComRecorteLocal(href: string): boolean {
  if (!href.startsWith(HASH_EXCLUSIVOS)) return false;
  return (
    href.includes("cidade=") || href.includes("uf=") || href.includes("regiao=")
  );
}

/**
 * Atalho Ctrl+K para `#/exclusivos` alinhado ao parser de `#/pesquisa`:
 * preserva cidade/UF/região e separa carros ≠ motos.
 */
export function itemExclusivosDaConsulta(
  consulta: string,
  ctx: ContextoBuscaGlobal,
  intencao?: IntencaoBuscaGlobal,
): ItemBuscaGlobal | null {
  const q = consulta.trim();
  if (!q) return null;
  const catalogo =
    ctx.catalogo ?? catalogoParaBuscaGlobal(ctx.municipios, ctx.ufs);
  const filtros = parsearBuscaRapida(q, catalogo);
  const href = hrefExclusivosDoParser(filtros);
  if (!href) return null;

  const grupo =
    filtros.exclusivos === "motos" ? "Motos exclusivas" : "Carros exclusivos";
  const local = rotuloLocal(filtros, ctx);
  const tipoLocal = filtros.local?.tipo;
  const detalhe =
    intencao?.subtituloExclusivos ??
    (local && tipoLocal && tipoLocal !== "brasil" ? local : "página");

  let titulo = grupo;
  if (local && tipoLocal && tipoLocal !== "brasil") {
    titulo =
      tipoLocal === "regiao" ? `${grupo} no ${local}` : `${grupo} em ${local}`;
  }

  return {
    id: "pagina:" + href,
    categoria: "pagina",
    titulo,
    detalhe,
    href,
  };
}

/**
 * True se o item de lugar (estado/região/Brasil) corresponde ao local da
 * intenção de forma exata (sigla, slug ou nome) — não por substring.
 */
function lugarCasaLocalIntencao(
  it: ItemBuscaGlobal,
  localNorm: string,
): boolean {
  if (!localNorm || it.categoria !== "lugar") return false;
  if (normalizar(it.titulo) === localNorm) return true;
  const mEst = /^#\/estado\/([a-z]{2})$/i.exec(it.href);
  if (mEst && mEst[1]!.toLowerCase() === localNorm) return true;
  const mReg = /^#\/regiao\/([a-z-]+)$/i.exec(it.href);
  if (mReg && normalizar(mReg[1]!) === localNorm) return true;
  if (it.href === HASH_BRASIL && localNorm === "brasil") return true;
  return false;
}

/**
 * Resolve intenção NL → itens reais (páginas, municípios, UFs, marcas).
 * Só usa rotas que existem no app / índices do contexto.
 * Com exclusivos + local, o 1º item preserva cidade/UF/região na URL real.
 */
export function itensPrioritariosDaIntencao(
  intencao: IntencaoBuscaGlobal,
  ctx: ContextoBuscaGlobal,
  consultaOriginal = "",
): ItemBuscaGlobal[] {
  const out: ItemBuscaGlobal[] = [];
  const vistos = new Set<string>();
  /** Bases nacionais a omitir quando já há exclusivos com recorte local. */
  const basesExclusivosSuprimidas = new Set<string>();
  const add = (it: ItemBuscaGlobal | null | undefined) => {
    if (!it || vistos.has(it.href)) return;
    if (basesExclusivosSuprimidas.has(it.href)) return;
    vistos.add(it.href);
    out.push(it);
  };

  const paginaPorHref = new Map(
    PAGINAS_BUSCA_GLOBAL.map((p) => [p.href, p] as const),
  );
  const addPagina = (href: string) => {
    // Idade média: mesmo href canônico muda o título (nova / neutra / antiga).
    const rotuloIdadeMedia = rotuloRankingIdadeMediaEstadosIntencao(
      href,
      intencao.normalizada,
    );
    if (rotuloIdadeMedia) {
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo: rotuloIdadeMedia.titulo,
        detalhe: rotuloIdadeMedia.detalhe,
        href,
      });
      return;
    }
    const rotuloIdadeMediaCidades = rotuloEstadoIdadeMediaIntencao(
      href,
      intencao.normalizada,
      ctx,
    );
    if (rotuloIdadeMediaCidades) {
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo: rotuloIdadeMediaCidades.titulo,
        detalhe: rotuloIdadeMediaCidades.detalhe,
        href,
      });
      return;
    }
    const rotuloEletricosPctCidades = rotuloEstadoEletricosPctIntencao(
      href,
      intencao.normalizada,
      ctx,
    );
    if (rotuloEletricosPctCidades) {
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo: rotuloEletricosPctCidades.titulo,
        detalhe: rotuloEletricosPctCidades.detalhe,
        href,
      });
      return;
    }
    const p = paginaPorHref.get(href);
    if (p) {
      add({
        id: "pagina:" + p.href,
        categoria: "pagina",
        titulo: p.titulo,
        detalhe: p.detalhe,
        href: p.href,
      });
      return;
    }
    if (href === HASH_BRASIL) {
      add({
        id: "pagina:" + HASH_BRASIL,
        categoria: "pagina",
        titulo: "Brasil",
        detalhe: "página",
        href: HASH_BRASIL,
      });
      return;
    }
    const temaTerritorio = itemTemaEstadoRegiao(href, ctx);
    if (temaTerritorio) {
      add(temaTerritorio);
      return;
    }
    const temaMun = itemTemaMunicipio(href, ctx);
    if (temaMun) {
      add(temaMun);
      return;
    }
    const rankingMmUf = itemRankingMmUf(href, ctx);
    if (rankingMmUf) {
      add(rankingMmUf);
      return;
    }
    // Rankings / comparar com query real (`?indicador=`, `?tipo=`, `?itens=`).
    const base = href.split("?")[0] ?? href;
    const rotuloAsc = rotuloRankingTerritorialAscIntencao(href);
    if (rotuloAsc) {
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo: rotuloAsc.titulo,
        detalhe: rotuloAsc.detalhe,
        href,
      });
      return;
    }
    const rotuloQuery = rotuloRankingTerritorialQueryIntencao(
      href,
      intencao.normalizada,
    );
    if (rotuloQuery) {
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo: rotuloQuery.titulo,
        detalhe: rotuloQuery.detalhe,
        href,
      });
      return;
    }
    if (
      base === HASH_RANKING_MUNICIPIOS_INTENCAO ||
      base === HASH_RANKING_ESTADOS_INTENCAO
    ) {
      const basePage = paginaPorHref.get(base);
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo:
          basePage?.titulo ??
          (base === HASH_RANKING_ESTADOS_INTENCAO
            ? "Ranking de estados"
            : "Ranking de municípios"),
        detalhe: basePage?.detalhe ?? "página",
        href,
      });
      return;
    }
    if (base === HASH_COMPARAR_INTENCAO && href.includes("cidades=")) {
      const itens = new URLSearchParams(href.split("?")[1] ?? "").get(
        "cidades",
      );
      const lista = (itens ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const basePage = paginaPorHref.get(base);
      const rotulos = lista.map((cod) => ctx.municipios[cod]?.nome ?? cod);
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo:
          rotulos.length >= 2
            ? `Comparar ${rotulos.join(" e ")}`
            : (basePage?.titulo ?? "Comparar"),
        detalhe: basePage?.detalhe ?? "cidades lado a lado",
        href,
      });
      return;
    }
    if (
      base === HASH_COMPARAR_ESTADOS_INTENCAO ||
      base === HASH_COMPARAR_REGIOES_INTENCAO ||
      base === HASH_COMPARAR_MARCAS_INTENCAO ||
      base === HASH_COMPARAR_MODELOS_INTENCAO
    ) {
      const itens = new URLSearchParams(href.split("?")[1] ?? "").get("itens");
      const lista = (itens ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const basePage = paginaPorHref.get(base);
      const rotulos =
        base === HASH_COMPARAR_MODELOS_INTENCAO
          ? lista.map((c) => c.split("/")[1] || c)
          : lista;
      const tituloPadrao =
        base === HASH_COMPARAR_ESTADOS_INTENCAO
          ? "Comparar estados"
          : base === HASH_COMPARAR_REGIOES_INTENCAO
            ? "Comparar regiões"
            : base === HASH_COMPARAR_MARCAS_INTENCAO
              ? "Comparar marcas"
              : "Duelo de modelos";
      const detalhePadrao =
        base === HASH_COMPARAR_ESTADOS_INTENCAO
          ? "estados lado a lado"
          : base === HASH_COMPARAR_REGIOES_INTENCAO
            ? "regiões lado a lado"
            : base === HASH_COMPARAR_MARCAS_INTENCAO
              ? "marcas lado a lado"
              : "modelos lado a lado";
      add({
        id: "pagina:" + href,
        categoria: "pagina",
        titulo:
          rotulos.length >= 2
            ? `Comparar ${rotulos.join(" e ")}`
            : (basePage?.titulo ?? tituloPadrao),
        detalhe: basePage?.detalhe ?? detalhePadrao,
        href,
      });
    }
  };

  const indiceMun = enriquecerIndiceMunicipios(criarIndice(ctx.municipios));
  const indiceLugares = criarIndiceLugares(ctx.ufs);

  const addMarcasCandidatas = () => {
    if (!ctx.marcas?.length || !intencao.marcasCandidatas.length) return;
    const soMarcas = ctx.marcas.filter(marcaOuModeloValidoParaBuscaGlobal);
    for (const termo of intencao.marcasCandidatas) {
      const achados = limitarPorTipo(
        buscar(soMarcas as ItemBusca[], termo, 3),
        2,
        2,
      );
      for (const m of achados) {
        const nota = melhorNotaRelevancia(
          [m.chave, m.chave2, ...(m.aliases ?? [])].filter(
            (x): x is string => !!x,
          ),
          normalizar(termo),
        );
        // Só prioriza acerto forte (exato / prefixo / início de palavra).
        if (nota <= 2) add(itemDeBusca(m));
      }
    }
  };

  const resolverLocal = (termo: string) => {
    const qn = normalizar(termo);
    if (!qn) return;
    // Sigla de UF (2 letras): só estado — evita “SP” → Campinas via chave2.
    const lugares = limitarPorTipo(buscar(indiceLugares, qn, 4), 2, 2).filter(
      (i) => i.tipo === "estado" || i.tipo === "regiao" || i.tipo === "brasil",
    );
    const ufExata = lugares.find(
      (l) => l.tipo === "estado" && ehCorrespondenciaInstantaneaLugar(l, qn),
    );
    if (ufExata) {
      add(itemDeBusca(ufExata));
      return;
    }
    for (const l of lugares) {
      if (ehCorrespondenciaInstantaneaLugar(l, qn) || l.chave === qn) {
        add(itemDeBusca(l));
      }
    }
    const viaApelido = APELIDOS_CIDADE_BUSCA_GLOBAL[qn];
    const buscaMun = viaApelido ?? qn;
    const muns = limitarPorTipo(buscar(indiceMun, buscaMun, 4), 2, 2);
    for (const m of muns) {
      const chaves = [m.chave, ...(m.aliases ?? [])].filter(
        (x): x is string => !!x,
      );
      // chave2 ("nome uf") só conta em acerto exato (ex.: "campinas sp").
      if (m.chave2 && m.chave2 === normalizar(buscaMun)) chaves.push(m.chave2);
      if (melhorNotaRelevancia(chaves, normalizar(buscaMun)) <= 1) {
        add(itemDeBusca(m));
      }
    }
  };

  const paginasNaoBrasil = intencao.paginasPrioritarias.filter(
    (h) => h !== HASH_BRASIL,
  );
  const querPaginaBrasil = intencao.paginasPrioritarias.includes(HASH_BRASIL);
  const querExclusivos = paginasNaoBrasil.some(
    (h) => h === HASH_EXCLUSIVOS || h.startsWith(HASH_EXCLUSIVOS + "?"),
  );

  // Exclusivos com cidade/UF/região antes da página nacional genérica
  // (alinhado a `#/pesquisa` via hrefExclusivosDoParser).
  const exclusivosDaConsulta = querExclusivos
    ? itemExclusivosDaConsulta(consultaOriginal, ctx, intencao)
    : null;
  if (exclusivosDaConsulta) {
    add(exclusivosDaConsulta);
    if (exclusivosComRecorteLocal(exclusivosDaConsulta.href)) {
      basesExclusivosSuprimidas.add(
        baseExclusivosDoGrupo(exclusivosDaConsulta.href),
      );
    }
  }

  // Páginas estruturais (comparar / ranking / exclusivos) primeiro.
  for (const href of paginasNaoBrasil) {
    if (basesExclusivosSuprimidas.has(href)) continue;
    addPagina(href);
  }

  // Marca antes de Brasil/local quando a pergunta cita as duas
  // (“quantas ferraris no brasil”).
  addMarcasCandidatas();

  if (intencao.localCandidato) resolverLocal(intencao.localCandidato);

  if (intencao.querBrasil || querPaginaBrasil) {
    const br = indiceLugares.find((i) => i.tipo === "brasil");
    if (br) add(itemDeBusca(br));
    addPagina(HASH_BRASIL);
  }

  return out;
}

/**
 * Busca instantânea agrupada: intenção NL (pt-BR), consulta pronta, UF/região
 * exata, atalhos de página, municípios (com "Cidade UF" e apelidos), demais
 * lugares, marcas e ações. Consulta vazia → [].
 */
export function buscarGlobal(
  consulta: string,
  ctx: ContextoBuscaGlobal,
): ItemBuscaGlobal[] {
  const q = consulta.trim();
  if (!q) return [];

  const intencao = interpretarIntencaoBuscaGlobal(q, {
    ufs: ctx.ufs,
    municipios: ctx.municipios,
    apelidos: APELIDOS_CIDADE_BUSCA_GLOBAL,
    marcas: ctx.marcas,
  });
  const compararComItens = intencao.paginasPrioritarias.some(
    (h) =>
      ehHrefCompararIntencao(h) &&
      (h.includes("itens=") || h.includes("cidades=")),
  );
  // Fuzzy usa residual limpo quando a intenção removeu ruído; senão a consulta.
  // Comparar com pares (`?itens=` / `?cidades=`) não reintroduz a frase.
  const qBusca =
    intencao.consultaBusca.trim() ||
    (intencao.perguntaNatural || compararComItens ? "" : q);
  const qNorm = normalizar(qBusca || q);

  const out: ItemBuscaGlobal[] = [];
  const prioritarios = itensPrioritariosDaIntencao(intencao, ctx, q);
  const catalogo =
    ctx.catalogo ?? catalogoParaBuscaGlobal(ctx.municipios, ctx.ufs);
  const filtros = parsearBuscaRapida(q, catalogo);
  const consultaPronta = consultaProntaDeTexto(q, ctx);
  // Perguntas naturais (“quantos carros em X”) geram tipo=automóvel no parser;
  // a intenção (lugar/marca/página) deve aparecer antes da consulta pronta.
  // Consultas com dimensão real (“vermelha Curitiba”) mantêm a consulta no topo.
  // Exceção: marca/modelo + cidade/UF/região → “Pesquisar: …” em 1º (Enter).
  // Modelo sozinho / no Brasil → `#/modelo/…` em 1º.
  // Marca sozinha (“ferrari”) → `#/marca/ferrari` em 1º, não a consulta.
  const paginaEstrutural = intencao.paginasPrioritarias.some(
    (h) =>
      ehHrefCompararIntencao(h) ||
      ehHrefRankingIntencao(h) ||
      ehHrefTematicoIntencao(h) ||
      ehHrefEstadoIdadeMediaIntencao(h) ||
      ehHrefEstadoEletricosPctIntencao(h) ||
      h === HASH_EXCLUSIVOS ||
      h.startsWith(HASH_EXCLUSIVOS + "?"),
  );
  const rankingEstrutural = intencao.paginasPrioritarias.some(
    (h) =>
      ehHrefRankingIntencao(h) ||
      ehHrefEstadoIdadeMediaIntencao(h) ||
      ehHrefEstadoEletricosPctIntencao(h),
  );
  const marcaComLocal = filtrosSaoMarcaComLocalidade(filtros);
  const dimensaoComLocal = filtrosSaoDimensaoComLocalidade(filtros);
  const soModelo = filtrosSaoSoModelo(filtros);
  const itemModelo =
    soModelo && !compararComItens ? itemModeloDeFiltros(filtros, ctx) : null;
  const soMarca = !compararComItens && filtrosSaoSoMarca(filtros);
  const consultaProntaOk = consultaPronta && !compararComItens;
  // Ranking (ex.: cidades de SP com mais elétricos / frota mais nova) vence
  // pesquisa avançada de dimensão+local; “elétricos em SP” (só temático)
  // mantém a pesquisa no topo.
  if (
    consultaProntaOk &&
    (marcaComLocal || dimensaoComLocal) &&
    !rankingEstrutural
  ) {
    out.push(consultaPronta!);
    out.push(...prioritarios);
  } else if (itemModelo) {
    out.push(itemModelo);
    out.push(...prioritarios);
    if (consultaProntaOk) out.push(consultaPronta!);
  } else if (
    prioritarios.length &&
    (intencao.perguntaNatural || paginaEstrutural || soMarca)
  ) {
    out.push(...prioritarios);
    if (consultaProntaOk) out.push(consultaPronta!);
  } else {
    if (consultaProntaOk) out.push(consultaPronta!);
    out.push(...prioritarios);
  }

  // Tema de frota já resolvido (Brasil / estado-região / município): não
  // complementar com fuzzy textual da frase residual (“sp”, “cores”…).
  // Isso evita municípios irrelevantes (Aspásia, Boa Esperança…) e mantém
  // o atalho temático + lugar principal + pesquisa avançada quando couber.
  const temaFrotaResolvido =
    prioritarios.length > 0 &&
    intencao.paginasPrioritarias.some(ehHrefTematicoIntencao);
  if (temaFrotaResolvido) {
    const localNorm = intencao.localCandidato
      ? normalizar(intencao.localCandidato)
      : "";
    const vistosTema = new Set<string>();
    const dedupTema: ItemBuscaGlobal[] = [];
    for (const it of out) {
      if (vistosTema.has(it.href)) continue;
      // Lugar: só o principal da intenção (exato). Prefixo tipo Curitibanos
      // / substring tipo Aspásia ficam de fora.
      if (it.categoria === "municipio") {
        if (!localNorm || normalizar(it.titulo) !== localNorm) continue;
      } else if (it.categoria === "lugar") {
        if (!localNorm) continue;
        if (!lugarCasaLocalIntencao(it, localNorm)) continue;
      } else if (it.categoria === "marca" || it.categoria === "modelo") {
        // Tema de frota não pede marca/modelo soltos no residual.
        continue;
      }
      vistosTema.add(it.href);
      dedupTema.push(it);
    }
    return dedupTema;
  }

  if (!qBusca) {
    // Só intenção estrutural (ex.: “comparar cidades” sem residual) — dedupe.
    const vistosSo = new Set<string>();
    const dedupSo: ItemBuscaGlobal[] = [];
    for (const it of out) {
      if (vistosSo.has(it.href)) continue;
      vistosSo.add(it.href);
      dedupSo.push(it);
    }
    // Ainda tenta fuzzy com a consulta original para não esconder acertos.
    if (dedupSo.length && !intencao.perguntaNatural) return dedupSo;
  }

  const textoFuzzy = qBusca || q;
  const indiceLugares = criarIndiceLugares(ctx.ufs);
  const lugaresBrutos = limitarPorTipo(
    buscar(indiceLugares, textoFuzzy, LIMITE_LUGARES * 2),
    LIMITE_LUGARES,
    LIMITE_LUGARES,
  ).filter(
    (i) => i.tipo === "estado" || i.tipo === "regiao" || i.tipo === "brasil",
  );
  const lugaresInstantaneos = lugaresBrutos
    .filter((i) => ehCorrespondenciaInstantaneaLugar(i, qNorm))
    .map(itemDeBusca);
  const lugaresOutros = lugaresBrutos
    .filter((i) => !ehCorrespondenciaInstantaneaLugar(i, qNorm))
    .map(itemDeBusca);
  out.push(...lugaresInstantaneos);

  const paginas = buscarPaginas(textoFuzzy);
  // Também tenta páginas com a consulta original (atalhos exatos “ranking”).
  const paginasOrig = textoFuzzy === q ? [] : buscarPaginas(q);
  const paginasMerged = [...paginas, ...paginasOrig];
  const paginasExatas = paginasMerged
    .filter((p) => p.nota === 0)
    .map((p) => p.item);
  const paginasOutras = paginasMerged
    .filter((p) => p.nota !== 0)
    .map((p) => p.item);
  out.push(...paginasExatas);

  const indiceMun = enriquecerIndiceMunicipios(criarIndice(ctx.municipios));
  const municipios = limitarPorTipo(
    buscar(indiceMun, textoFuzzy, LIMITE_MUNICIPIOS * 3),
    LIMITE_MUNICIPIOS,
    LIMITE_MUNICIPIOS,
  ).map(itemDeBusca);
  out.push(...municipios);

  // Local da intenção: reforça fuzzy com o candidato (ex.: “sao paulo”).
  if (
    intencao.localCandidato &&
    normalizar(intencao.localCandidato) !== normalizar(textoFuzzy)
  ) {
    out.push(
      ...limitarPorTipo(
        buscar(indiceMun, intencao.localCandidato, LIMITE_MUNICIPIOS),
        LIMITE_MUNICIPIOS,
        LIMITE_MUNICIPIOS,
      ).map(itemDeBusca),
    );
  }

  out.push(...lugaresOutros);

  if (ctx.marcas?.length) {
    const soMarcas = ctx.marcas.filter(marcaOuModeloValidoParaBuscaGlobal);
    const marcas = limitarPorTipo(
      buscar(soMarcas as ItemBusca[], textoFuzzy, LIMITE_MARCAS * 2),
      LIMITE_MARCAS,
      LIMITE_MARCAS,
    ).map(itemDeBusca);
    out.push(...marcas);
    for (const termo of intencao.marcasCandidatas) {
      if (normalizar(termo) === normalizar(textoFuzzy)) continue;
      out.push(
        ...limitarPorTipo(
          buscar(soMarcas as ItemBusca[], termo, LIMITE_MARCAS),
          LIMITE_MARCAS,
          LIMITE_MARCAS,
        ).map(itemDeBusca),
      );
    }
  }

  out.push(...paginasOutras);
  out.push(...filtrarAcoesRapidas(textoFuzzy));
  if (textoFuzzy !== q) out.push(...filtrarAcoesRapidas(q));

  // Deduplica por href preservando a primeira ocorrência (consulta/UF no topo).
  // Ação de tema usa href sentinela e nunca colide com rotas reais.
  // Com exclusivos locais no topo, omite a página nacional genérica do mesmo grupo.
  const basesExclusivosSuprimidas = new Set<string>();
  for (const it of out) {
    if (exclusivosComRecorteLocal(it.href)) {
      basesExclusivosSuprimidas.add(baseExclusivosDoGrupo(it.href));
    }
  }
  const vistos = new Set<string>();
  const dedup: ItemBuscaGlobal[] = [];
  for (const it of out) {
    if (vistos.has(it.href)) continue;
    if (basesExclusivosSuprimidas.has(it.href)) continue;
    vistos.add(it.href);
    dedup.push(it);
  }
  return dedup;
}

/** Converte favorito persistido em item da Busca Global. */
export function itemBuscaDeFavorito(
  fav: Favorito,
  municipios?: Municipios,
): ItemBuscaGlobal {
  let titulo = fav.titulo;
  if (fav.tipo === "municipio" && municipios) {
    const codigo = /^municipio:(\d{7})$/.exec(fav.id)?.[1] ?? fav.id;
    const m = municipios[codigo];
    if (m) titulo = `${m.nome} (${m.uf})`;
  }
  return {
    id: fav.id,
    categoria: "favorito",
    titulo,
    detalhe: fav.subtitulo?.trim() || "Favorito",
    href: fav.href,
  };
}

/** Favoritos para o painel vazio da Busca Global (mais recentes primeiro). */
export function favoritosParaBuscaGlobal(
  armazem: Armazem | null = armazemPadrao(),
  municipios?: Municipios,
): ItemBuscaGlobal[] {
  return listarFavoritos(armazem).map((f) =>
    itemBuscaDeFavorito(f, municipios),
  );
}

/** Conjunto de hrefs favoritados (para marcar ★ nos resultados). */
export function hrefsFavoritos(
  armazem: Armazem | null = armazemPadrao(),
): Set<string> {
  return new Set(listarFavoritos(armazem).map((f) => f.href));
}

/** Painel com campo vazio: favoritos + recentes + ações + sugestões. */
export function painelVazioGlobal(
  armazem: Armazem | null = armazemPadrao(),
  municipios?: Municipios,
): {
  favoritos: ItemBuscaGlobal[];
  recentes: ItemBuscaGlobal[];
  acoes: ItemBuscaGlobal[];
  sugestoes: ItemBuscaGlobal[];
} {
  return {
    favoritos: favoritosParaBuscaGlobal(armazem, municipios),
    recentes: lerRecentesGlobal(armazem),
    acoes: filtrarAcoesRapidas(""),
    sugestoes: [...SUGESTOES_BUSCA_GLOBAL],
  };
}

/** Teto do painel vazio enxuto (páginas + recentes/favoritos). */
export const MAX_ATALHOS_PAINEL_VAZIO = 6;

/**
 * Placeholder do campo Ctrl+K — deixa claro o que se pode digitar.
 */
export const PLACEHOLDER_BUSCA_GLOBAL =
  "Buscar cidades, estados, marcas, modelos ou páginas…";

/**
 * Páginas principais exibidas com o campo vazio (após favoritos/recentes).
 * Ordem = prioridade de preenchimento até {@link MAX_ATALHOS_PAINEL_VAZIO}.
 * `detalhe` é a descrição de 1 linha (wayfinding), não o badge "página".
 */
export const ATALHOS_PADRAO_PAINEL_VAZIO: readonly ItemBuscaGlobal[] = [
  {
    id: "atalho:pesquisa",
    categoria: "pagina",
    titulo: "Pesquisa avançada",
    detalhe: "filtrar por tipo, cor, combustível e ano",
    href: HASH_PESQUISA,
  },
  {
    id: "atalho:rankings",
    categoria: "pagina",
    titulo: "Rankings",
    detalhe: "maiores frotas, marcas e modelos",
    href: HASH_RANKING,
  },
  {
    id: "atalho:exclusivos",
    categoria: "pagina",
    titulo: "Carros e motos exclusivos",
    detalhe: "modelos raros no Brasil",
    href: HASH_EXCLUSIVOS,
  },
  {
    id: "atalho:comparar",
    categoria: "pagina",
    titulo: "Comparar",
    detalhe: "cidades, estados ou modelos lado a lado",
    href: "#/comparar",
  },
  {
    id: "atalho:brasil",
    categoria: "pagina",
    titulo: "Brasil",
    detalhe: "panorama nacional e por estado",
    href: HASH_BRASIL,
  },
  {
    id: "atalho:mapa",
    categoria: "pagina",
    titulo: "Mapa",
    detalhe: "visão interativa dos 5.570 municípios",
    href: HASH_MAPA,
  },
];

/**
 * Detalhe longo de atalho de página (painel vazio) → linha sob o título,
 * não badge lateral.
 */
export function ehDescricaoAtalhoBuscaGlobal(item: ItemBuscaGlobal): boolean {
  return (
    item.categoria === "pagina" &&
    !!item.detalhe.trim() &&
    item.detalhe.trim() !== "página"
  );
}

/**
 * Lista enxuta (4–6 itens) para o campo vazio: até 2 favoritos, recentes
 * do localStorage e páginas principais — sem parede de links.
 */
export function itensPainelVazioLimpo(
  armazem: Armazem | null = armazemPadrao(),
  municipios?: Municipios,
): ItemBuscaGlobal[] {
  const { favoritos, recentes } = painelVazioGlobal(armazem, municipios);
  const out: ItemBuscaGlobal[] = [];
  const vistos = new Set<string>();
  const add = (it: ItemBuscaGlobal) => {
    if (out.length >= MAX_ATALHOS_PAINEL_VAZIO) return;
    if (vistos.has(it.href)) return;
    vistos.add(it.href);
    out.push(it);
  };
  for (const f of favoritos.slice(0, 2)) add(f);
  for (const r of recentes) add(r);
  for (const a of ATALHOS_PADRAO_PAINEL_VAZIO) add(a);
  return out;
}

/** Rótulo de seção por categoria (pt-BR). */
export function rotuloCategoriaBuscaGlobal(cat: CategoriaBuscaGlobal): string {
  switch (cat) {
    case "favorito":
      return "★ Favoritos";
    case "consulta":
      return "Consultas prontas";
    case "municipio":
      return "Municípios";
    case "lugar":
      return "Estados e regiões";
    case "marca":
      return "Marcas";
    case "modelo":
      return "Modelos";
    case "pagina":
      return "Ir direto para";
    case "recente":
      return "Recentes";
    case "sugestao":
      return "Sugestões rápidas";
    case "acao":
      return "Ações rápidas";
  }
}

/** Garante href de município com slug quando só temos o código. */
export function hrefMunicipio(codigo: string, municipios: Municipios): string {
  const m = municipios[codigo];
  return hashMunicipio(codigo, m?.nome);
}
