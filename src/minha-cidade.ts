/**
 * "Minha cidade": município brasileiro mais próximo via Haversine + centróides
 * da malha local. 100% no cliente, só sob clique do usuário — nunca pede
 * permissão automaticamente. Carregue com `import("./minha-cidade")`.
 *
 * Também oferece escolha manual (busca com autocomplete), badge compacto e
 * limpar/trocar — estilos em `minha-cidade-moderno.css` + polimento UX/a11y
 * em `minha-cidade-ux-moderno.css`.
 */

import type { Position } from "geojson";
import type { MunicipioFeature, Municipios } from "./dados";
import { escreverFoco } from "./foco-mapa";
import { hashMunicipio } from "./rotas";
import { mostrarToast } from "./toast";

import "./minha-cidade-moderno.css";
import "./minha-cidade-ux-moderno.css";
import "./mapa-mobile-ux-moderno.css";

/** Distância máxima (km) até o centróide mais próximo para aceitar o resultado. */
export const DISTANCIA_MAX_KM = 250;

/** Raio médio da Terra em km (esfera WGS84 aproximada). */
export const RAIO_TERRA_KM = 6371;

/** Opções padrão do `getCurrentPosition` (baixa precisão, timeout generoso). */
export const OPCOES_GEO: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 10_000,
  maximumAge: 60_000,
};

export const ROTULO_MINHA_CIDADE = "Minha cidade";
export const ROTULO_USAR_LOCALIZACAO = "Usar minha localização";
export const ROTULO_LOCALIZANDO = "Localizando…";
export const ROTULO_TROCAR_CIDADE = "Trocar cidade";
export const ROTULO_LIMPAR_CIDADE = "Limpar";
export const ROTULO_BUSCAR_CIDADE = "Buscar município";
export const ROTULO_SUA_CIDADE = "Sua cidade";
export const PLACEHOLDER_BUSCA_CIDADE = "Digite o nome da cidade…";

export const MSG_SEM_SUPORTE = "Seu navegador não oferece geolocalização.";
export const MSG_FALHA_LOCALIZACAO = "Não foi possível obter sua localização.";
export const MSG_PERMISSAO_NEGADA =
  "Permissão de localização negada. Libere o acesso no navegador ou busque a cidade pelo nome.";
export const MSG_INDISPONIVEL =
  "Localização indisponível no momento. Confira se o GPS está ativo e tente de novo.";
export const MSG_TIMEOUT =
  "A localização demorou demais. Tente de novo com melhor sinal.";
export const MSG_FORA_BRASIL = "Sua localização parece estar fora do Brasil.";
export const MSG_FALHA_MALHA = "Não foi possível localizar o município.";

/** Tempo para limpar o status aria-live após uma falha (ms). */
export const TEMPO_STATUS_ERRO_MS = 4200;

/**
 * Código IBGE do município localizado com sucesso (privacy-first).
 * Gravado só no cliente após um clique em Minha cidade.
 */
export const CHAVE_MINHA_CIDADE = "qc-minha-cidade";

/**
 * Meta leve `{nome, uf}` para badge sem carregar `municipios.json`.
 * Removida junto com {@link CHAVE_MINHA_CIDADE}.
 */
export const CHAVE_MINHA_CIDADE_META = "qc-minha-cidade-meta";

/** Evento em `document` quando {@link CHAVE_MINHA_CIDADE} muda nesta aba. */
export const EVENTO_MINHA_CIDADE = "qc-minha-cidade-mudou";

/** Detalhe de {@link EVENTO_MINHA_CIDADE}. */
export type DetalheMinhaCidadeMudou = { codigo: string | null };

/** Município formatado para badge / toasts / atalhos. */
export type MinhaCidadeFormatada = {
  codigo: string;
  nome: string;
  uf: string;
  /** Ex.: `Campinas (SP)`. */
  rotulo: string;
};

/** Sugestão do autocomplete de escolha manual. */
export type SugestaoMinhaCidade = MinhaCidadeFormatada;

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type MetaMinhaCidade = { nome: string; uf: string };

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Aceita só códigos IBGE municipais de 7 dígitos. */
function codigoIbgeValido(v: unknown): v is string {
  return typeof v === "string" && /^\d{7}$/.test(v);
}

/** Emite {@link EVENTO_MINHA_CIDADE} (mesma aba; outras abas usam `storage`). */
export function emitirMinhaCidadeMudou(codigo: string | null): void {
  const valor = codigoIbgeValido(codigo) ? codigo : null;
  try {
    document.dispatchEvent(
      new CustomEvent<DetalheMinhaCidadeMudou>(EVENTO_MINHA_CIDADE, {
        detail: { codigo: valor },
      }),
    );
  } catch {
    // sem document (SSR / testes sem DOM)
  }
}

/** Minúsculas sem acento — busca local (não puxa `busca.ts`). */
export function normalizarBuscaMinhaCidade(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** `Campinas` + `SP` → `Campinas (SP)`. */
export function formatarRotuloMinhaCidade(nome: string, uf: string): string {
  const n = nome.trim();
  const u = uf.trim().toUpperCase();
  if (!n) return u || "";
  if (!u) return n;
  return `${n} (${u})`;
}

function lerMetaMinhaCidade(armazem: Armazem | null): MetaMinhaCidade | null {
  try {
    const raw = armazem?.getItem(CHAVE_MINHA_CIDADE_META);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof (parsed as MetaMinhaCidade).nome !== "string" ||
      typeof (parsed as MetaMinhaCidade).uf !== "string"
    ) {
      return null;
    }
    const nome = (parsed as MetaMinhaCidade).nome.trim();
    const uf = (parsed as MetaMinhaCidade).uf.trim().toUpperCase();
    if (!nome || !/^[A-Z]{2}$/.test(uf)) return null;
    return { nome, uf };
  } catch {
    return null;
  }
}

function gravarMetaMinhaCidade(
  meta: MetaMinhaCidade | null,
  armazem: Armazem | null,
): void {
  if (!armazem) return;
  try {
    if (!meta) {
      armazem.removeItem(CHAVE_MINHA_CIDADE_META);
      return;
    }
    armazem.setItem(
      CHAVE_MINHA_CIDADE_META,
      JSON.stringify({ nome: meta.nome, uf: meta.uf }),
    );
  } catch {
    // ignore
  }
}

/** Código IBGE salvo de Minha cidade, ou `null`. */
export function lerMinhaCidade(
  armazem: Armazem | null = armazemPadrao(),
): string | null {
  try {
    const raw = armazem?.getItem(CHAVE_MINHA_CIDADE);
    if (!codigoIbgeValido(raw)) return null;
    return raw;
  } catch {
    return null;
  }
}

/**
 * Resolve nome/UF a partir de `municipios` ou da meta local.
 * Sem código salvo → `null`.
 */
export function formatarMinhaCidade(
  codigo: string | null | undefined,
  municipios?: Municipios | null,
  armazem: Armazem | null = armazemPadrao(),
): MinhaCidadeFormatada | null {
  if (!codigoIbgeValido(codigo)) return null;
  const m = municipios?.[codigo];
  if (m?.nome && m?.uf) {
    return {
      codigo,
      nome: m.nome,
      uf: m.uf,
      rotulo: formatarRotuloMinhaCidade(m.nome, m.uf),
    };
  }
  const meta = lerMetaMinhaCidade(armazem);
  if (meta) {
    return {
      codigo,
      nome: meta.nome,
      uf: meta.uf,
      rotulo: formatarRotuloMinhaCidade(meta.nome, meta.uf),
    };
  }
  return {
    codigo,
    nome: codigo,
    uf: "",
    rotulo: codigo,
  };
}

/** Lê e formata Minha cidade salva (meta ou `municipios`). */
export function lerMinhaCidadeFormatada(
  municipios?: Municipios | null,
  armazem: Armazem | null = armazemPadrao(),
): MinhaCidadeFormatada | null {
  return formatarMinhaCidade(lerMinhaCidade(armazem), municipios, armazem);
}

/**
 * Persiste o município de Minha cidade. No-op se o código for inválido.
 * Com `municipios`, grava também {@link CHAVE_MINHA_CIDADE_META}.
 * Emite {@link EVENTO_MINHA_CIDADE}.
 */
export function salvarMinhaCidade(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
  municipios?: Municipios | null,
): string | null {
  if (!codigoIbgeValido(codigo) || !armazem) return lerMinhaCidade(armazem);
  try {
    armazem.setItem(CHAVE_MINHA_CIDADE, codigo);
    const m = municipios?.[codigo];
    if (m?.nome && m?.uf) {
      gravarMetaMinhaCidade({ nome: m.nome, uf: m.uf }, armazem);
    }
    emitirMinhaCidadeMudou(codigo);
    return codigo;
  } catch {
    return lerMinhaCidade(armazem);
  }
}

/** Remove Minha cidade salva e emite {@link EVENTO_MINHA_CIDADE}. */
export function limparMinhaCidade(
  armazem: Armazem | null = armazemPadrao(),
): void {
  if (!armazem) return;
  try {
    armazem.removeItem(CHAVE_MINHA_CIDADE);
    gravarMetaMinhaCidade(null, armazem);
    emitirMinhaCidadeMudou(null);
  } catch {
    // ignore
  }
}

/**
 * Autocomplete instantâneo de municípios (sem lista poluída a termo vazio).
 * Prioriza nome exato → prefixo → palavra → contém; UF exata sobe no ranking.
 */
export function sugerirMinhaCidade(
  termo: string,
  municipios: Municipios,
  limite = 8,
): SugestaoMinhaCidade[] {
  const q = normalizarBuscaMinhaCidade(termo);
  if (!q || limite < 1) return [];
  const achados: { item: SugestaoMinhaCidade; nota: number }[] = [];
  for (const [codigo, m] of Object.entries(municipios)) {
    if (!codigoIbgeValido(codigo) || !m?.nome || !m?.uf) continue;
    const chave = normalizarBuscaMinhaCidade(m.nome);
    const uf = m.uf.toLowerCase();
    let nota = 9;
    if (chave === q) nota = 0;
    else if (chave.startsWith(q)) nota = 1;
    else if (chave.split(" ").some((p) => p.startsWith(q))) nota = 2;
    else if (chave.includes(q)) nota = 3;
    if (uf === q) nota = Math.min(nota, 1.5);
    if (nota === 9) continue;
    achados.push({
      item: {
        codigo,
        nome: m.nome,
        uf: m.uf,
        rotulo: formatarRotuloMinhaCidade(m.nome, m.uf),
      },
      nota,
    });
  }
  achados.sort(
    (a, b) =>
      a.nota - b.nota ||
      a.item.nome.localeCompare(b.item.nome, "pt-BR") ||
      a.item.uf.localeCompare(b.item.uf, "pt-BR"),
  );
  return achados.slice(0, limite).map((a) => a.item);
}

export type CentroideMunicipio = {
  codigo: string;
  lat: number;
  lon: number;
};

export type MunicipioProximo = {
  codigo: string;
  distanciaKm: number;
};

export type MotivoFalhaGeo =
  "sem-suporte" | "negada" | "indisponivel" | "timeout" | "desconhecido";

export type ResultadoMinhaCidade =
  | { ok: true; codigo: string; distanciaKm: number }
  | { ok: false; motivo: MotivoFalhaGeo | "fora-brasil" | "malha" };

export type GeoNav = {
  geolocation?: {
    getCurrentPosition(
      success: (pos: GeolocationPosition) => void,
      error?: (err: GeolocationPositionError) => void,
      options?: PositionOptions,
    ): void;
  };
};

type DocToast = Parameters<typeof mostrarToast>[1];

/** Cache em memória dos centróides (preenchido sob demanda). */
let cacheCentroides: CentroideMunicipio[] | null = null;
/** Identidade fraca da malha usada no cache (evita recomputar na mesma sessão). */
let cacheMalhaRef: MunicipioFeature | null = null;

/** Limpa o cache (só para testes). */
export function limparCacheCentroides(): void {
  cacheCentroides = null;
  cacheMalhaRef = null;
}

/** True quando `navigator.geolocation` está disponível. */
export function geolocalizacaoDisponivel(
  nav: GeoNav | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
): boolean {
  return typeof nav?.geolocation?.getCurrentPosition === "function";
}

/** Distância Haversine em km entre dois pontos (lat/lon em graus). */
export function distanciaHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return Number.POSITIVE_INFINITY;
  }
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAIO_TERRA_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Centróide aproximado de um anel: média dos vértices (ignora o ponto de
 * fechamento duplicado do GeoJSON).
 */
export function centroideDoAnel(
  anel: Position[],
): { lat: number; lon: number } | null {
  if (!anel.length) return null;
  let n = anel.length;
  const a0 = anel[0]!;
  const aN = anel[n - 1]!;
  if (n > 1 && a0[0] === aN[0] && a0[1] === aN[1]) n -= 1;
  if (n < 1) return null;
  let sumLon = 0;
  let sumLat = 0;
  let usados = 0;
  for (let i = 0; i < n; i++) {
    const p = anel[i]!;
    const lon = p[0];
    const lat = p[1];
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    sumLon += lon!;
    sumLat += lat!;
    usados++;
  }
  if (!usados) return null;
  return { lon: sumLon / usados, lat: sumLat / usados };
}

/**
 * Centróide aproximado de uma geometria Polygon/MultiPolygon: média dos
 * centróides dos anéis exteriores.
 */
export function centroideDeGeometria(
  tipo: "Polygon" | "MultiPolygon",
  coordenadas: Position[][] | Position[][][],
): { lat: number; lon: number } | null {
  if (tipo === "Polygon") {
    const exterior = (coordenadas as Position[][])[0];
    return exterior ? centroideDoAnel(exterior) : null;
  }
  const polys = coordenadas as Position[][][];
  let sumLon = 0;
  let sumLat = 0;
  let n = 0;
  for (const aneis of polys) {
    const exterior = aneis[0];
    if (!exterior) continue;
    const c = centroideDoAnel(exterior);
    if (!c) continue;
    sumLon += c.lon;
    sumLat += c.lat;
    n++;
  }
  if (!n) return null;
  return { lon: sumLon / n, lat: sumLat / n };
}

/** Garante a lista de centróides (computa uma vez por malha e cacheia). */
export function garantirCentroides(
  malha: MunicipioFeature,
): CentroideMunicipio[] {
  if (cacheCentroides && cacheMalhaRef === malha) return cacheCentroides;
  const lista: CentroideMunicipio[] = [];
  for (const f of malha.features) {
    const g = f.geometry;
    if (!g || (g.type !== "Polygon" && g.type !== "MultiPolygon")) continue;
    const codigo =
      f.id !== undefined && f.id !== null
        ? String(f.id)
        : String(f.properties?.id ?? "");
    if (!codigo) continue;
    const c = centroideDeGeometria(g.type, g.coordinates);
    if (!c) continue;
    lista.push({ codigo, lat: c.lat, lon: c.lon });
  }
  cacheCentroides = lista;
  cacheMalhaRef = malha;
  return lista;
}

/**
 * Município cujo centróide está mais perto de `(lat, lon)`.
 * Devolve `null` se a distância mínima for &gt; `maxKm` (fora do Brasil).
 */
export function municipioMaisProximo(
  lat: number,
  lon: number,
  malha: MunicipioFeature,
  maxKm: number = DISTANCIA_MAX_KM,
): MunicipioProximo | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const centroides = garantirCentroides(malha);
  let melhor: MunicipioProximo | null = null;
  for (const c of centroides) {
    const d = distanciaHaversineKm(lat, lon, c.lat, c.lon);
    if (!melhor || d < melhor.distanciaKm) {
      melhor = { codigo: c.codigo, distanciaKm: d };
    }
  }
  if (!melhor || melhor.distanciaKm > maxKm) return null;
  return melhor;
}

function motivoDoErroGeo(err: GeolocationPositionError): MotivoFalhaGeo {
  // Códigos: 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT
  if (err.code === 1) return "negada";
  if (err.code === 2) return "indisponivel";
  if (err.code === 3) return "timeout";
  return "desconhecido";
}

/** Mensagem amigável (pt-BR) para falhas de geolocalização / fora do Brasil. */
export function mensagemFalha(
  motivo: MotivoFalhaGeo | "fora-brasil" | "malha",
): string {
  switch (motivo) {
    case "sem-suporte":
      return MSG_SEM_SUPORTE;
    case "fora-brasil":
      return MSG_FORA_BRASIL;
    case "malha":
      return MSG_FALHA_MALHA;
    case "negada":
      return MSG_PERMISSAO_NEGADA;
    case "indisponivel":
      return MSG_INDISPONIVEL;
    case "timeout":
      return MSG_TIMEOUT;
    case "desconhecido":
      return MSG_FALHA_LOCALIZACAO;
  }
}

/** Toast `"Localizado: <Cidade> (<UF>)"`. */
export function mensagemLocalizado(
  codigo: string,
  municipios: Municipios,
): string {
  const m = municipios[codigo];
  if (!m) return `Localizado: ${codigo}`;
  return `Localizado: ${m.nome} (${m.uf})`;
}

/**
 * Lê a posição atual do aparelho. Rejeita com `MotivoFalhaGeo`.
 * Só chamar sob gesto do usuário.
 */
export function obterPosicaoAtual(
  nav: GeoNav | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
  opcoes: PositionOptions = OPCOES_GEO,
): Promise<{ lat: number; lon: number }> {
  if (!geolocalizacaoDisponivel(nav)) {
    return Promise.reject("sem-suporte" satisfies MotivoFalhaGeo);
  }
  return new Promise((resolve, reject) => {
    nav!.geolocation!.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
          reject("desconhecido" satisfies MotivoFalhaGeo);
          return;
        }
        resolve({ lat, lon });
      },
      (err) => {
        reject(motivoDoErroGeo(err));
      },
      opcoes,
    );
  });
}

/**
 * Fluxo completo: geolocalização → município mais próximo (≤ 250 km).
 * Não navega nem mostra toast — só devolve o resultado.
 * Em sucesso, persiste o código em {@link CHAVE_MINHA_CIDADE} (quando válido).
 * Com `municipios`, grava também a meta nome/UF para o badge.
 */
export async function localizarMinhaCidade(
  malha: MunicipioFeature,
  nav: GeoNav | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
  armazem: Armazem | null = armazemPadrao(),
  municipios?: Municipios | null,
): Promise<ResultadoMinhaCidade> {
  let pos: { lat: number; lon: number };
  try {
    pos = await obterPosicaoAtual(nav);
  } catch (motivo) {
    const m = motivo as MotivoFalhaGeo;
    return { ok: false, motivo: m };
  }
  try {
    const achado = municipioMaisProximo(pos.lat, pos.lon, malha);
    if (!achado) return { ok: false, motivo: "fora-brasil" };
    if (codigoIbgeValido(achado.codigo)) {
      salvarMinhaCidade(achado.codigo, armazem, municipios);
    }
    return {
      ok: true,
      codigo: achado.codigo,
      distanciaKm: achado.distanciaKm,
    };
  } catch {
    return { ok: false, motivo: "malha" };
  }
}

/**
 * Estado visual/ARIA do botão durante a consulta (evita cliques duplos).
 * `aria-busy="true"` + `disabled` enquanto carrega.
 */
export function definirEstadoBotaoLocalizando(
  botao: HTMLButtonElement,
  carregando: boolean,
  rotuloIdle: string = ROTULO_MINHA_CIDADE,
): void {
  if (carregando) {
    botao.disabled = true;
    botao.setAttribute("aria-busy", "true");
    botao.textContent = ROTULO_LOCALIZANDO;
  } else {
    botao.disabled = false;
    botao.removeAttribute("aria-busy");
    botao.textContent = rotuloIdle;
  }
}

export type EstadoStatusMinhaCidade = "idle" | "localizando" | "erro" | "ok";

/**
 * Atualiza a região `aria-live="polite"` com feedback humano durante a busca.
 * `mensagem` vazia limpa o status (estado idle).
 */
export function atualizarStatusMinhaCidade(
  status: HTMLElement | null | undefined,
  mensagem: string,
  estado: EstadoStatusMinhaCidade = mensagem ? "ok" : "idle",
): void {
  if (!status) return;
  const texto = mensagem.trim();
  status.textContent = texto;
  if (!texto || estado === "idle") {
    status.removeAttribute("data-mc-estado");
    return;
  }
  status.setAttribute("data-mc-estado", estado);
}

/**
 * Exibe toast de falha (ou de sucesso com `mensagemLocalizado`).
 * No-op sem `document`.
 */
export function avisarMinhaCidade(
  mensagem: string,
  doc: DocToast | undefined = typeof document !== "undefined"
    ? document
    : undefined,
): void {
  mostrarToast(mensagem, doc);
}

/**
 * Markup do botão discreto "Minha cidade" (mapa / pesquisa).
 * O chamador esconde o botão se não houver geolocalização.
 */
export function markupBotaoMinhaCidade(opcoes: {
  id?: string;
  classe?: string;
  dataAttr?: string;
  titulo?: string;
  rotulo?: string;
}): string {
  const id = opcoes.id ? ` id="${opcoes.id}"` : "";
  const classe = opcoes.classe?.trim() || "minha-cidade";
  const data = opcoes.dataAttr?.trim() ? ` ${opcoes.dataAttr.trim()}` : "";
  const titulo =
    opcoes.titulo ??
    "Centralizar no município da sua localização (só no navegador, sem enviar coordenadas)";
  const rotulo = opcoes.rotulo ?? ROTULO_MINHA_CIDADE;
  return (
    `<button type="button" class="${classe}"${id}${data} ` +
    `title="${escAttr(titulo)}" aria-label="${escAttr(rotulo)}">` +
    `${escAttr(rotulo)}</button>`
  );
}

/** Chip compacto "Sua cidade" (ficha / resumo) quando o município é o salvo. */
export function htmlChipSuaCidade(opcoes?: { classe?: string }): string {
  const classe = ["mc-ref-chip", opcoes?.classe?.trim()]
    .filter(Boolean)
    .join(" ");
  return `<span class="${classe}" data-mc-ref-chip>${escAttr(ROTULO_SUA_CIDADE)}</span>`;
}

/**
 * Badge compacto da Minha cidade salva (Home / fichas).
 * Sem cidade → string vazia (zero ruído).
 */
export function htmlBadgeMinhaCidade(
  info: MinhaCidadeFormatada | null,
  opcoes?: { href?: string; classe?: string },
): string {
  if (!info) return "";
  const classe = ["mc-badge", opcoes?.classe?.trim()].filter(Boolean).join(" ");
  const rotuloCurto = info.uf
    ? `${info.nome} · ${info.uf}`
    : info.nome || info.rotulo;
  const titulo = `${ROTULO_MINHA_CIDADE}: ${info.rotulo}`;
  const href =
    opcoes?.href ??
    hashMunicipio(
      info.codigo,
      info.nome !== info.codigo ? info.nome : undefined,
    );
  return (
    `<a class="${classe}" href="${escAttr(href)}" data-mc-badge ` +
    `title="${escAttr(titulo)}" aria-label="${escAttr(titulo)}">` +
    `<span class="mc-badge-rotulo">${escAttr(ROTULO_MINHA_CIDADE)}</span>` +
    `<span class="mc-badge-nome">${escAttr(rotuloCurto)}</span>` +
    `</a>`
  );
}

/** Lista de sugestões do painel (sem wrapper). */
export function htmlSugestoesMinhaCidade(
  sugestoes: readonly SugestaoMinhaCidade[],
): string {
  if (!sugestoes.length) return "";
  return sugestoes
    .map(
      (s, i) =>
        `<button type="button" class="mc-sugestao" role="option" ` +
        `data-mc-sugestao="${escAttr(s.codigo)}" data-mc-idx="${i}" ` +
        `id="mc-opt-${escAttr(s.codigo)}">` +
        `<span class="mc-sugestao-nome">${escAttr(s.nome)}</span>` +
        `<span class="mc-sugestao-uf">${escAttr(s.uf)}</span>` +
        `</button>`,
    )
    .join("");
}

/**
 * Painel de escolha/troca: busca + sugestões + geo + limpar.
 * Usar dentro de `popover` / dialog controlado por {@link montarControleMinhaCidade}.
 */
export function htmlPainelMinhaCidade(opcoes: {
  idPainel: string;
  idBusca: string;
  idLista: string;
  geoDisponivel?: boolean;
  temCidade?: boolean;
}): string {
  const geo = opcoes.geoDisponivel !== false;
  return (
    `<div class="mc-painel" id="${escAttr(opcoes.idPainel)}" popover="auto" ` +
    `role="dialog" aria-label="${escAttr(ROTULO_TROCAR_CIDADE)}">` +
    `<div class="mc-painel-cabecalho">` +
    `<span class="mc-painel-titulo">${escAttr(ROTULO_MINHA_CIDADE)}</span>` +
    `<button type="button" class="mc-painel-fechar" data-mc-fechar ` +
    `aria-label="Fechar">×</button>` +
    `</div>` +
    `<label class="mc-busca-label" for="${escAttr(opcoes.idBusca)}">` +
    `<span class="sr-only">${escAttr(ROTULO_BUSCAR_CIDADE)}</span>` +
    `<input type="search" class="mc-busca" id="${escAttr(opcoes.idBusca)}" ` +
    `placeholder="${escAttr(PLACEHOLDER_BUSCA_CIDADE)}" autocomplete="off" ` +
    `spellcheck="false" role="combobox" aria-autocomplete="list" ` +
    `aria-expanded="false" aria-controls="${escAttr(opcoes.idLista)}" ` +
    `data-mc-busca>` +
    `</label>` +
    `<div class="mc-sugestoes" id="${escAttr(opcoes.idLista)}" role="listbox" ` +
    `data-mc-lista hidden></div>` +
    `<div class="mc-painel-acoes">` +
    (geo
      ? `<button type="button" class="mc-geo" data-mc-geo>` +
        `${escAttr(ROTULO_USAR_LOCALIZACAO)}</button>`
      : "") +
    (opcoes.temCidade
      ? `<button type="button" class="mc-limpar" data-mc-limpar>` +
        `${escAttr(ROTULO_LIMPAR_CIDADE)}</button>`
      : "") +
    `</div>` +
    `</div>`
  );
}

/**
 * Gatilho do controle moderno (o painel fica em `document.body` —
 * {@link montarControleMinhaCidade} — para escapar do dialog de filtros).
 */
export function htmlControleMinhaCidade(opcoes: {
  idGatilho?: string;
  idPainel: string;
  idBusca: string;
  idLista: string;
  cidade?: MinhaCidadeFormatada | null;
  geoDisponivel?: boolean;
  /** Quando false, só o gatilho (painel montado à parte). Default true. */
  incluirPainel?: boolean;
}): string {
  const cidade = opcoes.cidade ?? null;
  const idGatilho = opcoes.idGatilho || "minha-cidade";
  const rotulo = cidade
    ? cidade.uf
      ? `${cidade.nome} (${cidade.uf})`
      : cidade.nome
    : ROTULO_MINHA_CIDADE;
  const titulo = cidade
    ? `${ROTULO_MINHA_CIDADE}: ${cidade.rotulo}. Clique para trocar ou limpar.`
    : "Escolher ou localizar sua cidade (só no navegador)";
  const painel =
    opcoes.incluirPainel === false
      ? ""
      : htmlPainelMinhaCidade({
          idPainel: opcoes.idPainel,
          idBusca: opcoes.idBusca,
          idLista: opcoes.idLista,
          geoDisponivel: opcoes.geoDisponivel,
          temCidade: !!cidade,
        });
  return (
    `<div class="mc-moderno" data-mc-controle>` +
    `<button type="button" class="minha-cidade mc-gatilho" id="${escAttr(idGatilho)}" ` +
    `aria-haspopup="dialog" aria-expanded="false" aria-controls="${escAttr(opcoes.idPainel)}" ` +
    `data-mc-painel="${escAttr(opcoes.idPainel)}" ` +
    `title="${escAttr(titulo)}" aria-label="${escAttr(ROTULO_MINHA_CIDADE)}">` +
    (cidade
      ? `<span class="mc-gatilho-rotulo">${escAttr(ROTULO_MINHA_CIDADE)}</span>` +
        `<span class="mc-gatilho-nome">${escAttr(rotulo)}</span>`
      : `<span class="mc-gatilho-nome">${escAttr(ROTULO_MINHA_CIDADE)}</span>`) +
    `</button>` +
    `<span class="minha-cidade-status mc-status" id="minha-cidade-status" ` +
    `role="status" aria-live="polite" aria-atomic="true"></span>` +
    painel +
    `</div>`
  );
}

export type OpcoesMontarControleMinhaCidade = {
  area: HTMLElement;
  municipios: Municipios;
  /** Carrega a malha sob demanda (geo). */
  obterMalha?: () => Promise<MunicipioFeature>;
  geoDisponivel?: boolean;
  armazem?: Armazem | null;
  /** Após escolher (geo ou busca). Default: foca no mapa via URL. */
  aoEscolher?: (codigo: string) => void;
  /** Após limpar. */
  aoLimpar?: () => void;
  idGatilho?: string;
  idPainel?: string;
  idBusca?: string;
  idLista?: string;
};

/** Foca o mapa no município (query `?municipio=` + `#/`) e dispara `popstate`. */
export function focarMinhaCidadeNoMapa(codigo: string): void {
  if (!codigoIbgeValido(codigo) || typeof window === "undefined") return;
  try {
    const busca = escreverFoco(
      { tipo: "municipio", codigo },
      window.location.search,
    );
    const hash = window.location.hash.startsWith("#/")
      ? "#/"
      : window.location.hash || "#/";
    const url = window.location.pathname + busca + hash;
    window.history.pushState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  } catch {
    // ignore
  }
}

/**
 * Substitui o conteúdo de `#minha-cidade-area` pelo controle moderno
 * (badge + busca autocomplete + geo + limpar). O painel vai para
 * `document.body` (top layer do popover), fora do dialog de filtros.
 */
export function montarControleMinhaCidade(
  opcoes: OpcoesMontarControleMinhaCidade,
): () => void {
  const armazem =
    opcoes.armazem === undefined ? armazemPadrao() : opcoes.armazem;
  const geoDisponivel = opcoes.geoDisponivel ?? geolocalizacaoDisponivel();
  const idPainel = opcoes.idPainel || "mc-painel";
  const idBusca = opcoes.idBusca || "mc-busca";
  const idLista = opcoes.idLista || "mc-lista";
  const idGatilho = opcoes.idGatilho || "minha-cidade";
  const aoEscolher = opcoes.aoEscolher ?? focarMinhaCidadeNoMapa;
  let limparListeners: (() => void) | null = null;
  let hostPainel: HTMLElement | null = null;

  const garantirHostPainel = (): HTMLElement | null => {
    if (typeof document === "undefined") return null;
    let host = document.getElementById("mc-painel-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "mc-painel-host";
      document.body.appendChild(host);
    }
    hostPainel = host;
    return host;
  };

  const pintarPainel = (cidade: MinhaCidadeFormatada | null) => {
    const host = garantirHostPainel();
    if (!host) return;
    host.innerHTML = htmlPainelMinhaCidade({
      idPainel,
      idBusca,
      idLista,
      geoDisponivel,
      temCidade: !!cidade,
    });
  };

  const pintar = () => {
    const cidade = lerMinhaCidadeFormatada(opcoes.municipios, armazem);
    opcoes.area.hidden = false;
    opcoes.area.classList.add("minha-cidade-area", "mc-area");
    opcoes.area.innerHTML = htmlControleMinhaCidade({
      idGatilho,
      idPainel,
      idBusca,
      idLista,
      cidade,
      geoDisponivel,
      incluirPainel: false,
    });
    pintarPainel(cidade);
    ligarPainel();
  };

  const ligarPainel = () => {
    limparListeners?.();
    const painel = document.getElementById(idPainel);
    const busca = document.getElementById(idBusca) as HTMLInputElement | null;
    const lista = document.getElementById(idLista);
    const botaoGeo = painel?.querySelector<HTMLButtonElement>("[data-mc-geo]");
    const botaoLimpar =
      painel?.querySelector<HTMLButtonElement>("[data-mc-limpar]");
    const botaoFechar =
      painel?.querySelector<HTMLButtonElement>("[data-mc-fechar]");
    const gatilho = document.getElementById(idGatilho);
    if (!painel || !busca || !lista) return;

    const sincronizarAriaGatilho = (aberto: boolean) => {
      gatilho?.setAttribute("aria-expanded", aberto ? "true" : "false");
      gatilho?.setAttribute("aria-controls", idPainel);
    };

    const fecharPainel = () => {
      try {
        (painel as HTMLElement & { hidePopover?: () => void }).hidePopover?.();
      } catch {
        /* ignore */
      }
      sincronizarAriaGatilho(false);
    };

    const abrirPainel = () => {
      try {
        (painel as HTMLElement & { showPopover?: () => void }).showPopover?.();
      } catch {
        /* ignore */
      }
      sincronizarAriaGatilho(true);
      queueMicrotask(() => {
        busca.focus();
        busca.select?.();
      });
    };

    const atualizarSugestoes = () => {
      const itens = sugerirMinhaCidade(busca.value, opcoes.municipios, 8);
      lista.innerHTML = htmlSugestoesMinhaCidade(itens);
      const aberto = itens.length > 0;
      lista.hidden = !aberto;
      busca.setAttribute("aria-expanded", aberto ? "true" : "false");
    };

    const escolherCodigo = (codigo: string) => {
      if (!codigoIbgeValido(codigo) || !opcoes.municipios[codigo]) return;
      salvarMinhaCidade(codigo, armazem, opcoes.municipios);
      avisarMinhaCidade(mensagemLocalizado(codigo, opcoes.municipios));
      fecharPainel();
      pintar();
      aoEscolher(codigo);
    };

    const onInput = () => atualizarSugestoes();
    const onKeydown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        fecharPainel();
        return;
      }
      if (ev.key === "ArrowDown" || ev.key === "Enter") {
        const primeira =
          lista.querySelector<HTMLButtonElement>("[data-mc-sugestao]");
        if (!primeira) return;
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          primeira.focus();
          return;
        }
        if (ev.key === "Enter" && busca.value.trim()) {
          ev.preventDefault();
          const codigo = primeira.dataset.mcSugestao;
          if (codigo) escolherCodigo(codigo);
        }
      }
    };
    const onListaClick = (ev: Event) => {
      const btn = (ev.target as Element | null)?.closest?.(
        "[data-mc-sugestao]",
      ) as HTMLElement | null;
      const codigo = btn?.dataset?.mcSugestao;
      if (codigo) escolherCodigo(codigo);
    };
    const onFechar = () => fecharPainel();
    const onLimpar = () => {
      limparMinhaCidade(armazem);
      fecharPainel();
      pintar();
      opcoes.aoLimpar?.();
    };
    let localizando = false;
    let limparStatusId: ReturnType<typeof setTimeout> | null = null;
    const statusEl =
      document.getElementById("minha-cidade-status") ??
      opcoes.area.querySelector<HTMLElement>(
        ".mc-status, .minha-cidade-status",
      );

    const agendarLimpezaStatus = () => {
      if (limparStatusId != null) clearTimeout(limparStatusId);
      limparStatusId = setTimeout(() => {
        limparStatusId = null;
        atualizarStatusMinhaCidade(statusEl, "", "idle");
      }, TEMPO_STATUS_ERRO_MS);
    };

    const onGeo = () => {
      if (localizando || !opcoes.obterMalha) return;
      localizando = true;
      if (limparStatusId != null) {
        clearTimeout(limparStatusId);
        limparStatusId = null;
      }
      if (botaoGeo)
        definirEstadoBotaoLocalizando(botaoGeo, true, ROTULO_USAR_LOCALIZACAO);
      atualizarStatusMinhaCidade(statusEl, ROTULO_LOCALIZANDO, "localizando");
      void opcoes
        .obterMalha()
        .then((malha) =>
          localizarMinhaCidade(malha, undefined, armazem, opcoes.municipios),
        )
        .then((r) => {
          if (!r.ok) {
            const msg = mensagemFalha(r.motivo);
            atualizarStatusMinhaCidade(statusEl, msg, "erro");
            avisarMinhaCidade(msg);
            agendarLimpezaStatus();
            return;
          }
          if (!opcoes.municipios[r.codigo]) {
            atualizarStatusMinhaCidade(statusEl, MSG_FALHA_MALHA, "erro");
            avisarMinhaCidade(MSG_FALHA_MALHA);
            agendarLimpezaStatus();
            return;
          }
          atualizarStatusMinhaCidade(statusEl, "", "idle");
          avisarMinhaCidade(mensagemLocalizado(r.codigo, opcoes.municipios));
          fecharPainel();
          pintar();
          aoEscolher(r.codigo);
        })
        .catch(() => {
          atualizarStatusMinhaCidade(statusEl, MSG_FALHA_MALHA, "erro");
          avisarMinhaCidade(MSG_FALHA_MALHA);
          agendarLimpezaStatus();
        })
        .finally(() => {
          localizando = false;
          if (botaoGeo?.isConnected) {
            definirEstadoBotaoLocalizando(
              botaoGeo,
              false,
              ROTULO_USAR_LOCALIZACAO,
            );
          }
        });
    };

    const onToggle = (ev: Event) => {
      const aberto =
        (ev as ToggleEvent).newState === "open" ||
        painel.matches?.(":popover-open");
      sincronizarAriaGatilho(aberto);
      if (aberto) {
        queueMicrotask(() => {
          busca.focus();
        });
      }
    };

    // Fecha o <dialog> modal de filtros antes de abrir o popover no body
    // (senão o painel fica inert e os cliques passam por baixo).
    const onGatilho = (ev: Event) => {
      ev.preventDefault();
      const dialog = gatilho?.closest("dialog");
      if (dialog && "open" in dialog && (dialog as HTMLDialogElement).open) {
        try {
          (dialog as HTMLDialogElement).close();
        } catch {
          /* ignore */
        }
      }
      queueMicrotask(() => {
        abrirPainel();
        sincronizarAriaGatilho(true);
        busca.focus();
      });
    };
    gatilho?.addEventListener("click", onGatilho);
    sincronizarAriaGatilho(!!painel.matches?.(":popover-open"));

    busca.addEventListener("input", onInput);
    busca.addEventListener("keydown", onKeydown);
    lista.addEventListener("click", onListaClick);
    botaoFechar?.addEventListener("click", onFechar);
    botaoLimpar?.addEventListener("click", onLimpar);
    botaoGeo?.addEventListener("click", onGeo);
    painel.addEventListener("toggle", onToggle);

    limparListeners = () => {
      if (limparStatusId != null) {
        clearTimeout(limparStatusId);
        limparStatusId = null;
      }
      busca.removeEventListener("input", onInput);
      busca.removeEventListener("keydown", onKeydown);
      lista.removeEventListener("click", onListaClick);
      botaoFechar?.removeEventListener("click", onFechar);
      botaoLimpar?.removeEventListener("click", onLimpar);
      botaoGeo?.removeEventListener("click", onGeo);
      painel.removeEventListener("toggle", onToggle);
      gatilho?.removeEventListener("click", onGatilho);
    };

    // Exposto para a pílula da Home abrir o painel sem o dialog de filtros.
    (painel as HTMLElement & { __mcAbrir?: () => void }).__mcAbrir =
      abrirPainel;
  };

  const aoMudou = () => pintar();
  document.addEventListener(EVENTO_MINHA_CIDADE, aoMudou);
  pintar();

  return () => {
    document.removeEventListener(EVENTO_MINHA_CIDADE, aoMudou);
    limparListeners?.();
    hostPainel?.remove();
    document.getElementById(idPainel)?.remove();
  };
}

/** Abre o painel de Minha cidade (se já montado no `document`). */
export function abrirPainelMinhaCidade(idPainel = "mc-painel"): boolean {
  if (typeof document === "undefined") return false;
  const painel = document.getElementById(idPainel) as
    (HTMLElement & { showPopover?: () => void; __mcAbrir?: () => void }) | null;
  if (!painel) return false;
  try {
    const dialog = document.querySelector<HTMLDialogElement>(
      "dialog.filtros-mapa-painel",
    );
    if (dialog?.open) {
      try {
        dialog.close();
      } catch {
        /* ignore */
      }
    }
    if (typeof painel.__mcAbrir === "function") {
      painel.__mcAbrir();
      return true;
    }
    painel.showPopover?.();
    const busca = document.getElementById("mc-busca");
    if (busca instanceof HTMLInputElement) {
      queueMicrotask(() => busca.focus());
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Enriquece a pílula de onboarding da Home: badge se houver cidade,
 * senão botão que abre o painel do controle (se já montado).
 */
export function enriquecerOnboardingMinhaCidade(
  raiz: HTMLElement,
  municipios: Municipios,
  armazem: Armazem | null = armazemPadrao(),
): void {
  const acao = raiz.querySelector<HTMLElement>(
    '[data-onboarding-acao="minha-cidade"]',
  );
  if (!acao) return;
  const info = lerMinhaCidadeFormatada(municipios, armazem);
  if (!info) {
    acao.classList.add("mc-onboarding-acao");
    return;
  }
  const rotulo = info.uf ? `${info.nome} · ${info.uf}` : info.nome;
  acao.classList.add("mc-onboarding-acao", "mc-onboarding-acao--salva");
  acao.setAttribute(
    "title",
    `${ROTULO_MINHA_CIDADE}: ${info.rotulo}. Clique para abrir no mapa ou trocar.`,
  );
  acao.setAttribute("aria-label", `${ROTULO_MINHA_CIDADE}: ${info.rotulo}`);
  acao.innerHTML =
    `<span class="mc-onboarding-rotulo">${escAttr(ROTULO_MINHA_CIDADE)}</span>` +
    `<span class="mc-onboarding-nome">${escAttr(rotulo)}</span>`;
  acao.dataset.mcCodigo = info.codigo;
}

function escAttr(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c]!,
  );
}
