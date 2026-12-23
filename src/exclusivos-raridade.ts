/**
 * Faixas de raridade e badges geográficos para exclusivos (marca/modelo).
 * Totais vêm do índice SENATRAN — nada é inventado aqui.
 */

/** Filtro de faixa de unidades no Brasil (URL `?raridade=`). */
export type FaixaRaridadeExclusivos =
  "todos" | "unico" | "ate5" | "ate20" | "acima20";

/** Nível de selo visual (só para totais ≤ 20). */
export type NivelRaridadeExclusivos = "unico" | "ultrararo" | "raro";

export const FAIXAS_RARIDADE_EXCLUSIVOS: readonly {
  valor: FaixaRaridadeExclusivos;
  rotulo: string;
}[] = [
  { valor: "todos", rotulo: "Todas as faixas" },
  { valor: "unico", rotulo: "Único no Brasil (1)" },
  { valor: "ate5", rotulo: "Até 5 unidades" },
  { valor: "ate20", rotulo: "Até 20 unidades" },
  { valor: "acima20", rotulo: "Acima de 20" },
];

const SET_FAIXAS = new Set<string>(
  FAIXAS_RARIDADE_EXCLUSIVOS.map((f) => f.valor),
);

export function ehFaixaRaridadeExclusivos(
  v: string,
): v is FaixaRaridadeExclusivos {
  return SET_FAIXAS.has(v);
}

/**
 * Selo de raridade pelo total nacional do modelo/marca.
 * 1 → Único no Brasil; 2–5 → Ultrarraro; 6–20 → Raro; demais → null.
 */
export function nivelRaridadeExclusivos(
  total: number,
): NivelRaridadeExclusivos | null {
  if (!(total > 0) || !Number.isFinite(total)) return null;
  if (total === 1) return "unico";
  if (total <= 5) return "ultrararo";
  if (total <= 20) return "raro";
  return null;
}

export function rotuloNivelRaridadeExclusivos(
  nivel: NivelRaridadeExclusivos,
): string {
  if (nivel === "unico") return "Único no Brasil";
  if (nivel === "ultrararo") return "Ultrarraro";
  return "Raro";
}

/** Badge pronto para UI (ou null se o total não for raro ≤ 20). */
export function badgeRaridadeExclusivos(
  total: number,
): { nivel: NivelRaridadeExclusivos; rotulo: string } | null {
  const nivel = nivelRaridadeExclusivos(total);
  if (!nivel) return null;
  return { nivel, rotulo: rotuloNivelRaridadeExclusivos(nivel) };
}

/** O total passa no filtro de faixa? `"todos"` sempre passa. */
export function passaFaixaRaridadeExclusivos(
  total: number,
  faixa: FaixaRaridadeExclusivos,
): boolean {
  if (faixa === "todos") return true;
  if (!(total > 0) || !Number.isFinite(total)) return false;
  if (faixa === "unico") return total === 1;
  if (faixa === "ate5") return total <= 5;
  if (faixa === "ate20") return total <= 20;
  return total > 20;
}

export function rotuloFaixaRaridadeExclusivos(
  faixa: FaixaRaridadeExclusivos,
): string {
  return (
    FAIXAS_RARIDADE_EXCLUSIVOS.find((f) => f.valor === faixa)?.rotulo ?? faixa
  );
}

/**
 * Texto da pegada geográfica (sem inventar cidade).
 * Ex.: `"Em 3 cidades · 2 UFs"`, `"Líder: São Paulo (SP)"`.
 */
export function badgesPegadaGeografica(opts: {
  qtdCidades: number;
  qtdUfs: number;
  liderNome?: string | null;
  liderUf?: string | null;
}): string[] {
  const out: string[] = [];
  const cid = opts.qtdCidades;
  const ufs = opts.qtdUfs;
  if (cid > 0 && ufs > 0) {
    const tCid = cid === 1 ? "1 cidade" : `${cid} cidades`;
    const tUf = ufs === 1 ? "1 UF" : `${ufs} UFs`;
    out.push(`Em ${tCid} · ${tUf}`);
  }
  const nome = (opts.liderNome ?? "").trim();
  const uf = (opts.liderUf ?? "").trim().toUpperCase();
  if (nome && uf) out.push(`Líder: ${nome} (${uf})`);
  return out;
}
