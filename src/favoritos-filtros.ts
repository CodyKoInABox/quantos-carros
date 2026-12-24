/**
 * Busca instantânea, ordenação e "Copiar lista" da página `#/favoritos`.
 * Helpers puros + HTML dos controles (sem DOM).
 * Polimento UX/a11y: `favoritos-ux-moderno.css` +
 * `estados-feedback-ux-moderno.css` (não editar style.css/main.ts).
 */

import "./favoritos-ux-moderno.css";
import "./estados-feedback-ux-moderno.css";
import { normalizar } from "./busca";
import { copiarTexto } from "./clipboard";
import type { Favorito, TipoFavorito } from "./favoritos";
import { esc } from "./html";
import { URL_CANONICA } from "./seo-meta";
import { mostrarToast } from "./toast";

/** Critérios de ordenação da lista de favoritos. */
export type OrdemFavoritos = "recentes" | "nome" | "tipo";

/** Opções do seletor (rótulos visíveis). */
export const OPCOES_ORDEM_FAVORITOS: readonly {
  id: OrdemFavoritos;
  rotulo: string;
}[] = [
  { id: "recentes", rotulo: "Mais recentes" },
  { id: "nome", rotulo: "Nome A–Z" },
  { id: "tipo", rotulo: "Tipo" },
] as const;

/**
 * Ordem canônica "Por tipo": Município → Estado → Marca → Modelo →
 * demais (Região, Pesquisa / consultas). "Exclusivo" no enunciado mapeia
 * ao restante após marca/modelo (itens de exclusivos são marca/modelo).
 */
export const ORDEM_TIPO_FAVORITO: readonly TipoFavorito[] = [
  "municipio",
  "estado",
  "marca",
  "modelo",
  "regiao",
  "pesquisa",
] as const;

const PESO_TIPO: Record<TipoFavorito, number> = {
  municipio: 0,
  estado: 1,
  marca: 2,
  modelo: 3,
  regiao: 4,
  pesquisa: 5,
};

const BADGE_TIPO: Record<TipoFavorito, string> = {
  municipio: "Município",
  estado: "Estado",
  regiao: "Região",
  marca: "Marca",
  modelo: "Modelo",
  pesquisa: "Pesquisa",
};

export const TEXTO_LISTA_COPIADA = "Lista copiada!";
export const TEXTO_LISTA_FALHOU = "Não foi possível copiar";

/** Aceita só ids conhecidos; inválido → `recentes`. */
export function normalizarOrdemFavoritos(
  valor: string | null | undefined,
): OrdemFavoritos {
  if (valor === "nome" || valor === "tipo" || valor === "recentes")
    return valor;
  return "recentes";
}

/** Texto de busca normalizado (minúsculas, sem acento). */
export function consultaFavoritosAtiva(
  busca: string | null | undefined,
): string {
  return normalizar(busca ?? "");
}

/**
 * Filtra por título/subtítulo (insensível a acento e maiúsculas).
 * Consulta vazia devolve cópia da lista.
 */
export function buscarFavoritos(
  lista: readonly Favorito[],
  busca: string | null | undefined,
): Favorito[] {
  const q = consultaFavoritosAtiva(busca);
  if (!q) return [...lista];
  const tokens = q.split(" ").filter(Boolean);
  return lista.filter((f) => {
    const alvo = normalizar(
      f.titulo + " " + (f.subtitulo ?? "") + " " + BADGE_TIPO[f.tipo],
    );
    if (alvo.includes(q)) return true;
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
}

/**
 * Ordena sem mutar a entrada.
 * - `recentes`: `salvoEm` desc (empate por título).
 * - `nome`: `localeCompare` pt-BR no título.
 * - `tipo`: Município → Estado → Marca → Modelo → Região → Pesquisa;
 *   empate por título.
 */
export function ordenarFavoritos(
  lista: readonly Favorito[],
  ordem: OrdemFavoritos | string | null | undefined,
): Favorito[] {
  const o = normalizarOrdemFavoritos(
    typeof ordem === "string" ? ordem : undefined,
  );
  const out = [...lista];
  if (o === "recentes") {
    out.sort(
      (a, b) =>
        b.salvoEm - a.salvoEm || a.titulo.localeCompare(b.titulo, "pt-BR"),
    );
    return out;
  }
  if (o === "nome") {
    out.sort(
      (a, b) =>
        a.titulo.localeCompare(b.titulo, "pt-BR") ||
        (PESO_TIPO[a.tipo] ?? 99) - (PESO_TIPO[b.tipo] ?? 99),
    );
    return out;
  }
  out.sort(
    (a, b) =>
      (PESO_TIPO[a.tipo] ?? 99) - (PESO_TIPO[b.tipo] ?? 99) ||
      a.titulo.localeCompare(b.titulo, "pt-BR"),
  );
  return out;
}

/** Busca + ordenação em um passo (cópia; não muta `lista`). */
export function processarFavoritosVisiveis(
  lista: readonly Favorito[],
  busca: string | null | undefined,
  ordem: OrdemFavoritos | string | null | undefined,
): Favorito[] {
  return ordenarFavoritos(buscarFavoritos(lista, busca), ordem);
}

/** URL canônica completa a partir do `href` `#/…`. */
export function urlOficialFavorito(
  href: string,
  base: string = URL_CANONICA,
): string {
  const h = href.startsWith("#") ? href : "#" + href;
  return base + h;
}

/**
 * Texto compartilhável dos favoritos visíveis.
 * Cabeçalho fixo + uma linha por item (nome + tipo) e a URL oficial.
 */
export function formatarTextoListaFavoritos(
  itens: readonly Favorito[],
  baseUrl: string = URL_CANONICA,
): string {
  const cabecalho = "Meus favoritos no Quantos Carros (SENATRAN/IBGE):";
  if (itens.length === 0) return cabecalho + "\n";
  const blocos = itens.map((f) => {
    const tipo = (f.subtitulo ?? "").trim() || BADGE_TIPO[f.tipo];
    const url = urlOficialFavorito(f.href, baseUrl);
    return `• ${f.titulo} — ${tipo}\n  ${url}`;
  });
  return cabecalho + "\n\n" + blocos.join("\n\n") + "\n";
}

/** Botão limpar (×) ao lado do campo de busca. */
export function botaoLimparBuscaFavoritos(visivel: boolean): string {
  return (
    `<button type="button" class="fav-busca-limpar" data-fav-busca-limpar ` +
    `aria-label="Limpar busca" title="Limpar busca"` +
    (visivel ? "" : " hidden") +
    `>×</button>`
  );
}

/** Botão "Limpar busca" no estado vazio da busca. */
export function botaoLimparBuscaFavoritosVazio(): string {
  return (
    `<button type="button" class="fav-busca-vazio-limpar filtro-limpar" ` +
    `data-fav-busca-limpar>Limpar busca</button>`
  );
}

/** HTML do estado vazio quando a busca não acha nada. */
export function htmlBuscaFavoritosVazia(): string {
  return (
    `<p class="fav-busca-vazio" role="status">` +
    `Nenhum favorito corresponde à busca. ` +
    botaoLimparBuscaFavoritosVazio() +
    `</p>`
  );
}

/** Estado de filtros/busca/ordem que justifica a pill "Limpar filtros". */
export type EstadoFiltrosFavoritos = {
  busca?: string | null;
  ordem?: OrdemFavoritos | string | null;
  /** Categoria ativa (`todos` = sem filtro de tipo). */
  filtroTipo?: string | null;
  /** UF ativa no filtro discreto de municípios. */
  filtroUf?: string | null;
};

/**
 * Há busca, ordenação ≠ padrão, tipo ≠ todos ou UF ativa?
 * Justifica a pill de divulgação progressiva "Limpar filtros".
 */
export function temFiltrosFavoritosAtivos(
  estado: EstadoFiltrosFavoritos,
): boolean {
  if (consultaFavoritosAtiva(estado.busca) !== "") return true;
  const ordem = normalizarOrdemFavoritos(
    typeof estado.ordem === "string" ? estado.ordem : undefined,
  );
  if (ordem !== "recentes") return true;
  const tipo = (estado.filtroTipo ?? "todos").trim();
  if (tipo && tipo !== "todos") return true;
  const uf = (estado.filtroUf ?? "").trim();
  return uf.length > 0;
}

/** Conta critérios ativos para escolher singular/plural do rótulo. */
export function qtdFiltrosFavoritosAtivos(
  estado: EstadoFiltrosFavoritos,
): number {
  let n = 0;
  if (consultaFavoritosAtiva(estado.busca) !== "") n += 1;
  const ordem = normalizarOrdemFavoritos(
    typeof estado.ordem === "string" ? estado.ordem : undefined,
  );
  if (ordem !== "recentes") n += 1;
  const tipo = (estado.filtroTipo ?? "todos").trim();
  if (tipo && tipo !== "todos") n += 1;
  if ((estado.filtroUf ?? "").trim()) n += 1;
  return n;
}

export function rotuloLimparFiltrosFavoritos(
  estado: EstadoFiltrosFavoritos,
): "Limpar filtro" | "Limpar filtros" {
  return qtdFiltrosFavoritosAtivos(estado) === 1
    ? "Limpar filtro"
    : "Limpar filtros";
}

/**
 * Pill discreto "Limpar filtros" (`data-fav-limpar-filtros`).
 * Só deve entrar no DOM quando {@link temFiltrosFavoritosAtivos}.
 */
export function botaoLimparFiltrosFavoritos(
  rotulo: "Limpar filtro" | "Limpar filtros" = "Limpar filtros",
): string {
  return (
    `<button type="button" class="filtro-limpar fav-limpar-filtros" ` +
    `data-fav-limpar-filtros aria-label="${esc(rotulo)}">` +
    `${esc(rotulo)}</button>`
  );
}

/**
 * Divulgação progressiva: devolve o pill só com filtro ativo; senão `""`.
 */
export function htmlLimparFiltrosFavoritosSeAtivo(
  estado: EstadoFiltrosFavoritos,
): string {
  if (!temFiltrosFavoritosAtivos(estado)) return "";
  return botaoLimparFiltrosFavoritos(rotuloLimparFiltrosFavoritos(estado));
}

/** Botão "Copiar lista" com status aria-live. */
export function botaoCopiarListaFavoritos(): string {
  return (
    `<span class="copiar-link-area fav-copiar-lista-area">` +
    `<button type="button" class="fav-copiar-lista" data-fav-copiar-lista ` +
    `title="Copiar nomes e links oficiais dos favoritos visíveis">` +
    `Copiar lista</button>` +
    `<span class="copiar-link-status" data-copiar-status role="status" ` +
    `aria-live="polite"></span>` +
    `</span>`
  );
}

/**
 * Controles de busca + ordenação + copiar (só quando há favoritos salvos).
 * Ocultos em `@media print` via CSS.
 */
export function htmlControlesFavoritos(
  busca = "",
  ordem: OrdemFavoritos | string = "recentes",
): string {
  const ordemOk = normalizarOrdemFavoritos(
    typeof ordem === "string" ? ordem : undefined,
  );
  const valor = busca;
  const temBusca = consultaFavoritosAtiva(valor) !== "";
  const idBusca = "fav-busca";
  const idOrdem = "fav-ordem";
  const opcoes = OPCOES_ORDEM_FAVORITOS.map(
    (o) =>
      `<option value="${esc(o.id)}"${o.id === ordemOk ? " selected" : ""}>` +
      `${esc(o.rotulo)}</option>`,
  ).join("");
  return (
    `<div class="fav-controles" data-fav-controles>` +
    `<div class="fav-busca" role="search">` +
    `<label class="sr-only" for="${idBusca}">Buscar favoritos</label>` +
    `<input type="search" id="${idBusca}" class="fav-busca-input" ` +
    `data-fav-busca placeholder="Buscar favoritos…" autocomplete="off" ` +
    `spellcheck="false" enterkeyhint="search" ` +
    `aria-label="Buscar favoritos" ` +
    `value="${esc(valor)}" />` +
    botaoLimparBuscaFavoritos(temBusca) +
    `</div>` +
    `<label class="fav-ordem-rotulo controle" for="${idOrdem}">` +
    `<span>Ordenar</span>` +
    `<select id="${idOrdem}" class="fav-ordem" data-fav-ordem ` +
    `aria-label="Ordenar favoritos">${opcoes}</select>` +
    `</label>` +
    botaoCopiarListaFavoritos() +
    `</div>`
  );
}

const temporizadoresAviso = new WeakMap<
  Element,
  ReturnType<typeof setTimeout>
>();

/** Aviso inline aria-live ao lado do botão (espelha `mostrarAviso` de copiar-link). */
export function mostrarAvisoCopiarLista(
  botao: Element,
  mensagem: string,
  ms = 2000,
): void {
  const status = botao.parentElement?.querySelector("[data-copiar-status]");
  if (!status) return;
  status.textContent = mensagem;
  const anterior = temporizadoresAviso.get(status);
  if (anterior) clearTimeout(anterior);
  temporizadoresAviso.set(
    status,
    setTimeout(() => {
      status.textContent = "";
      temporizadoresAviso.delete(status);
    }, ms),
  );
}

/**
 * Copia o texto da lista visível via `navigator.clipboard.writeText`
 * (com fallback) e mostra toast + aviso aria-live.
 */
export async function copiarListaFavoritos(
  botao: Element,
  itens: readonly Favorito[],
  baseUrl: string = URL_CANONICA,
): Promise<boolean> {
  const texto = formatarTextoListaFavoritos(itens, baseUrl);
  const ok = await copiarTexto(texto);
  if (ok) {
    mostrarAvisoCopiarLista(botao, TEXTO_LISTA_COPIADA);
    mostrarToast(TEXTO_LISTA_COPIADA);
  } else {
    mostrarAvisoCopiarLista(botao, TEXTO_LISTA_FALHOU);
    mostrarToast(TEXTO_LISTA_FALHOU);
  }
  return ok;
}
