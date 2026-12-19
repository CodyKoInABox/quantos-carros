const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const decimal2 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Formata um número inteiro no padrão brasileiro (ex.: 1234567 → "1.234.567"). */
export function formatarInteiro(valor: number): string {
  return inteiro.format(valor);
}

/** Formata com duas casas decimais (ex.: 0.5 → "0,50"). */
export function formatarDecimal(valor: number): string {
  return decimal2.format(valor);
}

/** Formata de forma compacta para a legenda (ex.: 12345 → "12,3 mil"). */
export function formatarCompacto(valor: number): string {
  return valor < 1000 ? inteiro.format(valor) : compacto.format(valor);
}

const MESES = [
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

/** "2026-10" → "outubro de 2026". */
export function formatarMes(mes: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(mes);
  const nome = m ? MESES[Number(m[2]) - 1] : undefined;
  if (!m || !nome) throw new Error(`Mês inválido: ${mes}`);
  return `${nome} de ${m[1]}`;
}

/** Data ISO ("2026-11-23T15:22:00+00:00") → "23/11/2026" no horário de Brasília. */
export function formatarData(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`Data inválida: ${iso}`);
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

/** Veículos por habitante; null se a população for desconhecida ou zero. */
export function porHabitante(
  veiculos: number,
  populacao: number | undefined,
): number | null {
  if (!populacao || populacao <= 0) return null;
  return veiculos / populacao;
}

const umaCasa = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const ateTresCasas = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 3,
});

/**
 * Valor por 1.000 habitantes: até três casas decimais abaixo de 1 (tipos raros),
 * uma casa abaixo de 100 e inteiro a partir de 100 (ex.: 0,023; 12,3; 1.043).
 */
export function formatarPorMil(valor: number): string {
  if (valor > 0 && valor < 0.0005) return "< 0,001";
  if (valor > 0 && valor < 1) return ateTresCasas.format(valor);
  return valor < 100 ? umaCasa.format(valor) : inteiro.format(valor);
}

/** "+12,3%" / "−4,0%"; "–" quando não dá para calcular. */
export function formatarVariacaoPct(p: number | null | undefined): string {
  if (p === null || p === undefined || !Number.isFinite(p)) return "–";
  const sinal = p > 0 ? "+" : p < 0 ? "−" : "";
  return `${sinal}${formatarDecimal(Math.abs(p))}%`;
}
