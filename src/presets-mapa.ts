/**
 * Presets de um clique no mapa: combinações curadas de tipo, métrica, dimensão
 * e período. Puros — sem DOM; a UI só lê PRESETS_MAPA e chama presetAtivo().
 */

import { MES_COMPARAR_CRESCIMENTO } from "./destaques";
import { mesmoPeriodo, PERIODO_ATUAL } from "./linha-tempo";
import type { Periodo } from "./linha-tempo";
import type { Selecao } from "./selecao";

/** Estado que um preset fixa (o recorte geográfico / foco fica de fora). */
export interface EstadoPresetMapa {
  selecao: Selecao;
  periodo: Periodo;
}

export interface PresetMapa {
  id: string;
  /** Texto do chip. */
  rotulo: string;
  selecao: Selecao;
  periodo: Periodo;
}

/**
 * Primeiro recorte da série histórica (`meses[0]` em historico/meta.json).
 * Reaproveita a constante já usada pelos Destaques.
 */
export const MES_CRESCIMENTO_PRESET = MES_COMPARAR_CRESCIMENTO;

/** Categoria de combustível do mapa para o preset "Elétricos e híbridos". */
export const SLUG_ELETRICO_PRESET = "eletrico";

/** Categoria de combustível do mapa para o preset "Diesel (% da frota)". */
export const SLUG_DIESEL_PRESET = "diesel";

/**
 * Primeira faixa de alta potência (200+ cv) em `dim/meta.json` → `potencia`.
 * Mesmo alvo do link “Ver no mapa” dos Destaques (`201-300`).
 */
export const SLUG_ALTA_POTENCIA_PRESET = "201-300";

/**
 * Faixa "Acima de 500 cv" em `dim/meta.json` → `potencia` (`acima-500`).
 */
export const SLUG_ACIMA_500_PRESET = "acima-500";

/**
 * Faixa "301 a 500 cv" em `dim/meta.json` → `potencia` (`301-500`).
 */
export const SLUG_301_500_PRESET = "301-500";

/**
 * Faixa "151 a 200 cv" em `dim/meta.json` → `potencia` (`151-200`).
 */
export const SLUG_151_200_PRESET = "151-200";

/**
 * Faixa "126 a 150 cv" em `dim/meta.json` → `potencia` (`126-150`).
 */
export const SLUG_126_150_PRESET = "126-150";

/**
 * Faixa "101 a 125 cv" em `dim/meta.json` → `potencia` (`101-125`).
 */
export const SLUG_101_125_PRESET = "101-125";

/**
 * Faixa "76 a 100 cv" em `dim/meta.json` → `potencia` (`76-100`).
 */
export const SLUG_76_100_PRESET = "76-100";

/**
 * Faixa "51 a 75 cv" em `dim/meta.json` → `potencia` (`51-75`).
 */
export const SLUG_51_75_PRESET = "51-75";

/**
 * Faixa "21 a 50 cv" em `dim/meta.json` → `potencia` (`21-50`).
 */
export const SLUG_21_50_PRESET = "21-50";

/**
 * Faixa "Até 20 cv" em `dim/meta.json` → `potencia` (`ate-20`).
 */
export const SLUG_ATE_20_PRESET = "ate-20";

/**
 * Categoria flex pura em `dim/meta.json` → `combustivel` (`alcool-gasolina`).
 * Mesmo alvo do cartão “Mais veículos flex (%)” dos Destaques.
 */
export const SLUG_FLEX_PRESET = "alcool-gasolina";

/**
 * Categoria gasolina pura em `dim/meta.json` → `combustivel` (`gasolina`).
 * Mesmo alvo do cartão “Mais veículos a gasolina (%)” dos Destaques.
 */
export const SLUG_GASOLINA_PRESET = "gasolina";

/**
 * Categoria álcool/etanol pura em `dim/meta.json` → `combustivel` (`alcool`).
 * Mesmo alvo do cartão “Mais veículos a etanol (%)” dos Destaques.
 */
export const SLUG_ETANOL_PRESET = "alcool";

/**
 * Gás natural veicular (GNV) puro em `dim/meta.json` → `combustivel`.
 * Mesmo alvo do cartão “Mais veículos a GNV (%)” dos Destaques.
 */
export const SLUG_GNV_PRESET = "gas-natural-veicular";

/**
 * Alienação fiduciária em `dim/meta.json` → `restricao`.
 * Mesmo alvo do cartão “Mais veículos financiados …” dos Destaques.
 */
export const SLUG_FINANCIADOS_PRESET = "alienacao-fiduciaria";

/**
 * Veículos de coleção (placa preta) em `dim/meta.json` → `especie` (`colecao`).
 * Mesmo alvo do cartão “Mais veículos de coleção …” dos Destaques.
 */
export const SLUG_COLECAO_PRESET = "colecao";

/**
 * Espécie carga em `dim/meta.json` → `especie` (`carga`).
 */
export const SLUG_CARGA_PRESET = "carga";

/**
 * Espécie misto em `dim/meta.json` → `especie` (`misto`).
 */
export const SLUG_MISTOS_PRESET = "misto";

/**
 * Espécie tração em `dim/meta.json` → `especie` (`tracao`).
 */
export const SLUG_TRACAO_PRESET = "tracao";

/**
 * Espécie especial em `dim/meta.json` → `especie` (`especial`).
 */
export const SLUG_ESPECIAIS_PRESET = "especial";

/**
 * Espécie corrida em `dim/meta.json` → `especie` (`corrida`).
 */
export const SLUG_CORRIDA_PRESET = "corrida";

/**
 * Espécie passageiro em `dim/meta.json` → `especie` (`passageiro`).
 */
export const SLUG_PASSAGEIRO_PRESET = "passageiro";

/**
 * Categoria "5 ou mais eixos" em `dim/meta.json` → `eixos` (`5-ou-mais`).
 */
export const SLUG_5_OU_MAIS_EIXOS_PRESET = "5-ou-mais";

/**
 * Categoria "4 eixos" em `dim/meta.json` → `eixos` (`4`).
 */
export const SLUG_4_EIXOS_PRESET = "4";

/**
 * Categoria "3 eixos" em `dim/meta.json` → `eixos` (`3`).
 */
export const SLUG_3_EIXOS_PRESET = "3";

/**
 * Categoria "2 eixos" em `dim/meta.json` → `eixos` (`2`).
 */
export const SLUG_2_EIXOS_PRESET = "2";

/**
 * Categoria "1 eixo" em `dim/meta.json` → `eixos` (`1`).
 */
export const SLUG_1_EIXO_PRESET = "1";

/**
 * Categoria híbrida gasolina/elétrico em `dim/meta.json` → `combustivel`
 * (`gasolina-eletrico`, “Gasolina / Elétrico (híbrido)”).
 * Mesmo alvo do cartão “Mais veículos híbridos gasolina/elétrico (%)” dos Destaques.
 */
export const SLUG_GASOLINA_ELETRICO_PRESET = "gasolina-eletrico";

/**
 * Categoria híbrida flex em `dim/meta.json` → `combustivel`
 * (`gasolina-alcool-eletrico`, “Gasolina / Álcool / Elétrico (híbrido flex)”).
 * Mesmo alvo do cartão “Mais veículos híbridos flex (%)” dos Destaques.
 */
export const SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET = "gasolina-alcool-eletrico";

/**
 * Categoria híbrida plug-in em `dim/meta.json` → `combustivel`
 * (`hibrido-plug-in`, “Híbrido plug-in”).
 * Mesmo alvo do cartão “Mais veículos híbridos plug-in (%)” dos Destaques.
 */
export const SLUG_HIBRIDO_PLUG_IN_PRESET = "hibrido-plug-in";

/**
 * Categoria flex + GNV em `dim/meta.json` → `combustivel`
 * (`gasolina-alcool-gas-natural`, “Gasolina / Álcool / Gás natural (flex + GNV)”).
 * Mesmo alvo do cartão “Mais veículos flex + GNV (%)” dos Destaques.
 */
export const SLUG_FLEX_GNV_PRESET = "gasolina-alcool-gas-natural";

/**
 * Categoria gasolina + GNV em `dim/meta.json` → `combustivel`
 * (`gasolina-gas-natural-veicular`, “Gasolina / Gás natural veicular (GNV)”).
 * Mesmo alvo do cartão “Mais veículos gasolina + GNV (%)” dos Destaques.
 */
export const SLUG_GASOLINA_GNV_PRESET = "gasolina-gas-natural-veicular";

/**
 * Categoria híbrido em `dim/meta.json` → `combustivel`
 * (`hibrido`, “Híbrido”).
 * Mesmo alvo do cartão “Mais veículos híbridos (%)” dos Destaques.
 */
export const SLUG_HIBRIDO_PRESET = "hibrido";

/**
 * Categoria híbrido diesel/elétrico em `dim/meta.json` → `combustivel`
 * (`diesel-eletrico`, “Diesel / Elétrico (híbrido)”).
 * Mesmo alvo do cartão “Mais veículos híbridos diesel/elétrico (%)” dos Destaques.
 */
export const SLUG_DIESEL_ELETRICO_PRESET = "diesel-eletrico";

/**
 * Categoria álcool + GNV em `dim/meta.json` → `combustivel`
 * (`alcool-gas-natural-veicular`, “Álcool / Gás natural veicular (GNV)”).
 * Mesmo alvo do cartão “Mais veículos álcool + GNV (%)” dos Destaques.
 */
export const SLUG_ALCOOL_GNV_PRESET = "alcool-gas-natural-veicular";

/**
 * Categoria elétrico (fonte externa) em `dim/meta.json` → `combustivel`
 * (`eletrico-fonte-externa`, “Elétrico (fonte externa)”).
 * Mesmo alvo do cartão “Mais veículos elétricos (fonte externa) (%)” dos Destaques.
 */
export const SLUG_ELETRICO_FONTE_EXTERNA_PRESET = "eletrico-fonte-externa";

/**
 * Categoria elétrico (fonte interna) em `dim/meta.json` → `combustivel`
 * (`eletrico-fonte-interna`, “Elétrico (fonte interna)”).
 * Mesmo alvo do cartão “Mais veículos elétricos (fonte interna) (%)” dos Destaques.
 */
export const SLUG_ELETRICO_FONTE_INTERNA_PRESET = "eletrico-fonte-interna";

/**
 * Categoria gasolina / gás natural em `dim/meta.json` → `combustivel`
 * (`gasol-gas-natural-combustivel`, “Gasolina / Gás natural”).
 * Mesmo alvo do cartão “Mais veículos gasolina / gás natural (%)” dos Destaques.
 */
export const SLUG_GASOLINA_GAS_NATURAL_PRESET = "gasol-gas-natural-combustivel";

/**
 * Categoria gás metano em `dim/meta.json` → `combustivel`
 * (`gas-metano`, “Gás metano”).
 * Mesmo alvo do cartão “Mais veículos a gás metano (%)” dos Destaques.
 */
export const SLUG_GAS_METANO_PRESET = "gas-metano";

/**
 * Categoria álcool / gás natural em `dim/meta.json` → `combustivel`
 * (`alcool-gas-natural-combustivel`, “Álcool / Gás natural”).
 * Mesmo alvo do cartão “Mais veículos álcool / gás natural (%)” dos Destaques.
 */
export const SLUG_ALCOOL_GAS_NATURAL_PRESET = "alcool-gas-natural-combustivel";

/**
 * Categoria diesel + GNV em `dim/meta.json` → `combustivel`
 * (`diesel-gas-natural-veicular`, “Diesel / Gás natural veicular (GNV)”).
 * Mesmo alvo do cartão “Mais veículos diesel + GNV (%)” dos Destaques.
 */
export const SLUG_DIESEL_GNV_PRESET = "diesel-gas-natural-veicular";

/**
 * Categoria gasogênio em `dim/meta.json` → `combustivel`
 * (`gasogenio`, “Gasogênio”).
 * Mesmo alvo do cartão “Mais veículos a gasogênio (%)” dos Destaques.
 */
export const SLUG_GASOGENIO_PRESET = "gasogenio";

/**
 * Categoria gás natural liquefeito (GNL) em `dim/meta.json` → `combustivel`
 * (`gas-natural-liquefeito`, “Gás natural liquefeito (GNL)”).
 * Mesmo alvo do cartão “Mais veículos a GNL (%)” dos Destaques.
 */
export const SLUG_GNL_PRESET = "gas-natural-liquefeito";

/**
 * Categoria diesel / gás natural em `dim/meta.json` → `combustivel`
 * (`diesel-gas-natural-combustivel`, “Diesel / Gás natural”).
 * Mesmo alvo do cartão “Mais veículos diesel / gás natural (%)” dos Destaques.
 * Distinta de “Diesel / Gás natural veicular (GNV)” (`diesel-gas-natural-veicular`).
 */
export const SLUG_DIESEL_GAS_NATURAL_PRESET = "diesel-gas-natural-combustivel";

/**
 * Categoria célula de combustível em `dim/meta.json` → `combustivel`
 * (`celula-combustivel`, “Célula de combustível”).
 * Mesmo alvo do cartão “Mais veículos a célula de combustível (%)” dos Destaques.
 */
export const SLUG_CELULA_COMBUSTIVEL_PRESET = "celula-combustivel";

/**
 * Categoria etanol / elétrico em `dim/meta.json` → `combustivel`
 * (`etanol-eletrico`, “Etanol / Elétrico (híbrido)”).
 * Mesmo alvo do cartão “Mais veículos etanol / elétrico (%)” dos Destaques.
 * Distinta de “Álcool” (`alcool`) e de “Gasolina / Álcool / Elétrico”
 * (`gasolina-alcool-eletrico`).
 */
export const SLUG_ETANOL_ELETRICO_PRESET = "etanol-eletrico";

/**
 * Categoria híbrido + GNV em `dim/meta.json` → `combustivel`
 * (`hibrido-gas-natural-veicular`, “Híbrido / Gás natural veicular (GNV)”).
 * Mesmo alvo do cartão “Mais veículos híbrido + GNV (%)” dos Destaques.
 * Distinta de “Híbrido” (`hibrido`) e das demais misturas com GNV
 * (`gasolina-gas-natural-veicular`, `gasolina-alcool-gas-natural`,
 * `alcool-gas-natural-veicular`, `diesel-gas-natural-veicular`).
 */
export const SLUG_HIBRIDO_GNV_PRESET = "hibrido-gas-natural-veicular";

/**
 * Restrição por roubo e furto em `dim/meta.json` → `restricao`.
 */
export const SLUG_ROUBO_FURTO_PRESET = "restricao-por-roubo-e-furto";

/**
 * Sem restrição em `dim/meta.json` → `restricao`.
 * Mesmo alvo do cartão “Mais veículos sem restrição …” dos Destaques.
 */
export const SLUG_SEM_RESTRICAO_PRESET = "sem-restricao";

/**
 * Restrição judicial em `dim/meta.json` → `restricao`.
 * Slug SENATRAN histórico: `restricao-judical` (sem “i”); rótulo “judicial”.
 * Mesmo alvo do cartão “Mais veículos com restrição judicial …” dos Destaques.
 */
export const SLUG_JUDICIAL_PRESET = "restricao-judical";

/**
 * Benefício tributário (restrição de beneficiário tributário) em
 * `dim/meta.json` → `restricao`.
 */
export const SLUG_BENEFICIO_TRIBUTARIO_PRESET =
  "restricao-beneficiario-tributario";

/**
 * Arrendamento (leasing) em `dim/meta.json` → `restricao` (`arrendamento`).
 */
export const SLUG_ARRENDAMENTO_PRESET = "arrendamento";

/**
 * Restrição administrativa em `dim/meta.json` → `restricao`
 * (`restricao-administrativa`).
 */
export const SLUG_ADMINISTRATIVA_PRESET = "restricao-administrativa";

/**
 * Reserva de domínio em `dim/meta.json` → `restricao`
 * (`reserva-de-dominio`).
 */
export const SLUG_RESERVA_DE_DOMINIO_PRESET = "reserva-de-dominio";

/**
 * Penhor em `dim/meta.json` → `restricao`
 * (`penhor`).
 */
export const SLUG_PENHOR_PRESET = "penhor";

/**
 * Baixa de alienação por ordem judicial em `dim/meta.json` → `restricao`
 * (`baixa-alienacao-por-ordem-judicial`).
 */
export const SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET =
  "baixa-alienacao-por-ordem-judicial";

/**
 * Cor branca em `dim/meta.json` → `cor` (`branca`).
 * Mesmo alvo do cartão “Mais veículos brancos (%)” dos Destaques.
 */
export const SLUG_BRANCOS_PRESET = "branca";

/**
 * Cor preta em `dim/meta.json` → `cor` (`preta`).
 */
export const SLUG_PRETOS_PRESET = "preta";

/**
 * Cor prata em `dim/meta.json` → `cor` (`prata`).
 */
export const SLUG_PRATA_PRESET = "prata";

/**
 * Cor vermelha em `dim/meta.json` → `cor` (`vermelha`).
 * Mesmo alvo do cartão “Mais veículos vermelhos (%)” dos Destaques.
 */
export const SLUG_VERMELHOS_PRESET = "vermelha";

/**
 * Cor cinza em `dim/meta.json` → `cor` (`cinza`).
 */
export const SLUG_CINZA_PRESET = "cinza";

/**
 * Cor azul em `dim/meta.json` → `cor` (`azul`).
 */
export const SLUG_AZUIS_PRESET = "azul";

/**
 * Cor verde em `dim/meta.json` → `cor` (`verde`).
 */
export const SLUG_VERDES_PRESET = "verde";

/**
 * Cor amarela em `dim/meta.json` → `cor` (`amarela`).
 */
export const SLUG_AMARELOS_PRESET = "amarela";

/**
 * Cor marrom em `dim/meta.json` → `cor` (`marrom`).
 */
export const SLUG_MARRONS_PRESET = "marrom";

/**
 * Cor laranja em `dim/meta.json` → `cor` (`laranja`).
 */
export const SLUG_LARANJAS_PRESET = "laranja";

/**
 * Cor bege em `dim/meta.json` → `cor` (`bege`).
 */
export const SLUG_BEGES_PRESET = "bege";

/**
 * Cor dourada em `dim/meta.json` → `cor` (`dourada`).
 */
export const SLUG_DOURADOS_PRESET = "dourada";

/**
 * Cor roxa em `dim/meta.json` → `cor` (`roxa`).
 */
export const SLUG_ROXOS_PRESET = "roxa";

/**
 * Cor rosa em `dim/meta.json` → `cor` (`rosa`).
 */
export const SLUG_ROSAS_PRESET = "rosa";

/**
 * Cor grená em `dim/meta.json` → `cor` (`grena`).
 */
export const SLUG_GRENA_PRESET = "grena";

/**
 * Cor fantasia em `dim/meta.json` → `cor` (`fantasia`).
 */
export const SLUG_FANTASIA_PRESET = "fantasia";

export const PRESETS_MAPA: readonly PresetMapa[] = [
  {
    id: "frota-total",
    rotulo: "Frota total",
    selecao: {
      tipo: "TOTAL",
      metrica: "total",
      veiculo: null,
      dimensao: null,
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "carros-por-mil",
    rotulo: "Carros / 1.000 hab.",
    selecao: {
      tipo: "AUTOMOVEL",
      metrica: "por1000",
      veiculo: null,
      dimensao: null,
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "motos-pct",
    rotulo: "Motos (% da frota)",
    selecao: {
      tipo: "MOTOCICLETA",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "caminhonetes-pct",
    rotulo: "Caminhonetes (% da frota)",
    selecao: {
      tipo: "CAMINHONETE",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "caminhoes-pct",
    rotulo: "Caminhões (% da frota)",
    selecao: {
      tipo: "CAMINHAO",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "onibus-pct",
    rotulo: "Ônibus (% da frota)",
    selecao: {
      tipo: "ONIBUS",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "crescimento",
    rotulo: "Crescimento 2013→2026",
    selecao: {
      tipo: "TOTAL",
      metrica: "total",
      veiculo: null,
      dimensao: null,
    },
    periodo: { modo: "crescimento", de: MES_CRESCIMENTO_PRESET },
  },
  {
    id: "eletricos",
    rotulo: "Elétricos e híbridos",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_ELETRICO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "diesel",
    rotulo: "Diesel (% da frota)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_DIESEL_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "alta-potencia",
    rotulo: "Alta potência (200+ cv)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_ALTA_POTENCIA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "acima-500",
    rotulo: "> 500 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_ACIMA_500_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "301-500",
    rotulo: "301–500 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_301_500_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "151-200",
    rotulo: "151–200 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_151_200_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "126-150",
    rotulo: "126–150 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_126_150_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "101-125",
    rotulo: "101–125 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_101_125_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "76-100",
    rotulo: "76–100 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_76_100_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "51-75",
    rotulo: "51–75 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_51_75_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "21-50",
    rotulo: "21–50 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_21_50_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "ate-20",
    rotulo: "Até 20 cv (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "potencia", valor: SLUG_ATE_20_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "flex",
    rotulo: "Flex (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_FLEX_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gasolina",
    rotulo: "Gasolina (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_GASOLINA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "etanol",
    rotulo: "Etanol (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_ETANOL_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gnv",
    rotulo: "GNV (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_GNV_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "financiados",
    rotulo: "Financiados (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_FINANCIADOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "colecao",
    rotulo: "Coleção (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_COLECAO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "roubo-furto",
    rotulo: "Roubo/furto (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_ROUBO_FURTO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "sem-restricao",
    rotulo: "Sem restrição (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_SEM_RESTRICAO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "judicial",
    rotulo: "Judicial (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_JUDICIAL_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "beneficio-tributario",
    rotulo: "Benefício tributário (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "restricao",
        valor: SLUG_BENEFICIO_TRIBUTARIO_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "leasing",
    rotulo: "Leasing (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_ARRENDAMENTO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "administrativa",
    rotulo: "Administrativa (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_ADMINISTRATIVA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "reserva-de-dominio",
    rotulo: "Reserva de domínio (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_RESERVA_DE_DOMINIO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "penhor",
    rotulo: "Penhor (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "restricao", valor: SLUG_PENHOR_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "baixa-alienacao-judicial",
    rotulo: "Baixa alienação judicial (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "restricao",
        valor: SLUG_BAIXA_ALIENACAO_JUDICIAL_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "brancos",
    rotulo: "Brancos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_BRANCOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "pretos",
    rotulo: "Pretos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_PRETOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "prata",
    rotulo: "Prata (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_PRATA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "vermelhos",
    rotulo: "Vermelhos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_VERMELHOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "cinza",
    rotulo: "Cinza (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_CINZA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "azuis",
    rotulo: "Azuis (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_AZUIS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "verdes",
    rotulo: "Verdes (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_VERDES_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "amarelos",
    rotulo: "Amarelos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_AMARELOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "marrons",
    rotulo: "Marrons (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_MARRONS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "laranjas",
    rotulo: "Laranjas (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_LARANJAS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "beges",
    rotulo: "Beges (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_BEGES_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "dourados",
    rotulo: "Dourados (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_DOURADOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "roxos",
    rotulo: "Roxos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_ROXOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "rosas",
    rotulo: "Rosas (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_ROSAS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "grena",
    rotulo: "Grená (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_GRENA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "fantasia",
    rotulo: "Fantasia (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "cor", valor: SLUG_FANTASIA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "carga",
    rotulo: "Carga (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_CARGA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "mistos",
    rotulo: "Mistos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_MISTOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "tracao",
    rotulo: "Tração (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_TRACAO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "especiais",
    rotulo: "Especiais (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_ESPECIAIS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "corrida",
    rotulo: "Corrida (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_CORRIDA_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "passageiros",
    rotulo: "Passageiros (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "especie", valor: SLUG_PASSAGEIRO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "eixos-5-ou-mais",
    rotulo: "5+ eixos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_5_OU_MAIS_EIXOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "eixos-4",
    rotulo: "4 eixos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_4_EIXOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "eixos-3",
    rotulo: "3 eixos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_3_EIXOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "eixos-2",
    rotulo: "2 eixos (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_2_EIXOS_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "eixos-1",
    rotulo: "1 eixo (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "eixos", valor: SLUG_1_EIXO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gasolina-eletrico",
    rotulo: "Híbrido gasolina/elétrico (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: SLUG_GASOLINA_ELETRICO_PRESET },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gasolina-alcool-eletrico",
    rotulo: "Híbrido flex (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOLINA_ALCOOL_ELETRICO_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "hibrido-plug-in",
    rotulo: "Híbrido plug-in (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_HIBRIDO_PLUG_IN_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gasolina-alcool-gas-natural",
    rotulo: "Flex + GNV (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_FLEX_GNV_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gasolina-gas-natural-veicular",
    rotulo: "Gasolina + GNV (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOLINA_GNV_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "hibrido",
    rotulo: "Híbrido (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_HIBRIDO_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "diesel-eletrico",
    rotulo: "Híbrido diesel/elétrico (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_DIESEL_ELETRICO_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "alcool-gnv",
    rotulo: "Álcool + GNV (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ALCOOL_GNV_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "eletrico-fonte-externa",
    rotulo: "Elétrico fonte externa (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ELETRICO_FONTE_EXTERNA_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "eletrico-fonte-interna",
    rotulo: "Elétrico fonte interna (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ELETRICO_FONTE_INTERNA_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gasolina-gas-natural",
    rotulo: "Gasolina / gás natural (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOLINA_GAS_NATURAL_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gas-metano",
    rotulo: "Gás metano (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GAS_METANO_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "alcool-gas-natural",
    rotulo: "Álcool / gás natural (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ALCOOL_GAS_NATURAL_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "diesel-gnv",
    rotulo: "Diesel + GNV (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_DIESEL_GNV_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gasogenio",
    rotulo: "Gasogênio (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GASOGENIO_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "gnl",
    rotulo: "GNL (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_GNL_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "diesel-gas-natural",
    rotulo: "Diesel / gás natural (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_DIESEL_GAS_NATURAL_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "celula-combustivel",
    rotulo: "Célula de combustível (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_CELULA_COMBUSTIVEL_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "etanol-eletrico",
    rotulo: "Etanol / elétrico (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_ETANOL_ELETRICO_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
  {
    id: "hibrido-gnv",
    rotulo: "Híbrido + GNV (%)",
    selecao: {
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: {
        dim: "combustivel",
        valor: SLUG_HIBRIDO_GNV_PRESET,
      },
    },
    periodo: PERIODO_ATUAL,
  },
];

function mesmaSelecao(a: Selecao, b: Selecao): boolean {
  if (a.tipo !== b.tipo || a.metrica !== b.metrica) return false;
  const va = a.veiculo ?? null;
  const vb = b.veiculo ?? null;
  if (va === null || vb === null) {
    if (va !== vb) return false;
  } else if (
    va.marca !== vb.marca ||
    (va.modelo ?? null) !== (vb.modelo ?? null)
  ) {
    return false;
  }
  const da = a.dimensao ?? null;
  const db = b.dimensao ?? null;
  if (da === null || db === null) return da === db;
  return da.dim === db.dim && da.valor === db.valor;
}

/**
 * Id do preset que bate com o estado atual do mapa, ou null se a combinação
 * for customizada (tipo/métrica/período/dimensão fora da lista).
 * O foco geográfico (`?uf=` / `?regiao=` / `?municipio=`) é ignorado.
 */
export function presetAtivo(estado: EstadoPresetMapa): string | null {
  for (const p of PRESETS_MAPA) {
    if (
      mesmaSelecao(p.selecao, estado.selecao) &&
      mesmoPeriodo(p.periodo, estado.periodo)
    ) {
      return p.id;
    }
  }
  return null;
}

/** Acha o preset pelo id (útil na UI). */
export function presetPorId(id: string): PresetMapa | undefined {
  return PRESETS_MAPA.find((p) => p.id === id);
}
