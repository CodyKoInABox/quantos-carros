/**
 * Comparador de marcas e modelos: contas puras (sem DOM), usando os arquivos de "mm/".
 * Carregado só com o comparador.
 */

import { lideres } from "./comparar";
import {
  agrupar,
  cidadesDoRanking,
  montarGeografia,
  porRegiao,
  porUf,
  somarCidades,
  REGIOES,
} from "./mm-geo";
import type { Geografia } from "./mm-geo";
import { resumirAnos, somarHistogramas } from "./mm";
import type { ArquivoMarca, IndiceMM } from "./mm";
import type { Dados } from "./dados";

export {
  MAX_ITENS,
  adicionarItem,
  hashCompararMM,
  moverItem,
  removerItem,
} from "./comparar-mm-rotas";
import type { AbaMM } from "./comparar-mm-rotas";
export type { AbaMM };

/** Exemplos prontos das abas Marcas e Modelos (slugs do índice). */
export const EXEMPLOS_COMPARAR_MM: Record<AbaMM, string[][]> = {
  marcas: [
    ["volkswagen", "fiat", "chevrolet"],
    ["honda", "yamaha"],
    ["toyota", "hyundai", "jeep"],
    ["ferrari", "lamborghini", "porsche"],
  ],
  modelos: [
    ["volkswagen/gol", "fiat/uno", "chevrolet/onix"],
    ["honda/cg", "yamaha/factor"],
    ["toyota/corolla", "honda/civic"],
    ["porsche/911", "ferrari/458"],
  ],
};

/** Ordem das regiões de norte a sul (a agregação vem ordenada pela quantidade). */
export const ORDEM_REGIOES = [
  "Norte",
  "Nordeste",
  "Centro-Oeste",
  "Sudeste",
  "Sul",
];

export interface ItemMM {
  chave: string;
  /** "Volkswagen" ou "Volkswagen Gol". */
  nome: string;
  marcaSlug: string;
  marcaNome: string;
  /** Id do modelo (só na aba modelos). */
  modelo: number | null;
  marca: number;
  total: number;
  /** Posição no ranking nacional (1 = mais comum). */
  posicao: number;
  /** Quantos itens entram no ranking (marcas ou modelos, sem "sem informação"). */
  de: number;
}

/** Posição pelo total (1 = maior): conta quantos têm total maior. */
function posicaoEntre(lista: readonly { total: number }[], id: number): number {
  const t = lista[id]!.total;
  let n = 1;
  for (const x of lista) if (x.total > t) n++;
  return n;
}

/** Resolve as chaves da URL em itens do índice; chaves desconhecidas somem. */
export function resolverItens(
  indice: IndiceMM,
  aba: AbaMM,
  chaves: readonly string[],
): ItemMM[] {
  const out: ItemMM[] = [];
  const totalMarcas = indice.marcas.filter(
    (m) => m.grupo !== "sem_informacao",
  ).length;
  const totalModelos = indice.modelos.filter(
    (m) => m.grupo !== "sem_informacao",
  ).length;
  for (const chave of chaves) {
    if (aba === "marcas") {
      const m = indice.marcas.find((x) => x.slug === chave);
      if (!m || m.grupo === "sem_informacao") continue;
      out.push({
        chave,
        nome: m.nome,
        marcaSlug: m.slug,
        marcaNome: m.nome,
        modelo: null,
        marca: m.id,
        total: m.total,
        posicao: posicaoEntre(indice.marcas, m.id),
        de: totalMarcas,
      });
    } else {
      const [ms, mods] = chave.split("/");
      const marca = indice.marcas.find((x) => x.slug === ms);
      if (!marca) continue;
      const mo = indice.modelos.find(
        (x) => x.marca === marca.id && x.slug === mods,
      );
      if (!mo || mo.grupo === "sem_informacao") continue;
      out.push({
        chave,
        nome: marca.nome + " " + mo.nome,
        marcaSlug: marca.slug,
        marcaNome: marca.nome,
        modelo: mo.id,
        marca: marca.id,
        total: mo.total,
        posicao: posicaoEntre(indice.modelos, mo.id),
        de: totalModelos,
      });
    }
  }
  return out;
}

export interface DadosItem {
  item: ItemMM;
  /** Quantidade por posição de município. */
  porPosicao: Map<number, number>;
  importados: number;
  idadeMedia: number | null;
  /** Soma das quantidades por município. */
  somaCidades: number;
  municipios: number;
}

/** Junta os dados do arquivo da marca para um item (a marca inteira ou um modelo). */
export function dadosDoItem(
  item: ItemMM,
  arq: ArquivoMarca,
  anoRef: number,
): DadosItem {
  const modelos =
    item.modelo === null
      ? arq.modelos
      : arq.modelos.filter((m) => m.modelo === item.modelo);
  const porPosicao = somarCidades(modelos.map((m) => m.cidades));
  const anos = somarHistogramas(modelos.map((m) => m.anos));
  let soma = 0;
  let municipios = 0;
  for (const q of porPosicao.values()) {
    soma += q;
    if (q > 0) municipios++;
  }
  return {
    item,
    porPosicao,
    importados: modelos.reduce((a, m) => a + m.importados, 0),
    idadeMedia: resumirAnos(anos, anoRef).idadeMedia,
    somaCidades: soma,
    municipios,
  };
}

export interface ResumoMM {
  total: number;
  /** Fração da frota brasileira. */
  pctFrota: number | null;
  porMil: number | null;
  posicao: number;
  de: number;
  idadeMedia: number | null;
  /** Fração de importados. */
  pctImportados: number | null;
  municipios: number;
}

export function resumoMM(
  d: DadosItem,
  frotaBr: number,
  populacaoBr: number,
): ResumoMM {
  const total = d.item.total;
  return {
    total,
    pctFrota: frotaBr > 0 ? total / frotaBr : null,
    porMil: populacaoBr > 0 ? (total / populacaoBr) * 1000 : null,
    posicao: d.item.posicao,
    de: d.item.de,
    idadeMedia: d.idadeMedia,
    pctImportados: total > 0 ? d.importados / total : null,
    municipios: d.municipios,
  };
}

export interface LinhaRegiao {
  regiao: string;
  /** Por item: quantidade e fração da frota do próprio item. */
  valores: { qtd: number; pct: number | null }[];
}

/** Distribuição por região (ordem fixa, de norte a sul) de cada item. */
export function distribuicaoRegioes(
  geo: Geografia,
  itens: readonly DadosItem[],
): LinhaRegiao[] {
  const nomes = new Set(Object.values(REGIOES));
  const porItem = itens.map((d) => {
    const g = agrupar(geo, d.porPosicao, porRegiao(geo));
    const total = g.reduce((a, x) => a + x.qtd, 0);
    return new Map(g.map((x) => [x.chave, { qtd: x.qtd, total }]));
  });
  return ORDEM_REGIOES.filter((r) => nomes.has(r)).map((regiao) => ({
    regiao,
    valores: porItem.map((m) => {
      const v = m.get(regiao);
      return {
        qtd: v?.qtd ?? 0,
        pct: v && v.total > 0 ? v.qtd / v.total : null,
      };
    }),
  }));
}

export interface TopLugar {
  chave: string;
  nome: string;
  uf: string | null;
  qtd: number;
  /** Fração da frota do próprio item. */
  pct: number | null;
}

/** Os n estados com mais veículos do item. */
export function topEstados(
  geo: Geografia,
  d: DadosItem,
  nomesUf: Record<string, string>,
  n = 5,
): TopLugar[] {
  const total = d.somaCidades;
  return agrupar(geo, d.porPosicao, porUf(geo))
    .filter((g) => g.qtd > 0)
    .slice(0, n)
    .map((g) => ({
      chave: g.chave,
      nome: nomesUf[g.chave] ?? g.chave,
      uf: g.chave,
      qtd: g.qtd,
      pct: total > 0 ? g.qtd / total : null,
    }));
}

/** Os n municípios com mais veículos do item. */
export function topMunicipios(geo: Geografia, d: DadosItem, n = 5): TopLugar[] {
  const total = d.somaCidades;
  return cidadesDoRanking(geo, d.porPosicao)
    .filter((c) => c.qtd > 0)
    .sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, n)
    .map((c) => ({
      chave: c.codigo,
      nome: c.nome,
      uf: c.uf,
      qtd: c.qtd,
      pct: total > 0 ? c.qtd / total : null,
    }));
}

export function montarGeo(dados: Dados): Geografia {
  return montarGeografia(dados);
}

export { lideres };
