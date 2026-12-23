/**
 * Sorteio puro de modelo para descoberta (#/ranking aba Modelos e #/modelo/…).
 */

import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
  eSemModeloInformado,
} from "./dados-mm";
import { esc } from "./html";

/** Mínimo de modelos válidos no recorte para o atalho de sorteio fazer sentido. */
export const MIN_MODELOS_SORTEIO = 2;

/** Entrada mínima para o sorteio: chave `marcaSlug/modeloSlug` e nome exibido. */
export interface ModeloParaSorteio {
  /** Chave no formato `marcaSlug/modeloSlug`. */
  chave: string;
  nome: string;
}

/**
 * Entrada genérica `"Sem modelo informado"` (slug na chave, nome canônico ou
 * nome composto `"Marca Sem modelo informado"` do ranking).
 */
export function eModeloGenericoParaSorteio(
  m: Pick<ModeloParaSorteio, "chave" | "nome">,
): boolean {
  const i = m.chave.lastIndexOf("/");
  const slug = (i < 0 ? m.chave : m.chave.slice(i + 1)).trim().toLowerCase();
  if (!slug || slug === SLUG_SEM_MODELO_INFORMADO) return true;
  return (
    eSemModeloInformado(m.nome) ||
    m.nome.endsWith(" " + NOME_SEM_MODELO_INFORMADO)
  );
}

/** Remove entradas {@link eModeloGenericoParaSorteio} da lista. */
export function modelosValidosParaSorteio<T extends ModeloParaSorteio>(
  modelos: readonly T[],
): T[] {
  return modelos.filter((m) => !eModeloGenericoParaSorteio(m));
}

/**
 * Sorteia um modelo da lista, sempre ignorando `"Sem modelo informado"`.
 * `aleatorio` (ou `rng`) deve devolver um número em `[0, 1)` (padrão
 * `Math.random`); valores fora disso são clampeados.
 * Com `excluirChave`, evita repetir esse modelo (`marcaSlug/modeloSlug`)
 * quando houver **mais de 1** opção válida; com um só elegível, permite
 * repetir.
 */
export function sortearModeloAleatorio<T extends ModeloParaSorteio>(
  modelos: readonly T[],
  excluirChave?: string,
  aleatorio: () => number = Math.random,
): T | null {
  let candidatos = modelosValidosParaSorteio(modelos);
  if (!candidatos.length) return null;

  if (excluirChave !== undefined && candidatos.length >= 2) {
    const filtrados = candidatos.filter((m) => m.chave !== excluirChave);
    if (filtrados.length) candidatos = filtrados;
  }

  let r = aleatorio();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;

  const i = Math.min(candidatos.length - 1, Math.floor(r * candidatos.length));
  return candidatos[i] ?? null;
}

/** Só exibe o atalho quando há pelo menos 2 modelos válidos no recorte. */
export function temModelosParaSortear(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_MODELOS_SORTEIO;
}

/**
 * Parte `marcaSlug/modeloSlug` em slugs. `null` se a chave for inválida.
 */
export function partesChaveModelo(
  chave: string,
): { marcaSlug: string; modeloSlug: string } | null {
  const i = chave.indexOf("/");
  if (i <= 0 || i === chave.length - 1) return null;
  const marcaSlug = chave.slice(0, i);
  const modeloSlug = chave.slice(i + 1);
  if (!marcaSlug || !modeloSlug || modeloSlug.includes("/")) return null;
  return { marcaSlug, modeloSlug };
}

/**
 * Botão discreto "Modelo aleatório" (mesmo estilo de Copiar link).
 * Devolve string vazia se `qtdModelosValidos` for menor que 2.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-rmm-modelo-aleatorio`).
 */
export function botaoModeloAleatorio(
  qtdModelosValidos: number,
  dataAttr: string,
  titulo = "Abrir um modelo aleatório",
): string {
  if (!temModelosParaSortear(qtdModelosValidos)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="copiar-link" ${attr}` +
    ` title="${esc(titulo)}" aria-label="${esc(titulo)}">` +
    `Modelo aleatório</button>`
  );
}
