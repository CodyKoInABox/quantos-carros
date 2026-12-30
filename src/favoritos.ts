/**
 * Favoritos locais (municípios, estados, regiões, marcas, modelos e
 * consultas de `#/pesquisa`) no localStorage. Persistência privacy-first:
 * nada sai do navegador; erros (modo privado, cota, JSON inválido) são
 * ignorados. Formato legado (só códigos IBGE) continua sendo lido.
 */

import { hashComparar } from "./comparar";
import { TEXTO_COPIADO, TEXTO_FALHOU, mostrarAviso } from "./copiar-link";
import { compartilharRota } from "./compartilhar";
import { botaoCopiarResumo, type ItemResumoFavorita } from "./copiar-resumo";
import { baixarCsv, gerarCsv, numeroCsv, type CelulaCsv } from "./csv";
import { mostrarToast } from "./toast";
import type { Frota, Municipios } from "./dados";
import { esc } from "./html";
import { regiaoDaUf } from "./regiao-estado-base";
import {
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRegiao,
} from "./rotas";
import { porMilHabitantes } from "./selecao";

export const CHAVE_FAVORITOS = "qc-favoritos";
export const MAX_FAVORITOS = 20;

/** Evento em `document` sempre que a lista de favoritos muda nesta aba. */
export const EVENTO_FAVORITOS = "qc-favoritos-mudou";

/** Detalhe de {@link EVENTO_FAVORITOS}. */
export type DetalheFavoritosMudou = { count: number };

/** Emite {@link EVENTO_FAVORITOS} (mesma aba; outras abas usam `storage`). */
export function emitirFavoritosMudou(count: number): void {
  const n =
    typeof count === "number" && Number.isFinite(count)
      ? Math.max(0, Math.floor(count))
      : 0;
  try {
    document.dispatchEvent(
      new CustomEvent<DetalheFavoritosMudou>(EVENTO_FAVORITOS, {
        detail: { count: n },
      }),
    );
  } catch {
    // sem document (SSR / testes sem DOM)
  }
}

/** Quantidade de favoritos tipados salvos. */
export function contarFavoritos(
  armazem: Armazem | null = armazemPadrao(),
): number {
  return listarFavoritos(armazem).length;
}

/**
 * Texto do badge de contagem: vazio se `≤ 0`, `"99+"` se `> 99`, senão o
 * número. Ocultar o badge quando a string for vazia.
 */
export function textoBadgeFavoritos(count: number): string {
  if (typeof count !== "number" || !Number.isFinite(count) || count <= 0) {
    return "";
  }
  const n = Math.floor(count);
  return n > 99 ? "99+" : String(n);
}

/**
 * `aria-label` do link Favoritos: `"Favoritos"` sem salvos;
 * `"Favoritos (3 salvos)"` com contagem (e `"Favoritos (99+ salvos)"` acima
 * de 99).
 */
export function ariaLabelNavFavoritos(count: number): string {
  const texto = textoBadgeFavoritos(count);
  if (!texto) return "Favoritos";
  const unidade = texto === "1" ? "salvo" : "salvos";
  return `Favoritos (${texto} ${unidade})`;
}

/** Tipos de destino que podem ser salvos nos favoritos. */
export type TipoFavorito =
  "municipio" | "estado" | "regiao" | "marca" | "modelo" | "pesquisa";

/** Entrada tipada persistida no localStorage (mais recentes primeiro). */
export type Favorito = {
  /** Único por tipo+alvo (ex.: `municipio:4106902`, `estado:SP`). */
  id: string;
  tipo: TipoFavorito;
  /** Rótulo principal (ex.: "Curitiba (PR)", "Ferrari"). */
  titulo: string;
  /** Rótulo auxiliar (ex.: "Município", "Consulta salva"). */
  subtitulo?: string;
  /** Destino `#/…`. */
  href: string;
  /** Epoch ms em que foi salvo/atualizado. */
  salvoEm: number;
};

/** Dados mínimos para criar/alternar um favorito (sem `salvoEm`). */
export type ItemFavorito = Omit<Favorito, "salvoEm"> & { salvoEm?: number };

const TIPOS_FAVORITO = new Set<string>([
  "municipio",
  "estado",
  "regiao",
  "marca",
  "modelo",
  "pesquisa",
]);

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

/** Id canônico `tipo:alvo` (alvo já normalizado pelo chamador). */
export function idFavorito(tipo: TipoFavorito, alvo: string): string {
  return `${tipo}:${alvo}`;
}

/** Extrai o código IBGE de um id de município (`municipio:3550308` ou `3550308`). */
export function codigoMunicipioDoId(id: string): string | null {
  if (codigoValido(id)) return id;
  const m = /^municipio:(\d{7})$/.exec(id);
  return m ? m[1]! : null;
}

function subtituloPadrao(tipo: TipoFavorito): string {
  switch (tipo) {
    case "municipio":
      return "Município";
    case "estado":
      return "Estado";
    case "regiao":
      return "Região";
    case "marca":
      return "Marca";
    case "modelo":
      return "Modelo";
    case "pesquisa":
      return "Consulta salva";
  }
}

function itemFavoritoValido(v: unknown): v is Favorito {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    x.id.trim().length > 0 &&
    typeof x.tipo === "string" &&
    TIPOS_FAVORITO.has(x.tipo) &&
    typeof x.titulo === "string" &&
    x.titulo.trim().length > 0 &&
    typeof x.href === "string" &&
    x.href.startsWith("#/") &&
    (x.subtitulo === undefined || typeof x.subtitulo === "string") &&
    (x.salvoEm === undefined || typeof x.salvoEm === "number")
  );
}

function normalizarItem(item: ItemFavorito): Favorito | null {
  if (!itemFavoritoValido({ ...item, salvoEm: item.salvoEm ?? 0 })) return null;
  const titulo = item.titulo.trim();
  const sub =
    (item.subtitulo ?? "").trim() || subtituloPadrao(item.tipo as TipoFavorito);
  return {
    id: item.id.trim(),
    tipo: item.tipo as TipoFavorito,
    titulo,
    subtitulo: sub,
    href: item.href,
    salvoEm:
      typeof item.salvoEm === "number" && Number.isFinite(item.salvoEm)
        ? item.salvoEm
        : Date.now(),
  };
}

function municipioDeCodigo(codigo: string): Favorito {
  return {
    id: idFavorito("municipio", codigo),
    tipo: "municipio",
    titulo: codigo,
    subtitulo: "Município",
    href: hashMunicipio(codigo),
    salvoEm: 0,
  };
}

/**
 * Lista tipada (mais recentes primeiro). Aceita formato novo (objetos) e
 * legado (array de códigos IBGE). Entradas corrompidas são ignoradas.
 */
export function listarFavoritos(
  armazem: Armazem | null = armazemPadrao(),
): Favorito[] {
  try {
    const raw = armazem?.getItem(CHAVE_FAVORITOS);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: Favorito[] = [];
    const vistos = new Set<string>();
    for (const it of parsed) {
      let fav: Favorito | null = null;
      if (codigoValido(it)) fav = municipioDeCodigo(it);
      else fav = itemFavoritoValido(it) ? normalizarItem(it) : null;
      if (!fav || vistos.has(fav.id)) continue;
      vistos.add(fav.id);
      out.push(fav);
      if (out.length >= MAX_FAVORITOS) break;
    }
    return out;
  } catch {
    return [];
  }
}

function gravarFavoritos(itens: Favorito[], armazem: Armazem | null): void {
  if (!armazem) return;
  try {
    armazem.setItem(CHAVE_FAVORITOS, JSON.stringify(itens));
    emitirFavoritosMudou(itens.length);
  } catch {
    // cota cheia, modo privado etc.
  }
}

/** Códigos IBGE de município a partir de uma lista tipada (sem reler o armazém). */
function codigosDeFavoritos(favoritos: readonly Favorito[]): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of favoritos) {
    if (f.tipo !== "municipio") continue;
    const codigo = codigoMunicipioDoId(f.id);
    if (!codigo || vistos.has(codigo)) continue;
    vistos.add(codigo);
    out.push(codigo);
  }
  return out;
}

/**
 * Códigos IBGE dos municípios favoritos (compatível com o painel Favoritas
 * do mapa, filtros “Só favoritas”, CSV etc.).
 */
export function lerFavoritos(
  armazem: Armazem | null = armazemPadrao(),
): string[] {
  return codigosDeFavoritos(listarFavoritos(armazem));
}

/** O id (ou código IBGE de município) já está nos favoritos? */
export function ehFavorito(
  idOuCodigo: string,
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  const id = (idOuCodigo ?? "").trim();
  if (!id) return false;
  const lista = listarFavoritos(armazem);
  if (lista.some((f) => f.id === id)) return true;
  if (codigoValido(id)) {
    const canonico = idFavorito("municipio", id);
    return lista.some((f) => f.id === canonico);
  }
  return false;
}

/**
 * Alterna um favorito tipado: remove se já existir; senão insere no topo.
 * Deduplica por `id`, corta em {@link MAX_FAVORITOS}.
 */
export function alternarFavoritoItem(
  item: ItemFavorito,
  armazem: Armazem | null = armazemPadrao(),
): { salvo: boolean; favoritos: Favorito[]; codigos: string[] } {
  const normalizado = normalizarItem(item);
  if (!normalizado) {
    const favoritos = listarFavoritos(armazem);
    return { salvo: false, favoritos, codigos: codigosDeFavoritos(favoritos) };
  }
  const atuais = listarFavoritos(armazem);
  if (atuais.some((f) => f.id === normalizado.id)) {
    const favoritos = atuais.filter((f) => f.id !== normalizado.id);
    gravarFavoritos(favoritos, armazem);
    return {
      salvo: false,
      favoritos,
      codigos: codigosDeFavoritos(favoritos),
    };
  }
  const favoritos = [
    { ...normalizado, salvoEm: Date.now() },
    ...atuais.filter((f) => f.id !== normalizado.id),
  ].slice(0, MAX_FAVORITOS);
  gravarFavoritos(favoritos, armazem);
  return { salvo: true, favoritos, codigos: codigosDeFavoritos(favoritos) };
}

/**
 * Alterna favorito de município pelo código IBGE (API legada).
 * Deduplica, corta em {@link MAX_FAVORITOS} e devolve `{ salvo, codigos }`.
 */
export function alternarFavorito(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
  meta: { nome?: string; uf?: string; href?: string } = {},
): { salvo: boolean; codigos: string[] } {
  if (!codigoValido(codigo)) {
    return { salvo: false, codigos: lerFavoritos(armazem) };
  }
  const nome = (meta.nome ?? "").trim();
  const uf = (meta.uf ?? "").trim();
  const titulo = nome && uf ? `${nome} (${uf})` : nome || codigo;
  const href = meta.href?.trim() || hashMunicipio(codigo, nome || undefined);
  const { salvo, codigos } = alternarFavoritoItem(
    {
      id: idFavorito("municipio", codigo),
      tipo: "municipio",
      titulo,
      subtitulo: "Município",
      href,
    },
    armazem,
  );
  return { salvo, codigos };
}

/** Remove por id tipado ou código IBGE (no-op se não existir). */
export function removerFavorito(
  idOuCodigo: string,
  armazem: Armazem | null = armazemPadrao(),
): string[] {
  const id = (idOuCodigo ?? "").trim();
  if (!id) return lerFavoritos(armazem);
  const canonico = codigoValido(id) ? idFavorito("municipio", id) : id;
  const favoritos = listarFavoritos(armazem).filter(
    (f) => f.id !== id && f.id !== canonico,
  );
  gravarFavoritos(favoritos, armazem);
  return codigosDeFavoritos(favoritos);
}

/** Apaga todos os favoritos. */
export function limparFavoritos(
  armazem: Armazem | null = armazemPadrao(),
): void {
  if (!armazem) return;
  try {
    armazem.removeItem(CHAVE_FAVORITOS);
    emitirFavoritosMudou(0);
  } catch {
    // ignore
  }
}

/** Item pronto para município. */
export function itemFavoritoMunicipio(
  codigo: string,
  nome: string,
  uf: string,
  href?: string,
): ItemFavorito | null {
  if (!codigoValido(codigo)) return null;
  const n = nome.trim();
  const u = uf.trim().toUpperCase();
  return {
    id: idFavorito("municipio", codigo),
    tipo: "municipio",
    titulo: n && u ? `${n} (${u})` : n || codigo,
    subtitulo: "Município",
    href: href?.trim() || hashMunicipio(codigo, n || undefined),
  };
}

/** Item pronto para estado. */
export function itemFavoritoEstado(uf: string, nome: string): ItemFavorito {
  const u = uf.trim().toUpperCase();
  const n = nome.trim() || u;
  return {
    id: idFavorito("estado", u),
    tipo: "estado",
    titulo: n && u && n !== u ? `${n} (${u})` : u,
    subtitulo: "Estado",
    href: hashEstado(u),
  };
}

/** Item pronto para região. */
export function itemFavoritoRegiao(slug: string, nome: string): ItemFavorito {
  const s = slug.trim().toLowerCase();
  return {
    id: idFavorito("regiao", s),
    tipo: "regiao",
    titulo: nome.trim() || s,
    subtitulo: "Região",
    href: hashRegiao(s),
  };
}

/** Item pronto para marca. */
export function itemFavoritoMarca(slug: string, nome: string): ItemFavorito {
  const s = slug.trim().toLowerCase();
  return {
    id: idFavorito("marca", s),
    tipo: "marca",
    titulo: nome.trim() || s,
    subtitulo: "Marca",
    href: hashMarca(s),
  };
}

/** Item pronto para modelo (`marcaSlug/modeloSlug`). */
export function itemFavoritoModelo(
  marcaSlug: string,
  modeloSlug: string,
  titulo: string,
): ItemFavorito {
  const marca = marcaSlug.trim().toLowerCase();
  const modelo = modeloSlug.trim().toLowerCase();
  return {
    id: idFavorito("modelo", `${marca}/${modelo}`),
    tipo: "modelo",
    titulo: titulo.trim() || `${marca}/${modelo}`,
    subtitulo: "Modelo",
    href: hashModelo(marca, modelo),
  };
}

/** Item pronto para consulta de `#/pesquisa?…`. */
export function itemFavoritoPesquisa(
  href: string,
  titulo: string,
): ItemFavorito | null {
  const h = href.trim();
  if (!h.startsWith("#/pesquisa")) return null;
  const alvo = h.startsWith("#/pesquisa?") ? h.slice("#/pesquisa?".length) : "";
  if (!alvo) return null;
  const t = titulo.trim() || "Consulta salva";
  return {
    id: idFavorito("pesquisa", alvo),
    tipo: "pesquisa",
    titulo: t,
    subtitulo: "Consulta salva",
    href: h,
  };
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
 * Com título genérico: "Favoritar Ferrari" / "Remover Ferrari dos favoritos".
 */
export function rotuloAcessivelFavorito(
  salvo: boolean,
  nome?: string | null,
  uf?: string | null,
  titulo?: string | null,
): string {
  const n = (nome ?? "").trim();
  const u = (uf ?? "").trim();
  if (n && u) {
    const quem = `${n} (${u})`;
    return salvo ? `Remover ${quem} das favoritas` : `Favoritar ${quem}`;
  }
  const t = (titulo ?? "").trim();
  if (t) {
    return salvo ? `Remover ${t} dos favoritos` : `Favoritar ${t}`;
  }
  return salvo ? "Remover dos favoritos" : "Salvar nos favoritos";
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
  /** Classe(s) extra(s) no botão (ex.: `mun-acao`). */
  classeExtra?: string;
  /**
   * Texto quando salvo. Padrão: "Favorita" (município) / "Salvo" (tipado).
   */
  rotuloSalvo?: string;
};

/** Opções do botão tipado {@link criarBotaoFavorito}. */
export type OpcoesCriarBotaoFavorito = {
  soIcone?: boolean;
  classeExtra?: string;
  /** Texto quando salvo (padrão: "Salvo"). */
  rotuloSalvo?: string;
};

/**
 * Botão acessível tipado (★/☆, `aria-pressed`, ≥44px no mobile via CSS,
 * oculto em `@media print`). Texto: "Favoritar" / "Salvo".
 */
export function criarBotaoFavorito(
  item: ItemFavorito,
  armazem: Armazem | null = armazemPadrao(),
  opcoes: OpcoesCriarBotaoFavorito = {},
): string {
  const normalizado = normalizarItem(item);
  if (!normalizado) return "";
  const salvo = ehFavorito(normalizado.id, armazem);
  const rotuloSalvo = opcoes.rotuloSalvo?.trim() || "Salvo";
  const rotulo = salvo ? rotuloSalvo : "Favoritar";
  const acessivel = rotuloAcessivelFavorito(
    salvo,
    null,
    null,
    normalizado.titulo,
  );
  const spanClass = opcoes.soIcone ? ' class="sr-only"' : "";
  const classes = ["copiar-link", "btn-favorito"];
  if (opcoes.classeExtra?.trim())
    classes.push(...opcoes.classeExtra.trim().split(/\s+/));
  const codigoMun =
    normalizado.tipo === "municipio"
      ? codigoMunicipioDoId(normalizado.id)
      : null;
  const dataCodigo = codigoMun ? ` data-favorito="${esc(codigoMun)}"` : "";
  return (
    `<button type="button" class="${esc(classes.join(" "))}"` +
    ` data-favorito-id="${esc(normalizado.id)}"` +
    ` data-favorito-tipo="${esc(normalizado.tipo)}"` +
    ` data-favorito-titulo="${esc(normalizado.titulo)}"` +
    ` data-favorito-subtitulo="${esc(normalizado.subtitulo ?? "")}"` +
    ` data-favorito-href="${esc(normalizado.href)}"${dataCodigo} ` +
    `aria-pressed="${salvo ? "true" : "false"}" ` +
    `aria-label="${esc(acessivel)}" ` +
    `title="${esc(acessivel)}">` +
    iconeEstrela(salvo) +
    `<span${spanClass}>${rotulo}</span></button>`
  );
}

/** HTML do botão "Favoritar" / "Favorita" para município (API legada). */
export function botaoFavorito(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
  opcoes: OpcoesBotaoFavorito = {},
): string {
  const salvo = ehFavorito(codigo, armazem);
  const rotuloSalvo = opcoes.rotuloSalvo?.trim() || "Favorita";
  const rotulo = salvo ? rotuloSalvo : "Favoritar";
  const nome = opcoes.nome?.trim() || "";
  const uf = opcoes.uf?.trim() || "";
  const acessivel = rotuloAcessivelFavorito(salvo, nome, uf);
  const contextual = Boolean(nome && uf);
  const dataNome = contextual ? ` data-favorito-nome="${esc(nome)}"` : "";
  const dataUf = contextual ? ` data-favorito-uf="${esc(uf)}"` : "";
  const ariaLabel = contextual ? ` aria-label="${esc(acessivel)}"` : "";
  const spanClass = opcoes.soIcone ? ' class="sr-only"' : "";
  const classes = ["copiar-link", "btn-favorito"];
  if (opcoes.classeExtra?.trim())
    classes.push(...opcoes.classeExtra.trim().split(/\s+/));
  const id = codigoValido(codigo) ? idFavorito("municipio", codigo) : codigo;
  const href = hashMunicipio(codigo, nome || undefined);
  const titulo = nome && uf ? `${nome} (${uf})` : nome || codigo;
  return (
    `<button type="button" class="${esc(classes.join(" "))}" data-favorito="${esc(codigo)}"` +
    ` data-favorito-id="${esc(id)}"` +
    ` data-favorito-tipo="municipio"` +
    ` data-favorito-titulo="${esc(titulo)}"` +
    ` data-favorito-subtitulo="Município"` +
    ` data-favorito-href="${esc(href)}"${dataNome}${dataUf} ` +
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
   * `classe` opcional aplica o polimento territorial (`.cmp-atalho-capital`).
   */
  compararCapital?: { hash: string; nome: string; classe?: string } | null;
  armazem?: Armazem | null;
  /** Nome do município para aria-label do favoritar (ex. "São Paulo"). */
  nome?: string;
  /** UF para aria-label do favoritar (ex. "SP"). */
  uf?: string;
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
  const classeCapital = capital?.classe?.trim()
    ? ` ${capital.classe.trim()}`
    : "";
  const linkCapital = capital
    ? `<a class="info-link${classeCapital}" href="${esc(capital.hash)}">Comparar com ${esc(capital.nome)}</a>`
    : "";
  const nome = opcoes.nome?.trim() || "";
  const uf = opcoes.uf?.trim() || "";
  return (
    `<div class="info-acoes">` +
    botaoFavorito(codigo, armazem, {
      nome: nome || undefined,
      uf: uf || undefined,
      soIcone: Boolean(nome && uf),
      classeExtra: "info-favorito",
    }) +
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

function rotuloVisivelBotao(botao: HTMLElement, salvo: boolean): string {
  const tipo = botao.getAttribute("data-favorito-tipo");
  if (tipo && tipo !== "municipio") return salvo ? "Salvo" : "Favoritar";
  return salvo ? "Favorita" : "Favoritar";
}

function acessivelDoBotao(botao: HTMLElement, salvo: boolean): string {
  const nome = botao.getAttribute("data-favorito-nome");
  const uf = botao.getAttribute("data-favorito-uf");
  const titulo = botao.getAttribute("data-favorito-titulo");
  return rotuloAcessivelFavorito(salvo, nome, uf, titulo);
}

/** Atualiza botões com o mesmo id tipado ou código IBGE no DOM. */
export function atualizarBotoesFavorito(
  idOuCodigo: string,
  salvo: boolean,
  raiz: ParentNode = document,
): void {
  const id = (idOuCodigo ?? "").trim();
  const codigo = codigoMunicipioDoId(id);
  const idCanonico = codigo ? idFavorito("municipio", codigo) : id;
  // Duas queries (em vez de seletor composto) para mocks de teste e DOM reais.
  const vistos = new Set<HTMLElement>();
  const candidatos: HTMLElement[] = [];
  for (const sel of ["[data-favorito]", "[data-favorito-id]"] as const) {
    for (const botao of raiz.querySelectorAll<HTMLElement>(sel)) {
      if (vistos.has(botao)) continue;
      vistos.add(botao);
      candidatos.push(botao);
    }
  }
  for (const botao of candidatos) {
    const dataId = botao.getAttribute("data-favorito-id") ?? "";
    const dataCodigo = botao.getAttribute("data-favorito") ?? "";
    const mesmo =
      dataId === id ||
      dataId === idCanonico ||
      (codigo !== null && dataCodigo === codigo) ||
      dataCodigo === id;
    if (!mesmo) continue;
    const acessivel = acessivelDoBotao(botao, salvo);
    botao.setAttribute("aria-pressed", salvo ? "true" : "false");
    botao.setAttribute("title", acessivel);
    if (
      botao.getAttribute("aria-label") !== null ||
      botao.getAttribute("data-favorito-nome") ||
      botao.getAttribute("data-favorito-titulo")
    ) {
      botao.setAttribute("aria-label", acessivel);
    }
    const rotulo = botao.querySelector("span");
    if (rotulo) rotulo.textContent = rotuloVisivelBotao(botao, salvo);
    const icone = botao.querySelector(".favorito-icone");
    if (icone) icone.outerHTML = iconeEstrela(salvo);
    else botao.insertAdjacentHTML("afterbegin", iconeEstrela(salvo));
  }
}

function itemDoBotao(botao: HTMLElement): ItemFavorito | null {
  const id = (botao.getAttribute("data-favorito-id") ?? "").trim();
  const tipo = (botao.getAttribute("data-favorito-tipo") ?? "").trim();
  const titulo = (botao.getAttribute("data-favorito-titulo") ?? "").trim();
  const href = (botao.getAttribute("data-favorito-href") ?? "").trim();
  const subtitulo = (
    botao.getAttribute("data-favorito-subtitulo") ?? ""
  ).trim();
  if (id && TIPOS_FAVORITO.has(tipo) && titulo && href.startsWith("#/")) {
    return {
      id,
      tipo: tipo as TipoFavorito,
      titulo,
      subtitulo: subtitulo || undefined,
      href,
    };
  }
  const codigo = botao.getAttribute("data-favorito") ?? "";
  if (!codigoValido(codigo)) return null;
  const nome = botao.getAttribute("data-favorito-nome") ?? "";
  const uf = botao.getAttribute("data-favorito-uf") ?? "";
  return (
    itemFavoritoMunicipio(codigo, nome, uf) ?? {
      id: idFavorito("municipio", codigo),
      tipo: "municipio",
      titulo: codigo,
      subtitulo: "Município",
      href: hashMunicipio(codigo),
    }
  );
}

/**
 * Liga o clique em `[data-favorito]` / `[data-favorito-id]` (delegação).
 * Atualiza todos os botões do mesmo alvo no DOM e chama `aoMudar` se houver.
 * Devolve uma função que desfaz o binding.
 */
export function ligarBotoesFavorito(
  raiz: ParentNode = document,
  aoMudar?: () => void,
  armazem: Armazem | null = armazemPadrao(),
): () => void {
  const aoClicar = (ev: Event) => {
    const alvo = ev.target as Element | null;
    const botao =
      alvo?.closest?.<HTMLElement>("[data-favorito-id]") ??
      alvo?.closest?.<HTMLElement>("[data-favorito]");
    if (!botao) return;
    const item = itemDoBotao(botao);
    if (!item) return;
    const { salvo } = alternarFavoritoItem(item, armazem);
    atualizarBotoesFavorito(item.id, salvo, raiz);
    mostrarToast(salvo ? "Salvo nos favoritos" : "Removido dos favoritos");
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
  const resultado = await compartilharRota({
    titulo: "Favoritas – Quantos Carros",
    texto: "Minhas cidades favoritas no Quantos Carros",
    url,
  });
  if (resultado === "copiado") mostrarAviso(botao, TEXTO_COPIADO);
  else if (resultado === "falhou") mostrarAviso(botao, TEXTO_FALHOU);
  return resultado === "copiado" || resultado === "compartilhado";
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
