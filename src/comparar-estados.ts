/**
 * Comparador de estados: contas puras (sem DOM), usando frota agregada e
 * a série histórica nacional. Carregado só com o comparador.
 */

import "./comparar-territorios-moderno.css";
import "./duelo-sugestoes-moderno.css";
import type { Dados } from "./dados";
import { celulaLider, lideres } from "./comparar";
import type { LinhaTipo } from "./comparar";
import { agregarLugar, coluna, porMil, regiaoDaUf } from "./regiao-estado";
import type { ValorSerie } from "./historico";
import { crescimentoSerie as crescimentoSerieRegiao } from "./regiao-estado";

export {
  MAX_ITENS,
  adicionarItem,
  hashCompararEstados,
  hashCompararEstadosAtualizarItens,
  inverterOrdem,
  lerEstadosComparar,
  moverItem,
  removerItem,
} from "./comparar-mm-rotas";

export { celulaLider, lideres };

/** Classes do escopo CSS moderno (Estados / Regiões / Capital + dsg). */
export const CLASSES_COMPARAR_TERRITORIO_MODERNO = [
  "cmp-pagina-limpa",
  "cmp-territorio-moderno",
  "dsg-territorio",
] as const;

/** Marca o container de `#/comparar/estados` com o escopo do CSS moderno. */
export function marcarCompararTerritorioModerno(el: HTMLElement): void {
  el.classList?.add(...CLASSES_COMPARAR_TERRITORIO_MODERNO);
}

export interface ResumoEstadoCmp {
  uf: string;
  nome: string;
  regiao: string;
  municipios: number;
  populacao: number;
  total: number;
  porMil: number | null;
  automoveisPorMil: number | null;
  motosPorMil: number | null;
  /** Crescimento % 2013 → mês mais recente; null se não houver série. */
  crescimento: number | null;
}

/** Resumo de um estado para a tabela do comparador. */
export function resumoEstado(
  dados: Dados,
  uf: string,
  serieTotal?: readonly (number | null)[] | number[] | null,
): ResumoEstadoCmp | null {
  const u = uf.toUpperCase();
  const nome = dados.meta.ufs[u];
  if (!nome) return null;
  const a = agregarLugar(dados, [u]);
  const reg = regiaoDaUf(u);
  return {
    uf: u,
    nome,
    regiao: reg?.nome ?? "–",
    municipios: a.municipios,
    populacao: a.populacao,
    total: a.total,
    porMil: porMil(a.total, a.populacao),
    automoveisPorMil: porMil(coluna(dados.frota, a, "AUTOMOVEL"), a.populacao),
    motosPorMil: porMil(coluna(dados.frota, a, "MOTOCICLETA"), a.populacao),
    crescimento: crescimentoSerieRegiao(serieTotal ?? undefined),
  };
}

/** Resolve UFs pedidas; códigos desconhecidos somem. */
export function resolverEstados(
  dados: Dados,
  ufs: readonly string[],
): ResumoEstadoCmp[] {
  const out: ResumoEstadoCmp[] = [];
  for (const uf of ufs) {
    const r = resumoEstado(dados, uf);
    if (r) out.push(r);
  }
  return out;
}

/** Distribuição por tipo de veículo de cada estado, ordenada pela maior quantidade. */
export function distribuicaoTiposEstados(
  dados: Dados,
  ufs: readonly string[],
): LinhaTipo[] {
  const agregados = ufs.map((u) => agregarLugar(dados, [u]));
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

/** Índice com base 100 no primeiro valor existente (mesmo critério do comparador de cidades). */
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

/**
 * Slug da região comum às UFs comparadas, ou `undefined` se forem de
 * regiões diferentes / lista vazia.
 */
export function regiaoComumUfs(ufs: readonly string[]): string | undefined {
  if (ufs.length === 0) return undefined;
  const slugs = ufs.map((u) => regiaoDaUf(u)?.slug);
  const slug = slugs[0];
  if (slug && slugs.every((s) => s === slug)) return slug;
  return undefined;
}
