/**
 * Resumo automático ("Em resumo") e CSV da tabela comparativa em
 * `#/comparar` (municípios, estados e regiões). Contas e texto puros —
 * sem DOM além dos helpers de botão/HTML.
 */

import type { CelulaCsv } from "./csv";
import { BOM_UTF8, baixarCsv, escaparCelulaCsv, numeroCsv } from "./csv";
import type { Dados } from "./dados";
import { formatarDecimal, formatarInteiro, formatarPorMil } from "./format";
import { esc } from "./html";
import { protegerFormulaCsv } from "./ranking-csv";
import { agregarLugar, coluna, regiaoPorSlug } from "./regiao-estado";
import { qtdColunaFrota } from "./comparar-ranking-ux";
import { resumoCidade } from "./comparar";
import { resumoEstado } from "./comparar-estados";
import { resumoRegiao } from "./comparar-regioes";

/** Atributo do botão "Exportar CSV" do comparador territorial. */
export const ATTR_CSV_COMPARACAO = "data-cmp-csv";

/** Uma linha da tabela comparativa (e entrada do resumo). */
export interface ItemComparacaoResumoCsv {
  nome: string;
  total: number | null;
  populacao: number | null;
  porMil: number | null;
  automoveis: number | null;
  motocicletas: number | null;
  caminhoes: number | null;
  onibus: number | null;
}

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const CABECALHO_CSV = [
  "Nome",
  "Frota Total",
  "População",
  "Veículos por 1.000 hab.",
  "Automóveis",
  "Motocicletas",
  "Caminhões",
  "Ônibus",
  "Mês de Referência",
] as const;

function finito(v: number | null | undefined): number | null {
  return v === null || v === undefined || !Number.isFinite(v) ? null : v;
}

/**
 * Índices dos líderes (maior valor finito). Empates compartilham a liderança.
 * Lista vazia se ninguém tiver valor.
 */
export function indicesLideres(
  valores: readonly (number | null | undefined)[],
): number[] {
  let max: number | null = null;
  for (const v of valores) {
    const n = finito(v);
    if (n === null) continue;
    if (max === null || n > max) max = n;
  }
  if (max === null) return [];
  const out: number[] = [];
  valores.forEach((v, i) => {
    if (finito(v) === max) out.push(i);
  });
  return out;
}

/**
 * Melhor valor entre quem não está em `excluir` (2º colocado).
 * Null se não houver segundo com dado.
 */
export function valorSegundo(
  valores: readonly (number | null | undefined)[],
  excluir: readonly number[],
): number | null {
  const set = new Set(excluir);
  let max: number | null = null;
  valores.forEach((v, i) => {
    if (set.has(i)) return;
    const n = finito(v);
    if (n === null) return;
    if (max === null || n > max) max = n;
  });
  return max;
}

/**
 * Texto da vantagem do líder sobre o 2º: "N vezes" (≥2×) ou "% a mais".
 * Null em empate, sem 2º, ou divisão por zero.
 */
export function textoVantagemSobreSegundo(
  lider: number,
  segundo: number | null,
): string | null {
  if (segundo === null || !Number.isFinite(lider) || !Number.isFinite(segundo))
    return null;
  if (lider === segundo) return null;
  if (segundo <= 0) return null;
  const razao = lider / segundo;
  if (!Number.isFinite(razao) || razao <= 1) return null;
  if (razao >= 2) return `${umaCasa.format(razao)} vezes`;
  const pct = ((lider - segundo) / segundo) * 100;
  if (!Number.isFinite(pct)) return null;
  // formatarVariacaoPct inclui "+"; para prosa usamos só o número + "a mais".
  return `${formatarDecimal(Math.abs(pct))}% a mais`;
}

function juntarNomes(nomes: readonly string[]): string {
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return nomes[0]!;
  if (nomes.length === 2) return `${nomes[0]} e ${nomes[1]}`;
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

function fraseFrota(itens: readonly ItemComparacaoResumoCsv[]): string | null {
  const totais = itens.map((i) => i.total);
  const lid = indicesLideres(totais);
  if (!lid.length) return null;
  const nomes = lid.map((i) => itens[i]!.nome);
  const valorLider = finito(totais[lid[0]!])!;
  if (lid.length > 1) {
    return `${juntarNomes(nomes)} empatam na maior frota (${formatarInteiro(valorLider)} veículos)`;
  }
  const segundo = valorSegundo(totais, lid);
  const nome = nomes[0]!;
  const vant = textoVantagemSobreSegundo(valorLider, segundo);
  if (vant && segundo !== null) {
    const nomeSegundo = (() => {
      let melhor: number | null = null;
      let idx = -1;
      totais.forEach((v, i) => {
        if (lid.includes(i)) return;
        const n = finito(v);
        if (n === null) return;
        if (melhor === null || n > melhor) {
          melhor = n;
          idx = i;
        }
      });
      return idx >= 0 ? itens[idx]!.nome : null;
    })();
    if (nomeSegundo) {
      if (vant.endsWith("vezes")) {
        return `${nome} tem a maior frota (${formatarInteiro(valorLider)} veículos), ${vant} a de ${nomeSegundo}`;
      }
      return `${nome} tem a maior frota (${formatarInteiro(valorLider)} veículos), ${vant} que ${nomeSegundo}`;
    }
  }
  return `${nome} tem a maior frota, com ${formatarInteiro(valorLider)} veículos`;
}

function fraseMotorizacao(
  itens: readonly ItemComparacaoResumoCsv[],
): string | null {
  const taxas = itens.map((i) => i.porMil);
  const lid = indicesLideres(taxas);
  if (!lid.length) return null;
  const nomes = lid.map((i) => itens[i]!.nome);
  const valorLider = finito(taxas[lid[0]!])!;
  if (lid.length > 1) {
    return `Em motorização, ${juntarNomes(nomes)} empatam com ${formatarPorMil(valorLider)} veículos por 1.000 hab.`;
  }
  const segundo = valorSegundo(taxas, lid);
  const nome = nomes[0]!;
  const vant = textoVantagemSobreSegundo(valorLider, segundo);
  if (vant && segundo !== null) {
    const nomeSegundo = (() => {
      let melhor: number | null = null;
      let idx = -1;
      taxas.forEach((v, i) => {
        if (lid.includes(i)) return;
        const n = finito(v);
        if (n === null) return;
        if (melhor === null || n > melhor) {
          melhor = n;
          idx = i;
        }
      });
      return idx >= 0 ? itens[idx]!.nome : null;
    })();
    if (nomeSegundo) {
      if (vant.endsWith("vezes")) {
        return `Em motorização, ${nome} lidera com ${formatarPorMil(valorLider)} por 1.000 hab., ${vant} a taxa de ${nomeSegundo}`;
      }
      return `Em motorização, ${nome} lidera com ${formatarPorMil(valorLider)} por 1.000 hab., ${vant} que ${nomeSegundo}`;
    }
  }
  return `Em motorização, ${nome} lidera com ${formatarPorMil(valorLider)} veículos por 1.000 hab.`;
}

/**
 * Resumo automático em 1–2 frases legíveis (português).
 * Destaca maior frota e maior motorização; lida com empates e dados ausentes
 * sem dividir por zero. String vazia se não houver o que dizer (≥2 itens).
 */
export function textoEmResumoComparacao(
  itens: readonly ItemComparacaoResumoCsv[],
): string {
  if (itens.length < 2) return "";
  const partes = [fraseFrota(itens), fraseMotorizacao(itens)].filter(
    (p): p is string => !!p,
  );
  if (!partes.length) return "";
  return partes.map((p) => (p.endsWith(".") ? p : p + ".")).join(" ");
}

/** Card curto "Em resumo" (HTML seguro). Vazio se não houver texto. */
export function htmlEmResumoComparacao(
  itens: readonly ItemComparacaoResumoCsv[],
): string {
  const texto = textoEmResumoComparacao(itens);
  if (!texto) return "";
  return (
    `<section class="cmp-em-resumo" aria-label="Em resumo">` +
    `<h3 class="lug-resumo-titulo">Em resumo</h3>` +
    `<p class="cmp-em-resumo-texto">${esc(texto)}</p>` +
    `</section>`
  );
}

/** Escapa célula após proteção contra formula injection (RFC 4180 + `;`). */
export function campoCsvComparacao(v: CelulaCsv): string {
  return escaparCelulaCsv(protegerFormulaCsv(v));
}

/** Monta CSV com BOM UTF-8, `;` e `\r\n`. */
export function gerarCsvComparacao(
  colunas: readonly CelulaCsv[],
  linhas: readonly (readonly CelulaCsv[])[],
): string {
  const out = [colunas, ...linhas].map((l) =>
    l.map(campoCsvComparacao).join(";"),
  );
  return BOM_UTF8 + out.join("\r\n") + "\r\n";
}

function celulaNum(v: number | null | undefined): CelulaCsv {
  const n = finito(v);
  return n === null ? "" : n;
}

function celulaPorMil(v: number | null | undefined): CelulaCsv {
  const n = finito(v);
  return n === null ? "" : numeroCsv(n, 1);
}

/**
 * CSV da tabela comparativa (uma linha por lugar).
 * Colunas: Nome, Frota Total, População, Veículos por 1.000 hab.,
 * Automóveis, Motocicletas, Caminhões, Ônibus, Mês de Referência.
 */
export function csvTabelaComparacao(
  itens: readonly ItemComparacaoResumoCsv[],
  mes: string,
): string {
  const linhas = itens.map((i) => [
    i.nome,
    celulaNum(i.total),
    celulaNum(i.populacao),
    celulaPorMil(i.porMil),
    celulaNum(i.automoveis),
    celulaNum(i.motocicletas),
    celulaNum(i.caminhoes),
    celulaNum(i.onibus),
    mes,
  ]);
  return gerarCsvComparacao(CABECALHO_CSV, linhas);
}

function mesArquivo(mes: string | undefined): string | null {
  const m = (mes ?? "").trim();
  return /^\d{4}-\d{2}$/.test(m) ? m : null;
}

/** Nome: `quantos-carros-comparacao-2026-10.csv`. */
export function nomeArquivoCsvTabelaComparacao(mes = ""): string {
  const partes = ["quantos-carros-comparacao", mesArquivo(mes)].filter(Boolean);
  return partes.join("-") + ".csv";
}

export interface OpcoesBotaoExportarCsvComparacao {
  desabilitado?: boolean;
  ariaLabel?: string;
}

/**
 * Botão "Exportar CSV" (toque ≥ 44px via `.rm-csv`, oculto em `@media print`).
 * Inclui `data-baixar-csv` para o atalho global e `data-cmp-csv` específico.
 */
export function botaoExportarCsvComparacao(
  opcoes: OpcoesBotaoExportarCsvComparacao = {},
): string {
  const aria =
    opcoes.ariaLabel ??
    "Exportar CSV da tabela comparativa (indicadores lado a lado)";
  return (
    `<button type="button" class="cmp-link-cidade rm-csv baixar-csv" ` +
    `${ATTR_CSV_COMPARACAO} data-baixar-csv` +
    (opcoes.desabilitado ? " disabled" : "") +
    ` title="${esc(aria)}" aria-label="${esc(aria)}">` +
    "Exportar CSV</button>"
  );
}

/** Dispara o download do CSV da comparação (toast via `baixarCsv`). */
export function baixarCsvTabelaComparacao(
  itens: readonly ItemComparacaoResumoCsv[],
  mes: string,
): void {
  if (itens.length < 2) return;
  baixarCsv(
    nomeArquivoCsvTabelaComparacao(mes),
    csvTabelaComparacao(itens, mes),
  );
}

// ---------- montagem a partir dos dados ----------

function tiposDaLinha(
  dados: Dados,
  linha: readonly number[] | undefined,
): Pick<
  ItemComparacaoResumoCsv,
  "automoveis" | "motocicletas" | "caminhoes" | "onibus"
> {
  return {
    automoveis: qtdColunaFrota(dados.frota.colunas, linha, "AUTOMOVEL"),
    motocicletas: qtdColunaFrota(dados.frota.colunas, linha, "MOTOCICLETA"),
    caminhoes: qtdColunaFrota(dados.frota.colunas, linha, "CAMINHAO"),
    onibus: qtdColunaFrota(dados.frota.colunas, linha, "ONIBUS"),
  };
}

function tiposDoAgregado(
  dados: Dados,
  ufs: readonly string[],
): Pick<
  ItemComparacaoResumoCsv,
  "automoveis" | "motocicletas" | "caminhoes" | "onibus"
> {
  const a = agregarLugar(dados, [...ufs]);
  return {
    automoveis: coluna(dados.frota, a, "AUTOMOVEL"),
    motocicletas: coluna(dados.frota, a, "MOTOCICLETA"),
    caminhoes: coluna(dados.frota, a, "CAMINHAO"),
    onibus: coluna(dados.frota, a, "ONIBUS"),
  };
}

/** Itens do comparador de municípios (≥1 código válido). */
export function itensComparacaoMunicipios(
  dados: Dados,
  codigos: readonly string[],
): ItemComparacaoResumoCsv[] {
  const out: ItemComparacaoResumoCsv[] = [];
  for (const codigo of codigos) {
    const r = resumoCidade(dados, codigo);
    if (!r) continue;
    out.push({
      nome: `${r.nome} (${r.uf})`,
      total: r.total,
      populacao: r.populacao,
      porMil: r.porMil,
      ...tiposDaLinha(dados, dados.frota.municipios[codigo]),
    });
  }
  return out;
}

/** Itens do comparador de estados. */
export function itensComparacaoEstados(
  dados: Dados,
  ufs: readonly string[],
): ItemComparacaoResumoCsv[] {
  const out: ItemComparacaoResumoCsv[] = [];
  for (const uf of ufs) {
    const r = resumoEstado(dados, uf);
    if (!r) continue;
    out.push({
      nome: `${r.nome} (${r.uf})`,
      total: r.total,
      populacao: r.populacao,
      porMil: r.porMil,
      ...tiposDoAgregado(dados, [uf]),
    });
  }
  return out;
}

/** Itens do comparador de regiões. */
export function itensComparacaoRegioes(
  dados: Dados,
  slugs: readonly string[],
): ItemComparacaoResumoCsv[] {
  const br = agregarLugar(dados, null).total;
  const out: ItemComparacaoResumoCsv[] = [];
  for (const slug of slugs) {
    const r = resumoRegiao(dados, slug, null, br);
    if (!r) continue;
    const ufs = regiaoPorSlug(slug)?.ufs ?? [];
    out.push({
      nome: r.nome,
      total: r.total,
      populacao: r.populacao,
      porMil: r.porMil,
      ...tiposDoAgregado(dados, ufs),
    });
  }
  return out;
}
