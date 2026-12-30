/**
 * Sorteio puro de estado (UF) para descoberta (#/ranking/estados e #/estado/…).
 */

import "./descoberta-aleatoria-moderno.css";

import { esc } from "./html";
import { hashEstado } from "./rotas";

/** Ícone leve de sorteio (shuffle) — decorativo, oculto de leitores de tela. */
const ICONE_DESCOBERTA =
  '<svg class="descoberta-aleatoria-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';

/** Mínimo de estados no recorte para o atalho de sorteio fazer sentido. */
export const MIN_ESTADOS_SORTEIO = 2;

/** Entrada mínima para o sorteio: sigla da UF. */
export interface EstadoParaSorteio {
  uf: string;
}

function normalizarUf(uf: string): string {
  return uf.trim().toUpperCase();
}

/**
 * Sorteia um estado da lista e devolve o hash `#/estado/<UF>` (via
 * {@link hashEstado}). `rng` (ou `aleatorio`) deve devolver um número em
 * `[0, 1)` (padrão `Math.random`); valores fora disso são clampeados.
 * Com `excluirUf`, evita repetir essa UF quando houver **mais de 1**
 * candidato; com um só elegível, permite repetir. Retorna `null` se a
 * lista estiver vazia.
 */
export function sortearEstadoAleatorio(
  estados: readonly EstadoParaSorteio[] | readonly string[],
  excluirUf?: string,
  rng: () => number = Math.random,
): string | null {
  if (!estados.length) return null;

  const lista: EstadoParaSorteio[] = estados.map((e) =>
    typeof e === "string" ? { uf: e } : e,
  );

  let candidatos = [...lista];
  if (excluirUf !== undefined && candidatos.length >= 2) {
    const excluir = normalizarUf(excluirUf);
    const filtrados = candidatos.filter((e) => normalizarUf(e.uf) !== excluir);
    if (filtrados.length) candidatos = filtrados;
  }

  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;

  const i = Math.min(candidatos.length - 1, Math.floor(r * candidatos.length));
  const escolhido = candidatos[i];
  if (!escolhido) return null;
  const uf = normalizarUf(escolhido.uf);
  if (!uf) return null;
  return hashEstado(uf);
}

/** Só exibe o atalho quando há pelo menos 2 estados no recorte. */
export function temEstadosParaSortear(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ESTADOS_SORTEIO;
}

/**
 * Botão discreto "Estado aleatório" (pílula secundária com ícone leve).
 * Devolve string vazia se `qtdEstados` for menor que 2.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-re-estado-aleatorio`).
 */
export function botaoEstadoAleatorio(
  qtdEstados: number,
  dataAttr: string,
  titulo = "Abrir um estado aleatório",
): string {
  if (!temEstadosParaSortear(qtdEstados)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="copiar-link descoberta-aleatoria" ${attr}` +
    ` title="${esc(titulo)}" aria-label="${esc(titulo)}">` +
    `${ICONE_DESCOBERTA}<span>Estado aleatório</span></button>`
  );
}
