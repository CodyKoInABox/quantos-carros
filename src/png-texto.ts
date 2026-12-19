/**
 * Helpers de texto compartilhados pelas exportações PNG (nomes de arquivo e
 * período curto), sem nenhuma dependência de Canvas. Ficam separados de
 * `exportar-mapa-png.ts` / `cartao-resumo-png.ts` para que módulos leves
 * (ex.: dados do cartão de ranking) possam usá-los sem carregar os geradores.
 */

/** "outubro de 2026" → "out/2026"; "dez/2013 → out/2026" fica como está. */
export function periodoCurto(nota: string): string {
  const m = /^([\p{L}]{3})[\p{L}]* de (\d{4})$/u.exec(nota.trim());
  return m ? `${m[1]!.toLowerCase()}/${m[2]}` : nota.trim();
}

/** Trecho de nome de arquivo: sem acentos, minúsculas, separado por hífens. */
export function slug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/%/g, " pct ")
    .replace(/→/g, " a ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** `quantos-carros-<slug>.png` (sem acentos). */
export function nomeArquivoCartao(...partes: string[]): string {
  const corpo = partes
    .map(slug)
    .filter((p) => p.length > 0)
    .join("-")
    .slice(0, 120)
    .replace(/-+$/g, "");
  return `quantos-carros-${corpo || "cartao"}.png`;
}
