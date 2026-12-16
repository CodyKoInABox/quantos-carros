/** Campo de busca de cidades (combobox acessível, navegável pelo teclado). */

import { buscar, moverAtivo } from "./busca";
import { hashMunicipio } from "./rotas";
import type { ItemBusca } from "./busca";

function esc(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

/**
 * Cria a busca dentro de `container`. Escolher uma cidade abre a página dela.
 */
export function criarBusca(
  container: HTMLElement,
  indice: ItemBusca[],
): { limpar: () => void } {
  const id = "busca-cidades";
  container.classList.add("busca");
  container.innerHTML =
    `<label class="sr-only" for="${id}">Buscar cidade</label>` +
    `<input id="${id}" type="search" placeholder="Buscar cidade…" autocomplete="off" spellcheck="false"` +
    ` role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lista" />` +
    `<ul id="${id}-lista" class="busca-lista" role="listbox" aria-label="Cidades encontradas" hidden></ul>`;
  const input = container.querySelector<HTMLInputElement>("input")!;
  const lista = container.querySelector<HTMLUListElement>("ul")!;
  let resultados: ItemBusca[] = [];
  let ativo = -1;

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
    resultados = buscar(indice, input.value);
    ativo = -1;
    if (!input.value.trim()) {
      fechar();
      return;
    }
    lista.innerHTML = resultados.length
      ? resultados
          .map(
            (r, i) =>
              `<li id="${id}-op-${i}" role="option" aria-selected="false" data-i="${i}">` +
              `<span>${esc(r.nome)}</span> <span class="busca-uf">${esc(r.uf)}</span></li>`,
          )
          .join("")
      : `<li class="busca-vazio" role="option" aria-disabled="true">Nenhuma cidade encontrada</li>`;
    lista.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marcarAtivo();
  };

  const escolher = (i: number) => {
    const r = resultados[i];
    if (!r) return;
    limpar();
    input.blur();
    window.location.hash = hashMunicipio(r.codigo, r.nome);
  };

  input.addEventListener("input", atualizar);
  input.addEventListener("focus", () => {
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
