/**
 * Barra empilhada da composição da frota na ficha `#/municipio/:ibge`
 * (e base reutilizável para estado/região): fatias fiéis ao total,
 * frase-resumo em pt-BR, legenda clicável para `#/pesquisa` e destaque
 * visual cruzado entre segmento e legenda.
 */

import "./municipio-blocos-moderno.css";
import "./municipio-detalhes-ux-moderno.css";
import "./municipio-tipos-tabela-moderno.css";
import {
  calcularComposicaoFrota,
  rotuloVerMaisGrupos,
  type FatiaComposicao,
  type IdGrupoComposicao,
  valoresPorTipoDeLinha,
} from "./composicao-frota";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type EstadoPesquisa,
} from "./pesquisa";

export { rotuloVerMaisGrupos, valoresPorTipoDeLinha };
export type { FatiaComposicao, IdGrupoComposicao };

/**
 * Grupos principais da frota (carros × motos) — sempre visíveis na legenda
 * quando a divulgação progressiva está ativa. Demais grupos vão sob `<details>`.
 */
export const GRUPOS_LEGENDA_PRINCIPAIS: ReadonlySet<IdGrupoComposicao> =
  new Set(["automoveis", "motos"]);

/**
 * Quantas linhas da tabela `mun-tabela-tipos` ficam visíveis antes do
 * controle “Mostrar todos os N tipos” (divulgação progressiva no mobile).
 */
export const LIMITE_TIPOS_TABELA_MUNICIPIO = 8;

/** Rótulo do botão recolhido: revela o restante da tabela de tipos. */
export function rotuloMostrarTodosTipos(total: number): string {
  return `Mostrar todos os ${formatarInteiro(total)} tipos`;
}

/** Rótulo do botão expandido: volta ao topo limitado. */
export const ROTULO_RECOLHER_TIPOS = "Recolher tipos";

/**
 * Parte tipos em destaque + cauda longa (recolhida sob demanda).
 * Sem cauda quando a lista cabe no limite.
 */
export function partirTiposTabelaMunicipio<T>(
  itens: readonly T[],
  limite = LIMITE_TIPOS_TABELA_MUNICIPIO,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

/** Coluna SENATRAN usada no link `#/pesquisa?tipo=` de cada grupo. */
export const TIPO_PESQUISA_POR_GRUPO: Readonly<
  Record<IdGrupoComposicao, string>
> = {
  automoveis: "AUTOMOVEL",
  motos: "MOTOCICLETA",
  caminhonetes: "CAMINHONETE",
  caminhoes: "CAMINHAO",
  outros: "OUTROS",
};

/** Escopo da frase-resumo (“da frota local / do estado / da região”). */
export type EscopoFraseComposicao = "local" | "estado" | "regiao";

/** Forma natural do grupo na frase-resumo (1ª menção capitalizada). */
const ROTULO_FRASE: Readonly<
  Record<IdGrupoComposicao, { primeiro: string; segundo: string }>
> = {
  automoveis: { primeiro: "Automóveis", segundo: "automóveis" },
  motos: { primeiro: "Motocicletas", segundo: "motocicletas" },
  caminhonetes: {
    primeiro: "Caminhonetes e utilitários",
    segundo: "caminhonetes e utilitários",
  },
  caminhoes: {
    primeiro: "Caminhões e ônibus",
    segundo: "caminhões e ônibus",
  },
  outros: { primeiro: "Outros veículos", segundo: "outros veículos" },
};

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatarPct(p: number): string {
  return `${pct1.format(p)}%`;
}

/**
 * Agrupa a frota do município nas 5 faixas. Com `total <= 0`, devolve `[]`.
 * A soma das quantidades fecha exatamente em `total`.
 */
export function calcularComposicaoMunicipio(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): FatiaComposicao[] {
  return calcularComposicaoFrota(valoresPorTipo, total);
}

/**
 * Fatias com quantidade > 0, ordenadas da maior para a menor
 * (empate: ordem original dos grupos).
 */
export function fatiasVisiveisComposicao(
  fatias: readonly FatiaComposicao[],
): FatiaComposicao[] {
  return fatias
    .filter((f) => f.quantidade > 0)
    .slice()
    .sort((a, b) => {
      if (b.quantidade !== a.quantidade) return b.quantidade - a.quantidade;
      return 0;
    });
}

function rotuloFrotaFrase(escopo: EscopoFraseComposicao): string {
  if (escopo === "estado") return "do estado";
  if (escopo === "regiao") return "da região";
  return "local";
}

/**
 * Frase-resumo objetiva em pt-BR.
 * Ex.: `"Automóveis respondem por 56,4% da frota local, seguidos por motocicletas (23,1%)."`
 * Frota vazia → `""`.
 */
export function fraseResumoComposicao(
  fatias: readonly FatiaComposicao[],
  escopo: EscopoFraseComposicao = "local",
): string {
  const visiveis = fatiasVisiveisComposicao(fatias);
  if (!visiveis.length) return "";

  const top = visiveis[0]!;
  const rotuloTop = ROTULO_FRASE[top.id].primeiro;
  const pctTop = formatarPct(top.percentual);
  let frase = `${rotuloTop} respondem por ${pctTop} da frota ${rotuloFrotaFrase(escopo)}`;

  const segundo = visiveis[1];
  if (segundo) {
    const rotulo2 = ROTULO_FRASE[segundo.id].segundo;
    frase += `, seguidos por ${rotulo2} (${formatarPct(segundo.percentual)})`;
  }

  return frase + ".";
}

/** Atalho da ficha do município (escopo “local”). */
export function fraseResumoComposicaoMunicipio(
  fatias: readonly FatiaComposicao[],
): string {
  return fraseResumoComposicao(fatias, "local");
}

/** Hash `#/pesquisa?local=municipio:<ibge>&tipo=<slug>` para o grupo. */
export function hashPesquisaGrupoMunicipio(
  codigo: string,
  grupo: IdGrupoComposicao,
): string {
  const estado: EstadoPesquisa = {
    ...ESTADO_PESQUISA_PADRAO,
    local: { tipo: "municipio", codigo },
    tipo: TIPO_PESQUISA_POR_GRUPO[grupo],
  };
  return hashPesquisa(estado);
}

function rotuloTooltip(f: FatiaComposicao): string {
  return `${f.rotulo}: ${formatarInteiro(f.quantidade)} (${formatarPct(f.percentual)})`;
}

function ariaBarra(visiveis: readonly FatiaComposicao[]): string {
  return `Composição da frota: ${visiveis
    .map((f) => `${f.rotulo} ${formatarPct(f.percentual)}`)
    .join("; ")}`;
}

/** Opções da barra empilhada interativa (município, estado ou região). */
export interface OpcoesComposicaoInterativa {
  fraseEscopo: EscopoFraseComposicao;
  hrefGrupo: (grupo: IdGrupoComposicao) => string;
  /** Ex.: `"Explorar Automóveis: … neste município"`. */
  ariaExplorar: (tooltip: string) => string;
  /** Classe extra no container (ex.: `"lug-comp"`). */
  classeExtra?: string;
  /**
   * Recolhe grupos secundários (caminhonetes / caminhões / outros) sob
   * `<details>`, mantendo automóveis e motos sempre visíveis.
   */
  legendaProgressiva?: boolean;
}

/** Item de legenda clicável (um grupo da composição). */
function htmlItemLegenda(
  f: FatiaComposicao,
  href: string,
  ariaExplorar: string,
): string {
  return (
    `<li class="composicao-item mun-comp-item">` +
    `<a class="mun-comp-link" href="${esc(href)}" data-mun-comp="${f.id}" ` +
    `aria-label="${esc(ariaExplorar)}">` +
    `<span class="composicao-ponto composicao-ponto--${f.id}" aria-hidden="true"></span>` +
    `<span class="composicao-rotulo">${esc(f.rotulo)}</span>` +
    `<span class="composicao-qtd">${esc(formatarInteiro(f.quantidade))}</span>` +
    `<span class="composicao-pct">${esc(formatarPct(f.percentual))}</span>` +
    `</a></li>`
  );
}

/**
 * Parte a legenda em principais (carros/motos) + secundários.
 * Se não houver principais com frota, devolve tudo em `visiveis` (sem cauda).
 */
export function partirLegendaComposicao(fatias: readonly FatiaComposicao[]): {
  visiveis: FatiaComposicao[];
  resto: FatiaComposicao[];
} {
  const principais = fatias.filter((f) => GRUPOS_LEGENDA_PRINCIPAIS.has(f.id));
  const secundarios = fatias.filter(
    (f) => !GRUPOS_LEGENDA_PRINCIPAIS.has(f.id),
  );
  if (!principais.length || !secundarios.length) {
    return { visiveis: [...fatias], resto: [] };
  }
  return { visiveis: principais, resto: secundarios };
}

/**
 * HTML da barra empilhada + frase-resumo + legenda clicável.
 * Omite faixas com 0 veículos. `""` se a frota for vazia.
 */
export function renderizarComposicaoInterativa(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
  opcoes: OpcoesComposicaoInterativa,
): string {
  const todas = calcularComposicaoMunicipio(valoresPorTipo, total);
  const visiveis = todas.filter((f) => f.quantidade > 0);
  if (!visiveis.length) return "";

  const frase = fraseResumoComposicao(todas, opcoes.fraseEscopo);
  const resumo = frase ? `<p class="mun-comp-resumo">${esc(frase)}</p>` : "";
  const classeRoot = opcoes.classeExtra
    ? `composicao-frota mun-comp ${opcoes.classeExtra}`
    : "composicao-frota mun-comp";

  const segmentos = visiveis
    .map((f) => {
      const href = opcoes.hrefGrupo(f.id);
      const tip = rotuloTooltip(f);
      return (
        `<a class="composicao-seg composicao-seg--${f.id} mun-comp-seg" ` +
        `href="${esc(href)}" style="flex-grow:${f.quantidade}" ` +
        `data-mun-comp="${f.id}" title="${esc(tip)}" ` +
        `aria-label="${esc(opcoes.ariaExplorar(tip))}"></a>`
      );
    })
    .join("");

  const renderItens = (fatias: readonly FatiaComposicao[]) =>
    fatias
      .map((f) =>
        htmlItemLegenda(
          f,
          opcoes.hrefGrupo(f.id),
          opcoes.ariaExplorar(rotuloTooltip(f)),
        ),
      )
      .join("");

  let htmlLegenda: string;
  if (opcoes.legendaProgressiva) {
    const { visiveis: legVis, resto: legResto } =
      partirLegendaComposicao(visiveis);
    const listaPrincipal =
      `<ul class="composicao-legenda mun-comp-legenda">` +
      renderItens(legVis) +
      `</ul>`;
    if (!legResto.length) {
      htmlLegenda = listaPrincipal;
    } else {
      const summary = rotuloVerMaisGrupos(legResto.length);
      htmlLegenda =
        listaPrincipal +
        `<details class="mun-blocos-mais mun-comp-mais">` +
        `<summary>${esc(summary)}</summary>` +
        `<div class="mun-blocos-mais-corpo">` +
        `<ul class="composicao-legenda mun-comp-legenda">` +
        renderItens(legResto) +
        `</ul>` +
        `</div>` +
        `</details>`;
    }
  } else {
    htmlLegenda =
      `<ul class="composicao-legenda mun-comp-legenda">` +
      renderItens(visiveis) +
      `</ul>`;
  }

  return (
    `<div class="${classeRoot}">` +
    `<h4 class="composicao-titulo">Composição da frota</h4>` +
    resumo +
    `<div class="composicao-barra mun-comp-barra" role="group" aria-label="${esc(ariaBarra(visiveis))}">${segmentos}</div>` +
    htmlLegenda +
    `</div>`
  );
}

/**
 * HTML da barra empilhada + frase-resumo + legenda clicável na ficha do
 * município. Omite faixas com 0 veículos. `""` se a frota for vazia.
 */
export function renderizarComposicaoMunicipio(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
  codigo: string,
): string {
  return renderizarComposicaoInterativa(valoresPorTipo, total, {
    fraseEscopo: "local",
    hrefGrupo: (grupo) => hashPesquisaGrupoMunicipio(codigo, grupo),
    ariaExplorar: (tip) => `Explorar ${tip} neste município`,
    classeExtra: "mun-blocos-moderno mun-detalhes-ux",
    legendaProgressiva: true,
  });
}

export {
  calcularComposicaoMapaCompacta,
  renderizarComposicaoMapaCompacta,
} from "./composicao-mapa-compact";
export type {
  FatiaComposicaoMapa,
  IdGrupoComposicaoMapa,
} from "./composicao-mapa-compact";
