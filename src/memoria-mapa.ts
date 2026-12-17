/**
 * Memória do último estado do mapa (query string), para os links "Voltar ao mapa" e
 * "Ver no mapa" quando a página atual é uma página por hash, cuja URL fica sem os
 * parâmetros do mapa. Módulo pequeno e sem dependências para evitar ciclos de importação.
 */

const PARAMETROS_MAPA = [
  "tipo",
  "metrica",
  "marca",
  "modelo",
  "dim",
  "valor",
  "mes",
  "comparar",
  "municipio",
  "uf",
  "regiao",
];

let buscaGuardada = "";

/** Diz se a query tem algum parâmetro do mapa. */
export function temParametrosMapa(busca: string): boolean {
  const p = new URLSearchParams(busca);
  return PARAMETROS_MAPA.some((k) => p.has(k));
}

/** Query só com os parâmetros do mapa, na ordem original. */
export function apenasParametrosMapa(busca: string): string {
  const saida = new URLSearchParams();
  for (const [k, v] of new URLSearchParams(busca))
    if (PARAMETROS_MAPA.includes(k)) saida.append(k, v);
  const s = saida.toString();
  return s ? `?${s}` : "";
}

/** Guarda a query do mapa (só a parte do mapa) para restaurar depois. */
export function guardarBuscaMapa(busca: string): void {
  buscaGuardada = apenasParametrosMapa(busca === "?" ? "" : busca);
}

/** Última query do mapa guardada ("" se nenhuma). */
export function buscaMapaGuardada(): string {
  return buscaGuardada;
}

/**
 * Query do mapa para montar links "Voltar ao mapa" / "Ver no mapa": a da URL
 * atual, se ela tiver parâmetros do mapa; senão, a última guardada.
 */
export function buscaMapaParaLinks(buscaAtual: string): string {
  const atual = buscaAtual === "?" ? "" : buscaAtual;
  return temParametrosMapa(atual) ? atual : buscaGuardada;
}
