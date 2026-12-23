/**
 * Sorteio puro de marca para descoberta (#/ranking aba Marcas e #/marca/…).
 */

import "./descoberta-aleatoria-moderno.css";

import { esc } from "./html";

/** Ícone leve de sorteio (shuffle) — decorativo, oculto de leitores de tela. */
const ICONE_DESCOBERTA =
  '<svg class="descoberta-aleatoria-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';

/** Mínimo de marcas no recorte para o atalho de sorteio fazer sentido. */
export const MIN_MARCAS_SORTEIO = 2;

/** Entrada mínima para o sorteio: slug da marca. */
export interface MarcaParaSorteio {
  slug: string;
}

/**
 * Sorteia uma marca da lista. `aleatorio` (ou `rng`) deve devolver um número
 * em `[0, 1)` (padrão `Math.random`); valores fora disso são clampeados.
 * Com `excluirSlug`, evita repetir essa marca quando houver outra opção.
 */
export function sortearMarcaAleatoria<T extends MarcaParaSorteio>(
  marcas: readonly T[],
  excluirSlug?: string,
  aleatorio: () => number = Math.random,
): T | null {
  if (!marcas.length) return null;

  let candidatos = marcas;
  if (excluirSlug !== undefined) {
    const filtradas = marcas.filter((m) => m.slug !== excluirSlug);
    if (!filtradas.length) return null;
    candidatos = filtradas;
  }

  let r = aleatorio();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;

  const i = Math.min(candidatos.length - 1, Math.floor(r * candidatos.length));
  return candidatos[i] ?? null;
}

/** Só exibe o atalho quando há pelo menos 2 marcas no recorte. */
export function temMarcasParaSortear(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_MARCAS_SORTEIO;
}

/**
 * Botão discreto "Marca aleatória" (pílula secundária com ícone leve).
 * Devolve string vazia se `qtdMarcas` for menor que 2.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-rmm-marca-aleatoria`).
 */
export function botaoMarcaAleatoria(
  qtdMarcas: number,
  dataAttr: string,
  titulo = "Abrir uma marca aleatória",
): string {
  if (!temMarcasParaSortear(qtdMarcas)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="copiar-link descoberta-aleatoria" ${attr}` +
    ` title="${esc(titulo)}" aria-label="${esc(titulo)}">` +
    `${ICONE_DESCOBERTA}<span>Marca aleatória</span></button>`
  );
}
