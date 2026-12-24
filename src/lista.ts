/** Lista completa com busca, ordenação e "mostrar mais" (para centenas ou milhares de linhas). */

import "./municipio-evolucao-ux-moderno.css";

import { normalizar } from "./busca";
import { esc } from "./html";

/** Marcador de escopo do polimento visual das listas compactas. */
export const CLASSE_LISTA_COMPACTA_UX = "lista-compacta-ux";

export interface LinhaLista {
  /** Texto usado na busca (nome, marca…). */
  busca: string;
  /** Valores para ordenar, por chave de ordenação. */
  ordem: Record<string, number | string>;
  html: string;
  /** Grupo opcional (ex.: UF) para filtro por `<select>`. */
  grupo?: string;
  /** Destaque opcional (ex.: cidade favorita) para filtro por checkbox. */
  destaque?: boolean;
}

export interface OpcoesLista {
  id: string;
  cabecalho: string;
  ordens: { chave: string; rotulo: string; crescente?: boolean }[];
  rotuloBusca: string;
  passo?: number;
  /** Filtro opcional por grupo (ex.: Estado/UF). Opções = grupos presentes nas linhas, A–Z. */
  filtroGrupo?: {
    rotulo: string;
    /** Rótulo da opção que mostra todos (ex.: "Todos os estados"). */
    todos: string;
  };
  /**
   * Checkbox opcional (ex.: "Só favoritas"). Aparece sempre que configurado;
   * o chamador decide se passa a opção (ex.: só se houver favoritas).
   */
  filtroDestaque?: {
    rotulo: string;
  };
}

/** Filtros opcionais aplicados junto com a busca textual. */
export interface FiltrosLista {
  /** Valor do grupo selecionado; vazio/`undefined` = todos. */
  grupo?: string;
  /** Se true, mantém só linhas com `destaque`. */
  soDestaque?: boolean;
}

/** Grupos distintos presentes nas linhas, ordenados A–Z (pt-BR). */
export function gruposPresentes(linhas: readonly LinhaLista[]): string[] {
  const vistos = new Set<string>();
  for (const l of linhas) {
    if (l.grupo) vistos.add(l.grupo);
  }
  return [...vistos].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Filtra e ordena (pura). Texto vazio = tudo. `filtros` é opcional (retrocompatível). */
export function filtrarOrdenar(
  linhas: LinhaLista[],
  texto: string,
  chave: string,
  crescente: boolean,
  filtros?: FiltrosLista,
): LinhaLista[] {
  const q = normalizar(texto);
  const tokens = q ? q.split(" ").filter(Boolean) : [];
  const grupo = filtros?.grupo?.trim() || "";
  const soDestaque = Boolean(filtros?.soDestaque);
  const fil = linhas.filter((l) => {
    if (grupo && l.grupo !== grupo) return false;
    if (soDestaque && !l.destaque) return false;
    if (q) {
      const alvo = normalizar(l.busca);
      if (alvo.includes(q)) return true;
      if (tokens.length > 1 && tokens.every((t) => alvo.includes(t)))
        return true;
      return false;
    }
    return true;
  });
  fil.sort((a, b) => {
    const x = a.ordem[chave]!;
    const y = b.ordem[chave]!;
    const c =
      typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y), "pt-BR");
    return crescente ? c : -c;
  });
  return fil;
}

function htmlFiltroGrupo(id: string, o: OpcoesLista, grupos: string[]): string {
  if (!o.filtroGrupo || grupos.length === 0) return "";
  const fg = o.filtroGrupo;
  return (
    `<label>${esc(fg.rotulo)} <select id="${id}-grupo">` +
    `<option value="">${esc(fg.todos)}</option>` +
    grupos.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("") +
    `</select></label>`
  );
}

function htmlFiltroDestaque(id: string, o: OpcoesLista): string {
  if (!o.filtroDestaque) return "";
  return (
    `<label class="rm-favoritas"><input type="checkbox" id="${id}-destaque" /> ` +
    `${esc(o.filtroDestaque.rotulo)}</label>`
  );
}

/** Markup inicial da lista (controles + tabela + “mostrar mais”). */
export function htmlEstruturaLista(
  o: OpcoesLista,
  grupos: readonly string[] = [],
): string {
  return (
    `<div class="${CLASSE_LISTA_COMPACTA_UX}" data-lista-ux>` +
    `<div class="lista-controles">` +
    `<label class="sr-only" for="${o.id}-busca">${esc(o.rotuloBusca)}</label>` +
    `<input id="${o.id}-busca" type="search" placeholder="${esc(o.rotuloBusca)}..." aria-label="${esc(o.rotuloBusca)}" autocomplete="off" />` +
    htmlFiltroGrupo(o.id, o, [...grupos]) +
    htmlFiltroDestaque(o.id, o) +
    `<label>Ordenar por <select id="${o.id}-ordem">` +
    o.ordens
      .map((x, i) => `<option value="${i}">${esc(x.rotulo)}</option>`)
      .join("") +
    `</select></label></div>` +
    `<p class="nota" id="${o.id}-contagem" aria-live="polite"></p>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead>${o.cabecalho}</thead><tbody></tbody></table></div>` +
    `<button type="button" class="botao-mais" hidden>Mostrar mais</button>` +
    `</div>`
  );
}

/** Monta a lista dentro de `el`. */
export function montarLista(
  el: HTMLElement,
  linhas: LinhaLista[],
  o: OpcoesLista,
): void {
  const passo = o.passo ?? 100;
  const grupos = o.filtroGrupo ? gruposPresentes(linhas) : [];
  el.innerHTML = htmlEstruturaLista(o, grupos);
  const busca = el.querySelector<HTMLInputElement>(`#${o.id}-busca`)!;
  const ordem = el.querySelector<HTMLSelectElement>(`#${o.id}-ordem`)!;
  const selGrupo = el.querySelector<HTMLSelectElement>(`#${o.id}-grupo`);
  const chkDestaque = el.querySelector<HTMLInputElement>(`#${o.id}-destaque`);
  const tbody = el.querySelector("tbody")!;
  const contagem = el.querySelector<HTMLElement>(`#${o.id}-contagem`)!;
  const mais = el.querySelector<HTMLButtonElement>(".botao-mais")!;
  let atuais: LinhaLista[] = [];
  let mostradas = 0;

  const mostrarMais = () => {
    const prox = atuais.slice(mostradas, mostradas + passo);
    tbody.insertAdjacentHTML("beforeend", prox.map((l) => l.html).join(""));
    mostradas += prox.length;
    mais.hidden = mostradas >= atuais.length;
    mais.textContent = `Mostrar mais (${(atuais.length - mostradas).toLocaleString("pt-BR")} restantes)`;
  };
  const atualizar = () => {
    const op = o.ordens[Number(ordem.value)]!;
    const filtros: FiltrosLista = {
      grupo: selGrupo?.value || undefined,
      soDestaque: chkDestaque?.checked ?? false,
    };
    atuais = filtrarOrdenar(
      linhas,
      busca.value,
      op.chave,
      op.crescente ?? false,
      filtros,
    );
    tbody.innerHTML = "";
    mostradas = 0;
    const filtrando =
      Boolean(busca.value.trim()) ||
      Boolean(filtros.grupo) ||
      Boolean(filtros.soDestaque);
    contagem.textContent = filtrando
      ? `${atuais.length.toLocaleString("pt-BR")} de ${linhas.length.toLocaleString("pt-BR")} encontrados`
      : `${linhas.length.toLocaleString("pt-BR")} no total`;
    mostrarMais();
  };
  busca.addEventListener("input", atualizar);
  ordem.addEventListener("change", atualizar);
  selGrupo?.addEventListener("change", atualizar);
  chkDestaque?.addEventListener("change", atualizar);
  mais.addEventListener("click", mostrarMais);
  atualizar();
}
