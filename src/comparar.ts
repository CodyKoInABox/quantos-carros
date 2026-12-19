/** Comparador de cidades: leitura/escrita da URL e contas puras (sem DOM). */

import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import { mesmaUf, posicao, taxasPorMil } from "./estatisticas";
import { esc } from "./html";
import { regiaoDaUf } from "./regiao-estado-base";
import { porMilHabitantes } from "./selecao";
import type { ValorSerie } from "./historico";

export const MAX_CIDADES = 3;

/** Separa o caminho e a consulta de um hash ("#/comparar?cidades=1" → ["#/comparar", "cidades=1"]). */
function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/** O hash é a página do comparador? */
export function ehRotaComparar(hash: string): boolean {
  return /^#\/comparar\/?$/.test(partesHash(hash)[0]);
}

/**
 * Códigos das cidades em "#/comparar?cidades=3550308,3304557".
 * Aceita vírgula ou "%2C", ignora códigos inválidos ou inexistentes, remove repetidos
 * e mantém no máximo 3, na ordem da URL.
 */
export function lerCidadesComparar(
  hash: string,
  existe?: (codigo: string) => boolean,
): string[] {
  if (!ehRotaComparar(hash)) return [];
  const bruto = new URLSearchParams(partesHash(hash)[1]).get("cidades") ?? "";
  const out: string[] = [];
  for (const parte of bruto.split(",")) {
    const c = parte.trim();
    if (!/^\d{7}$/.test(c) || out.includes(c)) continue;
    if (existe && !existe(c)) continue;
    out.push(c);
    if (out.length >= MAX_CIDADES) break;
  }
  return out;
}

/** Hash do comparador com as cidades dadas (normalizadas). */
export function hashComparar(cidades: readonly string[]): string {
  const lista = lerCidadesComparar(
    "#/comparar?cidades=" + cidades.map(encodeURIComponent).join(","),
  );
  return lista.length ? "#/comparar?cidades=" + lista.join(",") : "#/comparar";
}

/**
 * Reescreve só `cidades` no hash do comparador, preservando os demais
 * parâmetros de query (ex.: `?foo=1`).
 */
export function hashCompararAtualizarCidades(
  hashAtual: string,
  cidades: readonly string[],
): string {
  const lista = lerCidadesComparar(
    "#/comparar?cidades=" + cidades.map(encodeURIComponent).join(","),
  );
  const params = new URLSearchParams(partesHash(hashAtual)[1]);
  const restos: string[] = [];
  for (const [chave, valor] of params) {
    if (chave === "cidades") continue;
    restos.push(encodeURIComponent(chave) + "=" + encodeURIComponent(valor));
  }
  const partes: string[] = [];
  if (lista.length) partes.push("cidades=" + lista.join(","));
  partes.push(...restos);
  return "#/comparar" + (partes.length ? "?" + partes.join("&") : "");
}

/** Adiciona uma cidade ao fim (sem repetir, até 3). */
export function adicionarCidade(
  cidades: readonly string[],
  codigo: string,
): string[] {
  if (cidades.includes(codigo) || cidades.length >= MAX_CIDADES)
    return [...cidades];
  return [...cidades, codigo];
}

export function removerCidade(
  cidades: readonly string[],
  codigo: string,
): string[] {
  return cidades.filter((c) => c !== codigo);
}

/** Move a cidade da posição `i` uma casa para a esquerda ou para a direita. */
export function moverCidade(
  cidades: readonly string[],
  i: number,
  direcao: 1 | -1,
): string[] {
  const out = [...cidades];
  const j = i + direcao;
  if (i < 0 || i >= out.length || j < 0 || j >= out.length) return out;
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

export interface PosicaoRanking {
  posicao: number;
  de: number;
}

export interface ResumoCidade {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number | null;
  porMil: number | null;
  automoveisPorMil: number | null;
  motosPorMil: number | null;
  posUfTotal: PosicaoRanking | null;
  posBrTotal: PosicaoRanking | null;
  posUfPorMil: PosicaoRanking | null;
  posBrPorMil: PosicaoRanking | null;
}

/** Números gerais de uma cidade para o resumo do comparador. */
export function resumoCidade(
  dados: Dados,
  codigo: string,
): ResumoCidade | null {
  const m = dados.municipios[codigo];
  if (!m) return null;
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const taxas = taxasPorMil(totais, dados.municipios);
  const linha = dados.frota.municipios[codigo];
  const col = (c: string) => {
    const i = dados.frota.colunas.indexOf(c);
    return linha && i >= 0 ? (linha[i] ?? 0) : null;
  };
  const total = totais.get(codigo) ?? null;
  const auto = col("AUTOMOVEL");
  const moto = col("MOTOCICLETA");
  const uf = mesmaUf(codigo);
  return {
    codigo,
    nome: m.nome,
    uf: m.uf,
    populacao: m.populacao,
    total,
    porMil: total === null ? null : porMilHabitantes(total, m.populacao),
    automoveisPorMil:
      auto === null ? null : porMilHabitantes(auto, m.populacao),
    motosPorMil: moto === null ? null : porMilHabitantes(moto, m.populacao),
    posUfTotal: posicao(totais, codigo, uf),
    posBrTotal: posicao(totais, codigo),
    posUfPorMil: posicao(taxas, codigo, uf),
    posBrPorMil: posicao(taxas, codigo),
  };
}

/**
 * Índices dos líderes entre os valores (maior, ou menor se `menorMelhor`).
 * Empates parciais destacam todos os empatados em 1º; com menos de 2 valores
 * finitos, empate total, ou maior ≤ 0 (quando maior é melhor), ninguém.
 */
export function lideres(
  valores: readonly (number | null | undefined)[],
  menorMelhor = false,
): number[] {
  const validos: { i: number; v: number }[] = [];
  for (let i = 0; i < valores.length; i++) {
    const v = valores[i];
    if (typeof v === "number" && Number.isFinite(v)) validos.push({ i, v });
  }
  if (validos.length < 2) return [];
  const nums = validos.map((x) => x.v);
  const alvo = menorMelhor ? Math.min(...nums) : Math.max(...nums);
  // Contagem/% com zero = ausência: não há líder se o melhor valor não é positivo.
  if (!menorMelhor && alvo <= 0) return [];
  if (validos.every((x) => x.v === alvo)) return [];
  return validos.filter((x) => x.v === alvo).map((x) => x.i);
}

/** Título discreto da célula líder (`title`). */
export function tituloLider(menorMelhor = false): string {
  return menorMelhor ? "Melhor posição" : "Maior valor";
}

/**
 * Célula numérica do comparador, com destaque do líder quando couber.
 * `classe` é o class completo sem o `cmp-lider` (ex.: `"num"` ou `"num cmp-tipo"`).
 */
export function celulaLider(
  classe: string,
  rotulo: string,
  conteudo: string,
  ehLider: boolean,
  menorMelhor = false,
): string {
  return (
    `<td class="${classe}${ehLider ? " cmp-lider" : ""}"` +
    (ehLider ? ` title="${tituloLider(menorMelhor)}"` : "") +
    ` data-rotulo="${esc(rotulo)}">` +
    conteudo +
    (ehLider ? '<span class="sr-only"> (destaque)</span>' : "") +
    "</td>"
  );
}

export interface LinhaTipo {
  coluna: string;
  rotulo: string;
  /** Por cidade: quantidade e % da frota total. */
  valores: { qtd: number; pct: number | null }[];
  maior: number;
}

/** Distribuição por tipo de veículo de cada cidade, ordenada pela maior quantidade. */
export function distribuicaoTipos(
  dados: Dados,
  cidades: readonly string[],
): LinhaTipo[] {
  const idx = (c: string) => dados.frota.colunas.indexOf(c);
  const it = idx("TOTAL");
  const linhas: LinhaTipo[] = [];
  for (const t of dados.meta.tipos) {
    const i = idx(t.coluna);
    if (t.coluna === "TOTAL" || i < 0) continue;
    const valores = cidades.map((c) => {
      const linha = dados.frota.municipios[c];
      const qtd = linha?.[i] ?? 0;
      const total = it >= 0 ? (linha?.[it] ?? 0) : 0;
      return { qtd, pct: total > 0 ? (qtd / total) * 100 : null };
    });
    const maior = Math.max(0, ...valores.map((v) => v.qtd));
    if (maior > 0)
      linhas.push({ coluna: t.coluna, rotulo: t.rotulo, valores, maior });
  }
  return linhas.sort((a, b) => b.maior - a.maior);
}

/**
 * Índice com base 100 no primeiro recorte com valor (dez/2013, ou o primeiro
 * recorte com dados para municípios criados depois, como Boa Esperança do Norte).
 * `null` continua `null`; se a base for zero, tudo vira `null`.
 */
export function indiceBase100(serie: readonly ValorSerie[]): ValorSerie[] {
  const base = serie.find((v) => v !== null && v !== undefined);
  if (base === undefined || base === null || base === 0)
    return serie.map(() => null);
  return serie.map((v) =>
    v === null || v === undefined ? null : (v / base) * 100,
  );
}

/** Crescimento do primeiro recorte com valor até o último; null se não houver dados. */
export function crescimentoSerie(serie: readonly ValorSerie[]): {
  de: number;
  inicio: number;
  fim: number;
  pct: number | null;
} | null {
  const i = serie.findIndex((v) => v !== null && v !== undefined);
  const fim = serie[serie.length - 1];
  if (i < 0 || fim === null || fim === undefined) return null;
  const inicio = serie[i]!;
  return {
    de: i,
    inicio,
    fim,
    pct: inicio === 0 ? null : ((fim - inicio) / inicio) * 100,
  };
}

export interface ItemParticipacao {
  chave: string;
  rotulo: string;
  qtd: number;
  pct: number | null;
}

/** Os `n` maiores itens de uma contagem, com % do total. */
export function topItens(
  itens: { chave: string; rotulo: string; qtd: number }[],
  total: number,
  n = 5,
): ItemParticipacao[] {
  return [...itens]
    .filter((i) => i.qtd > 0)
    .sort((a, b) => b.qtd - a.qtd || a.rotulo.localeCompare(b.rotulo, "pt-BR"))
    .slice(0, n)
    .map((i) => ({ ...i, pct: total > 0 ? (i.qtd / total) * 100 : null }));
}

/** Grupos de combustível mostrados no comparador. */
export const GRUPOS_COMBUSTIVEL: { rotulo: string; slugs: string[] }[] = [
  { rotulo: "Flex (álcool/gasolina)", slugs: ["alcool-gasolina"] },
  { rotulo: "Gasolina", slugs: ["gasolina"] },
  { rotulo: "Diesel", slugs: ["diesel"] },
  {
    rotulo: "Elétrico / híbrido",
    slugs: [
      "gasolina-eletrico",
      "eletrico-fonte-externa",
      "eletrico",
      "eletrico-fonte-interna",
      "gasolina-alcool-eletrico",
      "hibrido",
      "hibrido-plug-in",
      "diesel-eletrico",
      "etanol-eletrico",
    ],
  },
  { rotulo: "Álcool", slugs: ["alcool"] },
];

/** Quantidade e % de cada grupo de combustível. */
export function gruposCombustivel(
  combustivel: Map<string, number> | undefined,
): { rotulo: string; qtd: number; pct: number | null }[] {
  const total = combustivel
    ? [...combustivel.values()].reduce((a, b) => a + b, 0)
    : 0;
  return GRUPOS_COMBUSTIVEL.map((g) => {
    const qtd = combustivel
      ? g.slugs.reduce((a, s) => a + (combustivel.get(s) ?? 0), 0)
      : 0;
    return {
      rotulo: g.rotulo,
      qtd,
      pct: total > 0 ? (qtd / total) * 100 : null,
    };
  });
}

/**
 * Escopo geográfico do ranking de municípios a partir das UFs comparadas:
 * mesma UF → `{ uf }`; mesma região → `{ regiao }`; senão Brasil (`{}`).
 */
export function escopoRankingCidades(ufs: readonly string[]): {
  uf?: string;
  regiao?: string;
} {
  if (ufs.length === 0) return {};
  const norm = ufs.map((u) => u.toUpperCase());
  const primeira = norm[0]!;
  if (norm.every((u) => u === primeira)) return { uf: primeira };
  const slugs = norm.map((u) => regiaoDaUf(u)?.slug);
  const slug = slugs[0];
  if (slug && slugs.every((s) => s === slug)) return { regiao: slug };
  return {};
}
