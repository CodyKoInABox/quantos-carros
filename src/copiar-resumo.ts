/**
 * Botão "Copiar resumo": monta um texto curto (números + link) para colar
 * no WhatsApp/X/Slack e mostra "Resumo copiado!" por 2 segundos.
 *
 * Reutiliza o estilo, a acessibilidade e o fallback de cópia de `copiar-link.ts`.
 */

import { copiarTexto, mostrarAviso, TEXTO_FALHOU } from "./copiar-link";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";

export { TEXTO_FALHOU };
export const TEXTO_RESUMO_COPIADO = "Resumo copiado!";

const pctUmaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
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
