/**
 * Botão "Copiar resumo": monta um texto curto (números + link) para colar
 * no WhatsApp/X/Slack e mostra "Resumo copiado!" por 2 segundos.
 *
 * Reutiliza o estilo, a acessibilidade e o fallback de cópia de `copiar-link.ts`.
 */

import { hashComparar } from "./comparar";
import {
  copiarTexto,
  elementoVisivel,
  mostrarAviso,
  TEXTO_FALHOU,
} from "./copiar-link";
import type { IdCartaoDestaque, TemaDestaques } from "./destaques";
import {
  ROTULOS_TEMA_DESTAQUES,
  TEMA_DESTAQUES_PADRAO,
  cartaoPertenceAoTema,
} from "./destaques";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { hashMunicipio } from "./rotas";

export { TEXTO_FALHOU };
export const TEXTO_RESUMO_COPIADO = "Resumo copiado!";

const pctUmaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctVar = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const idadeUmaCasa = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
});

/** HTML do botão e do aviso (lido por leitores de tela via aria-live). */
export function botaoCopiarResumo(): string {
  return (
    '<span class="copiar-link-area">' +
    '<button type="button" class="copiar-link" data-copiar-resumo title="Copiar um resumo em texto para colar no WhatsApp, X ou Slack">Copiar resumo</button>' +
    '<span class="copiar-link-status" data-copiar-status role="status" aria-live="polite"></span>' +
    "</span>"
  );
}

/**
 * Liga o clique do botão "Copiar resumo" dentro de `container`.
 * `montarTexto` é chamado a cada clique (números e URL atuais).
 */
export function conectarCopiarResumo(
  container: ParentNode,
  montarTexto: () => string,
): void {
  const botao = container.querySelector("[data-copiar-resumo]");
  if (!botao) return;
  botao.addEventListener("click", () => {
    void copiarTexto(montarTexto()).then((ok) =>
      mostrarAviso(botao, ok ? TEXTO_RESUMO_COPIADO : TEXTO_FALHOU),
    );
  });
}

/** Primeiro botão `[data-copiar-resumo]` visível e habilitado, ou null. */
export function botaoCopiarResumoVisivel(
  doc: Document = document,
): HTMLElement | null {
  for (const botao of doc.querySelectorAll<HTMLElement>(
    "[data-copiar-resumo]",
  )) {
    if (!elementoVisivel(botao)) continue;
    const desabilitado = (botao as HTMLButtonElement).disabled;
    if (desabilitado) continue;
    return botao;
  }
  return null;
}

/**
 * Aciona o botão "Copiar resumo" visível (feedback no próprio botão / live
 * region). Se não houver botão visível e habilitado, não faz nada.
 */
export function acionarCopiarResumo(doc: Document = document): void {
  const botao = botaoCopiarResumoVisivel(doc);
  if (!botao) return;
  botao.click();
}

export interface DadosResumoBrasil {
  /** Mês de referência SENATRAN (`YYYY-MM`). */
  mes: string;
  total: number;
  /** População IBGE; 0 ou omitido = sem taxa por habitante. */
  populacao?: number;
  municipios: number;
  /** Veículos por 1.000 hab. (já calculado); null = omitir. */
  porMil?: number | null;
  /** Automóveis por 1.000 hab.; null/omitido = omitir. */
  autosPorMil?: number | null;
  /** Motocicletas por 1.000 hab.; null/omitido = omitir. */
  motosPorMil?: number | null;
  /** URL completa da página (com hash). */
  url: string;
}

/**
 * Texto plano do resumo nacional (4–6 linhas) para colar em apps de mensagem.
 */
export function resumoTextoBrasil(d: DadosResumoBrasil): string {
  const linhas: string[] = [];
  linhas.push(`Brasil — Frota de veículos (${formatarMes(d.mes)})`);

  const veiculos = `${formatarInteiro(d.total)} veículos`;
  if (d.porMil != null) {
    let taxa = `${formatarPorMil(d.porMil)} por 1.000 hab.`;
    const extras: string[] = [];
    if (d.autosPorMil != null)
      extras.push(`${formatarPorMil(d.autosPorMil)} carros`);
    if (d.motosPorMil != null)
      extras.push(`${formatarPorMil(d.motosPorMil)} motos`);
    if (extras.length) taxa += ` (${extras.join(" · ")})`;
    linhas.push(`${veiculos} · ${taxa}`);
  } else {
    linhas.push(veiculos);
  }

  const pop = d.populacao && d.populacao > 0 ? d.populacao : 0;
  if (pop > 0) {
    linhas.push(
      `População IBGE: ${formatarInteiro(pop)} · ${formatarInteiro(d.municipios)} municípios`,
    );
  } else {
    linhas.push(`${formatarInteiro(d.municipios)} municípios`);
  }

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export interface DadosResumoTerritorio {
  tipo: "estado" | "regiao";
  nome: string;
  /** UF do estado (ex.: `"SP"`); ignorado para região. */
  uf?: string;
  mes: string;
  total: number;
  /** Participação na frota do Brasil (0–100); null = omitir. */
  pctBrasil?: number | null;
  porMil?: number | null;
  /** Posição no ranking nacional (total); null = omitir. */
  posicaoRanking?: { posicao: number; de: number } | null;
  populacao?: number;
  municipios: number;
  url: string;
}

/**
 * Texto plano do resumo de região ou estado (4–6 linhas) para colar em apps.
 */
export function resumoTextoTerritorio(d: DadosResumoTerritorio): string {
  const linhas: string[] = [];
  const titulo =
    d.tipo === "estado"
      ? `${d.nome}${d.uf ? ` (${d.uf})` : ""} — Frota de veículos (${formatarMes(d.mes)})`
      : `Região ${d.nome} — Frota de veículos (${formatarMes(d.mes)})`;
  linhas.push(titulo);

  const partes: string[] = [`${formatarInteiro(d.total)} veículos`];
  if (d.pctBrasil != null)
    partes.push(`${pctUmaCasa.format(d.pctBrasil)}% do Brasil`);
  if (d.posicaoRanking) {
    const { posicao, de } = d.posicaoRanking;
    const escopo = d.tipo === "estado" ? "estados" : "regiões";
    partes.push(
      `${formatarInteiro(posicao)}º de ${formatarInteiro(de)} ${escopo}`,
    );
  }
  linhas.push(partes.join(" · "));

  if (d.porMil != null)
    linhas.push(`${formatarPorMil(d.porMil)} veículos por 1.000 hab.`);

  const pop = d.populacao && d.populacao > 0 ? d.populacao : 0;
  if (pop > 0) {
    linhas.push(
      `População: ${formatarInteiro(pop)} · ${formatarInteiro(d.municipios)} municípios`,
    );
  } else {
    linhas.push(`${formatarInteiro(d.municipios)} municípios`);
  }

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export interface DadosResumoMunicipio {
  nome: string;
  uf: string;
  mes: string;
  total: number;
  /** Veículos por 1.000 hab.; null = omitir. */
  porMil?: number | null;
  /** Posição no ranking nacional por frota total. */
  posicaoBrasil?: { posicao: number; de: number } | null;
  /** Posição no ranking estadual por frota total. */
  posicaoEstado?: { posicao: number; de: number } | null;
  /** População IBGE; 0 ou omitido = sem linha de população. */
  populacao?: number;
  url: string;
}

/**
 * Texto plano do resumo de município (4–6 linhas) para colar em apps.
 */
export function resumoTextoMunicipio(d: DadosResumoMunicipio): string {
  const linhas: string[] = [];
  linhas.push(
    `${d.nome} (${d.uf}) — Frota de veículos (${formatarMes(d.mes)})`,
  );

  const partes: string[] = [`${formatarInteiro(d.total)} veículos`];
  if (d.porMil != null)
    partes.push(`${formatarPorMil(d.porMil)} por 1.000 hab.`);
  linhas.push(partes.join(" · "));

  const posicoes: string[] = [];
  if (d.posicaoBrasil) {
    const { posicao, de } = d.posicaoBrasil;
    posicoes.push(
      `${formatarInteiro(posicao)}º de ${formatarInteiro(de)} no Brasil`,
    );
  }
  if (d.posicaoEstado) {
    const { posicao, de } = d.posicaoEstado;
    posicoes.push(
      `${formatarInteiro(posicao)}º de ${formatarInteiro(de)} em ${d.uf}`,
    );
  }
  if (posicoes.length) linhas.push(posicoes.join(" · "));

  const pop = d.populacao && d.populacao > 0 ? d.populacao : 0;
  if (pop > 0) linhas.push(`População IBGE: ${formatarInteiro(pop)}`);

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export interface DadosResumoMarca {
  nome: string;
  mes: string;
  total: number;
  /** Participação na frota nacional (0–100); null = omitir. */
  pctBrasil?: number | null;
  /** Posição no ranking de marcas (1 = maior frota). */
  posicaoRanking?: { posicao: number; de: number } | null;
  modelos: number;
  municipios: number;
  /** Idade média em anos; null = omitir. */
  idadeMedia?: number | null;
  /** % importados (0–100); null = omitir. */
  pctImportados?: number | null;
  /** Quando `?com_modelo=1` está ativo. */
  comModelo?: boolean;
  url: string;
}

/**
 * Texto plano do resumo de marca (4–6 linhas) para colar em apps.
 */
export function resumoTextoMarca(d: DadosResumoMarca): string {
  const linhas: string[] = [];
  const titulo = d.comModelo
    ? `${d.nome} — Frota no Brasil (${formatarMes(d.mes)}, só com modelo informado)`
    : `${d.nome} — Frota no Brasil (${formatarMes(d.mes)})`;
  linhas.push(titulo);

  const partes: string[] = [`${formatarInteiro(d.total)} veículos`];
  if (d.pctBrasil != null)
    partes.push(`${pctUmaCasa.format(d.pctBrasil)}% da frota nacional`);
  if (d.posicaoRanking) {
    const { posicao, de } = d.posicaoRanking;
    partes.push(
      `${formatarInteiro(posicao)}º de ${formatarInteiro(de)} marcas`,
    );
  }
  linhas.push(partes.join(" · "));

  linhas.push(
    `${formatarInteiro(d.modelos)} modelo${d.modelos === 1 ? "" : "s"} · em ${formatarInteiro(d.municipios)} município${d.municipios === 1 ? "" : "s"}`,
  );

  const perfil = linhaPerfilFrota(d.idadeMedia, d.pctImportados);
  if (perfil) linhas.push(perfil);

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export interface DadosResumoModelo {
  /** Nome completo exibido (ex.: `"Volkswagen Gol"`). */
  nome: string;
  mes: string;
  total: number;
  /** Participação na frota nacional (0–100); null = omitir. */
  pctBrasil?: number | null;
  /** Participação na marca (0–100); null = omitir. */
  pctMarca?: number | null;
  /** Posição no ranking nacional de modelos. */
  posicaoRanking?: { posicao: number; de: number } | null;
  municipios: number;
  idadeMedia?: number | null;
  pctImportados?: number | null;
  url: string;
}

/**
 * Texto plano do resumo de modelo (4–6 linhas) para colar em apps.
 */
export function resumoTextoModelo(d: DadosResumoModelo): string {
  const linhas: string[] = [];
  linhas.push(`${d.nome} — Frota no Brasil (${formatarMes(d.mes)})`);

  const partes: string[] = [`${formatarInteiro(d.total)} veículos`];
  if (d.pctBrasil != null)
    partes.push(`${pctUmaCasa.format(d.pctBrasil)}% da frota nacional`);
  if (d.pctMarca != null)
    partes.push(`${pctUmaCasa.format(d.pctMarca)}% da marca`);
  if (d.posicaoRanking) {
    const { posicao, de } = d.posicaoRanking;
    partes.push(
      `${formatarInteiro(posicao)}º de ${formatarInteiro(de)} modelos`,
    );
  }
  linhas.push(partes.join(" · "));

  linhas.push(
    `em ${formatarInteiro(d.municipios)} município${d.municipios === 1 ? "" : "s"}`,
  );

  const perfil = linhaPerfilFrota(d.idadeMedia, d.pctImportados);
  if (perfil) linhas.push(perfil);

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

/** Idade média / % importados numa linha; vazio se nenhum dado. */
function linhaPerfilFrota(
  idadeMedia?: number | null,
  pctImportados?: number | null,
): string | null {
  const partes: string[] = [];
  if (idadeMedia != null)
    partes.push(`Idade média: ${idadeUmaCasa.format(idadeMedia)} anos`);
  if (pctImportados != null)
    partes.push(`${pctUmaCasa.format(pctImportados)}% importados`);
  return partes.length ? partes.join(" · ") : null;
}

export interface DadosResumoExclusivos {
  /**
   * Segmento ativo da aba: carros e motos nunca se misturam.
   * Define o título (`Carros exclusivos` / `Motos exclusivas`).
   */
  tipo: "carros" | "motos";
  mes: string;
  totalVeiculos: number;
  totalMarcas: number;
  /**
   * Marcas do recorte já filtrado (país/busca/raridades/`?com_modelo=1`).
   * O formatador pega as 3 de maior frota.
   */
  marcas: readonly { nome: string; total: number }[];
  /** Nome do país de origem filtrado; vazio/omitido = “no Brasil”. */
  paisNome?: string | null;
  /** Quando `?com_modelo=1` (Ignorar “Sem modelo informado”). */
  comModelo?: boolean;
  /**
   * Busca textual ativa (`?q=`). Omitida/vazia = sem menção no título.
   * Com texto: acrescenta `— filtro: "…"` (totais/top já vêm do recorte).
   */
  busca?: string;
  url: string;
}

/**
 * Texto plano do resumo de `#/exclusivos` (4–6 linhas) para colar em apps.
 * Reflete só o segmento ativo (carros **ou** motos) e o recorte filtrado
 * (país, raridades, `?com_modelo=1` e busca `?q=`).
 */
export function resumoTextoExclusivos(d: DadosResumoExclusivos): string {
  const linhas: string[] = [];
  const segmento =
    d.tipo === "motos" ? "Motos exclusivas" : "Carros exclusivos";
  const onde = d.paisNome?.trim() ? `da ${d.paisNome.trim()}` : "no Brasil";
  const busca = (d.busca ?? "").trim();
  const nucleo = busca
    ? `${segmento} ${onde} — filtro: "${busca}"`
    : `${segmento} ${onde}`;
  const mesFmt = formatarMes(d.mes);
  const titulo = d.comModelo
    ? `${nucleo} (${mesFmt}, sem "Sem modelo informado")`
    : `${nucleo} (${mesFmt})`;
  linhas.push(titulo);

  const veiculos =
    `${formatarInteiro(d.totalVeiculos)} veículo` +
    (d.totalVeiculos === 1 ? "" : "s");
  const marcas =
    `${formatarInteiro(d.totalMarcas)} marca` +
    (d.totalMarcas === 1 ? "" : "s");
  linhas.push(`${veiculos} · ${marcas}`);

  const top = [...d.marcas]
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, 3);
  if (top.length) {
    const lista = top
      .map((m) => `${m.nome} (${formatarInteiro(m.total)})`)
      .join(" · ");
    linhas.push(`Top: ${lista}`);
  }

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export type EscopoComparacaoTerritorial = "municipios" | "estados" | "regioes";

export interface ItemResumoComparacaoTerritorial {
  /** Nome exibido (ex.: `"São Paulo (SP)"`, `"Sudeste"`). */
  nome: string;
  total: number;
  /** Veículos por 1.000 hab.; null = omitir. */
  porMil?: number | null;
  /** Automóveis por 1.000 hab.; null/omitido = omitir. */
  autosPorMil?: number | null;
  /** Motocicletas por 1.000 hab.; null/omitido = omitir. */
  motosPorMil?: number | null;
  /** Grupo/tipo dominante da frota (ex.: `"Automóveis"`); null = omitir. */
  tipoDominante?: string | null;
}

export interface DadosResumoComparacaoTerritorial {
  escopo: EscopoComparacaoTerritorial;
  mes: string;
  itens: readonly ItemResumoComparacaoTerritorial[];
  url: string;
}

const ROTULO_ESCOPO_COMPARACAO: Record<EscopoComparacaoTerritorial, string> = {
  municipios: "municípios",
  estados: "estados",
  regioes: "regiões",
};

/**
 * Texto plano do resumo de comparação territorial (municípios, estados ou
 * regiões) para colar em apps. Uma linha de título + uma por local + URL.
 */
export function resumoTextoComparacaoTerritorial(
  d: DadosResumoComparacaoTerritorial,
): string {
  const nomes = d.itens.map((i) => i.nome).join(" × ");
  const linhas: string[] = [];
  linhas.push(
    `Comparação de ${ROTULO_ESCOPO_COMPARACAO[d.escopo]} (${formatarMes(d.mes)}): ${nomes}`,
  );

  for (const item of d.itens) {
    const partes: string[] = [`${formatarInteiro(item.total)} veículos`];
    if (item.porMil != null) {
      let taxa = `${formatarPorMil(item.porMil)} por 1.000 hab.`;
      const extras: string[] = [];
      if (item.autosPorMil != null)
        extras.push(`${formatarPorMil(item.autosPorMil)} carros`);
      if (item.motosPorMil != null)
        extras.push(`${formatarPorMil(item.motosPorMil)} motos`);
      if (extras.length) taxa += ` (${extras.join(" · ")})`;
      partes.push(taxa);
    }
    if (item.tipoDominante)
      partes.push(`tipo dominante: ${item.tipoDominante}`);
    linhas.push(`${item.nome}: ${partes.join(" · ")}`);
  }

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export type EscopoComparacaoFrota = "marcas" | "modelos";

export interface ItemResumoComparacaoFrota {
  /** Nome exibido (ex.: `"Fiat"`, `"Volkswagen Gol"`). */
  nome: string;
  total: number;
  /** Participação na frota nacional (0–100); null = omitir. */
  pctFrota?: number | null;
  /** UF do estado com mais unidades; null/omitido = omitir. */
  estadoLider?: string | null;
}

export interface DadosResumoComparacaoFrota {
  escopo: EscopoComparacaoFrota;
  mes: string;
  itens: readonly ItemResumoComparacaoFrota[];
  /**
   * Quando `?com_modelo=1` (Ignorar “Sem modelo informado”).
   * Só se aplica a `#/comparar/marcas`.
   */
  comModelo?: boolean;
  url: string;
}

const ROTULO_ESCOPO_FROTA: Record<EscopoComparacaoFrota, string> = {
  marcas: "marcas",
  modelos: "modelos",
};

/**
 * Texto plano do resumo de comparação de marcas ou modelos para colar em apps.
 * Uma linha de título + uma por item (total, % da frota, estado líder) + URL.
 */
export function resumoTextoComparacaoFrota(
  d: DadosResumoComparacaoFrota,
): string {
  const nomes = d.itens.map((i) => i.nome).join(" × ");
  const mesFmt = formatarMes(d.mes);
  const titulo =
    d.comModelo && d.escopo === "marcas"
      ? `Comparação de marcas (${mesFmt}, sem "Sem modelo informado"): ${nomes}`
      : `Comparação de ${ROTULO_ESCOPO_FROTA[d.escopo]} (${mesFmt}): ${nomes}`;
  const linhas: string[] = [titulo];

  for (const item of d.itens) {
    const partes: string[] = [`${formatarInteiro(item.total)} veículos`];
    if (item.pctFrota != null)
      partes.push(`${pctUmaCasa.format(item.pctFrota)}% da frota`);
    if (item.estadoLider) partes.push(`estado líder: ${item.estadoLider}`);
    linhas.push(`${item.nome}: ${partes.join(" · ")}`);
  }

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

/** Destaque da camada/métrica ativa no mapa (quando ≠ frota total). */
export interface DestaqueCamadaMapa {
  /** Ex.: `"Caminhões (%)"`, `"Elétricos e híbridos"`. */
  rotulo: string;
  /** Valor já formatado (ex.: `"4,2%"`, `"1,8%"`, `"+45,2%"`). */
  valor: string;
}

export interface DadosResumoSelecaoMapa {
  nome: string;
  uf: string;
  /** Mês de referência SENATRAN (`YYYY-MM`). */
  mes: string;
  /** Frota total do município (coluna TOTAL). */
  total: number;
  /** Veículos por 1.000 hab.; null = omitir. */
  porMil?: number | null;
  /**
   * Camada/métrica ativa quando diferente da frota total.
   * null/omitido = só frota (preset padrão).
   */
  camadaAtiva?: DestaqueCamadaMapa | null;
  /** URL completa da vista atual do mapa (com hash e query). */
  url: string;
}

/**
 * Texto plano do resumo do município selecionado no mapa (4–5 linhas)
 * para colar em apps. Inclui a camada ativa quando ela não é a frota total.
 */
export function resumoTextoSelecaoMapa(d: DadosResumoSelecaoMapa): string {
  const linhas: string[] = [];
  linhas.push(`${d.nome} (${d.uf}) — ${formatarMes(d.mes)}`);

  const partes: string[] = [`${formatarInteiro(d.total)} veículos`];
  if (d.porMil != null)
    partes.push(`${formatarPorMil(d.porMil)} por 1.000 hab.`);
  linhas.push(partes.join(" · "));

  if (d.camadaAtiva)
    linhas.push(`${d.camadaAtiva.rotulo}: ${d.camadaAtiva.valor}`);

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export type EscopoResumoRanking =
  "municipios" | "estados" | "marcas" | "modelos";

export interface ItemResumoRanking {
  /** Nome exibido (ex.: `"Campinas (SP)"`, `"Fiat"`, `"São Paulo (SP)"`). */
  nome: string;
  /** Valor principal da coluna de ordenação, já formatado em pt-BR. */
  valor: string;
  /** Métrica complementar relevante (já formatada); omitir se vazia. */
  extra?: string | null;
}

export interface DadosResumoRanking {
  escopo: EscopoResumoRanking;
  /**
   * Critério de ordenação ativo (ex.: `"Total de veículos · maiores"`,
   * `"Mais comuns (total de veículos)"`).
   */
  criterio: string;
  /**
   * Filtros ativos já rotulados (região, UF, tipo, busca, exclusivas,
   * `sem "Sem modelo informado"`, frota mínima, etc.).
   */
  filtros?: readonly string[];
  mes: string;
  /** Itens na ordem ativa; o formatador usa no máximo 5. */
  itens: readonly ItemResumoRanking[];
  url: string;
}

const ROTULO_ESCOPO_RANKING: Record<EscopoResumoRanking, string> = {
  municipios: "municípios",
  estados: "estados",
  marcas: "marcas",
  modelos: "modelos",
};

/**
 * Texto plano do resumo de uma página de ranking (municípios, estados ou
 * marcas/modelos) para colar em apps. Título com critério/filtros/mês + top 5
 * + URL.
 */
export function resumoTextoRanking(d: DadosResumoRanking): string {
  const filtros = (d.filtros ?? [])
    .map((f) => f.trim())
    .filter((f) => f.length > 0);
  const detalhes = [d.criterio.trim(), ...filtros]
    .filter((p) => p.length > 0)
    .join(" · ");
  const cabeca = detalhes
    ? `Ranking de ${ROTULO_ESCOPO_RANKING[d.escopo]} — ${detalhes}`
    : `Ranking de ${ROTULO_ESCOPO_RANKING[d.escopo]}`;
  const linhas: string[] = [`${cabeca} (${formatarMes(d.mes)})`];

  const top = d.itens.slice(0, 5);
  for (let i = 0; i < top.length; i++) {
    const item = top[i]!;
    const partes: string[] = [item.valor];
    const extra = item.extra?.trim();
    if (extra) partes.push(extra);
    linhas.push(`${i + 1}. ${item.nome}: ${partes.join(" · ")}`);
  }

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export interface ItemResumoDestaqueMunicipio {
  /** Nome do município (ex.: `"Brasília"`). */
  nome: string;
  uf: string;
  /** Valor numérico (taxa por 1.000 ou variação %). */
  valor: number;
}

export interface ItemResumoDestaqueMarca {
  nome: string;
  total: number;
}

export interface ItemResumoDestaqueModelo {
  /** Nome completo exibido (ex.: `"Volkswagen Gol"`). */
  nome: string;
  total: number;
}

/** Campo do resumo → cartão de `#/destaques` (para filtrar por `?tema=`). */
const CARTAO_CAMPO_RESUMO_DESTAQUES = {
  autosPorMil: "autos-por-mil",
  motosPorMil: "motos-por-mil",
  caminhoesPorMil: "caminhoes-por-mil",
  crescimento: "crescimento",
  marcaLider: "marcas-lideres",
  modeloLider: "modelos-lideres",
  carroExclusivo: "carros-exclusivos",
  motoExclusiva: "motos-exclusivas",
} as const satisfies Record<string, IdCartaoDestaque>;

export interface DadosResumoDestaques {
  /**
   * Recorte geográfico já rotulado
   * (ex.: `"Brasil"`, `"São Paulo (SP)"`, `"Região Nordeste"`).
   */
  recorte: string;
  mes: string;
  /**
   * Tema ativo (`?tema=`). Omitido/`"todos"` = comportamento anterior
   * (todas as linhas disponíveis, sem rótulo de tema no título).
   */
  tema?: TemaDestaques;
  /**
   * Busca textual ativa na página. Omitida/vazia = sem menção no título e
   * só o filtro de tema (comportamento anterior). Com texto: acrescenta
   * `— filtro: "…"` no título e restringe às linhas cujo cartão está em
   * `idsBusca` (quando informado) ou só ao tema.
   */
  busca?: string;
  /**
   * IDs dos cartões que passam na busca (`filtrarCartoesPorBusca`).
   * Omitido = só filtra por tema (como antes). Com busca ativa, a página
   * passa o conjunto para omitir campos que não batem.
   */
  idsBusca?: ReadonlySet<IdCartaoDestaque>;
  /** Líder em automóveis por 1.000 hab.; null/omitido = omitir. */
  autosPorMil?: ItemResumoDestaqueMunicipio | null;
  /** Líder em motos por 1.000 hab.; null/omitido = omitir. */
  motosPorMil?: ItemResumoDestaqueMunicipio | null;
  /** Líder em caminhões por 1.000 hab.; null/omitido = omitir. */
  caminhoesPorMil?: ItemResumoDestaqueMunicipio | null;
  /** Maior crescimento 2013 → 2026 (%); null/omitido = omitir. */
  crescimento?: ItemResumoDestaqueMunicipio | null;
  marcaLider?: ItemResumoDestaqueMarca | null;
  modeloLider?: ItemResumoDestaqueModelo | null;
  /**
   * Líder de Carros exclusivos — nunca misturar/somar com Motos exclusivas.
   */
  carroExclusivo?: ItemResumoDestaqueMarca | null;
  /**
   * Líder de Motos exclusivas — nunca misturar/somar com Carros exclusivos.
   */
  motoExclusiva?: ItemResumoDestaqueMarca | null;
  /** Quando `?com_modelo=1` (Ignorar “Sem modelo informado”). */
  comModelo?: boolean;
  url: string;
}

function cidadeUfResumo(m: ItemResumoDestaqueMunicipio): string {
  return `${m.nome} (${m.uf})`;
}

function campoResumoVisivel(
  campo: keyof typeof CARTAO_CAMPO_RESUMO_DESTAQUES,
  tema: TemaDestaques,
  idsBusca?: ReadonlySet<IdCartaoDestaque>,
): boolean {
  const id = CARTAO_CAMPO_RESUMO_DESTAQUES[campo];
  if (idsBusca) return idsBusca.has(id);
  return cartaoPertenceAoTema(id, tema);
}

/**
 * Texto plano do resumo de `#/destaques` (6–8 linhas) para colar em apps.
 * Reflete o recorte geográfico, o tema (`?tema=`) quando ativo, a busca
 * textual quando houver, e, se houver, líderes de carros e motos exclusivos
 * em rótulos separados (nunca somados).
 */
export function resumoTextoDestaques(d: DadosResumoDestaques): string {
  const tema = d.tema ?? TEMA_DESTAQUES_PADRAO;
  const mesFmt = formatarMes(d.mes);
  const comTema = tema !== TEMA_DESTAQUES_PADRAO;
  const nucleo = comTema
    ? `${d.recorte} · ${ROTULOS_TEMA_DESTAQUES[tema]}`
    : d.recorte;
  const busca = (d.busca ?? "").trim();
  const nucleoComBusca = busca ? `${nucleo} — filtro: "${busca}"` : nucleo;
  const titulo = d.comModelo
    ? `Destaques da frota — ${nucleoComBusca} (${mesFmt}, sem "Sem modelo informado")`
    : `Destaques da frota — ${nucleoComBusca} (${mesFmt})`;
  const linhas: string[] = [titulo];
  const ids = d.idsBusca;

  if (d.autosPorMil && campoResumoVisivel("autosPorMil", tema, ids)) {
    linhas.push(
      `Automóveis/1.000 hab.: ${cidadeUfResumo(d.autosPorMil)} — ${formatarPorMil(d.autosPorMil.valor)}`,
    );
  }
  if (d.motosPorMil && campoResumoVisivel("motosPorMil", tema, ids)) {
    linhas.push(
      `Motos/1.000 hab.: ${cidadeUfResumo(d.motosPorMil)} — ${formatarPorMil(d.motosPorMil.valor)}`,
    );
  }
  if (d.caminhoesPorMil && campoResumoVisivel("caminhoesPorMil", tema, ids)) {
    linhas.push(
      `Caminhões/1.000 hab.: ${cidadeUfResumo(d.caminhoesPorMil)} — ${formatarPorMil(d.caminhoesPorMil.valor)}`,
    );
  }
  if (d.crescimento && campoResumoVisivel("crescimento", tema, ids)) {
    linhas.push(
      `Crescimento 2013 → 2026: ${cidadeUfResumo(d.crescimento)} — ${pctVar.format(d.crescimento.valor)}%`,
    );
  }

  const frota: string[] = [];
  if (d.marcaLider && campoResumoVisivel("marcaLider", tema, ids)) {
    frota.push(
      `Marca líder: ${d.marcaLider.nome} (${formatarInteiro(d.marcaLider.total)})`,
    );
  }
  if (d.modeloLider && campoResumoVisivel("modeloLider", tema, ids)) {
    frota.push(
      `Modelo líder: ${d.modeloLider.nome} (${formatarInteiro(d.modeloLider.total)})`,
    );
  }
  if (frota.length) linhas.push(frota.join(" · "));

  // Carros e motos exclusivos: rótulos distintos, nunca somados num só total.
  const exclusivos: string[] = [];
  if (d.carroExclusivo && campoResumoVisivel("carroExclusivo", tema, ids)) {
    exclusivos.push(
      `Carros exclusivos: ${d.carroExclusivo.nome} (${formatarInteiro(d.carroExclusivo.total)})`,
    );
  }
  if (d.motoExclusiva && campoResumoVisivel("motoExclusiva", tema, ids)) {
    exclusivos.push(
      `Motos exclusivas: ${d.motoExclusiva.nome} (${formatarInteiro(d.motoExclusiva.total)})`,
    );
  }
  if (exclusivos.length) linhas.push(exclusivos.join(" · "));

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export interface ItemResumoFavorita {
  /** Código IBGE de 7 dígitos. */
  codigo: string;
  nome: string;
  uf: string;
  /** Frota total (coluna TOTAL). */
  total: number;
  /** População IBGE; 0/omitido = sem taxa por habitante nesta cidade. */
  populacao?: number;
  /** Veículos por 1.000 hab.; null/omitido = omitir na linha. */
  porMil?: number | null;
}

export interface DadosResumoFavoritas {
  /** Mês de referência SENATRAN (`YYYY-MM`). */
  mes: string;
  /** Cidades já resolvidas, na ordem das favoritas. */
  cidades: readonly ItemResumoFavorita[];
  /**
   * URL completa opcional. Se omitida, o formatador monta o hash
   * `#/municipio/…` (1 cidade) ou `#/comparar?cidades=…` (2 ou 3).
   * Com 0 ou mais de 3 cidades, nenhum link é incluído.
   */
  url?: string;
}

/**
 * Texto plano do resumo das cidades favoritas para colar em apps.
 * Cabeçalho com totais + lista numerada + fonte SENATRAN/IBGE + link (1–3).
 */
export function gerarResumoFavoritas(d: DadosResumoFavoritas): string {
  const cidades = d.cidades;
  if (cidades.length === 0) return "";

  const n = cidades.length;
  const rotuloN = n === 1 ? "1 cidade" : `${formatarInteiro(n)} cidades`;
  const linhas: string[] = [`Cidades favoritas — Quantos Carros (${rotuloN})`];

  let frota = 0;
  let populacao = 0;
  for (const c of cidades) {
    frota += c.total;
    const pop = c.populacao && c.populacao > 0 ? c.populacao : 0;
    if (pop > 0) populacao += pop;
  }

  const partesTotais: string[] = [`${formatarInteiro(frota)} veículos`];
  const porMilCombinado = populacao > 0 ? (frota / populacao) * 1000 : null;
  if (porMilCombinado != null)
    partesTotais.push(`${formatarPorMil(porMilCombinado)} por 1.000 hab.`);
  linhas.push(partesTotais.join(" · "));

  if (populacao > 0)
    linhas.push(`População IBGE: ${formatarInteiro(populacao)}`);

  linhas.push("");
  for (let i = 0; i < cidades.length; i++) {
    const c = cidades[i]!;
    const partes: string[] = [`${formatarInteiro(c.total)} veículos`];
    if (c.porMil != null) partes.push(`${formatarPorMil(c.porMil)}/1.000 hab.`);
    linhas.push(`${i + 1}. ${c.nome} (${c.uf}): ${partes.join(" · ")}`);
  }

  linhas.push("");
  linhas.push(`Fonte: SENATRAN + IBGE · ${formatarMes(d.mes)}`);

  const link = linkResumoFavoritas(cidades, d.url);
  if (link) {
    linhas.push("");
    linhas.push(link);
  }

  return linhas.join("\n");
}

/** Link absoluto (se `url` veio) ou hash `#/municipio` / `#/comparar` (1–3). */
function linkResumoFavoritas(
  cidades: readonly ItemResumoFavorita[],
  url?: string,
): string | null {
  const fornecida = url?.trim();
  if (fornecida) return fornecida;
  if (cidades.length === 1) {
    const c = cidades[0]!;
    return hashMunicipio(c.codigo, c.nome);
  }
  if (cidades.length === 2 || cidades.length === 3)
    return hashComparar(cidades.map((c) => c.codigo));
  return null;
}
