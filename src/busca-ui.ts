/** Campo de busca de cidades, marcas e modelos (combobox acessível, navegável pelo teclado). */

import { buscar, limitarPorTipo, moverAtivo } from "./busca";
import { esc } from "./html";
import type { ItemBusca } from "./busca";

const POR_TIPO = 5;
const LIMITE = 10;

export interface OpcoesBusca {
  /** Carrega itens extras (marcas e modelos) na primeira vez que o campo é usado. */
  carregarMais?: () => Promise<ItemBusca[]>;
  /** id do campo (padrão "busca-cidades"). */
  id?: string;
  rotulo?: string;
  /** Mostra a dica "/" de atalho de teclado na borda direita do campo. */
  dicaAtalho?: boolean;
  /** Em vez de abrir a página do resultado. */
  aoEscolher?: (item: ItemBusca) => void;
}

/**
 * Cria a busca dentro de `container`. Escolher um resultado abre a página dele.
 */
export function criarBusca(
  container: HTMLElement,
  indiceInicial: ItemBusca[],
  opcoes: OpcoesBusca = {},
): { limpar: () => void } {
  const id = opcoes.id ?? "busca-cidades";
  const rotulo = opcoes.rotulo ?? "Buscar cidade, marca ou modelo";
  let indice = indiceInicial;
  container.classList.add("busca");
  container.innerHTML =
    `<label class="sr-only" for="${id}">${esc(rotulo)}</label>` +
    `<input id="${id}" type="search" placeholder="${esc(rotulo)}…" autocomplete="off" spellcheck="false"` +
    ` role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lista"` +
    (opcoes.dicaAtalho ? ` aria-keyshortcuts="/"` : "") +
    ` />` +
    (opcoes.dicaAtalho
      ? `<kbd class="busca-atalho" aria-hidden="true" title="Aperte / para buscar">/</kbd>`
      : "") +
    `<ul id="${id}-lista" class="busca-lista" role="listbox" aria-label="Resultados da busca" hidden></ul>`;
  const input = container.querySelector<HTMLInputElement>("input")!;
  const lista = container.querySelector<HTMLUListElement>("ul")!;
  let resultados: ItemBusca[] = [];
  let ativo = -1;
  let carregandoMais: Promise<void> | null = null;
  let maisCarregados = !opcoes.carregarMais;

  const marcarAtivo = () => {
    const itens = lista.querySelectorAll<HTMLElement>("li");
    itens.forEach((li, i) => {
      li.setAttribute("aria-selected", String(i === ativo));
      if (i === ativo) li.scrollIntoView({ block: "nearest" });
    });
    if (ativo >= 0)
      input.setAttribute("aria-activedescendant", `${id}-op-${ativo}`);
    else input.removeAttribute("aria-activedescendant");
  };

  const fechar = () => {
    lista.hidden = true;
    input.setAttribute("aria-expanded", "false");
    ativo = -1;
    marcarAtivo();
  };

  const limpar = () => {
    input.value = "";
    resultados = [];
    fechar();
  };

  const atualizar = () => {
    resultados = limitarPorTipo(
      buscar(indice, input.value, 200),
      POR_TIPO,
      LIMITE,
    );
    ativo = -1;
    if (!input.value.trim()) {
      fechar();
      return;
    }
    const aviso = maisCarregados
      ? ""
      : `<li class="busca-vazio" role="option" aria-disabled="true">Carregando marcas e modelos…</li>`;
    lista.innerHTML = resultados.length
      ? resultados
          .map(
            (r, i) =>
              `<li id="${id}-op-${i}" role="option" aria-selected="false" data-i="${i}" data-tipo="${r.tipo}">` +
              `<span>${esc(r.nome)}</span> <span class="busca-uf">${esc(r.detalhe)}</span></li>`,
          )
          .join("") + aviso
      : aviso ||
        `<li class="busca-vazio" role="option" aria-disabled="true">Nada encontrado</li>`;
    lista.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marcarAtivo();
  };

  const garantirMais = () => {
    if (maisCarregados || carregandoMais || !opcoes.carregarMais) return;
    carregandoMais = opcoes
      .carregarMais()
      .then((mais) => {
        indice = indiceInicial.concat(mais);
        maisCarregados = true;
        if (document.activeElement === input && input.value.trim()) atualizar();
      })
      .catch((e: unknown) => {
        console.error(e);
        maisCarregados = true;
      });
  };

  const escolher = (i: number) => {
    const r = resultados[i];
    if (!r) return;
    limpar();
    input.blur();
    if (opcoes.aoEscolher) opcoes.aoEscolher(r);
    else window.location.hash = r.hash;
  };

  input.addEventListener("input", () => {
    garantirMais();
    atualizar();
  });
  input.addEventListener("focus", () => {
    garantirMais();
    if (input.value.trim()) atualizar();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (lista.hidden && input.value.trim()) atualizar();
      if (!resultados.length) return;
      e.preventDefault();
      ativo = moverAtivo(
        ativo,
        e.key === "ArrowDown" ? 1 : -1,
        resultados.length,
      );
      marcarAtivo();
    } else if (e.key === "Enter") {
      if (lista.hidden || !resultados.length) return;
      e.preventDefault();
      escolher(ativo >= 0 ? ativo : 0);
    } else if (e.key === "Escape") {
      if (!lista.hidden) fechar();
      else limpar();
    }
  });
  lista.addEventListener("mousedown", (e) => {
    // Mantém o foco no campo até o clique ser tratado.
    e.preventDefault();
  });
  lista.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("li[data-i]");
    if (li) escolher(Number(li.dataset.i));
  });
  input.addEventListener("blur", () => {
    window.setTimeout(fechar, 100);
  });
  window.addEventListener("hashchange", limpar);
  return { limpar };
}
