/**
 * Cidades favoritas (códigos IBGE) salvas no localStorage.
 * Persistência local e privacy-first: nada sai do navegador; erros
 * (modo privado, cota, JSON inválido) são ignorados.
 */

import { hashComparar } from "./comparar";
import {
  TEXTO_COPIADO,
  TEXTO_FALHOU,
  copiarTexto,
  mostrarAviso,
} from "./copiar-link";
import { botaoCopiarResumo, type ItemResumoFavorita } from "./copiar-resumo";
import { baixarCsv, gerarCsv, numeroCsv, type CelulaCsv } from "./csv";
import type { Frota, Municipios } from "./dados";
import { esc } from "./html";
import { regiaoDaUf } from "./regiao-estado-base";
import { hashMunicipio } from "./rotas";
import { porMilHabitantes } from "./selecao";

export const CHAVE_FAVORITOS = "qc-favoritos";
export const MAX_FAVORITOS = 12;

/** Tipos principais exportados no CSV das favoritas (rótulo → coluna SENATRAN). */
const TIPOS_CSV_FAVORITOS = [
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "CAMINHONETE", rotulo: "Caminhonete" },
  { coluna: "CAMINHAO", rotulo: "Caminhão" },
  { coluna: "ONIBUS", rotulo: "Ônibus" },
] as const;

/** Colunas do CSV de municípios favoritos (UTF-8 com BOM, separador ";"). */
export const COLUNAS_CSV_FAVORITOS = [
  "Código IBGE",
  "Município",
  "UF",
  "Região",
  "Total de veículos",
  "Veículos por 1.000 hab.",
  "População (IBGE)",
  ...TIPOS_CSV_FAVORITOS.map((t) => t.rotulo),
] as const;

/** Subconjunto de dados necessário para montar o CSV das favoritas. */
export type DadosCsvFavoritos = {
  municipios: Municipios;
  frota: Frota;
};

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Aceita só códigos IBGE municipais de 7 dígitos. */
function codigoValido(v: unknown): v is string {
  return typeof v === "string" && /^\d{7}$/.test(v);
}

/** Lê os favoritos; devolve [] se não houver, estiver corrompido ou o armazenamento falhar. */
export function lerFavoritos(
  armazem: Armazem | null = armazemPadrao(),
): string[] {
  try {
    const raw = armazem?.getItem(CHAVE_FAVORITOS);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: string[] = [];
    const vistos = new Set<string>();
    for (const it of parsed) {
      if (!codigoValido(it) || vistos.has(it)) continue;
      vistos.add(it);
      out.push(it);
      if (out.length >= MAX_FAVORITOS) break;
    }
    return out;
  } catch {
    return [];
  }
}

function gravar(codigos: string[], armazem: Armazem | null): void {
  try {
    armazem?.setItem(CHAVE_FAVORITOS, JSON.stringify(codigos));
  } catch {
    // cota cheia, modo privado etc.
  }
}

/** A cidade já está nos favoritos? */
export function ehFavorito(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  if (!codigoValido(codigo)) return false;
  return lerFavoritos(armazem).includes(codigo);
}

/**
 * Alterna o favorito: remove se já existir; senão insere no topo.
 * Deduplica, corta em {@link MAX_FAVORITOS} e devolve `{ salvo, codigos }`.
 */
export function alternarFavorito(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
): { salvo: boolean; codigos: string[] } {
  if (!codigoValido(codigo)) {
    return { salvo: false, codigos: lerFavoritos(armazem) };
  }
  const atuais = lerFavoritos(armazem);
  if (atuais.includes(codigo)) {
    const codigos = atuais.filter((c) => c !== codigo);
    gravar(codigos, armazem);
    return { salvo: false, codigos };
  }
  const codigos = [codigo, ...atuais.filter((c) => c !== codigo)].slice(
    0,
    MAX_FAVORITOS,
  );
  gravar(codigos, armazem);
  return { salvo: true, codigos };
}

/** Remove um código da lista (no-op se não existir). */
export function removerFavorito(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
): string[] {
  const codigos = lerFavoritos(armazem).filter((c) => c !== codigo);
  gravar(codigos, armazem);
  return codigos;
}

/** Apaga todos os favoritos. */
export function limparFavoritos(
  armazem: Armazem | null = armazemPadrao(),
): void {
  try {
    armazem?.removeItem(CHAVE_FAVORITOS);
  } catch {
    // ignore
  }
}

const ESTRELA_VAZIA =
  '<svg class="favorito-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

const ESTRELA_CHEIA =
  '<svg class="favorito-icone favorito-icone-cheia" viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="currentColor"' +
  ' stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

/** Ícone SVG da estrela (contorno ou preenchida). */
export function iconeEstrela(salvo: boolean): string {
  return salvo ? ESTRELA_CHEIA : ESTRELA_VAZIA;
}

/**
 * Título / aria-label do botão de favoritar.
 * Com nome+UF: "Favoritar São Paulo (SP)" / "Remover São Paulo (SP) das favoritas".
 */
export function rotuloAcessivelFavorito(
  salvo: boolean,
  nome?: string | null,
  uf?: string | null,
): string {
  const n = (nome ?? "").trim();
  const u = (uf ?? "").trim();
  if (n && u) {
    const quem = `${n} (${u})`;
    return salvo ? `Remover ${quem} das favoritas` : `Favoritar ${quem}`;
  }
  return salvo ? "Remover dos favoritos" : "Salvar cidade nos favoritos";
}

/** Opções do botão de favoritar (rótulos contextualizados / ícone só). */
export type OpcoesBotaoFavorito = {
  /** Nome do município para aria-label/title (ex. "São Paulo"). */
  nome?: string;
  /** UF para aria-label/title (ex. "SP"). */
  uf?: string;
  /**
   * Só o ícone visível; o texto "Favoritar"/"Favorita" fica em `.sr-only`.
   * Útil em chips compactos (comparador).
   */
  soIcone?: boolean;
};

/** HTML do botão "Favoritar" / "Favorita" (mesmo estilo de Copiar link / Imprimir). */
export function botaoFavorito(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
  opcoes: OpcoesBotaoFavorito = {},
): string {
  const salvo = ehFavorito(codigo, armazem);
  const rotulo = salvo ? "Favorita" : "Favoritar";
  const nome = opcoes.nome?.trim() || "";
  const uf = opcoes.uf?.trim() || "";
  const acessivel = rotuloAcessivelFavorito(salvo, nome, uf);
  const contextual = Boolean(nome && uf);
  const dataNome = contextual ? ` data-favorito-nome="${esc(nome)}"` : "";
  const dataUf = contextual ? ` data-favorito-uf="${esc(uf)}"` : "";
  const ariaLabel = contextual ? ` aria-label="${esc(acessivel)}"` : "";
  const spanClass = opcoes.soIcone ? ' class="sr-only"' : "";
  return (
    `<button type="button" class="copiar-link btn-favorito" data-favorito="${esc(codigo)}"${dataNome}${dataUf} ` +
    `aria-pressed="${salvo ? "true" : "false"}"${ariaLabel} ` +
    `title="${esc(acessivel)}">` +
    iconeEstrela(salvo) +
    `<span${spanClass}>${rotulo}</span></button>`
  );
}

/** Opções do cartão de ações do painel de município no mapa. */
export type OpcoesAcoesInfoMapa = {
  comparar?: string;
  /**
   * Atalho "Comparar com \<Capital\>" (via `atalhoCompararComCapital`).
   * Omitido ou null na própria capital — o link não aparece.
   */
  compararCapital?: { hash: string; nome: string } | null;
  armazem?: Armazem | null;
};

/**
 * Ações do painel de info do mapa: favoritar + Copiar resumo + link da cidade
 * (+ opcional Comparar e Comparar com a capital). Compacto o bastante para o
 * cartão inferior em 390px/320px.
 */
export function acoesInfoMapa(
  codigo: string,
  pagina: string,
  opcoes: OpcoesAcoesInfoMapa = {},
): string {
  const armazem =
    opcoes.armazem === undefined ? armazemPadrao() : opcoes.armazem;
  const capital = opcoes.compararCapital;
  const linkCapital = capital
    ? `<a class="info-link" href="${esc(capital.hash)}">Comparar com ${esc(capital.nome)}</a>`
    : "";
  return (
    `<div class="info-acoes">` +
    botaoFavorito(codigo, armazem) +
    botaoCopiarResumo() +
    `<a class="info-link" href="${esc(pagina)}">Ver página da cidade →</a>` +
    (opcoes.comparar
      ? `<a class="info-link" href="${esc(opcoes.comparar)}">Comparar</a>`
      : "") +
    linkCapital +
    `</div>`
  );
}

/**
 * Favoritos ainda utilizáveis no comparador: existem nos dados, não estão
 * na seleção atual e só entram se ainda houver vaga (menos de `max`).
 */
export function favoritasParaComparar(
  favoritos: readonly string[],
  selecionadas: readonly string[],
  existe: (codigo: string) => boolean,
  max = 3,
): string[] {
  if (selecionadas.length >= max) return [];
  const sel = new Set(selecionadas);
  return favoritos.filter((c) => existe(c) && !sel.has(c));
}

/** Atualiza todos os botões `[data-favorito="<codigo>"]` no DOM. */
export function atualizarBotoesFavorito(
  codigo: string,
  salvo: boolean,
  raiz: ParentNode = document,
): void {
  for (const botao of raiz.querySelectorAll<HTMLElement>("[data-favorito]")) {
    if (botao.getAttribute("data-favorito") !== codigo) continue;
    const nome = botao.getAttribute("data-favorito-nome");
    const uf = botao.getAttribute("data-favorito-uf");
    const acessivel = rotuloAcessivelFavorito(salvo, nome, uf);
    botao.setAttribute("aria-pressed", salvo ? "true" : "false");
    botao.setAttribute("title", acessivel);
    if (nome && uf) botao.setAttribute("aria-label", acessivel);
    const rotulo = botao.querySelector("span");
    if (rotulo) rotulo.textContent = salvo ? "Favorita" : "Favoritar";
    const icone = botao.querySelector(".favorito-icone");
    if (icone) icone.outerHTML = iconeEstrela(salvo);
    else botao.insertAdjacentHTML("afterbegin", iconeEstrela(salvo));
  }
}

/**
 * Liga o clique em qualquer botão `[data-favorito]` dentro de `raiz` (delegação).
 * Atualiza todos os botões do mesmo código no DOM e chama `aoMudar` se houver.
 * Devolve uma função que desfaz o binding.
 */
export function ligarBotoesFavorito(
  raiz: ParentNode = document,
  aoMudar?: () => void,
  armazem: Armazem | null = armazemPadrao(),
): () => void {
  const aoClicar = (ev: Event) => {
    const alvo = ev.target as Element | null;
    const botao = alvo?.closest?.<HTMLElement>("[data-favorito]");
    if (!botao) return;
    const codigo = botao.getAttribute("data-favorito") ?? "";
    if (!codigoValido(codigo)) return;
    const { salvo } = alternarFavorito(codigo, armazem);
    atualizarBotoesFavorito(codigo, salvo, raiz);
    aoMudar?.();
  };
  raiz.addEventListener("click", aoClicar);
  return () => raiz.removeEventListener("click", aoClicar);
}

/**
 * CSV (UTF-8 com BOM, separador ";") dos municípios favoritos, na ordem
 * salva. Códigos inválidos ou ausentes em `dados.municipios` são ignorados.
 */
export function csvFavoritos(
  codigos: readonly string[],
  dados: DadosCsvFavoritos,
): string {
  const idx = (coluna: string) => dados.frota.colunas.indexOf(coluna);
  const iTotal = idx("TOTAL");
  const iTipos = TIPOS_CSV_FAVORITOS.map((t) => idx(t.coluna));
  const linhas: CelulaCsv[][] = [];
  for (const codigo of codigos) {
    const m = dados.municipios[codigo];
    if (!m) continue;
    const linha = dados.frota.municipios[codigo];
    const total =
      iTotal >= 0 && linha && typeof linha[iTotal] === "number"
        ? linha[iTotal]!
        : 0;
    const pop = m.populacao > 0 ? m.populacao : null;
    const celulas: CelulaCsv[] = [
      codigo,
      m.nome,
      m.uf,
      regiaoDaUf(m.uf)?.nome ?? "",
      total,
      numeroCsv(porMilHabitantes(total, m.populacao), 1),
      pop,
    ];
    for (const i of iTipos) {
      celulas.push(
        i >= 0 && linha && typeof linha[i] === "number" ? linha[i]! : 0,
      );
    }
    linhas.push(celulas);
  }
  return gerarCsv([...COLUNAS_CSV_FAVORITOS], linhas);
}

/** Nome do arquivo CSV das favoritas (opcionalmente com o mês dos dados). */
export function nomeArquivoCsvFavoritos(mes?: string | null): string {
  const m = (mes ?? "").trim();
  return m
    ? `favoritos-quantos-carros-${m}.csv`
    : "favoritos-quantos-carros.csv";
}

/** Dispara o download do CSV das favoritas no navegador. */
export function baixarCsvFavoritos(
  codigos: readonly string[],
  dados: DadosCsvFavoritos,
): void {
  baixarCsv(
    nomeArquivoCsvFavoritos(dados.frota.mes),
    csvFavoritos(codigos, dados),
  );
}

/** Botão discreto "Baixar CSV" no cabeçalho do painel de Favoritas. */
export function botaoBaixarCsvFavoritos(): string {
  return (
    `<button type="button" class="busca-baixar-csv-fav" data-busca-baixar-csv-fav ` +
    `title="Baixar municípios favoritos em CSV (para Excel)">Baixar CSV</button>`
  );
}

/** Botão discreto "Cartão PNG" no cabeçalho do painel de Favoritas. */
export function botaoCartaoPngFavoritos(): string {
  return (
    `<button type="button" class="busca-cartao-png-fav" data-busca-cartao-png-fav ` +
    `title="Baixar cartão PNG 1200×630 das cidades favoritas">Cartão PNG</button>`
  );
}

/**
 * Resolve códigos favoritos para `gerarResumoFavoritas` (em `copiar-resumo`).
 * Códigos ausentes em `dados.municipios` são ignorados (mesma regra do CSV).
 */
export function cidadesFavoritasParaResumo(
  codigos: readonly string[],
  dados: DadosCsvFavoritos,
): ItemResumoFavorita[] {
  const iTotal = dados.frota.colunas.indexOf("TOTAL");
  const out: ItemResumoFavorita[] = [];
  for (const codigo of codigos) {
    const m = dados.municipios[codigo];
    if (!m) continue;
    const linha = dados.frota.municipios[codigo];
    const total =
      iTotal >= 0 && linha && typeof linha[iTotal] === "number"
        ? linha[iTotal]!
        : 0;
    const populacao = m.populacao > 0 ? m.populacao : 0;
    out.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      total,
      populacao,
      porMil: porMilHabitantes(total, m.populacao),
    });
  }
  return out;
}

/**
 * URL canônica das favoritas (mesma usada no "Copiar resumo"):
 * 1 cidade → `#/municipio/<ibge>-<slug>`; 2 ou 3 → `#/comparar?cidades=…`.
 * Com 0 ou mais de 3 códigos, devolve `undefined` (sem link automático).
 */
export function urlFavoritas(
  codigos: readonly string[],
  municipios: Municipios,
  baseHref?: string,
): string | undefined {
  const base =
    baseHref ??
    (typeof window !== "undefined"
      ? window.location.href.replace(/#.*$/, "")
      : "");
  if (codigos.length === 1) {
    const codigo = codigos[0]!;
    const m = municipios[codigo];
    if (!m) return undefined;
    return base + hashMunicipio(codigo, m.nome);
  }
  if (codigos.length === 2 || codigos.length === 3)
    return base + hashComparar(codigos);
  return undefined;
}

/**
 * Botão discreto "Copiar link" no cabeçalho do painel de Favoritas
 * (mesmo estilo de Copiar resumo / Baixar CSV, com aviso aria-live).
 */
export function botaoCopiarLinkFavoritos(): string {
  return (
    `<span class="copiar-link-area busca-copiar-link-fav-area">` +
    `<button type="button" class="busca-copiar-link-fav" data-busca-copiar-link-fav ` +
    `title="Copiar o link das cidades favoritas">Copiar link</button>` +
    `<span class="copiar-link-status" data-copiar-status role="status" aria-live="polite"></span>` +
    `</span>`
  );
}

/**
 * Copia a URL canônica das favoritas e mostra o aviso no botão.
 * Com mais de 3 favoritas, usa as primeiras 3 (mesmo recorte do Comparar).
 */
export async function copiarLinkFavoritos(
  botao: Element,
  codigos: readonly string[],
  municipios: Municipios,
  baseHref?: string,
): Promise<boolean> {
  const paraUrl = codigos.length > 3 ? codigos.slice(0, 3) : codigos;
  const url = urlFavoritas(paraUrl, municipios, baseHref);
  if (!url) return false;
  const ok = await copiarTexto(url);
  mostrarAviso(botao, ok ? TEXTO_COPIADO : TEXTO_FALHOU);
  return ok;
}

/**
 * Botão discreto "Copiar resumo" no cabeçalho do painel de Favoritas
 * (mesmo estilo de Baixar CSV / Comparar, com aviso aria-live).
 */
export function botaoCopiarResumoFavoritos(): string {
  return (
    `<span class="copiar-link-area busca-copiar-resumo-fav-area">` +
    `<button type="button" class="busca-copiar-resumo-fav" data-busca-copiar-resumo-fav ` +
    `title="Copiar um resumo das favoritas para colar no WhatsApp, X ou Slack">Copiar resumo</button>` +
    `<span class="copiar-link-status" data-copiar-status role="status" aria-live="polite"></span>` +
    `</span>`
  );
}
