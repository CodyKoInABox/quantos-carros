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

/**
 * Atribuição compacta de fonte + mês de competência para rodapé de cartão.
 * Aceita mês longo (`"outubro de 2026"`) ou curto (`"out/2026"` / `"2026-10"`).
 * Ex.: `"Fonte: SENATRAN • outubro de 2026"`.
 */
export function textoFonteCompetencia(mesReferencia: string): string {
  const bruto = mesReferencia.replace(/\s+/g, " ").trim();
  if (!bruto) return "Fonte: SENATRAN";

  const iso = /^(\d{4})-(\d{2})$/.exec(bruto);
  if (iso) {
    const meses = [
      "janeiro",
      "fevereiro",
      "março",
      "abril",
      "maio",
      "junho",
      "julho",
      "agosto",
      "setembro",
      "outubro",
      "novembro",
      "dezembro",
    ];
    const nome = meses[Number(iso[2]) - 1];
    if (nome) return `Fonte: SENATRAN • ${nome} de ${iso[1]}`;
  }

  return `Fonte: SENATRAN • ${bruto}`;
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
