/**
 * Atalhos de teclado ("/" foca a busca do topo, "Esc" fecha listas e painéis)
 * e o botão "Cidade aleatória", que leva a um município sorteado.
 */

import type { Municipios } from "./dados";
import { hashMunicipio } from "./rotas";

// ----- Atalhos de teclado -----

export interface TeclaAtalho {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  defaultPrevented?: boolean;
  isComposing?: boolean;
}

export interface AlvoTecla {
  tagName?: string;
  isContentEditable?: boolean;
}

/** Verdadeiro se o foco está num campo onde a tecla deve ser digitada normalmente. */
export function ehCampoDeTexto(alvo: AlvoTecla | null | undefined): boolean {
  if (!alvo) return false;
  if (alvo.isContentEditable) return true;
  const tag = (alvo.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** "/" foca a busca, exceto dentro de campos de texto ou com Ctrl/Meta/Alt. */
export function deveFocarBusca(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
): boolean {
  if (ev.key !== "/" || ev.defaultPrevented || ev.isComposing) return false;
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return false;
  return !ehCampoDeTexto(alvo);
}

export type AcaoEsc = "busca" | "painel" | "info" | null;

export interface EstadoEsc {
  /** Lista de resultados da busca do topo aberta. */
  buscaAberta: boolean;
  /** Foco dentro da busca do topo. */
  buscaFocada: boolean;
  /** "Mais filtros" ou "Período" aberto no mapa. */
  painelAberto: boolean;
  /** Cartão de informações da cidade visível no mapa. */
  infoVisivel: boolean;
}

/** O que o Esc deve fechar, na ordem: busca do topo, painel do mapa, cartão da cidade. */
export function acaoEsc(ev: TeclaAtalho, estado: EstadoEsc): AcaoEsc {
  if (ev.key !== "Escape" || ev.defaultPrevented) return null;
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return null;
  if (estado.buscaAberta || estado.buscaFocada) return "busca";
  if (estado.painelAberto) return "painel";
  if (estado.infoVisivel) return "info";
  return null;
}

export interface OpcoesAtalhos {
  /** Container da busca do topo (#busca). */
  busca: HTMLElement;
  /** Painéis <details> do mapa que o Esc fecha. */
  paineis?: HTMLDetailsElement[];
  /** Cartão de informações da cidade no mapa. */
  info?: HTMLElement | null;
  /** Fecha o cartão de informações (mesmo efeito do botão ×). */
  fecharInfo?: () => void;
}

/** Liga os atalhos "/" e "Esc" no documento. */
export function ligarAtalhos(
  opcoes: OpcoesAtalhos,
  doc: Document = document,
): void {
  const input = opcoes.busca.querySelector<HTMLInputElement>("input");
  if (!input) return;
  const lista = opcoes.busca.querySelector<HTMLElement>(".busca-lista");
  const paineis = opcoes.paineis ?? [];

  doc.addEventListener("keydown", (ev) => {
    const alvo = ev.target as (HTMLElement & AlvoTecla) | null;
    if (deveFocarBusca(ev, alvo)) {
      ev.preventDefault();
      input.focus();
      input.select();
      return;
    }
    const aberto = paineis.filter((p) => p.open && !p.hidden);
    const acao = acaoEsc(ev, {
      buscaAberta: !!lista && !lista.hidden,
      buscaFocada: doc.activeElement === input,
      painelAberto: aberto.length > 0,
      infoVisivel: !!opcoes.info && !opcoes.info.hidden,
    });
    if (acao === "busca") {
      if (lista) {
        lista.hidden = true;
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
      }
      input.blur();
    } else if (acao === "painel") {
      for (const p of aberto) p.open = false;
      const resumo = aberto[0]?.querySelector<HTMLElement>("summary");
      if (alvo && aberto.some((p) => p.contains(alvo))) resumo?.focus();
    } else if (acao === "info") {
      opcoes.fecharInfo?.();
    }
  });
}

// ----- Cidade aleatória -----

/** Sorteia um código de município, nunca o município atual (se houver). */
export function escolherAleatorio(
  codigos: readonly string[],
  atual: string | null = null,
  aleatorio: () => number = Math.random,
): string | null {
  const opcoes =
    atual !== null && codigos.includes(atual)
      ? codigos.filter((c) => c !== atual)
      : codigos.slice();
  if (!opcoes.length) return null;
  const i = Math.min(
    opcoes.length - 1,
    Math.max(0, Math.floor(aleatorio() * opcoes.length)),
  );
  return opcoes[i] ?? null;
}

/** Código do município da rota atual (#/municipio/3550308-sao-paulo), ou null. */
export function codigoDaRota(hash: string): string | null {
  const m = /^#\/municipio\/(\d{7})(?:-|$)/.exec(hash);
  return m ? m[1]! : null;
}

const ICONE =
  '<svg class="aleatoria-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';

/** HTML do botão "Cidade aleatória" (ou "Outra cidade aleatória" na página da cidade). */
export function botaoCidadeAleatoria(
  atual: string | null = null,
  texto = "Cidade aleatória",
): string {
  return (
    '<button type="button" class="cidade-aleatoria" data-cidade-aleatoria' +
    (atual ? ' data-atual="' + atual + '"' : "") +
    ' title="Abrir a página de um município sorteado">' +
    ICONE +
    "<span>" +
    texto +
    "</span></button>"
  );
}

let municipiosRegistrados: Municipios | null = null;
let aleatoriaLigada = false;

/** Liga o clique nos botões "Cidade aleatória" (uma vez só). */
export function ligarCidadeAleatoria(
  municipios: Municipios,
  doc: Document = document,
): void {
  municipiosRegistrados = municipios;
  if (aleatoriaLigada) return;
  aleatoriaLigada = true;
  doc.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    const botao = alvo?.closest?.<HTMLElement>("[data-cidade-aleatoria]");
    if (!botao || !municipiosRegistrados) return;
    const atual =
      botao.dataset.atual ?? codigoDaRota(window.location.hash) ?? null;
    const codigo = escolherAleatorio(Object.keys(municipiosRegistrados), atual);
    if (!codigo) return;
    window.location.hash = hashMunicipio(
      codigo,
      municipiosRegistrados[codigo]?.nome,
    );
  });
}
