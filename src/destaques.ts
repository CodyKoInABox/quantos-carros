/**
 * Destaques e recordes do Brasil: contas puras a partir dos dados já existentes
 * (frota, histórico, dimensões, marcas/modelos). Sem DOM e sem arquivos novos.
 */

import type { Dados } from "./dados";
import type { CategoriaDim, NacionalDim } from "./dim";
import type { IndiceMM } from "./mm";
import {
  montarRankingMunicipios,
  type ExtrasRanking,
  type LinhaRankingMunicipio,
} from "./ranking-municipios";
import { HASH_DESTAQUES } from "./rotas";

/** População mínima para recordes de densidade, crescimento e eletrificação. */
export const POP_MINIMA_DESTAQUES = 50_000;

export { HASH_DESTAQUES };

/** Mês base do mapa de crescimento (primeiro recorte da série histórica). */
export const MES_COMPARAR_CRESCIMENTO = "2013-12";

export interface RecordeMunicipio {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number;
  valor: number;
  /** Contagem absoluta opcional (ex.: motocicletas) para cartões de participação. */
  absoluto?: number;
}

export interface ItemMarcaDestaque {
  nome: string;
  slug: string;
  total: number;
}

export interface ItemModeloDestaque {
  nome: string;
  slug: string;
  marcaNome: string;
  marcaSlug: string;
  total: number;
}

export interface CategoriaPredominante {
  slug: string;
  rotulo: string;
  qtd: number;
  pct: number;
}

export interface DestaquesCalculados {
  maiorFrota: RecordeMunicipio | null;
  menorFrota: RecordeMunicipio | null;
  autosPorMil: RecordeMunicipio[];
  /** Líder geral (qualquer população) quando diferente do 1º com ≥ 50 mil hab. */
  autosPorMilGeral: RecordeMunicipio | null;
  motosPorMil: RecordeMunicipio[];
  /** Maior % de motocicletas na frota (≥ 50 mil hab.). */
  motosPct: RecordeMunicipio[];
  crescimento: RecordeMunicipio[];
  eletricos: RecordeMunicipio[];
  marcas: ItemMarcaDestaque[];
  modelos: ItemModeloDestaque[];
  corPredominante: CategoriaPredominante | null;
  combustivelPredominante: CategoriaPredominante | null;
}

export interface ExtrasDestaques {
  historico?: ExtrasRanking["historico"];
  combustivel?: ExtrasRanking["combustivel"];
  indice?: IndiceMM | null;
  nacionalDim?: NacionalDim | null;
  categoriasCor?: readonly CategoriaDim[];
  categoriasCombustivel?: readonly CategoriaDim[];
}

/** A página `#/destaques`? Aceita barra final e ignora query. */
export function ehRotaDestaques(hash: string): boolean {
  const caminho =
    hash.indexOf("?") >= 0 ? hash.slice(0, hash.indexOf("?")) : hash;
  return /^#\/destaques\/?$/i.test(caminho);
}

/** Link do mapa no modo crescimento desde o primeiro recorte. */
export function linkMapaCrescimento(pathname: string): string {
  return `${pathname}?comparar=${MES_COMPARAR_CRESCIMENTO}`;
}

/** Link do mapa na métrica "% da frota" para motocicletas. */
export function linkMapaMotosPct(pathname: string): string {
  return `${pathname}?tipo=motocicleta&metrica=pct`;
}

function deLinha(l: LinhaRankingMunicipio): RecordeMunicipio {
  return {
    codigo: l.codigo,
    nome: l.nome,
    uf: l.uf,
    populacao: l.populacao,
    total: l.total,
    valor: l.valor!,
  };
}

/** Top N do ranking de municípios (já filtrado e ordenado). */
export function topDoRanking(
  dados: Dados,
  indicador: Parameters<typeof montarRankingMunicipios>[1]["indicador"],
  pop: number,
  n: number,
  extras: ExtrasRanking = {},
  ordem: "desc" | "asc" = "desc",
): RecordeMunicipio[] {
  const r = montarRankingMunicipios(
    dados,
    { indicador, tipo: "TOTAL", regiao: null, uf: null, pop, porte: "", ordem },
    extras,
  );
  return r.linhas.slice(0, n).map(deLinha);
}

/**
 * Líder geral de automóveis por 1.000 hab. (sem piso de população), só se a
 * população for menor que o piso usado no pódio filtrado.
 */
export function liderGeralMenorQuePiso(
  dados: Dados,
  indicador: "automoveis-por-mil" | "motocicletas-por-mil",
  piso: number,
  filtrado: RecordeMunicipio | null,
): RecordeMunicipio | null {
  const geral = topDoRanking(dados, indicador, 0, 1)[0] ?? null;
  if (!geral || geral.populacao >= piso) return null;
  if (filtrado && geral.codigo === filtrado.codigo) return null;
  return geral;
}

/** Top N marcas do grupo "veiculo", por total; empate → nome (pt-BR). */
export function topMarcas(indice: IndiceMM, n = 3): ItemMarcaDestaque[] {
  return [...indice.marcas]
    .filter((m) => m.grupo === "veiculo")
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, n)
    .map((m) => ({ nome: m.nome, slug: m.slug, total: m.total }));
}

/** Top N modelos do grupo "veiculo", por total; empate → nome (pt-BR). */
export function topModelos(indice: IndiceMM, n = 3): ItemModeloDestaque[] {
  return [...indice.modelos]
    .filter((m) => m.grupo === "veiculo")
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, n)
    .map((m) => {
      const marca = indice.marcas[m.marca]!;
      return {
        nome: m.nome,
        slug: m.slug,
        marcaNome: marca.nome,
        marcaSlug: marca.slug,
        total: m.total,
      };
    });
}

const EXCLUIR_COR = new Set(["sem-informacao", "nao-identificado"]);
const EXCLUIR_COMB = new Set(["sem-informacao"]);

/**
 * Categoria com maior quantidade (ignorando exclusões). Empate → primeira na
 * ordem das categorias do meta. Null se não houver dados.
 */
export function categoriaPredominante(
  categorias: readonly CategoriaDim[],
  valores: readonly number[] | undefined,
  excluir: ReadonlySet<string> = new Set(),
): CategoriaPredominante | null {
  if (!valores || valores.length === 0 || categorias.length === 0) return null;
  let melhorI = -1;
  let melhorQ = -1;
  let total = 0;
  const n = Math.min(categorias.length, valores.length);
  for (let i = 0; i < n; i++) {
    const q = valores[i] ?? 0;
    total += q;
    const slug = categorias[i]!.slug;
    if (excluir.has(slug)) continue;
    if (q > melhorQ) {
      melhorQ = q;
      melhorI = i;
    }
  }
  if (melhorI < 0 || melhorQ <= 0 || total <= 0) return null;
  const cat = categorias[melhorI]!;
  return {
    slug: cat.slug,
    rotulo: cat.rotulo,
    qtd: melhorQ,
    pct: (melhorQ / total) * 100,
  };
}

/** Monta todos os destaques a partir dos dados já carregados. */
export function montarDestaques(
  dados: Dados,
  extras: ExtrasDestaques = {},
): DestaquesCalculados {
  const rankingExtras: ExtrasRanking = {
    historico: extras.historico,
    combustivel: extras.combustivel,
  };

  const maiorFrota = topDoRanking(dados, "total", 0, 1)[0] ?? null;
  const menorFrota = topDoRanking(dados, "total", 0, 1, {}, "asc")[0] ?? null;

  const autosPorMil = topDoRanking(
    dados,
    "automoveis-por-mil",
    POP_MINIMA_DESTAQUES,
    3,
  );
  const autosPorMilGeral = liderGeralMenorQuePiso(
    dados,
    "automoveis-por-mil",
    POP_MINIMA_DESTAQUES,
    autosPorMil[0] ?? null,
  );

  const motosPorMil = topDoRanking(
    dados,
    "motocicletas-por-mil",
    POP_MINIMA_DESTAQUES,
    3,
  );

  const iMotos = dados.frota.colunas.indexOf("MOTOCICLETA");
  const motosPct = topDoRanking(
    dados,
    "motos-pct",
    POP_MINIMA_DESTAQUES,
    3,
  ).map((r) => ({
    ...r,
    absoluto:
      iMotos >= 0 ? (dados.frota.municipios[r.codigo]?.[iMotos] ?? 0) : 0,
  }));

  const crescimento =
    extras.historico != null
      ? topDoRanking(
          dados,
          "crescimento",
          POP_MINIMA_DESTAQUES,
          3,
          rankingExtras,
        )
      : [];

  const eletricos =
    extras.combustivel != null
      ? topDoRanking(dados, "eletricos", POP_MINIMA_DESTAQUES, 3, rankingExtras)
      : [];

  const marcas = extras.indice ? topMarcas(extras.indice, 3) : [];
  const modelos = extras.indice ? topModelos(extras.indice, 3) : [];

  const br = extras.nacionalDim?.brasil;
  const corPredominante = categoriaPredominante(
    extras.categoriasCor ?? [],
    br?.cor,
    EXCLUIR_COR,
  );
  const combustivelPredominante = categoriaPredominante(
    extras.categoriasCombustivel ?? [],
    br?.combustivel,
    EXCLUIR_COMB,
  );

  return {
    maiorFrota,
    menorFrota,
    autosPorMil,
    autosPorMilGeral,
    motosPorMil,
    motosPct,
    crescimento,
    eletricos,
    marcas,
    modelos,
    corPredominante,
    combustivelPredominante,
  };
}
