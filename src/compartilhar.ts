/**
 * Compartilhamento nativo (Web Share API) com fallback para copiar o link
 * e feedback via toast. Sem dependências externas.
 */

import { copiarTexto } from "./clipboard";
import { mostrarToast } from "./toast";

/** Mensagem do toast quando o link foi copiado (fallback). */
export const TEXTO_LINK_COPIADO = "Link copiado para a área de transferência";

/** Mensagem do toast quando share e clipboard falham. */
export const TEXTO_COMPARTILHAR_FALHOU = "Não foi possível compartilhar o link";

export const ROTULO_COMPARTILHAR = "Compartilhar";
export const ROTULO_COPIAR_LINK = "Copiar link";
export const TITLE_COMPARTILHAR = "Compartilhar esta página";
export const TITLE_COPIAR_LINK = "Copiar o link desta página";

export type ResultadoCompartilhar =
  "compartilhado" | "copiado" | "cancelado" | "falhou";

export type OpcoesCompartilhar = {
  titulo: string;
  texto?: string;
  url: string;
};

type NavShare = {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  clipboard?: { writeText(texto: string): Promise<void> };
};

function ehAbortError(erro: unknown): boolean {
  if (!erro || typeof erro !== "object") return false;
  const e = erro as { name?: string; code?: number };
  return e.name === "AbortError" || e.code === 20;
}

/** True quando `navigator.share` está disponível. */
export function podeCompartilharNativo(
  nav: NavShare | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
): boolean {
  return typeof nav?.share === "function";
}

/** Rótulo do botão conforme suporte a Web Share. */
export function rotuloBotaoCompartilhar(
  nav?: NavShare,
): typeof ROTULO_COMPARTILHAR | typeof ROTULO_COPIAR_LINK {
  return podeCompartilharNativo(nav) ? ROTULO_COMPARTILHAR : ROTULO_COPIAR_LINK;
}

/** `title` do botão conforme suporte a Web Share. */
export function titleBotaoCompartilhar(
  nav?: NavShare,
): typeof TITLE_COMPARTILHAR | typeof TITLE_COPIAR_LINK {
  return podeCompartilharNativo(nav) ? TITLE_COMPARTILHAR : TITLE_COPIAR_LINK;
}

/**
 * Atualiza rótulos de `[data-copiar-link]` (ex.: botão estático do mapa)
 * conforme o suporte atual a `navigator.share`.
 */
export function atualizarRotulosCompartilhar(
  doc: Document = document,
  nav?: NavShare,
): void {
  const rotulo = rotuloBotaoCompartilhar(nav);
  const title = titleBotaoCompartilhar(nav);
  for (const botao of doc.querySelectorAll<HTMLElement>("[data-copiar-link]")) {
    botao.textContent = rotulo;
    botao.setAttribute("title", title);
  }
}

/**
 * Compartilha a rota atual: tenta `navigator.share`; se o usuário cancelar
 * (`AbortError`), retorna silenciosamente; em qualquer outra falha (ou sem
 * Web Share), copia a URL e mostra toast.
 */
export async function compartilharRota(
  opcoes: OpcoesCompartilhar,
  nav: NavShare | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
  doc: Document | undefined = typeof document !== "undefined"
    ? document
    : undefined,
): Promise<ResultadoCompartilhar> {
  const url = opcoes.url.trim();
  if (!url) return "falhou";

  const titulo = opcoes.titulo.trim() || "Quantos Carros";
  const texto = (opcoes.texto ?? titulo).trim();
  const dados: ShareData = { title: titulo, text: texto, url };

  if (typeof nav?.share === "function") {
    try {
      if (typeof nav.canShare === "function" && !nav.canShare(dados)) {
        // canShare rejeitou: cai no fallback de copiar.
      } else {
        await nav.share(dados);
        return "compartilhado";
      }
    } catch (erro) {
      if (ehAbortError(erro)) return "cancelado";
      // Outro erro: fallback para copiar.
    }
  }

  const ok = await copiarTexto(url, nav?.clipboard, doc);
  if (ok) {
    if (doc) mostrarToast(TEXTO_LINK_COPIADO, doc);
    return "copiado";
  }
  if (doc) mostrarToast(TEXTO_COMPARTILHAR_FALHOU, doc);
  return "falhou";
}

/** Monta título/texto a partir do `document.title` real (sem inventar números). */
export function opcoesCompartilharPaginaAtual(
  url: string = typeof window !== "undefined" ? window.location.href : "",
  titulo: string = typeof document !== "undefined" ? document.title : "",
): OpcoesCompartilhar {
  const t = titulo.trim() || "Quantos Carros";
  return { titulo: t, texto: t, url };
}
