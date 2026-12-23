/**
 * Sorteio puro de duplas para os comparadores territoriais
 * (#/comparar, #/comparar/estados e #/comparar/regioes). Sem DOM.
 */

import { hashComparar } from "./comparar";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";
import { esc } from "./html";

/** Mínimo de itens no recorte para o atalho de sorteio fazer sentido. */
export const MIN_ITENS_COMPARAR_ALEATORIO = 2;

/** População mínima para priorizar municípios em comparações interessantes. */
export const POP_MINIMA_COMPARAR_ALEATORIO = 50_000;

/** Frota mínima (TOTAL) para priorizar municípios em comparações interessantes. */
export const FROTA_MINIMA_COMPARAR_ALEATORIO = 20_000;

/** Entrada mínima para o sorteio de municípios. */
export interface MunicipioParaCompararAleatorio {
  codigo: string;
  populacao: number;
  frota: number;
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

function normalizarCodigo(codigo: string): string {
  return codigo.trim();
}

function normalizarUf(uf: string): string {
  return uf.trim().toUpperCase();
}

function normalizarSlugRegiao(slug: string): string {
  return slug.trim().toLowerCase();
}

/** Duas listas de tamanho 2 representam a mesma dupla (ordem irrelevante)? */
export function mesmaDupla(
  a: readonly string[],
  b: readonly string[],
  normalizar: (s: string) => string = (s) => s,
): boolean {
  if (a.length !== 2 || b.length !== 2) return false;
  const sa = [normalizar(a[0]!), normalizar(a[1]!)].sort();
  const sb = [normalizar(b[0]!), normalizar(b[1]!)].sort();
  return sa[0] === sb[0] && sa[1] === sb[1];
}

/**
 * Prioriza municípios com população ≥ 50 mil ou frota ≥ 20 mil quando há
 * pelo menos 2 elegíveis; senão devolve a lista completa.
 */
export function candidatosMunicipiosComparar(
  municipios: readonly MunicipioParaCompararAleatorio[],
): MunicipioParaCompararAleatorio[] {
  const elegiveis = municipios.filter(
    (m) =>
      m.populacao >= POP_MINIMA_COMPARAR_ALEATORIO ||
      m.frota >= FROTA_MINIMA_COMPARAR_ALEATORIO,
  );
  return elegiveis.length >= MIN_ITENS_COMPARAR_ALEATORIO
    ? [...elegiveis]
    : [...municipios];
}

/**
 * Sorteia dois itens distintos. Quando `atual` tem exatamente 2 ids e há
 * alternativas, evita repetir essa dupla (ordem irrelevante).
 */
function sortearParDistinto<T>(
  itens: readonly T[],
  idDe: (item: T) => string,
  atual: readonly string[] | undefined,
  normalizar: (s: string) => string,
  rng: () => number,
): [T, T] | null {
  if (itens.length < MIN_ITENS_COMPARAR_ALEATORIO) return null;

  const i = escolherIndice(itens.length, rng);
  const primeiro = itens[i]!;
  const id1 = normalizar(idDe(primeiro));

  let segundos = itens.filter((_, j) => j !== i);

  if (atual && atual.length === 2) {
    const setAtual = new Set(atual.map(normalizar));
    if (setAtual.has(id1)) {
      const outroAtual = [...setAtual].find((x) => x !== id1);
      if (outroAtual !== undefined) {
        const semOutro = segundos.filter(
          (s) => normalizar(idDe(s)) !== outroAtual,
        );
        if (semOutro.length > 0) segundos = semOutro;
      }
    }
  }

  const j = escolherIndice(segundos.length, rng);
  const segundo = segundos[j];
  if (!segundo) return null;
  return [primeiro, segundo];
}

/**
 * Sorteia 2 municípios distintos e devolve o hash `#/comparar?cidades=…`.
 * Prioriza municípios maiores quando possível. `rng` deve devolver `[0, 1)`.
 */
export function sortearComparacaoMunicipios(
  municipios: readonly MunicipioParaCompararAleatorio[],
  atual?: readonly string[],
  rng: () => number = Math.random,
): string | null {
  const candidatos = candidatosMunicipiosComparar(municipios);
  const par = sortearParDistinto(
    candidatos,
    (m) => m.codigo,
    atual,
    normalizarCodigo,
    rng,
  );
  if (!par) return null;
  return hashComparar([par[0].codigo, par[1].codigo]);
}

/**
 * Sorteia 2 UFs distintas e devolve o hash `#/comparar/estados?itens=…`.
 * `rng` deve devolver um número em `[0, 1)`.
 */
export function sortearComparacaoEstados(
  estados: readonly string[] | readonly { uf: string }[],
  atual?: readonly string[],
  rng: () => number = Math.random,
): string | null {
  const lista = estados.map((e) =>
    typeof e === "string" ? normalizarUf(e) : normalizarUf(e.uf),
  );
  const unicos: string[] = [];
  for (const uf of lista) {
    if (uf && !unicos.includes(uf)) unicos.push(uf);
  }
  const par = sortearParDistinto(unicos, (u) => u, atual, normalizarUf, rng);
  if (!par) return null;
  return hashCompararEstados(par);
}

/**
 * Sorteia 2 regiões distintas e devolve o hash `#/comparar/regioes?itens=…`.
 * `rng` deve devolver um número em `[0, 1)`.
 */
export function sortearComparacaoRegioes(
  regioes: readonly string[] | readonly { slug: string }[],
  atual?: readonly string[],
  rng: () => number = Math.random,
): string | null {
  const lista = regioes.map((r) =>
    typeof r === "string"
      ? normalizarSlugRegiao(r)
      : normalizarSlugRegiao(r.slug),
  );
  const unicos: string[] = [];
  for (const slug of lista) {
    if (slug && !unicos.includes(slug)) unicos.push(slug);
  }
  const par = sortearParDistinto(
    unicos,
    (s) => s,
    atual,
    normalizarSlugRegiao,
    rng,
  );
  if (!par) return null;
  return hashCompararRegioes(par);
}

/**
 * Hash pronto com todas as regiões dadas (únicas, ordem preservada) para
 * `#/comparar/regioes`. Devolve `null` se houver menos de 2 slugs válidos.
 */
export function hashCompararTodasRegioes(
  regioes: readonly string[] | readonly { slug: string }[],
): string | null {
  const unicos: string[] = [];
  for (const r of regioes) {
    const slug =
      typeof r === "string"
        ? normalizarSlugRegiao(r)
        : normalizarSlugRegiao(r.slug);
    if (slug && !unicos.includes(slug)) unicos.push(slug);
  }
  if (unicos.length < MIN_ITENS_COMPARAR_ALEATORIO) return null;
  return hashCompararRegioes(unicos);
}

/**
 * Botão discreto "Todas as N regiões" (mesmo estilo de Copiar link).
 * Omite quando já há `qtdTotal` selecionadas (ou totais inválidos / &lt; 2).
 */
export function botaoTodasRegioesComparar(
  qtdSelecionadas: number,
  qtdTotal: number,
  dataAttr: string,
  rotulo?: string,
  titulo?: string,
): string {
  if (
    !Number.isFinite(qtdSelecionadas) ||
    !Number.isFinite(qtdTotal) ||
    qtdTotal < MIN_ITENS_COMPARAR_ALEATORIO ||
    qtdSelecionadas >= qtdTotal
  ) {
    return "";
  }
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  const n = Math.trunc(qtdTotal);
  const texto = rotulo ?? `Todas as ${n} regiões`;
  const tip = titulo ?? `Selecionar as ${n} regiões do Brasil para comparar`;
  return (
    `<button type="button" class="copiar-link" ${attr} title="${esc(tip)}">` +
    `${esc(texto)}</button>`
  );
}

/** Só exibe o atalho quando há pelo menos 2 itens no recorte. */
export function temItensParaSortearComparacao(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ITENS_COMPARAR_ALEATORIO;
}

/**
 * Botão discreto "Sortear comparação" (mesmo estilo de Copiar link).
 * Devolve string vazia se `qtdItens` for menor que 2.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-cmp-sortear`).
 */
export function botaoSortearComparacao(
  qtdItens: number,
  dataAttr: string,
  rotulo = "Sortear comparação",
  titulo = "Sortear dois itens distintos para comparar",
): string {
  if (!temItensParaSortearComparacao(qtdItens)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="copiar-link" ${attr} data-sortear-duelo ` +
    `title="${esc(titulo)}" aria-label="${esc(titulo)}">${esc(rotulo)}</button>`
  );
}

export type AbaTerritorioInverter = "cidades" | "estados" | "regioes";

/** Só exibe "Inverter ordem" com 2 ou mais itens na comparação. */
export function temItensParaInverterOrdem(qtdItens: number): boolean {
  return Number.isFinite(qtdItens) && qtdItens >= 2;
}

/**
 * Botão discreto "Inverter ordem" (mesmo estilo de Copiar link / MM).
 * Devolve string vazia se houver menos de 2 itens.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-cmp-inverter-ordem`).
 */
export function botaoInverterOrdem(
  qtdItens: number,
  dataAttr: string,
  aba: AbaTerritorioInverter = "cidades",
): string {
  if (!temItensParaInverterOrdem(qtdItens)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  const titulo =
    aba === "cidades"
      ? "Inverter a ordem das cidades comparadas"
      : aba === "estados"
        ? "Inverter a ordem dos estados comparados"
        : "Inverter a ordem das regiões comparadas";
  return (
    `<button type="button" class="copiar-link" ${attr} data-inverter-ordem ` +
    `title="${esc(titulo)}" aria-label="Inverter ordem">Inverter ordem</button>`
  );
}
