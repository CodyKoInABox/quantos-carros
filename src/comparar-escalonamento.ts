/**
 * Links contextuais de escalonamento entre abas do comparador:
 * municípios → estados, estados → regiões / capitais, modelos → marcas,
 * marcas → modelos líderes, regiões → estados líderes.
 * Contas puras (sem DOM).
 */

import { hashComparar } from "./comparar";
import { topModelosDaMarcaComparar } from "./comparar-mm";
import { comModeloNoHash } from "./dados-mm";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import type { Municipios } from "./dados";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import { CAPITAIS, regiaoDaUf, regiaoPorSlug } from "./regiao-estado";
import "./comparar-ux-moderno.css";

export interface LinkEscalonamento {
  href: string;
  rotulo: string;
}

/** Deduplica preservando a ordem da primeira ocorrência. */
function unicosOrdem<T>(itens: readonly T[], chave: (item: T) => string): T[] {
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
 * Estados → capitais: códigos IBGE das capitais (2 ou 3), ordem da seleção.
 * Usa {@link CAPITAIS}; omite UF sem capital no mapa ou sem município no
 * dataset (fixture incompleta). Retorna `null` com menos de 2 estados ou
 * menos de 2 capitais distintas resolvidas.
 */
export function linkCompararCapitaisDosEstados(
  estados: readonly { uf: string }[],
  municipios: Municipios,
): LinkEscalonamento | null {
  if (estados.length < 2) return null;
  const capitais: { codigo: string; nome: string }[] = [];
  for (const e of estados) {
    const uf = e.uf.trim().toUpperCase();
    if (!uf) continue;
    const codigo = CAPITAIS[uf];
    if (!codigo) continue;
    const mun = municipios[codigo];
    if (!mun) continue;
    if (capitais.some((c) => c.codigo === codigo)) continue;
    capitais.push({ codigo, nome: mun.nome });
  }
  if (capitais.length < 2) return null;
  const lista = capitais.slice(0, 3);
  return {
    href: hashComparar(lista.map((c) => c.codigo)),
    rotulo: `Comparar as capitais (${lista.map((c) => c.nome).join(" × ")})`,
  };
}

/**
 * Marcas → modelos líderes: modelo real mais comum de cada marca (2 ou 3),
 * ordem da seleção. Sempre exclui `"Sem modelo informado"` via
 * {@link topModelosDaMarcaComparar} com `comModelo: true`.
 * Preserva `?com_modelo=1` no hash de destino quando `opcoes.comModelo`.
 * Retorna `null` com menos de 2 marcas ou menos de 2 modelos líderes distintos.
 */
export function linkCompararModelosLideresDasMarcas(
  marcas: readonly { marca: number; marcaSlug: string }[],
  indice: Pick<IndiceMM, "modelos">,
  opcoes: { comModelo?: boolean } = {},
): LinkEscalonamento | null {
  if (marcas.length < 2) return null;
  const marcasUnicas = unicosOrdem(
    marcas
      .map((m) => ({
        id: m.marca,
        slug: m.marcaSlug.trim().toLowerCase(),
      }))
      .filter((m) => m.slug && Number.isFinite(m.id)),
    (m) => m.slug,
  );
  if (marcasUnicas.length < 2) return null;

  const lideres: { chave: string; nome: string }[] = [];
  for (const marca of marcasUnicas.slice(0, 3)) {
    const top = topModelosDaMarcaComparar(indice, marca.id, 1, true)[0];
    if (!top) continue;
    const chave = `${marca.slug}/${top.slug}`;
    if (lideres.some((l) => l.chave === chave)) continue;
    lideres.push({ chave, nome: top.nome });
  }
  if (lideres.length < 2) return null;

  const hrefBase = hashCompararMM(
    "modelos",
    lideres.map((l) => l.chave),
  );
  // Round-trip: na aba modelos o atalho inverso lê `?com_modelo=1` do hash.
  const href = comModeloNoHash(hrefBase, opcoes.comModelo === true);
  return {
    href,
    rotulo: `Comparar modelos líderes (${lideres.map((l) => l.nome).join(" × ")})`,
  };
}

/**
 * Regiões → estados líderes: UF de maior frota total de cada região (2 ou 3),
 * ordem da seleção. `estados` é a lista/agregado por UF (`total` = frota);
 * totais do mesmo UF são somados. Omite região sem UF no agregado. Deduplica
 * UFs. Retorna `null` com menos de 2 regiões ou menos de 2 UFs distintas.
 */
export function linkCompararEstadosLideresDasRegioes(
  regioes: readonly { slug: string }[],
  estados: readonly { uf: string; total: number }[],
): LinkEscalonamento | null {
  if (regioes.length < 2) return null;

  const totais = new Map<string, number>();
  for (const e of estados) {
    const uf = e.uf.trim().toUpperCase();
    if (!uf || !Number.isFinite(e.total)) continue;
    totais.set(uf, (totais.get(uf) ?? 0) + e.total);
  }
  if (totais.size === 0) return null;

  const regioesUnicas = unicosOrdem(
    regioes.map((r) => r.slug.trim().toLowerCase()).filter(Boolean),
    (s) => s,
  );
  if (regioesUnicas.length < 2) return null;

  const lideres: string[] = [];
  for (const slug of regioesUnicas.slice(0, 3)) {
    const info = regiaoPorSlug(slug);
    if (!info) continue;
    let melhor: string | null = null;
    let melhorTotal = -Infinity;
    for (const uf of info.ufs) {
      if (!totais.has(uf)) continue;
      const t = totais.get(uf)!;
      if (t > melhorTotal) {
        melhorTotal = t;
        melhor = uf;
      }
    }
    if (!melhor) continue;
    if (lideres.includes(melhor)) continue;
    lideres.push(melhor);
  }
  if (lideres.length < 2) return null;

  return {
    href: hashCompararEstados(lideres),
    rotulo: `Comparar estados líderes (${lideres.join(" × ")})`,
  };
}

/**
 * Âncora discreta para a barra de ações (`.cmp-voltar`), ou string vazia.
 * Sem separador — quem monta a barra acrescenta ` · ` como nos demais atalhos.
 */
export function htmlAtalhoEscalonamento(
  link: LinkEscalonamento | null,
): string {
  if (!link) return "";
  return (
    `<a class="cmp-escalonar cmp-ux-escalonar" href="${esc(link.href)}">` +
    `${esc(link.rotulo)}</a>`
  );
}
