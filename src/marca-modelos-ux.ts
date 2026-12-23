/**
 * UX da lista de modelos em `#/marca/<slug>`: busca sem acentos preservando
 * `#N`, barras de participação na marca e atalho Duelo Top 1 × Top 2.
 * Contas e HTML puros — sem DOM.
 * Polimento visual: `mm-filtros-moderno.css` + `municipio-mm-moderno.css`.
 */

import "./mm-filtros-moderno.css";
import "./municipio-mm-moderno.css";

import { normalizar } from "./busca";
import { hashCompararMM } from "./comparar-mm-rotas";
import {
  botaoLimparFiltroRanking,
  htmlPosicaoOficialRanking,
} from "./comparar-ranking-ux";
import { eModeloSemInformacao } from "./dados-mm";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { MIN_ITENS_FILTRO_RAPIDO_MM, temFiltroRapidoMm } from "./mm-detalhe-ui";

/** Linha mínima para ranking / busca / duelo na seção Modelos da marca. */
export interface ModeloMarcaLinha {
  /** Slug estável (desempate e URL). */
  id: string;
  nome: string;
  qtd: number;
}

/** Linha com posição oficial `#N` (1-based) no ranking por frota da marca. */
export interface ModeloMarcaComPosicao extends ModeloMarcaLinha {
  /**
   * Posição no ranking completo por quantidade (1-based). Mantida ao filtrar
   * por busca — a linha filtrada continua mostrando o `#N` real.
   */
  pos: number;
}

/**
 * Ordena por quantidade desc (desempate `id` A–Z) e atribui `#N` estável.
 * Não muta a lista original.
 */
export function atribuirPosicoesOficiaisModelosMarca(
  linhas: readonly ModeloMarcaLinha[],
): ModeloMarcaComPosicao[] {
  const ordenadas = [...linhas].sort(
    (a, b) => b.qtd - a.qtd || a.id.localeCompare(b.id, "pt-BR"),
  );
  return ordenadas.map((l, i) => ({ ...l, pos: i + 1 }));
}

/**
 * Filtra linhas já ranqueadas sem reordenar nem renumerar `pos`.
 * Acentos e maiúsculas são ignorados (NFD). Com mais de um termo, cada token
 * precisa aparecer no nome (ex.: "voyage 1.0").
 */
export function filtrarModelosMarcaPorBusca<T extends { nome: string }>(
  linhas: readonly T[],
  consulta: string = "",
): T[] {
  const q = normalizar(consulta);
  if (!q) return [...linhas];
  const tokens = q.split(" ").filter(Boolean);
  return linhas.filter((l) => {
    const alvo = normalizar(l.nome);
    if (alvo.includes(q)) return true;
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
}

/**
 * Contagem ao vivo da lista de modelos da marca.
 * Com filtro ativo: `"Mostrando X de Y modelos"`; sem matches: mensagem clara;
 * sem filtro: `"Y modelos"` / `"1 modelo"`.
 */
export function textoContagemModelosMarca(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhum modelo corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "modelo" : "modelos";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return n(total) + (total === 1 ? " modelo" : " modelos");
}

/**
 * Fração de participação do modelo no total da marca (0–1).
 * Total ≤ 0 ou quantidade inválida → 0.
 */
export function participacaoModeloNaMarca(
  qtd: number,
  totalMarca: number,
): number {
  if (
    !Number.isFinite(qtd) ||
    qtd <= 0 ||
    !Number.isFinite(totalMarca) ||
    totalMarca <= 0
  ) {
    return 0;
  }
  return qtd / totalMarca;
}

/**
 * Largura percentual (0–100) da mini-barra proporcional à participação no
 * total da marca (não ao líder). Ex.: 25% da marca → largura 25%.
 */
export function larguraBarraParticipacaoMarca(
  qtd: number,
  totalMarca: number,
): number {
  const f = participacaoModeloNaMarca(qtd, totalMarca);
  return Math.min(100, Math.max(0, f * 100));
}

/**
 * Célula `% da marca` com texto pt-BR já formatado e mini-barra de
 * participação. `textoPct` deve vir escapado/formatado.
 */
export function htmlCelulaParticipacaoMarca(
  textoPct: string,
  qtd: number,
  totalMarca: number,
): string {
  const w = larguraBarraParticipacaoMarca(qtd, totalMarca);
  return (
    `<td class="num rm-valor-celula" data-rotulo="% da marca">` +
    `<span class="rm-valor-num">${textoPct}</span>` +
    `<span class="rm-barra-inline" aria-hidden="true">` +
    `<span class="barra" style="width:${w.toFixed(1)}%"></span>` +
    `</span></td>`
  );
}

/** Badge `#N` oficial (reexport tipado para a página). */
export function htmlPosicaoModeloMarca(posicao: number): string {
  return htmlPosicaoOficialRanking(posicao);
}

/** Botão Limpar do filtro de modelos (`data-mm-modelos-limpar`). */
export function botaoLimparBuscaModelosMarca(rotulo = "Limpar"): string {
  return botaoLimparFiltroRanking("data-mm-modelos-limpar", rotulo);
}

/**
 * Par Top 1 × Top 2 por frota, sempre excluindo `"Sem modelo informado"`.
 * `null` se houver menos de 2 modelos válidos (0 ou 1).
 */
export function parDueloTopModelosMarca(
  modelos: readonly ModeloMarcaLinha[],
): { a: ModeloMarcaLinha; b: ModeloMarcaLinha } | null {
  const elegiveis = modelos
    .filter((m) => {
      const slug = m.id.trim();
      if (!slug) return false;
      return !eModeloSemInformacao({ nome: m.nome, slug });
    })
    .sort((a, b) => b.qtd - a.qtd || a.id.localeCompare(b.id, "pt-BR"));
  if (elegiveis.length < 2) return null;
  return { a: elegiveis[0]!, b: elegiveis[1]! };
}

/**
 * Hash `#/comparar/modelos?itens=<marca/a>,<marca/b>` (Duelo) com os dois
 * maiores modelos reais. `null` se não houver par elegível.
 */
export function hashDueloTopModelosMarca(
  marcaSlug: string,
  modelos: readonly ModeloMarcaLinha[],
): string | null {
  const marca = marcaSlug.trim();
  if (!marca) return null;
  const par = parDueloTopModelosMarca(modelos);
  if (!par) return null;
  return hashCompararMM("modelos", [
    `${marca}/${par.a.id}`,
    `${marca}/${par.b.id}`,
  ]);
}

/**
 * Atalho compacto `"Duelo: [Modelo 1] × [Modelo 2]"` → `#/comparar/modelos…`.
 * String vazia se a marca tiver menos de 2 modelos válidos.
 */
export function htmlAtalhoDueloTopModelosMarca(
  marcaSlug: string,
  modelos: readonly ModeloMarcaLinha[],
): string {
  const par = parDueloTopModelosMarca(modelos);
  const href = hashDueloTopModelosMarca(marcaSlug, modelos);
  if (!par || !href) return "";
  const rotulo = `Duelo: ${par.a.nome} × ${par.b.nome}`;
  return (
    `<a class="cmp-link-cidade mm-duelo-top" data-mm-duelo-top ` +
    `href="${esc(href)}" ` +
    `title="${esc("Abrir o Duelo com os dois maiores modelos desta marca")}" ` +
    `aria-label="${esc(rotulo)}">` +
    esc(rotulo) +
    `</a>`
  );
}

/** Limiar do filtro rápido na lista de modelos da marca (> 8). */
export const MIN_ITENS_FILTRO_RAPIDO_MODELOS_MARCA = MIN_ITENS_FILTRO_RAPIDO_MM;

/** Exibe busca instantânea só com itens suficientes para justificar o campo. */
export function temBuscaModelosMarca(qtdModelos: number): boolean {
  return temFiltroRapidoMm(qtdModelos);
}

/** Controles de busca enxutos — ocultos em `@media print` via CSS dedicado. */
export function htmlControlesBuscaModelosMarca(
  qtdModelos: number,
  valor = "",
): string {
  if (!temBuscaModelosMarca(qtdModelos)) return "";
  const id = "mm-modelos-busca";
  const filtrando = Boolean(valor.trim());
  return (
    `<div class="lista-controles mm-modelos-busca-controles mm-filtro-rapido mm-filtros" data-mm-filtro-rapido role="group" aria-label="Filtrar modelos">` +
    `<label class="sr-only" for="${id}">Filtrar modelo</label>` +
    `<input id="${id}" type="search" class="mm-modelos-busca" ` +
    `placeholder="Filtrar modelo…" autocomplete="off" ` +
    `spellcheck="false" aria-label="Filtrar modelo" ` +
    `aria-controls="mm-modelos-contagem" value="${esc(valor)}" />` +
    `<button type="button" class="filtro-limpar mm-filtro-rapido-limpar" ` +
    `data-mm-modelos-limpar${filtrando ? "" : " hidden"}>Limpar</button>` +
    `</div>`
  );
}

/**
 * Parágrafo de contagem (`aria-live="polite"`) com botão Limpar quando o
 * filtro não devolve nenhum modelo.
 */
export function htmlContagemModelosMarca(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  if (!temBuscaModelosMarca(total) && !filtrando) return "";
  const texto = textoContagemModelosMarca(filtrados, total, filtrando);
  const limpar =
    filtrando && filtrados === 0
      ? ` ${botaoLimparBuscaModelosMarca()}`
      : filtrando
        ? ` ${botaoLimparBuscaModelosMarca()}`
        : "";
  return (
    `<p class="nota mm-modelos-contagem mm-filtro-rapido-contagem mm-filtros-contagem" ` +
    `id="mm-modelos-contagem" data-mm-modelos-contagem ` +
    `aria-live="polite">${esc(texto)}${limpar}</p>`
  );
}

/** Texto `#N` auxiliar para testes / aria. */
export function textoPosicaoModeloMarca(posicao: number): string {
  const n = Number.isFinite(posicao) ? Math.max(0, Math.trunc(posicao)) : 0;
  return `#${formatarInteiro(n)}`;
}
