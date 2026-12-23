/**
 * Agregação geográfica do recorte de marcas exclusivas
 * (cidades, estados e regiões). Contas puras — sem DOM e sem rede.
 * CSS: `exclusivos-controles-moderno.css` (botões de sorteio geo).
 */

import { normalizar } from "./busca";
import { hashComparar } from "./comparar";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";
import { gerarCsv, numeroCsv } from "./csv";
import type { Dados } from "./dados";
import {
  PARAM_ORD_CIDADES_EXCLUSIVOS,
  ehRotaExclusivos,
  slugBuscaExclusivos,
  type EstadoExclusivos,
} from "./exclusivos";
import { botaoFavorito } from "./favoritos";
import { esc } from "./html";
import type { ArquivoMarca, Histograma } from "./mm";
import { somarHistogramas } from "./mm";
import {
  agrupar,
  atalhoCompararTopCidadesMM,
  montarGeografia,
  porRegiao,
  porUf,
  somarCidades,
} from "./mm-geo";
import {
  formatarOrdUrl,
  lerOrdDoHash,
  type DirecaoOrdUrl,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import { hashEstado, hashMunicipio, slugNome } from "./rotas";

import "./exclusivos-controles-moderno.css";

/**
 * População mínima para entrar no ranking "por 100 mil hab."
 * (evita distorção de municípios minúsculos).
 */
export const POP_MINIMA_EXCLUSIVOS_PER_CAPITA = 20_000;

/** Quantidade padrão na UI da seção "Onde estão no Brasil?". */
export const TOP_UI_EXCLUSIVOS_GEO = 10;

/** Máximo de cidades ao expandir a lista na UI. */
export const TOP_EXPANDIDO_CIDADES_EXCLUSIVOS_GEO = 25;

export interface CidadeExclusivosGeo {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number;
  /** (total / população) × 100.000; 0 se população for 0. */
  por100Mil: number;
  /** Fração do total do recorte (0–1). */
  pct: number;
}

/** Colunas ordenáveis da tabela de cidades em "Onde estão no Brasil?". */
export type ColunaOrdemCidadesExclusivos =
  "nome" | "uf" | "qtd" | "por100mil" | "pct";

export type EstadoOrdemCidadesExclusivos = {
  coluna: ColunaOrdemCidadesExclusivos;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_CIDADES_EXCLUSIVOS: {
  valor: ColunaOrdemCidadesExclusivos;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "qtd", rotulo: "Veículos", crescente: false },
  { valor: "por100mil", rotulo: "Por 100 mil hab.", crescente: false },
  { valor: "pct", rotulo: "% do recorte", crescente: false },
  { valor: "nome", rotulo: "Município (A–Z)", crescente: true },
  { valor: "uf", rotulo: "UF (A–Z)", crescente: true },
];

/** Padrão: mais veículos primeiro (chip Total). */
export const ORDEM_CIDADES_EXCLUSIVOS_PADRAO: EstadoOrdemCidadesExclusivos = {
  coluna: "qtd",
  crescente: false,
};

/** Colunas válidas de `?ord_cidades=` na tabela Cidades líderes. */
export const COLUNAS_ORD_CIDADES_EXCLUSIVOS: readonly ColunaOrdemCidadesExclusivos[] =
  ["nome", "uf", "qtd", "por100mil", "pct"];

/** Forma URL do padrão (qtd desc). */
export const ORD_CIDADES_EXCLUSIVOS_URL_PADRAO: EstadoOrdUrl<ColunaOrdemCidadesExclusivos> =
  {
    coluna: "qtd",
    direcao: "desc",
  };

export function ehColunaOrdemCidadesExclusivos(
  v: string,
): v is ColunaOrdemCidadesExclusivos {
  return ORDENS_CIDADES_EXCLUSIVOS.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; texto: A–Z). */
export function direcaoInicialOrdemCidadesExclusivos(
  coluna: ColunaOrdemCidadesExclusivos,
): boolean {
  return (
    ORDENS_CIDADES_EXCLUSIVOS.find((o) => o.valor === coluna)?.crescente ??
    false
  );
}

/** Direção padrão da coluna no formato `asc`/`desc` (para `?ord_cidades=`). */
export function direcaoPadraoOrdCidadesExclusivos(
  coluna: ColunaOrdemCidadesExclusivos,
): DirecaoOrdUrl {
  return direcaoInicialOrdemCidadesExclusivos(coluna) ? "asc" : "desc";
}

function partesHashExcGeo(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Lê a ordenação da tabela Cidades líderes (`?ord_cidades=`). Coluna inválida →
 * padrão (qtd desc). Fora de `#/exclusivos`, devolve o padrão.
 */
export function lerOrdCidadesExclusivos(
  hash: string,
): EstadoOrdemCidadesExclusivos {
  if (!ehRotaExclusivos(hash)) return { ...ORDEM_CIDADES_EXCLUSIVOS_PADRAO };
  const u = lerOrdDoHash(
    hash,
    COLUNAS_ORD_CIDADES_EXCLUSIVOS,
    ORD_CIDADES_EXCLUSIVOS_URL_PADRAO,
    direcaoPadraoOrdCidadesExclusivos,
    PARAM_ORD_CIDADES_EXCLUSIVOS,
  );
  return { coluna: u.coluna, crescente: u.direcao === "asc" };
}

/**
 * Há `?ord_cidades=` com coluna válida? Deep-link pode abrir a seção geo.
 * Inválido / ausente → false.
 */
export function temOrdCidadesExclusivosValido(hash: string): boolean {
  if (!ehRotaExclusivos(hash)) return false;
  const raw = (
    new URLSearchParams(partesHashExcGeo(hash)[1]).get(
      PARAM_ORD_CIDADES_EXCLUSIVOS,
    ) ?? ""
  ).trim();
  if (!raw) return false;
  const m = /^(.*)-(asc|desc)$/i.exec(raw);
  if (m) return ehColunaOrdemCidadesExclusivos(m[1]!);
  return ehColunaOrdemCidadesExclusivos(raw);
}

/** Serializa ordenação de cidades para `?ord_cidades=` (null = omitir / padrão). */
export function formatarOrdCidadesExclusivos(
  estado: EstadoOrdemCidadesExclusivos,
): string | null {
  return formatarOrdUrl(
    {
      coluna: estado.coluna,
      direcao: estado.crescente ? "asc" : "desc",
    },
    ORD_CIDADES_EXCLUSIVOS_URL_PADRAO,
    direcaoPadraoOrdCidadesExclusivos,
  );
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemCidadesExclusivos(
  atual: EstadoOrdemCidadesExclusivos,
  clicada: ColunaOrdemCidadesExclusivos,
): EstadoOrdemCidadesExclusivos {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemCidadesExclusivos(clicada),
  };
}

/**
 * Taxa por 100 mil ordenável: `null` sem população (ou abaixo do mínimo do
 * ranking per capita). Nulls ficam no fim em asc e desc.
 */
export function taxaPor100MilCidadeExclusivos(
  c: Pick<CidadeExclusivosGeo, "populacao" | "por100Mil">,
): number | null {
  if (c.populacao < POP_MINIMA_EXCLUSIVOS_PER_CAPITA) return null;
  return c.por100Mil;
}

/**
 * Ordena cidades por qualquer coluna. Desempate: qtd desc, nome pt-BR, UF.
 * Sem taxa (`por100mil` null) fica no fim em qualquer direção.
 * Não muta a lista original.
 */
export function ordenarLinhasCidadesExclusivos(
  cidades: readonly CidadeExclusivosGeo[],
  ordem: EstadoOrdemCidadesExclusivos,
): CidadeExclusivosGeo[] {
  const { coluna, crescente } = ordem;
  const desempate = (a: CidadeExclusivosGeo, b: CidadeExclusivosGeo) =>
    b.total - a.total ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.uf.localeCompare(b.uf, "pt-BR");
  const valorTexto = (c: CidadeExclusivosGeo): string =>
    coluna === "uf" ? c.uf : c.nome;
  const valorNum = (c: CidadeExclusivosGeo): number | null => {
    if (coluna === "qtd") return c.total;
    if (coluna === "pct") return c.pct;
    return taxaPor100MilCidadeExclusivos(c);
  };
  return [...cidades].sort((a, b) => {
    if (coluna === "nome" || coluna === "uf") {
      const c = valorTexto(a).localeCompare(valorTexto(b), "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const va = valorNum(a);
    const vb = valorNum(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    const primario = crescente ? va! - vb! : vb! - va!;
    return primario || desempate(a, b);
  });
}

/** Valor da barra proporcional conforme a coluna de cidades ativa. */
export function valorBarraCidadesExclusivos(
  cidade: CidadeExclusivosGeo,
  coluna: ColunaOrdemCidadesExclusivos,
): number {
  if (coluna === "nome" || coluna === "uf") return cidade.total;
  if (coluna === "pct") return cidade.pct;
  if (coluna === "por100mil") {
    return taxaPor100MilCidadeExclusivos(cidade) ?? 0;
  }
  return cidade.total;
}

/**
 * Filtro instantâneo por município e/ou UF (Cidades líderes em `#/exclusivos`).
 * Insensível a maiúsculas e acentos (NFD). Casa nome, sigla ou combinações
 * como `"Curitiba PR"` / `"SC"`. Texto vazio = tudo (cópia rasa).
 * Opera só sobre a lista recebida (já restrita ao modo Carros/Motos ativo).
 */
export function filtrarCidadesExclusivos<
  T extends { nome: string; uf: string },
>(linhas: readonly T[], texto: string): T[] {
  const q = normalizar(texto);
  if (!q) return [...linhas];
  return linhas.filter((l) => normalizar(`${l.nome} ${l.uf}`).includes(q));
}

/**
 * Contagem ao vivo da tabela Cidades líderes.
 * Com filtro ativo: `"Mostrando X de Y cidades"`; sem matches: mensagem clara;
 * sem filtro: `"Y no total"`.
 */
export function textoContagemCidadesExclusivos(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhuma cidade corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "cidade" : "cidades";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return `${n(total)} no total`;
}

export interface EstadoExclusivosGeo {
  uf: string;
  nome: string;
  populacao: number;
  total: number;
  /** (total / população) × 100.000; 0 se população for 0. */
  por100Mil: number;
  /** Fração do total do recorte (0–1). */
  pct: number;
}

/** Colunas ordenáveis da tabela de estados em "Onde estão no Brasil?". */
export type ColunaOrdemEstadosExclusivos =
  "nome" | "total" | "pct" | "por100mil" | "populacao";

export type EstadoOrdemEstadosExclusivos = {
  coluna: ColunaOrdemEstadosExclusivos;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_ESTADOS_EXCLUSIVOS: {
  valor: ColunaOrdemEstadosExclusivos;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "total", rotulo: "Veículos", crescente: false },
  { valor: "por100mil", rotulo: "Por 100 mil hab.", crescente: false },
  { valor: "pct", rotulo: "% do recorte", crescente: false },
  { valor: "populacao", rotulo: "População", crescente: false },
  { valor: "nome", rotulo: "Estado (A–Z)", crescente: true },
];

/** Padrão: mais veículos primeiro. */
export const ORDEM_ESTADOS_EXCLUSIVOS_PADRAO: EstadoOrdemEstadosExclusivos = {
  coluna: "total",
  crescente: false,
};

export function ehColunaOrdemEstadosExclusivos(
  v: string,
): v is ColunaOrdemEstadosExclusivos {
  return ORDENS_ESTADOS_EXCLUSIVOS.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; texto: A–Z). */
export function direcaoInicialOrdemEstadosExclusivos(
  coluna: ColunaOrdemEstadosExclusivos,
): boolean {
  return (
    ORDENS_ESTADOS_EXCLUSIVOS.find((o) => o.valor === coluna)?.crescente ??
    false
  );
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemEstadosExclusivos(
  atual: EstadoOrdemEstadosExclusivos,
  clicada: ColunaOrdemEstadosExclusivos,
): EstadoOrdemEstadosExclusivos {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemEstadosExclusivos(clicada),
  };
}

/**
 * Ordena estados por qualquer coluna. Desempate: total desc, nome A–Z, UF.
 * Não muta a lista original.
 */
export function ordenarLinhasEstadosExclusivos(
  estados: readonly EstadoExclusivosGeo[],
  ordem: EstadoOrdemEstadosExclusivos,
): EstadoExclusivosGeo[] {
  const { coluna, crescente } = ordem;
  const desempate = (a: EstadoExclusivosGeo, b: EstadoExclusivosGeo) =>
    b.total - a.total ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.uf.localeCompare(b.uf, "pt-BR");
  const valorNum = (e: EstadoExclusivosGeo): number => {
    if (coluna === "total") return e.total;
    if (coluna === "pct") return e.pct;
    if (coluna === "por100mil") return e.por100Mil;
    return e.populacao;
  };
  return [...estados].sort((a, b) => {
    if (coluna === "nome") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const primario = crescente
      ? valorNum(a) - valorNum(b)
      : valorNum(b) - valorNum(a);
    return primario || desempate(a, b);
  });
}

/** Valor da barra proporcional conforme a coluna de estados ativa. */
export function valorBarraEstadosExclusivos(
  estado: EstadoExclusivosGeo,
  coluna: ColunaOrdemEstadosExclusivos,
): number {
  if (coluna === "nome") return estado.total;
  if (coluna === "pct") return estado.pct;
  if (coluna === "por100mil") return estado.por100Mil;
  if (coluna === "populacao") return estado.populacao;
  return estado.total;
}

export interface RegiaoExclusivosGeo {
  nome: string;
  /** Slug de rota (`slugNome(nome)`), alinhado a `hashRegiao`. */
  slug: string;
  total: number;
  populacao: number;
  /** (total / população) × 100.000; 0 se população for 0. */
  por100Mil: number;
  /** Fração do total do recorte (0–1). */
  pct: number;
}

export interface AgregacaoExclusivosGeo {
  /** Soma de veículos agregados no recorte. */
  total: number;
  cidadesPorTotal: CidadeExclusivosGeo[];
  cidadesPor100Mil: CidadeExclusivosGeo[];
  /** Estados ordenados por total decrescente. */
  estados: EstadoExclusivosGeo[];
  /** Estados ordenados por veículos por 100 mil hab. decrescente. */
  estadosPor100Mil: EstadoExclusivosGeo[];
  /**
   * Regiões com total > 0, ordenadas por total decrescente
   * (desempate por nome).
   */
  regioes: RegiaoExclusivosGeo[];
  /** Quantas cidades têm ≥ 1 veículo no recorte. */
  cidadesComRegistro: number;
}

/**
 * Soma `cidades` de todos os modelos de todas as marcas em um único
 * `Map<posição, quantidade>`.
 */
export function somarPosicoesMarcas(
  marcas: readonly ArquivoMarca[],
): Map<number, number> {
  return somarCidades(
    marcas.flatMap((m) => m.modelos.map((mod) => mod.cidades)),
  );
}

/**
 * Soma `anos` e `semAno` de todos os modelos de todas as marcas do recorte.
 * Sem nenhum histograma válido, `anos` fica `null` (ainda assim soma `semAno`).
 */
export function somarAnosMarcas(marcas: readonly ArquivoMarca[]): {
  anos: Histograma | null;
  semAno: number;
} {
  const modelos = marcas.flatMap((m) => m.modelos);
  return {
    anos: somarHistogramas(modelos.map((mod) => mod.anos)),
    semAno: modelos.reduce((acc, mod) => acc + mod.semAno, 0),
  };
}

function compararCidadeTotal(
  a: CidadeExclusivosGeo,
  b: CidadeExclusivosGeo,
): number {
  return b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR");
}

function compararCidadePor100Mil(
  a: CidadeExclusivosGeo,
  b: CidadeExclusivosGeo,
): number {
  return b.por100Mil - a.por100Mil || a.nome.localeCompare(b.nome, "pt-BR");
}

function compararEstadoTotal(
  a: EstadoExclusivosGeo,
  b: EstadoExclusivosGeo,
): number {
  return b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR");
}

function compararEstadoPor100Mil(
  a: EstadoExclusivosGeo,
  b: EstadoExclusivosGeo,
): number {
  return b.por100Mil - a.por100Mil || a.nome.localeCompare(b.nome, "pt-BR");
}

function compararRegiaoTotal(
  a: RegiaoExclusivosGeo,
  b: RegiaoExclusivosGeo,
): number {
  return b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR");
}

/**
 * Agrega o mapa posição→quantidade em cidades (total e per capita), estados
 * e regiões do recorte. Sem `limite`, devolve todas as cidades/estados com
 * registro (UI fatia 10/25; CSV usa a lista completa). Regiões sempre vêm
 * completas (só as com total > 0).
 */
export function agregarExclusivosPorLocal(
  dados: Dados,
  porPosicao: Map<number, number>,
  limite?: number,
): AgregacaoExclusivosGeo {
  const geo = montarGeografia(dados);
  let total = 0;
  let cidadesComRegistro = 0;
  const cidades: CidadeExclusivosGeo[] = [];

  for (const [p, qtd] of porPosicao) {
    if (qtd <= 0) continue;
    total += qtd;
    cidadesComRegistro++;
    const populacao = geo.populacao[p] ?? 0;
    cidades.push({
      codigo: geo.codigos[p]!,
      nome: geo.nomes[p]!,
      uf: geo.ufs[p]!,
      populacao,
      total: qtd,
      por100Mil: populacao > 0 ? (qtd / populacao) * 100_000 : 0,
      pct: 0,
    });
  }

  for (const c of cidades) {
    c.pct = total > 0 ? c.total / total : 0;
  }

  const cortar = <T>(arr: T[]): T[] =>
    limite === undefined ? arr : arr.slice(0, limite);

  const cidadesPorTotal = cortar([...cidades].sort(compararCidadeTotal));

  const cidadesPor100Mil = cortar(
    cidades
      .filter((c) => c.populacao >= POP_MINIMA_EXCLUSIVOS_PER_CAPITA)
      .sort(compararCidadePor100Mil),
  );

  const estadosBase = agrupar(geo, porPosicao, porUf(geo))
    .filter((g) => g.qtd > 0)
    .map((g) => {
      const populacao = g.populacao;
      return {
        uf: g.chave,
        nome: dados.meta.ufs[g.chave] ?? g.chave,
        populacao,
        total: g.qtd,
        por100Mil: populacao > 0 ? (g.qtd / populacao) * 100_000 : 0,
        pct: total > 0 ? g.qtd / total : 0,
      };
    });

  const estados = cortar([...estadosBase].sort(compararEstadoTotal));
  const estadosPor100Mil = cortar(
    [...estadosBase].sort(compararEstadoPor100Mil),
  );

  const regioes = agrupar(geo, porPosicao, porRegiao(geo))
    .filter((g) => g.qtd > 0 && g.chave)
    .map((g) => {
      const populacao = g.populacao;
      return {
        nome: g.chave,
        slug: slugNome(g.chave),
        total: g.qtd,
        populacao,
        por100Mil: populacao > 0 ? (g.qtd / populacao) * 100_000 : 0,
        pct: total > 0 ? g.qtd / total : 0,
      };
    })
    .sort(compararRegiaoTotal);

  return {
    total,
    cidadesPorTotal,
    cidadesPor100Mil,
    estados,
    estadosPor100Mil,
    regioes,
    cidadesComRegistro,
  };
}

const COLUNAS_CSV_EXCLUSIVOS_GEO = [
  "codigo_ibge",
  "municipio",
  "uf",
  "populacao",
  "veiculos",
  "por_100mil_hab",
  "mes",
] as const;

/**
 * CSV das cidades do recorte geográfico (UTF-8 com BOM, separador `;`).
 * Uma linha por município, na ordem já ordenada (total ou por 100 mil).
 */
export function csvExclusivosGeoCidades(
  cidades: readonly CidadeExclusivosGeo[],
  mes: string,
): string {
  const linhas = cidades.map((c) => [
    c.codigo,
    c.nome,
    c.uf,
    c.populacao,
    c.total,
    numeroCsv(c.por100Mil, 2),
    mes,
  ]);
  return gerarCsv(COLUNAS_CSV_EXCLUSIVOS_GEO, linhas);
}

/**
 * Nome do arquivo CSV conforme coluna/modo ativo, categoria, país, raridades
 * e busca da tabela de cidades.
 * Ex.: `quantos-carros-exclusivos-geo-total-2026-01.csv`,
 * `quantos-carros-exclusivos-geo-qtd-2026-01.csv`,
 * `quantos-carros-exclusivos-geo-por100mil-superesportivos-italia-raras-sao-jose-2026-01.csv`.
 * Sem busca (omitida/vazia): comportamento idêntico ao anterior.
 */
export function nomeArquivoCsvExclusivosGeo(
  estado: EstadoExclusivos,
  coluna: ColunaOrdemCidadesExclusivos | "total" | "por100mil",
  mes: string,
  busca = "",
): string {
  const modo = coluna === "qtd" ? "total" : coluna;
  const partes = ["quantos-carros-exclusivos-geo", modo];
  if (estado.categoria && estado.categoria !== "todas")
    partes.push(estado.categoria);
  const pais = (estado.pais ?? "").trim();
  if (pais) partes.push(pais);
  if (estado.raras) partes.push("raras");
  const slugBusca = slugBuscaExclusivos(busca);
  if (slugBusca) partes.push(slugBusca);
  const ref = mes.trim();
  if (ref) partes.push(ref);
  return partes.join("-") + ".csv";
}

const COLUNAS_CSV_ESTADOS_EXCLUSIVOS = [
  "Posição",
  "UF",
  "Estado",
  "Veículos",
  "População",
  "Por 100 mil hab.",
  "% do recorte",
] as const;

/**
 * CSV dos estados do recorte geográfico (UTF-8 com BOM, separador `;`).
 * Uma linha por UF, na ordem já ordenada (total ou por 100 mil).
 */
export function csvEstadosExclusivos(
  estados: readonly EstadoExclusivosGeo[],
): string {
  const linhas = estados.map((e, i) => [
    i + 1,
    e.uf,
    e.nome,
    e.total,
    e.populacao,
    numeroCsv(e.por100Mil, 2),
    numeroCsv(e.pct * 100, 2),
  ]);
  return gerarCsv(COLUNAS_CSV_ESTADOS_EXCLUSIVOS, linhas);
}

/**
 * Nome do arquivo CSV de estados conforme coluna ativa, categoria, país e
 * raridades. Ex.: `quantos-carros-exclusivos-geo-estados-total-2026-01.csv`,
 * `quantos-carros-exclusivos-geo-estados-por100mil-superesportivos-italia-raras-2026-01.csv`.
 */
export function nomeCsvEstadosExclusivos(
  estado: EstadoExclusivos,
  coluna: ColunaOrdemEstadosExclusivos | "total" | "por100mil",
  mes: string,
): string {
  const partes = ["quantos-carros-exclusivos-geo-estados", coluna];
  if (estado.categoria && estado.categoria !== "todas")
    partes.push(estado.categoria);
  const pais = (estado.pais ?? "").trim();
  if (pais) partes.push(pais);
  if (estado.raras) partes.push("raras");
  const ref = mes.trim();
  if (ref) partes.push(ref);
  return partes.join("-") + ".csv";
}

/**
 * Conteúdo da célula Município na tabela de cidades de `#/exclusivos`
 * (abas Carros exclusivos e Motos exclusivas): link + estrela compacta.
 * Reutiliza `botaoFavorito` (`soIcone`); o listener global
 * `ligarBotoesFavorito` sincroniza cliques sem recarregar a página.
 * Carros e motos permanecem estritamente separados nas tabelas da página.
 */
export function htmlNomeMunicipioExclusivos(
  m: Pick<CidadeExclusivosGeo, "codigo" | "nome" | "uf">,
  opcoes: {
    armazem?: Parameters<typeof botaoFavorito>[1];
  } = {},
): string {
  return (
    `<a href="${esc(hashMunicipio(m.codigo, m.nome))}">${esc(m.nome)}</a> ` +
    botaoFavorito(m.codigo, opcoes.armazem, {
      nome: m.nome,
      uf: m.uf,
      soIcone: true,
    })
  );
}

/**
 * Link do comparador de cidades com os 2 ou 3 primeiros.
 * Precisa de pelo menos 2 cidades.
 */
export function linkCompararTopCidadesExclusivos(
  cidades: readonly Pick<CidadeExclusivosGeo, "codigo">[],
): string | null {
  if (cidades.length < 2) return null;
  return hashComparar(cidades.slice(0, 3).map((c) => c.codigo));
}

/**
 * Atalho Comparar top 2/3 cidades na ordem já recebida (filtro + ordenação).
 * Precisa de pelo menos 2 linhas; com 0 ou 1 devolve `null` (ocultar o link).
 * A lista deve já estar restrita à aba ativa (Carros exclusivos ou Motos exclusivas).
 */
export function atalhoCompararTopCidadesExclusivos(
  cidades: readonly Pick<CidadeExclusivosGeo, "codigo">[],
): { href: string; rotulo: string } | null {
  return atalhoCompararTopCidadesMM(cidades);
}

/** Mínimo de cidades distintas no recorte para o duelo fazer sentido. */
export const MIN_CIDADES_DUELO_EXCLUSIVOS = 2;

function clamparRngCidadesExclusivos(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceCidadesExclusivos(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngCidadesExclusivos(rng) * n));
}

/**
 * Códigos IBGE distintos do recorte (trim), ordem preservada.
 * Ignora códigos vazios e duplicatas. A lista deve já estar restrita à aba
 * ativa (Carros exclusivos ou Motos exclusivas) — nunca misturar.
 */
export function codigosDistintosCidadesExclusivos(
  linhas: readonly { codigo: string }[],
): string[] {
  const codigos: string[] = [];
  for (const l of linhas) {
    const c = l.codigo.trim();
    if (!c || codigos.includes(c)) continue;
    codigos.push(c);
  }
  return codigos;
}

/**
 * Sorteia uma cidade do recorte filtrado atual da aba ativa e devolve
 * `#/municipio/<ibge>` (via {@link hashMunicipio}, sem slug de nome).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se o recorte estiver vazio.
 */
export function sortearCidadeExclusivos(
  linhas: readonly { codigo: string }[],
  rng: () => number = Math.random,
): string | null {
  const codigos = codigosDistintosCidadesExclusivos(linhas);
  if (codigos.length < 1) return null;
  const i = escolherIndiceCidadesExclusivos(codigos.length, rng);
  const codigo = codigos[i];
  if (!codigo) return null;
  return hashMunicipio(codigo);
}

/**
 * Sorteia 2 cidades distintas do recorte filtrado atual da aba ativa e
 * devolve `#/comparar?cidades=<ibge1>,<ibge2>` (via {@link hashComparar}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se houver menos de {@link MIN_CIDADES_DUELO_EXCLUSIVOS} códigos.
 */
export function sortearDueloCidadesExclusivos(
  linhas: readonly { codigo: string }[],
  rng: () => number = Math.random,
): string | null {
  const codigos = codigosDistintosCidadesExclusivos(linhas);
  if (codigos.length < MIN_CIDADES_DUELO_EXCLUSIVOS) return null;

  const i = escolherIndiceCidadesExclusivos(codigos.length, rng);
  const primeiro = codigos[i]!;
  const resto = codigos.filter((_, j) => j !== i);
  const j = escolherIndiceCidadesExclusivos(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashComparar([primeiro, segundo]);
}

/** Só exibe "Cidade aleatória" com pelo menos 1 município no recorte. */
export function temCidadesParaAleatoriaExclusivos(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= 1;
}

/** Só exibe "Sortear duelo" com pelo menos 2 municípios distintos. */
export function temCidadesParaDueloExclusivos(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_CIDADES_DUELO_EXCLUSIVOS;
}

/**
 * Botão discreto "Cidade aleatória" (estilo Copiar link).
 * Devolve string vazia se o recorte tiver menos de 1 município.
 * Atributo: `data-exc-cid-aleatoria`.
 */
export function botaoCidadeAleatoriaExclusivos(
  linhas: readonly { codigo: string }[],
): string {
  const qtd = codigosDistintosCidadesExclusivos(linhas).length;
  if (!temCidadesParaAleatoriaExclusivos(qtd)) return "";
  return (
    `<button type="button" class="copiar-link exc-ctrl-geo-acao" data-exc-cid-aleatoria ` +
    `title="${esc("Abrir um município aleatório deste recorte")}" ` +
    `aria-label="${esc("Cidade aleatória deste recorte")}">` +
    `Cidade aleatória</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 municípios distintos.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 * Atributo: `data-exc-cid-duelo`.
 */
export function botaoSortearDueloCidadesExclusivos(
  linhas: readonly { codigo: string }[],
): string {
  const qtd = codigosDistintosCidadesExclusivos(linhas).length;
  if (!temCidadesParaDueloExclusivos(qtd)) return "";
  return (
    `<button type="button" class="copiar-link exc-ctrl-geo-acao" data-exc-cid-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois municípios distintos deste recorte para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois municípios")}">` +
    `Sortear duelo</button>`
  );
}

/**
 * Link do comparador de estados com os 2 ou 3 primeiros.
 * Precisa de pelo menos 2 estados.
 */
export function linkCompararTopEstadosExclusivos(
  estados: readonly Pick<EstadoExclusivosGeo, "uf">[],
): string | null {
  if (estados.length < 2) return null;
  return hashCompararEstados(estados.slice(0, 3).map((e) => e.uf));
}

/** Mínimo de UFs distintas no recorte para o duelo fazer sentido. */
export const MIN_ESTADOS_DUELO_EXCLUSIVOS = 2;

function clamparRngEstadosExclusivos(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceEstadosExclusivos(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngEstadosExclusivos(rng) * n));
}

/**
 * UFs distintas do recorte (trim + maiúsculas), ordem preservada.
 * Ignora siglas vazias e duplicatas. A lista deve já estar restrita à aba
 * ativa (Carros exclusivos ou Motos exclusivas) — nunca misturar.
 */
export function ufsDistintasEstadosExclusivos(
  linhas: readonly Pick<EstadoExclusivosGeo, "uf">[],
): string[] {
  const ufs: string[] = [];
  for (const l of linhas) {
    const uf = l.uf.trim().toUpperCase();
    if (!uf || ufs.includes(uf)) continue;
    ufs.push(uf);
  }
  return ufs;
}

/**
 * Sorteia um estado do recorte da aba ativa e devolve `#/estado/<UF>`
 * (via {@link hashEstado}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se o recorte estiver vazio.
 */
export function sortearEstadoExclusivos(
  linhas: readonly Pick<EstadoExclusivosGeo, "uf">[],
  rng: () => number = Math.random,
): string | null {
  const ufs = ufsDistintasEstadosExclusivos(linhas);
  if (ufs.length < 1) return null;
  const i = escolherIndiceEstadosExclusivos(ufs.length, rng);
  const uf = ufs[i];
  if (!uf) return null;
  return hashEstado(uf);
}

/**
 * Sorteia 2 estados distintos do recorte da aba ativa e devolve
 * `#/comparar/estados?itens=<UF1>,<UF2>` (via {@link hashCompararEstados}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se houver menos de {@link MIN_ESTADOS_DUELO_EXCLUSIVOS} UFs.
 */
export function sortearDueloEstadosExclusivos(
  linhas: readonly Pick<EstadoExclusivosGeo, "uf">[],
  rng: () => number = Math.random,
): string | null {
  const ufs = ufsDistintasEstadosExclusivos(linhas);
  if (ufs.length < MIN_ESTADOS_DUELO_EXCLUSIVOS) return null;

  const i = escolherIndiceEstadosExclusivos(ufs.length, rng);
  const primeiro = ufs[i]!;
  const resto = ufs.filter((_, j) => j !== i);
  const j = escolherIndiceEstadosExclusivos(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararEstados([primeiro, segundo]);
}

/** Só exibe "Estado aleatório" com pelo menos 1 UF no recorte. */
export function temEstadosParaAleatoriaExclusivos(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= 1;
}

/** Só exibe "Sortear duelo" com pelo menos 2 UFs distintas. */
export function temEstadosParaDueloExclusivos(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ESTADOS_DUELO_EXCLUSIVOS;
}

/**
 * Botão discreto "Estado aleatório" (estilo Copiar link).
 * Devolve string vazia se o recorte tiver menos de 1 estado.
 * Atributo: `data-exc-est-aleatoria`.
 */
export function botaoEstadoAleatorioExclusivos(
  linhas: readonly Pick<EstadoExclusivosGeo, "uf">[],
): string {
  const qtd = ufsDistintasEstadosExclusivos(linhas).length;
  if (!temEstadosParaAleatoriaExclusivos(qtd)) return "";
  return (
    `<button type="button" class="copiar-link exc-ctrl-geo-acao" data-exc-est-aleatoria ` +
    `title="${esc("Abrir um estado aleatório deste recorte")}" ` +
    `aria-label="${esc("Estado aleatório deste recorte")}">` +
    `Estado aleatório</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 UFs distintas.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 * Atributo: `data-exc-est-duelo`.
 */
export function botaoSortearDueloEstadosExclusivos(
  linhas: readonly Pick<EstadoExclusivosGeo, "uf">[],
): string {
  const qtd = ufsDistintasEstadosExclusivos(linhas).length;
  if (!temEstadosParaDueloExclusivos(qtd)) return "";
  return (
    `<button type="button" class="copiar-link exc-ctrl-geo-acao" data-exc-est-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois estados distintos deste recorte para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois estados")}">` +
    `Sortear duelo</button>`
  );
}

/**
 * Link do comparador de regiões com as 2 ou 3 primeiras.
 * Precisa de pelo menos 2 regiões.
 */
export function linkCompararRegioesExclusivos(
  regioes: readonly RegiaoExclusivosGeo[],
): string | null {
  if (regioes.length < 2) return null;
  return hashCompararRegioes(regioes.slice(0, 3).map((r) => r.slug));
}
