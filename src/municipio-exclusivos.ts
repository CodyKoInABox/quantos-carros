/**
 * Ranking de modelos exclusivos na ficha `#/municipio/:ibge`.
 *
 * Fonte = mesmo catálogo e definição de `#/exclusivos` (`buscarCatalogoExclusivo`
 * + frota local MM). Carros e motos ficam estritamente separados.
 * Contas puras — sem rede e sem inventar totais.
 *
 * Filtro rápido (marca/modelo/categoria) só aparece quando a aba ativa tem
 * mais de {@link TOP_EXCLUSIVOS_MUNICIPIO} itens; preserva a posição oficial
 * `#N` e nunca mistura carros com motos.
 */

import { normalizar } from "./busca";
import {
  buscarCatalogoExclusivo,
  ESTADO_EXCLUSIVOS_PADRAO,
  hashExclusivosEstado,
  modeloGenerico,
  ROTULO_GRUPO_EXCLUSIVOS,
  tipoExclusivoDaCategoria,
  type CategoriaExclusivos,
  type TipoExclusivo,
} from "./exclusivos";
import {
  htmlBadgeRaridadeExclusivos,
  nivelRaridadeExclusivos,
  type NivelRaridadeExclusivos,
} from "./exclusivos-raridade";
import { formatarInteiro, formatarPercentual, numeroFinito } from "./format";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import { hashMarca, hashModelo } from "./rotas";
import "./municipio-exclusivos.css";

/** Top inicial enxuto (divulgação progressiva). */
export const TOP_EXCLUSIVOS_MUNICIPIO = 8;

/** Critério real do ranking (uma linha, pt-BR). */
export const CRITERIO_RANKING_EXCLUSIVOS_MUNICIPIO =
  "Mais exclusivos primeiro: menor frota no Brasil (catálogo de exclusivos).";

/** Placeholder do filtro rápido dentro do bloco (só quando N > top).
 * Texto curto para caber inteiro em ~390px (input ~282px); detalhes no aria-label. */
export const PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO =
  "Filtrar marca ou modelo…";

/** Prefixo da mensagem de estado vazio (o trecho entre aspas é a consulta). */
export const MSG_VAZIO_FILTRO_EXCLUSIVOS_MUNICIPIO =
  "Nenhum exclusivo encontrado para";

export interface ItemExclusivoMunicipio {
  marcaSlug: string;
  marcaNome: string;
  modeloSlug: string;
  modeloNome: string;
  /** Unidades neste município. */
  qtdCidade: number;
  /** Frota nacional do modelo no índice MM. */
  totalBrasil: number;
  categoria: CategoriaExclusivos;
  rotuloCategoria: string;
  tipo: TipoExclusivo;
  hrefModelo: string;
  hrefMarca: string;
  /** Todas as unidades do Brasil deste modelo estão nesta cidade. */
  soNestaCidade: boolean;
  nivelRaridade: NivelRaridadeExclusivos | null;
}

export interface RankingExclusivosMunicipio {
  carros: ItemExclusivoMunicipio[];
  motos: ItemExclusivoMunicipio[];
}

/** Item já ranqueado com posição oficial 1-based (nunca renumerada ao filtrar). */
export interface ItemExclusivoMunicipioComPosicao extends ItemExclusivoMunicipio {
  posicao: number;
}

/** Anexa `posicao` 1-based na ordem já recebida (ranking da cidade). */
export function comPosicaoExclusivosMunicipio(
  itens: readonly ItemExclusivoMunicipio[],
): ItemExclusivoMunicipioComPosicao[] {
  return itens.map((it, i) => ({ ...it, posicao: i + 1 }));
}

/**
 * Filtra itens já ranqueados sem reordenar nem renumerar `posicao`.
 * Casa marca, modelo ou categoria (sem acento / case-insensitive).
 * Texto vazio = cópia rasa. Opera só sobre a lista recebida (já restrita
 * a carros OU motos; `"Sem modelo informado"` nunca entra no ranking).
 */
export function filtrarExclusivosMunicipio<
  T extends Pick<
    ItemExclusivoMunicipio,
    "marcaNome" | "modeloNome" | "rotuloCategoria" | "categoria"
  >,
>(itens: readonly T[], consulta: string): T[] {
  const q = normalizar(consulta);
  if (!q) return [...itens];
  return itens.filter((it) =>
    normalizar(
      `${it.marcaNome} ${it.modeloNome} ${it.rotuloCategoria} ${it.categoria}`,
    ).includes(q),
  );
}

/** Mostra o campo de busca só quando a aba tem mais itens que o top inicial. */
export function mostrarFiltroExclusivosMunicipio(qtdItens: number): boolean {
  return qtdItens > TOP_EXCLUSIVOS_MUNICIPIO;
}

/**
 * Compara dois itens: raridade nacional (menor frota primeiro), depois
 * presença total nesta cidade, depois quantidade local, depois nome.
 */
export function compararExclusivosMunicipio(
  a: ItemExclusivoMunicipio,
  b: ItemExclusivoMunicipio,
): number {
  return (
    a.totalBrasil - b.totalBrasil ||
    Number(b.soNestaCidade) - Number(a.soNestaCidade) ||
    b.qtdCidade - a.qtdCidade ||
    a.marcaNome.localeCompare(b.marcaNome, "pt-BR") ||
    a.modeloNome.localeCompare(b.modeloNome, "pt-BR") ||
    a.modeloSlug.localeCompare(b.modeloSlug, "pt-BR")
  );
}

/** Ordena sem mutar a entrada. */
export function ordenarExclusivosMunicipio(
  itens: readonly ItemExclusivoMunicipio[],
): ItemExclusivoMunicipio[] {
  return [...itens].sort(compararExclusivosMunicipio);
}

/**
 * Lista modelos de marcas do catálogo de exclusivos presentes na cidade.
 * Sempre ignora `"Sem modelo informado"` / slugs vazios (`modeloGenerico`).
 * Não mistura carros e motos — devolve listas separadas já ordenadas.
 */
export function rankingExclusivosMunicipio(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelosCidade: readonly { modelo: number; qtd: number }[],
): RankingExclusivosMunicipio {
  const carros: ItemExclusivoMunicipio[] = [];
  const motos: ItemExclusivoMunicipio[] = [];

  for (const linha of modelosCidade) {
    if (!(linha.qtd > 0)) continue;
    const mod = indice.modelos[linha.modelo];
    if (!mod || modeloGenerico(mod)) continue;
    const marca = indice.marcas[mod.marca];
    if (!marca) continue;
    const cat = buscarCatalogoExclusivo(marca.slug);
    if (!cat) continue;

    const totalBrasil = mod.total;
    if (!(totalBrasil > 0)) continue;

    const tipo = tipoExclusivoDaCategoria(cat.categoria);
    const item: ItemExclusivoMunicipio = {
      marcaSlug: cat.slug,
      marcaNome: cat.nomeExibicao,
      modeloSlug: mod.slug,
      modeloNome: mod.nome,
      qtdCidade: linha.qtd,
      totalBrasil,
      categoria: cat.categoria,
      rotuloCategoria: cat.rotuloCategoria,
      tipo,
      hrefModelo: hashModelo(cat.slug, mod.slug),
      hrefMarca: hashMarca(cat.slug),
      soNestaCidade: linha.qtd >= totalBrasil,
      nivelRaridade: nivelRaridadeExclusivos(totalBrasil),
    };
    if (tipo === "motos") motos.push(item);
    else carros.push(item);
  }

  return {
    carros: ordenarExclusivosMunicipio(carros),
    motos: ordenarExclusivosMunicipio(motos),
  };
}

/** Deep-link `#/exclusivos` filtrado pela cidade e pelo grupo (carros ≠ motos). */
export function hashExclusivosMunicipio(
  codigoIbge: string,
  tipo: TipoExclusivo,
): string {
  const cidade = codigoIbge.trim();
  return hashExclusivosEstado({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    categoria: tipo === "motos" ? "motos-exclusivas" : "todas",
    cidade,
  });
}

/**
 * Deep-link `#/exclusivos` filtrado pela UF e pelo grupo (carros ≠ motos).
 * Carros: `#/exclusivos?uf=<uf>` · Motos: `#/exclusivos?cat=motos-exclusivas&uf=<uf>`.
 */
export function hashExclusivosUfMunicipio(
  uf: string,
  tipo: TipoExclusivo,
): string {
  const u = uf.trim().toUpperCase();
  return hashExclusivosEstado({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    categoria: tipo === "motos" ? "motos-exclusivas" : "todas",
    uf: u,
  });
}

/**
 * Soma unidades exclusivas (qtd local) sem misturar tipos.
 * Ignora valores ≤ 0 / não finitos — nunca devolve NaN.
 */
export function somarUnidadesExclusivosMunicipio(
  itens: readonly Pick<ItemExclusivoMunicipio, "qtdCidade">[],
): number {
  let soma = 0;
  for (const it of itens) {
    const q = numeroFinito(it.qtdCidade);
    if (q !== null && q > 0) soma += q;
  }
  return soma;
}

/**
 * Participação da cidade nos exclusivos do estado (0–100), mesma categoria.
 * `null` quando o total estadual é inválido/≤ 0 ou a parte não é finita.
 */
export function participacaoExclusivosNoEstado(
  unidadesCidade: number,
  unidadesEstado: number,
): number | null {
  const parte = numeroFinito(unidadesCidade);
  const total = numeroFinito(unidadesEstado);
  if (parte === null || total === null || total <= 0 || parte < 0) return null;
  return (parte / total) * 100;
}

/**
 * Preposição correta da UF em pt-BR (sigla).
 * Ex.: `"de SP"`, `"do PR"`, `"da BA"`. Sem helper compartilhado no repo.
 */
const UFS_PREP_DA = new Set(["BA", "PB"]);
const UFS_PREP_DO = new Set([
  "AC",
  "AP",
  "AM",
  "CE",
  "DF",
  "ES",
  "MA",
  "MT",
  "MS",
  "PA",
  "PR",
  "PI",
  "RJ",
  "RN",
  "RS",
  "TO",
]);

/** `"de" | "do" | "da"` conforme a UF (27 UFs). Desconhecida → `"de"`. */
export function preposicaoUfExclusivosMunicipio(
  uf: string,
): "de" | "do" | "da" {
  const u = uf.trim().toUpperCase();
  if (UFS_PREP_DA.has(u)) return "da";
  if (UFS_PREP_DO.has(u)) return "do";
  return "de";
}

/**
 * Posição 1-based da cidade no ranking de municípios com exclusivos
 * (carros OU motos — nunca misturados). `null` = não calculável.
 */
export interface PosicaoRankingExclusivosMunicipio {
  /** Posição no Brasil entre cidades com > 0 exclusivos da categoria. */
  brasil: number | null;
  /** Posição na UF entre cidades com > 0 exclusivos da categoria. */
  uf: number | null;
}

/** Posições por aba (carros ≠ motos). */
export interface PosicoesRankingExclusivosMunicipio {
  carros: PosicaoRankingExclusivosMunicipio | null;
  motos: PosicaoRankingExclusivosMunicipio | null;
}

/**
 * Posição 1-based de `codigoIbge` numa lista já ordenada (ranking oficial).
 * `null` se o código estiver vazio ou a cidade não estiver na lista.
 */
export function posicaoCidadeEmRankingExclusivos(
  cidadesOrdenadas: readonly { codigo: string }[],
  codigoIbge: string,
): number | null {
  const cod = codigoIbge.trim();
  if (!cod) return null;
  const idx = cidadesOrdenadas.findIndex((c) => c.codigo === cod);
  return idx < 0 ? null : idx + 1;
}

/**
 * Calcula posições Brasil + UF a partir do ranking nacional já ordenado
 * (mesma ordem de `rankingCidadesExclusivos` / `compararCidadesRankingExclusivos`).
 *
 * Só devolve posições quando `unidadesCidade > 0` e a cidade aparece no
 * ranking real — nunca estima. Carros e motos devem ser calculados em
 * chamadas separadas (listas distintas).
 */
export function calcularPosicaoRankingExclusivosMunicipio(
  rankingBrasil: readonly {
    codigo: string;
    uf: string;
    unidades: number;
  }[],
  codigoIbge: string,
  uf: string,
  unidadesCidade: number,
): PosicaoRankingExclusivosMunicipio | null {
  const unidades = numeroFinito(unidadesCidade);
  if (unidades === null || !(unidades > 0)) return null;
  const cod = codigoIbge.trim();
  const u = uf.trim().toUpperCase();
  if (!cod) return null;

  const brasil = posicaoCidadeEmRankingExclusivos(rankingBrasil, cod);
  const naUf = u
    ? rankingBrasil.filter((c) => c.uf.trim().toUpperCase() === u)
    : [];
  const posUf = u ? posicaoCidadeEmRankingExclusivos(naUf, cod) : null;

  if (brasil === null && posUf === null) return null;
  return { brasil, uf: posUf };
}

/**
 * Texto enxuto pt-BR da posição no ranking (aba ativa).
 * Ex.: `"1º no Brasil · 1º de SP"`, `"3º do RJ"`, `"2º no Brasil"`.
 * Preposição da UF: de/do/da. String vazia se nada for calculável.
 */
export function textoPosicaoRankingExclusivosMunicipio(
  posicao: PosicaoRankingExclusivosMunicipio | null | undefined,
  uf: string,
): string {
  if (!posicao) return "";
  const u = uf.trim().toUpperCase();
  const partes: string[] = [];
  const br = numeroFinito(posicao.brasil);
  if (br !== null && br >= 1) {
    partes.push(`${formatarInteiro(br)}º no Brasil`);
  }
  const posUf = numeroFinito(posicao.uf);
  if (posUf !== null && posUf >= 1 && u) {
    const prep = preposicaoUfExclusivosMunicipio(u);
    partes.push(`${formatarInteiro(posUf)}º ${prep} ${u}`);
  }
  return partes.join(" · ");
}

/**
 * Texto compacto pt-BR da participação estadual (aba ativa).
 * Ex.: `"Representa 12,3% dos carros exclusivos de SP"`.
 * String vazia se UF/pct inválidos (sem NaN/undefined no texto).
 */
export function textoContextoEstadualExclusivosMunicipio(
  tipo: TipoExclusivo,
  uf: string,
  pct: number | null,
): string {
  const u = uf.trim().toUpperCase();
  const p = numeroFinito(pct);
  if (!u || p === null) return "";
  const pctTxt = formatarPercentual(p);
  if (!pctTxt || pctTxt === "–") return "";
  const prepUf = preposicaoUfExclusivosMunicipio(u);
  return tipo === "motos"
    ? `Representa ${pctTxt} das motos exclusivas ${prepUf} ${u}`
    : `Representa ${pctTxt} dos carros exclusivos ${prepUf} ${u}`;
}

/**
 * HTML da linha de contexto estadual (participação + posição no ranking +
 * link discreto à UF). `""` sem dados reais válidos.
 * Carros e motos nunca se misturam no href nem na posição.
 */
export function htmlContextoEstadualExclusivosMunicipio(
  tipo: TipoExclusivo,
  uf: string,
  pct: number | null,
  posicao: PosicaoRankingExclusivosMunicipio | null = null,
): string {
  const u = uf.trim().toUpperCase();
  const p = numeroFinito(pct);
  const pctTxt = u && p !== null ? formatarPercentual(p) : "";
  const temPct = !!pctTxt && pctTxt !== "–";
  const rankTxt = u ? textoPosicaoRankingExclusivosMunicipio(posicao, u) : "";
  if (!temPct && !rankTxt) return "";

  const rankHtml = rankTxt
    ? `<span class="mun-exc-ctx-rank" data-mun-exc-rank>` +
      `${temPct ? " · " : ""}${esc(rankTxt)}` +
      `</span>`
    : "";

  if (!temPct) {
    return (
      `<p class="mun-exc-contexto" data-mun-exc-contexto>` + rankHtml + `</p>`
    );
  }

  const href = hashExclusivosUfMunicipio(u, tipo);
  const prepUf = preposicaoUfExclusivosMunicipio(u);
  const rotuloLink =
    tipo === "motos"
      ? `motos exclusivas ${prepUf} ${u}`
      : `carros exclusivos ${prepUf} ${u}`;
  const preposicao = tipo === "motos" ? "das" : "dos";
  return (
    `<p class="mun-exc-contexto" data-mun-exc-contexto>` +
    `Representa ${esc(pctTxt)} ${preposicao} ` +
    `<a class="mun-exc-ctx-estado" data-mun-exc-estado href="${esc(href)}">` +
    `${esc(rotuloLink)}</a>` +
    rankHtml +
    `</p>`
  );
}

/** Totais de unidades exclusivas no estado, por tipo (já separados). */
export interface UnidadesEstadoExclusivosMunicipio {
  carros: number;
  motos: number;
}

/**
 * Rótulo pt-BR do atalho para o catálogo completo (aba ativa + cidade).
 * Com nome: `"Ver carros exclusivos de São Paulo no catálogo"`.
 * Sem nome: `"Ver carros exclusivos no catálogo"` (mesmo para motos).
 */
export function rotuloAtalhoCatalogoExclusivosMunicipio(
  tipo: TipoExclusivo,
  nomeCidade = "",
): string {
  const nome = nomeCidade.trim();
  if (tipo === "motos") {
    return nome
      ? `Ver motos exclusivas de ${nome} no catálogo`
      : "Ver motos exclusivas no catálogo";
  }
  return nome
    ? `Ver carros exclusivos de ${nome} no catálogo`
    : "Ver carros exclusivos no catálogo";
}

/** HTML do atalho único para `#/exclusivos` (atualizado ao trocar abas). */
export function htmlAtalhoCatalogoExclusivosMunicipio(
  codigoIbge: string,
  tipo: TipoExclusivo,
  nomeCidade = "",
): string {
  const href = hashExclusivosMunicipio(codigoIbge, tipo);
  const rotulo = rotuloAtalhoCatalogoExclusivosMunicipio(tipo, nomeCidade);
  return (
    `<p class="mun-exc-acoes">` +
    `<a class="mun-exc-ver" data-mun-exc-catalogo href="${esc(href)}">` +
    `${esc(rotulo)}</a>` +
    `</p>`
  );
}

/** Âncora estável para a nav de seções do município (`#exclusivos-cidade`). */
export const ID_EXCLUSIVOS_CIDADE = "exclusivos-cidade";

/** Rótulo curto do atalho em `.mun-nav-secoes`. */
export const ROTULO_NAV_EXCLUSIVOS_MUNICIPIO = "Exclusivos";

function rotuloAba(tipo: TipoExclusivo, n: number): string {
  const base = tipo === "motos" ? "Motos exclusivas" : "Carros exclusivos";
  return `${base} (${formatarInteiro(n)})`;
}

/**
 * Abre o `<details.mun-bloco>` ancestral (ex.: "Marcas e modelos") se estiver
 * fechado. Usado ao navegar para `#exclusivos-cidade` pela barra de seções.
 * Devolve `true` quando havia um bloco pai para garantir aberto.
 */
export function abrirBlocoPaiExclusivosMunicipio(alvo: Element): boolean {
  const encontrado =
    typeof (alvo as HTMLElement).closest === "function"
      ? (alvo as HTMLElement).closest("details.mun-bloco")
      : null;
  if (!encontrado) return false;
  const details = encontrado as HTMLDetailsElement;
  if (!details.open) details.open = true;
  return true;
}

function htmlItem(item: ItemExclusivoMunicipio, pos: number): string {
  const badgeRaro = htmlBadgeRaridadeExclusivos(item.totalBrasil);
  const badgeLocal = item.soNestaCidade
    ? `<span class="mun-exc-badge mun-exc-badge-local">Só nesta cidade</span>`
    : "";
  const brasil =
    item.totalBrasil === 1
      ? "1 no Brasil"
      : `${formatarInteiro(item.totalBrasil)} no Brasil`;
  return (
    `<li class="mun-exc-item">` +
    `<span class="mun-exc-pos" aria-hidden="true">${formatarInteiro(pos)}</span>` +
    `<div class="mun-exc-corpo">` +
    `<p class="mun-exc-titulo">` +
    `<a class="mun-exc-marca-link" href="${esc(item.hrefMarca)}">${esc(item.marcaNome)}</a>` +
    `<span class="mun-exc-sep" aria-hidden="true"> · </span>` +
    `<a class="mun-exc-modelo" href="${esc(item.hrefModelo)}">${esc(item.modeloNome)}</a>` +
    `</p>` +
    `<p class="mun-exc-meta">` +
    `<span class="mun-exc-qtd">${formatarInteiro(item.qtdCidade)} nesta cidade</span>` +
    `<span class="mun-exc-dot" aria-hidden="true">·</span>` +
    `<span class="mun-exc-br">${esc(brasil)}</span>` +
    `</p>` +
    (badgeRaro || badgeLocal
      ? `<p class="mun-exc-badges">${badgeRaro}${badgeLocal}</p>`
      : "") +
    `</div>` +
    `</li>`
  );
}

function htmlListaOl(
  itens: readonly ItemExclusivoMunicipio[],
  offset: number,
): string {
  return (
    `<ol class="mun-exc-lista" start="${offset + 1}">` +
    itens.map((it, i) => htmlItem(it, offset + i + 1)).join("") +
    `</ol>`
  );
}

/** Lista filtrada com posição oficial (sem “Ver todos”). */
function htmlListaComPosicoes(
  itens: readonly ItemExclusivoMunicipioComPosicao[],
): string {
  if (!itens.length) return "";
  return (
    `<ol class="mun-exc-lista">` +
    itens.map((it) => htmlItem(it, it.posicao)).join("") +
    `</ol>`
  );
}

/**
 * Lista top N + “Ver todos” (posição = índice no ranking completo).
 * Usado sem filtro ativo.
 */
export function htmlListaPadraoExclusivosMunicipio(
  itens: readonly ItemExclusivoMunicipio[],
  limite = TOP_EXCLUSIVOS_MUNICIPIO,
): string {
  if (!itens.length) return "";
  const { visiveis, resto } =
    itens.length <= limite
      ? { visiveis: itens, resto: [] as ItemExclusivoMunicipio[] }
      : {
          visiveis: itens.slice(0, limite),
          resto: itens.slice(limite) as ItemExclusivoMunicipio[],
        };

  let html = htmlListaOl(visiveis, 0);
  if (resto.length) {
    html +=
      `<details class="mun-exc-mais">` +
      `<summary>Ver todos (${formatarInteiro(itens.length)})</summary>` +
      `<div class="mun-exc-mais-corpo">${htmlListaOl(resto, visiveis.length)}</div>` +
      `</details>`;
  }
  return html;
}

/** Campo de busca + botão limpar (oculto sem valor). Por painel (carros ≠ motos). */
export function htmlCampoFiltroExclusivosMunicipio(
  tipo: TipoExclusivo,
  valor = "",
): string {
  const id = `mun-exc-busca-${tipo}`;
  const temValor = valor.trim().length > 0;
  const rotulo =
    tipo === "motos" ? "Filtrar motos exclusivas" : "Filtrar carros exclusivos";
  return (
    `<div class="mun-exc-filtro" data-mun-exc-filtro="${esc(tipo)}">` +
    `<label class="sr-only" for="${esc(id)}">${esc(rotulo)}</label>` +
    `<input id="${esc(id)}" type="search" class="mun-exc-busca" ` +
    `data-mun-exc-busca="${esc(tipo)}" ` +
    `placeholder="${esc(PLACEHOLDER_FILTRO_EXCLUSIVOS_MUNICIPIO)}" ` +
    `autocomplete="off" spellcheck="false" enterkeyhint="search" ` +
    `aria-label="${esc(rotulo)}" value="${esc(valor)}" />` +
    `<button type="button" class="mun-exc-busca-limpar" ` +
    `data-mun-exc-limpar="${esc(tipo)}" aria-label="Limpar busca"` +
    (temValor ? "" : " hidden") +
    `>×</button>` +
    `</div>`
  );
}

/** Estado vazio claro quando o filtro não encontra exclusivos. */
export function htmlVazioFiltroExclusivosMunicipio(
  consulta: string,
  tipo: TipoExclusivo,
): string {
  const q = consulta.trim();
  return (
    `<div class="mun-exc-vazio" data-mun-exc-vazio role="status">` +
    `<p class="mun-exc-vazio-texto">` +
    `${esc(MSG_VAZIO_FILTRO_EXCLUSIVOS_MUNICIPIO)} &quot;${esc(q)}&quot;</p>` +
    `<button type="button" class="mun-exc-vazio-limpar" ` +
    `data-mun-exc-vazio-limpar="${esc(tipo)}">Limpar busca</button>` +
    `</div>`
  );
}

/**
 * HTML do bloco de resultados (lista padrão, filtrada com posição oficial,
 * ou vazio). Contas/HTML puros — sem DOM. Com filtro ativo: todos os casados,
 * sem “Ver todos”.
 */
export function htmlResultadoFiltroExclusivosMunicipio(
  itens: readonly ItemExclusivoMunicipio[],
  consulta: string,
  tipo: TipoExclusivo,
  limite = TOP_EXCLUSIVOS_MUNICIPIO,
): string {
  const q = consulta.trim();
  if (!q) return htmlListaPadraoExclusivosMunicipio(itens, limite);

  const filtrados = filtrarExclusivosMunicipio(
    comPosicaoExclusivosMunicipio(itens),
    q,
  );
  if (!filtrados.length) return htmlVazioFiltroExclusivosMunicipio(q, tipo);
  return htmlListaComPosicoes(filtrados);
}

function htmlPainel(
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoMunicipio[],
  opcoes: { idTab: string; idPainel: string; oculto: boolean; busca?: string },
): string {
  const hiddenAttr = opcoes.oculto ? ` hidden="until-found"` : "";
  const busca = opcoes.busca ?? "";
  const comFiltro = mostrarFiltroExclusivosMunicipio(itens.length);
  return (
    `<div class="mun-exc-painel" role="tabpanel" id="${esc(opcoes.idPainel)}" ` +
    `aria-labelledby="${esc(opcoes.idTab)}" data-mun-exc-painel="${esc(tipo)}"${hiddenAttr}>` +
    `<div class="mun-exc-painel-interno">` +
    (comFiltro ? htmlCampoFiltroExclusivosMunicipio(tipo, busca) : "") +
    `<div class="mun-exc-resultado" data-mun-exc-resultado="${esc(tipo)}">` +
    htmlResultadoFiltroExclusivosMunicipio(itens, busca, tipo) +
    `</div>` +
    `</div>` +
    `</div>`
  );
}

/** Opções extras do bloco (UF + totais estaduais já carregados). */
export interface OpcoesHtmlExclusivosMunicipio {
  /** Sigla UF (ex.: `"SP"`). */
  uf?: string;
  /**
   * Unidades exclusivas no estado por tipo (mesma fonte MM da UF,
   * sem misturar carros/motos). Usado na linha de participação.
   */
  unidadesEstado?: UnidadesEstadoExclusivosMunicipio;
  /**
   * Posições reais no ranking de municípios (carros ≠ motos), quando já
   * calculadas a partir de `rankingCidadesExclusivos`. Opcionais — a linha
   * de contexto também pode ser enriquecida depois via
   * {@link aplicarPosicoesRankingExclusivosMunicipio}.
   */
  posicoesRanking?: PosicoesRankingExclusivosMunicipio;
}

/** Serializa posição opcional em `data-*` (omite se null/ausente). */
function attrPosicaoRanking(
  chave: "br-carros" | "uf-carros" | "br-motos" | "uf-motos",
  valor: number | null | undefined,
): string {
  const n = numeroFinito(valor);
  if (n === null || !(n >= 1)) return "";
  return ` data-mun-exc-pos-${chave}="${esc(String(n))}"`;
}

/** Lê posição 1-based de `data-mun-exc-pos-*` (null se ausente/inválida). */
function lerPosicaoDataAttr(
  secao: HTMLElement,
  chave: "brCarros" | "ufCarros" | "brMotos" | "ufMotos",
): number | null {
  const mapa: Record<typeof chave, string | undefined> = {
    brCarros: secao.dataset.munExcPosBrCarros,
    ufCarros: secao.dataset.munExcPosUfCarros,
    brMotos: secao.dataset.munExcPosBrMotos,
    ufMotos: secao.dataset.munExcPosUfMotos,
  };
  const bruto = mapa[chave];
  if (bruto === undefined || bruto === "") return null;
  const n = numeroFinito(Number(bruto));
  return n !== null && n >= 1 ? n : null;
}

/** Monta o objeto de posição da aba a partir dos `data-*` da seção. */
function posicaoDeDataAttrs(
  secao: HTMLElement,
  tipo: TipoExclusivo,
): PosicaoRankingExclusivosMunicipio | null {
  const brasil =
    tipo === "motos"
      ? lerPosicaoDataAttr(secao, "brMotos")
      : lerPosicaoDataAttr(secao, "brCarros");
  const uf =
    tipo === "motos"
      ? lerPosicaoDataAttr(secao, "ufMotos")
      : lerPosicaoDataAttr(secao, "ufCarros");
  if (brasil === null && uf === null) return null;
  return { brasil, uf };
}

/**
 * HTML do bloco. `""` quando a cidade não tem exclusivos (ou só genéricos).
 * Com os dois tipos: abas Carros exclusivos (N) | Motos exclusivas (Y).
 * Com um só: rótulo claro, sem aba vazia.
 * Atalho único para `#/exclusivos` (cidade + aba ativa); atualiza ao trocar abas.
 * Linha de contexto estadual (participação + posição no ranking) quando há
 * dados reais.
 */
export function htmlExclusivosMunicipio(
  ranking: RankingExclusivosMunicipio,
  codigoIbge: string,
  nomeCidade = "",
  opcoes: OpcoesHtmlExclusivosMunicipio = {},
): string {
  const nCarros = ranking.carros.length;
  const nMotos = ranking.motos.length;
  if (nCarros === 0 && nMotos === 0) return "";

  const idBase = "mun-exc";
  const temAmbos = nCarros > 0 && nMotos > 0;
  const inicial: TipoExclusivo = nCarros > 0 ? "carros" : "motos";
  const ibge = codigoIbge.trim();
  const nome = nomeCidade.trim();
  const nomeAttr = nome ? ` data-mun-exc-nome="${esc(nome)}"` : "";
  const uf = (opcoes.uf ?? "").trim().toUpperCase();
  const ufAttr = uf ? ` data-mun-exc-uf="${esc(uf)}"` : "";

  const unidadesCidadeCarros = somarUnidadesExclusivosMunicipio(ranking.carros);
  const unidadesCidadeMotos = somarUnidadesExclusivosMunicipio(ranking.motos);
  const unidadesEstadoCarros = numeroFinito(opcoes.unidadesEstado?.carros) ?? 0;
  const unidadesEstadoMotos = numeroFinito(opcoes.unidadesEstado?.motos) ?? 0;
  const pctCarros = uf
    ? participacaoExclusivosNoEstado(unidadesCidadeCarros, unidadesEstadoCarros)
    : null;
  const pctMotos = uf
    ? participacaoExclusivosNoEstado(unidadesCidadeMotos, unidadesEstadoMotos)
    : null;
  const pctAttrCarros =
    pctCarros !== null
      ? ` data-mun-exc-pct-carros="${esc(String(pctCarros))}"`
      : "";
  const pctAttrMotos =
    pctMotos !== null
      ? ` data-mun-exc-pct-motos="${esc(String(pctMotos))}"`
      : "";

  const posCarros = opcoes.posicoesRanking?.carros ?? null;
  const posMotos = opcoes.posicoesRanking?.motos ?? null;
  const posAttrs =
    attrPosicaoRanking("br-carros", posCarros?.brasil) +
    attrPosicaoRanking("uf-carros", posCarros?.uf) +
    attrPosicaoRanking("br-motos", posMotos?.brasil) +
    attrPosicaoRanking("uf-motos", posMotos?.uf);

  const pctInicial = inicial === "motos" ? pctMotos : pctCarros;
  const posInicial = inicial === "motos" ? posMotos : posCarros;
  const contextoHtml = uf
    ? htmlContextoEstadualExclusivosMunicipio(
        inicial,
        uf,
        pctInicial,
        posInicial,
      )
    : "";

  const abas = (() => {
    if (temAmbos) {
      const aba = (tipo: TipoExclusivo, n: number) => {
        const ativo = tipo === inicial;
        return (
          `<button type="button" class="mun-exc-aba${ativo ? " mun-exc-aba-ativa" : ""}" ` +
          `role="tab" id="${idBase}-tab-${tipo}" data-mun-exc-aba="${tipo}" ` +
          `aria-selected="${ativo ? "true" : "false"}" ` +
          `aria-controls="${idBase}-painel-${tipo}">` +
          `${esc(rotuloAba(tipo, n))}</button>`
        );
      };
      return (
        `<div class="mun-exc-abas" role="tablist" aria-label="Tipo de exclusivos">` +
        aba("carros", nCarros) +
        aba("motos", nMotos) +
        `</div>`
      );
    }
    const tipo = inicial;
    const n = tipo === "carros" ? nCarros : nMotos;
    return (
      `<p class="mun-exc-unico" id="${idBase}-tab-${tipo}">` +
      `${esc(ROTULO_GRUPO_EXCLUSIVOS[tipo])} · ${formatarInteiro(n)}` +
      (n === 1 ? " modelo" : " modelos") +
      `</p>`
    );
  })();

  const paineis: string[] = [];
  if (nCarros > 0) {
    paineis.push(
      htmlPainel("carros", ranking.carros, {
        idTab: `${idBase}-tab-carros`,
        idPainel: `${idBase}-painel-carros`,
        oculto: temAmbos && inicial !== "carros",
      }),
    );
  }
  if (nMotos > 0) {
    paineis.push(
      htmlPainel("motos", ranking.motos, {
        idTab: `${idBase}-tab-motos`,
        idPainel: `${idBase}-painel-motos`,
        oculto: temAmbos && inicial !== "motos",
      }),
    );
  }

  return (
    `<section class="secao mun-exc mun-secao-alvo" id="${esc(ID_EXCLUSIVOS_CIDADE)}" ` +
    `data-mun-exc data-mun-exc-ibge="${esc(ibge)}"${nomeAttr}${ufAttr}` +
    `${pctAttrCarros}${pctAttrMotos}${posAttrs} ` +
    `aria-labelledby="${idBase}-titulo">` +
    `<h3 id="${idBase}-titulo">Exclusivos da cidade</h3>` +
    `<p class="mun-exc-criterio">${esc(CRITERIO_RANKING_EXCLUSIVOS_MUNICIPIO)}</p>` +
    abas +
    contextoHtml +
    `<div class="mun-exc-paineis">${paineis.join("")}</div>` +
    htmlAtalhoCatalogoExclusivosMunicipio(ibge, inicial, nome) +
    `</section>`
  );
}

/**
 * Liga o filtro rápido num painel já montado. Re-pinta só
 * `[data-mun-exc-resultado]` (o `<input>` permanece no DOM — foco intacto).
 * Opera só sobre a lista recebida (já restrita a carros OU motos).
 */
export function ligarFiltroExclusivosMunicipio(
  painel: ParentNode,
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoMunicipio[],
): void {
  if (!mostrarFiltroExclusivosMunicipio(itens.length)) return;

  const input = painel.querySelector<HTMLInputElement>(
    `[data-mun-exc-busca="${tipo}"]`,
  );
  const limparBtn = painel.querySelector<HTMLButtonElement>(
    `[data-mun-exc-limpar="${tipo}"]`,
  );
  const destino = painel.querySelector<HTMLElement>(
    `[data-mun-exc-resultado="${tipo}"]`,
  );
  if (!input || !destino) return;

  const pintar = (consulta: string) => {
    const q = consulta.trim();
    if (limparBtn) limparBtn.hidden = !q;
    destino.innerHTML = htmlResultadoFiltroExclusivosMunicipio(
      itens,
      consulta,
      tipo,
    );
  };

  input.addEventListener("input", () => pintar(input.value));
  input.addEventListener("search", () => pintar(input.value));
  limparBtn?.addEventListener("click", () => {
    input.value = "";
    pintar("");
    input.focus({ preventScroll: true });
  });
  destino.addEventListener("click", (ev) => {
    const alvo = ev.target;
    if (!(alvo instanceof Element)) return;
    const btn = alvo.closest<HTMLButtonElement>(
      `[data-mun-exc-vazio-limpar="${tipo}"]`,
    );
    if (!btn) return;
    input.value = "";
    pintar("");
    input.focus({ preventScroll: true });
  });
}

/**
 * Atualiza o atalho `#/exclusivos` (href + rótulo) para a aba ativa.
 * Usa `data-mun-exc-ibge` / `data-mun-exc-nome` da seção.
 */
export function atualizarAtalhoCatalogoExclusivosMunicipio(
  secao: HTMLElement,
  tipo: TipoExclusivo,
): void {
  const link = secao.querySelector<HTMLAnchorElement>(
    "[data-mun-exc-catalogo]",
  );
  if (!link) return;
  const ibge = (secao.dataset.munExcIbge ?? "").trim();
  if (!ibge) return;
  const nome = (secao.dataset.munExcNome ?? "").trim();
  link.setAttribute("href", hashExclusivosMunicipio(ibge, tipo));
  link.textContent = rotuloAtalhoCatalogoExclusivosMunicipio(tipo, nome);
}

/**
 * Atualiza a linha de contexto estadual (participação + posição + link UF)
 * para a aba. Lê `data-mun-exc-uf` / `data-mun-exc-pct-*` /
 * `data-mun-exc-pos-*`. Remove o nó se não houver nada calculável.
 */
export function atualizarContextoEstadualExclusivosMunicipio(
  secao: HTMLElement,
  tipo: TipoExclusivo,
): void {
  const uf = (secao.dataset.munExcUf ?? "").trim().toUpperCase();
  const bruto =
    tipo === "motos"
      ? secao.dataset.munExcPctMotos
      : secao.dataset.munExcPctCarros;
  const pct =
    bruto !== undefined && bruto !== "" ? numeroFinito(Number(bruto)) : null;
  const posicao = posicaoDeDataAttrs(secao, tipo);
  const html = uf
    ? htmlContextoEstadualExclusivosMunicipio(tipo, uf, pct, posicao)
    : "";
  const atual = secao.querySelector<HTMLElement>("[data-mun-exc-contexto]");
  if (!html) {
    atual?.remove();
    return;
  }
  if (atual) {
    atual.outerHTML = html;
    return;
  }
  const paineis = secao.querySelector(".mun-exc-paineis");
  if (paineis) {
    paineis.insertAdjacentHTML("beforebegin", html);
    return;
  }
  const abas =
    secao.querySelector(".mun-exc-abas") ??
    secao.querySelector(".mun-exc-unico");
  abas?.insertAdjacentHTML("afterend", html);
}

/**
 * Grava posições reais no ranking (data-attrs) e redesenha o contexto da
 * aba ativa. No-op se a seção não existir. Carros e motos nunca se misturam.
 */
export function aplicarPosicoesRankingExclusivosMunicipio(
  raiz: HTMLElement,
  posicoes: PosicoesRankingExclusivosMunicipio,
): void {
  const secao = raiz.querySelector<HTMLElement>("[data-mun-exc]");
  if (!secao) return;

  const gravar = (
    chaveBr: "munExcPosBrCarros" | "munExcPosBrMotos",
    chaveUf: "munExcPosUfCarros" | "munExcPosUfMotos",
    pos: PosicaoRankingExclusivosMunicipio | null,
  ) => {
    const br = numeroFinito(pos?.brasil);
    if (br !== null && br >= 1) secao.dataset[chaveBr] = String(br);
    else delete secao.dataset[chaveBr];
    const u = numeroFinito(pos?.uf);
    if (u !== null && u >= 1) secao.dataset[chaveUf] = String(u);
    else delete secao.dataset[chaveUf];
  };

  gravar("munExcPosBrCarros", "munExcPosUfCarros", posicoes.carros);
  gravar("munExcPosBrMotos", "munExcPosUfMotos", posicoes.motos);

  const abaAtiva = secao.querySelector<HTMLElement>(
    ".mun-exc-aba-ativa[data-mun-exc-aba]",
  );
  const tipoAba = abaAtiva?.dataset.munExcAba;
  let tipo: TipoExclusivo =
    tipoAba === "motos" || tipoAba === "carros" ? tipoAba : "carros";
  if (!abaAtiva) {
    const unico = secao.querySelector<HTMLElement>("[data-mun-exc-painel]");
    const t = unico?.dataset.munExcPainel;
    if (t === "motos" || t === "carros") tipo = t;
  }
  atualizarContextoEstadualExclusivosMunicipio(secao, tipo);
}

/**
 * Liga o alternador Carros exclusivos | Motos exclusivas
 * (seleção segue o foco / clique) e o filtro rápido por painel.
 * Abas: no-op se houver um só tipo. Filtro: só quando N > top.
 * Ao trocar abas, o atalho do catálogo e o contexto estadual apontam
 * para a categoria certa (nunca misturam carros com motos).
 */
export function ligarExclusivosMunicipio(
  raiz: HTMLElement,
  ranking?: RankingExclusivosMunicipio,
): void {
  const secao = raiz.querySelector<HTMLElement>("[data-mun-exc]");
  if (!secao) return;

  if (ranking) {
    if (ranking.carros.length) {
      const painel = secao.querySelector<HTMLElement>(
        '[data-mun-exc-painel="carros"]',
      );
      if (painel)
        ligarFiltroExclusivosMunicipio(painel, "carros", ranking.carros);
    }
    if (ranking.motos.length) {
      const painel = secao.querySelector<HTMLElement>(
        '[data-mun-exc-painel="motos"]',
      );
      if (painel)
        ligarFiltroExclusivosMunicipio(painel, "motos", ranking.motos);
    }
  }

  const abas = [
    ...secao.querySelectorAll<HTMLButtonElement>("[data-mun-exc-aba]"),
  ];
  if (abas.length < 2) return;

  const paineis = [
    ...secao.querySelectorAll<HTMLElement>("[data-mun-exc-painel]"),
  ];

  const ativar = (tipo: TipoExclusivo) => {
    for (const aba of abas) {
      const t = aba.dataset.munExcAba as TipoExclusivo;
      const on = t === tipo;
      aba.setAttribute("aria-selected", on ? "true" : "false");
      aba.classList.toggle("mun-exc-aba-ativa", on);
    }
    for (const painel of paineis) {
      const t = painel.dataset.munExcPainel as TipoExclusivo;
      const on = t === tipo;
      if (on) painel.removeAttribute("hidden");
      else painel.setAttribute("hidden", "until-found");
    }
    atualizarAtalhoCatalogoExclusivosMunicipio(secao, tipo);
    atualizarContextoEstadualExclusivosMunicipio(secao, tipo);
  };

  for (const aba of abas) {
    aba.addEventListener("click", () => {
      const tipo = aba.dataset.munExcAba as TipoExclusivo;
      if (tipo === "carros" || tipo === "motos") ativar(tipo);
    });
    aba.addEventListener("keydown", (ev) => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      const i = abas.indexOf(aba);
      if (i < 0) return;
      const next =
        ev.key === "ArrowRight"
          ? abas[(i + 1) % abas.length]!
          : abas[(i - 1 + abas.length) % abas.length]!;
      next.focus();
      const tipo = next.dataset.munExcAba as TipoExclusivo;
      if (tipo === "carros" || tipo === "motos") ativar(tipo);
    });
  }

  secao.addEventListener("beforematch", (ev) => {
    const alvo = ev.target;
    if (!(alvo instanceof HTMLElement)) return;
    const tipo = alvo.dataset.munExcPainel as TipoExclusivo | undefined;
    if (tipo === "carros" || tipo === "motos") ativar(tipo);
  });
}

/**
 * Atalho: calcula o ranking a partir do índice + modelos da cidade e
 * devolve o HTML (ou `""`).
 */
export function secaoExclusivosMunicipio(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelosCidade: readonly { modelo: number; qtd: number }[],
  codigoIbge: string,
  nomeCidade = "",
  opcoes: OpcoesHtmlExclusivosMunicipio = {},
): string {
  return htmlExclusivosMunicipio(
    rankingExclusivosMunicipio(indice, modelosCidade),
    codigoIbge,
    nomeCidade,
    opcoes,
  );
}
