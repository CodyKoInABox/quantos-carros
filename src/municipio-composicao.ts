/**
 * Barra empilhada da composição da frota na ficha `#/municipio/:ibge`:
 * fatias fiéis ao total, frase-resumo em pt-BR, legenda clicável para
 * `#/pesquisa` e destaque visual cruzado entre segmento e legenda.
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

/**
 * Frase-resumo objetiva em pt-BR.
 * Ex.: `"Automóveis respondem por 56,4% da frota local, seguidos por motocicletas (23,1%)."`
 * Frota vazia → `""`.
 */
export function fraseResumoComposicaoMunicipio(
  fatias: readonly FatiaComposicao[],
): string {
  const visiveis = fatiasVisiveisComposicao(fatias);
  if (!visiveis.length) return "";

  const top = visiveis[0]!;
  const rotuloTop = ROTULO_FRASE[top.id].primeiro;
  const pctTop = formatarPct(top.percentual);
  let frase = `${rotuloTop} respondem por ${pctTop} da frota local`;

  const segundo = visiveis[1];
  if (segundo) {
    const rotulo2 = ROTULO_FRASE[segundo.id].segundo;
    frase += `, seguidos por ${rotulo2} (${formatarPct(segundo.percentual)})`;
  }

  return frase + ".";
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

/**
 * HTML da barra empilhada + frase-resumo + legenda clicável na ficha do
 * município. Omite faixas com 0 veículos. `""` se a frota for vazia.
 */
export function renderizarComposicaoMunicipio(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
  codigo: string,
): string {
  const todas = calcularComposicaoMunicipio(valoresPorTipo, total);
  const visiveis = todas.filter((f) => f.quantidade > 0);
  if (!visiveis.length) return "";

  const frase = fraseResumoComposicaoMunicipio(todas);
  const resumo = frase ? `<p class="mun-comp-resumo">${esc(frase)}</p>` : "";

  const segmentos = visiveis
    .map((f) => {
      const href = hashPesquisaGrupoMunicipio(codigo, f.id);
      const tip = rotuloTooltip(f);
      return (
        `<a class="composicao-seg composicao-seg--${f.id} mun-comp-seg" ` +
        `href="${esc(href)}" style="flex-grow:${f.quantidade}" ` +
        `data-mun-comp="${f.id}" title="${esc(tip)}" ` +
        `aria-label="${esc(`Explorar ${tip} neste município`)}"></a>`
      );
    })
    .join("");

  const itensLegenda = visiveis
    .map((f) => {
      const href = hashPesquisaGrupoMunicipio(codigo, f.id);
      const tip = rotuloTooltip(f);
      return (
        `<li class="composicao-item mun-comp-item">` +
        `<a class="mun-comp-link" href="${esc(href)}" data-mun-comp="${f.id}" ` +
        `aria-label="${esc(`Explorar ${tip} neste município`)}">` +
        `<span class="composicao-ponto composicao-ponto--${f.id}" aria-hidden="true"></span>` +
        `<span class="composicao-rotulo">${esc(f.rotulo)}</span>` +
        `<span class="composicao-qtd">${esc(formatarInteiro(f.quantidade))}</span>` +
        `<span class="composicao-pct">${esc(formatarPct(f.percentual))}</span>` +
        `</a></li>`
      );
    })
    .join("");

  return (
    `<div class="composicao-frota mun-comp">` +
    `<h4 class="composicao-titulo">Composição da frota</h4>` +
    resumo +
    `<div class="composicao-barra mun-comp-barra" role="group" aria-label="${esc(ariaBarra(visiveis))}">${segmentos}</div>` +
    `<ul class="composicao-legenda mun-comp-legenda">${itensLegenda}</ul>` +
    `</div>`
  );
}
