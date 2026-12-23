/**
 * CSV dos rankings (`#/ranking/estados`, `#/ranking/municipios`,
 * `#/ranking?tipo=marcas|modelos`): UTF-8 com BOM, separador ";" (Excel em
 * português), escape no estilo RFC 4180 e proteção contra formula injection.
 * Contas puras — o caller passa as linhas já filtradas/ordenadas da tela.
 */

import type { CelulaCsv } from "./csv";
import { BOM_UTF8, escaparCelulaCsv, numeroCsv } from "./csv";
import { esc } from "./html";
import {
  direcaoPadraoColunaRankingEstados,
  ehColunaOrdemRankingEstados,
  infoIndicadorEstados,
  slugBuscaRankingEstados,
} from "./ranking-estados";
import type {
  EstadoRankingEstados,
  ResultadoRankingEstados,
} from "./ranking-estados";
import {
  infoIndicadorEstado,
  normalizarOrdemMunicipios,
  reconciliarRegiaoUf,
  reconciliarTipoIndicador,
  slugBuscaRankingMunicipios,
} from "./ranking-municipios";
import type {
  EstadoRankingMunicipios,
  ResultadoRanking,
} from "./ranking-municipios";
import {
  minimoEfetivo,
  slugBuscaRankingMM,
  slugOrdemArquivoMM,
  sufixoArquivoExclusivasMM,
} from "./ranking-mm";
import type {
  EstadoRankingMM,
  LinhaRankingMM,
  TipoRankingMM,
} from "./ranking-mm";
import { slugTipo } from "./selecao";
import type { Tipo } from "./selecao";

export { BOM_UTF8 };

/** Prefixo perigoso no Excel/Sheets (=, +, -, @, tab, CR). */
const FORMULA_PERIGOSA = /^[=+\-@\t\r]/;

/**
 * Protege strings de texto contra CSV formula injection.
 * Números e vazios passam intactos; textos que começam com `= + - @` ganham `'`.
 */
export function protegerFormulaCsv(v: CelulaCsv): CelulaCsv {
  if (v === null || v === undefined) return v;
  if (typeof v === "number") return v;
  const s = String(v);
  if (!s || !FORMULA_PERIGOSA.test(s)) return s;
  return "'" + s;
}

/** Escapa no estilo RFC 4180 (separador ";") após sanitizar fórmulas em texto. */
export function campoCsvRanking(v: CelulaCsv): string {
  return escaparCelulaCsv(protegerFormulaCsv(v));
}

/** Alias estável para testes / reexportações legadas. */
export const campoCsv = campoCsvRanking;

/** Monta o CSV com BOM UTF-8, `;` e `\r\n`. */
export function gerarCsvRanking(
  colunas: readonly CelulaCsv[],
  linhas: readonly (readonly CelulaCsv[])[],
): string {
  const out = [colunas, ...linhas].map((l) => l.map(campoCsvRanking).join(";"));
  return BOM_UTF8 + out.join("\r\n") + "\r\n";
}

export interface OpcoesBotaoExportarCsv {
  /** Atributo de dados específico da página (ex.: `data-re-csv`). */
  dataAttr: string;
  /** Desabilita o botão (0 linhas). */
  desabilitado?: boolean;
  /** Sufixo no rótulo, ex.: `" (27 estados)"`. */
  contagem?: string;
  /** `aria-label` / `title` descritivo. */
  ariaLabel?: string;
  /** Classes extras (além de `cmp-link-cidade rm-csv baixar-csv`). */
  classeExtra?: string;
}

/**
 * Botão compacto "Exportar CSV" (toque ≥ 44px via CSS, oculto em `@media print`).
 * Inclui `data-baixar-csv` para o atalho de teclado global.
 */
export function botaoExportarCsvRanking(
  opcoes: OpcoesBotaoExportarCsv,
): string {
  const aria =
    opcoes.ariaLabel ??
    "Exportar CSV do ranking visível (filtro e ordenação ativos)";
  const classes = ["cmp-link-cidade", "rm-csv", "baixar-csv"];
  if (opcoes.classeExtra) classes.push(opcoes.classeExtra);
  return (
    `<button type="button" class="${esc(classes.join(" "))}" ` +
    `${opcoes.dataAttr} data-baixar-csv` +
    (opcoes.desabilitado ? " disabled" : "") +
    ` title="${esc(aria)}" aria-label="${esc(aria)}">` +
    "Exportar CSV" +
    (opcoes.contagem ? esc(opcoes.contagem) : "") +
    "</button>"
  );
}

function mesArquivo(mes: string | undefined): string | null {
  const m = (mes ?? "").trim();
  return /^\d{4}-\d{2}$/.test(m) ? m : null;
}

// ---------- Estados (`#/ranking/estados`) ----------

/**
 * CSV do ranking de estados na ordem/filtro ativos.
 * Colunas estáveis em português (ASCII) + mês de referência.
 */
export function csvRankingEstados(
  resultado: ResultadoRankingEstados,
  estado: EstadoRankingEstados,
  tipos: readonly Tipo[] = [],
  mes = "",
): string {
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  const info = infoIndicadorEstados({ tipo, indicador }, tipos);
  const cabecalho: string[] = [
    "Posicao",
    "UF",
    "Estado",
    "Regiao",
    "Municipios",
    "Populacao",
  ];
  if (indicador === "total") {
    cabecalho.push(
      tipo === "TOTAL" ? "Frota" : slugColunaIndicador(info.coluna),
    );
    cabecalho.push("Participacao_Pct");
  } else if (indicador === "por-mil") {
    cabecalho.push("Frota", "Participacao_Pct", "Por_1000_Hab");
  } else {
    cabecalho.push(
      "Frota",
      "Participacao_Pct",
      slugColunaIndicador(info.coluna),
    );
  }
  cabecalho.push("Mes_Referencia");

  const formatar = (v: number) =>
    info.formato === "inteiro"
      ? String(v)
      : info.formato === "por-mil"
        ? numeroCsv(v, 1)
        : numeroCsv(v, 2);

  const linhas = resultado.linhas.map((l) => {
    const campos: CelulaCsv[] = [
      l.posicao,
      l.uf,
      l.nome,
      l.regiao,
      l.municipios,
      l.populacao,
    ];
    if (indicador === "total") {
      campos.push(tipo === "TOTAL" ? l.total : formatar(l.valor!));
      campos.push(l.pctBrasil === null ? "" : numeroCsv(l.pctBrasil, 2));
    } else {
      campos.push(
        l.total,
        l.pctBrasil === null ? "" : numeroCsv(l.pctBrasil, 2),
        formatar(l.valor!),
      );
    }
    campos.push(mes);
    return campos;
  });

  return gerarCsvRanking(cabecalho, linhas);
}

/** Nome: `quantos-carros-ranking-estados-2026-10[-filtros].csv`. */
export function nomeArquivoCsvEstados(
  estado: EstadoRankingEstados,
  mes = "",
): string {
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  const ordenarPor = ehColunaOrdemRankingEstados(estado.ordenarPor)
    ? estado.ordenarPor
    : "valor";
  const padraoDir = direcaoPadraoColunaRankingEstados(ordenarPor);
  const slugBusca = slugBuscaRankingEstados(estado.q);
  return (
    [
      "quantos-carros-ranking-estados",
      mesArquivo(mes),
      indicador !== "total" ? indicador : null,
      tipo !== "TOTAL" ? slugTipo(tipo) : null,
      estado.regiao ? estado.regiao : null,
      ordenarPor !== "valor" ? ordenarPor.toLowerCase() : null,
      estado.ordem !== padraoDir
        ? estado.ordem === "asc"
          ? "menores"
          : "maiores"
        : null,
      slugBusca || null,
    ]
      .filter(Boolean)
      .join("-") + ".csv"
  );
}

// ---------- Municípios (`#/ranking/municipios`) ----------

export function csvRankingMunicipios(
  resultado: ResultadoRanking,
  estado: EstadoRankingMunicipios,
  tipos: readonly Tipo[] = [],
  mes = "",
): string {
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  const info = infoIndicadorEstado({ tipo, indicador }, tipos);
  const cabecalho: string[] = [
    "Posicao",
    "Codigo_IBGE",
    "Municipio",
    "UF",
    "Populacao",
  ];
  if (indicador === "total") {
    cabecalho.push(
      tipo === "TOTAL" ? "Frota" : slugColunaIndicador(info.coluna),
    );
  } else if (indicador === "por-mil") {
    cabecalho.push("Frota", "Por_1000_Hab");
  } else {
    cabecalho.push("Frota", slugColunaIndicador(info.coluna));
  }
  cabecalho.push("Mes_Referencia");

  const formatar = (v: number) =>
    info.formato === "inteiro"
      ? String(v)
      : info.formato === "por-mil"
        ? numeroCsv(v, 1)
        : numeroCsv(v, 2);

  const linhas = resultado.linhas.map((l) => {
    const campos: CelulaCsv[] = [
      l.posicao,
      l.codigo,
      l.nome,
      l.uf,
      l.populacao,
    ];
    if (indicador === "total") {
      campos.push(tipo === "TOTAL" ? l.total : formatar(l.valor!));
    } else {
      campos.push(l.total, formatar(l.valor!));
    }
    campos.push(mes);
    return campos;
  });

  return gerarCsvRanking(cabecalho, linhas);
}

/** Nome: `quantos-carros-ranking-municipios-2026-10[-filtros].csv`. */
export function nomeArquivoCsv(
  estado: EstadoRankingMunicipios,
  mes = "",
): string {
  const { regiao, uf } = reconciliarRegiaoUf(estado.regiao, estado.uf);
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  const ordem = normalizarOrdemMunicipios(estado.ordem);
  const sufixoOrdem = (() => {
    if (ordem.coluna === "valor") return ordem.crescente ? "menores" : null;
    const dir = ordem.crescente ? "asc" : "desc";
    return ordem.coluna + "-" + dir;
  })();
  const slugBusca = slugBuscaRankingMunicipios(estado.q);
  return (
    [
      "quantos-carros-ranking-municipios",
      mesArquivo(mes),
      indicador !== "total" ? indicador : null,
      tipo !== "TOTAL" ? slugTipo(tipo) : null,
      uf ? uf.toLowerCase() : regiao ? regiao : null,
      estado.pop > 0 ? "pop-" + estado.pop : null,
      estado.porte ? "porte-" + estado.porte : null,
      sufixoOrdem,
      slugBusca || null,
    ]
      .filter(Boolean)
      .join("-") + ".csv"
  );
}

// ---------- Marcas / modelos (`#/ranking?tipo=marcas|modelos`) ----------

export interface OpcoesCsvRankingMM {
  mes?: string;
  /** Frota do lugar (Brasil/UF) para `Participacao_Pct`. */
  totalFrota?: number;
}

export function csvRankingMM(
  linhas: readonly LinhaRankingMM[],
  tipo: TipoRankingMM,
  comDetalhes: boolean,
  opcoes: OpcoesCsvRankingMM = {},
): string {
  const mes = opcoes.mes ?? "";
  const totalFrota = opcoes.totalFrota ?? 0;
  const cab: string[] = [
    "Posicao",
    tipo === "marcas" ? "Marca" : "Modelo",
    "Frota",
    "Participacao_Pct",
  ];
  if (comDetalhes)
    cab.push("Idade_Media_Anos", "Importados", "Importados_Pct", "Municipios");
  cab.push("Mes_Referencia");

  const out = linhas.map((l) => {
    const campos: CelulaCsv[] = [
      l.pos,
      l.nome,
      l.qtd,
      totalFrota > 0 ? numeroCsv((l.qtd / totalFrota) * 100, 2) : "",
    ];
    if (comDetalhes) {
      const d = l.detalhe;
      campos.push(
        d?.idade != null ? numeroCsv(d.idade, 1) : "",
        d ? d.importados : "",
        d && l.qtd > 0 ? numeroCsv((d.importados / l.qtd) * 100, 1) : "",
        d ? d.municipios : "",
      );
    }
    campos.push(mes);
    return campos;
  });

  return gerarCsvRanking(cab, out);
}

/** Nome: `quantos-carros-ranking-marcas-2026-10[-filtros].csv`. */
export function nomeArquivoCsvMM(
  uf: string | null,
  tipo: TipoRankingMM,
  e: EstadoRankingMM,
  mes = "",
): string {
  const min = minimoEfetivo(e);
  const slugBusca = slugBuscaRankingMM(e.q ?? "");
  return (
    [
      "quantos-carros-ranking",
      tipo,
      mesArquivo(mes),
      uf ? uf.toLowerCase() : null,
      slugOrdemArquivoMM(e),
      min > 0 ? "min-" + min : null,
      sufixoArquivoExclusivasMM(e.exclusivas),
      e.comModelo ? "com-modelo" : null,
      slugBusca || null,
    ]
      .filter(Boolean)
      .join("-") + ".csv"
  );
}

/** Rótulo de indicador → identificador estável de coluna CSV. */
function slugColunaIndicador(rotulo: string): string {
  const s = rotulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/%/g, "Pct")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return s || "Valor";
}
