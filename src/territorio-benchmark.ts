/**
 * Benchmark compacto de motorização (veículos / 1.000 hab.) para
 * `#/estado/:uf` e `#/regiao/:slug` frente à média do Brasil, com posição
 * entre os 27 estados ou as 5 Grandes Regiões.
 *
 * Reutiliza o texto relativo e a largura de barra de `municipio-contexto`
 * (médias = soma real da frota ÷ soma real da população).
 */

import "./territorio-ux-moderno.css";
import type { Dados } from "./dados";
import { formatarPorMil } from "./format";
import { esc } from "./html";
import {
  larguraBarraBenchmark,
  textoRelativoMedia,
  type RelativoMedia,
} from "./municipio-contexto";
import {
  hrefRankingPosicaoEstado,
  porMil,
  posicaoEntre,
  REGIOES,
  resumoPorUf,
  agregarLugar,
} from "./regiao-estado";
import { HASH_BRASIL } from "./rotas";

export type EscopoBenchmarkTerritorio = "estado" | "regiao";

export interface BarraBenchmarkTerritorio {
  id: "lugar" | "brasil";
  rotulo: string;
  /** Veículos por 1.000 hab.; null sem população. */
  taxa: number | null;
  veiculos: number;
  populacao: number;
}

export interface BenchmarkMotorizacaoTerritorio {
  escopo: EscopoBenchmarkTerritorio;
  chave: string;
  nome: string;
  rotuloMetrica: string;
  lugar: BarraBenchmarkTerritorio;
  brasil: BarraBenchmarkTerritorio;
  /** `+X% acima` / `−X% abaixo` / `próximo` da média nacional; null se inválido. */
  vsBrasil: RelativoMedia | null;
  /** Posição por motorização entre 27 UFs ou 5 regiões; null sem taxa. */
  posicao: { posicao: number; de: number } | null;
  /** Hash do ranking / panorama para a posição clicável. */
  hrefPosicao: string | null;
}

/**
 * Taxa segura (frota ÷ pop × 1000). Null se população ausente/zero
 * ou valores não finitos.
 */
export function taxaMotorizacaoSegura(
  veiculos: number,
  populacao: number,
): number | null {
  if (!(populacao > 0) || !Number.isFinite(populacao)) return null;
  if (!Number.isFinite(veiculos)) return null;
  const taxa = porMil(veiculos, populacao);
  if (taxa === null || !Number.isFinite(taxa)) return null;
  return taxa;
}

function agregadoBrasil(dados: Dados) {
  return agregarLugar(dados, null);
}

/**
 * Benchmark de motorização TOTAL por 1.000 hab. do estado vs média Brasil
 * e posição entre as 27 UFs.
 */
export function calcularBenchmarkMotorizacaoEstado(
  dados: Dados,
  uf: string,
): BenchmarkMotorizacaoTerritorio | null {
  const u = uf.toUpperCase();
  const nome = dados.meta.ufs[u];
  if (!nome) return null;

  const agregado = agregarLugar(dados, [u]);
  const br = agregadoBrasil(dados);
  const taxaLugar = taxaMotorizacaoSegura(agregado.total, agregado.populacao);
  const taxaBr = taxaMotorizacaoSegura(br.total, br.populacao);

  const porUf = resumoPorUf(dados);
  const taxas = new Map([...porUf].map(([k, r]) => [k, r.porMil]));
  const posicao = posicaoEntre(taxas, u);

  return {
    escopo: "estado",
    chave: u,
    nome,
    rotuloMetrica: "Veículos por 1.000 hab.",
    lugar: {
      id: "lugar",
      rotulo: `${nome} (${u})`,
      taxa: taxaLugar,
      veiculos: agregado.total,
      populacao: agregado.populacao,
    },
    brasil: {
      id: "brasil",
      rotulo: "Média Brasil",
      taxa: taxaBr,
      veiculos: br.total,
      populacao: br.populacao,
    },
    vsBrasil:
      taxaLugar === null || taxaBr === null
        ? null
        : textoRelativoMedia(taxaLugar, taxaBr, "Brasil"),
    posicao,
    hrefPosicao: posicao ? hrefRankingPosicaoEstado("por-mil") : null,
  };
}

/**
 * Benchmark de motorização da Grande Região vs média Brasil e posição
 * entre as 5 regiões.
 */
export function calcularBenchmarkMotorizacaoRegiao(
  dados: Dados,
  slug: string,
): BenchmarkMotorizacaoTerritorio | null {
  const regiao = REGIOES.find((r) => r.slug === slug);
  if (!regiao) return null;

  const agregado = agregarLugar(dados, regiao.ufs);
  const br = agregadoBrasil(dados);
  const taxaLugar = taxaMotorizacaoSegura(agregado.total, agregado.populacao);
  const taxaBr = taxaMotorizacaoSegura(br.total, br.populacao);

  const taxas = new Map(
    REGIOES.map((r) => {
      const ag = agregarLugar(dados, r.ufs);
      return [r.slug, taxaMotorizacaoSegura(ag.total, ag.populacao)] as const;
    }),
  );
  const posicao = posicaoEntre(taxas, slug);

  return {
    escopo: "regiao",
    chave: slug,
    nome: regiao.nome,
    rotuloMetrica: "Veículos por 1.000 hab.",
    lugar: {
      id: "lugar",
      rotulo: `Região ${regiao.nome}`,
      taxa: taxaLugar,
      veiculos: agregado.total,
      populacao: agregado.populacao,
    },
    brasil: {
      id: "brasil",
      rotulo: "Média Brasil",
      taxa: taxaBr,
      veiculos: br.total,
      populacao: br.populacao,
    },
    vsBrasil:
      taxaLugar === null || taxaBr === null
        ? null
        : textoRelativoMedia(taxaLugar, taxaBr, "Brasil"),
    posicao,
    hrefPosicao: posicao ? HASH_BRASIL : null,
  };
}

export function calcularBenchmarkMotorizacaoTerritorio(
  dados: Dados,
  escopo: EscopoBenchmarkTerritorio,
  chave: string,
): BenchmarkMotorizacaoTerritorio | null {
  return escopo === "estado"
    ? calcularBenchmarkMotorizacaoEstado(dados, chave)
    : calcularBenchmarkMotorizacaoRegiao(dados, chave);
}

function htmlBarra(b: BarraBenchmarkTerritorio, maxTaxa: number): string {
  const valor = b.taxa === null ? "–" : formatarPorMil(b.taxa);
  const w = larguraBarraBenchmark(b.taxa, maxTaxa);
  const cls =
    b.id === "lugar"
      ? "lug-bench-barra-preenchida lug-bench-barra-lugar"
      : "lug-bench-barra-preenchida lug-bench-barra-br";
  return (
    `<li class="lug-bench-barra-item lug-bench-barra-${esc(b.id)}">` +
    `<div class="lug-bench-barra-cab">` +
    `<span class="lug-bench-barra-rotulo">${esc(b.rotulo)}</span>` +
    `<span class="lug-bench-barra-valor">${esc(valor)}</span>` +
    `</div>` +
    `<div class="lug-bench-barra-trilha" aria-hidden="true">` +
    `<span class="${cls}" style="width:${w.toFixed(1)}%"></span>` +
    `</div>` +
    `</li>`
  );
}

function textoPosicao(bench: BenchmarkMotorizacaoTerritorio): string {
  if (!bench.posicao) return "";
  const { posicao, de } = bench.posicao;
  if (bench.escopo === "estado") {
    return `${posicao}º de ${de} estados`;
  }
  return `${posicao}ª de ${de} Grandes Regiões`;
}

/**
 * Card compacto do benchmark. `""` se não houver dados úteis.
 * Texto relativo usa “média nacional” na frase principal.
 */
export function htmlBenchmarkTerritorio(
  bench: BenchmarkMotorizacaoTerritorio | null,
): string {
  if (!bench) return "";

  const taxas = [bench.lugar.taxa, bench.brasil.taxa].filter(
    (t): t is number => t !== null && Number.isFinite(t) && t > 0,
  );
  const maxTaxa = taxas.length ? Math.max(...taxas) : 0;

  let relativo = "";
  if (bench.vsBrasil) {
    const pct = bench.vsBrasil.pct;
    if (Math.abs(pct) < 0.5) {
      relativo = "próximo da média nacional";
    } else {
      const sinal = pct > 0 ? "+" : "−";
      const lado = pct > 0 ? "acima" : "abaixo";
      const n = new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: 0,
      }).format(Math.abs(pct));
      relativo = `${sinal}${n}% ${lado} da média nacional`;
    }
  }

  const posTxt = textoPosicao(bench);
  const posHtml =
    posTxt && bench.hrefPosicao
      ? `<a class="lug-bench-posicao" href="${esc(bench.hrefPosicao)}" title="${esc(
          bench.escopo === "estado"
            ? "Abrir ranking de estados (por 1.000 hab.)"
            : "Abrir visão do Brasil (regiões)",
        )}">${esc(posTxt)}</a>`
      : posTxt
        ? `<span class="lug-bench-posicao">${esc(posTxt)}</span>`
        : "";

  const metaLinha = [relativo ? esc(relativo) : "", posHtml]
    .filter(Boolean)
    .join(" · ");

  return (
    `<section class="lug-bench lug-ux-moderno" aria-labelledby="lug-bench-titulo">` +
    `<h3 id="lug-bench-titulo" class="lug-bench-titulo">Motorização frente ao Brasil</h3>` +
    (metaLinha ? `<p class="lug-bench-relativos">${metaLinha}</p>` : "") +
    `<ul class="lug-bench-barras" aria-label="${esc(bench.rotuloMetrica)}">` +
    htmlBarra(bench.lugar, maxTaxa) +
    htmlBarra(bench.brasil, maxTaxa) +
    `</ul>` +
    `<p class="nota lug-bench-nota">Média nacional: soma real da frota ÷ soma real da população, por 1.000 habitantes.</p>` +
    `</section>`
  );
}
