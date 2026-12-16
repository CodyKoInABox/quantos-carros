/** Busca de municípios por nome, sem diferenciar acentos nem maiúsculas. */

import type { Municipios } from "./dados";

export interface ItemBusca {
  codigo: string;
  nome: string;
  uf: string;
  /** Nome normalizado, calculado uma vez. */
  chave: string;
}

/** Minúsculas, sem acentos e com espaços simples: "São  Paulo" → "sao paulo". */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Monta o índice de busca a partir de municipios.json. */
export function criarIndice(municipios: Municipios): ItemBusca[] {
  return Object.entries(municipios).map(([codigo, m]) => ({
    codigo,
    nome: m.nome,
    uf: m.uf,
    chave: normalizar(m.nome),
  }));
}

/**
 * Busca municípios cujo nome contém a consulta.
 * Ordem: nome igual, nome começa com a consulta, alguma palavra começa com a
 * consulta, resto. Empates: ordem alfabética.
 */
export function buscar(
  indice: ItemBusca[],
  consulta: string,
  limite = 8,
): ItemBusca[] {
  const q = normalizar(consulta);
  if (!q) return [];
  const achados: { item: ItemBusca; nota: number }[] = [];
  for (const item of indice) {
    const i = item.chave.indexOf(q);
    if (i < 0) continue;
    const nota =
      item.chave === q ? 0 : i === 0 ? 1 : item.chave[i - 1] === " " ? 2 : 3;
    achados.push({ item, nota });
  }
  achados.sort(
    (a, b) =>
      a.nota - b.nota || a.item.chave.localeCompare(b.item.chave, "pt-BR"),
  );
  return achados.slice(0, limite).map((a) => a.item);
}

/**
 * Próximo índice ativo ao navegar com as setas. -1 = nenhum.
 * Desce de -1 para 0; sobe de 0 para o último (circular).
 */
export function moverAtivo(
  atual: number,
  direcao: 1 | -1,
  total: number,
): number {
  if (total <= 0) return -1;
  if (atual < 0) return direcao === 1 ? 0 : total - 1;
  return (atual + direcao + total) % total;
}
