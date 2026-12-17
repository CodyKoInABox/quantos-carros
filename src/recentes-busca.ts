/**
 * Recentes da busca do topo e sugestões rápidas quando o campo está vazio.
 * Persistidos em localStorage; erros (modo privado, cota, JSON inválido) são ignorados.
 */

export const CHAVE_RECENTES = "qc-busca-recentes";
export const MAX_RECENTES = 6;

export type TipoRecente =
  | "cidade"
  | "marca"
  | "modelo"
  | "estado"
  | "regiao"
  | "brasil"
  | "destaques"
  | "exclusivos";

export interface ItemRecente {
  tipo: TipoRecente;
  nome: string;
  detalhe: string;
  /** Hash da rota, ex.: "#/municipio/3550308-sao-paulo". */
  href: string;
}

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const TIPOS = new Set<string>([
  "cidade",
  "marca",
  "modelo",
  "estado",
  "regiao",
  "brasil",
  "destaques",
  "exclusivos",
]);

function itemValido(v: unknown): v is ItemRecente {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.nome === "string" &&
    x.nome.trim().length > 0 &&
    typeof x.detalhe === "string" &&
    typeof x.href === "string" &&
    x.href.startsWith("#/") &&
    typeof x.tipo === "string" &&
    TIPOS.has(x.tipo)
  );
}

/** Lê os recentes; devolve [] se não houver, estiver corrompido ou o armazenamento falhar. */
export function lerRecentes(
  armazem: Armazem | null = armazemPadrao(),
): ItemRecente[] {
  try {
    const raw = armazem?.getItem(CHAVE_RECENTES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: ItemRecente[] = [];
    const vistos = new Set<string>();
    for (const it of parsed) {
      if (!itemValido(it) || vistos.has(it.href)) continue;
      vistos.add(it.href);
      out.push({
        tipo: it.tipo,
        nome: it.nome.trim(),
        detalhe: it.detalhe,
        href: it.href,
      });
      if (out.length >= MAX_RECENTES) break;
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Insere o item no topo, remove duplicata pelo `href` e corta em {@link MAX_RECENTES}.
 * Devolve a lista resultante (mesmo se o armazenamento falhar).
 */
export function adicionarRecente(
  item: ItemRecente,
  armazem: Armazem | null = armazemPadrao(),
): ItemRecente[] {
  if (!itemValido(item)) return lerRecentes(armazem);
  const limpo: ItemRecente = {
    tipo: item.tipo,
    nome: item.nome.trim(),
    detalhe: item.detalhe,
    href: item.href,
  };
  const next = [
    limpo,
    ...lerRecentes(armazem).filter((r) => r.href !== limpo.href),
  ].slice(0, MAX_RECENTES);
  try {
    armazem?.setItem(CHAVE_RECENTES, JSON.stringify(next));
  } catch {
    // cota cheia, modo privado etc.
  }
  return next;
}

/** Apaga o histórico local. */
export function limparRecentes(
  armazem: Armazem | null = armazemPadrao(),
): void {
  try {
    armazem?.removeItem(CHAVE_RECENTES);
  } catch {
    // ignore
  }
}

/** Atalhos curados exibidos quando o campo está vazio e sem recentes. */
export const SUGESTOES_RAPIDAS: readonly ItemRecente[] = [
  {
    tipo: "cidade",
    nome: "São Paulo",
    detalhe: "SP",
    href: "#/municipio/3550308-sao-paulo",
  },
  {
    tipo: "estado",
    nome: "Estado de Minas Gerais",
    detalhe: "MG",
    href: "#/estado/MG",
  },
  {
    tipo: "modelo",
    nome: "Volkswagen Gol",
    detalhe: "modelo",
    href: "#/modelo/volkswagen/gol",
  },
  {
    tipo: "marca",
    nome: "BYD",
    detalhe: "marca",
    href: "#/marca/byd",
  },
  {
    tipo: "destaques",
    nome: "Destaques e recordes",
    detalhe: "página",
    href: "#/destaques",
  },
];
