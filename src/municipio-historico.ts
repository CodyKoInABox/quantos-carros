/** Seção "Evolução da frota" da página da cidade (carregada sob demanda). */

import "./municipio-historico-moderno.css";
import "./municipio-evolucao-ux-moderno.css";

import type { Dados } from "./dados";
import { baixarCsv, gerarCsv, numeroCsv } from "./csv";
import {
  FORMAT_VAZIO,
  formatarInteiro,
  formatarVariacaoPct,
  numeroFinito,
} from "./format";
import {
  fatiarPorJanela,
  htmlBarraControlesEvolucao,
  htmlResumoVariacaoPeriodo,
  htmlTooltipEvolucao,
  ligarInteracaoGrafico,
} from "./grafico-interativo";
import { ligarErroRede, markupSecaoErroRede } from "./erro-rede";
import { esc } from "./html";
import {
  CLASSE_EVOLUCAO_UX,
  carregarMetaHistorico,
  carregarNacionalHistorico,
  carregarUfHistorico,
  indicesDaVisao,
  mesCurto,
  primeiroComDados,
  seriesDoMunicipio,
  variacao,
} from "./historico";
import type {
  MetaHistorico,
  NacionalHistorico,
  UfHistorico,
  ValorSerie,
  Variacao,
  VisaoEvolucao,
} from "./historico";
import {
  direcaoCrescimento,
  simboloDirecaoCrescimento,
  type DirecaoCrescimento,
} from "./mes-crescimento";
import { slugNome } from "./rotas";
import { botaoSalvarGrafico } from "./salvar-grafico";
import { renderizarSkeletonLista } from "./skeleton";

const TITULO = "Evolução da frota (2013–2026)";

/** Tipos disponíveis na seção, na ordem do seletor. */
export const TIPOS_EVOLUCAO: { coluna: string; rotulo: string }[] = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "CAMINHAO", rotulo: "Caminhão" },
  { coluna: "ONIBUS", rotulo: "Ônibus" },
];

export function secaoEvolucaoPlaceholder(codigo: string): string {
  return (
    `<div id="mun-evolucao" class="evolucao-cidade mun-secao-alvo ${CLASSE_EVOLUCAO_UX}" data-evolucao-codigo="${esc(codigo)}" aria-busy="true">` +
    `<section class="secao"><h2>${TITULO}</h2>` +
    renderizarSkeletonLista(5) +
    `</section></div>`
  );
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

/** Cabeçalho da evolução com salvar/copiar gráfico e Baixar CSV da tabela. */
function cabecalhoEvolucaoMunicipio(titulo: string): string {
  return (
    `<div class="ev-cabecalho"><h2>${titulo}</h2>` +
    `<div class="ev-cabecalho-acoes">${botaoSalvarGrafico()} · ${botaoCsvTabela("data-mun-historico-csv")}</div></div>`
  );
}

/** Linha da tabela/CSV "Ver os números em tabela" (visão atual). */
export interface LinhaHistoricoMunCsv {
  /** Chave ISO `YYYY-MM` (ordem cronológica e desempate). */
  mes: string;
  periodo: string;
  veiculos: number | null;
  variacaoAbsoluta: number | null;
  /** Percentual da variação período a período; null se não calculável. */
  variacaoPercentual: number | null;
}

/** Colunas ordenáveis da tabela de evolução histórica. */
export type ColunaOrdemHistoricoMun =
  "periodo" | "veiculos" | "variacaoAbsoluta" | "variacaoPercentual";

export type EstadoOrdemHistoricoMun = {
  coluna: ColunaOrdemHistoricoMun;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_HISTORICO_MUNICIPIO: {
  valor: ColunaOrdemHistoricoMun;
  rotulo: string;
  /** true = cronológico / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "periodo", rotulo: "Período (cronológico)", crescente: true },
  { valor: "veiculos", rotulo: "Veículos", crescente: false },
  { valor: "variacaoAbsoluta", rotulo: "Variação absoluta", crescente: false },
  { valor: "variacaoPercentual", rotulo: "Variação (%)", crescente: false },
];

/** Padrão da tabela: ordem cronológica (igual ao gráfico). */
export const ORDEM_PADRAO_HISTORICO_MUNICIPIO: EstadoOrdemHistoricoMun = {
  coluna: "periodo",
  crescente: true,
};

export function ehColunaOrdemHistoricoMun(
  v: string,
): v is ColunaOrdemHistoricoMun {
  return ORDENS_HISTORICO_MUNICIPIO.some((o) => o.valor === v);
}

/** Direção do primeiro clique (período: cronológico; numérico: desc). */
export function direcaoInicialOrdemHistoricoMun(
  coluna: ColunaOrdemHistoricoMun,
): boolean {
  return (
    ORDENS_HISTORICO_MUNICIPIO.find((o) => o.valor === coluna)?.crescente ??
    false
  );
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemHistoricoMunicipio(
  atual: EstadoOrdemHistoricoMun,
  clicada: ColunaOrdemHistoricoMun,
): EstadoOrdemHistoricoMun {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemHistoricoMun(clicada),
  };
}

/**
 * Ordena as linhas por qualquer coluna. Nulls (veículos / variações sem
 * período anterior) ficam sempre no fim. Desempate determinístico por `mes`.
 */
export function ordenarLinhasHistoricoMunicipio(
  linhas: readonly LinhaHistoricoMunCsv[],
  estado: EstadoOrdemHistoricoMun,
): LinhaHistoricoMunCsv[] {
  const { coluna, crescente } = estado;
  const valor = (l: LinhaHistoricoMunCsv): number | string | null => {
    if (coluna === "periodo") return l.mes;
    if (coluna === "veiculos") return l.veiculos;
    if (coluna === "variacaoAbsoluta") return l.variacaoAbsoluta;
    return l.variacaoPercentual;
  };
  const desempate = (a: LinhaHistoricoMunCsv, b: LinhaHistoricoMunCsv) =>
    a.mes.localeCompare(b.mes);
  return [...linhas].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (typeof va === "string" && typeof vb === "string") {
      const c = va.localeCompare(vb);
      return (crescente ? c : -c) || desempate(a, b);
    }
    const primario = crescente
      ? (va as number) - (vb as number)
      : (vb as number) - (va as number);
    return primario || desempate(a, b);
  });
}

/** CSV da evolução exibida (respeita a ordem recebida). */
export function csvHistoricoMunicipio(
  linhas: readonly LinhaHistoricoMunCsv[],
): string {
  return gerarCsv(
    ["Período", "Veículos", "Variação absoluta", "Variação (%)"],
    linhas.map((l) => [
      l.periodo,
      l.veiculos === null ? "" : l.veiculos,
      l.variacaoAbsoluta === null ? "" : l.variacaoAbsoluta,
      numeroCsv(l.variacaoPercentual, 1),
    ]),
  );
}

export function nomeArquivoCsvHistoricoMunicipio(
  slug: string,
  uf: string,
): string {
  return "quantos-carros-" + slug + "-" + uf.toLowerCase() + "-historico.csv";
}

/**
 * Monta as linhas a partir dos pontos cronológicos (variação vs. período
 * anterior na série — independente da ordenação da tabela).
 */
export function linhasHistoricoMunicipioCsv(
  pts: readonly { mes: string; valor: ValorSerie }[],
  rotuloPeriodo: (mes: string) => string = mesCurto,
): LinhaHistoricoMunCsv[] {
  return pts.map((p, k) => {
    const ant = k > 0 ? pts[k - 1] : undefined;
    const v =
      ant && ant.valor !== null && p.valor !== null
        ? variacao(ant.valor, p.valor)
        : null;
    return {
      mes: p.mes,
      periodo: rotuloPeriodo(p.mes),
      veiculos: p.valor,
      variacaoAbsoluta: v ? v.absoluta : null,
      variacaoPercentual: v ? v.percentual : null,
    };
  });
}

// Reexportado de `format.ts` para manter a API de `municipio-historico.ts`.
export { formatarVariacaoPct } from "./format";

/**
 * Variação absoluta com sinal tipográfico (+/−).
 * Nunca devolve "NaN", "Infinity", "∞" ou "-0".
 */
export function formatarDeltaAbsMun(valor: number | null | undefined): string {
  const n = numeroFinito(valor);
  if (n === null) return FORMAT_VAZIO;
  const sinal = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sinal}${formatarInteiro(Math.abs(n))}`;
}

/** Direção do delta absoluto (espelha `direcaoCrescimento` do mapa). */
export function direcaoDeltaMun(
  valor: number | null | undefined,
): DirecaoCrescimento {
  return direcaoCrescimento(valor);
}

/** Texto sr-only além da cor (alta / baixa / estável). */
export function rotuloSrDirecaoMun(dir: DirecaoCrescimento): string {
  if (dir === "sobe") return " (alta)";
  if (dir === "desce") return " (baixa)";
  if (dir === "estavel") return " (estável)";
  return "";
}

/**
 * Span de variação com badge discreta, `data-direcao`, símbolo e sr-only.
 * O texto já deve vir formatado (sinal tipográfico incluso).
 */
export function htmlVariacaoMun(
  valorDirecao: number | null | undefined,
  texto: string,
): string {
  const dir = direcaoDeltaMun(valorDirecao);
  const cls = dir === "sobe" ? " sobe" : dir === "desce" ? " desce" : "";
  const sr = rotuloSrDirecaoMun(dir);
  const sim = simboloDirecaoCrescimento(dir);
  return (
    `<span class="ev-var mun-hist-var meu-var-badge${cls}" data-direcao="${dir}">` +
    (sim
      ? `<span class="meu-var-simbolo" aria-hidden="true">${sim}</span>`
      : "") +
    `<span class="meu-var-texto">${esc(texto)}</span>` +
    (sr ? `<span class="sr-only">${sr}</span>` : "") +
    `</span>`
  );
}

interface Ctx {
  dados: Dados;
  codigo: string;
  uf: string;
  meta: MetaHistorico;
  nacional: NacionalHistorico;
  series: Record<string, ValorSerie[]>;
}

interface Estado {
  visao: VisaoEvolucao;
  coluna: string;
}

/** Marcas "redondas" do eixo vertical (0, passo, 2·passo…). */
export function marcasEixo(maximo: number, alvo = 4): number[] {
  if (!(maximo > 0)) return [0, 1];
  const bruto = maximo / alvo;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / pot;
  const passo =
    (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pot;
  const topo = Math.ceil(maximo / passo - 1e-9) * passo;
  const out: number[] = [];
  for (let v = 0; v <= topo + passo / 2; v += passo) out.push(Math.round(v));
  return out;
}

const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

interface Ponto {
  i: number;
  mes: string;
  valor: ValorSerie;
}

function pontos(c: Ctx, e: Estado): Ponto[] {
  const serie = c.series[e.coluna] ?? [];
  return indicesDaVisao(c.meta.meses, e.visao, c.meta.recortes).map((i) => ({
    i,
    mes: c.meta.meses[i]!,
    valor: serie[i] ?? null,
  }));
}

function rotuloEixoX(mes: string, visao: VisaoEvolucao): string {
  if (visao === "anual")
    return mes.endsWith("-12") ? mes.slice(0, 4) : mesCurto(mes);
  return mesCurto(mes).replace("/20", "/");
}

function svgGrafico(
  pts: Ponto[],
  e: Estado,
  largura: number,
  rotulo: string,
): string {
  const L = Math.max(240, Math.round(largura));
  const A = L < 420 ? 220 : 280;
  const esq = L < 420 ? 44 : 56;
  const dir = e.visao === "anual" ? 30 : 24;
  const topo = 12;
  const baixo = 40;
  const vals = pts.map((p) => p.valor).filter((v): v is number => v !== null);
  const marcas = marcasEixo(Math.max(...vals, 0));
  const ymax = marcas[marcas.length - 1]!;
  const n = pts.length;
  const x = (k: number) =>
    n <= 1 ? esq + (L - esq - dir) / 2 : esq + (k * (L - esq - dir)) / (n - 1);
  const y = (v: number) => topo + (1 - v / ymax) * (A - topo - baixo);

  const yBase = y(0).toFixed(1);
  const eixos =
    `<line class="ev-eixo-y" x1="${esq}" x2="${esq}" y1="${topo}" y2="${yBase}"/>` +
    `<line class="ev-eixo-x" x1="${esq}" x2="${L - dir}" y1="${yBase}" y2="${yBase}"/>`;
  const grade = marcas
    .map(
      (m) =>
        `<line class="ev-grade" x1="${esq}" x2="${L - dir}" y1="${y(m).toFixed(1)}" y2="${y(m).toFixed(1)}"/>` +
        `<text class="ev-rotulo-y" x="${esq - 6}" y="${(y(m) + 4).toFixed(1)}" text-anchor="end">${esc(compacto.format(m))}</text>`,
    )
    .join("");

  // Rótulos do eixo horizontal: todos se couberem, senão um a cada k, sempre com o último.
  const espaco = L < 420 ? 46 : 52;
  const cabem = Math.max(2, Math.floor((L - esq - dir) / espaco));
  const salto = Math.max(1, Math.ceil(n / cabem));
  const eixoX = pts
    .map((mes, k) => {
      const ultimo = k === n - 1;
      if (!ultimo && (n - 1 - k) % salto !== 0) return "";
      if (!ultimo && n - 1 - k < salto) return "";
      const ancora = k === 0 ? "start" : ultimo ? "end" : "middle";
      const dx = k === 0 ? -4 : ultimo ? 4 : 0;
      return `<text class="ev-rotulo-x" x="${(x(k) + dx).toFixed(1)}" y="${A - baixo + 18}" text-anchor="${ancora}">${esc(rotuloEixoX(mes.mes, e.visao))}</text>`;
    })
    .join("");

  // Segmentos contínuos (null interrompe a linha).
  const segmentos: { k: number; v: number }[][] = [];
  pts.forEach((p, k) => {
    if (p.valor === null) return;
    const ult = segmentos[segmentos.length - 1];
    if (ult && ult[ult.length - 1]!.k === k - 1) ult.push({ k, v: p.valor });
    else segmentos.push([{ k, v: p.valor }]);
  });
  const linhas = segmentos
    .map((s) => {
      const d = s
        .map(
          (p, j) => `${j ? "L" : "M"}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`,
        )
        .join("");
      const area =
        s.length > 1
          ? `<path class="ev-area" d="${d}L${x(s[s.length - 1]!.k).toFixed(1)},${yBase}L${x(s[0]!.k).toFixed(1)},${yBase}Z"/>`
          : "";
      return `${area}<path class="ev-linha" d="${d}"/>`;
    })
    .join("");
  const bolinhas = pts
    .map((p, k) =>
      p.valor === null
        ? ""
        : `<circle class="ev-ponto" data-k="${k}" cx="${x(k).toFixed(1)}" cy="${y(p.valor).toFixed(1)}" r="${L < 420 ? 3 : 3.5}"/>`,
    )
    .join("");
  const alvos = pts
    .map((_p, k) => {
      const passo = n > 1 ? (L - esq - dir) / (n - 1) : L;
      return `<rect class="ev-alvo" data-k="${k}" x="${(x(k) - passo / 2).toFixed(1)}" y="${topo}" width="${passo.toFixed(1)}" height="${A - topo - baixo}"/>`;
    })
    .join("");

  return (
    `<svg class="ev-svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" role="img" tabindex="0" ` +
    `aria-label="${esc(rotulo)}. Use as setas para percorrer os pontos.">` +
    eixos +
    grade +
    eixoX +
    linhas +
    `<line class="ev-guia" x1="0" x2="0" y1="${topo}" y2="${yBase}" hidden/>` +
    bolinhas +
    alvos +
    `</svg>`
  );
}

function textoDica(pts: Ponto[], k: number): string {
  const p = pts[k]!;
  return htmlTooltipEvolucao({
    mes: p.mes,
    meses: pts.map((x) => x.mes),
    indice: k,
    mostrarDiferenca: false,
    series: [
      {
        nome: "",
        valor: p.valor,
        serie: pts.map((x) => x.valor),
      },
    ],
  });
}

function cartao(titulo: string, v: Variacao | null, detalhe: string): string {
  if (!v) {
    return (
      `<div class="mun-hist-kpi"><dt>${esc(titulo)}</dt>` +
      `<dd>${FORMAT_VAZIO}</dd>` +
      `<span class="sub">${esc(detalhe)}</span></div>`
    );
  }
  const pct = formatarVariacaoPct(v.percentual);
  const abs = formatarDeltaAbsMun(v.absoluta);
  return (
    `<div class="mun-hist-kpi"><dt>${esc(titulo)}</dt>` +
    `<dd>${htmlVariacaoMun(v.absoluta, pct)}</dd>` +
    `<span class="sub">${esc(abs)} veículos · ${esc(detalhe)}</span></div>`
  );
}

function estatisticas(c: Ctx, e: Estado): string {
  const meses = c.meta.meses;
  const ult = meses.length - 1;
  const serie = c.series[e.coluna] ?? [];
  const mensal = indicesDaVisao(meses, "mensal", c.meta.recortes);
  const iniMensal = mensal[0] ?? 0;
  const primeiro = primeiroComDados(serie);
  const inicio = primeiro > 0 ? primeiro : 0;
  const nacional = (chave: string) =>
    c.nacional.series[chave]?.[e.coluna] ?? [];

  const total = variacao(serie[inicio], serie[ult]);
  const uf = variacao(nacional(c.uf)[inicio], nacional(c.uf)[ult]);
  const br = variacao(nacional("BR")[inicio], nacional("BR")[ult]);
  const recente = variacao(serie[iniMensal], serie[ult]);
  const recenteUf = variacao(nacional(c.uf)[iniMensal], nacional(c.uf)[ult]);
  const recenteBr = variacao(nacional("BR")[iniMensal], nacional("BR")[ult]);
  const periodo = `${mesCurto(meses[inicio]!)} → ${mesCurto(meses[ult]!)}`;
  const periodoRecente = `${mesCurto(meses[iniMensal]!)} → ${mesCurto(meses[ult]!)}`;
  const nomeUf = c.dados.meta.ufs[c.uf] ?? c.uf;

  const notaInicio =
    primeiro > 0
      ? `<p class="nota">Este município só aparece nos dados da SENATRAN a partir de ${esc(mesCurto(meses[primeiro]!))}; o crescimento é medido desde então.</p>`
      : "";
  return (
    `<dl class="resumo resumo-evolucao">` +
    cartao(`Crescimento ${periodo}`, total, "no município") +
    cartao(`${nomeUf}, ${periodo}`, uf, "no estado") +
    cartao(`Brasil, ${periodo}`, br, "no país") +
    cartao(`Últimos 12 meses (${periodoRecente})`, recente, "no município") +
    `</dl>` +
    `<p class="nota ev-comparacao">Nos últimos 12 meses: ${esc(nomeUf)} ${formatarVariacaoPct(recenteUf?.percentual)}, Brasil ${formatarVariacaoPct(recenteBr?.percentual)}.</p>` +
    notaInicio
  );
}

function botaoOrdemHistorico(
  coluna: ColunaOrdemHistoricoMun,
  atual: EstadoOrdemHistoricoMun,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar mun-hist-ordenar${numerico ? "" : " mun-hist-ordenar-nome"}${ativo ? " ativo" : ""}" data-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function seletorOrdemHistorico(ordem: EstadoOrdemHistoricoMun): string {
  return (
    `<label class="controle br-ordem-seletor mun-hist-ordem-seletor"><span>Ordenar por</span><select class="mun-hist-ordem" aria-label="Ordenar evolução histórica">` +
    ORDENS_HISTORICO_MUNICIPIO.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("") +
    `</select></label>`
  );
}

function corpoTabelaHistorico(linhas: readonly LinhaHistoricoMunCsv[]): string {
  return linhas
    .map((l) => {
      const abs = l.variacaoAbsoluta;
      const pct = l.variacaoPercentual;
      const absTxt = abs === null ? FORMAT_VAZIO : formatarDeltaAbsMun(abs);
      const pctTxt = pct === null ? FORMAT_VAZIO : formatarVariacaoPct(pct);
      return (
        `<tr><th scope="row">${esc(l.periodo)}</th>` +
        `<td class="num" data-rotulo="Veículos">${l.veiculos === null ? "sem dados" : formatarInteiro(l.veiculos)}</td>` +
        `<td class="num" data-rotulo="Variação absoluta">${
          abs === null ? FORMAT_VAZIO : htmlVariacaoMun(abs, absTxt)
        }</td>` +
        `<td class="num" data-rotulo="Variação (%)">${
          pct === null ? FORMAT_VAZIO : htmlVariacaoMun(abs, pctTxt)
        }</td></tr>`
      );
    })
    .join("");
}

/** Tabela ordenável (variações já calculadas na ordem cronológica da série). */
export function tabelaHistoricoMunicipioHtml(
  linhas: readonly LinhaHistoricoMunCsv[],
  ordem: EstadoOrdemHistoricoMun,
): string {
  const ordenadas = ordenarLinhasHistoricoMunicipio(linhas, ordem);
  return (
    `<div class="lista-controles mun-hist-controles">${seletorOrdemHistorico(ordem)}</div>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes mun-tabela-historico">` +
    `<thead><tr>` +
    botaoOrdemHistorico("periodo", ordem, "Período", false) +
    botaoOrdemHistorico("veiculos", ordem, "Veículos") +
    botaoOrdemHistorico("variacaoAbsoluta", ordem, "Variação absoluta") +
    botaoOrdemHistorico("variacaoPercentual", ordem, "Variação (%)") +
    `</tr></thead>` +
    `<tbody>${corpoTabelaHistorico(ordenadas)}</tbody></table></div>` +
    `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use o seletor). O CSV acompanha a ordem ativa; o gráfico permanece cronológico.</p>`
  );
}

function envoltorioTabelaHistorico(
  linhas: readonly LinhaHistoricoMunCsv[],
  ordem: EstadoOrdemHistoricoMun,
): string {
  return (
    `<details class="ev-tabela"><summary>Ver os números em tabela</summary>` +
    `<div data-mun-hist>${tabelaHistoricoMunicipioHtml(linhas, ordem)}</div>` +
    `</details>`
  );
}

function controles(e: Estado): string {
  return htmlBarraControlesEvolucao({
    nameVisao: "ev-visao",
    visao: e.visao,
    tipos: TIPOS_EVOLUCAO,
    coluna: e.coluna,
  });
}

function montar(el: HTMLElement, c: Ctx): void {
  const estado: Estado = { visao: "anual", coluna: "TOTAL" };
  el.innerHTML =
    `<section class="secao evolucao mun-hist-moderno ${CLASSE_EVOLUCAO_UX}" data-mun-hist-secao>${cabecalhoEvolucaoMunicipio(TITULO)}` +
    controles(estado) +
    `<div class="ev-grafico"><div class="ev-dica" role="status" aria-live="polite" hidden></div></div>` +
    `<div class="ev-stats"></div>` +
    `<div class="ev-tabela-area"></div>` +
    `<p class="nota">Frota registrada em dezembro de cada ano, de 2013 a 2025, e no mês mais recente. ` +
    `“Últimos 12 meses” mostra os recortes mensais disponíveis, de ${esc(mesCurto(c.meta.meses[indicesDaVisao(c.meta.meses, "mensal", c.meta.recortes)[0] ?? 0]!))} a ${esc(mesCurto(c.meta.meses[c.meta.meses.length - 1]!))}. Fonte: SENATRAN.</p></section>`;
  el.removeAttribute("aria-busy");

  const area = el.querySelector<HTMLElement>(".ev-grafico")!;
  const dica = el.querySelector<HTMLElement>(".ev-dica")!;
  let pts: Ponto[] = [];
  /** Linhas com variação vs. período anterior na série cronológica. */
  let linhasBase: LinhaHistoricoMunCsv[] = [];
  let ordem: EstadoOrdemHistoricoMun = { ...ORDEM_PADRAO_HISTORICO_MUNICIPIO };
  const m = c.dados.municipios[c.codigo];
  const serieVisao = () => pontos(c, estado);
  const interacao = ligarInteracaoGrafico(area, {
    dica,
    totalPontos: () => pts.length,
    conteudo: (k) => textoDica(pts, k),
    classesSvg: ["ev-svg"],
    janelaTemporal: {
      totalCompleto: () => serieVisao().length,
      resumoHtml: (j) => {
        const fatia = fatiarPorJanela(serieVisao(), j);
        return htmlResumoVariacaoPeriodo(
          fatia.map((p) => p.mes),
          [{ nome: "", valores: fatia.map((p) => p.valor) }],
        );
      },
      aoMudar: () => desenhar(),
    },
  });

  const redesenharTabela = (manterFoco?: string) => {
    const areaTab = el.querySelector<HTMLElement>("[data-mun-hist]");
    if (areaTab) {
      areaTab.innerHTML = tabelaHistoricoMunicipioHtml(linhasBase, ordem);
    } else {
      el.querySelector(".ev-tabela-area")!.innerHTML =
        envoltorioTabelaHistorico(linhasBase, ordem);
    }
    const sel = el.querySelector<HTMLSelectElement>(".mun-hist-ordem");
    if (sel) sel.value = ordem.coluna;
    if (manterFoco) {
      el.querySelector<HTMLButtonElement>(
        `.mun-hist-ordenar[data-ordem="${manterFoco}"]`,
      )?.focus({ preventScroll: true });
    }
  };

  el.querySelector("[data-mun-historico-csv]")?.addEventListener(
    "click",
    () => {
      if (!m || !linhasBase.length) return;
      baixarCsv(
        nomeArquivoCsvHistoricoMunicipio(slugNome(m.nome), m.uf),
        csvHistoricoMunicipio(
          ordenarLinhasHistoricoMunicipio(linhasBase, ordem),
        ),
      );
    },
  );

  el.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    const b = t?.closest?.(".mun-hist-ordenar");
    if (!b) return;
    const v = b.getAttribute("data-ordem") ?? "";
    if (!ehColunaOrdemHistoricoMun(v)) return;
    ordem = proximaOrdemHistoricoMunicipio(ordem, v);
    redesenharTabela(v);
  });

  el.addEventListener("change", (ev) => {
    const t = ev.target as Element | null;
    if (!t?.classList?.contains("mun-hist-ordem")) return;
    const v = (t as HTMLSelectElement).value;
    if (!ehColunaOrdemHistoricoMun(v)) return;
    ordem = {
      coluna: v,
      crescente: direcaoInicialOrdemHistoricoMun(v),
    };
    redesenharTabela();
  });

  const desenhar = () => {
    // Gráfico em ordem cronológica, recortado pela janela temporal;
    // a tabela/CSV usam a série completa da visão (`ordem` à parte).
    const todos = serieVisao();
    pts = fatiarPorJanela(todos, interacao.janela());
    linhasBase = linhasHistoricoMunicipioCsv(todos);
    const rotulo =
      TIPOS_EVOLUCAO.find((t) => t.coluna === estado.coluna)?.rotulo ?? "";
    const largura = area.clientWidth || 600;
    interacao.esconder();
    area.querySelector(".ev-svg")?.remove();
    area.insertAdjacentHTML(
      "beforeend",
      svgGrafico(
        pts,
        estado,
        largura,
        `Gráfico da evolução de ${rotulo === "Total" ? "todos os veículos" : rotulo.toLowerCase()} em ${c.dados.municipios[c.codigo]?.nome ?? ""}`,
      ),
    );
    interacao.atualizarJanela();
    const detailsAberto =
      el.querySelector<HTMLDetailsElement>(".ev-tabela")?.open ?? false;
    redesenharTabela();
    const details = el.querySelector<HTMLDetailsElement>(".ev-tabela");
    if (details) details.open = detailsAberto;
  };

  const atualizar = () => {
    desenhar();
    el.querySelector(".ev-stats")!.innerHTML = estatisticas(c, estado);
  };

  el.querySelectorAll<HTMLInputElement>('input[name="ev-visao"]').forEach((r) =>
    r.addEventListener("change", () => {
      if (!r.checked) return;
      estado.visao = r.value as VisaoEvolucao;
      desenhar();
    }),
  );
  el.querySelector<HTMLSelectElement>(".ev-coluna")!.addEventListener(
    "change",
    (ev) => {
      estado.coluna = (ev.target as HTMLSelectElement).value;
      atualizar();
    },
  );

  atualizar();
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

/** Carrega a série histórica e preenche a seção, se ainda estiver na página. */
export async function preencherEvolucao(
  raiz: HTMLElement,
  dados: Dados,
  codigo: string,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(
    `.evolucao-cidade[data-evolucao-codigo="${codigo}"]`,
  );
  const m = dados.municipios[codigo];
  if (!el || !m) return;
  try {
    const [meta, nacional, ufArq]: [
      MetaHistorico,
      NacionalHistorico,
      UfHistorico,
    ] = await Promise.all([
      carregarMetaHistorico(),
      carregarNacionalHistorico(),
      carregarUfHistorico(m.uf),
    ]);
    if (!el.isConnected) return;
    const series = seriesDoMunicipio(ufArq, codigo);
    if (!series) {
      el.innerHTML = `<section class="secao"><h2>${TITULO}</h2><p>Sem dados históricos para este município.</p></section>`;
      el.removeAttribute("aria-busy");
      return;
    }
    montar(el, { dados, codigo, uf: m.uf, meta, nacional, series });
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede(TITULO);
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherEvolucao(raiz, dados, codigo));
    }
  }
}
