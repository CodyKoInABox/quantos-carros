/**
 * Ranking de modelos exclusivos na ficha `#/estado/:uf`.
 *
 * Fonte = mesmo catálogo e definição de `#/exclusivos` (`buscarCatalogoExclusivo`
 * + frota MM da UF). Carros e motos ficam estritamente separados.
 * Contas puras — sem rede e sem inventar totais.
 *
 * Filtro rápido (marca/modelo/categoria) só aparece quando a aba ativa tem
 * mais de {@link TOP_EXCLUSIVOS_ESTADO} itens; preserva a posição oficial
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
import "./estado-exclusivos.css";

/** Top inicial enxuto (divulgação progressiva). */
export const TOP_EXCLUSIVOS_ESTADO = 8;

/** Critério real do ranking (uma linha, pt-BR). */
export const CRITERIO_RANKING_EXCLUSIVOS_ESTADO =
  "Mais exclusivos primeiro: menor frota no Brasil (catálogo de exclusivos).";

/** Placeholder do filtro rápido dentro do bloco (só quando N > top). */
export const PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO =
  "Filtrar marca ou modelo (ex.: Ferrari, 911)…";

/** Prefixo da mensagem de estado vazio (o trecho entre aspas é a consulta). */
export const MSG_VAZIO_FILTRO_EXCLUSIVOS_ESTADO =
  "Nenhum exclusivo encontrado para";

export interface ItemExclusivoEstado {
  marcaSlug: string;
  marcaNome: string;
  modeloSlug: string;
  modeloNome: string;
  /** Unidades neste estado. */
  qtdEstado: number;
  /** Frota nacional do modelo no índice MM. */
  totalBrasil: number;
  categoria: CategoriaExclusivos;
  rotuloCategoria: string;
  tipo: TipoExclusivo;
  hrefModelo: string;
  hrefMarca: string;
  /** Todas as unidades do Brasil deste modelo estão neste estado. */
  soNesteEstado: boolean;
  nivelRaridade: NivelRaridadeExclusivos | null;
}

export interface RankingExclusivosEstado {
  carros: ItemExclusivoEstado[];
  motos: ItemExclusivoEstado[];
}

/** Item já ranqueado com posição oficial 1-based (nunca renumerada ao filtrar). */
export interface ItemExclusivoEstadoComPosicao extends ItemExclusivoEstado {
  posicao: number;
}

/** Anexa `posicao` 1-based na ordem já recebida (ranking do estado). */
export function comPosicaoExclusivosEstado(
  itens: readonly ItemExclusivoEstado[],
): ItemExclusivoEstadoComPosicao[] {
  return itens.map((it, i) => ({ ...it, posicao: i + 1 }));
}

/**
 * Filtra itens já ranqueados sem reordenar nem renumerar `posicao`.
 * Casa marca, modelo ou categoria (sem acento / case-insensitive).
 * Texto vazio = cópia rasa. Opera só sobre a lista recebida (já restrita
 * a carros OU motos; `"Sem modelo informado"` nunca entra no ranking).
 */
export function filtrarExclusivosEstado<
  T extends Pick<
    ItemExclusivoEstado,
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
export function mostrarFiltroExclusivosEstado(qtdItens: number): boolean {
  return qtdItens > TOP_EXCLUSIVOS_ESTADO;
}

/**
 * Compara dois itens: raridade nacional (menor frota primeiro), depois
 * presença total neste estado, depois quantidade local, depois nome.
 */
export function compararExclusivosEstado(
  a: ItemExclusivoEstado,
  b: ItemExclusivoEstado,
): number {
  return (
    a.totalBrasil - b.totalBrasil ||
    Number(b.soNesteEstado) - Number(a.soNesteEstado) ||
    b.qtdEstado - a.qtdEstado ||
    a.marcaNome.localeCompare(b.marcaNome, "pt-BR") ||
    a.modeloNome.localeCompare(b.modeloNome, "pt-BR") ||
    a.modeloSlug.localeCompare(b.modeloSlug, "pt-BR")
  );
}

/** Ordena sem mutar a entrada. */
export function ordenarExclusivosEstado(
  itens: readonly ItemExclusivoEstado[],
): ItemExclusivoEstado[] {
  return [...itens].sort(compararExclusivosEstado);
}

/**
 * Lista modelos de marcas do catálogo de exclusivos presentes no estado.
 * Sempre ignora `"Sem modelo informado"` / slugs vazios (`modeloGenerico`).
 * Não mistura carros e motos — devolve listas separadas já ordenadas.
 */
export function rankingExclusivosEstado(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelosEstado: readonly { modelo: number; qtd: number }[],
): RankingExclusivosEstado {
  const carros: ItemExclusivoEstado[] = [];
  const motos: ItemExclusivoEstado[] = [];

  for (const linha of modelosEstado) {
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
    const item: ItemExclusivoEstado = {
      marcaSlug: cat.slug,
      marcaNome: cat.nomeExibicao,
      modeloSlug: mod.slug,
      modeloNome: mod.nome,
      qtdEstado: linha.qtd,
      totalBrasil,
      categoria: cat.categoria,
      rotuloCategoria: cat.rotuloCategoria,
      tipo,
      hrefModelo: hashModelo(cat.slug, mod.slug),
      hrefMarca: hashMarca(cat.slug),
      soNesteEstado: linha.qtd >= totalBrasil,
      nivelRaridade: nivelRaridadeExclusivos(totalBrasil),
    };
    if (tipo === "motos") motos.push(item);
    else carros.push(item);
  }

  return {
    carros: ordenarExclusivosEstado(carros),
    motos: ordenarExclusivosEstado(motos),
  };
}

/** Deep-link `#/exclusivos` filtrado pela UF e pelo grupo (carros ≠ motos). */
export function hashExclusivosEstadoTipo(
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
 * Rótulo pt-BR do atalho para o catálogo completo (aba ativa + estado).
 * Com nome: `"Ver carros exclusivos de São Paulo no catálogo"`.
 * Sem nome: `"Ver carros exclusivos no catálogo"` (mesmo para motos).
 */
export function rotuloAtalhoCatalogoExclusivosEstado(
  tipo: TipoExclusivo,
  nomeEstado = "",
): string {
  const nome = nomeEstado.trim();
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
export function htmlAtalhoCatalogoExclusivosEstado(
  uf: string,
  tipo: TipoExclusivo,
  nomeEstado = "",
): string {
  const href = hashExclusivosEstadoTipo(uf, tipo);
  const rotulo = rotuloAtalhoCatalogoExclusivosEstado(tipo, nomeEstado);
  return (
    `<p class="est-exc-acoes">` +
    `<a class="est-exc-ver" data-est-exc-catalogo href="${esc(href)}">` +
    `${esc(rotulo)}</a>` +
    `</p>`
  );
}

/** Âncora estável para a nav de seções do estado (`#exclusivos-estado`). */
export const ID_EXCLUSIVOS_ESTADO = "exclusivos-estado";

/** Rótulo curto do atalho em `.mun-nav-secoes` / `.lug-nav-secoes`. */
export const ROTULO_NAV_EXCLUSIVOS_ESTADO = "Exclusivos";

function rotuloAba(tipo: TipoExclusivo, n: number): string {
  const base = tipo === "motos" ? "Motos exclusivas" : "Carros exclusivos";
  return `${base} (${formatarInteiro(n)})`;
}

/**
 * Abre o `<details.lug-painel>` ancestral (ex.: "Marcas e modelos") se estiver
 * fechado. Usado ao navegar para `#exclusivos-estado` pela barra de seções.
 * Devolve `true` quando havia um bloco pai para garantir aberto.
 */
export function abrirBlocoPaiExclusivosEstado(alvo: Element): boolean {
  const encontrado =
    typeof (alvo as HTMLElement).closest === "function"
      ? (alvo as HTMLElement).closest("details.lug-painel")
      : null;
  if (!encontrado) return false;
  const details = encontrado as HTMLDetailsElement;
  if (!details.open) details.open = true;
  return true;
}

function htmlItem(item: ItemExclusivoEstado, pos: number): string {
  const badgeRaro = htmlBadgeRaridadeExclusivos(item.totalBrasil);
  const badgeLocal = item.soNesteEstado
    ? `<span class="est-exc-badge est-exc-badge-local">Só neste estado</span>`
    : "";
  const brasil =
    item.totalBrasil === 1
      ? "1 no Brasil"
      : `${formatarInteiro(item.totalBrasil)} no Brasil`;
  return (
    `<li class="est-exc-item">` +
    `<span class="est-exc-pos" aria-hidden="true">${formatarInteiro(pos)}</span>` +
    `<div class="est-exc-corpo">` +
    `<p class="est-exc-titulo">` +
    `<a class="est-exc-marca-link" href="${esc(item.hrefMarca)}">${esc(item.marcaNome)}</a>` +
    `<span class="est-exc-sep" aria-hidden="true"> · </span>` +
    `<a class="est-exc-modelo" href="${esc(item.hrefModelo)}">${esc(item.modeloNome)}</a>` +
    `</p>` +
    `<p class="est-exc-meta">` +
    `<span class="est-exc-qtd">${formatarInteiro(item.qtdEstado)} neste estado</span>` +
    `<span class="est-exc-dot" aria-hidden="true">·</span>` +
    `<span class="est-exc-br">${esc(brasil)}</span>` +
    `</p>` +
    (badgeRaro || badgeLocal
      ? `<p class="est-exc-badges">${badgeRaro}${badgeLocal}</p>`
      : "") +
    `</div>` +
    `</li>`
  );
}

function htmlListaOl(
  itens: readonly ItemExclusivoEstado[],
  offset: number,
): string {
  return (
    `<ol class="est-exc-lista" start="${offset + 1}">` +
    itens.map((it, i) => htmlItem(it, offset + i + 1)).join("") +
    `</ol>`
  );
}

/** Lista filtrada com posição oficial (sem “Ver todos”). */
function htmlListaComPosicoes(
  itens: readonly ItemExclusivoEstadoComPosicao[],
): string {
  if (!itens.length) return "";
  return (
    `<ol class="est-exc-lista">` +
    itens.map((it) => htmlItem(it, it.posicao)).join("") +
    `</ol>`
  );
}

/**
 * Lista top N + “Ver todos” (posição = índice no ranking completo).
 * Usado sem filtro ativo.
 */
export function htmlListaPadraoExclusivosEstado(
  itens: readonly ItemExclusivoEstado[],
  limite = TOP_EXCLUSIVOS_ESTADO,
): string {
  if (!itens.length) return "";
  const { visiveis, resto } =
    itens.length <= limite
      ? { visiveis: itens, resto: [] as ItemExclusivoEstado[] }
      : {
          visiveis: itens.slice(0, limite),
          resto: itens.slice(limite) as ItemExclusivoEstado[],
        };

  let html = htmlListaOl(visiveis, 0);
  if (resto.length) {
    html +=
      `<details class="est-exc-mais">` +
      `<summary>Ver todos (${formatarInteiro(itens.length)})</summary>` +
      `<div class="est-exc-mais-corpo">${htmlListaOl(resto, visiveis.length)}</div>` +
      `</details>`;
  }
  return html;
}

/** Campo de busca + botão limpar (oculto sem valor). Por painel (carros ≠ motos). */
export function htmlCampoFiltroExclusivosEstado(
  tipo: TipoExclusivo,
  valor = "",
): string {
  const id = `est-exc-busca-${tipo}`;
  const temValor = valor.trim().length > 0;
  const rotulo =
    tipo === "motos" ? "Filtrar motos exclusivas" : "Filtrar carros exclusivos";
  return (
    `<div class="est-exc-filtro" data-est-exc-filtro="${esc(tipo)}">` +
    `<label class="sr-only" for="${esc(id)}">${esc(rotulo)}</label>` +
    `<input id="${esc(id)}" type="search" class="est-exc-busca" ` +
    `data-est-exc-busca="${esc(tipo)}" ` +
    `placeholder="${esc(PLACEHOLDER_FILTRO_EXCLUSIVOS_ESTADO)}" ` +
    `autocomplete="off" spellcheck="false" enterkeyhint="search" ` +
    `aria-label="${esc(rotulo)}" value="${esc(valor)}" />` +
    `<button type="button" class="est-exc-busca-limpar" ` +
    `data-est-exc-limpar="${esc(tipo)}" aria-label="Limpar busca"` +
    (temValor ? "" : " hidden") +
    `>×</button>` +
    `</div>`
  );
}

/** Estado vazio claro quando o filtro não encontra exclusivos. */
export function htmlVazioFiltroExclusivosEstado(
  consulta: string,
  tipo: TipoExclusivo,
): string {
  const q = consulta.trim();
  return (
    `<div class="est-exc-vazio" data-est-exc-vazio role="status">` +
    `<p class="est-exc-vazio-texto">` +
    `${esc(MSG_VAZIO_FILTRO_EXCLUSIVOS_ESTADO)} &quot;${esc(q)}&quot;</p>` +
    `<button type="button" class="est-exc-vazio-limpar" ` +
    `data-est-exc-vazio-limpar="${esc(tipo)}">Limpar busca</button>` +
    `</div>`
  );
}

/**
 * HTML do bloco de resultados (lista padrão, filtrada com posição oficial,
 * ou vazio). Contas/HTML puros — sem DOM. Com filtro ativo: todos os casados,
 * sem “Ver todos”.
 */
export function htmlResultadoFiltroExclusivosEstado(
  itens: readonly ItemExclusivoEstado[],
  consulta: string,
  tipo: TipoExclusivo,
  limite = TOP_EXCLUSIVOS_ESTADO,
): string {
  const q = consulta.trim();
  if (!q) return htmlListaPadraoExclusivosEstado(itens, limite);

  const filtrados = filtrarExclusivosEstado(
    comPosicaoExclusivosEstado(itens),
    q,
  );
  if (!filtrados.length) return htmlVazioFiltroExclusivosEstado(q, tipo);
  return htmlListaComPosicoes(filtrados);
}

function htmlPainel(
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoEstado[],
  opcoes: { idTab: string; idPainel: string; oculto: boolean; busca?: string },
): string {
  const hiddenAttr = opcoes.oculto ? ` hidden="until-found"` : "";
  const busca = opcoes.busca ?? "";
  const comFiltro = mostrarFiltroExclusivosEstado(itens.length);
  return (
    `<div class="est-exc-painel" role="tabpanel" id="${esc(opcoes.idPainel)}" ` +
    `aria-labelledby="${esc(opcoes.idTab)}" data-est-exc-painel="${esc(tipo)}"${hiddenAttr}>` +
    `<div class="est-exc-painel-interno">` +
    (comFiltro ? htmlCampoFiltroExclusivosEstado(tipo, busca) : "") +
    `<div class="est-exc-resultado" data-est-exc-resultado="${esc(tipo)}">` +
    htmlResultadoFiltroExclusivosEstado(itens, busca, tipo) +
    `</div>` +
    `</div>` +
    `</div>`
  );
}

/**
 * HTML do bloco. `""` quando o estado não tem exclusivos (ou só genéricos).
 * Com os dois tipos: abas Carros exclusivos (N) | Motos exclusivas (Y).
 * Com um só: rótulo claro, sem aba vazia.
 * Atalho único para `#/exclusivos` (UF + aba ativa); atualiza ao trocar abas.
 */
export function htmlExclusivosEstado(
  ranking: RankingExclusivosEstado,
  uf: string,
  nomeEstado = "",
): string {
  const nCarros = ranking.carros.length;
  const nMotos = ranking.motos.length;
  if (nCarros === 0 && nMotos === 0) return "";

  const idBase = "est-exc";
  const temAmbos = nCarros > 0 && nMotos > 0;
  const inicial: TipoExclusivo = nCarros > 0 ? "carros" : "motos";
  const ufNorm = uf.trim().toUpperCase();
  const nome = nomeEstado.trim();
  const nomeAttr = nome ? ` data-est-exc-nome="${esc(nome)}"` : "";

  const abas = (() => {
    if (temAmbos) {
      const aba = (tipo: TipoExclusivo, n: number) => {
        const ativo = tipo === inicial;
        return (
          `<button type="button" class="est-exc-aba${ativo ? " est-exc-aba-ativa" : ""}" ` +
          `role="tab" id="${idBase}-tab-${tipo}" data-est-exc-aba="${tipo}" ` +
          `aria-selected="${ativo ? "true" : "false"}" ` +
          `aria-controls="${idBase}-painel-${tipo}">` +
          `${esc(rotuloAba(tipo, n))}</button>`
        );
      };
      return (
        `<div class="est-exc-abas" role="tablist" aria-label="Tipo de exclusivos">` +
        aba("carros", nCarros) +
        aba("motos", nMotos) +
        `</div>`
      );
    }
    const tipo = inicial;
    const n = tipo === "carros" ? nCarros : nMotos;
    return (
      `<p class="est-exc-unico" id="${idBase}-tab-${tipo}">` +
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
    `<section class="secao est-exc mun-secao-alvo" id="${esc(ID_EXCLUSIVOS_ESTADO)}" ` +
    `data-est-exc data-est-exc-uf="${esc(ufNorm)}"${nomeAttr} ` +
    `aria-labelledby="${idBase}-titulo">` +
    `<h3 id="${idBase}-titulo">Exclusivos do estado</h3>` +
    `<p class="est-exc-criterio">${esc(CRITERIO_RANKING_EXCLUSIVOS_ESTADO)}</p>` +
    abas +
    `<div class="est-exc-paineis">${paineis.join("")}</div>` +
    htmlAtalhoCatalogoExclusivosEstado(ufNorm, inicial, nome) +
    `</section>`
  );
}

/**
 * Liga o filtro rápido num painel já montado. Re-pinta só
 * `[data-est-exc-resultado]` (o `<input>` permanece no DOM — foco intacto).
 * Opera só sobre a lista recebida (já restrita a carros OU motos).
 */
export function ligarFiltroExclusivosEstado(
  painel: ParentNode,
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoEstado[],
): void {
  if (!mostrarFiltroExclusivosEstado(itens.length)) return;

  const input = painel.querySelector<HTMLInputElement>(
    `[data-est-exc-busca="${tipo}"]`,
  );
  const limparBtn = painel.querySelector<HTMLButtonElement>(
    `[data-est-exc-limpar="${tipo}"]`,
  );
  const destino = painel.querySelector<HTMLElement>(
    `[data-est-exc-resultado="${tipo}"]`,
  );
  if (!input || !destino) return;

  const pintar = (consulta: string) => {
    const q = consulta.trim();
    if (limparBtn) limparBtn.hidden = !q;
    destino.innerHTML = htmlResultadoFiltroExclusivosEstado(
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
      `[data-est-exc-vazio-limpar="${tipo}"]`,
    );
    if (!btn) return;
    input.value = "";
    pintar("");
    input.focus({ preventScroll: true });
  });
}

/**
 * Atualiza o atalho `#/exclusivos` (href + rótulo) para a aba ativa.
 * Usa `data-est-exc-uf` / `data-est-exc-nome` da seção.
 */
export function atualizarAtalhoCatalogoExclusivosEstado(
  secao: HTMLElement,
  tipo: TipoExclusivo,
): void {
  const link = secao.querySelector<HTMLAnchorElement>(
    "[data-est-exc-catalogo]",
  );
  if (!link) return;
  const uf = (secao.dataset.estExcUf ?? "").trim();
  if (!uf) return;
  const nome = (secao.dataset.estExcNome ?? "").trim();
  link.setAttribute("href", hashExclusivosEstadoTipo(uf, tipo));
  link.textContent = rotuloAtalhoCatalogoExclusivosEstado(tipo, nome);
}

/**
 * Liga o alternador Carros exclusivos | Motos exclusivas
 * (seleção segue o foco / clique) e o filtro rápido por painel.
 * Abas: no-op se houver um só tipo. Filtro: só quando N > top.
 * Ao trocar abas, o atalho do catálogo aponta para a categoria certa.
 */
export function ligarExclusivosEstado(
  raiz: HTMLElement,
  ranking?: RankingExclusivosEstado,
): void {
  const secao = raiz.querySelector<HTMLElement>("[data-est-exc]");
  if (!secao) return;

  if (ranking) {
    if (ranking.carros.length) {
      const painel = secao.querySelector<HTMLElement>(
        '[data-est-exc-painel="carros"]',
      );
      if (painel) ligarFiltroExclusivosEstado(painel, "carros", ranking.carros);
    }
    if (ranking.motos.length) {
      const painel = secao.querySelector<HTMLElement>(
        '[data-est-exc-painel="motos"]',
      );
      if (painel) ligarFiltroExclusivosEstado(painel, "motos", ranking.motos);
    }
  }

  const abas = [
    ...secao.querySelectorAll<HTMLButtonElement>("[data-est-exc-aba]"),
  ];
  if (abas.length < 2) return;

  const paineis = [
    ...secao.querySelectorAll<HTMLElement>("[data-est-exc-painel]"),
  ];

  const ativar = (tipo: TipoExclusivo) => {
    for (const aba of abas) {
      const t = aba.dataset.estExcAba as TipoExclusivo;
      const on = t === tipo;
      aba.setAttribute("aria-selected", on ? "true" : "false");
      aba.classList.toggle("est-exc-aba-ativa", on);
    }
    for (const painel of paineis) {
      const t = painel.dataset.estExcPainel as TipoExclusivo;
      const on = t === tipo;
      if (on) painel.removeAttribute("hidden");
      else painel.setAttribute("hidden", "until-found");
    }
    atualizarAtalhoCatalogoExclusivosEstado(secao, tipo);
  };

  for (const aba of abas) {
    aba.addEventListener("click", () => {
      const tipo = aba.dataset.estExcAba as TipoExclusivo;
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
      const tipo = next.dataset.estExcAba as TipoExclusivo;
      if (tipo === "carros" || tipo === "motos") ativar(tipo);
    });
  }

  secao.addEventListener("beforematch", (ev) => {
    const alvo = ev.target;
    if (!(alvo instanceof HTMLElement)) return;
    const tipo = alvo.dataset.estExcPainel as TipoExclusivo | undefined;
    if (tipo === "carros" || tipo === "motos") ativar(tipo);
  });
}

/**
 * Atalho: calcula o ranking a partir do índice + modelos do estado e
 * devolve o HTML (ou `""`).
 */
export function secaoExclusivosEstado(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelosEstado: readonly { modelo: number; qtd: number }[],
  uf: string,
  nomeEstado = "",
): string {
  return htmlExclusivosEstado(
    rankingExclusivosEstado(indice, modelosEstado),
    uf,
    nomeEstado,
  );
}
