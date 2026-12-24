/**
 * UX do catálogo `#/ranking` (Marcas e Modelos): KPIs do índice, hero e
 * atalhos para Exclusivos / Duelo / Pesquisa. Contas e HTML puros.
 * Estilos do explorador em `ranking-mm-moderno.css` +
 * `mm-ranking-ux-moderno.css` + `marcas-leitura-moderno.css`.
 */

import "./ranking-mm-moderno.css";
import "./mm-ranking-ux-moderno.css";
import "./marcas-leitura-moderno.css";

import {
  botaoLimparFiltroRanking,
  htmlCelulaValorComBarra,
  htmlPosicaoOficialRanking,
  larguraBarraRanking,
} from "./comparar-ranking-ux";
import {
  eModeloSemInformacao,
  somarModelosDefinidos,
  SUFIXO_COM_MODELO_ATIVO,
} from "./dados-mm";
import { linkMapaFoco } from "./foco-mapa";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import type { IndiceMM } from "./mm";
import { ESTADO_PESQUISA_PADRAO, hashPesquisa } from "./pesquisa";
import { HASH_EXCLUSIVOS, HASH_PESQUISA } from "./rotas";

export {
  botaoLimparFiltroRanking,
  htmlCelulaValorComBarra,
  htmlPosicaoOficialRanking,
  larguraBarraRanking,
};

/** Totais do catálogo a partir de `mm/indice.json`. */
export interface KpisCatalogoMM {
  marcas: number;
  modelos: number;
  frota: number;
  /** Veículos ignorados por `"Sem modelo informado"` (0 se filtro off). */
  frotaIgnorada: number;
  comModelo: boolean;
}

/**
 * Conta marcas/modelos de grupo `veiculo` e a frota classificada.
 * Com `comModelo`, exclui `"Sem modelo informado"` da contagem de modelos
 * e da frota (espelha `?com_modelo=1`).
 */
export function kpisCatalogoMM(
  indice: Pick<IndiceMM, "marcas" | "modelos" | "fonte">,
  opcoes: { comModelo?: boolean } = {},
): KpisCatalogoMM {
  const comModelo = !!opcoes.comModelo;
  const marcas = indice.marcas.filter((m) => m.grupo === "veiculo").length;
  const modelosVeiculo = indice.modelos.filter((m) => m.grupo === "veiculo");
  if (!comModelo) {
    return {
      marcas,
      modelos: modelosVeiculo.length,
      frota: indice.fonte.total_municipios,
      frotaIgnorada: 0,
      comModelo: false,
    };
  }
  const soma = somarModelosDefinidos(modelosVeiculo);
  const modelos = modelosVeiculo.filter((m) => !eModeloSemInformacao(m)).length;
  return {
    marcas,
    modelos,
    frota: soma.total,
    frotaIgnorada: soma.ignorados,
    comModelo: true,
  };
}

/**
 * Grade legada de 3 KPIs do índice (marcas / modelos / frota).
 * Mantida para testes e consumidores externos; a página `#/ranking`
 * usa a fileira única de 4 KPIs em `secaoResumo` + subtítulo discreto.
 */
export function htmlKpisCatalogoMM(k: KpisCatalogoMM): string {
  const frotaSub = k.comModelo
    ? k.frotaIgnorada > 0
      ? `${SUFIXO_COM_MODELO_ATIVO} (−${formatarInteiro(k.frotaIgnorada)})`
      : SUFIXO_COM_MODELO_ATIVO
    : "com município informado";
  return (
    `<dl class="resumo mun-kpis cat-mm-kpis mm-ranking-ux" aria-label="Resumo do catálogo">` +
    `<div><dt>Marcas</dt><dd>${formatarInteiro(k.marcas)}</dd></div>` +
    `<div><dt>Modelos</dt><dd>${formatarInteiro(k.modelos)}</dd></div>` +
    `<div><dt>Frota classificada</dt><dd>${formatarInteiro(k.frota)}` +
    `<span class="sub mun-kpi-de">${esc(frotaSub)}</span></dd></div>` +
    `</dl>`
  );
}

/** Subtítulo discreto: `2.235 marcas · 9.433 modelos`. */
export function textoSubtituloCatalogoMM(
  k: Pick<KpisCatalogoMM, "marcas" | "modelos">,
): string {
  return `${formatarInteiro(k.marcas)} marcas · ${formatarInteiro(k.modelos)} modelos`;
}

/** Hash canônico do duelo de modelos (nome de produto “Duelo”). */
export const HASH_DUELO_MODELOS = "#/comparar/modelos";

/** `#/pesquisa` espelhando o recorte geográfico do catálogo. */
export function hrefPesquisaCatalogoMM(uf: string | null): string {
  if (uf) {
    return hashPesquisa({
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: uf.toUpperCase() },
    });
  }
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO });
}

/** Mapa com foco no Brasil ou na UF do catálogo. */
export function hrefMapaCatalogoMM(uf: string | null): string {
  return uf ? linkMapaFoco({ tipo: "uf", uf: uf.toUpperCase() }) : linkMapa();
}

/**
 * Item do menu "Mais ações": "Abrir na Pesquisa" com o hash dos filtros
 * ativos (UF / Brasil). Preferido ao botão primário de largura total no
 * mobile — divulgação progressiva (1 toque no overflow).
 */
export function htmlItemAbrirPesquisaCatalogoMM(
  hrefPesquisa: string = HASH_PESQUISA,
): string {
  return (
    `<a class="rm-mais-acoes-item" href="${esc(hrefPesquisa)}">` +
    `Abrir na Pesquisa</a>`
  );
}

/**
 * Legado: botão destacado "Abrir na Pesquisa" (classe `rm-acao-primaria`).
 * A página `#/ranking` usa {@link htmlItemAbrirPesquisaCatalogoMM} no menu
 * "Mais ações"; mantido para testes/helpers externos.
 */
export function htmlAcaoPrimariaCatalogoMM(
  hrefPesquisa: string = HASH_PESQUISA,
): string {
  return (
    `<a class="mun-acao mun-acao-destaque rm-acao-primaria" href="${esc(hrefPesquisa)}">` +
    `Abrir na Pesquisa</a>`
  );
}

/**
 * Ações rápidas do catálogo — só o botão primário (sem empilhar Exclusivos /
 * Duelo / "Abrir recorte" ao lado).
 */
export function htmlAcoesRapidasCatalogoMM(
  hrefPesquisa: string = HASH_PESQUISA,
): string {
  return (
    `<div class="mun-acoes-rapidas cat-mm-acoes mm-ranking-ux" role="group" aria-label="Ações rápidas do catálogo">` +
    htmlAcaoPrimariaCatalogoMM(hrefPesquisa) +
    `</div>`
  );
}

/**
 * Itens do catálogo para o menu "Mais ações"
 * (Abrir na Pesquisa → Exclusivos → Duelo → Ver no mapa).
 * `hrefPesquisa: null` omite o atalho; omitido usa `#/pesquisa` (Brasil).
 */
export function htmlItensSecundariosCatalogoMM(
  uf: string | null,
  opcoes: {
    hrefDuelo?: string;
    hrefPesquisa?: string | null;
  } = {},
): string {
  const hrefDuelo = opcoes.hrefDuelo ?? HASH_DUELO_MODELOS;
  const hrefPesquisa =
    opcoes.hrefPesquisa === undefined ? HASH_PESQUISA : opcoes.hrefPesquisa;
  const pesquisa =
    hrefPesquisa != null && hrefPesquisa !== ""
      ? htmlItemAbrirPesquisaCatalogoMM(hrefPesquisa)
      : "";
  return (
    pesquisa +
    `<a class="rm-mais-acoes-item" href="${esc(HASH_EXCLUSIVOS)}">Exclusivos</a>` +
    `<a class="rm-mais-acoes-item" href="${esc(hrefDuelo)}">Duelo de Modelos</a>` +
    `<a class="rm-mais-acoes-item" href="${esc(hrefMapaCatalogoMM(uf))}">Ver no mapa</a>`
  );
}

/** Chips rápidos de ordenação/filtro do explorador (hrefs já resolvidos). */
export function htmlChipsFiltroCatalogoMM(
  chips: readonly { href: string; rotulo: string; ativo?: boolean }[],
): string {
  if (!chips.length) return "";
  const itens = chips
    .map((c) => {
      const ligado = !!c.ativo;
      return (
        `<a class="preset-chip${ligado ? " ativo" : ""}" href="${esc(c.href)}"` +
        (ligado ? ' aria-current="true"' : ' aria-current="false"') +
        `>${esc(c.rotulo)}</a>`
      );
    })
    .join("");
  return (
    `<div class="rm-presets cat-mm-filtro-chips mm-ranking-ux" role="group" aria-label="Filtros rápidos">` +
    itens +
    `</div>`
  );
}

/**
 * Máximo de veículos na lista filtrada (líder = 100% da mini-barra).
 * Lista vazia ou só zeros → 0.
 */
export function maxQtdRankingMM(
  linhas: readonly { readonly qtd: number }[],
): number {
  let max = 0;
  for (const l of linhas) {
    if (Number.isFinite(l.qtd) && l.qtd > max) max = l.qtd;
  }
  return max;
}

/**
 * Célula de quantidade com mini-barra proporcional ao líder do recorte.
 * `destaque` marca a coluna ativa quando a ordem é por quantidade.
 */
export function htmlCelulaQtdRankingMM(
  qtd: number,
  maxLider: number,
  destaque = false,
): string {
  return htmlCelulaValorComBarra(
    formatarInteiro(qtd),
    larguraBarraRanking(qtd, maxLider),
    {
      dataRotulo: "Quantidade",
      ...(destaque ? { classExtra: "rmm-destaque" } : {}),
    },
  );
}

/**
 * Cabeçalho da linha: badge `#N` (pódio em 1–3) + nome HTML da marca/modelo.
 * A posição é a oficial do ranking completo — nunca renumerada ao filtrar.
 * Estrutura `rmm-linha-cab` / `rmm-linha-nome` para hierarquia tipográfica.
 */
export function htmlCabecalhoLinhaRankingMM(
  posicao: number,
  nomeHtml: string,
): string {
  return (
    `<span class="rmm-linha-cab">` +
    htmlPosicaoOficialRanking(posicao) +
    ` <span class="rmm-linha-nome">${nomeHtml}</span>` +
    `</span>`
  );
}

/** Rótulo do summary das ações secundárias (CSV, aleatório, duelo). */
export const ROTULO_MAIS_ACOES_RANKING_MM = "Mais ações";

/**
 * Barra de ações com divulgação progressiva: Comparar top fica à vista;
 * Exportar CSV / aleatório / Sortear duelo entram em `<details>`.
 * Strings vazias são ignoradas.
 */
export function htmlAcoesLeituraRankingMM(opcoes: {
  compararHtml?: string;
  secundariasHtml?: string;
}): string {
  const primaria = (opcoes.compararHtml ?? "").trim();
  const secundarias = (opcoes.secundariasHtml ?? "").trim();
  if (!primaria && !secundarias) return "";
  const mais = secundarias
    ? `<details class="rmm-acoes-mais mlr-acoes-mais">` +
      `<summary>${esc(ROTULO_MAIS_ACOES_RANKING_MM)}</summary>` +
      `<div class="rmm-acoes-mais-corpo mlr-acoes-mais-corpo">${secundarias}</div>` +
      `</details>`
    : "";
  return (
    `<div class="rm-acoes rmm-acoes mlr-acoes" role="group" aria-label="Ações do ranking">` +
    primaria +
    mais +
    `</div>`
  );
}
