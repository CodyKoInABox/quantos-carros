/**
 * CSV da página `#/pesquisa`: resultado/ranking/quebra exibidos na consulta.
 * UTF-8 com BOM, separador ";" (Excel em português), escape RFC 4180 e
 * proteção contra formula injection — reutiliza helpers de `csv` / `ranking-csv`.
 */

import "./pesquisa-descoberta-moderno.css";
import { baixarCsv, mesReferenciaArquivo, numeroCsv } from "./csv";
import { botaoExportarCsvRanking, gerarCsvRanking } from "./ranking-csv";
import {
  NOTA_PLANILHAS_SEPARADAS,
  criteriosAtivos,
  type ComparativoPesquisa,
  type EstadoPesquisa,
  type LocalPesquisa,
  type ResultadoPesquisa,
} from "./pesquisa";

export { BOM_UTF8, protegerFormulaCsv, campoCsvRanking } from "./ranking-csv";

/** Atributo do botão "Exportar CSV" na `#/pesquisa`. */
export const ATTR_CSV_PESQUISA = "data-pq-csv";

/** Fonte oficial citada na coluna do CSV. */
export const FONTE_CSV_PESQUISA = "SENATRAN/IBGE";

export interface OpcoesCsvPesquisa {
  /** Placar A↔B quando a comparação de 2 locais está ativa. */
  comparativo?: ComparativoPesquisa | null;
  rotuloComparar?: string | null;
  /** Mês de referência da frota (`YYYY-MM`). */
  mes?: string;
}

/** True quando há linhas/itens tabulares para exportar. */
export function podeExportarCsvPesquisa(
  resultado: ResultadoPesquisa,
  comparativo?: ComparativoPesquisa | null,
): boolean {
  if (comparativo && comparativo.linhas.length > 0) return true;
  if (resultado.modo === "vazio") return false;
  if (resultado.modo === "multiplo") return resultado.kpis.length > 0;
  return true;
}

/** Parte de slug amigável (ASCII, hífens). */
function slugParte(bruto: string): string {
  return bruto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Local → token de arquivo (`sp`, `regiao-sul`, `municipio-3550308`). */
function slugLocalArquivo(local: LocalPesquisa): string | null {
  if (local.tipo === "brasil") return null;
  if (local.tipo === "uf") return local.uf.toLowerCase();
  if (local.tipo === "regiao") return "regiao-" + slugParte(local.slug);
  return "municipio-" + local.codigo;
}

/**
 * Nome: `quantos-carros-pesquisa[-mes][-criterios][-local][-vs-…].csv`
 * Ex.: `quantos-carros-pesquisa-cor-preta-sp.csv`
 */
export function nomeArquivoCsvPesquisa(e: EstadoPesquisa, mes = ""): string {
  const partes: string[] = ["quantos-carros-pesquisa"];
  const m = mesReferenciaArquivo(mes);
  if (m) partes.push(m);
  for (const c of criteriosAtivos(e, { tipos: [] })) {
    const id = slugParte(c.id);
    const valor = slugParte(c.valor);
    const trecho = valor ? id + "-" + valor : id;
    if (trecho) partes.push(trecho);
  }
  const local = slugLocalArquivo(e.local);
  if (local) partes.push(local);
  if (e.comparar) {
    partes.push("vs-" + (slugLocalArquivo(e.comparar) ?? "brasil"));
  }
  // Fallback se a consulta for só Brasil sem critérios.
  if (partes.length === 1 && !m) partes.push("brasil");
  return partes.join("-").slice(0, 120) + ".csv";
}

function itemRanking(nome: string, uf?: string): string {
  return uf ? `${nome} (${uf})` : nome;
}

/**
 * CSV do resultado atual da pesquisa (KPI, ranking ou placar A↔B).
 * Colunas claras em português; proteção contra injeção de fórmulas.
 */
export function csvResultadoPesquisa(
  _e: EstadoPesquisa,
  resultado: ResultadoPesquisa,
  rotuloLocal: string,
  opcoes: OpcoesCsvPesquisa = {},
): string {
  void _e;
  const cmp = opcoes.comparativo;
  const rotuloB = opcoes.rotuloComparar ?? "";
  const mes = (opcoes.mes ?? "").trim();
  const fonte = FONTE_CSV_PESQUISA;

  if (resultado.modo === "vazio") {
    return gerarCsvRanking(
      ["Localidade", "Mensagem", "Fonte", "Mes_Referencia"],
      [[rotuloLocal, "Nenhum critério selecionado", fonte, mes]],
    );
  }

  if (cmp && cmp.linhas.length > 0 && rotuloB) {
    const nota = cmp.multiplo ? NOTA_PLANILHAS_SEPARADAS : "";
    return gerarCsvRanking(
      [
        "Posicao",
        "Item",
        "Localidade_A",
        "Localidade_B",
        "Quantidade_A",
        "Quantidade_B",
        "Participacao_Pct_A",
        "Participacao_Pct_B",
        "Diferenca_Abs",
        "Diferenca_Rel_Pct",
        "Nota",
        "Fonte",
        "Mes_Referencia",
      ],
      cmp.linhas.map((l, i) => [
        i + 1,
        l.criterio.rotulo,
        rotuloLocal,
        rotuloB,
        l.totalA,
        l.totalB,
        numeroCsv(l.pctA, 4),
        numeroCsv(l.pctB, 4),
        l.diffAbs,
        numeroCsv(l.diffRel, 4),
        nota,
        fonte,
        mes,
      ]),
    );
  }

  if (resultado.modo === "multiplo") {
    return gerarCsvRanking(
      [
        "Posicao",
        "Item",
        "Localidade",
        "Quantidade",
        "Participacao_Pct",
        "Por_1000_Hab",
        "Valor",
        "Nota",
        "Fonte",
        "Mes_Referencia",
      ],
      resultado.kpis.map((k, i) => [
        i + 1,
        k.criterio.rotulo,
        rotuloLocal,
        k.total,
        numeroCsv(k.pct, 4),
        numeroCsv(k.porMil, 2),
        k.criterio.valor,
        NOTA_PLANILHAS_SEPARADAS,
        fonte,
        mes,
      ]),
    );
  }

  // Modo único: preferir a quebra/ranking quando houver linhas tabulares.
  if (resultado.ranking.length > 0) {
    return gerarCsvRanking(
      [
        "Posicao",
        "Item",
        "Localidade",
        "Quantidade",
        "Participacao_Pct",
        "Por_1000_Hab",
        "Criterio",
        "Valor",
        "Fonte",
        "Mes_Referencia",
      ],
      resultado.ranking.map((l, i) => [
        i + 1,
        itemRanking(l.nome, l.uf),
        rotuloLocal,
        l.qtd,
        numeroCsv(l.pct, 4),
        numeroCsv(l.porMil, 2),
        resultado.kpi.criterio.rotulo,
        resultado.kpi.criterio.valor,
        fonte,
        mes,
      ]),
    );
  }

  // KPI único sem ranking (ex.: município com um critério).
  return gerarCsvRanking(
    [
      "Posicao",
      "Item",
      "Localidade",
      "Quantidade",
      "Participacao_Pct",
      "Por_1000_Hab",
      "Valor",
      "Fonte",
      "Mes_Referencia",
    ],
    [
      [
        1,
        resultado.kpi.criterio.rotulo,
        rotuloLocal,
        resultado.kpi.total,
        numeroCsv(resultado.kpi.pct, 4),
        numeroCsv(resultado.kpi.porMil, 2),
        resultado.kpi.criterio.valor,
        fonte,
        mes,
      ],
    ],
  );
}

export interface OpcoesBotaoExportarCsvPesquisa {
  desabilitado?: boolean;
  ariaLabel?: string;
  contagem?: string;
}

/**
 * Botão "Exportar CSV" (toque ≥ 44px via `.rm-csv`, oculto em `@media print`).
 * Inclui `data-baixar-csv` para o atalho global e `data-pq-csv` específico.
 * Estilo de descoberta via seletor `[data-pq-csv]` no CSS dedicado —
 * sem `classeExtra`, para não quebrar o `.replace` do menu em
 * `pagina-pesquisa`.
 */
export function botaoExportarCsvPesquisa(
  opcoes: OpcoesBotaoExportarCsvPesquisa = {},
): string {
  return botaoExportarCsvRanking({
    dataAttr: ATTR_CSV_PESQUISA,
    desabilitado: opcoes.desabilitado,
    contagem: opcoes.contagem,
    ariaLabel:
      opcoes.ariaLabel ??
      "Exportar CSV do resultado da pesquisa (lista ou ranking visível)",
  });
}

/** Dispara o download do CSV da pesquisa (toast via `baixarCsv`). */
export function baixarCsvPesquisa(
  e: EstadoPesquisa,
  resultado: ResultadoPesquisa,
  rotuloLocal: string,
  opcoes: OpcoesCsvPesquisa = {},
): void {
  if (!podeExportarCsvPesquisa(resultado, opcoes.comparativo)) return;
  baixarCsv(
    nomeArquivoCsvPesquisa(e, opcoes.mes ?? ""),
    csvResultadoPesquisa(e, resultado, rotuloLocal, opcoes),
  );
}

/** Contagem de linhas exportáveis (para rótulo opcional do botão). */
export function contagemLinhasCsvPesquisa(
  resultado: ResultadoPesquisa,
  comparativo?: ComparativoPesquisa | null,
): number {
  if (comparativo && comparativo.linhas.length > 0)
    return comparativo.linhas.length;
  if (resultado.modo === "vazio") return 0;
  if (resultado.modo === "multiplo") return resultado.kpis.length;
  if (resultado.ranking.length > 0) return resultado.ranking.length;
  return 1;
}
