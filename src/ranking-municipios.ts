/**
 * Ranking de municípios: indicadores, filtros, ordenação e estado na URL.
 * Contas puras (+ HTML leve da célula Município). Polimento visual em
 * `ranking-municipios-moderno.css`.
 */

import "./ranking-municipios-moderno.css";
import { normalizar } from "./busca";
import { hashComparar } from "./comparar";
import { htmlPosicaoOficialRanking } from "./comparar-ranking-ux";
import type { Dados, Municipios } from "./dados";
import { botaoFavorito } from "./favoritos";
import { esc } from "./html";
import type { MapaDim } from "./dim-mapa";
import { decodificarDiferencas } from "./historico";
import type { TipoHistorico } from "./historico";
import { parseOrdUrl } from "./ordenacao-url";
import { REGIOES, regiaoDaUf, regiaoPorSlug } from "./regiao-estado";
import { hashMunicipio, slugNome } from "./rotas";
import { slugTipo } from "./selecao";
import type { Tipo } from "./selecao";
import {
  COLUNAS_ORD_RANKING_MUNICIPIOS,
  type DirecaoOrdemMunicipios,
  ESTADO_PADRAO,
  type EstadoOrdemMunicipios,
  type EstadoRankingMunicipios,
  INDICADORES_COM_TIPO,
  type IndicadorMunicipios,
  MAX_BUSCA_RANKING_MUNICIPIOS,
  ORDEM_MUNICIPIOS_PADRAO,
  ORD_RANKING_MUNICIPIOS_PADRAO,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
  direcaoInicialOrdemMunicipios,
  direcaoPadraoOrdMunicipios,
  ehColunaOrdemMunicipios,
  estadoOrdemDeDirecaoMunicipios,
  hashRankingMunicipios,
  normalizarOrdemMunicipios,
  reconciliarRegiaoUf,
  reconciliarTipoIndicador,
} from "./ranking-municipios-estado";
import { lerPorteQuery, municipioNoPorte } from "./ranking-porte";
import {
  textoOrientacaoRanking,
  type CriterioOrientacaoRanking,
} from "./ranking-chrome";
export {
  type ColunaOrdemMunicipios,
  type DirecaoOrdemMunicipios,
  ESTADO_PADRAO,
  type EstadoOrdemMunicipios,
  type EstadoRankingMunicipios,
  INDICADORES_COM_TIPO,
  type IndicadorMunicipios,
  MAX_BUSCA_RANKING_MUNICIPIOS,
  ORDEM_MUNICIPIOS_PADRAO,
  ORDENS_RANKING_MUNICIPIOS,
  ORD_RANKING_MUNICIPIOS_PADRAO,
  type OrdemMunicipios,
  type PorteMunicipio,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
  direcaoInicialOrdemMunicipios,
  direcaoPadraoOrdMunicipios,
  ehColunaOrdemMunicipios,
  estadoOrdemDeDirecaoMunicipios,
  hashRankingMunicipios,
  normalizarOrdemMunicipios,
  proximaOrdemMunicipios,
  reconciliarRegiaoUf,
  reconciliarTipoIndicador,
  serializarOrdemMunicipios,
} from "./ranking-municipios-estado";

/** Duas ordenações descrevem o mesmo critério? */
export function ordensMunicipiosIguais(
  a: EstadoOrdemMunicipios,
  b: EstadoOrdemMunicipios,
): boolean {
  return a.coluna === b.coluna && a.crescente === b.crescente;
}

/**
 * Legado: serializa como `?ordem=` + `?dir=` (ainda lido em
 * {@link lerEstadoRankingMunicipios}). Preferir {@link serializarOrdemMunicipios}.
 */
export function serializarOrdemMunicipiosLegado(ordem: EstadoOrdemMunicipios): {
  ordem?: string;
  dir?: string;
} {
  const o = normalizarOrdemMunicipios(ordem);
  if (o.coluna === "valor" && !o.crescente) return {};
  if (o.coluna === "valor" && o.crescente) return { ordem: "asc" };
  const padrao = direcaoInicialOrdemMunicipios(o.coluna);
  const out: { ordem: string; dir?: string } = { ordem: o.coluna };
  if (o.crescente !== padrao) out.dir = o.crescente ? "asc" : "desc";
  return out;
}

/**
 * Colunas de tipo SENATRAN (sem TOTAL) para validar `?tipo=` na URL quando
 * a lista de `meta.tipos` ainda não está disponível (ex.: `lerRota`).
 */
export const COLUNAS_TIPO_SENATRAN: readonly string[] = [
  "AUTOMOVEL",
  "BONDE",
  "CAMINHAO",
  "CAMINHAO TRATOR",
  "CAMINHONETE",
  "CAMIONETA",
  "CHASSI PLATAF",
  "CICLOMOTOR",
  "MICRO-ONIBUS",
  "MOTOCICLETA",
  "MOTONETA",
  "ONIBUS",
  "QUADRICICLO",
  "REBOQUE",
  "SEMI-REBOQUE",
  "SIDE-CAR",
  "OUTROS",
  "TRATOR ESTEI",
  "TRATOR RODAS",
  "TRICICLO",
  "UTILITARIO",
];

/** Indicadores que só fazem sentido com a frota total (tipo TOTAL). */
export const INDICADORES_SO_TOTAL: readonly IndicadorMunicipios[] = [
  "automoveis-por-mil",
  "motocicletas-por-mil",
  "motos-pct",
  "crescimento",
  "eletricos",
  "eletricos-pct",
  "diesel-pct",
  "flex-pct",
  "gasolina-pct",
  "idade-media",
];

/** Filtro de região no select (mesma ordem do ranking de estados). */
export const FILTROS_REGIAO_MUNICIPIOS: readonly {
  slug: string | null;
  rotulo: string;
}[] = [
  { slug: null, rotulo: "Todas as regiões" },
  ...REGIOES.map((r) => ({ slug: r.slug, rotulo: r.nome })),
];

export interface InfoIndicador {
  chave: IndicadorMunicipios;
  rotulo: string;
  /** Cabeçalho da coluna do valor. */
  coluna: string;
  formato: "inteiro" | "por-mil" | "pct" | "pct-variacao" | "anos";
  /**
   * Arquivo extra que o indicador precisa.
   * `nacional` = `dim/meta.json` + `dim/nacional.json` (mesmo payload de `idade`).
   */
  extra: "historico" | "combustivel" | "idade" | "nacional" | null;
}

export const INDICADORES: readonly InfoIndicador[] = [
  {
    chave: "total",
    rotulo: "Total de veículos",
    coluna: "Veículos",
    formato: "inteiro",
    extra: null,
  },
  {
    chave: "por-mil",
    rotulo: "Veículos por 1.000 hab.",
    coluna: "Veículos por 1.000 hab.",
    formato: "por-mil",
    extra: null,
  },
  {
    chave: "automoveis-por-mil",
    rotulo: "Automóveis por 1.000 hab.",
    coluna: "Automóveis por 1.000 hab.",
    formato: "por-mil",
    extra: null,
  },
  {
    chave: "motocicletas-por-mil",
    rotulo: "Motocicletas por 1.000 hab.",
    coluna: "Motocicletas por 1.000 hab.",
    formato: "por-mil",
    extra: null,
  },
  {
    chave: "motos-pct",
    rotulo: "% de motocicletas na frota",
    coluna: "% de motos",
    formato: "pct",
    extra: null,
  },
  {
    chave: "crescimento",
    rotulo: "Crescimento 2013 → 2026 (%)",
    coluna: "Crescimento 2013 → 2026",
    formato: "pct-variacao",
    extra: "historico",
  },
  {
    chave: "eletricos",
    rotulo: "Elétricos e híbridos (% da frota)",
    coluna: "Elétricos e híbridos",
    formato: "pct",
    extra: "combustivel",
  },
  {
    chave: "eletricos-pct",
    rotulo: "% de elétricos e híbridos na frota",
    coluna: "% de elétricos e híbridos",
    formato: "pct",
    extra: "combustivel",
  },
  {
    chave: "diesel-pct",
    rotulo: "% de veículos a diesel na frota",
    coluna: "% de diesel",
    formato: "pct",
    extra: "combustivel",
  },
  {
    chave: "flex-pct",
    rotulo: "% de veículos flex na frota",
    coluna: "% de flex",
    formato: "pct",
    extra: "combustivel",
  },
  {
    chave: "gasolina-pct",
    rotulo: "% de veículos a gasolina na frota",
    coluna: "% de gasolina",
    formato: "pct",
    extra: "combustivel",
  },
];

/** Indicador `% da frota` (só com tipo ≠ TOTAL); fora de `INDICADORES` para não aparecer no ranking de estados. */
export const INDICADOR_TIPO_PCT: InfoIndicador = {
  chave: "tipo-pct",
  rotulo: "% da frota",
  coluna: "% da frota",
  formato: "pct",
  extra: null,
};

/**
 * Idade média da frota (anos) a partir de `ano_fabricacao` em `dim/nacional.json`.
 * Fora de `INDICADORES`: só no ranking de estados (não há a dimensão para
 * todos os municípios em `dim/mapa/`).
 */
export const INDICADOR_IDADE_MEDIA: InfoIndicador = {
  chave: "idade-media",
  rotulo: "Idade média da frota",
  coluna: "Idade média",
  formato: "anos",
  extra: "idade",
};

/**
 * % de veículos a diesel na frota a partir de `dim/mapa/combustivel.json`
 * (só slug `diesel`). Espelho do item em `INDICADORES` — reexportado pelos
 * estados. Alinhado a `/rankings/cidades-proporcao-diesel/` e
 * `/rankings/estados-proporcao-diesel/`.
 */
export const INDICADOR_DIESEL_PCT: InfoIndicador = {
  chave: "diesel-pct",
  rotulo: "% de veículos a diesel na frota",
  coluna: "% de diesel",
  formato: "pct",
  extra: "combustivel",
};

/**
 * % de veículos flex na frota a partir de `dim/mapa/combustivel.json`
 * (só slug `alcool-gasolina`). Espelho do item em `INDICADORES` — reexportado
 * pelos estados. Alinhado a `/rankings/cidades-proporcao-flex/` e
 * `/rankings/estados-proporcao-flex/`.
 */
export const INDICADOR_FLEX_PCT: InfoIndicador = {
  chave: "flex-pct",
  rotulo: "% de veículos flex na frota",
  coluna: "% de flex",
  formato: "pct",
  extra: "combustivel",
};

/**
 * % de veículos a gasolina pura na frota a partir de `dim/mapa/combustivel.json`
 * (só slug `gasolina`). Espelho do item em `INDICADORES` — reexportado pelos
 * estados. Alinhado a `/rankings/cidades-proporcao-gasolina/` e
 * `/rankings/estados-proporcao-gasolina/`. Flex (`alcool-gasolina`) e
 * misturas ficam de fora.
 */
export const INDICADOR_GASOLINA_PCT: InfoIndicador = {
  chave: "gasolina-pct",
  rotulo: "% de veículos a gasolina na frota",
  coluna: "% de gasolina",
  formato: "pct",
  extra: "combustivel",
};

export const FAIXAS_POPULACAO: readonly { minimo: number; rotulo: string }[] = [
  { minimo: 0, rotulo: "Todos os municípios" },
  { minimo: 10_000, rotulo: "≥ 10 mil hab." },
  { minimo: 50_000, rotulo: "≥ 50 mil hab." },
  { minimo: 100_000, rotulo: "≥ 100 mil hab." },
  { minimo: 500_000, rotulo: "≥ 500 mil hab." },
];

export {
  FAIXAS_PORTE,
  htmlSelectPorteRanking,
  lerPorteQuery,
  municipioNoPorte,
  porteDaPopulacao,
  recortePorteOuGeoAtivo,
  rotuloPorte,
} from "./ranking-porte";

/**
 * População mínima padrão dos presets (exceto frota total).
 * Usa a menor faixa de `FAIXAS_POPULACAO` (> 0) para o hash ir e voltar
 * intacto (`?pop=` só aceita mínimos da lista).
 */
export const POP_PRESET_RANKING = FAIXAS_POPULACAO[1]!.minimo;

/** Preset de um clique no ranking de municípios. */
export interface PresetRankingMunicipios {
  id: string;
  rotulo: string;
  indicador: IndicadorMunicipios;
  tipo: string;
  ordem: EstadoOrdemMunicipios;
  /** População mínima aplicada ao ativar o preset (quando `estado.porte === ""`). */
  pop: number;
}

/**
 * Combinações curadas de indicador/tipo/ordem/pop.
 * Puros — sem DOM; a UI só lê a lista e chama `presetRankingMunicipiosAtivo`
 * / `aplicarPresetRankingMunicipios`. O recorte geográfico, o porte e a
 * busca (`q`) ficam de fora do matching (preservados ao aplicar).
 */
export const PRESETS_RANKING_MUNICIPIOS: readonly PresetRankingMunicipios[] = [
  {
    id: "frota-total",
    rotulo: "Maior frota",
    indicador: "total",
    tipo: "TOTAL",
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
    pop: 0,
  },
  {
    id: "carros-por-mil",
    rotulo: "Carros / 1.000 hab.",
    indicador: "automoveis-por-mil",
    tipo: "TOTAL",
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
    pop: POP_PRESET_RANKING,
  },
  {
    id: "motos-pct",
    rotulo: "Motos (% da frota)",
    indicador: "motos-pct",
    tipo: "TOTAL",
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
    pop: POP_PRESET_RANKING,
  },
  {
    id: "caminhoes-pct",
    rotulo: "Caminhões (% da frota)",
    indicador: "tipo-pct",
    tipo: "CAMINHAO",
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
    pop: POP_PRESET_RANKING,
  },
  {
    id: "crescimento",
    rotulo: "Crescimento 2013–2026",
    indicador: "crescimento",
    tipo: "TOTAL",
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
    pop: POP_PRESET_RANKING,
  },
  {
    id: "eletricos",
    rotulo: "Elétricos e híbridos",
    indicador: "eletricos",
    tipo: "TOTAL",
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
    pop: POP_PRESET_RANKING,
  },
];

/**
 * Id do preset que casa com `indicador`, `tipo` e `ordem` do estado, ou
 * `null` se a combinação for customizada. Ignora `regiao`, `uf`, `porte` e
 * `pop` (o recorte geográfico / populacional fica de fora).
 */
export function presetRankingMunicipiosAtivo(
  estado: EstadoRankingMunicipios,
): string | null {
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  const ordem = normalizarOrdemMunicipios(estado.ordem);
  for (const p of PRESETS_RANKING_MUNICIPIOS) {
    if (
      p.indicador === indicador &&
      p.tipo === tipo &&
      ordensMunicipiosIguais(p.ordem, ordem)
    ) {
      return p.id;
    }
  }
  return null;
}

/**
 * Aplica o preset mantendo região, UF e porte. Com porte ativo, `pop` fica
 * 0 (o porte já restringe a faixa); sem porte, usa `preset.pop`.
 */
export function aplicarPresetRankingMunicipios(
  estado: EstadoRankingMunicipios,
  preset: PresetRankingMunicipios,
): EstadoRankingMunicipios {
  const { tipo, indicador } = reconciliarTipoIndicador(
    preset.tipo,
    preset.indicador,
  );
  return {
    ...estado,
    indicador,
    tipo,
    ordem: { ...preset.ordem },
    pop: estado.porte ? 0 : preset.pop,
  };
}

export function infoIndicador(chave: IndicadorMunicipios): InfoIndicador {
  if (chave === "tipo-pct") return INDICADOR_TIPO_PCT;
  if (chave === "idade-media") return INDICADOR_IDADE_MEDIA;
  return INDICADORES.find((i) => i.chave === chave) ?? INDICADORES[0]!;
}

/** Rótulo amigável da coluna SENATRAN (ex.: `"Caminhão"`); cai na própria coluna se não achar. */
export function rotuloTipo(tipo: string, tipos: readonly Tipo[] = []): string {
  if (tipo === "TOTAL") return "Total";
  return tipos.find((t) => t.coluna === tipo)?.rotulo ?? tipo;
}

/**
 * Indicadores disponíveis no select conforme o tipo.
 * Com tipo específico: só total, por-mil e % da frota (rótulos dinâmicos).
 */
export function indicadoresParaTipo(
  tipo: string,
  tipos: readonly Tipo[] = [],
): InfoIndicador[] {
  if (tipo === "TOTAL") return [...INDICADORES];
  const nome = rotuloTipo(tipo, tipos);
  return [
    {
      chave: "total",
      rotulo: nome,
      coluna: nome,
      formato: "inteiro",
      extra: null,
    },
    {
      chave: "por-mil",
      rotulo: nome + " por 1.000 hab.",
      coluna: nome + " por 1.000 hab.",
      formato: "por-mil",
      extra: null,
    },
    {
      chave: "tipo-pct",
      rotulo: "% de " + nome + " na frota",
      coluna: "% de " + nome,
      formato: "pct",
      extra: null,
    },
  ];
}

/** Info do indicador com rótulos dinâmicos quando `tipo !== "TOTAL"`. */
export function infoIndicadorEstado(
  estado: Pick<EstadoRankingMunicipios, "indicador" | "tipo">,
  tipos: readonly Tipo[] = [],
): InfoIndicador {
  if (estado.tipo === "TOTAL") return infoIndicador(estado.indicador);
  const dyn = indicadoresParaTipo(estado.tipo, tipos).find(
    (i) => i.chave === estado.indicador,
  );
  return dyn ?? infoIndicador(estado.indicador);
}

/**
 * Resolve o slug `?tipo=` para a coluna SENATRAN. Inválido / ausente → `"TOTAL"`.
 * Aceita lista opcional de tipos (meta); senão usa as colunas SENATRAN conhecidas.
 */
export function resolverTipoColuna(
  slug: string | null | undefined,
  tipos?: readonly Tipo[],
): string {
  if (!slug) return "TOTAL";
  const s = slug.toLowerCase();
  if (s === "total") return "TOTAL";
  const colunas = tipos?.map((t) => t.coluna) ?? [
    "TOTAL",
    ...COLUNAS_TIPO_SENATRAN,
  ];
  return colunas.find((c) => slugTipo(c) === s) ?? "TOTAL";
}

/**
 * Ao trocar o tipo na UI: tipo específico com indicador fixo cai para `total`
 * (em vez de descartar o tipo escolhido).
 */
export function aoMudarTipo(
  tipo: string,
  indicadorAtual: IndicadorMunicipios,
): Pick<EstadoRankingMunicipios, "tipo" | "indicador"> {
  if (tipo === "TOTAL") {
    if (indicadorAtual === "tipo-pct")
      return { tipo: "TOTAL", indicador: "total" };
    return { tipo: "TOTAL", indicador: indicadorAtual };
  }
  if (!(INDICADORES_COM_TIPO as readonly string[]).includes(indicadorAtual))
    return { tipo, indicador: "total" };
  return { tipo, indicador: indicadorAtual };
}

/** Ao trocar o indicador na UI: indicador fixo zera o tipo para TOTAL. */
export function aoMudarIndicador(
  indicador: IndicadorMunicipios,
  tipoAtual: string,
): Pick<EstadoRankingMunicipios, "tipo" | "indicador"> {
  return reconciliarTipoIndicador(tipoAtual, indicador);
}

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * O hash é a aba Municípios do ranking? Aceita "#/ranking/municipios" e
 * "#/rankings/municipios". Ignora query (`?uf=`, `?q=`, …).
 */
export function ehRotaRankingMunicipios(hash: string): boolean {
  return /^#\/rankings?\/municipios\/?$/i.test(partesHash(hash)[0]);
}

/** Lê o estado da aba Municípios a partir do hash; valores inválidos voltam ao padrão. */
export function lerEstadoRankingMunicipios(
  hash: string,
  ufsValidas?: readonly string[],
  tipos?: readonly Tipo[],
): EstadoRankingMunicipios {
  const e: EstadoRankingMunicipios = { ...ESTADO_PADRAO };
  if (!ehRotaRankingMunicipios(hash)) return e;
  const p = new URLSearchParams(partesHash(hash)[1]);
  const ind = p.get("indicador");
  let indicador: IndicadorMunicipios = ESTADO_PADRAO.indicador;
  if (ind === "tipo-pct" || INDICADORES.some((i) => i.chave === ind))
    indicador = ind as IndicadorMunicipios;
  const tipo = resolverTipoColuna(p.get("tipo"), tipos);
  Object.assign(e, reconciliarTipoIndicador(tipo, indicador));
  const ufRaw = p.get("uf")?.toUpperCase() ?? "";
  const uf =
    /^[A-Z]{2}$/.test(ufRaw) && (!ufsValidas || ufsValidas.includes(ufRaw))
      ? ufRaw
      : null;
  const reg = p.get("regiao")?.toLowerCase() ?? "";
  const regiao = regiaoPorSlug(reg)?.slug ?? null;
  Object.assign(e, reconciliarRegiaoUf(regiao, uf));
  const pop = Number(p.get("pop"));
  if (FAIXAS_POPULACAO.some((f) => f.minimo === pop && pop > 0)) e.pop = pop;
  e.porte = lerPorteQuery(p.get("porte"));
  const ordRaw = p.get("ord");
  if (ordRaw !== null && ordRaw.trim() !== "") {
    // Canônico: `?ord=coluna` / `?ord=coluna-asc|desc`.
    const lido = parseOrdUrl(
      ordRaw,
      COLUNAS_ORD_RANKING_MUNICIPIOS,
      ORD_RANKING_MUNICIPIOS_PADRAO,
      direcaoPadraoOrdMunicipios,
    );
    e.ordem = {
      coluna: lido.coluna,
      crescente: lido.direcao === "asc",
    };
  } else {
    // Legado: `?ordem=asc|desc` ou `?ordem=<coluna>` + `?dir=`.
    const ordemRaw = p.get("ordem") ?? "";
    const dir = p.get("dir");
    if (ordemRaw === "asc" || ordemRaw === "desc") {
      e.ordem = estadoOrdemDeDirecaoMunicipios(ordemRaw);
      if (dir === "asc" || dir === "desc") {
        e.ordem = { ...e.ordem, crescente: dir === "asc" };
      }
    } else if (ehColunaOrdemMunicipios(ordemRaw)) {
      e.ordem = {
        coluna: ordemRaw,
        crescente:
          dir === "asc"
            ? true
            : dir === "desc"
              ? false
              : direcaoInicialOrdemMunicipios(ordemRaw),
      };
    }
  }
  e.q = (p.get("q") ?? "").trim().slice(0, MAX_BUSCA_RANKING_MUNICIPIOS);
  return e;
}

/**
 * Atualiza o hash de `#/ranking/municipios` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 */
export function sincronizarUrlRankingMunicipios(
  e: EstadoRankingMunicipios,
  deps: {
    hashAtual: string;
    replaceState: (data: unknown, unused: string, url: string) => void;
  } = {
    hashAtual: typeof location !== "undefined" ? location.hash : "",
    replaceState: (data, unused, url) => {
      history.replaceState(data, unused, url);
    },
  },
): string {
  const novo = hashRankingMunicipios(e);
  if (novo !== deps.hashAtual) deps.replaceState(null, "", novo);
  return novo;
}

/**
 * Hash do ranking de municípios filtrado por tipo SENATRAN e recorte geográfico.
 * Com `uf` definida, `regiao` fica `null` (URL canônica).
 */
export function hrefRankingTipoVeiculo(
  coluna: string,
  escopo: { regiao?: string | null; uf?: string | null } = {},
): string {
  const uf = escopo.uf ?? null;
  return hashRankingMunicipios({
    ...ESTADO_PADRAO,
    indicador: "total",
    tipo: coluna,
    regiao: uf ? null : (escopo.regiao ?? null),
    uf,
  });
}

/**
 * Escopo geográfico do link tipo de veículo → ranking de municípios.
 * Município usa o estado (`nivel: "estado"`) para situar a cidade na UF.
 */
export type EscopoTipoRanking =
  | { nivel: "brasil" }
  | { nivel: "regiao"; slug: string; nome: string }
  | { nivel: "estado"; uf: string; nome: string };

/** Hash do ranking já filtrado por tipo SENATRAN e escopo. */
export function hashTipoRankingMunicipios(
  coluna: string,
  escopo: EscopoTipoRanking,
): string {
  if (escopo.nivel === "regiao")
    return hrefRankingTipoVeiculo(coluna, { regiao: escopo.slug });
  if (escopo.nivel === "estado")
    return hrefRankingTipoVeiculo(coluna, { uf: escopo.uf.toUpperCase() });
  return hrefRankingTipoVeiculo(coluna);
}

/** `title` acessível do link (ex.: "Ver ranking de municípios por Caminhão no Paraná"). */
export function tituloLinkTipoRanking(
  rotuloTipoVeiculo: string,
  escopo: EscopoTipoRanking,
): string {
  const onde =
    escopo.nivel === "brasil"
      ? "no Brasil"
      : escopo.nivel === "regiao"
        ? `na Região ${escopo.nome}`
        : `no ${escopo.nome}`;
  return `Ver ranking de municípios por ${rotuloTipoVeiculo} ${onde}`;
}

/**
 * Célula `<th scope="row">` com link limpo para o ranking filtrado.
 * O rodapé Total continua sem link (não use esta função nele).
 */
export function thTipoRankingMunicipios(
  coluna: string,
  rotulo: string,
  escopo: EscopoTipoRanking,
): string {
  const href = hashTipoRankingMunicipios(coluna, escopo);
  const title = tituloLinkTipoRanking(rotulo, escopo);
  return `<th scope="row"><a href="${esc(href)}" class="tabela-posicao-link" title="${esc(title)}">${esc(rotulo)}</a></th>`;
}

export interface LinhaRankingMunicipio {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number;
  /** Valor do indicador; null quando não pode ser calculado. */
  valor: number | null;
  /**
   * Posição no ranking completo (1-based). Mantida ao filtrar por busca /
   * favoritas — a linha filtrada continua mostrando o `#N` real.
   */
  posicao: number;
}

/** Wrapper da célula Município (posição + nome + favorito). */
export const CLASSE_CELULA_MUNICIPIO_RANKING = "rmm-mun";

/** Link do nome do município na tabela do ranking. */
export const CLASSE_NOME_MUNICIPIO_RANKING = "rmm-mun-nome";

/**
 * Conteúdo da célula Município: posição + link + estrela compacta.
 * Reutiliza `botaoFavorito` (`soIcone`); o listener global
 * `ligarBotoesFavorito` sincroniza cliques sem recarregar a página.
 */
export function htmlNomeMunicipioRanking(
  l: Pick<LinhaRankingMunicipio, "codigo" | "nome" | "uf">,
  posicao: number,
  armazem?: Parameters<typeof botaoFavorito>[1],
): string {
  return (
    `<span class="${CLASSE_CELULA_MUNICIPIO_RANKING}">` +
    htmlPosicaoOficialRanking(posicao) +
    ` <a class="${CLASSE_NOME_MUNICIPIO_RANKING}" href="` +
    esc(hashMunicipio(l.codigo, l.nome)) +
    '">' +
    esc(l.nome) +
    "</a> " +
    botaoFavorito(l.codigo, armazem, {
      nome: l.nome,
      uf: l.uf,
      soIcone: true,
    }) +
    `</span>`
  );
}

export interface OpcoesFiltroRanking {
  /** Texto livre; acentos e maiúsculas são ignorados. Vazio = sem filtro de nome. */
  consulta?: string;
  /** Se true, só linhas cujo código está em `favoritas`. */
  somenteFavoritas?: boolean;
  /** Códigos IBGE favoritos; usado só quando `somenteFavoritas` é true. */
  favoritas?: ReadonlySet<string>;
}

/**
 * Filtra linhas já ranqueadas sem reordenar nem renumerar `posicao`.
 * A consulta casa com o nome (ex.: "são paulo") e, se houver mais de um
 * termo, com nome+UF (ex.: "campina pb" acha Campina Grande–PB /
 * "sao jose sc").
 */
export function filtrarLinhasRanking(
  linhas: readonly LinhaRankingMunicipio[],
  opcoes: OpcoesFiltroRanking = {},
): LinhaRankingMunicipio[] {
  const q = normalizar(opcoes.consulta ?? "");
  const soFav = !!opcoes.somenteFavoritas;
  const favs = opcoes.favoritas;
  if (!q && !soFav) return [...linhas];
  const tokens = q ? q.split(" ").filter(Boolean) : [];
  return linhas.filter((l) => {
    if (soFav && !(favs?.has(l.codigo) ?? false)) return false;
    if (!q) return true;
    const alvo = normalizar(l.nome + " " + l.uf);
    if (alvo.includes(q)) return true;
    // "campina pb" não é substring de "campina grande pb", mas cada token está lá.
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
}

/**
 * Atalho Comparar top 2/3 cidades na ordem já recebida (filtro `?q=` +
 * ordenação `aria-sort`). Precisa de pelo menos 2 linhas; com 0 ou 1 devolve
 * `null` (ocultar o link).
 */
export function atalhoCompararTopMunicipiosRanking(
  linhas: readonly Pick<LinhaRankingMunicipio, "codigo">[],
): { href: string; rotulo: string } | null {
  const codigos: string[] = [];
  for (const l of linhas) {
    const c = l.codigo.trim();
    if (!c || codigos.includes(c)) continue;
    codigos.push(c);
    if (codigos.length >= 3) break;
  }
  if (codigos.length < 2) return null;
  return {
    href: hashComparar(codigos),
    rotulo: rotuloCompararTopMunicipiosRanking(codigos.length),
  };
}

/** Rótulo: "Comparar top 3 cidades" ou "Comparar top 2 cidades". */
export function rotuloCompararTopMunicipiosRanking(n: number): string {
  return n >= 3 ? "Comparar top 3 cidades" : "Comparar top 2 cidades";
}

/** Mínimo de municípios para "Cidade aleatória" no ranking. */
export const MIN_CIDADE_ALEATORIA_RANKING = 1;

/** Mínimo de municípios distintos para "Sortear duelo" no ranking. */
export const MIN_DUELO_RANKING_MUNICIPIOS = 2;

function clamparRngRankingMunicipios(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceRankingMunicipios(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngRankingMunicipios(rng) * n));
}

/**
 * Municípios elegíveis ao sorteio: código IBGE não vazio, sem duplicatas
 * (preserva a primeira ocorrência / ordem do recorte filtrado).
 */
export function municipiosElegiveisSorteioRanking(
  linhas: readonly Pick<LinhaRankingMunicipio, "codigo" | "nome">[],
): Pick<LinhaRankingMunicipio, "codigo" | "nome">[] {
  const out: Pick<LinhaRankingMunicipio, "codigo" | "nome">[] = [];
  const vistos = new Set<string>();
  for (const l of linhas) {
    const codigo = (l.codigo ?? "").trim();
    if (!codigo || vistos.has(codigo)) continue;
    vistos.add(codigo);
    out.push({ codigo, nome: l.nome });
  }
  return out;
}

/**
 * Sorteia um município do recorte filtrado atual e devolve
 * `#/municipio/<ibge>` (com slug quando o nome é conhecido).
 * `null` se o recorte estiver vazio.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearMunicipioRanking(
  linhas: readonly Pick<LinhaRankingMunicipio, "codigo" | "nome">[],
  rng: () => number = Math.random,
): string | null {
  const elegiveis = municipiosElegiveisSorteioRanking(linhas);
  if (elegiveis.length < MIN_CIDADE_ALEATORIA_RANKING) return null;
  const i = escolherIndiceRankingMunicipios(elegiveis.length, rng);
  const escolhido = elegiveis[i];
  if (!escolhido) return null;
  return hashMunicipio(escolhido.codigo, escolhido.nome);
}

/**
 * Sorteia 2 municípios distintos do recorte filtrado atual e devolve
 * `#/comparar?cidades=<ibge1>,<ibge2>`. `null` se houver menos de
 * {@link MIN_DUELO_RANKING_MUNICIPIOS} elegíveis.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearDueloMunicipiosRanking(
  linhas: readonly Pick<LinhaRankingMunicipio, "codigo" | "nome">[],
  rng: () => number = Math.random,
): string | null {
  const elegiveis = municipiosElegiveisSorteioRanking(linhas);
  if (elegiveis.length < MIN_DUELO_RANKING_MUNICIPIOS) return null;

  const i = escolherIndiceRankingMunicipios(elegiveis.length, rng);
  const primeiro = elegiveis[i]!;
  const resto = elegiveis.filter((_, j) => j !== i);
  const j = escolherIndiceRankingMunicipios(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashComparar([primeiro.codigo, segundo.codigo]);
}

/** Só exibe "Cidade aleatória" com pelo menos 1 município no recorte. */
export function temMunicipiosParaCidadeAleatoriaRanking(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_CIDADE_ALEATORIA_RANKING;
}

/** Só exibe "Sortear duelo" com pelo menos 2 municípios distintos. */
export function temMunicipiosParaDueloRanking(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_DUELO_RANKING_MUNICIPIOS;
}

/**
 * Botão discreto "Cidade aleatória" (estilo Copiar link).
 * Devolve string vazia se o recorte filtrado tiver menos de 1 município.
 */
export function botaoCidadeAleatoriaRanking(
  linhas: readonly Pick<LinhaRankingMunicipio, "codigo" | "nome">[],
): string {
  const qtd = municipiosElegiveisSorteioRanking(linhas).length;
  if (!temMunicipiosParaCidadeAleatoriaRanking(qtd)) return "";
  const tip = "Abrir um município aleatório deste recorte";
  return (
    `<button type="button" class="copiar-link" data-rm-cidade-aleatoria ` +
    `title="${esc(tip)}" aria-label="Cidade aleatória">Cidade aleatória</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 municípios distintos no recorte.
 * Inclui `data-sortear-duelo` para o atalho de teclado `s`.
 */
export function botaoSortearDueloMunicipiosRanking(
  linhas: readonly Pick<LinhaRankingMunicipio, "codigo" | "nome">[],
): string {
  const qtd = municipiosElegiveisSorteioRanking(linhas).length;
  if (!temMunicipiosParaDueloRanking(qtd)) return "";
  const tip = "Sortear dois municípios distintos deste recorte para comparar";
  const aria = "Sortear duelo entre duas cidades";
  return (
    `<button type="button" class="copiar-link" data-rm-sortear-duelo ` +
    `data-sortear-duelo title="${esc(tip)}" aria-label="${esc(aria)}">` +
    `Sortear duelo</button>`
  );
}

/**
 * Contagem ao vivo do ranking de municípios.
 * Com filtro ativo: `"Mostrando X de Y municípios"`; sem matches: mensagem clara;
 * sem filtro: paginação `"Mostrando A de B municípios"`.
 */
export function textoContagemRankingMunicipios(
  mostradas: number,
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhum município corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "município" : "municípios";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  const rotulo = filtrados === 1 ? "município" : "municípios";
  return `Mostrando ${n(Math.min(mostradas, filtrados))} de ${n(filtrados)} ${rotulo}`;
}

/**
 * Totais do recorte filtrado (municípios visíveis na tabela).
 * `porMil` é a taxa agregada real (soma / soma), nunca a média das taxas
 * individuais. `pctFrotaBrasil` só quando o recorte é subconjunto do Brasil.
 */
export interface ResumoRecorteRanking {
  municipios: number;
  populacao: number;
  frotaTotal: number;
  frotaTipo: number;
  porMil: number | null;
  pctFrota: number | null;
  pctFrotaBrasil: number | null;
}

/** Soma frota, população e taxas do recorte filtrado. */
export function resumirLinhasRanking(
  linhas: readonly LinhaRankingMunicipio[],
  dados: Dados,
  tipoColuna: string,
): ResumoRecorteRanking {
  const cTotal = coluna(dados, "TOTAL");
  const cTipo = tipoColuna === "TOTAL" ? cTotal : coluna(dados, tipoColuna);
  let populacao = 0;
  let frotaTotal = 0;
  let frotaTipo = 0;
  for (const l of linhas) {
    if (l.populacao > 0) populacao += l.populacao;
    frotaTotal += l.total;
    if (tipoColuna !== "TOTAL")
      frotaTipo += dados.frota.municipios[l.codigo]?.[cTipo] ?? 0;
  }
  if (tipoColuna === "TOTAL") frotaTipo = frotaTotal;
  const porMil = populacao > 0 ? (frotaTipo / populacao) * 1000 : null;
  const pctFrota =
    tipoColuna !== "TOTAL" && frotaTotal > 0
      ? (frotaTipo / frotaTotal) * 100
      : null;
  const totalMunicipiosBrasil = Object.keys(dados.municipios).length;
  let pctFrotaBrasil: number | null = null;
  if (linhas.length > 0 && linhas.length < totalMunicipiosBrasil) {
    let totalBrasil = 0;
    for (const codigo of Object.keys(dados.municipios))
      totalBrasil += dados.frota.municipios[codigo]?.[cTotal] ?? 0;
    if (totalBrasil > 0) pctFrotaBrasil = (frotaTotal / totalBrasil) * 100;
  }
  return {
    municipios: linhas.length,
    populacao,
    frotaTotal,
    frotaTipo,
    porMil,
    pctFrota,
    pctFrotaBrasil,
  };
}

export interface ExtrasRanking {
  /** Série histórica do total, só para o indicador de crescimento. */
  historico?: TipoHistorico | null;
  /** Combustível por município e slugs (`eletricos`, `eletricos-pct`, `diesel-pct`, `flex-pct`, `gasolina-pct`). */
  combustivel?: { mapa: MapaDim; categorias: readonly string[] } | null;
}

function coluna(dados: Dados, nome: string): number {
  const i = dados.frota.colunas.indexOf(nome);
  if (i < 0) throw new Error("Coluna inexistente na frota: " + nome);
  return i;
}

/** Crescimento (%) do total entre o primeiro e o último recorte, por código; null se não dá para calcular. */
export function crescimentoPorCodigo(
  hist: TipoHistorico,
): Map<string, number | null> {
  const out = new Map<string, number | null>();
  hist.municipios.forEach((codigo, i) => {
    const serie = decodificarDiferencas(hist.v[i] ?? []);
    const de = serie[0];
    const para = serie[serie.length - 1];
    out.set(
      String(codigo),
      de === null ||
        de === undefined ||
        para === null ||
        para === undefined ||
        de <= 0
        ? null
        : ((para - de) / de) * 100,
    );
  });
  return out;
}

/** Participação (%) de elétricos e híbridos na frota do município, por código. */
export function eletricosPorCodigo(
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_ELETRICOS.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria de elétricos e híbridos encontrada");
  const out = new Map<string, number | null>();
  mapa.municipios.forEach((codigo, i) => {
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const eletricos = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    out.set(String(codigo), total > 0 ? (eletricos / total) * 100 : null);
  });
  return out;
}

/**
 * Participação (%) de veículos a diesel na frota do município, por código.
 * Mesmo critério de `/rankings/cidades-proporcao-diesel/` e do ranking de
 * estados (`SLUGS_DIESEL` / slug `diesel` sobre o total de combustível).
 */
export function dieselPorCodigo(
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_DIESEL.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria diesel encontrada (slug diesel)");
  const out = new Map<string, number | null>();
  mapa.municipios.forEach((codigo, i) => {
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const diesel = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    out.set(String(codigo), total > 0 ? (diesel / total) * 100 : null);
  });
  return out;
}

/**
 * Participação (%) de veículos flex na frota do município, por código.
 * Mesmo critério de `/rankings/cidades-proporcao-flex/` e do ranking de
 * estados (`SLUGS_FLEX` / slug `alcool-gasolina` sobre o total de combustível).
 */
export function flexPorCodigo(
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_FLEX.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria flex encontrada (slug alcool-gasolina)");
  const out = new Map<string, number | null>();
  mapa.municipios.forEach((codigo, i) => {
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const flex = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    out.set(String(codigo), total > 0 ? (flex / total) * 100 : null);
  });
  return out;
}

/**
 * Participação (%) de veículos a gasolina pura na frota do município, por
 * código. Mesmo critério de `/rankings/cidades-proporcao-gasolina/` e do
 * ranking de estados (`SLUGS_GASOLINA` / slug `gasolina` sobre o total de
 * combustível). Flex (`alcool-gasolina`) e misturas ficam de fora.
 */
export function gasolinaPorCodigo(
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_GASOLINA.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria gasolina encontrada (slug gasolina)");
  const out = new Map<string, number | null>();
  mapa.municipios.forEach((codigo, i) => {
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const gasolina = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    out.set(String(codigo), total > 0 ? (gasolina / total) * 100 : null);
  });
  return out;
}

function valoresDoIndicador(
  dados: Dados,
  indicador: IndicadorMunicipios,
  tipo: string,
  extras: ExtrasRanking,
): (codigo: string) => number | null {
  const f = dados.frota.municipios;
  const colunaTipo = tipo === "TOTAL" ? "TOTAL" : tipo;
  const porMil = (nome: string) => {
    const c = coluna(dados, nome);
    return (codigo: string) => {
      const pop = dados.municipios[codigo]?.populacao ?? 0;
      const v = f[codigo]?.[c];
      return pop > 0 && typeof v === "number" ? (v / pop) * 1000 : null;
    };
  };
  switch (indicador) {
    case "total": {
      const c = coluna(dados, colunaTipo);
      return (codigo) => f[codigo]?.[c] ?? null;
    }
    case "por-mil":
      return porMil(colunaTipo);
    case "tipo-pct": {
      const cTotal = coluna(dados, "TOTAL");
      const cTipo = coluna(dados, colunaTipo);
      return (codigo) => {
        const linha = f[codigo];
        const total = linha?.[cTotal];
        const v = linha?.[cTipo];
        return typeof total === "number" && total > 0 && typeof v === "number"
          ? (v / total) * 100
          : null;
      };
    }
    case "automoveis-por-mil":
      return porMil("AUTOMOVEL");
    case "motocicletas-por-mil":
      return porMil("MOTOCICLETA");
    case "motos-pct": {
      const cTotal = coluna(dados, "TOTAL");
      const cMotos = coluna(dados, "MOTOCICLETA");
      return (codigo) => {
        const linha = f[codigo];
        const total = linha?.[cTotal];
        const motos = linha?.[cMotos];
        return typeof total === "number" &&
          total > 0 &&
          typeof motos === "number"
          ? (motos / total) * 100
          : null;
      };
    }
    case "crescimento": {
      if (!extras.historico) throw new Error("Série histórica não carregada");
      const m = crescimentoPorCodigo(extras.historico);
      return (codigo) => m.get(codigo) ?? null;
    }
    case "eletricos":
    case "eletricos-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = eletricosPorCodigo(
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (codigo) => m.get(codigo) ?? null;
    }
    case "diesel-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = dieselPorCodigo(
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (codigo) => m.get(codigo) ?? null;
    }
    case "flex-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = flexPorCodigo(
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (codigo) => m.get(codigo) ?? null;
    }
    case "gasolina-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = gasolinaPorCodigo(
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (codigo) => m.get(codigo) ?? null;
    }
    case "idade-media":
      // Só no ranking de estados (`dim/nacional.json` por UF).
      return () => null;
  }
}

export interface ResultadoRanking {
  /** Linhas com valor, já filtradas e ordenadas. */
  linhas: LinhaRankingMunicipio[];
  /** Municípios que passaram nos filtros mas não têm valor para o indicador. */
  semValor: LinhaRankingMunicipio[];
}

/** Monta o ranking de todos os municípios para o estado escolhido. */
export function montarRankingMunicipios(
  dados: Dados,
  estado: EstadoRankingMunicipios,
  extras: ExtrasRanking = {},
): ResultadoRanking {
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  const valor = valoresDoIndicador(dados, indicador, tipo, extras);
  const cTotal = coluna(dados, "TOTAL");
  const linhas: LinhaRankingMunicipio[] = [];
  const semValor: LinhaRankingMunicipio[] = [];
  const municipios: Municipios = dados.municipios;
  const ufsRegiao =
    !estado.uf && estado.regiao
      ? new Set(regiaoPorSlug(estado.regiao)?.ufs ?? [])
      : null;
  for (const [codigo, m] of Object.entries(municipios)) {
    if (estado.uf && m.uf !== estado.uf) continue;
    if (ufsRegiao && !ufsRegiao.has(m.uf)) continue;
    if (estado.pop > 0 && m.populacao < estado.pop) continue;
    if (!municipioNoPorte(m.populacao, estado.porte)) continue;
    const l: LinhaRankingMunicipio = {
      codigo,
      nome: m.nome,
      uf: m.uf,
      populacao: m.populacao,
      total: dados.frota.municipios[codigo]?.[cTotal] ?? 0,
      valor: valor(codigo),
      posicao: 0,
    };
    (l.valor === null ? semValor : linhas).push(l);
  }
  const ordenadas = ordenarLinhasRankingMunicipios(linhas, estado.ordem);
  ordenadas.forEach((l, i) => {
    l.posicao = i + 1;
  });
  semValor.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { linhas: ordenadas, semValor };
}

/**
 * Ordena linhas do ranking por qualquer coluna. Nulls ficam no fim.
 * Desempate: valor desc, depois nome A–Z, depois código IBGE.
 * Não muta a lista original.
 */
export function ordenarLinhasRankingMunicipios(
  linhas: readonly LinhaRankingMunicipio[],
  ordem: EstadoOrdemMunicipios | DirecaoOrdemMunicipios | string,
): LinhaRankingMunicipio[] {
  const { coluna, crescente } = normalizarOrdemMunicipios(ordem);
  const desempate = (a: LinhaRankingMunicipio, b: LinhaRankingMunicipio) => {
    const va = a.valor;
    const vb = b.valor;
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va !== null && vb !== null && va !== vb) return vb - va;
    return (
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR")
    );
  };
  const valorTexto = (l: LinhaRankingMunicipio): string => {
    if (coluna === "municipio") return l.nome;
    return l.uf;
  };
  const valorNum = (l: LinhaRankingMunicipio): number | null => {
    if (coluna === "valor") return l.valor;
    if (coluna === "total") return l.total;
    if (coluna === "populacao") return l.populacao;
    return null;
  };
  return [...linhas].sort((a, b) => {
    if (coluna === "municipio" || coluna === "uf") {
      const c = valorTexto(a).localeCompare(valorTexto(b), "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const va = valorNum(a);
    const vb = valorNum(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    const primario = crescente
      ? (va as number) - (vb as number)
      : (vb as number) - (va as number);
    return primario || desempate(a, b);
  });
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo CSV.
 * Vazio quando a consulta está em branco. Ex.: `"São José"` → `"sao-jose"`.
 */
export function slugBuscaRankingMunicipios(
  consulta: string,
  maxLen = 40,
): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/** Região efetiva para o UI: explícita, ou a da UF quando só a UF está na URL. */
export function regiaoEfetiva(e: EstadoRankingMunicipios): string | null {
  if (e.uf) return regiaoDaUf(e.uf)?.slug ?? null;
  return e.regiao && regiaoPorSlug(e.regiao) ? e.regiao : null;
}

/** Rótulo do escopo (Brasil, região ou estado) para título e resumo. */
export function rotuloEscopo(
  e: EstadoRankingMunicipios,
  ufs: Record<string, string>,
): string {
  if (e.uf) return ufs[e.uf] ?? e.uf;
  if (e.regiao) return regiaoPorSlug(e.regiao)?.nome ?? e.regiao;
  return "Brasil";
}

/**
 * Critério da orientação "Agora: …" a partir do estado do ranking de
 * municípios. `asc` só quando a coluna do indicador está crescente
 * (`ord=valor-asc`); outras colunas não mudam mais/menos.
 */
export function criterioOrientacaoMunicipios(
  e: Pick<
    EstadoRankingMunicipios,
    "indicador" | "tipo" | "ordem" | "uf" | "regiao" | "porte"
  >,
): CriterioOrientacaoRanking {
  const ordem = normalizarOrdemMunicipios(e.ordem);
  return {
    indicador: e.indicador,
    tipo: e.tipo,
    asc: ordem.coluna === "valor" && ordem.crescente,
    uf: e.uf,
    regiao: e.regiao,
    porte: e.porte || undefined,
  };
}

/** Texto "Agora: …" das abas Cidades, fiel ao critério ativo. */
export function textoOrientacaoMunicipios(
  e: Pick<
    EstadoRankingMunicipios,
    "indicador" | "tipo" | "ordem" | "uf" | "regiao" | "porte"
  >,
): string {
  return textoOrientacaoRanking("municipios", criterioOrientacaoMunicipios(e));
}

/** Abas do ranking — reexport do chrome compartilhado (Estados | Cidades | Marcas | Modelos). */
export {
  abasRanking,
  type AbaRankingAtiva,
  type CriterioOrientacaoRanking,
  fraseCriterioOrientacaoRanking,
  hashAbaRankingMM,
  sujeitoOrientacaoRanking,
  textoOrientacaoRanking,
} from "./ranking-chrome";
