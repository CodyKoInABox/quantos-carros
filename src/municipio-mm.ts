/** Seções de marca/modelo da página da cidade (carregadas sob demanda). */

import { normalizar } from "./busca";
import { baixarCsv, gerarCsv, numeroCsv } from "./csv";
import { eModeloSemInformacao, lerComModeloDoHash } from "./dados-mm";
import type { Dados } from "./dados";
import {
  buscarCatalogoExclusivo,
  montarExclusivos,
  ROTULO_GRUPO_EXCLUSIVOS,
  tipoExclusivoDaCategoria,
} from "./exclusivos";
import { rankingCidadesExclusivos } from "./exclusivos-cidades-ranking";
import {
  aplicarPosicoesRankingExclusivosMunicipio,
  calcularPosicaoRankingExclusivosMunicipio,
  htmlExclusivosMunicipio,
  ligarExclusivosMunicipio,
  rankingExclusivosMunicipio,
  somarUnidadesExclusivosMunicipio,
  type PosicoesRankingExclusivosMunicipio,
} from "./municipio-exclusivos";
import {
  formatarContagem,
  formatarData,
  formatarInteiro,
  formatarMes,
  formatarPct,
  formatarPorMil,
} from "./format";
import { aplicarFotos, chaveModelo } from "./fotos";
import { ligarErroRede, markupSecaoErroRede } from "./erro-rede";
import { esc } from "./html";
import { montarLista } from "./lista";
import {
  aplicarOrdEmParams,
  formatarOrdUrl,
  lerOrdDoHash,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import { hashMarca, hashModelo, slugNome } from "./rotas";
import type { LinhaLista } from "./lista";
import {
  agruparAnos,
  carregarIndice,
  carregarMarca,
  carregarMunicipioMM,
  carregarUfMM,
  destaquesLocais,
  razaoParticipacao,
  resumirAnos,
  somarPorMarca,
  textoRazao,
} from "./mm";
import type { ArquivoMarca, FrotaLugarMM, IndiceMM, ResumoAnos } from "./mm";
import { linkCompararTopMM } from "./ranking-mm";
import { renderizarSkeletonLista } from "./skeleton";
import "./municipio-mm-moderno.css";

/** Quantidade exibida nas tabelas "mais comuns" sem filtro ativo. */
export const TOP_MARCAS_MUN = 10;
export const TOP_MODELOS_MUN = 15;

/** Limite da busca textual na URL (mesmo teto de destaques / rankings). */
export const MAX_BUSCA_MM_MUN = 80;

/** Buscas independentes das tabelas Marcas e Modelos em `#/municipio`. */
export type BuscasMmMun = { qMarcas: string; qModelos: string };

/** Query params de ordenação (duas tabelas visíveis ao mesmo tempo). */
export const PARAM_ORD_MARCAS = "ord_marcas";
export const PARAM_ORD_MODELOS = "ord_modelos";

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * O hash é `#/municipio/<ibge>`? Ignora query
 * (`?q_marcas=`, `?q_modelos=`, `?ord_marcas=`, `?ord_modelos=`,
 * `?com_modelo=1`, …).
 */
export function ehRotaMunicipioMm(hash: string): boolean {
  return /^#\/municipio\/\d{7}(?:-[a-z0-9-]*)?\/?$/i.test(partesHash(hash)[0]);
}

/**
 * Lê as buscas textuais do hash (`?q_marcas=` e `?q_modelos=`). Trim de
 * espaços; vazias quando ausentes ou só whitespace. Fora de `#/municipio`,
 * devolve strings vazias. Dois params separados porque as duas tabelas
 * ficam visíveis ao mesmo tempo (desktop) e não podem colidir num `?q=` único.
 */
export function lerBuscasMmMun(hash: string): BuscasMmMun {
  if (!ehRotaMunicipioMm(hash)) return { qMarcas: "", qModelos: "" };
  const p = new URLSearchParams(partesHash(hash)[1]);
  return {
    qMarcas: (p.get("q_marcas") ?? "").trim().slice(0, MAX_BUSCA_MM_MUN),
    qModelos: (p.get("q_modelos") ?? "").trim().slice(0, MAX_BUSCA_MM_MUN),
  };
}

/**
 * Hash canônico de `#/municipio/<ibge>` com buscas opcionais (`?q_marcas=` /
 * `?q_modelos=` omitidos quando vazios após trim) e ordenações opcionais
 * (`?ord_marcas=` / `?ord_modelos=`). Preserva os demais query params de
 * `hashAtual` quando ele também for `#/municipio` (ex.: `?com_modelo=1`).
 * Usa o path de `hashAtual` (incluindo slug) quando disponível; senão
 * `fallbackPath` (ex.: `#/municipio/<ibge>-<slug>`). Com `ord.marcas` /
 * `ord.modelos` indefinidos, mantém o valor já presente; `string` define;
 * `null` remove.
 */
export function hashMmMun(
  buscas: BuscasMmMun,
  hashAtual: string = "",
  fallbackPath: string = "",
  ord?: { marcas?: string | null; modelos?: string | null },
): string {
  const pathAtual = partesHash(hashAtual)[0].replace(/\/$/, "");
  const pathFallback = partesHash(fallbackPath)[0].replace(/\/$/, "");
  const mesmaRota = ehRotaMunicipioMm(hashAtual);
  const base = mesmaRota
    ? pathAtual
    : ehRotaMunicipioMm(fallbackPath)
      ? pathFallback
      : pathFallback || pathAtual;
  const p = new URLSearchParams(mesmaRota ? partesHash(hashAtual)[1] : "");
  const qMarcas = buscas.qMarcas.trim().slice(0, MAX_BUSCA_MM_MUN);
  const qModelos = buscas.qModelos.trim().slice(0, MAX_BUSCA_MM_MUN);
  if (qMarcas) p.set("q_marcas", qMarcas);
  else p.delete("q_marcas");
  if (qModelos) p.set("q_modelos", qModelos);
  else p.delete("q_modelos");
  aplicarOrdEmParams(p, ord?.marcas, PARAM_ORD_MARCAS);
  aplicarOrdEmParams(p, ord?.modelos, PARAM_ORD_MODELOS);
  const qs = p.toString().replace(/\+/g, "%20");
  return base + (qs ? "?" + qs : "");
}

/**
 * Atualiza o hash de `#/municipio` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 * `deps.ordMarcas` / `deps.ordModelos` atualizam os params (`string` | `null`);
 * omitidos preservam o valor atual da URL.
 */
export function sincronizarUrlMmMun(
  buscas: BuscasMmMun,
  deps: {
    hashAtual?: string;
    replaceState?: (data: unknown, unused: string, url: string) => void;
    ordMarcas?: string | null;
    ordModelos?: string | null;
  } = {},
): string {
  const hashAtual =
    deps.hashAtual ?? (typeof location !== "undefined" ? location.hash : "");
  const replaceState =
    deps.replaceState ??
    ((data, unused, url) => {
      history.replaceState(data, unused, url);
    });
  const novo = hashMmMun(buscas, hashAtual, "", {
    marcas: deps.ordMarcas,
    modelos: deps.ordModelos,
  });
  if (novo !== hashAtual) replaceState(null, "", novo);
  return novo;
}

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Participação `parte/total` em pt-BR (1 casa).
 * Delega a `formatarPct` (piso `< 0,1%` para fatias positivas minúsculas;
 * zero real → `0,0%`).
 */
export function pct(parte: number, total: number): string {
  if (total <= 0) return "–";
  return formatarPct((parte / total) * 100, 1);
}

export function anos(v: number | null): string {
  return v === null ? "–" : `${umaCasa.format(v)} anos`;
}

/**
 * Nota da idade da frota sobre veículos sem ano informado.
 * Concordância real: "1 veículo … fica" / "N veículos … ficam".
 */
export function notaVeiculosSemAnoIdade(semAno: number): string {
  const contagem = formatarContagem(semAno, "veículo", "veículos");
  const verbo = semAno === 1 ? "fica" : "ficam";
  return `${contagem} sem ano informado ${verbo} de fora.`;
}

/** Placeholder síncrono: a seção é preenchida depois que os arquivos chegam. */
export function secaoMarcasModelosPlaceholder(codigo: string): string {
  return (
    `<div class="mm-cidade mm-cidade-moderno" data-mm-codigo="${esc(codigo)}" aria-busy="true">` +
    `<section class="secao"><h2 class="mun-titulo-interno">Marcas e modelos</h2>` +
    renderizarSkeletonLista(6) +
    `</section></div>`
  );
}

/**
 * Nota secundária recolhida (divulgação progressiva): ordenação / CSV /
 * `?com_modelo=1` ficam sob demanda, sem empilhar texto sob a tabela.
 */
export function htmlNotaMmMunRecolhida(
  resumo: string,
  corpoHtml: string,
): string {
  return (
    `<details class="mun-mm-nota-recolhida">` +
    `<summary>${esc(resumo)}</summary>` +
    `<div class="mun-mm-nota-corpo"><p class="nota">${corpoHtml}</p></div>` +
    `</details>`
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
    `<h2 class="mun-secao-titulo">Marcas e modelos</h2>` +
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

/** Ordenações independentes das tabelas Marcas e Modelos em `#/municipio`. */
export type OrdensMmMun = {
  marcas: EstadoOrdemMmMun;
  modelos: EstadoOrdemMmMun;
};

/** Colunas válidas de `?ord_marcas=` (sem `idade`). */
export const COLUNAS_ORD_MM_MUN_MARCAS: readonly ColunaOrdemMmMun[] = [
  "nome",
  "qtd",
  "pct",
  "porMil",
  "vsUf",
  "vsBr",
];

/** Colunas válidas de `?ord_modelos=` (inclui `idade`). */
export const COLUNAS_ORD_MM_MUN_MODELOS: readonly ColunaOrdemMmMun[] = [
  "nome",
  "qtd",
  "pct",
  "porMil",
  "idade",
  "vsUf",
  "vsBr",
];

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
 * Lê as ordenações das tabelas Marcas / Modelos (`?ord_marcas=` /
 * `?ord_modelos=`). Coluna inválida → padrão (qtd desc). Fora de
 * `#/municipio`, devolve o padrão nas duas.
 */
export function lerOrdensMmMun(hash: string): OrdensMmMun {
  if (!ehRotaMunicipioMm(hash)) {
    return {
      marcas: { ...ORDEM_MM_MUN_PADRAO },
      modelos: { ...ORDEM_MM_MUN_PADRAO },
    };
  }
  return {
    marcas: lerOrdDoHash(
      hash,
      COLUNAS_ORD_MM_MUN_MARCAS,
      ORDEM_MM_MUN_PADRAO,
      direcaoPadraoColunaMmMun,
      PARAM_ORD_MARCAS,
    ),
    modelos: lerOrdDoHash(
      hash,
      COLUNAS_ORD_MM_MUN_MODELOS,
      ORDEM_MM_MUN_PADRAO,
      direcaoPadraoColunaMmMun,
      PARAM_ORD_MODELOS,
    ),
  };
}

/** Serializa ordenação de marcas/modelos para `?ord_*=` (null = omitir). */
export function formatarOrdMmMun(
  estado: EstadoOrdUrl<ColunaOrdemMmMun>,
): string | null {
  return formatarOrdUrl(estado, ORDEM_MM_MUN_PADRAO, direcaoPadraoColunaMmMun);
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
 * Filtro instantâneo por nome (tabelas Marcas / Modelos em `#/municipio`).
 * Insensível a maiúsculas e acentos (NFD). Com mais de um termo, cada token
 * precisa aparecer no nome (ex.: `"toyota"`, `"honda cg"`, `"fiat strada"`).
 * Texto vazio = tudo (cópia rasa). Não reordena.
 */
export function filtrarMmMun(
  linhas: readonly LinhaMmMun[],
  consulta: string = "",
): LinhaMmMun[] {
  const q = normalizar(consulta);
  if (!q) return [...linhas];
  const tokens = q.split(" ").filter(Boolean);
  return linhas.filter((l) => {
    const alvo = normalizar(l.nome);
    if (alvo.includes(q)) return true;
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
}

/**
 * Contagem ao vivo das tabelas Marcas / Modelos do município.
 * Com filtro ativo: `"Mostrando X de Y marcas"` / `"… modelos"`; sem matches:
 * mensagem clara; sem filtro: `"Y marcas"` / `"Y modelos"`.
 */
export function textoContagemMmMun(
  filtrados: number,
  total: number,
  filtrando: boolean,
  tipo: "marca" | "modelo",
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  const singular = tipo === "marca" ? "marca" : "modelo";
  const plural = tipo === "marca" ? "marcas" : "modelos";
  if (filtrando && filtrados === 0) {
    const artigo = tipo === "marca" ? "Nenhuma" : "Nenhum";
    return `${artigo} ${singular} corresponde a este filtro`;
  }
  if (filtrando) {
    const rotulo = total === 1 ? singular : plural;
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return n(total) + (total === 1 ? ` ${singular}` : ` ${plural}`);
}

/**
 * Top marcas (10) e modelos (15) do município, mais as listas completas.
 * Com `comModelo` (ex.: `?com_modelo=1`), omite `"Sem modelo informado"` nos
 * modelos e no total de referência deles. Marcas usam sempre a frota completa.
 */
export function topsMmMunicipio(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelos: readonly { modelo: number; qtd: number; idade: number | null }[],
  opcoes: { comModelo?: boolean } = {},
): {
  marcas: { id: number; qtd: number }[];
  modelos: { id: number; qtd: number; idade: number | null }[];
  /** Todas as marcas do município (qtd desc); base do filtro. */
  todasMarcas: { id: number; qtd: number }[];
  /** Todos os modelos visíveis (respeita `comModelo`); base do filtro. */
  todosModelos: { id: number; qtd: number; idade: number | null }[];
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
    marcas: marcasOrdenadas.slice(0, TOP_MARCAS_MUN),
    modelos: modelosOrdenados.slice(0, TOP_MODELOS_MUN),
    todasMarcas: marcasOrdenadas,
    todosModelos: modelosOrdenados,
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
 * Slug seguro/curto da busca textual para nomes de arquivo CSV.
 * Vazio quando a consulta está em branco. Ex.: `"São José"` → `"sao-jose"`.
 */
export function slugBuscaMmMun(consulta: string, maxLen = 40): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/**
 * Nome do arquivo CSV de marcas/modelos do município.
 * Com `comModelo`, acrescenta `-com-modelo` (ex.: filtro `?com_modelo=1`).
 * Com busca (`?q_marcas=` / `?q_modelos=`), acrescenta o slug no final
 * (ex.: `…-marcas-fiat.csv`). Sem busca (omitida/vazia): idêntico ao anterior.
 */
export function nomeArquivoCsvMmMun(
  slug: string,
  uf: string,
  tipo: "marca" | "modelo",
  opcoes: { comModelo?: boolean; busca?: string } = {},
): string {
  const mm = tipo === "marca" ? "marcas" : "modelos";
  const sufixo = opcoes.comModelo ? "-com-modelo" : "";
  const slugBusca = slugBuscaMmMun(opcoes.busca ?? "");
  const sufixoBusca = slugBusca ? `-${slugBusca}` : "";
  return (
    "quantos-carros-" +
    slug +
    "-" +
    uf.toLowerCase() +
    "-" +
    mm +
    sufixo +
    sufixoBusca +
    ".csv"
  );
}

function botaoCsvTabela(attr: string, disabled = false): string {
  return (
    `<button type="button" class="cmp-link-cidade rm-csv" ${attr}` +
    (disabled ? " disabled" : "") +
    ` title="Baixar a lista em CSV (filtro e ordem ativos)">Baixar CSV</button>`
  );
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

/** Opções do seletor mobile (espelha as colunas clicáveis). */
const ORDENS_MM_MUN_MARCA: { valor: ColunaOrdemMmMun; rotulo: string }[] = [
  { valor: "qtd", rotulo: "Quantidade" },
  { valor: "nome", rotulo: "Marca (A–Z)" },
  { valor: "pct", rotulo: "% da frota" },
  { valor: "porMil", rotulo: "Por 1.000 hab." },
  { valor: "vsUf", rotulo: "vs. estado" },
  { valor: "vsBr", rotulo: "vs. Brasil" },
];

const ORDENS_MM_MUN_MODELO: { valor: ColunaOrdemMmMun; rotulo: string }[] = [
  { valor: "qtd", rotulo: "Quantidade" },
  { valor: "nome", rotulo: "Modelo (A–Z)" },
  { valor: "pct", rotulo: "% da frota" },
  { valor: "porMil", rotulo: "Por 1.000 hab." },
  { valor: "idade", rotulo: "Idade média" },
  { valor: "vsUf", rotulo: "vs. estado" },
  { valor: "vsBr", rotulo: "vs. Brasil" },
];

function seletorOrdemMmMun(
  tipo: "marca" | "modelo",
  ordem: EstadoOrdemMmMun,
): string {
  const opcoes = tipo === "marca" ? ORDENS_MM_MUN_MARCA : ORDENS_MM_MUN_MODELO;
  const id = tipo === "marca" ? "mun-marcas-ordem" : "mun-modelos-ordem";
  const aria = tipo === "marca" ? "Ordenar marcas por" : "Ordenar modelos por";
  const dataSel =
    tipo === "marca"
      ? "data-mun-marcas-ordem-sel"
      : "data-mun-modelos-ordem-sel";
  return (
    `<label class="controle br-ordem-seletor mun-mm-ordem-seletor"><span>Ordenar por</span>` +
    `<select id="${id}" ${dataSel} aria-label="${aria}">` +
    opcoes
      .map(
        (o) =>
          `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
      )
      .join("") +
    `</select></label>`
  );
}

function controlesFiltroMmMun(
  tipo: "marca" | "modelo",
  ordem: EstadoOrdemMmMun,
  consulta: string,
  nTotal: number,
  nFiltradas: number,
): string {
  const attrCsv =
    tipo === "marca" ? "data-mun-marcas-csv" : "data-mun-modelos-csv";
  const csvDisabled = nFiltradas === 0;
  if (nTotal <= 1) {
    return nFiltradas > 0
      ? `<div class="lista-controles mun-mm-controles">${botaoCsvTabela(attrCsv)}</div>`
      : "";
  }
  const id = tipo === "marca" ? "mun-marcas-busca" : "mun-modelos-busca";
  const rotulo = tipo === "marca" ? "Filtrar marca" : "Filtrar modelo ou marca";
  const placeholder =
    tipo === "marca" ? "Filtrar marca..." : "Filtrar modelo ou marca...";
  return (
    `<div class="lista-controles mun-mm-controles">` +
    `<label class="sr-only" for="${id}">${esc(rotulo)}</label>` +
    `<input type="search" id="${id}" placeholder="${esc(placeholder)}" aria-label="${esc(rotulo)}" autocomplete="off" value="${esc(consulta)}" />` +
    seletorOrdemMmMun(tipo, ordem) +
    botaoCsvTabela(attrCsv, csvDisabled) +
    `</div>`
  );
}

/**
 * Recorte exibido: com filtro, todas as linhas que casam; sem filtro, o top N.
 * Devolve também as linhas ordenadas completas (filtradas) para o CSV.
 */
function linhasVisiveisMmMun(
  todas: readonly LinhaMmMun[],
  ordem: EstadoOrdemMmMun,
  consulta: string,
  topN: number,
): { visiveis: LinhaMmMun[]; ordenadas: LinhaMmMun[]; filtrando: boolean } {
  const filtrando = Boolean(consulta.trim());
  const filtradas = filtrarMmMun(todas, consulta);
  const ordenadas = ordenarMmMun(filtradas, ordem);
  const visiveis = filtrando ? ordenadas : ordenadas.slice(0, topN);
  return { visiveis, ordenadas, filtrando };
}

function cabecalhoMmMun(
  tipo: "marca" | "modelo",
  cmp: { href: string; n: number } | null,
): string {
  const titulo =
    tipo === "marca" ? "Marcas mais comuns" : "Modelos mais comuns";
  return (
    `<div class="mm-subcabecalho"><h3>${titulo}</h3>` +
    (cmp
      ? `<a class="cmp-link-cidade" data-mun-mm-comparar="${tipo}" href="${esc(cmp.href)}">Comparar top ${cmp.n}</a>`
      : `<a class="cmp-link-cidade" data-mun-mm-comparar="${tipo}" hidden href="#"></a>`) +
    `</div>`
  );
}

function corpoTabelaMarcas(
  c: Ctx,
  todas: readonly { id: number; qtd: number }[],
  total: number,
  ordem: EstadoOrdemMmMun,
  consulta: string,
): {
  html: string;
  ordenadas: LinhaMmMun[];
  filtrando: boolean;
  contagem: string;
} {
  const { indice } = c;
  const ufTotal = soma(c.uf.modelos);
  const porMarcaUf = somarPorMarca(c.uf.modelos, indice);
  const totalBr = indice.fonte.total_municipios;
  const base = linhasMmMun(
    indice,
    "marca",
    todas,
    total,
    totalBr,
    c.populacao,
    porMarcaUf,
    ufTotal,
  );
  const { visiveis, ordenadas, filtrando } = linhasVisiveisMmMun(
    base,
    ordem,
    consulta,
    TOP_MARCAS_MUN,
  );
  const contagem = textoContagemMmMun(
    ordenadas.length,
    base.length,
    filtrando,
    "marca",
  );
  if (filtrando && !visiveis.length) {
    return {
      html:
        `<p class="rm-vazio">${esc(contagem)}. ` +
        `<button type="button" class="filtro-limpar" data-mun-marcas-limpar>Limpar filtro</button></p>`,
      ordenadas,
      filtrando,
      contagem,
    };
  }
  const max = Math.max(0, ...visiveis.map((l) => l.qtd));
  const corpo = visiveis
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
  return {
    html:
      `<div class="tabela-rolagem" data-mun-mm-tabela="marca"><table class="tabela tabela-cartoes"><thead><tr>` +
      botaoOrdemMmMun("nome", ordem, "Marca", "data-mun-marca-ordem", false) +
      botaoOrdemMmMun("qtd", ordem, "Quantidade", "data-mun-marca-ordem") +
      botaoOrdemMmMun("pct", ordem, "% da frota", "data-mun-marca-ordem") +
      botaoOrdemMmMun(
        "porMil",
        ordem,
        "Por 1.000 hab.",
        "data-mun-marca-ordem",
      ) +
      botaoOrdemMmMun("vsUf", ordem, "vs. estado", "data-mun-marca-ordem") +
      botaoOrdemMmMun("vsBr", ordem, "vs. Brasil", "data-mun-marca-ordem") +
      `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
      `</tr></thead><tbody>${corpo}</tbody></table></div>`,
    ordenadas,
    filtrando,
    contagem,
  };
}

function corpoTabelaModelos(
  c: Ctx,
  todas: readonly { id: number; qtd: number; idade: number | null }[],
  total: number,
  ordem: EstadoOrdemMmMun,
  consulta: string,
): {
  html: string;
  ordenadas: LinhaMmMun[];
  filtrando: boolean;
  contagem: string;
} {
  const { indice } = c;
  const totalBr = indice.fonte.total_municipios;
  const ufTotal = soma(c.uf.modelos);
  const ufMap = new Map(c.uf.modelos.map((m) => [m.modelo, m.qtd]));
  const base = linhasMmMun(
    indice,
    "modelo",
    todas,
    total,
    totalBr,
    c.populacao,
    ufMap,
    ufTotal,
  );
  const { visiveis, ordenadas, filtrando } = linhasVisiveisMmMun(
    base,
    ordem,
    consulta,
    TOP_MODELOS_MUN,
  );
  const contagem = textoContagemMmMun(
    ordenadas.length,
    base.length,
    filtrando,
    "modelo",
  );
  if (filtrando && !visiveis.length) {
    return {
      html:
        `<p class="rm-vazio">${esc(contagem)}. ` +
        `<button type="button" class="filtro-limpar" data-mun-modelos-limpar>Limpar filtro</button></p>`,
      ordenadas,
      filtrando,
      contagem,
    };
  }
  const max = Math.max(0, ...visiveis.map((l) => l.qtd));
  const corpo = visiveis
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
  return {
    html:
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
      `</tr></thead><tbody>${corpo}</tbody></table></div>`,
    ordenadas,
    filtrando,
    contagem,
  };
}

function secaoMarcas(
  c: Ctx,
  todas: readonly { id: number; qtd: number }[],
  total: number,
  nMarcas: number,
  ordem: EstadoOrdemMmMun = ORDEM_MM_MUN_PADRAO,
  consulta: string = "",
): string {
  const corpo = corpoTabelaMarcas(c, todas, total, ordem, consulta);
  const cmp = linkCompararTopMM(
    c.indice,
    "marca",
    corpo.ordenadas.map((l) => ({ id: l.id })),
  );
  return (
    `<section class="secao" data-mun-mm-marcas>` +
    cabecalhoMmMun("marca", cmp) +
    controlesFiltroMmMun(
      "marca",
      ordem,
      consulta,
      todas.length,
      corpo.ordenadas.length,
    ) +
    `<p class="nota mun-mm-contagem" data-mun-marcas-contagem aria-live="polite"${corpo.filtrando ? "" : " hidden"}>${corpo.filtrando ? esc(corpo.contagem) : ""}</p>` +
    `<div data-mun-mm-marcas-corpo>${corpo.html}</div>` +
    (nMarcas > TOP_MARCAS_MUN
      ? `<details class="lista-completa" data-lista="marcas"><summary>Ver todas as ${formatarInteiro(nMarcas)} marcas</summary><div class="lista-corpo"></div></details>`
      : "") +
    htmlNotaMmMunRecolhida(
      "Sobre a ordenação e o CSV",
      `"vs. estado" e "vs. Brasil" comparam a participação da marca na frota daqui com a do estado e a do país. Clique no título de uma coluna para ordenar (no celular, use Ordenar por). O CSV acompanha o filtro e a ordem ativos.`,
    ) +
    `</section>`
  );
}

function secaoModelos(
  c: Ctx,
  todas: readonly { id: number; qtd: number; idade: number | null }[],
  total: number,
  nModelos: number,
  ordem: EstadoOrdemMmMun = ORDEM_MM_MUN_PADRAO,
  comModelo = false,
  consulta: string = "",
): string {
  const corpo = corpoTabelaModelos(c, todas, total, ordem, consulta);
  const cmp = linkCompararTopMM(
    c.indice,
    "modelo",
    corpo.ordenadas.map((l) => ({ id: l.id })),
  );
  const notaModelos =
    `Modelo agrupa as versões (ex.: "Gol 1.0" e "Gol CL" contam como Gol). Idade média aparece quando há pelo menos ${c.indice.idadeMinima} veículos do modelo na cidade.` +
    (comModelo ? ` Ignorando &quot;Sem modelo informado&quot;.` : "") +
    ` Clique no título de uma coluna para ordenar (no celular, use Ordenar por). O CSV acompanha o filtro e a ordem ativos.`;
  return (
    `<section class="secao" data-mun-mm-modelos>` +
    cabecalhoMmMun("modelo", cmp) +
    controlesFiltroMmMun(
      "modelo",
      ordem,
      consulta,
      todas.length,
      corpo.ordenadas.length,
    ) +
    `<p class="nota mun-mm-contagem" data-mun-modelos-contagem aria-live="polite"${corpo.filtrando ? "" : " hidden"}>${corpo.filtrando ? esc(corpo.contagem) : ""}</p>` +
    `<div data-mun-mm-modelos-corpo>${corpo.html}</div>` +
    (nModelos > TOP_MODELOS_MUN
      ? `<details class="lista-completa" data-lista="modelos"><summary>Ver todos os ${formatarInteiro(nModelos)} modelos</summary><div class="lista-corpo"></div></details>`
      : "") +
    htmlNotaMmMunRecolhida("Sobre a ordenação e o CSV", notaModelos) +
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
    `<td class="num" data-rotulo="Até 5 anos">${pct(r.ate5, 1)}</td>` +
    `<td class="num" data-rotulo="Mais de 20 anos">${pct(r.mais20, 1)}</td></tr>`;
  return (
    `<section class="secao"><h3>Idade da frota</h3>` +
    `<p>Ano de fabricação mais comum: <strong>${resumo.anoMaisComum ?? "–"}</strong>. Metade dos veículos tem até <strong>${resumo.idadeMediana ?? "–"} anos</strong>.` +
    ` ${pct(resumo.ate5, 1)} têm até 5 anos e ${pct(resumo.mais20, 1)} têm mais de 20.</p>` +
    `<div class="pagina-colunas"><div><div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Ano de fabricação</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr></thead>` +
    `<tbody>${linhas}</tbody></table></div></div>` +
    `<div><div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Comparação</th><th scope="col" class="num">Idade média</th><th scope="col" class="num">Até 5 anos</th><th scope="col" class="num">Mais de 20 anos</th></tr></thead>` +
    `<tbody>${comp("Município", resumo)}${comp(`Estado (${esc(c.dados.municipios[c.codigo]!.uf)})`, resumoUf)}${comp("Brasil", resumoBr)}</tbody></table></div>` +
    `<p class="nota">Idade = ${c.anoRef} − ano de fabricação. ${notaVeiculosSemAnoIdade(c.cidade.semAno)} O RENAVAM inclui veículos antigos que seguem registrados mesmo fora de circulação, o que puxa a idade para cima.</p></div></div>` +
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
          rotuloBusca: "Filtrar marca",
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
          rotuloBusca: "Filtrar modelo ou marca",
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
  buscasIniciais: BuscasMmMun = { qMarcas: "", qModelos: "" },
  ordensIniciais: OrdensMmMun = {
    marcas: { ...ORDEM_MM_MUN_PADRAO },
    modelos: { ...ORDEM_MM_MUN_PADRAO },
  },
): void {
  let ordemMarcas: EstadoOrdemMmMun = { ...ordensIniciais.marcas };
  let ordemModelos: EstadoOrdemMmMun = { ...ordensIniciais.modelos };
  let consultaMarcas = buscasIniciais.qMarcas;
  let consultaModelos = buscasIniciais.qModelos;

  const sincronizar = (ord?: {
    ordMarcas?: string | null;
    ordModelos?: string | null;
  }) => {
    sincronizarUrlMmMun(
      {
        qMarcas: consultaMarcas,
        qModelos: consultaModelos,
      },
      ord,
    );
  };

  const sincronizarOrdMarcas = () => {
    sincronizar({ ordMarcas: formatarOrdMmMun(ordemMarcas) });
  };

  const sincronizarOrdModelos = () => {
    sincronizar({ ordModelos: formatarOrdMmMun(ordemModelos) });
  };

  const redesenhar = (
    tipo: "marca" | "modelo",
    manterFoco?: ColunaOrdemMmMun | "busca",
  ) => {
    const secao =
      tipo === "marca"
        ? el.querySelector<HTMLElement>("[data-mun-mm-marcas]")
        : el.querySelector<HTMLElement>("[data-mun-mm-modelos]");
    if (!secao) return;

    const corpo =
      tipo === "marca"
        ? corpoTabelaMarcas(
            c,
            tops.todasMarcas,
            tops.totalMarcas,
            ordemMarcas,
            consultaMarcas,
          )
        : corpoTabelaModelos(
            c,
            tops.todosModelos,
            tops.totalModelos,
            ordemModelos,
            consultaModelos,
          );

    const slot =
      tipo === "marca"
        ? secao.querySelector<HTMLElement>("[data-mun-mm-marcas-corpo]")
        : secao.querySelector<HTMLElement>("[data-mun-mm-modelos-corpo]");
    if (slot) slot.innerHTML = corpo.html;

    const contagemEl =
      tipo === "marca"
        ? secao.querySelector<HTMLElement>("[data-mun-marcas-contagem]")
        : secao.querySelector<HTMLElement>("[data-mun-modelos-contagem]");
    if (contagemEl) {
      contagemEl.hidden = !corpo.filtrando;
      contagemEl.textContent = corpo.filtrando ? corpo.contagem : "";
    }

    const cmp = linkCompararTopMM(
      c.indice,
      tipo,
      corpo.ordenadas.map((l) => ({ id: l.id })),
    );
    const link = secao.querySelector<HTMLAnchorElement>(
      `[data-mun-mm-comparar="${tipo}"]`,
    );
    if (link) {
      if (cmp) {
        link.href = cmp.href;
        link.textContent = `Comparar top ${cmp.n}`;
        link.hidden = false;
      } else {
        link.hidden = true;
      }
    }

    const ordem = tipo === "marca" ? ordemMarcas : ordemModelos;
    const sel =
      tipo === "marca"
        ? secao.querySelector<HTMLSelectElement>("[data-mun-marcas-ordem-sel]")
        : secao.querySelector<HTMLSelectElement>(
            "[data-mun-modelos-ordem-sel]",
          );
    if (sel) sel.value = ordem.coluna;

    const attrCsv =
      tipo === "marca" ? "data-mun-marcas-csv" : "data-mun-modelos-csv";
    let csvBtn = secao.querySelector<HTMLButtonElement>(`[${attrCsv}]`);
    if (!csvBtn) {
      const controles = secao.querySelector<HTMLElement>(".mun-mm-controles");
      if (controles) {
        controles.insertAdjacentHTML(
          "beforeend",
          botaoCsvTabela(attrCsv, corpo.ordenadas.length === 0),
        );
        csvBtn = secao.querySelector<HTMLButtonElement>(`[${attrCsv}]`);
      }
    }
    if (csvBtn) csvBtn.disabled = corpo.ordenadas.length === 0;

    if (manterFoco === "busca") {
      const id = tipo === "marca" ? "mun-marcas-busca" : "mun-modelos-busca";
      secao.querySelector<HTMLInputElement>(`#${id}`)?.focus({
        preventScroll: true,
      });
    } else if (manterFoco) {
      const attr =
        tipo === "marca" ? "data-mun-marca-ordem" : "data-mun-modelo-ordem";
      secao
        .querySelector<HTMLButtonElement>(`[${attr}="${manterFoco}"]`)
        ?.focus({ preventScroll: true });
    }
    void aplicarFotos(el);
  };

  const linhasCsvMm = (tipo: "marca" | "modelo"): LinhaMmMun[] => {
    const corpo =
      tipo === "marca"
        ? corpoTabelaMarcas(
            c,
            tops.todasMarcas,
            tops.totalMarcas,
            ordemMarcas,
            consultaMarcas,
          )
        : corpoTabelaModelos(
            c,
            tops.todosModelos,
            tops.totalModelos,
            ordemModelos,
            consultaModelos,
          );
    const topN = tipo === "marca" ? TOP_MARCAS_MUN : TOP_MODELOS_MUN;
    // Sem filtro: CSV do top exibido (comportamento anterior). Com filtro: todas as linhas filtradas.
    return corpo.filtrando ? corpo.ordenadas : corpo.ordenadas.slice(0, topN);
  };

  const baixarMm = (tipo: "marca" | "modelo") => {
    const linhas = linhasCsvMm(tipo);
    if (!linhas.length) return;
    const busca = tipo === "marca" ? consultaMarcas : consultaModelos;
    baixarCsv(
      nomeArquivoCsvMmMun(slug, uf, tipo, { comModelo, busca }),
      csvMmMun(tipo, linhas),
    );
  };

  const limparFiltro = (tipo: "marca" | "modelo") => {
    const id = tipo === "marca" ? "mun-marcas-busca" : "mun-modelos-busca";
    const busca = el.querySelector<HTMLInputElement>(`#${id}`);
    if (busca) busca.value = "";
    if (tipo === "marca") consultaMarcas = "";
    else consultaModelos = "";
    sincronizar();
    redesenhar(tipo, "busca");
  };

  const lerBusca = (tipo: "marca" | "modelo") => {
    const id = tipo === "marca" ? "mun-marcas-busca" : "mun-modelos-busca";
    const busca = el.querySelector<HTMLInputElement>(`#${id}`);
    if (tipo === "marca") consultaMarcas = busca?.value ?? "";
    else consultaModelos = busca?.value ?? "";
    sincronizar();
    redesenhar(tipo);
  };

  el.addEventListener("input", (ev) => {
    const t = ev.target as HTMLElement | null;
    if (!t || !el.contains(t)) return;
    if (t.id === "mun-marcas-busca") lerBusca("marca");
    else if (t.id === "mun-modelos-busca") lerBusca("modelo");
  });
  el.addEventListener("search", (ev) => {
    const t = ev.target as HTMLElement | null;
    if (!t || !el.contains(t)) return;
    if (t.id === "mun-marcas-busca") lerBusca("marca");
    else if (t.id === "mun-modelos-busca") lerBusca("modelo");
  });
  el.addEventListener("change", (ev) => {
    const t = ev.target as HTMLElement | null;
    if (!t || !el.contains(t)) return;
    if (t.matches("[data-mun-marcas-ordem-sel]")) {
      const col = (t as HTMLSelectElement).value;
      if (!ehColunaOrdemMmMun(col)) return;
      ordemMarcas = {
        coluna: col,
        direcao: direcaoPadraoColunaMmMun(col),
      };
      sincronizarOrdMarcas();
      redesenhar("marca", col);
      return;
    }
    if (t.matches("[data-mun-modelos-ordem-sel]")) {
      const col = (t as HTMLSelectElement).value;
      if (!ehColunaOrdemMmMun(col)) return;
      ordemModelos = {
        coluna: col,
        direcao: direcaoPadraoColunaMmMun(col),
      };
      sincronizarOrdModelos();
      redesenhar("modelo", col);
    }
  });
  el.addEventListener("click", (ev) => {
    const t = (ev.target as Element | null)?.closest?.(
      "[data-mun-marcas-csv], [data-mun-modelos-csv], [data-mun-marca-ordem], [data-mun-modelo-ordem], [data-mun-marcas-limpar], [data-mun-modelos-limpar]",
    );
    if (!t || !el.contains(t)) return;
    if (t.matches("[data-mun-marcas-limpar]")) {
      limparFiltro("marca");
      return;
    }
    if (t.matches("[data-mun-modelos-limpar]")) {
      limparFiltro("modelo");
      return;
    }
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
      sincronizarOrdMarcas();
      redesenhar("marca", colMarca);
      return;
    }
    const colModelo = t.getAttribute("data-mun-modelo-ordem") ?? "";
    if (ehColunaOrdemMmMun(colModelo)) {
      ordemModelos = proximaOrdemMmMun(ordemModelos, colModelo);
      sincronizarOrdModelos();
      redesenhar("modelo", colModelo);
    }
  });
}

/**
 * Carrega arquivos MM das marcas do catálogo de exclusivos (carros OU motos).
 * Reusa o cache LRU de `carregarJsonMm` — sem inventar totais.
 */
async function carregarArquivosMarcasExclusivas(
  indice: IndiceMM,
  categoria: "todas" | "motos-exclusivas",
): Promise<ArquivoMarca[]> {
  const montado = montarExclusivos(indice, categoria);
  const porSlug = new Map(indice.marcas.map((marca) => [marca.slug, marca]));
  const carregados = await Promise.all(
    montado.marcas.map(async (m) => {
      const meta = porSlug.get(m.slug);
      if (!meta) return null;
      try {
        return await carregarMarca(indice, meta.id);
      } catch (erro) {
        console.error(erro);
        return null;
      }
    }),
  );
  return carregados.filter((a): a is ArquivoMarca => a !== null);
}

/**
 * Posições reais da cidade no ranking de municípios com exclusivos
 * (Brasil + UF), carros e motos estritamente separados. Usa a mesma
 * agregação de `#/exclusivos` (`rankingCidadesExclusivos`).
 */
async function carregarPosicoesRankingExclusivosMunicipio(
  dados: Dados,
  indice: IndiceMM,
  codigoIbge: string,
  uf: string,
  unidadesCidade: { carros: number; motos: number },
): Promise<PosicoesRankingExclusivosMunicipio> {
  const precisaCarros = unidadesCidade.carros > 0;
  const precisaMotos = unidadesCidade.motos > 0;
  const [arqCarros, arqMotos] = await Promise.all([
    precisaCarros
      ? carregarArquivosMarcasExclusivas(indice, "todas")
      : Promise.resolve([] as ArquivoMarca[]),
    precisaMotos
      ? carregarArquivosMarcasExclusivas(indice, "motos-exclusivas")
      : Promise.resolve([] as ArquivoMarca[]),
  ]);

  const carros = precisaCarros
    ? calcularPosicaoRankingExclusivosMunicipio(
        rankingCidadesExclusivos(dados, indice, arqCarros),
        codigoIbge,
        uf,
        unidadesCidade.carros,
      )
    : null;
  const motos = precisaMotos
    ? calcularPosicaoRankingExclusivosMunicipio(
        rankingCidadesExclusivos(dados, indice, arqMotos),
        codigoIbge,
        uf,
        unidadesCidade.motos,
      )
    : null;
  return { carros, motos };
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
      el.innerHTML = `<section class="secao"><h2>Marcas e modelos</h2><p>Sem dados de marca/modelo para este município.</p></section>`;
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
    const hashInicial = window.location.hash;
    const comModelo = lerComModeloDoHash(hashInicial);
    const buscas = lerBuscasMmMun(hashInicial);
    const ordens = lerOrdensMmMun(hashInicial);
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
    const rankingExc = rankingExclusivosMunicipio(indice, cidade.modelos);
    // Totais estaduais da mesma categoria (UF já carregada — sem request extra).
    const rankingExcUf = rankingExclusivosMunicipio(indice, uf.modelos);
    const unidadesEstadoExc = {
      carros: somarUnidadesExclusivosMunicipio(rankingExcUf.carros),
      motos: somarUnidadesExclusivosMunicipio(rankingExcUf.motos),
    };
    const unidadesCidadeExc = {
      carros: somarUnidadesExclusivosMunicipio(rankingExc.carros),
      motos: somarUnidadesExclusivosMunicipio(rankingExc.motos),
    };
    el.innerHTML =
      secaoResumo(c, tops.totalMarcas, tops.mapaPorMarca, resumo, resumoBr) +
      secaoMarcas(
        c,
        tops.todasMarcas,
        tops.totalMarcas,
        tops.nMarcas,
        ordens.marcas,
        buscas.qMarcas,
      ) +
      htmlExclusivosMunicipio(rankingExc, codigo, m.nome, {
        uf: m.uf,
        unidadesEstado: unidadesEstadoExc,
      }) +
      secaoModelos(
        c,
        tops.todosModelos,
        tops.totalModelos,
        tops.nModelos,
        ordens.modelos,
        comModelo,
        buscas.qModelos,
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
    ligarExclusivosMunicipio(el, rankingExc);
    // Posições Brasil/UF: agregação real via arquivos das marcas exclusivas
    // (cache MM). Não bloqueia a pintura inicial; omite se não calculável.
    if (unidadesCidadeExc.carros > 0 || unidadesCidadeExc.motos > 0) {
      void carregarPosicoesRankingExclusivosMunicipio(
        dados,
        indice,
        codigo,
        m.uf,
        unidadesCidadeExc,
      ).then((posicoes) => {
        if (!el.isConnected) return;
        if (!el.querySelector("[data-mun-exc]")) return;
        aplicarPosicoesRankingExclusivosMunicipio(el, posicoes);
      });
    }
    ligarOrdenacaoMm(
      el,
      c,
      tops,
      comModelo,
      slugNome(m.nome),
      m.uf,
      buscas,
      ordens,
    );
    void aplicarFotos(el);
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede("Marcas e modelos");
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherMarcasModelos(raiz, dados, codigo));
    }
  }
}
