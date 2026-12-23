/**
 * Prefetch sob demanda de chunks de página e índices JSON leves.
 * Disparado por hover/foco/toque nos links do nav e no botão da busca global,
 * e por aquecimento ocioso (`requestIdleCallback`) após o mapa ficar pronto.
 * Único import estático de valor: `cache-dados` (leve; Save-Data / 2G).
 */

import { devePrefetch, lerConexao, type InfoConexao } from "./cache-dados";

export type { InfoConexao };
export { devePrefetch, lerConexao };

export type ChavePrefetch =
  | "brasil"
  | "ranking"
  | "ranking-municipios"
  | "ranking-estados"
  | "exclusivos"
  | "comparar"
  | "pesquisa"
  | "favoritos"
  | "destaques"
  | "sobre"
  | "busca-global";

export type PrefetchLoader = () => Promise<unknown>;

/** Aquecedores de cache JSON já existentes (evitam import() dinâmico inútil de mm). */
export interface AquecedoresDados {
  /** public/data/mm/indice.json */
  indiceMm?: () => Promise<unknown>;
  /** public/data/dim/nacional.json */
  nacionalDim?: () => Promise<unknown>;
}

/**
 * Ordem do aquecimento ocioso após o mapa: rotas do nav mais usadas primeiro.
 * Uma chave por idle para não competir com a pintura inicial.
 */
export const CHAVES_PREFETCH_OCIOSO: readonly ChavePrefetch[] = [
  "pesquisa",
  "ranking",
  "brasil",
  "exclusivos",
  "favoritos",
  "busca-global",
];

const prefetched = new Set<ChavePrefetch>();

/** Limpa o Set de sessão (só para testes). */
export function resetPrefetchParaTestes(): void {
  prefetched.clear();
}

/** Expõe as chaves já pré-carregadas (só para testes). */
export function chavesPrefetchedParaTestes(): ReadonlySet<ChavePrefetch> {
  return prefetched;
}

/**
 * Mapeia href/#hash de navegação para a chave de prefetch.
 * Aceita `#/brasil`, `/quantos-carros/#/ranking`, etc.
 */
export function chavePrefetchDeHref(href: string): ChavePrefetch | null {
  const hashIdx = href.indexOf("#");
  const hash = hashIdx >= 0 ? href.slice(hashIdx) : href;
  const path = hash.split("?")[0]!.toLowerCase();
  if (/^#\/brasil\/?$/.test(path)) return "brasil";
  if (/^#\/ranking\/municipios\/?$/.test(path)) return "ranking-municipios";
  if (/^#\/rankings\/municipios\/?$/.test(path)) return "ranking-municipios";
  if (/^#\/ranking\/estados\/?$/.test(path)) return "ranking-estados";
  if (/^#\/rankings\/estados\/?$/.test(path)) return "ranking-estados";
  if (/^#\/rankings?\/?$/.test(path)) return "ranking";
  if (/^#\/exclusivos\/?$/.test(path)) return "exclusivos";
  if (/^#\/comparar\/?$/.test(path)) return "comparar";
  if (/^#\/pesquisa\/?$/.test(path)) return "pesquisa";
  if (/^#\/favoritos\/?$/.test(path)) return "favoritos";
  if (/^#\/destaques\/?$/.test(path)) return "destaques";
  if (/^#\/sobre\/?$/.test(path)) return "sobre";
  return null;
}

/**
 * Loaders padrão: mesmos `import("./…")` dinâmicos de `main.ts` / `atalhos.ts`.
 * Não importa estaticamente os módulos de página (evita INEFFECTIVE_DYNAMIC_IMPORT).
 */
export function loadersPadrao(): Record<ChavePrefetch, PrefetchLoader> {
  return {
    brasil: () => import("./pagina-brasil"),
    ranking: () => import("./pagina-ranking"),
    "ranking-municipios": () => import("./pagina-ranking-municipios"),
    "ranking-estados": () => import("./pagina-ranking-estados"),
    exclusivos: () => import("./pagina-exclusivos"),
    comparar: () => import("./pagina-comparar"),
    pesquisa: () => import("./pagina-pesquisa"),
    favoritos: () => import("./pagina-favoritos"),
    destaques: () => import("./pagina-destaques"),
    sobre: () => import("./pagina-sobre"),
    "busca-global": () => import("./busca-global"),
  };
}

function aquecerDados(
  chave: ChavePrefetch,
  aquecedores: AquecedoresDados | undefined,
): Promise<unknown>[] {
  if (!aquecedores) return [];
  const jobs: Promise<unknown>[] = [];
  if (
    (chave === "ranking" ||
      chave === "ranking-municipios" ||
      chave === "ranking-estados" ||
      chave === "exclusivos" ||
      chave === "pesquisa" ||
      chave === "busca-global" ||
      chave === "destaques") &&
    aquecedores.indiceMm
  ) {
    jobs.push(aquecedores.indiceMm().catch(() => undefined));
  }
  if ((chave === "brasil" || chave === "pesquisa") && aquecedores.nacionalDim) {
    jobs.push(aquecedores.nacionalDim().catch(() => undefined));
  }
  return jobs;
}

export interface OpcoesPrefetch {
  conexao?: InfoConexao | null;
  loaders?: Partial<Record<ChavePrefetch, PrefetchLoader>>;
  aquecedores?: AquecedoresDados;
}

/**
 * Pré-carrega um chunk (e opcionalmente JSON de índice) no máximo uma vez por sessão.
 * Falhas de rede são silenciadas. Retorna true se disparou o carregamento.
 */
export function prefetchChave(
  chave: ChavePrefetch,
  opcoes: OpcoesPrefetch = {},
): boolean {
  if (!devePrefetch(opcoes.conexao)) return false;
  if (prefetched.has(chave)) return false;
  prefetched.add(chave);
  const loader = opcoes.loaders?.[chave] ?? loadersPadrao()[chave];
  void Promise.all([
    loader(),
    ...aquecerDados(chave, opcoes.aquecedores),
  ]).catch(() => undefined);
  return true;
}

export interface OpcoesAquecimentoOcioso {
  /** Info de rede; padrão: `lerConexao()`. */
  conexao?: InfoConexao | null;
  /** Timeout do idle (ms); padrão 2500. */
  timeoutMs?: number;
  /** Atraso do fallback `setTimeout` (ms); padrão 1. */
  atrasoFallbackMs?: number;
  /**
   * Injeta APIs (só para testes).
   * `requestIdleCallback` ausente → usa `setTimeout`.
   */
  agendar?: {
    requestIdleCallback?: (
      cb: () => void,
      opts?: { timeout?: number },
    ) => number;
    setTimeout?: (cb: () => void, ms: number) => ReturnType<typeof setTimeout>;
  };
}

export type CancelarAquecimentoOcioso = () => void;

/**
 * Agenda trabalho leve depois que o mapa ficou pronto, sem competir com a carga inicial.
 * Respeita `saveData` e `effectiveType` 2g/slow-2g (via `devePrefetch`).
 * Retorna cancelador; `null` se a rede bloqueou o aquecimento.
 */
export function agendarAquecimentoOcioso(
  tarefa: () => void | Promise<unknown>,
  opcoes: OpcoesAquecimentoOcioso = {},
): CancelarAquecimentoOcioso | null {
  const conexao = opcoes.conexao === undefined ? lerConexao() : opcoes.conexao;
  if (!devePrefetch(conexao)) return null;

  const timeoutMs = opcoes.timeoutMs ?? 2500;
  const atraso = opcoes.atrasoFallbackMs ?? 1;
  let cancelado = false;
  const rodar = () => {
    if (cancelado) return;
    try {
      void Promise.resolve(tarefa()).catch(() => undefined);
    } catch {
      // Tarefa síncrona falhou: silêncio (aquecimento best-effort).
    }
  };

  const ric =
    opcoes.agendar?.requestIdleCallback ??
    (typeof globalThis.requestIdleCallback === "function"
      ? globalThis.requestIdleCallback.bind(globalThis)
      : undefined);
  const st =
    opcoes.agendar?.setTimeout ??
    ((cb: () => void, ms: number) => globalThis.setTimeout(cb, ms));

  if (ric) {
    const id = ric(rodar, { timeout: timeoutMs });
    return () => {
      cancelado = true;
      if (typeof globalThis.cancelIdleCallback === "function") {
        globalThis.cancelIdleCallback(id);
      }
    };
  }

  const tid = st(rodar, atraso);
  return () => {
    cancelado = true;
    globalThis.clearTimeout(tid);
  };
}

export interface OpcoesPrefetchOcioso
  extends OpcoesPrefetch, OpcoesAquecimentoOcioso {
  /** Ordem das chaves; padrão: {@link CHAVES_PREFETCH_OCIOSO}. */
  chaves?: readonly ChavePrefetch[];
  /**
   * Intervalo entre chaves no fallback sem `requestIdleCallback` (ms).
   * Padrão 120 — evita rajada de downloads no setTimeout.
   */
  intervaloEntreChavesMs?: number;
}

/**
 * Pré-carrega rotas do nav uma a uma em idle, após o mapa ficar pronto.
 * Respeita Save-Data / 2G; deduplica com {@link prefetchChave}.
 */
export function agendarPrefetchOcioso(
  opcoes: OpcoesPrefetchOcioso = {},
): CancelarAquecimentoOcioso | null {
  const conexao = opcoes.conexao === undefined ? lerConexao() : opcoes.conexao;
  if (!devePrefetch(conexao)) return null;

  const chaves = [...(opcoes.chaves ?? CHAVES_PREFETCH_OCIOSO)];
  if (chaves.length === 0) return null;

  const intervalo = opcoes.intervaloEntreChavesMs ?? 120;
  let indice = 0;
  let cancelado = false;
  let cancelAtual: CancelarAquecimentoOcioso | null = null;

  const rodarProximo = (): void => {
    if (cancelado || indice >= chaves.length) return;
    prefetchChave(chaves[indice++]!, {
      conexao,
      loaders: opcoes.loaders,
      aquecedores: opcoes.aquecedores,
    });
    if (cancelado || indice >= chaves.length) return;
    cancelAtual = agendarAquecimentoOcioso(rodarProximo, {
      conexao,
      timeoutMs: opcoes.timeoutMs ?? 4000,
      atrasoFallbackMs: opcoes.atrasoFallbackMs ?? intervalo,
      agendar: opcoes.agendar,
    });
  };

  cancelAtual = agendarAquecimentoOcioso(rodarProximo, {
    conexao,
    timeoutMs: opcoes.timeoutMs ?? 4000,
    atrasoFallbackMs: opcoes.atrasoFallbackMs ?? intervalo,
    agendar: opcoes.agendar,
  });
  if (!cancelAtual) return null;

  return () => {
    cancelado = true;
    cancelAtual?.();
  };
}

export interface OpcoesLigarPrefetch {
  /** Lê a conexão a cada disparo (padrão: navigator.connection). */
  lerConexaoAtual?: () => InfoConexao | null;
  loaders?: Partial<Record<ChavePrefetch, PrefetchLoader>>;
  aquecedores?: AquecedoresDados;
  /** Seletor dos links do nav (padrão: topo + barra inferior + atalhos do mapa/rodapé). */
  seletorLinks?: string;
  /** Seletor do botão Ctrl+K (padrão: cabeçalho + item Buscar da barra). */
  seletorBusca?: string;
}

/** Seletores padrão: nav + “Ver ranking” + links hash do rodapé (Destaques / Sobre). */
export const SELETOR_LINKS_PREFETCH =
  ".nav-topo a[href], .nav-mobile-inferior a[href], #ver-ranking, #rodape a[href*='#/']";

/**
 * Liga pointerenter / focusin / touchstart (passivo) nos alvos de navegação.
 * `pointerenter` não sobe na árvore: ouvintes ficam em cada link/botão.
 * Retorna função para remover os ouvintes.
 */
export function ligarPrefetchNavegacao(
  raiz: ParentNode = document,
  opcoes: OpcoesLigarPrefetch = {},
): () => void {
  const seletorLinks = opcoes.seletorLinks ?? SELETOR_LINKS_PREFETCH;
  const seletorBusca =
    opcoes.seletorBusca ??
    "#busca-global-botao, .nav-mobile-inferior [data-busca-global]";
  const ler = opcoes.lerConexaoAtual ?? (() => lerConexao());

  const disparar = (chave: ChavePrefetch) => {
    prefetchChave(chave, {
      conexao: ler(),
      loaders: opcoes.loaders,
      aquecedores: opcoes.aquecedores,
    });
  };

  const alvos: { el: Element; chave: ChavePrefetch }[] = [];
  for (const a of raiz.querySelectorAll(seletorLinks)) {
    if (!(a instanceof HTMLAnchorElement)) continue;
    const chave = chavePrefetchDeHref(a.getAttribute("href") ?? "");
    if (chave) alvos.push({ el: a, chave });
  }
  for (const busca of raiz.querySelectorAll(seletorBusca)) {
    alvos.push({ el: busca, chave: "busca-global" });
  }

  const limpar: Array<() => void> = [];
  for (const { el, chave } of alvos) {
    const fn = () => disparar(chave);
    el.addEventListener("pointerenter", fn);
    el.addEventListener("focusin", fn);
    el.addEventListener("touchstart", fn, { passive: true });
    limpar.push(() => {
      el.removeEventListener("pointerenter", fn);
      el.removeEventListener("focusin", fn);
      el.removeEventListener("touchstart", fn);
    });
  }

  return () => {
    for (const off of limpar) off();
  };
}
