/**
 * Bloco de contexto instantâneo na página `#/municipio/:ibge`:
 * benchmark de motorização (município × média UF × média Brasil) e
 * atalhos 1-clique "Comparar com…" (capital + porte semelhante).
 *
 * Contas puras a partir dos dados já carregados — soma real da frota /
 * soma real da população (nunca média das taxas individuais).
 */

import "./motorizacao-moderno.css";
import "./municipio-blocos-moderno.css";
import "./municipio-detalhes-ux-moderno.css";
import { atalhoCompararComCapital } from "./comparar-capital";
import { hashComparar } from "./comparar";
import { calcularCidadesParecidas } from "./cidades-parecidas";
import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import { agregar, mesmaUf, taxaPorMil } from "./estatisticas";
import { formatarPorMil } from "./format";
import { esc } from "./html";
import { hashMunicipio } from "./rotas";
import { porMilHabitantes } from "./selecao";

/** Coluna SENATRAN usada no benchmark de motorização. */
export const COLUNA_BENCHMARK_MOTORIZACAO = "TOTAL";

/**
 * Quantos atalhos "Comparar com…" ficam visíveis antes do `<details>`.
 * Capital (quando houver) + peers de porte; o restante vai sob demanda.
 */
export const LIMITE_ATALHOS_VISIVEIS = 2;

const pctInteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

export interface BarraBenchmark {
  id: "municipio" | "uf" | "brasil";
  rotulo: string;
  /** Veículos por 1.000 hab.; null sem população. */
  taxa: number | null;
  veiculos: number;
  populacao: number;
}

export interface RelativoMedia {
  /** Diferença relativa percentual (ex.: +14.2 → 14,2% acima). */
  pct: number;
  /** Texto curto em pt-BR, ex.: "+14% acima da média de SP". */
  texto: string;
}

export interface BenchmarkMotorizacao {
  coluna: string;
  /** Ex.: "Veículos por 1.000 hab." */
  rotuloMetrica: string;
  municipio: BarraBenchmark;
  uf: BarraBenchmark;
  brasil: BarraBenchmark;
  vsUf: RelativoMedia | null;
  vsBrasil: RelativoMedia | null;
}

export type TipoAtalhoComparar = "capital" | "porte";

export interface AtalhoCompararContexto {
  tipo: TipoAtalhoComparar;
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  /** `#/comparar?cidades=<atual>,<outro>` */
  hashComparar: string;
  /** Ficha `#/municipio/<ibge>-…` */
  hashMunicipio: string;
}

export interface AtalhosCompararContexto {
  capital: AtalhoCompararContexto | null;
  porte: AtalhoCompararContexto[];
}

/**
 * Texto curto da diferença vs uma média de referência.
 * Ex.: "+14% acima da média de SP", "−8% abaixo da média do Brasil".
 */
export function textoRelativoMedia(
  taxa: number,
  media: number,
  rotuloMedia: string,
): RelativoMedia | null {
  if (
    !(media > 0) ||
    !Number.isFinite(taxa) ||
    !Number.isFinite(media) ||
    !Number.isFinite(taxa / media)
  ) {
    return null;
  }
  const pct = (taxa / media - 1) * 100;
  if (!Number.isFinite(pct)) return null;
  if (Math.abs(pct) < 0.5) {
    return { pct, texto: `próximo da média de ${rotuloMedia}` };
  }
  const sinal = pct > 0 ? "+" : "−";
  const lado = pct > 0 ? "acima" : "abaixo";
  return {
    pct,
    texto: `${sinal}${pctInteiro.format(Math.abs(pct))}% ${lado} da média de ${rotuloMedia}`,
  };
}

/**
 * Benchmark de motorização (TOTAL por 1.000 hab.): município, média estadual
 * e média nacional — agregados reais (soma frota / soma população).
 */
export function calcularBenchmarkMotorizacao(
  dados: Dados,
  codigo: string,
  coluna: string = COLUNA_BENCHMARK_MOTORIZACAO,
): BenchmarkMotorizacao | null {
  const m = dados.municipios[codigo];
  if (!m) return null;
  const i = dados.frota.colunas.indexOf(coluna);
  if (i < 0) return null;

  const linha = dados.frota.municipios[codigo] ?? [];
  const veiculosMun = linha[i] ?? 0;
  const taxaMun = porMilHabitantes(veiculosMun, m.populacao);

  const ufAgg = agregar(dados.frota, dados.municipios, mesmaUf(codigo));
  const brAgg = agregar(dados.frota, dados.municipios);
  const ufCol = ufAgg[i];
  const brCol = brAgg[i];
  if (!ufCol || !brCol) return null;

  const taxaUf = taxaPorMil(ufCol);
  const taxaBr = taxaPorMil(brCol);
  const siglaUf = m.uf;

  return {
    coluna,
    rotuloMetrica: "Veículos por 1.000 hab.",
    municipio: {
      id: "municipio",
      rotulo: m.nome,
      taxa: taxaMun,
      veiculos: veiculosMun,
      populacao: m.populacao,
    },
    uf: {
      id: "uf",
      rotulo: `Média ${siglaUf}`,
      taxa: taxaUf,
      veiculos: ufCol.veiculos,
      populacao: ufCol.populacao,
    },
    brasil: {
      id: "brasil",
      rotulo: "Média Brasil",
      taxa: taxaBr,
      veiculos: brCol.veiculos,
      populacao: brCol.populacao,
    },
    vsUf:
      taxaMun === null || taxaUf === null
        ? null
        : textoRelativoMedia(taxaMun, taxaUf, siglaUf),
    vsBrasil:
      taxaMun === null || taxaBr === null
        ? null
        : textoRelativoMedia(taxaMun, taxaBr, "Brasil"),
  };
}

/**
 * Atalhos de comparação: capital do estado (se o atual não for a capital) e
 * 3–4 municípios de população mais próxima (mesma UF preferida, senão Brasil).
 * Exclui o próprio município; hashes no formato `#/comparar?cidades=…`.
 */
export function atalhosCompararContexto(
  dados: Dados,
  codigo: string,
): AtalhosCompararContexto {
  const capitalRaw = atalhoCompararComCapital(codigo, dados.municipios);
  const capital: AtalhoCompararContexto | null = capitalRaw
    ? {
        tipo: "capital",
        codigo: capitalRaw.codigo,
        nome: capitalRaw.nome,
        uf: capitalRaw.uf,
        populacao: dados.municipios[capitalRaw.codigo]?.populacao ?? 0,
        hashComparar: capitalRaw.hash,
        hashMunicipio: hashMunicipio(capitalRaw.codigo, capitalRaw.nome),
      }
    : null;

  const parecidas = calcularCidadesParecidas(dados, codigo);
  const porte: AtalhoCompararContexto[] = (parecidas?.peers ?? [])
    .filter((p) => p.codigo !== codigo)
    .slice(0, 4)
    .map((p) => ({
      tipo: "porte" as const,
      codigo: p.codigo,
      nome: p.nome,
      uf: p.uf,
      populacao: p.populacao,
      hashComparar: hashComparar([codigo, p.codigo]),
      hashMunicipio: p.hash,
    }));

  return { capital, porte };
}

/** Largura da barra (0–100) relativa ao maior valor finito do conjunto. */
export function larguraBarraBenchmark(
  taxa: number | null,
  maxTaxa: number,
): number {
  if (taxa === null || !(maxTaxa > 0) || !Number.isFinite(taxa) || taxa <= 0) {
    return 0;
  }
  return Math.min(100, (taxa / maxTaxa) * 100);
}

function htmlBarra(b: BarraBenchmark, maxTaxa: number): string {
  const valor = b.taxa === null ? "–" : formatarPorMil(b.taxa);
  const w = larguraBarraBenchmark(b.taxa, maxTaxa);
  const cls =
    b.id === "municipio"
      ? "mun-ctx-barra-preenchida mun-ctx-barra-mun"
      : b.id === "uf"
        ? "mun-ctx-barra-preenchida mun-ctx-barra-uf"
        : "mun-ctx-barra-preenchida mun-ctx-barra-br";
  return (
    `<li class="mun-ctx-barra-item mun-ctx-barra-${esc(b.id)}">` +
    `<div class="mun-ctx-barra-cab">` +
    `<span class="mun-ctx-barra-rotulo">${esc(b.rotulo)}</span>` +
    `<span class="mun-ctx-barra-valor" data-valor>${esc(valor)}</span>` +
    `</div>` +
    `<div class="mun-ctx-barra-trilha" aria-hidden="true">` +
    `<span class="${cls}" style="width:${w.toFixed(1)}%"></span>` +
    `</div>` +
    `</li>`
  );
}

function htmlAtalho(a: AtalhoCompararContexto): string {
  const papel = a.tipo === "capital" ? "Capital do estado" : "Porte semelhante";
  return (
    `<li class="mun-ctx-atalho">` +
    `<div class="mun-ctx-atalho-info">` +
    `<span class="mun-ctx-atalho-papel">${esc(papel)}</span>` +
    `<a class="mun-ctx-atalho-nome" href="${esc(a.hashMunicipio)}">${esc(a.nome)} ` +
    `<span class="mun-ctx-atalho-uf">${esc(a.uf)}</span></a>` +
    `</div>` +
    `<div class="mun-ctx-atalho-acoes mun-ctx-atalhos-interativos">` +
    `<a class="mun-ctx-btn" href="${esc(a.hashComparar)}">Comparar</a>` +
    `<a class="mun-ctx-btn mun-ctx-btn-secundario" href="${esc(a.hashMunicipio)}">Ficha</a>` +
    `</div>` +
    `</li>`
  );
}

/** Parte atalhos em visíveis + cauda longa (recolhida sob demanda). */
export function partirAtalhosVisiveis(
  itens: readonly AtalhoCompararContexto[],
  limite = LIMITE_ATALHOS_VISIVEIS,
): { visiveis: AtalhoCompararContexto[]; resto: AtalhoCompararContexto[] } {
  if (itens.length <= limite) {
    return { visiveis: [...itens], resto: [] };
  }
  return {
    visiveis: itens.slice(0, limite),
    resto: itens.slice(limite),
  };
}

function htmlListaAtalhos(itens: readonly AtalhoCompararContexto[]): string {
  return (
    `<ul class="mun-ctx-atalhos-lista">` +
    itens.map(htmlAtalho).join("") +
    `</ul>`
  );
}

/**
 * Concatena a lista principal com `<details class="mun-blocos-mais">` quando
 * há atalhos além do limite. `summary` é texto curto controlado (escapado).
 */
export function htmlComAtalhosMais(
  htmlPrincipal: string,
  htmlResto: string | null,
  summary: string,
): string {
  if (!htmlResto) return htmlPrincipal;
  return (
    htmlPrincipal +
    `<details class="mun-blocos-mais mun-ctx-mais">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="mun-blocos-mais-corpo">${htmlResto}</div>` +
    `</details>`
  );
}

/**
 * HTML do bloco visual (benchmark + atalhos). Vazio se o município não existir
 * ou não houver nada útil a mostrar.
 */
export function htmlBlocoContextoMunicipio(
  dados: Dados,
  codigo: string,
): string {
  if (!dados.municipios[codigo]) return "";

  const bench = calcularBenchmarkMotorizacao(dados, codigo);
  const atalhos = atalhosCompararContexto(dados, codigo);
  const temAtalhos = Boolean(atalhos.capital) || atalhos.porte.length > 0;
  if (!bench && !temAtalhos) return "";

  const partes: string[] = [];
  partes.push(
    `<section class="secao mun-contexto mun-blocos-moderno mun-detalhes-ux" aria-labelledby="mun-ctx-titulo">` +
      `<h3 id="mun-ctx-titulo">Contexto e comparação rápida</h3>`,
  );

  if (bench) {
    const taxas = [
      bench.municipio.taxa,
      bench.uf.taxa,
      bench.brasil.taxa,
    ].filter((t): t is number => t !== null && Number.isFinite(t) && t > 0);
    const maxTaxa = taxas.length ? Math.max(...taxas) : 0;
    const relativos = [bench.vsUf?.texto, bench.vsBrasil?.texto]
      .filter(Boolean)
      .join(" · ");
    partes.push(
      `<div class="mun-ctx-benchmark">` +
        `<h4 class="mun-ctx-subtitulo">${esc(bench.rotuloMetrica)}</h4>` +
        (relativos
          ? `<p class="mun-ctx-relativos">${esc(relativos)}</p>`
          : "") +
        `<ul class="mun-ctx-barras" aria-label="${esc(bench.rotuloMetrica)}">` +
        htmlBarra(bench.municipio, maxTaxa) +
        htmlBarra(bench.uf, maxTaxa) +
        htmlBarra(bench.brasil, maxTaxa) +
        `</ul>` +
        `<details class="mun-blocos-mais mun-ctx-nota-mais">` +
        `<summary>Como as médias são calculadas</summary>` +
        `<div class="mun-blocos-mais-corpo">` +
        `<p class="nota">Médias do estado e do Brasil: soma real da frota ÷ soma real da população, por 1.000 habitantes (não é a média das taxas municipais).</p>` +
        `</div>` +
        `</details>` +
        `</div>`,
    );
  }

  if (temAtalhos) {
    const itens: AtalhoCompararContexto[] = [];
    if (atalhos.capital) itens.push(atalhos.capital);
    // Evita listar a capital duas vezes (quando ela também é peer de porte).
    const codCapital = atalhos.capital?.codigo;
    for (const p of atalhos.porte) {
      if (codCapital && p.codigo === codCapital) continue;
      itens.push(p);
    }
    if (itens.length) {
      const { visiveis, resto } = partirAtalhosVisiveis(itens);
      const listaPrincipal = htmlListaAtalhos(visiveis);
      const listaResto = resto.length ? htmlListaAtalhos(resto) : null;
      const summary =
        resto.length === 1
          ? "Ver mais 1 comparação"
          : `Ver mais ${resto.length} comparações`;
      partes.push(
        `<div class="mun-ctx-atalhos">` +
          `<h4 class="mun-ctx-subtitulo">Comparar com…</h4>` +
          htmlComAtalhosMais(listaPrincipal, listaResto, summary) +
          `</div>`,
      );
    }
  }

  partes.push(`</section>`);
  return partes.join("");
}

/** Confirma que o hash de comparar usa o parâmetro `cidades` (não `a`/`b`). */
export function hashCompararPar(atual: string, outro: string): string {
  return hashComparar([atual, outro]);
}

/** Soma TOTAL da coluna em todos os municípios (para testes de agregação). */
export function somaFrotaColuna(
  dados: Dados,
  coluna: string,
  filtro?: (codigo: string) => boolean,
): { veiculos: number; populacao: number } {
  const i = dados.frota.colunas.indexOf(coluna);
  if (i < 0) return { veiculos: 0, populacao: 0 };
  const agg = agregar(dados.frota, dados.municipios, filtro);
  const col = agg[i];
  return col
    ? { veiculos: col.veiculos, populacao: col.populacao }
    : { veiculos: 0, populacao: 0 };
}

/** Taxa do município pela coluna (atalho de teste). */
export function taxaMunicipioColuna(
  dados: Dados,
  codigo: string,
  coluna: string,
): number | null {
  const m = dados.municipios[codigo];
  if (!m) return null;
  const mapa = valoresPorCodigo(dados.frota, coluna);
  const v = mapa.get(codigo);
  if (v === undefined) return null;
  return porMilHabitantes(v, m.populacao);
}
