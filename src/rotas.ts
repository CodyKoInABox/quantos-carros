/** Rotas por hash: funcionam no GitHub Pages sem servidor e podem ser compartilhadas. */

export type Rota = { pagina: "mapa" } | { pagina: "municipio"; codigo: string };

/** "São Paulo" → "sao-paulo". */
export function slugNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Lê o hash. Aceita "#/municipio/3550308" e "#/municipio/3550308-sao-paulo".
 * Qualquer outra coisa volta ao mapa.
 */
export function lerRota(hash: string): Rota {
  const m = /^#\/municipio\/(\d{7})(?:-[a-z0-9-]*)?\/?$/.exec(hash);
  return m ? { pagina: "municipio", codigo: m[1]! } : { pagina: "mapa" };
}

/** Hash da página do município, com slug legível quando o nome é conhecido. */
export function hashMunicipio(codigo: string, nome?: string): string {
  const slug = nome ? slugNome(nome) : "";
  return `#/municipio/${codigo}${slug ? `-${slug}` : ""}`;
}
