/**
 * Lógica pura do estado visual do mapa via feature-state: foco (contorno),
 * foraFoco (esmaecer fora do recorte) e cache de valores do indicador.
 * Separada de `mapa.ts` para testar diffs sem MapLibre.
 */

/** Diff do município com contorno de foco (um de cada vez). */
export function diffFoco(
  anterior: string | null,
  novo: string | null,
): { limpar: string | null; setar: string | null } {
  if (anterior === novo) return { limpar: null, setar: null };
  return { limpar: anterior, setar: novo };
}

/**
 * Municípios que devem ficar esmaecidos: todos os IDs menos os do recorte.
 * `dentro === null` → nenhum esmaecido (Brasil todo ou foco em um município).
 */
export function idsForaFoco(
  todosIds: readonly string[],
  dentro: ReadonlySet<string> | null,
): Set<string> {
  if (!dentro) return new Set();
  const fora = new Set<string>();
  for (const id of todosIds) {
    if (!dentro.has(id)) fora.add(id);
  }
  return fora;
}

/**
 * Diff entre o conjunto atual de `foraFoco` e o desejado.
 * Só devolve IDs cujo estado realmente muda.
 */
export function diffForaFoco(
  anterior: ReadonlySet<string>,
  novo: ReadonlySet<string>,
): { adicionar: string[]; remover: string[] } {
  const adicionar: string[] = [];
  const remover: string[] = [];
  for (const id of novo) {
    if (!anterior.has(id)) adicionar.push(id);
  }
  for (const id of anterior) {
    if (!novo.has(id)) remover.push(id);
  }
  return { adicionar, remover };
}

/**
 * Diff dos valores do indicador no feature-state: só seta quando o número
 * mudou e só limpa IDs que saíram do mapa de valores.
 */
export function diffValores(
  anterior: ReadonlyMap<string, number>,
  novo: ReadonlyMap<string, number>,
): { setar: [string, number][]; limpar: string[] } {
  const setar: [string, number][] = [];
  const limpar: string[] = [];
  for (const [codigo, valor] of novo) {
    if (anterior.get(codigo) !== valor) setar.push([codigo, valor]);
  }
  for (const codigo of anterior.keys()) {
    if (!novo.has(codigo)) limpar.push(codigo);
  }
  return { setar, limpar };
}

/**
 * Conta movimentos/zooms ativos (MapLibre dispara movestart+zoomstart juntos).
 * Enquanto `ativo()`, o hover/dica deve ficar pausado.
 */
export function criarSupressaoMovimento(): {
  iniciar: () => boolean;
  terminar: () => boolean;
  ativo: () => boolean;
} {
  let n = 0;
  return {
    /** @returns true na transição parado → movendo */
    iniciar: () => {
      n += 1;
      return n === 1;
    },
    /** @returns true na transição movendo → parado */
    terminar: () => {
      if (n === 0) return false;
      n -= 1;
      return n === 0;
    },
    ativo: () => n > 0,
  };
}

/** Duração de `fitBounds`/`flyTo`: 0 se o usuário pediu menos movimento. */
export function duracaoEnquadramento(
  animar: boolean,
  reduzirMovimento: boolean,
  ms = 600,
): number {
  return animar && !reduzirMovimento ? ms : 0;
}
