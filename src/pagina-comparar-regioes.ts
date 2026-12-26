/** Aba Regiões do comparador (#/comparar/regioes). */

import type { Dados } from "./dados";
import {
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import { ligarErroRede, markupSecaoErroRede } from "./erro-rede";
import { esc } from "./html";
import { hashMarca, hashModelo, hashRegiao } from "./rotas";
import { renderizarSecoesExclusivosComparacao } from "./exclusivos";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoComparacaoTerritorial } from "./copiar-resumo-paginas";
import { baixarCsv } from "./csv";
import {
  botaoExportarCsvComparacao,
  htmlEmResumoComparacao,
  itensComparacaoRegioes,
} from "./comparar-resumo-csv";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { botaoCartaoImagem, ligarCartaoImagem } from "./cartao-imagem-botao";
import { botaoImprimir, comCabecalhoImpressao } from "./imprimir";
import { tituloPagina } from "./titulos";
import { cabecalhoEvolucao } from "./salvar-grafico";
import { topItens } from "./comparar";
import {
  MAX_REGIOES,
  adicionarItem,
  crescimentoSerie,
  distribuicaoTiposRegioes,
  hashCompararRegioes,
  hashCompararRegioesAtualizarItens,
  celulaLider,
  indiceBase100,
  inverterOrdem,
  lideres,
  marcarCompararTerritorioModerno,
  moverItem,
  removerItem,
  resumoRegiao,
} from "./comparar-regioes";
import type { ResumoRegiaoCmp } from "./comparar-regioes";
import {
  botaoInverterOrdem,
  botaoSortearComparacao,
  botaoTodasRegioesComparar,
  hashCompararTodasRegioes,
  sortearComparacaoRegioes,
} from "./comparar-territorio-aleatorio";
import {
  htmlAtalhoEscalonamento,
  linkCompararEstadosLideresDasRegioes,
} from "./comparar-escalonamento";
import {
  renderizarComposicaoComparativa,
  tipoDominanteFrota,
  valoresPorTipoDeLinha,
} from "./composicao-frota";
import { REGIOES, agregarLugar, coluna, regiaoPorSlug } from "./regiao-estado";
import { hrefRankingTipoVeiculo } from "./ranking-municipios";
import {
  calcularPlacarTerritorial,
  chipsRegioesPopulares,
  hashPesquisaDaComparacaoRegioes,
  htmlCabecalhoDiff,
  htmlCelulaDiffComparacao,
  htmlChipsComparar,
  htmlPlacarComparacao,
} from "./comparar-ranking-ux";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  indicesDaVisao,
  mesCurto,
} from "./historico";
import type { ValorSerie } from "./historico";
import {
  fatiarPorJanela,
  htmlResumoVariacaoPeriodo,
  htmlTooltipEvolucao,
  ligarInteracaoGrafico,
  prepararDica,
} from "./grafico-interativo";
import { marcasEixo } from "./municipio-historico";
import { pct } from "./municipio-mm";
import { carregarIndice, carregarUfMM, somarPorMarca } from "./mm";
import type { FrotaLugarMM, IndiceMM } from "./mm";
import { htmlOrientacaoComparar } from "./comparar-navegacao";
import {
  carregarMetaDim,
  carregarNacionalDim,
  decodificarDimensoes,
} from "./dim";
import {
  ATTR_CSV_PERFIL_COMPARACAO,
  TITULO_PERFIL,
  csvPerfilComparacao,
  htmlPerfilComparacaoLugares,
  nomeCsvPerfilComparacao,
} from "./comparar-perfil";
import { htmlAcoesSecundariasTopoComparar } from "./comparar-ui";

/** Cores das regiões (até 5), com traços diferentes. */
const CORES = ["#1f6feb", "#d9480f", "#8250df", "#1a7f37", "#9a6700"];
const TRACOS = ["", "7 4", "2 3", "5 3 2 3", "1 2"];

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctTxt = (v: number | null) => (v === null ? "–" : pct(v, 100));
const taxa = (v: number | null) => (v === null ? "–" : formatarPorMil(v));
const inteiro = (v: number | null) =>
  v === null ? "sem dados" : formatarInteiro(v);

interface RegiaoCol {
  slug: string;
  nome: string;
  cor: string;
}

function colunas(slugs: readonly string[]): RegiaoCol[] {
  return slugs.map((slug, i) => ({
    slug,
    nome: regiaoPorSlug(slug)?.nome ?? slug,
    cor: CORES[i % CORES.length]!,
  }));
}

const nomeCurto = (r: RegiaoCol) => esc(r.nome);

function amostra(r: RegiaoCol, i: number): string {
  const traco = TRACOS[i % TRACOS.length]!;
  return (
    `<svg class="cmp-amostra" viewBox="0 0 22 8" width="22" height="8" aria-hidden="true">` +
    `<line x1="1" x2="21" y1="4" y2="4" stroke="${r.cor}" stroke-width="3"${traco ? ` stroke-dasharray="${traco}"` : ""}/></svg>`
  );
}

function irPara(lista: readonly string[]): void {
  window.location.hash = hashCompararRegioes(lista);
}

// ---------- seleção ----------

function seletor(cols: RegiaoCol[], slugs: string[]): string {
  const fichas = cols
    .map(
      (r, i) =>
        `<li class="cmp-ficha" style="--cmp-cor:${r.cor}">` +
        amostra(r, i) +
        `<a href="${esc(hashRegiao(r.slug))}">${nomeCurto(r)}</a>` +
        `<span class="cmp-ficha-acoes">` +
        (cols.length > 1
          ? `<button type="button" data-reg-mover="-1" data-i="${i}" aria-label="Mover ${esc(r.nome)} para a esquerda"${i === 0 ? " disabled" : ""}>←</button>` +
            `<button type="button" data-reg-mover="1" data-i="${i}" aria-label="Mover ${esc(r.nome)} para a direita"${i === cols.length - 1 ? " disabled" : ""}>→</button>`
          : "") +
        `<button type="button" data-reg-remover="${esc(r.slug)}" aria-label="Remover ${esc(r.nome)}">×</button>` +
        `</span></li>`,
    )
    .join("");
  const disponiveis = REGIOES.filter((r) => !slugs.includes(r.slug));
  let campo = "";
  if (slugs.length >= MAX_REGIOES) {
    campo = `<p class="nota cmp-limite">Limite de ${MAX_REGIOES} regiões. Remova uma para trocar.</p>`;
  } else if (disponiveis.length) {
    const chips = disponiveis
      .map(
        (r) =>
          `<li><button type="button" class="cmp-exemplo" data-reg-add="${esc(r.slug)}">${esc(r.nome)}</button></li>`,
      )
      .join("");
    campo =
      `<div class="cmp-opcoes">` +
      `<span>${cols.length ? "Adicionar:" : "Escolher região:"}</span>` +
      `<ul>${chips}</ul></div>`;
  }
  return (
    `<div class="cmp-seletor">` +
    (fichas
      ? `<ul class="cmp-fichas" aria-label="Regiões escolhidas">${fichas}</ul>`
      : "") +
    campo +
    `</div>`
  );
}

function exemplos(cols: RegiaoCol[]): string {
  // Com comparação ativa as sugestões vão para o `<details>` do topo.
  if (cols.length >= 2) return "";
  if (cols.length === 1) {
    const atual = cols[0]!.slug;
    const outras = REGIOES.map((r) => r.slug)
      .filter((s) => s !== atual)
      .slice(0, 3)
      .map((s) => ({
        href: hashCompararRegioes([atual, s]),
        rotulo: regiaoPorSlug(s)!.nome,
      }));
    return htmlChipsComparar(`Comparar ${cols[0]!.nome} com:`, outras);
  }
  return htmlChipsComparar("Comparações populares", chipsRegioesPopulares());
}

/** Sugestões de pares para o `<details>` quando a comparação já está ativa. */
function exemplosRecolhidos(cols: RegiaoCol[]): string {
  if (cols.length < 2) return "";
  return htmlChipsComparar("Outras comparações", chipsRegioesPopulares());
}

function placarRegioes(dados: Dados, cols: RegiaoCol[]): string {
  if (cols.length < 2) return "";
  const a = cols[0]!;
  const b = cols[1]!;
  const ra = resumoRegiao(dados, a.slug)!;
  const rb = resumoRegiao(dados, b.slug)!;
  const ufsA = regiaoPorSlug(a.slug)?.ufs ?? [];
  const ufsB = regiaoPorSlug(b.slug)?.ufs ?? [];
  const aa = agregarLugar(dados, ufsA);
  const ab = agregarLugar(dados, ufsB);
  const linhas = calcularPlacarTerritorial(
    {
      nome: a.nome,
      total: ra.total,
      porMil: ra.porMil,
      automoveis: coluna(dados.frota, aa, "AUTOMOVEL"),
      motocicletas: coluna(dados.frota, aa, "MOTOCICLETA"),
    },
    {
      nome: b.nome,
      total: rb.total,
      porMil: rb.porMil,
      automoveis: coluna(dados.frota, ab, "AUTOMOVEL"),
      motocicletas: coluna(dados.frota, ab, "MOTOCICLETA"),
    },
  );
  return htmlPlacarComparacao(
    a.nome,
    b.nome,
    linhas,
    "data-cmp-inverter-ordem-reg",
    hashPesquisaDaComparacaoRegioes([a.slug, b.slug]),
  );
}

function ligarSeletor(raiz: HTMLElement, slugs: string[]): void {
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-reg-remover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(removerItem(slugs, b.dataset.regRemover!)),
      ),
    );
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-reg-mover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(
          moverItem(
            slugs,
            Number(b.dataset.i),
            Number(b.dataset.regMover) as 1 | -1,
          ),
        ),
      ),
    );
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-reg-add]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(adicionarItem(slugs, b.dataset.regAdd!, MAX_REGIOES)),
      ),
    );
}

// ---------- tabelas ----------

function cabecalhoRegioes(cols: RegiaoCol[]): string {
  return cols
    .map(
      (r) =>
        `<th scope="col" class="cmp-cidade-col" style="--cmp-cor:${r.cor}"><span class="cmp-cor-ponto" aria-hidden="true"></span><a href="${esc(hashRegiao(r.slug))}">${esc(r.nome)}</a></th>`,
    )
    .join("");
}

function tabela(
  primeiraColuna: string,
  cols: RegiaoCol[],
  linhas: string,
  classe = "",
  comDiff = false,
): string {
  const diffCab = comDiff ? htmlCabecalhoDiff(cols.length) : "";
  return (
    `<div class="tabela-rolagem"><table class="tabela cmp-tabela ${classe}">` +
    `<thead><tr><th scope="col">${esc(primeiraColuna)}</th>${cabecalhoRegioes(cols)}` +
    `${diffCab}</tr></thead>` +
    `<tbody>${linhas}</tbody></table></div>`
  );
}

function secaoResumo(
  cols: RegiaoCol[],
  resumos: ResumoRegiaoCmp[],
  anoPop: number,
  mesFrota: string,
): string {
  const linhas: {
    rotulo: string;
    valores: (number | null)[];
    texto: string[];
    menorMelhor?: boolean;
  }[] = [
    {
      rotulo: "Estados (UFs)",
      valores: resumos.map((r) => r.estados),
      texto: resumos.map((r) => formatarInteiro(r.estados)),
    },
    {
      rotulo: "Municípios",
      valores: resumos.map((r) => r.municipios),
      texto: resumos.map((r) => formatarInteiro(r.municipios)),
    },
    {
      rotulo: `População (${anoPop})`,
      valores: resumos.map((r) => r.populacao),
      texto: resumos.map((r) => formatarInteiro(r.populacao)),
    },
    {
      rotulo: "Total de veículos",
      valores: resumos.map((r) => r.total),
      texto: resumos.map((r) => inteiro(r.total)),
    },
    {
      rotulo: "Veículos por 1.000 hab.",
      valores: resumos.map((r) => r.porMil),
      texto: resumos.map((r) => taxa(r.porMil)),
    },
    {
      rotulo: "% da frota do Brasil",
      valores: resumos.map((r) => r.participacaoBr),
      texto: resumos.map((r) => pctTxt(r.participacaoBr)),
    },
    {
      rotulo: "Automóveis por 1.000 hab.",
      valores: resumos.map((r) => r.automoveisPorMil),
      texto: resumos.map((r) => taxa(r.automoveisPorMil)),
    },
    {
      rotulo: "Motocicletas por 1.000 hab.",
      valores: resumos.map((r) => r.motosPorMil),
      texto: resumos.map((r) => taxa(r.motosPorMil)),
    },
    {
      rotulo: "Crescimento 2013 → 2026",
      valores: resumos.map((r) => r.crescimento),
      texto: resumos.map((r) =>
        r.crescimento === null ? "–" : formatarVariacaoPct(r.crescimento),
      ),
    },
  ];
  const corpo = linhas
    .map((l) => {
      const lid = new Set(lideres(l.valores, l.menorMelhor));
      const porMil = l.rotulo.includes("1.000");
      const ehPct = l.rotulo.includes("%") || l.rotulo.includes("Crescimento");
      const diff =
        cols.length === 2
          ? htmlCelulaDiffComparacao(l.valores[0], l.valores[1], {
              menorMelhor: l.menorMelhor === true,
              id: porMil ? "por-mil" : "diff",
              formatar: porMil
                ? formatarPorMil
                : ehPct
                  ? (v) => `${formatarDecimal(v)} p.p.`
                  : undefined,
            })
          : "";
      return (
        `<tr><th scope="row">${esc(l.rotulo)}</th>` +
        l.texto
          .map((t, i) =>
            celulaLider(
              "num",
              cols[i]!.nome,
              t,
              lid.has(i),
              l.menorMelhor === true,
            ),
          )
          .join("") +
        diff +
        "</tr>"
      );
    })
    .join("");
  return (
    `<section class="secao"><h3>Resumo geral</h3>` +
    tabela("Indicador", cols, corpo, "", true) +
    `<p class="nota">Em destaque, o maior valor de cada linha.` +
    (cols.length === 2
      ? " Com 2 regiões, a coluna Diferença mostra o afastamento absoluto e percentual (pt-BR)."
      : "") +
    ` Dados de ${esc(formatarMes(mesFrota))}. Crescimento da frota total desde dezembro de 2013.</p></section>`
  );
}

function frotaRegiao(dados: Dados, slug: string): Record<string, number> {
  const r = regiaoPorSlug(slug);
  const a = agregarLugar(dados, r?.ufs ?? []);
  const frota = valoresPorTipoDeLinha(dados.frota.colunas, a.colunas);
  frota.TOTAL = a.total;
  return frota;
}

function secaoTipos(dados: Dados, cols: RegiaoCol[]): string {
  const linhas = distribuicaoTiposRegioes(
    dados,
    cols.map((c) => c.slug),
  );
  const corpo = linhas
    .map((l) => {
      const lid = new Set(lideres(l.valores.map((v) => v.pct)));
      const maiorPct = Math.max(0, ...l.valores.map((v) => v.pct ?? 0));
      const href = hrefRankingTipoVeiculo(l.coluna);
      const titulo = `Ver ranking de municípios por ${l.rotulo} no Brasil`;
      const diff =
        cols.length === 2
          ? htmlCelulaDiffComparacao(l.valores[0]?.pct, l.valores[1]?.pct, {
              formatar: (v) => `${formatarDecimal(v)} p.p.`,
            })
          : "";
      return (
        `<tr><th scope="row"><a class="tabela-posicao-link" href="${esc(href)}" title="${esc(titulo)}">${esc(l.rotulo)}</a></th>` +
        l.valores
          .map((v, i) => {
            const largura = maiorPct > 0 ? ((v.pct ?? 0) / maiorPct) * 100 : 0;
            const conteudo =
              `<span class="cmp-tipo-pct">${pctTxt(v.pct)}</span> <span class="cmp-tipo-qtd">${formatarInteiro(v.qtd)}</span>` +
              `<span class="cmp-barra" aria-hidden="true"><span style="width:${largura.toFixed(1)}%;background:${cols[i]!.cor}"></span></span>`;
            return celulaLider(
              "num cmp-tipo",
              cols[i]!.nome,
              conteudo,
              lid.has(i),
            );
          })
          .join("") +
        diff +
        "</tr>"
      );
    })
    .join("");
  const composicao = renderizarComposicaoComparativa(
    cols.map((c) => ({
      rotulo: c.nome,
      frota: frotaRegiao(dados, c.slug),
      cor: c.cor,
    })),
  );
  return (
    `<section class="secao"><h3>Frota por tipo de veículo</h3>` +
    composicao +
    tabela("Tipo", cols, corpo, "cmp-tipos", true) +
    `<p class="nota">% da frota total da região e quantidade. Em destaque, a maior participação. As barras comparam a participação na frota (a maior vale 100%).</p></section>`
  );
}

// ---------- evolução ----------

type ModoGrafico = "indice" | "absoluto";
let modoGrafico: ModoGrafico = "indice";

interface SerieRegiao {
  regiao: RegiaoCol;
  serie: ValorSerie[] | null;
}

function svgComparacao(
  meses: string[],
  indices: number[],
  series: SerieRegiao[],
  modo: ModoGrafico,
  largura: number,
): string {
  const L = Math.max(240, Math.round(largura));
  const A = L < 420 ? 230 : 300;
  const esq = L < 420 ? 42 : 56;
  const dir = 16;
  const topo = 12;
  const baixo = 36;
  const dados = series.map((s) => {
    const base = s.serie ?? [];
    const valores = modo === "indice" ? indiceBase100(base) : base;
    return indices.map((i) => valores[i] ?? null);
  });
  const todos = dados.flat().filter((v): v is number => v !== null);
  const marcas = marcasEixo(Math.max(...todos, modo === "indice" ? 100 : 0));
  let base = 0;
  if (modo === "indice" && todos.length) {
    const passo = marcas.length > 1 ? marcas[1]! - marcas[0]! : 1;
    base = Math.max(0, Math.floor(Math.min(...todos) / passo) * passo - passo);
  }
  const ymax = marcas[marcas.length - 1]!;
  const marcasVis = marcas.filter((m) => m >= base);
  const n = indices.length;
  const x = (k: number) =>
    n <= 1 ? esq + (L - esq - dir) / 2 : esq + (k * (L - esq - dir)) / (n - 1);
  const y = (v: number) =>
    topo + (1 - (v - base) / (ymax - base)) * (A - topo - baixo);
  const grade = marcasVis
    .map(
      (m) =>
        `<line class="ev-grade" x1="${esq}" x2="${L - dir}" y1="${y(m).toFixed(1)}" y2="${y(m).toFixed(1)}"/>` +
        `<text class="ev-rotulo-y" x="${esq - 6}" y="${(y(m) + 4).toFixed(1)}" text-anchor="end">${esc(compacto.format(m))}</text>`,
    )
    .join("");
  const espaco = L < 420 ? 46 : 52;
  const cabem = Math.max(2, Math.floor((L - esq - dir) / espaco));
  const salto = Math.max(1, Math.ceil(n / cabem));
  const eixoX = indices
    .map((idx, k) => {
      const ultimo = k === n - 1;
      if (!ultimo && ((n - 1 - k) % salto !== 0 || n - 1 - k < salto))
        return "";
      const mes = meses[idx]!;
      const rot = mes.endsWith("-12") ? mes.slice(0, 4) : mesCurto(mes);
      const ancora = k === 0 ? "start" : ultimo ? "end" : "middle";
      const dx = k === 0 ? -4 : ultimo ? 4 : 0;
      return `<text class="ev-rotulo-x" x="${(x(k) + dx).toFixed(1)}" y="${A - baixo + 18}" text-anchor="${ancora}">${esc(rot)}</text>`;
    })
    .join("");
  const linhas = dados
    .map((vals, s) => {
      const segmentos: { k: number; v: number }[][] = [];
      vals.forEach((v, k) => {
        if (v === null) return;
        const ult = segmentos[segmentos.length - 1];
        if (ult && ult[ult.length - 1]!.k === k - 1) ult.push({ k, v });
        else segmentos.push([{ k, v }]);
      });
      const e = series[s]!.regiao;
      const traco = TRACOS[s % TRACOS.length]!;
      const estilo = `stroke:${e.cor}${traco ? `;stroke-dasharray:${traco}` : ""}`;
      return (
        segmentos
          .map((seg) =>
            seg.length === 1
              ? `<circle cx="${x(seg[0]!.k).toFixed(1)}" cy="${y(seg[0]!.v).toFixed(1)}" r="3.5" fill="${e.cor}"/>`
              : `<path class="cmp-linha" style="${estilo}" d="${seg.map((p, j) => `${j ? "L" : "M"}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`).join("")}"/>`,
          )
          .join("") +
        vals
          .map((v, k) =>
            v === null
              ? ""
              : `<circle class="cmp-ponto" data-s="${s}" data-k="${k}" cx="${x(k).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6" fill="${e.cor}"/>`,
          )
          .join("")
      );
    })
    .join("");
  const passo = n > 1 ? (L - esq - dir) / (n - 1) : L;
  const alvos = indices
    .map(
      (_i, k) =>
        `<rect class="ev-alvo" data-k="${k}" x="${(x(k) - passo / 2).toFixed(1)}" y="${topo}" width="${passo.toFixed(1)}" height="${A - topo - baixo}"/>`,
    )
    .join("");
  const desc = series.map((s) => s.regiao.nome).join(", ");
  return (
    `<svg class="ev-svg cmp-svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" role="img" tabindex="0" ` +
    `aria-label="Evolução da frota de ${esc(desc)}, ${modo === "indice" ? "em índice com base 100 no primeiro ano com dados" : "em total de veículos"}. Use as setas para percorrer os anos.">` +
    grade +
    eixoX +
    linhas +
    `<line class="ev-guia" x1="0" x2="0" y1="${topo}" y2="${y(base).toFixed(1)}" hidden/>` +
    alvos +
    `</svg>`
  );
}

const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function montarEvolucao(
  el: HTMLElement,
  meses: string[],
  recortes: { mes: string; tipos: string[] }[],
  series: SerieRegiao[],
): void {
  const indicesBase = indicesDaVisao(meses, "anual", recortes);
  let indices = indicesBase.slice();
  const cartoes = series
    .map((s, i) => {
      const g = s.serie ? crescimentoSerie(s.serie) : null;
      const desde = g ? mesCurto(meses[g.de]!) : "";
      return (
        `<div class="cmp-cartao-cresc" style="--cmp-cor:${s.regiao.cor}">` +
        `<dt>${amostra(s.regiao, i)} ${nomeCurto(s.regiao)}</dt>` +
        (g
          ? `<dd>${esc(formatarVariacaoPct(g.pct))}<span class="sub">${formatarInteiro(g.inicio)} → ${formatarInteiro(g.fim)} veículos, desde ${esc(desde)}</span></dd>`
          : `<dd>–<span class="sub">sem dados históricos</span></dd>`) +
        `</div>`
      );
    })
    .join("");
  el.innerHTML =
    `<section class="secao evolucao">${cabecalhoEvolucao("Evolução da frota (2013–2026)")}` +
    `<div class="ev-controles cmp-modos" role="group" aria-label="Escala do gráfico">` +
    `<label><input type="radio" name="cmp-reg-modo" value="indice"${modoGrafico === "indice" ? " checked" : ""} /> Índice (2013 = 100)</label>` +
    `<label><input type="radio" name="cmp-reg-modo" value="absoluto"${modoGrafico === "absoluto" ? " checked" : ""} /> Total absoluto</label></div>` +
    `<ul class="cmp-legenda">${series.map((s, i) => `<li>${amostra(s.regiao, i)} ${nomeCurto(s.regiao)}</li>`).join("")}</ul>` +
    `<div class="ev-grafico cmp-grafico"></div>` +
    `<dl class="cmp-crescimento">${cartoes}</dl>` +
    `<p class="nota">Total de veículos em dezembro de cada ano e no mês mais recente. O índice facilita comparar regiões de tamanhos diferentes.</p></section>`;
  const area = el.querySelector<HTMLElement>(".cmp-grafico")!;
  const dica = document.createElement("div");
  prepararDica(dica);
  dica.hidden = true;
  area.appendChild(dica);
  const interacao = ligarInteracaoGrafico(area, {
    dica,
    totalPontos: () => indices.length,
    classesSvg: ["ev-svg", "cmp-svg"],
    conteudo: (k) => {
      const idx = indices[k]!;
      return htmlTooltipEvolucao({
        mes: meses[idx]!,
        meses: indices.map((i) => meses[i]!),
        indice: k,
        mostrarDiferenca: series.length === 2,
        series: series.map((s, i) => {
          const base = s.serie ?? [];
          const ind = s.serie ? indiceBase100(s.serie)[idx] : null;
          return {
            nome: s.regiao.nome,
            valor: base[idx] ?? null,
            prefixoHtml: `${amostra(s.regiao, i)} `,
            sufixo:
              ind === null || ind === undefined
                ? undefined
                : ` (índice ${umaCasa.format(ind)})`,
            serie: indices.map((iMes) => base[iMes] ?? null),
          };
        }),
      });
    },
    janelaTemporal: {
      totalCompleto: () => indicesBase.length,
      resumoHtml: (j) => {
        const fatia = fatiarPorJanela(indicesBase, j);
        return htmlResumoVariacaoPeriodo(
          fatia.map((i) => meses[i]!),
          series.map((s) => ({
            nome: s.regiao.nome,
            valores: fatia.map((i) => (s.serie ?? [])[i] ?? null),
          })),
        );
      },
      aoMudar: () => desenhar(),
    },
  });
  const desenhar = () => {
    indices = fatiarPorJanela(indicesBase, interacao.janela());
    area.querySelector("svg")?.remove();
    area.insertAdjacentHTML(
      "afterbegin",
      svgComparacao(meses, indices, series, modoGrafico, area.clientWidth),
    );
    interacao.esconder();
    interacao.atualizarJanela();
  };
  el.querySelectorAll<HTMLInputElement>('input[name="cmp-reg-modo"]').forEach(
    (r) =>
      r.addEventListener("change", () => {
        if (!r.checked) return;
        modoGrafico = r.value as ModoGrafico;
        desenhar();
      }),
  );
  desenhar();
  if (typeof ResizeObserver !== "undefined") {
    let ultima = area.clientWidth;
    new ResizeObserver(() => {
      if (!area.isConnected) return;
      if (Math.abs(area.clientWidth - ultima) > 2) {
        ultima = area.clientWidth;
        desenhar();
      }
    }).observe(area);
  }
}

async function preencherEvolucao(
  raiz: HTMLElement,
  cols: RegiaoCol[],
): Promise<Map<string, number[] | undefined> | null> {
  const el = raiz.querySelector<HTMLElement>(".cmp-reg-evolucao");
  if (!el) return null;
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaHistorico(),
      carregarNacionalHistorico(),
    ]);
    if (!el.isConnected) return null;
    const series: SerieRegiao[] = cols.map((r) => ({
      regiao: r,
      serie: nac.series[r.slug]?.TOTAL ?? null,
    }));
    montarEvolucao(el, meta.meses, meta.recortes, series);
    el.removeAttribute("aria-busy");
    const mapa = new Map<string, number[] | undefined>();
    for (const r of cols) mapa.set(r.slug, nac.series[r.slug]?.TOTAL);
    return mapa;
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede("Evolução da frota (2013–2026)", {
        heading: "h3",
      });
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherEvolucao(raiz, cols));
    }
    return null;
  }
}

// ---------- marcas e modelos ----------

function somarModelos(
  lugares: FrotaLugarMM[],
): { modelo: number; qtd: number }[] {
  const soma = new Map<number, number>();
  for (const l of lugares)
    for (const m of l.modelos)
      soma.set(m.modelo, (soma.get(m.modelo) ?? 0) + m.qtd);
  return [...soma].map(([modelo, qtd]) => ({ modelo, qtd }));
}

function topMarcasRegiao(
  modelos: { modelo: number; qtd: number }[],
  indice: IndiceMM,
) {
  const total = modelos.reduce((a, m) => a + m.qtd, 0);
  return topItens(
    [...somarPorMarca(modelos, indice)]
      .filter(([id]) => indice.marcas[id]!.grupo !== "sem_informacao")
      .map(([id, qtd]) => ({
        chave: String(id),
        rotulo: indice.marcas[id]!.nome,
        qtd,
      })),
    total,
  );
}

function topModelosRegiao(
  modelos: { modelo: number; qtd: number }[],
  indice: IndiceMM,
) {
  const total = modelos.reduce((a, m) => a + m.qtd, 0);
  return topItens(
    modelos
      .filter((m) => indice.modelos[m.modelo]!.grupo !== "sem_informacao")
      .map((m) => {
        const mo = indice.modelos[m.modelo]!;
        return {
          chave: String(m.modelo),
          rotulo: `${indice.marcas[mo.marca]!.nome} ${mo.nome}`,
          qtd: m.qtd,
        };
      }),
    total,
  );
}

async function preencherMarcas(
  raiz: HTMLElement,
  cols: RegiaoCol[],
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".cmp-reg-mm");
  if (!el) return;
  try {
    const indice = await carregarIndice();
    const porRegiao = await Promise.all(
      cols.map(async (c) => {
        const ufs = regiaoPorSlug(c.slug)?.ufs ?? [];
        const lugares = await Promise.all(
          ufs.map((u) => carregarUfMM(indice, u)),
        );
        return somarModelos(lugares);
      }),
    );
    if (!el.isConnected) return;
    const mapasPorMarca = porRegiao.map((m) => somarPorMarca(m, indice));
    const marcas = porRegiao.map((m) => topMarcasRegiao(m, indice));
    const modelos = porRegiao.map((m) => topModelosRegiao(m, indice));
    const linkMarca = (ch: string) => {
      const m = indice.marcas[Number(ch)]!;
      return `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>`;
    };
    const linkModelo = (ch: string) => {
      const m = indice.modelos[Number(ch)]!;
      const marca = indice.marcas[m.marca]!;
      return `<a href="${esc(hashModelo(marca.slug, m.slug))}">${esc(`${marca.nome} ${m.nome}`)}</a>`;
    };
    const linhaTop = (
      titulo: string,
      tops: ReturnType<typeof topMarcasRegiao>[],
      link: (chave: string) => string,
    ) =>
      [0, 1, 2, 3, 4]
        .map(
          (k) =>
            `<tr><th scope="row">${k === 0 ? esc(titulo) + " " : ""}${k + 1}º</th>` +
            tops
              .map((t, i) => {
                const it = t[k];
                return `<td class="cmp-top" data-rotulo="${esc(cols[i]!.nome)}">${
                  it
                    ? `${link(it.chave)}<span class="cmp-top-pct">${pctTxt(it.pct)}</span>`
                    : "–"
                }</td>`;
              })
              .join("") +
            "</tr>",
        )
        .join("");
    const htmlExclusivos = renderizarSecoesExclusivosComparacao(
      indice,
      mapasPorMarca,
      cols.map((c) => c.nome),
      {
        escopo: "em cada região",
        envolverTabela: (primeira, corpo) => tabela(primeira, cols, corpo),
      },
    );
    el.innerHTML =
      `<section class="secao"><h3>Top 5 marcas e modelos</h3>` +
      tabela(
        "Indicador",
        cols,
        linhaTop("Marca", marcas, linkMarca) +
          linhaTop("Modelo", modelos, linkModelo),
        "cmp-mm-tabela",
      ) +
      `<p class="nota">% da frota da região (RENAVAM, ${esc(formatarMes(indice.mes))}). Sem contar reboques e máquinas.</p></section>` +
      htmlExclusivos;
    el.removeAttribute("aria-busy");
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede("Top 5 marcas e modelos", {
        heading: "h3",
      });
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherMarcas(raiz, cols));
    }
  }
}

// ---------- perfil da frota ----------

async function preencherPerfil(
  raiz: HTMLElement,
  cols: RegiaoCol[],
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".cmp-reg-perfil");
  if (!el) return;
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaDim(),
      carregarNacionalDim(),
    ]);
    // Troca de regiões/rota substitui o conteúdo: não sobrescreve a página nova.
    if (!el.isConnected) return;
    const dims = cols.map((c) =>
      decodificarDimensoes(
        meta,
        nac.regioes[regiaoPorSlug(c.slug)?.nomeDim ?? ""],
      ),
    );
    el.innerHTML = htmlPerfilComparacaoLugares(
      meta,
      cols.map((c) => c.nome),
      dims,
      (primeira, linhas) => tabela(primeira, cols, linhas),
      { lugar: "regiao", idade: true },
    );
    el.querySelector(`[${ATTR_CSV_PERFIL_COMPARACAO}]`)?.addEventListener(
      "click",
      () =>
        baixarCsv(
          nomeCsvPerfilComparacao("regioes"),
          csvPerfilComparacao(
            meta,
            cols.map((c) => c.nome),
            dims,
            { lugar: "regiao", idade: true },
          ),
        ),
    );
    el.removeAttribute("aria-busy");
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede(TITULO_PERFIL, { heading: "h3" });
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherPerfil(raiz, cols));
    }
  }
}

// ---------- página ----------

export function renderizarComparadorRegioes(
  container: HTMLElement,
  dados: Dados,
  slugsPedidos: readonly string[],
): void {
  const slugs = slugsPedidos.filter((s) => regiaoPorSlug(s));
  const cols = colunas(slugs);
  const slugsOficiais = REGIOES.map((r) => r.slug);
  const botaoSortear = botaoSortearComparacao(
    slugsOficiais.length,
    "data-cmp-sortear-reg",
    "Sortear regiões",
    "Sortear duas regiões distintas para comparar",
  );
  const botaoInverter = botaoInverterOrdem(
    cols.length,
    "data-cmp-inverter-ordem-reg",
    "regioes",
  );
  const botaoTodas = botaoTodasRegioesComparar(
    slugs.length,
    slugsOficiais.length,
    "data-cmp-todas-reg",
  );
  const estadosTotais =
    cols.length >= 2
      ? cols.flatMap((c) => {
          const r = regiaoPorSlug(c.slug);
          return (r?.ufs ?? []).map((uf) => ({
            uf,
            total: agregarLugar(dados, [uf]).total,
          }));
        })
      : [];
  const atalhoEstadosLideres = htmlAtalhoEscalonamento(
    linkCompararEstadosLideresDasRegioes(cols, estadosTotais),
  );
  const botaoCsv =
    cols.length >= 2
      ? botaoExportarCsvComparacao({
          ariaLabel:
            "Exportar CSV da tabela comparativa de regiões (indicadores lado a lado)",
        })
      : "";
  const itensAcoes = [
    botaoCopiarLink(),
    cols.length >= 2 ? botaoCopiarResumo() : "",
    botaoCsv,
    cols.length >= 2 ? botaoBaixarCartao() : "",
    cols.length === 2 ? botaoCartaoImagem("copiar-link cartao-imagem") : "",
    botaoImprimir(),
    botaoSortear,
    botaoInverter,
    botaoTodas,
    atalhoEstadosLideres,
  ];
  const comparacaoAtiva = cols.length >= 2;
  const acoesSecundarias = htmlAcoesSecundariasTopoComparar(itensAcoes, {
    sugestoesHtml: comparacaoAtiva ? exemplosRecolhidos(cols) : "",
  });
  const titulo =
    cols.length >= 2 ? cols.map((c) => c.nome).join(" × ") : "Comparar regiões";
  const totalBr = agregarLugar(dados, null).total;
  const resumos = slugs.map((s) => resumoRegiao(dados, s, null, totalBr)!);
  let html =
    htmlOrientacaoComparar("regioes") +
    `<header class="municipio-cabecalho"><h2 class="municipio-titulo">${
      cols.length >= 2 ? "Comparando: " : ""
    }${esc(titulo)}</h2>` +
    `<p class="municipio-sub">Compare até ${MAX_REGIOES} regiões lado a lado. Dados de ${esc(formatarMes(dados.frota.mes))}.</p></header>` +
    seletor(cols, slugs) +
    acoesSecundarias +
    exemplos(cols);
  if (cols.length >= 2) {
    const itensResumo = itensComparacaoRegioes(dados, slugs);
    html +=
      htmlEmResumoComparacao(itensResumo) +
      placarRegioes(dados, cols) +
      `<div class="cmp-reg-resumo">${secaoResumo(cols, resumos, dados.meta.populacao.ano, dados.frota.mes)}</div>` +
      secaoTipos(dados, cols) +
      `<div class="cmp-reg-evolucao" aria-busy="true"><section class="secao"><h3>Evolução da frota (2013–2026)</h3><p class="carregando-mm">Carregando a série histórica…</p></section></div>` +
      `<div class="cmp-reg-mm" aria-busy="true"><section class="secao"><h3>Top 5 marcas e modelos</h3><p class="carregando-mm">Carregando marcas e modelos…</p></section></div>` +
      `<div class="cmp-reg-perfil" aria-busy="true"><section class="secao"><h3>${TITULO_PERFIL}</h3><p class="carregando-mm">Carregando o perfil da frota…</p></section></div>`;
  } else if (cols.length === 1) {
    html += `<p class="cmp-vazio">Escolha mais uma região para começar a comparação.</p>`;
  }
  marcarCompararTerritorioModerno(container);
  container.innerHTML = comCabecalhoImpressao(
    html,
    formatarMes(dados.frota.mes),
  );
  document.title =
    cols.length >= 2
      ? tituloPagina(titulo, "Comparar regiões")
      : tituloPagina("Comparar regiões");
  ligarSeletor(container, slugs);
  container
    .querySelector("[data-cmp-sortear-reg]")
    ?.addEventListener("click", () => {
      const hash = sortearComparacaoRegioes(slugsOficiais, slugs);
      if (!hash) return;
      window.location.hash = hash;
    });
  container.querySelectorAll("[data-cmp-inverter-ordem-reg]").forEach((botao) =>
    botao.addEventListener("click", () => {
      window.location.hash = hashCompararRegioesAtualizarItens(
        window.location.hash,
        inverterOrdem(slugs),
      );
    }),
  );
  container
    .querySelector("[data-cmp-todas-reg]")
    ?.addEventListener("click", () => {
      const hash = hashCompararTodasRegioes(slugsOficiais);
      if (!hash) return;
      window.location.hash = hash;
    });
  if (cols.length >= 2) {
    conectarCopiarResumo(container, () => {
      const rs = slugs.map((s) => resumoRegiao(dados, s, null, totalBr)!);
      return resumoTextoComparacaoTerritorial({
        escopo: "regioes",
        mes: dados.frota.mes,
        itens: cols.map((c, i) => {
          const r = rs[i]!;
          const frota = frotaRegiao(dados, c.slug);
          const total = r.total ?? frota.TOTAL ?? 0;
          return {
            nome: c.nome,
            total,
            porMil: r.porMil,
            autosPorMil: r.automoveisPorMil,
            motosPorMil: r.motosPorMil,
            tipoDominante: tipoDominanteFrota(frota, total),
          };
        }),
        url: window.location.href,
      });
    });
    void preencherEvolucao(container, cols).then((series) => {
      if (!series || !container.isConnected) return;
      const atualizados = slugs.map((s) =>
        resumoRegiao(dados, s, series.get(s) ?? null, totalBr)!,
      );
      const el = container.querySelector(".cmp-reg-resumo");
      if (el)
        el.innerHTML = secaoResumo(
          cols,
          atualizados,
          dados.meta.populacao.ano,
          dados.frota.mes,
        );
    });
    void preencherMarcas(container, cols);
    void preencherPerfil(container, cols);
  }
  if (cols.length === 2) {
    const slugA = cols[0]!.slug;
    const slugB = cols[1]!.slug;
    ligarCartaoImagem(container, async (api) => {
      const payload = api.montarPayloadComparacaoRegioes(dados, slugA, slugB);
      if (!payload) return "falhou";
      return api.gerarECompartilharCartaoComparativo(payload);
    });
  }
}
