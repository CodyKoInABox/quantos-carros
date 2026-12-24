/**
 * Ranking de modelos exclusivos na ficha `#/municipio/:ibge`.
 *
 * Fonte = mesmo catálogo e definição de `#/exclusivos` (`buscarCatalogoExclusivo`
 * + frota local MM). Carros e motos ficam estritamente separados.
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
import "./municipio-exclusivos.css";

/** Top inicial enxuto (divulgação progressiva). */
export const TOP_EXCLUSIVOS_MUNICIPIO = 8;

/** Critério real do ranking (uma linha, pt-BR). */
export const CRITERIO_RANKING_EXCLUSIVOS_MUNICIPIO =
  "Mais exclusivos primeiro: menor frota no Brasil (catálogo de exclusivos).";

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

function htmlLista(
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

  const ol = (lista: readonly ItemExclusivoMunicipio[], offset: number) =>
    `<ol class="mun-exc-lista" start="${offset + 1}">` +
    lista.map((it, i) => htmlItem(it, offset + i + 1)).join("") +
    `</ol>`;

  let html = ol(visiveis, 0);
  if (resto.length) {
    html +=
      `<details class="mun-exc-mais">` +
      `<summary>Ver todos (${formatarInteiro(itens.length)})</summary>` +
      `<div class="mun-exc-mais-corpo">${ol(resto, visiveis.length)}</div>` +
      `</details>`;
  }
  return html;
}

function htmlPainel(
  tipo: TipoExclusivo,
  itens: readonly ItemExclusivoMunicipio[],
  codigoIbge: string,
  opcoes: { idTab: string; idPainel: string; oculto: boolean },
): string {
  const href = hashExclusivosMunicipio(codigoIbge, tipo);
  const rotulo = ROTULO_GRUPO_EXCLUSIVOS[tipo];
  const hiddenAttr = opcoes.oculto ? ` hidden="until-found"` : "";
  return (
    `<div class="mun-exc-painel" role="tabpanel" id="${esc(opcoes.idPainel)}" ` +
    `aria-labelledby="${esc(opcoes.idTab)}" data-mun-exc-painel="${esc(tipo)}"${hiddenAttr}>` +
    `<div class="mun-exc-painel-interno">` +
    htmlLista(itens) +
    `<p class="mun-exc-acoes">` +
    `<a class="mun-exc-ver" href="${esc(href)}">Ver ${esc(rotulo.toLowerCase())} →</a>` +
    `</p>` +
    `</div>` +
    `</div>`
  );
}

/**
 * HTML do bloco. `""` quando a cidade não tem exclusivos (ou só genéricos).
 * Com os dois tipos: abas Carros exclusivos (N) | Motos exclusivas (Y).
 * Com um só: rótulo claro, sem aba vazia.
 */
export function htmlExclusivosMunicipio(
  ranking: RankingExclusivosMunicipio,
  codigoIbge: string,
): string {
  const nCarros = ranking.carros.length;
  const nMotos = ranking.motos.length;
  if (nCarros === 0 && nMotos === 0) return "";

  const idBase = "mun-exc";
  const temAmbos = nCarros > 0 && nMotos > 0;
  const inicial: TipoExclusivo = nCarros > 0 ? "carros" : "motos";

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
      htmlPainel("carros", ranking.carros, codigoIbge, {
        idTab: `${idBase}-tab-carros`,
        idPainel: `${idBase}-painel-carros`,
        oculto: temAmbos && inicial !== "carros",
      }),
    );
  }
  if (nMotos > 0) {
    paineis.push(
      htmlPainel("motos", ranking.motos, codigoIbge, {
        idTab: `${idBase}-tab-motos`,
        idPainel: `${idBase}-painel-motos`,
        oculto: temAmbos && inicial !== "motos",
      }),
    );
  }

  return (
    `<section class="secao mun-exc mun-secao-alvo" id="${esc(ID_EXCLUSIVOS_CIDADE)}" ` +
    `data-mun-exc aria-labelledby="${idBase}-titulo">` +
    `<h3 id="${idBase}-titulo">Exclusivos da cidade</h3>` +
    `<p class="mun-exc-criterio">${esc(CRITERIO_RANKING_EXCLUSIVOS_MUNICIPIO)}</p>` +
    abas +
    `<div class="mun-exc-paineis">${paineis.join("")}</div>` +
    `</section>`
  );
}

/**
 * Liga o alternador Carros exclusivos | Motos exclusivas
 * (seleção segue o foco / clique). No-op se não houver abas (um só tipo).
 */
export function ligarExclusivosMunicipio(raiz: HTMLElement): void {
  const secao = raiz.querySelector<HTMLElement>("[data-mun-exc]");
  if (!secao) return;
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
): string {
  return htmlExclusivosMunicipio(
    rankingExclusivosMunicipio(indice, modelosCidade),
    codigoIbge,
  );
}
