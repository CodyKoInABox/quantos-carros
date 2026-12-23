/**
 * "Minha cidade": município brasileiro mais próximo via Haversine + centróides
 * da malha local. 100% no cliente, só sob clique do usuário — nunca pede
 * permissão automaticamente. Carregue com `import("./minha-cidade")`.
 */

import type { Position } from "geojson";
import type { MunicipioFeature, Municipios } from "./dados";
import { mostrarToast } from "./toast";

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

export const MSG_SEM_SUPORTE = "Seu navegador não oferece geolocalização.";
export const MSG_FALHA_LOCALIZACAO = "Não foi possível obter sua localização.";
export const MSG_FORA_BRASIL = "Sua localização parece estar fora do Brasil.";
export const MSG_FALHA_MALHA = "Não foi possível localizar o município.";

/**
 * Código IBGE do município localizado com sucesso (privacy-first).
 * Gravado só no cliente após um clique em Minha cidade.
 */
export const CHAVE_MINHA_CIDADE = "qc-minha-cidade";

/** Evento em `document` quando {@link CHAVE_MINHA_CIDADE} muda nesta aba. */
export const EVENTO_MINHA_CIDADE = "qc-minha-cidade-mudou";

/** Detalhe de {@link EVENTO_MINHA_CIDADE}. */
export type DetalheMinhaCidadeMudou = { codigo: string | null };

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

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
 * Persiste o município de Minha cidade. No-op se o código for inválido.
 * Emite {@link EVENTO_MINHA_CIDADE}.
 */
export function salvarMinhaCidade(
  codigo: string,
  armazem: Armazem | null = armazemPadrao(),
): string | null {
  if (!codigoIbgeValido(codigo) || !armazem) return lerMinhaCidade(armazem);
  try {
    armazem.setItem(CHAVE_MINHA_CIDADE, codigo);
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
    emitirMinhaCidadeMudou(null);
  } catch {
    // ignore
  }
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
    case "indisponivel":
    case "timeout":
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
 */
export async function localizarMinhaCidade(
  malha: MunicipioFeature,
  nav: GeoNav | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
  armazem: Armazem | null = armazemPadrao(),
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
      salvarMinhaCidade(achado.codigo, armazem);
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
