/**
 * Sorteio puro de comparação aleatória entre marcas ou modelos
 * (#/comparar/marcas e #/comparar/modelos).
 */

import { eModeloSemInformacao } from "./dados-mm";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import { hashCompararMM, type AbaMM } from "./comparar-mm-rotas";

/** Quantidade padrão de itens na comparação sorteada. */
export const QUANTIDADE_PADRAO_COMPARAR_ALEATORIO = 2;

/** Mínimo de itens elegíveis para o atalho fazer sentido. */
export const MIN_ITENS_COMPARAR_ALEATORIO =
  QUANTIDADE_PADRAO_COMPARAR_ALEATORIO;

/**
 * Preferência por frota relevante (≥ 1.000 veículos) quando há candidatos
 * suficientes; evita comparações sem graça com itens de 1 veículo.
 */
export const FROTA_MINIMA_RELEVANTE = 1_000;

/**
 * Preferência complementar: top N por frota entre os elegíveis (união com
 * {@link FROTA_MINIMA_RELEVANTE}).
 */
export const TOP_N_RELEVANTE = 50;

/** Entrada mínima para o sorteio. */
export interface ItemCompararAleatorio {
  /** Slug da marca ou `marcaSlug/modeloSlug`. */
  chave: string;
  total: number;
  nome: string;
}

export interface OpcoesSortearComparacao {
  /** Quantos itens distintos sortear (padrão 2; clampeado a ≥ 1). */
  quantidade?: number;
  /**
   * Conjunto já selecionado (chaves). Quando há itens suficientes para outro
   * conjunto, evita repetir exatamente o mesmo (ordem irrelevante).
   */
  excluirConjunto?: readonly string[];
  /** `() => [0, 1)` para testes determinísticos (padrão `Math.random`). */
  rng?: () => number;
  /**
   * Em `#/comparar/marcas`, preserva `?com_modelo=1` no hash gerado.
   * Ignorado na aba modelos.
   */
  comModelo?: boolean;
}

function clamparRng(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndice(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRng(rng) * n));
}

function normalizarQuantidade(qtd: number | undefined): number {
  if (qtd === undefined || !Number.isFinite(qtd)) {
    return QUANTIDADE_PADRAO_COMPARAR_ALEATORIO;
  }
  return Math.max(1, Math.floor(qtd));
}

/** Chave canônica de um conjunto (ordem irrelevante). */
export function chaveConjuntoComparar(chaves: readonly string[]): string {
  return [...chaves]
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("\0");
}

export function mesmoConjuntoComparar(
  a: readonly string[],
  b: readonly string[],
): boolean {
  if (a.length !== b.length) return false;
  return chaveConjuntoComparar(a) === chaveConjuntoComparar(b);
}

/**
 * Lista elegível a partir do índice: marcas/modelos com grupo ≠
 * `sem_informacao`; em modelos, exclui sempre `"Sem modelo informado"`.
 */
export function listarElegiveisCompararMM(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  aba: AbaMM,
): ItemCompararAleatorio[] {
  if (aba === "marcas") {
    return indice.marcas
      .filter((m) => m.grupo !== "sem_informacao")
      .map((m) => ({ chave: m.slug, total: m.total, nome: m.nome }));
  }
  const out: ItemCompararAleatorio[] = [];
  for (const mo of indice.modelos) {
    if (mo.grupo === "sem_informacao" || eModeloSemInformacao(mo)) continue;
    const marca = indice.marcas[mo.marca];
    if (!marca || marca.grupo === "sem_informacao") continue;
    out.push({
      chave: marca.slug + "/" + mo.slug,
      total: mo.total,
      nome: marca.nome + " " + mo.nome,
    });
  }
  return out;
}

/**
 * Pool preferido: top {@link TOP_N_RELEVANTE} por frota ∪ frota ≥
 * {@link FROTA_MINIMA_RELEVANTE}. Fallback para toda a lista elegível se o
 * preferido tiver menos que `quantidade` itens.
 */
export function poolRelevanteComparar(
  elegiveis: readonly ItemCompararAleatorio[],
  quantidade: number = QUANTIDADE_PADRAO_COMPARAR_ALEATORIO,
): ItemCompararAleatorio[] {
  const qtd = normalizarQuantidade(quantidade);
  if (elegiveis.length <= qtd) return [...elegiveis];

  const ordenados = [...elegiveis].sort(
    (a, b) => b.total - a.total || a.chave.localeCompare(b.chave, "pt-BR"),
  );
  const preferidos: ItemCompararAleatorio[] = [];
  const vistos = new Set<string>();
  for (let i = 0; i < ordenados.length; i++) {
    const item = ordenados[i]!;
    if (i < TOP_N_RELEVANTE || item.total >= FROTA_MINIMA_RELEVANTE) {
      if (!vistos.has(item.chave)) {
        vistos.add(item.chave);
        preferidos.push(item);
      }
    }
  }
  if (preferidos.length >= qtd) return preferidos;
  return ordenados;
}

function sortearSemReposicao<T>(
  itens: readonly T[],
  quantidade: number,
  rng: () => number,
): T[] {
  const pool = [...itens];
  const out: T[] = [];
  for (let i = 0; i < quantidade; i++) {
    const j = escolherIndice(pool.length, rng);
    out.push(pool[j]!);
    pool.splice(j, 1);
  }
  return out;
}

/**
 * Sorteia `quantidade` itens distintos do pool. Com `excluirConjunto` e
 * candidatos suficientes (`pool.length > quantidade`), tenta não repetir
 * exatamente o mesmo conjunto.
 */
export function sortearItensComparar(
  itens: readonly ItemCompararAleatorio[],
  opcoes: OpcoesSortearComparacao = {},
): ItemCompararAleatorio[] | null {
  const quantidade = normalizarQuantidade(opcoes.quantidade);
  const rng = opcoes.rng ?? Math.random;
  const pool = poolRelevanteComparar(itens, quantidade);
  if (pool.length < quantidade) return null;

  const excluir = opcoes.excluirConjunto;
  const podeEvitar =
    excluir !== undefined &&
    excluir.length === quantidade &&
    pool.length > quantidade;

  const maxTentativas = podeEvitar ? 32 : 1;
  let ultimo: ItemCompararAleatorio[] | null = null;
  for (let t = 0; t < maxTentativas; t++) {
    const sorteados = sortearSemReposicao(pool, quantidade, rng);
    ultimo = sorteados;
    if (
      !podeEvitar ||
      !mesmoConjuntoComparar(
        sorteados.map((s) => s.chave),
        excluir!,
      )
    ) {
      return sorteados;
    }
  }
  return ultimo;
}

/** Hash pronto `#/comparar/marcas|modelos?itens=…` (+ `com_modelo=1` se pedido). */
export function hashCompararAleatorio(
  aba: AbaMM,
  itens: readonly Pick<ItemCompararAleatorio, "chave">[],
  opcoes: { comModelo?: boolean } = {},
): string {
  return hashCompararMM(
    aba,
    itens.map((i) => i.chave),
    { comModelo: opcoes.comModelo === true && aba === "marcas" },
  );
}

/**
 * Sorteia a comparação e devolve itens + hash. `null` se não houver itens
 * elegíveis suficientes.
 */
export function sortearComparacaoMM(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  aba: AbaMM,
  opcoes: OpcoesSortearComparacao = {},
): { itens: ItemCompararAleatorio[]; hash: string } | null {
  const elegiveis = listarElegiveisCompararMM(indice, aba);
  const itens = sortearItensComparar(elegiveis, opcoes);
  if (!itens) return null;
  return {
    itens,
    hash: hashCompararAleatorio(aba, itens, {
      comModelo: opcoes.comModelo,
    }),
  };
}

/** Só exibe o atalho quando há pelo menos `quantidade` elegíveis. */
export function temItensParaSortearComparacao(
  qtdElegiveis: number,
  quantidade: number = QUANTIDADE_PADRAO_COMPARAR_ALEATORIO,
): boolean {
  const qtd = normalizarQuantidade(quantidade);
  return Number.isFinite(qtdElegiveis) && qtdElegiveis >= qtd;
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / territoriais).
 * Devolve string vazia se não houver elegíveis suficientes.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-mm-sortear-duelo`).
 */
export function botaoSortearComparacao(
  aba: AbaMM,
  qtdElegiveis: number,
  dataAttr: string,
  quantidade: number = QUANTIDADE_PADRAO_COMPARAR_ALEATORIO,
): string {
  if (!temItensParaSortearComparacao(qtdElegiveis, quantidade)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  const qtd = normalizarQuantidade(quantidade);
  const oQue = aba === "marcas" ? "marcas" : "modelos";
  const titulo =
    qtd === 2
      ? `Sortear 2 ${oQue} aleatóri${aba === "marcas" ? "as" : "os"} para comparar`
      : `Sortear ${qtd} ${oQue} aleatóri${aba === "marcas" ? "as" : "os"} para comparar`;
  const aria =
    qtd === 2
      ? `Sortear duelo entre 2 ${oQue}`
      : `Sortear duelo entre ${qtd} ${oQue}`;
  return (
    `<button type="button" class="copiar-link" ${attr} data-sortear-duelo ` +
    `title="${esc(titulo)}" aria-label="${esc(aria)}">Sortear duelo</button>`
  );
}

/** Só exibe "Inverter ordem" com 2 ou mais itens na comparação. */
export function temItensParaInverterOrdem(qtdItens: number): boolean {
  return Number.isFinite(qtdItens) && qtdItens >= 2;
}

/**
 * Botão discreto "Inverter ordem" (estilo Copiar link).
 * Devolve string vazia se houver menos de 2 itens.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-mm-inverter-ordem`).
 */
export function botaoInverterOrdem(
  qtdItens: number,
  dataAttr: string,
  aba: AbaMM = "marcas",
): string {
  if (!temItensParaInverterOrdem(qtdItens)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  const titulo =
    aba === "marcas"
      ? "Inverter a ordem das marcas comparadas"
      : "Inverter a ordem dos modelos comparados";
  return (
    `<button type="button" class="copiar-link" ${attr} data-inverter-ordem ` +
    `title="${esc(titulo)}" aria-label="Inverter ordem">Inverter ordem</button>`
  );
}
