/**
 * Sorteio puro de município para descoberta (destaques e página do município).
 */

/**
 * Sorteia um município da lista. `aleatorio` deve devolver um número em
 * `[0, 1)` (padrão `Math.random`); valores fora disso são clampeados.
 * Com `excluirCodigo`, evita repetir esse município quando houver outra opção.
 */
export function sortearMunicipioAleatorio<T extends { codigo: string }>(
  municipios: readonly T[],
  excluirCodigo?: string,
  aleatorio: () => number = Math.random,
): T | null {
  if (!municipios.length) return null;

  let candidatos = municipios;
  if (excluirCodigo !== undefined) {
    const filtrados = municipios.filter((m) => m.codigo !== excluirCodigo);
    if (!filtrados.length) return null;
    candidatos = filtrados;
  }

  let r = aleatorio();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;

  const i = Math.min(candidatos.length - 1, Math.floor(r * candidatos.length));
  return candidatos[i] ?? null;
}
