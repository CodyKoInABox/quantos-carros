/**
 * Página `#/favoritos`: gerencia todos os favoritos tipados do localStorage
 * (`src/favoritos.ts`). Carregada só sob demanda via `import()` em `main.ts`.
 */

import { hashComparar } from "./comparar";
import { hashCompararEstados, hashCompararMM } from "./comparar-mm-rotas";
import { botaoCopiarLink } from "./copiar-link";
import {
  codigoMunicipioDoId,
  limparFavoritos,
  listarFavoritos,
  removerFavorito,
  type Favorito,
  type TipoFavorito,
} from "./favoritos";
import {
  consultaFavoritosAtiva,
  copiarListaFavoritos,
  htmlBuscaFavoritosVazia,
  htmlControlesFavoritos,
  normalizarOrdemFavoritos,
  processarFavoritosVisiveis,
  type OrdemFavoritos,
} from "./favoritos-filtros";
import { esc } from "./html";
import { botaoImprimir } from "./imprimir";
import { linkMapa } from "./link-mapa";
import { HASH_EXCLUSIVOS, HASH_FAVORITOS, HASH_PESQUISA } from "./rotas";
import { mostrarToast } from "./toast";
import { tituloPagina } from "./titulos";

export { HASH_FAVORITOS };

/** Timeout para cancelar o estado "Confirmar?" do Limpar todos. */
export const MS_CONFIRMAR_LIMPAR_FAVORITOS = 4000;

/** Filtros da página (Marcas/Modelos agrupa os dois tipos). */
export type FiltroFavoritos =
  "todos" | "municipio" | "estado" | "regiao" | "marca-modelo" | "pesquisa";

export type ContagensFavoritos = {
  todos: number;
  municipio: number;
  estado: number;
  regiao: number;
  "marca-modelo": number;
  pesquisa: number;
};

const FILTROS: readonly {
  id: FiltroFavoritos;
  rotulo: string;
}[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "municipio", rotulo: "Municípios" },
  { id: "estado", rotulo: "Estados" },
  { id: "regiao", rotulo: "Regiões" },
  { id: "marca-modelo", rotulo: "Marcas/Modelos" },
  { id: "pesquisa", rotulo: "Pesquisas" },
];

const BADGE_TIPO: Record<TipoFavorito, string> = {
  municipio: "Município",
  estado: "Estado",
  regiao: "Região",
  marca: "Marca",
  modelo: "Modelo",
  pesquisa: "Pesquisa",
};

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Contagens reais por categoria (Marcas/Modelos = marca + modelo). */
export function contagensFavoritos(
  lista: readonly Favorito[],
): ContagensFavoritos {
  const c: ContagensFavoritos = {
    todos: lista.length,
    municipio: 0,
    estado: 0,
    regiao: 0,
    "marca-modelo": 0,
    pesquisa: 0,
  };
  for (const f of lista) {
    if (f.tipo === "municipio") c.municipio += 1;
    else if (f.tipo === "estado") c.estado += 1;
    else if (f.tipo === "regiao") c.regiao += 1;
    else if (f.tipo === "marca" || f.tipo === "modelo") c["marca-modelo"] += 1;
    else if (f.tipo === "pesquisa") c.pesquisa += 1;
  }
  return c;
}

/** Filtra a lista pela categoria ativa. */
export function filtrarFavoritos(
  lista: readonly Favorito[],
  filtro: FiltroFavoritos,
): Favorito[] {
  if (filtro === "todos") return [...lista];
  if (filtro === "marca-modelo") {
    return lista.filter((f) => f.tipo === "marca" || f.tipo === "modelo");
  }
  return lista.filter((f) => f.tipo === filtro);
}

/** Códigos IBGE dos municípios favoritos (ordem salva). */
export function codigosMunicipiosFavoritos(
  lista: readonly Favorito[],
): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of lista) {
    if (f.tipo !== "municipio") continue;
    const codigo = codigoMunicipioDoId(f.id);
    if (!codigo || vistos.has(codigo)) continue;
    vistos.add(codigo);
    out.push(codigo);
  }
  return out;
}

/** UFs dos estados favoritos (ordem salva). */
export function ufsEstadosFavoritos(lista: readonly Favorito[]): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of lista) {
    if (f.tipo !== "estado") continue;
    const uf = f.id.startsWith("estado:")
      ? f.id.slice("estado:".length).toUpperCase()
      : "";
    if (!/^[A-Z]{2}$/.test(uf) || vistos.has(uf)) continue;
    vistos.add(uf);
    out.push(uf);
  }
  return out;
}

/** Chaves `marca/modelo` dos modelos favoritos (ordem salva). */
export function chavesModelosFavoritos(lista: readonly Favorito[]): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of lista) {
    if (f.tipo !== "modelo") continue;
    const chave = f.id.startsWith("modelo:")
      ? f.id.slice("modelo:".length).toLowerCase()
      : "";
    if (!chave.includes("/") || vistos.has(chave)) continue;
    vistos.add(chave);
    out.push(chave);
  }
  return out;
}

/**
 * Link `#/comparar?cidades=…` com os 2 primeiros municípios favoritos,
 * ou `null` se houver menos de 2.
 */
export function hrefCompararMunicipiosFavoritos(
  lista: readonly Favorito[],
): string | null {
  const codigos = codigosMunicipiosFavoritos(lista);
  if (codigos.length < 2) return null;
  return hashComparar(codigos.slice(0, 2));
}

/**
 * Link `#/comparar/estados?itens=…` com os 2 primeiros estados favoritos,
 * ou `null` se houver menos de 2.
 */
export function hrefCompararEstadosFavoritos(
  lista: readonly Favorito[],
): string | null {
  const ufs = ufsEstadosFavoritos(lista);
  if (ufs.length < 2) return null;
  return hashCompararEstados(ufs.slice(0, 2));
}

/**
 * Link `#/comparar/modelos?itens=…` com os 2 primeiros modelos favoritos,
 * ou `null` se houver menos de 2.
 */
export function hrefDueloModelosFavoritos(
  lista: readonly Favorito[],
): string | null {
  const modelos = chavesModelosFavoritos(lista);
  if (modelos.length < 2) return null;
  return hashCompararMM("modelos", modelos.slice(0, 2));
}

/** Estado vazio acolhedor com links rápidos. */
export function htmlEstadoVazioFavoritos(): string {
  return (
    `<div class="fav-vazio" role="status">` +
    `<p class="fav-vazio-titulo">Nenhum favorito ainda</p>` +
    `<p class="fav-vazio-texto">Salve cidades, estados, modelos ou pesquisas clicando na estrela ★ em qualquer ficha. Os itens ficam só neste navegador.</p>` +
    `<p class="fav-vazio-atalhos">` +
    `<a href="${esc(linkMapa())}" data-voltar>Mapa</a>` +
    `<span aria-hidden="true"> · </span>` +
    `<a href="${esc(HASH_PESQUISA)}">Pesquisa</a>` +
    `<span aria-hidden="true"> · </span>` +
    `<a href="${esc(HASH_EXCLUSIVOS)}">Exclusivos</a>` +
    `</p></div>`
  );
}

function htmlBadgeTipo(tipo: TipoFavorito): string {
  return (
    `<span class="fav-badge fav-badge--${esc(tipo)}">` +
    `${esc(BADGE_TIPO[tipo])}</span>`
  );
}

function htmlItemFavorito(f: Favorito): string {
  const rotuloRemover = `Remover ${f.titulo} dos favoritos`;
  return (
    `<li class="fav-item" data-fav-id="${esc(f.id)}">` +
    `<a class="fav-item-link" href="${esc(f.href)}">` +
    `<span class="fav-item-titulo">${esc(f.titulo)}</span>` +
    htmlBadgeTipo(f.tipo) +
    `</a>` +
    `<button type="button" class="fav-remover" data-fav-remover="${esc(f.id)}" ` +
    `aria-label="${esc(rotuloRemover)}" title="${esc(rotuloRemover)}">` +
    `Remover</button>` +
    `</li>`
  );
}

function htmlFiltros(
  contagens: ContagensFavoritos,
  filtro: FiltroFavoritos,
): string {
  const chips = FILTROS.map((f) => {
    const n = contagens[f.id];
    const ativo = f.id === filtro;
    return (
      `<button type="button" class="fav-filtro mun-nav-pill"` +
      ` data-fav-filtro="${esc(f.id)}"` +
      ` aria-pressed="${ativo ? "true" : "false"}">` +
      `${esc(f.rotulo)}` +
      `<span class="fav-filtro-contagem" aria-hidden="true">${n}</span>` +
      `<span class="sr-only"> (${n})</span>` +
      `</button>`
    );
  }).join("");
  return (
    `<nav class="fav-filtros mun-nav-secoes" aria-label="Filtrar favoritos por tipo">` +
    `<div class="mun-nav-secoes-rolagem">${chips}</div>` +
    `</nav>`
  );
}

function htmlAtalhosInteligentes(lista: readonly Favorito[]): string {
  const partes: string[] = [];
  const hrefMun = hrefCompararMunicipiosFavoritos(lista);
  if (hrefMun) {
    partes.push(
      `<a class="fav-atalho fav-atalho--destaque" href="${esc(hrefMun)}">` +
        `Comparar meus municípios favoritos</a>`,
    );
  }
  const hrefEst = hrefCompararEstadosFavoritos(lista);
  if (hrefEst) {
    partes.push(
      `<a class="fav-atalho fav-atalho--destaque" href="${esc(hrefEst)}">` +
        `Comparar meus estados favoritos</a>`,
    );
  }
  const hrefMod = hrefDueloModelosFavoritos(lista);
  if (hrefMod) {
    partes.push(
      `<a class="fav-atalho fav-atalho--destaque" href="${esc(hrefMod)}">` +
        `Duelar modelos favoritos</a>`,
    );
  }
  if (!partes.length) return "";
  return (
    `<div class="fav-atalhos" role="group" aria-label="Atalhos de comparação">` +
    partes.join("") +
    `</div>`
  );
}

/** HTML do botão Limpar todos (confirmação em 2 cliques). */
export function botaoLimparTodosFavoritos(confirmando = false): string {
  if (confirmando) {
    return (
      `<button type="button" class="fav-limpar" data-fav-limpar ` +
      `data-confirmando="true" aria-label="Confirmar limpeza de todos os favoritos">` +
      `Confirmar?</button>`
    );
  }
  return (
    `<button type="button" class="fav-limpar" data-fav-limpar ` +
    `aria-label="Limpar todos os favoritos">Limpar todos</button>`
  );
}

export function botaoLimparTodosConfirmando(botao: HTMLElement): boolean {
  return botao.getAttribute("data-confirmando") === "true";
}

export function sincronizarBotaoLimparTodos(
  botao: HTMLElement,
  confirmando: boolean,
): void {
  if (confirmando) {
    botao.setAttribute("data-confirmando", "true");
    botao.textContent = "Confirmar?";
    botao.setAttribute("aria-label", "Confirmar limpeza de todos os favoritos");
  } else {
    botao.removeAttribute("data-confirmando");
    botao.textContent = "Limpar todos";
    botao.setAttribute("aria-label", "Limpar todos os favoritos");
  }
}

/** Opções de busca/ordem da página (estado da UI). */
export type OpcoesPaginaFavoritos = {
  busca?: string;
  ordem?: OrdemFavoritos | string;
};

/**
 * Monta o HTML completo da página (sem ligar eventos).
 * Com lista vazia, ignora o filtro e mostra o estado vazio.
 */
export function htmlPaginaFavoritos(
  lista: readonly Favorito[],
  filtro: FiltroFavoritos = "todos",
  opcoes: OpcoesPaginaFavoritos = {},
): string {
  const busca = opcoes.busca ?? "";
  const ordem = normalizarOrdemFavoritos(opcoes.ordem);
  const contagens = contagensFavoritos(lista);
  const topo =
    `<p class="sobre-topo"><a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a> · ` +
    botaoCopiarLink() +
    " · " +
    botaoImprimir() +
    `</p>` +
    `<header class="municipio-cabecalho mun-hero">` +
    `<h2 class="municipio-titulo">Favoritos</h2>` +
    `<p class="municipio-sub mun-hero-meta">Itens salvos neste navegador (até 20). Nada sai do aparelho.</p>` +
    `</header>`;

  if (lista.length === 0) {
    return topo + htmlEstadoVazioFavoritos();
  }

  const porCategoria = filtrarFavoritos(lista, filtro);
  const visiveis = processarFavoritosVisiveis(porCategoria, busca, ordem);
  const buscando = consultaFavoritosAtiva(busca) !== "";
  const listaHtml =
    porCategoria.length === 0
      ? `<p class="fav-filtro-vazio" role="status">Nenhum item nesta categoria. Escolha outro filtro.</p>`
      : buscando && visiveis.length === 0
        ? htmlBuscaFavoritosVazia()
        : `<ul class="fav-lista" aria-label="Lista de favoritos">` +
          visiveis.map(htmlItemFavorito).join("") +
          `</ul>`;

  const resumo =
    buscando || filtro !== "todos"
      ? `${visiveis.length} de ${lista.length}`
      : `${lista.length} ${lista.length === 1 ? "favorito" : "favoritos"}`;

  return (
    topo +
    htmlFiltros(contagens, filtro) +
    htmlAtalhosInteligentes(lista) +
    htmlControlesFavoritos(busca, ordem) +
    `<div class="fav-barra-acoes">` +
    `<p class="fav-resumo" aria-live="polite">${esc(resumo)}</p>` +
    botaoLimparTodosFavoritos(false) +
    `</div>` +
    listaHtml
  );
}

let renderAtual = 0;
let filtroAtual: FiltroFavoritos = "todos";
let buscaAtual = "";
let ordemAtual: OrdemFavoritos = "recentes";
let timerConfirmacaoLimpar: ReturnType<typeof setTimeout> | null = null;

function cancelarConfirmacaoLimpar(container: HTMLElement): void {
  if (timerConfirmacaoLimpar != null) {
    clearTimeout(timerConfirmacaoLimpar);
    timerConfirmacaoLimpar = null;
  }
  const botao = container.querySelector<HTMLElement>("[data-fav-limpar]");
  if (botao && botaoLimparTodosConfirmando(botao)) {
    sincronizarBotaoLimparTodos(botao, false);
  }
}

function opcoesUiAtual(): OpcoesPaginaFavoritos {
  return { busca: buscaAtual, ordem: ordemAtual };
}

function pintar(
  container: HTMLElement,
  armazem: Armazem | null,
  filtro: FiltroFavoritos,
  restaurarFocoBusca = false,
): void {
  const lista = listarFavoritos(armazem);
  // Filtro inválido com lista vazia some; com itens, mantém a categoria.
  const filtroEfetivo =
    lista.length === 0
      ? "todos"
      : FILTROS.some((f) => f.id === filtro)
        ? filtro
        : "todos";
  filtroAtual = filtroEfetivo;
  if (lista.length === 0) {
    buscaAtual = "";
    ordemAtual = "recentes";
  }
  const campoAntes = restaurarFocoBusca
    ? container.querySelector<HTMLInputElement>("[data-fav-busca]")
    : null;
  const selInicio = campoAntes?.selectionStart ?? null;
  const selFim = campoAntes?.selectionEnd ?? null;
  container.innerHTML = htmlPaginaFavoritos(
    lista,
    filtroEfetivo,
    opcoesUiAtual(),
  );
  if (restaurarFocoBusca) {
    const campo = container.querySelector<HTMLInputElement>("[data-fav-busca]");
    if (campo) {
      campo.focus({ preventScroll: true });
      if (selInicio != null && selFim != null) {
        try {
          campo.setSelectionRange(selInicio, selFim);
        } catch {
          // type=search em alguns ambientes de teste
        }
      }
    }
  }
}

/** Itens atualmente visíveis (categoria + busca + ordem). */
function favoritosVisiveisAgora(armazem: Armazem | null): Favorito[] {
  const lista = listarFavoritos(armazem);
  const porCategoria = filtrarFavoritos(lista, filtroAtual);
  return processarFavoritosVisiveis(porCategoria, buscaAtual, ordemAtual);
}

function ligarInteracoes(
  container: HTMLElement,
  armazem: Armazem | null,
): () => void {
  const aoClicar = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo?.closest) return;

    const filtroBtn = alvo.closest<HTMLElement>("[data-fav-filtro]");
    if (filtroBtn) {
      const id = (filtroBtn.getAttribute("data-fav-filtro") ??
        "") as FiltroFavoritos;
      if (!FILTROS.some((f) => f.id === id)) return;
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, id);
      return;
    }

    const limparBuscaBtn = alvo.closest<HTMLElement>("[data-fav-busca-limpar]");
    if (limparBuscaBtn) {
      buscaAtual = "";
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, filtroAtual);
      container
        .querySelector<HTMLInputElement>("[data-fav-busca]")
        ?.focus({ preventScroll: true });
      return;
    }

    const copiarBtn = alvo.closest<HTMLElement>("[data-fav-copiar-lista]");
    if (copiarBtn) {
      void copiarListaFavoritos(copiarBtn, favoritosVisiveisAgora(armazem));
      return;
    }

    const removerBtn = alvo.closest<HTMLElement>("[data-fav-remover]");
    if (removerBtn) {
      const id = (removerBtn.getAttribute("data-fav-remover") ?? "").trim();
      if (!id) return;
      removerFavorito(id, armazem);
      mostrarToast("Removido dos favoritos");
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, filtroAtual);
      return;
    }

    const limparBtn = alvo.closest<HTMLElement>("[data-fav-limpar]");
    if (limparBtn) {
      if (botaoLimparTodosConfirmando(limparBtn)) {
        if (timerConfirmacaoLimpar != null) {
          clearTimeout(timerConfirmacaoLimpar);
          timerConfirmacaoLimpar = null;
        }
        limparFavoritos(armazem);
        mostrarToast("Favoritos limpos");
        filtroAtual = "todos";
        buscaAtual = "";
        ordemAtual = "recentes";
        pintar(container, armazem, "todos");
        return;
      }
      sincronizarBotaoLimparTodos(limparBtn, true);
      if (timerConfirmacaoLimpar != null) clearTimeout(timerConfirmacaoLimpar);
      timerConfirmacaoLimpar = setTimeout(() => {
        timerConfirmacaoLimpar = null;
        sincronizarBotaoLimparTodos(limparBtn, false);
      }, MS_CONFIRMAR_LIMPAR_FAVORITOS);
    }
  };

  const aoInput = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo?.closest) return;
    const campo = alvo.closest<HTMLInputElement>("[data-fav-busca]");
    if (!campo) return;
    buscaAtual = campo.value;
    cancelarConfirmacaoLimpar(container);
    pintar(container, armazem, filtroAtual, true);
  };

  const aoChange = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo?.closest) return;
    const sel = alvo.closest<HTMLSelectElement>("[data-fav-ordem]");
    if (!sel) return;
    ordemAtual = normalizarOrdemFavoritos(sel.value);
    cancelarConfirmacaoLimpar(container);
    pintar(container, armazem, filtroAtual);
  };

  container.addEventListener("click", aoClicar);
  container.addEventListener("input", aoInput);
  container.addEventListener("change", aoChange);
  return () => {
    container.removeEventListener("click", aoClicar);
    container.removeEventListener("input", aoInput);
    container.removeEventListener("change", aoChange);
    cancelarConfirmacaoLimpar(container);
  };
}

let desligarAtual: (() => void) | null = null;

/**
 * Renderiza `#/favoritos` no container (só localStorage; sem carregar dados).
 */
export function renderizarFavoritos(
  container: HTMLElement,
  armazem: Armazem | null = armazemPadrao(),
): void {
  const id = ++renderAtual;
  document.title = tituloPagina("Favoritos");
  desligarAtual?.();
  desligarAtual = null;
  if (id !== renderAtual) return;
  // Entrada limpa a cada visita à rota (interações na página usam `pintar`).
  filtroAtual = "todos";
  buscaAtual = "";
  ordemAtual = "recentes";
  pintar(container, armazem, filtroAtual);
  desligarAtual = ligarInteracoes(container, armazem);
}
