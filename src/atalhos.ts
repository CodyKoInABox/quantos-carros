/**
 * Atalhos de teclado:
 * "/" ou Ctrl/Cmd+K abre a busca global,
 * "f" foca o filtro da página (no mapa, a busca dos presets rápidos),
 * "Esc" limpa o filtro de tabela (ou tira o foco se já estiver vazio),
 * fecha listas/painéis/ajuda/busca global, "?" abre a ajuda,
 * "g" + tecla navega entre páginas (m/b/r/u/e/c/d/x/p/s),
 * "a" sorteia uma cidade no mapa (quando ligado),
 * "t" alterna o tema claro/escuro, "l" copia o link da página,
 * "r" copia o resumo da página ou cidade selecionada,
 * "c" baixa o CSV e "p" o cartão PNG da visão atual (quando visíveis;
 * com acorde "g" pendente, "p" navega para Pesquisa),
 * "i" inverte a ordem do comparador, "s" sorteia um duelo (ou um preset
 * rápido no mapa) e "m" alterna
 * Ignorar "Sem modelo informado" (quando visíveis),
 * "v" favorita ou desfavorita a cidade atual (ficha ou cartão do mapa).
 * Também o botão "Cidade aleatória", que leva a um município sorteado.
 */

import { carregarAjudaAtalhosTeclado } from "./acessibilidade";
import type { MunicipioFeature, Municipios } from "./dados";
import { elementoVisivel } from "./copiar-link";
import {
  HASH_BRASIL,
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_PESQUISA,
  HASH_SOBRE,
  hashMunicipio,
} from "./rotas";

// ----- Atalhos de teclado -----

/** Tempo máximo (ms) entre "g" e a segunda tecla do acorde. */
export const TEMPO_ACORDE_G_MS = 800;

/** Hash do mapa (navegação "g m"). */
export const HASH_MAPA = "#/";

/** Segunda tecla do acorde "g" → rota. */
export const ROTAS_ACORDE_G: Readonly<Record<string, string>> = {
  m: HASH_MAPA,
  b: HASH_BRASIL,
  r: "#/ranking",
  u: "#/ranking/municipios",
  e: "#/ranking/estados",
  c: "#/comparar",
  d: HASH_DESTAQUES,
  x: HASH_EXCLUSIVOS,
  p: HASH_PESQUISA,
  s: HASH_SOBRE,
};

export interface TeclaAtalho {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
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

/** Modificadores que desativam os atalhos (Shift é permitido para "?"). */
export function temModificadorAtalho(ev: TeclaAtalho): boolean {
  return !!(ev.ctrlKey || ev.metaKey || ev.altKey);
}

/** "/" foca a busca, exceto dentro de campos de texto ou com Ctrl/Meta/Alt. */
export function deveFocarBusca(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
): boolean {
  if (ev.key !== "/" || ev.defaultPrevented || ev.isComposing) return false;
  if (temModificadorAtalho(ev)) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * Ctrl+K / Cmd+K abre a busca global (palette).
 * Vale também com foco em campos de texto (atalho de aplicativo); K sozinho
 * nunca dispara.
 */
export function deveAbrirBuscaGlobal(ev: TeclaAtalho): boolean {
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "k" && ev.key !== "K") return false;
  if (ev.altKey) return false;
  return !!(ev.ctrlKey || ev.metaKey);
}

/** "?" alterna a janela de ajuda (Shift+/); ignora campos e Ctrl/Meta/Alt. */
export function deveAlternarAjuda(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
): boolean {
  if (ev.key !== "?" || ev.defaultPrevented || ev.isComposing) return false;
  if (temModificadorAtalho(ev)) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "a" / "A" sorteia uma cidade no mapa. Livre: não conflita com "/", "?", Esc,
 * nem com o acorde "g" (cujas segundas teclas são m/b/r/u/e/c/d/x/p/s).
 */
export function deveSortearCidadeAleatoria(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
): boolean {
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "a" && ev.key !== "A") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "t" / "T" alterna o tema claro/escuro. Ignora modificadores, campos editáveis
 * e o acorde "g" pendente (não é segunda tecla de navegação).
 */
export function deveAlternarTema(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "t" && ev.key !== "T") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "l" / "L" copia o link da página. Nunca intercepta Ctrl+L / Cmd+L (barra de
 * endereço); também ignora Alt, campos editáveis e o acorde "g" pendente.
 */
export function deveCopiarLink(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "l" && ev.key !== "L") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "r" / "R" copia o resumo da página ou cidade selecionada. Com o acorde "g"
 * pendente, cede para "g r" (ranking); também ignora modificadores e campos.
 */
export function deveCopiarResumo(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "r" && ev.key !== "R") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "c" / "C" baixa o CSV da visão atual. Com o acorde "g" pendente, cede para
 * "g c" (comparador); também ignora modificadores e campos.
 */
export function deveBaixarCsv(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "c" && ev.key !== "C") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "p" / "P" baixa o cartão PNG da visão atual. Com o acorde "g" pendente, cede
 * para "g p" (Pesquisa); também ignora modificadores e campos.
 */
export function deveBaixarCartaoPng(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "p" && ev.key !== "P") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "f" / "F" foca o filtro da página atual (tabela, busca dos destaques; no mapa,
 * a busca dos presets rápidos). Livre: não conflita com
 * "/", "?", Esc, "a"/"t"/"l"/"r"/"c"/"p"/"i"/"s"/"m" nem com o acorde "g"
 * (segundas teclas m/b/r/u/e/c/d/x/p/s). Com o acorde "g" pendente, cede e não
 * dispara.
 */
export function deveFocarFiltroTabela(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "f" && ev.key !== "F") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "i" / "I" aciona "Inverter ordem" no comparador visível. Livre: não conflita
 * com o acorde "g"; ignora modificadores e campos editáveis.
 */
export function deveInverterOrdem(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "i" && ev.key !== "I") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "s" / "S" aciona "Sortear duelo" (ou o sorteio equivalente do comparador)
 * ou, no mapa, o botão "Aleatório" dos presets rápidos. Com o acorde "g"
 * pendente, cede para "g s" (Sobre); também ignora modificadores e campos
 * editáveis.
 */
export function deveSortearDuelo(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "s" && ev.key !== "S") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "m" / "M" alterna Ignorar "Sem modelo informado" (`?com_modelo=1`).
 * Com o acorde "g" pendente, cede para "g m" (Mapa); também ignora
 * modificadores e campos editáveis.
 */
export function deveAlternarComModelo(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "m" && ev.key !== "M") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/**
 * "v" / "V" favorita ou desfavorita a cidade atual. Livre: não conflita com o
 * acorde "g"; ignora modificadores, campos editáveis e o acorde "g" pendente.
 */
export function ehAtalhoFavoritar(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  acordeGPendente = false,
): boolean {
  if (acordeGPendente) return false;
  if (ev.defaultPrevented || ev.isComposing) return false;
  if (ev.key !== "v" && ev.key !== "V") return false;
  if (temModificadorAtalho(ev) || ev.shiftKey) return false;
  return !ehCampoDeTexto(alvo);
}

/** Verdadeiro se o botão de favoritar é o principal (texto visível, não só ícone). */
function ehFavoritoPrincipal(botao: HTMLElement): boolean {
  const span = botao.querySelector("span");
  if (!span) return true;
  const cls =
    typeof span.className === "string"
      ? span.className
      : ((span as HTMLElement & { className?: { baseVal?: string } }).className
          ?.baseVal ?? "");
  return !/\bsr-only\b/.test(cls);
}

/**
 * Botão principal de favoritar da cidade atual:
 * - em `#/municipio/<ibge>`, o `[data-favorito]` do código da rota (não
 *   estrelas compactas de outras cidades);
 * - no mapa, o favoritar dentro do cartão rápido `#info` (cabeçalho).
 * Ignora ocultos/desabilitados; null se não houver cidade atual.
 */
export function alvoAtalhoFavoritar(
  doc: Document,
  hash: string,
): HTMLElement | null {
  const codigo = codigoDaRota(hash);
  if (codigo) {
    const candidatos: HTMLElement[] = [];
    for (const botao of doc.querySelectorAll<HTMLElement>(
      `[data-favorito="${codigo}"]`,
    )) {
      if (!elementoVisivel(botao)) continue;
      if ((botao as HTMLButtonElement).disabled) continue;
      candidatos.push(botao);
    }
    if (!candidatos.length) return null;
    return candidatos.find(ehFavoritoPrincipal) ?? candidatos[0]!;
  }

  const info =
    doc.getElementById?.("info") ??
    doc.querySelector?.<HTMLElement>("#info") ??
    null;
  if (!info || (info as HTMLElement).hidden) return null;
  if (!elementoVisivel(info as HTMLElement)) return null;

  for (const botao of (info as HTMLElement).querySelectorAll<HTMLElement>(
    "[data-favorito]",
  )) {
    if (!elementoVisivel(botao)) continue;
    if ((botao as HTMLButtonElement).disabled) continue;
    return botao;
  }
  return null;
}

/**
 * Aciona o botão de favoritar da cidade atual (ficha ou cartão do mapa).
 * Se não houver cidade atual / botão visível, não faz nada.
 */
export function acionarAtalhoFavoritar(
  doc: Document = document,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): void {
  alvoAtalhoFavoritar(doc, hash)?.click();
}

/**
 * Controles do filtro `?com_modelo=1` nas páginas que o exibem:
 * ranking (`#rmm-com-modelo`), marca (`#mm-com-modelo`), exclusivos
 * (`#exc-com-modelo`), comparar/marcas (`#cmp-mm-com-modelo`), além de
 * `[data-com-modelo]` (checkbox, botão ou link).
 */
export const SELETOR_COM_MODELO =
  "#rmm-com-modelo, #mm-com-modelo, #exc-com-modelo, #cmp-mm-com-modelo, [data-com-modelo]";

/**
 * Primeiro controle de Ignorar "Sem modelo informado" visível e habilitado
 * (checkbox, botão ou link), ou null.
 */
export function controleComModeloVisivel(
  doc: Document = document,
): HTMLElement | null {
  for (const el of doc.querySelectorAll<HTMLElement>(SELETOR_COM_MODELO)) {
    if (!elementoVisivel(el)) continue;
    if ((el as HTMLInputElement | HTMLButtonElement).disabled) continue;
    return el;
  }
  return null;
}

/**
 * Aciona o controle de Ignorar "Sem modelo informado" visível. Se não houver
 * controle visível e habilitado, não faz nada.
 */
export function acionarComModelo(doc: Document = document): void {
  controleComModeloVisivel(doc)?.click();
}

/** Primeiro botão `[data-inverter-ordem]` visível e habilitado, ou null. */
export function botaoInverterOrdemVisivel(
  doc: Document = document,
): HTMLElement | null {
  for (const botao of doc.querySelectorAll<HTMLElement>(
    "[data-inverter-ordem]",
  )) {
    if (!elementoVisivel(botao)) continue;
    if ((botao as HTMLButtonElement).disabled) continue;
    return botao;
  }
  return null;
}

/**
 * Aciona o botão "Inverter ordem" visível. Se não houver botão visível e
 * habilitado, não faz nada.
 */
export function acionarInverterOrdem(doc: Document = document): void {
  botaoInverterOrdemVisivel(doc)?.click();
}

/** Seletor do botão "Aleatório" dos presets rápidos do mapa (atalho `s`). */
export const SELETOR_PRESET_ALEATORIO_MAPA =
  ".presets-mapa-aleatorio, [data-presets-aleatorio]";

/** Primeiro botão `[data-sortear-duelo]` visível e habilitado, ou null. */
export function botaoSortearDueloVisivel(
  doc: Document = document,
): HTMLElement | null {
  for (const botao of doc.querySelectorAll<HTMLElement>(
    "[data-sortear-duelo]",
  )) {
    if (!elementoVisivel(botao)) continue;
    if ((botao as HTMLButtonElement).disabled) continue;
    return botao;
  }
  return null;
}

/**
 * Aciona o botão "Sortear duelo" (ou sorteio equivalente) visível. Se não
 * houver botão visível e habilitado, não faz nada.
 */
export function acionarSortearDuelo(doc: Document = document): void {
  botaoSortearDueloVisivel(doc)?.click();
}

/**
 * Primeiro botão "Aleatório" dos presets rápidos do mapa visível e habilitado,
 * ou null.
 */
export function botaoPresetAleatorioMapaVisivel(
  doc: Document = document,
): HTMLElement | null {
  for (const botao of doc.querySelectorAll<HTMLElement>(
    SELETOR_PRESET_ALEATORIO_MAPA,
  )) {
    if (!elementoVisivel(botao)) continue;
    if ((botao as HTMLButtonElement).disabled) continue;
    return botao;
  }
  return null;
}

/**
 * Botão que a tecla "s" aciona: "Sortear duelo" visível e habilitado (ou o
 * sorteio equivalente do comparador); se não houver, o "Aleatório" dos
 * presets rápidos do mapa, visível e habilitado. Null se nenhum.
 */
export function botaoSorteioAtalhoS(
  doc: Document = document,
): HTMLElement | null {
  return botaoSortearDueloVisivel(doc) ?? botaoPresetAleatorioMapaVisivel(doc);
}

/**
 * Aciona o sorteio da tecla "s": "Sortear duelo" no comparador ou, no mapa,
 * o "Aleatório" dos presets rápidos. Se não houver botão visível e
 * habilitado, não faz nada.
 */
export function acionarSorteioAtalhoS(doc: Document = document): void {
  botaoSorteioAtalhoS(doc)?.click();
}

/**
 * Verdadeiro se `el` é um `input[type="search"]` de filtro de tabela.
 * Exclui a busca global do cabeçalho e comboboxes de seleção (mapa / comparar).
 */
export function ehFiltroTabela(
  el: Element | null | undefined,
  buscaGlobal: HTMLElement,
): el is HTMLInputElement {
  if (!el) return false;
  const tag = ((el as HTMLElement).tagName ?? "").toUpperCase();
  if (tag !== "INPUT") return false;
  const input = el as HTMLInputElement;
  if (input.type !== "search") return false;
  if (buscaGlobal.contains(input)) return false;
  if (input.disabled) return false;
  if (
    typeof input.getAttribute === "function" &&
    input.getAttribute("role") === "combobox"
  ) {
    return false;
  }
  return true;
}

/**
 * Primeiro `input[type="search"]` de filtro de tabela visível e habilitado.
 * Ignora a busca global do cabeçalho (`buscaGlobal`) e comboboxes de seleção
 * (mapa / comparar), que já usam "/" ou são pickers — não filtros de tabela.
 */
export function filtroTabelaVisivel(
  doc: Document,
  buscaGlobal: HTMLElement,
): HTMLInputElement | null {
  for (const el of doc.querySelectorAll<HTMLInputElement>(
    'input[type="search"]',
  )) {
    if (!ehFiltroTabela(el, buscaGlobal)) continue;
    if (!elementoVisivel(el)) continue;
    return el;
  }
  return null;
}

/**
 * Esc no filtro de tabela: com texto, limpa e dispara `input` (mantém o foco);
 * vazio, remove o foco. Devolve `true` se tratou (chame `preventDefault`).
 * Padroniza Chrome/Firefox/Safari — Firefox/Safari não limpam `type="search"`
 * no Esc de forma uniforme.
 */
export function tratarEscFiltroTabela(
  ev: TeclaAtalho,
  filtro: HTMLInputElement,
): boolean {
  if (ev.key !== "Escape" || ev.defaultPrevented) return false;
  if (temModificadorAtalho(ev)) return false;
  if (filtro.value) {
    filtro.value = "";
    filtro.dispatchEvent(new Event("input", { bubbles: true }));
  } else {
    filtro.blur();
  }
  return true;
}

/**
 * Foca, seleciona o texto e rola até o filtro visível da página (tabela, busca
 * dos destaques ou busca dos presets rápidos do mapa).
 * Devolve `true` se encontrou um alvo; `false` se a página não tem filtro
 * (ex.: mapa `#/` ou `#/sobre`) — sem erro.
 */
export function focarFiltroTabela(
  doc: Document,
  buscaGlobal: HTMLElement,
): boolean {
  const filtro = filtroTabelaVisivel(doc, buscaGlobal);
  if (!filtro) return false;
  filtro.focus();
  filtro.select();
  if (typeof filtro.scrollIntoView === "function") {
    filtro.scrollIntoView({ block: "nearest" });
  }
  return true;
}

/** Rota do acorde "g" + tecla, ou null se a segunda tecla não for válida. */
export function rotaDoAcordeG(tecla: string): string | null {
  const k = tecla.length === 1 ? tecla.toLowerCase() : tecla;
  return ROTAS_ACORDE_G[k] ?? null;
}

export type ResultadoAcordeG =
  | { tipo: "iniciar" }
  | { tipo: "navegar"; hash: string }
  | { tipo: "cancelar" }
  | { tipo: "ignorar" };

/**
 * Máquina do acorde "g" + tecla. `pendente` = "g" já foi pressionado e ainda
 * não expirou; `expirado` = o timeout já passou (cancela sem consumir a tecla).
 */
export function processarAcordeG(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  pendente: boolean,
  opcoes: { modalAberto: boolean; expirado?: boolean },
): ResultadoAcordeG {
  if (ev.defaultPrevented || ev.isComposing) return { tipo: "ignorar" };

  const bloqueado =
    opcoes.modalAberto || ehCampoDeTexto(alvo) || temModificadorAtalho(ev);

  if (pendente && opcoes.expirado) {
    return { tipo: "cancelar" };
  }

  if (bloqueado) {
    return pendente ? { tipo: "cancelar" } : { tipo: "ignorar" };
  }

  if (pendente) {
    const hash = rotaDoAcordeG(ev.key);
    if (hash) return { tipo: "navegar", hash };
    return { tipo: "cancelar" };
  }

  if (ev.key === "g" || ev.key === "G") return { tipo: "iniciar" };
  return { tipo: "ignorar" };
}

export type AcaoEsc =
  | "ajuda"
  | "busca-global"
  | "filtros-mapa"
  | "busca"
  | "painel"
  | "info"
  | null;

export interface EstadoEsc {
  /** Janela de atalhos aberta. */
  ajudaAberta?: boolean;
  /** Palette de busca global (Ctrl+K) aberta. */
  buscaGlobalAberta?: boolean;
  /** Gaveta mobile de filtros do mapa aberta. */
  filtrosMapaAberto?: boolean;
  /** Lista de resultados da busca do topo aberta. */
  buscaAberta: boolean;
  /** Foco dentro da busca do topo. */
  buscaFocada: boolean;
  /** "Mais filtros" ou "Período" aberto no mapa. */
  painelAberto: boolean;
  /** Cartão de informações da cidade visível no mapa. */
  infoVisivel: boolean;
}

/**
 * O que o Esc deve fechar, na ordem: ajuda, busca global, filtros do mapa
 * (mobile), busca do topo, painel do mapa, cartão.
 */
export function acaoEsc(ev: TeclaAtalho, estado: EstadoEsc): AcaoEsc {
  if (ev.key !== "Escape" || ev.defaultPrevented) return null;
  if (temModificadorAtalho(ev)) return null;
  if (estado.ajudaAberta) return "ajuda";
  if (estado.buscaGlobalAberta) return "busca-global";
  if (estado.filtrosMapaAberto) return "filtros-mapa";
  if (estado.buscaAberta || estado.buscaFocada) return "busca";
  if (estado.painelAberto) return "painel";
  if (estado.infoVisivel) return "info";
  return null;
}

import type { ControleAjudaAtalhos } from "./atalhos-teclado";
import type { ItemBusca } from "./busca";
import type { ControleBuscaGlobal } from "./busca-global";

export interface OpcoesBuscaGlobalAtalhos {
  municipios: Municipios;
  ufs: Record<string, string>;
  tipos?: readonly { coluna: string; rotulo: string }[];
  carregarMarcas?: () => Promise<ItemBusca[]>;
  /** Malha municipal para "Usar minha localização" (lazy). */
  carregarMalha?: () => Promise<MunicipioFeature>;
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
  /** Gaveta mobile de filtros do mapa aberta? */
  filtrosMapaAberto?: () => boolean;
  /** Fecha a gaveta mobile de filtros do mapa. */
  fecharFiltrosMapa?: () => void;
  /** Dados para a busca global (Ctrl+K); se omitido, o atalho não abre. */
  buscaGlobal?: OpcoesBuscaGlobalAtalhos;
  /** Sorteia uma cidade no mapa (tecla A). Só chamado se definido. */
  aoCidadeAleatoria?: () => void;
  /** Alterna o tema claro/escuro (tecla T). Só chamado se definido. */
  aoAlternarTema?: () => void;
  /** Copia o link da página (tecla L). Só chamado se definido. */
  aoCopiarLink?: () => void;
  /** Copia o resumo da página ou cidade (tecla R). Só chamado se definido. */
  aoCopiarResumo?: () => void;
  /** Baixa o CSV da visão atual (tecla C). Só chamado se definido. */
  aoBaixarCsv?: () => void;
  /** Baixa o cartão PNG da visão atual (tecla P). Só chamado se definido. */
  aoBaixarCartaoPng?: () => void;
  /** Favorita ou desfavorita a cidade atual (tecla V). Só chamado se definido. */
  aoFavoritar?: () => void;
  /** Navega para um hash (testes podem injetar). */
  irPara?: (hash: string) => void;
  /** Relógio injetável (testes do acorde g). */
  agora?: () => number;
  /** Timeout do acorde g em ms (padrão TEMPO_ACORDE_G_MS). */
  tempoAcordeMs?: number;
  /** Onde montar o dialog de ajuda (padrão: document.body). */
  raizAjuda?: HTMLElement;
}

/** Liga os atalhos "/", "f", "Esc", "?", "a", "t", "l", "r", "c", "p", "i", "s", "m", "v", "g …" e a janela de ajuda. */
export function ligarAtalhos(
  opcoes: OpcoesAtalhos,
  doc: Document = document,
): void {
  const input = opcoes.busca.querySelector<HTMLInputElement>("input");
  if (!input) return;
  const lista = opcoes.busca.querySelector<HTMLElement>(".busca-lista");
  const paineis = opcoes.paineis ?? [];
  const irPara =
    opcoes.irPara ??
    ((hash: string) => {
      window.location.hash = hash;
    });
  const agora = opcoes.agora ?? (() => Date.now());
  const tempoAcorde = opcoes.tempoAcordeMs ?? TEMPO_ACORDE_G_MS;

  const raiz = opcoes.raizAjuda ?? doc.body;
  // A janela de ajuda (markup + montagem) só é carregada na primeira abertura.
  let ajuda: ControleAjudaAtalhos | null = null;
  let carregandoAjuda: Promise<ControleAjudaAtalhos | null> | null = null;
  /** Aberturas/fechamentos pedidos enquanto o módulo da ajuda carrega. */
  let alternanciasPendentes = 0;
  let falhaAjuda = false;

  // Busca global (Ctrl+K): lazy import, fora do chunk inicial.
  let buscaGlobal: ControleBuscaGlobal | null = null;
  let carregandoBuscaGlobal: Promise<ControleBuscaGlobal | null> | null = null;
  let falhaBuscaGlobal = false;
  let aberturaBuscaGlobalPendente = false;

  let acordeDesde: number | null = null;
  let acordeTimer: ReturnType<typeof setTimeout> | undefined;

  const limparAcorde = () => {
    acordeDesde = null;
    if (acordeTimer !== undefined) {
      clearTimeout(acordeTimer);
      acordeTimer = undefined;
    }
  };

  const ajudaAberta = () => !!ajuda?.aberta();
  const buscaGlobalAberta = () => !!buscaGlobal?.aberta();
  const modalAberto = () => ajudaAberta() || buscaGlobalAberta();

  const carregarAjuda = () => {
    // Via acessibilidade.ts: mantém o markup/CSS fora do chunk inicial.
    carregandoAjuda ??= carregarAjudaAtalhosTeclado().then(
      (m) => {
        ajuda = m.criarAjudaAtalhos(doc, raiz, limparAcorde);
        falhaAjuda = !ajuda;
        return ajuda;
      },
      () => {
        falhaAjuda = true;
        return null;
      },
    );
    return carregandoAjuda;
  };

  const alternarAjuda = () => {
    if (ajuda) {
      if (ajuda.aberta()) ajuda.fechar();
      else ajuda.abrir();
      return;
    }
    if (falhaAjuda) return;
    alternanciasPendentes++;
    void carregarAjuda().then((controle) => {
      const abrir = alternanciasPendentes % 2 === 1;
      alternanciasPendentes = 0;
      if (controle && abrir) controle.abrir();
    });
  };

  const fecharAjuda = () => {
    ajuda?.fechar();
  };

  const carregarBuscaGlobal = () => {
    if (!opcoes.buscaGlobal) return Promise.resolve(null);
    carregandoBuscaGlobal ??= import("./busca-global").then(
      (m) => {
        buscaGlobal = m.criarBuscaGlobal(doc, raiz, {
          ...opcoes.buscaGlobal!,
          irPara,
        });
        falhaBuscaGlobal = !buscaGlobal;
        return buscaGlobal;
      },
      () => {
        falhaBuscaGlobal = true;
        return null;
      },
    );
    return carregandoBuscaGlobal;
  };

  const abrirBuscaGlobal = () => {
    if (!opcoes.buscaGlobal || falhaBuscaGlobal) return;
    if (buscaGlobal) {
      buscaGlobal.abrir();
      return;
    }
    aberturaBuscaGlobalPendente = true;
    void carregarBuscaGlobal().then((controle) => {
      if (aberturaBuscaGlobalPendente && controle) controle.abrir();
      aberturaBuscaGlobalPendente = false;
    });
  };

  const fecharBuscaGlobal = () => {
    buscaGlobal?.fechar();
  };

  doc.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    if (alvo?.closest?.("[data-atalhos-ajuda]")) {
      ev.preventDefault();
      alternarAjuda();
    }
    if (alvo?.closest?.("[data-busca-global]")) {
      ev.preventDefault();
      abrirBuscaGlobal();
    }
  });

  doc.addEventListener("keydown", (ev) => {
    const alvo = ev.target as (HTMLElement & AlvoTecla) | null;

    if (deveAbrirBuscaGlobal(ev) && opcoes.buscaGlobal) {
      ev.preventDefault();
      limparAcorde();
      if (buscaGlobalAberta()) fecharBuscaGlobal();
      else abrirBuscaGlobal();
      return;
    }

    if (deveAlternarAjuda(ev, alvo)) {
      ev.preventDefault();
      alternarAjuda();
      return;
    }

    const pendente = acordeDesde !== null;
    const expirado =
      pendente && agora() - (acordeDesde as number) > tempoAcorde;
    if (pendente && expirado) limparAcorde();
    const acordeGPendente = pendente && !expirado;
    const acorde = processarAcordeG(ev, alvo, acordeGPendente, {
      modalAberto: modalAberto(),
    });

    if (acorde.tipo === "iniciar") {
      ev.preventDefault();
      limparAcorde();
      acordeDesde = agora();
      acordeTimer = setTimeout(limparAcorde, tempoAcorde);
      return;
    }
    if (acorde.tipo === "navegar") {
      ev.preventDefault();
      limparAcorde();
      irPara(acorde.hash);
      return;
    }
    if (acorde.tipo === "cancelar") {
      limparAcorde();
      // Tecla inválida após "g": cancela sem atrapalhar outros atalhos.
    }

    if (
      opcoes.aoCidadeAleatoria &&
      deveSortearCidadeAleatoria(ev, alvo) &&
      !modalAberto()
    ) {
      ev.preventDefault();
      limparAcorde();
      opcoes.aoCidadeAleatoria();
      return;
    }

    if (
      opcoes.aoAlternarTema &&
      deveAlternarTema(ev, alvo, acordeGPendente) &&
      !modalAberto()
    ) {
      ev.preventDefault();
      limparAcorde();
      opcoes.aoAlternarTema();
      return;
    }

    if (
      opcoes.aoCopiarLink &&
      deveCopiarLink(ev, alvo, acordeGPendente) &&
      !modalAberto()
    ) {
      ev.preventDefault();
      limparAcorde();
      opcoes.aoCopiarLink();
      return;
    }

    if (
      opcoes.aoCopiarResumo &&
      deveCopiarResumo(ev, alvo, acordeGPendente) &&
      !modalAberto()
    ) {
      ev.preventDefault();
      limparAcorde();
      opcoes.aoCopiarResumo();
      return;
    }

    if (
      opcoes.aoBaixarCsv &&
      deveBaixarCsv(ev, alvo, acordeGPendente) &&
      !modalAberto()
    ) {
      ev.preventDefault();
      limparAcorde();
      opcoes.aoBaixarCsv();
      return;
    }

    if (
      opcoes.aoBaixarCartaoPng &&
      deveBaixarCartaoPng(ev, alvo, acordeGPendente) &&
      !modalAberto()
    ) {
      ev.preventDefault();
      limparAcorde();
      opcoes.aoBaixarCartaoPng();
      return;
    }

    if (
      deveInverterOrdem(ev, alvo, acordeGPendente) &&
      !modalAberto() &&
      botaoInverterOrdemVisivel(doc)
    ) {
      ev.preventDefault();
      limparAcorde();
      acionarInverterOrdem(doc);
      return;
    }

    if (
      deveSortearDuelo(ev, alvo, acordeGPendente) &&
      !modalAberto() &&
      botaoSorteioAtalhoS(doc)
    ) {
      ev.preventDefault();
      limparAcorde();
      acionarSorteioAtalhoS(doc);
      return;
    }

    if (
      deveAlternarComModelo(ev, alvo, acordeGPendente) &&
      !modalAberto() &&
      controleComModeloVisivel(doc)
    ) {
      ev.preventDefault();
      limparAcorde();
      acionarComModelo(doc);
      return;
    }

    if (
      opcoes.aoFavoritar &&
      ehAtalhoFavoritar(ev, alvo, acordeGPendente) &&
      !modalAberto()
    ) {
      ev.preventDefault();
      limparAcorde();
      opcoes.aoFavoritar();
      return;
    }

    if (
      deveFocarFiltroTabela(ev, alvo, acordeGPendente) &&
      !modalAberto() &&
      focarFiltroTabela(doc, opcoes.busca)
    ) {
      ev.preventDefault();
      limparAcorde();
      return;
    }

    if (deveFocarBusca(ev, alvo) && !modalAberto()) {
      ev.preventDefault();
      // Preferência: busca global (pílula Ctrl+K). Fallback: busca do topo.
      if (opcoes.buscaGlobal) {
        abrirBuscaGlobal();
        return;
      }
      input.focus();
      input.select();
      return;
    }

    // Com modal aberto, o Esc do dialog nativo fecha; não propaga para busca/painel.
    if (ev.key === "Escape" && ajudaAberta()) {
      fecharAjuda();
      ev.preventDefault();
      return;
    }
    if (ev.key === "Escape" && buscaGlobalAberta()) {
      fecharBuscaGlobal();
      ev.preventDefault();
      return;
    }

    // Esc no filtro de tabela (não a busca global): limpa o texto ou tira o foco.
    if (
      alvo &&
      ehFiltroTabela(alvo, opcoes.busca) &&
      tratarEscFiltroTabela(ev, alvo)
    ) {
      ev.preventDefault();
      return;
    }

    const aberto = paineis.filter((p) => p.open && !p.hidden);
    const acao = acaoEsc(ev, {
      ajudaAberta: ajudaAberta(),
      buscaGlobalAberta: buscaGlobalAberta(),
      filtrosMapaAberto: !!opcoes.filtrosMapaAberto?.(),
      buscaAberta: !!lista && !lista.hidden,
      buscaFocada: doc.activeElement === input,
      painelAberto: aberto.length > 0,
      infoVisivel: !!opcoes.info && !opcoes.info.hidden,
    });
    if (acao === "ajuda") {
      fecharAjuda();
    } else if (acao === "busca-global") {
      fecharBuscaGlobal();
      ev.preventDefault();
    } else if (acao === "filtros-mapa") {
      opcoes.fecharFiltrosMapa?.();
      ev.preventDefault();
    } else if (acao === "busca") {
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
