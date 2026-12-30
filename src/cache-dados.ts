/**
 * Cache LRU assíncrono com deduplicação de promessas em voo, e helpers
 * de economia de dados para prefetch (Save-Data / 2G).
 */

/** Capacidade padrão para arquivos de navegação MM (cidades/marcas/UF). */
export const CAPACIDADE_CACHE_MM = 48;

/** Capacidade padrão para dim (meta + nacional + até 27 UFs). */
export const CAPACIDADE_CACHE_DIM = 32;

/** Subconjunto da Network Information API usado nas regras de economia. */
export interface InfoConexao {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Bloqueia prefetch em economia de dados ou rede 2G.
 * Sem info de conexão, permite (comportamento otimista).
 */
export function devePrefetch(conexao: InfoConexao | null | undefined): boolean {
  if (!conexao) return true;
  if (conexao.saveData === true) return false;
  const tipo = conexao.effectiveType;
  return tipo !== "2g" && tipo !== "slow-2g";
}

/** Lê `navigator.connection` quando existir. */
export function lerConexao(
  nav: { connection?: InfoConexao | null } | null | undefined = (() => {
    if (typeof navigator === "undefined") return undefined;
    return navigator as { connection?: InfoConexao | null };
  })(),
): InfoConexao | null {
  return nav?.connection ?? null;
}

/**
 * Cache LRU de Promises resolvidas + dedupe de requisições simultâneas.
 * Em rejeição, a entrada em voo some na hora para permitir retry limpo.
 */
export class CacheLruAssincrono<T> {
  readonly capacidade: number;
  private readonly resolvidos = new Map<string, Promise<T>>();
  private readonly emVoo = new Map<string, Promise<T>>();

  constructor(capacidade: number) {
    this.capacidade = Math.max(1, Math.floor(capacidade));
  }

  /** Quantidade de entradas resolvidas (não conta as em voo). */
  get tamanho(): number {
    return this.resolvidos.size;
  }

  /** Chaves resolvidas, da menos à mais recentemente usada. */
  chaves(): string[] {
    return [...this.resolvidos.keys()];
  }

  tem(chave: string): boolean {
    return this.resolvidos.has(chave) || this.emVoo.has(chave);
  }

  limpar(): void {
    this.resolvidos.clear();
    this.emVoo.clear();
  }

  /**
   * Obtém o valor: hit LRU (promove), hit em voo (dedupe) ou dispara `carregar`.
   * Rejeição (rede/HTTP) nunca entra no LRU — a entrada em voo some na hora.
   */
  obter(chave: string, carregar: () => Promise<T>): Promise<T> {
    const hit = this.resolvidos.get(chave);
    if (hit) {
      this.resolvidos.delete(chave);
      this.resolvidos.set(chave, hit);
      return hit;
    }

    const voo = this.emVoo.get(chave);
    if (voo) return voo;

    const p = carregar();
    this.emVoo.set(chave, p);

    void p.then(
      () => {
        if (this.emVoo.get(chave) === p) this.emVoo.delete(chave);
        // Após limpar()+nova geração: não grave sucesso antigo por cima.
        const vooAtual = this.emVoo.get(chave);
        if (vooAtual !== undefined && vooAtual !== p) return;
        // Reinserir no fim = mais recente; evita duplicar se já existir.
        this.resolvidos.delete(chave);
        this.resolvidos.set(chave, p);
        while (this.resolvidos.size > this.capacidade) {
          const antiga = this.resolvidos.keys().next().value;
          if (antiga === undefined) break;
          this.resolvidos.delete(antiga);
        }
      },
      () => {
        // Erro: limpa em voo e qualquer slot resolvido desta Promise (retry limpo).
        if (this.emVoo.get(chave) === p) this.emVoo.delete(chave);
        if (this.resolvidos.get(chave) === p) this.resolvidos.delete(chave);
      },
    );

    return p;
  }
}
