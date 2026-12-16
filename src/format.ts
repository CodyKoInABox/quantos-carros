const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** Formata um número inteiro no padrão brasileiro (ex.: 1234567 → "1.234.567"). */
export function formatarInteiro(valor: number): string {
  return inteiro.format(valor);
}
