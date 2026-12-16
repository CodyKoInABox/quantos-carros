/** Lista completa com busca, ordenação e "mostrar mais" (para centenas ou milhares de linhas). */

import { normalizar } from "./busca";

export interface LinhaLista {
  /** Texto usado na busca (nome, marca…). */
  busca: string;
  /** Valores para ordenar, por chave de ordenação. */
  ordem: Record<string, number | string>;
  html: string;
}

export interface OpcoesLista {
  id: string;
  cabecalho: string;
  ordens: { chave: string; rotulo: string; crescente?: boolean }[];
  rotuloBusca: string;
  passo?: number;
}

/** Filtra e ordena (pura). Texto vazio = tudo. */
export function filtrarOrdenar(
  linhas: LinhaLista[],
  texto: string,
  chave: string,
  crescente: boolean,
): LinhaLista[] {
  const q = normalizar(texto);
  const fil = q
    ? linhas.filter((l) => normalizar(l.busca).includes(q))
    : linhas.slice();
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

/** Monta a lista dentro de `el`. */
export function montarLista(
  el: HTMLElement,
  linhas: LinhaLista[],
  o: OpcoesLista,
): void {
  const passo = o.passo ?? 100;
  el.innerHTML =
    `<div class="lista-controles">` +
    `<label class="sr-only" for="${o.id}-busca">${o.rotuloBusca}</label>` +
    `<input id="${o.id}-busca" type="search" placeholder="${o.rotuloBusca}…" autocomplete="off" />` +
    `<label>Ordenar por <select id="${o.id}-ordem">` +
    o.ordens
      .map((x, i) => `<option value="${i}">${x.rotulo}</option>`)
      .join("") +
    `</select></label></div>` +
    `<p class="nota" id="${o.id}-contagem" aria-live="polite"></p>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead>${o.cabecalho}</thead><tbody></tbody></table></div>` +
    `<button type="button" class="botao-mais" hidden>Mostrar mais</button>`;
  const busca = el.querySelector<HTMLInputElement>("input")!;
  const ordem = el.querySelector<HTMLSelectElement>("select")!;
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
    atuais = filtrarOrdenar(
      linhas,
      busca.value,
      op.chave,
      op.crescente ?? false,
    );
    tbody.innerHTML = "";
    mostradas = 0;
    contagem.textContent = busca.value.trim()
      ? `${atuais.length.toLocaleString("pt-BR")} de ${linhas.length.toLocaleString("pt-BR")} encontrados`
      : `${linhas.length.toLocaleString("pt-BR")} no total`;
    mostrarMais();
  };
  busca.addEventListener("input", atualizar);
  ordem.addEventListener("change", atualizar);
  mais.addEventListener("click", mostrarMais);
  atualizar();
}
