/** Tabela de todos os municípios (estado ou região): filtro, ordenação, paginação e célula HTML. */

import "./uf-blocos-moderno.css";
import "./municipios-estado-lista-moderno.css";
import { normalizar } from "./busca";
import { hashComparar } from "./comparar";
import {
  htmlPosicaoOficialRanking,
  larguraBarraRanking,
} from "./comparar-ranking-ux";
import { gerarCsv, numeroCsv } from "./csv";
import type { MetaDim, UfDim } from "./dados-dim";
import { decodificarDimensoes, idadeMediaAnos, soma } from "./dim";
import {
  FORMAT_VAZIO,
  formatarDecimal,
  formatarInteiro,
  formatarPct,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import { botaoFavorito } from "./favoritos";
import { esc } from "./html";
import {
  aplicarOrdEmParams,
  ariaSortDeDirecao,
  formatarOrdUrl,
  lerOrdDoHash,
  type AriaSort,
  type DirecaoOrdUrl,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import { municipioNoPorte } from "./ranking-municipios";
import type { PorteMunicipio } from "./ranking-municipios";
import type { Frota } from "./dados";
import { resolverTipoColuna } from "./ranking-municipios";
import {
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
} from "./ranking-municipios-estado";
import { CAPITAIS } from "./regiao-estado-base";
import type { MunicipioLugar } from "./regiao-estado";
import { hashMunicipio, slugNome } from "./rotas";
import { rotuloTipoRankingSeo, tipoRankingSeoValido } from "./seo-metadados";

export type { PorteMunicipio };

/**
 * Indicadores especiais da tabela de `#/estado/<UF>` (`?indicador=`),
 * alinhados a `IndicadorMunicipios` / Ctrl+K / ranking territorial.
 * Só na página do estado (lazy-load de `dim/uf/<UF>.json`).
 */
export const INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA = "idade-media" as const;
export const INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT =
  "eletricos-pct" as const;
export const INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT = "diesel-pct" as const;
export const INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT = "flex-pct" as const;
export const INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT = "gasolina-pct" as const;
export const INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT = "tipo-pct" as const;

export type IndicadorMunicipiosLugar =
  | typeof INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA
  | typeof INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT
  | typeof INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT
  | typeof INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT
  | typeof INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT
  | typeof INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT;

function ehIndicadorMunicipiosLugar(
  v: string | null | undefined,
): v is IndicadorMunicipiosLugar {
  return (
    v === INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA ||
    v === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT ||
    v === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT ||
    v === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT ||
    v === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT ||
    v === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT
  );
}

/**
 * Slug `?tipo=` SENATRAN válido para `indicador=tipo-pct` em `#/estado/<UF>`
 * (`automovel`, `motocicleta`, …). `total` / ausente / desconhecido → `null`.
 */
export function tipoMunicipiosLugarValido(
  bruto: string | null | undefined,
): string | null {
  return tipoRankingSeoValido(bruto);
}

/**
 * Rótulo curto do seletor — `% de carros` → `Carros (%)` (plural SEO).
 */
export function rotuloIndicadorTipoPctMunicipiosLugar(
  tipoSlug: string,
): string {
  const rotulo = rotuloTipoRankingSeo(tipoSlug);
  if (!rotulo) return "% por tipo";
  return rotulo.charAt(0).toUpperCase() + rotulo.slice(1) + " (%)";
}

/**
 * Rótulo da coluna / `data-rotulo` — `% de carros`, `% de motos`, …
 * (mesmo contrato de `rotuloTipoRankingSeo` / ranking territorial).
 */
export function rotuloColunaTipoPctMunicipiosLugar(tipoSlug: string): string {
  const rotulo = rotuloTipoRankingSeo(tipoSlug);
  return rotulo ? `% de ${rotulo}` : "% por tipo";
}

/** Rótulo do seletor / coluna — idade média (pt-BR). */
export const ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR =
  "Idade média da frota";

/** Rótulo curto do seletor — elétricos (pt-BR). */
export const ROTULO_INDICADOR_ELETRICOS_PCT_MUNICIPIOS_LUGAR = "Elétricos (%)";

/** Rótulo da coluna / data-rotulo — elétricos (pt-BR). */
export const ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR =
  "% de elétricos e híbridos";

/** Rótulo curto do seletor — diesel (pt-BR). */
export const ROTULO_INDICADOR_DIESEL_PCT_MUNICIPIOS_LUGAR = "Diesel (%)";

/** Rótulo da coluna / data-rotulo — diesel (pt-BR). */
export const ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR = "% de diesel";

/** Rótulo curto do seletor — flex (pt-BR). */
export const ROTULO_INDICADOR_FLEX_PCT_MUNICIPIOS_LUGAR = "Flex (%)";

/** Rótulo da coluna / data-rotulo — flex (pt-BR). */
export const ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR = "% de flex";

/** Rótulo curto do seletor — gasolina pura (pt-BR). */
export const ROTULO_INDICADOR_GASOLINA_PCT_MUNICIPIOS_LUGAR = "Gasolina (%)";

/** Rótulo da coluna / data-rotulo — gasolina pura (pt-BR). */
export const ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR = "% de gasolina";

/**
 * Rótulo mobile (`data-rotulo`) da célula Frota total quando um indicador
 * especial está ativo — no modo clássico a frota fica sem rótulo (valor
 * principal ao lado do nome).
 */
export const ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR = "Frota total";

/**
 * Padrão de `?ord=` com indicador especial em `#/estado/<UF>`:
 * `valor` desc (maiores primeiro) — mesmo contrato de
 * `ORD_RANKING_MUNICIPIOS_PADRAO` em `ranking-municipios-estado.ts`.
 * Idade: frota mais antiga; elétricos/diesel/flex/gasolina/tipo-pct:
 * maior % primeiro. Inverso: `ord=valor-asc`.
 */
export const ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO: EstadoOrdUrl<"valor"> =
  {
    coluna: "valor",
    direcao: "desc",
  };

/** @see {@link ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO} */
export const ORD_IDADE_MEDIA_MUNICIPIOS_LUGAR_PADRAO =
  ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO;

/** @see {@link ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO} */
export const ORD_ELETRICOS_PCT_MUNICIPIOS_LUGAR_PADRAO =
  ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO;

/** @see {@link ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO} */
export const ORD_DIESEL_PCT_MUNICIPIOS_LUGAR_PADRAO =
  ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO;

/** @see {@link ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO} */
export const ORD_FLEX_PCT_MUNICIPIOS_LUGAR_PADRAO =
  ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO;

/** @see {@link ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO} */
export const ORD_GASOLINA_PCT_MUNICIPIOS_LUGAR_PADRAO =
  ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO;

/** @see {@link ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO} */
export const ORD_TIPO_PCT_MUNICIPIOS_LUGAR_PADRAO =
  ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO;

/**
 * Quantas linhas ficam visíveis antes do `<details class="uf-blocos-mais">`
 * na divulgação progressiva de listas longas de municípios.
 */
export const LIMITE_UF_BLOCOS_VISIVEL = 8;

export type EscopoCsvMunicipiosEstado =
  { tipo: "estado"; uf: string } | { tipo: "regiao"; slug: string };

/** Escopo da URL da tabela de municípios (`#/estado/<uf>` ou `#/regiao/<slug>`). */
export type EscopoUrlMunicipiosLugar =
  { tipo: "estado"; uf: string } | { tipo: "regiao"; slug: string };

/** Limite da busca textual na URL (mesmo teto de destaques / rankings). */
export const MAX_BUSCA_MUNICIPIOS_LUGAR = 80;

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/** Path canônico (`#/estado/SP` ou `#/regiao/sul`) a partir do escopo. */
export function pathMunicipiosLugar(escopo: EscopoUrlMunicipiosLugar): string {
  return escopo.tipo === "estado"
    ? "#/estado/" + escopo.uf.toUpperCase()
    : "#/regiao/" + escopo.slug.toLowerCase();
}

/**
 * O hash é `#/estado/<uf>` ou `#/regiao/<slug>`? Ignora query
 * (`?q=`, `?com_modelo=1`, …).
 */
export function ehRotaMunicipiosLugar(hash: string): boolean {
  const path = partesHash(hash)[0];
  return (
    /^#\/estado\/[a-z]{2}\/?$/i.test(path) ||
    /^#\/regiao\/[a-z0-9-]+\/?$/i.test(path)
  );
}

/**
 * Lê a busca textual do hash (`?q=`). Trim de espaços; vazia quando ausente
 * ou só whitespace. Fora de `#/estado` / `#/regiao`, devolve `""`.
 */
export function lerBuscaMunicipiosLugar(hash: string): string {
  if (!ehRotaMunicipiosLugar(hash)) return "";
  return (new URLSearchParams(partesHash(hash)[1]).get("q") ?? "")
    .trim()
    .slice(0, MAX_BUSCA_MUNICIPIOS_LUGAR);
}

/**
 * True se o path é `#/estado/<UF>` (com ou sem query). Regiões não entram —
 * `indicador=idade-media` / `eletricos-pct` / `diesel-pct` / `flex-pct` /
 * `gasolina-pct` / `tipo-pct` só existem na página do estado
 * (`dim/uf/<UF>.json` para combustível/idade; frota SENATRAN para tipo-pct).
 */
export function ehRotaEstadoMunicipiosLugar(hash: string): boolean {
  return /^#\/estado\/[a-z]{2}\/?$/i.test(partesHash(hash)[0]);
}

/**
 * Lê `?tipo=` SENATRAN em `#/estado/<UF>` (só slugs de veículo, nunca
 * `total`). Fora da rota / inválido → `null`.
 */
export function lerTipoMunicipiosLugar(hash: string): string | null {
  if (!ehRotaEstadoMunicipiosLugar(hash)) return null;
  return tipoMunicipiosLugarValido(
    new URLSearchParams(partesHash(hash)[1]).get("tipo"),
  );
}

/**
 * Lê `?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|gasolina-pct|
 * tipo-pct` em `#/estado/<UF>`. `tipo-pct` só vale com `?tipo=` de veículo
 * válido (não `total`). Em `#/regiao` ou valor desconhecido → `null`
 * (tabela cai no modo frota).
 */
export function lerIndicadorMunicipiosLugar(
  hash: string,
): IndicadorMunicipiosLugar | null {
  if (!ehRotaEstadoMunicipiosLugar(hash)) return null;
  const ind = new URLSearchParams(partesHash(hash)[1]).get("indicador");
  if (!ehIndicadorMunicipiosLugar(ind)) return null;
  if (ind === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT) {
    return lerTipoMunicipiosLugar(hash) ? ind : null;
  }
  return ind;
}

/**
 * Direção de `?ord=valor-asc|valor-desc` com indicador especial ativo.
 * Sem `ord` / inválido → `desc` (maiores primeiro).
 */
export function lerDirecaoValorIndicadorMunicipiosLugar(
  hash: string,
): DirecaoOrdUrl {
  if (!lerIndicadorMunicipiosLugar(hash)) {
    return ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO.direcao;
  }
  return lerOrdDoHash(
    hash,
    ["valor"] as const,
    ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO,
    () => ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO.direcao,
  ).direcao;
}

/** @see {@link lerDirecaoValorIndicadorMunicipiosLugar} */
export function lerDirecaoValorIdadeMediaMunicipiosLugar(
  hash: string,
): DirecaoOrdUrl {
  return lerDirecaoValorIndicadorMunicipiosLugar(hash);
}

/** @see {@link lerDirecaoValorIndicadorMunicipiosLugar} */
export function lerDirecaoValorEletricosPctMunicipiosLugar(
  hash: string,
): DirecaoOrdUrl {
  return lerDirecaoValorIndicadorMunicipiosLugar(hash);
}

/** @see {@link lerDirecaoValorIndicadorMunicipiosLugar} */
export function lerDirecaoValorDieselPctMunicipiosLugar(
  hash: string,
): DirecaoOrdUrl {
  return lerDirecaoValorIndicadorMunicipiosLugar(hash);
}

/** @see {@link lerDirecaoValorIndicadorMunicipiosLugar} */
export function lerDirecaoValorFlexPctMunicipiosLugar(
  hash: string,
): DirecaoOrdUrl {
  return lerDirecaoValorIndicadorMunicipiosLugar(hash);
}

/** @see {@link lerDirecaoValorIndicadorMunicipiosLugar} */
export function lerDirecaoValorGasolinaPctMunicipiosLugar(
  hash: string,
): DirecaoOrdUrl {
  return lerDirecaoValorIndicadorMunicipiosLugar(hash);
}

/** @see {@link lerDirecaoValorIndicadorMunicipiosLugar} */
export function lerDirecaoValorTipoPctMunicipiosLugar(
  hash: string,
): DirecaoOrdUrl {
  return lerDirecaoValorIndicadorMunicipiosLugar(hash);
}

/** Ordenação padrão da tabela de municípios (mais veículos). */
export const ORD_MUNICIPIOS_LUGAR_PADRAO: EstadoOrdUrl<OrdemMunicipiosEstado> =
  {
    coluna: "total",
    direcao: "desc",
  };

/** Colunas clicáveis da tabela principal (sem `crescimento`, só com série). */
const COLUNAS_ORD_MUNICIPIOS_LUGAR: readonly OrdemMunicipiosEstado[] = [
  "total",
  "porMil",
  "populacao",
  "nome",
];

/** Direção inicial por coluna (nome A–Z; métricas maior → menor). */
export function direcaoPadraoOrdMunicipiosLugar(
  coluna: OrdemMunicipiosEstado,
): DirecaoOrdUrl {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Lê a ordenação da tabela de municípios (`?ord=`). Coluna inválida → padrão
 * (`total` desc). Fora de `#/estado` / `#/regiao`, devolve o padrão.
 */
export function lerOrdMunicipiosLugar(hash: string): OrdemMunicipiosEstado {
  if (!ehRotaMunicipiosLugar(hash)) return ORD_MUNICIPIOS_LUGAR_PADRAO.coluna;
  return lerOrdDoHash(
    hash,
    COLUNAS_ORD_MUNICIPIOS_LUGAR,
    ORD_MUNICIPIOS_LUGAR_PADRAO,
    direcaoPadraoOrdMunicipiosLugar,
  ).coluna;
}

/**
 * Opções extras de `hashMunicipiosLugar` / `sincronizarUrlMunicipiosLugar`.
 * - `ord`: coluna clássica (total / porMil / …); limpa `indicador` / `tipo`.
 * - `indicador: "idade-media"|"eletricos-pct"|"diesel-pct"|"flex-pct"|
 *   "gasolina-pct"`: grava `?indicador=` + `ord=valor-*` (remove `tipo`).
 * - `indicador: "tipo-pct"`: grava `?tipo=` + `?indicador=tipo-pct` +
 *   `ord=valor-*` (`tipo` via `opcoes.tipo` ou o já presente no hash).
 * - `indicador: null`: remove o indicador (volta ao modo frota).
 * - `direcaoValor`: só com indicador especial (`asc` = menores primeiro).
 * - `tipo`: slug SENATRAN (`automovel`, …) para `tipo-pct`.
 */
export type OpcoesHashMunicipiosLugar = {
  ord?: OrdemMunicipiosEstado;
  indicador?: IndicadorMunicipiosLugar | null;
  direcaoValor?: DirecaoOrdUrl;
  tipo?: string | null;
};

function normalizarOpcoesHashMunicipiosLugar(
  ordOuOpcoes?: OrdemMunicipiosEstado | OpcoesHashMunicipiosLugar,
): OpcoesHashMunicipiosLugar {
  if (ordOuOpcoes == null) return {};
  if (typeof ordOuOpcoes === "string") return { ord: ordOuOpcoes };
  return ordOuOpcoes;
}

function aplicarOrdValorIndicadorMunicipiosLugar(
  p: URLSearchParams,
  direcao: DirecaoOrdUrl,
): void {
  aplicarOrdEmParams(
    p,
    formatarOrdUrl(
      { coluna: "valor", direcao },
      ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO,
      () => ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO.direcao,
    ),
  );
}

/**
 * Hash canônico de `#/estado/<uf>` ou `#/regiao/<slug>` com busca textual
 * opcional (`?q=` omitido quando vazio após trim) e ordenação opcional
 * (`?ord=` omitido no padrão). Preserva os demais query params de
 * `hashAtual` quando o path for o mesmo (ex.: `?com_modelo=1`). Com `ord`
 * / `indicador` indefinidos, mantém os params já presentes em `hashAtual`.
 * O 4º argumento aceita a coluna legada (`"porMil"`) ou
 * {@link OpcoesHashMunicipiosLugar}.
 */
export function hashMunicipiosLugar(
  escopo: EscopoUrlMunicipiosLugar,
  q: string = "",
  hashAtual: string = "",
  ordOuOpcoes?: OrdemMunicipiosEstado | OpcoesHashMunicipiosLugar,
): string {
  const opcoes = normalizarOpcoesHashMunicipiosLugar(ordOuOpcoes);
  const base = pathMunicipiosLugar(escopo);
  const pathAtual = partesHash(hashAtual)[0].replace(/\/$/, "");
  const mesmaRota = pathAtual.toLowerCase() === base.toLowerCase();
  const p = new URLSearchParams(mesmaRota ? partesHash(hashAtual)[1] : "");
  const busca = q.trim().slice(0, MAX_BUSCA_MUNICIPIOS_LUGAR);
  if (busca) p.set("q", busca);
  else p.delete("q");

  const indicadorEspecialAtivo =
    (ehIndicadorMunicipiosLugar(opcoes.indicador) &&
      (opcoes.indicador !== INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT ||
        tipoMunicipiosLugarValido(opcoes.tipo) != null ||
        tipoMunicipiosLugarValido(p.get("tipo")) != null)) ||
    (opcoes.indicador === undefined &&
      opcoes.ord === undefined &&
      lerIndicadorMunicipiosLugar(hashAtual) !== null);

  if (ehIndicadorMunicipiosLugar(opcoes.indicador)) {
    if (opcoes.indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT) {
      const tipo =
        tipoMunicipiosLugarValido(opcoes.tipo) ??
        tipoMunicipiosLugarValido(p.get("tipo"));
      if (!tipo) {
        // tipo-pct sem tipo válido → limpa e cai no modo frota.
        p.delete("indicador");
        p.delete("tipo");
        aplicarOrdEmParams(p, null);
      } else {
        // Ordem canônica: tipo → indicador (como no ranking territorial).
        p.delete("tipo");
        p.delete("indicador");
        p.set("tipo", tipo);
        p.set("indicador", INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT);
        aplicarOrdValorIndicadorMunicipiosLugar(
          p,
          opcoes.direcaoValor ??
            ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO.direcao,
        );
      }
    } else {
      p.delete("tipo");
      p.set("indicador", opcoes.indicador);
      aplicarOrdValorIndicadorMunicipiosLugar(
        p,
        opcoes.direcaoValor ??
          ORD_INDICADOR_VALOR_MUNICIPIOS_LUGAR_PADRAO.direcao,
      );
    }
  } else if (opcoes.indicador === null || opcoes.ord !== undefined) {
    p.delete("indicador");
    p.delete("tipo");
    if (opcoes.ord !== undefined) {
      const coluna = ehOrdemMunicipiosEstado(opcoes.ord)
        ? opcoes.ord
        : ORD_MUNICIPIOS_LUGAR_PADRAO.coluna;
      const direcao = direcaoPadraoOrdMunicipiosLugar(coluna);
      aplicarOrdEmParams(
        p,
        formatarOrdUrl(
          { coluna, direcao },
          ORD_MUNICIPIOS_LUGAR_PADRAO,
          direcaoPadraoOrdMunicipiosLugar,
        ),
      );
    } else if (opcoes.indicador === null) {
      // Saiu do indicador especial sem nova coluna → padrão (sem ?ord=).
      aplicarOrdEmParams(p, null);
    }
  } else if (indicadorEspecialAtivo && opcoes.direcaoValor !== undefined) {
    // Só inverte a direção mantendo o indicador especial atual.
    aplicarOrdValorIndicadorMunicipiosLugar(p, opcoes.direcaoValor);
  }

  const qs = p.toString().replace(/\+/g, "%20");
  return base + (qs ? "?" + qs : "");
}

/**
 * Atualiza o hash de `#/estado` / `#/regiao` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 * `deps.ord` / `deps.indicador` atualizam a URL; omitidos preservam o atual.
 */
export function sincronizarUrlMunicipiosLugar(
  escopo: EscopoUrlMunicipiosLugar,
  q: string,
  deps: {
    hashAtual?: string;
    replaceState?: (data: unknown, unused: string, url: string) => void;
    ord?: OrdemMunicipiosEstado;
    indicador?: IndicadorMunicipiosLugar | null;
    direcaoValor?: DirecaoOrdUrl;
    tipo?: string | null;
  } = {},
): string {
  const hashAtual =
    deps.hashAtual ?? (typeof location !== "undefined" ? location.hash : "");
  const replaceState =
    deps.replaceState ??
    ((data, unused, url) => {
      history.replaceState(data, unused, url);
    });
  const novo = hashMunicipiosLugar(escopo, q, hashAtual, {
    ord: deps.ord,
    indicador: deps.indicador,
    direcaoValor: deps.direcaoValor,
    tipo: deps.tipo,
  });
  if (novo !== hashAtual) replaceState(null, "", novo);
  return novo;
}

export type OpcoesCsvMunicipiosEstado = {
  /** Se definido, inclui a coluna crescimento_2013_2026_pct. */
  crescimentos?: ReadonlyMap<string, number | null> | null;
  /**
   * Posições `#N` da ordenação ativa no escopo completo. Sem mapa, cai
   * no índice 1-based da lista exportada (compatível com testes antigos).
   */
  posicoes?: ReadonlyMap<string, number> | null;
};

export type OrdemMunicipiosEstado =
  "total" | "porMil" | "populacao" | "nome" | "crescimento";

export const ORDENS_MUNICIPIOS_ESTADO: {
  valor: OrdemMunicipiosEstado;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor (padrão das métricas). */
  crescente: boolean;
}[] = [
  { valor: "total", rotulo: "Frota total", crescente: false },
  { valor: "porMil", rotulo: "Veículos por 1.000 hab.", crescente: false },
  { valor: "populacao", rotulo: "População", crescente: false },
  { valor: "nome", rotulo: "Nome A–Z", crescente: true },
];

/**
 * Opções do seletor "Ordenar municípios por". Em `#/estado/<UF>`, inclui
 * `Elétricos (%)`, `Diesel (%)`, `Flex (%)`, `Gasolina (%)` e
 * `Idade média da frota` logo após frota total. Com `tipoPctSlug` válido
 * (URL `?tipo=&indicador=tipo-pct`), injeta a opção dinâmica
 * (`Carros (%)`, …) após frota. `incluirIndicadoresDim` false (região) →
 * só clássicas.
 */
export function opcoesSeletorOrdemMunicipiosEstado(
  incluirIndicadoresDim: boolean,
  tipoPctSlug?: string | null,
): { valor: string; rotulo: string }[] {
  if (!incluirIndicadoresDim) {
    return ORDENS_MUNICIPIOS_ESTADO.map((o) => ({
      valor: o.valor,
      rotulo: o.rotulo,
    }));
  }
  const [frota, ...resto] = ORDENS_MUNICIPIOS_ESTADO;
  const tipo = tipoMunicipiosLugarValido(tipoPctSlug);
  const opcaoTipoPct = tipo
    ? [
        {
          valor: INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT,
          rotulo: rotuloIndicadorTipoPctMunicipiosLugar(tipo),
        },
      ]
    : [];
  return [
    { valor: frota!.valor, rotulo: frota!.rotulo },
    ...opcaoTipoPct,
    {
      valor: INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT,
      rotulo: ROTULO_INDICADOR_ELETRICOS_PCT_MUNICIPIOS_LUGAR,
    },
    {
      valor: INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT,
      rotulo: ROTULO_INDICADOR_DIESEL_PCT_MUNICIPIOS_LUGAR,
    },
    {
      valor: INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT,
      rotulo: ROTULO_INDICADOR_FLEX_PCT_MUNICIPIOS_LUGAR,
    },
    {
      valor: INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT,
      rotulo: ROTULO_INDICADOR_GASOLINA_PCT_MUNICIPIOS_LUGAR,
    },
    {
      valor: INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA,
      rotulo: ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR,
    },
    ...resto.map((o) => ({ valor: o.valor, rotulo: o.rotulo })),
  ];
}

/** Passos de "Mostrar mais": 25 → 75 → 150 → todos. */
export const PASSOS_MUNICIPIOS_ESTADO = [25, 75, 150] as const;

/** Parte itens em visíveis + cauda longa (recolhida sob demanda). */
export function partirUfBlocosVisivel<T>(
  itens: readonly T[],
  limite = LIMITE_UF_BLOCOS_VISIVEL,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

/**
 * Concatena o bloco principal com `<details class="uf-blocos-mais">` quando
 * há itens além do limite. `summary` é texto curto controlado (escapado).
 */
export function htmlComUfBlocosMais(
  htmlPrincipal: string,
  htmlResto: string | null,
  summary: string,
): string {
  if (!htmlResto) return htmlPrincipal;
  return (
    htmlPrincipal +
    `<details class="uf-blocos-mais">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="uf-blocos-mais-corpo">${htmlResto}</div>` +
    `</details>`
  );
}

export function ehOrdemMunicipiosEstado(v: string): v is OrdemMunicipiosEstado {
  return ORDENS_MUNICIPIOS_ESTADO.some((o) => o.valor === v);
}

export function infoOrdemMunicipiosEstado(ordem: OrdemMunicipiosEstado): {
  valor: OrdemMunicipiosEstado;
  rotulo: string;
  crescente: boolean;
} {
  if (ordem === "crescimento")
    return {
      valor: "crescimento",
      rotulo: "Crescimento 2013 → 2026",
      crescente: false,
    };
  return (
    ORDENS_MUNICIPIOS_ESTADO.find((o) => o.valor === ordem) ??
    ORDENS_MUNICIPIOS_ESTADO[0]!
  );
}

/** UFs da região (ou da lista), em ordem A–Z. */
export function ufsOrdenadas(ufs: readonly string[]): string[] {
  return [...new Set(ufs.map((u) => u.toUpperCase()))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
}

/** Ex.: "Todas as UFs (9)". */
export function rotuloTodasUfs(n: number): string {
  return `Todas as UFs (${n.toLocaleString("pt-BR")})`;
}

/** Filtra por UF. Vazio / null = todas as UFs do escopo. */
export function filtrarMunicipiosPorUf(
  lista: readonly MunicipioLugar[],
  uf: string | null | undefined,
): MunicipioLugar[] {
  const u = (uf ?? "").trim().toUpperCase();
  if (!u) return [...lista];
  return lista.filter((m) => m.uf === u);
}

/** Opções do filtro textual da lista completa de municípios. */
export type OpcoesFiltroMunicipiosEstado = {
  /**
   * Em `#/regiao/:slug`, também casa a sigla da UF (ex.: `"PR"`, `"SC"`).
   * Em `#/estado/:uf` fica só o nome do município.
   */
  incluirUf?: boolean;
};

/** Filtro por nome, sem acento nem maiúsculas. Texto vazio = tudo. */
export function filtrarMunicipiosEstado(
  lista: readonly MunicipioLugar[],
  texto: string,
  opcoes: OpcoesFiltroMunicipiosEstado = {},
): MunicipioLugar[] {
  const q = normalizar(texto);
  if (!q) return [...lista];
  const incluirUf = !!opcoes.incluirUf;
  // Em região, consulta de 2 letras que é UF do escopo → só aquela UF
  // (evita "CE" pegar "Maceió" por substring no nome).
  if (incluirUf && /^[a-z]{2}$/.test(q)) {
    const ufsNoEscopo = new Set(lista.map((m) => normalizar(m.uf)));
    if (ufsNoEscopo.has(q)) {
      return lista.filter((m) => normalizar(m.uf) === q);
    }
  }
  return lista.filter((m) => {
    if (!incluirUf) return normalizar(m.nome).includes(q);
    return normalizar(m.nome + " " + m.uf).includes(q);
  });
}

/**
 * Filtra pela faixa de porte populacional canônica (`FAIXAS_PORTE`).
 * `null` / `undefined` / `""` = todos os portes. Reusa `municipioNoPorte`
 * (população ≤ 0 não entra em nenhuma faixa numérica).
 */
export function filtrarMunicipiosPorPorte(
  lista: readonly MunicipioLugar[],
  porte: PorteMunicipio | null | undefined,
): MunicipioLugar[] {
  if (!porte) return [...lista];
  return lista.filter((m) => municipioNoPorte(m.populacao, porte));
}

/**
 * Quantos municípios do estado/região estão nas favoritas (códigos IBGE).
 * Usado no rótulo "Só favoritas (N)" da lista completa.
 */
export function contarFavoritasNoLugar(
  lista: readonly { codigo: string }[],
  favoritas: ReadonlySet<string>,
): number {
  let n = 0;
  for (const m of lista) if (favoritas.has(m.codigo)) n++;
  return n;
}

/**
 * Filtra só municípios cujo código está em `favoritas`.
 * `undefined` = sem filtro (devolve cópia); Set vazio = lista vazia.
 */
export function filtrarMunicipiosPorFavoritas<T extends { codigo: string }>(
  lista: readonly T[],
  favoritas: ReadonlySet<string> | undefined,
): T[] {
  if (favoritas === undefined) return [...lista];
  return lista.filter((m) => favoritas.has(m.codigo));
}

/**
 * Ordena municípios. Valores null (ex.: sem população → sem porMil) ficam no fim.
 * Empate: nome A–Z. `crescimento` só entra se a coluna estiver disponível.
 */
export function ordenarMunicipiosEstado(
  lista: readonly MunicipioLugar[],
  ordem: OrdemMunicipiosEstado,
  crescimentos?: ReadonlyMap<string, number | null> | null,
): MunicipioLugar[] {
  const { crescente } = infoOrdemMunicipiosEstado(ordem);
  const valor = (m: MunicipioLugar): number | string | null => {
    if (ordem === "nome") return m.nome;
    if (ordem === "crescimento") return crescimentos?.get(m.codigo) ?? null;
    return m[ordem];
  };
  return [...lista].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null)
      return a.nome.localeCompare(b.nome, "pt-BR");
    if (typeof va === "string" && typeof vb === "string") {
      const c = va.localeCompare(vb, "pt-BR");
      return crescente ? c : -c;
    }
    const na = va as number;
    const nb = vb as number;
    const c = na - nb;
    const primario = crescente ? c : -c;
    return primario || a.nome.localeCompare(b.nome, "pt-BR");
  });
}

/**
 * Idade média da frota (anos) por município a partir de `dim/uf/<UF>.json`.
 * Mesma fórmula de `idadeMediaPorUf` / `idadeMediaAnos` (ignora ano ≤ 0).
 * Município sem veículos com ano informado → `null`.
 */
export function idadeMediaPorMunicipio(
  ufDim: UfDim,
  meta: MetaDim,
): Map<string, number | null> {
  const anoRef = Number(meta.mes.slice(0, 4));
  const out = new Map<string, number | null>();
  for (const [codigo, bruto] of Object.entries(ufDim.municipios)) {
    const dims = decodificarDimensoes(meta, bruto);
    out.set(codigo, idadeMediaAnos(dims?.anos.ano_fabricacao, anoRef));
  }
  return out;
}

/**
 * % de elétricos e híbridos na frota por município a partir de
 * `dim/uf/<UF>.json` (dimensão `combustivel` + {@link SLUGS_ELETRICOS}).
 * Mesma agregação de `eletricosPorCodigo` no ranking territorial:
 * `(soma SLUGS_ELETRICOS / total combustível) * 100`. Frota combustível
 * zero → `null`.
 */
export function eletricosPctPorMunicipio(
  ufDim: UfDim,
  meta: MetaDim,
): Map<string, number | null> {
  return combustivelPctPorMunicipio(ufDim, meta, SLUGS_ELETRICOS);
}

/**
 * % de veículos a diesel na frota por município a partir de
 * `dim/uf/<UF>.json` (dimensão `combustivel` + {@link SLUGS_DIESEL}).
 * Mesma agregação de `dieselPorCodigo` / ranking territorial:
 * `(soma SLUGS_DIESEL / total combustível) * 100`. Frota combustível
 * zero → `null`.
 */
export function dieselPctPorMunicipio(
  ufDim: UfDim,
  meta: MetaDim,
): Map<string, number | null> {
  return combustivelPctPorMunicipio(ufDim, meta, SLUGS_DIESEL);
}

/**
 * % de veículos flex (`alcool-gasolina`) na frota por município a partir
 * de `dim/uf/<UF>.json` (dimensão `combustivel` + {@link SLUGS_FLEX}).
 * Mesma agregação de `flexPorCodigo` / ranking territorial:
 * `(soma SLUGS_FLEX / total combustível) * 100`. Frota combustível
 * zero → `null`.
 */
export function flexPctPorMunicipio(
  ufDim: UfDim,
  meta: MetaDim,
): Map<string, number | null> {
  return combustivelPctPorMunicipio(ufDim, meta, SLUGS_FLEX);
}

/**
 * % de veículos a gasolina pura (`gasolina`) na frota por município a
 * partir de `dim/uf/<UF>.json` (dimensão `combustivel` +
 * {@link SLUGS_GASOLINA}). Mesma agregação de `gasolinaPorCodigo` /
 * ranking territorial: `(soma SLUGS_GASOLINA / total combustível) * 100`.
 * Flex (`alcool-gasolina`) e misturas ficam de fora. Frota combustível
 * zero → `null`.
 */
export function gasolinaPctPorMunicipio(
  ufDim: UfDim,
  meta: MetaDim,
): Map<string, number | null> {
  return combustivelPctPorMunicipio(ufDim, meta, SLUGS_GASOLINA);
}

/**
 * % do tipo SENATRAN na frota por município a partir da frota oficial
 * (`(qtdTipo / TOTAL) * 100`). Mesma fórmula de `tipo-pct` no ranking
 * territorial. `tipoColunaOuSlug` aceita coluna (`AUTOMOVEL`) ou slug
 * (`automovel`). Frota total ≤ 0 / tipo inválido → `null`.
 */
export function tipoPctPorMunicipio(
  frota: Pick<Frota, "colunas" | "municipios">,
  tipoColunaOuSlug: string,
): Map<string, number | null> {
  const out = new Map<string, number | null>();
  const bruto = (tipoColunaOuSlug ?? "").trim();
  if (!bruto) return out;
  // Coluna SENATRAN direta (`AUTOMOVEL`) ou slug URL (`automovel`).
  const coluna = frota.colunas.includes(bruto)
    ? bruto
    : resolverTipoColuna(bruto);
  if (coluna === "TOTAL" || !frota.colunas.includes(coluna)) return out;
  const iTotal = frota.colunas.indexOf("TOTAL");
  const iTipo = frota.colunas.indexOf(coluna);
  if (iTotal < 0 || iTipo < 0) return out;
  for (const [codigo, linha] of Object.entries(frota.municipios)) {
    const total = linha[iTotal];
    const v = linha[iTipo];
    if (typeof total === "number" && total > 0 && typeof v === "number") {
      out.set(codigo, (v / total) * 100);
    } else {
      out.set(codigo, null);
    }
  }
  return out;
}

/**
 * Participação (%) de um conjunto de slugs de combustível na frota por
 * município (`dim/uf/<UF>.json`). Reutilizado por elétricos, diesel,
 * flex e gasolina.
 */
function combustivelPctPorMunicipio(
  ufDim: UfDim,
  meta: MetaDim,
  slugs: readonly string[],
): Map<string, number | null> {
  const out = new Map<string, number | null>();
  for (const [codigo, bruto] of Object.entries(ufDim.municipios)) {
    const dims = decodificarDimensoes(meta, bruto);
    const comb = dims?.categorias.combustivel;
    if (!comb || comb.size === 0) {
      out.set(codigo, null);
      continue;
    }
    const total = soma(comb.values());
    if (total <= 0) {
      out.set(codigo, null);
      continue;
    }
    let alvo = 0;
    for (const slug of slugs) alvo += comb.get(slug) ?? 0;
    out.set(codigo, (alvo / total) * 100);
  }
  return out;
}

/**
 * Ordena por valor numérico de um mapa (idade / % elétricos / …).
 * `crescente` true = menores primeiro (`ord=valor-asc`); false = maiores
 * (`ord` omitido / `valor-desc`). Sem valor (`null`) no fim; empate → nome.
 */
export function ordenarMunicipiosPorValorMapa(
  lista: readonly MunicipioLugar[],
  valores: ReadonlyMap<string, number | null>,
  crescente: boolean,
): MunicipioLugar[] {
  return [...lista].sort((a, b) => {
    const va = valores.get(a.codigo) ?? null;
    const vb = valores.get(b.codigo) ?? null;
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null)
      return a.nome.localeCompare(b.nome, "pt-BR");
    const c = (va as number) - (vb as number);
    const primario = crescente ? c : -c;
    return primario || a.nome.localeCompare(b.nome, "pt-BR");
  });
}

/**
 * Ordena por idade média. `crescente` true = frota mais nova primeiro
 * (`ord=valor-asc`); false = mais antiga (`ord` omitido / `valor-desc`).
 * Sem idade (`null`) fica no fim; empate → nome A–Z.
 */
export function ordenarMunicipiosPorIdadeMedia(
  lista: readonly MunicipioLugar[],
  idades: ReadonlyMap<string, number | null>,
  crescente: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosPorValorMapa(lista, idades, crescente);
}

/**
 * Ordena por % de elétricos/híbridos. `crescente` true = menor % primeiro
 * (`ord=valor-asc`); false = maior % (`ord` omitido / `valor-desc`).
 */
export function ordenarMunicipiosPorEletricosPct(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosPorValorMapa(lista, pcts, crescente);
}

/**
 * Ordena por % de diesel. `crescente` true = menor % primeiro
 * (`ord=valor-asc`); false = maior % (`ord` omitido / `valor-desc`).
 */
export function ordenarMunicipiosPorDieselPct(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosPorValorMapa(lista, pcts, crescente);
}

/**
 * Ordena por % de flex. `crescente` true = menor % primeiro
 * (`ord=valor-asc`); false = maior % (`ord` omitido / `valor-desc`).
 */
export function ordenarMunicipiosPorFlexPct(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosPorValorMapa(lista, pcts, crescente);
}

/**
 * Ordena por % de gasolina pura. `crescente` true = menor % primeiro
 * (`ord=valor-asc`); false = maior % (`ord` omitido / `valor-desc`).
 */
export function ordenarMunicipiosPorGasolinaPct(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosPorValorMapa(lista, pcts, crescente);
}

/**
 * Ordena por % do tipo SENATRAN na frota. `crescente` true = menor %
 * primeiro (`ord=valor-asc`); false = maior % (`ord` omitido /
 * `valor-desc`).
 */
export function ordenarMunicipiosPorTipoPct(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosPorValorMapa(lista, pcts, crescente);
}

/**
 * Formata idade média para a tabela (`12,35 anos`) — mesmo contrato de
 * `formatarValorEstados` / indicador `idade-media` no ranking de estados.
 * `null` → "–" (município sem ano de fabricação informado).
 */
export function formatarIdadeMediaMunicipioEstado(
  idade: number | null | undefined,
): string {
  if (idade === null || idade === undefined || !Number.isFinite(idade)) {
    return FORMAT_VAZIO;
  }
  return formatarDecimal(idade) + " anos";
}

/**
 * Formata % de elétricos/híbridos (`2,45%`) — mesmo contrato de
 * `formatarValor` / `eletricos-pct` no ranking de municípios (`formatarPct`
 * com 2 casas; piso `< 0,01%`).
 */
export function formatarEletricosPctMunicipioEstado(
  pct: number | null | undefined,
): string {
  return formatarPct(pct, 2);
}

/**
 * Formata % de diesel (`12,34%`) — mesmo contrato de `formatarValor` /
 * `diesel-pct` no ranking territorial (`formatarPct` com 2 casas).
 */
export function formatarDieselPctMunicipioEstado(
  pct: number | null | undefined,
): string {
  return formatarPct(pct, 2);
}

/**
 * Formata % de flex (`12,34%`) — mesmo contrato de `formatarValor` /
 * `flex-pct` no ranking territorial (`formatarPct` com 2 casas).
 */
export function formatarFlexPctMunicipioEstado(
  pct: number | null | undefined,
): string {
  return formatarPct(pct, 2);
}

/**
 * Formata % de gasolina pura (`12,34%`) — mesmo contrato de
 * `formatarValor` / `gasolina-pct` no ranking territorial
 * (`formatarPct` com 2 casas).
 */
export function formatarGasolinaPctMunicipioEstado(
  pct: number | null | undefined,
): string {
  return formatarPct(pct, 2);
}

/**
 * Formata % do tipo SENATRAN na frota (`12,34%`) — mesmo contrato de
 * `formatarValor` / `tipo-pct` no ranking territorial (`formatarPct`
 * com 2 casas).
 */
export function formatarTipoPctMunicipioEstado(
  pct: number | null | undefined,
): string {
  return formatarPct(pct, 2);
}

/** Maior valor finito do mapa no recorte (mini-barra); 0 se ninguém tiver. */
export function maxLiderValorMapaMunicipios(
  lista: readonly MunicipioLugar[],
  valores: ReadonlyMap<string, number | null>,
): number {
  let max = 0;
  for (const m of lista) {
    const v = valores.get(m.codigo);
    if (v !== null && v !== undefined && Number.isFinite(v) && v > max) max = v;
  }
  return max;
}

/** Maior idade finita do recorte (mini-barra); 0 se ninguém tiver valor. */
export function maxLiderIdadeMediaMunicipios(
  lista: readonly MunicipioLugar[],
  idades: ReadonlyMap<string, number | null>,
): number {
  return maxLiderValorMapaMunicipios(lista, idades);
}

/** Maior % elétricos finita do recorte (mini-barra). */
export function maxLiderEletricosPctMunicipios(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
): number {
  return maxLiderValorMapaMunicipios(lista, pcts);
}

/** Maior % diesel finita do recorte (mini-barra). */
export function maxLiderDieselPctMunicipios(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
): number {
  return maxLiderValorMapaMunicipios(lista, pcts);
}

/** Maior % flex finita do recorte (mini-barra). */
export function maxLiderFlexPctMunicipios(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
): number {
  return maxLiderValorMapaMunicipios(lista, pcts);
}

/** Maior % gasolina pura finita do recorte (mini-barra). */
export function maxLiderGasolinaPctMunicipios(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
): number {
  return maxLiderValorMapaMunicipios(lista, pcts);
}

/** Maior % do tipo SENATRAN finita do recorte (mini-barra). */
export function maxLiderTipoPctMunicipios(
  lista: readonly MunicipioLugar[],
  pcts: ReadonlyMap<string, number | null>,
): number {
  return maxLiderValorMapaMunicipios(lista, pcts);
}

/**
 * Filtra (UF + porte + favoritas opcionais + nome) e ordena de uma vez.
 * `favoritas` undefined = sem filtro de favoritas (retrocompatível).
 * `incluirUf` true = a busca textual também casa a sigla da UF (páginas de região).
 */
export function prepararMunicipiosEstado(
  lista: readonly MunicipioLugar[],
  texto: string,
  ordem: OrdemMunicipiosEstado,
  crescimentos?: ReadonlyMap<string, number | null> | null,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosEstado(
    filtrarMunicipiosEstado(
      filtrarMunicipiosPorFavoritas(
        filtrarMunicipiosPorPorte(filtrarMunicipiosPorUf(lista, uf), porte),
        favoritas,
      ),
      texto,
      { incluirUf },
    ),
    ordem,
    crescimentos,
  );
}

/**
 * Filtra como {@link prepararMunicipiosEstado} e ordena por valor de mapa
 * (idade média / % elétricos / …).
 */
export function prepararMunicipiosEstadoValorMapa(
  lista: readonly MunicipioLugar[],
  texto: string,
  valores: ReadonlyMap<string, number | null>,
  crescente: boolean,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return ordenarMunicipiosPorValorMapa(
    filtrarMunicipiosEstado(
      filtrarMunicipiosPorFavoritas(
        filtrarMunicipiosPorPorte(filtrarMunicipiosPorUf(lista, uf), porte),
        favoritas,
      ),
      texto,
      { incluirUf },
    ),
    valores,
    crescente,
  );
}

/**
 * Filtra como {@link prepararMunicipiosEstado} e ordena por idade média.
 * `crescente` true = `ord=valor-asc` (mais nova); false = mais antiga.
 */
export function prepararMunicipiosEstadoIdadeMedia(
  lista: readonly MunicipioLugar[],
  texto: string,
  idades: ReadonlyMap<string, number | null>,
  crescente: boolean,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return prepararMunicipiosEstadoValorMapa(
    lista,
    texto,
    idades,
    crescente,
    uf,
    porte,
    favoritas,
    incluirUf,
  );
}

/**
 * Filtra como {@link prepararMunicipiosEstado} e ordena por % elétricos.
 * `crescente` true = `ord=valor-asc` (menor %); false = maior %.
 */
export function prepararMunicipiosEstadoEletricosPct(
  lista: readonly MunicipioLugar[],
  texto: string,
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return prepararMunicipiosEstadoValorMapa(
    lista,
    texto,
    pcts,
    crescente,
    uf,
    porte,
    favoritas,
    incluirUf,
  );
}

/**
 * Filtra como {@link prepararMunicipiosEstado} e ordena por % diesel.
 * `crescente` true = `ord=valor-asc` (menor %); false = maior %.
 */
export function prepararMunicipiosEstadoDieselPct(
  lista: readonly MunicipioLugar[],
  texto: string,
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return prepararMunicipiosEstadoValorMapa(
    lista,
    texto,
    pcts,
    crescente,
    uf,
    porte,
    favoritas,
    incluirUf,
  );
}

/**
 * Filtra como {@link prepararMunicipiosEstado} e ordena por % flex.
 * `crescente` true = `ord=valor-asc` (menor %); false = maior %.
 */
export function prepararMunicipiosEstadoFlexPct(
  lista: readonly MunicipioLugar[],
  texto: string,
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return prepararMunicipiosEstadoValorMapa(
    lista,
    texto,
    pcts,
    crescente,
    uf,
    porte,
    favoritas,
    incluirUf,
  );
}

/**
 * Filtra como {@link prepararMunicipiosEstado} e ordena por % gasolina.
 * `crescente` true = `ord=valor-asc` (menor %); false = maior %.
 */
export function prepararMunicipiosEstadoGasolinaPct(
  lista: readonly MunicipioLugar[],
  texto: string,
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return prepararMunicipiosEstadoValorMapa(
    lista,
    texto,
    pcts,
    crescente,
    uf,
    porte,
    favoritas,
    incluirUf,
  );
}

/**
 * Filtra como {@link prepararMunicipiosEstado} e ordena por % do tipo
 * SENATRAN na frota. `crescente` true = `ord=valor-asc` (menor %);
 * false = maior %.
 */
export function prepararMunicipiosEstadoTipoPct(
  lista: readonly MunicipioLugar[],
  texto: string,
  pcts: ReadonlyMap<string, number | null>,
  crescente: boolean,
  uf?: string | null,
  porte?: PorteMunicipio | null,
  favoritas?: ReadonlySet<string>,
  incluirUf?: boolean,
): MunicipioLugar[] {
  return prepararMunicipiosEstadoValorMapa(
    lista,
    texto,
    pcts,
    crescente,
    uf,
    porte,
    favoritas,
    incluirUf,
  );
}

/**
 * Posição 1-based na lista já ordenada pelo critério ativo.
 * Independente do filtro textual e da paginação — ao filtrar ou
 * “mostrar mais”, o `#N` não é renumerado.
 */
export function mapaPosicoesMunicipiosOrdenados(
  listaOrdenada: readonly MunicipioLugar[],
): Map<string, number> {
  const mapa = new Map<string, number>();
  listaOrdenada.forEach((m, i) => {
    mapa.set(m.codigo, i + 1);
  });
  return mapa;
}

/**
 * Posições `#N` da ordenação ativa no escopo completo (sem busca/UF/porte).
 * - Com `valores`: ranking pelo mapa (idade / % combustível / tipo / …).
 * - Sem `valores`: coluna clássica (`ordem`, padrão `total`).
 * Inclui `nome` (A–Z / Z–A): o `#N` acompanha a ordem ativa, não a frota.
 */
export function mapaPosicoesAtivasMunicipios(
  lista: readonly MunicipioLugar[],
  opcoes: {
    ordem?: OrdemMunicipiosEstado;
    valores?: ReadonlyMap<string, number | null> | null;
    crescente?: boolean;
    crescimentos?: ReadonlyMap<string, number | null> | null;
  } = {},
): Map<string, number> {
  if (opcoes.valores != null) {
    return mapaPosicoesMunicipiosOrdenados(
      ordenarMunicipiosPorValorMapa(
        lista,
        opcoes.valores,
        opcoes.crescente ?? false,
      ),
    );
  }
  return mapaPosicoesMunicipiosOrdenados(
    ordenarMunicipiosEstado(
      lista,
      opcoes.ordem ?? "total",
      opcoes.crescimentos,
    ),
  );
}

/**
 * Atalho: posição 1-based no escopo por frota total (empate → nome A–Z).
 * Equivale a {@link mapaPosicoesAtivasMunicipios} com `ordem: "total"`.
 * Preferir {@link mapaPosicoesAtivasMunicipios} quando a UI tiver outra
 * coluna/indicador ativo — o `#N` da tabela acompanha a ordenação ativa.
 */
export function mapaPosicoesOficiaisMunicipios(
  lista: readonly MunicipioLugar[],
): Map<string, number> {
  return mapaPosicoesAtivasMunicipios(lista, { ordem: "total" });
}

/** Valor numérico da coluna de ordenação (null = sem métrica / nome). */
export function valorOrdenacaoMunicipio(
  m: MunicipioLugar,
  ordem: OrdemMunicipiosEstado,
  crescimentos?: ReadonlyMap<string, number | null> | null,
): number | null {
  if (ordem === "nome") return null;
  if (ordem === "crescimento") return crescimentos?.get(m.codigo) ?? null;
  const v = m[ordem];
  return v === null || v === undefined || !Number.isFinite(v) ? null : v;
}

/**
 * Líder da ordenação atual (maior valor finito). Usado na mini-barra
 * proporcional. Nome A–Z → líder por frota total (barra no valor principal).
 */
export function maxLiderOrdenacaoMunicipios(
  lista: readonly MunicipioLugar[],
  ordem: OrdemMunicipiosEstado,
  crescimentos?: ReadonlyMap<string, number | null> | null,
): number {
  const coluna = ordem === "nome" ? "total" : ordem;
  let max = 0;
  for (const m of lista) {
    const v = valorOrdenacaoMunicipio(m, coluna, crescimentos);
    if (v !== null && v > max) max = v;
  }
  return max;
}

/** Largura 0–100% da mini-barra vs. o líder da ordenação atual. */
export function larguraBarraMunicipioEstado(
  m: MunicipioLugar,
  ordem: OrdemMunicipiosEstado,
  maxLider: number,
  crescimentos?: ReadonlyMap<string, number | null> | null,
): number {
  const coluna = ordem === "nome" ? "total" : ordem;
  return larguraBarraRanking(
    valorOrdenacaoMunicipio(m, coluna, crescimentos),
    maxLider,
  );
}

/** Código IBGE da capital da UF, ou null se a UF for desconhecida. */
export function codigoCapitalMunicipioEstado(uf: string): string | null {
  const c = CAPITAIS[uf.trim().toUpperCase()];
  return c ?? null;
}

/** true se o município é a capital da própria UF. */
export function ehCapitalMunicipioEstado(codigo: string, uf: string): boolean {
  const capital = codigoCapitalMunicipioEstado(uf);
  return capital !== null && capital === codigo;
}

/**
 * Atalho `#/comparar?cidades=<atual>,<capital>` para municípios do interior.
 * Capitais (e UFs sem capital mapeada) → null.
 */
export function atalhoCompararCapitalMunicipioEstado(
  codigo: string,
  uf: string,
): { href: string; rotulo: string } | null {
  const capital = codigoCapitalMunicipioEstado(uf);
  if (!capital || capital === codigo) return null;
  return {
    href: hashComparar([codigo, capital]),
    rotulo: "Comparar com a capital",
  };
}

/** Badge acessível "Capital" (só na capital do estado). */
export function htmlBadgeCapitalMunicipio(): string {
  return (
    `<span class="lug-mun-capital" role="status">` +
    `<span class="sr-only">Capital do estado. </span>Capital</span>`
  );
}

/**
 * Atalho discreto "Comparar com a capital" para a célula da lista.
 * Ícone + texto (o CSS compacta/oculta o texto no mobile para não criar
 * uma linha extra em cada município).
 */
export function htmlAtalhoCompararCapitalMunicipio(href: string): string {
  const rotulo = "Comparar com a capital";
  return (
    `<a class="lug-mun-comparar-capital" href="${esc(href)}" ` +
    `title="${esc(rotulo)}" aria-label="${esc(rotulo)}">` +
    `<span class="lug-mun-comparar-capital-icone" aria-hidden="true">↔</span>` +
    `<span class="lug-mun-comparar-capital-texto">${esc(rotulo)}</span>` +
    `</a>`
  );
}

/** Próximo limite da paginação (null = já mostra todos). */
export function proximoLimiteMunicipios(
  limiteAtual: number,
  totalFiltrado: number,
): number | null {
  if (limiteAtual >= totalFiltrado) return null;
  for (const p of PASSOS_MUNICIPIOS_ESTADO) {
    if (p > limiteAtual) return Math.min(p, totalFiltrado);
  }
  return totalFiltrado;
}

/** Quantas linhas exibir agora. */
export function limiteInicialMunicipios(totalFiltrado: number): number {
  if (totalFiltrado <= 1) return totalFiltrado;
  return Math.min(PASSOS_MUNICIPIOS_ESTADO[0], totalFiltrado);
}

/**
 * Rótulo do botão de divulgação progressiva da lista de municípios.
 * `null` quando já estão todos visíveis (ocultar o botão).
 */
export function rotuloBotaoMaisMunicipios(
  limiteAtual: number,
  totalFiltrado: number,
): string | null {
  const prox = proximoLimiteMunicipios(limiteAtual, totalFiltrado);
  if (prox === null || totalFiltrado <= 0) return null;
  if (prox >= totalFiltrado) {
    return `Mostrar todos (${totalFiltrado.toLocaleString("pt-BR")})`;
  }
  return "Mostrar mais municípios";
}

export function fatiarMunicipiosEstado<T>(
  lista: readonly T[],
  limite: number,
): T[] {
  return lista.slice(0, Math.max(0, limite));
}

/**
 * Contagem ao vivo da lista de municípios (estado/região).
 * Com filtro ativo: `"Mostrando X de Y municípios"` (X = filtrados, Y = total);
 * sem matches: mensagem calma; sem filtro: paginação `"Mostrando A de B"`.
 */
export function textoContagemMunicipios(
  mostradas: number,
  filtrados: number,
  total: number = filtrados,
  filtrando: boolean = false,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrados === 0) return "Nenhum município encontrado";
  if (filtrando) {
    const rotulo = total === 1 ? "município" : "municípios";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  const rotulo = filtrados === 1 ? "município" : "municípios";
  return `Mostrando ${n(mostradas)} de ${n(filtrados)} ${rotulo}`;
}

/** DF (e qualquer UF com 1 município): sem busca nem "Mostrar mais". */
export function controlesListaMunicipiosVisiveis(total: number): {
  busca: boolean;
  mostrarMais: boolean;
} {
  return {
    busca: total > 1,
    mostrarMais: total > 1,
  };
}

/**
 * Link do comparador com os até 3 primeiros da lista filtrada/ordenada.
 * Precisa de pelo menos 2 municípios.
 */
export function linkCompararTopMunicipios(
  lista: readonly Pick<MunicipioLugar, "codigo">[],
): string | null {
  const top = lista
    .slice(0, 3)
    .map((m) => m.codigo)
    .filter((c) => c.length > 0);
  if (top.length < 2) return null;
  return hashComparar(top);
}

/** Rótulo: "Comparar top 3 cidades" ou "Comparar top 2 cidades". */
export function rotuloCompararTopMunicipios(n: number): string {
  return n >= 3 ? "Comparar top 3 cidades" : "Comparar top 2 cidades";
}

/**
 * Atalho Comparar top 2/3 cidades na ordem já recebida (filtro + ordenação).
 * Precisa de pelo menos 2 linhas; com 0 ou 1 devolve `null` (ocultar o link).
 * A lista deve já refletir os filtros ativos da página; `?com_modelo=1` na
 * URL do território não altera esta tabela (só marcas/modelos).
 */
export function atalhoCompararTopMunicipios(
  linhas: readonly { codigo: string }[],
): { href: string; rotulo: string } | null {
  const codigos = linhas
    .slice(0, 3)
    .map((l) => l.codigo)
    .filter((c) => c.length > 0);
  if (codigos.length < 2) return null;
  return {
    href: hashComparar(codigos),
    rotulo: rotuloCompararTopMunicipios(codigos.length),
  };
}

/** Mínimo de municípios distintos no recorte para o duelo fazer sentido. */
export const MIN_MUNICIPIOS_DUELO_TABELA = 2;

function clamparRngMunicipiosTabela(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceMunicipiosTabela(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngMunicipiosTabela(rng) * n));
}

/**
 * Códigos IBGE distintos do recorte (trim), ordem preservada.
 * Ignora códigos vazios e duplicatas.
 */
export function codigosDistintosMunicipiosTabela(
  linhas: readonly { codigo: string }[],
): string[] {
  const codigos: string[] = [];
  for (const l of linhas) {
    const c = l.codigo.trim();
    if (!c || codigos.includes(c)) continue;
    codigos.push(c);
  }
  return codigos;
}

/**
 * Sorteia um município das linhas filtradas atuais e devolve
 * `#/municipio/<ibge>` (via {@link hashMunicipio}, sem slug de nome).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se o recorte estiver vazio.
 */
export function sortearMunicipioTabela(
  linhas: readonly { codigo: string }[],
  rng: () => number = Math.random,
): string | null {
  const codigos = codigosDistintosMunicipiosTabela(linhas);
  if (codigos.length < 1) return null;
  const i = escolherIndiceMunicipiosTabela(codigos.length, rng);
  const codigo = codigos[i];
  if (!codigo) return null;
  return hashMunicipio(codigo);
}

/**
 * Sorteia 2 municípios distintos do recorte filtrado e devolve
 * `#/comparar?cidades=<ibge1>,<ibge2>` (via {@link hashComparar}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se houver menos de {@link MIN_MUNICIPIOS_DUELO_TABELA} códigos.
 */
export function sortearDueloMunicipiosTabela(
  linhas: readonly { codigo: string }[],
  rng: () => number = Math.random,
): string | null {
  const codigos = codigosDistintosMunicipiosTabela(linhas);
  if (codigos.length < MIN_MUNICIPIOS_DUELO_TABELA) return null;

  const i = escolherIndiceMunicipiosTabela(codigos.length, rng);
  const primeiro = codigos[i]!;
  const resto = codigos.filter((_, j) => j !== i);
  const j = escolherIndiceMunicipiosTabela(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashComparar([primeiro, segundo]);
}

/** Só exibe "Cidade aleatória" com pelo menos 1 município no recorte. */
export function temMunicipiosParaCidadeAleatoriaTabela(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= 1;
}

/** Só exibe "Sortear duelo" com pelo menos 2 municípios distintos. */
export function temMunicipiosParaDueloTabela(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_MUNICIPIOS_DUELO_TABELA;
}

/**
 * Botão discreto "Cidade aleatória" (estilo Copiar link).
 * Devolve string vazia se o recorte tiver menos de 1 município.
 * Atributo: `data-est-mun-aleatoria`.
 */
export function botaoCidadeAleatoriaTabela(
  linhas: readonly { codigo: string }[],
): string {
  const qtd = codigosDistintosMunicipiosTabela(linhas).length;
  if (!temMunicipiosParaCidadeAleatoriaTabela(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-est-mun-aleatoria ` +
    `title="${esc("Abrir um município aleatório deste recorte")}" ` +
    `aria-label="${esc("Cidade aleatória deste recorte")}">` +
    `Cidade aleatória</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 municípios distintos.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 * Atributo: `data-est-mun-duelo`.
 */
export function botaoSortearDueloMunicipiosTabela(
  linhas: readonly { codigo: string }[],
): string {
  const qtd = codigosDistintosMunicipiosTabela(linhas).length;
  if (!temMunicipiosParaDueloTabela(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-est-mun-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois municípios distintos deste recorte para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois municípios")}">` +
    `Sortear duelo</button>`
  );
}

/**
 * CSV (UTF-8 com BOM, separador ";") de todos os municípios da lista
 * filtrada/ordenada, na ordem mostrada. Com `posicoes`, a coluna `posicao`
 * usa o `#N` da ordenação ativa no escopo (não renumerado pelo filtro).
 */
export function csvMunicipiosEstado(
  lista: readonly MunicipioLugar[],
  opcoes: OpcoesCsvMunicipiosEstado = {},
): string {
  const comCresc = opcoes.crescimentos != null;
  const posicoes = opcoes.posicoes;
  const colunas = [
    "posicao",
    "codigo_ibge",
    "municipio",
    "uf",
    "frota_total",
    "populacao",
    "por_mil_hab",
    ...(comCresc ? (["crescimento_2013_2026_pct"] as const) : []),
  ];
  const linhas = lista.map((m, i) => {
    const pos = posicoes?.get(m.codigo) ?? i + 1;
    const base = [
      pos,
      m.codigo,
      m.nome,
      m.uf,
      m.total,
      m.populacao > 0 ? m.populacao : null,
      numeroCsv(m.porMil, 1),
    ];
    if (!comCresc) return base;
    const g = opcoes.crescimentos!.get(m.codigo);
    return [...base, numeroCsv(g ?? null, 1)];
  });
  return gerarCsv(colunas, linhas);
}

/**
 * Totais do recorte filtrado na lista de municípios (estado/região).
 * `porMil` é a taxa agregada real (soma / soma), nunca a média das taxas
 * individuais. `pctEscopo` só quando o recorte é subconjunto do escopo.
 */
export interface ResumoMunicipiosEstado {
  municipios: number;
  populacao: number;
  frota: number;
  porMil: number | null;
  pctEscopo: number | null;
}

/** Soma frota, população e taxas do recorte filtrado de municípios. */
export function resumirMunicipiosEstado(
  lista: readonly MunicipioLugar[],
  frotaTotalEscopo: number,
  totalMunicipiosEscopo: number,
): ResumoMunicipiosEstado {
  let populacao = 0;
  let frota = 0;
  for (const m of lista) {
    if (m.populacao > 0) populacao += m.populacao;
    frota += m.total;
  }
  const porMil = populacao > 0 ? (frota / populacao) * 1000 : null;
  const pctEscopo =
    lista.length > 0 &&
    lista.length < totalMunicipiosEscopo &&
    frotaTotalEscopo > 0
      ? (frota / frotaTotalEscopo) * 100
      : null;
  return {
    municipios: lista.length,
    populacao,
    frota,
    porMil,
    pctEscopo,
  };
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo CSV.
 * Vazio quando a consulta está em branco. Ex.: `"São José"` → `"sao-jose"`.
 */
export function slugBuscaMunicipiosEstado(
  consulta: string,
  maxLen = 40,
): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/**
 * Conteúdo da célula Município nas tabelas de `#/estado/<uf>` e
 * `#/regiao/<slug>`: `#N` da ordenação ativa + link + estrela compacta
 * (+ UF opcional, badge Capital e atalho Comparar com a capital).
 * Reutiliza `botaoFavorito` (`soIcone`); o listener global
 * `ligarBotoesFavorito` sincroniza cliques sem recarregar a página.
 */
export function htmlNomeMunicipioLugar(
  m: Pick<MunicipioLugar, "codigo" | "nome" | "uf">,
  posicao: number,
  opcoes: {
    mostrarUf?: boolean;
    armazem?: Parameters<typeof botaoFavorito>[1];
    /** Badge "Capital" + sem atalho de comparar. Default: detecta via CAPITAIS. */
    capital?: boolean;
    /** Href do atalho; omitido/null = sem link (capital ou sem mapa). */
    compararCapitalHref?: string | null;
  } = {},
): string {
  const ehCapital = opcoes.capital ?? ehCapitalMunicipioEstado(m.codigo, m.uf);
  const compararHref =
    opcoes.compararCapitalHref !== undefined
      ? opcoes.compararCapitalHref
      : ehCapital
        ? null
        : (atalhoCompararCapitalMunicipioEstado(m.codigo, m.uf)?.href ?? null);
  return (
    htmlPosicaoOficialRanking(posicao) +
    " " +
    `<a href="${esc(hashMunicipio(m.codigo, m.nome))}">${esc(m.nome)}</a> ` +
    botaoFavorito(m.codigo, opcoes.armazem, {
      nome: m.nome,
      uf: m.uf,
      soIcone: true,
    }) +
    (opcoes.mostrarUf ? ` <span class="busca-uf">${esc(m.uf)}</span>` : "") +
    (ehCapital ? ` ${htmlBadgeCapitalMunicipio()}` : "") +
    (compararHref ? ` ${htmlAtalhoCompararCapitalMunicipio(compararHref)}` : "")
  );
}

/**
 * Célula do valor principal com mini-barra proporcional (CSS pura).
 * `textoValor` já vem formatado/escapado.
 */
export function htmlCelulaValorMunicipioEstado(
  textoValor: string,
  larguraPct: number,
  dataRotulo?: string,
): string {
  const w = Number.isFinite(larguraPct)
    ? Math.min(100, Math.max(0, larguraPct))
    : 0;
  const rotulo = dataRotulo ? ` data-rotulo="${esc(dataRotulo)}"` : "";
  return (
    `<td class="num rm-valor-celula"${rotulo}>` +
    `<span class="rm-valor-num">${textoValor}</span>` +
    `<span class="rm-barra-inline" aria-hidden="true">` +
    `<span class="barra" style="width:${w.toFixed(1)}%"></span>` +
    `</span></td>`
  );
}

/** Formata o valor da coluna ativa para a célula com barra. */
export function textoValorOrdenacaoMunicipio(
  m: MunicipioLugar,
  ordem: OrdemMunicipiosEstado,
  crescimentos?: ReadonlyMap<string, number | null> | null,
): string {
  const coluna = ordem === "nome" ? "total" : ordem;
  if (coluna === "total") return formatarInteiro(m.total);
  if (coluna === "populacao")
    return m.populacao > 0 ? formatarInteiro(m.populacao) : "–";
  if (coluna === "porMil")
    return m.porMil === null ? "–" : formatarPorMil(m.porMil);
  if (coluna === "crescimento") {
    const g = crescimentos?.get(m.codigo);
    if (g === null || g === undefined) return "–";
    return formatarVariacaoPct(g);
  }
  return formatarInteiro(m.total);
}

/**
 * Célula da coluna Idade média (com mini-barra vs. o líder do recorte).
 * `idade` null → "–" sem barra (município sem ano informado).
 */
export function htmlCelulaIdadeMediaMunicipioEstado(
  idade: number | null | undefined,
  maxLider: number,
): string {
  const texto = formatarIdadeMediaMunicipioEstado(idade);
  if (idade === null || idade === undefined || !Number.isFinite(idade)) {
    return `<td class="num" data-rotulo="${esc(ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR)}">${texto}</td>`;
  }
  return htmlCelulaValorMunicipioEstado(
    texto,
    larguraBarraRanking(idade, maxLider),
    ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR,
  );
}

/**
 * Célula da coluna % elétricos (mini-barra vs. o líder). `pct` null → "–".
 */
export function htmlCelulaEletricosPctMunicipioEstado(
  pct: number | null | undefined,
  maxLider: number,
): string {
  const texto = formatarEletricosPctMunicipioEstado(pct);
  if (pct === null || pct === undefined || !Number.isFinite(pct)) {
    return `<td class="num" data-rotulo="${esc(ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR)}">${texto}</td>`;
  }
  return htmlCelulaValorMunicipioEstado(
    texto,
    larguraBarraRanking(pct, maxLider),
    ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR,
  );
}

/**
 * Célula da coluna % diesel (mini-barra vs. o líder). `pct` null → "–".
 */
export function htmlCelulaDieselPctMunicipioEstado(
  pct: number | null | undefined,
  maxLider: number,
): string {
  const texto = formatarDieselPctMunicipioEstado(pct);
  if (pct === null || pct === undefined || !Number.isFinite(pct)) {
    return `<td class="num" data-rotulo="${esc(ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR)}">${texto}</td>`;
  }
  return htmlCelulaValorMunicipioEstado(
    texto,
    larguraBarraRanking(pct, maxLider),
    ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR,
  );
}

/**
 * Célula da coluna % flex (mini-barra vs. o líder). `pct` null → "–".
 */
export function htmlCelulaFlexPctMunicipioEstado(
  pct: number | null | undefined,
  maxLider: number,
): string {
  const texto = formatarFlexPctMunicipioEstado(pct);
  if (pct === null || pct === undefined || !Number.isFinite(pct)) {
    return `<td class="num" data-rotulo="${esc(ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR)}">${texto}</td>`;
  }
  return htmlCelulaValorMunicipioEstado(
    texto,
    larguraBarraRanking(pct, maxLider),
    ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR,
  );
}

/**
 * Célula da coluna % gasolina (mini-barra vs. o líder). `pct` null → "–".
 */
export function htmlCelulaGasolinaPctMunicipioEstado(
  pct: number | null | undefined,
  maxLider: number,
): string {
  const texto = formatarGasolinaPctMunicipioEstado(pct);
  if (pct === null || pct === undefined || !Number.isFinite(pct)) {
    return `<td class="num" data-rotulo="${esc(ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR)}">${texto}</td>`;
  }
  return htmlCelulaValorMunicipioEstado(
    texto,
    larguraBarraRanking(pct, maxLider),
    ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR,
  );
}

/**
 * Célula da coluna % do tipo SENATRAN (mini-barra vs. o líder).
 * `rotuloColuna` dinâmico (`% de carros`, `% de motos`, …).
 * `pct` null → "–".
 */
export function htmlCelulaTipoPctMunicipioEstado(
  pct: number | null | undefined,
  maxLider: number,
  rotuloColuna: string,
): string {
  const texto = formatarTipoPctMunicipioEstado(pct);
  if (pct === null || pct === undefined || !Number.isFinite(pct)) {
    return `<td class="num" data-rotulo="${esc(rotuloColuna)}">${texto}</td>`;
  }
  return htmlCelulaValorMunicipioEstado(
    texto,
    larguraBarraRanking(pct, maxLider),
    rotuloColuna,
  );
}

/**
 * `aria-sort` das colunas quando um indicador especial (`idade-media` /
 * `eletricos-pct` / `diesel-pct` / `flex-pct` / `gasolina-pct` /
 * `tipo-pct`) está ativo: só a coluna do indicador carrega ascending /
 * descending; clássicas ficam `"none"`.
 */
export function ariaSortMunicipiosEstadoComIndicador(
  coluna: "nome" | "indicador" | "total" | "porMil" | "populacao",
  direcaoIndicador: DirecaoOrdUrl,
): AriaSort {
  if (coluna === "indicador") {
    return ariaSortDeDirecao(true, direcaoIndicador);
  }
  return "none";
}

/**
 * Linhas `<tr>` com coluna de indicador especial (mapa numérico) ativa
 * logo após o nome. Frota leva `data-rotulo` (cartão mobile); por mil /
 * população idem. No modo clássico (sem indicador) a frota continua sem
 * rótulo — valor principal ao lado do nome.
 */
export function htmlLinhasMunicipiosEstadoValorMapa(
  linhas: readonly MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  valores: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
  celulaValor: (valor: number | null | undefined, maxLider: number) => string,
): string {
  return linhas
    .map((m) => {
      const pos = posicoes.get(m.codigo) ?? 0;
      const valor = valores.get(m.codigo) ?? null;
      return (
        `<tr><th scope="row">${htmlNomeMunicipioLugar(m, pos, { mostrarUf })}</th>` +
        celulaValor(valor, maxLider) +
        `<td class="num" data-rotulo="${esc(ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR)}">${formatarInteiro(m.total)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${m.porMil === null ? FORMAT_VAZIO : formatarPorMil(m.porMil)}</td>` +
        `<td class="num" data-rotulo="População">${formatarInteiro(m.populacao)}</td>` +
        `</tr>`
      );
    })
    .join("");
}

/**
 * Linhas `<tr>` da tabela de municípios com coluna de idade média ativa
 * (logo após o nome). Usado pela página do estado e pelos testes de render.
 */
export function htmlLinhasMunicipiosEstadoIdadeMedia(
  linhas: readonly MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  idades: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
): string {
  return htmlLinhasMunicipiosEstadoValorMapa(
    linhas,
    posicoes,
    idades,
    maxLider,
    mostrarUf,
    htmlCelulaIdadeMediaMunicipioEstado,
  );
}

/**
 * Linhas `<tr>` com coluna `% de elétricos e híbridos` ativa.
 */
export function htmlLinhasMunicipiosEstadoEletricosPct(
  linhas: readonly MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  pcts: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
): string {
  return htmlLinhasMunicipiosEstadoValorMapa(
    linhas,
    posicoes,
    pcts,
    maxLider,
    mostrarUf,
    htmlCelulaEletricosPctMunicipioEstado,
  );
}

/**
 * Linhas `<tr>` com coluna `% de diesel` ativa.
 */
export function htmlLinhasMunicipiosEstadoDieselPct(
  linhas: readonly MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  pcts: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
): string {
  return htmlLinhasMunicipiosEstadoValorMapa(
    linhas,
    posicoes,
    pcts,
    maxLider,
    mostrarUf,
    htmlCelulaDieselPctMunicipioEstado,
  );
}

/**
 * Linhas `<tr>` com coluna `% de flex` ativa.
 */
export function htmlLinhasMunicipiosEstadoFlexPct(
  linhas: readonly MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  pcts: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
): string {
  return htmlLinhasMunicipiosEstadoValorMapa(
    linhas,
    posicoes,
    pcts,
    maxLider,
    mostrarUf,
    htmlCelulaFlexPctMunicipioEstado,
  );
}

/**
 * Linhas `<tr>` com coluna `% de gasolina` ativa.
 */
export function htmlLinhasMunicipiosEstadoGasolinaPct(
  linhas: readonly MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  pcts: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
): string {
  return htmlLinhasMunicipiosEstadoValorMapa(
    linhas,
    posicoes,
    pcts,
    maxLider,
    mostrarUf,
    htmlCelulaGasolinaPctMunicipioEstado,
  );
}

/**
 * Linhas `<tr>` com coluna `% de <tipo>` ativa (`tipo-pct`).
 * `rotuloColuna` dinâmico (`% de carros`, `% de motos`, …).
 */
export function htmlLinhasMunicipiosEstadoTipoPct(
  linhas: readonly MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  pcts: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
  rotuloColuna: string,
): string {
  return htmlLinhasMunicipiosEstadoValorMapa(
    linhas,
    posicoes,
    pcts,
    maxLider,
    mostrarUf,
    (valor, max) => htmlCelulaTipoPctMunicipioEstado(valor, max, rotuloColuna),
  );
}

/**
 * Nome do arquivo CSV da lista de municípios (estado ou região).
 * Com busca (`?q=`), acrescenta o slug no final (ex.: `…-pr-campinas.csv`).
 * Sem busca (omitida/vazia): comportamento idêntico ao anterior.
 */
export function nomeArquivoCsvMunicipiosEstado(
  escopo: EscopoCsvMunicipiosEstado,
  ufFiltro?: string | null,
  porte?: PorteMunicipio | null,
  somenteFavoritas?: boolean,
  busca = "",
): string {
  const sufixoPorte = porte ? `-${porte}` : "";
  const sufixoFav = somenteFavoritas ? "-favoritas" : "";
  const slugBusca = slugBuscaMunicipiosEstado(busca);
  const sufixoBusca = slugBusca ? `-${slugBusca}` : "";
  if (escopo.tipo === "estado")
    return (
      `quantos-carros-municipios-${escopo.uf.toLowerCase()}` +
      sufixoPorte +
      sufixoFav +
      sufixoBusca +
      ".csv"
    );
  const uf = (ufFiltro ?? "").trim().toLowerCase();
  return (
    `quantos-carros-municipios-regiao-${escopo.slug}` +
    (uf ? `-${uf}` : "") +
    sufixoPorte +
    sufixoFav +
    sufixoBusca +
    ".csv"
  );
}
