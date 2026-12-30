/**
 * Ações rápidas contextuais em `#/destaques`: atalhos dos cartões
 * ("Ver no mapa" / "Ficha" / "Comparar" / "Duelo") e o botão
 * "Me surpreenda" (cidade, modelo ou exclusivo real — nunca
 * "Sem modelo informado"; carros e motos separados).
 *
 * Importado só pelo chunk de destaques (não pelo bundle inicial).
 */

import "./destaques-temas-moderno.css";

import { hashComparar } from "./comparar";
import { hashCompararMM } from "./comparar-mm-rotas";
import { eModeloSemInformacao } from "./dados-mm";
import { escreverFoco } from "./foco-mapa";
import { esc } from "./html";
import { buscaMapaParaLinks } from "./memoria-mapa";
import { hashModelo, hashMunicipio } from "./rotas";

/** Classe compartilhada pelos atalhos dos cartões (toque ≥ 44px no mobile). */
export const CLASSE_ACAO_DESTAQUE = "dst-acao-rapida";

/** Atributo do botão "Me surpreenda". */
export const ATTR_ME_SURPREENDA = "data-dst-me-surpreenda";

/**
 * Quantas ações ficam sempre visíveis; o restante vai para
 * `<details class="dst-acoes-mais">` (divulgação progressiva).
 */
export const MAX_ACOES_VISIVEIS_DESTAQUES = 2;

/** Rótulo do summary das ações secundárias. */
export const ROTULO_MAIS_ACOES_DESTAQUES = "Mais";

/** Modelo mínimo para atalhos / sorteio (chave `marca/modelo`). */
export interface ModeloAcaoDestaque {
  marcaSlug: string;
  modeloSlug: string;
  nome: string;
  /** Grupo exclusivo quando aplicável; omitido em rankings mistos. */
  grupo?: "carros" | "motos";
}

/** Município mínimo para atalhos / sorteio. */
export interface MunicipioAcaoDestaque {
  codigo: string;
  nome: string;
}

/** Destino possível do "Me surpreenda". */
export type DestinoSurpresaDestaques =
  | {
      tipo: "municipio";
      /** Código IBGE — chave de anti-repetição. */
      id: string;
      href: string;
      rotulo: string;
    }
  | {
      tipo: "modelo" | "exclusivo";
      /** `marcaSlug/modeloSlug` — chave de anti-repetição. */
      id: string;
      href: string;
      rotulo: string;
      grupo: "carros" | "motos" | "geral";
    };

function slugAcao(rotulo: string): string {
  return rotulo
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function ancoraAcao(href: string, rotulo: string, titulo?: string): string {
  const title = titulo ?? rotulo;
  const slug = slugAcao(rotulo);
  return (
    `<a class="${CLASSE_ACAO_DESTAQUE}" href="${esc(href)}"` +
    (slug ? ` data-dst-acao="${esc(slug)}"` : "") +
    ` title="${esc(title)}">${esc(rotulo)}</a>`
  );
}

/**
 * Monta a barra de ações do cartão com divulgação progressiva:
 * as primeiras `maxVisiveis` âncoras ficam à vista; o restante entra em
 * `<details>` ("Mais"). Strings vazias são ignoradas.
 */
export function htmlAcoesCartaoDestaques(
  links: readonly string[],
  opcoes: { maxVisiveis?: number; ariaLabel?: string } = {},
): string {
  const limpos = links.map((l) => l.trim()).filter(Boolean);
  if (!limpos.length) return "";
  const max = Math.max(1, opcoes.maxVisiveis ?? MAX_ACOES_VISIVEIS_DESTAQUES);
  const aria = opcoes.ariaLabel ?? "Ações do destaque";
  const primarias = limpos.slice(0, max);
  const secundarias = limpos.slice(max);
  const sep = '<span class="dst-acoes-sep" aria-hidden="true"> · </span>';
  let corpo = primarias.join(sep);
  if (secundarias.length) {
    corpo +=
      `<details class="dst-acoes-mais">` +
      `<summary>${esc(ROTULO_MAIS_ACOES_DESTAQUES)}</summary>` +
      `<div class="dst-acoes-mais-lista">` +
      secundarias.join("") +
      `</div></details>`;
  }
  return `<nav class="dst-acoes" aria-label="${esc(aria)}">${corpo}</nav>`;
}

/**
 * Link do mapa focado no município (query `?municipio=`).
 * Usa pathname + filtros guardados quando há `window`; nos testes devolve
 * só a query (sem depender do DOM).
 */
export function hrefMapaMunicipioDestaques(codigo: string): string {
  const temWindow = typeof window !== "undefined" && !!window.location;
  const path = temWindow ? window.location.pathname : "";
  const busca = temWindow ? buscaMapaParaLinks(window.location.search) : "";
  return path + escreverFoco({ tipo: "municipio", codigo }, busca);
}

/** Hash da ficha `#/municipio/…`. */
export function hrefFichaMunicipioDestaques(
  codigo: string,
  nome?: string,
): string {
  return hashMunicipio(codigo, nome);
}

/**
 * `#/comparar?cidades=…` com ≥ 2 códigos distintos.
 * Devolve `null` se não houver par válido.
 */
export function hrefCompararMunicipiosDestaques(
  codigos: readonly string[],
): string | null {
  const unicos: string[] = [];
  for (const c of codigos) {
    const t = c.trim();
    if (!/^\d{7}$/.test(t) || unicos.includes(t)) continue;
    unicos.push(t);
    if (unicos.length >= 3) break;
  }
  if (unicos.length < 2) return null;
  return hashComparar(unicos);
}

/**
 * Duelo de modelos (`#/comparar/modelos?itens=a,b`) com exatamente os 2
 * primeiros modelos informados. Nunca inclui `"Sem modelo informado"`.
 */
export function hrefDueloModelosDestaques(
  modelos: readonly ModeloAcaoDestaque[],
): string | null {
  const limpos = modelosInformadosParaAcao(modelos);
  if (limpos.length < 2) return null;
  const a = limpos[0]!;
  const b = limpos[1]!;
  return hashCompararMM("modelos", [
    `${a.marcaSlug}/${a.modeloSlug}`,
    `${b.marcaSlug}/${b.modeloSlug}`,
  ]);
}

/**
 * Comparar top 2/3 modelos (`#/comparar/modelos?itens=…`).
 * Filtra `"Sem modelo informado"`.
 */
export function hrefCompararModelosDestaques(
  modelos: readonly ModeloAcaoDestaque[],
): string | null {
  const limpos = modelosInformadosParaAcao(modelos);
  if (limpos.length < 2) return null;
  const chaves = limpos
    .slice(0, 3)
    .map((m) => `${m.marcaSlug}/${m.modeloSlug}`);
  return hashCompararMM("modelos", chaves);
}

/** Remove `"Sem modelo informado"` e entradas sem slug. */
export function modelosInformadosParaAcao<T extends ModeloAcaoDestaque>(
  modelos: readonly T[],
): T[] {
  return modelos.filter(
    (m) =>
      Boolean(m.marcaSlug.trim()) &&
      Boolean(m.modeloSlug.trim()) &&
      !eModeloSemInformacao({ nome: m.nome, slug: m.modeloSlug }),
  );
}

/**
 * Garante que listas de carros e motos exclusivos nunca se misturam e
 * nunca incluem `"Sem modelo informado"`.
 */
export function separarExclusivosParaAcao(
  carros: readonly ModeloAcaoDestaque[],
  motos: readonly ModeloAcaoDestaque[],
): { carros: ModeloAcaoDestaque[]; motos: ModeloAcaoDestaque[] } {
  const limposCarros = modelosInformadosParaAcao(carros).map((m) => ({
    ...m,
    grupo: "carros" as const,
  }));
  const limposMotos = modelosInformadosParaAcao(motos).map((m) => ({
    ...m,
    grupo: "motos" as const,
  }));
  const chavesCarro = new Set(
    limposCarros.map((m) => `${m.marcaSlug}/${m.modeloSlug}`),
  );
  return {
    carros: limposCarros,
    motos: limposMotos.filter(
      (m) => !chavesCarro.has(`${m.marcaSlug}/${m.modeloSlug}`),
    ),
  };
}

/** "Ver no mapa" para um município. */
export function linkAcaoVerNoMapa(codigo: string): string {
  return ancoraAcao(
    hrefMapaMunicipioDestaques(codigo),
    "Ver no mapa",
    "Ver este município no mapa",
  );
}

/** "Ficha" → `#/municipio/…`. */
export function linkAcaoFicha(codigo: string, nome?: string): string {
  return ancoraAcao(
    hrefFichaMunicipioDestaques(codigo, nome),
    "Ficha",
    nome ? `Abrir ficha de ${nome}` : "Abrir ficha do município",
  );
}

/**
 * "Comparar" → `#/comparar?cidades=…` (pares / pódio com ≥ 2 municípios).
 * String vazia se não houver par.
 */
export function linkAcaoComparar(codigos: readonly string[]): string {
  const href = hrefCompararMunicipiosDestaques(codigos);
  if (!href) return "";
  return ancoraAcao(href, "Comparar", "Comparar estes municípios");
}

/**
 * "Duelo" → `#/comparar/modelos?itens=a,b` (top 2 informados).
 * String vazia se faltarem 2 modelos válidos.
 */
export function linkAcaoDuelo(modelos: readonly ModeloAcaoDestaque[]): string {
  const href = hrefDueloModelosDestaques(modelos);
  if (!href) return "";
  return ancoraAcao(
    href,
    "Duelo",
    "Abrir duelo entre os dois primeiros modelos",
  );
}

/**
 * "Comparar" para modelos (top 2/3 informados).
 * String vazia se faltarem 2 modelos válidos.
 */
export function linkAcaoCompararModelos(
  modelos: readonly ModeloAcaoDestaque[],
): string {
  const href = hrefCompararModelosDestaques(modelos);
  if (!href) return "";
  return ancoraAcao(href, "Comparar", "Comparar estes modelos");
}

/**
 * Atalhos de um cartão de município líder: "Ver no mapa" + "Ficha".
 */
export function acoesCartaoMunicipioDestaques(
  mun: MunicipioAcaoDestaque,
): string[] {
  return [linkAcaoVerNoMapa(mun.codigo), linkAcaoFicha(mun.codigo, mun.nome)];
}

/**
 * Atalho "Comparar" para pódio / ranking de municípios (≥ 2).
 */
export function acoesCartaoRankingMunicipiosDestaques(
  municipios: readonly MunicipioAcaoDestaque[],
): string[] {
  const link = linkAcaoComparar(municipios.map((m) => m.codigo));
  return link ? [link] : [];
}

/**
 * Atalhos de cartão de modelos: "Comparar" e "Duelo" (sempre sem
 * `"Sem modelo informado"`).
 */
export function acoesCartaoModelosDestaques(
  modelos: readonly ModeloAcaoDestaque[],
): string[] {
  const limpos = modelosInformadosParaAcao(modelos);
  const out: string[] = [];
  const comparar = linkAcaoCompararModelos(limpos);
  if (comparar) out.push(comparar);
  const duelo = linkAcaoDuelo(limpos);
  if (duelo) out.push(duelo);
  return out;
}

function destinoMunicipio(m: MunicipioAcaoDestaque): DestinoSurpresaDestaques {
  return {
    tipo: "municipio",
    id: m.codigo,
    href: hrefFichaMunicipioDestaques(m.codigo, m.nome),
    rotulo: m.nome,
  };
}

function destinoModelo(
  m: ModeloAcaoDestaque,
  tipo: "modelo" | "exclusivo",
): DestinoSurpresaDestaques | null {
  if (eModeloSemInformacao({ nome: m.nome, slug: m.modeloSlug })) return null;
  if (!m.marcaSlug.trim() || !m.modeloSlug.trim()) return null;
  return {
    tipo,
    id: `${m.marcaSlug}/${m.modeloSlug}`,
    href: hashModelo(m.marcaSlug, m.modeloSlug),
    rotulo: m.nome,
    grupo: m.grupo ?? "geral",
  };
}

/**
 * Monta a lista de destinos reais a partir dos destaques carregados.
 * Modelos/exclusivos nunca incluem `"Sem modelo informado"`; carros e
 * motos exclusivos ficam em buckets separados.
 */
export function coletarDestinosSurpresaDestaques(opcoes: {
  municipios?: readonly MunicipioAcaoDestaque[];
  modelos?: readonly ModeloAcaoDestaque[];
  exclusivosCarros?: readonly ModeloAcaoDestaque[];
  exclusivosMotos?: readonly ModeloAcaoDestaque[];
}): DestinoSurpresaDestaques[] {
  const out: DestinoSurpresaDestaques[] = [];
  const ids = new Set<string>();

  const push = (d: DestinoSurpresaDestaques | null): void => {
    if (!d || ids.has(d.id)) return;
    ids.add(d.id);
    out.push(d);
  };

  for (const m of opcoes.municipios ?? []) {
    if (!/^\d{7}$/.test(m.codigo)) continue;
    push(destinoMunicipio(m));
  }

  for (const m of modelosInformadosParaAcao(opcoes.modelos ?? [])) {
    push(destinoModelo(m, "modelo"));
  }

  const sep = separarExclusivosParaAcao(
    opcoes.exclusivosCarros ?? [],
    opcoes.exclusivosMotos ?? [],
  );
  for (const m of sep.carros) push(destinoModelo(m, "exclusivo"));
  for (const m of sep.motos) push(destinoModelo(m, "exclusivo"));

  return out;
}

function clamparRng(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

/**
 * Sorteia um destino do "Me Surpreenda".
 * Com `excluirId` e **mais de 1** destino, evita repetir o último; com um
 * só elegível, permite repetir. `aleatorio` ∈ `[0, 1)` é injetável para
 * testes determinísticos.
 */
export function sortearMeSurpreenda(
  destinos: readonly DestinoSurpresaDestaques[],
  excluirId?: string,
  aleatorio: () => number = Math.random,
): DestinoSurpresaDestaques | null {
  if (!destinos.length) return null;
  let candidatos = [...destinos];
  if (excluirId !== undefined && candidatos.length >= 2) {
    const filtrados = candidatos.filter((d) => d.id !== excluirId);
    if (filtrados.length) candidatos = filtrados;
  }
  if (!candidatos.length) return null;
  const i = Math.min(
    candidatos.length - 1,
    Math.floor(clamparRng(aleatorio) * candidatos.length),
  );
  return candidatos[i] ?? null;
}

/** Há pelo menos um destino elegível para o botão. */
export function temDestinosMeSurpreenda(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= 1;
}

/** Título / aria-label canônico do botão "Me Surpreenda". */
export const TITULO_ME_SURPREENDA =
  "Abrir uma curiosidade aleatória dos destaques (cidade, modelo ou exclusivo)";

/**
 * Botão acessível "Me Surpreenda" (topo de `#/destaques`).
 * Desabilitado quando ainda não há destinos carregados.
 */
export function htmlBotaoMeSurpreenda(habilitado = true): string {
  return (
    `<button type="button" class="dst-me-surpreenda ${CLASSE_ACAO_DESTAQUE}"` +
    ` ${ATTR_ME_SURPREENDA}` +
    ` title="${esc(TITULO_ME_SURPREENDA)}"` +
    ` aria-label="${esc(TITULO_ME_SURPREENDA)}"` +
    (habilitado ? "" : ' disabled aria-disabled="true"') +
    `>Me Surpreenda</button>`
  );
}
