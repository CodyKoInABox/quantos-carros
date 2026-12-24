/**
 * Ranking de modelos exclusivos na ficha `#/estado/:uf`.
 *
 * Fonte = mesmo catálogo e definição de `#/exclusivos` (`buscarCatalogoExclusivo`
 * + frota MM da UF). Carros e motos ficam estritamente separados.
 * Contas puras — sem rede e sem inventar totais.
 */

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

function htmlLista(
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

  const ol = (lista: readonly ItemExclusivoEstado[], offset: number) =>
    `<ol class="est-exc-lista" start="${offset + 1}">` +
    lista.map((it, i) => htmlItem(it, offset + i + 1)).join("") +
    `</ol>`;

  let html = ol(visiveis, 0);
  if (resto.length) {
    html +=
      `<details class="est-exc-mais">` +
      `<summary>Ver todos (${formatarInteiro(itens.length)})</summary>` +
      `<div class="est-exc-mais-corpo">${ol(resto, visiveis.length)}</div>` +
      `</details>`;
  }
  return html;
}

function htmlPainel(
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoEstado[],
  uf: string,
  opcoes: { idTab: string; idPainel: string; oculto: boolean },
): string {
  const href = hashExclusivosEstadoTipo(uf, tipo);
  const rotulo = ROTULO_GRUPO_EXCLUSIVOS[tipo];
  const hiddenAttr = opcoes.oculto ? ` hidden="until-found"` : "";
  return (
    `<div class="est-exc-painel" role="tabpanel" id="${esc(opcoes.idPainel)}" ` +
    `aria-labelledby="${esc(opcoes.idTab)}" data-est-exc-painel="${esc(tipo)}"${hiddenAttr}>` +
    `<div class="est-exc-painel-interno">` +
    htmlLista(itens) +
    `<p class="est-exc-acoes">` +
    `<a class="est-exc-ver" href="${esc(href)}">Ver ${esc(rotulo.toLowerCase())} →</a>` +
    `</p>` +
    `</div>` +
    `</div>`
  );
}

/**
 * HTML do bloco. `""` quando o estado não tem exclusivos (ou só genéricos).
 * Com os dois tipos: abas Carros exclusivos (N) | Motos exclusivas (Y).
 * Com um só: rótulo claro, sem aba vazia.
 */
export function htmlExclusivosEstado(
  ranking: RankingExclusivosEstado,
  uf: string,
): string {
  const nCarros = ranking.carros.length;
  const nMotos = ranking.motos.length;
  if (nCarros === 0 && nMotos === 0) return "";

  const idBase = "est-exc";
  const temAmbos = nCarros > 0 && nMotos > 0;
  const inicial: TipoExclusivo = nCarros > 0 ? "carros" : "motos";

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
      htmlPainel("carros", ranking.carros, uf, {
        idTab: `${idBase}-tab-carros`,
        idPainel: `${idBase}-painel-carros`,
        oculto: temAmbos && inicial !== "carros",
      }),
    );
  }
  if (nMotos > 0) {
    paineis.push(
      htmlPainel("motos", ranking.motos, uf, {
        idTab: `${idBase}-tab-motos`,
        idPainel: `${idBase}-painel-motos`,
        oculto: temAmbos && inicial !== "motos",
      }),
    );
  }

  return (
    `<section class="secao est-exc mun-secao-alvo" id="${esc(ID_EXCLUSIVOS_ESTADO)}" ` +
    `data-est-exc aria-labelledby="${idBase}-titulo">` +
    `<h3 id="${idBase}-titulo">Exclusivos do estado</h3>` +
    `<p class="est-exc-criterio">${esc(CRITERIO_RANKING_EXCLUSIVOS_ESTADO)}</p>` +
    abas +
    `<div class="est-exc-paineis">${paineis.join("")}</div>` +
    `</section>`
  );
}

/**
 * Liga o alternador Carros exclusivos | Motos exclusivas
 * (seleção segue o foco / clique). No-op se não houver abas
 * (estado com um só tipo).
 */
export function ligarExclusivosEstado(raiz: HTMLElement): void {
  const secao = raiz.querySelector<HTMLElement>("[data-est-exc]");
  if (!secao) return;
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
): string {
  return htmlExclusivosEstado(
    rankingExclusivosEstado(indice, modelosEstado),
    uf,
  );
}
