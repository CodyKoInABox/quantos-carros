/** Geografia dos municípios por posição nos arquivos de marca/modelo. Leve: usada pela camada de marca/modelo do mapa. */

import type { Dados } from "./dados";

/** Dados de cada município pela posição usada nos arquivos de marca (códigos ordenados). */
export interface Geografia {
  codigos: string[];
  nomes: string[];
  ufs: string[];
  populacao: number[];
  /** Frota total (arquivo por tipo) do mesmo município. */
  frota: number[];
}

export function montarGeografia(
  dados: Pick<Dados, "municipios" | "frota">,
): Geografia {
  const codigos = Object.keys(dados.municipios).sort();
  const iTotal = dados.frota.colunas.indexOf("TOTAL");
  return {
    codigos,
    nomes: codigos.map((c) => dados.municipios[c]!.nome),
    ufs: codigos.map((c) => dados.municipios[c]!.uf),
    populacao: codigos.map((c) => dados.municipios[c]!.populacao),
    frota: codigos.map((c) => dados.frota.municipios[c]?.[iTotal] ?? 0),
  };
}

/** Soma várias listas [posição, quantidade] (ex.: todos os modelos de uma marca). */
export function somarCidades(
  listas: [number, number][][],
): Map<number, number> {
  const out = new Map<number, number>();
  for (const l of listas)
    for (const [p, q] of l) out.set(p, (out.get(p) ?? 0) + q);
  return out;
}
