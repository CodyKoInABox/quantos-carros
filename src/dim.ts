/** Dimensões por município (cor, combustível, potência, ano, espécie, eixos, restrição): public/data/dim/. */

import { buscarJson } from "./dados";

export interface CategoriaDim {
  slug: string;
  rotulo: string;
}

export interface DimensaoMeta {
  nome: string;
  fonte: string;
  codificacao: "densa" | "sequencias";
  categorias?: CategoriaDim[];
  ano_min?: number;
  ano_max?: number;
  nao_informado?: number;
}

export interface FonteDim {
  arquivo: string;
  url: string;
  modificado: string | null;
}

export interface MetaDim {
  mes: string;
  fonte: string;
  fontes: Record<string, FonteDim>;
  dimensoes: Record<string, DimensaoMeta>;
  regioes: string[];
  mapa: string[];
  notas: Record<string, string>;
}

type Totais = Record<string, number[]>;

export interface NacionalDim {
  brasil: Totais;
  regioes: Record<string, Totais>;
  ufs: Record<string, Totais>;
}

export interface UfDim {
  uf: string;
  municipios: Record<string, Totais>;
}

/** Sequências [início, tamanho, qtd, ...] → {ano: quantidade}. */
export function lerSequencias(seq: number[]): Map<number, number> {
  const out = new Map<number, number>();
  let i = 0;
  while (i < seq.length) {
    const ini = seq[i]!;
    const tam = seq[i + 1];
    if (tam === undefined || tam <= 0 || i + 2 + tam > seq.length)
      throw new Error("sequência de anos malformada");
    for (let k = 0; k < tam; k++) out.set(ini + k, seq[i + 2 + k]!);
    i += 2 + tam;
  }
  return out;
}

/** Lista densa → quantidade por slug, na ordem das categorias do meta. */
export function lerDensa(
  valores: number[],
  categorias: CategoriaDim[],
): Map<string, number> {
  if (valores.length !== categorias.length)
    throw new Error(
      `${valores.length} valores para ${categorias.length} categorias`,
    );
  return new Map(categorias.map((c, i) => [c.slug, valores[i]!]));
}

/** Todas as dimensões de um município, já decodificadas. */
export interface DimensoesMunicipio {
  categorias: Record<string, Map<string, number>>;
  anos: Record<string, Map<number, number>>;
}

export function decodificarDimensoes(
  meta: MetaDim,
  bruto: Totais | undefined,
): DimensoesMunicipio | null {
  if (!bruto) return null;
  const categorias: Record<string, Map<string, number>> = {};
  const anos: Record<string, Map<number, number>> = {};
  for (const [d, info] of Object.entries(meta.dimensoes)) {
    const v = bruto[d];
    if (!v) continue;
    if (info.codificacao === "sequencias") anos[d] = lerSequencias(v);
    else categorias[d] = lerDensa(v, info.categorias ?? []);
  }
  return { categorias, anos };
}

export function soma(valores: Iterable<number>): number {
  let s = 0;
  for (const v of valores) s += v;
  return s;
}

/** Participação (0 a 1) ou null sem total. */
export function participacao(parte: number, total: number): number | null {
  return total > 0 ? parte / total : null;
}

/**
 * Quantas vezes a participação local é maior (ou menor) que a de referência.
 * Null quando alguma participação não existe ou a referência é zero.
 */
export function razaoParticipacao(
  parte: number,
  total: number,
  parteRef: number,
  totalRef: number,
): number | null {
  const a = participacao(parte, total);
  const b = participacao(parteRef, totalRef);
  if (a === null || b === null || b <= 0) return null;
  return a / b;
}

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function textoRazao(r: number | null): string {
  if (r === null) return "–";
  if (r >= 0.9 && r <= 1.1) return "parecido";
  if (r > 1) return `${umaCasa.format(r)}× mais comum`;
  if (r <= 0) return "nenhum aqui";
  return `${umaCasa.format(1 / r)}× menos comum`;
}

export interface ItemAno {
  ano: number;
  qtd: number;
}

export interface ResumoAnosDim {
  /** Total com ano informado. */
  total: number;
  semAno: number;
  anoMaisComum: number | null;
  /** Ano mediano (metade dos veículos é desse ano ou mais novo). */
  mediana: number | null;
}

export function resumirAnosDim(
  anos: Map<number, number> | undefined,
): ResumoAnosDim {
  const itens = [...(anos ?? new Map<number, number>())]
    .filter(([a, q]) => a > 0 && q > 0)
    .sort((a, b) => a[0] - b[0]);
  const total = soma(itens.map(([, q]) => q));
  const semAno = anos?.get(0) ?? 0;
  let anoMaisComum: number | null = null;
  let melhor = 0;
  for (const [a, q] of itens)
    if (q > melhor) {
      melhor = q;
      anoMaisComum = a;
    }
  let mediana: number | null = null;
  let acum = 0;
  for (const [a, q] of itens) {
    acum += q;
    if (acum * 2 >= total) {
      mediana = a;
      break;
    }
  }
  return { total, semAno, anoMaisComum, mediana };
}

// ---------- carregamento (com cache) ----------

const cache = new Map<string, Promise<unknown>>();

function carregar<T>(caminho: string): Promise<T> {
  let p = cache.get(caminho) as Promise<T> | undefined;
  if (!p) {
    p = buscarJson<T>(caminho);
    cache.set(caminho, p);
    p.catch(() => cache.delete(caminho));
  }
  return p;
}

export const carregarMetaDim = () => carregar<MetaDim>("dim/meta.json");
export const carregarNacionalDim = () =>
  carregar<NacionalDim>("dim/nacional.json");
export const carregarUfDim = (uf: string) =>
  carregar<UfDim>(`dim/uf/${uf}.json`);
