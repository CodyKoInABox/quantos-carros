/**
 * Sorteio puro de marca para descoberta (#/ranking aba Marcas e #/marca/…).
 */

import { esc } from "./html";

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
 * Botão discreto "Marca aleatória" (mesmo estilo de Copiar link).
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
    `<button type="button" class="copiar-link" ${attr} title="${esc(titulo)}">` +
    `Marca aleatória</button>`
  );
}
