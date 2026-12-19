/** Dimensões por município (cor, combustível, potência, ano, espécie, eixos, restrição): public/data/dim/. */

import { gruposCombustivel } from "./comparar";
import { gerarCsv, numeroCsv } from "./csv";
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

/** Idade média pelo ano de fabricação (ano 0 = não informado). */
export function idadeMediaAnos(
  anos: Map<number, number> | undefined,
  anoRef: number,
): number | null {
  if (!anos) return null;
  let s = 0;
  let n = 0;
  for (const [ano, q] of anos) {
    if (ano <= 0) continue;
    s += ano * q;
    n += q;
  }
  return n > 0 ? anoRef - s / n : null;
}

// ---------- CSV do perfil da frota (combustível, cor, idade, potência, espécie, eixos e restrições) ----------

const CORES_EXCLUIR_PERFIL = new Set(["sem-informacao", "nao-identificado"]);

export const COLUNAS_CSV_PERFIL_FROTA = [
  "Dimensão",
  "Categoria",
  "Veículos",
  "% do recorte",
] as const;

export interface LinhaPerfilFrotaCsv {
  dimensao: string;
  categoria: string;
  /** Quantidade de veículos, ou anos/ano quando a categoria é um indicador de idade. */
  veiculos: number | null;
  pct: number | null;
  /** Casas decimais de `veiculos` no CSV (padrão: inteiro). */
  casasVeiculos?: number;
}

export interface OpcoesPerfilFrotaCsv {
  /**
   * Frota total do recorte, base das porcentagens de Restrições (um veículo pode
   * ter mais de uma restrição). Em #/brasil, #/estado e #/regiao é o total da
   * frota mostrado na página; sem valor (ou inválido), usa a soma das cores,
   * que é a frota dos arquivos de dimensões usada na página do município.
   */
  frotaTotal?: number;
}

/** Escopo territorial para o nome do arquivo CSV do perfil. */
export type EscopoArquivoPerfilFrota =
  | { tipo: "brasil" }
  | { tipo: "estado"; uf: string }
  | { tipo: "regiao"; slug: string }
  | { tipo: "municipio"; slug: string; uf: string };

function faixaIdadePerfil(
  anos: Map<number, number> | undefined,
  anoRef: number,
  teste: (idade: number) => boolean,
): { qtd: number; pct: number | null } | null {
  if (!anos) return null;
  let n = 0;
  let t = 0;
  for (const [ano, q] of anos) {
    if (ano <= 0) continue;
    t += q;
    if (teste(anoRef - ano)) n += q;
  }
  if (t <= 0) return null;
  return { qtd: n, pct: (n / t) * 100 };
}

const RESTRICAO_EXCLUIR_PERFIL = new Set(["sem-restricao"]);

/**
 * Todas as categorias com veículos de uma dimensão (sem as excluídas), com a
 * porcentagem sobre a base informada. Na ordem das categorias em meta.json ou,
 * por padrão, da maior para a menor quantidade (empate pelo rótulo).
 */
function categoriasPerfilCsv(
  meta: MetaDim,
  dim: string,
  valores: Map<string, number> | undefined,
  op: {
    excluir?: ReadonlySet<string>;
    base?: number;
    ordemOriginal?: boolean;
  } = {},
): { rotulo: string; qtd: number; pct: number | null }[] {
  if (!valores) return [];
  const total = op.base ?? soma(valores.values());
  const itens = (meta.dimensoes[dim]?.categorias ?? [])
    .filter((c) => !op.excluir?.has(c.slug))
    .map((c) => ({ rotulo: c.rotulo, qtd: valores.get(c.slug) ?? 0 }))
    .filter((i) => i.qtd > 0);
  if (!op.ordemOriginal)
    itens.sort(
      (a, b) => b.qtd - a.qtd || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
    );
  return itens.map((i) => ({
    ...i,
    pct: total > 0 ? (i.qtd / total) * 100 : null,
  }));
}

/**
 * Linhas do CSV do perfil: combustível (grupos da UI), todas as cores com
 * veículos (sem as categorias sem informação), indicadores/faixas de idade e
 * todas as categorias com veículos de potência e eixos (na ordem das
 * categorias), espécie (da maior para a menor) e restrições (da maior para a
 * menor, sem "Sem restrição" e com porcentagem sobre a frota total).
 * Dimensões ausentes são simplesmente omitidas.
 */
export function linhasPerfilFrotaCsv(
  meta: MetaDim,
  dims: DimensoesMunicipio | null,
  opcoes: OpcoesPerfilFrotaCsv = {},
): LinhaPerfilFrotaCsv[] {
  if (!dims) return [];
  const anoRef = Number(meta.mes.slice(0, 4));
  const out: LinhaPerfilFrotaCsv[] = [];

  for (const g of gruposCombustivel(dims.categorias.combustivel)) {
    out.push({
      dimensao: "Combustível",
      categoria: g.rotulo,
      veiculos: g.qtd,
      pct: g.pct,
    });
  }

  const corVals = dims.categorias.cor;
  if (corVals) {
    const cats = meta.dimensoes.cor?.categorias ?? [];
    const total = soma(corVals.values());
    const itens = cats
      .filter((c) => !CORES_EXCLUIR_PERFIL.has(c.slug))
      .map((c) => ({
        rotulo: c.rotulo,
        qtd: corVals.get(c.slug) ?? 0,
      }))
      .filter((i) => i.qtd > 0)
      .sort(
        (a, b) => b.qtd - a.qtd || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
      );
    for (const i of itens) {
      out.push({
        dimensao: "Cor",
        categoria: i.rotulo,
        veiculos: i.qtd,
        pct: total > 0 ? (i.qtd / total) * 100 : null,
      });
    }
  }

  const anos = dims.anos.ano_fabricacao;
  const idade = idadeMediaAnos(anos, anoRef);
  const resumo = resumirAnosDim(anos);
  if (idade !== null) {
    out.push({
      dimensao: "Idade",
      categoria: "Idade média (anos)",
      veiculos: idade,
      pct: null,
      casasVeiculos: 1,
    });
  }
  if (resumo.mediana !== null) {
    out.push({
      dimensao: "Idade",
      categoria: "Ano mediano de fabricação",
      veiculos: resumo.mediana,
      pct: null,
    });
  }
  const ate5 = faixaIdadePerfil(anos, anoRef, (i) => i <= 5);
  if (ate5) {
    out.push({
      dimensao: "Idade",
      categoria: "Com até 5 anos",
      veiculos: ate5.qtd,
      pct: ate5.pct,
    });
  }
  const mais20 = faixaIdadePerfil(anos, anoRef, (i) => i > 20);
  if (mais20) {
    out.push({
      dimensao: "Idade",
      categoria: "Com mais de 20 anos",
      veiculos: mais20.qtd,
      pct: mais20.pct,
    });
  }

  const juntar = (
    dimensao: string,
    itens: { rotulo: string; qtd: number; pct: number | null }[],
  ) => {
    for (const i of itens)
      out.push({
        dimensao,
        categoria: i.rotulo,
        veiculos: i.qtd,
        pct: i.pct,
      });
  };

  juntar(
    "Potência",
    categoriasPerfilCsv(meta, "potencia", dims.categorias.potencia, {
      ordemOriginal: true,
    }),
  );
  juntar(
    "Espécie",
    categoriasPerfilCsv(meta, "especie", dims.categorias.especie),
  );
  juntar(
    "Eixos",
    categoriasPerfilCsv(meta, "eixos", dims.categorias.eixos, {
      ordemOriginal: true,
    }),
  );

  // Restrições: porcentagem sobre a frota total, como nas tabelas da tela.
  const frota =
    opcoes.frotaTotal !== undefined &&
    Number.isFinite(opcoes.frotaTotal) &&
    opcoes.frotaTotal > 0
      ? opcoes.frotaTotal
      : soma(dims.categorias.cor?.values() ?? []);
  juntar(
    "Restrições",
    categoriasPerfilCsv(meta, "restricao", dims.categorias.restricao, {
      excluir: RESTRICAO_EXCLUIR_PERFIL,
      base: frota,
    }),
  );

  return out;
}

/** CSV do perfil da frota (UTF-8 com BOM, separador ";"). */
export function csvPerfilFrota(linhas: readonly LinhaPerfilFrotaCsv[]): string {
  return gerarCsv(
    [...COLUNAS_CSV_PERFIL_FROTA],
    linhas.map((l) => {
      const casas = l.casasVeiculos;
      const veiculos =
        l.veiculos === null || l.veiculos === undefined
          ? ""
          : casas !== undefined
            ? numeroCsv(l.veiculos, casas)
            : l.veiculos;
      return [l.dimensao, l.categoria, veiculos, numeroCsv(l.pct, 1)];
    }),
  );
}

/** Nome do arquivo CSV do perfil por escopo territorial. */
export function nomeArquivoCsvPerfilFrota(
  escopo: EscopoArquivoPerfilFrota,
): string {
  if (escopo.tipo === "brasil") return "perfil-frota-brasil.csv";
  if (escopo.tipo === "estado")
    return `perfil-frota-${escopo.uf.toLowerCase()}.csv`;
  if (escopo.tipo === "regiao") return `perfil-frota-${escopo.slug}.csv`;
  return `perfil-frota-${escopo.slug}-${escopo.uf.toLowerCase()}.csv`;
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
