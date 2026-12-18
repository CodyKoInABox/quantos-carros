/** Seções de marca/modelo da página da cidade (carregadas sob demanda). */

import { baixarCsv, gerarCsv, numeroCsv } from "./csv";
import { eModeloSemInformacao, lerComModeloDoHash } from "./dados-mm";
import type { Dados } from "./dados";
import {
  buscarCatalogoExclusivo,
  exclusivosDoLugar,
  renderizarSecoesExclusivosLugar,
  ROTULO_GRUPO_EXCLUSIVOS,
  tipoExclusivoDaCategoria,
} from "./exclusivos";
import {
  formatarData,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
} from "./format";
import { aplicarFotos, chaveModelo } from "./fotos";
import { esc } from "./html";
import { montarLista } from "./lista";
import { hashMarca, hashModelo, slugNome } from "./rotas";
import type { LinhaLista } from "./lista";
import {
  agruparAnos,
  carregarIndice,
  carregarMunicipioMM,
  carregarUfMM,
  destaquesLocais,
  razaoParticipacao,
  resumirAnos,
  somarPorMarca,
  textoRazao,
} from "./mm";
import type { FrotaLugarMM, IndiceMM, ResumoAnos } from "./mm";
import { linkCompararTopMM } from "./ranking-mm";

const pct1 = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pct2 = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumSignificantDigits: 2,
});
const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function pct(parte: number, total: number): string {
  if (total <= 0) return "–";
  const f = parte / total;
  if (f > 0 && f < 0.0001) return "<0,01%";
  if (f > 0 && f < 0.01) return `${pct2.format(f)}`;
  return pct1.format(f);
}

export function anos(v: number | null): string {
  return v === null ? "–" : `${umaCasa.format(v)} anos`;
}

/** Placeholder síncrono: a seção é preenchida depois que os arquivos chegam. */
export function secaoMarcasModelosPlaceholder(codigo: string): string {
  return (
    `<div class="mm-cidade" data-mm-codigo="${esc(codigo)}" aria-busy="true">` +
    `<section class="secao"><h3>Marcas e modelos</h3>` +
    `<p class="carregando-mm">Carregando marcas e modelos…</p></section></div>`
  );
}

/** Só destacamos modelos com frota nacional relevante (evita nichos com 0,0% no Brasil). */
const MIN_POPULAR = 50_000;

interface Ctx {
  dados: Dados;
  codigo: string;
  indice: IndiceMM;
  cidade: FrotaLugarMM;
  uf: FrotaLugarMM;
  populacao: number;
  anoRef: number;
}

function linkModelo(ind: IndiceMM, id: number): string {
  const m = ind.modelos[id]!;
  const marca = ind.marcas[m.marca]!;
  return (
    '<a href="' +
    hashModelo(marca.slug, m.slug) +
    '">' +
    esc(marca.nome + " " + m.nome) +
    "</a>"
  );
}

function linkMarca(ind: IndiceMM, id: number): string {
  const m = ind.marcas[id]!;
  return '<a href="' + hashMarca(m.slug) + '">' + esc(m.nome) + "</a>";
}

function nomeModelo(ind: IndiceMM, id: number, comMarca = true): string {
  const m = ind.modelos[id]!;
  return comMarca ? `${ind.marcas[m.marca]!.nome} ${m.nome}` : m.nome;
}

function porMil(qtd: number, pop: number): string {
  return pop > 0 ? formatarPorMil((qtd / pop) * 1000) : "–";
}

function barra(v: number, max: number): string {
  return `<td class="barra-celula"><span class="barra" style="width:${max > 0 ? ((v / max) * 100).toFixed(1) : 0}%"></span></td>`;
}

function soma(xs: { qtd: number }[]): number {
  return xs.reduce((a, b) => a + b.qtd, 0);
}

function tagGrupo(ind: IndiceMM, marca: number): string {
  const g = ind.marcas[marca]!.grupo;
  if (g === "reboque") return ` <span class="tag">reboques</span>`;
  if (g === "maquina") return ` <span class="tag">máquinas</span>`;
  return "";
}

function secaoResumo(
  c: Ctx,
  totalCidade: number,
  porMarcaCidade: Map<number, number>,
  resumo: ResumoAnos,
  resumoBr: ResumoAnos,
): string {
  const { indice } = c;
  const [marcaTop, qMarca] = [...porMarcaCidade].sort(
    (a, b) => b[1] - a[1],
  )[0] ?? [-1, 0];
  const modTop = c.cidade.modelos.reduce(
    (a, b) => (b.qtd > a.qtd ? b : a),
    c.cidade.modelos[0]!,
  );
  const totalBr = indice.fonte.total_municipios;
  const ufTotal = soma(c.uf.modelos);
  const ufMap = new Map(c.uf.modelos.map((m) => [m.modelo, m.qtd]));
  const minimo = Math.max(10, Math.round(totalCidade * 0.002));
  const populares = c.cidade.modelos.filter((m) => {
    const mod = indice.modelos[m.modelo]!;
    return mod.grupo === "veiculo" && mod.total >= MIN_POPULAR;
  });
  const dest = destaquesLocais(
    populares,
    totalCidade,
    (id) => indice.modelos[id]!.total,
    totalBr,
    minimo,
    4,
  );
  const frases: string[] = [];
  for (const d of dest) {
    frases.push(
      `<strong>${linkModelo(indice, d.modelo)}</strong> é ${textoRazao(d.razao)} aqui do que no Brasil ` +
        `(${pct(d.qtd, totalCidade)} da frota, contra ${pct(indice.modelos[d.modelo]!.total, totalBr)}).`,
    );
  }
  if (modTop) {
    const rUf = razaoParticipacao(
      modTop.qtd,
      totalCidade,
      ufMap.get(modTop.modelo) ?? 0,
      ufTotal,
    );
    frases.push(
      `O modelo mais comum, <strong>${linkModelo(indice, modTop.modelo)}</strong>, é ${textoRazao(rUf)} aqui do que no estado.`,
    );
  }
  if (resumo.idadeMedia !== null && resumoBr.idadeMedia !== null) {
    const dif = resumo.idadeMedia - resumoBr.idadeMedia;
    const comp =
      Math.abs(dif) < 0.5
        ? "parecida com a do Brasil"
        : dif > 0
          ? `${umaCasa.format(dif)} anos mais velha que a média do Brasil`
          : `${umaCasa.format(-dif)} anos mais nova que a média do Brasil`;
    frases.push(
      `A frota tem em média <strong>${anos(resumo.idadeMedia)}</strong>, ${comp} (${anos(resumoBr.idadeMedia)}).`,
    );
  }
  return (
    `<section class="secao"><h3>Marcas e modelos em resumo</h3>` +
    `<dl class="resumo resumo-4">` +
    `<div><dt>Marca mais comum</dt><dd>${marcaTop >= 0 ? linkMarca(indice, marcaTop) : "–"}<span class="sub">${pct(qMarca, totalCidade)} dos veículos</span></dd></div>` +
    `<div><dt>Modelo mais comum</dt><dd>${modTop ? linkModelo(indice, modTop.modelo) : "–"}<span class="sub">${modTop ? pct(modTop.qtd, totalCidade) : ""} dos veículos</span></dd></div>` +
    `<div><dt>Idade média da frota</dt><dd>${anos(resumo.idadeMedia)}<span class="sub">Brasil: ${anos(resumoBr.idadeMedia)}</span></dd></div>` +
    `<div><dt>Diversidade</dt><dd>${formatarInteiro(c.cidade.modelos.length)} modelos<span class="sub">de ${formatarInteiro(porMarcaCidade.size)} marcas</span></dd></div>` +
    `</dl>` +
    (frases.length
      ? `<ul class="destaques">${frases.map((f) => `<li>${f}</li>`).join("")}</ul>`
      : "") +
    `</section>`
  );
}

// ---------- Ordenação clicável: Marcas / Modelos mais comuns ----------

export type DirecaoOrdemMmMun = "asc" | "desc";

/**
 * Colunas clicáveis das tabelas Marcas/Modelos mais comuns em #/municipio.
 * `idade` só aparece na tabela de modelos.
 */
export type ColunaOrdemMmMun =
  "nome" | "qtd" | "pct" | "porMil" | "idade" | "vsUf" | "vsBr";

export interface EstadoOrdemMmMun {
  coluna: ColunaOrdemMmMun;
  direcao: DirecaoOrdemMmMun;
}

/** Padrão: mais veículos primeiro. */
export const ORDEM_MM_MUN_PADRAO: EstadoOrdemMmMun = {
  coluna: "qtd",
  direcao: "desc",
};

export function ehColunaOrdemMmMun(v: string): v is ColunaOrdemMmMun {
  return (
    v === "nome" ||
    v === "qtd" ||
    v === "pct" ||
    v === "porMil" ||
    v === "idade" ||
    v === "vsUf" ||
    v === "vsBr"
  );
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaMmMun(
  coluna: ColunaOrdemMmMun,
): DirecaoOrdemMmMun {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemMmMun(
  atual: EstadoOrdemMmMun,
  coluna: ColunaOrdemMmMun,
): EstadoOrdemMmMun {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaMmMun(coluna) };
}

/** Linha normalizada das tabelas Top marcas / Top modelos (e do CSV). */
export interface LinhaMmMun {
  /** Id estável no índice MM (desempate). */
  id: number;
  nome: string;
  qtd: number;
  /** Participação na frota local, em %; null se total 0. */
  pct: number | null;
  /** Veículos por 1.000 habitantes; null se população 0. */
  porMil: number | null;
  /** Idade média (só modelos); null se indisponível. */
  idade: number | null;
  /** Razão participação local / estado (`razaoParticipacao`). */
  vsUf: number | null;
  /** Razão participação local / Brasil (`razaoParticipacao`). */
  vsBr: number | null;
}

/**
 * Ordenação estável por coluna. Nulls no fim. Empate: qtd desc, depois id.
 * Não muta a lista original.
 */
export function ordenarMmMun(
  linhas: readonly LinhaMmMun[],
  ordem: EstadoOrdemMmMun,
): LinhaMmMun[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  const desempate = (a: LinhaMmMun, b: LinhaMmMun) =>
    b.qtd - a.qtd || a.id - b.id;
  return [...linhas].sort((a, b) => {
    if (ordem.coluna === "nome") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return fator * c || desempate(a, b);
    }
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (va !== vb) return fator * ((va as number) - (vb as number));
    return desempate(a, b);
  });
}

/**
 * Top marcas (10) e modelos (15) do município. Com `comModelo` (ex.:
 * `?com_modelo=1`), omite `"Sem modelo informado"` nos modelos e no total
 * de referência deles. Marcas usam sempre a frota completa.
 */
export function topsMmMunicipio(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelos: readonly { modelo: number; qtd: number; idade: number | null }[],
  opcoes: { comModelo?: boolean } = {},
): {
  marcas: { id: number; qtd: number }[];
  modelos: { id: number; qtd: number; idade: number | null }[];
  /** Soma da frota local usada no % das marcas. */
  totalMarcas: number;
  /**
   * Soma usada no % dos modelos: com `comModelo`, exclui
   * `"Sem modelo informado"`.
   */
  totalModelos: number;
  /** Mapa marca→qtd (frota completa) para exclusivos / resumo. */
  mapaPorMarca: Map<number, number>;
  /** Quantidade total de marcas / modelos (para "ver todas"). */
  nMarcas: number;
  nModelos: number;
} {
  const porQtd = (a: { qtd: number }, b: { qtd: number }) => b.qtd - a.qtd;
  let modelosVis = [...modelos];
  if (opcoes.comModelo)
    modelosVis = modelos.filter(
      (m) => !eModeloSemInformacao(indice.modelos[m.modelo]!),
    );
  const mapaPorMarca = somarPorMarca([...modelos], indice);
  const totalMarcas = modelos.reduce((a, m) => a + m.qtd, 0);
  const totalModelos = modelosVis.reduce((a, m) => a + m.qtd, 0);
  const marcasOrdenadas = [...mapaPorMarca]
    .map(([id, qtd]) => ({ id, qtd }))
    .sort(porQtd);
  const modelosOrdenados = modelosVis
    .map((m) => ({ id: m.modelo, qtd: m.qtd, idade: m.idade }))
    .sort(porQtd);
  return {
    marcas: marcasOrdenadas.slice(0, 10),
    modelos: modelosOrdenados.slice(0, 15),
    totalMarcas,
    totalModelos,
    mapaPorMarca,
    nMarcas: marcasOrdenadas.length,
    nModelos: modelosOrdenados.length,
  };
}

/** Linhas prontas para ordenar / CSV das tabelas Top marcas e Top modelos. */
export function linhasMmMun(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  tipo: "marca" | "modelo",
  itens: readonly { id: number; qtd: number; idade?: number | null }[],
  total: number,
  totalBr: number,
  populacao: number,
  refUf: ReadonlyMap<number, number>,
  totalUf: number,
): LinhaMmMun[] {
  return itens.map((l) => {
    let nome: string;
    let refBr: number;
    if (tipo === "marca") {
      const m = indice.marcas[l.id]!;
      nome = m.nome;
      refBr = m.total;
    } else {
      const m = indice.modelos[l.id]!;
      nome = `${indice.marcas[m.marca]!.nome} ${m.nome}`;
      refBr = m.total;
    }
    return {
      id: l.id,
      nome,
      qtd: l.qtd,
      pct: total > 0 ? (l.qtd / total) * 100 : null,
      porMil: populacao > 0 ? (l.qtd / populacao) * 1000 : null,
      idade: tipo === "modelo" ? (l.idade ?? null) : null,
      vsUf: razaoParticipacao(l.qtd, total, refUf.get(l.id) ?? 0, totalUf),
      vsBr: razaoParticipacao(l.qtd, total, refBr, totalBr),
    };
  });
}

/** Top marcas ou modelos do município (respeita a ordem recebida / ativa). */
export function csvMmMun(
  tipo: "marca" | "modelo",
  itens: readonly LinhaMmMun[],
): string {
  if (tipo === "marca") {
    return gerarCsv(
      [
        "Marca",
        "Quantidade",
        "% da frota",
        "Por 1.000 hab.",
        "vs. estado",
        "vs. Brasil",
      ],
      itens.map((l) => [
        l.nome,
        l.qtd,
        numeroCsv(l.pct, 1),
        numeroCsv(l.porMil, 1),
        numeroCsv(l.vsUf, 2),
        numeroCsv(l.vsBr, 2),
      ]),
    );
  }
  return gerarCsv(
    [
      "Modelo",
      "Quantidade",
      "% da frota",
      "Por 1.000 hab.",
      "Idade média",
      "vs. estado",
      "vs. Brasil",
    ],
    itens.map((l) => [
      l.nome,
      l.qtd,
      numeroCsv(l.pct, 1),
      numeroCsv(l.porMil, 1),
      numeroCsv(l.idade, 1),
      numeroCsv(l.vsUf, 2),
      numeroCsv(l.vsBr, 2),
    ]),
  );
}

/**
 * Nome do arquivo CSV de marcas/modelos do município.
 * Com `comModelo`, acrescenta `-com-modelo` (ex.: filtro `?com_modelo=1`).
 */
export function nomeArquivoCsvMmMun(
  slug: string,
  uf: string,
  tipo: "marca" | "modelo",
  opcoes: { comModelo?: boolean } = {},
): string {
  const mm = tipo === "marca" ? "marcas" : "modelos";
  const sufixo = opcoes.comModelo ? "-com-modelo" : "";
  return (
    "quantos-carros-" +
    slug +
    "-" +
    uf.toLowerCase() +
    "-" +
    mm +
    sufixo +
    ".csv"
  );
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

function botaoOrdemMmMun(
  coluna: ColunaOrdemMmMun,
  atual: EstadoOrdemMmMun,
  rotulo: string,
  dataAttr: string,
  numerico = true,
): string {
  const ativo = atual.coluna === coluna;
  const aria = ativo
    ? atual.direcao === "asc"
      ? "ascending"
      : "descending"
    : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar${numerico ? "" : " lug-mm-ordenar-nome"}${ativo ? " ativo" : ""}" ${dataAttr}="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.direcao === "asc" ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function topoTabelaMarcas(
  c: Ctx,
  itens: { id: number; qtd: number }[],
  total: number,
  ordem: EstadoOrdemMmMun,
): string {
  const { indice } = c;
  const ufTotal = soma(c.uf.modelos);
  const porMarcaUf = somarPorMarca(c.uf.modelos, indice);
  const totalBr = indice.fonte.total_municipios;
  const linhas = ordenarMmMun(
    linhasMmMun(
      indice,
      "marca",
      itens,
      total,
      totalBr,
      c.populacao,
      porMarcaUf,
      ufTotal,
    ),
    ordem,
  );
  const max = Math.max(0, ...linhas.map((l) => l.qtd));
  const cmp = linkCompararTopMM(
    indice,
    "marca",
    linhas.map((l) => ({ id: l.id })),
  );
  const corpo = linhas
    .map(
      (l, i) =>
        `<tr><th scope="row">${i + 1}. ${linkMarca(indice, l.id)}${tagGrupo(indice, l.id)}</th>` +
        `<td class="num">${formatarInteiro(l.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(l.qtd, total)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${porMil(l.qtd, c.populacao)}</td>` +
        `<td class="num" data-rotulo="vs. estado">${textoRazao(l.vsUf)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(l.vsBr)}</td>` +
        barra(l.qtd, max) +
        `</tr>`,
    )
    .join("");
  return (
    `<div class="mm-subcabecalho"><h3>Marcas mais comuns</h3>` +
    (cmp
      ? `<a class="cmp-link-cidade" data-mun-mm-comparar="marca" href="${esc(cmp.href)}">Comparar top ${cmp.n}</a>`
      : `<a class="cmp-link-cidade" data-mun-mm-comparar="marca" hidden href="#"></a>`) +
    (itens.length ? botaoCsvTabela("data-mun-marcas-csv") : "") +
    `</div>` +
    `<div class="tabela-rolagem" data-mun-mm-tabela="marca"><table class="tabela tabela-cartoes"><thead><tr>` +
    botaoOrdemMmMun("nome", ordem, "Marca", "data-mun-marca-ordem", false) +
    botaoOrdemMmMun("qtd", ordem, "Quantidade", "data-mun-marca-ordem") +
    botaoOrdemMmMun("pct", ordem, "% da frota", "data-mun-marca-ordem") +
    botaoOrdemMmMun("porMil", ordem, "Por 1.000 hab.", "data-mun-marca-ordem") +
    botaoOrdemMmMun("vsUf", ordem, "vs. estado", "data-mun-marca-ordem") +
    botaoOrdemMmMun("vsBr", ordem, "vs. Brasil", "data-mun-marca-ordem") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead><tbody>${corpo}</tbody></table></div>`
  );
}

function secaoMarcas(
  c: Ctx,
  itens: { id: number; qtd: number }[],
  total: number,
  nMarcas: number,
  ordem: EstadoOrdemMmMun = ORDEM_MM_MUN_PADRAO,
): string {
  return (
    `<section class="secao" data-mun-mm-marcas><div data-mun-mm-marcas-topo>` +
    topoTabelaMarcas(c, itens, total, ordem) +
    `</div>` +
    `<p class="nota">"vs. estado" e "vs. Brasil" comparam a participação da marca na frota daqui com a do estado e a do país. Clique no título de uma coluna para ordenar (de novo para inverter).</p>` +
    (nMarcas > 10
      ? `<details class="lista-completa" data-lista="marcas"><summary>Ver todas as ${formatarInteiro(nMarcas)} marcas</summary><div class="lista-corpo"></div></details>`
      : "") +
    `</section>`
  );
}

/** Marcas do catálogo de exclusivos presentes na cidade (sem request extra). */
function secaoExclusivosLugar(
  indice: IndiceMM,
  porMarca: ReadonlyMap<number, number>,
): string {
  return renderizarSecoesExclusivosLugar(exclusivosDoLugar(indice, porMarca), {
    lugar: "na cidade",
    complemento: "neste município",
  });
}

function topoTabelaModelos(
  c: Ctx,
  itens: { id: number; qtd: number; idade: number | null }[],
  total: number,
  ordem: EstadoOrdemMmMun,
): string {
  const { indice } = c;
  const totalBr = indice.fonte.total_municipios;
  const ufTotal = soma(c.uf.modelos);
  const ufMap = new Map(c.uf.modelos.map((m) => [m.modelo, m.qtd]));
  const linhas = ordenarMmMun(
    linhasMmMun(
      indice,
      "modelo",
      itens,
      total,
      totalBr,
      c.populacao,
      ufMap,
      ufTotal,
    ),
    ordem,
  );
  const max = Math.max(0, ...linhas.map((l) => l.qtd));
  const cmp = linkCompararTopMM(
    indice,
    "modelo",
    linhas.map((l) => ({ id: l.id })),
  );
  const corpo = linhas
    .map(
      (l, i) =>
        `<tr><th scope="row">${i + 1}. <span data-foto-mini="${chaveModelo(indice, l.id)}"></span>${linkModelo(indice, l.id)}</th>` +
        `<td class="num">${formatarInteiro(l.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(l.qtd, total)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${porMil(l.qtd, c.populacao)}</td>` +
        `<td class="num" data-rotulo="Idade média">${anos(l.idade)}</td>` +
        `<td class="num" data-rotulo="vs. estado">${textoRazao(l.vsUf)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(l.vsBr)}</td>` +
        barra(l.qtd, max) +
        `</tr>`,
    )
    .join("");
  return (
    `<div class="mm-subcabecalho"><h3>Modelos mais comuns</h3>` +
    (cmp
      ? `<a class="cmp-link-cidade" data-mun-mm-comparar="modelo" href="${esc(cmp.href)}">Comparar top ${cmp.n}</a>`
      : `<a class="cmp-link-cidade" data-mun-mm-comparar="modelo" hidden href="#"></a>`) +
    (itens.length ? botaoCsvTabela("data-mun-modelos-csv") : "") +
    `</div>` +
    `<div class="tabela-rolagem" data-mun-mm-tabela="modelo"><table class="tabela tabela-cartoes"><thead><tr>` +
    botaoOrdemMmMun("nome", ordem, "Modelo", "data-mun-modelo-ordem", false) +
    botaoOrdemMmMun("qtd", ordem, "Quantidade", "data-mun-modelo-ordem") +
    botaoOrdemMmMun("pct", ordem, "% da frota", "data-mun-modelo-ordem") +
    botaoOrdemMmMun(
      "porMil",
      ordem,
      "Por 1.000 hab.",
      "data-mun-modelo-ordem",
    ) +
    botaoOrdemMmMun("idade", ordem, "Idade média", "data-mun-modelo-ordem") +
    botaoOrdemMmMun("vsUf", ordem, "vs. estado", "data-mun-modelo-ordem") +
    botaoOrdemMmMun("vsBr", ordem, "vs. Brasil", "data-mun-modelo-ordem") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead><tbody>${corpo}</tbody></table></div>`
  );
}

function secaoModelos(
  c: Ctx,
  itens: { id: number; qtd: number; idade: number | null }[],
  total: number,
  nModelos: number,
  ordem: EstadoOrdemMmMun = ORDEM_MM_MUN_PADRAO,
  comModelo = false,
): string {
  return (
    `<section class="secao" data-mun-mm-modelos><div data-mun-mm-modelos-topo>` +
    topoTabelaModelos(c, itens, total, ordem) +
    `</div>` +
    `<p class="nota">Modelo agrupa as versões (ex.: "Gol 1.0" e "Gol CL" contam como Gol). Idade média aparece quando há pelo menos ${c.indice.idadeMinima} veículos do modelo na cidade.` +
    (comModelo ? ` Ignorando &quot;Sem modelo informado&quot;.` : "") +
    ` Clique no título de uma coluna para ordenar (de novo para inverter).</p>` +
    (nModelos > 15
      ? `<details class="lista-completa" data-lista="modelos"><summary>Ver todos os ${formatarInteiro(nModelos)} modelos</summary><div class="lista-corpo"></div></details>`
      : "") +
    `</section>`
  );
}

function secaoIdade(
  c: Ctx,
  resumo: ResumoAnos,
  resumoUf: ResumoAnos,
  resumoBr: ResumoAnos,
): string {
  if (!c.cidade.anos) return "";
  const faixas = agruparAnos(c.cidade.anos, 5);
  const total = resumo.total;
  const max = Math.max(...faixas.map((f) => f.qtd));
  const nomeFaixa = (de: number, ate: number) =>
    de <= 1950
      ? `até ${ate}`
      : ate >= c.anoRef
        ? `${de} a ${c.anoRef}`
        : `${de} a ${ate}`;
  const linhas = faixas
    .map(
      (f) =>
        `<tr><th scope="row">${nomeFaixa(f.de, f.ate)}</th><td class="num">${formatarInteiro(f.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(f.qtd, total)}</td>${barra(f.qtd, max)}</tr>`,
    )
    .join("");
  const comp = (rot: string, r: ResumoAnos) =>
    `<tr><th scope="row">${rot}</th><td class="num">${anos(r.idadeMedia)}</td>` +
    `<td class="num" data-rotulo="Até 5 anos">${pct1.format(r.ate5)}</td>` +
    `<td class="num" data-rotulo="Mais de 20 anos">${pct1.format(r.mais20)}</td></tr>`;
  return (
    `<section class="secao"><h3>Idade da frota</h3>` +
    `<p>Ano de fabricação mais comum: <strong>${resumo.anoMaisComum ?? "–"}</strong>. Metade dos veículos tem até <strong>${resumo.idadeMediana ?? "–"} anos</strong>.` +
    ` ${pct1.format(resumo.ate5)} têm até 5 anos e ${pct1.format(resumo.mais20)} têm mais de 20.</p>` +
    `<div class="pagina-colunas"><div><div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Ano de fabricação</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr></thead>` +
    `<tbody>${linhas}</tbody></table></div></div>` +
    `<div><div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Comparação</th><th scope="col" class="num">Idade média</th><th scope="col" class="num">Até 5 anos</th><th scope="col" class="num">Mais de 20 anos</th></tr></thead>` +
    `<tbody>${comp("Município", resumo)}${comp(`Estado (${esc(c.dados.municipios[c.codigo]!.uf)})`, resumoUf)}${comp("Brasil", resumoBr)}</tbody></table></div>` +
    `<p class="nota">Idade = ${c.anoRef} − ano de fabricação. ${formatarInteiro(c.cidade.semAno)} veículo(s) sem ano informado ficam de fora. O RENAVAM inclui veículos antigos que seguem registrados mesmo fora de circulação, o que puxa a idade para cima.</p></div></div>` +
    `</section>`
  );
}

function notaFonte(c: Ctx, totalCidade: number): string {
  const f = c.indice.fonte;
  const tipo = c.dados.frota.municipios[c.codigo];
  const iTotal = c.dados.frota.colunas.indexOf("TOTAL");
  const totalTipo = tipo ? (tipo[iTotal] ?? 0) : 0;
  const mod = f.modificado_utc
    ? `, publicado em ${formatarData(f.modificado_utc + "Z")}`
    : "";
  return (
    `<p class="nota mm-fonte">Marcas e modelos: <a href="${esc(f.pagina)}" rel="noopener">RENAVAM – frota por município, marca/modelo e ano de fabricação</a>, ` +
    `${esc(formatarMes(c.indice.mes))}${mod}. Esse arquivo soma ${formatarInteiro(totalCidade)} veículos aqui ` +
    `(a frota por tipo, acima, soma ${formatarInteiro(totalTipo)}); as porcentagens desta parte usam o total do arquivo de marca/modelo. ` +
    `O arquivo não informa o tipo de veículo, por isso marcas e modelos não podem ser filtrados por tipo.</p>`
  );
}

/** Grupo do filtro de lista: Carros exclusivos / Motos exclusivas (ou vazio). */
function grupoExclusivoDaMarca(slug: string): string | undefined {
  const cat = buscarCatalogoExclusivo(slug);
  if (!cat) return undefined;
  return ROTULO_GRUPO_EXCLUSIVOS[tipoExclusivoDaCategoria(cat.categoria)];
}

/** Linhas da lista completa de marcas; `grupo` separa carros/motos exclusivos. */
export function linhasMarcas(
  indice: IndiceMM,
  totalCidade: number,
  porMarcaCidade: Map<number, number>,
): LinhaLista[] {
  const totalBr = indice.fonte.total_municipios;
  return [...porMarcaCidade].map(([marca, q]) => {
    const m = indice.marcas[marca]!;
    const r = razaoParticipacao(q, totalCidade, m.total, totalBr) ?? 0;
    const grupo = grupoExclusivoDaMarca(m.slug);
    return {
      busca: m.nome,
      ordem: { qtd: q, nome: m.nome, razao: r },
      destaque: grupo != null,
      grupo,
      html:
        `<tr><th scope="row">${linkMarca(indice, marca)}${tagGrupo(indice, marca)}</th><td class="num">${formatarInteiro(q)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(q, totalCidade)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(r)}</td></tr>`,
    };
  });
}

/** Linhas da lista completa de modelos; `grupo` pela marca no catálogo. */
export function linhasModelos(
  indice: IndiceMM,
  cidade: FrotaLugarMM,
  totalCidade: number,
): LinhaLista[] {
  const totalBr = indice.fonte.total_municipios;
  return cidade.modelos.map((m) => {
    const r =
      razaoParticipacao(
        m.qtd,
        totalCidade,
        indice.modelos[m.modelo]!.total,
        totalBr,
      ) ?? 0;
    const nome = nomeModelo(indice, m.modelo);
    const marca = indice.marcas[indice.modelos[m.modelo]!.marca]!;
    const grupo = grupoExclusivoDaMarca(marca.slug);
    return {
      busca: nome,
      ordem: { qtd: m.qtd, nome, razao: r, idade: m.idade ?? -1 },
      destaque: grupo != null,
      grupo,
      html:
        `<tr><th scope="row"><span data-foto-mini="${chaveModelo(indice, m.modelo)}"></span>${linkModelo(indice, m.modelo)}</th><td class="num">${formatarInteiro(m.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(m.qtd, totalCidade)}</td>` +
        `<td class="num" data-rotulo="Idade média">${anos(m.idade)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(r)}</td></tr>`,
    };
  });
}

function ligarListas(
  el: HTMLElement,
  c: Ctx,
  totalMarcas: number,
  totalModelos: number,
  porMarcaCidade: Map<number, number>,
  cidadeModelos: FrotaLugarMM,
): void {
  for (const det of el.querySelectorAll<HTMLDetailsElement>(
    "details.lista-completa",
  )) {
    det.addEventListener("toggle", () => {
      if (!det.open || det.dataset.montada) return;
      det.dataset.montada = "1";
      const corpo = det.querySelector<HTMLElement>(".lista-corpo")!;
      if (det.dataset.lista === "marcas") {
        const linhas = linhasMarcas(c.indice, totalMarcas, porMarcaCidade);
        montarLista(corpo, linhas, {
          id: "lista-marcas",
          rotuloBusca: "Buscar marca",
          cabecalho: `<tr><th scope="col">Marca</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th><th scope="col" class="num">vs. Brasil</th></tr>`,
          ordens: [
            { chave: "qtd", rotulo: "Quantidade" },
            { chave: "nome", rotulo: "Nome (A–Z)", crescente: true },
            { chave: "razao", rotulo: "Mais comum que no Brasil" },
          ],
          ...(linhas.some((l) => l.grupo)
            ? {
                filtroGrupo: {
                  rotulo: "Exclusivas",
                  todos: "Todas as marcas",
                },
              }
            : {}),
        });
      } else {
        const linhas = linhasModelos(c.indice, cidadeModelos, totalModelos);
        montarLista(corpo, linhas, {
          id: "lista-modelos",
          rotuloBusca: "Buscar modelo ou marca",
          cabecalho: `<tr><th scope="col">Modelo</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th><th scope="col" class="num">Idade média</th><th scope="col" class="num">vs. Brasil</th></tr>`,
          ordens: [
            { chave: "qtd", rotulo: "Quantidade" },
            { chave: "nome", rotulo: "Nome (A–Z)", crescente: true },
            { chave: "idade", rotulo: "Mais velhos" },
            { chave: "razao", rotulo: "Mais comum que no Brasil" },
          ],
          ...(linhas.some((l) => l.grupo)
            ? {
                filtroGrupo: {
                  rotulo: "Exclusivas",
                  todos: "Todos os modelos",
                },
              }
            : {}),
        });
      }
    });
  }
}

function ligarOrdenacaoMm(
  el: HTMLElement,
  c: Ctx,
  tops: ReturnType<typeof topsMmMunicipio>,
  comModelo: boolean,
  slug: string,
  uf: string,
): void {
  let ordemMarcas: EstadoOrdemMmMun = { ...ORDEM_MM_MUN_PADRAO };
  let ordemModelos: EstadoOrdemMmMun = { ...ORDEM_MM_MUN_PADRAO };
  const totalBr = c.indice.fonte.total_municipios;
  const ufTotal = soma(c.uf.modelos);
  const porMarcaUf = somarPorMarca(c.uf.modelos, c.indice);
  const ufMap = new Map(c.uf.modelos.map((m) => [m.modelo, m.qtd]));

  const redesenhar = (
    tipo: "marca" | "modelo",
    manterFoco?: ColunaOrdemMmMun,
  ) => {
    if (tipo === "marca") {
      const topo = el.querySelector<HTMLElement>("[data-mun-mm-marcas-topo]");
      if (topo)
        topo.innerHTML = topoTabelaMarcas(
          c,
          tops.marcas,
          tops.totalMarcas,
          ordemMarcas,
        );
    } else {
      const topo = el.querySelector<HTMLElement>("[data-mun-mm-modelos-topo]");
      if (topo)
        topo.innerHTML = topoTabelaModelos(
          c,
          tops.modelos,
          tops.totalModelos,
          ordemModelos,
        );
    }
    if (manterFoco) {
      const attr =
        tipo === "marca" ? "data-mun-marca-ordem" : "data-mun-modelo-ordem";
      el.querySelector<HTMLButtonElement>(`[${attr}="${manterFoco}"]`)?.focus({
        preventScroll: true,
      });
    }
    void aplicarFotos(el);
  };

  const baixarMm = (tipo: "marca" | "modelo") => {
    const itens = tipo === "marca" ? tops.marcas : tops.modelos;
    if (!itens.length) return;
    const total = tipo === "marca" ? tops.totalMarcas : tops.totalModelos;
    const ordem = tipo === "marca" ? ordemMarcas : ordemModelos;
    const refUf = tipo === "marca" ? porMarcaUf : ufMap;
    baixarCsv(
      nomeArquivoCsvMmMun(slug, uf, tipo, { comModelo }),
      csvMmMun(
        tipo,
        ordenarMmMun(
          linhasMmMun(
            c.indice,
            tipo,
            itens,
            total,
            totalBr,
            c.populacao,
            refUf,
            ufTotal,
          ),
          ordem,
        ),
      ),
    );
  };

  el.addEventListener("click", (ev) => {
    const t = (ev.target as Element | null)?.closest?.(
      "[data-mun-marcas-csv], [data-mun-modelos-csv], [data-mun-marca-ordem], [data-mun-modelo-ordem]",
    );
    if (!t || !el.contains(t)) return;
    if (t.matches("[data-mun-marcas-csv]")) {
      baixarMm("marca");
      return;
    }
    if (t.matches("[data-mun-modelos-csv]")) {
      baixarMm("modelo");
      return;
    }
    const colMarca = t.getAttribute("data-mun-marca-ordem") ?? "";
    if (ehColunaOrdemMmMun(colMarca)) {
      ordemMarcas = proximaOrdemMmMun(ordemMarcas, colMarca);
      redesenhar("marca", colMarca);
      return;
    }
    const colModelo = t.getAttribute("data-mun-modelo-ordem") ?? "";
    if (ehColunaOrdemMmMun(colModelo)) {
      ordemModelos = proximaOrdemMmMun(ordemModelos, colModelo);
      redesenhar("modelo", colModelo);
    }
  });
}

/** Carrega os arquivos e preenche o placeholder, se ele ainda estiver na página. */
export async function preencherMarcasModelos(
  raiz: HTMLElement,
  dados: Dados,
  codigo: string,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(
    `.mm-cidade[data-mm-codigo="${codigo}"]`,
  );
  if (!el) return;
  const m = dados.municipios[codigo]!;
  try {
    const indice = await carregarIndice();
    const [cidade, uf] = await Promise.all([
      carregarMunicipioMM(indice, m.uf, codigo),
      carregarUfMM(indice, m.uf),
    ]);
    if (!el.isConnected) return;
    if (!cidade || !cidade.modelos.length) {
      el.innerHTML = `<section class="secao"><h3>Marcas e modelos</h3><p>Sem dados de marca/modelo para este município.</p></section>`;
      el.removeAttribute("aria-busy");
      return;
    }
    const anoRef = Number(indice.mes.slice(0, 4));
    const c: Ctx = {
      dados,
      codigo,
      indice,
      cidade,
      uf,
      populacao: m.populacao,
      anoRef,
    };
    const comModelo = lerComModeloDoHash(window.location.hash);
    const tops = topsMmMunicipio(indice, cidade.modelos, { comModelo });
    const resumo = resumirAnos(cidade.anos, anoRef);
    const resumoUf = resumirAnos(uf.anos, anoRef);
    const resumoBr = resumirAnos(indice.anos, anoRef);
    const cidadeModelosLista: FrotaLugarMM = comModelo
      ? {
          ...cidade,
          modelos: cidade.modelos.filter(
            (mod) => !eModeloSemInformacao(indice.modelos[mod.modelo]!),
          ),
        }
      : cidade;
    el.innerHTML =
      secaoResumo(c, tops.totalMarcas, tops.mapaPorMarca, resumo, resumoBr) +
      secaoMarcas(c, tops.marcas, tops.totalMarcas, tops.nMarcas) +
      secaoExclusivosLugar(indice, tops.mapaPorMarca) +
      secaoModelos(
        c,
        tops.modelos,
        tops.totalModelos,
        tops.nModelos,
        ORDEM_MM_MUN_PADRAO,
        comModelo,
      ) +
      secaoIdade(c, resumo, resumoUf, resumoBr) +
      notaFonte(c, tops.totalMarcas);
    el.removeAttribute("aria-busy");
    ligarListas(
      el,
      c,
      tops.totalMarcas,
      tops.totalModelos,
      tops.mapaPorMarca,
      cidadeModelosLista,
    );
    ligarOrdenacaoMm(el, c, tops, comModelo, slugNome(m.nome), m.uf);
    void aplicarFotos(el);
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = `<section class="secao"><h3>Marcas e modelos</h3><p>Não foi possível carregar marcas e modelos. Tente recarregar a página.</p></section>`;
      el.removeAttribute("aria-busy");
    }
  }
}
