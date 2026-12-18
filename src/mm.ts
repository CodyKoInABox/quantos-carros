/**
 * Dados de marca/modelo (`public/data/mm/`): tipos, carregamento sob demanda e contas puras.
 *
 * Ids de marca e modelo são posições nas listas do `indice.json`. Municípios nos arquivos
 * de marca são posições na lista ordenada de códigos de `municipios.json`.
 */

import { hashCompararMM } from "./comparar-mm-rotas";
import { buscarJson } from "./dados";
import { eModeloSemInformacao } from "./dados-mm";
import { selecionarVizinhosRanking } from "./municipios-parecidos-estado";

export type Grupo = "veiculo" | "reboque" | "maquina" | "sem_informacao";

/** Distribuição por ano de fabricação: `inicio` é o primeiro ano (o 1º balde inclui anos anteriores a 1950). */
export interface Histograma {
  inicio: number;
  qtd: number[];
}

export interface Marca {
  id: number;
  nome: string;
  slug: string;
  grupo: Grupo;
  total: number;
  /** -1: arquivo próprio `marcas/<slug>.json`; n: `marcas/outras-<n>.json`. */
  arquivo: number;
}

export interface Modelo {
  id: number;
  marca: number;
  nome: string;
  slug: string;
  grupo: Grupo;
  total: number;
}

export interface FonteMM {
  fonte: string;
  pagina: string;
  arquivo: string;
  url: string;
  modificado_utc: string | null;
  total_arquivo: number;
  sem_municipio: number;
  total_municipios: number;
  total_por_tipo: number;
  diferenca_por_tipo: number;
  marca_modelo_sem_informacao: number;
}

export interface IndiceMM {
  mes: string;
  marcas: Marca[];
  modelos: Modelo[];
  anos: Histograma | null;
  semAno: number;
  pedacos: Record<string, string[]>;
  idadeMinima: number;
  fonte: FonteMM;
}

export interface ModeloNoLugar {
  modelo: number;
  qtd: number;
  /** Idade média em anos; null quando não informada (menos de `idadeMinima` veículos). */
  idade: number | null;
}

export interface FrotaLugarMM {
  modelos: ModeloNoLugar[];
  anos: Histograma | null;
  semAno: number;
}

export interface ModeloDaMarca {
  modelo: number;
  /** [posição do município, quantidade], ordenado pela posição. */
  cidades: [number, number][];
  anos: Histograma | null;
  semAno: number;
  importados: number;
  versoes: [string, number][];
}

export interface ArquivoMarca {
  marca: number;
  modelos: ModeloDaMarca[];
}

// ---------- formatos crus (como gravados pelo pipeline) ----------

interface IndiceCru {
  mes: string;
  marcas: {
    nome: string[];
    slug: string[];
    grupo: number[];
    total: number[];
    arquivo: number[];
  };
  modelos: {
    marca: number[];
    nome: string[];
    slug: string[];
    grupo: number[];
    total: number[];
  };
  grupos: Grupo[];
  anos: number[];
  semAno: number;
  pedacos: Record<string, string[]>;
  idadeMinima: number;
  fonte: FonteMM;
}

interface LugarCru {
  m: number[];
  q: number[];
  i?: number[];
  a: number[];
  s: number;
}

interface BlocoMarcaCru {
  modelos: number[];
  cidades: [number[], number[]][];
  anos: number[][];
  semAno: number[];
  importados: number[];
  versoes: [string, number][][];
}

// ---------- decodificação (pura) ----------

/** Desfaz a codificação em delta: [3, 1, 4] → [3, 4, 8]. */
export function desfazerDelta(d: number[]): number[] {
  const out = new Array<number>(d.length);
  let acc = 0;
  for (let i = 0; i < d.length; i++) {
    acc += d[i]!;
    out[i] = acc;
  }
  return out;
}

export function lerHistograma(h: number[]): Histograma | null {
  return h.length ? { inicio: h[0]!, qtd: h.slice(1) } : null;
}

export function decodificarIndice(c: IndiceCru): IndiceMM {
  return {
    mes: c.mes,
    marcas: c.marcas.nome.map((nome, id) => ({
      id,
      nome,
      slug: c.marcas.slug[id]!,
      grupo: c.grupos[c.marcas.grupo[id]!]!,
      total: c.marcas.total[id]!,
      arquivo: c.marcas.arquivo[id]!,
    })),
    modelos: c.modelos.nome.map((nome, id) => ({
      id,
      marca: c.modelos.marca[id]!,
      nome,
      slug: c.modelos.slug[id]!,
      grupo: c.grupos[c.modelos.grupo[id]!]!,
      total: c.modelos.total[id]!,
    })),
    anos: lerHistograma(c.anos),
    semAno: c.semAno,
    pedacos: c.pedacos,
    idadeMinima: c.idadeMinima,
    fonte: c.fonte,
  };
}

/** Decodifica um município (pedaço de cidades) ou uma UF. */
export function decodificarLugar(
  c: LugarCru,
  idadeMinima: number,
): FrotaLugarMM {
  const ids = desfazerDelta(c.m);
  let j = 0;
  const modelos = ids.map((modelo, k) => {
    const qtd = c.q[k]!;
    let idade: number | null = null;
    if (c.i && qtd >= idadeMinima) {
      const v = c.i[j++]!;
      idade = v < 0 ? null : v / 10;
    }
    return { modelo, qtd, idade };
  });
  return { modelos, anos: lerHistograma(c.a), semAno: c.s };
}

export function decodificarBlocoMarca(
  marca: number,
  c: BlocoMarcaCru,
): ArquivoMarca {
  return {
    marca,
    modelos: c.modelos.map((modelo, k) => {
      const [dIdx, qs] = c.cidades[k]!;
      const idx = desfazerDelta(dIdx);
      return {
        modelo,
        cidades: idx.map((p, n) => [p, qs[n]!] as [number, number]),
        anos: lerHistograma(c.anos[k]!),
        semAno: c.semAno[k]!,
        importados: c.importados[k]!,
        versoes: c.versoes[k]!,
      };
    }),
  };
}

/** Índice do pedaço que contém o município (`inicios` = primeiro código de cada pedaço). */
export function pedacoDoMunicipio(inicios: string[], codigo: string): number {
  let lo = 0;
  let hi = inicios.length - 1;
  while (lo < hi) {
    const meio = (lo + hi + 1) >> 1;
    if (inicios[meio]! <= codigo) lo = meio;
    else hi = meio - 1;
  }
  return lo;
}

// ---------- contas (puras) ----------

/** Soma por marca a partir das quantidades por modelo. */
export function somarPorMarca(
  modelos: { modelo: number; qtd: number }[],
  indice: Pick<IndiceMM, "modelos">,
): Map<number, number> {
  const out = new Map<number, number>();
  for (const { modelo, qtd } of modelos) {
    const marca = indice.modelos[modelo]!.marca;
    out.set(marca, (out.get(marca) ?? 0) + qtd);
  }
  return out;
}

export interface ResumoAnos {
  total: number;
  /** Idade média em anos (ano de referência − ano de fabricação). */
  idadeMedia: number | null;
  idadeMediana: number | null;
  /** Fração com até 5 anos de fabricação. */
  ate5: number;
  /** Fração com mais de 20 anos. */
  mais20: number;
  anoMaisComum: number | null;
}

export function resumirAnos(h: Histograma | null, anoRef: number): ResumoAnos {
  const vazio = {
    total: 0,
    idadeMedia: null,
    idadeMediana: null,
    ate5: 0,
    mais20: 0,
    anoMaisComum: null,
  };
  if (!h) return vazio;
  const total = h.qtd.reduce((a, b) => a + b, 0);
  if (!total) return vazio;
  let soma = 0;
  let ate5 = 0;
  let mais20 = 0;
  let moda = h.inicio;
  let modaQ = -1;
  h.qtd.forEach((q, k) => {
    const ano = h.inicio + k;
    soma += q * ano;
    if (anoRef - ano <= 5) ate5 += q;
    if (anoRef - ano > 20) mais20 += q;
    if (q > modaQ) {
      modaQ = q;
      moda = ano;
    }
  });
  let acc = 0;
  let mediana = h.inicio;
  for (let k = 0; k < h.qtd.length; k++) {
    acc += h.qtd[k]!;
    if (acc * 2 >= total) {
      mediana = h.inicio + k;
      break;
    }
  }
  return {
    total,
    idadeMedia: anoRef - soma / total,
    idadeMediana: anoRef - mediana,
    ate5: ate5 / total,
    mais20: mais20 / total,
    anoMaisComum: moda,
  };
}

/** Soma histogramas (ex.: modelos de uma marca). */
export function somarHistogramas(hs: (Histograma | null)[]): Histograma | null {
  const validos = hs.filter((h): h is Histograma => h !== null);
  if (!validos.length) return null;
  const inicio = Math.min(...validos.map((h) => h.inicio));
  const fim = Math.max(...validos.map((h) => h.inicio + h.qtd.length - 1));
  const qtd = new Array<number>(fim - inicio + 1).fill(0);
  for (const h of validos)
    h.qtd.forEach((q, k) => (qtd[h.inicio - inicio + k]! += q));
  return { inicio, qtd };
}

/** Agrupa um histograma anual em faixas de `passo` anos alinhadas a múltiplos de `passo`. */
export function agruparAnos(
  h: Histograma,
  passo: number,
): { de: number; ate: number; qtd: number }[] {
  const out = new Map<number, number>();
  h.qtd.forEach((q, k) => {
    const ano = h.inicio + k;
    const de = Math.floor(ano / passo) * passo;
    out.set(de, (out.get(de) ?? 0) + q);
  });
  return [...out]
    .sort((a, b) => a[0] - b[0])
    .map(([de, qtd]) => ({ de, ate: de + passo - 1, qtd }));
}

/**
 * Quantas vezes a participação local é maior que a de referência.
 * Ex.: 4% da frota da cidade e 2% da do Brasil → 2.
 */
export function razaoParticipacao(
  qtd: number,
  totalLocal: number,
  qtdRef: number,
  totalRef: number,
): number | null {
  if (!totalLocal || !totalRef || !qtdRef) return null;
  return qtd / totalLocal / (qtdRef / totalRef);
}

const umaCasa = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** 2 → "2× mais comum"; 0,5 → "2× menos comum"; perto de 1 → "parecido". */
export function textoRazao(r: number | null): string {
  if (r === null) return "–";
  if (r === 0) return "nenhum aqui";
  if (r >= 0.9 && r <= 1.1) return "parecido";
  if (r > 1) return `${umaCasa.format(r)}× mais comum`;
  return `${umaCasa.format(1 / r)}× menos comum`;
}

/**
 * Modelos bem mais comuns no lugar do que na referência, com um mínimo de veículos
 * para não destacar casos isolados. Ordenados pela razão.
 */
export function destaquesLocais(
  local: { modelo: number; qtd: number }[],
  totalLocal: number,
  ref: (modelo: number) => number,
  totalRef: number,
  minimo: number,
  limite = 5,
): { modelo: number; qtd: number; razao: number }[] {
  return local
    .filter((m) => m.qtd >= minimo)
    .map((m) => ({
      ...m,
      razao: razaoParticipacao(m.qtd, totalLocal, ref(m.modelo), totalRef) ?? 0,
    }))
    .filter((m) => m.razao >= 1.5)
    .sort((a, b) => b.razao - a.razao)
    .slice(0, limite);
}

export interface MarcaVizinha {
  slug: string;
  nome: string;
  total: number;
}

export interface MarcasVizinhas {
  vizinhas: MarcaVizinha[];
  /** Hash para comparar a marca atual com até 2 mais próximas em frota. */
  compararVizinhas: string | null;
}

/**
 * Outras marcas do mesmo grupo com frota de porte parecido.
 * Sem rede — só `indice.marcas`. `null` se o slug não existir no índice.
 * Com `comModelo`, o link de comparar leva `?com_modelo=1`.
 */
export function marcasVizinhas(
  indice: IndiceMM,
  marcaSlug: string,
  limite = 6,
  comModelo = false,
): MarcasVizinhas | null {
  const atual = indice.marcas.find((m) => m.slug === marcaSlug);
  if (!atual) return null;

  const candidatas = indice.marcas.filter(
    (m) => m.slug !== marcaSlug && m.grupo === atual.grupo,
  );
  if (!candidatas.length) {
    return { vizinhas: [], compararVizinhas: null };
  }

  const porProximidade = [...candidatas].sort(
    (a, b) =>
      Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
      b.total - a.total ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const maisProximas = porProximidade.slice(0, Math.max(0, limite));
  const vizinhas = [...maisProximas]
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"))
    .map((m) => ({ slug: m.slug, nome: m.nome, total: m.total }));

  const ate2 = porProximidade.slice(0, 2).map((m) => m.slug);
  const compararVizinhas =
    ate2.length >= 1
      ? hashCompararMM("marcas", [marcaSlug, ...ate2], { comModelo })
      : null;

  return { vizinhas, compararVizinhas };
}

export interface OutroModeloDaMarca {
  slug: string;
  nome: string;
  total: number;
}

export interface OutrosModelosDaMarca {
  modelos: OutroModeloDaMarca[];
  /** Quantidade de modelos da marca em `indice.modelos` (incluindo o atual). */
  totalNaMarca: number;
  /** Hash para comparar o modelo atual com até 2 outros mais populares da marca. */
  compararOutros: string | null;
}

/**
 * Outros modelos da mesma marca, ordenados por frota.
 * Sem rede — só `indice.marcas` / `indice.modelos`. `null` se marca ou modelo não existirem.
 */
export function outrosModelosDaMarca(
  indice: IndiceMM,
  marcaSlug: string,
  modeloSlug: string,
  limite = 6,
): OutrosModelosDaMarca | null {
  const marca = indice.marcas.find((m) => m.slug === marcaSlug);
  if (!marca) return null;
  const atual = indice.modelos.find(
    (m) => m.marca === marca.id && m.slug === modeloSlug,
  );
  if (!atual) return null;

  const daMarca = indice.modelos.filter((m) => m.marca === marca.id);
  const outros = daMarca
    .filter((m) => m.slug !== modeloSlug)
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));
  const modelos = outros
    .slice(0, Math.max(0, limite))
    .map((m) => ({ slug: m.slug, nome: m.nome, total: m.total }));

  const ate2MaisPopulares = outros.slice(0, 2);
  const compararOutros =
    ate2MaisPopulares.length >= 1
      ? hashCompararMM("modelos", [
          marcaSlug + "/" + modeloSlug,
          ...ate2MaisPopulares.map((x) => marcaSlug + "/" + x.slug),
        ])
      : null;

  return {
    modelos,
    totalNaMarca: daMarca.length,
    compararOutros,
  };
}

export interface ModeloPorteParecido {
  marcaSlug: string;
  marcaNome: string;
  slug: string;
  nome: string;
  total: number;
}

export interface ModelosPorteParecido {
  modelos: ModeloPorteParecido[];
  /** Hash para comparar o modelo atual com até 2 mais próximos em frota. */
  compararSemelhantes: string | null;
}

/**
 * Modelos de outras marcas com frota de porte parecido (mesmo grupo).
 * Exclui a própria marca (já coberta por {@link outrosModelosDaMarca}) e
 * entradas {@link eModeloSemInformacao}. Ordena por frota nacional e escolhe
 * até `limite` vizinhos no ranking (balanceando acima/abaixo, como
 * {@link selecionarVizinhosRanking}). Os 2 mais próximos por |Δ frota|
 * alimentam `compararSemelhantes`.
 * Sem rede — só `indice.modelos` / `indice.marcas`.
 * `null` se o modelo atual for genérico ou a marca não existir no índice.
 */
export function modelosPorteParecido(
  atual: Modelo,
  indice: IndiceMM,
  limite = 6,
): ModelosPorteParecido | null {
  if (eModeloSemInformacao(atual)) return null;

  const marcaAtual = indice.marcas.find((m) => m.id === atual.marca);
  if (!marcaAtual) return null;

  const candidatos = indice.modelos.filter(
    (m) =>
      m.id !== atual.id &&
      m.marca !== atual.marca &&
      m.grupo === atual.grupo &&
      !eModeloSemInformacao(m),
  );
  if (!candidatos.length) {
    return { modelos: [], compararSemelhantes: null };
  }

  const porTotal = (a: Modelo, b: Modelo) =>
    b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR") || a.id - b.id;

  const ranking = [...candidatos, atual].sort(porTotal);
  const idx = ranking.findIndex((m) => m.id === atual.id);
  const escolhidos = selecionarVizinhosRanking(
    ranking,
    idx,
    Math.max(0, limite),
  );

  const marcaDe = (m: Modelo) => indice.marcas.find((x) => x.id === m.marca)!;
  const modelos = escolhidos.map((m) => {
    const marca = marcaDe(m);
    return {
      marcaSlug: marca.slug,
      marcaNome: marca.nome,
      slug: m.slug,
      nome: m.nome,
      total: m.total,
    };
  });

  const porProximidade = [...candidatos].sort(
    (a, b) =>
      Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
      b.total - a.total ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const chaveAtual = marcaAtual.slug + "/" + atual.slug;
  const ate2 = porProximidade.slice(0, 2).map((m) => {
    const marca = marcaDe(m);
    return marca.slug + "/" + m.slug;
  });
  const compararSemelhantes =
    ate2.length >= 1 ? hashCompararMM("modelos", [chaveAtual, ...ate2]) : null;

  return { modelos, compararSemelhantes };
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

let indicePromise: Promise<IndiceMM> | null = null;

export function carregarIndice(): Promise<IndiceMM> {
  if (!indicePromise) {
    indicePromise =
      carregar<IndiceCru>("mm/indice.json").then(decodificarIndice);
    indicePromise.catch(() => (indicePromise = null));
  }
  return indicePromise;
}

export async function carregarMunicipioMM(
  indice: IndiceMM,
  uf: string,
  codigo: string,
): Promise<FrotaLugarMM | null> {
  const inicios = indice.pedacos[uf];
  if (!inicios?.length) return null;
  const n = pedacoDoMunicipio(inicios, codigo);
  const p = await carregar<{ municipios: Record<string, LugarCru> }>(
    `mm/cidades/${uf}-${n}.json`,
  );
  const c = p.municipios[codigo];
  return c ? decodificarLugar(c, indice.idadeMinima) : null;
}

export async function carregarUfMM(
  indice: IndiceMM,
  uf: string,
): Promise<FrotaLugarMM> {
  const c = await carregar<LugarCru>(`mm/uf/${uf}.json`);
  return decodificarLugar(c, indice.idadeMinima);
}

export async function carregarMarca(
  indice: IndiceMM,
  marca: number,
): Promise<ArquivoMarca> {
  const m = indice.marcas[marca]!;
  if (m.arquivo < 0) {
    const c = await carregar<BlocoMarcaCru>(`mm/marcas/${m.slug}.json`);
    return decodificarBlocoMarca(marca, c);
  }
  const c = await carregar<{ marcas: Record<string, BlocoMarcaCru> }>(
    `mm/marcas/outras-${m.arquivo}.json`,
  );
  return decodificarBlocoMarca(marca, c.marcas[String(marca)]!);
}
