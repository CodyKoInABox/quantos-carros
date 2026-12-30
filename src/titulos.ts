/** Título da aba do navegador, no formato "<página> – Quantos Carros". */

export const NOME_SITE = "Quantos Carros";

/** Mapa inicial — intenção de busca natural (espelha `seo-metadados`). */
export const TITULO_MAPA =
  "Quantos carros tem no Brasil? Frota por cidade – Quantos Carros";

/** Junta as partes com " – " e acrescenta o nome do site. */
export function tituloPagina(...partes: (string | null | undefined)[]): string {
  const limpas = partes
    .map((p) => (p ?? "").trim())
    .filter((p) => p.length > 0);
  return [...limpas, NOME_SITE].join(" – ");
}

export function tituloMunicipio(nome: string, uf: string): string {
  return tituloPagina(`${nome} (${uf})`);
}
