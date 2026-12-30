/**
 * "Retrato em números": insights automáticos do panorama nacional (#/brasil),
 * calculados só a partir da frota / municípios / estados já carregados.
 */

import "./brasil-retrato-moderno.css";
import "./brasil-estados-ux-moderno.css";

import type { Dados } from "./dados";
import { formatarPorMil } from "./format";
import { esc } from "./html";
import { pct } from "./municipio-mm";
import { agregarLugar, coluna } from "./regiao-estado";
import { linhasEstados } from "./brasil";
import { hashEstado } from "./rotas";

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

/** Colunas SENATRAN somadas em "motos/motonetas". */
export const COLUNAS_MOTOS_RETRATO = ["MOTOCICLETA", "MOTONETA"] as const;

export interface EstadoRetrato {
  uf: string;
  nome: string;
  total: number;
  /** Participação na frota nacional, em % (0–100). */
  pct: number;
  populacao: number;
  /** Veículos por 1.000 hab.; null sem população. */
  porMil: number | null;
}

export interface RetratoBrasil {
  /** População ÷ frota total; null se frota ou população ≤ 0. */
  habitantesPorVeiculo: number | null;
  /** % de AUTOMOVEL na frota; null se frota ≤ 0. */
  pctAutomoveis: number | null;
  /** % de motos/motonetas na frota; null se frota ≤ 0. */
  pctMotos: number | null;
  /** Estado com maior frota absoluta; null se ninguém tem frota > 0. */
  maiorFrota: EstadoRetrato | null;
  /** Estado com maior motorização (por 1.000 hab.); null se nenhum tem taxa. */
  maiorMotorizacao: EstadoRetrato | null;
}

function partePct(a: number, b: number): number | null {
  if (!(b > 0) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return (a / b) * 100;
}

function somaColunas(
  frota: Pick<Dados["frota"], "colunas">,
  agregado: ReturnType<typeof agregarLugar>,
  nomes: readonly string[],
): number {
  let s = 0;
  for (const nome of nomes) s += coluna(frota, agregado, nome);
  return s;
}

/**
 * Calcula o retrato nacional. Seguro com frota/população zero e dados
 * parciais (estados sem população ficam de fora da motorização).
 */
export function calcularRetratoBrasil(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
): RetratoBrasil {
  const br = agregarLugar(dados, null);
  const total = br.total;
  const populacao = br.populacao;

  const habitantesPorVeiculo =
    total > 0 &&
    populacao > 0 &&
    Number.isFinite(total) &&
    Number.isFinite(populacao)
      ? populacao / total
      : null;

  const autos = coluna(dados.frota, br, "AUTOMOVEL");
  const motos = somaColunas(dados.frota, br, COLUNAS_MOTOS_RETRATO);
  const pctAutomoveis = partePct(autos, total);
  const pctMotos = partePct(motos, total);

  const estados = linhasEstados(dados, null);

  const porFrota = [...estados]
    .filter((e) => e.total > 0)
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));
  const liderFrota = porFrota[0];
  const maiorFrota: EstadoRetrato | null = liderFrota
    ? {
        uf: liderFrota.uf,
        nome: liderFrota.nome,
        total: liderFrota.total,
        pct: liderFrota.pct ?? partePct(liderFrota.total, total) ?? 0,
        populacao: liderFrota.populacao,
        porMil: liderFrota.porMil,
      }
    : null;

  const porTaxa = [...estados]
    .filter(
      (e) =>
        e.porMil !== null &&
        Number.isFinite(e.porMil) &&
        e.populacao > 0 &&
        e.total > 0,
    )
    .sort(
      (a, b) =>
        (b.porMil ?? 0) - (a.porMil ?? 0) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const liderTaxa = porTaxa[0];
  const maiorMotorizacao: EstadoRetrato | null =
    liderTaxa && liderTaxa.porMil !== null
      ? {
          uf: liderTaxa.uf,
          nome: liderTaxa.nome,
          total: liderTaxa.total,
          pct: liderTaxa.pct ?? partePct(liderTaxa.total, total) ?? 0,
          populacao: liderTaxa.populacao,
          porMil: liderTaxa.porMil,
        }
      : null;

  return {
    habitantesPorVeiculo,
    pctAutomoveis,
    pctMotos,
    maiorFrota,
    maiorMotorizacao,
  };
}

/** Texto "1 veículo para cada X habitantes"; null se indisponível. */
export function textoHabitantesPorVeiculo(
  habitantesPorVeiculo: number | null,
): string | null {
  if (
    habitantesPorVeiculo === null ||
    !Number.isFinite(habitantesPorVeiculo) ||
    habitantesPorVeiculo <= 0
  )
    return null;
  return `1 veículo para cada ${umaCasa.format(habitantesPorVeiculo)} habitantes`;
}

/** Texto do equilíbrio automóveis × motos/motonetas. */
export function textoEquilibrioFrota(
  pctAutomoveis: number | null,
  pctMotos: number | null,
): string | null {
  if (pctAutomoveis === null || pctMotos === null) return null;
  return `Automóveis somam ${pct(pctAutomoveis, 100)} da frota e motos/motonetas ${pct(pctMotos, 100)}`;
}

function linkEstadoRetrato(uf: string, nome: string): string {
  return (
    `<a class="br-retrato-link" href="${esc(hashEstado(uf))}">` +
    `${esc(nome)}` +
    `</a>`
  );
}

/**
 * Detalhe secundário sob `<details>` — KPI (rótulo/número) fica visível;
 * o texto explicativo só abre sob demanda (divulgação progressiva).
 */
export function htmlDetalheRetrato(
  corpoHtml: string,
  rotuloSummary = "Ver detalhe",
): string {
  if (!corpoHtml || corpoHtml === "–") return "–";
  return (
    `<details class="br-retrato-mais">` +
    `<summary>${esc(rotuloSummary)}</summary>` +
    `<div class="br-retrato-mais-corpo">${corpoHtml}</div>` +
    `</details>`
  );
}

function cartaoRetrato(
  rotulo: string,
  corpoHtml: string,
  opcoes: {
    destaque?: boolean;
    numeroHtml?: string;
    /** Se true, o corpo vai para `<details>` (exceto equilíbrio carros×motos). */
    detalheSobDemanda?: boolean;
    rotuloDetalhe?: string;
  } = {},
): string {
  const cls = opcoes.destaque
    ? "br-retrato-card br-retrato-card--link"
    : "br-retrato-card";
  const numero = opcoes.numeroHtml
    ? `<p class="br-retrato-numero">${opcoes.numeroHtml}</p>`
    : "";
  const texto =
    opcoes.detalheSobDemanda && corpoHtml !== "–"
      ? htmlDetalheRetrato(corpoHtml, opcoes.rotuloDetalhe ?? "Ver detalhe")
      : corpoHtml;
  return (
    `<li class="${cls}">` +
    `<p class="br-retrato-rotulo">${esc(rotulo)}</p>` +
    numero +
    `<div class="br-retrato-texto">${texto}</div>` +
    `</li>`
  );
}

/** Faixas separadas: automóveis e motos/motonetas (nunca misturados). */
function htmlEquilibrioRetrato(
  pctAutomoveis: number | null,
  pctMotos: number | null,
): string {
  if (pctAutomoveis === null || pctMotos === null) return "–";
  return (
    `<div class="br-retrato-equilibrio" role="group" ` +
    `aria-label="Participação de automóveis e de motos na frota">` +
    `<div class="br-retrato-parte br-retrato-parte--carros">` +
    `<span class="br-retrato-numero">${esc(pct(pctAutomoveis, 100))}</span>` +
    `<span class="br-retrato-parte-rotulo">Automóveis</span>` +
    `</div>` +
    `<div class="br-retrato-parte br-retrato-parte--motos">` +
    `<span class="br-retrato-numero">${esc(pct(pctMotos, 100))}</span>` +
    `<span class="br-retrato-parte-rotulo">Motos/motonetas</span>` +
    `</div>` +
    `</div>`
  );
}

function htmlDestaqueEstado(linkHtml: string, metaHtml: string): string {
  return (
    `<div class="br-retrato-destaque">` +
    linkHtml +
    `<p class="br-retrato-destaque-meta">${metaHtml}</p>` +
    `</div>`
  );
}

/**
 * Grade de 4 cards com hierarquia KPI (rótulo → número → detalhe).
 * Sempre renderiza os quatro slots; valores ausentes viram "–".
 * Usa só colunas SENATRAN (AUTOMOVEL / MOTOCICLETA / MOTONETA) — sem
 * modelos nem "Sem modelo informado".
 */
export function htmlRetratoBrasil(retrato: RetratoBrasil): string {
  const hab = textoHabitantesPorVeiculo(retrato.habitantesPorVeiculo);
  const habNumero =
    retrato.habitantesPorVeiculo !== null &&
    Number.isFinite(retrato.habitantesPorVeiculo) &&
    retrato.habitantesPorVeiculo > 0
      ? esc(umaCasa.format(retrato.habitantesPorVeiculo))
      : undefined;

  let frotaHtml = "–";
  let frotaNumero: string | undefined;
  if (retrato.maiorFrota) {
    const e = retrato.maiorFrota;
    frotaNumero = esc(pct(e.pct, 100));
    frotaHtml = htmlDestaqueEstado(
      linkEstadoRetrato(e.uf, e.nome),
      `concentra a frota nacional`,
    );
  }

  let motoHtml = "–";
  let motoNumero: string | undefined;
  const taxaLider = retrato.maiorMotorizacao?.porMil ?? null;
  if (retrato.maiorMotorizacao && taxaLider !== null) {
    const e = retrato.maiorMotorizacao;
    motoNumero = esc(formatarPorMil(taxaLider));
    motoHtml = htmlDestaqueEstado(
      linkEstadoRetrato(e.uf, e.nome),
      `veículos por 1.000 hab.`,
    );
  }

  return (
    `<section class="br-retrato br-retrato-moderno br-estados-ux" aria-labelledby="br-retrato-titulo">` +
    `<h3 id="br-retrato-titulo" class="br-retrato-titulo">Retrato em números</h3>` +
    `<ul class="br-retrato-grade" aria-label="Insights do panorama nacional">` +
    cartaoRetrato("Habitantes por veículo", hab ? esc(hab) : "–", {
      numeroHtml: habNumero,
      detalheSobDemanda: !!hab,
      rotuloDetalhe: "Ver leitura",
    }) +
    cartaoRetrato(
      "Carros e motos",
      htmlEquilibrioRetrato(retrato.pctAutomoveis, retrato.pctMotos),
    ) +
    cartaoRetrato("Maior frota", frotaHtml, {
      destaque: !!retrato.maiorFrota,
      numeroHtml: frotaNumero,
      detalheSobDemanda: !!retrato.maiorFrota,
      rotuloDetalhe: "Ver estado",
    }) +
    cartaoRetrato("Maior motorização", motoHtml, {
      destaque: !!retrato.maiorMotorizacao,
      numeroHtml: motoNumero,
      detalheSobDemanda: !!retrato.maiorMotorizacao,
      rotuloDetalhe: "Ver estado",
    }) +
    `</ul>` +
    `</section>`
  );
}
