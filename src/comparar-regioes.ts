/**
 * Comparador de regiões: contas puras (sem DOM), usando frota agregada e
 * a série histórica nacional. Carregado só com o comparador.
 */

import "./comparar-territorios-moderno.css";
import "./comparar-fluxo-ux-moderno.css";
import "./duelo-sugestoes-moderno.css";
import type { Dados } from "./dados";
import { celulaLider, lideres } from "./comparar";
import type { LinhaTipo } from "./comparar";
import { agregarLugar, coluna, porMil, regiaoPorSlug } from "./regiao-estado";
import type { ValorSerie } from "./historico";
import { crescimentoSerie as crescimentoSerieRegiao } from "./regiao-estado";

export {
  CLASSE_CMP_FLUXO_UX,
  MAX_ITENS,
  MAX_REGIOES,
  adicionarItem,
  hashCompararRegioes,
  hashCompararRegioesAtualizarItens,
  inverterOrdem,
  lerRegioesComparar,
  moverItem,
  removerItem,
} from "./comparar-mm-rotas";
import { CLASSE_CMP_FLUXO_UX } from "./comparar-mm-rotas";

export { celulaLider, lideres };

/** Classes do escopo CSS moderno (Estados / Regiões / Capital + dsg + fluxo UX). */
export const CLASSES_COMPARAR_TERRITORIO_MODERNO = [
  "cmp-pagina-limpa",
  "cmp-territorio-moderno",
  "dsg-territorio",
  CLASSE_CMP_FLUXO_UX,
] as const;

/** Marca o container de `#/comparar/regioes` com o escopo do CSS moderno. */
export function marcarCompararTerritorioModerno(el: HTMLElement): void {
  el.classList?.add(...CLASSES_COMPARAR_TERRITORIO_MODERNO);
}

export interface ResumoRegiaoCmp {
  slug: string;
  nome: string;
  estados: number;
  municipios: number;
  populacao: number;
  total: number;
  porMil: number | null;
  automoveisPorMil: number | null;
  motosPorMil: number | null;
  /** Participação % na frota do Brasil. */
  participacaoBr: number | null;
  /** Crescimento % 2013 → mês mais recente; null se não houver série. */
  crescimento: number | null;
}

/** Resumo de uma região para a tabela do comparador. */
export function resumoRegiao(
  dados: Dados,
  slug: string,
  serieTotal?: readonly (number | null)[] | number[] | null,
  totalBrasil?: number | null,
): ResumoRegiaoCmp | null {
  const r = regiaoPorSlug(slug);
  if (!r) return null;
  const a = agregarLugar(dados, r.ufs);
  const br =
    totalBrasil === undefined || totalBrasil === null
      ? agregarLugar(dados, null).total
      : totalBrasil;
  return {
    slug: r.slug,
    nome: r.nome,
    estados: r.ufs.length,
    municipios: a.municipios,
    populacao: a.populacao,
    total: a.total,
    porMil: porMil(a.total, a.populacao),
    automoveisPorMil: porMil(coluna(dados.frota, a, "AUTOMOVEL"), a.populacao),
    motosPorMil: porMil(coluna(dados.frota, a, "MOTOCICLETA"), a.populacao),
    participacaoBr: br > 0 ? (a.total / br) * 100 : null,
    crescimento: crescimentoSerieRegiao(serieTotal ?? undefined),
  };
}

/** Resolve regiões pedidas; slugs desconhecidos somem. */
export function resolverRegioes(
  dados: Dados,
  slugs: readonly string[],
): ResumoRegiaoCmp[] {
  const br = agregarLugar(dados, null).total;
  const out: ResumoRegiaoCmp[] = [];
  for (const s of slugs) {
    const r = resumoRegiao(dados, s, null, br);
    if (r) out.push(r);
  }
  return out;
}

/** Distribuição por tipo de veículo de cada região, ordenada pela maior quantidade. */
export function distribuicaoTiposRegioes(
  dados: Dados,
  slugs: readonly string[],
): LinhaTipo[] {
  const agregados = slugs.map((s) => {
    const r = regiaoPorSlug(s)!;
    return agregarLugar(dados, r.ufs);
  });
  const linhas: LinhaTipo[] = [];
  for (const t of dados.meta.tipos) {
    if (t.coluna === "TOTAL" || !dados.frota.colunas.includes(t.coluna))
      continue;
    const valores = agregados.map((a) => {
      const qtd = coluna(dados.frota, a, t.coluna);
      return { qtd, pct: a.total > 0 ? (qtd / a.total) * 100 : null };
    });
    const maior = Math.max(0, ...valores.map((v) => v.qtd));
    if (maior > 0)
      linhas.push({
        coluna: t.coluna,
        rotulo: t.rotulo,
        valores,
        maior,
      });
  }
  return linhas.sort((a, b) => b.maior - a.maior);
}

/** Índice com base 100 no primeiro valor existente (mesmo critério dos outros comparadores). */
export function indiceBase100(serie: readonly ValorSerie[]): ValorSerie[] {
  const base = serie.find((v) => v !== null && v !== undefined);
  if (base === undefined || base === null || base === 0)
    return serie.map(() => null);
  return serie.map((v) =>
    v === null || v === undefined ? null : (v / base) * 100,
  );
}

/** Crescimento detalhado do primeiro ao último valor (cartões da evolução). */
export function crescimentoSerie(serie: readonly ValorSerie[]): {
  de: number;
  inicio: number;
  fim: number;
  pct: number | null;
} | null {
  const i = serie.findIndex((v) => v !== null && v !== undefined);
  const fim = serie[serie.length - 1];
  if (i < 0 || fim === null || fim === undefined) return null;
  const inicio = serie[i]!;
  return {
    de: i,
    inicio,
    fim,
    pct: inicio === 0 ? null : ((fim - inicio) / inicio) * 100,
  };
}
