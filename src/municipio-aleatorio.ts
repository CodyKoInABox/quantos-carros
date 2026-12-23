/**
 * Sorteio puro de município para descoberta (destaques, Brasil, região, estado,
 * página do município e mapa interativo).
 */

import "./descoberta-aleatoria-moderno.css";

import { esc } from "./html";

/** Ícone leve de sorteio (shuffle) — decorativo, oculto de leitores de tela. */
const ICONE_DESCOBERTA =
  '<svg class="descoberta-aleatoria-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';

/** Mínimo de municípios no recorte para o atalho de sorteio fazer sentido. */
export const MIN_MUNICIPIOS_SORTEIO = 2;

/**
 * Código a excluir no sorteio do mapa: o município do painel aberto, senão o
 * município em foco. Estado/região em foco não excluem ninguém.
 */
export function codigoExcluirSorteioMapa(opcoes: {
  codigoInfo: string | null;
  infoVisivel: boolean;
  focoMunicipio: string | null;
}): string | undefined {
  if (opcoes.infoVisivel && opcoes.codigoInfo) return opcoes.codigoInfo;
  if (opcoes.focoMunicipio) return opcoes.focoMunicipio;
  return undefined;
}

/**
 * Sorteia um município da lista. `aleatorio` deve devolver um número em
 * `[0, 1)` (padrão `Math.random`); valores fora disso são clampeados.
 * Com `excluirCodigo`, evita repetir esse município quando houver **mais de
 * 1** candidato; com um só elegível, permite repetir.
 */
export function sortearMunicipioAleatorio<T extends { codigo: string }>(
  municipios: readonly T[],
  excluirCodigo?: string,
  aleatorio: () => number = Math.random,
): T | null {
  if (!municipios.length) return null;

  let candidatos = [...municipios];
  if (excluirCodigo !== undefined && candidatos.length >= 2) {
    const filtrados = candidatos.filter((m) => m.codigo !== excluirCodigo);
    if (filtrados.length) candidatos = filtrados;
  }

  let r = aleatorio();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;

  const i = Math.min(candidatos.length - 1, Math.floor(r * candidatos.length));
  return candidatos[i] ?? null;
}

/**
 * Só exibe o atalho quando há pelo menos 2 municípios no recorte
 * (ex.: Distrito Federal tem só Brasília).
 */
export function temMunicipiosParaSortear(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_MUNICIPIOS_SORTEIO;
}

/**
 * Botão discreto "Município aleatório" (pílula secundária com ícone leve).
 * Devolve string vazia se `qtdMunicipios` for menor que 2.
 * `dataAttr` é o seletor de dados sem valor (ex.: `data-lug-municipio-aleatorio`).
 */
export function botaoMunicipioAleatorio(
  qtdMunicipios: number,
  dataAttr: string,
  titulo = "Abrir um município aleatório",
): string {
  if (!temMunicipiosParaSortear(qtdMunicipios)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="copiar-link descoberta-aleatoria" ${attr}` +
    ` title="${esc(titulo)}" aria-label="${esc(titulo)}">` +
    `${ICONE_DESCOBERTA}<span>Município aleatório</span></button>`
  );
}
