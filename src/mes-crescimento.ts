/**
 * Mês base do mapa de crescimento (primeiro recorte da série histórica).
 *
 * Fica separado de `destaques.ts` / `presets-mapa.ts` para o chunk inicial
 * e a ponte Ranking ↔ Mapa não puxarem o catálogo pesado de presets.
 *
 * Sem imports de valor — leaf do chunk inicial (ver `bundle-inicial.test.ts`).
 * CSS de badges de alta/queda: `municipio-evolucao-ux-moderno.css`.
 */

import "./municipio-evolucao-ux-moderno.css";

export const MES_COMPARAR_CRESCIMENTO = "2013-12";

/** Alias usado pelos presets do mapa e por `ranking-para-mapa`. */
export const MES_CRESCIMENTO_PRESET = MES_COMPARAR_CRESCIMENTO;

/** Categoria de combustível do mapa para elétricos/híbridos. */
export const SLUG_ELETRICO_PRESET = "eletrico";

/** Ano civil do mês base (derivado de `MES_COMPARAR_CRESCIMENTO`). */
export const ANO_BASE_CRESCIMENTO = Number.parseInt(
  MES_COMPARAR_CRESCIMENTO.slice(0, 4),
  10,
);

/** Placeholder limpo quando o crescimento não é finito (evita NaN/∞/-0). */
export const CRESCIMENTO_VAZIO = "–";

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Aceita só números finitos; normaliza `-0` → `0`.
 * Leaf puro — não importa `format.ts` (chunk inicial).
 */
export function numeroCrescimentoFinito(
  valor: number | null | undefined,
): number | null {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) {
    return null;
  }
  return Object.is(valor, -0) ? 0 : valor;
}

export type DirecaoCrescimento = "sobe" | "desce" | "estavel" | "indefinido";

/** Direção do crescimento para classes CSS / texto além da cor. */
export function direcaoCrescimento(
  pct: number | null | undefined,
): DirecaoCrescimento {
  const n = numeroCrescimentoFinito(pct);
  if (n === null) return "indefinido";
  if (n > 0) return "sobe";
  if (n < 0) return "desce";
  return "estavel";
}

/**
 * Símbolo tipográfico da direção (além da cor — daltonismo / leitores).
 * Vazio quando indefinido.
 */
export function simboloDirecaoCrescimento(dir: DirecaoCrescimento): string {
  if (dir === "sobe") return "▲";
  if (dir === "desce") return "▼";
  if (dir === "estavel") return "=";
  return "";
}

/** Texto sr-only além da cor (alta / baixa / estável). */
export function rotuloSrDirecaoCrescimento(dir: DirecaoCrescimento): string {
  if (dir === "sobe") return " (alta)";
  if (dir === "desce") return " (baixa)";
  if (dir === "estavel") return " (estável)";
  return "";
}

/**
 * Percentual de crescimento com sinal tipográfico (+/−), uma casa.
 * Nunca devolve "NaN", "Infinity", "∞" ou "-0".
 */
export function formatarCrescimentoPct(pct: number | null | undefined): string {
  const n = numeroCrescimentoFinito(pct);
  if (n === null) return CRESCIMENTO_VAZIO;
  const sinal = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sinal}${pct1.format(Math.abs(n))}%`;
}

/**
 * Badge discreta de variação percentual (alta/queda) com símbolo + sr-only.
 * Texto vem de `formatarCrescimentoPct` (só dígitos / sinal / %) — sem XSS.
 */
export function htmlBadgeCrescimento(pct: number | null | undefined): string {
  const dir = direcaoCrescimento(pct);
  const texto = formatarCrescimentoPct(pct);
  const sim = simboloDirecaoCrescimento(dir);
  const sr = rotuloSrDirecaoCrescimento(dir);
  const cls = dir === "sobe" ? " sobe" : dir === "desce" ? " desce" : "";
  return (
    `<span class="meu-var-badge${cls}" data-direcao="${dir}">` +
    (sim
      ? `<span class="meu-var-simbolo" aria-hidden="true">${sim}</span>`
      : "") +
    `<span class="meu-var-texto">${texto}</span>` +
    (sr ? `<span class="sr-only">${sr}</span>` : "") +
    `</span>`
  );
}

/**
 * Rótulo enxuto do mapa: "Crescimento desde dez/2013".
 * Aceita `AAAA-MM`; valores inválidos caem em "Crescimento".
 */
export function rotuloCrescimentoDesde(
  mesDe: string = MES_COMPARAR_CRESCIMENTO,
): string {
  const m = /^(\d{4})-(\d{2})$/.exec(mesDe);
  if (!m) return "Crescimento";
  const curto = MESES_CURTOS[Number(m[2]) - 1];
  if (!curto) return "Crescimento";
  return `Crescimento desde ${curto}/${m[1]}`;
}

/**
 * Intervalo curto "dez/2013 → out/2026" (ou só o início se faltar o fim).
 */
export function rotuloPeriodoCrescimento(
  mesDe: string = MES_COMPARAR_CRESCIMENTO,
  mesPara?: string | null,
): string {
  const curto = (mes: string): string | null => {
    const m = /^(\d{4})-(\d{2})$/.exec(mes);
    if (!m) return null;
    const nome = MESES_CURTOS[Number(m[2]) - 1];
    return nome ? `${nome}/${m[1]}` : null;
  };
  const de = curto(mesDe);
  if (!de) return CRESCIMENTO_VAZIO;
  if (!mesPara) return de;
  const para = curto(mesPara);
  return para ? `${de} → ${para}` : de;
}
