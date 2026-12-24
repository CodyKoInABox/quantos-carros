/**
 * Busca/filtro rápido de cidade ou UF na seção «Cidades com mais»
 * de `#/marca/:slug` (também reutilizado em `#/modelo/...`).
 *
 * Opera só sobre as cidades já carregadas da marca/modelo
 * (`public/data/mm/marcas/`); não inventa totais. A posição oficial
 * (`#rank`) é preservada ao filtrar.
 */

import { normalizar } from "./busca";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { hashMunicipio } from "./rotas";

/** Placeholder discreto com exemplo cidade + UF. */
export const PLACEHOLDER_BUSCA_CIDADES_MARCA =
  "Buscar cidade ou UF (ex.: Curitiba, SP)...";

/** Estado vazio quando o filtro não casa com nenhuma cidade da lista. */
export const TEXTO_VAZIO_BUSCA_CIDADES_MARCA =
  "Nenhuma cidade corresponde a este filtro";

/** Máximo de linhas no painel rápido (lista completa continua no details). */
export const MAX_RESULTADOS_BUSCA_CIDADES_MARCA = 8;

/** Cidade mínima para o filtro rápido (com rank oficial opcional). */
export interface CidadeBuscaMarca {
  codigo: string;
  nome: string;
  uf: string;
  /** Total real de veículos da marca/modelo na cidade. */
  qtd: number;
  /** Posição 1-based no ranking por quantidade (lista completa). */
  posicaoOficial?: number;
}

/**
 * Normaliza a consulta de cidade/UF: tira pontuação tipográfica
 * (`Curitiba, SP` → `curitiba sp`), acentos e caixa.
 */
export function normalizarBuscaCidadeUf(texto: string): string {
  return normalizar(
    texto
      .replace(/[?!¿¡]+/g, " ")
      .replace(/[.,;:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * A cidade casa com a busca (já normalizada ou bruta) por nome, UF ou
 * combinação `"nome uf"` (ex.: Curitiba PR / Curitiba, SP).
 */
export function cidadeCorrespondeBuscaCidadeUf(
  cidade: Pick<CidadeBuscaMarca, "nome" | "uf">,
  busca: string,
): boolean {
  const q = normalizarBuscaCidadeUf(busca);
  if (!q) return true;
  const nome = normalizar(cidade.nome);
  const uf = normalizar(cidade.uf);
  if (nome.includes(q) || uf.includes(q)) return true;
  return normalizar(`${cidade.nome} ${cidade.uf}`).includes(q);
}

/**
 * Filtra cidades por nome ou UF (sem acento, case-insensitive).
 * Preserva a ordem de entrada (e portanto o ranking pré-atribuído).
 * Texto vazio → cópia rasa de todas.
 */
export function filtrarCidadesMarca<T extends CidadeBuscaMarca>(
  cidades: readonly T[],
  busca: string,
): T[] {
  const q = normalizarBuscaCidadeUf(busca);
  if (!q) return [...cidades];
  return cidades.filter((c) => cidadeCorrespondeBuscaCidadeUf(c, q));
}

/** Campo de busca + botão Limpar (oculto quando vazio). */
export function htmlBuscaCidadesMarca(
  opcoes: { id?: string; valor?: string } = {},
): string {
  const id = opcoes.id ?? "mm-cidades-busca-secao";
  const valor = opcoes.valor ?? "";
  const filtrando = Boolean(valor.trim());
  return (
    `<label class="sr-only" for="${esc(id)}">Buscar cidade ou UF</label>` +
    `<input id="${esc(id)}" type="search" class="mm-cidades-busca mm-filtro-rapido-busca" ` +
    `data-mm-cidades-busca-secao-input ` +
    `placeholder="${esc(PLACEHOLDER_BUSCA_CIDADES_MARCA)}" ` +
    `autocomplete="off" spellcheck="false" ` +
    `aria-label="Buscar cidade ou UF" value="${esc(valor)}" />` +
    `<button type="button" class="filtro-limpar mm-cidades-limpar mm-filtro-rapido-limpar" ` +
    `data-mm-cidades-busca-secao-limpar${filtrando ? "" : " hidden"}>Limpar</button>`
  );
}

/** Uma linha do painel rápido: rank, link, total. */
export function htmlLinhaResultadoBuscaCidadeMarca(
  cidade: CidadeBuscaMarca,
): string {
  const rank =
    cidade.posicaoOficial !== undefined
      ? `<span class="mm-cidades-busca-rank" aria-label="Posição ${cidade.posicaoOficial}">#${esc(String(cidade.posicaoOficial))}</span> `
      : "";
  const href = hashMunicipio(cidade.codigo, cidade.nome);
  const qtd = formatarInteiro(cidade.qtd);
  const veiculo = cidade.qtd === 1 ? "veículo" : "veículos";
  return (
    `<li class="mm-cidades-busca-item">` +
    `${rank}<a href="${esc(href)}">${esc(cidade.nome)}</a> ` +
    `<span class="busca-uf">${esc(cidade.uf)}</span>` +
    `<span class="mm-cidades-busca-qtd"> — ${esc(qtd)} ${veiculo}</span>` +
    `</li>`
  );
}

/**
 * Painel de resultados do filtro rápido.
 * Busca vazia → string vazia (ocultar). Sem matches → estado vazio claro.
 */
export function htmlResultadoBuscaCidadesMarca(
  filtradas: readonly CidadeBuscaMarca[],
  busca: string,
  opcoes: { max?: number; totalLista?: number } = {},
): string {
  const q = busca.trim();
  if (!q) return "";
  if (!filtradas.length) {
    return (
      `<p class="nota mm-cidades-busca-vazio" data-mm-cidades-busca-vazio role="status">` +
      `${esc(TEXTO_VAZIO_BUSCA_CIDADES_MARCA)}</p>`
    );
  }
  const max = opcoes.max ?? MAX_RESULTADOS_BUSCA_CIDADES_MARCA;
  const visiveis = filtradas.slice(0, max);
  const totalLista = opcoes.totalLista ?? filtradas.length;
  const extra =
    filtradas.length > max
      ? `<p class="nota mm-cidades-busca-mais">Mostrando ${formatarInteiro(max)} de ${formatarInteiro(filtradas.length)} — abra «Ver todas» para o restante.</p>`
      : "";
  const contagem =
    `<p class="nota mm-cidades-busca-contagem" aria-live="polite">` +
    `Mostrando ${formatarInteiro(filtradas.length)} de ${formatarInteiro(totalLista)} ` +
    `${totalLista === 1 ? "cidade" : "cidades"}` +
    ` (posição mantida no ranking completo)</p>`;
  return (
    `<div class="mm-cidades-busca-resultado" data-mm-cidades-busca-resultado>` +
    contagem +
    `<ul class="mm-cidades-busca-lista">` +
    visiveis.map(htmlLinhaResultadoBuscaCidadeMarca).join("") +
    `</ul>` +
    extra +
    `</div>`
  );
}

/**
 * Aplica o filtro rápido no painel da seção (in-place): atualiza HTML do
 * resultado, botão Limpar e URL via callback (replaceState), e garante que o
 * painel recolhível «Cidades com mais» fique aberto quando há `q`.
 *
 * Não abre «Ver todas as N cidades» — isso disparava o acordeão e fechava o
 * painel pai, tirando o foco do input na primeira letra.
 */
export function aplicarBuscaCidadesSecaoMm(opcoes: {
  valor: string;
  ranqueadas: readonly CidadeBuscaMarca[];
  painel: { innerHTML: string } | null;
  /** Aceita `HTMLButtonElement.hidden` (`boolean | string` no DOM tipado). */
  btnLimpar: { hidden: boolean | string } | null;
  /** `<details class="mm-painel">` que envolve a seção (marca). */
  painelSecao: { open: boolean } | null;
  sincronizarUrl: (valor: string) => void;
  atualizarListaMontada?: () => void;
}): void {
  const valor = opcoes.valor;
  const filtrando = Boolean(valor.trim());
  if (opcoes.btnLimpar) opcoes.btnLimpar.hidden = !filtrando;
  if (opcoes.painel) {
    const filtradas = filtrarCidadesMarca(opcoes.ranqueadas, valor);
    opcoes.painel.innerHTML = htmlResultadoBuscaCidadesMarca(filtradas, valor, {
      totalLista: opcoes.ranqueadas.length,
    });
  }
  opcoes.sincronizarUrl(valor);
  if (filtrando && opcoes.painelSecao && !opcoes.painelSecao.open) {
    opcoes.painelSecao.open = true;
  }
  opcoes.atualizarListaMontada?.();
}
