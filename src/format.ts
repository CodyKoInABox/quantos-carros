/** Placeholder limpo quando o valor não é finito (evita "NaN", "∞", "-0"). */
export const FORMAT_VAZIO = "–";

const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const decimal2 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const decimal1Fixo = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const umaCasa = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const ateTresCasas = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 3,
});

/**
 * Aceita só números finitos; normaliza `-0` → `0`.
 * `null`/`undefined`/`NaN`/`±Infinity` → `null`.
 */
export function numeroFinito(valor: number | null | undefined): number | null {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) {
    return null;
  }
  // Object.is: `-0 === 0` é true, mas Intl formata `-0` como "-0".
  return Object.is(valor, -0) ? 0 : valor;
}

/** Formata um número inteiro no padrão brasileiro (ex.: 1234567 → "1.234.567"). */
export function formatarInteiro(valor: number | null | undefined): string {
  const n = numeroFinito(valor);
  if (n === null) return FORMAT_VAZIO;
  return inteiro.format(n);
}

/** Formata com duas casas decimais (ex.: 0.5 → "0,50"). */
export function formatarDecimal(valor: number | null | undefined): string {
  const n = numeroFinito(valor);
  if (n === null) return FORMAT_VAZIO;
  return decimal2.format(n);
}

/** Formata de forma compacta para a legenda (ex.: 12345 → "12,3 mil"). */
export function formatarCompacto(valor: number | null | undefined): string {
  const n = numeroFinito(valor);
  if (n === null) return FORMAT_VAZIO;
  return n < 1000 ? inteiro.format(n) : compacto.format(n);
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
  const v = numeroFinito(veiculos);
  const p = numeroFinito(populacao);
  if (v === null || p === null || p <= 0) return null;
  return v / p;
}

/**
 * Valor por 1.000 habitantes: até três casas decimais abaixo de 1 (tipos raros),
 * uma casa abaixo de 100 e inteiro a partir de 100 (ex.: 0,023; 12,3; 1.043).
 */
export function formatarPorMil(valor: number | null | undefined): string {
  const n = numeroFinito(valor);
  if (n === null) return FORMAT_VAZIO;
  if (n > 0 && n < 0.0005) return "< 0,001";
  if (n > 0 && n < 1) return ateTresCasas.format(n);
  return n < 100 ? umaCasa.format(n) : inteiro.format(n);
}

/**
 * Percentual de participação 0–100 em pt-BR (1 ou 2 casas).
 * Frações positivas abaixo da casa decimal exibida viram "< 0,1%" / "< 0,01%"
 * (evita "0,0%" / "0,00%" falso); zero real permanece "0,0%" / "0,00%";
 * nulos/não finitos → "–". O texto já inclui "%"; não concatenar outro.
 * Não use para variações com sinal — veja `formatarVariacaoPct`.
 */
export function formatarPct(
  valor: number | null | undefined,
  casas: 1 | 2 = 1,
): string {
  const n = numeroFinito(valor);
  if (n === null) return FORMAT_VAZIO;
  if (n === 0) return casas === 1 ? "0,0%" : "0,00%";
  const limiar = casas === 1 ? 0.1 : 0.01;
  if (n > 0 && n < limiar) return casas === 1 ? "< 0,1%" : "< 0,01%";
  const fmt = casas === 1 ? decimal1Fixo : decimal2;
  return `${fmt.format(n)}%`;
}

/**
 * Percentual sem sinal, uma casa fixa (ex.: 12,3% · 0,0% · "< 0,1%").
 * Valores nulos/não finitos → "–".
 */
export function formatarPercentual(valor: number | null | undefined): string {
  return formatarPct(valor, 1);
}

/**
 * Variação percentual com sinal tipográfico: "+2,30%" / "−1,40%" / "0,00%".
 * "–" quando não dá para calcular (duas casas, contrato estável com o placar).
 */
export function formatarVariacaoPct(p: number | null | undefined): string {
  const n = numeroFinito(p);
  if (n === null) return FORMAT_VAZIO;
  const sinal = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sinal}${decimal2.format(Math.abs(n))}%`;
}

/**
 * Contagem com pluralização natural em pt-BR.
 * Ex.: `formatarContagem(1, "veículo", "veículos")` → "1 veículo";
 * `formatarContagem(5570, "município", "municípios")` → "5.570 municípios".
 */
export function formatarContagem(
  valor: number | null | undefined,
  singular: string,
  plural: string,
): string {
  const n = numeroFinito(valor);
  if (n === null) return FORMAT_VAZIO;
  const rotulo = n === 1 ? singular : plural;
  return `${formatarInteiro(n)} ${rotulo}`;
}

/**
 * Nota do rodapé sobre veículos sem município no mapa.
 * Concordância real: "1 veículo … não aparece" / "4 veículos … não aparecem".
 * Retorna string vazia quando `n` ≤ 0 ou não é finito.
 */
export function notaVeiculosSemMunicipioMapa(
  valor: number | null | undefined,
): string {
  const n = numeroFinito(valor);
  if (n === null || n <= 0) return "";
  const contagem = formatarContagem(n, "veículo", "veículos");
  const verbo = n === 1 ? "não aparece" : "não aparecem";
  return ` ${contagem} sem município informado ${verbo} no mapa.`;
}
