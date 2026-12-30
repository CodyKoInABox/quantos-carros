/**
 * Estado e URL do ranking de municípios: tipos, padrões, reconciliação e
 * hashRankingMunicipios. Módulo leve, usado pela ponte Mapa → Ranking no
 * chunk inicial; ranking-municipios.ts reexporta tudo.
 * Polimento visual: `ranking-municipios-moderno.css` (side-effect).
 */

import "./ranking-municipios-moderno.css";
import {
  aplicarOrdEmParams,
  formatarOrdUrl,
  type DirecaoOrdUrl,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import { regiaoPorSlug } from "./regiao-estado-base";
import { slugTipo } from "./selecao";

/**
 * Classe-raiz do polimento tipográfico / divulgação progressiva do ranking
 * de municípios (chrome + tabela). Usada pela UI e pelos testes de CSS.
 */
export const CLASSE_RANKING_MUNICIPIOS_MODERNO = "rmm-chrome";

export type IndicadorMunicipios =
  | "total"
  | "por-mil"
  | "automoveis-por-mil"
  | "motocicletas-por-mil"
  | "motos-pct"
  | "crescimento"
  | "eletricos"
  | "eletricos-pct"
  | "diesel-pct"
  | "flex-pct"
  | "gasolina-pct"
  | "idade-media"
  | "tipo-pct";

/**
 * Direção legada de `?ordem=asc|desc` (ainda lida; a escrita canônica usa
 * `?ord=`). Preferir {@link EstadoOrdemMunicipios} / colunas clicáveis.
 */
export type DirecaoOrdemMunicipios = "desc" | "asc";

/** @deprecated Use {@link DirecaoOrdemMunicipios} ou {@link EstadoOrdemMunicipios}. */
export type OrdemMunicipios = DirecaoOrdemMunicipios;

/** Colunas ordenáveis da tabela de `#/ranking/municipios`. */
export type ColunaOrdemMunicipios =
  "municipio" | "uf" | "valor" | "total" | "populacao";

export type EstadoOrdemMunicipios = {
  coluna: ColunaOrdemMunicipios;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_RANKING_MUNICIPIOS: {
  valor: ColunaOrdemMunicipios;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "valor", rotulo: "Indicador", crescente: false },
  { valor: "total", rotulo: "Veículos", crescente: false },
  { valor: "populacao", rotulo: "População", crescente: false },
  { valor: "municipio", rotulo: "Município (A–Z)", crescente: true },
  { valor: "uf", rotulo: "UF (A–Z)", crescente: true },
];

/** Padrão da tabela: indicador decrescente (maiores primeiro). */
export const ORDEM_MUNICIPIOS_PADRAO: EstadoOrdemMunicipios = {
  coluna: "valor",
  crescente: false,
};

/** Colunas válidas para `?ord=` (mesma lista do seletor/cabeçalhos). */
export const COLUNAS_ORD_RANKING_MUNICIPIOS: readonly ColunaOrdemMunicipios[] =
  ["municipio", "uf", "valor", "total", "populacao"];

/** Direção padrão da coluna no formato `asc`/`desc` (para `ordenacao-url`). */
export function direcaoPadraoOrdMunicipios(
  coluna: ColunaOrdemMunicipios,
): DirecaoOrdUrl {
  return direcaoInicialOrdemMunicipios(coluna) ? "asc" : "desc";
}

/** Ordenação padrão em `?ord=` (omitido na URL). */
export const ORD_RANKING_MUNICIPIOS_PADRAO: EstadoOrdUrl<ColunaOrdemMunicipios> =
  {
    coluna: "valor",
    direcao: "desc",
  };

export function ehColunaOrdemMunicipios(v: string): v is ColunaOrdemMunicipios {
  return ORDENS_RANKING_MUNICIPIOS.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; texto: A–Z). */
export function direcaoInicialOrdemMunicipios(
  coluna: ColunaOrdemMunicipios,
): boolean {
  return (
    ORDENS_RANKING_MUNICIPIOS.find((o) => o.valor === coluna)?.crescente ??
    false
  );
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemMunicipios(
  atual: EstadoOrdemMunicipios,
  clicada: ColunaOrdemMunicipios,
): EstadoOrdemMunicipios {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemMunicipios(clicada),
  };
}

/** Converte o legado `asc` / `desc` para o estado de colunas (indicador). */
export function estadoOrdemDeDirecaoMunicipios(
  dir: DirecaoOrdemMunicipios,
): EstadoOrdemMunicipios {
  return { coluna: "valor", crescente: dir === "asc" };
}

/**
 * Aceita estado de colunas, direção legada (`asc`/`desc`) ou nome de coluna
 * (com direção padrão). Valores inválidos caem no padrão.
 */
export function normalizarOrdemMunicipios(
  ordem: EstadoOrdemMunicipios | DirecaoOrdemMunicipios | string,
): EstadoOrdemMunicipios {
  if (typeof ordem === "object" && ordem && "coluna" in ordem) {
    return ehColunaOrdemMunicipios(ordem.coluna)
      ? { coluna: ordem.coluna, crescente: !!ordem.crescente }
      : { ...ORDEM_MUNICIPIOS_PADRAO };
  }
  if (ordem === "asc" || ordem === "desc") {
    return estadoOrdemDeDirecaoMunicipios(ordem);
  }
  if (ehColunaOrdemMunicipios(ordem)) {
    return {
      coluna: ordem,
      crescente: direcaoInicialOrdemMunicipios(ordem),
    };
  }
  return { ...ORDEM_MUNICIPIOS_PADRAO };
}

/**
 * Faixa populacional (porte) do município. `""` = todos os portes.
 * Municípios sem população válida (`pop <= 0`) não entram nas faixas numéricas.
 */
export type PorteMunicipio =
  "" | "ate-20k" | "20k-100k" | "100k-500k" | "acima-500k";

export interface EstadoRankingMunicipios {
  indicador: IndicadorMunicipios;
  /**
   * Coluna SENATRAN (ex.: `"TOTAL"`, `"CAMINHAO"`). Padrão `"TOTAL"`.
   * Na URL: `&tipo=<slug>` em minúsculas (como no mapa); omitido quando TOTAL.
   */
  tipo: string;
  /** Slug da região ou null; omitido na URL quando `uf` está definida. */
  regiao: string | null;
  /** Sigla da UF ou null para todo o Brasil / toda a região. */
  uf: string | null;
  /** População mínima (0 = todos). */
  pop: number;
  /** Porte (faixa populacional); `""` = todos. */
  porte: PorteMunicipio;
  ordem: EstadoOrdemMunicipios;
  /**
   * Busca textual instantânea da tabela (`?q=`). Omitida na URL quando vazia
   * após trim. Favoritas continuam só locais.
   */
  q: string;
}

/** Limite da busca textual na URL (mesmo teto de destaques / ranking MM). */
export const MAX_BUSCA_RANKING_MUNICIPIOS = 80;

/** Com tipo específico: total, por 1.000 hab. e % da frota. */
export const INDICADORES_COM_TIPO: readonly IndicadorMunicipios[] = [
  "total",
  "por-mil",
  "tipo-pct",
];

export const ESTADO_PADRAO: EstadoRankingMunicipios = {
  indicador: "total",
  tipo: "TOTAL",
  regiao: null,
  uf: null,
  pop: 0,
  porte: "",
  ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
  q: "",
};

/**
 * Combustíveis elétricos e híbridos, o mesmo grupo "Elétricos e híbridos" usado
 * no perfil da frota da página da cidade. Diesel/elétrico fica no grupo diesel.
 */
export const SLUGS_ELETRICOS: readonly string[] = [
  "gasolina-eletrico",
  "eletrico-fonte-externa",
  "gasolina-alcool-eletrico",
  "hibrido-plug-in",
  "hibrido",
  "eletrico",
  "eletrico-fonte-interna",
  "etanol-eletrico",
  "hibrido-gas-natural-veicular",
];

/**
 * Categoria Diesel pura SENATRAN (`slug === "diesel"`, bruto `DIESEL`).
 * Mesmo critério de Destaques, do grupo Diesel do comparador e das páginas
 * estáticas `estados-proporcao-diesel` / `cidades-proporcao-diesel`.
 * Misturas (`diesel-eletrico`, `diesel-gas-natural-*`) ficam de fora.
 */
export const SLUGS_DIESEL: readonly string[] = ["diesel"];

/**
 * Categoria flex pura SENATRAN (`slug === "alcool-gasolina"`, bruto
 * `ALCOOL/GASOLINA`, rótulo "Álcool / Gasolina (flex)").
 * Mesmo critério de Destaques, do grupo Flex do comparador e das páginas
 * estáticas `estados-proporcao-flex` / `cidades-proporcao-flex`.
 * Misturas (`gasolina-alcool-gas-natural`, `gasolina-alcool-eletrico`)
 * ficam de fora.
 */
export const SLUGS_FLEX: readonly string[] = ["alcool-gasolina"];

/**
 * Categoria gasolina pura SENATRAN (`slug === "gasolina"`, bruto
 * `GASOLINA`, rótulo "Gasolina").
 * Mesmo critério de Destaques, do grupo Gasolina do comparador e das
 * páginas estáticas `estados-proporcao-gasolina` /
 * `cidades-proporcao-gasolina`. Flex (`alcool-gasolina`) e misturas
 * (`gasolina-gas-natural-veicular`, `gasolina-eletrico`, …) ficam de fora.
 */
export const SLUGS_GASOLINA: readonly string[] = ["gasolina"];

/**
 * Evita estados impossíveis tipo×indicador.
 * - `tipo-pct` sem tipo específico → `total`.
 * - Tipo específico + indicador fixo (crescimento, elétricos, motos…) → tipo volta a TOTAL
 *   (o indicador fixo prevalece, como ao escolher esse indicador na UI).
 */
export function reconciliarTipoIndicador(
  tipo: string,
  indicador: IndicadorMunicipios,
): Pick<EstadoRankingMunicipios, "tipo" | "indicador"> {
  if (indicador === "tipo-pct" && tipo === "TOTAL")
    return { tipo: "TOTAL", indicador: "total" };
  if (
    tipo !== "TOTAL" &&
    !(INDICADORES_COM_TIPO as readonly string[]).includes(indicador)
  )
    return { tipo: "TOTAL", indicador };
  return { tipo, indicador };
}

/**
 * UF é o filtro mais específico: se houver UF válida, `regiao` fica null
 * (URL canônica sem `regiao` redundante). Sem UF, aceita o slug da região.
 */
export function reconciliarRegiaoUf(
  regiao: string | null,
  uf: string | null,
): Pick<EstadoRankingMunicipios, "regiao" | "uf"> {
  if (uf) return { uf, regiao: null };
  if (regiao && regiaoPorSlug(regiao)) return { uf: null, regiao };
  return { uf: null, regiao: null };
}

/**
 * Serializa a ordenação ativa para o valor de `?ord=` (via `formatarOrdUrl`).
 * Devolve `null` no padrão (a URL omite o parâmetro).
 */
export function serializarOrdemMunicipios(
  ordem: EstadoOrdemMunicipios,
): string | null {
  const o = normalizarOrdemMunicipios(ordem);
  return formatarOrdUrl(
    {
      coluna: o.coluna,
      direcao: o.crescente ? "asc" : "desc",
    },
    ORD_RANKING_MUNICIPIOS_PADRAO,
    direcaoPadraoOrdMunicipios,
  );
}

/** Hash da aba Municípios; só escreve o que difere do padrão (`?ord=` omitido). */
export function hashRankingMunicipios(e: EstadoRankingMunicipios): string {
  const { regiao, uf } = reconciliarRegiaoUf(e.regiao, e.uf);
  const { tipo, indicador } = reconciliarTipoIndicador(e.tipo, e.indicador);
  const p = new URLSearchParams();
  if (tipo !== ESTADO_PADRAO.tipo) p.set("tipo", slugTipo(tipo));
  if (indicador !== ESTADO_PADRAO.indicador) p.set("indicador", indicador);
  if (uf) p.set("uf", uf.toLowerCase());
  else if (regiao) p.set("regiao", regiao);
  if (e.pop > 0) p.set("pop", String(e.pop));
  if (e.porte) p.set("porte", e.porte);
  aplicarOrdEmParams(p, serializarOrdemMunicipios(e.ordem));
  const busca = e.q.trim().slice(0, MAX_BUSCA_RANKING_MUNICIPIOS);
  if (busca) p.set("q", busca);
  const qs = p.toString().replace(/\+/g, "%20");
  return "#/ranking/municipios" + (qs ? "?" + qs : "");
}
