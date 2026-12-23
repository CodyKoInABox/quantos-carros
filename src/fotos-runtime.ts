/**
 * Foto de um modelo buscada na hora, só na página do modelo, quando ele não está no
 * catálogo estático `mm/fotos.json`. Consulta o Wikidata (item do modelo + imagem P18)
 * e o Wikimedia Commons (miniatura, autor e licença), com a mesma régua do pipeline
 * (`pipeline/fotos/commons.py`): o item precisa ser um modelo de veículo, o nome precisa
 * bater com a marca e o modelo, e a foto precisa ter licença livre.
 *
 * Resultados (inclusive "não achei") ficam em memória e no localStorage por alguns dias.
 * Qualquer falha (rede, API, bloqueio) só faz a página seguir sem foto.
 */

import type { Foto } from "./fotos";
import "./fotos-ux-moderno.css";

export const WD_API = "https://www.wikidata.org/w/api.php";
export const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
const LARGURA = 640;
const LIMITE_BUSCA = 8;
const MAX_CANDIDATOS = 3;

/** P31 aceitos, iguais aos de `pipeline/fotos/commons.py`. */
export const CLASSES_VEICULO = new Set([
  "Q3231690", // car model
  "Q59773381", // car model series
  "Q23866334", // motorcycle model
  "Q71310524", // motorcycle model series
  "Q21546143", // truck model
  "Q29048322", // vehicle model
  "Q29048319", // vehicle model series
  "Q23867828", // scooter model
  "Q23038372", // bus bodywork model
  "Q23039057", // bus model
  "Q23034867", // bus chassis model
  "Q811701", // model series
  "Q10929058", // product model
  "Q34493", // motorcycle
  "Q193234", // motor scooter
  "Q215601", // pickup truck
  "Q1420", // car
  "Q167270", // trademark
]);

const LICENCAS: Record<string, string> = {
  CC0: "CC0",
  "Public domain": "Domínio público",
};
const CC = /^CC BY(?:-SA)? \d\.\d(?: [a-z]{2})?$/;
const EXTENSAO_OK = /\.(?:jpe?g|png|webp)$/i;
const NOME_PROIBIDO =
  /\b(?:logo|logos|logotipo|coat of arms|bras[aã]o|flag|bandeira)\b/i;

export function licencaLivre(nome: string | null | undefined): boolean {
  if (!nome) return false;
  return nome in LICENCAS || CC.test(nome);
}

const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Tira as tags HTML do campo Artist e normaliza espaços (como no pipeline). */
export function limparAutor(valor: string | null | undefined): string {
  if (!valor) return "Autor não informado";
  let t = valor.replace(/<br\s*\/?>/gi, "; ").replace(/<[^>]+>/g, "");
  t = t.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (todo, e: string) => {
    if (e[0] === "#") {
      const n =
        e[1] === "x" || e[1] === "X"
          ? parseInt(e.slice(2), 16)
          : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000
        ? String.fromCodePoint(n)
        : todo;
    }
    return ENTIDADES[e.toLowerCase()] ?? todo;
  });
  t = t
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  t = t.replace(/\s*\((?:talk|discussão|Diskussion)\).*$/, "");
  t = t.replace(/\s+\d{1,2}:\d{2},\s.*$/, "");
  t = t.replace(/;\s*;+/g, ";").replace(/^;\s*|\s*;$/g, "");
  t = t.replace(/^©\s*/, "").replace(/^User:/, "");
  return t || "Autor não informado";
}

export function paginaArquivo(arquivo: string): string {
  return (
    "https://commons.wikimedia.org/wiki/File:" +
    encodeURIComponent(arquivo.replace(/ /g, "_")).replace(
      /%(3A|2F|2C|28|29|27|21|\*)/gi,
      (m) => decodeURIComponent(m),
    )
  );
}

// ---------------------------------------------------------------- nomes

/** Minúsculas, sem acento, só letras e números separados por espaço. */
export function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Como `normalizar`, mas sem espaços: "R 1200" = "R1200". */
function compactar(s: string): string {
  return normalizar(s).replace(/ /g, "");
}

export interface AlvoFoto {
  marca: string;
  modelo: string;
  /** Grupo do modelo no índice ("veiculo", "reboque", ...). */
  grupo?: string;
}

const GENERICOS = /\b(?:sem modelo|sem marca|nao informado|outros|diversos)\b/;

/** Modelos genéricos ou curtos demais não são buscados (dariam foto errada). */
export function valeBuscar(alvo: AlvoFoto): boolean {
  if (alvo.grupo && alvo.grupo !== "veiculo") return false;
  const m = normalizar(alvo.modelo);
  if (!m || GENERICOS.test(m)) return false;
  if (compactar(alvo.modelo).length < 2) return false;
  return normalizar(alvo.marca) !== "";
}

/** Diz se um rótulo/apelido do item é o nome do modelo: 2 = com a marca, 1 = só o modelo. */
export function nomeBate(nome: string, alvo: AlvoFoto): 0 | 1 | 2 {
  const n = compactar(nome);
  if (!n) return 0;
  const marca = compactar(alvo.marca);
  const modelo = compactar(alvo.modelo);
  const completo = modelo.startsWith(marca) ? modelo : marca + modelo;
  if (n === completo) return 2;
  // Só o modelo, sem a marca: exige a marca confirmada pelo fabricante (P176/P1716).
  if (n === modelo && modelo !== completo) return 1;
  return 0;
}

function comeca(a: string, b: string): boolean {
  return a === b || a.startsWith(b + " ") || b.startsWith(a + " ");
}

/** Marca do site × nome do fabricante/marca no Wikidata ("Land Rover" × "Jaguar Land Rover"). */
export function marcaBate(marca: string, nomeWikidata: string): boolean {
  const a = normalizar(marca);
  const b = normalizar(nomeWikidata);
  if (!a || !b) return false;
  if (comeca(a, b)) return true;
  return ` ${b} `.includes(` ${a} `) || ` ${a} `.includes(` ${b} `);
}

// ---------------------------------------------------------------- Wikidata

interface Snak {
  snaktype?: string;
  datavalue?: { value?: unknown };
}
interface Entidade {
  id?: string;
  missing?: string;
  labels?: Record<string, { value: string }>;
  aliases?: Record<string, { value: string }[]>;
  claims?: Record<string, { mainsnak: Snak }[]>;
}

function valores(e: Entidade, prop: string): unknown[] {
  return (e.claims?.[prop] ?? [])
    .filter((c) => c.mainsnak.snaktype === "value")
    .map((c) => c.mainsnak.datavalue?.value);
}

function ids(e: Entidade, prop: string): string[] {
  return valores(e, prop)
    .map((v) => (v && typeof v === "object" ? (v as { id?: string }).id : null))
    .filter((v): v is string => typeof v === "string");
}

function textos(e: Entidade): string[] {
  const out: string[] = [];
  for (const l of Object.values(e.labels ?? {})) out.push(l.value);
  for (const lista of Object.values(e.aliases ?? {}))
    for (const a of lista) out.push(a.value);
  return out;
}

export function ehVeiculo(e: Entidade): boolean {
  return (
    ids(e, "P31").some((q) => CLASSES_VEICULO.has(q)) ||
    ids(e, "P279").some((q) => CLASSES_VEICULO.has(q))
  );
}

type Buscar = (url: string, signal?: AbortSignal) => Promise<unknown>;

function url(base: string, params: Record<string, string>): string {
  const q = new URLSearchParams({ ...params, format: "json", origin: "*" });
  return `${base}?${q.toString()}`;
}

export interface Candidato {
  qid: string;
  arquivos: string[];
}

/**
 * Escolhe, entre os itens achados, os que são modelos de veículo e cujo nome bate com
 * a marca e o modelo. `rotulos` traz os nomes dos fabricantes/marcas (P176/P1716).
 */
export function escolherCandidatos(
  ordem: string[],
  entidades: Record<string, Entidade>,
  rotulos: Record<string, string[]>,
  alvo: AlvoFoto,
): Candidato[] {
  const pontuados: { c: Candidato; nota: number; pos: number }[] = [];
  ordem.forEach((qid, pos) => {
    const e = entidades[qid];
    if (!e || e.missing !== undefined) return;
    if (!ehVeiculo(e)) return;
    const arquivos = valores(e, "P18").filter(
      (v): v is string => typeof v === "string",
    );
    if (!arquivos.length) return;
    let nota = 0;
    for (const nome of textos(e)) nota = Math.max(nota, nomeBate(nome, alvo));
    if (nota === 0) return;
    const fab = [...ids(e, "P176"), ...ids(e, "P1716")];
    const marcaOk = fab.some((q) =>
      (rotulos[q] ?? []).some((r) => marcaBate(alvo.marca, r)),
    );
    // Sem a marca no nome, ela precisa vir do fabricante; com a marca no nome,
    // um fabricante conhecido e diferente ainda recusa o item.
    if (!marcaOk && (nota === 1 || fab.length)) return;
    pontuados.push({ c: { qid, arquivos }, nota, pos });
  });
  pontuados.sort((a, b) => b.nota - a.nota || a.pos - b.pos);
  return pontuados.slice(0, MAX_CANDIDATOS).map((p) => p.c);
}

// ---------------------------------------------------------------- Commons

interface InfoImagem {
  thumburl?: string;
  thumbwidth?: number;
  thumbheight?: number;
  mime?: string;
  extmetadata?: Record<string, { value?: string }>;
}

/** Monta a foto a partir do imageinfo do Commons, ou null se não servir. */
export function fotoDoCommons(
  arquivo: string,
  ii: InfoImagem | undefined,
  qid: string,
): Foto | null {
  if (!ii || !ii.thumburl) return null;
  const nome = arquivo.replace(/_/g, " ");
  if (!EXTENSAO_OK.test(nome) || NOME_PROIBIDO.test(nome)) return null;
  const mime = ii.mime ?? "";
  if (!/^image\/(?:jpeg|png|webp)$/.test(mime)) return null;
  const em = ii.extmetadata ?? {};
  const licenca = em.LicenseShortName?.value;
  if (!licencaLivre(licenca)) return null;
  const thumb = ii.thumburl.split("?")[0]!;
  if (!/^https:\/\/(?:thumb|upload)\.wikimedia\.org\//.test(thumb)) return null;
  const largura = ii.thumbwidth ?? 0;
  const altura = ii.thumbheight ?? 0;
  if (!(largura > 0 && altura > 0)) return null;
  const foto: Foto = {
    url: thumb,
    largura,
    altura,
    autor: limparAutor(em.Artist?.value),
    licenca: LICENCAS[licenca!] ?? licenca!,
    fonte: paginaArquivo(nome),
    arquivo: nome,
    wikidata: qid,
  };
  const licUrl = em.LicenseUrl?.value;
  if (licUrl) foto.licencaUrl = licUrl.replace(/^http:\/\//, "https://");
  return foto;
}

// ---------------------------------------------------------------- cache

export const PREFIXO_CACHE = "qc-fotos-rt:v1:";
export const TTL_ACERTO = 30 * 24 * 3600 * 1000;
export const TTL_ERRO = 7 * 24 * 3600 * 1000;

interface Entrada {
  t: number;
  f: Foto | null;
}

const memoria = new Map<string, Entrada>();

function armazenamento(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function valida(e: unknown): e is Entrada {
  if (!e || typeof e !== "object") return false;
  const x = e as Entrada;
  if (typeof x.t !== "number") return false;
  if (x.f === null) return true;
  const f = x.f as Partial<Foto> | undefined;
  return (
    !!f &&
    typeof f.url === "string" &&
    /^https:\/\/(?:thumb|upload)\.wikimedia\.org\//.test(f.url) &&
    typeof f.autor === "string" &&
    typeof f.licenca === "string" &&
    typeof f.fonte === "string" &&
    f.fonte.startsWith("https://commons.wikimedia.org/wiki/File:") &&
    typeof f.largura === "number" &&
    typeof f.altura === "number"
  );
}

/** Lê do cache (memória, depois localStorage). `undefined` = não está no cache. */
export function lerCache(
  chave: string,
  agora = Date.now(),
): Foto | null | undefined {
  let e = memoria.get(chave);
  if (!e) {
    try {
      const txt = armazenamento()?.getItem(PREFIXO_CACHE + chave);
      if (txt) {
        const lido: unknown = JSON.parse(txt);
        if (valida(lido)) {
          e = lido;
          memoria.set(chave, e);
        }
      }
    } catch {
      // localStorage bloqueado ou dado corrompido: segue sem cache
    }
  }
  if (!e) return undefined;
  const ttl = e.f ? TTL_ACERTO : TTL_ERRO;
  if (agora - e.t > ttl || e.t > agora + 86400000) return undefined;
  return e.f;
}

export function gravarCache(
  chave: string,
  f: Foto | null,
  agora = Date.now(),
): void {
  const e: Entrada = { t: agora, f };
  memoria.set(chave, e);
  try {
    armazenamento()?.setItem(PREFIXO_CACHE + chave, JSON.stringify(e));
  } catch {
    // sem espaço ou bloqueado: fica só em memória
  }
}

/** Limpa o cache em memória (usado nos testes). */
export function limparMemoria(): void {
  memoria.clear();
}

// ---------------------------------------------------------------- busca

const emAndamento = new Map<string, Promise<Foto | null>>();

async function json(
  buscar: Buscar,
  u: string,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const d = (await buscar(u, signal)) as Record<string, unknown> | null;
  if (!d || typeof d !== "object" || "error" in d)
    throw new Error("resposta inválida");
  return d;
}

async function entidades(
  buscar: Buscar,
  lista: string[],
  props: string,
  signal?: AbortSignal,
): Promise<Record<string, Entidade>> {
  const idsUnicos = [...new Set(lista)].sort();
  if (!idsUnicos.length) return {};
  const d = await json(
    buscar,
    url(WD_API, {
      action: "wbgetentities",
      ids: idsUnicos.slice(0, 50).join("|"),
      props,
      languages: "pt|en",
    }),
    signal,
  );
  return (d.entities ?? {}) as Record<string, Entidade>;
}

async function consultar(
  alvo: AlvoFoto,
  buscar: Buscar,
  signal?: AbortSignal,
): Promise<Foto | null> {
  const termo = `${alvo.marca} ${alvo.modelo}`.trim();
  const busca = await json(
    buscar,
    url(WD_API, {
      action: "wbsearchentities",
      search: termo,
      language: "en",
      uselang: "pt",
      type: "item",
      limit: String(LIMITE_BUSCA),
    }),
    signal,
  );
  const ordem = ((busca.search ?? []) as { id?: string }[])
    .map((s) => s.id)
    .filter((s): s is string => typeof s === "string");
  if (!ordem.length) return null;

  const ents = await entidades(buscar, ordem, "claims|labels|aliases", signal);
  const fab = new Set<string>();
  for (const q of ordem) {
    const e = ents[q];
    if (e) for (const f of [...ids(e, "P176"), ...ids(e, "P1716")]) fab.add(f);
  }
  const rotulos: Record<string, string[]> = {};
  if (fab.size) {
    const fe = await entidades(buscar, [...fab], "labels|aliases", signal);
    for (const [q, e] of Object.entries(fe)) rotulos[q] = textos(e);
  }
  const candidatos = escolherCandidatos(ordem, ents, rotulos, alvo);
  if (!candidatos.length) return null;

  const arquivos = candidatos.flatMap((c) =>
    c.arquivos.slice(0, 2).map((a) => a.replace(/_/g, " ")),
  );
  const d = await json(
    buscar,
    url(COMMONS_API, {
      action: "query",
      titles: [...new Set(arquivos)].map((a) => "File:" + a).join("|"),
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata",
      iiurlwidth: String(LARGURA),
      iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl",
      formatversion: "2",
    }),
    signal,
  );
  const paginas = ((d.query as { pages?: unknown[] } | undefined)?.pages ??
    []) as { title?: string; imageinfo?: InfoImagem[] }[];
  const infos = new Map<string, InfoImagem>();
  for (const p of paginas) {
    if (p.title && p.imageinfo?.[0])
      infos.set(
        p.title.replace(/^File:/, "").replace(/_/g, " "),
        p.imageinfo[0],
      );
  }
  for (const c of candidatos) {
    for (const a of c.arquivos.slice(0, 2)) {
      const nome = a.replace(/_/g, " ");
      const foto = fotoDoCommons(nome, infos.get(nome), c.qid);
      if (foto) return foto;
    }
  }
  return null;
}

export interface OpcoesRuntime {
  fetch?: Buscar;
  signal?: AbortSignal;
  agora?: () => number;
}

const buscarPadrao: Buscar = async (u, signal) => {
  const r = await fetch(u, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

export type ResultadoRuntime =
  | { tipo: "foto"; foto: Foto }
  | { tipo: "nada" }
  | { tipo: "falha" }
  | { tipo: "cancelado" };

/**
 * Foto do modelo: cache primeiro, depois Wikidata + Commons.
 * "nada" = buscou e não há foto válida (fica no cache negativo);
 * "falha" = rede/API falhou (não vai para o cache); "cancelado" = abortado.
 */
export async function fotoRuntime(
  chave: string,
  alvo: AlvoFoto,
  opcoes: OpcoesRuntime = {},
): Promise<ResultadoRuntime> {
  const agora = opcoes.agora ?? Date.now;
  const emCache = lerCache(chave, agora());
  if (emCache !== undefined)
    return emCache ? { tipo: "foto", foto: emCache } : { tipo: "nada" };
  if (!valeBuscar(alvo)) {
    gravarCache(chave, null, agora());
    return { tipo: "nada" };
  }
  if (opcoes.signal?.aborted) return { tipo: "cancelado" };

  let p = emAndamento.get(chave);
  if (!p) {
    // A consulta compartilhada não usa o signal de quem chamou, para que a saída
    // de uma página não cancele outra; cada chamador confere o próprio signal.
    p = consultar(alvo, opcoes.fetch ?? buscarPadrao).finally(() =>
      emAndamento.delete(chave),
    );
    emAndamento.set(chave, p);
  }
  try {
    const foto = await comAborto(p, opcoes.signal);
    if (opcoes.signal?.aborted) return { tipo: "cancelado" };
    gravarCache(chave, foto, agora());
    return foto ? { tipo: "foto", foto } : { tipo: "nada" };
  } catch (e) {
    if (
      opcoes.signal?.aborted ||
      (e instanceof Error && e.name === "AbortError")
    )
      return { tipo: "cancelado" };
    return { tipo: "falha" };
  }
}

function comAborto<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return p;
  return new Promise<T>((resolve, reject) => {
    const abortar = () =>
      reject(Object.assign(new Error("abortado"), { name: "AbortError" }));
    signal.addEventListener("abort", abortar, { once: true });
    p.then(resolve, reject).finally(() =>
      signal.removeEventListener("abort", abortar),
    );
  });
}
