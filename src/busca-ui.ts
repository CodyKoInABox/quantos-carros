/** Campo de busca de cidades, marcas e modelos (combobox acessível, navegável pelo teclado). */

import { buscar, limitarPorTipo, moverAtivo } from "./busca";
import { esc } from "./html";
import type { ItemBusca } from "./busca";
import {
  SUGESTOES_RAPIDAS,
  adicionarRecente,
  limparRecentes,
  lerRecentes,
  type ItemRecente,
  type TipoRecente,
} from "./recentes-busca";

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
  /**
   * Com o campo vazio e focado, mostra Recentes (localStorage) ou Sugestões rápidas.
   * Só a busca do topo deve ligar isto.
   */
  painelQuandoVazio?: boolean;
  /** Em vez de abrir a página do resultado. */
  aoEscolher?: (item: ItemBusca) => void;
}

type ItemLista = {
  tipo: string;
  nome: string;
  detalhe: string;
  href: string;
};

function deBusca(item: ItemBusca): ItemLista {
  return {
    tipo: item.tipo,
    nome: item.nome,
    detalhe: item.detalhe,
    href: item.hash,
  };
}

function deRecente(item: ItemRecente): ItemLista {
  return {
    tipo: item.tipo,
    nome: item.nome,
    detalhe: item.detalhe,
    href: item.href,
  };
}

function comoRecente(item: ItemLista): ItemRecente | null {
  const tipos: TipoRecente[] = [
    "cidade",
    "marca",
    "modelo",
    "estado",
    "regiao",
    "brasil",
    "destaques",
  ];
  if (!tipos.includes(item.tipo as TipoRecente)) return null;
  return {
    tipo: item.tipo as TipoRecente,
    nome: item.nome,
    detalhe: item.detalhe,
    href: item.href,
  };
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
  const painelVazio = !!opcoes.painelQuandoVazio;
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
  let resultados: ItemLista[] = [];
  let itensBusca: ItemBusca[] = [];
  let ativo = -1;
  let carregandoMais: Promise<void> | null = null;
  let maisCarregados = !opcoes.carregarMais;
  /** "busca" | "recentes" | "sugestoes" — controla o cabeçalho da lista vazia. */
  let modo: "busca" | "recentes" | "sugestoes" = "busca";

  const marcarAtivo = () => {
    const itens = lista.querySelectorAll<HTMLElement>("li[data-i]");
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
    itensBusca = [];
    modo = "busca";
    fechar();
  };

  const htmlItem = (r: ItemLista, i: number) =>
    `<li id="${id}-op-${i}" role="option" aria-selected="false" data-i="${i}" data-tipo="${esc(r.tipo)}">` +
    `<span class="busca-nome">${esc(r.nome)}</span>` +
    ` <span class="busca-uf">${esc(r.detalhe)}</span></li>`;

  const cabecalho = (titulo: string, limparBtn: boolean) =>
    `<li class="busca-cabecalho" role="presentation">` +
    `<span>${esc(titulo)}</span>` +
    (limparBtn
      ? `<button type="button" class="busca-limpar" data-busca-limpar>Limpar</button>`
      : "") +
    `</li>`;

  const pintarLista = (
    itens: ItemLista[],
    titulo?: string,
    comLimpar = false,
  ) => {
    resultados = itens;
    ativo = -1;
    const aviso =
      modo === "busca" && !maisCarregados
        ? `<li class="busca-vazio" role="option" aria-disabled="true">Carregando marcas e modelos…</li>`
        : "";
    const corpo = itens.map(htmlItem).join("");
    if (!corpo && !aviso) {
      lista.innerHTML = `<li class="busca-vazio" role="option" aria-disabled="true">Nada encontrado</li>`;
    } else {
      lista.innerHTML =
        (titulo ? cabecalho(titulo, comLimpar) : "") + corpo + aviso;
    }
    lista.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marcarAtivo();
  };

  const mostrarVazio = () => {
    if (!painelVazio) {
      fechar();
      return;
    }
    const recentes = lerRecentes();
    if (recentes.length) {
      modo = "recentes";
      pintarLista(recentes.map(deRecente), "Recentes", true);
    } else {
      modo = "sugestoes";
      pintarLista(SUGESTOES_RAPIDAS.map(deRecente), "Sugestões rápidas");
    }
  };

  const atualizar = () => {
    const q = input.value.trim();
    if (!q) {
      itensBusca = [];
      if (painelVazio && document.activeElement === input) mostrarVazio();
      else fechar();
      return;
    }
    modo = "busca";
    itensBusca = limitarPorTipo(
      buscar(indice, input.value, 200),
      POR_TIPO,
      LIMITE,
    );
    pintarLista(itensBusca.map(deBusca));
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
    if (painelVazio) {
      const recente = comoRecente(r);
      if (recente) adicionarRecente(recente);
    }
    const original = modo === "busca" ? itensBusca[i] : undefined;
    limpar();
    input.blur();
    if (opcoes.aoEscolher && original) opcoes.aoEscolher(original);
    else window.location.hash = r.href;
  };

  input.addEventListener("input", () => {
    garantirMais();
    atualizar();
  });
  input.addEventListener("focus", () => {
    garantirMais();
    if (input.value.trim()) atualizar();
    else if (painelVazio) mostrarVazio();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (lista.hidden) {
        if (input.value.trim()) atualizar();
        else if (painelVazio) mostrarVazio();
      }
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
    const alvo = e.target as HTMLElement;
    if (alvo.closest("[data-busca-limpar]")) {
      e.preventDefault();
      limparRecentes();
      mostrarVazio();
      return;
    }
    const li = alvo.closest<HTMLElement>("li[data-i]");
    if (li) escolher(Number(li.dataset.i));
  });
  input.addEventListener("blur", () => {
    window.setTimeout(() => {
      // Não fecha se o campo já voltou a ter foco (ex.: atalho "/" logo após escolher).
      if (document.activeElement === input) return;
      fechar();
    }, 100);
  });
  window.addEventListener("hashchange", limpar);
  return { limpar };
}
