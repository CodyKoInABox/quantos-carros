/**
 * Busca natural na listagem de marcas (`#/ranking?tipo=marcas`):
 * plurais pt-BR (`ferraris` → `ferrari`) e prefixos comuns
 * (`"quantas ferraris"`, `"carros da volkswagen"`).
 * Usa só `normalizar` de `busca.ts` — sem alterar o índice global.
 */

import { normalizar } from "./busca";

/**
 * Prefixos de frase natural (já normalizados) removidos do início da consulta.
 * Ordem: mais específicos primeiro.
 */
const PREFIXOS_CONSULTA_MARCA: readonly string[] = [
  "quantas ",
  "quantos ",
  "carros da ",
  "carros do ",
  "carros de ",
  "motos da ",
  "motos do ",
  "motos de ",
  "veiculos da ",
  "veiculos do ",
  "veiculos de ",
  "marca ",
  "marcas ",
];

/** Tokens de ruído entre o prefixo e o nome da marca. */
const RUIDO_TOKEN_MARCA = new Set([
  "a",
  "as",
  "o",
  "os",
  "da",
  "das",
  "de",
  "do",
  "dos",
  "e",
  "ou",
  "um",
  "uma",
  "uns",
  "umas",
  "carro",
  "carros",
  "moto",
  "motos",
  "veiculo",
  "veiculos",
  "marca",
  "marcas",
  "quantas",
  "quantos",
]);

/**
 * Remove prefixos naturais repetidamente e devolve o núcleo da consulta
 * (já normalizado). Ex.: `"Quantas Ferraris"` → `"ferraris"`,
 * `"carros da volkswagen"` → `"volkswagen"`.
 */
export function limparPrefixosConsultaMarca(consulta: string): string {
  let q = normalizar(consulta);
  if (!q) return "";
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const p of PREFIXOS_CONSULTA_MARCA) {
      if (q.startsWith(p)) {
        q = q.slice(p.length).trim();
        mudou = true;
        break;
      }
    }
  }
  return q;
}

/**
 * Formas candidatas de um token (original + singularizações leves pt-BR).
 * Cobre `ferraris`/`ferrari`, `bmws`/`bmw`, `porsches`/`porsche`,
 * `lamborghinis`/`lamborghini`.
 */
export function formasTokenMarca(token: string): string[] {
  const t = normalizar(token);
  if (!t) return [];
  const out = new Set<string>([t]);
  if (t.length > 2 && t.endsWith("s")) out.add(t.slice(0, -1));
  if (t.length > 3 && t.endsWith("es")) out.add(t.slice(0, -2));
  if (t.length > 3 && t.endsWith("is") && !t.endsWith("ais")) {
    // lamborghinis → lamborghini (só tira o "s")
    out.add(t.slice(0, -1));
  }
  return [...out];
}

/**
 * Tokens úteis da consulta de marca: limpa prefixos, descarta ruído e
 * expande plurais. Consulta vazia → `[]`.
 */
export function tokensConsultaMarca(consulta: string): string[] {
  const limpo = limparPrefixosConsultaMarca(consulta);
  if (!limpo) return [];
  const brutos = limpo.split(" ").filter(Boolean);
  const uteis = brutos.filter((t) => !RUIDO_TOKEN_MARCA.has(t));
  const base = uteis.length > 0 ? uteis : brutos;
  // Um token por palavra de entrada; o match tenta todas as formas.
  return base;
}

/** O token casa com o nome normalizado (substring em qualquer forma). */
export function tokenCasaComNomeMarca(
  token: string,
  nomeNorm: string,
): boolean {
  for (const f of formasTokenMarca(token)) {
    if (!f) continue;
    if (nomeNorm.includes(f)) return true;
  }
  return false;
}

/**
 * A consulta natural casa com o nome da marca/modelo.
 * Plurais e prefixos são tratados; vários tokens exigem que todos casem
 * (como em `filtrarLinhasRankingMM`).
 */
export function consultaCasaComNomeMarca(
  consulta: string,
  nome: string,
): boolean {
  const tokens = tokensConsultaMarca(consulta);
  if (!tokens.length) return true;
  const alvo = normalizar(nome);
  if (!alvo) return false;
  // Frase inteira (já sem prefixo) como substring — cobre "volkswagen".
  const limpo = limparPrefixosConsultaMarca(consulta);
  if (limpo && alvo.includes(limpo)) return true;
  // Também tenta a frase com singularização do último token.
  if (tokens.length === 1) {
    return tokenCasaComNomeMarca(tokens[0]!, alvo);
  }
  return tokens.every((t) => tokenCasaComNomeMarca(t, alvo));
}
