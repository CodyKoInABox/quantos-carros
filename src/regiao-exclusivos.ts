/**
 * Ranking de modelos exclusivos na ficha `#/regiao/:slug`.
 *
 * Fonte = mesmo catálogo e definição de `#/exclusivos` (`buscarCatalogoExclusivo`
 * + frota MM agregada das UFs da região). Carros e motos ficam estritamente
 * separados. Contas puras — sem rede e sem inventar totais.
 *
 * Filtro rápido (marca/modelo/categoria) só aparece quando a aba ativa tem
 * mais de {@link TOP_EXCLUSIVOS_REGIAO} itens; preserva a posição oficial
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
import { formatarInteiro } from "./format";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import { hashMarca, hashModelo } from "./rotas";
import "./regiao-exclusivos.css";

/** Top inicial enxuto (divulgação progressiva). */
export const TOP_EXCLUSIVOS_REGIAO = 8;

/** Critério real do ranking (uma linha, pt-BR). */
export const CRITERIO_RANKING_EXCLUSIVOS_REGIAO =
  "Mais exclusivos primeiro: menor frota no Brasil (catálogo de exclusivos).";

/** Placeholder do filtro rápido dentro do bloco (só quando N > top). */
export const PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO =
  "Filtrar marca ou modelo (ex.: Ferrari, 911)…";

/** Prefixo da mensagem de estado vazio (o trecho entre aspas é a consulta). */
export const MSG_VAZIO_FILTRO_EXCLUSIVOS_REGIAO =
  "Nenhum exclusivo encontrado para";

/** Frota por UF já carregada (opcional) — só para rótulo de UF real. */
export interface FrotaUfExclusivosRegiao {
  uf: string;
  modelos: readonly { modelo: number; qtd: number }[];
}

export interface ItemExclusivoRegiao {
  marcaSlug: string;
  marcaNome: string;
  modeloSlug: string;
  modeloNome: string;
  /** Unidades nesta região. */
  qtdRegiao: number;
  /** Frota nacional do modelo no índice MM. */
  totalBrasil: number;
  categoria: CategoriaExclusivos;
  rotuloCategoria: string;
  tipo: TipoExclusivo;
  hrefModelo: string;
  hrefMarca: string;
  /** Todas as unidades do Brasil deste modelo estão nesta região. */
  soNestaRegiao: boolean;
  /**
   * UFs da região com qtd > 0 (quando a frota por UF foi informada).
   * Vazio se não houver dado por UF — nunca inventa município.
   */
  ufs: string[];
  nivelRaridade: NivelRaridadeExclusivos | null;
}

export interface RankingExclusivosRegiao {
  carros: ItemExclusivoRegiao[];
  motos: ItemExclusivoRegiao[];
}

/** Item já ranqueado com posição oficial 1-based (nunca renumerada ao filtrar). */
export interface ItemExclusivoRegiaoComPosicao extends ItemExclusivoRegiao {
  posicao: number;
}

/** Anexa `posicao` 1-based na ordem já recebida (ranking da região). */
export function comPosicaoExclusivosRegiao(
  itens: readonly ItemExclusivoRegiao[],
): ItemExclusivoRegiaoComPosicao[] {
  return itens.map((it, i) => ({ ...it, posicao: i + 1 }));
}

/**
 * Filtra itens já ranqueados sem reordenar nem renumerar `posicao`.
 * Casa marca, modelo ou categoria (sem acento / case-insensitive).
 * Texto vazio = cópia rasa. Opera só sobre a lista recebida (já restrita
 * a carros OU motos; `"Sem modelo informado"` nunca entra no ranking).
 */
export function filtrarExclusivosRegiao<
  T extends Pick<
    ItemExclusivoRegiao,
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
export function mostrarFiltroExclusivosRegiao(qtdItens: number): boolean {
  return qtdItens > TOP_EXCLUSIVOS_REGIAO;
}

/**
 * Compara dois itens: raridade nacional (menor frota primeiro), depois
 * presença total nesta região, depois quantidade local, depois nome.
 */
export function compararExclusivosRegiao(
  a: ItemExclusivoRegiao,
  b: ItemExclusivoRegiao,
): number {
  return (
    a.totalBrasil - b.totalBrasil ||
    Number(b.soNestaRegiao) - Number(a.soNestaRegiao) ||
    b.qtdRegiao - a.qtdRegiao ||
    a.marcaNome.localeCompare(b.marcaNome, "pt-BR") ||
    a.modeloNome.localeCompare(b.modeloNome, "pt-BR") ||
    a.modeloSlug.localeCompare(b.modeloSlug, "pt-BR")
  );
}

/** Ordena sem mutar a entrada. */
export function ordenarExclusivosRegiao(
  itens: readonly ItemExclusivoRegiao[],
): ItemExclusivoRegiao[] {
  return [...itens].sort(compararExclusivosRegiao);
}

/** UFs (maiúsculas, ordenadas) onde o modelo tem qtd > 0. */
function ufsDoModelo(
  modeloId: number,
  porUf: readonly FrotaUfExclusivosRegiao[] | undefined,
): string[] {
  if (!porUf?.length) return [];
  const ufs: string[] = [];
  for (const bloco of porUf) {
    const uf = bloco.uf.trim().toUpperCase();
    if (!uf) continue;
    if (bloco.modelos.some((m) => m.modelo === modeloId && m.qtd > 0)) {
      ufs.push(uf);
    }
  }
  return [...new Set(ufs)].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/**
 * Lista modelos de marcas do catálogo de exclusivos presentes na região.
 * Sempre ignora `"Sem modelo informado"` / slugs vazios (`modeloGenerico`).
 * Não mistura carros e motos — devolve listas separadas já ordenadas.
 * `porUf` (opcional) só alimenta o rótulo de UF real; não altera totais.
 */
export function rankingExclusivosRegiao(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelosRegiao: readonly { modelo: number; qtd: number }[],
  porUf?: readonly FrotaUfExclusivosRegiao[],
): RankingExclusivosRegiao {
  const carros: ItemExclusivoRegiao[] = [];
  const motos: ItemExclusivoRegiao[] = [];

  for (const linha of modelosRegiao) {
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
    const item: ItemExclusivoRegiao = {
      marcaSlug: cat.slug,
      marcaNome: cat.nomeExibicao,
      modeloSlug: mod.slug,
      modeloNome: mod.nome,
      qtdRegiao: linha.qtd,
      totalBrasil,
      categoria: cat.categoria,
      rotuloCategoria: cat.rotuloCategoria,
      tipo,
      hrefModelo: hashModelo(cat.slug, mod.slug),
      hrefMarca: hashMarca(cat.slug),
      soNestaRegiao: linha.qtd >= totalBrasil,
      ufs: ufsDoModelo(linha.modelo, porUf),
      nivelRaridade: nivelRaridadeExclusivos(totalBrasil),
    };
    if (tipo === "motos") motos.push(item);
    else carros.push(item);
  }

  return {
    carros: ordenarExclusivosRegiao(carros),
    motos: ordenarExclusivosRegiao(motos),
  };
}

/** Deep-link `#/exclusivos` filtrado pela região e pelo grupo (carros ≠ motos). */
export function hashExclusivosRegiaoTipo(
  slugRegiao: string,
  tipo: TipoExclusivo,
): string {
  const regiao = slugRegiao.trim().toLowerCase();
  return hashExclusivosEstado({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    categoria: tipo === "motos" ? "motos-exclusivas" : "todas",
    regiao,
  });
}

/**
 * Rótulo pt-BR do atalho para o catálogo completo (aba ativa + região).
 * Com nome: `"Ver carros exclusivos da Região Sul no catálogo"`.
 * Sem nome: `"Ver carros exclusivos no catálogo"` (mesmo para motos).
 */
export function rotuloAtalhoCatalogoExclusivosRegiao(
  tipo: TipoExclusivo,
  nomeRegiao = "",
): string {
  const nome = nomeRegiao.trim();
  if (tipo === "motos") {
    return nome
      ? `Ver motos exclusivas da Região ${nome} no catálogo`
      : "Ver motos exclusivas no catálogo";
  }
  return nome
    ? `Ver carros exclusivos da Região ${nome} no catálogo`
    : "Ver carros exclusivos no catálogo";
}

/** HTML do atalho único para `#/exclusivos` (atualizado ao trocar abas). */
export function htmlAtalhoCatalogoExclusivosRegiao(
  slugRegiao: string,
  tipo: TipoExclusivo,
  nomeRegiao = "",
): string {
  const href = hashExclusivosRegiaoTipo(slugRegiao, tipo);
  const rotulo = rotuloAtalhoCatalogoExclusivosRegiao(tipo, nomeRegiao);
  return (
    `<p class="reg-exc-acoes">` +
    `<a class="reg-exc-ver" data-reg-exc-catalogo href="${esc(href)}">` +
    `${esc(rotulo)}</a>` +
    `</p>`
  );
}

/** Âncora estável para a nav de seções da região (`#exclusivos-regiao`). */
export const ID_EXCLUSIVOS_REGIAO = "exclusivos-regiao";

/** Rótulo curto do atalho em `.mun-nav-secoes` / `.lug-nav-secoes`. */
export const ROTULO_NAV_EXCLUSIVOS_REGIAO = "Exclusivos";

function rotuloAba(tipo: TipoExclusivo, n: number): string {
  const base = tipo === "motos" ? "Motos exclusivas" : "Carros exclusivos";
  return `${base} (${formatarInteiro(n)})`;
}

/**
 * Abre o `<details.lug-painel>` ancestral (ex.: "Marcas e modelos") se estiver
 * fechado. Usado ao navegar para `#exclusivos-regiao` pela barra de seções.
 * Devolve `true` quando havia um bloco pai para garantir aberto.
 */
export function abrirBlocoPaiExclusivosRegiao(alvo: Element): boolean {
  const encontrado =
    typeof (alvo as HTMLElement).closest === "function"
      ? (alvo as HTMLElement).closest("details.lug-painel")
      : null;
  if (!encontrado) return false;
  const details = encontrado as HTMLDetailsElement;
  if (!details.open) details.open = true;
  return true;
}

/** Rótulo de UF real (nunca inventa município). */
function textoUfs(ufs: readonly string[]): string {
  if (!ufs.length) return "";
  if (ufs.length <= 3) return ufs.join(" · ");
  return `${formatarInteiro(ufs.length)} estados`;
}

function htmlItem(item: ItemExclusivoRegiao, pos: number): string {
  const badgeRaro = htmlBadgeRaridadeExclusivos(item.totalBrasil);
  const badgeLocal = item.soNestaRegiao
    ? `<span class="reg-exc-badge reg-exc-badge-local">Só nesta região</span>`
    : "";
  const brasil =
    item.totalBrasil === 1
      ? "1 no Brasil"
      : `${formatarInteiro(item.totalBrasil)} no Brasil`;
  const ufsTxt = textoUfs(item.ufs);
  return (
    `<li class="reg-exc-item">` +
    `<span class="reg-exc-pos" aria-hidden="true">${formatarInteiro(pos)}</span>` +
    `<div class="reg-exc-corpo">` +
    `<p class="reg-exc-titulo">` +
    `<a class="reg-exc-marca-link" href="${esc(item.hrefMarca)}">${esc(item.marcaNome)}</a>` +
    `<span class="reg-exc-sep" aria-hidden="true"> · </span>` +
    `<a class="reg-exc-modelo" href="${esc(item.hrefModelo)}">${esc(item.modeloNome)}</a>` +
    `</p>` +
    `<p class="reg-exc-meta">` +
    `<span class="reg-exc-qtd">${formatarInteiro(item.qtdRegiao)} nesta região</span>` +
    `<span class="reg-exc-dot" aria-hidden="true">·</span>` +
    `<span class="reg-exc-br">${esc(brasil)}</span>` +
    (ufsTxt
      ? `<span class="reg-exc-dot" aria-hidden="true">·</span>` +
        `<span class="reg-exc-ufs">${esc(ufsTxt)}</span>`
      : "") +
    `</p>` +
    (badgeRaro || badgeLocal
      ? `<p class="reg-exc-badges">${badgeRaro}${badgeLocal}</p>`
      : "") +
    `</div>` +
    `</li>`
  );
}

function htmlListaOl(
  itens: readonly ItemExclusivoRegiao[],
  offset: number,
): string {
  return (
    `<ol class="reg-exc-lista" start="${offset + 1}">` +
    itens.map((it, i) => htmlItem(it, offset + i + 1)).join("") +
    `</ol>`
  );
}

/** Lista filtrada com posição oficial (sem “Ver todos”). */
function htmlListaComPosicoes(
  itens: readonly ItemExclusivoRegiaoComPosicao[],
): string {
  if (!itens.length) return "";
  return (
    `<ol class="reg-exc-lista">` +
    itens.map((it) => htmlItem(it, it.posicao)).join("") +
    `</ol>`
  );
}

/**
 * Lista top N + “Ver todos” (posição = índice no ranking completo).
 * Usado sem filtro ativo.
 */
export function htmlListaPadraoExclusivosRegiao(
  itens: readonly ItemExclusivoRegiao[],
  limite = TOP_EXCLUSIVOS_REGIAO,
): string {
  if (!itens.length) return "";
  const { visiveis, resto } =
    itens.length <= limite
      ? { visiveis: itens, resto: [] as ItemExclusivoRegiao[] }
      : {
          visiveis: itens.slice(0, limite),
          resto: itens.slice(limite) as ItemExclusivoRegiao[],
        };

  let html = htmlListaOl(visiveis, 0);
  if (resto.length) {
    html +=
      `<details class="reg-exc-mais">` +
      `<summary>Ver todos (${formatarInteiro(itens.length)})</summary>` +
      `<div class="reg-exc-mais-corpo">${htmlListaOl(resto, visiveis.length)}</div>` +
      `</details>`;
  }
  return html;
}

/** Campo de busca + botão limpar (oculto sem valor). Por painel (carros ≠ motos). */
export function htmlCampoFiltroExclusivosRegiao(
  tipo: TipoExclusivo,
  valor = "",
): string {
  const id = `reg-exc-busca-${tipo}`;
  const temValor = valor.trim().length > 0;
  const rotulo =
    tipo === "motos" ? "Filtrar motos exclusivas" : "Filtrar carros exclusivos";
  return (
    `<div class="reg-exc-filtro" data-reg-exc-filtro="${esc(tipo)}">` +
    `<label class="sr-only" for="${esc(id)}">${esc(rotulo)}</label>` +
    `<input id="${esc(id)}" type="search" class="reg-exc-busca" ` +
    `data-reg-exc-busca="${esc(tipo)}" ` +
    `placeholder="${esc(PLACEHOLDER_FILTRO_EXCLUSIVOS_REGIAO)}" ` +
    `autocomplete="off" spellcheck="false" enterkeyhint="search" ` +
    `aria-label="${esc(rotulo)}" value="${esc(valor)}" />` +
    `<button type="button" class="reg-exc-busca-limpar" ` +
    `data-reg-exc-limpar="${esc(tipo)}" aria-label="Limpar busca"` +
    (temValor ? "" : " hidden") +
    `>×</button>` +
    `</div>`
  );
}

/** Estado vazio claro quando o filtro não encontra exclusivos. */
export function htmlVazioFiltroExclusivosRegiao(
  consulta: string,
  tipo: TipoExclusivo,
): string {
  const q = consulta.trim();
  return (
    `<div class="reg-exc-vazio" data-reg-exc-vazio role="status">` +
    `<p class="reg-exc-vazio-texto">` +
    `${esc(MSG_VAZIO_FILTRO_EXCLUSIVOS_REGIAO)} &quot;${esc(q)}&quot;</p>` +
    `<button type="button" class="reg-exc-vazio-limpar" ` +
    `data-reg-exc-vazio-limpar="${esc(tipo)}">Limpar busca</button>` +
    `</div>`
  );
}

/**
 * HTML do bloco de resultados (lista padrão, filtrada com posição oficial,
 * ou vazio). Contas/HTML puros — sem DOM. Com filtro ativo: todos os casados,
 * sem “Ver todos”.
 */
export function htmlResultadoFiltroExclusivosRegiao(
  itens: readonly ItemExclusivoRegiao[],
  consulta: string,
  tipo: TipoExclusivo,
  limite = TOP_EXCLUSIVOS_REGIAO,
): string {
  const q = consulta.trim();
  if (!q) return htmlListaPadraoExclusivosRegiao(itens, limite);

  const filtrados = filtrarExclusivosRegiao(
    comPosicaoExclusivosRegiao(itens),
    q,
  );
  if (!filtrados.length) return htmlVazioFiltroExclusivosRegiao(q, tipo);
  return htmlListaComPosicoes(filtrados);
}

function htmlPainel(
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoRegiao[],
  opcoes: { idTab: string; idPainel: string; oculto: boolean; busca?: string },
): string {
  const hiddenAttr = opcoes.oculto ? ` hidden="until-found"` : "";
  const busca = opcoes.busca ?? "";
  const comFiltro = mostrarFiltroExclusivosRegiao(itens.length);
  return (
    `<div class="reg-exc-painel" role="tabpanel" id="${esc(opcoes.idPainel)}" ` +
    `aria-labelledby="${esc(opcoes.idTab)}" data-reg-exc-painel="${esc(tipo)}"${hiddenAttr}>` +
    `<div class="reg-exc-painel-interno">` +
    (comFiltro ? htmlCampoFiltroExclusivosRegiao(tipo, busca) : "") +
    `<div class="reg-exc-resultado" data-reg-exc-resultado="${esc(tipo)}">` +
    htmlResultadoFiltroExclusivosRegiao(itens, busca, tipo) +
    `</div>` +
    `</div>` +
    `</div>`
  );
}

/**
 * HTML do bloco. `""` quando a região não tem exclusivos (ou só genéricos).
 * Com os dois tipos: abas Carros exclusivos (N) | Motos exclusivas (Y).
 * Com um só: rótulo claro, sem aba vazia.
 * Atalho único para `#/exclusivos` (região + aba ativa); atualiza ao trocar abas.
 */
export function htmlExclusivosRegiao(
  ranking: RankingExclusivosRegiao,
  slugRegiao: string,
  nomeRegiao = "",
): string {
  const nCarros = ranking.carros.length;
  const nMotos = ranking.motos.length;
  if (nCarros === 0 && nMotos === 0) return "";

  const idBase = "reg-exc";
  const temAmbos = nCarros > 0 && nMotos > 0;
  const inicial: TipoExclusivo = nCarros > 0 ? "carros" : "motos";
  const slug = slugRegiao.trim().toLowerCase();
  const nome = nomeRegiao.trim();
  const nomeAttr = nome ? ` data-reg-exc-nome="${esc(nome)}"` : "";

  const abas = (() => {
    if (temAmbos) {
      const aba = (tipo: TipoExclusivo, n: number) => {
        const ativo = tipo === inicial;
        return (
          `<button type="button" class="reg-exc-aba${ativo ? " reg-exc-aba-ativa" : ""}" ` +
          `role="tab" id="${idBase}-tab-${tipo}" data-reg-exc-aba="${tipo}" ` +
          `aria-selected="${ativo ? "true" : "false"}" ` +
          `aria-controls="${idBase}-painel-${tipo}">` +
          `${esc(rotuloAba(tipo, n))}</button>`
        );
      };
      return (
        `<div class="reg-exc-abas" role="tablist" aria-label="Tipo de exclusivos">` +
        aba("carros", nCarros) +
        aba("motos", nMotos) +
        `</div>`
      );
    }
    const tipo = inicial;
    const n = tipo === "carros" ? nCarros : nMotos;
    return (
      `<p class="reg-exc-unico" id="${idBase}-tab-${tipo}">` +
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
    `<section class="secao reg-exc mun-secao-alvo" id="${esc(ID_EXCLUSIVOS_REGIAO)}" ` +
    `data-reg-exc data-reg-exc-slug="${esc(slug)}"${nomeAttr} ` +
    `aria-labelledby="${idBase}-titulo">` +
    `<h3 id="${idBase}-titulo">Exclusivos da região</h3>` +
    `<p class="reg-exc-criterio">${esc(CRITERIO_RANKING_EXCLUSIVOS_REGIAO)}</p>` +
    abas +
    `<div class="reg-exc-paineis">${paineis.join("")}</div>` +
    htmlAtalhoCatalogoExclusivosRegiao(slug, inicial, nome) +
    `</section>`
  );
}

/**
 * Liga o filtro rápido num painel já montado. Re-pinta só
 * `[data-reg-exc-resultado]` (o `<input>` permanece no DOM — foco intacto).
 * Opera só sobre a lista recebida (já restrita a carros OU motos).
 */
export function ligarFiltroExclusivosRegiao(
  painel: ParentNode,
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoRegiao[],
): void {
  if (!mostrarFiltroExclusivosRegiao(itens.length)) return;

  const input = painel.querySelector<HTMLInputElement>(
    `[data-reg-exc-busca="${tipo}"]`,
  );
  const limparBtn = painel.querySelector<HTMLButtonElement>(
    `[data-reg-exc-limpar="${tipo}"]`,
  );
  const destino = painel.querySelector<HTMLElement>(
    `[data-reg-exc-resultado="${tipo}"]`,
  );
  if (!input || !destino) return;

  const pintar = (consulta: string) => {
    const q = consulta.trim();
    if (limparBtn) limparBtn.hidden = !q;
    destino.innerHTML = htmlResultadoFiltroExclusivosRegiao(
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
      `[data-reg-exc-vazio-limpar="${tipo}"]`,
    );
    if (!btn) return;
    input.value = "";
    pintar("");
    input.focus({ preventScroll: true });
  });
}

/**
 * Atualiza o atalho `#/exclusivos` (href + rótulo) para a aba ativa.
 * Usa `data-reg-exc-slug` / `data-reg-exc-nome` da seção.
 */
export function atualizarAtalhoCatalogoExclusivosRegiao(
  secao: HTMLElement,
  tipo: TipoExclusivo,
): void {
  const link = secao.querySelector<HTMLAnchorElement>(
    "[data-reg-exc-catalogo]",
  );
  if (!link) return;
  const slug = (secao.dataset.regExcSlug ?? "").trim();
  if (!slug) return;
  const nome = (secao.dataset.regExcNome ?? "").trim();
  link.setAttribute("href", hashExclusivosRegiaoTipo(slug, tipo));
  link.textContent = rotuloAtalhoCatalogoExclusivosRegiao(tipo, nome);
}

/**
 * Liga o alternador Carros exclusivos | Motos exclusivas
 * (seleção segue o foco / clique) e o filtro rápido por painel.
 * Abas: no-op se houver um só tipo. Filtro: só quando N > top.
 * Ao trocar abas, o atalho do catálogo aponta para a categoria certa.
 */
export function ligarExclusivosRegiao(
  raiz: HTMLElement,
  ranking?: RankingExclusivosRegiao,
): void {
  const secao = raiz.querySelector<HTMLElement>("[data-reg-exc]");
  if (!secao) return;

  if (ranking) {
    if (ranking.carros.length) {
      const painel = secao.querySelector<HTMLElement>(
        '[data-reg-exc-painel="carros"]',
      );
      if (painel) ligarFiltroExclusivosRegiao(painel, "carros", ranking.carros);
    }
    if (ranking.motos.length) {
      const painel = secao.querySelector<HTMLElement>(
        '[data-reg-exc-painel="motos"]',
      );
      if (painel) ligarFiltroExclusivosRegiao(painel, "motos", ranking.motos);
    }
  }

  const abas = [
    ...secao.querySelectorAll<HTMLButtonElement>("[data-reg-exc-aba]"),
  ];
  if (abas.length < 2) return;

  const paineis = [
    ...secao.querySelectorAll<HTMLElement>("[data-reg-exc-painel]"),
  ];

  const ativar = (tipo: TipoExclusivo) => {
    for (const aba of abas) {
      const t = aba.dataset.regExcAba as TipoExclusivo;
      const on = t === tipo;
      aba.setAttribute("aria-selected", on ? "true" : "false");
      aba.classList.toggle("reg-exc-aba-ativa", on);
    }
    for (const painel of paineis) {
      const t = painel.dataset.regExcPainel as TipoExclusivo;
      const on = t === tipo;
      if (on) painel.removeAttribute("hidden");
      else painel.setAttribute("hidden", "until-found");
    }
    atualizarAtalhoCatalogoExclusivosRegiao(secao, tipo);
  };

  for (const aba of abas) {
    aba.addEventListener("click", () => {
      const tipo = aba.dataset.regExcAba as TipoExclusivo;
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
      const tipo = next.dataset.regExcAba as TipoExclusivo;
      if (tipo === "carros" || tipo === "motos") ativar(tipo);
    });
  }

  secao.addEventListener("beforematch", (ev) => {
    const alvo = ev.target;
    if (!(alvo instanceof HTMLElement)) return;
    const tipo = alvo.dataset.regExcPainel as TipoExclusivo | undefined;
    if (tipo === "carros" || tipo === "motos") ativar(tipo);
  });
}

/**
 * Atalho: calcula o ranking a partir do índice + modelos da região e
 * devolve o HTML (ou `""`).
 */
export function secaoExclusivosRegiao(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelosRegiao: readonly { modelo: number; qtd: number }[],
  slugRegiao: string,
  porUf?: readonly FrotaUfExclusivosRegiao[],
  nomeRegiao = "",
): string {
  return htmlExclusivosRegiao(
    rankingExclusivosRegiao(indice, modelosRegiao, porUf),
    slugRegiao,
    nomeRegiao,
  );
}
