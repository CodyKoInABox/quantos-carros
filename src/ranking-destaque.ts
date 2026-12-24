/**
 * Destaque discreto de "Minha cidade" e municípios favoritos no ranking
 * `#/ranking/municipios`. Zero ruído quando nada está salvo.
 * Estilos base em `ranking-destaque.css`; polimento em
 * `ranking-territorio-moderno.css` e `ranking-estados-ux-moderno.css`.
 */

import "./ranking-destaque.css";
import "./ranking-territorio-moderno.css";
import "./ranking-estados-ux-moderno.css";

import { CHAVE_FAVORITOS, EVENTO_FAVORITOS, lerFavoritos } from "./favoritos";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import {
  CHAVE_MINHA_CIDADE,
  EVENTO_MINHA_CIDADE,
  lerMinhaCidade,
} from "./minha-cidade";
import { hashMunicipio } from "./rotas";

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type AlvoEventos = {
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
};

export const CLASSE_LINHA_MINHA_CIDADE = "rm-linha-minha-cidade";
export const CLASSE_LINHA_FAVORITA = "rm-linha-favorita";
export const CLASSE_FAIXA_MINHA_CIDADE = "rm-destaque-faixa";
/** Classe UX moderna da faixa (contraste / motion / print). */
export const CLASSE_FAIXA_DESTAQUE_UX = "reux-destaque";
export const CLASSE_BADGE_SUA_CIDADE = "rm-destaque-badge";
export const CLASSE_ESTRELA_FAVORITA = "rm-destaque-estrela";

export type LinhaDestaqueRanking = {
  codigo: string;
  nome: string;
  uf: string;
  /** Posição oficial 1-based no ranking completo (após filtros de escopo). */
  posicao: number;
};

export type ContextoDestaqueRanking = {
  minhaCidade: string | null;
  favoritas: ReadonlySet<string>;
};

/** Lê Minha cidade + favoritos do armazém (sem DOM). */
export function lerContextoDestaqueRanking(
  armazem: Armazem | null = null,
): ContextoDestaqueRanking {
  const store =
    armazem ??
    (() => {
      try {
        return globalThis.localStorage ?? null;
      } catch {
        return null;
      }
    })();
  return {
    minhaCidade: lerMinhaCidade(store),
    favoritas: new Set(lerFavoritos(store)),
  };
}

/** Linha de Minha cidade no universo (ou `null` se ausente / sem código). */
export function linhaMinhaCidadeNoUniverso(
  linhas: readonly LinhaDestaqueRanking[],
  codigo: string | null | undefined,
): LinhaDestaqueRanking | null {
  if (!codigo || !/^\d{7}$/.test(codigo)) return null;
  return linhas.find((l) => l.codigo === codigo) ?? null;
}

/**
 * Faixa enxuta acima da tabela. String vazia se Minha cidade não estiver
 * no universo — sem CTA / banner vazio.
 */
export function htmlFaixaMinhaCidadeRanking(
  linha: LinhaDestaqueRanking | null,
): string {
  if (!linha) return "";
  const href = hashMunicipio(linha.codigo, linha.nome);
  const nomeUf = `${linha.nome} (${linha.uf})`;
  const pos = formatarInteiro(linha.posicao);
  return (
    `<p class="${CLASSE_FAIXA_MINHA_CIDADE} ${CLASSE_FAIXA_DESTAQUE_UX}" ` +
    `role="status" aria-live="polite" data-rm-destaque-faixa>` +
    `<span class="rm-destaque-faixa-rotulo">Sua cidade:</span> ` +
    `<a class="rm-destaque-faixa-link" href="${esc(href)}">${esc(nomeUf)}</a>` +
    `<span class="rm-destaque-faixa-pos" aria-label="posição ${esc(pos)}">` +
    `· #${esc(pos)}</span>` +
    `</p>`
  );
}

/**
 * Classes da `<tr>` para Minha cidade / favorita (ou string vazia).
 * Minha cidade prevalece sobre favorita na borda (badge cobre o rótulo).
 */
export function classesLinhaDestaqueRanking(
  codigo: string,
  ctx: ContextoDestaqueRanking,
): string {
  if (ctx.minhaCidade && codigo === ctx.minhaCidade) {
    return CLASSE_LINHA_MINHA_CIDADE;
  }
  if (ctx.favoritas.has(codigo)) return CLASSE_LINHA_FAVORITA;
  return "";
}

/**
 * Badge mínima ao lado do nome: "Sua cidade" tem prioridade sobre a estrela
 * de favorita (a estrela do botão Favoritar continua na célula).
 */
export function htmlBadgeDestaqueRanking(
  codigo: string,
  ctx: ContextoDestaqueRanking,
): string {
  if (ctx.minhaCidade && codigo === ctx.minhaCidade) {
    return (
      `<span class="${CLASSE_BADGE_SUA_CIDADE}" data-rm-destaque-badge>` +
      `Sua cidade</span>`
    );
  }
  if (ctx.favoritas.has(codigo)) {
    return (
      `<span class="${CLASSE_ESTRELA_FAVORITA}" data-rm-destaque-estrela ` +
      `title="Favorita" aria-label="Favorita">★</span>`
    );
  }
  return "";
}

export type OpcoesLigarDestaqueRanking = {
  alvoEvento?: AlvoEventos;
  alvoStorage?: AlvoEventos;
};

/**
 * Reage a mudanças de Minha cidade / favoritos (mesma aba + `storage`).
 * Devolve cleanup. Sem polling.
 */
export function ligarReatividadeDestaqueRanking(
  aoMudar: () => void,
  opcoes: OpcoesLigarDestaqueRanking = {},
): () => void {
  const alvoEvento = opcoes.alvoEvento ?? document;
  const alvoStorage = opcoes.alvoStorage ?? window;

  const disparar = () => {
    aoMudar();
  };

  const aoStorage = (ev: Event) => {
    const key = (ev as StorageEvent).key;
    if (key !== null && key !== CHAVE_FAVORITOS && key !== CHAVE_MINHA_CIDADE) {
      return;
    }
    disparar();
  };

  alvoEvento.addEventListener(EVENTO_FAVORITOS, disparar);
  alvoEvento.addEventListener(EVENTO_MINHA_CIDADE, disparar);
  alvoStorage.addEventListener("storage", aoStorage);
  return () => {
    alvoEvento.removeEventListener(EVENTO_FAVORITOS, disparar);
    alvoEvento.removeEventListener(EVENTO_MINHA_CIDADE, disparar);
    alvoStorage.removeEventListener("storage", aoStorage);
  };
}
