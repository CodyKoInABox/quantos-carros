import type { ExpressionSpecification } from "maplibre-gl";

/** Escala de cores por quantis para dados muito assimétricos. */

/** Paleta sequencial "Blues" do ColorBrewer (segura para daltonismo), 7 classes. */
export const CORES_7 = [
  "#eff3ff",
  "#c6dbef",
  "#9ecae1",
  "#6baed6",
  "#4292c6",
  "#2171b5",
  "#084594",
];

export const COR_SEM_DADOS = "#e0e0e0";

/**
 * Limites internos das classes por quantis: devolve até `classes - 1` valores
 * crescentes e distintos. Com poucos valores distintos, pode haver menos classes.
 */
export function limitesQuantis(valores: number[], classes: number): number[] {
  const v = valores.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (v.length === 0 || classes < 2) return [];
  const limites: number[] = [];
  for (let i = 1; i < classes; i++) {
    const pos = (i * (v.length - 1)) / classes;
    const baixo = Math.floor(pos);
    const frac = pos - baixo;
    const a = v[baixo]!;
    const b = v[Math.min(baixo + 1, v.length - 1)]!;
    const q = a + (b - a) * frac;
    if (
      q > v[0]! &&
      (limites.length === 0 || q > limites[limites.length - 1]!)
    ) {
      limites.push(q);
    }
  }
  return limites;
}

/** Índice da classe de um valor: 0 para valor < limites[0], etc. */
export function classeDe(valor: number, limites: number[]): number {
  let i = 0;
  while (i < limites.length && valor >= limites[i]!) i++;
  return i;
}

/** Escolhe `n` cores distribuídas pela paleta. */
export function coresParaClasses(
  n: number,
  paleta: string[] = CORES_7,
): string[] {
  if (n <= 1) return [paleta[paleta.length - 1]!];
  return Array.from({ length: n }, (_, i) => {
    const idx = Math.round((i * (paleta.length - 1)) / (n - 1));
    return paleta[idx]!;
  });
}

export interface Faixa {
  cor: string;
  min: number;
  max: number;
}

/** Faixas [min, max] de cada classe, usando os valores observados. */
export function faixas(
  valores: number[],
  limites: number[],
  cores: string[],
): Faixa[] {
  const v = valores.filter((x) => Number.isFinite(x));
  const n = limites.length + 1;
  const resultado: Faixa[] = [];
  for (let i = 0; i < n; i++) {
    const naClasse = v.filter((x) => classeDe(x, limites) === i);
    if (naClasse.length === 0) continue;
    resultado.push({
      cor: cores[i]!,
      min: Math.min(...naClasse),
      max: Math.max(...naClasse),
    });
  }
  return resultado;
}

/**
 * Expressão MapLibre `step` que colore pelo valor guardado no feature-state `campo`.
 * Municípios sem valor ficam com COR_SEM_DADOS.
 */
export function expressaoCor(
  campo: string,
  limites: number[],
  cores: string[],
): ExpressionSpecification {
  const valor = ["coalesce", ["feature-state", campo], -1];
  const expr = ["step", valor, COR_SEM_DADOS, 0, cores[0]];
  limites.forEach((limite, i) => {
    expr.push(limite, cores[i + 1]);
  });
  return expr as ExpressionSpecification;
}

/**
 * Limites das classes para a seleção atual. Quando há muitos zeros (tipos raros),
 * o zero vira a primeira classe e as demais são quantis dos valores positivos;
 * assim o mapa não fica todo da mesma cor.
 */
export function limitesParaValores(
  valores: number[],
  classes: number,
): number[] {
  const v = valores.filter((x) => Number.isFinite(x));
  const zeros = v.filter((x) => x === 0).length;
  const positivos = v.filter((x) => x > 0);
  if (
    zeros > 0 &&
    zeros >= v.length / classes &&
    positivos.length > 0 &&
    classes >= 2
  ) {
    const menor = Math.min(...positivos);
    const resto = limitesQuantis(positivos, classes - 1).filter(
      (l) => l > menor,
    );
    return [menor, ...resto];
  }
  return limitesQuantis(v, classes);
}

/** Paleta divergente (vermelho = queda, azul = crescimento), segura para daltonismo. */
export const CORES_DIVERGENTE = [
  "#b2182b",
  "#ef8a62",
  "#fddbc7",
  "#d1e5f0",
  "#67a9cf",
  "#2166ac",
  "#053061",
];

/**
 * Limites fixos do crescimento em %: abaixo de 0 (queda), 0–25, 25–50, 50–100,
 * 100–150, 150–200 e 200 ou mais.
 */
export const LIMITES_CRESCIMENTO = [0, 25, 50, 100, 150, 200];

/**
 * Como `expressaoCor`, mas aceita valores negativos (crescimento negativo).
 * Só municípios sem valor no feature-state ficam cinza.
 */
export function expressaoCorComNegativos(
  campo: string,
  limites: number[],
  cores: string[],
): ExpressionSpecification {
  const passos: unknown[] = ["step", ["feature-state", campo], cores[0]];
  limites.forEach((limite, i) => {
    passos.push(limite, cores[i + 1]);
  });
  return [
    "case",
    ["==", ["feature-state", campo], null],
    COR_SEM_DADOS,
    passos,
  ] as unknown as ExpressionSpecification;
}
