/**
 * Barra empilhada da composição da frota na ficha `#/municipio/:ibge`
 * (e base reutilizável para estado/região): fatias fiéis ao total,
 * frase-resumo em pt-BR, legenda clicável para `#/pesquisa` e destaque
 * visual cruzado entre segmento e legenda.
 */

import {
  calcularComposicaoFrota,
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

export { valoresPorTipoDeLinha };
export type { FatiaComposicao, IdGrupoComposicao };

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

  const itensLegenda = visiveis
    .map((f) => {
      const href = opcoes.hrefGrupo(f.id);
      const tip = rotuloTooltip(f);
      return (
        `<li class="composicao-item mun-comp-item">` +
        `<a class="mun-comp-link" href="${esc(href)}" data-mun-comp="${f.id}" ` +
        `aria-label="${esc(opcoes.ariaExplorar(tip))}">` +
        `<span class="composicao-ponto composicao-ponto--${f.id}" aria-hidden="true"></span>` +
        `<span class="composicao-rotulo">${esc(f.rotulo)}</span>` +
        `<span class="composicao-qtd">${esc(formatarInteiro(f.quantidade))}</span>` +
        `<span class="composicao-pct">${esc(formatarPct(f.percentual))}</span>` +
        `</a></li>`
      );
    })
    .join("");

  return (
    `<div class="${classeRoot}">` +
    `<h4 class="composicao-titulo">Composição da frota</h4>` +
    resumo +
    `<div class="composicao-barra mun-comp-barra" role="group" aria-label="${esc(ariaBarra(visiveis))}">${segmentos}</div>` +
    `<ul class="composicao-legenda mun-comp-legenda">${itensLegenda}</ul>` +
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
  });
}

/** Três grupos da mini barra do painel/cartão do mapa. */
export type IdGrupoComposicaoMapa = "automoveis" | "motos" | "pesados";

/** Fatia compacta (Automóveis / Motos / Pesados/Outros). */
export interface FatiaComposicaoMapa {
  id: IdGrupoComposicaoMapa;
  rotulo: string;
  quantidade: number;
  percentual: number;
}

const GRUPOS_MAPA: readonly {
  id: IdGrupoComposicaoMapa;
  rotulo: string;
  de: readonly IdGrupoComposicao[];
}[] = [
  { id: "automoveis", rotulo: "Automóveis", de: ["automoveis"] },
  { id: "motos", rotulo: "Motos", de: ["motos"] },
  {
    id: "pesados",
    rotulo: "Pesados/Outros",
    de: ["caminhonetes", "caminhoes", "outros"],
  },
];

/**
 * Agrupa a composição em 3 faixas para o painel do mapa.
 * Com `total <= 0`, devolve `[]`. A soma das quantidades fecha em `total`.
 */
export function calcularComposicaoMapaCompacta(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): FatiaComposicaoMapa[] {
  const base = calcularComposicaoMunicipio(valoresPorTipo, total);
  if (!base.length) return [];
  const porId = new Map(base.map((f) => [f.id, f]));
  return GRUPOS_MAPA.map((g) => {
    let quantidade = 0;
    for (const id of g.de) quantidade += porId.get(id)?.quantidade ?? 0;
    return {
      id: g.id,
      rotulo: g.rotulo,
      quantidade,
      percentual: total > 0 ? (quantidade / total) * 100 : 0,
    };
  });
}

function ariaBarraMapa(visiveis: readonly FatiaComposicaoMapa[]): string {
  return `Composição da frota: ${visiveis
    .map((f) => `${f.rotulo} ${formatarPct(f.percentual)}`)
    .join("; ")}`;
}

/**
 * Mini barra empilhada + legenda em 1 linha (Automóveis, Motos, Pesados/Outros)
 * para o painel / bottom-sheet do mapa. `""` se a frota for vazia.
 */
export function renderizarComposicaoMapaCompacta(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): string {
  const todas = calcularComposicaoMapaCompacta(valoresPorTipo, total);
  const visiveis = todas.filter((f) => f.quantidade > 0);
  if (!visiveis.length) return "";

  const segmentos = visiveis
    .map((f) => {
      const tip = `${f.rotulo}: ${formatarInteiro(f.quantidade)} (${formatarPct(f.percentual)})`;
      return (
        `<span class="composicao-seg composicao-seg--${f.id}" ` +
        `style="flex-grow:${f.quantidade}" title="${esc(tip)}"></span>`
      );
    })
    .join("");

  const itensLegenda = visiveis
    .map(
      (f) =>
        `<span class="info-composicao-item">` +
        `<span class="composicao-ponto composicao-ponto--${f.id}" aria-hidden="true"></span>` +
        `<span class="info-composicao-rotulo">${esc(f.rotulo)}</span>` +
        `<span class="info-composicao-pct">${esc(formatarPct(f.percentual))}</span>` +
        `</span>`,
    )
    .join('<span class="info-composicao-sep" aria-hidden="true">·</span>');

  return (
    `<div class="info-composicao composicao-frota composicao-frota--mapa">` +
    `<div class="composicao-barra info-composicao-barra" role="img" ` +
    `aria-label="${esc(ariaBarraMapa(visiveis))}">${segmentos}</div>` +
    `<p class="info-composicao-legenda">${itensLegenda}</p>` +
    `</div>`
  );
}
