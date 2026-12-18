/**
 * Links contextuais de escalonamento entre abas do comparador:
 * municípios → estados, estados → regiões, modelos → marcas.
 * Contas puras (sem DOM).
 */

import { esc } from "./html";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import { regiaoDaUf } from "./regiao-estado";

export interface LinkEscalonamento {
  href: string;
  rotulo: string;
}

/** Deduplica preservando a ordem da primeira ocorrência. */
function unicosOrdem<T>(
  itens: readonly T[],
  chave: (item: T) => string,
): T[] {
  const vistos = new Set<string>();
  const out: T[] = [];
  for (const item of itens) {
    const k = chave(item);
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    out.push(item);
  }
  return out;
}

/**
 * Municípios → estados: UFs distintas (2 ou 3), ordem da seleção.
 * Retorna `null` se houver menos de 2 municípios ou só 1 UF distinta.
 */
export function linkCompararEstadosDosMunicipios(
  municipios: readonly { uf: string }[],
): LinkEscalonamento | null {
  if (municipios.length < 2) return null;
  const ufs = unicosOrdem(
    municipios.map((m) => m.uf.trim().toUpperCase()).filter(Boolean),
    (u) => u,
  );
  if (ufs.length < 2) return null;
  const lista = ufs.slice(0, 3);
  return {
    href: hashCompararEstados(lista),
    rotulo: `Comparar os estados (${lista.join(" × ")})`,
  };
}

/**
 * Estados → regiões: regiões distintas (2 ou 3), ordem da seleção.
 * Retorna `null` se houver menos de 2 estados ou só 1 região distinta.
 */
export function linkCompararRegioesDosEstados(
  estados: readonly { uf: string }[],
): LinkEscalonamento | null {
  if (estados.length < 2) return null;
  const regioes: { slug: string; nome: string }[] = [];
  for (const e of estados) {
    const r = regiaoDaUf(e.uf);
    if (!r) continue;
    if (regioes.some((x) => x.slug === r.slug)) continue;
    regioes.push({ slug: r.slug, nome: r.nome });
  }
  if (regioes.length < 2) return null;
  const lista = regioes.slice(0, 3);
  return {
    href: hashCompararRegioes(lista.map((r) => r.slug)),
    rotulo: `Comparar as regiões (${lista.map((r) => r.nome).join(" × ")})`,
  };
}

/**
 * Modelos → marcas: marcas distintas (2 ou 3), ordem da seleção.
 * Preserva `?com_modelo=1` quando `opcoes.comModelo` é verdadeiro.
 * Retorna `null` se houver menos de 2 modelos ou só 1 marca distinta.
 */
export function linkCompararMarcasDosModelos(
  modelos: readonly { marcaSlug: string; marcaNome: string }[],
  opcoes: { comModelo?: boolean } = {},
): LinkEscalonamento | null {
  if (modelos.length < 2) return null;
  const marcas = unicosOrdem(
    modelos
      .map((m) => ({
        slug: m.marcaSlug.trim().toLowerCase(),
        nome: m.marcaNome.trim(),
      }))
      .filter((m) => m.slug && m.nome),
    (m) => m.slug,
  );
  if (marcas.length < 2) return null;
  const lista = marcas.slice(0, 3);
  return {
    href: hashCompararMM(
      "marcas",
      lista.map((m) => m.slug),
      { comModelo: opcoes.comModelo === true },
    ),
    rotulo: `Comparar as marcas (${lista.map((m) => m.nome).join(" × ")})`,
  };
}

/**
 * Trecho para a barra de ações do comparador (` · <a>…</a>`), ou string vazia.
 * Link textual discreto (sem pill), alinhado ao restante de `.cmp-voltar`.
 */
export function htmlAtalhoEscalonamento(
  link: LinkEscalonamento | null,
): string {
  if (!link) return "";
  return (
    ` · <a class="cmp-escalonar" href="${esc(link.href)}">${esc(link.rotulo)}</a>`
  );
}
