/**
 * Navegação acessível por teclado: skip-link, anúncio de rota SPA e foco suave
 * na troca de página. CSS isolado em `a11y-focus.css` + `a11y-navegacao-moderno.css`
 * — zero poluição visual fora do foco por teclado / leitores de tela.
 *
 * Reutiliza `pular-conteudo.ts` e `acessibilidade.ts` para não duplicar lógica.
 */

import "./a11y-focus.css";
import "./a11y-navegacao-moderno.css";
import "./print-polish.css";

import {
  anunciarTituloRota,
  garantirRegiaoAnuncioRota,
  type DocAnuncioRota,
} from "./acessibilidade";
import {
  CLASSE_PULAR_CONTEUDO,
  HREF_PULAR_CONTEUDO,
  ROTULO_PULAR_CONTEUDO,
  focarAlvoPularConteudo,
  ligarPularConteudo,
} from "./pular-conteudo";
import { ligarRodapeModerno } from "./rodape";

export {
  CLASSE_ANUNCIO_ROTA,
  ID_ANUNCIO_ROTA,
  PREFIXO_ANUNCIO_ROTA,
  anunciarTituloRota,
  garantirRegiaoAnuncioRota,
  reiniciarAnuncioRota,
  textoAnuncioTrocaRota,
  ultimoTituloRotaAnunciado,
} from "./acessibilidade";
export type { DocAnuncioRota } from "./acessibilidade";
export {
  CLASSE_PULAR_CONTEUDO,
  HREF_PULAR_CONTEUDO,
  ROTULO_PULAR_CONTEUDO,
  focarAlvoPularConteudo,
  ligarPularConteudo,
} from "./pular-conteudo";

/** Elemento com foco que pode ser um campo de digitação/seleção. */
export type AlvoFocoEditavel = {
  tagName?: string;
  isContentEditable?: boolean;
};

/** Alvo focável do skip-link / troca de rota. */
export type AlvoFocoRota = {
  hasAttribute(nome: string): boolean;
  getAttribute(nome: string): string | null;
  setAttribute(nome: string, valor: string): void;
  focus(opcoes?: { preventScroll?: boolean }): void;
};

type DocSkip = {
  querySelector(sel: string): (HTMLElement & { href?: string }) | null;
  createElement(tag: string): HTMLElement;
  body: {
    insertBefore(novo: Node, ref: Node | null): Node;
    firstChild: Node | null;
    appendChild(no: Node): Node;
  };
};

/**
 * Verdadeiro se o foco está em `<input>`, `<textarea>`, `<select>` ou
 * conteúdo editável — não devemos roubar o foco ao filtrar/digitar.
 */
export function focoEmCampoEditavel(
  ativo: AlvoFocoEditavel | null | undefined,
): boolean {
  if (!ativo) return false;
  if (ativo.isContentEditable) return true;
  const tag = (ativo.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * Garante o link "Ir para o conteúdo principal" no topo do `<body>`.
 * Idempotente: reutiliza o existente (ex.: `index.html`) ou cria um novo.
 */
export function garantirSkipLink(doc: DocSkip = document): HTMLElement {
  const existente = doc.querySelector(`a.${CLASSE_PULAR_CONTEUDO}`);
  if (existente) return existente;

  const link = doc.createElement("a");
  link.className = CLASSE_PULAR_CONTEUDO;
  link.setAttribute("href", HREF_PULAR_CONTEUDO);
  link.textContent = ROTULO_PULAR_CONTEUDO;
  doc.body.insertBefore(link, doc.body.firstChild);
  return link;
}

/**
 * Skip-link + região `aria-live` de anúncio de rota.
 * Devolve cleanup (remove o listener do skip-link).
 */
export function iniciarA11yNavegacao(
  doc: DocSkip & DocAnuncioRota = document,
): () => void {
  garantirSkipLink(doc);
  const limparSkip = ligarPularConteudo(doc as never);
  garantirRegiaoAnuncioRota(doc);
  // Rodapé moderno: observa `#rodape` quando o doc real expõe getElementById.
  const comRodape = doc as DocSkip &
    DocAnuncioRota & {
      getElementById?: (id: string) => HTMLElement | null;
    };
  const limparRodape =
    typeof comRodape.getElementById === "function"
      ? ligarRodapeModerno(
          comRodape as {
            getElementById: (id: string) => HTMLElement | null;
          },
        )
      : () => {};
  return () => {
    limparSkip();
    limparRodape();
  };
}

export type OpcoesTrocaRotaA11y = {
  /** Chave da página anterior (`null` na carga inicial). */
  chaveAnterior: string | null;
  /** Chave da página atual (`chavePaginaRota`). */
  chaveAtual: string;
  /** Título a anunciar (ex.: document.title / meta SEO). */
  titulo: string;
  /** Landmark a focar (padrão: `#conteudo-principal`). */
  alvoFoco?: AlvoFocoRota | null;
  /** Elemento com foco no momento da troca. */
  ativo?: AlvoFocoEditavel | null;
  doc?: DocAnuncioRota;
};

export type ResultadoTrocaRotaA11y = {
  focou: boolean;
  anunciou: boolean;
};

/**
 * Na troca entre rotas distintas: anuncia o título e move o foco para o
 * conteúdo principal — sem anunciar na carga inicial, sem repetir o mesmo
 * título e sem roubar o foco de campos de busca/filtro.
 */
export function aoTrocarPaginaA11y(
  opcoes: OpcoesTrocaRotaA11y,
): ResultadoTrocaRotaA11y {
  const { chaveAnterior, chaveAtual, titulo } = opcoes;

  // Carga inicial ou só query/filtro da mesma página: nada a fazer.
  if (chaveAnterior === null || chaveAnterior === chaveAtual) {
    return { focou: false, anunciou: false };
  }

  const anunciou = anunciarTituloRota(titulo, opcoes.doc);

  // Usuário digitando/filtrando: anuncia a rota, mas preserva o foco.
  if (focoEmCampoEditavel(opcoes.ativo)) {
    return { focou: false, anunciou };
  }

  const alvo = opcoes.alvoFoco;
  if (!alvo) return { focou: false, anunciou };

  focarAlvoPularConteudo(alvo);
  return { focou: true, anunciou };
}
