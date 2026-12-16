/** Página de um município. */

import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { porMilHabitantes } from "./selecao";
import type { Dados } from "./dados";

const REGIOES: Record<string, string> = {
  "1": "Norte",
  "2": "Nordeste",
  "3": "Sudeste",
  "4": "Sul",
  "5": "Centro-Oeste",
};

/** Região do Brasil pelo primeiro dígito do código IBGE. */
export function regiaoDoCodigo(codigo: string): string {
  return REGIOES[codigo[0] ?? ""] ?? "";
}

export function escaparHtml(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

/** Link para voltar ao mapa mantendo os filtros da query. */
export function linkMapa(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export function renderizarMunicipio(
  container: HTMLElement,
  dados: Dados,
  codigo: string,
): void {
  const m = dados.municipios[codigo];
  const voltar = `<p><a href="${escaparHtml(linkMapa())}" data-voltar>← Voltar ao mapa</a></p>`;
  if (!m) {
    container.innerHTML = `${voltar}<h2>Município não encontrado</h2><p>Não há dados para o código ${escaparHtml(codigo)}.</p>`;
    document.title = "Município não encontrado – Quantos Carros";
    return;
  }
  const linha = dados.frota.municipios[codigo];
  const total = linha?.[dados.frota.colunas.indexOf("TOTAL")];
  const porMil =
    total === undefined ? null : porMilHabitantes(total, m.populacao);
  const ano = dados.meta.populacao.ano;
  container.innerHTML =
    voltar +
    `<h2 class="municipio-titulo">${escaparHtml(m.nome)} – ${escaparHtml(m.uf)}</h2>` +
    `<p class="municipio-sub">Região ${escaparHtml(regiaoDoCodigo(codigo))} · Dados de ${escaparHtml(formatarMes(dados.frota.mes))}</p>` +
    `<dl class="resumo">` +
    `<div><dt>População (${ano})</dt><dd>${formatarInteiro(m.populacao)}</dd></div>` +
    `<div><dt>Total de veículos</dt><dd>${total === undefined ? "sem dados" : formatarInteiro(total)}</dd></div>` +
    `<div><dt>Veículos por 1.000 hab.</dt><dd>${porMil === null ? "–" : formatarPorMil(porMil)}</dd></div>` +
    `</dl>`;
  document.title = `${m.nome} – ${m.uf} – Quantos Carros`;
}
