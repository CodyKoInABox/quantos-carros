/**
 * Sorteio puro de região para descoberta (#/regiao/…).
 */

import "./descoberta-aleatoria-moderno.css";

import { esc } from "./html";
import { hashRegiao } from "./rotas";

/** Ícone leve de sorteio (shuffle) — decorativo, oculto de leitores de tela. */
const ICONE_DESCOBERTA =
  '<svg class="descoberta-aleatoria-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';

/** Mínimo de regiões no recorte para o atalho de sorteio fazer sentido. */
export const MIN_REGIOES_SORTEIO = 2;

/** Entrada mínima para o sorteio: slug da região. */
export interface RegiaoParaSorteio {
  slug: string;
}

function normalizarSlug(slug: string): string {
  return slug.trim().toLowerCase();
}

/**
 * Sorteia uma região da lista e devolve o hash `#/regiao/<slug>` (via
 * {@link hashRegiao}). `rng` deve devolver um número em `[0, 1)` (padrão
 * `Math.random`); valores fora disso são clampeados. Com `excluirSlug`,
 * evita repetir essa região quando houver outra opção. Retorna `null` se
 * não houver candidatos (lista vazia ou só a região excluída).
 */
export function sortearRegiaoAleatoria(
  regioes: readonly RegiaoParaSorteio[] | readonly string[],
  excluirSlug?: string,
  rng: () => number = Math.random,
): string | null {
  if (!regioes.length) return null;

  const lista: RegiaoParaSorteio[] = regioes.map((r) =>
    typeof r === "string" ? { slug: r } : r,
  );

  let candidatos = lista;
  if (excluirSlug !== undefined) {
    const excluir = normalizarSlug(excluirSlug);
    const filtrados = lista.filter((r) => normalizarSlug(r.slug) !== excluir);
    if (!filtrados.length) return null;
    candidatos = filtrados;
  }

  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;

  const i = Math.min(candidatos.length - 1, Math.floor(r * candidatos.length));
  const escolhida = candidatos[i];
  if (!escolhida) return null;
  const slug = normalizarSlug(escolhida.slug);
  if (!slug) return null;
  return hashRegiao(slug);
}

/** Só exibe o atalho quando há pelo menos 2 regiões no recorte. */
export function temRegioesParaSortear(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_REGIOES_SORTEIO;
}

/**
 * Botão discreto "Região aleatória" (pílula secundária com ícone leve).
 * Devolve string vazia se `qtdRegioes` for menor que 2.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-lug-outra-regiao`).
 */
export function botaoRegiaoAleatoria(
  qtdRegioes: number,
  dataAttr: string,
  titulo = "Abrir uma região aleatória",
): string {
  if (!temRegioesParaSortear(qtdRegioes)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="copiar-link descoberta-aleatoria" ${attr}` +
    ` title="${esc(titulo)}" aria-label="${esc(titulo)}">` +
    `${ICONE_DESCOBERTA}<span>Região aleatória</span></button>`
  );
}
